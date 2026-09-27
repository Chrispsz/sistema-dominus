// Teste de fumaça do motor DOMINUS v3 — conta cheia (todos os 346 ninjas)
// Uso: bun scripts/test_engine.ts
import { NINJAS } from '../src/lib/nol'
import { optimizeDominus, DEFAULT_ACCOUNT, unlockedAtLevel } from '../src/lib/dominus'
import { SCENARIOS } from '../src/lib/nol'

const all = NINJAS.map(n => n.id)
const account = { ...DEFAULT_ACCOUNT, mainLevel: 60, unlocked: unlockedAtLevel(60), petId: 'auto', petVariant: -1 }

for (const sc of [SCENARIOS[0], SCENARIOS[1]]) { // arena + exam
  const t0 = Date.now()
  const res = optimizeDominus(all, sc, 10, 'auto', account, 'perfect')
  const ms = Date.now() - t0
  console.log(`\n=== ${sc.name} · PERFEIÇÃO · ${ms}ms · pool ${all.length} ===`)
  for (const r of res.slice(0, 8)) {
    const grades = r.memberIds.map(id => { const n = NINJAS.find(x => x.id === id)!; return `${n.namePt.split(' (')[0]}[${n.grade}]` })
    console.log(
      `S${String(r.score).padStart(3)} 🔥${String(r.powerAvg).padStart(3)} ⛓️${r.metrics.maxChain} 🎯${r.metrics.controlCount}` +
      ` | ${r.leaderId} + ${grades.join(' + ')}${r.petName ? ' 🐾' + r.petName : ''}` +
      (r.carries.length ? ` ⭐${r.carries.length}` : ''),
    )
  }
  const t1 = Date.now()
  const eco = optimizeDominus(all, sc, 5, 'auto', account, 'economy')
  console.log(`--- ${sc.name} · ECONOMIA (${Date.now() - t1}ms) ---`)
  for (const r of eco.slice(0, 3)) {
    const grades = r.memberIds.map(id => { const n = NINJAS.find(x => x.id === id)!; return `${n.namePt.split(' (')[0]}[${n.grade}]` })
    console.log(`S${r.score} F2P${Math.round(r.f2p * 100)}% | ${grades.join(' + ')}`)
  }
}
