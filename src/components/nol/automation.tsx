'use client'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SectionTitle } from '@/components/nol/ui-bits'
import pipelineState from '@/data/pipeline_state.json'

// estado vem de JSON estático — tipagem flexível de propósito
type Any = Record<string, any>
const state = pipelineState as Any

const ROLE_META: Record<string, { icon: string; color: string }> = {
  'alimentação': { icon: '🛰️', color: 'border-emerald-500/40 text-emerald-300' },
  'polimento': { icon: '✨', color: 'border-cyan-500/40 text-cyan-300' },
  'varredura': { icon: '🔍', color: 'border-amber-500/40 text-amber-300' },
}

function statusBadge(run: Any) {
  if (!run) return <Badge variant="outline" className="border-stone-600 text-slate-400 text-[10px]">AGUARDANDO 1ª RODADA</Badge>
  if (run.status === 'ok') {
    return <Badge variant="outline" className="border-emerald-500/50 text-emerald-300 text-[10px]">✓ OK · {run.attempts} tentativa(s)</Badge>
  }
  return (
    <Badge variant="outline" className="border-red-500/60 text-red-300 text-[10px] animate-pulse">
      ✗ FALHA ×{run.consecutiveFails} — watchdog re-roda
    </Badge>
  )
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
      setLastTrigger(`${j.mode === 'persistente' ? 'Executado e salvo' : 'Checagem ao vivo (host read-only)'}: ${okCount}/${(j.agents || []).length} agentes ok. Recarregando…`)
      setTimeout(() => window.location.reload(), 1600)
    } catch {
      setLastTrigger('Falha ao acionar — verifique se o servidor de dev está ativo.')
      setRunning(false)
    }
  }

  const runs = state.runs || {}
  const agents = Object.entries(runs)
  const failing = agents.filter(([, r]) => (r as Any).status !== 'ok')
  const cov = state.coverage || {}
  const qa = state.qa || { checks: [], total: 0, issues: 0 }
  const inbox = state.inbox || { news: [], codes: [], newNinjas: [] }
  const comp = state.completeness || {}

  return (
    <div className="space-y-6">
      {/* Status geral */}
      <div className="border border-emerald-500/30 rounded-lg p-4 bg-stone-900/60 dominus-glow-line">
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div>
            <h2 className="font-black font-mono tracking-wider text-emerald-400 dominus-glow">
              SISTEMA AUTÔNOMO · VIDA PRÓPRIA
            </h2>
            <p className="text-xs text-slate-400 mt-1 font-mono">
              6 agentes · 6 longtasks no cron nativo do sandbox (2 alimentação + 2 polimento + 1 varredura semanal + 1 estudo de meta) · retry até concluir · ledger persistido {state.updatedAtBrt ? `· última varredura ${state.updatedAtBrt}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {failing.length === 0 ? (
              <Badge className="bg-emerald-500 text-black font-black text-[10px]">TUDO OPERACIONAL</Badge>
            ) : (
              <Badge className="bg-red-500 text-white font-black text-[10px]">{failing.length} AGENTE(S) EM FALHA</Badge>
            )}
            <Button size="sm" disabled={running} onClick={runNow} className="bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs">
              {running ? 'EXECUTANDO…' : 'RODAR AGORA'}
            </Button>
          </div>
        </div>
        {lastTrigger && <p className="text-[11px] text-cyan-300 mt-2 font-mono">{lastTrigger}</p>}
      </div>

      {/* Agentes */}
      <section>
        <SectionTitle icon="🤖" title="AGENTES ATIVOS" sub="cada agente tem retry embutido (3 tentativas por rodada) e é re-executado pelo watchdog até concluir" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {agents.map(([id, run0]) => {
            const run = run0 as Any
            const role = ROLE_META[run.role?.toLowerCase?.() || ''] || ROLE_META['alimentação']
            return (
              <div key={id} className={`border rounded-lg p-3 bg-stone-900/60 ${run.status === 'ok' ? 'border-stone-700/70' : 'border-red-500/40'}`}>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-mono text-sm font-bold text-slate-100">{role.icon} {id}</span>
                  {statusBadge(run)}
                </div>
                <p className="text-[11px] text-slate-400 leading-snug mb-2">{AGENT_DESC[id]}</p>
                <div className="text-[10px] font-mono text-slate-500 space-y-0.5">
                  <p>última: {run.atBrt} · {run.ms ? `${(run.ms / 1000).toFixed(1)}s` : '—'}</p>
                  {(run.changes || []).slice(0, 2).map((c: string, i: number) => <p key={i} className="text-slate-400 truncate">· {c}</p>)}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Divisão dos crons */}
      <section>
        <SectionTitle icon="⏰" title="DIVISÃO DOS LONGTASKS" sub="cron nativo do sandbox (sem GitHub Actions) · fuso de Brasília · retry até concluir · commit automático quando a key chegar" />
        <div className="border border-stone-700/70 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] font-mono">
              <thead className="bg-stone-800/80 text-slate-300">
                <tr>
                  <th className="text-left p-2">JOB</th><th className="text-left p-2">HORÁRIO BRT</th>
                  <th className="text-left p-2 hidden sm:table-cell">CRON (BRT)</th><th className="text-left p-2">AGENTES</th><th className="text-left p-2 hidden md:table-cell">POR QUÊ</th>
                </tr>
              </thead>
              <tbody>
                {(state.jobs || []).map((j: Any) => (
                  <tr key={j.job} className="border-t border-stone-800">
                    <td className="p-2 text-emerald-300 font-bold">{j.job}</td>
                    <td className="p-2 text-slate-200">{j.timesBrt.join(' · ')}</td>
                    <td className="p-2 text-slate-500 hidden sm:table-cell">{j.cronBrt.join(' · ')}</td>
                    <td className="p-2 text-cyan-300">{j.agents.join(', ')}</td>
                    <td className="p-2 text-slate-400 hidden md:table-cell">{j.why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Cobertura + QA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section>
          <SectionTitle icon="📊" title="COBERTURA DO BANCO" sub="medido automaticamente a cada rodada" />
          <div className="space-y-2">
            <Gauge label="Ninjas com nome PT-BR" value={cov.ninjaNamePtPct || 0} extra={`${cov.ninjas} ninjas`} />
            <Gauge label="Lançamentos traduzidos" value={cov.releasesPtPct || 0} extra={`${cov.releases} no calendário admin`} />
            <Gauge label="Kits com resumo em PT" value={cov.kitSummaryPct || 0} extra={`${cov.pets} invocações · API antiga congelada em ${cov.zlkFrozenAt}`} />
            <Gauge
              label="Checklist da obra Naruto presente no jogo"
              value={comp.checklistSize ? Math.round((comp.inGame / comp.checklistSize) * 100) : 0}
              extra={`${comp.inGame}/${comp.checklistSize} personagens · ${comp.variantsSum} variantes`}
            />
          </div>
        </section>

        <section>
          <SectionTitle icon="🧪" title="QA AUTOMÁTICO DIÁRIO" sub={`${qa.total} verificações · ${qa.issues} problema(s) em aberto`} />
          <div className="border border-stone-700/70 rounded-lg divide-y divide-stone-800 max-h-64 overflow-y-auto">
            {(qa.checks || []).map((c: Any, i: number) => (
              <div key={i} className="flex items-start gap-2 p-2 text-[11px]">
                <span>{c.pass ? '✓' : '✗'}</span>
                <div>
                  <p className={c.pass ? 'text-slate-200' : 'text-red-300 font-bold'}>{c.name}</p>
                  {c.details && <p className="text-slate-500 font-mono text-[10px]">{c.details}</p>}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Inbox */}
      <section>
        <SectionTitle icon="📥" title="INBOX DA INTELIGÊNCIA" sub="detectado automaticamente nos canais oficiais CN — itens entram aqui antes de virarem cards na Intel" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="border border-stone-700/70 rounded-lg p-3">
            <p className="text-xs font-bold text-slate-200 mb-2 font-mono">📰 NOTÍCIAS ({(inbox.news || []).length})</p>
            <div className="max-h-56 overflow-y-auto space-y-1.5">
              {(inbox.news || []).slice(0, 12).map((n: Any) => (
                <div key={n.id} className="text-[11px] leading-snug">
                  <span className="text-emerald-300 font-mono">{n.date?.slice(5, 10)}</span>{' '}
                  <span className="text-slate-200">{n.title}</span>
                  {n.hint && <Badge variant="outline" className="ml-1 border-cyan-500/40 text-cyan-300 text-[9px] px-1">{n.hint}</Badge>}
                </div>
              ))}
              {(inbox.news || []).length === 0 && <p className="text-[11px] text-slate-500">inbox vazio — tudo já processado</p>}
            </div>
          </div>
          <div className="border border-stone-700/70 rounded-lg p-3">
            <p className="text-xs font-bold text-slate-200 mb-2 font-mono">🔑 SINAIS DE CÓDIGOS ({(inbox.codes || []).length})</p>
            <div className="max-h-56 overflow-y-auto space-y-1.5">
              {(inbox.codes || []).slice(0, 10).map((c: Any, i: number) => (
                <div key={i} className="text-[11px] leading-snug">
                  <span className="text-amber-300 font-mono">{c.date?.slice(5, 10)}</span>{' '}
                  <span className="text-slate-200">{c.title}</span>
                  {c.codes?.length > 0 && <span className="text-emerald-300 font-mono"> → {c.codes.join(', ')}</span>}
                </div>
              ))}
              {(inbox.codes || []).length === 0 && (
                <p className="text-[11px] text-slate-500">nenhum sinal novo — padrão: lote de 口令 no WeChat 公众号 pós-manutenção (~12:00 CN / 01:00 BR)</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Fonte dos dados — a resposta sobre a API admin */}
      <section>
        <SectionTitle icon="🛰️" title="DE ONDE VÊM OS DADOS · AS DUAS APIS" sub="por que a 'admin' está sempre à frente da API antiga do simulador" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="border border-emerald-500/40 rounded-lg p-3 bg-stone-900/60">
            <p className="text-xs font-black text-emerald-300 font-mono mb-1">ESTAÇÃO ADMIN (a20241212hyol_admin_json) ✓ USAMOS</p>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              É o <b>backoffice/CMS do site oficial</b>: o time de operações publica lá os dados que as páginas
              oficiais consomem (ninja-detail, capa, vídeos, calendário de lançamentos com <span className="font-mono">rzsxsj</span> = data exata,
              <span className="font-mono"> hqfs</span> = como obter). Por ser painel de gestão, recebe conteúdo no dia do lançamento —
              343 ninjas vs 255 da API antiga. É "semi-oculta": não está linkada na UI, mas é pública por URL (sem login).
              Recon de 28/09: <b>17 endpoints ativos</b> mapeados, incluindo módulos de KV/vídeos/tagList + 9 canais de notícias gicp.
            </p>
          </div>
          <div className="border border-stone-700/70 rounded-lg p-3 bg-stone-900/60">
            <p className="text-xs font-black text-slate-300 font-mono mb-1">API ANTIGA (zlkdatasys) — CONGELADA</p>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Alimentava o simulador de 2018 do site. Parou de receber ninjas novos (congelada em 255) mas segue no ar
              por retrocompatibilidade — é a razão de existirem "duas APIs". Nós a usamos como <b>sensor</b>: se ela mudar,
              algo grande aconteceu. A estação admin é a fonte primária; a antiga, o canário.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

const AGENT_DESC: Record<string, string> = {
  'sync-official': 'Baixa o calendário admin (data exata + como obter), confere a API antiga e as invocações; adiciona ninjas novos com kit bruto salvo para parse.',
  'sync-news': 'Varre 9 canais oficiais de notícias e joga tudo novo no inbox com rótulo PT-BR (nota de atualização, banner, expedição…).',
  'sync-codes': 'Caça posts de 兑换码/口令 no feed e extrai códigos do corpo — no padrão de lote pós-manutenção do WeChat.',
  'qa-tests': '11 verificações: duplicatas, grafo de chases, estados, datas, consistência releases↔banco, schemas de invocações e intel.',
  'translate-audit': 'Mede cobertura CN→PT-BR e autopreenche nomes/métodos pelo dicionário conservador (sempre marcado machineTranslated).',
  'completeness-scan': 'Compara 143 personagens canônicos da obra com o banco do jogo e lista quem nunca saiu no CN.',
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
