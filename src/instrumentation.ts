// ============================================================
// DOMINUS — instrumentação do servidor Next.js
// O scheduler autônomo nasce DENTRO do processo do dev/prod
// server: supervisionado, renasce a cada boot do sandbox.
// Sem GitHub Actions, sem Vercel Cron, sem processo externo.
// ============================================================
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  try {
    const { startScheduler } = await import('../scripts/pipeline/scheduler_core.mjs');
    if (startScheduler()) {
      console.log('[DOMINUS] scheduler autônomo registrado no ciclo do servidor');
    }
  } catch (e) {
    console.error('[DOMINUS] falha ao registrar scheduler:', e);
  }
}
