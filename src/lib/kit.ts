// ============================================================
// SISTEMA DOMINUS — PARSER DE KIT v3 (matemática absoluta)
// Extrai das descrições OFICIAIS (CN) os números reais:
//   multiplicadores de dano [X%], nº de alvos, cura, escudo,
//   crescimento (成长), DoT, CC, e flags mecânicas de era
//   (打断 / 免疫 / 复活 / 必中 / 驱散 / 刷新 / 消耗生命 / 追加普攻).
// NOVO v3 — AMPLIFICADORES (o coração das comps de volume):
//   追打次数+N   → chases do esquadrão disparam N vezes a mais
//   连击率 +N%   → janelas extras de cadeia (normal adicional)
//   普攻次数+N   → normais extras (self ou esquadrão)
//   五山跳/阵营  → dano total X% em TODO o campo inimigo, carregado
//                  pela própria cadeia de perseguições (汉[五尾])
//   PASSIVAS AGORA SÃO PARSEADAS (antes: invisíveis ao motor).
// Regra: TODO número vem do dado oficial. O que não existe na
// descrição usa fallback calibrado e documentado (jamais chute
// silencioso). Sem RNG: expectativa determinística.
// ============================================================
import { Ninja, Leader, SkillInfo, ChaseSkill, MOVE_SET, comboTrigOf, comboGainOf, clanAnyOf } from './nol'

export type KitFlag =
  | 'interrupt' | 'immune' | 'revive' | 'truehit' | 'cleanse'
  | 'refresh' | 'hpCost' | 'extraNormal' | 'growth' | 'lifesteal'
  | 'shield' | 'comboCount' | 'taunt' | 'counter' | 'stealChakra'

export interface KitSkill {
  slot: 'mystic' | 'normal' | 'chase' | 'pet'
  name: string
  triggers: string[]     // estados que disparam (chase/pet)
  dmg: number            // multiplicador % (0 = sem dano direto)
  targets: number        // nº de inimigos atingidos (999 = todos)
  aoe: boolean
  heal: number           // % de ninjutsu restaurado
  growth: number         // % de ataque acumulado por uso (成长)
  dot: number            // % do HP máximo/rodada (Ignição/Veneno)
  cc: string[]           // estados de controle aplicados
  moveStates: string[]   // estados de cadeia (30000053-56)
  flags: KitFlag[]
  times: number          // usos por rodada (chase/pet)
  threshold?: number     // limiar de combo que dispara (pets 5/10/20/30连击)
  clanAny?: string       // v7.33 — dispara sobre estado causado por ninja do clã (Konoha/Hiden/Uchiha)
  comboGain?: number     // v7.31 — hits de 连击 que o golpe INJETA na rodada (texto oficial)
  chakra: number
  cooldown: number
  entryCd: number
  ninjutsuBased: boolean // dano escala com ninjutsu (não com ataque)
  // ---- amplificadores (v3) ----
  chaseBonusTeam?: number   // 追打次数+N para TODO o esquadrão enquanto ativo
  chaseBonusSelf?: number   // próprias chases +N (上限/每回合开始时)
  normalBonusTeam?: number  // 普攻次数+N do esquadrão
  normalBonusSelf?: number  // 普攻次数+N próprio
  comboRateTeam?: number    // 连击率 +N% do esquadrão
  comboRateSelf?: number    // 连击率 +N% próprio
  immuneScope?: 'self' | 'team' // 免疫 aplica só ao dono ou ao time
}

/**
 * v7.30-AUTO-DERIVAÇÃO — 【威慑】 (Dissuasão, ex.: 兜[疾风传] 11020201):
 * "此忍者无法[普攻]和[追打]并免疫[不良状态]，且存活时降低全场[20%]连击率和忍术，无法叠加"
 * → enquanto ativa: dono NÃO faz normal nem chase, é imune a estados ruins e
 * derruba a 连击率 e o 忍术 de TODO o campo. Derivada do detail_v2 oficial.
 */
export interface Deterrence {
  comboRateDown: number // % de 连击率 que o campo perde
  ninDown: number       // % de 忍术 que o campo perde
}

export interface UnitAura {
  chaseBonus: number     // aura passiva permanente de 追打次数 (time)
  chaseBonusSelf: number // aura própria de 追打次数
  comboRate: number      // aura permanente de 连击率 % (time)
  normalBonus: number    // aura permanente de 普攻次数 (time)
  teamNinPct: number     // 忍术 +N% para o time (ex.: 忍术支援 do Fogo)
}

/** 五山跳 e similares: dano total em TODO o campo, carregado pela cadeia própria. */
export interface CampDmg {
  total: number      // % total do ATK distribuído entre vivos
  threshold: number  // cargas de chase própria para liberar (汉: 2 = "最快1回合一次")
  capPerRound: number
  igniteDouble?: boolean // 老紫[四尾]: dano dobra contra alvos com 点燃
}

/** Passiva escolhida do Main (efeitos que o simulador executa de verdade). */
export interface LeaderPassive {
  chakraPerRound: number            // 红莲绽放: +20 查克拉/rodada
  teamNinPct: number                // 忍术支援: +15% 忍术 do time
  extraNormals: number              // 鬼人: 2 普攻/rodada
  round3HealPct: number             // 治愈之舞: cura 40% nin na rodada 3
  round3Cleanse: boolean            // 治愈之舞: limpa CC na rodada 3
  name: string
}

export interface UnitKit {
  mystic: KitSkill
  normal: KitSkill
  chases: KitSkill[]     // inclui a chase da invocação, se houver
  hasInterrupt: boolean
  hasImmune: boolean
  hasCleanse: boolean
  hasRefresh: boolean
  growthRounds: number   // nº de fontes de 成长
  extraNormals: number
  reviveCharges: number
  // ---- amplificadores (v3) ----
  aura: UnitAura
  campDmg: CampDmg | null          // 五山跳 (汉[五尾人柱力] e similares)
  onEnemyMysticChaseBonus: number  // 九面兽·南北三 (Mascarado): +1 após 奥义 inimiga
  leaderPassive: LeaderPassive | null // só para o Main
  deterrence: Deterrence | null    // v7.30 【威慑】 ativa enquanto o dono não lançou mística
  deterrenceBreak: boolean         // v7.30 【决裂】: 1º místico desativa a 威慑 + extras de normal = rodada
}

// ---------------- regexes sobre texto oficial ----------------
const R_DMG_STRICT = /造成\[(\d+)%\]的?伤害/
const R_DMG_LOOSE = /(\d+)%\]?的?[水火风雷土]{0,3}[\u4e00-\u9fa5]{0,3}伤害/
const R_TARGETS_N = /\[(\d+)到(\d+)\]体|\[(\d+)\]体/
const R_HEAL = /回复\[(\d+)%\][\u4e00-\u9fa5]{0,4}生命/
const R_GROWTH = /成长\[(\d+)%\]/
const R_DOT_PCT = /附加\[(\d+)%\]生命|造成\[(\d+)%\]生命伤害/
// (R_TIMES absorvido por R_TIMES_EXPL na v7.31 — gatilhos de combo com 每回合[N]次)
// (R_PET_THRESHOLD absorvido por comboTrigOf do nol.ts na v7.31 — texto = autoridade)

// ---- amplificadores: padrões OFICIAIS verificados no banco ----
// 汉: "小队忍者[追打次数][+1]，[连击率]提升[20%]"
const R_CHASE_TEAM_A = /\[追打次数\]\[\+(\d+)\]/
const R_CHASE_TEAM_B = /小队忍者获得\[(\d+)\]次额外追打次数/
const R_CHASE_TEAM_C = /小队[^。，；]{0,10}追打次数\[\+(\d+)\]/
const R_CHASE_SELF_A = /追打次数上限增加\[(\d+)\]次/
const R_CHASE_SELF_B = /每回合开始时追打次数\[\+(\d+)\]/
const R_CHASE_SELF_C = /自身[^。，；]{0,8}追打次数\[\+(\d+)\]/
const R_NORMAL_TEAM = /小队(?!内\[?非忍者)[^。，；]{0,10}普攻次数\[\+(\d+)\]/
const R_NORMAL_SELF = /(此忍者|自身)[^。，；]{0,10}普攻次数\[\+(\d+)\]|\[必杀时额外普攻次数\+(\d+)\]/
const R_COMBO_UP = /连击率\]?(?:提升|增益)?\[?(\d+)%?/
const R_COMBO_UP2 = /提升\[(\d+)%\]的?连击率|获得\[(\d+)%\]的?连击率/
const R_CAMP_TOTAL = /对敌(?:方|阵营|小队)[^。]{0,8}造成总计\[?(\d+)%\]?伤害/
const R_CAMP_IGNITE = /对\[点燃\]的敌人\[?翻倍\]?/
const R_IMMUNE_TEAM = /(小队|己方|全体|己方小队)[^。]{0,8}免疫|免疫[^。]{0,6}(增益)?[^。]{0,4}施加给(小队|己方)/

const CC_TEXT: [RegExp, string][] = [
  [/封穴/, '40000203'], [/定身/, '40000205'], [/混乱/, '40000206'],
  [/睡眠/, '40000204'], [/目盲|致盲/, '40000201'], [/麻痹/, '40000202'],
]
const DOT_IDS = new Set(['40000101', '40000102'])
const CTRL_IDS = new Set(['40000201', '40000202', '40000203', '40000204', '40000205', '40000206'])

const FLAG_TEXT: [RegExp, KitFlag][] = [
  [/打断|中断/, 'interrupt'], [/免疫/, 'immune'], [/复活/, 'revive'],
  [/必中/, 'truehit'], [/驱散/, 'cleanse'], [/刷新/, 'refresh'],
  [/消耗生命/, 'hpCost'], [/追加.{0,3}普攻|额外普攻|进行[2-9]次普攻/, 'extraNormal'],
  [/成长/, 'growth'], [/吸血/, 'lifesteal'], [/护盾|吸收伤害/, 'shield'],
  [/连击/, 'comboCount'], [/嘲讽/, 'taunt'], [/反击/, 'counter'],
  [/夺取.{0,6}查克拉|降低.{0,4}查克拉/, 'stealChakra'],
]

function parseDamage(des: string): number {
  const a = des.match(R_DMG_STRICT)
  if (a) return +a[1]
  const b = des.match(R_DMG_LOOSE)
  if (b) return +b[1]
  return 0
}

function parseTargets(des: string): number {
  if (/全体|敌阵营/.test(des)) return 999
  const m = des.match(R_TARGETS_N)
  if (!m) return /小队|横排|竖排/.test(des) ? 4 : 1
  if (m[1] && m[2]) return Math.round((+m[1] + +m[2]) / 2)
  return +m[3]
}

function collectFlags(text: string): KitFlag[] {
  const out: KitFlag[] = []
  for (const [re, f] of FLAG_TEXT) if (re.test(text)) out.push(f)
  return out
}

/** Segmento de cláusula CN: divide por pontuação forte para escopo time/self. */
function clauseFor(des: string, idx: number): string {
  const parts = des.split(/[。；]/)
  let acc = 0
  for (const p of parts) {
    const next = acc + p.length + 1
    if (idx < next) return p
    acc = next
  }
  return des
}

/** Extrai amplificadores de uma descrição (mística OU passiva). */
function parseAmplifiers(des: string): Partial<KitSkill> & { campTotal?: number } {
  const out: Partial<KitSkill> & { campTotal?: number } = {}
  const teamCtx = /小队|己方|全小队|阵营/.test(des)

  const a = des.match(R_CHASE_TEAM_A) || des.match(R_CHASE_TEAM_B) || des.match(R_CHASE_TEAM_C)
  if (a) out.chaseBonusTeam = +a[1]
  const sA = des.match(R_CHASE_SELF_A) || des.match(R_CHASE_SELF_B) || des.match(R_CHASE_SELF_C)
  if (sA) out.chaseBonusSelf = +sA[1]
  const nT = des.match(R_NORMAL_TEAM)
  if (nT) out.normalBonusTeam = +nT[1]
  const nS = des.match(R_NORMAL_SELF)
  if (nS) out.normalBonusSelf = +(nS[2] || nS[3] || 1)

  // 连击率: escopo por cláusula (uma passiva pode ter self e team)
  const comboRe = /连击率/
  let idx = des.search(comboRe)
  while (idx >= 0) {
    const cl = clauseFor(des, idx)
    const m1 = cl.match(R_COMBO_UP)
    const m2 = cl.match(R_COMBO_UP2)
    const pct = m1 ? +m1[1] : m2 ? +(m2[1] || m2[2]) : 0
    if (pct > 0) {
      const isTeam = /小队|己方|全小队|阵营|存活时为全/.test(cl)
      if (isTeam) out.comboRateTeam = (out.comboRateTeam || 0) + pct
      else out.comboRateSelf = (out.comboRateSelf || 0) + pct
    }
    const rest = des.slice(idx + 3)
    const next = rest.search(comboRe)
    if (next < 0) break
    idx = idx + 3 + next
  }

  const camp = des.match(R_CAMP_TOTAL)
  if (camp) out.campTotal = +camp[1]

  if (/免疫/.test(des)) out.immuneScope = R_IMMUNE_TEAM.test(des) ? 'team' : 'self'
  return out
}

function baseSkill(slot: KitSkill['slot'], name: string): KitSkill {
  return {
    slot, name, triggers: [], dmg: 0, targets: 1, aoe: false, heal: 0, growth: 0, dot: 0,
    cc: [], moveStates: [], flags: [], times: 1, chakra: 0, cooldown: 0,
    entryCd: 0, ninjutsuBased: slot === 'mystic',
  }
}

/** Mystics: fallback chakra 40 / cd 2 / entry 1 (padrão observado na API oficial). */
function parseMysticSkill(s: SkillInfo): KitSkill {
  const k = baseSkill('mystic', s.name || 'ÓTIMA')
  const des = s.des || ''
  k.dmg = parseDamage(des)
  k.targets = parseTargets(des)
  k.aoe = k.targets > 2
  const h = des.match(R_HEAL)
  if (h) { k.heal = +h[1]; k.targets = Math.max(k.targets, /小队|全体/.test(des) ? 999 : 1) }
  const g = des.match(R_GROWTH)
  if (g) k.growth = +g[1]
  const d = des.match(R_DOT_PCT)
  const hasDot = (s.effects || []).some(e => DOT_IDS.has(e)) || /点燃|中毒|灼烧/.test(des)
  if (hasDot) k.dot = d ? +(d[1] || d[2]) : 5
  k.cc = (s.effects || []).filter(e => CTRL_IDS.has(e))
  for (const [re, id] of CC_TEXT) if (re.test(des) && !k.cc.includes(id)) k.cc.push(id)
  k.moveStates = (s.effects || []).filter(e => MOVE_SET.has(e))
  k.flags = collectFlags(des)
  const mg = comboGainOf(des) // v7.31: mística pode injetar 连击 (ex.: 八卦一百二十八掌 [16连击])
  if (mg > 0) k.comboGain = mg
  k.chakra = s.chakra ?? 40
  k.cooldown = s.cooldown ?? 2
  k.entryCd = s.entryCooldown ?? 1
  k.ninjutsuBased = !/体术|攻击伤害/.test(des) || /忍术/.test(des)

  // ---- amplificadores (v3): místicas de buff puro agora são REAIS ----
  const amp = parseAmplifiers(des)
  k.chaseBonusTeam = amp.chaseBonusTeam
  k.chaseBonusSelf = amp.chaseBonusSelf
  k.normalBonusTeam = amp.normalBonusTeam
  k.normalBonusSelf = amp.normalBonusSelf
  k.comboRateTeam = amp.comboRateTeam
  k.comboRateSelf = amp.comboRateSelf
  k.immuneScope = amp.immuneScope

  const hasBuff = (k.chaseBonusTeam || 0) + (k.chaseBonusSelf || 0) + (k.normalBonusTeam || 0) +
    (k.normalBonusSelf || 0) + (k.comboRateTeam || 0) + (k.comboRateSelf || 0) > 0
  if (k.dmg === 0 && k.heal === 0 && k.cc.length === 0 && k.moveStates.length === 0 && !k.flags.length && !hasBuff) {
    k.dmg = 100 // mística utilitária sem números explícitos: dano base oficial calibrado
  }
  return k
}

/** Normais: coeficiente oficial da comunidade = 50 quando a descrição não explicita. */
function parseNormalSkill(s: SkillInfo): KitSkill {
  const k = baseSkill('normal', s.name || 'Normal')
  k.dmg = parseDamage(s.des || '') || 50
  k.targets = parseTargets(s.des || '')
  k.aoe = k.targets > 2
  k.moveStates = (s.effects || []).filter(e => MOVE_SET.has(e))
  k.cc = (s.effects || []).filter(e => CTRL_IDS.has(e))
  for (const [re, id] of CC_TEXT) if (re.test(s.des || '') && !k.cc.includes(id)) k.cc.push(id)
  const d = (s.des || '').match(R_DOT_PCT)
  if (/点燃|中毒/.test(s.des || '')) k.dot = d ? +(d[1] || d[2]) : 5
  const ng = comboGainOf(s.des || '') // v7.31: normal pode injetar 连击 (ex.: 天天[10连击])
  if (ng > 0) k.comboGain = ng
  k.flags = collectFlags(s.des || '')
  k.ninjutsuBased = /忍术/.test(s.des || '')
  return k
}

/** v7.31: gatilho de combo = TEXTO OFICIAL (formato A 追打[N连击] | formato B 追打[N]连击).
 *  O campo triggers do banco colapsava limiares (15 casos corrigidos por fix_combo_v731.py). */
const R_TIMES_EXPL = /至多触发\[(\d+)\]次|每回合\[(\d+)\]次/

/** Chases + invocação: dano oficial explícito ([20%]/[25%] etc.). */
function parseChaseSkill(c: ChaseSkill, slot: KitSkill['slot'] = 'chase'): KitSkill {
  const k = baseSkill(slot, c.name)
  const des = c.des || ''
  k.triggers = c.triggers || []
  k.dmg = parseDamage(des)
  k.targets = parseTargets(des)
  k.aoe = k.targets > 2
  const tm = des.match(R_TIMES_EXPL)
  k.times = c.times || (tm ? +(tm[1] || tm[2]) : 1)
  k.moveStates = (c.effects || []).filter(e => MOVE_SET.has(e))
  k.cc = (c.allEffects || c.effects || []).filter(e => CTRL_IDS.has(e))
  for (const [re, id] of CC_TEXT) if (re.test(des) && !k.cc.includes(id)) k.cc.push(id)
  const d = des.match(R_DOT_PCT)
  if (/点燃|中毒/.test(des)) k.dot = d ? +(d[1] || d[2]) : 5
  k.flags = collectFlags(des)
  // v7.31-SIM-REF: limiar AUTORITATIVO do texto (era só formato A); ganho de 连击 injetado;
  // pets mantêm semântica antiga (1 disparo por limiar por rodada).
  const cth = comboTrigOf(des)
  const gain = comboGainOf(des)
  const cla = clanAnyOf(des) // v7.33: gatilho de clã (texto oficial = autoridade)
  if (cla) k.clanAny = cla
  if (gain > 0) k.comboGain = gain
  if (cth != null) {
    k.flags.push('comboCount')
    k.threshold = cth
    if (slot === 'pet') k.times = 1
  }
  k.ninjutsuBased = /忍术伤害/.test(des)
  if (slot === 'pet' && k.dmg === 0) k.dmg = 20 // pets oficiais: 20-25% (calibrado da tls_list)
  if (slot === 'chase' && k.dmg === 0) k.dmg = 25 // mediana real do banco = 25%
  return k
}

export function petChaseKit(petName: string, des: string, triggers: string[], effects: string[], times = 1): KitSkill {
  const fake: ChaseSkill = { skillId: `pet:${petName}`, name: petName, des, triggers, effects, allEffects: effects, times }
  return parseChaseSkill(fake, 'pet')
}

const emptyKit = (): KitSkill => ({ ...baseSkill('mystic', '—'), dmg: 0 })

/** Passivas (v3 — antes eram completamente invisíveis ao motor). */
function parsePassiveLayer(
  passives: { name: string; des: string }[],
): {
  aura: UnitAura; campDmg: CampDmg | null; onEnemyMysticChaseBonus: number
  flags: KitFlag[]; extraNormals: number; reviveCharges: number
  deterrence: Deterrence | null; deterrenceBreak: boolean
} {
  const aura: UnitAura = { chaseBonus: 0, chaseBonusSelf: 0, comboRate: 0, normalBonus: 0, teamNinPct: 0 }
  let campDmg: CampDmg | null = null
  let onEnemyMysticChaseBonus = 0
  const flags: KitFlag[] = []
  let extraNormals = 0
  let reviveCharges = 0

  for (const p of passives) {
    const des = p.des || ''
    if (!des) continue
    for (const f of collectFlags(des)) if (!flags.includes(f)) flags.push(f)
    if (/复活/.test(des)) reviveCharges += 1
    if (/追加.{0,3}普攻|额外普攻|进行[2-9]次普攻/.test(des)) extraNormals += 1

    // 九面兽·南北三 (Mascarado): CONDICIONAL — só após 奥义 inimiga.
    // NÃO vai para a aura (contra o Gato, que nunca lança 奥义, NÃO dispara).
    const om = des.match(/获得\[(\d+)\]次额外追打次数/)
    if (om && /敌方[^。]{0,20}奥义/.test(des)) {
      onEnemyMysticChaseBonus += +om[1]
      continue // passiva condicional: pula o parsing de aura genérico
    }

    const amp = parseAmplifiers(des)
    // aura só recebe bônus INCONDICIONAIS (condicionais a evento ficam de fora)
    const conditional = /敌方[^。]{0,20}奥义|触发时| após /.test(des)
    if (!conditional) {
      aura.chaseBonus += amp.chaseBonusTeam || 0
      aura.comboRate += amp.comboRateTeam || 0
      aura.normalBonus += amp.normalBonusTeam || 0
    }
    aura.chaseBonusSelf += amp.chaseBonusSelf || 0

    if (amp.campTotal && amp.campTotal > 0) {
      // 汉[五尾]/老紫[四尾]: cargas = própria chase (2×/rodada) → "最快1回合一次"
      campDmg = {
        total: amp.campTotal, threshold: 2, capPerRound: 1,
        igniteDouble: R_CAMP_IGNITE.test(des),
      }
    }
    // aura de 忍术 do time (ex.: passivas de apoio)
    const tn = des.match(/小队忍者获得\[(\d+)%\]的忍术吸血和\[(\d+)%\]的忍术/)
    if (tn) aura.teamNinPct += +tn[2]
  }

  // ---- v7.30 【威慑】 + 【决裂】 (auto-derivadas do detail_v2 oficial) ----
  let deterrence: Deterrence | null = null
  let deterrenceBreak = false
  for (const p of passives) {
    const des = p.des || ''
    if (/此忍者无法\[?普攻\]?.{0,4}\[?追打\]?/.test(des)) {
      const pct = des.match(/降低全场\[(\d+)%\]的?连击率和忍术/)
      deterrence = { comboRateDown: pct ? +pct[1] : 20, ninDown: pct ? +pct[1] : 20 }
    }
    if (/首次释放奥义时，\[?威慑\]?失效/.test(des)) deterrenceBreak = true
  }
  return { aura, campDmg, onEnemyMysticChaseBonus, flags, extraNormals, reviveCharges, deterrence, deterrenceBreak }
}

/** Kit completo de um ninja (mística + normal + perseguições + PASSIVAS). */
export function parseNinjaKit(n: Ninja): UnitKit {
  const mystic = n.mystic ? parseMysticSkill(n.mystic) : emptyKit()
  const normal = n.normal ? parseNormalSkill(n.normal) : emptyKit()
  // v7.26: chases marcados inactive (observados NÃO ativos na conta — rodapés 追打详情)
  // ficam fora do kit inteiro: não entram em relay, cadeia nem detalhe.
  const chases = (n.chases || []).filter(c => !c.inactive).map(c => parseChaseSkill(c))
  const pas = parsePassiveLayer(n.passives || [])
  const flags = [mystic, normal, ...chases].flatMap(s => s.flags).concat(pas.flags)
  return {
    mystic, normal, chases,
    hasInterrupt: flags.includes('interrupt'),
    hasImmune: flags.includes('immune'),
    hasCleanse: flags.includes('cleanse'),
    hasRefresh: flags.includes('refresh'),
    growthRounds: [mystic.growth, ...chases.map(c => c.growth)].filter(g => g > 0).length,
    extraNormals: flags.filter(f => f === 'extraNormal').length + pas.extraNormals,
    reviveCharges: flags.filter(f => f === 'revive').length + pas.reviveCharges,
    aura: pas.aura,
    campDmg: pas.campDmg,
    onEnemyMysticChaseBonus: pas.onEnemyMysticChaseBonus,
    leaderPassive: null,
    deterrence: pas.deterrence,
    deterrenceBreak: pas.deterrenceBreak,
  }
}

/** Passiva do Main: efeitos executáveis pelo simulador. */
function parseLeaderPassive(p: { name: string; des: string } | undefined): LeaderPassive | null {
  if (!p) return null
  const des = p.des || ''
  const lp: LeaderPassive = {
    chakraPerRound: 0, teamNinPct: 0, extraNormals: 0,
    round3HealPct: 0, round3Cleanse: false, name: p.name || '',
  }
  const ch = des.match(/恢复\[(\d+)\]查克拉/)
  if (ch && /每回合/.test(des)) lp.chakraPerRound = +ch[1]
  const tn = des.match(/小队忍者获得\[(\d+)%\]的忍术吸血和\[(\d+)%\]的忍术/)
  if (tn) lp.teamNinPct = +tn[2]
  if (/每回合进行\[(\d+)\]次普攻/.test(des)) lp.extraNormals = 1
  const h3 = des.match(/第\[3\]回合开始时，为己方小队\[\d+\]体忍者施加\[(\d+)%\]忍术的治疗/)
  if (h3) { lp.round3HealPct = +h3[1]; lp.round3Cleanse = /驱散/.test(des) }
  const hasAny = lp.chakraPerRound > 0 || lp.teamNinPct > 0 || lp.extraNormals > 0 || lp.round3HealPct > 0
  return hasAny ? lp : null
}

/** Kit do Main conforme talentos escolhidos (agora inclui passivas A/B). */
export function parseLeaderKit(l: Leader, cfg: { mystic: number; normal: number; chase: number; passA: number; passB: number }): UnitKit {
  const mystic = parseMysticSkill(l.mystics[cfg.mystic] || l.mystics[0])
  const normal = parseNormalSkill(l.normals[cfg.normal] || l.normals[0])
  const chases = [parseChaseSkill(l.chases[cfg.chase] || l.chases[0])]
  const pA = parseLeaderPassive(l.passivesA?.[cfg.passA])
  const pB = parseLeaderPassive(l.passivesB?.[cfg.passB])
  const chosen = [pA, pB].filter(Boolean) as LeaderPassive[]
  const leaderPassive: LeaderPassive | null = chosen.length
    ? {
        chakraPerRound: chosen.reduce((a, p) => a + p.chakraPerRound, 0),
        teamNinPct: chosen.reduce((a, p) => a + p.teamNinPct, 0),
        extraNormals: chosen.reduce((a, p) => a + p.extraNormals, 0),
        round3HealPct: chosen.reduce((a, p) => a + p.round3HealPct, 0),
        round3Cleanse: chosen.some(p => p.round3Cleanse),
        name: chosen.map(p => p.name.replace(/[【】]/g, '')).join('+'),
      }
    : null
  const flags = [mystic, normal, ...chases].flatMap(s => s.flags)
  return {
    mystic, normal, chases,
    hasInterrupt: flags.includes('interrupt'),
    hasImmune: flags.includes('immune'),
    hasCleanse: flags.includes('cleanse'),
    hasRefresh: flags.includes('refresh'),
    growthRounds: [mystic.growth].filter(g => g > 0).length,
    extraNormals: flags.filter(f => f === 'extraNormal').length + (leaderPassive?.extraNormals || 0),
    reviveCharges: flags.filter(f => f === 'revive').length,
    aura: { chaseBonus: 0, chaseBonusSelf: 0, comboRate: 0, normalBonus: 0, teamNinPct: leaderPassive?.teamNinPct || 0 },
    campDmg: null,
    onEnemyMysticChaseBonus: 0,
    leaderPassive,
    deterrence: null,
    deterrenceBreak: false,
  }
}

/** Coleta TODAS as chases usáveis de um kit (membros + líder + pet). */
export function relayChases(kits: UnitKit[]): KitSkill[] {
  return kits.flatMap(k => k.chases)
}
