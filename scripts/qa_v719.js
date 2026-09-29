// QA v7.19: PROGRESSAO-MATEMATICA + Sasori Jovem = Gênese
// (1) versão v7.19
// (2) Intel: eixos de crescimento + bônus de conta + invariância + calibração por prints
// (3) busca por apelido "Sasori Jovem" acha a carta Gênese (231) na aba 📖 Ninjas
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
const norm = (s) => String(s).replace(/^"|"$/g, '').trim()

sh('agent-browser open http://localhost:3000')
sh('agent-browser wait 3000')
sh(`agent-browser storage local set nol-account-v1 '${JSON.stringify(ACCOUNT)}'`)
sh(`agent-browser storage local set nol-owned-v1 '${JSON.stringify(OWNED)}'`)
sh('agent-browser reload')
sh('agent-browser wait 2500')

let body = ''
const snap = () => { body = sh(`agent-browser eval "document.body.innerText" 2>/dev/null | python3 -c "import sys,json; print(json.load(sys.stdin))"`) }

// ---------- 1. versão ----------
snap()
step('1.1 header v7.19-PROGRESSAO', body.includes('v7.19-PROGRESSAO'))
step('1.2 footer engine v7.19', body.includes('engine v7.19'))

// ---------- 2. Intel: matemática da progressão ----------
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 1500')
snap()
step('2.1 seção 🧬 eixos de crescimento', body.includes('EIXOS DE CRESCIMENTO'))
step('2.2 eixo estrelas/treino com CP alto (fonte CN)', body.includes('ALTO rendimento de CP') || body.includes('ALTA de CP'))
step('2.3 seção 🏦 bônus de conta (8 sistemas)', body.includes('BÔNUS DE CONTA'))
step('2.4 prioridade oficial 升阶 (ATK→DEF→HP→iniciativa→RES)', body.includes('ATAQUE → DEFESA → VIDA → INICIATIVA → RESISTÊNCIA'))
step('2.5 bloco 🧮 invariância (multiplicação igual não muda a ordem)', body.includes('NA MESMA PROPORÇÃO') && body.includes('ORDEM'))
step('2.6 bloco 📸 calibração por prints', body.includes('print de PROGRESSÃO') && body.includes('fórmula aprendida'))
step('2.7 chefe da guilda Cobra = contagem de COMBO mantido', body.includes('Chefe 2 (Cobra)'))

// ---------- 3. Sasori (Jovem) = Gênese: busca por apelido ----------
sh('agent-browser find text "📖 Ninjas" click || true')
sh('agent-browser wait 1500')
sh(`agent-browser eval "(() => { const i = document.querySelector('input[placeholder*=Buscar], input[placeholder*=busca], input[type=search]'); if (i) { const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(i, 'Sasori Jovem'); i.dispatchEvent(new Event('input', { bubbles: true })); return 'ok' } return 'no-input' })()"`)
sh('agent-browser wait 900')
snap()
step('3.1 busca "Sasori Jovem" encontra a Gênese Akatsuki', body.includes('Gênese Akatsuki'))
const badge = norm(sh(`agent-browser eval "(() => { const b = document.body.innerText; return b.includes('\\u201cSasori (Jovem)\\u201d') || b.includes('Sasori (Jovem)') ? 'alias-visivel' : 'sem-badge' })()"`))
step('3.2 alias 🔊 visível na carta', badge === 'alias-visivel', badge)

// ---------- screenshot ----------
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 1200')
sh('agent-browser eval "window.scrollTo(0, document.body.scrollHeight * 0.55)" >/dev/null 2>&1 || true')
sh('agent-browser wait 500')
sh('agent-browser screenshot /home/z/my-project/download/qa-v719-progressao.png || true')

console.log(errors.length === 0 ? '\n🏁 QA v7.19: 100% OK' : `\n💥 QA v7.19: ${errors.length} falha(s): ${errors.join(' · ')}`)
process.exit(errors.length === 0 ? 0 : 1)
