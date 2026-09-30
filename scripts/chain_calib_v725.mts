// v7.25 — CALIBRAÇÃO DE CADEIA: engine × tela 追打详情 do jogo
// Time 1: Líder Vento + 李[少年篇]#16 + 佐助[少年篇]#2 + 樱[少年篇]#3 → jogo: líder 4 · Lee 5 · Sasuke 4 · Sakura 5
// Time 2: Líder Vento + 雏田[少年篇]#14 + 手鞠[少年篇]#35 + pos4?  → jogo: 3/3/3/3
// Sem invocação (todas as vagas "+" vazias na print).
import { NINJA_BY_ID, LEADER_BY_ID, buildChains, DEFAULT_LEADER_CFG, MOVE_STATES } from '../src/lib/nol'

const L = LEADER_BY_ID['62'] ?? Object.values(LEADER_BY_ID)[0]
console.log('LÍDER:', L.id, L.name, L.namePt)
console.log('mystics:', L.mystics.map((m, i) => `${i}:${m.name} eff=${JSON.stringify(m.effects)}`))
console.log('normals:', L.normals.map((m, i) => `${i}:${m.name} eff=${JSON.stringify(m.effects)}`))
console.log('chases:', L.chases.map((m, i) => `${i}:${m.name} trig=${JSON.stringify(m.triggers)} eff=${JSON.stringify(m.effects)} times=${m.times}`))
console.log('passA:', L.passivesA.map((p, i) => `${i}:${p.name} — ${p.des.slice(0, 60)}`))
console.log('passB:', L.passivesB.map((p, i) => `${i}:${p.name} — ${p.des.slice(0, 60)}`))

const label = (c: ReturnType<typeof buildChains>[number]) =>
  `len=${c.length} start=${c.memberIdx}:${c.kind}(${c.startState}) ` +
  c.steps.map(s => `${s.memberIdx}:${s.chase.name}[${s.trigger}->${s.caused}]`).join(' → ')

function run(teamName: string, memberIds: string[], petNull = true) {
  const team = {
    leader: L, cfg: { ...DEFAULT_LEADER_CFG },
    members: memberIds.map(id => NINJA_BY_ID[id] ?? null),
    pet: null as null, petVariant: -1,
  }
  console.log(`\n=== ${teamName} (cfg default, pet=null) ===`)
  for (const c of buildChains(team).slice(0, 8)) console.log(' ', label(c))
  // varre todas as configs de talento do líder (3 mystics × 3 normals × 3 chases)
  console.log(`--- varredura de cfg (max chain por cfg) ---`)
  for (let mi = 0; mi < L.mystics.length; mi++)
    for (let ni = 0; ni < L.normals.length; ni++)
      for (let ci = 0; ci < L.chases.length; ci++) {
        const t2 = { ...team, cfg: { mystic: mi, normal: ni, chase: ci, passA: 0, passB: 0 } }
        const chains = buildChains(t2)
        const max = Math.max(0, ...chains.map(c => c.length))
        const byStarter = [0, 1, 2, 3].map(idx => {
          const best = Math.max(0, ...chains.filter(c => c.memberIdx === idx && c.kind === 'normal').map(c => c.length))
          return best
        })
        console.log(`  cfg(m${mi},n${ni},c${ci}) max=${max} normalStart=[L,${memberIds.join(',')}]=[${byStarter.join(', ')}]`)
      }
}

console.log('\nMEMBROS Time1:', ['16', '2', '3'].map(id => `${id}=${NINJA_BY_ID[id]?.name}`))
run('TIME 1 (Lee+Sasuke+Sakura)', ['16', '2', '3'])
console.log('\nMEMBROS Time2 candidatos pos4: 9=鹿丸 12=志乃 13=牙 2=佐助')
run('TIME 2 (Hinata+Temari+鹿丸9)', ['14', '35', '9'])
run('TIME 2b (Hinata+Temari+Sasuke2)', ['14', '35', '2'])
