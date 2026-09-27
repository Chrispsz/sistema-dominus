// Probe: onde Han[五尾人柱力] para no FUKURU e quanto rende no sim
import { NINJAS, NINJA_BY_ID, LEADERS, SCENARIOS, PETS } from '../src/lib/nol'
import { optimizeDominus, DEFAULT_ACCOUNT, unlockedAtLevel } from '../src/lib/dominus'
import { buildOurs, buildMoneyCat, scenarioScore } from '../src/lib/scenarios'
import { simulateBattle } from '../src/lib/sim'
import { ninjaPower } from '../src/lib/power'

const all = NINJAS.map(n => n.id)
const account = { ...DEFAULT_ACCOUNT, mainLevel: 60, unlocked: unlockedAtLevel(60), petId: 'auto', petVariant: -1 }
const fk = SCENARIOS.find(s => s.id === 'fukuru')!

// 1) onde Han para no ranking completo (limit=30)
const res = optimizeDominus(all, fk, 30, 'auto', account)
const hanRank = res.findIndex(r => r.memberIds.includes('136'))
console.log('Han no top-30 do fukuru?', hanRank >= 0 ? `SIM — posição ${hanRank + 1} (S${res[hanRank].score})` : 'NÃO (fora do top-30)')

// 2) melhor trio com Han + mains, simulado DIRETO contra o gato
const avgPool = [...NINJAS].sort((a, b) => ninjaPower(b).total - ninjaPower(a).total).slice(0, 24)
const avg = avgPool.reduce((a, n) => ({
  life: a.life + n.stats.life / 24, attack: a.attack + n.stats.attack / 24,
  defense: a.defense + n.stats.defense / 24, ninjutsu: a.ninjutsu + n.stats.ninjutsu / 24,
  resistance: a.resistance + n.stats.resistance / 24,
}), { life: 0, attack: 0, defense: 0, ninjutsu: 0, resistance: 0 })

const partners = ['AD0006', '180', '142', '238', '184', 'AD0065', '244', '89'] // Mascarado, Madara FK, Itachi Sus, Deidara创生, Temari忍战, 鬼童丸秽土, Minato Kurama, Chiyo 10机
const cfgs = LEADERS.map(l => ({ l, cfg: { mystic: 0, normal: 0, chase: 0, passA: 1, passB: 1 } }))
console.log('\n=== Trios com Han[五尾] direto vs Gato (com 猿魔) ===')
const rows: { s: number; line: string }[] = []
for (const p1 of partners) for (const p2 of partners) {
  if (p1 >= p2) continue
  for (const { l, cfg } of cfgs) {
    const pet = PETS.find(x => x.name === '猿魔') || null
    const side = buildOurs({
      leader: l, cfg, members: [NINJA_BY_ID['136'], NINJA_BY_ID[p1], NINJA_BY_ID[p2]].filter(Boolean),
      cells: [2, 4, 7], leaderCell: 5, mainLevel: 60, pet, petVariant: 0,
    })
    const rep = simulateBattle(side, buildMoneyCat(avg))
    const s = scenarioScore('fukuru', rep)
    rows.push({ s, line: `${l.namePt.split(' (')[0]} + Han + ${NINJA_BY_ID[p1].namePt.split(' (')[0]} + ${NINJA_BY_ID[p2].namePt.split(' (')[0]} | dmg ${rep.enemyHpLostPct.toFixed(1)}% combo ${rep.comboPeak} 五山跳×${rep.campReleases} 追打+1rodadas ${rep.chaseBonusRounds}` })
  }
}
rows.sort((a, b) => b.s - a.s)
for (const r of rows.slice(0, 8)) console.log(`S${r.s} ${r.line}`)
