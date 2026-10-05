// v7.27 — smoke test do simulateBattle com os kits corrigidos:
// determinismo, pico de combos por rodada com cap, times com limiar/clã não travam
import { buildOurs, buildMirror, buildMoneyCat } from '../src/lib/scenarios'
import { simulateBattle } from '../src/lib/sim'
import { NINJA_BY_ID, LEADER_BY_ID, DEFAULT_LEADER_CFG } from '../src/lib/nol'

let ok = 0, fail = 0
const check = (n: string, c: boolean, d = '') => { c ? ok++ : (fail++, console.log(`  ✗ ${n} ${d}`)) }

const mkSide = (leaderId: string, ids: string[]) => buildOurs({
  leader: LEADER_BY_ID[leaderId], cfg: { ...DEFAULT_LEADER_CFG },
  members: ids.map(id => NINJA_BY_ID[id] ?? null), cells: [4, 7, 2], leaderCell: 5,
  mainLevel: 60, pet: null, petVariant: -1,
})

const teams: [string, string[]][] = [
  ['raio-furia', ['46', '2', '20']],
  ['limiares (AD0044/AD0029/AD0030)', ['AD0044', 'AD0029', 'AD0030']],
  ['clã (AD0073 Konoha)', ['AD0073', '8', '54']],
  ['duplo gatilho (166 三船)', ['166', '164', '195']],
  ['multi-hit (192 锁牢爆)', ['192', '211', '230']],
  ['iniciais nv14 (caso do jogador)', ['16', '2', '3']],
]
for (const [label, ids] of teams) {
  const side = mkSide('63', ids)
  const r1 = simulateBattle(side, buildMirror({ life: 80, attack: 80, defense: 80, ninjutsu: 80, resistance: 80 }, false))
  const r2 = simulateBattle(side, buildMirror({ life: 80, attack: 80, defense: 80, ninjutsu: 80, resistance: 80 }, false))
  check(`${label}: determinismo`, JSON.stringify(r1) === JSON.stringify(r2))
  check(`${label}: pico de combo por rodada ≤ 40`, r1.comboPeak <= 40, `pico=${r1.comboPeak}`)
  check(`${label}: rodadas sane (1..6)`, r1.rounds >= 1 && r1.rounds <= 6, `rounds=${r1.rounds}`)
  const gato = simulateBattle(side, buildMoneyCat(60))
  check(`${label}: Gato (10t) roda sem travar`, Number.isFinite(gato.dmgTotal) && gato.rounds <= 10)
}
console.log(`\n${ok} ok · ${fail} falhas ${fail === 0 ? '— SIM v7.27 ESTÁVEL ✔' : '✗'}`)
process.exit(fail === 0 ? 0 : 1)
