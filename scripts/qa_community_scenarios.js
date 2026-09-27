// QA browser: DOMINUS com conta lv20 pool pequeno → valida chips (14), Nove-Caudas, porquê, console
const { execSync } = require('child_process')
const sh = (c) => execSync(c, { encoding: 'utf8' }).trim()

const ACCOUNT = {
  mainLevel: 20,
  unlocked: { mystic: [true, true, true], normal: [true, true, true], chase: [true, true, true] },
  petId: 'auto', petVariant: -1,
}
const OWNED = ['1', '2', '184', '194', '246', '248', '250', '252', '213']

sh('agent-browser open http://localhost:3000')
sh('agent-browser wait 3000')
sh(`agent-browser storage local set nol-account-v1 '${JSON.stringify(ACCOUNT)}'`)
sh(`agent-browser storage local set nol-owned-v1 '${JSON.stringify(OWNED)}'`)
sh('agent-browser reload')
sh('agent-browser wait 2500')

// vai pra aba DOMINUS
sh('agent-browser find text "⚔️ DOMINUS" click || true')
sh('agent-browser wait 1500')
const chips = sh('agent-browser eval "Array.from(document.querySelectorAll(\'button\')).map(b=>b.textContent.trim()).filter(t=>/Masmorra|Nove-Caudas|Gato|Lobo|Evento|Fase/.test(t)).join(\' | \')"')
console.log('CHIPS:', chips)

// Nove-Caudas Fase 1
sh('agent-browser find text "Nove-Caudas · Fase 1" click || true')
sh('agent-browser wait 9000')
const out1 = sh(`agent-browser eval "(() => { const t = document.body.innerText; const m = t.match(/⚔️ SIM: dano acumulado [^\\n]+/); return m ? m[0] : 'SEM SIM-LINE' })()"`)
console.log('F1:', out1)
const why1 = sh(`agent-browser eval "(() => { const d = document.querySelector('details'); return d ? d.querySelector('summary').textContent.trim().slice(0,50) : 'sem details' })()"`)
console.log('PORQUE summary:', why1)

// Fase 2
sh('agent-browser find text "Nove-Caudas · Fase 2" click || true')
sh('agent-browser wait 9000')
const out2 = sh(`agent-browser eval "(() => { const t = document.body.innerText; const m = t.match(/⚔️ SIM: dano acumulado [^\\n]+/); return m ? m[0] : 'SEM SIM-LINE' })()"`)
console.log('F2:', out2)

// Fase 3
sh('agent-browser find text "Nove-Caudas · Fase 3" click || true')
sh('agent-browser wait 9000')
const out3 = sh(`agent-browser eval "(() => { const t = document.body.innerText; const m = t.match(/⚔️ SIM: dano acumulado [^\\n]+/); return m ? m[0] : 'SEM SIM-LINE' })()"`)
console.log('F3:', out3)

// Lobo renomeado + Masmorras
sh('agent-browser find text "Lobo Infinito (Masmorra do Lobo)" click || true')
sh('agent-browser wait 8000')
const wolf = sh(`agent-browser eval "(() => { const t = document.body.innerText; const m = t.match(/⚔️ SIM: \\d+\\/6 lobos[^\\n]+/); return m ? m[0] : 'SEM WOLF-LINE' })()"`)
console.log('LOBO:', wolf)

const errors = sh('agent-browser errors')
console.log('PAGE ERRORS:', errors || 'nenhum')
sh('agent-browser screenshot /home/z/my-project/download/dominus-community-scenarios.png')
console.log('screenshot → download/dominus-community-scenarios.png')
