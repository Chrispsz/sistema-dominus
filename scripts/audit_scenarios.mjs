// Testa TODOS os cenários × nível para achar onde times fracos dominam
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

for (const sc of SCENARIOS) {
  for (const level of [30]) {
    const account = { mainLevel: level, unlocked: unlockedAtLevel(level), petId: 'auto', petVariant: -1 }
    const results = optimizeDominus(allIds, sc, 3, 'auto', account)
    console.log(`\n===== ${sc.id.toUpperCase()} (${sc.name}) — mainLevel=${level} =====`)
    for (const [i, r] of results.entries()) {
      const members = r.memberIds.map(id => {
        const n = NINJAS.find(x => x.id === id)
        return n ? `${n.namePt.split(' (')[0]} [${n.grade}]` : id
      })
      console.log(`#${i + 1} ${r.score} | ${LEADER_BY_ID[r.leaderId]?.namePt.split(' (')[0]} | ${members.join(' + ')} | cadeia=${r.metrics.maxChain} simScore=${r.simScore}`)
    }
  }
}
