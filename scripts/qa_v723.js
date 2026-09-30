// QA v7.23: HP-GATO — pack 2 absorvido (HP real por faixa × cor + infinitos)
// (1) versão v7.23
// (2) Intel: chips de HP real + flag 59 dourado + âncora de conta como pendência
// (3) regressões: protocolo + invariância + eixos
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

// ---------- 1. versão ----------
snap()
step('1.1 header v7.23-HP-GATO', body.includes('v7.23-HP-GATO'))
step('1.2 footer engine v7.23', body.includes('engine v7.23'))
step('1.3 versão anterior v7.22 fora do header', !body.includes('v7.22-MENU-GATO'))

// ---------- 2. Intel: HP real do Gato ----------
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 1500')
snap()
step('2.1 bloco CURVA DOS CHEFES — GATO ABSORVIDO', body.includes('CURVA DOS CHEFES — GATO ABSORVIDO'))
step('2.2 faixa 37: Normal 63.000 / Difícil 72.000 / Extremo 81.000', body.includes('37 Normal · 63.000') && body.includes('37 Difícil · 72.000') && body.includes('37 Extremo · 81.000'))
step('2.3 faixa 47: 90.000 / 115.000 / 134.000', body.includes('47 Normal · 90.000') && body.includes('47 Difícil · 115.000') && body.includes('47 Extremo · 134.000'))
step('2.4 faixa 59: 160.000 / 188.000', body.includes('59 Normal · 160.000') && body.includes('59 Extremo · 188.000'))
step('2.5 infinitos: 无限 220.000 · 炼狱 800.000', body.includes('无限 · 220.000') && body.includes('炼狱 · 800.000'))
step('2.6 flag ⚠ no 59 Difícil (duplicado do roxo)', body.includes('59 Difícil · 160.000 ⚠'))
step('2.7 pendência: âncora de conta para viabilidade absoluta', body.includes('âncora de conta') && body.includes('viabilidade absoluta'))

// ---------- 3. regressões ----------
step('3.1 protocolo de prints mantido', body.includes('PROTOCOLO DE PRINTS DE PROGRESSÃO'))
step('3.2 invariância mantida (VIABILIDADE)', body.includes('VIABILIDADE'))
step('3.3 eixos de crescimento mantidos', body.includes('EIXOS DE CRESCIMENTO'))

// ---------- screenshot ----------
sh('agent-browser eval "window.scrollTo(0, document.body.scrollHeight * 0.45)" >/dev/null 2>&1 || true')
sh('agent-browser wait 500')
sh('agent-browser screenshot /home/z/my-project/download/qa-v723-hp-gato.png || true')

console.log(errors.length === 0 ? '\n🏁 QA v7.23: 100% OK' : `\n💥 QA v7.23: ${errors.length} falha(s): ${errors.join(' · ')}`)
process.exit(errors.length === 0 ? 0 : 1)
