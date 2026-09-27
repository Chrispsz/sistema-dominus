import { NextResponse } from 'next/server'
import { spawn } from 'child_process'
import path from 'path'
import fs from 'fs/promises'

export const dynamic = 'force-dynamic'

// ============================================================
// POST/GET /api/cron/run
// Executa o pipeline DOMINUS (agents com retry) e devolve o relatório.
//  - Em host com disco gravável (local / VPS): roda run.mjs e PERSISTE dados.
//  - Na Vercel (serverless read-only): faz checagens ao vivo (report-only)
//    e indica que a persistência oficial é o cron do GitHub Actions.
// Segurança: se CRON_SECRET estiver definido, exige Authorization Bearer.
// ============================================================

const ROOT = process.cwd()

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return true
  const auth = req.headers.get('authorization') || ''
  const url = new URL(req.url)
  return auth === `Bearer ${secret}` || url.searchParams.get('secret') === secret
}

async function runPipelineLocal(args: string[]): Promise<{ ok: boolean; output: string; report?: unknown }> {
  return new Promise((resolve) => {
    let out = ''
    const child = spawn('node', ['scripts/pipeline/run.mjs', ...args], { cwd: ROOT, timeout: 180_000 })
    child.stdout?.on('data', (d: Buffer) => { out += d.toString() })
    child.stderr?.on('data', (d: Buffer) => { out += d.toString() })
    child.on('error', (e) => resolve({ ok: false, output: `spawn falhou: ${String(e)}` }))
    child.on('close', async (code) => {
      try {
        const report = JSON.parse(await fs.readFile(path.join(ROOT, 'research/pipeline/last_report.json'), 'utf8'))
        resolve({ ok: code === 0, output: out.slice(-4000), report })
      } catch {
        resolve({ ok: code === 0, output: out.slice(-4000) })
      }
    })
  })
}

// fallback serverless: checagens read-only das fontes oficiais
async function upstreamCheck() {
  const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126', Referer: 'https://hyrzol.qq.com/' }
  const checks: Array<Record<string, unknown>> = []
  try {
    const r = await fetch('https://hyrzol.qq.com/act/a20241212hyol_admin_json/ninja-data/ninja_list.json', { headers: UA, signal: AbortSignal.timeout(15000) })
    const t = await r.text()
    const list = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)).list as Array<{ rzwyID: number; rzmc: string; rzsxsj: string }>
    checks.push({ source: 'admin_ninja_list', ok: true, count: list.length, newest: list.slice(0, 3).map((n) => `${n.rzmc} (${String(n.rzsxsj).slice(0, 10)})`) })
  } catch (e) { checks.push({ source: 'admin_ninja_list', ok: false, error: String(e) }) }
  try {
    const r = await fetch('https://hyrzol.qq.com/zlkdatasys/tls_list/list.json', { headers: UA, signal: AbortSignal.timeout(15000) })
    const t = await r.text()
    const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1))
    checks.push({ source: 'tls_list (invocações)', ok: true, count: (j.list || j).length })
  } catch (e) { checks.push({ source: 'tls_list (invocações)', ok: false, error: String(e) }) }
  return checks
}

async function handle(req: Request) {
  if (!authorized(req)) return NextResponse.json({ ok: false, error: 'não autorizado' }, { status: 401 })
  const url = new URL(req.url)
  const job = url.searchParams.get('job') || 'feed'
  const args = job === 'watchdog' ? ['--watchdog'] : []

  const local = await runPipelineLocal(args)
  if (local.ok && local.report) {
    const report = local.report as Record<string, unknown>
    return NextResponse.json({ ...report, job, mode: 'persistente', pipelineMode: report.mode })
  }
  // fallback: report-only (Vercel)
  const checks = await upstreamCheck()
  return NextResponse.json({
    mode: 'report-only', job,
    note: 'Host sem disco gravável: persistência oficial = scheduler in-process do sandbox + longtasks da plataforma. Checagem ao vivo abaixo.',
    checks,
    pipelineOutput: local.output ? local.output.slice(-1200) : undefined,
  })
}

export async function GET(req: Request) { return handle(req) }
export async function POST(req: Request) { return handle(req) }
