// Regressão v3 completa: todos os cenários + RUN_STATS + pool fraco
import { createJiti } from 'jiti'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const jiti = createJiti(import.meta.url, { alias: { '@': path.resolve(__dirname, '../src') } })

const { NINJAS, SCENARIOS, LEADER_BY_ID } = await jiti.import('@/lib/nol')
const { optimizeDominus, unlockedAtLevel, RUN_STATS } = await jiti.import('@/lib/dominus')

const allIds = NINJAS.map(n => n.id)
const account = { mainLevel: 60, unlocked: unlockedAtLevel(60), petId: 'auto', petVariant: -1 }

console.log('════ REGRESSÃO 1: pool COMPLETO × todos os cenários (lv60) ════')
for (const sc of SCENARIOS) {
  const t0 = Date.now()
  const results = optimizeDominus(allIds, sc, 3, 'auto', account)
  const ms = Date.now() - t0
  console.log(`\n--- ${sc.id.toUpperCase()} (${ms}ms) | stats: pool ${RUN_STATS.poolKept}/${RUN_STATS.poolReceived} · trios ${RUN_STATS.triosTested} · sims ${RUN_STATS.simsRun}`)
  for (const [i, r] of results.entries()) {
    const members = r.memberIds.map(id => {
      const n = NINJAS.find(x => x.id === id)
      return n ? `${n.namePt.split(' (')[0]} [${n.grade}]` : id
    })
    console.log(`#${i + 1} ${r.score} | ${LEADER_BY_ID[r.leaderId]?.namePt.split(' (')[0]} | ${members.join(' + ')} | sim=${r.simScore} ttk=${r.sim?.ttk} ${sc.id === 'exam' ? `bossAlive=${r.sim?.enemyAlive}` : ''} pet=${r.petName || '-'}`)
  }
}

console.log('\n════ REGRESSÃO 2: pool FRACO (só ninjas velhos A/B/S do relato do usuário) ════')
const weakNames = ['Hayate', 'Temari', 'Boruto', 'Metal Lee', 'Itachi (ANBU)', 'Tenten', 'Kiba', 'Shino (Jovem)', 'Sakura (Jovem)', 'Ino', 'Choji', 'Shikamaru']
const weakIds = NINJAS.filter(n => weakNames.some(w => n.namePt.includes(w))).map(n => n.id)
console.log(`Pool fraco: ${weakIds.length} ninjas: ${NINJAS.filter(n => weakIds.includes(n.id)).map(n => n.namePt.split(' (')[0] + ' [' + n.grade + ']').join(', ')}`)
for (const scId of ['arena', 'exam']) {
  const sc = SCENARIOS.find(s => s.id === scId)
  const results = optimizeDominus(weakIds, sc, 3, 'auto', account)
  console.log(`\n--- ${scId} (pool fraco)`)
  for (const [i, r] of results.entries()) {
    const members = r.memberIds.map(id => NINJAS.find(x => x.id === id)?.namePt.split(' (')[0]).join(' + ')
    console.log(`#${i + 1} ${r.score} | ${LEADER_BY_ID[r.leaderId]?.namePt.split(' (')[0]} | ${members} | sim=${r.simScore}`)
  }
}

console.log('\n════ REGRESSÃO 3: nível 30 + pool completo ════')
const acc30 = { mainLevel: 30, unlocked: unlockedAtLevel(30), petId: 'auto', petVariant: -1 }
const r30 = optimizeDominus(allIds, SCENARIOS.find(s => s.id === 'arena'), 3, 'auto', acc30)
for (const [i, r] of r30.entries()) {
  const members = r.memberIds.map(id => {
    const n = NINJAS.find(x => x.id === id)
    return n ? `${n.namePt.split(' (')[0]} [${n.grade}]` : id
  })
  console.log(`#${i + 1} ${r.score} | ${LEADER_BY_ID[r.leaderId]?.namePt.split(' (')[0]} | ${members.join(' + ')} | sim=${r.simScore}`)
}
