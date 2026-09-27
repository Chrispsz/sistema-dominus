// ============================================================
// SISTEMA DOMINUS — Módulo A: Chase Engine de Permutações
// Calcula TODAS as combinações do pool × posições do Grid 3×3
// × talentos do Main e ranqueia por:
//   1. Chases efetivos (cadeia máxima + golpes de equipe)
//   2. Presença de CC (Selamento, Imobilização, Confusão, Sono, Paralisia)
//   3. Viabilidade F2P (sinergia com unidades simples/iniciais)
// Reutiliza o motor de cadeias espelhado do combo.js oficial.
// ============================================================
import {
  NINJA_BY_ID, LEADERS, buildChains, teamMetrics, STARTER_PACK,
  Team, TeamMetrics, Chain, LeaderCfg, DEFAULT_LEADER_CFG, Scenario,
} from './nol'

// ---------------- Modelo de posições (Grid 3×3) ----------------
// Celulas 0-8; líder fixo no centro (4). Inimigo fica à DIREITA do tabuleiro,
// portanto a coluna direita (2,5,8) é a FRENTE, a central (1,7) o MEIO e a
// esquerda (0,3,6) o FUNDO. A ordem de iniciativa (手位) segue: Main age 1º,
// depois os membros conforme plano sugerido.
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
  const roles: RowRole[] = ['FRENTE', 'MEIO', 'FUNDO']
  let best: MemberFit[] = []
  let bestFit = -1
  const perms = permutations(ninjas)
  for (const p of perms) {
    const [f, m, b] = p
    // frente deve maximizar tanque; fundo maximizar alcance; meio = sobra
    const totalTank = ninjas.reduce((a, n) => a + tankIndex(n.stats), 0)
    const totalRanged = ninjas.reduce((a, n) => a + rangedIndex(n.stats), 0)
    const f1 = totalTank > 0 ? tankIndex(f.stats) / totalTank : 1 / 3   // ~0.33-1.0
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
  // qualidade 0..1: quanto acima do piso teórico (1/3) o arranjo chegou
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

// ---------------- Viabilidade F2P ----------------
const F2P_UNIT: Record<string, number> = { B: 1.0, A: 0.8, S: 0.35, SS: 0.1 }
const STARTER = new Set(STARTER_PACK)

/** 0..1 — quanto maior, mais acessível a equipe é para conta nova/F2P. */
export function f2pScore(leaderGrade: string, memberIds: string[]): number {
  const units = [leaderGrade, ...memberIds.map(id => NINJA_BY_ID[id]?.grade || 'A')]
  const v = units.reduce((acc, g, i) => {
    let s = F2P_UNIT[g] ?? 0.5
    if (i > 0 && STARTER.has(memberIds[i - 1])) s = Math.min(1, s + 0.25)
    return acc + s
  }, 0)
  return v / units.length
}

// ---------------- Resultado ----------------
export interface DominusResult {
  leaderId: string
  memberIds: string[]
  cfg: LeaderCfg
  chains: Chain[]
  metrics: TeamMetrics
  scenarioScore: number
  positionBonus: number
  f2pBonus: number
  score: number
  plan: MemberFit[]
  positionQuality: number
  f2p: number
  reasons: string[]
  bestChain: Chain | null
  chainCount: number // nº de cadeias distintas que o time produz
}

// ---------------- Otimizador principal ----------------
const CC_IDS = ['40000203', '40000204', '40000205', '40000206', '40000202']

function makeTeam(leaderId: string, memberIds: string[], cfg: LeaderCfg): Team {
  const leader = LEADERS.find(l => l.id === leaderId)!
  return {
    leader,
    cfg,
    members: memberIds.map(id => NINJA_BY_ID[id] || null),
    pet: null,
    petVariant: 0,
  }
}

function comboKey(leaderId: string, memberIds: string[], cfg: LeaderCfg) {
  return [leaderId, ...[...memberIds].sort(), cfg.chase, cfg.mystic, cfg.normal].join('|')
}

/**
 * Otimizador DOMINUS: varre o pool, testa permutações de posição e ranqueia.
 * @param ownedIds ids dos ninjas marcados na conta
 * @param scenario cenário com pesos (importado de nol.ts)
 * @param limit resultados retornados
 * @param leaderFilter 'auto' (todos os mains) ou id do main
 */
export function optimizeDominus(
  ownedIds: string[],
  scenario: Scenario,
  limit = 8,
  leaderFilter: string = 'auto',
): DominusResult[] {
  let pool = ownedIds.map(id => NINJA_BY_ID[id]).filter(Boolean)
  if (pool.length < 3) return []
  if (scenario.gradeCap) {
    const capped = pool.filter(n => scenario.gradeCap!.includes(n.grade))
    if (capped.length >= 6) pool = capped
  }
  if (pool.length > 22) {
    pool = [...pool]
      .sort((a, b) =>
        (b.chases.length * 1000 + (b.stats.life + b.stats.ninjutsu)) -
        (a.chases.length * 1000 + (a.stats.life + a.stats.ninjutsu)))
      .slice(0, 22)
  }
  const leaders = leaderFilter === 'auto' ? LEADERS : LEADERS.filter(l => l.id === leaderFilter)
  const results: DominusResult[] = []
  const seen = new Set<string>()
  const combos = kCombinations(pool.map(p => p.id), 3)

  for (const leader of leaders) {
    const cfgs: LeaderCfg[] = []
    for (const chase of [0, 1, 2]) for (const mystic of [0, 1, 2]) for (const normal of [0, 1, 2]) {
      cfgs.push({ mystic, normal, chase, passA: 0, passB: 0 })
    }
    for (const combo of combos) {
      for (const cfg of cfgs) {
        const key = comboKey(leader.id, combo, cfg)
        if (seen.has(key)) continue
        seen.add(key)
        const team = makeTeam(leader.id, combo, cfg)
        const chains = buildChains(team)
        if (!chains.length) continue // sem sinergia de perseguição nenhuma
        const metrics = teamMetrics(team, chains)
        const scenarioScore = domScore(scenario, metrics, chains.length)
        const { plan, quality } = solvePositions(combo)
        const positionBonus = Math.round(quality * 10)
        const f2p = f2pScore(leader.grade, combo)
        const f2pBonus = Math.round(f2p * (scenario.id === 'beginner' ? 26 : 9))
        const score = scenarioScore + positionBonus + f2pBonus
        results.push({
          leaderId: leader.id,
          memberIds: combo,
          cfg,
          chains,
          metrics,
          scenarioScore,
          positionBonus,
          f2pBonus,
          score,
          plan,
          positionQuality: quality,
          f2p,
          reasons: dominusReasons(metrics, chains.length, f2p, plan),
          bestChain: chains[0] || null,
          chainCount: chains.length,
        })
      }
    }
  }
  results.sort((a, b) => b.score - a.score)
  // Diversidade: máx. 3 por main no topo, sem repetir o trio de membros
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

function domScore(sc: Scenario, m: TeamMetrics, chainCount: number): number {
  const w = sc.weights
  return Math.round(
    m.maxChain * 10 * w.chain +
    m.teamHits * 2 * w.hits +
    m.controlCount * w.control +
    m.dotCount * w.dot +
    m.aoeCount * w.aoe +
    m.healCount * w.heal -
    m.chakraTotal * w.chakra +
    m.power * w.power +
    chainCount * 1.5, // variedade de aberturas também pontua
  )
}

function dominusReasons(m: TeamMetrics, chainCount: number, f2p: number, plan: MemberFit[]): string[] {
  const r: string[] = []
  if (m.maxChain >= 8) r.push(`Combo devastador: ${m.maxChain} golpes encadeados`)
  else if (m.maxChain >= 5) r.push(`Combo forte: ${m.maxChain} golpes encadeados`)
  else if (m.maxChain >= 3) r.push(`Combo funcional: ${m.maxChain} golpes`)
  if (m.controlCount >= 2) r.push(`${m.controlCount} tipos de CC (selar/imobilizar/confundir/paralisar)`)
  if (chainCount >= 8) r.push(`${chainCount} aberturas de cadeia diferentes — difícil de prever`)
  if (m.aoeCount >= 2) r.push('Múltiplas ÓTIMAs em área')
  if (m.healCount >= 2) r.push('Sustentação de cura presente')
  if (m.dotCount >= 1) r.push('Dano contínuo (Ignição/Veneno)')
  if (f2p >= 0.75) r.push('100% viável F2P com unidades simples')
  else if (f2p >= 0.5) r.push('Maioria F2P — poucas unidades raras')
  const front = plan.find(p => p.role === 'FRENTE')
  if (front && m.maxChain >= 4) r.push('Posicionamento otimizado: tanque na frente, alcance no fundo')
  return r.slice(0, 5)
}

// ---------------- Melhor Main (overall / F2P) ----------------
export interface MainVerdict {
  leaderId: string
  bestScore: number
  avgTopScore: number
  f2pAvg: number
  maxChain: number
}

/** Roda o otimizador em modo leve (teto de grade reduzido) e resume cada Main. */
export function bestMainVerdicts(ownedIds: string[], scenario: Scenario): MainVerdict[] {
  const perLeader = optimizeDominus(ownedIds, scenario, 30, 'auto')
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
      f2pAvg: top.reduce((a, r) => a + r.f2p, 0) / Math.max(1, top.length),
      maxChain: Math.max(...top.map(r => r.metrics.maxChain), 0),
    }
  }).sort((a, b) => b.bestScore - a.bestScore)
}

// ---------------- Utilidades de grafo ----------------
function kCombinations(ids: string[], k: number): string[][] {
  const res: string[][] = []
  const rec = (start: number, acc: string[]) => {
    if (acc.length === k) { res.push([...acc]); return }
    for (let i = start; i < ids.length; i++) { acc.push(ids[i]); rec(i + 1, acc); acc.pop() }
  }
  rec(0, [])
  return res
}

export const DEFAULT_CFG = DEFAULT_LEADER_CFG
