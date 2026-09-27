// QA: clica cada cenário novo da Sala da Abundância e extrai SIM/porquê
const { execSync } = require('child_process')
const shq = (s) => `'` + s.replace(/'/g, `'\\''`) + `'`
const run = (args) => {
  try { return execSync(`agent-browser ${args}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) }
  catch (e) { return String((e && e.stdout) || e) }
}

const scenarios = [
  ['Treino de EXP', 'abExp'],
  ['Bounty de Cobre', 'abCoin'],
  ['Reputação (声望)', 'abRepute'],
  ['Lobos Infinitos', 'abWolves'],
  ['Fase de Evento (Boruto)', 'abEra'],
]

const click = (label) => `(() => {
  const btn = [...document.querySelectorAll('button')].find(b => (b.textContent||'').includes(${JSON.stringify(label)}));
  if (!btn) return 'NOT_FOUND';
  btn.click(); return 'clicked';
})()`

const probe = () => `(() => {
  const t = document.body.innerText;
  const sim = (t.match(/⚔️ SIM: [^\\n]+/) || ['NO_SIM'])[0];
  const why = (t.match(/🧠[^\\n]*por quê[^\\n]*/) || ['NO_WHY'])[0];
  const top = (t.match(/Nº ?1[\\s\\S]{0,200}/) || [t.slice(0, 50)])[0];
  const err = /Application error/.test(t) ? 'PAGE_ERROR' : '';
  return JSON.stringify([sim.slice(0, 120), top.replace(/\\n/g, ' | ').slice(0, 200), why.slice(0, 60), err]);
})()`

for (const [label] of scenarios) {
  run(`eval ${shq(click(label))}`)
  execSync('sleep 10')
  const out = run(`eval ${shq(probe())}`).trim().split('\n').pop()
  console.log(`\n=== ${label} ===`)
  console.log(out)
}
