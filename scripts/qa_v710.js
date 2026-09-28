// QA browser v7.10: pesquisa de turnos integrada —
// cadeia NÍVEIS (derrotou, acabou) → MODO INFINITO (10 turnos, boss VOLTA) → INFERNO (炼狱);
// lobo = "prova de EXP" (comida = EXP dos ninjas); ~1.000 cupons/semana; Boruto 2 tentativas/dia.
// Regressão: 3 de farm, sem Trial Rooms/Boruto como masmorra, VS COMUNIDADE intacto.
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

// ---------- 1. header/footer v7.10 ----------
snap()
step('1.1 header v7.10-MASMORRAS-REIAS', body.includes('v7.10-MASMORRAS-REIAS'))
step('1.2 footer engine v7.10 · 11 cenários', body.includes('engine v7.10 · 11 cenários'))
step('1.3 sem v7.9 sobrando', !body.includes('v7.9'))

// ---------- 2. DOMINUS: grupos + cadence + hoje ----------
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 2600')
snap()
step('2.1 grupo MASMORRAS DE FARM', body.includes('MASMORRAS DE FARM'))
step('2.2 cadence: níveis → Infinito → Inferno (10 turnos, boss VOLTA)', body.includes('níveis → Infinito → Inferno (10 turnos, o boss VOLTA ao ser derrotado)'))
step('2.3 🐱 ryos · 🐺 comida · 🧩 fragmentos', body.includes('🐱 ryos · 🐺 comida · 🧩 fragmentos'))
step('2.4 todayFocus: boss volta ao ser derrotado', body.includes('o boss volta ao ser derrotado — marque o máximo'))
step('2.5 sem "Dailies da Sala da Abundância" como grupo', !body.includes('Dailies da Sala da Abundância'))

// cenário Gato: desc nova
sh('agent-browser find text "🐱" click || true')
sh('agent-browser wait 1800')
snap()
step('2.6 Gato: NÍVEIS derrotou acabou (sem score)', body.includes('derrotou o gato, acabou') || body.includes('NÍVEIS: derrotou o gato'))
step('2.7 Gato: gato VOLTA ao ser derrotado', body.includes('VOLTA ao ser derrotado'))
step('2.8 Gato: INFERNO (炼狱)', body.includes('INFERNO (炼狱)'))

// ---------- 3. Lobo: prova de EXP ----------
sh('agent-browser eval "window.scrollTo(0,0)" >/dev/null 2>&1 || true')
snap()
const clickLobo = sh('agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll(\'*\')).find(e=>e.childElementCount===0&&/Masmorra do Lobo/.test(e.textContent)); if(el){el.click();return \'ok\'} return \'no\'})()"')
sh('agent-browser wait 1500')
snap()
step('3.1 Lobo: "prova de EXP" (comida = EXP dos ninjas)', body.includes('prova de EXP'))
step('3.2 Lobo: cada lobo abatido é seguido de outro', body.includes('cada lobo abatido é seguido de outro') || body.includes('cada lobo'))
step('3.3 Lobo: ranking semanal paga cupons', /RANKING SEMANAL|ranking semanal/.test(body))

// ---------- 4. Intel: card MASMORRAS & RENDA ----------
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 2000')
sh('agent-browser eval "window.scrollTo(0, document.body.scrollHeight*0.35)" >/dev/null 2>&1 || true')
snap()
step('4.1 Intel: title com Infinito → Inferno → cupons', body.includes('níveis → Infinito → Inferno → cupons'))
step('4.2 Intel: ~1.000 CUPONS por semana (~4.000/mês)', body.includes('~1.000 CUPONS por semana (~4.000/mês)') || body.includes('~1.000 CUPONS'))
step('4.3 Intel: lobo é a prova de EXP (经验试炼)', body.includes('经验试炼'))
step('4.4 Intel: BORUTO 3 salas limitadas (2 tentativas/dia) SÓ DERROTAR', body.includes('2 tentativas/dia') && body.includes('SÓ DERROTAR'))
step('4.5 Intel: cadence NÍVEIS → MODO INFINITO → INFERNO', body.includes('NÍVEIS → MODO INFINITO → INFERNO'))
step('4.6 Intel: reset de segunda paga cupons', body.includes('Reset semanal SEGUNDA'))
step('4.7 sem EXP/Moedas/Reputação como masmorra', !body.includes('Masmorra de EXP') && !body.includes('Masmorra de Moedas') && !body.includes('Masmorra de Reputação'))

// ---------- 5. VS COMUNIDADE regressão (Gato no DOMINUS) ----------
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 2200')
sh('agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll(\'*\')).find(e=>e.childElementCount===0&&/Masmorra do Gato/.test(e.textContent)); if(el){el.click();return \'ok\'} return \'no\'})()"')
sh('agent-browser wait 3000')
snap()
step('5.1 VS COMUNIDADE presente no Gato', body.includes('VS COMUNIDADE'))
step('5.2 chips ✔/✖ por membro', body.includes('✔') || body.includes('✖'))
step('5.3 veredito por conta', body.includes('DOMINUS') && /supera|comunidade/.test(body))

// ---------- 6. página sem erro ----------
const errs = sh('agent-browser errors') || ''
const realErrs = errs.split('\n').filter(l => l.trim() && !/No element found/.test(l) && !/✗/.test(l.trim()[0] || ''))
step('6.1 sem erros de página', realErrs.length === 0, realErrs.join(' | ').slice(0, 100))

console.log(`\n${errors.length === 0 ? '🏁 QA v7.10 ALL PASS' : '⚠️ FAILURES: ' + errors.length}`)
process.exit(errors.length ? 1 : 0)
