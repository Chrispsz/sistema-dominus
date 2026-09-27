// ============================================================
// SISTEMA DOMINUS — Módulo A: Chase Engine de Permutações v5
// MATEMÁTICA ABSOLUTA: 3 estágios.
//   Estágio 1 — TODAS as triplas do pool (até C(40,3)) × 5 mains:
//     teto de cadeia (autômato de perseguições, todos os talentos)
//     + poder → sobrevivem quem pode vencer (cadeia OU elite OU carry).
//   Estágio 2 — varredura COMPLETA de talentos do Main nas
//     sobreviventes (score heurístico = pré-filtro honesto).
//   Estágio 3 — SIMULAÇÃO DE BATALHA DETERMINÍSTICA dos melhores
//     contra o adversário de referência do cenário (espelho do
//     meta / chefe / onda / desgaste / GATO DO DINHEIRO 福禄丸).
//     A nota final é DOMINADA pela simulação (máx 136/250):
//     dano real por multiplicadores oficiais, autômato de estados,
//     contador de combo, gatilhos de invocação, CC, cura, 打断.
//   PRINCÍPIO: ZERO viés de aquisição. ZERO opinião. Toda nota
//   é função determinística dos dados da conta — mesmo input,
//   mesmo ranking, SEMPRE (resultado único e definitivo).
// ============================================================
import {
  NINJA_BY_ID, LEADERS, PETS, buildChains, teamMetrics,
  Team, TeamMetrics, Chain, LeaderCfg, DEFAULT_LEADER_CFG, Scenario, MOVE_SET, Leader, Ninja,
} from './nol'
import { ninjaPower, leaderPower, TeamPower } from './power'
import { SimReport, simulateBattle, scaleStats } from './sim'
import {
  buildOurs, buildMirror, buildBoss, buildWave, buildAttrition, buildMoneyCat,
  scenarioScore,
} from './scenarios'
import { parseNinjaKit, parseLeaderKit, UnitKit } from './kit'

// ---------------- Modelo de posições (Grid OFICIAL 1-9) ----------------
// Regra oficial (guia CN de 布阵 + simulador da comunidade):
//   células 1,2,3 = FRENTE (agem primeiro) · 4,5,6 = MEIO · 7,8,9 = FUNDO
//   O NÚMERO da célula é o slot de ação ("mov1, mov2...") dentro da rodada.
//   Guia: "2号位…适合站肉类" → tanque na célula 2 (centro da frente);
//   abridor com 打断 na célula 1 (corta a 奥义 inimiga primeiro).
export type RowRole = 'FRENTE' | 'MEIO' | 'FUNDO'

export const ROW_CELLS: Record<RowRole, number[]> = {
  FRENTE: [1, 2, 3],
  MEIO: [4, 5, 6],
  FUNDO: [7, 8, 9],
}

export const ROW_DESC: Record<RowRole, string> = {
  FRENTE: 'Células 1-2-3: agem PRIMEIRO (mov1-3). Tanque no Nº2 (guia oficial), abridor de 打断 no Nº1',
  MEIO: 'Células 4-5-6: segunda onda de ação. Main padrão no Nº5 (centro)',
  FUNDO: 'Células 7-8-9: agem por último. Curandeiro no Nº9 (cura após o dano), apoio/buffer no Nº7',
}

const tankIndex = (s: { life: number; defense: number }) => s.life + s.defense * 1.4
const rangedIndex = (s: { ninjutsu: number; resistance: number }) => s.ninjutsu + s.resistance

export interface MemberFit { cell: number; mov: number; role: RowRole; id: string; fitNote: string }

export interface FormationPlan {
  plan: MemberFit[]                       // 3 membros: célula oficial + mov
  leaderCell: number
  leaderMov: number
  leaderNote: string
  order: { name: string; cell: number; mov: number }[]  // ordem de ação completa (mov1→mov4)
  quality: number
}

/**
 * Distribui Main + 3 membros nas células OFICIAIS 1-9 e deriva a ordem
 * de ação (mov1-mov4). Regras da comunidade/guia oficial:
 *   · tanque → célula 2 (centro da frente)
 *   · abridor com 打断 → célula 1 (age primeiro e corta a 奥义 inimiga)
 *   · apoio/cura → fundo (cura no Nº9: age depois do dano)
 *   · Main no centro (Nº5), exceto se ele for o único abridor → Nº1
 */
export function solveFormation(leader: Leader, memberIds: string[]): FormationPlan {
  const ninjas = memberIds.map(id => NINJA_BY_ID[id]).filter(Boolean)
  const empty: FormationPlan = { plan: [], leaderCell: 5, leaderMov: 2, leaderNote: '', order: [], quality: 0 }
  if (ninjas.length < 3) return empty

  const kits = new Map(ninjas.map(n => [n.id, kitOfNinja(n)]))
  const isSupport = (n: (typeof ninjas)[number]) => {
    const k = kits.get(n.id)!
    return k.hasCleanse || k.hasRefresh || k.mystic.heal > 0 || k.aura.comboRate > 0 || k.aura.normalBonus > 0
  }
  const hasInterrupt = (n: (typeof ninjas)[number]) => kits.get(n.id)!.hasInterrupt
  // Main: 打断 pode vir de QUALQUER talento de mística desbloqueável
  const leaderInterrupt = leader.mystics.some(m => /打断|中断|封穴/.test(m.des || ''))

  // papel por fileira: frente = tanque (não-apoio), fundo = apoio/alcance, meio = restante
  const sorted = [...ninjas]
  const tank = [...sorted].filter(n => !isSupport(n)).sort((a, b) => tankIndex(b.stats) - tankIndex(a.stats))[0]
    || [...sorted].sort((a, b) => tankIndex(b.stats) - tankIndex(a.stats))[0]
  const supporters = sorted.filter(n => isSupport(n))
  const back = supporters.length
    ? supporters.sort((a, b) => rangedIndex(b.stats) - rangedIndex(a.stats))[0]
    : [...sorted].filter(n => n.id !== tank.id).sort((a, b) => rangedIndex(b.stats) - rangedIndex(a.stats))[0]
  const mid = sorted.find(n => n.id !== tank.id && n.id !== back.id)
  if (!mid) return empty

  // células (com oficinas de troca Main↔frente quando o Main é o único abridor)
  const memberInterrupt = hasInterrupt(tank) || hasInterrupt(mid) || hasInterrupt(back)
  let leaderCell = 5
  if (leaderInterrupt && !memberInterrupt) leaderCell = 1 // Main corta a 奥义 inimiga primeiro

  const entries: { n: (typeof ninjas)[number]; role: RowRole }[] = [
    { n: tank, role: 'FRENTE' }, { n: mid, role: 'MEIO' }, { n: back, role: 'FUNDO' },
  ]
  const used = new Set<number>([leaderCell])
  const pick = (role: RowRole, prefer: number[]): number => {
    for (const c of prefer) if (!used.has(c)) { used.add(c); return c }
    return 0
  }
  const plan: { n: (typeof ninjas)[number]; role: RowRole; cell: number; note: string }[] = []
  for (const e of entries) {
    let cell: number
    let note: string
    if (e.role === 'FRENTE') {
      // Main ficou na célula 1 → tanque vai para o 2 (guia); senão abridor 1 / tanque 2
      if (leaderCell === 1) { cell = pick('FRENTE', [2, 3]); note = 'Tanque da frente (Nº2 do guia oficial)' }
      else if (hasInterrupt(e.n)) { cell = pick('FRENTE', [1, 2]); note = 'Abridor: 打断 na célula 1 (mov1)' }
      else { cell = pick('FRENTE', [2, 1, 3]); note = `Tanque da equipe (vida+def ${Math.round(tankIndex(e.n.stats))})` }
    } else if (e.role === 'MEIO') {
      cell = pick('MEIO', [4, 6]) // age antes do Main (Nº5): buffs/abertura primeiro
      note = 'Segunda onda: prepara e pressiona antes do Main'
    } else {
      cell = pick('FUNDO', isSupport(e.n) ? [9, 7] : [7, 8, 9])
      note = isSupport(e.n) ? 'Apoio no fundo (Nº9: cura após o dano)' : `Longo alcance (nin+res ${Math.round(rangedIndex(e.n.stats))})`
    }
    plan.push({ n: e.n, role: e.role, cell, note })
  }
  if (plan.some(p => !p.cell)) return empty

  // ordem de ação = número da célula (1 age primeiro)
  const all = [
    { name: leader.namePt, cell: leaderCell },
    ...plan.map(p => ({ name: p.n.namePt, cell: p.cell })),
  ].sort((a, b) => a.cell - b.cell)
  const movOf = (cell: number) => all.findIndex(a => a.cell === cell) + 1
  const leaderNote = leaderCell === 1
    ? 'Main abridor: 打断 na célula 1 (mov1 do esquadrão)'
    : 'Main no centro (Nº5) — pela regra oficial 1-3 frente · 4-6 meio · 7-9 fundo'

  return {
    plan: plan.map(p => ({ cell: p.cell, mov: movOf(p.cell), role: p.role, id: p.n.id, fitNote: p.note })),
    leaderCell,
    leaderMov: movOf(leaderCell),
    leaderNote,
    order: all.map(a => ({ name: a.name, cell: a.cell, mov: all.findIndex(x => x.cell === a.cell) + 1 })),
    quality: 0.75,
  }
}

// ---------------- Conta + escada de talento ----------------
export interface DominusAccount {
  mainLevel: number
  unlocked: { mystic: boolean[]; normal: boolean[]; chase: boolean[] }
  petId: string
  petVariant: number
}

export const TALENT_LADDER = {
  normal: [1, 20, 45],
  chase: [1, 15, 40],
  mystic: [1, 25, 50],
} as const

export function unlockedAtLevel(level: number): DominusAccount['unlocked'] {
  return {
    normal: TALENT_LADDER.normal.map(lv => level >= lv),
    chase: TALENT_LADDER.chase.map(lv => level >= lv),
    mystic: TALENT_LADDER.mystic.map(lv => level >= lv),
  }
}

export const DEFAULT_ACCOUNT: DominusAccount = {
  mainLevel: 30,
  unlocked: unlockedAtLevel(30),
  petId: 'auto',
  petVariant: -1,
}

// ---------------- Resultado ----------------
export interface ScoreBreakdown {
  sim: number; power: number; combo: number; cc: number; utility: number
  position: number; chakra: number; pet: number
}

export interface DominusResult {
  leaderId: string
  memberIds: string[]
  cfg: LeaderCfg
  chains: Chain[]
  metrics: TeamMetrics
  score: number
  breakdown: ScoreBreakdown
  powerAvg: number
  powerNorm: number
  carries: string[]
  plan: MemberFit[]
  leaderCell: number
  leaderMov: number
  order: { name: string; cell: number; mov: number }[]
  positionQuality: number
  reasons: string[]
  bestChain: Chain | null
  chainCount: number
  petName: string | null
  petVariantIdx: number | null
  petBonus: number
  petChainGain: number
  sim: SimReport | null
  simScore: number
}

// ---------------- Pesos por cenário (nova geração) ----------------
// minChain = cadeia mínima p/ sobreviver à poda em cenários de cadeia;
// carries T1 e times de elite sempre passam (burst/individualidade).
const DOM_W: Record<string, { power: number; combo: number; cc: number; util: number; minChain: number }> = {
  arena:    { power: 1.00, combo: 0.85, cc: 1.40, util: 0.80, minChain: 4 },
  exam:     { power: 1.00, combo: 1.30, cc: 0.60, util: 0.55, minChain: 5 },
  farm:     { power: 0.85, combo: 0.80, cc: 0.55, util: 1.60, minChain: 3 },
  survival: { power: 0.85, combo: 0.65, cc: 1.10, util: 1.90, minChain: 3 },
  beginner: { power: 1.00, combo: 0.90, cc: 0.80, util: 1.00, minChain: 3 },
  // Gato: corrida de dano contra boneco imune a CC — raridade pesa MENOS que
  // volume de cadeia (o guia oficial chama 汉 de "必备" aqui; poder dele é só "S")
  fukuru:   { power: 0.55, combo: 1.60, cc: 0.30, util: 0.70, minChain: 5 },
}

const weightsFor = (sc: Scenario) => DOM_W[sc.id] || DOM_W.arena

function makeBreak(
  w: ReturnType<typeof weightsFor>, tp: TeamPower, m: TeamMetrics,
  chainCount: number, positionQuality: number, sim0: number,
): ScoreBreakdown {
  const comboN = Math.min(m.maxChain, 12) / 12
  const ccN = Math.min(m.controlCount, 6) / 6
  const aoeN = Math.min(m.aoeCount, 4) / 4
  const sustainN = Math.min(m.healCount + m.dotCount * 0.5, 4) / 4
  const utilN = Math.min(1, 0.45 * aoeN + 0.55 * sustainN)
  const varN = Math.min(chainCount, 10) / 10
  return {
    // A SIMULAÇÃO REGE (até 136/250): batalha determinística real
    sim: Math.round(Math.min(200, sim0) * 0.68),
    power: Math.round(60 * w.power * tp.norm),
    combo: Math.round(30 * w.combo * (0.85 * Math.pow(comboN, 0.75) + 0.15 * varN)),
    cc: Math.round(20 * w.cc * ccN),
    utility: Math.round(14 * w.util * utilN),
    position: Math.round(8 * positionQuality),
    chakra: -Math.round(6 * Math.min(1, m.chakraTotal / 120)),
    pet: 0, // preenchido pelo attachPet
  }
}
const sumBreak = (b: ScoreBreakdown) =>
  b.sim + b.power + b.combo + b.cc + b.utility + b.position + b.chakra + b.pet

// ---------------- Estágio 3: SIMULAÇÃO (a verdade final) ----------------
const SIM_CANDIDATES = 140
const SIM_PER_LEADER = 40 // cota por Main: evita que o viés de PODER pré-sim
// expulse times com amplificadores (poder médio menor, dano de EQUIPE maior)

function avgStatsOf(pool: Ninja[]): { life: number; attack: number; defense: number; ninjutsu: number; resistance: number } {
  if (!pool.length) return { life: 80, attack: 80, defense: 80, ninjutsu: 80, resistance: 80 }
  const acc = { life: 0, attack: 0, defense: 0, ninjutsu: 0, resistance: 0 }
  for (const n of pool) {
    acc.life += n.stats.life; acc.attack += n.stats.attack; acc.defense += n.stats.defense
    acc.ninjutsu += n.stats.ninjutsu; acc.resistance += n.stats.resistance
  }
  const k = pool.length
  return {
    life: acc.life / k, attack: acc.attack / k, defense: acc.defense / k,
    ninjutsu: acc.ninjutsu / k, resistance: acc.resistance / k,
  }
}

export function simLine(sc: string, r: SimReport): string {
  if (sc === 'fukuru')
    return `⚔️ SIM: ${Math.round(r.enemyHpLostPct)}% do Gato em ${r.rounds} rodadas · ${r.petTriggers} gatilhos de invocação · pico ${r.comboPeak} combos${r.campReleases > 0 ? ` · 五山跳 ×${r.campReleases}` : ''}${r.chaseBonusRounds > 0 ? ` · 追打+1 em ${r.chaseBonusRounds} rodadas` : ''}`
  if (sc === 'exam')
    return r.enemyAlive > 0
      ? `⚔️ SIM: chefe a ${Math.round(100 - r.enemyHpLostPct)}% de vida após ${r.rounds} rodadas`
      : `⚔️ SIM: chefe morto em ${r.ttk} rodadas · ${Math.round(100 - r.ourHpLostPct)}% da vida preservada`
  if (sc === 'farm')
    return `⚔️ SIM: onda limpa em ${r.ttk} rodadas · ${r.enemyAlive === 0 ? 'varredura total' : `${r.enemyAlive} inimigos de pé`}`
  if (sc === 'survival')
    return `⚔️ SIM: ${Math.round(100 - r.ourHpLostPct)}% da vida após ${r.rounds} rodadas · ${r.ourAlive}/4 de pé`
  return `⚔️ SIM: margem ${Math.round(r.enemyHpLostPct - r.ourHpLostPct)}%${r.enemyAlive === 0 ? ` · vitória em ${r.ttk} rodadas` : ''}`
}

/** Roda a batalha determinística do cenário contra o adversário de referência. */
function runScenarioSims(sc: string, side: ReturnType<typeof buildOurs>, avg: ReturnType<typeof avgStatsOf>): SimReport {
  if (sc === 'exam') return simulateBattle(side, buildBoss(avg))
  if (sc === 'farm') return simulateBattle(side, buildWave(avg))
  if (sc === 'survival') return simulateBattle(side, buildAttrition(avg))
  if (sc === 'fukuru') return simulateBattle(side, buildMoneyCat(avg))
  return simulateBattle(side, buildMirror(avg, false)) // arena/beginner (nós primeiro)
}

// ---------------- Estágio 1: teto de cadeia (união de talentos) ----------------
interface UnionEval { max: number; openings: number }

/** Há fonte de 追打次数+N no time? (mística de buff ou aura passiva) */
function hasChaseTeamBonus(leader: Leader, members: (Ninja | null)[]): number {
  let bonus = 0
  if (leader.mystics.some(m => /追打次数/.test(m.des || ''))) bonus = 1
  for (const m of members) {
    if (!m) continue
    const k = kitOfNinja(m)
    if ((k.mystic.chaseBonusTeam || 0) > 0 || k.aura.chaseBonus > 0 || k.onEnemyMysticChaseBonus > 0) bonus = 1
  }
  return bonus
}

function unionChainEval(leader: Leader, members: (Ninja | null)[], un: DominusAccount['unlocked']): UnionEval {
  // relés: todos os chases do líder desbloqueados + chases dos membros
  // ORÇAMENTO DINÂMICO: 追打次数+1 dobra o orçamento de TODAS as perseguições
  const chaseBonus = hasChaseTeamBonus(leader, members)
  const relays: { triggers: string[]; effects: string[]; times: number }[] = []
  leader.chases.forEach((c, i) => { if (un.chase[i] !== false) relays.push({ triggers: c.triggers, effects: c.effects.filter(e => MOVE_SET.has(e)), times: (c.times || 1) + chaseBonus }) })
  members.forEach(m => m?.chases.forEach(c => relays.push({ triggers: c.triggers, effects: c.effects.filter(e => MOVE_SET.has(e)), times: (c.times || 1) + chaseBonus })))

  // aberturas: místicas/normais desbloqueadas do líder + dos membros
  const starts: string[] = []
  leader.mystics.forEach((m, i) => { if (un.mystic[i] !== false) m.effects.forEach(e => { if (MOVE_SET.has(e)) starts.push(e) }) })
  leader.normals.forEach((n, i) => { if (un.normal[i] !== false) n.effects.forEach(e => { if (MOVE_SET.has(e)) starts.push(e) }) })
  members.forEach(m => {
    if (!m) return
    m.mystic.effects.forEach(e => { if (MOVE_SET.has(e)) starts.push(e) })
    m.normal.effects.forEach(e => { if (MOVE_SET.has(e)) starts.push(e) })
  })

  let max = 0
  let openings = 0
  const seenOpens = new Set<string>()
  for (const start of starts) {
    let cur = start
    let len = 1
    let guard = 0
    const used: Record<string, number> = {}
    while (MOVE_SET.has(cur) && guard < 14) {
      guard++
      const idx = relays.findIndex(r =>
        r.triggers.includes(cur) && (used[`${r.triggers.join()}|${r.effects.join()}`] || 0) < r.times)
      if (idx < 0) break
      const r = relays[idx]
      used[`${r.triggers.join()}|${r.effects.join()}`] = (used[`${r.triggers.join()}|${r.effects.join()}`] || 0) + 1
      cur = r.effects.find(e => MOVE_SET.has(e)) || ''
      len++
    }
    if (len - 1 > 0) {
      max = Math.max(max, len)
      if (!seenOpens.has(start)) { seenOpens.add(start); openings++ }
    }
  }
  return { max, openings }
}

// ---------------- Otimizador principal ----------------
const POOL_CAP = 40
const SURVIVOR_CAP = 800

// Cache global de kits (parse é caro: 346 ninjas × mística/normal/chases/passivas)
const KIT_CACHE = new Map<string, UnitKit>()
function kitOfNinja(n: Ninja): UnitKit {
  let k = KIT_CACHE.get(n.id)
  if (!k) { k = parseNinjaKit(n); KIT_CACHE.set(n.id, k) }
  return k
}

/**
 * CLASSES DE ESPECIALISTAS (v3):
 *  · AMPLIFICADOR — multiplicador de EQUIPE (追打次数+1, 连击率 aura,
 *    普攻次数+1, 五山跳/dano de campo, 九面兽): o valor do time não cabe
 *    no poder individual. COTA PRÓPRIA — nunca disputa com SS de suporte.
 *  · SUPORTE — 刷新/驱散: cota menor.
 * Sem isto, o 汉[五尾人柱力] (P112) perdia a cota para 93 SS com 驱散
 * no texto e NUNCA entrava nas composições do Fukurukumaro.
 */
function isAmplifier(n: Ninja): boolean {
  const k = kitOfNinja(n)
  if ((k.mystic.chaseBonusTeam || 0) > 0 || k.aura.chaseBonus > 0 || k.aura.chaseBonusSelf > 0) return true
  if (k.aura.comboRate > 0 || k.aura.normalBonus > 0) return true
  if (k.onEnemyMysticChaseBonus > 0 || k.campDmg) return true
  const md = n.mystic?.des || ''
  return md.includes('追打次数') || md.includes('连击率') || md.includes('普攻次数')
}
function isSupportSpec(n: Ninja): boolean {
  if (isAmplifier(n)) return false
  const k = kitOfNinja(n)
  return k.hasRefresh || k.hasCleanse
}
const AMPLIFIER_CAP = 18
const SUPPORT_CAP = 6

/** Impacto de EQUIPE do amplificador (decide a cota — não é poder individual). */
function amplifierImpact(n: Ninja): number {
  const k = kitOfNinja(n)
  return (k.mystic.chaseBonusTeam || 0) * 100 +
    (k.aura.chaseBonus > 0 ? 90 : 0) +
    (k.campDmg ? 80 : 0) +
    (k.onEnemyMysticChaseBonus > 0 ? 60 : 0) +
    (k.aura.normalBonus > 0 ? 40 : 0) +
    (k.mystic.normalBonusTeam || 0) * 30 +
    (k.aura.chaseBonusSelf > 0 ? 25 : 0) +
    (k.aura.comboRate || 0) * 1.5 +
    (k.mystic.comboRateTeam || 0) * 1.2 +
    ninjaPower(n).total * 0.2
}

/**
 * Passivas do Main escolhidas POR REGRA de cenário (substitui varredura
 * exaustiva ×9 — decisão documentada, determinística e barata).
 */
function chooseLeaderPassives(leader: Leader, scId: string): { passA: number; passB: number } {
  const score = (p: { des: string } | undefined): number => {
    const des = p?.des || ''
    let s = 0
    if (/恢复\[\d+\]查克拉/.test(des)) s += scId === 'fukuru' || scId === 'exam' ? 5 : 3 // 红莲绽放: combustível de 奥义
    if (/忍术吸血和/.test(des)) s += scId === 'fukuru' || scId === 'exam' ? 4 : 2      // 忍术支援: +15% 忍术 do time
    if (/第\[3\]回合/.test(des) && /驱散/.test(des)) s += scId === 'survival' ? 6 : 1  // 治愈之舞
    if (/每回合进行\[\d+\]次普攻/.test(des)) s += scId === 'arena' ? 3 : 1             // 鬼人
    if (/冷却/.test(des)) s += 1                                                        // 红莲秘传
    if (/免疫/.test(des)) s += scId === 'arena' ? 2 : 1
    return s
  }
  const bestA = leader.passivesA?.map((p, i) => ({ i, s: score(p) + (i === 0 ? 0.5 : 0) })).sort((a, b) => b.s - a.s)[0]
  const bestB = leader.passivesB?.map((p, i) => ({ i, s: score(p) + (i === 0 ? 0.5 : 0) })).sort((a, b) => b.s - a.s)[0]
  return { passA: bestA?.i || 0, passB: bestB?.i || 0 }
}

function makeTeam(leaderId: string, memberIds: string[], cfg: LeaderCfg): Team {
  const leader = LEADERS.find(l => l.id === leaderId)!
  return { leader, cfg, members: memberIds.map(id => NINJA_BY_ID[id] || null), pet: null, petVariant: 0 }
}

function petCandidates(account: DominusAccount): { petId: string | null; variant: number }[] {
  if (account.petId === 'none') return [{ petId: null, variant: 0 }]
  if (account.petId === 'auto') {
    const out: { petId: string; variant: number }[] = []
    for (const p of PETS) for (let v = 0; v < p.variants.length; v++) out.push({ petId: p.id, variant: v })
    return out
  }
  const p = PETS.find(x => x.id === account.petId)
  if (!p) return [{ petId: null, variant: 0 }]
  if (account.petVariant >= 0 && p.variants[account.petVariant]) return [{ petId: p.id, variant: account.petVariant }]
  return p.variants.map((_, v) => ({ petId: p.id, variant: v }))
}

const CTRL_IDS = new Set(['40000201', '40000202', '40000203', '40000204', '40000205', '40000206'])

function attachPet(r: DominusResult, account: DominusAccount): DominusResult {
  const leader = LEADERS.find(l => l.id === r.leaderId)
  if (!leader) return r
  let best: { name: string | null; v: number | null; bonus: number; gain: number; chains: Chain[]; metrics: TeamMetrics } =
    { name: null, v: null, bonus: 0, gain: r.metrics.maxChain, chains: r.chains, metrics: r.metrics }
  for (const cand of petCandidates(account)) {
    if (!cand.petId) continue
    const pet = PETS.find(p => p.id === cand.petId)!
    const team: Team = { leader, cfg: r.cfg, members: r.memberIds.map(id => NINJA_BY_ID[id] || null), pet, petVariant: cand.variant }
    const chains = buildChains(team)
    if (!chains.length) continue
    const metrics = teamMetrics(team, chains)
    const v = pet.variants[cand.variant]
    const petCtrl = new Set((v?.effects || []).filter(e => CTRL_IDS.has(e))).size
    const gain = chains[0].length - r.metrics.maxChain
    const hitsGain = metrics.teamHits - r.metrics.teamHits
    const bonus = Math.max(0, gain) * 5 + Math.max(0, hitsGain) * 1 + petCtrl * 4
    if (bonus >= best.bonus) best = { name: pet.name, v: cand.variant, bonus, gain: chains[0].length, chains, metrics }
  }
  if (!best.name) return r
  const breakdown = { ...r.breakdown, pet: Math.round(best.bonus) }
  const petReason = best.gain > r.metrics.maxChain
    ? `Invocação ${best.name} estende a cadeia para ${best.gain} golpes`
    : `Invocação ${best.name} complementa o ciclo (CC/dano extra)`
  return {
    ...r,
    chains: best.chains,
    metrics: best.metrics,
    petName: best.name,
    petVariantIdx: best.v,
    petBonus: Math.round(best.bonus),
    petChainGain: best.gain,
    breakdown,
    score: sumBreak(breakdown),
    bestChain: best.chains[0] || r.bestChain,
    reasons: [petReason, ...r.reasons].slice(0, 6),
  }
}

/**
 * Otimizador DOMINUS v4 — busca exaustiva em 2 estágios, score centrado em PODER.
 * Decisão 100% por dados reais da conta: nível do Main, pool, habilidades, movesets.
 */
export function optimizeDominus(
  ownedIds: string[],
  scenario: Scenario,
  limit = 8,
  leaderFilter: string = 'auto',
  account: DominusAccount = DEFAULT_ACCOUNT,
): DominusResult[] {
  let pool = ownedIds.map(id => NINJA_BY_ID[id]).filter(Boolean)
  if (pool.length < 3) return []
  if (scenario.gradeCap) {
    const capped = pool.filter(n => scenario.gradeCap!.includes(n.grade))
    if (capped.length >= 6) pool = capped
  }
  const w = weightsFor(scenario)

  // CAP INTELIGENTE: corte por PODER absoluto + UNIÃO DE ESPECIALISTAS.
  // Amplificadores (汉/黑土/惠比寿…), suporte e dano de campo entram SEMPRE:
  // seu valor é de EQUIPE e o poder individual subestima (antes: Han nunca
  // entrava nas composições do Fukurukumaro).
  if (pool.length > POOL_CAP) {
    const byPower = [...pool].sort((a, b) => ninjaPower(b).total - ninjaPower(a).total)
    const base = byPower.slice(0, POOL_CAP)
    const baseIds = new Set(base.map(n => n.id))
    const amplifiers = byPower
      .filter(n => !baseIds.has(n.id) && isAmplifier(n))
      .sort((a, b) => amplifierImpact(b) - amplifierImpact(a))
      .slice(0, AMPLIFIER_CAP)
    const ampIds = new Set(amplifiers.map(n => n.id))
    const supports = byPower.filter(n => !baseIds.has(n.id) && !ampIds.has(n.id) && isSupportSpec(n)).slice(0, SUPPORT_CAP)
    pool = [...base, ...amplifiers, ...supports]
  }

  const leaders = leaderFilter === 'auto' ? LEADERS : LEADERS.filter(l => l.id === leaderFilter)
  const un = account.unlocked
  const results: DominusResult[] = []
  const trioIds = pool.map(p => p.id)
  const combos = kCombinations(trioIds, Math.min(3, trioIds.length))

  // Cache por trio: soma de poder dos MEMBROS (Main tratado por líder), carries
  const powerCache = new Map<string, { memberSum: number; carries: string[]; newest: string | null }>()
  const trioInfo = (combo: string[]) => {
    const key = [...combo].sort().join('+')
    let v = powerCache.get(key)
    if (!v) {
      const members = combo.map(id => NINJA_BY_ID[id]).filter(Boolean)
      let memberSum = 0
      const carries: string[] = []
      let newest: string | null = null
      let newestDate = ''
      for (const m of members) {
        const b = ninjaPower(m)
        memberSum += b.total
        if (b.carry) carries.push(m.namePt)
        if (b.releaseDate && b.releaseDate > newestDate) { newestDate = b.releaseDate; newest = m.namePt }
      }
      v = { memberSum, carries, newest }
      powerCache.set(key, v)
    }
    return v
  }

  for (const leader of leaders) {
    const lpTotal = leaderPower(leader).total
    // ---- ESTÁGIO 1: sobreviventes por teto de cadeia / poder / carry
    const survivors: { combo: string[]; union: UnionEval; tp: TeamPower }[] = []
    for (const combo of combos) {
      const members = combo.map(id => NINJA_BY_ID[id] || null)
      const info = trioInfo(combo)
      const tp: TeamPower = {
        avg: Math.round((lpTotal * 1.35 + info.memberSum) / 4),
        norm: 0,
        carries: info.carries,
        newest: info.newest,
      }
      tp.norm = Math.max(0, Math.min(1, (tp.avg - 95) / 100))
      const union = unionChainEval(leader, members, un)
      const keep = union.max >= w.minChain || tp.norm >= 0.62 || info.carries.length > 0
      if (keep) survivors.push({ combo, union, tp })
    }
    survivors.sort((a, b) =>
      (b.union.max * 8 + b.tp.norm * 120) - (a.union.max * 8 + a.tp.norm * 120))
    const shortlist = survivors.slice(0, SURVIVOR_CAP)

    // ---- ESTÁGIO 2: varredura completa de talentos nas sobreviventes
    const mysticIdx = [0, 1, 2].filter(i => un.mystic[i])
    const chaseIdx = [0, 1, 2].filter(i => un.chase[i])
    const normalsHaveStates = leader.normals.some((n, i) => un.normal[i] && n.effects.some(e => MOVE_SET.has(e)))
    const normalIdx = normalsHaveStates ? [0, 1, 2].filter(i => un.normal[i]) : [un.normal.findIndex(Boolean) >= 0 ? un.normal.findIndex(Boolean) : 0]
    for (const s of shortlist) {
      const info = trioInfo(s.combo)
      const formation = solveFormation(leader, s.combo)
      const chaseBonus = hasChaseTeamBonus(leader, s.combo.map(id => NINJA_BY_ID[id] || null))
      let bestForTrio: DominusResult | null = null
      for (const mi of mysticIdx) for (const ci of chaseIdx) for (const ni of normalIdx) {
        const cfg: LeaderCfg = { mystic: mi, normal: ni, chase: ci, passA: 0, passB: 0 }
        const team = makeTeam(leader.id, s.combo, cfg)
        const chains = buildChains(team, chaseBonus)
        if (!chains.length) continue
        const metrics = teamMetrics(team, chains)
        const breakdown = makeBreak(w, s.tp, metrics, chains.length, formation.quality, 0)
        const r: DominusResult = {
          leaderId: leader.id,
          memberIds: s.combo,
          cfg,
          chains,
          metrics,
          score: sumBreak(breakdown),
          breakdown,
          powerAvg: s.tp.avg,
          powerNorm: s.tp.norm,
          carries: info.carries,
          plan: formation.plan,
          leaderCell: formation.leaderCell,
          leaderMov: formation.leaderMov,
          order: formation.order,
          positionQuality: formation.quality,
          reasons: dominusReasons(w, s.tp, metrics, chains.length, formation.plan),
          bestChain: chains[0] || null,
          chainCount: chains.length,
          petName: null,
          petVariantIdx: null,
          petBonus: 0,
          petChainGain: 0,
          sim: null,
          simScore: 0,
        }
        if (!bestForTrio || r.score > bestForTrio.score) bestForTrio = r
      }
      if (bestForTrio) results.push(bestForTrio)
    }
  }

  results.sort((a, b) => b.score - a.score)
  if (account.petId !== 'none') {
    // ⚠️ BUG HISTÓRICO CORRIGIDO: results.length=0 ANTES de results.slice(40)
    // deixava só 40 resultados vivos — o Estágio 3 nunca simulou mais que 40
    // candidatos (v2.5–v2.7). Agora o rabo é preservado.
    const rest40 = results.slice(40)
    const head40 = results.slice(0, 40).map(r => attachPet(r, account))
    head40.sort((a, b) => b.score - a.score)
    results.length = 0
    results.push(...head40, ...rest40)
  }

  // ---- ESTÁGIO 3: SIMULAÇÃO DE BATALHA (domina a nota final) ----
  // Seleção por COTA de Main + topo global: cada líder manda seus melhores
  // candidatos para o simulador (senão o viés de poder pré-sim esconde
  // arquétipos de equipe como o 汉[五尾] do Gato).
  const topPool = [...pool].sort((a, b) => ninjaPower(b).total - ninjaPower(a).total).slice(0, Math.min(24, pool.length))
  const avg = avgStatsOf(topPool)
  const byLeaderForSim: Record<string, DominusResult[]> = {}
  results.forEach(r => { (byLeaderForSim[r.leaderId] = byLeaderForSim[r.leaderId] || []).push(r) })
  const specIds = new Set(pool.filter(n => isAmplifier(n) || isSupportSpec(n)).map(n => n.id))
  const simSet = new Set<DominusResult>()
  for (const arr of Object.values(byLeaderForSim)) {
    arr.slice(0, SIM_PER_LEADER).forEach(r => simSet.add(r))
    // top-20 de trios com especialistas (ordem pré-sim)
    arr.filter(r => r.memberIds.some(id => specIds.has(id))).slice(0, 20).forEach(r => simSet.add(r))
  }
  // GARANTIA POR ESPECIALISTA: o MELHOR trio de cada especialista em cada Main
  // vai ao simulador — amplificador (汉[五尾]), dano de campo, suporte: nenhum
  // arquétipo de equipe pode ficar sem teste por viés de poder pré-sim.
  for (const sid of specIds) {
    for (const arr of Object.values(byLeaderForSim)) {
      const best = arr.find(r => r.memberIds.includes(sid))
      if (best) simSet.add(best)
    }
  }
  results.slice(0, 60).forEach(r => simSet.add(r))
  const head = [...simSet].map(r => {
    const leader = LEADERS.find(l => l.id === r.leaderId)
    if (!leader) return r
    const members = r.memberIds.map(id => NINJA_BY_ID[id] || null)
    // células oficiais 1-9 vindas da formação + passivas do Main por regra de cenário
    const cells = members.map(m => {
      const f = m ? r.plan.find(p => p.id === m.id) : null
      return f ? f.cell : 5
    })
    const pass = chooseLeaderPassives(leader, scenario.id)
    const cfgWithPass = { ...r.cfg, passA: pass.passA, passB: pass.passB }
    const pet = r.petName ? PETS.find(p => p.name === r.petName) || null : null
    const side = buildOurs({
      leader, cfg: cfgWithPass, members, cells, leaderCell: r.leaderCell,
      mainLevel: account.mainLevel,
      pet, petVariant: r.petVariantIdx ?? 0,
    })
    const report = runScenarioSims(scenario.id, side, avg)
    let sim0 = scenarioScore(scenario.id, report)
    if (scenario.id === 'beginner') {
      const mirrored = scenarioScore('beginner', simulateBattle(side, buildMirror(avg, true)))
      sim0 = Math.round((sim0 + mirrored) / 2) // iniciativa nos dois sentidos
    }
    const breakdown = makeBreak(w, { avg: r.powerAvg, norm: r.powerNorm, carries: r.carries, newest: null }, r.metrics, r.chainCount, r.positionQuality, sim0)
    const ampReasons = amplifierReasons(members, leader, cfgWithPass, report)
    return {
      ...r,
      cfg: cfgWithPass,
      sim: report,
      simScore: sim0,
      breakdown: { ...breakdown, pet: r.petBonus },
      reasons: [simLine(scenario.id, report), ...ampReasons, ...r.reasons].slice(0, 7),
    }
  })
  head.forEach(h => { h.score = sumBreak(h.breakdown) })
  head.sort((a, b) => b.score - a.score)
  const rest = results.filter(r => !simSet.has(r))
  results.length = 0
  results.push(...head, ...rest)

  // Diversidade: máx. 3 por main, trio único
  const perLeader: Record<string, number> = {}
  const perTrio = new Set<string>()
  const final: DominusResult[] = []
  for (const r of results) {
    const trio = [...r.memberIds].sort().join('+')
    if (perTrio.has(trio)) continue
    const c = perLeader[r.leaderId] || 0
    if (c >= 3) continue
    perLeader[r.leaderId] = c + 1
    perTrio.add(trio)
    final.push(r)
    if (final.length >= limit) break
  }
  return final
}

/** Motivos de AMPLIFICADOR (v3): o que o poder individual nunca mostrou. */
function amplifierReasons(
  members: (Ninja | null)[], leader: Leader, cfg: LeaderCfg, report: SimReport,
): string[] {
  const r: string[] = []
  let chaseTeam = 0
  let comboAura = 0
  let campName: string | null = null
  for (const m of members) {
    if (!m) continue
    const k = kitOfNinja(m)
    const mt = k.mystic.chaseBonusTeam || 0
    if (mt > 0) chaseTeam += mt
    if (k.onEnemyMysticChaseBonus > 0) r.push(`⚡ ${m.namePt.split(' (')[0]}: +${k.onEnemyMysticChaseBonus} 追打 ao time após a 奥义 inimiga (九面兽)`)
    if (k.campDmg) campName = m.namePt.split(' (')[0]
    comboAura += k.aura.comboRate
  }
  const lk = parseLeaderKit(leader, cfg)
  if (lk.mystic.chaseBonusTeam) chaseTeam += lk.mystic.chaseBonusTeam
  if (report.chaseBonusRounds > 0 && chaseTeam > 0) r.push(`⚡ Amplificador: 追打次数+${chaseTeam} em ${report.chaseBonusRounds} rodadas — a CADEIA INTEIRA dispara ${1 + chaseTeam}× mais`)
  if (campName && report.campReleases > 0) r.push(`🐱 五山跳 de ${campName} liberado ${report.campReleases}× — dano total em TODO o campo inimigo`)
  if (comboAura > 0) r.push(`🎯 连击率 +${comboAura}% de aura passiva para o esquadrão`)
  if (lk.leaderPassive && lk.leaderPassive.chakraPerRound > 0) r.push(`🜂 ${lk.leaderPassive.name}: +${lk.leaderPassive.chakraPerRound} chakra/rodada — 奥义 TODA rodada`)
  else if (lk.leaderPassive && lk.leaderPassive.teamNinPct > 0) r.push(`🜂 ${lk.leaderPassive.name}: +${lk.leaderPassive.teamNinPct}% 忍术 do esquadrão`)
  return r.slice(0, 3)
}

function dominusReasons(
  w: ReturnType<typeof weightsFor>, tp: TeamPower, m: TeamMetrics,
  chainCount: number, plan: MemberFit[],
): string[] {
  const r: string[] = []
  // PODER primeiro — é o rei do score
  if (tp.avg >= 180) r.push(`Poder de fogo ABSOLUTO (média ${tp.avg}) — topo do jogo`)
  else if (tp.avg >= 165) r.push(`Núcleo forte da geração atual (média ${tp.avg})`)
  if (tp.carries.length >= 1) r.push(`⭐ Carry do meta no núcleo (${tp.carries.length})`)
  if (m.maxChain >= 8) r.push(`Combo devastador: ${m.maxChain} golpes encadeados`)
  else if (m.maxChain >= 5) r.push(`Combo forte: ${m.maxChain} golpes encadeados`)
  else if (m.maxChain >= 3) r.push(`Combo funcional: ${m.maxChain} golpes`)
  if (m.controlCount >= 2) r.push(`${m.controlCount} tipos de CC real (paralisar/selar/imobilizar/confundir)`)
  if (chainCount >= 8) r.push(`${chainCount} aberturas de cadeia — imprevisível`)
  if (m.aoeCount >= 2) r.push('Múltiplas ÓTIMAs em área')
  if (m.healCount >= 2) r.push('Sustentação de cura presente')
  if (m.dotCount >= 1) r.push('Dano contínuo (Ignição/Veneno)')
  const front = plan.find(p => p.role === 'FRENTE')
  if (front && m.maxChain >= 4) r.push('Tanque na frente · alcance no fundo')
  return r.slice(0, 6)
}

// ---------------- Melhor Main ----------------
export interface MainVerdict {
  leaderId: string
  bestScore: number
  avgTopScore: number
  maxChain: number
  powerAvg: number
}

export function bestMainVerdicts(
  ownedIds: string[], scenario: Scenario, account: DominusAccount = DEFAULT_ACCOUNT,
  precomputed?: DominusResult[],
): MainVerdict[] {
  const perLeader = precomputed ?? optimizeDominus(ownedIds, scenario, 30, 'auto', account)
  const byLeader: Record<string, DominusResult[]> = {}
  perLeader.forEach(r => {
    byLeader[r.leaderId] = byLeader[r.leaderId] || []
    byLeader[r.leaderId].push(r)
  })
  return Object.entries(byLeader).map(([leaderId, rs]) => {
    const top = rs.slice(0, 5)
    return {
      leaderId,
      bestScore: rs[0]?.score || 0,
      avgTopScore: Math.round(top.reduce((a, r) => a + r.score, 0) / Math.max(1, top.length)),
      maxChain: Math.max(...top.map(r => r.metrics.maxChain), 0),
      powerAvg: Math.round(top.reduce((a, r) => a + r.powerAvg, 0) / Math.max(1, top.length)),
    }
  }).sort((a, b) => b.bestScore - a.bestScore)
}

// ---------------- Utilidades ----------------
function kCombinations(ids: string[], k: number): string[][] {
  const res: string[][] = []
  const rec = (start: number, acc: number[]) => {
    if (acc.length === k) { res.push(acc.map(i => ids[i])); return }
    for (let i = start; i < ids.length; i++) { acc.push(i); rec(i + 1, acc); acc.pop() }
  }
  rec(0, [])
  return res
}

export const DEFAULT_CFG = DEFAULT_LEADER_CFG
