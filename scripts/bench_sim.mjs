// Benchmark: quantas simulações por segundo? Determina o desenho da busca v3.
import { createJiti } from 'jiti'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const jiti = createJiti(import.meta.url, {
  alias: { '@': path.resolve(__dirname, '../src') },
})

const { NINJAS, LEADERS } = await jiti.import('@/lib/nol')
const { simulateBattle } = await jiti.import('@/lib/sim')
const { buildOurs, buildMirror, buildBoss, buildMoneyCat } = await jiti.import('@/lib/scenarios')

// Team forte genérico
const leader = LEADERS[1] // Raio
const members = ['11081101', '11044101', '142'].map(id => NINJAS.find(n => n.ingameId === id) || NINJAS[0])
const side = buildOurs({
  leader, cfg: { mystic: 0, normal: 0, chase: 0, passA: 0, passB: 0 },
  members, cells: [1, 4, 7], leaderCell: 5, mainLevel: 60, pet: null, petVariant: 0,
})

const stats = { life: 400, attack: 400, defense: 400, ninjutsu: 400, resistance: 400 }
const mirror = buildMirror(stats, false)
const boss = buildBoss(stats)
const cat = buildMoneyCat(stats)

const bench = (name, enemy, n) => {
  const t0 = process.hrtime.bigint()
  for (let i = 0; i < n; i++) simulateBattle(side, enemy)
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / n
  console.log(`${name}: ${ms.toFixed(3)} ms/sim → ${Math.round(1000 / ms)} sims/s → 10k sims = ${(ms * 10000 / 1000).toFixed(1)}s`)
}

bench('Mirror (arena)', mirror, 300)
bench('Boss (exam)', boss, 300)
bench('MoneyCat (fukuru)', cat, 300)

// combinações reais: pool 64 → C(64,3) = 41664 trios × 5 líderes
console.log(`\nC(64,3)=41664 trios × 5 mains = 208.320 avaliações estágio 1`)
console.log(`Se sims a 5k/s: 40k sims ≈ 8s (teto superior p/ estágio 3)`)
