// probe: kyuubi 3 fases — top5 + separação alinhado×desalinhado
import { NINJAS, SCENARIOS } from '../src/lib/nol'
import { optimizeDominus, DEFAULT_ACCOUNT, unlockedAtLevel } from '../src/lib/dominus'

const all = NINJAS.map(n => n.id)
const account = { ...DEFAULT_ACCOUNT, mainLevel: 60, unlocked: unlockedAtLevel(60), petId: 'auto', petVariant: -1 }

for (const id of ['kyuubi1', 'kyuubi2', 'kyuubi3'] as const) {
  const sc = SCENARIOS.find(s => s.id === id)!
  const res = await optimizeDominus(all, sc, 5, 'auto', account)
  console.log(`\n=== ${sc.icon} ${sc.name} ===`)
  for (const r of res) console.log(`S${r.score} SIM${r.simScore ?? 0} | ${r.leaderId} + ${r.memberIds.join('+')} | ${r.simLine}`)
}
