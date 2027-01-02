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
import { spawnSync } from 'child_process';
import { loadState, saveState, recordRun, brtNow, PIPE, loadLive, saveLive } from './lib.mjs';
import { syncOfficial, syncNews, syncCodes } from './agents_data.mjs';
import { qaTests, translateAudit, completenessScan } from './agents_qa.mjs';
import { selftaskUiux, selftaskAudit, selftaskTrain } from './agents_self.mjs';
import { proofEngine } from './agents_proof.mjs';
import { selftaskDetox, selftaskRedesign, selftaskPolish } from './agents_polish.mjs';

export const AGENTS = {
  'sync-official': { fn: syncOfficial, role: 'alimentação', desc: 'Fontes oficiais: calendário admin, API do simulador, invocações' },
  'sync-news': { fn: syncNews, role: 'alimentação', desc: '9 canais oficiais de notícias CN → inbox traduzido' },
  'sync-codes': { fn: syncCodes, role: 'alimentação', desc: 'Caça a CDKeys/口令 nos posts do feed (padrão: lote pós-manutenção)' },
  'qa-tests': { fn: qaTests, role: 'polimento', desc: 'QA diário: schemas, grafo de chases, consistência, datas' },
  'translate-audit': { fn: translateAudit, role: 'polimento', desc: 'Cobertura CN→PT-BR + autopreenchimento conservador' },
  'completeness-scan': { fn: completenessScan, role: 'varredura', desc: 'Checklist da obra Naruto vs banco do jogo' },
  // v7.32 — PROVA MECÂNICA NO CICLO: as 11.111.926 asserções re-verificadas a cada 30 min.
  // Uma única falha deixa o pipeline vermelho → watchdog resgata. "0 falhas" vira verificação contínua.
  'proof-engine': { fn: proofEngine, role: 'prova', desc: 'PROVA MECÂNICA: motor ≡ referência independente (R1-R10b) em TODO o espaço enumerado — 0 falhas exigido a cada ciclo' },
  // v7.15 — CICLO DE AUTO-APRIMORAMENTO (3 tasks EM SEQUÊNCIA a cada 30 min)
  'selftask-uiux': { fn: selftaskUiux, role: 'auto-aprimoramento', desc: 'UI/UX perfeita: fotos×elemento dos mains, aliases órfãos, AUTOFIX de vagas nas comps, CDN de imagens, bloat de texto' },
  'selftask-audit': { fn: selftaskAudit, role: 'auto-aprimoramento', desc: 'Auditoria de verdade: SEM CLONE, integridade do banco, determinismo do engine, turnos 5/10' },
  'selftask-train': { fn: selftaskTrain, role: 'auto-aprimoramento', desc: 'AUTO-TREINO: matriz quântica (144 buckets) medindo campeões reais → selftrain.json → o site exibe' },
  // v7.34 — CAMPANHA DE POLIMENTO (20 rodadas × 15 min): minimalista, clean, direto ao ponto.
  'selftask-detox': { fn: selftaskDetox, role: 'polimento UI', desc: 'DETOX anti-poluição: fontes ilegíveis (<10px), cores fora da paleta, textos-parede — autofix de string exata com gate tsc + revert' },
  'selftask-redesign': { fn: selftaskRedesign, role: 'redesign', desc: 'REDESIGN minimalista: efeitos cyberpunk fora (glow/scanlines/pulso), paleta restrita a 7 famílias, tudo clean e direto ao ponto' },
  'selftask-polish': { fn: selftaskPolish, role: 'caça-erros', desc: 'CAÇA A ERROS: tsc 0 erros, chaves localStorage vs allowlist, âncoras órfãs, falhas consecutivas, carimbo BRT do git, rodapé sincronizado com a prova' },
};

// Divisão oficial dos longtasks (fuso BRT, tz America/Sao_Paulo) — fonte única de verdade.
// Motor: cron NATIVO do sandbox (longtasks autônomos que acordam o agent) + botão RODAR AGORA na UI.
// Sem GitHub Actions / Vercel Cron. Cada polimento JÁ embute o watchdog (resgate de falhas).
export const SCHEDULE = [
  {
    job: 'feed-manha', agents: ['sync-official', 'sync-news', 'sync-codes'], role: 'ALIMENTAÇÃO',
    timesBrt: ['06:30'], cronBrt: ['30 6 * * *'], engine: 'sandbox-longtask',
    why: 'Manutenção CN termina ~12:00 CN (01:00 BRT); códigos e avisos caem logo após.',
  },
  {
    job: 'polish-manha', agents: ['watchdog*', 'qa-tests', 'translate-audit'], role: 'POLIMENTO',
    timesBrt: ['07:30'], cronBrt: ['30 7 * * *'], engine: 'sandbox-longtask',
    why: 'Resgata falhas da manhã + QA de dados + auditoria de tradução com dados frescos + ajustes de UI.',
  },
  {
    job: 'feed-noite', agents: ['sync-official', 'sync-news', 'sync-codes'], role: 'ALIMENTAÇÃO',
    timesBrt: ['18:30'], cronBrt: ['30 18 * * *'], engine: 'sandbox-longtask',
    why: 'Pega eventos das 20h CN e anúncios da tarde no fuso chinês.',
  },
  {
    job: 'polish-noite', agents: ['watchdog*', 'qa-browser', 'qa-tests', 'translate-audit'], role: 'POLIMENTO',
    timesBrt: ['19:30'], cronBrt: ['30 19 * * *'], engine: 'sandbox-longtask',
    why: 'Resgate noturno + QA de UI via agent-browser (desktop e 390px) + melhorias de UX quando estável.',
  },
  {
    job: 'varredura', agents: ['completeness-scan'], role: 'VARREDURA SEMANAL',
    timesBrt: ['dom 10:00'], cronBrt: ['0 10 * * 0'], engine: 'sandbox-longtask',
    why: 'Domingo = comunidade CN mais ativa; caça personagens ausentes da obra com validação dupla (anti-fake).',
  },
  {
    job: 'meta-study', agents: ['(estudo LLM: composições da comunidade por modo)'], role: 'ESTUDO DE META',
    timesBrt: ['20:30'], cronBrt: ['30 20 * * *'], engine: 'sandbox-longtask', localSkip: true,
    why: 'Minera comps da comunidade por modo REAL (斗祭/丰饶打猫/组织战/忍考/通灵兽/eventos) → meta_comps.json; o motor aprende padrões e se aprimora.',
  },
  // v7.15 — CICLO DE AUTO-APRIMORAMENTO: 3 tasks EM SEQUÊNCIA a cada 30 minutos.
  // UI/UX → auditoria → auto-treino: o site se audita, se corrige e se re-treina
  // com a matriz quântica (144 buckets), gravando os campeões em selftrain.json.
  {
    job: 'selftask-ciclo', agents: ['proof-engine', 'selftask-uiux', 'selftask-audit', 'selftask-train'], role: 'AUTO-APRIMORAMENTO',
    intervalMin: 30, timesBrt: ['laço vivo (sem relógio)'], cronBrt: ['—'], engine: 'long-running worker',
    why: 'v7.35 WORKER LONG-RUNNING (worker_core.mjs): não é um agendador que dorme até o horário — é um laço VIVO que dispara a rodada IMEDIATAMENTE ao iniciar, dorme o intervalo e dispara a próxima. Na CAMPANHA v7.34 a agenda viva (schedule_live.json) troca cadência para 15 min e agentes para proof+detox+redesign+polish (lida do disco a cada rodada, sem restart); ao fim das 20 rodadas o padrão volta sozinho.',
  },
];

const args = process.argv.slice(2);
// Só executa main() quando invocado DIRETAMENTE (node run.mjs).
// Importações (scheduler/instrumentation) não podem disparar pipeline no boot.
const INVOKED_DIRECTLY = !!process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('/run.mjs');
const getArg = (k, d) => { const m = args.find((a) => a.startsWith(`--${k}=`)); return m ? m.split('=')[1] : d; };
const ONLY = getArg('only', '');
// v7.32 — o scheduler in-process (carregado no boot do servidor) spawn com a lista
// legada hardcoded abaixo; run.mjs é RELIDO DO DISCO a cada spawn, então a injeção
// do proof-engine aqui garante a prova mecânica em TODO fogo sem exigir restart.
const LEGACY_SELFTASK = 'selftask-uiux,selftask-audit,selftask-train';
const ATTEMPTS = parseInt(getArg('attempts', '3'), 10);
const WATCHDOG = args.includes('--watchdog');
const CAMPAIGN_ARG = args.includes('--campaign=1');

// Lock anti-colisão: o scheduler in-process (dev server) e o standalone podem
// disparar no mesmo minuto — só um run.mjs executa; o outro sai limpo.
function acquireLock() {
  const LOCK = `${PIPE}/run.lock`;
  fs.mkdirSync(PIPE, { recursive: true });
  try {
    if (fs.existsSync(LOCK)) {
      const age = Date.now() - fs.statSync(LOCK).mtimeMs;
      const owner = parseInt(fs.readFileSync(LOCK, 'utf8') || '0', 10);
      if (age < 10 * 60_000 && owner !== process.pid) return false; // run vivo — dedupe
    }
  } catch { /* lock corrompido — reassume */ }
  fs.writeFileSync(LOCK, String(process.pid));
  return true;
}
function releaseLock() {
  try { fs.rmSync(`${PIPE}/run.lock`, { force: true }); } catch { /* best-effort */ }
}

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
  if (!acquireLock()) { console.log('[lock] outro run.mjs ainda em execução — fogo deduplicado ✓'); return; }
  try { await mainInner(); } finally { releaseLock(); }
}

async function mainInner() {
  // v7.35 — WORKER LONG-RUNNING é o dono do ciclo selftask/campanha: a cadência é
  // contada do INÍCIO da última rodada (laço vivo: roda → dorme intervalo → roda),
  // NÃO de marcas de relógio. Todo fogo selftask registra o próprio início em
  // round_started.json e dedupe qualquer fogo que chegue antes do intervalo − 30s.
  // As marcas :00/:15/:30/:45 do scheduler legado (ainda em memória nesta sessão)
  // caem a intervalo−57s do início de uma rodada do worker → deduplicadas. Se o
  // worker morrer, o espaçamento se abre sozinho e o relógio volta como fallback.
  const isSelftaskFire = CAMPAIGN_ARG || ONLY.includes('selftask-');
  if (isSelftaskFire) {
    const live0 = loadLive();
    const minGapMs = Math.max(60_000, ((live0?.intervalMin ?? 30) * 60_000) - 30_000);
    try {
      const rsPath = `${PIPE}/round_started.json`;
      if (fs.existsSync(rsPath)) {
        const rs = JSON.parse(fs.readFileSync(rsPath, 'utf8'));
        const gap = Date.now() - new Date(rs.at).getTime();
        if (gap < minGapMs) {
          console.log(`[worker] dedupe: última rodada selftask começou há ${Math.round(gap / 60000)} min (< mínimo ${Math.round(minGapMs / 60000)} min) — WORKER LONG-RUNNING é o dono do ciclo ✓`);
          return;
        }
      }
      fs.mkdirSync(PIPE, { recursive: true });
      fs.writeFileSync(rsPath, JSON.stringify({
        at: new Date().toISOString(), atBrt: brtNow(), campaign: !!live0?.campaign,
        pid: process.pid, worker: !!process.env.DOMINUS_WORKER,
      }, null, 1));
    } catch { /* round_started ilegível — segue o fluxo */ }
  }
  const state = loadState();
  state.jobs = SCHEDULE.map((j) => ({ ...j })); // UI lê a divisão daqui
  state.heartbeat = { at: new Date().toISOString(), atBrt: brtNow(), host: 'local' };

  const live = loadLive(); // v7.34: agenda viva — lida do disco em TODO fogo
  let ids = Object.keys(AGENTS);
  if (ONLY) ids = ids.filter((i) => ONLY.split(',').includes(i));
  let campaignFire = CAMPAIGN_ARG;
  if (ONLY === LEGACY_SELFTASK) {
    // Scheduler legado (30 min, em memória no boot do dev server) chega com a lista
    // antiga; se a campanha está ativa, o fogo é convertido para os agentes dela.
    if (live?.campaign) { campaignFire = true; ids = (live.agents || []).filter((a) => AGENTS[a]); }
    else ids = ['proof-engine', ...ids]; // v7.32: prova antes de tudo
  }
  if (campaignFire && !ids.length) ids = (live?.agents || []).filter((a) => AGENTS[a]);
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
    const tag = r.skipped ? '~' : (r.ok ? '✓' : '✗');
    console.log(`[${tag}] ${id} (${r.attempts} tentativa(s)) — ${r.summary || r.error}`);
    for (const c of (r.changes || []).slice(0, 6)) console.log(`     · ${c}`);
  }

  // v7.34 — contabilidade da campanha de polimento (20 rodadas × 15 min)
  if (campaignFire && live?.campaign) {
    live.campaign.left = Math.max(0, (live.campaign.left ?? 0) - 1);
    live.campaign.firesDone = Math.max(0, (live.campaign.of ?? 20) - live.campaign.left);
    try {
      const clPath = `${PIPE}/campaign_log.json`;
      const cl = fs.existsSync(clPath) ? JSON.parse(fs.readFileSync(clPath, 'utf8')) : [];
      cl.push({ at: new Date().toISOString(), atBrt: brtNow(), fire: live.campaign.firesDone, of: live.campaign.of, failed: results.filter((r) => !r.ok).map((r) => r.id) });
      fs.writeFileSync(clPath, JSON.stringify(cl.slice(-40), null, 1));
    } catch { /* log best-effort */ }
    if (live.campaign.left <= 0) {
      saveLive({ intervalMin: 30, agents: ['proof-engine', 'selftask-uiux', 'selftask-audit', 'selftask-train'], campaign: null });
      console.log('🏁 CAMPANHA DE POLIMENTO CONCLUÍDA — ciclo padrão de 30 min restaurado');
    } else {
      saveLive(live);
      console.log(`[campanha] rodada ${live.campaign.firesDone}/${live.campaign.of} · restam ${live.campaign.left}`);
    }
  }

  // Auto-commit (inofensivo sem key): commita dados novos; faz push só se GIT_PUSH_KEY existir no .env
  if (!WATCHDOG || results.length) {
    try {
      const g = spawnSync('bash', ['scripts/git_sync.sh'], { encoding: 'utf8', timeout: 60_000 });
      const out = (g.stdout || g.stderr || '').trim().split('\n').pop();
      if (out) console.log(`[git] ${out}`);
    } catch { /* git é best-effort — nunca derruba o pipeline */ }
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

if (INVOKED_DIRECTLY) main().catch((e) => { console.error('ERRO FATAL:', e); process.exit(1); });
