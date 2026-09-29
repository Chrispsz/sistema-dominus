// QA v7.24: PET-TRIALS — Provação das Invocações absorvida
const { execSync } = require('child_process')
const sh = (c) => execSync(c, { encoding: 'utf8' }).trim()
const errors = []
const step = (name, ok, detail) => {
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ' :: ' + String(detail).slice(0, 160) : ''}`)
  if (!ok) errors.push(name)
}
sh('agent-browser open http://localhost:3000')
sh('agent-browser wait 3000')
let body = ''
const snap = () => { body = sh(`agent-browser eval "document.body.innerText" 2>/dev/null | python3 -c "import sys,json; print(json.load(sys.stdin))"`) }
snap()
step('1.1 header v7.24-PET-TRIALS', body.includes('v7.24-PET-TRIALS'))
step('1.2 footer engine v7.24', body.includes('engine v7.24'))
step('1.3 versão anterior v7.23 fora do header', !body.includes('v7.23-HP-GATO'))
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 1500')
snap()
step('2.1 bloco PROVAÇÃO DAS INVOCAÇÕES', body.includes('PROVAÇÃO DAS INVOCAÇÕES'))
step('2.2 3 provas de 7 rodadas (dano/perseguições/estados)', body.includes('3 provas de 7 rodadas') && body.includes('PERSEGUIÇÕES') && body.includes('ESTADOS'))
step('2.3 estrelas nv5: 60/120/180 e 70/150/220', body.includes('60/120/180') && body.includes('70/150/220'))
step('2.4 chave: contagens estruturais sem dado de conta', body.includes('ESTRUTURAIS') && body.includes('SEM dado de conta'))
step('2.5 pendências: 体术 popup + dificuldades', body.includes('popup de estrelas do 体术'))
step('3.1 regressão: GATO ABSORVIDO mantido', body.includes('CURVA DOS CHEFES — GATO ABSORVIDO'))
step('3.2 regressão: HP chips mantidos (63.000/800.000)', body.includes('37 Normal · 63.000') && body.includes('炼狱 · 800.000'))
sh('agent-browser eval "window.scrollTo(0, document.body.scrollHeight * 0.45)" >/dev/null 2>&1 || true')
sh('agent-browser wait 500')
sh('agent-browser screenshot /home/z/my-project/download/qa-v724-pet-trials.png || true')
console.log(errors.length === 0 ? '\n🏁 QA v7.24: 100% OK' : `\n💥 QA v7.24: ${errors.length} falha(s): ${errors.join(' · ')}`)
process.exit(errors.length === 0 ? 0 : 1)
