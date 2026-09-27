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
  NINJA_BY_ID, LEADERS, PETS, buildChains, teamMetrics, STARTER_PACK,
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

// ---------------- Configuração da conta (Fase 2) ----------------
/**
 * Estado de conta que o usuário marca em "Minha Conta":
 * - mainLevel: desbloqueia talentos do Main conforme o nível sobe;
 * - unlocked: override manual dos slots de talento (autoridade máxima);
 * - petId: 'none' | 'auto' | id da invocação (Kuchiyose);
 * - petVariant: -1 = escolher a melhor variante automaticamente.
 */
export interface DominusAccount {
  mainLevel: number
  unlocked: { mystic: boolean[]; normal: boolean[]; chase: boolean[] }
  petId: string
  petVariant: number
}

/**
 * Escada de desbloqueio por nível do Main (padrão da comunidade CN — ajuste
 * manual nos toggles de "Minha Conta" tem prioridade sobre estes valores).
 */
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
  // Kuchiyose (invocação)
  petName: string | null
  petVariantIdx: number | null
  petBonus: number
  petChainGain: number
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

/** Candidatos de invocação para o modo auto/fixo. */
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

/** Anexa a melhor invocação ao resultado: recalcade cadeias com cada candidato. */
function attachPet(
  r: DominusResult,
  account: DominusAccount,
): DominusResult {
  const leader = LEADERS.find(l => l.id === r.leaderId)
  if (!leader) return r
  let best = { name: null as string | null, v: null as number | null, bonus: 0, gain: 0, chains: r.chains, metrics: r.metrics }
  for (const cand of petCandidates(account)) {
    if (!cand.petId) continue
    const pet = PETS.find(p => p.id === cand.petId)!
    const team: Team = {
      leader,
      cfg: r.cfg,
      members: r.memberIds.map(id => NINJA_BY_ID[id] || null),
      pet,
      petVariant: cand.variant,
    }
    const chains = buildChains(team)
    if (!chains.length) continue
    const metrics = teamMetrics(team, chains)
    const gain = chains[0].length - (r.metrics.maxChain)
    const hitsGain = metrics.teamHits - r.metrics.teamHits
    const bonus = Math.max(0, gain) * 6 + hitsGain * 1.5
    if (bonus >= best.bonus) {
      best = { name: pet.name, v: cand.variant, bonus, gain: chains[0].length, chains, metrics }
    }
  }
  if (!best.name) return { ...r, petName: null, petVariantIdx: null, petBonus: 0, petChainGain: r.metrics.maxChain }
  const petReason = best.gain > r.metrics.maxChain
    ? `Invocação ${best.name} estende a cadeia para ${best.gain} golpes`
    : `Invocação ${best.name} complementa o ciclo de perseguições`
  return {
    ...r,
    chains: best.chains,
    metrics: best.metrics,
    petName: best.name,
    petVariantIdx: best.v,
    petBonus: Math.round(best.bonus),
    petChainGain: best.gain,
    score: r.score + Math.round(best.bonus),
    bestChain: best.chains[0] || r.bestChain,
    reasons: [petReason, ...r.reasons].slice(0, 6),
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
  account: DominusAccount = DEFAULT_ACCOUNT,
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
  const un = account.unlocked

  for (const leader of leaders) {
    const cfgs: LeaderCfg[] = []
    for (const chase of [0, 1, 2]) for (const mystic of [0, 1, 2]) for (const normal of [0, 1, 2]) {
      if (!un.chase[chase] || !un.mystic[mystic] || !un.normal[normal]) continue // talento ainda bloqueado no nível do Main
      cfgs.push({ mystic, normal, chase, passA: 0, passB: 0 })
    }
    if (!cfgs.length) cfgs.push(DEFAULT_LEADER_CFG)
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
          petName: null,
          petVariantIdx: null,
          petBonus: 0,
          petChainGain: 0,
        })
      }
    }
  }
  results.sort((a, b) => b.score - a.score)
  // Kuchiyose: anexa a melhor invocação nos melhores candidatos (custo controlado)
  const petEnabled = account.petId !== 'none'
  if (petEnabled) {
    const head = results.slice(0, 40)
    const rest = results.slice(40)
    const withPet = head.map(r => attachPet(r, account))
    withPet.sort((a, b) => b.score - a.score)
    results.length = 0
    results.push(...withPet, ...rest)
  }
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
export function bestMainVerdicts(ownedIds: string[], scenario: Scenario, account: DominusAccount = DEFAULT_ACCOUNT): MainVerdict[] {
  const perLeader = optimizeDominus(ownedIds, scenario, 30, 'auto', account)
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
