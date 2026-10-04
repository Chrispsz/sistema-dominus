// v7.38 — sonda de cobertura CN->PT: roda ptSkillDes/ptSkillName sobre TODOS os kits
// e lista os tokens CN residuais mais frequentes (para estender o dicionário).
import { ptSkillDes, ptSkillName, cnResidual } from '../src/lib/skillTranslate'
import leadersJson from '../src/data/leaders.json'
import ninjasJson from '../src/data/ninjas.json'

interface Skill { name: string; des?: string; times?: number }
interface Ninja {
  namePt: string
  mystic?: Skill; normal?: Skill
  chases?: Skill[]; passives?: Skill[]; passivesA?: Skill[]; passivesB?: Skill[]
}
const leaders = leadersJson as unknown as Ninja[]
const ninjas = ninjasJson as unknown as Ninja[]

const freq = new Map<string, number>()
const bump = (ctx: string, des: string) => {
  const t = ptSkillDes(des)
  const resid = cnResidual(t)
  if (resid === 0) return 0
  // coleta runs de CJK no texto traduzido
  const runs = t.match(/[\u4e00-\u9fff]{1,8}/g) || []
  for (const r of runs) freq.set(r, (freq.get(r) || 0) + 1)
  return resid
}

let total = 0, resid = 0
for (const n of [...ninjas, ...leaders]) {
  for (const s of [n.mystic, n.normal, ...(n.chases || []), ...(n.passives || []), ...(n.passivesA || []), ...(n.passivesB || [])]) {
    if (!s) continue
    if (s.des) { total++; resid += bump('des', s.des) }
  }
}
// nomes
let nTotal = 0, nResid = 0
for (const n of [...ninjas, ...leaders]) {
  for (const s of [n.mystic, n.normal, ...(n.chases || []), ...(n.passives || []), ...(n.passivesA || []), ...(n.passivesB || [])]) {
    if (!s) continue
    nTotal++
    nResid += cnResidual(ptSkillName(s.name))
  }
}

console.log(`descrições: ${total} · chars CN residuais: ${resid} (${((resid / Math.max(total, 1)) || 0).toFixed(1)}/des)`)
console.log(`nomes:      ${nTotal} · chars CN residuais: ${nResid} (${((nResid / Math.max(nTotal, 1)) || 0).toFixed(1)}/nome)`)
const top = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 60)
console.log('\ntop tokens residuais (run -> ocorrências):')
console.log(top.map(([k, v]) => `${k}(${v})`).join(' · '))
