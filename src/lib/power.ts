// ============================================================
// SISTEMA DOMINUS — MODELO DE PODER (precisão absoluta)
// Quantifica o poder REAL de cada unidade combinando:
//   1. Grau (raridade = teto mecânico do kit)
//   2. Recência de lançamento (power creep — kits novos > kits de 2018)
//   3. Qualidade de kit (chases, ÓTIMA em área, interrupção, CC,
//      custo de chakra, custo de cooldown, estados de cadeia, passivas)
//   4. Meta validada (T1/T2 confirmados nas minerações do projeto:
//      vereditos do intel.json + wave RTN/Hanabi/Teuchi + guias CN)
// Os stats crus NÃO discriminam (mediana 400 em todos os graus —
// API oficial normaliza), portanto o peso deles é zero no modelo.
// ============================================================
import releasesJson from '@/data/releases.json'
import { NINJAS, Ninja, Leader, LeaderCfg, MOVE_SET } from './nol'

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

// ---------------- Meta validada (anti-fake: só o que o projeto confirmou) ----------------
// T1 = carries do meta atual confirmados (vereditos do intel + wave RTN/Hanabi/Teuchi
// + padrões de composição dos guias CN minerados). T2 = elite forte de temporadas passadas.
const META_T1 = new Set([
  '11020001', // Teuchi (SS) — prêmio obrigatório da Expedição S25, kit de nova geração
  '11081101', // Homem Mascarado (Caminho do Ninja) (SS) — alvo do 封印招募, carry de PvP
  '11160201', // Hanabi (Fada) (S) — banner limitado 01/10, kit forte
  '11012801', // Hinata (Caminho do Ninja) (S) — wave 01/09
  '11002111', // Sasuke (Caminho do Ninja) (S)
  '11050201', // Chiyo (10 Marionetes Chikamatsu) (SS) — auto-alimenta a própria cadeia
  '11044301', // Minato [Modo Chakra Kurama] (SS)
  '11044101', // Minato (4º Hokage) (SS) — burst definitivo
  '11109301', // Madara [Máscara Branca] (SS)
  '11129101', // Madara [Fundação de Konoha] (SS)
])
const META_T2 = new Set([
  '11085101', // Itachi [Susanoo] (SS)
  '11031401', // Itachi [Edo Tensei] (SS)
  '11021301', // Orochimaru [Akatsuki] (SS)
  '11031101', // Itachi (SS)
  '11021101', // Orochimaru (SS)
  '11103101', // Mitsuki (A) — chain forte apesar do grau
])

export function metaTier(ingameId: string): 0 | 1 | 2 {
  if (META_T1.has(ingameId)) return 1
  if (META_T2.has(ingameId)) return 2
  return 0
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
}

/** Poder individual 46..190+ — combina grau, kit, recência e meta. */
export function ninjaPower(n: Ninja): KitBreakdown {
  const base = GRADE_BASE[n.grade] ?? 70
  let kit = 0
  kit += Math.min(n.chases.length, 3) * 5 // perseguidor versátil
  const mystic = n.mystic
  const aoe = AOE_RE.test(mystic.des)
  const interrupt = INTERRUPT_RE.test(mystic.des)
  if (aoe) kit += 10
  if (interrupt) kit += 7
  if ((mystic.cooldown ?? 9) <= 1) kit += 6
  if ((mystic.chakra ?? 40) <= 20) kit += 4
  const ctrlKinds = new Set<string>()
  mystic.effects.forEach(e => { if (CTRL_IDS.has(e)) ctrlKinds.add(e) })
  n.chases.forEach(c => (c.allEffects || c.effects || []).forEach(e => { if (CTRL_IDS.has(e)) ctrlKinds.add(e) }))
  kit += Math.min(ctrlKinds.size, 3) * 4
  const starts = [mystic, n.normal].filter(s => (s.effects || []).some(e => MOVE_SET.has(e))).length
  kit += starts * 3 // abre cadeia própria
  kit += Math.min(n.passives.length, 3) * 2
  const dot = [...mystic.effects, ...n.chases.flatMap(c => c.allEffects || c.effects || [])].some(e => DOT_IDS.has(e))
  if (dot) kit += 4
  const recency = recencyBoost(n.ingameId)
  const tier = metaTier(n.ingameId)
  const meta = tier === 1 ? 35 : tier === 2 ? 20 : 0
  const total = base + kit + recency + meta
  return {
    base, kit, recency, meta, total, aoe, interrupt,
    ctrlKinds: ctrlKinds.size,
    carry: tier === 1,
    releaseDate: RELEASE_BY_INGAME.get(n.ingameId) || null,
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
  return { base, kit, recency, meta: 0, total, aoe: false, interrupt: false, ctrlKinds: ctrl.size, carry: false, releaseDate: null }
}

// ---------------- Poder de equipe ----------------
export const POWER_MIN = 95
export const POWER_MAX = 195

export interface TeamPower {
  avg: number // média ponderada (Main ×1.35)
  norm: number // 0..1 contra a população do jogo
  carries: string[] // ingameIds T1 no time
  newest: string | null // ingameId do membro mais recente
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
    if (b.carry) carries.push(m.ingameId)
    if (b.releaseDate && b.releaseDate > newestDate) { newestDate = b.releaseDate; newest = m.ingameId }
  }
  const avg = parts.reduce((a, b) => a + b, 0) / 4
  const norm = Math.max(0, Math.min(1, (avg - POWER_MIN) / (POWER_MAX - POWER_MIN)))
  return { avg: Math.round(avg), norm, carries, newest }
}

/** População completa (usada para calibrar constantes e diagnósticos). */
export const POWER_BY_INGAME: Record<string, number> = Object.fromEntries(
  NINJAS.map(n => [n.ingameId, ninjaPower(n).total]),
)
