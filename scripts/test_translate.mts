// Teste do tradutor CN→PT com os 2 ninjas do usuário (AD0006 Genma, AD0031 Guruguru)
import ninjasJson from '../src/data/ninjas.json'
import { ptSkillDes, ptSkillName, cnResidual, ptSummary } from '../src/lib/skillTranslate'

interface Skill { name: string; des: string }
interface Nx { id: string; namePt: string; name: string; grade: string; element: string; summary?: string; mystic: Skill; normal: Skill; chases: (Skill & { times: number })[]; passives: Skill[] }
const arr = ninjasJson as unknown as Nx[]

for (const id of ['AD0006', 'AD0031']) {
  const n = arr.find(x => x.id === id)!
  console.log('═'.repeat(70))
  console.log(`${n.id} ${n.namePt} (${n.name}) — ${n.grade} ${n.element}`)
  console.log('RESUMO:', ptSummary(n))
  for (const [label, s] of [['MYSTIC', n.mystic], ['NORMAL', n.normal]] as const) {
    const nm = ptSkillName(s.name), de = ptSkillDes(s.des)
    console.log(`${label}: ${nm} ${cnResidual(nm) ? '⟨CN:' + cnResidual(nm) + '⟩' : ''}`)
    console.log('  ', de, cnResidual(de) ? `⟨CN residual: ${cnResidual(de)}⟩` : '')
  }
  for (const c of n.chases) {
    const nm = ptSkillName(c.name), de = ptSkillDes(c.des)
    console.log(`CHASE(${c.times}×): ${nm}`)
    console.log('  ', de, cnResidual(de) ? `⟨CN residual: ${cnResidual(de)}⟩` : '')
  }
  for (const p of n.passives) {
    const nm = ptSkillName(p.name), de = ptSkillDes(p.des)
    console.log(`PASSIVA: ${nm}`)
    console.log('  ', de, cnResidual(de) ? `⟨CN residual: ${cnResidual(de)}⟩` : '')
  }
}

// amostra aleatória: quantos residuais nas 346
let full = 0, partial = 0
for (const n of arr) {
  const des = [n.mystic?.des, n.normal?.des, ...(n.chases || []).map(c => c.des), ...(n.passives || []).map(p => p.des)].join(' ')
  const pt = ptSkillDes(des || '')
  if (cnResidual(pt) === 0) full++
  else partial++
}
console.log('═'.repeat(70))
console.log(`DESCRICOES sem CN: ${full}/${arr.length} ninjas | com residuo CN: ${partial}`)
