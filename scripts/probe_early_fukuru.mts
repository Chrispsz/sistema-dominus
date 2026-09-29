import { optimizeDominus, unlockedAtLevel, DEFAULT_ACCOUNT } from '../src/lib/dominus'
import { SCENARIOS, NINJAS } from '../src/lib/nol'
const starters = ['1','2','3']
const cheapAB = NINJAS.filter(n => (n.grade === 'A' || n.grade === 'B'))
  .sort((a, b) => (a.stats.attack + a.stats.ninjutsu) - (b.stats.attack + b.stats.ninjutsu))
  .slice(0, 6).map(n => n.id)
const pool = [...new Set([...starters, ...cheapAB])]
const acc = { ...DEFAULT_ACCOUNT, mainLevel: 25, unlocked: unlockedAtLevel(25), petId: 'auto', petVariant: -1, farmInfinite: true }
const sc = SCENARIOS.find(s => s.id === 'fukuru')!
const res = await optimizeDominus(pool, sc, 5, 'auto', acc)
for (const r of res) console.log('SIM', r.simScore.toFixed(1), '| dmg%', r.sim?.enemyHpLostPct.toFixed(1), '| pet', r.sim?.petTriggers, '| combo', r.sim?.comboPeak, '|', r.memberIds.join('+'))
