// Teste da camada de EXPLICAÇÃO (rankGap + whyThisComp) — usado pelo test_engine v7
// Uso: bun scripts/test_explain.ts
import { SCENARIOS } from '../src/lib/nol'
import { optimizeDominus, DEFAULT_ACCOUNT, unlockedAtLevel } from '../src/lib/dominus'
import { rankGap, whyThisComp } from '../src/lib/explain'

const account = { ...DEFAULT_ACCOUNT, mainLevel: 60, unlocked: unlockedAtLevel(60), petId: 'auto', petVariant: -1 }
const pool = [
  // pool pequeno determinístico (F2P-ish) para teste rápido
  '1', '2', '184', '194', '246', '248', '250', '252', '213',
]
let failures = 0
for (const sc of SCENARIOS) {
  const res = await optimizeDominus(pool, sc, 5, 'auto', account)
  console.log(`\n=== ${sc.icon} ${sc.name} (${res.length} resultados) ===`)
  if (res.length === 0) { console.log('❌ sem resultados'); failures++; continue }
  res.forEach((r, i) => {
    const above = i > 0 ? res[i - 1] : undefined
    const gap = above ? rankGap(r, above, i) : null
    const why = whyThisComp(r, sc.id)
    console.log(`#${i + 1} S${r.score} SIM${r.simScore} — gap: ${gap ?? '(topo)'}`)
    why.forEach(w => console.log(`   · ${w}`))
    if (why.length === 0) { console.log('   ⚠️ why vazio'); failures++ }
  })
  // invariantes de determinismo da explicação
  const r1 = whyThisComp(res[0], sc.id)
  const r2 = whyThisComp(res[0], sc.id)
  if (JSON.stringify(r1) !== JSON.stringify(r2)) { console.log('❌ whyThisComp não é determinístico'); failures++ }
  if (res.length > 1) {
    const g1 = rankGap(res[1], res[0], 1)
    const g2 = rankGap(res[1], res[0], 1)
    if (g1 !== g2) { console.log('❌ rankGap não é determinístico'); failures++ }
  }
}
console.log(failures === 0 ? '\n✅ EXPLAIN: tudo verde' : `\n❌ ${failures} falhas`)
process.exit(failures === 0 ? 0 : 1)
