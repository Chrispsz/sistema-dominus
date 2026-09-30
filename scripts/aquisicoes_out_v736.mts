// ============================================================
// DOMINUS v7.36 — AQUISIÇÕES DE OUTUBRO: Hanabi (Fada) vs Sasuke (Jovem),
// Hinata (CDN), e baú SS: Homem Mascarado (CDN/Menma) vs Mū (2º Tsuchikage).
// Conta: Main 15, SEM invocação, pool dos 15 marcados.
// Cenários SEM gradeCap (farm/arena/exam) — a aba beginner (B/A) exclui S/SS por régua.
// Uso: bun scripts/aquisicoes_out_v736.mts
// ============================================================
import { SCENARIOS, LEADERS, NINJA_BY_ID } from '../src/lib/nol'
import type { LeaderCfg } from '../src/lib/nol'
import { optimizeDominus, unlockedAtLevel, DEFAULT_ACCOUNT, RUN_STATS } from '../src/lib/dominus'

const BASE = ['1', '2', '3', '6', '9', '10', '11', '12', '13', '14', '15', '16', '17', '34', '35']
const CAND = {
  'AD0003': 'Hanabi (Fada)',
  'AD0005': 'Hinata (CDN)',
  'AD0006': 'Homem Mascarado (CDN)',
  'AD0001': 'Mū (2º Tsuchikage)',
  '50': 'Kimimaro',
}

const acc = (level: number) => ({
  ...DEFAULT_ACCOUNT, mainLevel: level, unlocked: unlockedAtLevel(level),
  petId: 'none' as const, petVariant: -1, farmInfinite: false,
})

const short = (id: string) => (NINJA_BY_ID[id]?.namePt ?? id).replace(/ \(Jovem\)/, '')
const star = (id: string, marks: Set<string>) => (marks.has(id) ? '★' : '') + short(id)

async function run(tag: string, pool: string[], scId: string, level: number, marks: string[]) {
  const sc = SCENARIOS.find(s => s.id === scId)!
  const res = await optimizeDominus(pool, sc, 3, 'auto', acc(level))
  const markSet = new Set(marks)
  const base1 = res[0]
  const inTop = (r: typeof base1) => r.memberIds.filter(id => markSet.has(id)).map(id => CAND[id as keyof typeof CAND] || id)
  console.log(`  [${tag}] #1 SCORE ${base1.score} · SIM ${base1.simScore} · combo ${base1.metrics.maxChain}${inTop(base1).length ? ` · ★${inTop(base1).join('+')} NO TIME` : ' · ★fora do top'}`)
  const l = LEADERS.find(x => x.id === base1.leaderId)!
  const c: LeaderCfg = base1.cfg
  console.log(`      ${l.namePt} Nº${base1.leaderCell} (mist:${l.mystics[c.mystic]?.name} · chase:${l.chases[c.chase]?.name}) + ${base1.memberIds.map(id => star(id, markSet)).join(' + ')}`)
  console.log(`      🧭 ${base1.order.map(o => `${o.name} Nº${o.cell}·mov${o.mov}`).join(', ')}`)
  const r2 = res[1]
  if (r2) console.log(`        #2: ${r2.score}/${r2.simScore} ${r2.memberIds.map(id => star(id, markSet)).join(' + ')}${inTop(r2).length ? ` ★${inTop(r2).join('+')}` : ''}`)
}

// ---------- linha de base ----------
console.log('================ BASELINE (pool 15, Main 15, sem invocação) ================')
for (const scId of ['farm', 'arena', 'exam']) {
  await run(`base`, BASE, scId, 15, [])
}

// ---------- cada aquisição isolada ----------
for (const [id, name] of Object.entries(CAND)) {
  console.log(`\n================ + ${name} (${id}) ================`)
  for (const scId of ['farm', 'arena', 'exam']) {
    await run(`${scId}`, [...BASE, id], scId, 15, [id])
  }
}

// ---------- combinações relevantes ----------
console.log('\n================ + Hanabi (Fada) + Hinata (CDN) juntas ================')
for (const scId of ['farm', 'arena']) {
  await run(scId, [...BASE, 'AD0003', 'AD0005'], scId, 15, ['AD0003', 'AD0005'])
}
console.log('\n================ robustez: farm Main 30 (Hanabi e SS) ================')
for (const [id, name] of Object.entries(CAND)) {
  await run(`+${name}`, [...BASE, id], 'farm', 30, [id])
}
