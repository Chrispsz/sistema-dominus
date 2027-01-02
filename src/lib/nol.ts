// ============================================================
// Naruto OL — Motor de Combos & Otimizador de Formações
// Baseado na lógica oficial do simulador da comunidade
// (combo.js de a20181229mnq) + dados oficiais hyrzol.qq.com
// ============================================================
import ninjasJson from '@/data/ninjas.json'
import leadersJson from '@/data/leaders.json'
import petsJson from '@/data/pets.json'
import statesJson from '@/data/states.json'

export interface ChaseSkill {
  skillId: string; name: string; des: string
  triggers: string[]; effects: string[]; allEffects: string[]; times: number
  /** v7.31 — ganho de 连击: o golpe injeta N hits no contador de combo da rodada
   *  (texto oficial: "造成[25%]伤害、[击退]和[10连击]"). */
  comboGain?: number
  /** v7.26 — chase observado NÃO ATIVO na conta (rodapés 追打详情 29/09): sai do
   *  cálculo até um print novo provar o contrário (evolução/ativação). */
  inactive?: boolean
  nota?: string
}
export interface SkillInfo {
  name: string; des: string; skillId: string; effects: string[]
  chakra?: number; cooldown?: number; entryCooldown?: number
}
export interface Ninja {
  id: string; ingameId: string; name: string; namePt: string; grade: string
  element: string; elementCn: string; elementIcon: string; tags: string[]
  stats: { life: number; attack: number; defense: number; ninjutsu: number; resistance: number }
  mystic: SkillInfo; normal: SkillInfo; chases: ChaseSkill[]
  passives: { name: string; des: string }[]
  summary: string; matches: string[]
  img: { avatar: string; painting: string }
}
export interface Leader {
  id: string; ingameId: string; name: string; namePt: string; grade: string
  element: string; elementCn: string; elementIcon: string; tags: string[]
  stats: Ninja['stats']; intro: string
  mystics: SkillInfo[]; normals: SkillInfo[]; chases: ChaseSkill[]
  passivesA: { name: string; des: string }[]; passivesB: { name: string; des: string }[]
  img: { avatar: string; painting: string }
}
export interface PetVariant { triggers: string[]; effects: string[] }
export interface Pet { id: string; name: string; namePt: string; grade: string; des: string; desPt?: string; variants: PetVariant[] }

export const NINJAS = ninjasJson as unknown as Ninja[]
export const LEADERS = leadersJson as unknown as Leader[]
export const PETS = petsJson as unknown as Pet[]
export const NINJA_BY_ID: Record<string, Ninja> = Object.fromEntries(NINJAS.map(n => [n.id, n]))

// ---------------- Personagem-BASE (regra do jogo: 1 personagem por equipe) ----------------
// No jogo NÃO dá para fieldar o mesmo personagem 2× — nem em versões diferentes
// (2 Narutos, mesmo que de séries distintas, é proibido). O banco tem 346 CARTAS,
// mas muitas cartas são o MESMO personagem: 鸣人[少年篇]/鸣人【仙人模式】/鸣人[九喇嘛连结]
// são todos "Naruto". A chave-base tira o colchete/【】 da variante e unifica
// grafias divididas (卡卡西 ≡ 旗木卡卡西, 水门 ≡ 波风水门 etc.).
const BASE_UNIFY: Record<string, string> = {
  '宇智波止水': '止水', '桃地再不斩': '再不斩', '旗木卡卡西': '卡卡西', '日向雏田': '雏田',
  '二位由木人': '由木人', '油女志乃': '志乃', '猿飞阿斯玛': '阿斯玛', '御手洗红豆': '红豆',
  '波风水门': '水门', '日向宁次': '宁次', '山中井野': '井野', '宇智波佐助': '佐助',
  '奈良鹿丸': '鹿丸', '秋道丁次': '丁次',
}

/** Chave do personagem-base a partir do nome CN da carta (ex.: 鸣人[九喇嘛连结] → 鸣人). */
export function baseCharKey(name: string | undefined): string {
  const b = (name || '').replace(/[【\[\(][^】\]\)]*[】\]\)]/g, '').trim()
  return BASE_UNIFY[b] || b
}

/** id da carta → personagem-base (pré-computado uma vez). */
export const BASE_CHAR_BY_ID: Record<string, string> = Object.fromEntries(
  NINJAS.map(n => [n.id, baseCharKey(n.name)]),
)
export const LEADER_BY_ID: Record<string, Leader> = Object.fromEntries(LEADERS.map(l => [l.id, l]))
// Apelidos da comunidade BR (Genma, Guruguru, Moo, White Zetsu...)
import aliasesJson from '@/data/ninja_aliases.json'
export interface NinjaAlias { alias: string; also?: string[]; note: string }
export const ALIAS_BY_ID: Record<string, NinjaAlias> = aliasesJson as unknown as Record<string, NinjaAlias>

export const MOVE_STATES = ['30000053', '30000054', '30000055', '30000056']
export const MOVE_SET = new Set(MOVE_STATES)

export interface StateInfo { cn: string; pt: string; short: string; kind: string }
const STATE_PT: Record<string, string> = {
  '30000053': 'Derrubado', '30000054': 'Flutuação Baixa', '30000055': 'Flutuação Alta', '30000056': 'Repulsão',
  '40000101': 'Ignição', '40000102': 'Veneno', '40000201': 'Cegueira', '40000202': 'Paralisia',
  '40000203': 'Selo de Chakra', '40000204': 'Sono', '40000205': 'Imobilizado', '40000206': 'Confusão',
  '40000301': 'Marcado', '40000302': 'Fraqueza', '40000303': 'Lentidão', 'combo10': 'Combo 10 golpes',
}
const STATE_SHORT: Record<string, string> = {
  '30000053': 'DER', '30000054': 'FLB', '30000055': 'FLA', '30000056': 'REP',
  '40000101': 'IGN', '40000102': 'VEN', '40000201': 'CEG', '40000202': 'PAR',
  '40000203': 'SEL', '40000204': 'SON', '40000205': 'IMO', '40000206': 'CON',
  '40000301': 'MRC', '40000302': 'FRQ', '40000303': 'LEN', 'combo10': 'C10',
}
export const STATES: Record<string, StateInfo> = Object.fromEntries(
  Object.entries(statesJson as Record<string, { cn: string; kind: string }>).map(([k, v]) => [
    k, { cn: v.cn, kind: v.kind, pt: STATE_PT[k] || v.cn, short: STATE_SHORT[k] || v.cn },
  ])
)
const R_COMBO_ID = /^combo(\d+)$/
export const statePt = (id: string) => {
  const m = id.match(R_COMBO_ID)
  if (m) return `Combo ${m[1]} golpes`
  return STATES[id]?.pt ?? id
}
export const stateShort = (id: string) => {
  const m = id.match(R_COMBO_ID)
  if (m) return `C${m[1]}`
  return STATES[id]?.short ?? '??'
}
export const stateKind = (id: string) => (R_COMBO_ID.test(id) ? 'combo' : (STATES[id]?.kind ?? 'debuff'))

// ---------------- 连击 (v7.31-SIM-REF) ----------------
// GATILHO: "追打[N连击]" (formato A) ou "追打[N]连击" (formato B) —
//   a chase dispara quando o contador de combo DA RODADA atinge N.
// GANHO  : "[N连击]"/"[N]连击" fora do gatilho (lista de efeitos) —
//   o golpe INJETA N hits no contador (ex.: 八卦六十四掌 = 16 hits).
const R_COMBO_TRIG = /追打\[(\d+)连击\]|追打\[(\d+)\]连击/
const R_COMBO_GAIN = /\[(\d+)(?:连击|\]连击)/

/** Limiar de combo que dispara o golpe (texto oficial = autoridade). */
export function comboTrigOf(des: string): number | null {
  const m = (des || '').match(R_COMBO_TRIG)
  return m ? +(m[1] || m[2]) : null
}

/** Hits de combo que o golpe injeta na rodada (default = 1 golpe simples). */
export function comboGainOf(des: string): number {
  const rest = (des || '').replace(R_COMBO_TRIG, '')
  const m = rest.match(R_COMBO_GAIN)
  return m ? +m[1] : 0
}

// ---------------- Configuração de talento do líder ----------------
export interface LeaderCfg { mystic: number; normal: number; chase: number; passA: number; passB: number }
export const DEFAULT_LEADER_CFG: LeaderCfg = { mystic: 0, normal: 0, chase: 0, passA: 0, passB: 0 }

export interface TeamSlot { ninja: Ninja | null }
export interface Team {
  leader: Leader
  cfg: LeaderCfg
  members: (Ninja | null)[] // 3 membros + líder
  pet: Pet | null
  petVariant: number
}

// ---------------- Motor de cadeias (espelho do combo.js) ----------------
export interface ChainStep { memberIdx: number; chase: ChaseSkill; trigger: string; caused: string }
export interface Chain {
  memberIdx: number; kind: 'mystic' | 'normal'; skillName: string
  startState: string; steps: ChainStep[]; length: number
}
interface CombatChase extends ChaseSkill { memberIdx: number; key: string }

export function leaderChases(team: Team): ChaseSkill[] {
  const base = [team.leader.chases[team.cfg.chase]]
  if (team.pet && team.pet.variants[team.petVariant]) {
    const v = team.pet.variants[team.petVariant]
    base.push({
      skillId: `pet-${team.pet.id}-${team.petVariant}`,
      name: `${team.pet.name} (Kuchiyose)`,
      des: team.pet.des,
      triggers: v.triggers, effects: v.effects.filter(e => MOVE_SET.has(e)),
      allEffects: v.effects, times: 1,
    })
  }
  return base
}

export const STATE_KD = '30000053' // 倒地 DER
export const STATE_KB = '30000056' // 击退 REP
export const STATE_FLA = '30000055' // 大浮空 FLA

/**
 * v7.33-CLÃ — gatilho de CLÃ/秘传 decifrado do TEXTO OFICIAL (5 chases no banco):
 *   "追打[木叶]忍者造成的追打状态…" · "追打[宇智波]触发的任意基础[追打状态]…"
 * Semântica: dispara sobre QUALQUER estado base da cadeia cujo CAUSADOR seja
 * ninja do clã X (木叶→Konoha · 秘传→Hiden · 宇智波→Uchiha). Texto = autoridade,
 * mesmo padrão do comboTrigOf (v7.31) — o pipeline auto-deriva ninjas novos.
 */
const R_CLAN_ANY = /追打\[(木叶|秘传|宇智波)\](?:忍者)?(?:造成的|触发的)(?:任意)?(?:基础)?\[?追打状态/
const CLAN_TOKEN: Record<string, string> = { 木叶: 'Konoha', 秘传: 'Hiden', 宇智波: 'Uchiha' }
export function clanAnyOf(des: string): string | null {
  const m = (des || '').match(R_CLAN_ANY)
  return m ? CLAN_TOKEN[m[1]] ?? null : null
}
/** Clãs de um ninja a partir das tags oficiais do banco (inglês). Líderes = Konoha (tags do próprio líder). */
export function clanTagsOf(tags: string[] | undefined): string[] {
  const out: string[] = []
  if (!tags || !tags.length) return out
  if (tags.includes('Konoha')) out.push('Konoha')
  if (tags.includes('Hiden')) out.push('Hiden')
  if (tags.some(t => (t || '').includes('Uchiha'))) out.push('Uchiha')
  return out
}

/**
 * v7.30-AUTO-DERIVAÇÃO — estados PROBABILÍSTICOS decifrados do TEXTO OFICIAL.
 * A descrição oficial marca o estado com 一定概率 ("certa probabilidade"):
 *   Sakura normal "对正面敌人造成[70%]伤害，一定概率造成[大浮空]"
 *   Temari normal "…一定概率造成[倒地]" · Kabuto normal "…一定概率造成[击退]".
 * SEMÂNTICA PROVADA (12/12 rodapés 追打详情): o PRÓPRIO jogo inclui o estado
 * probabilístico na cadeia do preview — logo buildChains (default) = TETO, o
 * mesmo número que a tela 追打详情 mostra. O PISO é a mesma cadeia assumindo
 * que NENHUM 一定概率 disparou (estado não ocorre → relay seguinte não existe).
 * Derivado do banco de texto oficial — não depende de print novo.
 */
const R_PROB = /一定概率/
export interface ChainOpts { includeProb?: boolean }
/** v7.30: marca oficial de estado probabilístico no TEXTO da skill (fonte: des CN). */
export function parseProbMark(des: string): boolean {
  return R_PROB.test(des || '')
}

/**
 * v7.26-CADEIA-VERDADE — regras decifradas dos rodapés 追打详情 (prints 29/09, 12
 * contagens verificadas): a ordem de chase é a ORDEM DE AÇÃO do esquadrão
 * (1手位→4手位), cada talento dispara até `times`× por cadeia (每回合至多触发[2]次 do
 * 雷光奈落剑/表莲华), e 击退 NÃO perseguido faz o alvo CAIR: vira 倒地 e a cadeia
 * continua (elo invisível — sem golpe, sem dano). A cadeia termina quando a
 * varredura completa pela ordem de ação não acha chase para o estado atual.
 * @param actionOrder memberIdx (0=líder, 1..3=membros) na ordem de ação; default
 *        [0,1,2,3] = líder primeiro (comportamento antigo, quando a mov é desconhecida).
 */
export function buildChains(team: Team, extraChaseBudget = 0, actionOrder: number[] = [0, 1, 2, 3], opts: ChainOpts = {}): Chain[] {
  const includeProb = opts.includeProb !== false // default = semântica do preview do jogo (PROVADA 12/12)
  const chasesOf = (idx: number): CombatChase[] => {
    if (idx === 0) return leaderChases(team).map((c, k) => ({ ...c, memberIdx: 0, key: `L${k}`, prob: R_PROB.test(c.des || '') }))
    const m = team.members[idx - 1]
    return (m?.chases || []).filter(c => !c.inactive)
      .map((c, k) => ({ ...c, memberIdx: idx, key: `${m?.id ?? 'x'}-${k}`, prob: R_PROB.test(c.des || '') }))
  }
  const all: (CombatChase & { prob?: boolean; _comboTh?: number; _clanAny?: string | null })[] = (actionOrder.length === team.members.length + 1 ? actionOrder : [0, 1, 2, 3])
    .flatMap(idx => chasesOf(idx))
  for (const ch of all) {
    ch._comboTh = comboTrigOf(ch.des || '') ?? undefined // v7.31 R10 (texto oficial = autoridade)
    ch._clanAny = clanAnyOf(ch.des || '') // v7.33 (texto oficial = autoridade)
  }
  // v7.33: clãs de quem age, por memberIdx — o evento de estado carrega o clã
  // do SEU CAUSADOR (golpe inicial ou chase); queda 56→53 preserva o causador.
  const clansOfIdx: Record<number, string[]> = { 0: clanTagsOf(team.leader.tags as string[] | undefined) }
  team.members.forEach((m, i) => { clansOfIdx[i + 1] = clanTagsOf(m?.tags as string[] | undefined) })

  const startStates: { memberIdx: number; kind: 'mystic' | 'normal'; name: string; states: string[]; gain: number; probStates: boolean[] }[] = []
  const lm = team.leader.mystics[team.cfg.mystic]
  const ln = team.leader.normals[team.cfg.normal]
  const pushStart = (memberIdx: number, kind: 'mystic' | 'normal', name: string, des: string, states: string[]) =>
    startStates.push({ memberIdx, kind, name, states, gain: comboGainOf(des), probStates: states.map(() => R_PROB.test(des || '')) })
  pushStart(0, 'mystic', lm?.name || 'ÓTIMA', lm?.des || '', (lm?.effects || []).filter(s => MOVE_SET.has(s)))
  pushStart(0, 'normal', ln?.name || 'Normal', ln?.des || '', (ln?.effects || []).filter(s => MOVE_SET.has(s)))
  team.members.forEach((m, i) => {
    if (!m) return
    pushStart(i + 1, 'mystic', m.mystic.name, m.mystic.des || '', m.mystic.effects.filter(s => MOVE_SET.has(s)))
    pushStart(i + 1, 'normal', m.normal.name, m.normal.des || '', m.normal.effects.filter(s => MOVE_SET.has(s)))
  })

  const chains: Chain[] = []
  for (const ss of startStates) {
    for (let si = 0; si < ss.states.length; si++) {
      const start = ss.states[si]
      const startProb = ss.probStates[si]
      if (!includeProb && startProb) continue // piso: 一定概率 do golpe inicial não disparou
      const used: Record<string, number> = {}
      const steps: ChainStep[] = []
      // v7.31 R10/R10b: contador de hits de combo da cadeia + FILA de eventos de
      // estado — a chase de combo não consome o evento pendente e pode CAUSAR um
      // estado novo (斑: combo10 → 击退), logo o modelo de estado único vira fila.
      let hits = ss.gain > 0 ? ss.gain : 1
      let drops = 0 // contador GLOBAL de quedas (R3, guarda anti-loop, cap 3)
      const queue: { s: string; clans: string[] }[] = [{ s: start, clans: clansOfIdx[ss.memberIdx] || [] }]
      let guard = 0
      let chainDied = false
      while (queue.length && guard < 500) { // v7.33: 24→500 — o teto velho truncava cadeias legítimas com orçamento profundo (prova H: [AD0047,203,180] b3); o R2/R3 já limitam a cadeia de verdade
        guard++
        const ev = queue.shift()!
        let fired = false
        for (const ch of all) {
          const stateMatch = ch.triggers.includes(ev.s)
          const cth = ch._comboTh
          const comboMatch = cth != null && hits >= cth
          const clanMatch = !!ch._clanAny && (ev.clans || []).includes(ch._clanAny) // v7.33: estado causado por ninja do clã
          if (!stateMatch && !comboMatch && !clanMatch) continue
          const u = used[ch.key] || 0
          if (u >= (ch.times || 1) + extraChaseBudget) continue
          used[ch.key] = u + 1
          const caused = ch.effects.find(e => MOVE_SET.has(e)) || ''
          steps.push({ memberIdx: ch.memberIdx, chase: ch, trigger: stateMatch ? ev.s : clanMatch ? `clan:${ch._clanAny}` : `combo${cth}`, caused })
          const chGain = comboGainOf(ch.des || '')
          hits += chGain > 0 ? chGain : 1
          if (stateMatch) {
            if (caused) queue.push({ s: caused, clans: clansOfIdx[ch.memberIdx] || [] })
          } else {
            // R10b: o evento de estado PERMANECE (volta pra frente da fila) e o
            // estado causado pela chase de combo entra no fim.
            queue.unshift(ev)
            if (caused) queue.push({ s: caused, clans: clansOfIdx[ch.memberIdx] || [] })
          }
          fired = true
          // v7.30 PISO: a chase produziu estado com 一定概率 → se não disparar,
          // o relay seguinte não existe — a cadeia termina NESTE elo (golpe conta).
          if (!includeProb && (ch as { prob?: boolean }).prob) { chainDied = true; break }
          break
        }
        if (chainDied) break
        if (!fired) {
          // QUEDA: 击退 sem perseguidor → o alvo bate no chão e fica 倒地 (elo invisível).
          // v7.54 (31/12) — HIPÓTESE R11 TESTADA E REFUTADA: “大浮空 sem perseguidor cai → 倒地”
          // quebraria o rodapé real [14,35,2] (jogo mostra 3: 一闪→奈落剑→吹飞(FLA)→FIM,
          // sem queda). 小浮空/大浮空 sem perseguidor = o alvo se levanta e a cadeia MORRE.
          if (ev.s === STATE_KB && drops < 3) { drops++; queue.unshift({ s: STATE_KD, clans: ev.clans }) }
        }
      }
      if (steps.length > 0) {
        chains.push({ memberIdx: ss.memberIdx, kind: ss.kind, skillName: ss.name, startState: start, steps, length: steps.length + 1 })
      }
    }
  }
  chains.sort((a, b) => b.length - a.length)
  return chains
}

/**
 * v7.30 — LIMITES DERIVADOS da cadeia (fim da faixa vaga):
 *   max = semântica do preview do jogo (一定概率 incluído) — provada 12/12;
 *   min = piso determinístico (nenhum 一定概率 dispara).
 * O par é exato por construção: cada ponta vem do mesmo autômato com uma
 * hipótese única e declarada, não de estimativa.
 */
export function chainBounds(team: Team, extraChaseBudget = 0, actionOrder: number[] = [0, 1, 2, 3]): { max: number; min: number; hasProb: boolean } {
  const maxC = buildChains(team, extraChaseBudget, actionOrder)
  const minC = buildChains(team, extraChaseBudget, actionOrder, { includeProb: false })
  const max = maxC.length ? maxC[0].length : 0
  const min = minC.length ? minC[0].length : 0
  const hasProb = max !== min
  return { max, min, hasProb }
}

// ---------------- Métricas de equipe ----------------
export interface TeamMetrics {
  maxChain: number; teamHits: number; controlCount: number; dotCount: number
  aoeCount: number; healCount: number; chakraTotal: number; power: number
}
const GRADE_W: Record<string, number> = { SS: 4, S: 3, A: 2, B: 1 }
const gradeW = (g: string) => GRADE_W[g] || 2

const CTRL_EFFECTS = ['40000201', '40000202', '40000203', '40000204', '40000205', '40000206'] // cegueira+paralisia incluídos

export function teamMetrics(team: Team, chains: Chain[]): TeamMetrics {
  const members = [null, ...team.members] // idx0 = líder
  const controls = new Set<string>()
  const dots = new Set<string>()
  let aoe = 0, heal = 0, chakra = 0
  const healRe = /(恢复|治疗|再生|吸血|护盾|生命)/
  const aoeRe = /(小队|全体|\[[2-9]\]体|横排|竖排|全体敌人)/

  // místico do líder
  const lm = team.leader.mystics[team.cfg.mystic]
  if (lm) {
    chakra += lm.chakra || 0
    if (aoeRe.test(lm.des)) aoe++
    if (healRe.test(lm.des)) heal++
    lm.effects.forEach(e => { if (CTRL_EFFECTS.includes(e)) controls.add(e) })
    ;(lm.effects || []).forEach(e => { if (e === '40000101' || e === '40000102') dots.add(e) })
  }
  // membros
  for (const m of team.members) {
    if (!m) continue
    if (aoeRe.test(m.mystic.des)) aoe++
    if (healRe.test(m.mystic.des)) heal++
    chakra += m.mystic.chakra || 0
    m.mystic.effects.forEach(e => {
      if (CTRL_EFFECTS.includes(e)) controls.add(e)
      if (e === '40000101' || e === '40000102') dots.add(e)
    })
    m.chases.forEach(c => (c.allEffects || []).forEach(e => {
      if (CTRL_EFFECTS.includes(e)) controls.add(e)
      if (e === '40000101' || e === '40000102') dots.add(e)
    }))
    m.passives.forEach(p => { if (healRe.test(p.des)) heal++ })
  }
  const maxChain = chains.length ? chains[0].length : 0
  const teamHits = chains.reduce((acc, c) => acc + c.steps.length, 0)
  const power = members.reduce((acc, m, i) => acc + (i === 0 ? 3 : gradeW(m?.grade || 'A')), 0) / 4
  return { maxChain, teamHits, controlCount: controls.size, dotCount: dots.size, aoeCount: aoe, healCount: heal, chakraTotal: chakra, power }
}

// ---------------- Cenários ----------------
export type ScenarioId =
  | 'arena' | 'exam' | 'farm' | 'survival' | 'beginner' | 'fukuru'
  | 'abWolves' | 'kyuubi1' | 'kyuubi2' | 'kyuubi3' | 'phantom' | 'guildboss'
export interface Scenario {
  id: ScenarioId; name: string; icon: string; desc: string
  short?: string // rótulo compacto p/ pills (mobile)
  modes: string[]; tips: string[]
  weights: { chain: number; hits: number; control: number; dot: number; aoe: number; heal: number; chakra: number; power: number }
  gradeCap?: string[] // restrição de raridade p/ iniciante
}
export const SCENARIOS: Scenario[] = [
  {
    id: 'arena', name: 'Duelo (PvP)', icon: '⚔️',
    short: 'Duelo (PvP)',
    desc: 'Arena, Duelo Ranqueado e confrontos contra outros jogadores.',
    modes: ['Arena', 'Duelo Ranqueado', 'Guerra de Vilas', 'Org. Confronto'],
    tips: ['Controle (Imobilizado/Confusão/Selo) decide lutas', 'Cadeias curtas e rápidas com pouco custo de chakra', 'Deixe o iniciador mais rápido com o golpe inicial'],
    weights: { chain: 2.0, hits: 0.7, control: 14, dot: 3, aoe: 2, heal: 4, chakra: 0.35, power: 6 },
  },
  {
    id: 'exam', name: 'Exame Ninja / Chefe', icon: '🏆',
    short: 'Exame / Chefe',
    desc: 'Torre do Exame Ninja, Bosses de mundo e chefes de elite (alvo único).',
    modes: ['Exame Ninja', 'Boss Mundial', 'Elite das Sombras', 'Invasão de Organização'],
    tips: ['Máxima cadeia de perseguições no alvo único', 'Dano concentrado > área', 'Ignição/Veneno escalam bem em lutas longas'],
    weights: { chain: 3.0, hits: 1.2, control: 4, dot: 8, aoe: -1, heal: 3, chakra: 0.15, power: 8 },
  },
  {
    id: 'farm', name: 'PvE / Eventos', icon: '🌀',
    short: 'PvE / Eventos',
    desc: 'Limpeza de fases, elites diários e eventos com vários inimigos.',
    modes: ['Campanha', 'Elite Diário', 'Eventos de Horda', 'Missões Diárias'],
    tips: ['ÓTIMAs em área (小队/全体) limpam ondas inteiras', 'Cadeias com múltiplos alvos rendem estrelas', 'Priorize custo baixo de chakra para virar o round'],
    weights: { chain: 1.6, hits: 0.8, control: 3, dot: 2, aoe: 14, heal: 3, chakra: 0.3, power: 4 },
  },
  {
    id: 'guildboss', name: 'Chefe da Guilda', icon: '🏰',
    short: 'Chefe da Guilda',
    desc: 'Chefe semanal da organização: HP gigante COMPARTILHADO pelos membros — o dano acumulado do time decide a recompensa da semana. ATENÇÃO: NÃO é a GGN (Grande Guerra Ninja) — a GGN é o PVP da guilda (times de 3 lutando por cada espaço, espírito de arena); aqui é o CHEFE único de HP compartilhado.',
    modes: ['Chefe da Organização (HP compartilhado)', 'GGN = PVP de guilda (use Duelo)', 'Invasão da Guilda'],
    tips: ['Dano ACUMULADO rege — sustain para sobreviver os 10 turnos vale tanto quanto dano bruto', 'Veneno/Ignição e crescimento por rodada (Svaha, 仙法) brilham em lutas longas', 'Imune a controle: cadeia de chase + mística frequente é o caminho'],
    weights: { chain: 2.2, hits: 1.0, control: 3, dot: 9, aoe: 0, heal: 6, chakra: 0.2, power: 7 },
  },
  {
    id: 'survival', name: 'Sobrevivência', icon: '🛡️',
    short: 'Sobrevivência',
    desc: 'Prova de Sobrevivência (生存探险 — Exploração de Sobrevivência): várias lutas seguidas com a vida mantida — NINGUÉM pode morrer, resistência e cura seguram o time.',
    modes: ['Prova de Sobrevivência', 'Defesa Infinita', 'Expedições'],
    tips: ['Cura e escudos valem mais que dano bruto', 'Controle evita dano desnecessário entre rounds', 'Veneno/Ignição matam sem gastar recursos'],
    weights: { chain: 1.2, hits: 0.5, control: 10, dot: 6, aoe: 2, heal: 16, chakra: 0.2, power: 4 },
  },
  {
    id: 'beginner', name: 'Conta Nova', icon: '🌱',
    short: 'Conta Nova',
    desc: 'Melhor formação com o pool restrito do começo (B/A que a conta já tem). O teste é a ARENA de iniciante: espelho do meta com iniciativa ida e volta — NÃO a onda de PVE. Para campanha/story, use a aba PvE / Eventos.',
    modes: ['Primeiros dias', 'Conta nova', 'Poucos ninjas'],
    tips: ['O engine escolhe o ABSOLUTO melhor dentro do que a conta possui', 'Time 7 (Naruto/Sasuke/Sakura) é a base perfeita de partida', 'Foque em 1 líder e evolua os talentos dele'],
    weights: { chain: 2.2, hits: 1.0, control: 6, dot: 3, aoe: 5, heal: 6, chakra: 0.3, power: 1 },
    gradeCap: ['B', 'A'],
  },
  {
    id: 'fukuru', name: 'Masmorra do Gato (Fukurukumaru)', icon: '🐱',
    short: 'Gato',
    desc: 'Masmorra do Gato — paga RYOS (dinheiro). NÍVEIS (5 TURNOS): derrotou o gato, acabou (sem score). Liberado o MODO INFINITO (10 TURNOS): o gato VOLTA ao ser derrotado — 10 turnos para o MÁXIMO de dano no chefe de HP gigante (imune a controle), e no topo ainda vem o INFERNO (Purgatório). RANKING SEMANAL paga CUPONS no reset de segunda. Só o combo infinito vence.',
    modes: ['Níveis (5 turnos) → Infinito (10 turnos) → Inferno', 'Infinito = 10 turnos de score', 'Ranking semanal → cupons'],
    tips: ['Combo infinito = autômato fechado: a cadeia volta ao mesmo estado e recomeça com relés sobrando', 'Invocações de limiar (5/10/20/30 combos) convertem volume de hits em dano em área', 'Amplicadores de chase (+N) e crescimento por rodada escalam cada rodada — controle é inútil aqui'],
    weights: { chain: 3.0, hits: 1.4, control: 0.5, dot: 5, aoe: 2, heal: 1, chakra: 0.2, power: 5 },
  },
  {
    id: 'abWolves', name: 'Masmorra do Lobo', icon: '🐺',
    short: 'Lobo',
    desc: 'Masmorra do Lobo — paga COMIDA (no jogo CN é a "prova de EXP": comida é o EXP dos ninjas — não existe masmorra de EXP separada). NÍVEIS (5 TURNOS): derrotou o lobo, acabou (sem score). MODO INFINITO (10 TURNOS): cada lobo abatido é seguido de outro — 10 turnos para abater o MÁXIMO com o time de pé, e no topo ainda vem o INFERNO (Purgatório). RANKING SEMANAL paga CUPONS no reset de segunda. Doutrina BR: carry POR ÚLTIMO, suportes buffando antes.',
    modes: ['Níveis (5 turnos) → Infinito (10 turnos) → Inferno', 'Infinito = 10 turnos de score', 'Ranking semanal → cupons'],
    tips: ['Carry (estilo Gengetsu) entra POR ÚLTIMO: recebe os buffs dos suportes e carrega o placar', 'Matilha batendo junto: quem AGUENTA pontua, não quem mata 1 lobo rápido', 'ÓTIMAs em área atinge o bando inteiro; invocação Panda amplifica o farm (Cão p/ iniciantes)'],
    weights: { chain: 1.8, hits: 1.0, control: 3, dot: 3, aoe: 10, heal: 8, chakra: 0.35, power: 4 },
  },
  {
    id: 'kyuubi1', name: 'Nove-Caudas · Fase 1', icon: '🦊',
    short: 'Nove-Caudas F1',
    desc: 'Batalha das Nove-Caudas (2 tentativas/dia, dano ACUMULADO = recompensa + ranking). AURA da fase 1: dano de PERSEGUIÇÃO +500% — cadeia enorme é o único caminho.',
    modes: ['Fase 1 · chase +500%', 'Dano acumulado', 'Ranking por fase'],
    tips: ['REQUISITO da fase: perseguições em volume — quem tem +chases no time multiplica tudo por 6', 'Ninjas que AUMENTAM perseguições do esquadrão (chase +N) valem ouro aqui', 'Mata a fase 1 rápido: cada fase muda a regra do jogo'],
    weights: { chain: 3.0, hits: 1.4, control: 0.5, dot: 3, aoe: 2, heal: 1, chakra: 0.2, power: 5 },
  },
  {
    id: 'kyuubi2', name: 'Nove-Caudas · Fase 2', icon: '🥊',
    short: 'Nove-Caudas F2',
    desc: 'AURA da fase 2: ATAQUE NORMAL +100% e o chefe fica IMUNE a chase — a cadeia causa ZERO. Times de normais extras (e quem cresce) vencem.',
    modes: ['Fase 2 · normal +100%', 'Imune a chase', 'Troca de doutrina'],
    tips: ['REQUISITO da fase: chase NÃO funciona — leve o time de normais extras', 'Amplicadores de ataque normal (normal +N do esquadrão) dobram o fluxo', 'Suportes que crescem o ataque próprio continuam escalando'],
    weights: { chain: 0.8, hits: 1.6, control: 0.5, dot: 3, aoe: 2, heal: 1, chakra: 0.2, power: 6 },
  },
  {
    id: 'kyuubi3', name: 'Nove-Caudas · Fase 3', icon: '💥',
    short: 'Nove-Caudas F3',
    desc: 'AURA da fase 3: JUTSU MÍSTICO +1000% e imune a chase — estourar o jutsu místico de maior coeficiente (e fazê-lo crescer) é o único caminho para o topo do ranking.',
    modes: ['Fase 3 · jutsu místico +1000%', 'Imune a chase', 'Burst de jutsu místico'],
    tips: ['REQUISITO da fase: jutsu místico de alto coeficiente disparando TODO round', 'Chakra enxuto + recargas baixas mantêm o ritmo de jutsu místico', 'Crescimento (acúmulo) empilha com a aura — cada rodada vale mais'],
    weights: { chain: 1.0, hits: 0.8, control: 0.5, dot: 3, aoe: 2, heal: 2, chakra: 0.1, power: 8 },
  },
  {
    id: 'phantom', name: 'Masmorra dos Ninjas (Phantom)', icon: '🧩',
    short: 'Ninjas (Phantom)',
    desc: 'Masmorra dos Ninjas — paga FRAGMENTOS de ninja. NÍVEIS (5 TURNOS): derrotou, acabou (sem score). MODO INFINITO (10 TURNOS): ondas de elite não param — a próxima entra na hora que cai a anterior, 10 turnos para limpar o MÁXIMO (ideal 1 turno por onda), e no topo ainda vem o INFERNO (Purgatório). RANKING SEMANAL paga CUPONS no reset.',
    modes: ['Níveis (5 turnos) → Infinito (10 turnos) → Inferno', 'Infinito = 10 turnos de score', 'Ranking semanal → cupons'],
    tips: ['Elite com chase de verdade: cadeia e interrupt dos dois lados', 'Limpar a onda no 1º turno mantém a pontuação no teto — tempo é score', 'Fragmentos compram NINJA: priorize os que completam o seu time de farm'],
    weights: { chain: 2.0, hits: 0.8, control: 8, dot: 4, aoe: 6, heal: 6, chakra: 0.25, power: 6 },
  },
]

// ---------------- Recomendador ----------------
export interface TeamResult {
  team: Team; chains: Chain[]; metrics: TeamMetrics
  score: number; reasons: string[]; bestChain: Chain | null
}

function reasonsFor(sc: Scenario, m: TeamMetrics): string[] {
  const r: string[] = []
  if (m.maxChain >= 4) r.push(`Cadeia impressionante de ${m.maxChain} golpes`)
  else if (m.maxChain >= 3) r.push(`Cadeia sólida de ${m.maxChain} golpes`)
  if (m.controlCount >= 2) r.push(`${m.controlCount} fontes de controle (imobilizar/confundir/selar)`)
  if (m.aoeCount >= 2) r.push(`${m.aoeCount} ÓTIMAs em área — limpa ondas`)
  if (m.healCount >= 2) r.push(`${m.healCount} fontes de cura/sustentação`)
  if (m.dotCount >= 1) r.push('Aplica dano contínuo (Ignição/Veneno)')
  if (m.chakraTotal <= 40) r.push('Custo de chakra enxuto — jutsu místico todo round')
  if (m.power >= 3.2) r.push('Poder bruto de elite (graus altos)')
  if (!r.length) r.push('Combinação equilibrada para o cenário')
  return r.slice(0, 4)
}

function scoreOf(sc: Scenario, m: TeamMetrics): number {
  const w = sc.weights
  return Math.round(
    m.maxChain * 10 * w.chain + m.teamHits * 2 * w.hits + m.controlCount * w.control +
    m.dotCount * w.dot + m.aoeCount * w.aoe + m.healCount * w.heal -
    m.chakraTotal * w.chakra + m.power * w.power
  )
}

const COMBINATIONS_CACHE: Record<number, number[][]> = {}
function combinations(n: number, k: number): number[][] {
  if (COMBINATIONS_CACHE[n * 100 + k]) return COMBINATIONS_CACHE[n * 100 + k]
  const res: number[][] = []
  const rec = (start: number, acc: number[]) => {
    if (acc.length === k) { res.push([...acc]); return }
    for (let i = start; i < n; i++) { acc.push(i); rec(i + 1, acc); acc.pop() }
  }
  rec(0, [])
  COMBINATIONS_CACHE[n * 100 + k] = res
  return res
}

export function recommendTeams(ownedIds: string[], scenario: ScenarioId, limit = 6): TeamResult[] {
  const sc = SCENARIOS.find(s => s.id === scenario)!
  let pool = ownedIds.map(id => NINJA_BY_ID[id]).filter(Boolean)
  if (!pool.length) return []
  if (sc.gradeCap) {
    const capped = pool.filter(n => sc.gradeCap!.includes(n.grade))
    if (capped.length >= 6) pool = capped
  }
  // Limita o pool preservando perseguidores e melhores graus
  if (pool.length > 28) {
    pool = [...pool].sort((a, b) =>
      (b.chases.length * 1000 + gradeW(b.grade) * 100 + b.stats.life + b.stats.ninjutsu) -
      (a.chases.length * 1000 + gradeW(a.grade) * 100 + a.stats.life + a.stats.ninjutsu)
    ).slice(0, 28)
  }
  const results: TeamResult[] = []
  const seen = new Set<string>()
  const combos = combinations(pool.length, Math.min(3, pool.length))
  for (const leader of LEADERS) {
    for (const ci of [0, 1, 2]) {
      for (const ni of [0, 1, 2]) {
        for (const mi of [0, 1, 2]) {
          const cfg: LeaderCfg = { mystic: mi, normal: ni, chase: ci, passA: 0, passB: 0 }
          for (const combo of combos) {
            const members = combo.map(i => pool[i])
            if (new Set(members.map(m => m.id)).size !== members.length) continue
            const team: Team = { leader, cfg, members, pet: null, petVariant: 0 }
            const chains = buildChains(team)
            const m = teamMetrics(team, chains)
            const score = scoreOf(sc, m)
            const key = [leader.id, ...members.map(x => x.id).sort(), ci, ni, mi].join('_')
            if (seen.has(key)) continue
            seen.add(key)
            insertResult(results, { team, chains, metrics: m, score, reasons: reasonsFor(sc, m), bestChain: chains[0] || null }, limit, leader.id)
          }
        }
      }
    }
  }
  return results
}
function insertResult(arr: TeamResult[], r: TeamResult, limit: number, leaderId: string) {
  const perLeader = arr.filter(x => x.team.leader.id === leaderId).length
  if (perLeader >= Math.max(2, Math.floor(limit / 2))) return
  arr.push(r)
  arr.sort((a, b) => b.score - a.score)
  if (arr.length > limit * 3) arr.length = limit * 3
  // re-balanceia diversidade após ordenar
  const counts: Record<string, number> = {}
  const final: TeamResult[] = []
  for (const x of arr) {
    const c = counts[x.team.leader.id] || 0
    if (c >= Math.max(2, Math.floor(limit / 2))) continue
    counts[x.team.leader.id] = c + 1
    final.push(x)
    if (final.length >= limit) break
  }
  arr.length = 0
  arr.push(...final)
}

// ---------------- Formações curadas (verificadas nos dados) ----------------
export interface CuratedFormation {
  id: string; name: string; scenario: ScenarioId | 'all'; leaderId: string
  memberIds: string[]; cfg?: Partial<LeaderCfg>; petId?: string
  desc: string; howto: string[]
}
export const CURATED_FORMATIONS: CuratedFormation[] = [
  {
    id: 'team7', name: 'Time 7 Clássico', scenario: 'beginner', leaderId: '63',
    memberIds: ['1', '2', '3'],
    desc: 'A formação perfeita para começar: Naruto, Sasuke e Sakura (Jovem) com o Mestre do Raio. Dano em cadeia desde o dia 1.',
    howto: ['Naruto inicia com Flutuação Baixa (normal)', 'Raio persegue LF→Repulsão (弦月斩)', 'Sakura termina em Flutuação Alta'],
  },
  {
    id: 'raio-furia', name: 'Fúria do Raio', scenario: 'arena', leaderId: '63',
    memberIds: ['46', '2', '20'], cfg: { chase: 0, mystic: 0, normal: 0 },
    desc: 'Loop infinito de perseguições do Raio (×2 por rodada) com Naruto Kurama e Guy. Assassino de PvP.',
    howto: ['Talentos do Raio: 雷光奈落剑 (×2), 一闪, 鬼人 + 无双', 'Comece com 一闪 (Derrubado) para disparar o loop', 'Naruto Kurama fecha com Repulsão→Derrubado'],
  },
  {
    id: 'nevoa', name: 'Névoa Sangrenta', scenario: 'exam', leaderId: '64',
    memberIds: ['7', '72', '38'],
    desc: 'Zabuza + Haku: loop de Repulsão↔Flutuação que triplica golpes no chefe, com cura da Shizune.',
    howto: ['Zabuza persegue Flut. Baixa→Repulsão (2× por rodada)', 'Haku devolve Repulsão→Flut. Baixa', 'Inicie com a normal do líder ou do Zabuza'],
  },
  {
    id: 'muralha', name: 'Muralha de Konoha', scenario: 'exam', leaderId: '66',
    memberIds: ['4', '1', '18'],
    desc: 'A clássica formação de Exame Ninja: Terra tanque + Iruka + Naruto + Asuma. Sólida e barata.',
    howto: ['Terra com 岩拳术·坠 (Derrubado→Flut. Baixa)', 'Asuma inicia com Repulsão e persegue para Derrubado', 'Ideal para fases longas do Exame'],
  },
  {
    id: 'vendaval', name: 'Vendaval de Folhas', scenario: 'farm', leaderId: '62',
    memberIds: ['17', '16', '15'],
    desc: 'Vento com Tenten, Lee e Neji: cadeia de 4+ golpes que varre ondas inteiras de inimigos.',
    howto: ['Normal do Vento inicia em Flut. Baixa', 'Lee (表莲华 ×2) e Neji alternam Flut. Alta↔Derrubado', 'Perfeito para elites e eventos de horda'],
  },
  {
    id: 'marionetes', name: 'Teatro das Marionetes', scenario: 'farm', leaderId: '65',
    memberIds: ['89', '34', '74'],
    desc: 'Chiyo (10 Marionetes) auto-alimenta sua própria cadeia HF↔RP com Kankurō e Sasori.',
    howto: ['Chiyo tem 2 perseguições que se alternam', 'Kankurō abre Derrubado→Flut. Baixa', 'Fogo finaliza com Flut. Alta→Flut. Baixa'],
  },
  {
    id: 'akatsuki-fogo', name: 'Chamas Akatsuki', scenario: 'arena', leaderId: '65',
    memberIds: ['54', '50', '20'],
    desc: 'Itachi (ANBU) + Kimimaro + Guy: pressão constante com Kimimaro perseguindo 2× por rodada.',
    howto: ['Kimimaro persegue Flut. Alta→Repulsão duas vezes', 'Guy converte Repulsão→Flut. Alta', 'Místico do Itachi derruba e abre a cadeia'],
  },
  {
    id: 'controle', name: 'Controle Tático', scenario: 'arena', leaderId: '64',
    memberIds: ['11', '9', '7'],
    desc: 'Ino (Confusão) + Shikamaru (Imobilização) + Zabuza: trava o time inimigo enquanto sangra.',
    howto: ['Místico da Ino confunde o alvo principal', 'Shikamaru imobiliza o second target', 'Zabuza pune com a cadeia de Repulsão'],
  },
  {
    id: 'serpentes', name: 'Serpentes Venenosas', scenario: 'survival', leaderId: '66',
    memberIds: ['126', '33', '93'],
    desc: 'Orochimaru Akatsuki + Anko + Kabuto: veneno empilhado e cura — pesadelo da Sobrevivência.',
    howto: ['Normal do Orochimaru aplica Veneno + Repulsão', 'Anko e Kabuto mantêm a cadeia KD→HF→KD', 'Cura do Kabuto sustenta várias lutas'],
  },
  {
    id: 'cura', name: 'Cura Eterna', scenario: 'survival', leaderId: '64',
    memberIds: ['99', '120', '38'], cfg: { mystic: 2 },
    desc: 'Tsunade + Karin + Shizune com Mestre da Água curandeiro: praticamente imortal.',
    howto: ['Místico do líder: 治活再生术 (cura em área)', 'Tsunade persegue Flut. Baixa→Flut. Alta', 'Karin regenera chakra e vida do time'],
  },
  {
    id: 'sannin', name: 'Sannin Lendários', scenario: 'arena', leaderId: '62',
    memberIds: ['58', '21', '99'],
    desc: 'Jiraiya + Orochimaru + Tsunade: o time dos lendários com cadeia e poder bruto de SS.',
    howto: ['Jiraiya persegue Repulsão→Flut. Baixa (2×)', 'Orochimaru converte Flut. Alta→Derrubado', 'Tsunade arremessa Flut. Baixa→Flut. Alta'],
  },
  {
    id: 'elite-guerra', name: 'Elite da Guerra', scenario: 'exam', leaderId: '63',
    memberIds: ['61', '89', '54'],
    desc: 'Minato (4º Hokage) + Chiyo + Itachi: a formação de burst definitivo para chefes.',
    howto: ['Místico do Minato abre Flut. Alta', 'Chiyo converte para Repulsão', 'Minato fecha Repulsão→Derrubado e o Raio recomeça'],
  },
]

// ---------------- Utilidades ----------------
export const ELEMENT_PT: Record<string, { name: string; color: string }> = {
  'Água': { name: 'Água', color: '#38bdf8' },
  'Fogo': { name: 'Fogo', color: '#f87171' },
  'Vento': { name: 'Vento', color: '#4ade80' },
  'Raio': { name: 'Raio', color: '#facc15' },
  'Terra': { name: 'Terra', color: '#d97706' },
}
export const GRADE_COLOR: Record<string, string> = {
  SS: 'linear-gradient(135deg,#f59e0b,#ef4444)',
  S: 'linear-gradient(135deg,#eab308,#f97316)',
  A: 'linear-gradient(135deg,#8b5cf6,#6366f1)',
  B: 'linear-gradient(135deg,#64748b,#475569)',
}
export function avatarUrl(id: string) {
  return `https://game.gtimg.cn/images/hyrzol/act/a2018ninjaresource/${id}/avatar.png`
}
export function paintingUrl(id: string) {
  return `https://game.gtimg.cn/images/hyrzol/act/a2018ninjaresource/${id}/painting-3.png`
}
export function leaderAvatarUrl(id: string) {
  // v7.15 — CORREÇÃO CONFIRMADA POR INSPEÇÃO VISUAL das 5 fotos do CDN:
  // os sufixos são iniciais PINYIN do elemento: f=Fēng(风 Vento — garota do
  // LEQUE) · l=Léi(雷 Raio — espadachim) · s=Shuǐ(水 Água) · h=Huǒ(火 Fogo —
  // kunai) · t=Tǔ(土 Terra — punhos). O mapa antigo trocava 3 das 5 fotos
  // (Vento com foto da Terra, Fogo com foto da Vento, Terra com foto do Fogo).
  const map: Record<string, string> = {
    '62': 'https://game.gtimg.cn/images/hyrzol/cp/a20181229mnq/person-img-f.png',
    '63': 'https://game.gtimg.cn/images/hyrzol/cp/a20181229mnq/person-img-l.png',
    '64': 'https://game.gtimg.cn/images/hyrzol/cp/a20181229mnq/person-img-s.png',
    '65': 'https://game.gtimg.cn/images/hyrzol/cp/a20181229mnq/person-img-h.png',
    '66': 'https://game.gtimg.cn/images/hyrzol/cp/a20181229mnq/person-img-t.png',
  }
  return map[id] || avatarUrl(id)
}
export const STARTER_PACK = ['1', '2', '3', '4', '9', '11', '13', '14', '15', '16', '17', '12', '10', '35', '34', '72', '38', '120', '47', '33']
