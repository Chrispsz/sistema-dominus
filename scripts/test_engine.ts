// Teste de fumaça do motor DOMINUS v5 — matemática absoluta
// Uso: bun scripts/test_engine.ts
import { NINJAS, SCENARIOS } from '../src/lib/nol'
import { optimizeDominus, DEFAULT_ACCOUNT, unlockedAtLevel } from '../src/lib/dominus'

const all = NINJAS.map(n => n.id)
const account = { ...DEFAULT_ACCOUNT, mainLevel: 60, unlocked: unlockedAtLevel(60), petId: 'auto', petVariant: -1 }

let failures = 0
const assert = (cond: boolean, msg: string) => {
  console.log(`${cond ? '✅' : '❌ FALHA:'} ${msg}`)
  if (!cond) failures++
}

for (const sc of SCENARIOS) {
  const t0 = Date.now()
  const res = optimizeDominus(all, sc, 8, 'auto', account)
  const ms = Date.now() - t0
  console.log(`\n=== ${sc.icon} ${sc.name} · ${ms}ms · pool ${all.length} · ${res.length} resultados ===`)
  assert(res.length > 0, `${sc.name}: retornou resultados`)
  assert(res.every(r => r.sim), `${sc.name}: todos os resultados têm simulação`)
  for (const r of res.slice(0, 5)) {
    const grades = r.memberIds.map(id => {
      const n = NINJAS.find(x => x.id === id)!
      return `${n.namePt.split(' (')[0]}[${n.grade}]`
    })
    console.log(
      `S${String(r.score).padStart(3)} SIM${String(r.simScore ?? 0).padStart(3)} 🔥${String(r.powerAvg).padStart(3)} ⛓️${r.metrics.maxChain}` +
      ` | ${r.leaderId} + ${grades.join(' + ')}${r.petName ? ' 🐾' + r.petName : ''}` +
      (r.carries.length ? ` ⭐${r.carries.length}` : ''),
    )
  }
  console.log(`   ${res[0]?.reasons[0] ?? ''}`)
}

// Determinismo: 2 rodadas idênticas → ranking idêntico
const sc = SCENARIOS[0]
const a = optimizeDominus(all, sc, 6, 'auto', account)
const b = optimizeDominus(all, sc, 6, 'auto', account)
const keyA = a.map(r => `${r.leaderId}|${[...r.memberIds].sort().join('+')}|${r.score}`).join(';')
const keyB = b.map(r => `${r.leaderId}|${[...r.memberIds].sort().join('+')}|${r.score}`).join(';')
assert(keyA === keyB, 'DETERMINISMO: mesma entrada → mesmo ranking (resultado único e definitivo)')

// Invariante Fukurukumaro: o topo do modo gato tem dano real medido e cadeia forte
const fk = SCENARIOS.find(s => s.id === 'fukuru')!
const fkRes = optimizeDominus(all, fk, 5, 'auto', account)
assert(fkRes[0].sim!.comboPeak >= 4, `FUKURU: pico de combo medido (${fkRes[0].sim!.comboPeak} hits)`)
assert(fkRes[0].sim!.enemyHpLostPct > 10, `FUKURU: dano real no gato (${fkRes[0].sim!.enemyHpLostPct.toFixed(1)}% do HP)`)
console.log(`\n=== FUKURU topo: ${fkRes[0].reasons[0]}`)

// Invariante de individualidade: carries T1 nunca expulsos quando o pool é cheio
const allTop = optimizeDominus(all, SCENARIOS[0], 10, 'auto', account)
const temCarry = allTop.some(r => r.carries.length > 0)
assert(temCarry, 'INDIVIDUALIDADE: carries do meta presentes no topo da arena')

console.log(failures === 0 ? '\n🏁 TODOS OS INVARIANTES OK' : `\n💥 ${failures} invariantes violados`)
process.exit(failures === 0 ? 0 : 1)
