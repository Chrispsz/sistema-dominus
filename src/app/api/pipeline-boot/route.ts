// ============================================================
// DOMINUS — ativação a quente do WORKER LONG-RUNNING (v7.35)
// GET /api/pipeline-boot → inicia o worker DENTRO do processo
// do dev server (supervisionado/durável), sem restart.
// Idempotente: o guard global impede dois laços concorrentes.
// ============================================================
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  // Vercel: FS read-only + função efêmera — worker long-running é
  // ferramenta do sandbox/máquina local (spawn de node, escrita em research/).
  if (process.env.VERCEL === '1') {
    return NextResponse.json(
      { ok: false, error: 'Pipeline long-running roda apenas local (sandbox). No Vercel os dados já vão compilados em src/data/*.json.' },
      { status: 501 },
    )
  }
  try {
    const { startWorker } = await import('../../../../scripts/pipeline/worker_core.mjs')
    const started = startWorker()
    return NextResponse.json({
      ok: true,
      worker: started
        ? 'iniciado agora — rodada disparando imediatamente (long-running: roda → dorme intervalo → roda de novo)'
        : 'já ativo neste processo (guard global — um só laço)',
      log: 'research/pipeline/worker.log',
    })
  } catch (e) {
    return NextResponse.json({ ok: false, error: String((e as Error)?.message || e) }, { status: 500 })
  }
}
