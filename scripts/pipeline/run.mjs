// ============================================================
// DOMINUS ORQUESTRADOR — executa agentes com RETRY ATÉ CONCLUIR
// Uso:
//   node scripts/pipeline/run.mjs                    → todos os agentes (3 tentativas cada)
//   node scripts/pipeline/run.mjs --only=qa-tests    → agente específico
//   node scripts/pipeline/run.mjs --watchdog        → só agentes com última execução = falha
//   node scripts/pipeline/run.mjs --attempts=5      → mais tentativas por execução
// O ledger fica em src/data/pipeline_state.json (a UI lê ele).
// ============================================================
import fs from 'fs';
import { loadState, saveState, recordRun, brtNow, PIPE } from './lib.mjs';
import { syncOfficial, syncNews, syncCodes } from './agents_data.mjs';
import { qaTests, translateAudit, completenessScan } from './agents_qa.mjs';

export const AGENTS = {
  'sync-official': { fn: syncOfficial, role: 'alimentação', desc: 'Fontes oficiais: calendário admin, API do simulador, invocações' },
  'sync-news': { fn: syncNews, role: 'alimentação', desc: '9 canais oficiais de notícias CN → inbox traduzido' },
  'sync-codes': { fn: syncCodes, role: 'alimentação', desc: 'Caça a CDKeys/口令 nos posts do feed (padrão: lote pós-manutenção)' },
  'qa-tests': { fn: qaTests, role: 'polimento', desc: 'QA diário: schemas, grafo de chases, consistência, datas' },
  'translate-audit': { fn: translateAudit, role: 'polimento', desc: 'Cobertura CN→PT-BR + autopreenchimento conservador' },
  'completeness-scan': { fn: completenessScan, role: 'varredura', desc: 'Checklist da obra Naruto vs banco do jogo' },
};

// Divisão oficial dos crons (fuso BRT; UTC = BRT+3) — fonte única de verdade
export const SCHEDULE = [
  {
    job: 'feed', agents: ['sync-official', 'sync-news', 'sync-codes'], role: 'ALIMENTAÇÃO',
    timesBrt: ['06:30', '18:30'], cronUtc: ['30 9 * * *', '30 21 * * *'],
    why: 'Manutenção CN termina ~12:00 CN (01:00 BRT); códigos caem após. Janela da noite pega eventos de 20h CN.',
  },
  {
    job: 'polish', agents: ['qa-tests', 'translate-audit'], role: 'POLIMENTO',
    timesBrt: ['07:10'], cronUtc: ['10 10 * * *'],
    why: 'QA de dados + tradução roda logo após a alimentação da manhã, com dados frescos.',
  },
  {
    job: 'watchdog', agents: ['*falhados*'], role: 'RESGATE',
    timesBrt: ['12:30'], cronUtc: ['30 15 * * *'],
    why: 'Re-executa QUALQUER agente que tenha falhado no ciclo — garante conclusão até o fim do dia.',
  },
  {
    job: 'completeness', agents: ['completeness-scan'], role: 'VARREDURA SEMANAL',
    timesBrt: ['dom 10:00'], cronUtc: ['0 13 * * 0'],
    why: 'Domingo = comunidade CN mais ativa; varre personagens da obra vs banco e metas da semana.',
  },
];

const args = process.argv.slice(2);
const getArg = (k, d) => { const m = args.find((a) => a.startsWith(`--${k}=`)); return m ? m.split('=')[1] : d; };
const ONLY = getArg('only', '');
const ATTEMPTS = parseInt(getArg('attempts', '3'), 10);
const WATCHDOG = args.includes('--watchdog');

async function runAgent(state, id, fn) {
  const t0 = Date.now();
  let last = null;
  for (let a = 1; a <= ATTEMPTS; a++) {
    try {
      const r = await fn(state);
      r.ms = (r.ms || Date.now() - t0);
      last = r;
      if (r.ok) { recordRun(state, id, r, a); return { id, ...r, attempts: a }; }
      last = r;
    } catch (e) { last = { ok: false, error: e.message, changes: [], summary: '' }; }
    await new Promise((res) => setTimeout(res, a === 1 ? 2000 : 6000)); // backoff 2s → 6s
  }
  recordRun(state, id, last, ATTEMPTS);
  return { id, ...last, attempts: ATTEMPTS };
}

async function main() {
  const state = loadState();
  state.jobs = SCHEDULE.map((j) => ({ ...j })); // UI lê a divisão daqui
  state.heartbeat = { at: new Date().toISOString(), atBrt: brtNow(), host: 'local' };

  let ids = Object.keys(AGENTS);
  if (ONLY) ids = ids.filter((i) => i === ONLY);
  if (WATCHDOG) {
    const failed = ids.filter((i) => (state.runs[i]?.consecutiveFails || 0) > 0);
    ids = failed;
    if (ids.length === 0) {
      console.log('[watchdog] nada falhou — nada a resgatar ✓');
      state.heartbeat.watchdogClean = brtNow();
      fs.mkdirSync(PIPE, { recursive: true });
      fs.writeFileSync(`${PIPE}/last_report.json`, JSON.stringify({
        ranAt: new Date().toISOString(), ranAtBrt: brtNow(), mode: 'watchdog', agents: [], failed: [],
      }, null, 1));
      saveState(state);
      return;
    }
  }

  const results = [];
  for (const id of ids) {
    const r = await runAgent(state, id, AGENTS[id].fn);
    results.push(r);
    saveState(state); // persiste a cada agente (progresso parcial sobrevive a crashes)
    const tag = r.ok ? '✓' : '✗';
    console.log(`[${tag}] ${id} (${r.attempts} tentativa(s)) — ${r.summary || r.error}`);
    for (const c of (r.changes || []).slice(0, 6)) console.log(`     · ${c}`);
  }

  const failed = results.filter((r) => !r.ok);
  const report = {
    ranAt: new Date().toISOString(), ranAtBrt: brtNow(), mode: WATCHDOG ? 'watchdog' : 'full',
    agents: results.map((r) => ({ id: r.id, ok: r.ok, attempts: r.attempts, summary: r.summary, error: (r.error || '').slice(0, 200) })),
    failed: failed.map((f) => f.id),
  };
  fs.mkdirSync(PIPE, { recursive: true });
  fs.writeFileSync(`${PIPE}/last_report.json`, JSON.stringify(report, null, 1));
  saveState(state);
  console.log(`\nRESUMO: ${results.length - failed.length}/${results.length} agentes ok · estado: src/data/pipeline_state.json`);
  if (failed.length) { console.log(`FALHAS: ${failed.map((f) => f.id).join(', ')} → watchdog re-roda às 12:30 BRT`); process.exitCode = 2; }
}

main().catch((e) => { console.error('ERRO FATAL:', e); process.exit(1); });
