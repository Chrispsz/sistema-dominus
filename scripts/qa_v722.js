// QA v7.22: MENU-GATO — pack 1 do protocolo absorvido (estrutura do menu 丰饶之间)
// (1) versão v7.22
// (2) Intel: bloco CURVA DOS CHEFES com menu absorvido + escala absoluta + falta HP (pack 2)
// (3) regressões: protocolo de prints + invariância + eixos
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
step('1.1 header v7.22-MENU-GATO', body.includes('v7.22-MENU-GATO'))
step('1.2 footer engine v7.22', body.includes('engine v7.22'))
step('1.3 versão anterior v7.21 fora do header', !body.includes('v7.21-PROTOCOLO-PRINTS'))

// ---------- 2. Intel: curva dos chefes — gato ----------
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 1500')
snap()
step('2.1 bloco CURVA DOS CHEFES — COLETA EM ANDAMENTO', body.includes('CURVA DOS CHEFES — COLETA EM ANDAMENTO'))
step('2.2 menu absorvido: 3 faixas (37/47/59)', body.includes('GATO · menu absorvido') && body.includes('37 / 47 / 59'))
step('2.3 dificuldades Normal/Dourado/Extremo', body.includes('Normal') && body.includes('Dourado') && body.includes('Extremo'))
step('2.4 infinitos com regras (respawn · combo+40%)', body.includes('respawn contínuo') && body.includes('combo +40%'))
step('2.5 regra ativa perseguição +1000% + 2 entradas/dia', body.includes('perseguição +1000%') && body.includes('2 entradas/dia'))
step('2.6 escala absoluta: top1 65.9亿 + recordes 9487.3万/2964.2万', body.includes('65.9亿') && body.includes('9487.3万') && body.includes('2964.2万'))
step('2.7 pendência pack 2: HP por faixa × cor', body.includes('HP do gato por faixa × cor'))

// ---------- 3. regressões ----------
step('3.1 protocolo de prints mantido', body.includes('PROTOCOLO DE PRINTS DE PROGRESSÃO'))
step('3.2 invariância mantida (VIABILIDADE)', body.includes('VIABILIDADE'))
step('3.3 eixos de crescimento mantidos', body.includes('EIXOS DE CRESCIMENTO'))

// ---------- screenshot ----------
sh('agent-browser eval "window.scrollTo(0, document.body.scrollHeight * 0.45)" >/dev/null 2>&1 || true')
sh('agent-browser wait 500')
sh('agent-browser screenshot /home/z/my-project/download/qa-v722-menu-gato.png || true')

console.log(errors.length === 0 ? '\n🏁 QA v7.22: 100% OK' : `\n💥 QA v7.22: ${errors.length} falha(s): ${errors.join(' · ')}`)
process.exit(errors.length === 0 ? 0 : 1)
