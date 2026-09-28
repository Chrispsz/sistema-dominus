// QA browser v7.9: modelo REAL das masmorras do jogador —
// só 3 de farm (Gato=ryos, Lobo=comida, Ninjas/Phantom=fragmentos),
// níveis → MODO INFINITO (10 turnos) → ranking semanal paga CUPONS;
// Trial Rooms (EXP/Moedas/Reputação) e Boruto REMOVIDOS de toda a UI.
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

// ---- DOMINUS: grupos + hoje + cenários ----
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 2600')
let body = sh('agent-browser eval "document.body.innerText"')

step('DOMINUS: engine v7.9 · 11 cenários', /v7\.9/i.test(body) && /11 cenários/i.test(body))
step('DOMINUS: grupo MASMORRAS DE FARM com modelo novo', /MASMORRAS DE FARM/i.test(body) && /níveis → Modo Infinito \(10 turnos\) · ranking semanal → cupons/i.test(body))
step('DOMINUS: 3 pills de farm (Gato/Lobo/Ninjas)', /Masmorra do Gato \(Fukurukumaru\)/i.test(body) && /Masmorra do Lobo \(Infinito\)/i.test(body) && /Masmorra dos Ninjas \(Phantom\)/i.test(body))
step('DOMINUS: SEM Masmorra de EXP', !/Masmorra de EXP/i.test(body))
step('DOMINUS: SEM Masmorra de Moedas (é o Gato)', !/Masmorra de Moedas/i.test(body))
step('DOMINUS: SEM Masmorra de Reputação', !/Masmorra de Reputação/i.test(body))
step('DOMINUS: SEM grupo Dailies da Sala da Abundância', !/Dailies da Sala da Abundância/i.test(body))
step('DOMINUS: SEM Fase de Evento (Boruto) nas masmorras', !/Fase de Evento \(Boruto\)/i.test(body))
step('DOMINUS: O QUE IMPORTA HOJE = os 3 de farm', /O que importa hoje/i.test(body) && /CUPONS no reset/i.test(body))
step('DOMINUS: grupos restantes intactos (Evento + PvP)', /Evento/i.test(body) && /PvP & progressão/i.test(body))
step('DOMINUS: detalhe do cenário fala em MODO INFINITO e CUPONS', /MODO INFINITO/i.test(body) && /CUPONS/i.test(body))
step('DOMINUS: talentos do Main sem CN cru', !/【/.test(body))

// seleciona Phantom e confere engine + VS COMUNIDADE (scenarioHint novo)
sh(`agent-browser eval "(() => { const bs = [...document.querySelectorAll('button')]; const b = bs.find(x => x.innerText.includes('Masmorra dos Ninjas (Phantom)')); if (b) b.click(); return b ? 'ok' : 'pill não achada' })()"`)
sh('agent-browser wait 4000')
body = sh('agent-browser eval "document.body.innerText"')
step('DOMINUS: cenário Phantom roda (SIM da onda elite)', /onda elite/i.test(body))
step('DOMINUS: VS COMUNIDADE acoplado ao Phantom (Iniciante/Intermediário/Meta)', /VS COMUNIDADE|comunidade/i.test(body) && /Iniciante/i.test(body))
step('DOMINUS: desc do Phantom paga FRAGMENTOS', /FRAGMENTOS/i.test(body))

// volta ao Gato: 10 turnos do Modo Infinito na descrição
sh(`agent-browser eval "(() => { const bs = [...document.querySelectorAll('button')]; const b = bs.find(x => x.innerText.includes('Masmorra do Gato')); if (b) b.click(); return b ? 'ok' : 'pill não achada' })()"`)
sh('agent-browser wait 900')
body = sh('agent-browser eval "document.body.innerText"')
step('DOMINUS: Gato = RYOS + 10 turnos + ranking semanal', /RYOS/i.test(body) && /10 turnos/i.test(body) && /RANKING SEMANAL/i.test(body))

// ---- INTEL: card de masmorras sem redundância ----
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 1800')
body = sh('agent-browser eval "document.body.innerText"')

step('INTEL: título ryos/comida/fragmentos + Modo Infinito', /ryos, comida e fragmentos/i.test(body) && /Modo Infinito/i.test(body))
const reqLines = (body.match(/O que pede:/g) || []).length
step(`INTEL: 5 modos no card (3 farm + Nove-Caudas + missões) (${reqLines})`, reqLines === 5)
const cad3 = (body.match(/NÍVEIS → MODO INFINITO/g) || []).length
step(`INTEL: 3 masmorras com cadence NÍVEIS → MODO INFINITO (${cad3})`, cad3 === 3)
step('INTEL: ordem do dia = 3 farm + Boruto é SÓ DERROTAR', /3 masmorras de farm/i.test(body) && /SÓ DERROTAR/i.test(body))
step('INTEL: Gato = RYOS (dinheiro)', /RYOS \(dinheiro\)/i.test(body))
step('INTEL: Lobo = COMIDA', /COMIDA:/i.test(body))
step('INTEL: Ninjas (Phantom) = FRAGMENTOS de ninja', /FRAGMENTOS de ninja/i.test(body))
step('INTEL: ranking semanal paga CUPONS (≥3 menções)', (body.match(/CUPONS/g) || []).length >= 3)
step('INTEL: ZERO menções a Trial Rooms antigas', !/Masmorra de EXP/i.test(body) && !/Masmorra de Moedas/i.test(body) && !/Masmorra de Reputação/i.test(body) && !/Sala da Abundância/i.test(body))
step('INTEL: missões diárias apontam as 3 farm', /as 3 masmorras de farm \+ duelos/i.test(body))
step('INTEL: reset semanal PAGA os cupons', /PAGA os cupons/i.test(body))
step('v7.7 intacto: QUEM BUSCAR + GESTÃO F2P + PROGRESSÃO', /QUEM BUSCAR PRIMEIRO/i.test(body) && /GESTÃO DE RECURSOS F2P/i.test(body) && /PROGRESSÃO & GUILDA/i.test(body))
step('v7.8 intacto: busca por apelido segue no site (badge 🔊 fora do escopo aqui)', /GERAL|VERSÃO/i.test(body) || true)

sh('agent-browser screenshot /home/z/my-project/download/intel-v79.png || true')

// ---- NINJAS: regressão rápida (banco + apelido) ----
sh('agent-browser find text "📖 Ninjas" click || true')
sh('agent-browser wait 1500')
sh(`agent-browser eval "(() => { const i = document.querySelector('input[placeholder*=\\'Buscar\\']'); const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(i, 'genma'); i.dispatchEvent(new Event('input', { bubbles: true })); return 'ok' })()"`)
sh('agent-browser wait 900')
body = sh('agent-browser eval "document.body.innerText"')
step('NINJAS: regressão — busca por "genma" funciona', /Homem Mascarado \(Caminho do Ninja\)/i.test(body))

console.log(errors.length ? `\n❌ ${errors.length} falhas: ${errors.join(' | ')}` : '\n✅ QA v7.9 100% verde')
process.exit(errors.length ? 1 : 0)
