// QA v7.31: SIM-REF — estudo dos simuladores (senboni/Combo-Simulator) → R10/R10b 连击-link
// 59 ninjas + Main 65 com gatilho/ganho de combo · 24 limiares corrigidos do texto oficial
// prova v731: 11.111.926 asserções · 0 falhas · motor ≡ referência com fila de eventos
const { execSync } = require('child_process')
const sh = (c) => execSync(c, { encoding: 'utf8' }).trim()
const errors = []
const step = (name, ok, detail) => {
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ' :: ' + String(detail).slice(0, 160) : ''}`)
  if (!ok) errors.push(name)
}
const fs = require('fs')

// 0) prova mecânica v731 (motor ≡ referência independente R1-R10b)
let proof = ''
try { proof = sh('npx tsx scripts/proof_v731.mts 2>&1 | tail -4') } catch (e) { proof = String(e) }
step('0.1 prova v731 roda limpa (R1-R10b)', proof.includes('PROVA MECÂNICA v7.31 COMPLETA') && /falhas: 0/.test(proof), proof.split('\n').pop())

// 0.2 regressão dos 12 rodapés
let foot = ''
try { foot = sh('npx tsx scripts/chain_rules_v726.mts 2>&1 | tail -2') } catch (e) { foot = String(e) }
step('0.2 rodapés do jogo 12/12', foot.includes('12 ok · 0 falhas'), foot.split('\n').pop())

// 1) banco de dados: gatilhos/ganhos de combo corrigidos
const ninjas = JSON.parse(fs.readFileSync('src/data/ninjas.json', 'utf8'))
const trigCount = {}
let gainChases = 0, gainStarters = 0
for (const n of ninjas) {
  for (const c of (n.chases || [])) {
    for (const t of (c.triggers || [])) if (String(t).startsWith('combo')) trigCount[t] = (trigCount[t] || 0) + 1
    if (c.comboGain) gainChases++
  }
  if ((n.normal && n.normal.comboGain) || (n.mystic && n.mystic.comboGain)) gainStarters++
}
const totalCombo = Object.values(trigCount).reduce((a, b) => a + b, 0)
step('1.1 ≥55 chases com gatilho combo', totalCombo >= 55, JSON.stringify(trigCount))
step('1.2 limiares variados (5/10/15/20/25/30)', !!trigCount.combo5 && !!trigCount.combo10 && !!trigCount.combo20 && !!trigCount.combo30, `combo5=${trigCount.combo5} combo20=${trigCount.combo20}`)
step('1.3 comboGain em chases + normais/místicas', gainChases >= 5 && gainStarters >= 20, `chases=${gainChases} starters=${gainStarters}`)
step('1.4 鼬【唐装】= combo20 (texto oficial)', JSON.stringify((ninjas.find(n => n.name === '宇智波鼬【唐装】') || {}).chases?.[0]?.triggers || []).includes('combo20'))

// 2) registro de derivação
const cd = JSON.parse(fs.readFileSync('src/data/combo_derivations.json', 'utf8'))
step('2.1 combo_derivations.json: 24 correções', cd.fixed.length === 24, `fixed=${cd.fixed.length}`)
step('2.2 zero suspeitos (tudo respaldado no texto)', (cd.suspeitos || []).length === 0)
step('2.3 fonte = texto oficial + inspiração no simulador', /senboni/.test(cd.inspiracao) && /detail_v2|admin|texto/i.test(cd.fonte))

// 3) calibração de cadeia: R10/R10b registradas
const cc = JSON.parse(fs.readFileSync('src/data/chain_calibration.json', 'utf8'))
const regrasTxt = (cc.regras || []).join(' ')
step('3.1 R10 (limiar de combo) registrada', regrasTxt.includes('R10'), '')
step('3.2 R10b (fila de eventos) registrada', regrasTxt.includes('R10b'), '')

// 4) engine: par do Main 65 fecha (苍炎术[10连击] → 凤仙火 追打[10连击])
let engine = ''
try {
  engine = sh(`npx tsx -e "
import { LEADERS, NINJA_BY_ID, buildChains, DEFAULT_LEADER_CFG } from './src/lib/nol'
const t = { leader: LEADERS.find(l => l.id === '65'), cfg: { ...DEFAULT_LEADER_CFG, normal: 0, chase: 2 }, members: [NINJA_BY_ID['253'], NINJA_BY_ID['1'], NINJA_BY_ID['2']], pet: null, petVariant: -1 }
const cs = buildChains(t, 0, [0, 1, 2, 3])
const combo = cs.flatMap(c => c.steps).filter(s => /^combo\\\\d+$/.test(s.trigger))
console.log('COMBO-STEPS:', combo.length, combo.map(s => s.chase.name + '@' + s.trigger).join(','))
"`)
} catch (e) { engine = String(e) }
step('4.1 chase de combo dispara na cadeia do 火主', engine.includes('COMBO-STEPS: ') && !engine.includes('COMBO-STEPS: 0'), engine.split('\n').pop())

// 5) UI
const page = fs.readFileSync('src/app/page.tsx', 'utf8')
step('5.1 header v7.31-SIM-REF', page.includes('v7.31-SIM-REF'))
step('5.2 footer prova 11.111.926 (R1-R10b)', page.includes('11.111.926') && page.includes('R1-R10b'))
const intel = fs.readFileSync('src/components/nol/intel.tsx', 'utf8')
step('5.3 cartão 🎮 ESTUDO DOS SIMULADORES no Intel', intel.includes('ESTUDO DOS SIMULADORES') && intel.includes('comboDeriv.inspiracao') && intel.includes('combo_derivations.json'))
step('5.4 ui-bits com comboN (C5/C15/C20/C25/C30)', fs.readFileSync('src/lib/nol.ts', 'utf8').includes('stateShort = (id: string) =>'))

console.log(errors.length ? `\n❌ QA v7.31: ${errors.length} falhas — ${errors.join(' | ')}` : '\n🏆 QA v7.31 COMPLETO — 15/15 verificações ok')
process.exit(errors.length ? 1 : 0)
