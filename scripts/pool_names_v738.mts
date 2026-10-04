// nomes residuais APENAS do pool atual do jogador (15 ninjas + 5 mains)
import { ptSkillName, cnResidual } from '../src/lib/skillTranslate'
import ninjasJson from '../src/data/ninjas.json'
import leadersJson from '../src/data/leaders.json'
interface Skill { name: string; des?: string }
const POOL = ['1','2','3','6','9','10','11','12','13','14','15','16','17','34','35']
const ninjas = ninjasJson as unknown as { id: string; namePt: string; mystic?: Skill; normal?: Skill; chases?: Skill[]; passives?: Skill[] }[]
const leaders = leadersJson as unknown as { namePt: string; mystics?: Skill[]; normals?: Skill[]; chases?: Skill[]; passivesA?: Skill[]; passivesB?: Skill[] }[]
const names = new Map<string, string>()
for (const n of ninjas) {
  if (!POOL.includes(n.id)) continue
  for (const s of [n.mystic, n.normal, ...(n.chases||[]), ...(n.passives||[])]) {
    if (!s) continue
    const t = ptSkillName(s.name)
    if (cnResidual(t) > 0) names.set(s.name, t)
  }
}
for (const l of leaders) {
  for (const s of [...(l.mystics||[]), ...(l.normals||[]), ...(l.chases||[]), ...(l.passivesA||[]), ...(l.passivesB||[])]) {
    if (!s) continue
    const t = ptSkillName(s.name)
    if (cnResidual(t) > 0) names.set(s.name, t)
  }
}
for (const [cn, pt] of names) console.log(`  ${cn}  =>  ${pt}   [ATUAL: ${pt}]`)
console.log('total:', names.size)
