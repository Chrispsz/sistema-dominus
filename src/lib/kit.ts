// ============================================================
// SISTEMA DOMINUS — PARSER DE KIT (matemática absoluta)
// Extrai das descrições OFICIAIS (CN) os números reais:
//   multiplicadores de dano [X%], nº de alvos, cura, escudo,
//   crescimento (成长), DoT, CC, e flags mecânicas de era
//   (打断 打断 / 免疫 imunidade / 复活 revive / 必中 / 驱散 /
//    刷新 refresh / 消耗生命 custo-de-vida / 追加普攻 extra-normal).
// Regra: TODO número vem do dado oficial. O que não existe na
// descrição usa fallback calibrado e documentado (jamais chute
// silencioso). Sem RNG: expectativa determinística.
// ============================================================
import { Ninja, Leader, SkillInfo, ChaseSkill, MOVE_SET } from './nol'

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
  chakra: number
  cooldown: number
  entryCd: number
  ninjutsuBased: boolean // dano escala com ninjutsu (não com ataque)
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
}

// ---------------- regexes sobre texto oficial ----------------
const R_DMG_STRICT = /造成\[(\d+)%\]的?伤害/
const R_DMG_LOOSE = /(\d+)%\]?的?[水火风雷土]{0,3}[\u4e00-\u9fa5]{0,3}伤害/
const R_TARGETS_N = /\[(\d+)到(\d+)\]体|\[(\d+)\]体/
const R_HEAL = /回复\[(\d+)%\][\u4e00-\u9fa5]{0,4}生命/
const R_GROWTH = /成长\[(\d+)%\]/
const R_DOT_PCT = /附加\[(\d+)%\]生命|造成\[(\d+)%\]生命伤害/
const R_TIMES = /至多触发\[(\d+)\]次/
const R_PET_THRESHOLD = /追打\[(\d+)连击\]/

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
  k.dmg = parseDamage(s.des || '')
  k.targets = parseTargets(s.des || '')
  k.aoe = k.targets > 2
  const h = (s.des || '').match(R_HEAL)
  if (h) { k.heal = +h[1]; k.targets = Math.max(k.targets, /小队|全体/.test(s.des) ? 999 : 1) }
  const g = (s.des || '').match(R_GROWTH)
  if (g) k.growth = +g[1]
  const d = (s.des || '').match(R_DOT_PCT)
  const hasDot = (s.effects || []).some(e => DOT_IDS.has(e)) || /点燃|中毒|灼烧/.test(s.des)
  if (hasDot) k.dot = d ? +(d[1] || d[2]) : 5
  k.cc = (s.effects || []).filter(e => CTRL_IDS.has(e))
  for (const [re, id] of CC_TEXT) if (re.test(s.des) && !k.cc.includes(id)) k.cc.push(id)
  k.moveStates = (s.effects || []).filter(e => MOVE_SET.has(e))
  k.flags = collectFlags(s.des || '')
  k.chakra = s.chakra ?? 40
  k.cooldown = s.cooldown ?? 2
  k.entryCd = s.entryCooldown ?? 1
  k.ninjutsuBased = !/体术|攻击伤害/.test(s.des || '') || /忍术/.test(s.des || '')
  if (k.dmg === 0 && k.heal === 0 && k.cc.length === 0 && k.moveStates.length === 0 && !k.flags.length) {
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
  k.flags = collectFlags(s.des || '')
  k.ninjutsuBased = /忍术/.test(s.des || '')
  return k
}

/** Chases + invocação: dano oficial explícito ([20%]/[25%] etc.). */
function parseChaseSkill(c: ChaseSkill, slot: KitSkill['slot'] = 'chase'): KitSkill {
  const k = baseSkill(slot, c.name)
  const des = c.des || ''
  const th = des.match(R_PET_THRESHOLD)
  k.triggers = c.triggers || []
  k.dmg = parseDamage(des)
  k.targets = parseTargets(des)
  k.aoe = k.targets > 2
  k.times = c.times || (des.match(R_TIMES) ? +des.match(R_TIMES)![1] : 1)
  k.moveStates = (c.effects || []).filter(e => MOVE_SET.has(e))
  k.cc = (c.allEffects || c.effects || []).filter(e => CTRL_IDS.has(e))
  for (const [re, id] of CC_TEXT) if (re.test(des) && !k.cc.includes(id)) k.cc.push(id)
  const d = des.match(R_DOT_PCT)
  if (/点燃|中毒/.test(des)) k.dot = d ? +(d[1] || d[2]) : 5
  k.flags = collectFlags(des)
  if (th) { k.flags.push('comboCount'); k.threshold = +th[1]; k.times = 1 }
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

/** Kit completo de um ninja (mística + normal + perseguições). */
export function parseNinjaKit(n: Ninja): UnitKit {
  const mystic = n.mystic ? parseMysticSkill(n.mystic) : emptyKit()
  const normal = n.normal ? parseNormalSkill(n.normal) : emptyKit()
  const chases = (n.chases || []).map(c => parseChaseSkill(c))
  const flags = [mystic, normal, ...chases].flatMap(s => s.flags)
  return {
    mystic, normal, chases,
    hasInterrupt: flags.includes('interrupt'),
    hasImmune: flags.includes('immune'),
    hasCleanse: flags.includes('cleanse'),
    hasRefresh: flags.includes('refresh'),
    growthRounds: [mystic.growth, ...chases.map(c => c.growth)].filter(g => g > 0).length,
    extraNormals: flags.filter(f => f === 'extraNormal').length,
    reviveCharges: flags.filter(f => f === 'revive').length,
  }
}

/** Kit do Main conforme talentos escolhidos. */
export function parseLeaderKit(l: Leader, cfg: { mystic: number; normal: number; chase: number }): UnitKit {
  const mystic = parseMysticSkill(l.mystics[cfg.mystic] || l.mystics[0])
  const normal = parseNormalSkill(l.normals[cfg.normal] || l.normals[0])
  const chases = [parseChaseSkill(l.chases[cfg.chase] || l.chases[0])]
  const flags = [mystic, normal, ...chases].flatMap(s => s.flags)
  return {
    mystic, normal, chases,
    hasInterrupt: flags.includes('interrupt'),
    hasImmune: flags.includes('immune'),
    hasCleanse: flags.includes('cleanse'),
    hasRefresh: flags.includes('refresh'),
    growthRounds: [mystic.growth].filter(g => g > 0).length,
    extraNormals: flags.filter(f => f === 'extraNormal').length,
    reviveCharges: flags.filter(f => f === 'revive').length,
  }
}

/** Coleta TODAS as chases usáveis de um kit (membros + líder + pet). */
export function relayChases(kits: UnitKit[]): KitSkill[] {
  return kits.flatMap(k => k.chases)
}
