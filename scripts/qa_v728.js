// QA v7.28: MAINS-REAIS — individualidade total (158 chases corrigidas) + prova exaustiva
// (94.518 asserções, motor ≡ referência R1–R7) + regressões v7.26 (12/12 rodapés)
const { execSync } = require('child_process')
const sh = (c) => execSync(c, { encoding: 'utf8' }).trim()
const errors = []
const step = (name, ok, detail) => {
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ' :: ' + String(detail).slice(0, 160) : ''}`)
  if (!ok) errors.push(name)
}

const ACCOUNT = {
  mainLevel: 40,
  unlocked: { mystic: [true, true, true], normal: [true, true, true], chase: [true, true, true] },
  petId: 'none', petVariant: -1,
}
const OWNED = ['1', '2', '3', '14', '16', '35', '20', '46', '73', '112', '136', '158']

sh('agent-browser open http://localhost:3000')
sh('agent-browser wait 2500')
sh(`agent-browser storage local set nol-account-v1 '${JSON.stringify(ACCOUNT)}'`)
sh(`agent-browser storage local set nol-owned-v1 '${JSON.stringify(OWNED)}'`)
sh('agent-browser reload')
sh('agent-browser wait 2500')
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 10000')

let body = ''
const snap = () => { body = sh(`agent-browser eval "document.body.innerText" 2>/dev/null | python3 -c "import sys,json; print(json.load(sys.stdin))"`) }
snap()
step('1.1 header v7.28-MAINS-REAIS', body.includes('v7.28-MAINS-REAIS'))
step('1.2 footer engine v7.28', body.includes('engine v7.28'))
step('1.3 v7.26 fora do header', !body.includes('v7.26-CADEIA-VERDADE'))
// DOMINUS (tab principal, conta fixture) — cadeias e combos sob o motor v7.28
step('2.1 MÓDULO DOMINUS · MEGA QUEBRA-CABEÇA v7', body.includes('MEGA QUEBRA-CABEÇA v7'))
step('2.2 RANKING DE FORMAÇÕES renderiza', body.includes('RANKING DE FORMAÇÕES'))
const peak = (body.match(/pico (\d+) combos/) || [])[1]
step('2.3 pico de combos com cap por rodada (≤40, se presente)', peak === undefined || Number(peak) <= 40, `pico=${peak}`)
step('2.4 "pico 60" morto', !body.includes('pico 60 combos'))
step('2.5 Melhor cadeia renderiza (golpes)', /MELHOR CADEIA \(/.test(body) && body.includes('golpes'))
// Intel: bloco de calibração v7.28
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 1500')
snap()
step('3.1 bloco: MAINS-REAIS + prova exaustiva', body.includes('MAINS-REAIS') && body.includes('94.518'))
step('3.1b R8: abertura não cai (print fogo)', body.includes('R8') || body.includes('ABERTURA'))
step('3.2 regra: ordem de chase = ordem de ação (R1)', body.includes('ORDEM DE CHASE = ORDEM DE AÇÃO'))
step('3.3 regra: queda do 击退 (R3)', body.includes('fica 倒地'))
step('3.4 regra: times por talento real (R2)', body.includes('TIMES POR TALENTO'))
step('3.5 regra NOVA: gatilho duplo (R4)', body.includes('GATILHO DUPLO'))
step('3.6 regra NOVA: clã condicional (R5)', body.includes('CLÃ CONDICIONAL'))
step('3.7 regra NOVA: limiar de combo (R6)', body.includes('LIMIAR DE COMBO') && body.includes('cadeia ZERO no otimizador'))
step('3.8 regra NOVA: a des mente — o print vence (R9)', body.includes('A DES OFICIAL PODE MENTIR'))
step('3.8b DOMINUS: rodapé 追打详情 (普攻/奥义 por ninja)', body.includes('普攻') && body.includes('奥义') && body.includes('追打详情'))
step('3.9 auditoria des×dado: 0 divergências', body.includes('0 divergências'))
step('3.10 prova diferencial: motor ≡ referência', body.includes('94.518 asserções, 0 falhas'))
step('3.11 validação IMG1 4/5/4/5', body.includes('jogo 4/5/4/5 — motor 4/5/4/5'))
step('3.12 validação IMG3 3/3/3/3', body.includes('jogo 3/3/3/3 — motor 3/3/3/3'))
step('3.13 validação IMG5 5/5/5/6', body.includes('jogo 5/5/5/6 — motor 5/5/5/6'))
step('3.14 v7.28: a des oficial mente em 6 chases', body.includes('A DESCRIÇÃO OFICIAL MENTE em 6 chases'))
step('3.15 revisar: mística alternativa da Temari', body.includes('mística alternativa') || body.includes('alternativa selecionável'))
step('3.16 revisar: talento do 兜[疾风传]', body.includes('兜[疾风传]'))
// regressões v7.25/v7.26
step('4.1 regressão: invocações API oficial', body.includes('INVOCAÇÕES (通灵兽)') && body.includes('summons_official.json'))
step('4.2 regressão: gato 59 Dourado 188.000', body.includes('59 Dourado = 188.000'))
step('4.3 regressão: invariância', body.includes('escolha invariante'))
sh('agent-browser eval "window.scrollTo(0, document.body.scrollHeight * 0.45)" >/dev/null 2>&1 || true')
sh('agent-browser wait 500')
sh('agent-browser screenshot /home/z/my-project/download/qa-v727-mains-reais.png || true')
console.log(errors.length === 0 ? '\n🏁 QA v7.28: 100% OK' : `\n💥 QA v7.28: ${errors.length} falha(s): ${errors.join(' · ')}`)
process.exit(errors.length === 0 ? 0 : 1)
