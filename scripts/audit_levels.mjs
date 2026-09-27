// Testa múltiplos níveis de Main para achar o cenário do time fraco (score 281)
import { createJiti } from 'jiti'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const jiti = createJiti(import.meta.url, {
  alias: { '@': path.resolve(__dirname, '../src') },
})

const { NINJAS, SCENARIOS, LEADER_BY_ID } = await jiti.import('@/lib/nol')
const { optimizeDominus, unlockedAtLevel } = await jiti.import('@/lib/dominus')

const allIds = NINJAS.map(n => n.id)
const byName = (frag) => NINJAS.find(n => n.namePt.includes(frag))

// Os ninjas do relato do usuário:
const suspects = ['Hayate', 'Temari', 'Boruto', 'Metal Lee', 'Itachi']
console.log('=== Suspeitos no banco (grade):')
for (const s of suspects) {
  const hits = NINJAS.filter(n => n.namePt.includes(s)).map(n => `${n.namePt} [${n.grade}] id=${n.id}`)
  console.log(`  ${s}: ${hits.length ? hits.join(' | ') : 'NÃO ENCONTRADO'}`)
}

for (const level of [30, 40, 50]) {
  const account = { mainLevel: level, unlocked: unlockedAtLevel(level), petId: 'auto', petVariant: -1 }
  const sc = SCENARIOS.find(s => s.id === 'arena')
  const results = optimizeDominus(allIds, sc, 5, 'auto', account)
  console.log(`\n===== mainLevel=${level} — TOP 5 =====`)
  for (const [i, r] of results.entries()) {
    const members = r.memberIds.map(id => {
      const n = NINJAS.find(x => x.id === id)
      return n ? `${n.namePt} [${n.grade}]` : id
    })
    console.log(`#${i + 1} ${r.score} | ${LEADER_BY_ID[r.leaderId]?.namePt.split(' (')[0]} | ${members.join(' + ')}`)
  }
}
