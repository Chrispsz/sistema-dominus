// ============================================================
// REPRODUÇÃO DO BUG M10: todos os 346 ninjas selecionados
// → otimizador deve retornar times SS fortes, não Hayate/Temari/Boruto
// ============================================================
import { createJiti } from 'jiti'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const jiti = createJiti(import.meta.url, {
  alias: { '@': path.resolve(__dirname, '../src') },
})

const { NINJAS, SCENARIOS } = await jiti.import('@/lib/nol')
const { optimizeDominus, DEFAULT_ACCOUNT, unlockedAtLevel } = await jiti.import('@/lib/dominus')

// Simula o usuário: TODOS os ninjas marcados (346)
const allIds = NINJAS.map(n => n.id)
console.log(`Pool: ${allIds.length} ninjas (todos)`)

const account = {
  mainLevel: 60,
  unlocked: unlockedAtLevel(60),
  petId: 'auto',
  petVariant: -1,
}

const sc = SCENARIOS.find(s => s.id === 'arena')
const t0 = Date.now()
const results = optimizeDominus(allIds, sc, 8, 'auto', account)
console.log(`Tempo: ${((Date.now() - t0) / 1000).toFixed(1)}s`)
console.log('='.repeat(80))

for (const [i, r] of results.entries()) {
  const members = r.memberIds.map(id => {
    const n = NINJAS.find(x => x.id === id)
    return n ? `${n.namePt} [${n.grade}]` : id
  })
  const leader = SCENARIOS && (await jiti.import('@/lib/nol')).LEADER_BY_ID[r.leaderId]
  console.log(`#${i + 1} SCORE ${r.score} | Main: ${leader?.namePt} | ${members.join(' + ')}`)
  console.log(`   breakdown: sim=${r.breakdown.sim} power=${r.breakdown.power} combo=${r.breakdown.combo} cc=${r.breakdown.cc} util=${r.breakdown.utility} pos=${r.breakdown.position} chakra=${r.breakdown.chakra} pet=${r.breakdown.pet}`)
  console.log(`   simScore=${r.simScore} cadeia=${r.metrics.maxChain} cc=${r.metrics.controlCount} chakraTotal=${r.metrics.chakraTotal}`)
  if (r.sim) console.log(`   SIM: ttk=${r.sim.ttk} enemyLost=${Math.round(r.sim.enemyHpLostPct)}% ourLost=${Math.round(r.sim.ourHpLostPct)}% ourAlive=${r.sim.ourAlive} enemyAlive=${r.sim.enemyAlive} combos=${r.sim.comboPeak} mystics=${r.sim.mysticsCast}`)
}
