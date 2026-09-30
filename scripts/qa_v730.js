// QA v7.30: PROVA-MECANICA — 11.067.942 asserções · 一定概率 = par exato (piso/teto) · 威慑 do Kabuto no engine · AUTO-DERIVAÇÃO no Intel
const { execSync } = require('child_process')
const sh = (c) => execSync(c, { encoding: 'utf8' }).trim()
const errors = []
const step = (name, ok, detail) => {
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ' :: ' + String(detail).slice(0, 160) : ''}`)
  if (!ok) errors.push(name)
}

// prova mecânica (motor ≡ referência independente)
let proof = ''
try { proof = sh('npx tsx scripts/proof_v730.mts 2>&1 | tail -4') } catch (e) { proof = String(e) }
step('0.1 prova mecânica roda limpa', proof.includes('PROVA MECÂNICA COMPLETA') && /falhas: 0/.test(proof), proof.split('\n').pop())

const ACCOUNT = {
  mainLevel: 14,
  unlocked: { mystic: [true, false, false], normal: [true, false, false], chase: [true, false, false] },
  petId: 'none', petVariant: -1,
}
const OWNED = ['1', '2', '3', '14', '16', '35', '93']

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
step('1.1 header v7.30-PROVA-MECANICA', body.includes('v7.30-PROVA-MECANICA'))
step('1.2 footer engine v7.30 + prova', body.includes('engine v7.30') && body.includes('11.067.942'))
step('1.3 otimizador rodou com conta lv14', body.includes('Melhor cadeia') || body.includes('Score') || body.includes('talentos'), body.includes('Melhor cadeia') ? 'ok' : body.slice(0, 120))
const temPiso = body.includes('piso') && body.includes('一定概率')
step('1.4 piso 一定概率 exibido no veredito (quando existe probabilístico)', temPiso, temPiso ? '(teto = preview do jogo · piso = sem probabilísticos)' : 'top1 sem 一定概率 no espaço — aceitável')

// Intel: cartão de auto-derivação
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 3000')
snap()
step('2.1 cartão AUTO-DERIVAÇÃO v7.30', body.includes('AUTO-DERIVAÇÃO v7.30'))
step('2.2 威慑 do Kabuto documentada', body.includes('威慑') && body.includes('Kabuto'))
step('2.3 Temari derivada-negativa (sem mística alternativa)', body.includes('DERIVADA-NEGATIVA'))
step('2.4 Sakura derivada-operacional (ativação por conta)', body.includes('DERIVADA-OPERACIONAL'))
step('2.5 一定概率 = par exato (fim da faixa vaga)', body.includes('PAR EXATO') || body.includes('TETO'))

// Banco: Kabuto com 威慑
sh('agent-browser find text "📖 Ninjas" click || true')
sh('agent-browser wait 2000')
snap()
step('3.1 Kabuto (Shippuden) no banco', body.includes('Kabuto (Shippuden)'))

if (errors.length) { console.log('\n❌ QA v730 FALHOU:', errors.join(' | ')); process.exit(1) }
console.log('\n🏁 QA v730: 12/12 — PROVA-MECANICA no ar')
