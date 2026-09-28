// QA browser v7.12: TURNOS 5/10 + TOGGLE 100% MANUAL do Modo Infinito.
// Confirmação do jogador: NÍVEIS = 5 turnos (derrotou, acabou) · INFINITO = 10 turnos (boss VOLTA).
// O botão NÃO liga automático por nível — LIGADO ⇄ DESLIGADO, e o engine otimiza o modo exato.
// Regressão: dedup SEM CLONE (nenhuma comp repete personagem-base), VS COMUNIDADE, Intel 5/10.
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
// agent-browser eval devolve string JSON com aspas — normaliza para comparar
const norm = (s) => String(s).replace(/^"|"$/g, '').trim()

sh('agent-browser open http://localhost:3000')
sh('agent-browser wait 3000')
sh(`agent-browser storage local set nol-account-v1 '${JSON.stringify(ACCOUNT)}'`)
sh(`agent-browser storage local set nol-owned-v1 '${JSON.stringify(OWNED)}'`)
sh('agent-browser reload')
sh('agent-browser wait 2500')

let body = ''
const snap = () => { body = sh(`agent-browser eval "document.body.innerText" 2>/dev/null | python3 -c "import sys,json; print(json.load(sys.stdin))"`) }

// ---------- 1. header/footer v7.12 ----------
snap()
step('1.1 header v7.12-TURNOS-5-10', body.includes('v7.12-TURNOS-5-10'))
step('1.2 footer engine v7.12 · 11 cenários', body.includes('engine v7.12 · 11 cenários'))
step('1.3 sem v7.11 sobrando', !body.includes('v7.11'))

// ---------- 2. DOMINUS: toggle manual + cadence ----------
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 2600')
snap()
step('2.1 grupo MASMORRAS DE FARM', body.includes('MASMORRAS DE FARM'))
step('2.2 cadence: NÍVEIS 5 turnos · Infinito 10 turnos (boss VOLTA)', body.includes('NÍVEIS 5 turnos · ♾️ Infinito 10 turnos (o boss VOLTA)'))
step('2.3 toggle MANUAL: estado inicial = NÍVEIS (5 turnos) · Infinito OFF', body.includes('📙 MODO NÍVEIS: 5 turnos · Infinito OFF'))
step('2.4 SEM modo AUTO no botão', !body.includes('AUTO (nv'))
step('2.5 todayFocus: NÍVEIS = 5 turnos · INFINITO = 10', body.includes('NÍVEIS = 5 turnos (derrotou o chefe, acabou) · ♾️ MODO INFINITO = 10 turnos'))

// ---------- 3. toggle: clique → LIGADO (Infinito, 10 turnos) → clique → DESLIGADO ----------
const clickToggle = norm(sh(`agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll('button')).find(b=>/MODO N\\\\u00cdVEIS|MODO INFINITO/.test(b.textContent)); if(el){el.click();return 'ok'} return 'no'})()"`))
sh('agent-browser wait 1200')
snap()
step('3.1 clique no toggle → MODO INFINITO LIGADO · 10 turnos', clickToggle === 'ok' && body.includes('♾️ MODO INFINITO: LIGADO · 10 turnos'), clickToggle)
norm(sh('agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll(\'button\')).find(b=>/MODO INFINITO/.test(b.textContent)); if(el){el.click();return \'ok\'} return \'no\'})()"'))
sh('agent-browser wait 1200')
snap()
step('3.2 segundo clique → volta a NÍVEIS (toggle binário)', body.includes('📙 MODO NÍVEIS: 5 turnos · Infinito OFF'))

// ---------- 4. cenário Gato: desc 5/10 (o Gato já vem selecionado pelo todayFocus) ----------
const clickGato = norm(sh('agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll(\'*\')).find(e=>e.childElementCount===0&&/Masmorra do Gato/.test(e.textContent)); if(el){el.click();return \'ok\'} return \'no\'})()"'))
sh('agent-browser wait 3200')
snap()
step('4.1 Gato selecionado (pilha ou todayFocus)', clickGato === 'ok' && body.includes('Masmorra do Gato — paga RYOS'), clickGato)
step('4.2 Gato: NÍVEIS (5 TURNOS) — derrotou o gato, acabou', body.includes('NÍVEIS (5 TURNOS)') && body.includes('derrotou o gato, acabou'))
step('4.3 Gato: MODO INFINITO (10 TURNOS) — gato VOLTA', body.includes('MODO INFINITO (10 TURNOS)') && body.includes('VOLTA ao ser derrotado'))
step('4.4 VS COMUNIDADE intacto no Gato', body.includes('VS COMUNIDADE'))
step('4.5 comps SEM CLONE no Gato (nenhum aviso de repetição)', !/personagem repetido/i.test(body))

// ---------- 5. Lobo: 5/10 + prova de EXP ----------
norm(sh('agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll(\'*\')).find(e=>e.childElementCount===0&&/Masmorra do Lobo/.test(e.textContent)); if(el){el.click();return \'ok\'} return \'no\'})()"'))
sh('agent-browser wait 3200')
snap()
step('5.1 Lobo: NÍVEIS (5 TURNOS) + cada lobo seguido de outro', body.includes('NÍVEIS (5 TURNOS)') && body.includes('cada lobo abatido é seguido de outro'))
step('5.2 Lobo: MODO INFINITO (10 TURNOS)', body.includes('MODO INFINITO (10 TURNOS)'))
step('5.3 Lobo: prova de EXP (comida = EXP)', body.includes('prova de EXP'))

// ---------- 6. Phantom: 5/10 ----------
norm(sh('agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll(\'*\')).find(e=>e.childElementCount===0&&/Masmorra dos Ninjas/.test(e.textContent)); if(el){el.click();return \'ok\'} return \'no\'})()"'))
sh('agent-browser wait 3200')
snap()
step('6.1 Phantom: NÍVEIS (5 TURNOS) — derrotou, acabou', body.includes('NÍVEIS (5 TURNOS)'))
step('6.2 Phantom: MODO INFINITO (10 TURNOS) — ondas não param', body.includes('MODO INFINITO (10 TURNOS)') && body.includes('ondas de elite não param'))

// ---------- 7. Intel: 5/10 turnos ----------
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 2000')
sh('agent-browser eval "window.scrollTo(0, document.body.scrollHeight*0.35)" >/dev/null 2>&1 || true')
snap()
step('7.1 Intel: NÍVEIS (5 TURNOS: derrotou o chefe, acabou…)', body.includes('NÍVEIS (5 TURNOS'))
step('7.2 Intel: MODO INFINITO (10 TURNOS: o chefe VOLTA…)', body.includes('MODO INFINITO (10 TURNOS'))
step('7.3 Intel: cadence NÍVEIS (5 turnos) → MODO INFINITO (10 turnos) → INFERNO', body.includes('NÍVEIS (5 turnos) → MODO INFINITO (10 turnos) → INFERNO'))
step('7.4 Intel: toggle manual registrado (BOTÃO MANUAL)', body.includes('BOTÃO MANUAL'))
step('7.5 Intel: ~1.000 CUPONS por semana segue intacto', body.includes('~1.000 CUPONS'))

// ---------- 8. volta ao DOMINUS: toggle persistiu OFF (migração booleana) ----------
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 2200')
snap()
step('8.1 estado persistido: NÍVEIS (OFF) após migração', body.includes('📙 MODO NÍVEIS: 5 turnos · Infinito OFF'))

// ---------- 9. página sem erro ----------
const errs = sh('agent-browser errors') || ''
const realErrs = errs.split('\n').filter(l => l.trim() && !/No element found/.test(l) && !/✗/.test(l.trim()[0] || ''))
step('9.1 sem erros de página', realErrs.length === 0, realErrs.join(' | ').slice(0, 100))

// screenshot de prova
sh('agent-browser screenshot /home/z/my-project/download/qa-v712-toggle.png || true')

console.log(`\n${errors.length === 0 ? '🏁 QA v7.12 ALL PASS' : '⚠️ FAILURES: ' + errors.length}`)
process.exit(errors.length ? 1 : 0)
