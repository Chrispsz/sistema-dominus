// ============================================================
// DOMINUS v7.36 — BATERIA DE AUDITORIA: idempotência engine ↔ UI.
// Reproduz EXATAMENTE o estado da aba DOMINUS no browser de auditoria:
// pool dos 15 marcados · Main lv.30 · Kuchiyose AUTO com ['1'] (Gato).
// Compara top-3 do cenário fukuru (Gato) com o print da UI:
//   #1 SCORE 181 · SIM 199 · PODER 104 · Combo 8 · Gato Ninja
// Uso: bun scripts/audit_engine_ui_v736.mts
// ============================================================
import { SCENARIOS } from '../src/lib/nol'
import { optimizeDominus, unlockedAtLevel, DEFAULT_ACCOUNT } from '../src/lib/dominus'

const POOL = ['1', '2', '3', '6', '9', '10', '11', '12', '13', '14', '15', '16', '17', '34', '35']
const account = { ...DEFAULT_ACCOUNT, mainLevel: 30, unlocked: unlockedAtLevel(30), petId: 'auto' as const, petVariant: -1, ownedPets: ['1'], farmInfinite: false }

let fail = 0
function check(label: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want)
  if (!ok) fail++
  console.log(`${ok ? '✅' : '❌'} ${label}: got=${JSON.stringify(got)} want=${JSON.stringify(want)}`)
}

console.log('== Cenário fukuru (Gato) — reproduzindo a UI ==')
const sc = SCENARIOS.find(s => s.id === 'fukuru')!
const t0 = Date.now()
const res = await optimizeDominus(POOL, sc, 3, 'auto', account)
const ms = Date.now() - t0
const b = res[0]
console.log(`top-3 em ${ms}ms · RUN_STATS:`, JSON.stringify((res as unknown as { RUN_STATS?: unknown }).RUN_STATS ?? {}))
for (const [i, r] of res.entries()) {
  console.log(`  #${i + 1} SCORE ${r.score} · SIM ${r.simScore} · combo ${r.metrics.maxChain} · ${r.petName ?? 'sem pet'} · cfg ${JSON.stringify(r.cfg)} · ${r.order.map(o => `${o.name} Nº${o.cell}·mov${o.mov}`).join(', ')}`)
}
check('top-1 score (UI: 181)', b.score, 181)
check('top-1 simScore (UI: 199)', b.simScore, 199)
check('top-1 combo (UI: 8)', b.metrics.maxChain, 8)

console.log('\n== IDEMPOTÊNCIA: mesma chamada 2× deve ser bit-a-bit ==')
const res2 = await optimizeDominus(POOL, sc, 3, 'auto', account)
check('2ª chamada → top-1 idêntico', JSON.stringify(res2[0].order), JSON.stringify(b.order))
check('2ª chamada → score idêntico', res2[0].score, b.score)
check('2ª chamada → simScore idêntico', res2[0].simScore, b.simScore)

console.log('\n== ROBUSTEZ: cenários principais não podem lançar erro ==')
for (const s of SCENARIOS) {
  try {
    const r = await optimizeDominus(POOL, s, 1, 'auto', account)
    if (!r?.[0]?.score) throw new Error('sem resultado')
    console.log(`✅ ${s.id}: ok (score ${r[0].score})`)
  } catch (e) {
    fail++
    console.log(`❌ ${s.id}: ERRO ${(e as Error).message}`)
  }
}

console.log(fail === 0 ? '\n🏆 BATERIA DO ENGINE: 0 FALHAS' : `\n💥 ${fail} FALHAS`)
process.exit(fail === 0 ? 0 : 1)
