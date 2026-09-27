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
  scenarioScore, Row,
} from './scenarios'

// ---------------- Modelo de posições (Grid 3×3) ----------------
export type RowRole = 'FRENTE' | 'MEIO' | 'FUNDO'

export const ROW_CELLS: Record<RowRole, number[]> = {
  FRENTE: [2, 5, 8],
  MEIO: [1, 7],
  FUNDO: [0, 3, 6],
}

export const ROW_DESC: Record<RowRole, string> = {
  FRENTE: 'Coluna da frente: absorve os ataques corpo-a-corpo — coloque o mais tanque',
  MEIO: 'Coluna central: iniciador versátil ou segundo alvo de foco',
  FUNDO: 'Fundo: unidades de longo alcance, cura e controle — longe do corpo-a-corpo',
}

const tankIndex = (s: { life: number; defense: number }) => s.life + s.defense * 1.4
const rangedIndex = (s: { ninjutsu: number; resistance: number }) => s.ninjutsu + s.resistance

export interface MemberFit { cell: number; role: RowRole; id: string; fitNote: string }

/** Escolhe a melhor distribuição de 3 membros entre FRENTE/MEIO/FUNDO. */
export function solvePositions(memberIds: string[]): { plan: MemberFit[]; quality: number } {
  const ninjas = memberIds.map(id => NINJA_BY_ID[id]).filter(Boolean)
  if (ninjas.length < 3) return { plan: [], quality: 0 }
  let best: MemberFit[] = []
  let bestFit = -1
  const perms = permutations(ninjas)
  for (const p of perms) {
    const [f, m, b] = p
    const totalTank = ninjas.reduce((a, n) => a + tankIndex(n.stats), 0)
    const totalRanged = ninjas.reduce((a, n) => a + rangedIndex(n.stats), 0)
    const f1 = totalTank > 0 ? tankIndex(f.stats) / totalTank : 1 / 3
    const f2 = totalRanged > 0 ? rangedIndex(b.stats) / totalRanged : 1 / 3
    const fit = f1 * 0.62 + f2 * 0.38
    if (fit > bestFit) {
      bestFit = fit
      best = [
        { cell: ROW_CELLS.FRENTE[1], role: 'FRENTE', id: f.id, fitNote: `Tanque da equipe (vida+def ${Math.round(tankIndex(f.stats))})` },
        { cell: ROW_CELLS.MEIO[0], role: 'MEIO', id: m.id, fitNote: 'Iniciador versátil / segundo foco' },
        { cell: ROW_CELLS.FUNDO[1], role: 'FUNDO', id: b.id, fitNote: `Longo alcance (nin+res ${Math.round(rangedIndex(b.stats))})` },
      ]
    }
  }
  const quality = Math.max(0, Math.min(1, (bestFit - 0.38) / 0.5))
  return { plan: best, quality }
}

function permutations<T>(arr: T[]): T[][] {
  if (arr.length <= 1) return [arr]
  const out: T[][] = []
  arr.forEach((item, i) => {
    const rest = [...arr.slice(0, i), ...arr.slice(i + 1)]
    permutations(rest).forEach(p => out.push([item, ...p]))
  })
  return out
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
  fukuru:   { power: 0.90, combo: 1.45, cc: 0.30, util: 0.70, minChain: 5 },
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
    return `⚔️ SIM: ${Math.round(r.enemyHpLostPct)}% do Gato em ${r.rounds} rodadas · ${r.petTriggers} gatilhos de invocação · pico ${r.comboPeak} combos`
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

function unionChainEval(leader: Leader, members: (Ninja | null)[], un: DominusAccount['unlocked']): UnionEval {
  // relés: todos os chases do líder desbloqueados + chases dos membros
  const relays: { triggers: string[]; effects: string[]; times: number }[] = []
  leader.chases.forEach((c, i) => { if (un.chase[i] !== false) relays.push({ triggers: c.triggers, effects: c.effects.filter(e => MOVE_SET.has(e)), times: c.times || 1 }) })
  members.forEach(m => m?.chases.forEach(c => relays.push({ triggers: c.triggers, effects: c.effects.filter(e => MOVE_SET.has(e)), times: c.times || 1 })))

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

  // CAP INTELIGENTE: corte por PODER absoluto (nunca por nº de chases — isso
  // expulsava carries do meta). Triplas fora do teto não podem vencer.
  if (pool.length > POOL_CAP) {
    pool = [...pool]
      .sort((a, b) => ninjaPower(b).total - ninjaPower(a).total)
      .slice(0, POOL_CAP)
  }

  const leaders = leaderFilter === 'auto' ? LEADERS : LEADERS.filter(l => l.id === leaderFilter)
  const un = account.unlocked
  const results: DominusResult[] = []
  const trioIds = pool.map(p => p.id)
  const combos = kCombinations(trioIds, Math.min(3, trioIds.length))

  // Cache por trio: soma de poder dos MEMBROS (Main tratado por líder), posições, carries
  const powerCache = new Map<string, { memberSum: number; quality: number; plan: ReturnType<typeof solvePositions>['plan']; carries: string[]; newest: string | null }>()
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
      const { plan, quality } = solvePositions(combo)
      v = { memberSum, quality, plan, carries, newest }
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
      let bestForTrio: DominusResult | null = null
      for (const mi of mysticIdx) for (const ci of chaseIdx) for (const ni of normalIdx) {
        const cfg: LeaderCfg = { mystic: mi, normal: ni, chase: ci, passA: 0, passB: 0 }
        const team = makeTeam(leader.id, s.combo, cfg)
        const chains = buildChains(team)
        if (!chains.length) continue
        const metrics = teamMetrics(team, chains)
        const breakdown = makeBreak(w, s.tp, metrics, chains.length, info.quality, 0)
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
          plan: info.plan,
          positionQuality: info.quality,
          reasons: dominusReasons(w, s.tp, metrics, chains.length, info.plan),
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
  // Kuchiyose: melhor invocação nos candidatos do topo
  if (account.petId !== 'none') {
    const head40 = results.slice(0, 40).map(r => attachPet(r, account))
    head40.sort((a, b) => b.score - a.score)
    results.length = 0
    results.push(...head40, ...results.slice(40))
  }

  // ---- ESTÁGIO 3: SIMULAÇÃO DE BATALHA (domina a nota final) ----
  const topPool = [...pool].sort((a, b) => ninjaPower(b).total - ninjaPower(a).total).slice(0, Math.min(24, pool.length))
  const avg = avgStatsOf(topPool)
  const head = results.slice(0, SIM_CANDIDATES).map(r => {
    const leader = LEADERS.find(l => l.id === r.leaderId)
    if (!leader) return r
    const members = r.memberIds.map(id => NINJA_BY_ID[id] || null)
    const rows: Row[] = members.map(m => {
      const f = m ? r.plan.find(p => p.id === m.id) : null
      return (f ? (f.role === 'FRENTE' ? 0 : f.role === 'MEIO' ? 1 : 2) : 1) as Row
    })
    const pet = r.petName ? PETS.find(p => p.name === r.petName) || null : null
    const side = buildOurs({
      leader, cfg: r.cfg, members, rows, mainLevel: account.mainLevel,
      pet, petVariant: r.petVariantIdx ?? 0,
    })
    const report = runScenarioSims(scenario.id, side, avg)
    let sim0 = scenarioScore(scenario.id, report)
    if (scenario.id === 'beginner') {
      const mirrored = scenarioScore('beginner', simulateBattle(side, buildMirror(avg, true)))
      sim0 = Math.round((sim0 + mirrored) / 2) // iniciativa nos dois sentidos
    }
    const breakdown = makeBreak(w, { avg: r.powerAvg, norm: r.powerNorm, carries: r.carries, newest: null }, r.metrics, r.chainCount, r.positionQuality, sim0)
    return {
      ...r,
      sim: report,
      simScore: sim0,
      breakdown: { ...breakdown, pet: r.petBonus },
      reasons: [simLine(scenario.id, report), ...r.reasons].slice(0, 6),
    }
  })
  head.forEach(h => { h.score = sumBreak(h.breakdown) })
  head.sort((a, b) => b.score - a.score)
  const rest = results.slice(SIM_CANDIDATES)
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
