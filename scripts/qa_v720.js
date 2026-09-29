// QA v7.20: GENESE-OK — linha 创生 inteira responde a "Jovem" + invariância com VIABILIDADE
// (1) versão v7.20
// (2) busca por apelido: Deidara/Kakuzu/Hidan "Jovem" acham as cartas Gênese; Sasori Jovem segue ok
// (3) Intel: nota obsoleta "segue fora do catálogo" morta + bloco de invariância com VIABILIDADE
const { execSync } = require('child_process')
const sh = (c) => execSync(c, { encoding: 'utf8' }).trim()

const ACCOUNT = {
  mainLevel: 40,
  unlocked: { mystic: [true, true, true], normal: [true, true, true], chase: [true, true, true] },
  petId: 'auto', petVariant: -1,
}
const OWNED = ['209', '212', 'AD0031', 'AD0006', 'AD0065', '136', '158', '112', '206', '73', '174', '58', '61', '1', '2', '3']

const errors = []
const step = (name, ok, detail) => {
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ' :: ' + String(detail).slice(0, 160) : ''}`)
  if (!ok) errors.push(name)
}

sh('agent-browser open http://localhost:3000')
sh('agent-browser wait 3000')
sh(`agent-browser storage local set nol-account-v1 '${JSON.stringify(ACCOUNT)}'`)
sh(`agent-browser storage local set nol-owned-v1 '${JSON.stringify(OWNED)}'`)
sh('agent-browser reload')
sh('agent-browser wait 2500')

let body = ''
const snap = () => { body = sh(`agent-browser eval "document.body.innerText" 2>/dev/null | python3 -c "import sys,json; print(json.load(sys.stdin))"`) }
const type = (q) => sh(`agent-browser eval "(() => { const i = document.querySelector('input[placeholder*=Buscar], input[placeholder*=busca], input[type=search]'); if (i) { const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(i, '${q}'); i.dispatchEvent(new Event('input', { bubbles: true })); return 'ok' } return 'no-input' })()"`)

// ---------- 1. versão ----------
snap()
step('1.1 header v7.20-GENESE-OK', body.includes('v7.20-GENESE-OK'))
step('1.2 footer engine v7.20', body.includes('engine v7.20'))
step('1.3 versão antiga v7.19 fora do header', !body.includes('v7.19-PROGRESSAO'))

// ---------- 2. linha Gênese responde a "Jovem" (aba 📖 Ninjas) ----------
sh('agent-browser find text "📖 Ninjas" click || true')
sh('agent-browser wait 1500')

type('Deidara Jovem')
sh('agent-browser wait 900')
snap()
step('2.1 busca "Deidara Jovem" → Deidara [Gênese Akatsuki]', body.includes('Deidara [Gênese Akatsuki]'))
step('2.2 alias 🔊 "Deidara (Jovem)" visível', body.includes('Deidara (Jovem)'))

type('Kakuzu Jovem')
sh('agent-browser wait 900')
snap()
step('2.3 busca "Kakuzu Jovem" → Kakuzu [Gênese Akatsuki]', body.includes('Kakuzu [Gênese Akatsuki]'))

type('Hidan Jovem')
sh('agent-browser wait 900')
snap()
step('2.4 busca "Hidan Jovem" → Hidan [Gênese Akatsuki]', body.includes('Hidan [Gênese Akatsuki]'))

type('Sasori Jovem')
sh('agent-browser wait 900')
snap()
step('2.5 regressão: "Sasori Jovem" → Gênese Akatsuki (231)', body.includes('Gênese Akatsuki'))
step('2.6 regressão: alias "Sasori (Jovem)" visível', body.includes('Sasori (Jovem)'))

// ---------- 3. Intel: invariância + VIABILIDADE + nota obsoleta morta ----------
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 1500')
snap()
step('3.1 nota obsoleta "segue fora do catálogo" REMOVIDA', !body.includes('segue fora do catálogo'))
step('3.2 identidade Guran = Guren AD0064 no Intel', body.includes('Guran = Guren'))
step('3.3 invariância: escolha invariante × VIABILIDADE', body.includes('VIABILIDADE') && body.includes('NA MESMA PROPORÇÃO'))
step('3.4 resposta direta: multiplicadores iguais (escolha invariante)', body.includes('multiplicadores iguais'))
step('3.5 regressão: eixos de crescimento mantidos', body.includes('EIXOS DE CRESCIMENTO'))
step('3.6 regressão: calibração por prints mantida', body.includes('print de PROGRESSÃO') && body.includes('fórmula aprendida'))

// ---------- screenshot ----------
sh('agent-browser eval "window.scrollTo(0, document.body.scrollHeight * 0.45)" >/dev/null 2>&1 || true')
sh('agent-browser wait 500')
sh('agent-browser screenshot /home/z/my-project/download/qa-v720-genese-ok.png || true')

console.log(errors.length === 0 ? '\n🏁 QA v7.20: 100% OK' : `\n💥 QA v7.20: ${errors.length} falha(s): ${errors.join(' · ')}`)
process.exit(errors.length === 0 ? 0 : 1)
