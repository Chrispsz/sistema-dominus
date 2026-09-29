// QA browser v7.13: TESTA TUDO — Menma "sem dados" explicado + busca livre ≥ vídeo.
// Card do usuário: Lobo Intermediário (Jiraiya + Chōji + Menma do vídeo ferus9908).
// Menma NÃO existe no servidor-base CN (lista admin oficial, 346 ninjas) — o chip
// vermelho agora EXPLICA isso e a busca livre nunca perde de comp core-locked
// (cota de finalistas por main por SIMULAÇÃO — invariante FINALISTAS×SIM).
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

// ---------- 1. header/footer v7.13 ----------
snap()
step('1.1 header v7.13-TESTA-TUDO', body.includes('v7.13-TESTA-TUDO'))
step('1.2 footer engine v7.13 · 11 cenários', body.includes('engine v7.13 · 11 cenários'))
step('1.3 sem v7.12 sobrando', !body.includes('v7.12'))

// ---------- 2. DOMINUS: regressões do toggle manual ----------
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 2600')
snap()
step('2.1 toggle MANUAL intacto: NÍVEIS (5 turnos) · Infinito OFF', body.includes('📙 MODO NÍVEIS: 5 turnos · Infinito OFF'))
step('2.2 sem modo AUTO', !body.includes('AUTO (nv'))
step('2.3 grupo MASMORRAS DE FARM com cadeia 5/10', body.includes('NÍVEIS 5 turnos · ♾️ Infinito 10 turnos (o boss VOLTA)'))

// ---------- 3. Lobo: o card exato que o usuário olhou (Menma sem dados) ----------
const clickLobo = norm(sh('agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll(\'*\')).find(e=>e.childElementCount===0&&/Masmorra do Lobo/.test(e.textContent)); if(el){el.click();return \'ok\'} return \'no\'})()"'))
step('3.1 clique na Masmorra do Lobo', clickLobo === 'ok', clickLobo)
// espera o engine terminar e o VS COMUNIDADE renderizar (poll, não sono fixo)
let ready = false
for (let i = 0; i < 10 && !ready; i++) {
  sh('agent-browser wait 1800')
  snap()
  ready = body.includes('VS COMUNIDADE') && body.includes('Menma')
}
step('3.2 VS COMUNIDADE do Lobo renderizou com o chip Menma', ready)
step('3.3 chip: ✖ Menma (sem dados)', body.includes('✖ Menma') && body.includes('(sem dados)'))
step('3.4 núcleo travado 2/3 (Jiraiya + Chōji donos; Menma é a lacuna)', body.includes('núcleo travado: 2/3'))
step('3.5 explicação nova no card (chip vermelho = sem dados no servidor-base)', body.includes('chip vermelho = ninja sem dados no servidor-base'))
const titleTip = norm(sh(`agent-browser eval "(()=>{const el=document.querySelector('span[title*=\\"não existe no servidor-base\\"]'); return el ? el.getAttribute('title') : 'none'})()"`))
step('3.6 tooltip do Menma explica a causa (não existe no servidor-base CN que alimenta o engine)', titleTip.includes('não existe no servidor-base') && titleTip.includes('melhor substituto'), titleTip.slice(0, 120))
step('3.7 chips ✔ Jiraiya e ✔ Chōji no mesmo card', body.includes('✔ Jiraiya') && body.includes('✔ Chōji'))
step('3.8 veredito medido presente (DOMINUS vs comunidade)', /Veredito para a SUA conta/.test(body))
sh('agent-browser screenshot /home/z/my-project/download/qa-v713-menma-lobo.png || true')

// ---------- 4. Gato: segundo card com Menma + veredito 200.0 ----------
const clickGato = norm(sh('agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll(\'*\')).find(e=>e.childElementCount===0&&/Masmorra do Gato/.test(e.textContent)); if(el){el.click();return \'ok\'} return \'no\'})()"'))
step('4.1 clique na Masmorra do Gato', clickGato === 'ok', clickGato)
let gatook = false
for (let i = 0; i < 10 && !gatook; i++) {
  sh('agent-browser wait 1800')
  snap()
  gatook = body.includes('VS COMUNIDADE') && body.includes('Menma') && /Veredito para a SUA conta/.test(body)
}
step('4.2 Gato: VS COMUNIDADE com Menma + veredito', gatook)
step('4.3 Gato: descrição NÍVEIS (5 TURNOS) e MODO INFINITO (10 TURNOS)', body.includes('NÍVEIS (5 TURNOS)') && body.includes('MODO INFINITO (10 TURNOS)'))

// ---------- 5. Intel: regressões de dados ----------
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 2000')
sh('agent-browser eval "window.scrollTo(0, document.body.scrollHeight*0.35)" >/dev/null 2>&1 || true')
snap()
step('5.1 Intel: NÍVEIS (5 TURNOS …) intacto', body.includes('NÍVEIS (5 TURNOS'))
step('5.2 Intel: MODO INFINITO (10 TURNOS …) intacto', body.includes('MODO INFINITO (10 TURNOS'))
step('5.3 Intel: BOTÃO MANUAL registrado', body.includes('BOTÃO MANUAL'))
step('5.4 Intel: ~1.000 CUPONS por semana intacto', body.includes('~1.000 CUPONS'))

// ---------- 6. página sem erro ----------
const errs = sh('agent-browser errors') || ''
const realErrs = errs.split('\n').filter(l => l.trim() && !/No element found/.test(l) && !/✗/.test(l.trim()[0] || ''))
step('6.1 sem erros de página', realErrs.length === 0, realErrs.join(' | ').slice(0, 100))

console.log(`\n${errors.length === 0 ? '🏁 QA v7.13 ALL PASS' : '⚠️ FAILURES: ' + errors.length}`)
process.exit(errors.length ? 1 : 0)
