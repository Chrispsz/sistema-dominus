// ============================================================
// DOMINUS WORKER — TAREFA DE LONGA DURAÇÃO (long-running task)
// ============================================================
// NÃO é um agendador de relógio. É um laço VIVO que:
//   1. dispara a rodada IMEDIATAMENTE ao iniciar (sem esperar marca);
//   2. dorme o intervalo MEDIDO A PARTIR DO INÍCIO da rodada anterior;
//   3. dispara a próxima rodada — e repete para sempre.
// A cadência da campanha (15 min × 20 rodadas) e os agentes são lidos
// DO DISCO (research/pipeline/schedule_live.json) a CADA rodada —
// mudar a agenda viva muda o worker sem restart.
// Vive DENTRO do processo supervisionado do dev server (o único
// processo durável da plataforma) — nasce via instrumentation.ts
// (boot) ou via /api/pipeline-boot (ativação a quente).
// ============================================================
import { spawn } from 'child_process';
import fs from 'fs';
import { PIPE, loadLive } from './lib.mjs';

const LOG = `${PIPE}/worker.log`;
const HB = `${PIPE}/worker_heartbeat.json`;
const PADRAO_AGENTS = ['proof-engine', 'selftask-uiux', 'selftask-audit', 'selftask-train'];

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  try { fs.mkdirSync(PIPE, { recursive: true }); fs.appendFileSync(LOG, line + '\n'); } catch { /* best-effort */ }
  if (process.stdout.isTTY) console.log(line);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Dispara UMA rodada (run.mjs com a lista da agenda viva) e resolve no fim.
function fireRound() {
  return new Promise((resolve) => {
    const live = loadLive();
    const campaign = !!live?.campaign;
    const agents = ((live?.agents?.length ? live.agents : PADRAO_AGENTS) || PADRAO_AGENTS)
      .filter((a) => !a.endsWith('*'));
    const args = ['scripts/pipeline/run.mjs', `--only=${agents.join(',')}`, '--attempts=2',
      ...(campaign ? ['--campaign=1'] : [])];
    log(`▶ RODADA INICIADA (${campaign ? `CAMPANHA ${live.campaign.firesDone ?? 0}/${live.campaign.of} · restam ${live.campaign.left}` : 'ciclo padrão'}) → node ${args.join(' ')}`);
    const t0 = Date.now();
    let out;
    try { out = fs.openSync(LOG, 'a'); } catch { out = 'ignore'; }
    const child = spawn('node', args, { cwd: '/home/z/my-project', stdio: ['ignore', out, out], env: { ...process.env, DOMINUS_WORKER: '1' } });
    child.on('exit', (code) => {
      const secs = Math.round((Date.now() - t0) / 1000);
      log(`■ rodada terminou em ${secs}s (código ${code})`);
      resolve({ code, secs });
    });
    child.on('error', (e) => { log(`✗ spawn falhou: ${e.message}`); resolve({ code: -1, secs: 0 }); });
  });
}

function heartbeat(state, extra = {}) {
  try {
    fs.writeFileSync(HB, JSON.stringify({
      state, at: new Date().toISOString(), pid: process.pid, ...extra,
    }, null, 1));
  } catch { /* best-effort */ }
}

// Laço principal — LONG-RUNNING: nunca termina, nunca espera marca de relógio.
async function loop() {
  let round = 0;
  for (;;) {
    round += 1;
    heartbeat('running', { round });
    const t0 = Date.now();
    const r = await fireRound();
    heartbeat('idle', { round, lastMs: Date.now() - t0, lastCode: r.code });
    // Próximo INÍCIO = início anterior + intervalo (agenda viva lida do disco agora).
    const live = loadLive();
    const waitMin = live?.intervalMin ?? 30;
    const elapsed = Date.now() - t0;
    const waitMs = Math.max(30_000, waitMin * 60_000 - elapsed); // se a rodada estourar o intervalo, retoma em 30s
    log(`💤 próxima rodada em ${Math.round(waitMs / 60000)} min (cadência ${waitMin} min contada do INÍCIO desta — sem marca de relógio)`);
    await sleep(waitMs);
  }
}

export function startWorker() {
  if (globalThis.__dominusWorkerStarted) return false;
  globalThis.__dominusWorkerStarted = true;
  const live = loadLive();
  log(`🟢 WORKER LONG-RUNNING iniciado (pid ${process.pid}) — roda AGORA, dorme o intervalo, roda de novo${live?.campaign ? ` · CAMPANHA ativa: ${live.campaign.left}/${live.campaign.of} restantes · ${live.intervalMin} min · ${live.agents.join(', ')}` : ' · ciclo padrão 30 min'}`);
  loop().catch((e) => { log(`✗ laço morreu: ${e.message} — reiniciando em 60s`); heartbeat('crashed', { error: e.message }); setTimeout(() => { globalThis.__dominusWorkerStarted = false; startWorker(); }, 60_000); });
  return true;
}

// CLI standalone: node scripts/pipeline/worker_core.mjs (fallback manual)
if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('/worker_core.mjs')) startWorker();
