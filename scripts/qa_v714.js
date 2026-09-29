// QA browser v7.14: MENMA ENCONTRADO + INÍCIO DE CONTA.
// O jogador revelou: "Menma" dos vídeos = Homem Mascarado (Caminho do Ninja)
// (AD0006, 神秘面具男[忍者之路]) — a carta que a comunidade chama de Genma/Menma.
// O card do Lobo Intermediário (Jiraiya + Chōji + Menma) agora mostra o ninja
// REAL com chip VERDE e núcleo 3/3 — sem mais "✖ sem dados". Novo painel
// 🎯 PRÓXIMAS AQUISIÇÕES ranqueia qual S/SS contratar primeiro pelo ganho medido.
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

// ---------- 1. header/footer v7.14 ----------
snap()
step('1.1 header v7.14-MENMA-ENCONTRADO', body.includes('v7.14-MENMA-ENCONTRADO'))
step('1.2 footer engine v7.14 · 11 cenários', body.includes('engine v7.14 · 11 cenários'))
step('1.3 sem v7.13 sobrando', !body.includes('v7.13'))

// ---------- 2. DOMINUS: regressões do toggle manual ----------
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 2600')
snap()
step('2.1 toggle MANUAL intacto: NÍVEIS (5 turnos) · Infinito OFF', body.includes('📙 MODO NÍVEIS: 5 turnos · Infinito OFF'))
step('2.2 sem modo AUTO', !body.includes('AUTO (nv'))
step('2.3 grupo MASMORRAS DE FARM com cadeia 5/10', body.includes('NÍVEIS 5 turnos · ♾️ Infinito 10 turnos (o boss VOLTA)'))

// ---------- 3. Lobo: o card exato do usuário — Menma AGORA É O NINJA REAL ----------
const clickLobo = norm(sh('agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll(\'*\')).find(e=>e.childElementCount===0&&/Masmorra do Lobo/.test(e.textContent)); if(el){el.click();return \'ok\'} return \'no\'})()"'))
step('3.1 clique na Masmorra do Lobo', clickLobo === 'ok', clickLobo)
let ready = false
for (let i = 0; i < 12 && !ready; i++) {
  sh('agent-browser wait 1800')
  snap()
  ready = body.includes('VS COMUNIDADE') && body.includes('✔ Homem Mascarado')
}
step('3.2 VS COMUNIDADE do Lobo renderizou com o Menma RESOLVIDO (✔ Homem Mascarado)', ready)
step('3.3 chip vermelho do Menma SUMIU (✖ Menma não existe mais)', !body.includes('✖ Menma'))
step('3.4 núcleo travado 3/3 no Intermediário (Jiraiya + Chōji + Menma/AD0006)', body.includes('núcleo travado: 3/3'))
step('3.5 why do card cita a identidade (Menma (AD0006))', body.includes('Menma (AD0006)'))
step('3.6 chips ✔ Jiraiya e ✔ Chōji no mesmo card', body.includes('✔ Jiraiya') && body.includes('✔ Chōji'))
step('3.7 veredito medido presente (DOMINUS vs comunidade)', /Veredito para a SUA conta/.test(body))

// ---------- 4. 🎯 PRÓXIMAS AQUISIÇÕES (início de conta — novo em v7.14) ----------
let acqReady = false
for (let i = 0; i < 8 && !acqReady; i++) {
  snap()
  if (body.includes('PRÓXIMAS AQUISIÇÕES') && /\+\d+\.\d/.test(body)) { acqReady = true; break }
  sh('agent-browser wait 1500')
}
step('4.1 painel 🎯 PRÓXIMAS AQUISIÇÕES presente no Lobo', acqReady)
step('4.2 painel ensina o loop (farme → cupons/fragmentos → contrate NESTA ORDEM)', body.includes('contrate NESTA ORDEM'))
step('4.3 painel mostra ganho medido (+X.X) e a ponte S → SS', /\+\d+\.\d/.test(body) && body.includes('primeiros S e direto nos SS'))
step('4.4 painel registra a regra SEM CLONE da loja (2× o mesmo personagem)', body.includes('proíbe 2× o mesmo personagem'))
sh('agent-browser screenshot /home/z/my-project/download/qa-v714-acquisicoes-lobo.png || true')

// ---------- 5. Gato: segundo card com Menma resolvido + toggle ON/OFF ----------
const clickGato = norm(sh('agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll(\'*\')).find(e=>e.childElementCount===0&&/Masmorra do Gato/.test(e.textContent)); if(el){el.click();return \'ok\'} return \'no\'})()"'))
step('5.1 clique na Masmorra do Gato', clickGato === 'ok', clickGato)
let gatook = false
for (let i = 0; i < 12 && !gatook; i++) {
  sh('agent-browser wait 1800')
  snap()
  gatook = body.includes('VS COMUNIDADE') && body.includes('✔ Homem Mascarado') && /Veredito para a SUA conta/.test(body)
}
step('5.2 Gato: VS COMUNIDADE com Menma resolvido + veredito', gatook)
step('5.3 Gato: descrição NÍVEIS (5 TURNOS) e MODO INFINITO (10 TURNOS)', body.includes('NÍVEIS (5 TURNOS)') && body.includes('MODO INFINITO (10 TURNOS)'))

// toggle manual segue funcionando
sh('agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll(\'button\')).find(b=>/MODO NÍVEIS/.test(b.textContent)); if(el){el.click();return \'ok\'} return \'no\'})()" >/dev/null 2>&1 || true')
sh('agent-browser wait 400')
snap()
step('5.4 toggle → ♾️ MODO INFINITO: LIGADO · 10 turnos', body.includes('♾️ MODO INFINITO: LIGADO · 10 turnos'))
sh('agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll(\'button\')).find(b=>/MODO INFINITO/.test(b.textContent)); if(el){el.click();return \'ok\'} return \'no\'})()" >/dev/null 2>&1 || true')
sh('agent-browser wait 400')
snap()
step('5.5 toggle → 📙 MODO NÍVEIS de volta (100% manual, sem AUTO)', body.includes('📙 MODO NÍVEIS: 5 turnos · Infinito OFF'))

// ---------- 6. Intel: dados do Menma + regressões ----------
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 2000')
sh('agent-browser eval "window.scrollTo(0, document.body.scrollHeight*0.35)" >/dev/null 2>&1 || true')
snap()
step('6.1 Intel: NÍVEIS (5 TURNOS …) intacto', body.includes('NÍVEIS (5 TURNOS'))
step('6.2 Intel: MODO INFINITO (10 TURNOS …) intacto', body.includes('MODO INFINITO (10 TURNOS'))
step('6.3 Intel: ~1.000 CUPONS por semana intacto', body.includes('~1.000 CUPONS'))
step('6.4 Intel: item do Meio de conta mostra a identidade do Menma', body.includes('Menma (Homem Mascarado'))

// ---------- 7. NINJA DATABASE: apelidos Genma · Menma na mesma carta ----------
sh('agent-browser find text "📖 Ninjas" click || true')
sh('agent-browser wait 1800')
snap()
step('7.1 catálogo exibe os dois apelidos do AD0006', body.includes('Genma · Menma'))

// ---------- 8. página sem erro ----------
const errs = sh('agent-browser errors') || ''
const realErrs = errs.split('\n').filter(l => l.trim() && !/No element found/.test(l) && !/✗/.test(l.trim()[0] || ''))
step('8.1 sem erros de página', realErrs.length === 0, realErrs.join(' | ').slice(0, 100))

console.log(`\n${errors.length === 0 ? '🏁 QA v7.14 ALL PASS' : '⚠️ FAILURES: ' + errors.length}`)
process.exit(errors.length ? 1 : 0)
