// QA browser v7.11: SEM CLONE (1 personagem-base por equipe — o caso 2× Homem Mascarado)
// + botão ♾️ MODO INFINITO (auto nv6 / ligado / só níveis) + sim de NÍVEIS no Gato.
const { execSync } = require('child_process')
const sh = (c) => execSync(c, { encoding: 'utf8' }).trim()

const ACCOUNT = {
  mainLevel: 40,
  unlocked: { mystic: [true, true, true], normal: [true, true, true], chase: [true, true, true] },
  petId: 'auto', petVariant: -1,
}
const OWNED = ['209', '212', 'AD0031', 'AD0006', '170', 'AD0065', '136', '158', '112', '206', '73', '174', '58', '61', '1', '2', '3']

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
const clickText = (t) => sh(`agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll('button')).find(e=>e.innerText.trim().includes('${t}')); if(el){el.click();return 'ok'} return 'no'})() || true"`)

// ---------- 1. versão ----------
snap()
step('1.1 header v7.11-SEM-CLONE', body.includes('v7.11-SEM-CLONE'))
step('1.2 footer engine v7.11 · 11 cenários', body.includes('engine v7.11 · 11 cenários'))

// ---------- 2. DOMINUS: botão do Modo Infinito ----------
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 2600')
snap()
step('2.1 botão ♾️ MODO INFINITO presente no grupo de farm', body.includes('♾️ MODO INFINITO:'))
step('2.2 default AUTO (nv40 → ON)', body.includes('AUTO (nv6+ → ON)'))

// ciclo: auto → on → off → auto
sh('agent-browser eval "(()=>{const b=Array.from(document.querySelectorAll(\'button\')).find(e=>e.innerText.includes(\'♾️\')); b.click(); return \'ok\'})()"')
sh('agent-browser wait 1200')
snap()
step('2.3 1º clique = LIGADO', body.includes('♾️ MODO INFINITO: LIGADO'))
sh('agent-browser eval "(()=>{const b=Array.from(document.querySelectorAll(\'button\')).find(e=>e.innerText.includes(\'♾️\')); b.click(); return \'ok\'})()"')
sh('agent-browser wait 1200')
snap()
step('2.4 2º clique = SÓ NÍVEIS', body.includes('♾️ MODO INFINITO: SÓ NÍVEIS'))
sh('agent-browser eval "(()=>{const b=Array.from(document.querySelectorAll(\'button\')).find(e=>e.innerText.includes(\'♾️\')); b.click(); return \'ok\'})()"')
sh('agent-browser wait 1200')
snap()
step('2.5 3º clique = volta ao AUTO (ON no nv40)', body.includes('AUTO (nv6+ → ON)'))

// ---------- 3. NÍVEIS: força off via localStorage e verifica a SIM do Gato ----------
sh(`agent-browser storage local set nol-account-v1 '${JSON.stringify({ ...ACCOUNT, farmInfinite: 'off' })}'`)
sh('agent-browser reload')
sh('agent-browser wait 3500')
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 2800')
snap()
step('3.1 botão mostra SÓ NÍVEIS (persistido)', body.includes('♾️ MODO INFINITO: SÓ NÍVEIS'))
// seleciona o Gato
sh('agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll(\'button\')).find(e=>/Masmorra do Gato/.test(e.innerText)); if(el){el.click();return \'ok\'} return \'no\'})()"')
sh('agent-browser wait 4200')
snap()
step('3.2 SIM de NÍVEIS no Gato (derrotado em N rodadas ou HP restante)', /gato do nível/.test(body))
step('3.3 sem linha de dano-do-Infinito no modo níveis', !/\/6 lobos abatidos \(a matilha volta/.test(body))

// ---------- 4. SEM CLONE: ordem de ação do topo sem repetir personagem ----------
sh(`agent-browser storage local set nol-account-v1 '${JSON.stringify(ACCOUNT)}'`)
sh('agent-browser reload')
sh('agent-browser wait 3500')
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 2800')
sh('agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll(\'button\')).find(e=>/Masmorra do Gato/.test(e.innerText)); if(el){el.click();return \'ok\'} return \'no\'})()"')
sh('agent-browser wait 4200')
const ordem = sh(`agent-browser eval "(()=>{const el=Array.from(document.querySelectorAll('*')).find(e=>e.childElementCount===0&&/Ordem de ação/.test(e.textContent||'')); if(!el) return 'NOT FOUND'; let p=el.closest('div'); for(let i=0;i<4&&!/mov1/.test(p.innerText);i++) p=p.parentElement; return p.innerText.slice(0,400)})()"`)
console.log('   ordem do topo:', ordem.slice(0, 180).replace(/\n/g, ' | '))
const names = ordem.match(/mov\d ([^#\n]+?)#?N?º?\d/g) || []
const clean = ordem.replace(/mov\d/g, '|').split(/[|#\n]/).map(s => s.trim()).filter(Boolean)
step('4.1 ordem de ação presente', ordem.includes('mov1'), ordem.slice(0, 80))
// checa duplicidade de NOME na ordem (nomes de cartas iguais = violação óbvia)
const cells = (ordem.match(/Nº?\d?\s*[A-ZÀ-Ú][^\n→]{2,40}/g) || [])
const norm = s => s.normalize('NFC').trim()
const seen = new Set(); let dup = null
for (const raw of clean) {
  const nm = norm(raw).replace(/Nº\d+/g, '').replace(/N\d+/g, '').trim()
  if (!nm || nm.length < 3 || /célula|age primeiro|Ordem/.test(nm)) continue
  if (seen.has(nm)) { dup = nm; break }
  seen.add(nm)
}
step('4.2 sem personagem repetido na ordem do topo', dup === null, dup || 'ok')

// ---------- 5. página sem erro ----------
const errs = sh('agent-browser errors') || ''
const realErrs = errs.split('\n').filter(l => l.trim() && !/No element found/.test(l) && !/✗/.test(l.trim()[0] || ''))
step('5.1 sem erros de página', realErrs.length === 0, realErrs.join(' | ').slice(0, 100))

console.log(`\n${errors.length === 0 ? '🏁 QA v7.11 ALL PASS' : '⚠️ FAILURES: ' + errors.length}`)
process.exit(errors.length ? 1 : 0)
