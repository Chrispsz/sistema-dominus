// v7.26-CADEIA-VERDADE — VALIDAÇÃO: as 12 contagens dos rodapés 追打详情 (prints
// 29/09 17:43-17:45) como asserções contra o motor corrigido (buildChains).
//
// Prints do JOGO (conta nv14, sem invocação):
//  IMG1 17:43:17 — formação 1手位 Main Raio · 2手位 Lee · 3手位 Sasuke · 4手位 Sakura
//        rodapé: Main 4追打 · Lee 5追打 · Sasuke 4追打 · Sakura 5追打
//        cadeia do Main: 一闪(倒地) → 雷光奈落剑¹(小浮空) → 踢飞(击退) → [queda] → 雷光奈落剑²(小浮空)
//  IMG3 17:44:22 — formação Main · Hinata · Temari · Sasuke → rodapé: TODOS 3追打
//        cadeia: 一闪(倒地) → 雷光奈落剑(小浮空) → 风遁·吹飞(大浮空) — FLB disputado
//        por {吹飞(m3), 踢飞(m4)} e o JOGO escolhe o 吹飞 = ordem de ação m3 < m4.
//  IMG5 17:45:11 — formação 1手位 Hinata · 2手位 Sasuke · 3手位 Main · 4手位 Lee
//        rodapé: Hinata 5 · Sasuke 5 · Main 5 · Lee 6
//        cadeia do Main: 一闪(倒地) → 雷光¹(小浮空) → 踢飞(击退) → 柔拳(倒地) → 雷光²(小浮空)
import { NINJA_BY_ID, LEADER_BY_ID, buildChains, DEFAULT_LEADER_CFG, type Team } from '../src/lib/nol'

const L = LEADER_BY_ID['63'] // 黑夜之刃 Mestre do Raio
if (!L) throw new Error('líder 63 não achado')

const mkTeam = (memberIds: string[]): Team => ({
  leader: L, cfg: { ...DEFAULT_LEADER_CFG },
  members: memberIds.map(id => NINJA_BY_ID[id] ?? null),
  pet: null, petVariant: -1,
})

// chain que abre com o NORMAL do ninja memberIdx (o que o rodapé mostra)
const normalStart = (chains: ReturnType<typeof buildChains>, idx: number) =>
  chains.find(c => c.memberIdx === idx && c.kind === 'normal')

let ok = 0, fail = 0
const check = (comp: string, who: string, got: number | undefined, want: number) => {
  const good = got === want
  good ? ok++ : fail++
  console.log(`${good ? '✓' : '✗ FAIL'} ${comp} — ${who}: motor ${got ?? '—'} vs jogo ${want}`)
}

// ===== IMG1: [Main(0), Lee(1), Sasuke(2), Sakura(3)], ordem de ação 1→2→3→4 =====
{
  const t = mkTeam(['16', '2', '3'])
  const chains = buildChains(t, 0, [0, 1, 2, 3])
  const show = chains.filter(c => c.kind === 'normal' && c.memberIdx === 0)[0]
  console.log('IMG1 cadeia do Main:',
    show ? show.steps.map(s => `${s.chase.name}[${s.trigger.slice(-2)}→${s.caused.slice(-2)}]`).join(' → ') : '—',
    `len=${show?.length}`)
  check('IMG1', 'Main (1手位)', normalStart(chains, 0)?.length, 4)
  check('IMG1', 'Lee (2手位)', normalStart(chains, 1)?.length, 5)
  check('IMG1', 'Sasuke (3手位)', normalStart(chains, 2)?.length, 4)
  check('IMG1', 'Sakura (4手位)', normalStart(chains, 3)?.length, 5)
}
// ===== IMG3: [Main(0), Hinata(1), Temari(2), Sasuke(3)], ordem 1→2→3→4 =====
{
  const t = mkTeam(['14', '35', '2'])
  const chains = buildChains(t, 0, [0, 1, 2, 3])
  const show = chains.filter(c => c.kind === 'normal' && c.memberIdx === 0)[0]
  console.log('IMG3 cadeia do Main:',
    show ? show.steps.map(s => `${s.chase.name}[${s.trigger.slice(-2)}→${s.caused.slice(-2)}]`).join(' → ') : '—',
    `len=${show?.length}`)
  check('IMG3', 'Main (1手位)', normalStart(chains, 0)?.length, 3)
  check('IMG3', 'Hinata (2手位)', normalStart(chains, 1)?.length, 3)
  check('IMG3', 'Temari (3手位)', normalStart(chains, 2)?.length, 3)
  check('IMG3', 'Sasuke (4手位)', normalStart(chains, 3)?.length, 3)
}
// ===== IMG5: [Hinata(1), Sasuke(2), Main(0), Lee(3)] — ordem de ação: Hinata→Sasuke→Main→Lee =====
{
  const t = mkTeam(['14', '2', '16'])
  const chains = buildChains(t, 0, [1, 2, 0, 3])
  const show = chains.filter(c => c.kind === 'normal' && c.memberIdx === 0)[0]
  console.log('IMG5 cadeia do Main:',
    show ? show.steps.map(s => `${s.memberIdx}:${s.chase.name}[${s.trigger.slice(-2)}→${s.caused.slice(-2)}]`).join(' → ') : '—',
    `len=${show?.length}`)
  check('IMG5', 'Hinata (1手位)', normalStart(chains, 1)?.length, 5)
  check('IMG5', 'Sasuke (2手位)', normalStart(chains, 2)?.length, 5)
  check('IMG5', 'Main (3手位)', normalStart(chains, 0)?.length, 5)
  check('IMG5', 'Lee (4手位)', normalStart(chains, 3)?.length, 6)
}

console.log(`\n${ok} ok · ${fail} falhas ${fail === 0 ? '— O MOTOR REPRODUZ O JOGO ✔' : '— DIVERGÊNCIA REMANESCENTE ✗'}`)
process.exit(fail === 0 ? 0 : 1)
