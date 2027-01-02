'use client'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SectionTitle } from '@/components/nol/ui-bits'
import pipelineState from '@/data/pipeline_state.json'

// estado vem de JSON estático — tipagem flexível de propósito
type Any = Record<string, any>
const state = pipelineState as Any

const ROLE_META: Record<string, { icon: string }> = {
  'alimentação': { icon: '🛰️' },
  'polimento': { icon: '✨' },
  'varredura': { icon: '🔍' },
}

function statusDot(run: Any) {
  if (!run) return <span className="text-slate-600 text-[10px]">aguardando</span>
  if (run.status === 'ok') return <span className="text-emerald-400 text-[10px] font-bold">✓ ok</span>
  if (run.status === 'pulado') return <span className="text-sky-300 text-[10px] font-bold" title={run.skipped || 'capacidade ausente'}>~ pulado</span>
  return <span className="text-red-400 text-[10px] font-bold animate-pulse">✗ falha ×{run.consecutiveFails}</span>
}

export default function Automation() {
  const [running, setRunning] = useState(false)
  const [lastTrigger, setLastTrigger] = useState('')

  const runNow = async () => {
    setRunning(true)
    setLastTrigger('')
    try {
      const res = await fetch('/api/cron/run?job=feed', { method: 'POST' })
      const j = await res.json()
      const okCount = (j.agents || []).filter((a: Any) => a.ok).length
      setLastTrigger(`${j.mode === 'persistente' ? 'Executado ✓' : 'Checagem ao vivo'}: ${okCount}/${(j.agents || []).length} agentes ok. Recarregando…`)
      setTimeout(() => window.location.reload(), 1600)
    } catch {
      setLastTrigger('Falha ao acionar — verifique se o servidor está ativo.')
      setRunning(false)
    }
  }

  const runs = state.runs || {}
  const agents = Object.entries(runs)
  const failing = agents.filter(([, r]) => !['ok', 'pulado'].includes((r as Any).status))
  const cov = state.coverage || {}
  const qa = state.qa || { checks: [], total: 0, issues: 0 }
  const inbox = state.inbox || { news: [], codes: [], newNinjas: [] }
  const comp = state.completeness || {}

  return (
    <div className="space-y-5">
      {/* Status — uma linha */}
      <div className="border border-emerald-500/30 rounded-lg p-3 bg-stone-900/60">
        <div className="flex flex-wrap items-center gap-2 justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-black font-mono tracking-wider text-emerald-400 text-sm">🤖 SISTEMA AUTÔNOMO</h2>
            {failing.length === 0 ? (
              <Badge className="bg-emerald-500 text-black font-black text-[10px]">OPERACIONAL</Badge>
            ) : (
              <Badge className="bg-red-500 text-white font-black text-[10px] animate-pulse">{failing.length} EM FALHA</Badge>
            )}
            <span className="text-[10px] font-mono text-slate-500">6 agentes · retry até concluir{state.updatedAtBrt ? ` · última rodada ${state.updatedAtBrt}` : ''}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" disabled={running} onClick={runNow} className="bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs">
              {running ? 'EXECUTANDO…' : 'RODAR AGORA'}
            </Button>
          </div>
        </div>
        {lastTrigger && <p className="text-[11px] text-cyan-300 mt-1.5 font-mono">{lastTrigger}</p>}
      </div>

      {/* Agentes — cards curtos */}
      <section>
        <SectionTitle icon="⚙️" title="AGENTES" sub="cada um com retry embutido e watchdog" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
          {agents.map(([id, run0]) => {
            const run = run0 as Any
            const role = ROLE_META[run.role?.toLowerCase?.() || ''] || ROLE_META['alimentação']
            return (
              <div key={id} className={`border rounded-lg p-2.5 bg-stone-900/60 ${run.status === 'ok' || run.status === 'pulado' ? 'border-stone-700/70' : 'border-red-500/40'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-slate-100 truncate">{role.icon} {id}</span>
                  {statusDot(run)}
                </div>
                <p className="text-[10px] text-slate-400 leading-snug mt-0.5">{AGENT_DESC[id]}</p>
                <p className="text-[10px] font-mono text-slate-500 mt-1 truncate">
                  {run.atBrt} · {run.ms ? `${(run.ms / 1000).toFixed(1)}s` : '—'}{(run.changes || [])[0] ? ` · ${run.changes[0]}` : ''}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Horários — chips compactos */}
      <section>
        <SectionTitle icon="⏰" title="ROTINA (fuso de Brasília)" sub="cron nativo do sandbox" />
        <div className="flex gap-2 flex-wrap">
          {(state.jobs || []).map((j: Any) => (
            <div key={j.job} className="rounded-lg border border-stone-700 bg-stone-800/40 px-2.5 py-1.5">
              <p className="text-[11px] font-bold text-emerald-300 font-mono">{j.job}</p>
              <p className="text-[10px] text-slate-500 font-mono">{j.timesBrt.join(' · ')}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Cobertura + QA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section>
          <SectionTitle icon="📊" title="COBERTURA DO BANCO" />
          <div className="space-y-2">
            <Gauge label="Ninjas com nome PT-BR" value={cov.ninjaNamePtPct || 0} extra={`${cov.ninjas} ninjas`} />
            <Gauge label="Lançamentos traduzidos" value={cov.releasesPtPct || 0} extra={`${cov.releases} no calendário`} />
            <Gauge label="Kits com resumo PT" value={cov.kitSummaryPct || 0} extra={`${cov.pets} invocações`} />
            <Gauge
              label="Checklist da obra no jogo"
              value={comp.checklistSize ? Math.round((comp.inGame / comp.checklistSize) * 100) : 0}
              extra={`${comp.inGame}/${comp.checklistSize} personagens`}
            />
          </div>
          {/* Inbox — só o resumo */}
          <p className="text-[10px] font-mono text-slate-500 mt-3">
            📥 inbox: {(inbox.news || []).length} notícia(s) · {(inbox.codes || []).length} sinal(is) de código — itens novos viram cards na Intel automaticamente
          </p>
        </section>

        <section>
          <SectionTitle icon="🧪" title="QA DIÁRIO" sub={`${qa.total} verificações · ${qa.issues} problema(s) em aberto`} />
          <div className="border border-stone-700/70 rounded-lg divide-y divide-stone-800 max-h-56 overflow-y-auto">
            {(qa.checks || []).map((c: Any, i: number) => (
              <div key={i} className="flex items-start gap-2 p-1.5 text-[11px]">
                <span className={c.pass ? 'text-emerald-400' : 'text-red-400'}>{c.pass ? '✓' : '✗'}</span>
                <p className={c.pass ? 'text-slate-300' : 'text-red-300 font-bold'}>{c.name}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

const AGENT_DESC: Record<string, string> = {
  'sync-official': 'Baixa o calendário admin + invocações; adiciona ninjas novos.',
  'sync-news': 'Varre 9 canais oficiais de notícias CN → inbox traduzido.',
  'sync-codes': 'Caça 兑换码/口令 no feed e extrai os códigos.',
  'qa-tests': '11 verificações: duplicatas, grafo de chases, datas, schemas.',
  'translate-audit': 'Mede cobertura CN→PT e autopreenche pelo dicionário.',
  'completeness-scan': 'Compara personagens canônicos da obra com o banco.',
}

function Gauge({ label, value, extra }: { label: string; value: number; extra?: string }) {
  return (
    <div>
      <div className="flex justify-between text-[11px] mb-0.5">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono text-emerald-300 font-bold">{value}%{extra ? <span className="text-slate-500 font-normal"> · {extra}</span> : null}</span>
      </div>
      <div className="h-2 bg-stone-800 rounded-full overflow-hidden">
        <div className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full" style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}
