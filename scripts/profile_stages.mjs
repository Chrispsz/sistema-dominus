// Profile: custo de cada estágio do otimizador (para dimensionar caps v3)
import { createJiti } from 'jiti'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const jiti = createJiti(import.meta.url, { alias: { '@': path.resolve(__dirname, '../src') } })

const { NINJAS, LEADERS, buildChains, teamMetrics, NINJA_BY_ID, MOVE_SET } = await jiti.import('@/lib/nol')

// custo de buildChains com team típico
const leader = LEADERS.find(l => l.id === '63')
const members = ['11081101', '11044301', '11085101'].map(id => NINJAS.find(n => n.ingameId === id))
const team = { leader, cfg: { mystic: 0, normal: 0, chase: 0, passA: 0, passB: 0 }, members, pet: null, petVariant: 0 }
let acc = 0
const t0 = process.hrtime.bigint()
for (let i = 0; i < 300; i++) {
  const chains = buildChains(team, i % 2)
  acc += chains.length
}
const t1 = process.hrtime.bigint()
console.log(`buildChains: ${(Number(t1 - t0) / 1e6 / 300).toFixed(3)} ms/call (chains média ${acc / 300})`)

// custo do unionChainEval greedy — replica a lógica local
const un = { chase: [true, true, true], mystic: [true, true, true], normal: [true, true, true] }
function unionGreedy(leader, members) {
  const relays = []
  leader.chases.forEach(c => relays.push({ triggers: c.triggers, effects: c.effects.filter(e => MOVE_SET.has(e)), times: c.times || 1 }))
  members.forEach(m => m.chases.forEach(c => relays.push({ triggers: c.triggers, effects: c.effects.filter(e => MOVE_SET.has(e)), times: c.times || 1 })))
  const starts = []
  leader.mystics.forEach(m => m.effects.forEach(e => { if (MOVE_SET.has(e)) starts.push(e) }))
  members.forEach(m => {
    m.mystic.effects.forEach(e => { if (MOVE_SET.has(e)) starts.push(e) })
    m.normal.effects.forEach(e => { if (MOVE_SET.has(e)) starts.push(e) })
  })
  let max = 0
  for (const start of new Set(starts)) {
    let cur = start, len = 1, guard = 0
    const used = {}
    while (MOVE_SET.has(cur) && guard++ < 14) {
      guard++
      const idx = relays.findIndex(r => r.triggers.includes(cur) && (used[r.triggers.join() + r.effects.join()] || 0) < r.times)
      if (idx < 0) break
      const r = relays[idx]
      used[r.triggers.join() + r.effects.join()] = (used[r.triggers.join() + r.effects.join()] || 0) + 1
      cur = r.effects.find(e => MOVE_SET.has(e)) || ''
      len++
    }
    max = Math.max(max, len)
  }
  return max
}
const t2 = process.hrtime.bigint()
for (let i = 0; i < 2000; i++) unionGreedy(leader, members)
const t3 = process.hrtime.bigint()
console.log(`unionGreedy: ${(Number(t3 - t2) / 1e6 / 2000 * 1000).toFixed(1)} µs/call → 274k trios × 5 = ${(Number(t3 - t2) / 1e6 / 2000 * 274000 / 1000).toFixed(1)}s`)

// ninjaPower custo
const { ninjaPower } = await jiti.import('@/lib/power')
const t4 = process.hrtime.bigint()
for (let i = 0; i < 2000; i++) ninjaPower(NINJAS[i % NINJAS.length])
const t5 = process.hrtime.bigint()
console.log(`ninjaPower: ${(Number(t5 - t4) / 1e6 / 2000 * 1000).toFixed(1)} µs/call`)
