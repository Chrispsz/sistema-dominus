// ============================================================
// DOMINUS — instrumentação do servidor Next.js
// O scheduler autônomo nasce DENTRO do processo do dev/prod
// server: supervisionado, renasce a cada boot do sandbox.
// Sem GitHub Actions, sem Vercel Cron, sem processo externo.
// v7.35 — WORKER LONG-RUNNING: as tarefas contínuas (campanha
// de polimento / ciclo selftask) NÃO são "algo que fica ativo
// até rodar no horário": são um laço VIVO que dispara a rodada
// IMEDIATAMENTE ao nascer, dorme o intervalo e dispara a próxima.
// ============================================================
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  // Vercel: FS read-only + função efêmera — o worker long-running não
  // sobrevive lá. Os dados já vão compilados em src/data/*.json no deploy.
  if (process.env.VERCEL === '1') return;
  try {
    const { startScheduler } = await import('../scripts/pipeline/scheduler_core.mjs');
    if (startScheduler()) {
      console.log('[DOMINUS] scheduler autônomo registrado no ciclo do servidor');
    }
    // v7.35 — worker long-running: roda AGORA (rodada imediata) e encadeia
    // as próximas sem depender de marca de relógio.
    const { startWorker } = await import('../scripts/pipeline/worker_core.mjs');
    if (startWorker()) {
      console.log('[DOMINUS] worker long-running registrado — rodada disparando imediatamente');
    }
  } catch (e) {
    console.error('[DOMINUS] falha ao registrar scheduler/worker:', e);
  }
}
