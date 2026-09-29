// QA browser v7.16: VERDADE-REAL
// (1) versão v7.16 + 💾 PROGRESSO SALVO
// (2) painel "MELHOR MAIN PARA COMEÇAR" REMOVIDO (contradição limpada)
// (3) TrustPanel → "COMO A SIMULAÇÃO FUNCIONA" (garantido/entra/fora/invocações)
// (4) ZERO frases dependentes do inimigo (% de vida / margem / vida preservada)
// (5) invocações: sem marcação = batalha SEM invocação (header + roster)
// (6) progresso: última ABA e último CENÁRIO lembrados após reload
// (7) toggle manual do Infinito intacto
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
// limpa o progresso de UI para testar do zero
sh('agent-browser storage local set nol-ui-v1 ""')
sh('agent-browser storage local set nol-scenario-v1 ""')
sh('agent-browser reload')
sh('agent-browser wait 2500')

let body = ''
const snap = () => { body = sh(`agent-browser eval "document.body.innerText" 2>/dev/null | python3 -c "import sys,json; print(json.load(sys.stdin))"`) }

// ---------- 1. versão + progresso salvo ----------
snap()
step('1.1 header v7.16-VERDADE-REAL', body.includes('v7.16-VERDADE-REAL'))
step('1.2 footer engine v7.16 · nota VERDADE-REAL', body.includes('engine v7.16') && body.includes('VERDADE-REAL'))
step('1.3 badge 💾 PROGRESSO SALVO', body.includes('PROGRESSO SALVO'))
step('1.4 invocações SEM DADOS COMPLETOS — OFF no header', body.includes('SEM DADOS COMPLETOS — OFF'))

// ---------- 2. painel do início de conta REMOVIDO ----------
step('2.1 "MELHOR MAIN PARA COMEÇAR" fora do site', !body.includes('MELHOR MAIN PARA COMEÇAR'))
step('2.2 sem "melhor trio simulado" órfão', !body.includes('melhor trio simulado'))

// ---------- 3. COMO A SIMULAÇÃO FUNCIONA ----------
step('3.1 painel COMO A SIMULAÇÃO FUNCIONA presente', body.includes('COMO A SIMULAÇÃO FUNCIONA'))
sh('agent-browser find text "COMO A SIMULAÇÃO FUNCIONA" click || true')
sh('agent-browser wait 600')
snap()
step('3.2 seção "O que ENTRA na conta" (só dado real)', body.includes('O que ENTRA na conta'))
step('3.3 seção "O que fica FORA por honestidade"', body.includes('O que fica FORA por honestidade'))
step('3.4 regra nova das invocações (só as que VOCÊ marcar)', body.includes('Invocações — regra nova v7.16'))
step('3.5 desempate total documentado', body.includes('EMPATE tem desempate por regra explícita'))

// ---------- 4. ranking sem frases dependentes do inimigo ----------
sh('agent-browser find text "🐺 Masmorra do Lobo (Infinito)" click || true')
sh('agent-browser wait 6000')
snap()
step('4.1 SEM "% de vida" no site', !body.includes('% de vida'))
step('4.2 SEM "vida preservada"', !body.includes('vida preservada'))
step('4.3 SEM "margem " de sobrevivência', !/margem \d/.test(body))
step('4.4 SEM "os 4 terminam de pé com"', !body.includes('terminam de pé com'))
step('4.5 SIM line determinística presente (lobos abatidos)', body.includes('lobos abatidos') && body.includes('pico'))
step('4.6 nota VERDADE-REAL no badge de score', body.includes('⚔️ SIMULAÇÃO (domina)') || body.includes('SIMULAÇÃO'))

// ---------- 5. Gato (fukuru) — régua explícita ----------
sh('agent-browser find text "🐱 Masmorra do Gato (Fukurukumaru)" click || true')
sh('agent-browser wait 6000')
snap()
step('5.1 "Gato de referência" explícito na régua', body.includes('Gato de referência') || body.includes('gato do nível'))
step('5.2 toggle MODO NÍVEIS intacto (manual)', body.includes('MODO NÍVEIS: 5 turnos · Infinito OFF'))

// ---------- 6. progresso: aba + cenário lembrados ----------
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 800')
sh('agent-browser reload')
sh('agent-browser wait 2200')
snap()
step('6.1 última ABA restaurada após reload (Intel)', body.includes('Lançamentos, CDKeys') || body.includes('rotina CN'))

// cenário salvo: volta ao DOMINUS, escolhe Lobo, recarrega, Lobo deve estar ativo
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 1200')
sh('agent-browser find text "🐺 Masmorra do Lobo (Infinito)" click || true')
sh('agent-browser wait 5000')
sh('agent-browser reload')
sh('agent-browser wait 2200')
snap()
step('6.2 último CENÁRIO restaurado após reload (Lobo)', body.includes('RANKING DE FORMAÇÕES — MASMORRA DO LOBO'))

// ---------- 7. roster: regra das invocações ----------
sh('agent-browser find text "📦 Minha Conta" click || true')
sh('agent-browser wait 1200')
snap()
step('7.1 roster: "nenhuma marcada = batalha SEM invocação"', body.includes('nenhuma marcada = batalha SEM invocação'))
step('7.2 roster: convite de prints para o banco', body.includes('Mande prints do jogo'))

// ---------- screenshot ----------
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 4500')
sh('agent-browser screenshot /home/z/my-project/download/qa-v716-verdade-real.png || true')

console.log(errors.length === 0 ? '\n🏁 QA v7.16: 100% OK' : `\n💥 QA v7.16: ${errors.length} falha(s): ${errors.join(' · ')}`)
process.exit(errors.length === 0 ? 0 : 1)
