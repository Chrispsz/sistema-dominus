import { NINJA_BY_ID, LEADER_BY_ID, buildChains, DEFAULT_LEADER_CFG, type Team } from '/home/z/my-project/src/lib/nol'
const mk = (leaderId: string, memberIds: string[], cfg = {}, order = [0,1,2,3], extra = 0): Team => ({
  leader: LEADER_BY_ID[leaderId], cfg: { ...DEFAULT_LEADER_CFG, ...cfg },
  members: memberIds.map(id => NINJA_BY_ID[id] ?? null), pet: null, petVariant: -1,
})
// raio-furia + AD0044 no lugar de um membro
for (const members of [['46','2','AD0044'], ['46','20','AD0044'], ['2','20','AD0044'], ['16','2','AD0044'], ['46','16','AD0044']]) {
  const t = mk('63', members, { chase: 0, mystic: 0, normal: 0 }, [0,1,2,3], 2)
  const chains = buildChains(t, 2, [0,1,2,3])
  const best = chains[0]
  const thr = chains.flatMap(c => c.steps).filter(s => s.trigger.startsWith('combo'))
  console.log(`[${members.join(',')}] maxChain=${best?.length} steps=${best?.steps.map(s => `${s.memberIdx}:${s.chase.name}[${s.trigger.slice(-2)}>${s.caused.slice(-2)}]`).join('→')} | combo-steps=${thr.length}`)
}
