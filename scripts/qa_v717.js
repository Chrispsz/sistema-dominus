// QA browser v7.17: INVOCACOES-OK
// (1) versão v7.17 + regra das invocações autorizada pelo jogador
// (2) AUTO usa o banco 12 × variantes quando nada marcado (header + roster)
// (3) TrustPanel: 🐾 regra v7.17 + ⚔️ NOVO bloco "Como o % de dano é medido"
// (4) chips das invocações com nomes PT-BR + tooltip desPt
// (5) toggle manual do Infinito + métricas VERDADE-REAL intactos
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
sh('agent-browser storage local set nol-ui-v1 ""')
sh('agent-browser storage local set nol-scenario-v1 ""')
sh('agent-browser reload')
sh('agent-browser wait 2500')

let body = ''
const snap = () => { body = sh(`agent-browser eval "document.body.innerText" 2>/dev/null | python3 -c "import sys,json; print(json.load(sys.stdin))"`) }

// ---------- 1. versão + regra nova no header ----------
snap()
step('1.1 header v7.17-INVOCACOES-OK', body.includes('v7.17-INVOCACOES-OK'))
step('1.2 footer engine v7.17', body.includes('engine v7.17'))
step('1.3 header: AUTO usa o banco 12 × variantes', body.includes('invocações: AUTO · banco 12 × variantes'))
step('1.4 badge 💾 PROGRESSO SALVO mantido', body.includes('PROGRESSO SALVO'))
step('1.5 badge KUCHIYOSE AUTO · BANCO 12 × VARIANTES (texto antigo fora)', body.includes('BANCO 12 × VARIANTES') && !body.includes('SEM DADOS COMPLETOS'))

// ---------- 2. TrustPanel: 🐾 v7.17 + ⚔️ régua de dano ----------
step('2.1 painel COMO A SIMULAÇÃO FUNCIONA presente', body.includes('COMO A SIMULAÇÃO FUNCIONA'))
sh('agent-browser find text "COMO A SIMULAÇÃO FUNCIONA" click || true')
sh('agent-browser wait 600')
snap()
step('2.2 🐾 regra v7.17 (dado oficial confirmado)', body.includes('Invocações — regra v7.17'))
step('2.3 🐾 cita fonte oficial (combo.js)', body.includes('combo.js'))
step('2.4 ⚔️ bloco "Como o % de dano é medido"', body.includes('Como o % de dano é medido'))
step('2.5 ⚔️ RÉGUA DE REFERÊNCIA com vida fixa', body.includes('RÉGUA DE REFERÊNCIA'))
step('2.6 ⚔️ invariância: multiplicação igual não muda a ordem', body.includes('INVARIÁVEL') && body.includes('NA MESMA PROPORÇÃO'))

// ---------- 3. ranking intacto (Gato, NÍVEIS) ----------
sh('agent-browser find text "🐱 Masmorra do Gato (Fukurukumaru)" click || true')
sh('agent-browser wait 6000')
snap()
step('3.1 ranking do Gato renderizado', body.includes('RANKING DE FORMAÇÕES'))
step('3.2 toggle MODO NÍVEIS manual intacto', body.includes('MODO NÍVEIS: 5 turnos · Infinito OFF'))
step('3.3 régua explícita na linha SIM', body.includes('Gato de referência') || body.includes('gato do nível'))
step('3.4 SEM frases do inimigo (regressão v7.16)', !body.includes('% de vida') && !body.includes('vida preservada'))

// ---------- 4. Minha Conta: chips PT-BR + textos v7.17 ----------
sh('agent-browser find text "📦 Minha Conta" click || true')
sh('agent-browser wait 1200')
snap()
step('4.1 badge: nenhuma marcada = AUTO usa o banco', body.includes('nenhuma marcada = AUTO usa o banco (12 × variantes)'))
step('4.2 "Regra v7.17" no rodapé da seção', body.includes('Regra v7.17'))
step('4.3 prioridade das marcadas documentada', body.includes('Elas têm prioridade'))
step('4.4 faltam FOTOS — convite de prints mantido', body.includes('FOTOS e escalas por estrela'))
const ptNames = ['Gato Ninja', 'Gamakichi', 'Serpente Azul', 'Enma (Rei Macaco)', 'Kamaitachi', 'Salamandra (Sanshōuo)']
step('4.5 chips com nomes PT-BR', ptNames.every(n => body.includes(n)))
const tooltip = norm(sh(`agent-browser eval "document.querySelector('button[title*=Persegue]') ? document.querySelector('button[title*=Persegue]').getAttribute('title') : ''"`))
step('4.6 tooltip desPt (Persegue … dano … estado)', tooltip.includes('Persegue') && tooltip.includes('dano'), tooltip)

// ---------- 5. Simulador: select com nome PT ----------
sh('agent-browser find text "🔗 Simulador" click || true')
sh('agent-browser wait 1200')
snap()
step('5.1 Simulador carrega sem erro', body.includes('Simulador'))

// ---------- screenshot ----------
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 4500')
sh('agent-browser screenshot /home/z/my-project/download/qa-v717-invocacoes-ok.png || true')

console.log(errors.length === 0 ? '\n🏁 QA v7.17: 100% OK' : `\n💥 QA v7.17: ${errors.length} falha(s): ${errors.join(' · ')}`)
process.exit(errors.length === 0 ? 0 : 1)
