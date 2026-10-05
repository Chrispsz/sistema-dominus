// top runs CN residuais em NOMES de skill (ptSkillName)
import { ptSkillName, cnResidual } from '../src/lib/skillTranslate'
import leadersJson from '../src/data/leaders.json'
import ninjasJson from '../src/data/ninjas.json'
interface Skill { name: string }
const leaders = leadersJson as unknown as { skills?: { name: string }[] }[]
const ninjas = ninjasJson as unknown as { mystic?: Skill; normal?: Skill; chases?: Skill[]; passives?: Skill[]; passivesA?: Skill[]; passivesB?: Skill[] }[]
const freq = new Map<string, number>()
let nTotal = 0, nResid = 0
const all = [...ninjas, ...leaders]
for (const n of all) {
  for (const s of [n.mystic, n.normal, ...(n.chases||[]), ...(n.passives||[]), ...(n.passivesA||[]), ...(n.passivesB||[])]) {
    if (!s) continue
    nTotal++
    const t = ptSkillName(s.name)
    nResid += cnResidual(t)
    if (cnResidual(t) > 0) {
      const runs = t.match(/[\u4e00-\u9fff]{1,10}/g) || []
      for (const r of runs) freq.set(r, (freq.get(r) || 0) + 1)
    }
  }
}
console.log(`nomes: ${nTotal} · residual ${nResid} (${(nResid/nTotal).toFixed(2)}/nome)`)
const top = [...freq.entries()].sort((a,b)=>b[1]-a[1]).slice(0, 80)
console.log(top.map(([k,v])=>`${k}(${v})`).join(' · '))
// amostra de nomes completos com residual
const samples: string[] = []
for (const n of ninjas) {
  for (const s of [n.mystic, n.normal, ...(n.chases||[]), ...(n.passives||[])]) {
    if (!s) continue
    const t = ptSkillName(s.name)
    if (cnResidual(t) > 2 && samples.length < 25) samples.push(t)
  }
}
console.log('\namostras:', samples.slice(0, 25).join(' | '))
