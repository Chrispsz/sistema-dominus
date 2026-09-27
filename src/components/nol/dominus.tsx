'use client'
import { useEffect, useRef, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  SCENARIOS, ScenarioId, NINJA_BY_ID, LEADER_BY_ID, leaderAvatarUrl, SCENARIOS as SCN, PETS,
  LeaderCfg,
} from '@/lib/nol'
import {
  optimizeDominus, bestMainVerdicts, starterMainVerdicts, DominusResult, MainVerdict, ROW_DESC, MemberFit, DominusAccount,
  RUN_STATS, EngineProgress, StarterVerdict,
} from '@/lib/dominus'
import { CURATED_FORMATIONS } from '@/lib/nol'
import { GradeBadge, StateFlow, NinjaFace, LeaderFace } from './ui-bits'
import metaCompsJson from '@/data/meta_comps.json'
import Doutrina from './doutrina'

interface MetaComp {
  name: string; leaderId: string; leaderPt: string
  members: { id: string; namePt: string; grade: string }[]
  why: string; src: string; confidence: string
}
interface MetaMode {
  id: string; cn: string; pt: string; why: string
  patterns: string[]; comps: MetaComp[]
}
const META = metaCompsJson as unknown as { updatedAt: string; source: string; modes: MetaMode[] }

interface Props {
  ownedIds: string[]
  account: DominusAccount
  onLoadTeam: (leaderId: string, memberIds: string[], cfg?: { mystic?: number; normal?: number; chase?: number }, petId?: string | null, petVariant?: number) => void
  goToRoster: () => void
}

interface EngineStats {
  poolReceived: number; poolKept: number; triosTested: number
  survivors: number; configsSwept: number; simsRun: number; msElapsed: number
}
interface EngineData {
  results: DominusResult[]
  verdicts: MainVerdict[]
  starter: StarterVerdict[]
  stats: EngineStats
  ms: number
}

// Cache em nível de módulo: voltar p/ cenário/aba já calculada = instantâneo
const ENGINE_CACHE = new Map<string, EngineData>()
const cacheKey = (owned: string[], scenarioId: string, account: DominusAccount, leaderFilter: string, limit: number) =>
  `${scenarioId}|${leaderFilter}|${limit}|${account.mainLevel}|${account.petId}|${account.petVariant}|${JSON.stringify(account.unlocked)}|${owned.slice().sort().join(',')}`

export default function Dominus({ ownedIds, account, onLoadTeam, goToRoster }: Props) {
  const [scenario, setScenario] = useState<ScenarioId>('arena')
  const [leaderFilter, setLeaderFilter] = useState<string>('auto')
  const [progress, setProgress] = useState<EngineProgress | null>(null)
  const [data, setData] = useState<EngineData | null>(null)
  const [err, setErr] = useState('')

  const sc = SCENARIOS.find(s => s.id === scenario)!
  const limit = leaderFilter === 'auto' ? 30 : 8
  const runIdRef = useRef(0)

  // Engine async com yields: UI fluida, progresso REAL por estágio, cache instantâneo
  useEffect(() => {
    if (ownedIds.length < 4) return
    let cancelled = false
    const t = setTimeout(() => {
      const key = cacheKey(ownedIds, scenario, account, leaderFilter, limit)
      const hit = ENGINE_CACHE.get(key)
      if (hit) { setData(hit); setProgress(null); setErr(''); return }
      let myRun = ++runIdRef.current
      setProgress(null); setData(null); setErr('')
      const alive = () => !cancelled && myRun === runIdRef.current
      const run = async () => {
        try {
          const results = await optimizeDominus(ownedIds, sc, limit, leaderFilter, account, p => {
            if (alive()) setProgress(p)
          })
          if (!alive()) return
          const stats: EngineStats = { ...RUN_STATS }
          const verdicts = leaderFilter === 'auto' && results.length > 0
            ? await bestMainVerdicts(ownedIds, sc, account, results)
            : []
          // Main inicial por último (reseta RUN_STATS) — stats já capturados
          const starter = leaderFilter === 'auto' ? await starterMainVerdicts(ownedIds) : []
          if (!alive()) return
          const ed: EngineData = { results, verdicts, starter, stats, ms: stats.msElapsed }
          ENGINE_CACHE.set(key, ed)
          setData(ed); setProgress(null)
        } catch {
          if (alive()) { setErr('engine falhou neste dispositivo'); setProgress(null) }
        }
      }
      run()
    }, 60)
    return () => { cancelled = true; clearTimeout(t) }
  }, [ownedIds, scenario, account, leaderFilter, limit, sc])

  const results = (data?.results || []).slice(0, 8)
  const verdicts = leaderFilter === 'auto' ? (data?.verdicts || []) : []

  if (ownedIds.length < 4) {
    return (
      <Card className="bg-stone-900/70 border-emerald-500/20">
        <CardContent className="p-6 text-center">
          <p className="text-3xl mb-2">⚡</p>
          <p className="text-sm text-slate-200 font-bold mb-1">Módulo DOMINUS bloqueado</p>
          <p className="text-xs text-slate-400 mb-4 max-w-md mx-auto">
            Marque pelo menos 4 ninjas na sua conta (1 main + 3 é o mínimo de um esquadrão).
            O engine vai testar todas as triplas, posições do grid 3×3 e talentos do Main.
          </p>
          <Button className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold" onClick={goToRoster}>
            Marcar meus ninjas →
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Barra de comando */}
      <Card className="bg-stone-900/70 border-emerald-500/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <span className="text-xl">🧩</span>
            <div>
              <h3 className="font-black text-emerald-300 tracking-widest text-sm">MÓDULO DOMINUS · MEGA QUEBRA-CABEÇA v7</h3>
              <p className="text-xs text-slate-400">
                {ownedIds.length} ninjas no pool · Main lv.{account.mainLevel} ({talentCount(account)} talentos) ·
                {account.petId === 'auto' ? ' invocação AUTO' : account.petId === 'none' ? ' sem invocação' : ' invocação fixa'} ·
                TODAS as triplas × posições 3×3 × 5 mains × talentos, tudo simulado
              </p>
            </div>
            <Button size="sm" variant="outline" className="ml-auto border-amber-500/40 text-amber-300 text-[11px]" onClick={goToRoster}>
              🎯 ajustar Main/invocação
            </Button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2">
            {SCN.map(s => (
              <button
                key={s.id}
                onClick={() => setScenario(s.id)}
                className={`rounded-lg border p-2.5 text-left transition-colors ${scenario === s.id
                  ? 'border-emerald-400 bg-emerald-500/10 shadow shadow-emerald-500/10'
                  : 'border-stone-700 bg-stone-800/50 hover:border-stone-500'}`}
              >
                <span className="text-lg">{s.icon}</span>
                <p className={`text-xs font-bold mt-0.5 ${scenario === s.id ? 'text-emerald-300' : 'text-slate-200'}`}>{s.name}</p>
                <p className="text-[10px] text-slate-500 leading-tight mt-0.5">{s.desc}</p>
              </button>
            ))}
          </div>
          <div className="mt-2 flex gap-2 flex-wrap items-center">
            <span className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">Main:</span>
            <button
              onClick={() => setLeaderFilter('auto')}
              className={`px-3 py-1 rounded-md border text-xs font-bold ${leaderFilter === 'auto'
                ? 'border-emerald-400 text-emerald-300 bg-emerald-500/10' : 'border-stone-700 text-slate-400'}`}
            >
              TODOS (auto)
            </button>
            {SCN && ['62', '63', '64', '65', '66'].map(id => {
              const l = LEADER_BY_ID[id]
              return (
                <button
                  key={id}
                  onClick={() => setLeaderFilter(id)}
                  className={`px-3 py-1 rounded-md border text-xs font-bold ${leaderFilter === id
                    ? 'border-emerald-400 text-emerald-300 bg-emerald-500/10' : 'border-stone-700 text-slate-400'}`}
                >
                  {l?.namePt.split(' (')[0]}
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Veredito de Main */}
      {verdicts.length > 0 && leaderFilter === 'auto' && (
        <Card className="bg-stone-900/70 border-amber-500/25">
          <CardContent className="p-4">
            <h3 className="font-black text-amber-300 tracking-widest text-sm mb-3">👑 VEREDITO DE MAIN — {sc.name.toUpperCase()}</h3>
            <div className="grid md:grid-cols-3 gap-2">
              {verdicts.map((v, i) => {
                const l = LEADER_BY_ID[v.leaderId]
                if (!l) return null
                return (
                  <div key={v.leaderId} className={`rounded-lg border p-3 ${i === 0 ? 'border-amber-400/60 bg-amber-500/5' : 'border-stone-700 bg-stone-800/40'}`}>
                    <div className="flex items-center gap-2">
                      <span className={`text-lg font-black ${i === 0 ? 'text-amber-300' : 'text-slate-500'}`}>#{i + 1}</span>
                      <img src={leaderAvatarUrl(l.id)} alt={l.namePt} className="w-9 h-9 rounded-lg border border-stone-600 object-cover" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-100 truncate">{l.namePt.split(' (')[0]}</p>
                        <p className="text-[10px] text-slate-500">Poder {v.powerAvg} · Combo máx {v.maxChain}</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Ranking */}
      <Card className="bg-stone-900/70 border-emerald-500/20">
        <CardContent className="p-4">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
            <h3 className="font-black text-emerald-300 tracking-widest text-sm">
              🏆 RANKING DE FORMAÇÕES — {sc.name.toUpperCase()}
            </h3>
            <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-300 font-mono whitespace-normal max-w-[70vw] text-right">
              score = ⚔️ SIMULAÇÃO (domina) + poder + cadeia + CC + utilidade
            </Badge>
          </div>
          {/* Progresso ao vivo (worker) ou estatística da última busca */}
          {progress && (
            <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/5 px-3 py-2 mb-3">
              <div className="flex items-center gap-2 text-[11px] font-mono text-cyan-200 flex-wrap">
                <span className="animate-pulse">🧩</span>
                <span className="font-bold">{progress.label}</span>
                <span className="ml-auto text-cyan-300/90 whitespace-nowrap">
                  {progress.triosTested.toLocaleString('pt-BR')} triplas · {progress.simsRun.toLocaleString('pt-BR')} batalhas · {(progress.ms / 1000).toFixed(1)}s
                </span>
              </div>
              <div className="h-1.5 bg-stone-800 rounded-full mt-1.5 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 rounded-full transition-all duration-200" style={{ width: `${Math.max(3, Math.min(100, progress.pct))}%` }} />
              </div>
            </div>
          )}
          {!progress && data && data.stats.triosTested > 0 && (
            <p className="text-[10px] font-mono text-cyan-300/80 bg-cyan-500/5 border border-cyan-500/20 rounded-lg px-2 py-1.5 mb-3 leading-relaxed">
              🧩 MEGA QUEBRA-CABEÇA v7 — {data.stats.triosTested.toLocaleString('pt-BR')} triplas × mains avaliadas · {data.stats.survivors.toLocaleString('pt-BR')} sobreviventes · <b>{data.stats.simsRun.toLocaleString('pt-BR')} batalhas simuladas</b> (posições × invocações × passivas × talentos refinados por simulação real) · {(data.ms / 1000).toFixed(1)}s
            </p>
          )}
          {err && (
            <p className="text-[11px] font-mono text-red-300 bg-red-500/5 border border-red-500/30 rounded-lg px-2 py-1.5 mb-3">⚠️ {err}</p>
          )}
          {results.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">
              {progress ? '🧩 montando o quebra-cabeça…' : 'Nenhuma sinergia de perseguição encontrada no pool para este filtro. Tente outro Main ou marque mais ninjas.'}
            </p>
          ) : (
            <div className="space-y-3">
              {results.map((r, i) => (
                <DominusCard key={i} rank={i + 1} r={r} onLoadTeam={onLoadTeam} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Melhor Main para COMEÇAR (conta nova — até liberar a troca de main) */}
      {leaderFilter === 'auto' && data && data.starter.length > 0 && (
        <StarterPanel starter={data.starter} />
      )}

      {/* META DA COMUNIDADE por modo real do jogo */}
      <MetaSection ownedIds={ownedIds} onLoadTeam={onLoadTeam} />

      {/* DOUTRINA — a matemática e a filosofia dos metas */}
      <Doutrina />

      {/* Formações clássicas comprovadas */}
      <Card className="bg-stone-900/70 border-stone-700/60">
        <CardContent className="p-4">
          <h3 className="font-black text-slate-100 text-sm mb-1">📜 Formações clássicas comprovadas</h3>
          <p className="text-[11px] text-slate-500 mb-3">
            Curadas de guias da comunidade CN e verificadas fio a fio nos dados oficiais — os clássicos que nunca falham.
          </p>
          <div className="grid md:grid-cols-2 gap-2">
            {CURATED_FORMATIONS
              .filter(f => f.scenario === scenario || f.scenario === 'all')
              .map(f => {
                const leader = LEADER_BY_ID[f.leaderId]
                const members = f.memberIds.map(id => NINJA_BY_ID[id]).filter(Boolean)
                return (
                  <div key={f.id} className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
                    <p className="text-xs font-bold text-emerald-300">{f.name}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{f.desc}</p>
                    <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                      {leader && <LeaderFace leader={leader} size={36} />}
                      {members.map(m => <NinjaFace key={m.id} ninja={m} size={36} />)}
                      <Button size="sm" variant="outline"
                        className="ml-auto h-7 text-[10px] border-emerald-500/40 text-emerald-300"
                        onClick={() => onLoadTeam(f.leaderId, f.memberIds, f.cfg)}>
                        Carregar →
                      </Button>
                    </div>
                  </div>
                )
              })}
          </div>
        </CardContent>
      </Card>

      {/* Legenda de posições */}
      <Card className="bg-stone-900/60 border-stone-700/60">
        <CardContent className="p-4">
          <h3 className="font-bold text-slate-200 text-sm mb-2">🧭 Como o engine posiciona o grid</h3>
          <ul className="space-y-1 text-xs text-slate-400">
            {(Object.keys(ROW_DESC) as Array<keyof typeof ROW_DESC>).map(k => (
              <li key={k} className="flex gap-2">
                <span className="font-mono font-bold text-emerald-400">{k}</span>
                <span>{ROW_DESC[k]}</span>
              </li>
            ))}
          </ul>
          <p className="text-[10px] text-slate-500 mt-2">
            Regra OFICIAL (guia CN de 布阵): 1-2-3 = frente · 4-5-6 = meio · 7-8-9 = fundo — o NÚMERO da célula é o slot de ação da rodada (mov1 age primeiro). Tanque no Nº2, abridor de 打断 no Nº1, cura no Nº9. Chakra: 20 inicial + 20/rodada (teto 100); Mains com passiva de chakra estendem as 奥义.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

/** Seção META DA COMUNIDADE: padrões + composições por modo REAL do jogo (atualizada pela task meta-study). */
function MetaSection({ ownedIds, onLoadTeam }: { ownedIds: string[]; onLoadTeam: Props['onLoadTeam'] }) {
  const [modeId, setModeId] = useState(META.modes[0]?.id || 'fenji')
  const mode = META.modes.find(m => m.id === modeId) || META.modes[0]
  const owned = new Set(ownedIds)

  return (
    <Card className="bg-stone-900/70 border-cyan-500/25">
      <CardContent className="p-4">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <h3 className="font-black text-cyan-300 tracking-widest text-sm">🧠 META DA COMUNIDADE — POR MODO REAL</h3>
          <Badge variant="outline" className="text-[10px] border-cyan-500/30 text-cyan-300/80 font-mono whitespace-normal max-w-[60vw]">
            estuda comps CN · atualizado {META.updatedAt} · task meta-study diária
          </Badge>
        </div>
        <div className="flex gap-1.5 flex-wrap mb-3">
          {META.modes.map(m => (
            <button
              key={m.id}
              onClick={() => setModeId(m.id)}
              className={`px-2.5 py-1 rounded-md border text-[11px] font-bold whitespace-normal text-left ${modeId === m.id
                ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10' : 'border-stone-700 text-slate-400 hover:border-stone-500'}`}
            >
              {m.pt}
            </button>
          ))}
        </div>
        {mode && (
          <div className="space-y-3">
            <p className="text-xs text-cyan-200/90 bg-cyan-500/5 border border-cyan-500/20 rounded-lg p-2.5">
              <b>Por que esse modo é diferente:</b> {mode.why}
            </p>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-1">Padrões extraídos da comunidade</p>
              <ul className="space-y-1">
                {mode.patterns.map((p, i) => (
                  <li key={i} className="text-[11px] text-slate-300 flex gap-1.5"><span className="text-cyan-400">▸</span>{p}</li>
                ))}
              </ul>
            </div>
            {mode.comps.length > 0 ? (
              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Composições de referência</p>
                {mode.comps.map(c => {
                  // Mains (protagonistas) estão sempre disponíveis — só membros entram na checagem de posse
                  const missing = c.members.filter(m => !owned.has(m.id))
                  const hasAll = missing.length === 0
                  return (
                    <div key={c.name} className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <p className="text-xs font-bold text-cyan-300">{c.name}</p>
                        <Badge className={hasAll ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' : 'bg-stone-500/15 text-slate-300 border-stone-600/40'}>
                          {hasAll ? '✓ VOCÊ TEM TUDO' : `faltam ${missing.length} unidade(s) no seu pool`}
                        </Badge>
                        <Badge variant="outline" className="text-[9px] border-stone-600 text-slate-500">{c.confidence}</Badge>
                        <Button size="sm" variant="outline" className="ml-auto h-7 text-[10px] border-cyan-500/40 text-cyan-300"
                          onClick={() => onLoadTeam(c.leaderId, c.members.map(m => m.id))}>
                          Carregar →
                        </Button>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                        <LeaderFace leader={LEADER_BY_ID[c.leaderId]} size={34} />
                        {c.members.map(m => <NinjaFace key={m.id} ninja={NINJA_BY_ID[m.id]} size={34} />)}
                        <span className="text-[11px] text-slate-400">
                          {c.leaderPt}{c.members.length ? ' + ' + c.members.map(m => m.namePt).join(' + ') : ''}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{c.why}</p>
                      <p className="text-[9px] text-slate-600 font-mono mt-1">fonte: {c.src}</p>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-[11px] text-slate-500">Comps específicas deste modo ainda sob coleta da task meta-study — os padrões acima já estão ativos no aprendizado do motor.</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function DominusCard({ rank, r, onLoadTeam }: { rank: number; r: DominusResult; onLoadTeam: Props['onLoadTeam'] }) {
  const leader = LEADER_BY_ID[r.leaderId]
  const [showAll, setShowAll] = useState(false)
  const chains = showAll ? r.chains.slice(0, 4) : r.chains.slice(0, 1)
  const memberOf = (cell: number): MemberFit | undefined => r.plan.find(p => p.cell === cell)

  return (
    <div className="rounded-xl border border-stone-700 bg-stone-800/40 p-4 hover:border-emerald-500/40 transition-colors">
      <div className="flex items-center gap-2 mb-2 flex-wrap">
        <span className="w-7 h-7 rounded-full bg-emerald-500 text-black font-black text-sm flex items-center justify-center">{rank}</span>
        <Badge className="bg-emerald-500/15 text-emerald-300 border-emerald-500/40 font-mono">SCORE {r.score}</Badge>
        {r.simScore > 0 && (
          <Badge className="bg-red-500/15 text-red-300 border-red-500/40 font-mono" title="Nota da batalha simulada (determinística) contra o adversário de referência do modo">⚔️ SIM {r.simScore}</Badge>
        )}
        <Badge className="bg-amber-500/15 text-amber-300 border-amber-500/40 font-mono" title="Poder médio das 4 unidades (raridade × recência × meta × kit)">🔥 PODER {r.powerAvg}</Badge>
        <Badge className="bg-orange-500/15 text-orange-300 border-orange-500/40">Combo {r.metrics.maxChain}</Badge>
        {r.petName && (
          <Badge className="bg-amber-500/15 text-amber-300 border-amber-500/40">🐾 {r.petName}</Badge>
        )}
        {r.reasons.some(x => x.includes('追打次数') || x.includes('五山跳')) && (
          <Badge className="bg-orange-500/15 text-orange-300 border-orange-500/40" title="Amplificador de cadeia: 追打次数+1 / 五山跳 (dano de campo)">⚡ AMPLIFICADOR</Badge>
        )}
        {r.metrics.controlCount > 0 && (
          <Badge className="bg-purple-500/15 text-purple-300 border-purple-500/40">CC {r.metrics.controlCount}</Badge>
        )}
        <Badge variant="outline" className="border-stone-600 text-slate-400 text-[10px]">
          {r.chainCount} aberturas de cadeia
        </Badge>
        <Button size="sm" className="ml-auto bg-emerald-500 hover:bg-emerald-600 text-black font-bold"
          onClick={() => onLoadTeam(r.leaderId, r.memberIds, { mystic: r.cfg.mystic, normal: r.cfg.normal, chase: r.cfg.chase }, r.petName ? petIdByName(r.petName) : null, r.petVariantIdx ?? 0)}>
          Simulador →
        </Button>
      </div>

      {/* Decomposição do score — transparência total da decisão */}
      <div className="flex gap-1.5 flex-wrap mb-2 font-mono text-[10px] text-slate-500 max-w-full">
        <span className="text-red-300/90">⚔️ sim {r.breakdown.sim}</span>
        <span>·</span><span className="text-amber-300/90">🔥 poder {r.breakdown.power}</span>
        <span>·</span><span className="text-orange-300/80">⛓️ cadeia {r.breakdown.combo}</span>
        <span>·</span><span className="text-purple-300/80">🎯 cc {r.breakdown.cc}</span>
        <span>·</span><span className="text-sky-300/80">💚 utilidade {r.breakdown.utility}</span>
        <span>·</span><span>🧭 {r.breakdown.position}</span>
        {r.breakdown.pet > 0 && <><span>·</span><span className="text-amber-300/80">🐾 {r.breakdown.pet}</span></>}
        {r.breakdown.chakra < 0 && <><span>·</span><span>chakra {r.breakdown.chakra}</span></>}
      </div>

      <div className="flex gap-4 flex-wrap">
        {/* Grid OFICIAL 3×3: células 1-3 frente · 4-6 meio · 7-9 fundo (número = slot de ação) */}
        <div>
          <div className="grid grid-cols-3 gap-1 w-fit p-1.5 rounded-lg bg-stone-900/80 border border-stone-700">
            {[7, 4, 1, 8, 5, 2, 9, 6, 3].map(cell => {
              if (cell === r.leaderCell) {
                return (
                  <div key={cell} className="relative w-14 h-14 rounded-md border-2 border-emerald-400/70 overflow-hidden" title={`${leader?.namePt} — Nº${cell} · mov${r.leaderMov} (Main)`}>
                    <img src={leaderAvatarUrl(r.leaderId)} alt={leader?.namePt} className="w-full h-full object-cover" />
                    <span className="absolute bottom-0 inset-x-0 bg-emerald-500/85 text-black text-[8px] font-black text-center leading-3">Nº{cell}·mov{r.leaderMov}</span>
                  </div>
                )
              }
              const m = memberOf(cell)
              const ninja = m ? NINJA_BY_ID[m.id] : null
              if (!ninja) {
                return <div key={cell} className="w-14 h-14 rounded-md border border-dashed border-stone-700/60" />
              }
              return (
                <div key={cell} className="relative w-14 h-14 rounded-md border border-stone-600 overflow-hidden" title={`${ninja.namePt} — Nº${cell} · mov${m!.mov}: ${m!.fitNote}`}>
                  <NinjaFace ninja={ninja} size={56} className="!border-0" />
                  <span className="absolute bottom-0 inset-x-0 bg-black/75 text-emerald-300 text-[7px] font-black text-center leading-3">Nº{cell}·mov{m!.mov}</span>
                </div>
              )
            })}
          </div>
          <p className="text-[9px] text-slate-500 text-center mt-1 font-mono">◀ FUNDO (7-8-9) · INIMIGOS à direita · FRENTE (1-2-3) ▶</p>
          {/* Ordem de ação oficial (número da célula = slot de ação) */}
          <div className="mt-1.5 rounded-lg bg-stone-900/60 border border-stone-700/70 p-1.5">
            <p className="text-[9px] uppercase text-slate-500 font-bold mb-1">⚡ Ordem de ação (mov) — célula 1 age primeiro</p>
            <div className="flex items-center gap-1 flex-wrap">
              {r.order.map(o => (
                <span key={o.mov} className="inline-flex items-center gap-0.5 text-[9px] font-mono">
                  <span className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 rounded px-1 font-black">mov{o.mov}</span>
                  <span className="text-slate-300">{o.name.split(' (')[0]}</span>
                  <span className="text-slate-600">Nº{o.cell}</span>
                  {o.mov < 4 && <span className="text-slate-600">→</span>}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Composição + talentos + cadeias */}
        <div className="flex-1 min-w-[240px]">
          <p className="text-xs text-slate-300 mb-2">
            <b className="text-emerald-300">{leader?.elementIcon} {leader?.namePt}</b>
            <span className="text-slate-500"> + </span>
            {r.memberIds.map(id => {
              const n = NINJA_BY_ID[id]
              if (!n) return null
              const isCarry = r.carries.includes(n.namePt)
              const gradeColor = n.grade === 'SS' ? 'text-amber-300' : n.grade === 'S' ? 'text-orange-300' : n.grade === 'A' ? 'text-slate-400' : 'text-stone-500'
              return (
                <span key={id}>
                  <span className={isCarry ? 'text-amber-300 font-bold' : ''}>{n.elementIcon} {n.namePt}</span>
                  {isCarry && <span title="Carry validado do meta atual (meta_tiers T1 ou solo-carry medido)">⭐</span>}
                  <span className={`font-mono text-[9px] ${gradeColor}`}> [{n.grade}]</span>
                  <span className="text-slate-500">, </span>
                </span>
              )
            })}
          </p>

          {/* TALENTOS DO MAIN — qual slot usar nesta composição */}
          <TalentStrip leaderId={r.leaderId} cfg={r.cfg} />
          {r.bestChain && (
            <div className="rounded-lg bg-stone-900/60 border border-stone-700 p-2 mb-2">
              <p className="text-[10px] uppercase text-slate-500 mb-1">Melhor cadeia ({r.bestChain.length} golpes)</p>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs text-slate-300">
                  {r.bestChain.memberIdx === 0
                    ? leader?.namePt.split(' (')[0]
                    : NINJA_BY_ID[r.memberIds[r.bestChain.memberIdx - 1]]?.namePt.split(' (')[0]}:
                </span>
                <span className="text-xs text-slate-200 italic">{r.bestChain.skillName.replace(/[【】]/g, '')}</span>
                {r.bestChain.steps.map((s, i) => (
                  <span key={i} className="inline-flex items-center gap-1">
                    <span className="text-emerald-400">→</span>
                    <GradeBadge grade={NINJA_BY_ID[r.memberIds[s.memberIdx - 1]]?.grade || 'A'} />
                    <span className="text-xs text-slate-300">{s.chase.name.replace(/[【】]/g, '')}</span>
                    <StateFlow from={s.trigger} to={s.caused} />
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="flex gap-1.5 flex-wrap">
            {r.reasons.map((r2, i) => (
              <Badge key={i} variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-300/90 whitespace-normal h-auto py-0.5 max-w-full">✦ {r2}</Badge>
            ))}
          </div>
          {r.chains.length > 1 && (
            <button onClick={() => setShowAll(v => !v)} className="text-[11px] text-emerald-400 hover:text-emerald-300 mt-2 font-mono">
              {showAll ? '▲ recolher cadeias' : `▼ ver +${r.chains.length - 1} cadeias`}
            </button>
          )}
          {showAll && (
            <div className="mt-2 space-y-1.5">
              {chains.map((c, i) => (
                <div key={i} className="text-[11px] text-slate-400 bg-stone-900/50 rounded p-1.5 border border-stone-800">
                  <b className="text-slate-300">{c.skillName.replace(/[【】]/g, '')}</b> ({c.length} golpes):{' '}
                  {c.steps.map((s, j) => (
                    <span key={j}>
                      {j > 0 && ' → '}
                      <StateFlow from={s.trigger} to={s.caused} />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/** TALENTOS DO MAIN: qual slot de 奥义/普攻/追打 + passivas usar nesta composição. */
function TalentStrip({ leaderId, cfg }: { leaderId: string; cfg: LeaderCfg }) {
  const l = LEADER_BY_ID[leaderId]
  if (!l) return null
  const clean = (s?: string) => (s || '').replace(/[【】]/g, '')
  const slotRow = (icon: string, label: string, list: { name: string; des?: string }[], chosen: number) => (
    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
      <span className="text-[10px] font-bold text-slate-400 w-[92px] shrink-0">{icon} {label}</span>
      <span className="flex gap-0.5 shrink-0">
        {list.map((_, i) => (
          <span key={i} className={`w-[26px] text-center text-[8px] font-mono rounded px-0.5 py-0.5 border ${i === chosen
            ? 'bg-emerald-500 text-black border-emerald-400 font-black'
            : 'border-stone-700 text-slate-600'}`}>
            s{i + 1}
          </span>
        ))}
      </span>
      <span className="text-[10px] text-emerald-300 font-semibold truncate max-w-[240px]" title={clean(list[chosen]?.des)}>
        {clean(list[chosen]?.name) || '—'}
      </span>
    </div>
  )
  return (
    <div className="rounded-lg bg-stone-900/60 border border-amber-500/25 p-2 mb-2 space-y-1">
      <p className="text-[9px] uppercase tracking-wider text-amber-300/80 font-bold">🎛️ Talentos do Main — use exatamente estes slots</p>
      {slotRow('⚔️', 'Mística', l.mystics, cfg.mystic)}
      {slotRow('🗡️', 'Normal', l.normals, cfg.normal)}
      {slotRow('⛓️', 'Chase', l.chases, cfg.chase)}
      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
        <span className="text-[10px] font-bold text-slate-400 w-[92px] shrink-0">📜 Passivas</span>
        <span className="text-[10px] text-emerald-300 font-semibold truncate" title={`${clean(l.passivesA[cfg.passA]?.des)}\n${clean(l.passivesB[cfg.passB]?.des)}`}>
          {clean(l.passivesA[cfg.passA]?.name) || '—'} + {clean(l.passivesB[cfg.passB]?.name) || '—'}
        </span>
      </div>
    </div>
  )
}

/** MELHOR MAIN PARA COMEÇAR: conta nova (lv 20, talento slot 1) — o caminho até liberar a troca de main. */
function StarterPanel({ starter }: { starter: StarterVerdict[] }) {
  if (!starter.length) return null
  const top = starter[0]
  const l = LEADER_BY_ID[top.leaderId]
  if (!l) return null
  return (
    <Card className="bg-stone-900/70 border-lime-500/25">
      <CardContent className="p-4">
        <h3 className="font-black text-lime-300 tracking-widest text-sm mb-1">🌱 MELHOR MAIN PARA COMEÇAR</h3>
        <p className="text-[10px] text-slate-500 mb-3">
          Simulado com conta nova (lv 20, só os primeiros talentos) · cada 5 níveis libera o próximo Main (guia oficial CN) —
          este é o caminho até poder trocar de Main.
        </p>
        <div className="flex items-start gap-3 flex-wrap">
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-2xl">🥇</span>
            <LeaderFace leader={l} size={52} />
            <div>
              <p className="text-sm font-black text-lime-300">{l.elementIcon} {l.namePt.split(' (')[0]}</p>
              <p className="text-[10px] text-slate-500 font-mono">score {top.score} · cadeia {top.maxChain} golpes</p>
            </div>
          </div>
          <div className="flex gap-1.5 flex-wrap min-w-[200px] flex-1">
            {top.notes.map((n, i) => (
              <Badge key={i} variant="outline" className="text-[10px] border-lime-500/40 text-lime-200/90 whitespace-normal h-auto py-0.5">✦ {n}</Badge>
            ))}
          </div>
        </div>
        {top.bestTrioNames.length > 0 && (
          <p className="text-[10px] text-slate-500 mt-2 font-mono">
            melhor trio simulado: {top.bestTrioNames.join(' + ')}
          </p>
        )}
        {starter.length > 1 && (
          <p className="text-[10px] text-slate-500 mt-1 font-mono">
            alternativas: {starter.slice(1, 3).map((s, i) => {
              const alt = LEADER_BY_ID[s.leaderId]
              return `${i + 2}º ${alt?.elementIcon || ''} ${alt?.namePt.split(' (')[0] || '?'} (score ${s.score})`
            }).join(' · ')}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

/** Total de slots de talento desbloqueados (normal+chase+mística). */
function talentCount(a: DominusAccount): number {
  return a.unlocked.normal.filter(Boolean).length +
    a.unlocked.chase.filter(Boolean).length +
    a.unlocked.mystic.filter(Boolean).length
}

/** Resolve o id da invocação pelo nome (badge → Simulador). */
function petIdByName(name: string): string | null {
  return PETS.find(p => p.name === name)?.id ?? null
}
