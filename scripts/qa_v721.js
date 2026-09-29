// QA v7.21: PROTOCOLO-PRINTS — protocolo do pack (2 lados da equação) no Intel
// (1) versão v7.21
// (2) Intel: protocolo LADO DO JOGO × LADO DA CONTA + multiplicador COMPOSTO + faixa/exato
// (3) regressões: invariância v7.20 + eixos de crescimento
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
step('1.1 header v7.21-PROTOCOLO-PRINTS', body.includes('v7.21-PROTOCOLO-PRINTS'))
step('1.2 footer engine v7.21', body.includes('engine v7.21'))
step('1.3 versão anterior v7.20 fora do header', !body.includes('v7.20-GENESE-OK'))

// ---------- 2. Intel: protocolo de prints ----------
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 1500')
snap()
step('2.1 título PROTOCOLO DE PRINTS DE PROGRESSÃO', body.includes('PROTOCOLO DE PRINTS DE PROGRESSÃO'))
step('2.2 LADO DO JOGO: arquivo de chefes + barra de vida', body.includes('LADO DO JOGO') && body.includes('barra de vida'))
step('2.3 chefe independe de conta + controle 2 contas', body.includes('independe de conta') && body.includes('prova de que o chefe não escala'))
step('2.4 LADO DA CONTA: âncora k + 3 contas = faixa real', body.includes('LADO DA CONTA') && body.includes('faixa real'))
step('2.5 NÃO isolar por sistema: multiplicador COMPOSTO', body.includes('NÃO precisa isolar por sistema') && body.includes('multiplicador COMPOSTO'))
step('2.6 sem âncora = FAIXA de turnos; com âncora = exato', body.includes('FAIXA de turnos') && body.includes('SUA conta'))

// ---------- 3. regressões ----------
step('3.1 invariância v7.20 intacta (VIABILIDADE × proporção)', body.includes('VIABILIDADE') && body.includes('NA MESMA PROPORÇÃO'))
step('3.2 eixos de crescimento mantidos', body.includes('EIXOS DE CRESCIMENTO'))
step('3.3 fórmula aprendida mantida', body.includes('fórmula aprendida'))

// ---------- screenshot ----------
sh('agent-browser eval "window.scrollTo(0, document.body.scrollHeight * 0.45)" >/dev/null 2>&1 || true')
sh('agent-browser wait 500')
sh('agent-browser screenshot /home/z/my-project/download/qa-v721-protocolo-prints.png || true')

console.log(errors.length === 0 ? '\n🏁 QA v7.21: 100% OK' : `\n💥 QA v7.21: ${errors.length} falha(s): ${errors.join(' · ')}`)
process.exit(errors.length === 0 ? 0 : 1)
