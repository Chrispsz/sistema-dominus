// Calibração do chefe do Exame: alvo = time meta mata em 4-6 rodadas;
// time fraco (B/A antigos) NÃO mata em 8 rodadas.
import { createJiti } from 'jiti'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const jiti = createJiti(import.meta.url, { alias: { '@': path.resolve(__dirname, '../src') } })

const { NINJAS, LEADERS } = await jiti.import('@/lib/nol')
const { simulateBattle } = await jiti.import('@/lib/sim')
const { buildOurs } = await jiti.import('@/lib/scenarios')

const byIng = (id) => NINJAS.find(n => n.ingameId === id)
const leader = LEADERS.find(l => l.id === "63") // Raio
const strong = ['11081101', '11044301', '11085101'].map(byIng) // Mascarado + Minato Kurama + Itachi Susanoo
const weak = ["36", "184", "AD0020"].map(id => NINJAS.find(n => n.id === id)) // Hayate + Temari Guerra + Boruto AN

const stats = { life: 93, attack: 100, defense: 85, ninjutsu: 95, resistance: 85 }

function bossCfg(hpMult, defMult) {
  const boss = {
    id: 'BOSS', name: 'BOSS', row: 0, cell: 1,
    hpMax: stats.life * 62 * hpMult,
    atk: stats.attack * 11, nin: stats.ninjutsu * 11,
    def: stats.defense * 6.2 * defMult, res: stats.resistance * 6.2 * defMult,
    isLeader: true,
    kit: {
      mystic: { slot: 'mystic', name: 'M', triggers: [], dmg: 70, targets: 4, aoe: true, heal: 0, growth: 0, dot: 0, cc: [], moveStates: [], flags: [], times: 1, chakra: 40, cooldown: 2, entryCd: 1, ninjutsuBased: true },
      normal: { slot: 'normal', name: 'N', triggers: [], dmg: 50, targets: 1, aoe: false, heal: 0, growth: 0, dot: 0, cc: [], moveStates: [], flags: [], times: 1, chakra: 0, cooldown: 0, entryCd: 0, ninjutsuBased: false },
      chases: [], hasInterrupt: false, hasImmune: false, hasCleanse: false, hasRefresh: false,
      growthRounds: 0, extraNormals: 0, reviveCharges: 0,
      aura: { chaseBonus: 0, chaseBonusSelf: 0, comboRate: 0, normalBonus: 0, teamNinPct: 0 },
      campDmg: null, onEnemyMysticChaseBonus: 0, leaderPassive: null,
    },
  }
  return { name: 'Boss', units: [boss], ccImmune: true, weFirst: true, maxRounds: 8, mode: "kill", interruptRhythm: 0 }
}

const mk = (members) => buildOurs({
  leader, cfg: { mystic: 0, normal: 0, chase: 0, passA: 0, passB: 0 },
  members, cells: [1, 4, 7], leaderCell: 5, mainLevel: 60, pet: null, petVariant: 0,
})

for (const [hp, def] of [[6, 1.2], [4, 1.1], [3, 1.05], [2, 1.0], [1.5, 1.0]]) {
  const rs = simulateBattle(mk(strong), bossCfg(hp, def))
  const rw = simulateBattle(mk(weak), bossCfg(hp, def))
  console.log(
    `HP×${hp} def×${def}: FORTE ttk=${rs.ttk} bossAlive=${rs.enemyAlive} dmg=${Math.round(rs.dmgTotal)} | FRACO ttk=${rw.ttk} bossAlive=${rw.enemyAlive} dmg=${Math.round(rw.dmgTotal)}`
  )
}
