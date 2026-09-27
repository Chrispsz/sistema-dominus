// ============================================================
// SISTEMA DOMINUS — MODELO DE PODER v3 (precisão absoluta)
// Quantifica o poder REAL de cada unidade combinando:
//   1. Grau (raridade = teto mecânico do kit — SS compra KEYWORD,
//      não stats: mediana de stats é igual entre graus)
//   2. Recência de lançamento (power creep — kits novos > kits de 2018)
//   3. QUALIDADE DE KIT MEDIDA nas descrições oficiais: multiplicador
//      × alvos (teto de burst), 成长 (auto-escala), amplificadores
//      (追打次数+/五山跳/九面兽), palavras-chave de era (打断/免疫/
//      必中/复活/驱散/刷新), economia de chakra, entrada tardia
//   4. META VALIDADA por dados (meta_tiers.json): T1/T2/T3 com prova
//      citável — a task meta-study diária atualiza o arquivo
//   5. CARRY INDEX (novo v3): "este ninja + o Main sozinhos limpam
//      o campo?" — teto de dano próprio + auto-escala + sustentação
// Os stats crus NÃO discriminam (mediana 400 em todos os graus —
// API oficial normaliza), portanto o peso deles é zero no modelo.
// ============================================================
import releasesJson from '@/data/releases.json'
import metaTiersJson from '@/data/meta_tiers.json'
import { NINJAS, Ninja, Leader, LeaderCfg, MOVE_SET } from './nol'
import { kitOfNinjaCache } from './kitcache'

// ---------------- Recência (power creep) ----------------
const RELEASE_BY_INGAME = new Map<string, string>()
for (const r of releasesJson as unknown as { id?: string; release?: string }[]) {
  if (r.id && r.release) RELEASE_BY_INGAME.set(r.id, r.release)
}

const MS_MONTH = 30.44 * 24 * 3600_000
function monthsSince(date: string): number {
  const t = Date.parse(date + 'T12:00:00Z')
  if (Number.isNaN(t)) return 999
  return (Date.now() - t) / MS_MONTH
}

/** Peso 0..20 — quanto mais novo o kit, mais forte ele é por design (meta do CN). */
export function recencyBoost(ingameId: string): number {
  const d = RELEASE_BY_INGAME.get(ingameId)
  if (!d) return 0
  const m = monthsSince(d)
  if (m <= 6) return 20
  if (m <= 12) return 14
  if (m <= 24) return 8
  if (m <= 36) return 4
  return 0
}

// ---------------- Meta validado (DATA-DRIVEN de meta_tiers.json) ----------------
const TIER_BY_INGAME = new Map<string, 1 | 2 | 3>()
{
  const rows = metaTiersJson as unknown as {
    tiers: Record<string, { id: string; nome: string; porque: string }[]>
  }
  const order: Record<string, 1 | 2 | 3> = { T1: 1, T2: 2, T3: 3 }
  for (const [tier, arr] of Object.entries(rows.tiers || {})) {
    const t = order[tier]
    if (!t) continue
    for (const row of arr || []) if (row.id) TIER_BY_INGAME.set(row.id, t)
  }
}

export type MetaTier = 0 | 1 | 2 | 3
export function metaTier(ingameId: string): MetaTier {
  return TIER_BY_INGAME.get(ingameId) || 0
}

// ---------------- Qualidade de kit ----------------
const AOE_RE = /(小队|全体|\[[2-9]\]体|横排|竖排|全体敌人)/
const INTERRUPT_RE = /(打断|中断|驱散增益|封穴)/
const CTRL_IDS = new Set(['40000201', '40000202', '40000203', '40000204', '40000205', '40000206'])
const DOT_IDS = new Set(['40000101', '40000102'])
const GRADE_BASE: Record<string, number> = { SS: 120, S: 92, A: 64, B: 46 }

export interface KitBreakdown {
  base: number; kit: number; recency: number; meta: number
  total: number; aoe: boolean; interrupt: boolean; ctrlKinds: number
  carry: boolean; releaseDate: string | null
  tier: MetaTier
  burstCeiling: number   // dano máximo de uma cast: dmg% × alvos (%, medida)
  carryIndex: number     // 0..100+ — força de SOLO-CARRY (kit + Main resolve o jogo)
}

/**
 * Poder individual 46..210+ — grau × qualidade medida × recência × meta.
 * Toda parcela vem da descrição oficial (parser kit.ts) ou de dado validado.
 */
export function ninjaPower(n: Ninja): KitBreakdown {
  const base = GRADE_BASE[n.grade] ?? 70
  const k = kitOfNinjaCache(n)
  let kit = 0

  // 1) versatilidade de perseguição
  kit += Math.min(n.chases.length, 3) * 5

  // 2) TETO DE BURST (medido): multiplicador da mística × alvos
  const mystic = k.mystic
  const aoe = AOE_RE.test(n.mystic.des)
  const interrupt = INTERRUPT_RE.test(n.mystic.des)
  const burstCeiling = Math.round(mystic.dmg * Math.max(1, Math.min(mystic.targets, 4)))
  if (burstCeiling >= 400) kit += 14      // ex.: 140% × 3+ alvos — apaga o campo
  else if (burstCeiling >= 260) kit += 10
  else if (burstCeiling >= 160) kit += 6
  if (aoe) kit += 6
  if (interrupt) kit += 7

  // 3) AUTO-ESCALA (成长): kits que crescem sozinhos vencem lutas longas
  if (mystic.growth >= 20) kit += 8
  else if (mystic.growth > 0) kit += 4
  if (k.growthRounds >= 2) kit += 2

  // 4) ECONOMIA DE CHAKRA: mística de custo baixo + cd curto = TODA rodada
  if ((mystic.chakra ?? 40) <= 20 && (mystic.cooldown ?? 9) <= 1) kit += 7
  else if ((mystic.chakra ?? 40) <= 20) kit += 4
  else if ((mystic.cooldown ?? 9) <= 1) kit += 3
  if (mystic.entryCd >= 2) kit -= 3       // entra tarde: perde janelas de rodada

  // 5) PALAVRAS-CHAVE DE ERA (o que a raridade realmente compra)
  const ctrlKinds = new Set<string>()
  mystic.cc.forEach(e => { if (CTRL_IDS.has(e)) ctrlKinds.add(e) })
  k.chases.forEach(c => (c.cc || []).forEach(e => { if (CTRL_IDS.has(e)) ctrlKinds.add(e) }))
  kit += Math.min(ctrlKinds.size, 3) * 4
  const starts = [mystic, k.normal].filter(s => (s.moveStates || []).some(e => MOVE_SET.has(e))).length
  kit += starts * 3 // abre cadeia própria
  kit += Math.min(n.passives.length, 3) * 2
  const dot = [...(mystic.cc || []), ...k.chases.flatMap(c => (c.cc || []))]
    .some(e => DOT_IDS.has(e)) || mystic.dot > 0
  if (dot) kit += 4
  const allFlags = new Set([
    ...(mystic.flags || []),
    ...k.chases.flatMap(c => c.flags || []),
  ])
  if (k.hasInterrupt) kit += 2
  if (k.hasImmune) kit += 5
  if (k.hasCleanse || k.hasRefresh) kit += 5
  if (k.reviveCharges > 0) kit += 5
  if (allFlags.has('truehit')) kit += 4
  if (allFlags.has('lifesteal') || allFlags.has('shield')) kit += 3
  if (k.campDmg) kit += 6                          // 五山跳 — dano de campo
  if (k.onEnemyMysticChaseBonus > 0) kit += 5      // 九面兽
  if (k.aura.chaseBonus > 0 || (mystic.chaseBonusTeam || 0) > 0) kit += 7 // 追打次数+1
  if (k.aura.comboRate > 0 || (mystic.comboRateTeam || 0) > 0) kit += 3   // 连击率
  if (k.extraNormals > 0 || k.aura.normalBonus > 0 || (mystic.normalBonusTeam || 0) > 0) kit += 4

  const recency = recencyBoost(n.ingameId)
  const tier = metaTier(n.ingameId)
  const meta = tier === 1 ? 35 : tier === 2 ? 20 : tier === 3 ? 8 : 0

  // 6) CARRY INDEX — força de solo-carry (0..100+): dano próprio + escala +
  //    sustentação + resposta de era. "Ninja + Main limpam o time sozinhos".
  const sustain =
    (mystic.heal > 0 ? 12 : 0) +
    (allFlags.has('lifesteal') ? 8 : 0) +
    (allFlags.has('shield') ? 6 : 0) +
    (k.reviveCharges > 0 ? 10 : 0) +
    (k.hasImmune ? 10 : 0)
  const era =
    (k.hasInterrupt ? 10 : 0) +
    (allFlags.has('truehit') ? 8 : 0) +
    (k.hasCleanse ? 5 : 0)
  const selfSpeed =
    Math.min(20, (k.extraNormals || 0) * 8) +
    Math.min(15, (k.aura.chaseBonusSelf || 0) * 12) +
    (k.campDmg ? 12 : 0) +
    Math.min(15, (mystic.growth || 0) * 0.5)
  const carryIndex = Math.round(
    Math.min(45, burstCeiling / 12) + sustain + era + selfSpeed +
    (tier === 1 ? 12 : tier === 2 ? 6 : 0),
  )

  const total = base + kit + recency + meta
  return {
    base, kit, recency, meta, total, aoe, interrupt,
    ctrlKinds: ctrlKinds.size,
    carry: tier === 1 || carryIndex >= 55,
    releaseDate: RELEASE_BY_INGAME.get(n.ingameId) || null,
    tier, burstCeiling, carryIndex,
  }
}

// ---------------- Poder de Main ----------------
const LEADER_INGAME: Record<string, string> = {
  '62': '14001101', '63': '14001201', '64': '14001301', '65': '14001401', '66': '14001501',
}

export function leaderPower(leader: Leader, _cfg?: LeaderCfg): KitBreakdown {
  const base = 78 // o Main escala com o jogador (despertar/estrelas/atributos)
  let kit = 6
  const mystic = leader.mystics[0]
  const allMystics = leader.mystics
  if (allMystics.some(m => AOE_RE.test(m.des))) kit += 8
  if (allMystics.some(m => INTERRUPT_RE.test(m.des))) kit += 6
  const ctrl = new Set<string>()
  allMystics.forEach(m => m.effects.forEach(e => { if (CTRL_IDS.has(e)) ctrl.add(e) }))
  leader.chases.forEach(c => (c.allEffects || c.effects || []).forEach(e => { if (CTRL_IDS.has(e)) ctrl.add(e) }))
  kit += Math.min(ctrl.size, 3) * 4
  const starts = allMystics.filter(m => (m.effects || []).some(e => MOVE_SET.has(e))).length +
    leader.normals.filter(m => (m.effects || []).some(e => MOVE_SET.has(e))).length
  kit += Math.min(starts, 4) * 3
  const recency = 8 // Mains acompanham a conta do jogador (despertares)
  const total = base + kit + recency
  return {
    base, kit, recency, meta: 0, total, aoe: false, interrupt: false,
    ctrlKinds: ctrl.size, carry: false, releaseDate: null,
    tier: 0, burstCeiling: 0, carryIndex: 0,
  }
}

// ---------------- Poder de equipe ----------------
export const POWER_MIN = 95
export const POWER_MAX = 195

export interface TeamPower {
  avg: number // média ponderada (Main ×1.35)
  norm: number // 0..1 contra a população do jogo
  carries: string[] // nomes dos T1/solo-carry no time
  newest: string | null // nome do membro mais recente
}

export function teamPowerOf(leader: Leader, members: (Ninja | null)[]): TeamPower {
  const lp = leaderPower(leader).total * 1.35
  const parts: number[] = [lp]
  const carries: string[] = []
  let newest: string | null = null
  let newestDate = ''
  for (const m of members) {
    if (!m) continue
    const b = ninjaPower(m)
    parts.push(b.total)
    if (b.carry) carries.push(m.namePt)
    if (b.releaseDate && b.releaseDate > newestDate) { newestDate = b.releaseDate; newest = m.namePt }
  }
  const avg = parts.reduce((a, b) => a + b, 0) / 4
  const norm = Math.max(0, Math.min(1, (avg - POWER_MIN) / (POWER_MAX - POWER_MIN)))
  return { avg: Math.round(avg), norm, carries, newest }
}

/** População completa (usada para calibrar constantes e diagnósticos). */
export const POWER_BY_INGAME: Record<string, number> = Object.fromEntries(
  NINJAS.map(n => [n.ingameId, ninjaPower(n).total]),
)
