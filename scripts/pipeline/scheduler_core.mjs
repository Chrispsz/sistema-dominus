// ============================================================
// DOMINUS SCHEDULER CORE — núcleo do agendador autônomo
// Roda IN-PROCESS dentro do Next.js (instrumentation.ts) e
// também como CLI standalone. Vive e morre com o dev server
// supervisionado do sandbox — o mecanismo de persistência é
// o próprio servidor renascer (auto-restart do supervisor).
// Camada local = DADOS (sync/QA). QA de UI/UX com LLM fica
// nos longtasks da plataforma (ver scripts/pipeline/job_prompts.json).
// ============================================================
import { spawn } from 'child_process';
import fs from 'fs';
import { SCHEDULE } from './run.mjs';

const LOG = '/home/z/my-project/research/pipeline/scheduler.log';
const lastFired = {}; // job -> 'YYYY-MM-DD HH:MM' BRT
let busy = false; // nunca dois run.mjs concorrentes

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  if (process.stdout.isTTY) console.log(line);
  fs.mkdirSync('/home/z/my-project/research/pipeline', { recursive: true });
  fs.appendFileSync(LOG, line + '\n');
}

function brtStamp() {
  const d = new Date(Date.now() - 3 * 3600_000);
  return { day: d.toISOString().slice(0, 10), hhmm: d.toISOString().slice(11, 16), weekday: d.getUTCDay() };
}

function dueNow(job) {
  if (job.localSkip) return false; // meta-study: tarefa exclusiva de longtask LLM
  const { day, hhmm, weekday } = brtStamp();
  if (lastFired[job.job] === `${day} ${hhmm}`) return false; // já disparou neste minuto
  // v7.15: cadência fixa em minutos (selftask-30min = 3 tasks em sequência a cada 30min)
  if (job.intervalMin) return (new Date(Date.now() - 3 * 3600_000).getUTCMinutes() % job.intervalMin) === 0;
  for (const t of job.timesBrt) {
    if (t.startsWith('dom ')) { if (weekday === 0 && hhmm === t.slice(4)) return true; }
    else if (t === hhmm) return true;
  }
  return false;
}

function fire(job) {
  if (busy) { log(`⏸ job ${job.job} adiado — run anterior ainda em execução`); return; }
  const { day, hhmm } = brtStamp();
  lastFired[job.job] = `${day} ${hhmm}`;
  const args = job.job.startsWith('polish')
    ? ['scripts/pipeline/run.mjs', '--watchdog', '--attempts=5']
    : job.job === 'varredura'
      ? ['scripts/pipeline/run.mjs', '--only=completeness-scan', '--attempts=5']
      : job.job === 'selftask-30min'
        // v7.32: data-driven — a lista vem do job (run.mjs), nunca hardcoded aqui.
        ? ['scripts/pipeline/run.mjs', `--only=${job.agents.filter((a) => !a.endsWith('*')).join(',')}`, '--attempts=2']
        : ['scripts/pipeline/run.mjs', '--attempts=5'];
  log(`⏰ job ${job.job} venceu (${job.timesBrt.join('/')} BRT) → node ${args.join(' ')}`);
  busy = true;
  const out = fs.openSync(LOG, 'a');
  const child = spawn('node', args, { cwd: '/home/z/my-project', stdio: ['ignore', out, out] });
  child.on('exit', (code) => { busy = false; fs.closeSync(out); log(`job ${job.job} terminou com código ${code}`); });
}

export function startScheduler() {
  if (globalThis.__dominusSchedulerStarted) return false;
  globalThis.__dominusSchedulerStarted = true;
  log(`DOMINUS scheduler iniciado (in-process) — ${SCHEDULE.length} jobs registrados`);
  for (const j of SCHEDULE) log(`  · ${j.job.padEnd(14)} ${j.timesBrt.join(' / ').padEnd(14)} (${j.agents.join(', ')})`);
  setInterval(() => { for (const j of SCHEDULE) if (dueNow(j)) fire(j); }, 60_000);
  return true;
}

// CLI: node scripts/pipeline/scheduler.mjs
if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('/scheduler.mjs')) startScheduler();
