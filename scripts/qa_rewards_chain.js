// QA browser v7.5: cadeia de recompensas (Intel) + glossário (Guia) + vocabulário traduzido (DOMINUS)
const { execSync } = require('child_process')
const sh = (c) => execSync(c, { encoding: 'utf8' }).trim()

const ACCOUNT = {
  mainLevel: 20,
  unlocked: { mystic: [true, true, true], normal: [true, true, true], chase: [true, true, true] },
  petId: 'auto', petVariant: -1,
}
const OWNED = ['1', '2', '184', '194', '246', '248', '250', '252', '213', '136']

const errors = []
const step = (name, ok, detail) => {
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ' :: ' + detail : ''}`)
  if (!ok) errors.push(name)
}

// ---- INTEL ----
sh('agent-browser open http://localhost:3000')
sh('agent-browser wait 3000')
sh(`agent-browser storage local set nol-account-v1 '${JSON.stringify(ACCOUNT)}'`)
sh(`agent-browser storage local set nol-owned-v1 '${JSON.stringify(OWNED)}'`)
sh('agent-browser reload')
sh('agent-browser wait 2500')
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 2000')

const body0 = sh('agent-browser eval "document.body.innerText"')
step('INTEL: título da cadeia', /DO EVENTO DIÁRIO AO PRÊMIO SEMANAL/.test(body0))
const chainNames = ['Masmorra de EXP', 'Masmorra de Moedas', 'Masmorra de Reputação', 'Lobo Infinito', 'Nove-Caudas', 'Gato Infinito', 'Fase de Evento', 'Missões diárias']
const missing = chainNames.filter(n => !body0.includes(n))
step('INTEL: 8 nós da cadeia', missing.length === 0, missing.length ? 'FALTAM: ' + missing.join(', ') : 'todos presentes')
const chainBits = ['O que pede:', 'Paga no dia:', 'Vale para a semana:', '⚡ DOMINUS → cenário']
const missingBits = chainBits.filter(b => !body0.includes(b))
step('INTEL: estrutura req/ganho/semana', missingBits.length === 0, missingBits.join(', ') || 'ok')
step('INTEL: reset semanal explicado', /Reset semanal SEGUNDA 18:00 BR/.test(body0))
step('INTEL: ordem do dia', /Ordem do dia/.test(body0))
step('INTEL: checklist semanal renomeada', /CHECKLIST SEMANAL — a rotina que paga/.test(body0))
step('INTEL: código de brinde traduzido', body0.includes('código de brinde') && !body0.includes('口令码'))
step('INTEL: Banner do Selo sem CN', body0.includes('Banner do Selo') && !body0.includes('封印招募'))
step('INTEL: eventos com nome PT primeiro', /Torneio de Batalha \(斗祭战场\)/.test(body0))
step('INTEL: Expedição em PT', /Expedição Ninja \(忍界远征\)/.test(body0))

// ---- GUIA ----
sh('agent-browser find text "🎓 Guia" click || true')
sh('agent-browser wait 1800')
const bodyG = sh('agent-browser eval "document.body.innerText"')
step('GUIA: palavras da ferramenta', /PALAVRAS DA FERRAMENTA/.test(bodyG))
step('GUIA: Chase definido', bodyG.includes('Chase — o golpe que') && bodyG.includes('emenda'))
step('GUIA: Jutsu Místico definido', /Jutsu Místico — a habilidade FORTE/.test(bodyG.replace(/\n/g, ' ')))
step('GUIA: sem ÓTIMA na UI', !bodyG.includes('ÓTIMA'))
step('GUIA: glossário CN com aviso de função', /A ferramenta inteira já fala português/.test(bodyG))

// ---- DOMINUS ----
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 3000')
// seleciona Gato Infinito (tem amplificador garantido no pool)
sh('agent-browser find text "Gato Infinito (Fukurukumaru)" click || true')
sh('agent-browser wait 9000')
const bodyD = sh('agent-browser eval "document.body.innerText"')
step('DOMINUS: badge AMPLIFICADOR funciona com vocab novo', /AMPLIFICADOR/.test(bodyD))
step('DOMINUS: reason traduzido (+N chase)', /\+\d+ chase em \d+ rodadas/.test(bodyD))
step('DOMINUS: Salto dos Cinco Montes', /Salto dos Cinco Montes/.test(bodyD))
step('DOMINUS: sem 奥义/追打/连击 na UI', !/[奥追连]/.test(bodyD))
const whyOpen = sh(`agent-browser eval "(() => { const ds = Array.from(document.querySelectorAll('details')); const d = ds.find(x => x.querySelector('summary') && x.querySelector('summary').textContent.includes('por qu')); return d ? 'ok' : 'sem why' })()"`).replace(/\"/g, '')
step('DOMINUS: porquê presente', whyOpen === 'ok')
// TrustPanel
const trust = sh(`agent-browser eval "(() => { const ds = Array.from(document.querySelectorAll('details')); const d = ds.find(x => x.textContent.includes('GARANTIDO')); return d ? d.textContent.slice(0, 300) : 'sem trust' })()"`)
step('DOMINUS: TrustPanel sem CN', trust !== 'sem trust' && !/[连追奥]/.test(trust))

// ---- console errors ----
const cerr = sh('agent-browser console get errors 2>/dev/null || agent-browser eval "window.__errs || \'none\'"')
step('CONSOLE limpo', !/error/i.test(cerr) || /none|0 error/i.test(cerr), String(cerr).slice(0, 120))

// ---- screenshot ----
sh('agent-browser screenshot /home/z/my-project/download/dominus-rewards-chain.png || true')
sh(`agent-browser eval "1" >/dev/null`)

// ---- overflow 390px ----
const overflow = sh(`agent-browser eval "(() => { const w = document.documentElement.scrollWidth; const vw = window.innerWidth; return w <= vw + 2 ? 'ok' : 'OVERFLOW ' + w + ' vs ' + vw })()"`).replace(/"/g, '')
step('LAYOUT: sem overflow 390px', overflow === 'ok', overflow)

console.log('\n' + (errors.length ? `❌ FALHAS: ${errors.length}` : '🏁 QA TUDO VERDE'))
process.exit(errors.length ? 1 : 0)
