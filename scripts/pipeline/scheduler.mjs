// ============================================================
// DOMINUS SCHEDULER LOCAL — "vida própria" na máquina de dev
// Loop a cada 60s; dispara run.mjs quando um job vence no relógio BRT.
// Uso:  node scripts/pipeline/scheduler.mjs   (deixar rodando em background)
// Log:  research/pipeline/scheduler.log
// ============================================================
import { spawn } from 'child_process';
import fs from 'fs';
import { SCHEDULE } from './run.mjs';

const LOG = '/home/z/my-project/research/pipeline/scheduler.log';
const lastFired = {}; // job -> 'YYYY-MM-DD HH:MM' BRT

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  console.log(line);
  fs.mkdirSync('/home/z/my-project/research/pipeline', { recursive: true });
  fs.appendFileSync(LOG, line + '\n');
}

function brtStamp() {
  const d = new Date(Date.now() - 3 * 3600_000);
  return { day: d.toISOString().slice(0, 10), hhmm: d.toISOString().slice(11, 16), weekday: d.getUTCDay() };
}

function dueNow(job) {
  const { day, hhmm, weekday } = brtStamp();
  if (lastFired[job.job] === `${day} ${hhmm}`) return false; // já disparou neste minuto
  if (job.job === 'completeness') return weekday === 0 && hhmm === '10:00';
  return job.timesBrt.includes(hhmm);
}

function fire(job) {
  const { day, hhmm } = brtStamp();
  lastFired[job.job] = `${day} ${hhmm}`;
  log(`⏰ job ${job.job} venceu (${job.timesBrt.join('/')} BRT) → node run.mjs`);
  const child = spawn('node', ['scripts/pipeline/run.mjs', ...(job.job === 'watchdog' ? ['--watchdog'] : [])], {
    cwd: '/home/z/my-project', stdio: 'inherit',
  });
  child.on('exit', (code) => log(`job ${job.job} terminou com código ${code}`));
}

log(`DOMINUS scheduler iniciado — ${SCHEDULE.length} jobs registrados`);
for (const j of SCHEDULE) log(`  · ${j.job.padEnd(14)} ${j.timesBrt.join(' / ').padEnd(14)} (${j.agents.join(', ')})`);
setInterval(() => { for (const j of SCHEDULE) if (dueNow(j)) fire(j); }, 60_000);
