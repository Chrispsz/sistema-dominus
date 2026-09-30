// QA v7.26: CADEIA-VERDADE — motor reproduz o jogo 12/12 (ordem de ação, queda do 击退, combo por rodada)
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
step('1.1 header v7.26-CADEIA-VERDADE', body.includes('v7.26-CADEIA-VERDADE'))
step('1.2 footer engine v7.26', body.includes('engine v7.26'))
step('1.3 v7.25 fora do header', !body.includes('v7.25-CADEIA-REAL'))
// MEGA QUEBRA-CABEÇA (tab DOMINUS, conta fixture) — cadeias do motor corrigidas
step('2.1 MÓDULO DOMINUS · MEGA QUEBRA-CABEÇA v7', body.includes('MEGA QUEBRA-CABEÇA v7'))
step('2.2 RANKING DE FORMAÇÕES renderiza', body.includes('RANKING DE FORMAÇÕES'))
const peak = (body.match(/pico (\d+) combos/) || [])[1]
step('2.3 pico de combos com cap por rodada (≤40, se presente)', peak === undefined || Number(peak) <= 40, `pico=${peak}`)
step('2.4 "pico 60" morto', !body.includes('pico 60 combos'))
step('2.5 Melhor cadeia renderiza (golpes)', /MELHOR CADEIA \(/.test(body) && body.includes('golpes'))
// Intel: bloco de calibração atualizado
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 1500')
snap()
step('3.1 bloco CALIBRAÇÃO — RESOLVIDA 12/12', body.includes('RESOLVIDA: o motor reproduz o jogo 12/12'))
step('3.2 regra: ordem de chase = ordem de ação', body.includes('ORDEM DE CHASE = ORDEM DE AÇÃO'))
step('3.3 regra: queda do 击退 (fica 倒地)', body.includes('fica 倒地 (DER)'))
step('3.4 regra: times por talento real', body.includes('TIMES POR TALENTO'))
step('3.5 validação IMG1 4/5/4/5', body.includes('jogo 4/5/4/5 — motor 4/5/4/5'))
step('3.6 validação IMG3 3/3/3/3', body.includes('jogo 3/3/3/3 — motor 3/3/3/3'))
step('3.7 validação IMG5 5/5/5/6', body.includes('jogo 5/5/5/6 — motor 5/5/5/6'))
step('3.8 hipótese do clone substituída', body.includes('Hipótese do clone (v7.25) substituída'))
step('3.9 revisar: descrição 体术 Sasuke/Temari', body.includes('体术攻击 do Sasuke/Temari'))
step('3.10 revisar: 暴怒一击 não dispara', body.includes('NÃO DISPARA na conta nv14'))
// regressões v7.25
step('4.1 regressão: invocações API oficial', body.includes('INVOCAÇÕES (通灵兽)') && body.includes('summons_official.json'))
step('4.2 regressão: gato 59 Dourado 188.000', body.includes('59 Dourado = 188.000'))
step('4.3 regressão: invariância', body.includes('escolha invariante'))
sh('agent-browser eval "window.scrollTo(0, document.body.scrollHeight * 0.45)" >/dev/null 2>&1 || true')
sh('agent-browser wait 500')
sh('agent-browser screenshot /home/z/my-project/download/qa-v726-cadeia-verdade.png || true')
console.log(errors.length === 0 ? '\n🏁 QA v7.26: 100% OK' : `\n💥 QA v7.26: ${errors.length} falha(s): ${errors.join(' · ')}`)
process.exit(errors.length === 0 ? 0 : 1)
