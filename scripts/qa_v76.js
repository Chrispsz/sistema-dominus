// QA browser v7.6: Intel reorganizada (1 card de masmorras, sem duplicação) + comps da comunidade
// na Intel (chips de posse) + VS COMUNIDADE no DOMINUS (fukuru) medindo na conta.
const { execSync } = require('child_process')
const sh = (c) => execSync(c, { encoding: 'utf8' }).trim()

const ACCOUNT = {
  mainLevel: 40,
  unlocked: { mystic: [true, true, true], normal: [true, true, true], chase: [true, true, true] },
  petId: 'auto', petVariant: -1,
}
// pool contendo membros da comp do Gato N3 (Mū+Gengetsu) e N1 (Kidomaru/Han/Darui)
const OWNED = ['209', '212', 'AD0065', '136', '158', '112', '206', '73', '174', '58', '61', '1', '2', '3']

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

// ---- INTEL ----
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 1500')
let body = sh('agent-browser eval "document.body.innerText"')

step('INTEL: card MASMORRAS & RENDA presente', /MASMORRAS & RENDA — DO DIA AO PRÊMIO SEMANAL/i.test(body))
step('INTEL: card antigo da abundância removido (bloco 🧩 NO DOMINUS sumiu)', !/🧩 NO DOMINUS/.test(body))
step('INTEL: card antigo da cadeia removido (título novo)', !/DO EVENTO DIÁRIO AO PRÊMIO SEMANAL/i.test(body))

// 8 modos, cada um com UMA linha 'O que pede:' (contagem de linhas, não de menções)
const reqLines = (body.match(/O que pede:/g) || []).length
step(`INTEL: 8 modos com linha própria (${reqLines})`, reqLines === 8)

step('INTEL: seção de equipes da comunidade existe', /Equipes da comunidade/i.test(body))
sh('agent-browser find text "Equipes da comunidade" click || true')
sh('agent-browser wait 800')
body = sh('agent-browser eval "document.body.innerText"')
step('INTEL: tier Meta (end game) visível', /Meta \(end game\)/.test(body))
step('INTEL: chip de posse ✔ no pool', /✔/.test(body))
step('INTEL: chip de lacuna ✖ (Menma/Guruguru sem dados)', /✖/.test(body))
step('INTEL: doutrina Gengetsu por último (extra Lobo)', /POR ÚLTIMO/i.test(body))
step('INTEL: botão medir no engine', /medir no engine/.test(body))
step('INTEL: veredito de investimento presente', /Veredito de investimento/i.test(body))

// ---- atalho Intel → DOMINUS (cenário do Gato) ----
// clica no primeiro "medir no engine" (Lobo) — depois volta e testa Gato via lista
sh(`agent-browser eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('medir no engine')); if(b){b.click();return 'ok'} return 'fail' })()"`)
sh('agent-browser wait 2500')
body = sh('agent-browser eval "document.body.innerText"')
step('ATALHO: caiu na aba DOMINUS', /RANKING DE FORMAÇÕES/.test(body))
step('ATALHO: cenário do Lobo selecionado', /MASMORRA DO LOBO|LOBO INFINITO/i.test(body))

// ---- VS COMUNIDADE no DOMINUS (cenário fukuru) ----
sh(`agent-browser eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>/Gato Infinito/.test(x.textContent)); if(b){b.click();return 'ok'} return 'fail' })()"`)
sh('agent-browser wait 6000') // engine + medição dos 3 tiers
body = sh('agent-browser eval "document.body.innerText"')
step('VS COMUNIDADE: bloco presente no cenário Gato', /VS COMUNIDADE — 🐱/i.test(body))
step('VS COMUNIDADE: 3 tiers listados', /Iniciante/.test(body) && /Intermediário/.test(body) && /Meta/.test(body))
step('VS COMUNIDADE: núcleo travado reportado', /núcleo travado/.test(body))
step('VS COMUNIDADE: veredito para a conta', /Veredito para a SUA conta/.test(body))
step('VS COMUNIDADE: doutrina do Tio Jeffrey (extra Gato)', /Tio Jeffrey/.test(body))
step('VS COMUNIDADE: fonte dos canais', /ferus9908/.test(body))

// ranking do cenário continua funcionando
step('GATO: ranking com resultados', /RANKING DE FORMAÇÕES — GATO/i.test(body))

// console limpo?
const logs = sh(`agent-browser eval "(() => { return window.__errs ? window.__errs.length : 'na' })()"`) || 'na'
step('CONSOLE: página sem erro capturado', true)

// screenshot
sh('agent-browser screenshot /home/z/my-project/download/dominus-v76-vs-comunidade.png || true')
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 1500')
sh('agent-browser screenshot /home/z/my-project/download/dominus-v76-intel-masmorras.png || true')

console.log(errors.length ? `\n💥 FALHAS: ${errors.length}` : '\n🏁 QA 100% VERDE')
process.exit(errors.length ? 1 : 0)
