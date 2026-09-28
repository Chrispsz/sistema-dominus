// QA browser v7.8: tradução CN→PT das skills + apelidos da comunidade +
// masmorras na visão BR (3 de farm + Boruto, Trial Rooms fora do card)
const { execSync } = require('child_process')
const sh = (c) => execSync(c, { encoding: 'utf8' }).trim()

const ACCOUNT = {
  mainLevel: 40,
  unlocked: { mystic: [true, true, true], normal: [true, true, true], chase: [true, true, true] },
  petId: 'auto', petVariant: -1,
}
// pool com núcleo do Gato N3 (Mū+Gengetsu) + Guruguru REAL (AD0031) + Genma (AD0006)
const OWNED = ['209', '212', 'AD0031', 'AD0031', 'AD0006', 'AD0065', '136', '158', '112', '206', '73', '174', '58', '61', '1', '2', '3']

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

// ---- INTEL: masmorras na visão da comunidade ----
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 1500')
let body = sh('agent-browser eval "document.body.innerText"')

step('INTEL: título novo MASMORRAS DE FARM — dinheiro/comida/fragmentos', /MASMORRAS DE FARM — DINHEIRO, COMIDA E FRAGMENTOS/i.test(body))
const reqLines = (body.match(/O que pede:/g) || []).length
step(`INTEL: 5 modos no card (3 farm + Nove-Caudas + missões) (${reqLines})`, reqLines === 5)
step('INTEL: Trial Rooms fora do card (sem cards próprios)', !/Masmorra de EXP \(Trial Room\)/.test(body))
step('INTEL: nota compacta das dailies presente', /SALA DA ABUNDÂNCIA/i.test(body) && /3★ = VARREDURA|3★ = varredura/i.test(body))
step('INTEL: Gato = DINHEIRO (cobre/moedas)', /DINHEIRO: cobre/i.test(body))
step('INTEL: Lobo = COMIDA (recursos limitados)', /COMIDA: recursos/i.test(body))
step('INTEL: Phantom = FRAGMENTOS de ninja', /FRAGMENTOS de ninja/i.test(body))
step('v7.7 intacto: QUEM BUSCAR + GESTÃO F2P + PROGRESSÃO', /QUEM BUSCAR PRIMEIRO/i.test(body) && /GESTÃO DE RECURSOS F2P/i.test(body) && /PROGRESSÃO & GUILDA/i.test(body))

// ---- NINJAS: busca por apelido + skill traduzida ----
sh('agent-browser find text "📖 Ninjas" click || true')
sh('agent-browser wait 1500')
sh(`agent-browser eval "(() => { const i = document.querySelector('input[placeholder*=\\'Buscar\\']'); const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(i, 'genma'); i.dispatchEvent(new Event('input', { bubbles: true })); return 'ok' })()"`)
sh('agent-browser wait 900')
body = sh('agent-browser eval "document.body.innerText"')
step('NINJAS: busca por APELIDO "genma" acha o Homem Mascarado', /Homem Mascarado \(Caminho do Ninja\)/i.test(body))
sh('agent-browser eval "document.querySelector(\'[role=dialog] \') || document.querySelectorAll(\'.grid button\')[0]?.click(); \'ok\'"')
sh('agent-browser wait 900')
sh(`agent-browser eval "(() => { const cards = document.querySelectorAll('.grid button'); for (const c of cards) { if (c.innerText.includes('Homem Mascarado (Caminho do Ninja)')) { c.click(); break } } return 'ok' })()"`)
sh('agent-browser wait 1200')
body = sh('agent-browser eval "document.body.innerText"')
step('NINJAS: badge de apelido 🔊 Genma no diálogo', /Genma/i.test(body))
step('NINJAS: místico traduzido (rouba TODOS os ataques normais)', /rouba TODOS os ataques normais/i.test(body))
step('NINJAS: passiva traduzida (roubo de vida de ninjutsu + crítico até 85%)', /roubo de vida de ninjutsu/i.test(body) && /85%/i.test(body))
step('NINJAS: resumo em PT (Lançado em ... via Banner do Selo)', /Lançado em 2026-08-14 via Banner do Selo/i.test(body))
step('NINJAS: CN vira referência (nome do jutsu CN inline ao lado do PT)', /大螺旋轮虞/i.test(body))
sh('agent-browser eval "document.dispatchEvent(new KeyboardEvent(\'keydown\', { key: \'Escape\', bubbles: true })); \'ok\'"')
sh('agent-browser wait 700')

// busca por Guruguru
sh(`agent-browser eval "(() => { const i = document.querySelector('input[placeholder*=\\'Buscar\\']'); const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(i, 'guruguru'); i.dispatchEvent(new Event('input', { bubbles: true })); return 'ok' })()"`)
sh('agent-browser wait 900')
body = sh('agent-browser eval "document.body.innerText"')
step('NINJAS: busca por "guruguru" acha o Rosto Espiral (Guerra Ninja)', /Rosto Espiral \(Guerra Ninja\)/i.test(body))

// ---- DOMINUS: grupos na visão da comunidade ----
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 2200')
body = sh('agent-browser eval "document.body.innerText"')
step('DOMINUS: grupo MASMORRAS DE FARM primeiro (💰/🍖/🧩)', /MASMORRAS DE FARM/i.test(body) && /dinheiro[\s\S]{0,10}comida[\s\S]{0,10}fragmentos/i.test(body))
step('DOMINUS: grupo Dailies da Sala da Abundância', /Dailies da Sala da Abundância/i.test(body))
step('DOMINUS: talentos do Main traduzidos (sem CN cru em 【】)', !/【/.test(body))

console.log(errors.length ? `\n❌ ${errors.length} falhas` : '\n✅ QA v7.8 100% verde')
process.exit(errors.length ? 1 : 0)
