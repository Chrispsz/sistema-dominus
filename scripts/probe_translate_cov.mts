import { NINJAS } from '../src/lib/nol'
import { ptSkillName, ptSkillDes, cnResidual } from '../src/lib/skillTranslate'

let desTot = 0, desCn = 0, nmTot = 0, nmCn = 0
const residualTokens = new Map<string, number>()
for (const n of NINJAS) {
  const skills = [n.mystic, n.normal, ...n.chases, ...n.passives]
  for (const s of skills) {
    const de = ptSkillDes(s.des || '')
    const r = cnResidual(de)
    desTot += (s.des || '').length; desCn += r
    // coleta os tokens CN residuais da des (runs de kanji)
    const runs = de.match(/[\u4e00-\u9fff]{1,10}/g) || []
    for (const run of runs) residualTokens.set(run, (residualTokens.get(run) || 0) + 1)
    const nm = ptSkillName(s.name || '')
    nmTot += (s.name || '').length; nmCn += cnResidual(nm)
  }
}
console.log(`DES: residual ${desCn}/${desTot} chars (${(100*desCn/desTot).toFixed(1)}%)`)
console.log(`NOME: residual ${nmCn}/${nmTot} chars (${(100*nmCn/nmTot).toFixed(1)}%)`)
const top = [...residualTokens.entries()].sort((a,b)=>b[1]-a[1]).slice(0,45)
console.log('top tokens residuais:', JSON.stringify(top))
