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
  optimizeDominus, bestMainVerdicts, acquisitionVerdicts, DominusResult, MainVerdict, ROW_DESC, MemberFit, DominusAccount,
  RUN_STATS, EngineProgress, AcquisitionVerdict,
} from '@/lib/dominus'
import { CURATED_FORMATIONS } from '@/lib/nol'
import { rankGap, whyThisComp } from '@/lib/explain'
import { ptSkillName } from '@/lib/skillTranslate'
import { GradeBadge, StateFlow, NinjaFace, LeaderFace } from './ui-bits'
import Doutrina from './doutrina'
import ccJson from '@/data/community_comps.json'
import selftrainJson from '@/data/selftrain.json'

interface Selftrain {
  updatedAtBrt: string; battles: number; buckets: number; failures: number; saturation: number
  translation: { desResidualPct: number }
  champions: { scenario: string; mode: string; leader: string; team: string[]; simScore: number; rounds: number; saturated: boolean }[]
}
const SELFTRAIN = selftrainJson as unknown as Selftrain

// COMPS DA COMUNIDADE (set/2026 — ferus9908/tiojeffreybr/Mizutmoon):
// 3 masmorras × 3 tiers, verificadas em vídeo e MEDIDAS pelo engine na conta do usuário.
interface CCMember { id: string | null; pt: string; note?: string }
interface CCTier { label: string; mainId: string | null; mainPt: string | null; members: CCMember[]; summon: string; why: string; src: string }
interface CCDungeon { id: string; icon: string; pt: string; scenarioHint: string; goal: string; mechanic: string; tiers: CCTier[]; extra?: string }
const CC_DUNGEONS = ccJson as unknown as { updatedAt: string; sourceLabel: string; note: string; dungeons: CCDungeon[] }
const CC_DUNGEON_LIST = CC_DUNGEONS.dungeons
const CC_BY_SCENARIO = new Map<string, CCDungeon>(CC_DUNGEON_LIST.map(d => [d.scenarioHint, d]))

// Adversário de referência de cada aba (a "régua") — cada cenário simula um
// oponente DIFERENTE, então a nota de abas distintas NÃO comparam entre si.
// Fonte: src/lib/scenarios.ts (buildWave/buildMirror/buildBoss/...).
const ENEMY_OF: Record<string, string> = {
  arena: 'Espelho do Meta · iniciativa ida e volta',
  beginner: 'Espelho do Meta · pool B/A (arena de iniciante)',
  farm: 'Onda fraca ×0.75 · sem controle',
  exam: 'Chefe HP×4 · imune a controle',
  survival: 'Esquadrão de desgaste (DoT)',
  fukuru: 'Gato do Dinheiro · imune a controle',
  abWolves: 'Matilha de 6 lobos',
  phantom: 'Ondas de elite · interrupt real',
  kyuubi1: 'Nove-Caudas F1 · chase +500%',
  kyuubi2: 'Nove-Caudas F2 · imune a chase',
  kyuubi3: 'Nove-Caudas F3 · mística +1000%',
  guildboss: 'Chefe da org · HP×25 compartilhado',
}
interface CCRun { dungeonId: string; tierIdx: number; tier: CCTier; result: DominusResult | null; missing: { pt: string; reason: string }[]; locked: string[] }

interface Props {
  ownedIds: string[]
  account: DominusAccount
  setAccount: (a: DominusAccount | ((prev: DominusAccount) => DominusAccount)) => void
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
  stats: EngineStats
  ms: number
  cc?: CCRun[]
  acq?: AcquisitionVerdict[]
}

// Cache em nível de módulo: voltar p/ cenário/aba já calculada = instantâneo
const ENGINE_CACHE = new Map<string, EngineData>()
const cacheKey = (owned: string[], scenarioId: string, account: DominusAccount, leaderFilter: string, limit: number) =>
  `${scenarioId}|${leaderFilter}|${limit}|${account.mainLevel}|${account.petId}|${account.petVariant}|${(account.ownedPets || []).slice().sort().join('.')}|${account.farmInfinite ? 'inf' : 'niv'}|${JSON.stringify(account.unlocked)}|${owned.slice().sort().join(',')}`

// grupos de cenários — a UI AGRUPA para não virar parede de cartões;
// o engine continua com os 11 cenários completos (rigor por modo intacto).
// MODELO REAL (comunidade BR): só existem 3 masmorras de farm — Gato paga
// RYOS, Lobo paga COMIDA, Ninjas (Phantom) paga FRAGMENTOS — todas com
// NÍVEIS (5 turnos; derrotou, acabou) → MODO INFINITO (10 turnos; o boss
// VOLTA ao ser derrotado) → RANKING SEMANAL paga CUPONS no reset de segunda.
const SC_GROUPS: { label: string; cadence: string; ids: ScenarioId[] }[] = [
  { label: 'MASMORRAS DE FARM', cadence: '🐱 ryos · 🐺 comida · 🧩 fragmentos — NÍVEIS 5 turnos · ♾️ Infinito 10 turnos (o boss VOLTA) · ranking semanal → cupons', ids: ['fukuru', 'abWolves', 'phantom'] },
  { label: 'ORGANIZAÇÃO', cadence: '🏰 chefe semanal da guilda — HP compartilhado, dano acumulado decide a recompensa', ids: ['guildboss'] },
  { label: 'Evento', cadence: 'só quando a janela abre', ids: ['kyuubi1', 'kyuubi2', 'kyuubi3'] },
  { label: 'PvP & progressão', cadence: 'sempre', ids: ['arena', 'exam', 'farm', 'survival', 'beginner'] },
]

/** O que importa HOJE: prioridade determinística por dia da semana + nível da conta.
 *  Roda no cliente (useEffect) — sem risco de mismatch de hidratação. */
function todayFocus(mainLevel: number): { ids: ScenarioId[]; note: string } {
  // Os 3 de farm, SEMPRE: Gato (ryos) · Lobo (comida) · Ninjas (fragmentos)
  const ids: ScenarioId[] = ['fukuru', 'abWolves', 'phantom']
  const parts: string[] = []
  if (mainLevel < 25) {
    ids.unshift('beginner')
    parts.push('conta nova → comece por 🌱 Conta Nova')
  }
  const weekday = new Date().getDay() // 0 dom · 1 seg … 6 sáb
  if (weekday === 1) parts.push('segunda = ranking semanal zerou — pontue desde o dia 1: os 3 de farm pagam CUPONS no reset')
  else if (weekday === 0) parts.push('domingo: fecha o ranking semanal antes do reset')
  parts.push('NÍVEIS = 5 turnos (derrotou o chefe, acabou) · ♾️ MODO INFINITO = 10 turnos (o boss volta — marque o MÁXIMO) · 🦊 Nove-Caudas 2×/dia')
  return { ids, note: parts.join(' · ') }
}

const SCENARIO_KEY = 'nol-scenario-v1'
const VALID_SCENARIOS = new Set<string>(SCN.map(s => s.id))

export default function Dominus({ ownedIds, account, setAccount, onLoadTeam, goToRoster }: Props) {
  const [scenario, setScenario] = useState<ScenarioId>('arena')
  const [leaderFilter, setLeaderFilter] = useState<string>('auto')
  const [progress, setProgress] = useState<EngineProgress | null>(null)
  const [data, setData] = useState<EngineData | null>(null)
  const [err, setErr] = useState('')
  const [today, setToday] = useState<{ ids: ScenarioId[]; note: string } | null>(null)
  const autoSetRef = useRef<ScenarioId | null>(null)
  const uiHydratedRef = useRef(false) // só persiste DEPOIS de restaurar o progresso

  // ♾️ MODO DAS MASMORRAS — TOGGLE 100% MANUAL (sem automático por nível):
  // LIGADO = Infinito (10 turnos, o boss volta) · DESLIGADO = Níveis (5 turnos).
  // O engine lê isso por busca (scenarios.setFarmInfinite) e otimiza o modo exato.
  const farmInfOn = account.farmInfinite === true
  const cycleFarmInf = () => setAccount(a => ({ ...a, farmInfinite: a.farmInfinite !== true }))

  const sc = SCENARIOS.find(s => s.id === scenario)!

  // 💾 PROGRESSO: o site LEMBRA o cenário onde você parou (só atualiza quando
  // VOCÊ muda — nada de preencher de novo a cada visita).
  useEffect(() => {
    if (uiHydratedRef.current) {
      try { localStorage.setItem(SCENARIO_KEY, scenario) } catch { /* ignore */ }
    }
  }, [scenario])

  // 🎯 O que importa HOJE: prioridade por dia da semana + nível da conta.
  // Se o usuário já usou o site, o cenário SALVO vence a prioridade do dia.
  useEffect(() => {
    const t = setTimeout(() => {
      const f = todayFocus(account.mainLevel)
      setToday(f)
      let restored: ScenarioId | null = null
      try {
        const saved = localStorage.getItem(SCENARIO_KEY)
        if (saved && VALID_SCENARIOS.has(saved)) restored = saved as ScenarioId
      } catch { /* ignore */ }
      const initial = restored || f.ids[0]
      setScenario(cur => {
        if (autoSetRef.current === null || cur === autoSetRef.current) {
          autoSetRef.current = initial
          return initial
        }
        return cur
      })
      uiHydratedRef.current = true
    }, 0)
    return () => clearTimeout(t)
  }, [account.mainLevel])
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
          if (!alive()) return
          // ⚔️ VS COMUNIDADE: mede o núcleo de cada tier da comunidade NA CONTA
          // (core travado + lacunas do pool) — mesma simulação determinística.
          const ccD = CC_BY_SCENARIO.get(scenario)
          let ccRuns: CCRun[] | undefined
          if (ccD) {
            ccRuns = []
            for (let ti = 0; ti < ccD.tiers.length; ti++) {
              const tier = ccD.tiers[ti]
              const locked = [...new Set(tier.members.filter(m => m.id && ownedIds.includes(m.id)).map(m => m.id!))]
              const missing = tier.members
                .filter(m => !m.id || !ownedIds.includes(m.id))
                .map(m => ({ pt: m.pt, reason: !m.id
                  ? 'sem kit no banco — o ninja não existe no servidor-base (CN) que alimenta o engine; a lacuna é preenchida com o melhor do seu pool'
                  : 'não está no seu pool — marque no card A MINHA CONTA para o engine medir com ele' }))
              if (locked.length === 0) {
                ccRuns.push({ dungeonId: ccD.id, tierIdx: ti, tier, result: null, missing, locked })
                continue
              }
              if (alive()) setProgress({ stage: 4, label: `⚔️ medindo a comp da comunidade — ${tier.label}`, pct: 96 + ti * 0.8, triosTested: RUN_STATS.triosTested, simsRun: RUN_STATS.simsRun, ms: stats.msElapsed })
              const cRes = await optimizeDominus(ownedIds, sc, 2, 'auto', account, undefined, { coreIds: locked, leaderId: tier.mainId || undefined })
              if (!alive()) return
              ccRuns.push({ dungeonId: ccD.id, tierIdx: ti, tier, result: cRes[0] || null, missing, locked })
            }
          }
          const ed: EngineData = { results, verdicts, stats, ms: stats.msElapsed, cc: ccRuns }
          // 🎯 PRÓXIMAS AQUISIÇÕES (v7.14 — início de conta): qual S/SS contratar
          // primeiro com o farm — ganho real medido na simulação, por conta.
          if (alive()) {
            try {
              ed.acq = await acquisitionVerdicts(ownedIds, sc, account, results)
            } catch { ed.acq = [] }
          }
          if (!alive()) return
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

  // 🎯 Atalho da Intel: pular direto para o cenário do modo (evento 'dominus:scenario')
  useEffect(() => {
    const h = (e: Event) => {
      const id = (e as CustomEvent<string>).detail
      if (!id) return
      autoSetRef.current = id as ScenarioId
      setScenario(id as ScenarioId)
    }
    window.addEventListener('dominus:scenario', h)
    return () => window.removeEventListener('dominus:scenario', h)
  }, [])

  const results = (data?.results || []).slice(0, 8)
  const verdicts = leaderFilter === 'auto' ? (data?.verdicts || []) : []
  const ccDungeon = CC_BY_SCENARIO.get(scenario) || null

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
                {account.petId === 'auto'
                  ? (account.ownedPets?.length ? ` invocação AUTO (${account.ownedPets.length} SUAS)` : ' invocações: AUTO · banco 12 × variantes')
                  : account.petId === 'none' ? ' sem invocação' : ' invocação fixa'} ·
                TODAS as triplas × posições 3×3 × 5 mains × talentos, tudo simulado
              </p>
            </div>
            <Button size="sm" variant="outline" className="ml-auto border-amber-500/40 text-amber-300 text-[11px]" onClick={goToRoster}>
              🎯 ajustar Main/invocação
            </Button>
          </div>
          {/* 🎯 O QUE IMPORTA HOJE — a ferramenta decide a prioridade do dia */}
          {today && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 mb-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-black text-emerald-300 uppercase tracking-wider">🎯 O que importa hoje:</span>
                {today.ids.map(id => {
                  const s = SCN.find(x => x.id === id)
                  if (!s) return null
                  return (
                    <button key={id} onClick={() => setScenario(id)}
                      className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${scenario === id ? 'border-emerald-400 text-emerald-300 bg-emerald-500/10' : 'border-stone-700 text-slate-300 hover:border-emerald-500/50'}`}>
                      {s.icon} {s.name}
                    </button>
                  )
                })}
              </div>
              <p className="text-[10px] text-slate-500 mt-1">{today.note}</p>
            </div>
          )}
          {/* cenários agrupados: pills compactas + detalhe SÓ do selecionado */}
          <div className="space-y-2">
            {SC_GROUPS.map(g => (
              <div key={g.label}>
                <div className="flex items-baseline gap-2 mb-1 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">{g.label}</span>
                  <span className="text-[10px] text-slate-600">{g.cadence}</span>
                  {g.label === 'MASMORRAS DE FARM' && (
                    <button
                      onClick={cycleFarmInf}
                      title="TOGGLE MANUAL (sem automático): NÍVEIS = 5 turnos — derrotou o chefe, acabou. MODO INFINITO = 10 turnos — o chefe VOLTA ao ser derrotado, pontue o MÁXIMO (no jogo libera por volta do nível de conta 6). O engine otimiza EXATAMENTE o modo escolhido."
                      className={`ml-auto px-2 py-0.5 rounded-md border text-[10px] font-bold transition-colors ${farmInfOn
                        ? 'border-cyan-400 bg-cyan-500/10 text-cyan-300'
                        : 'border-amber-500/60 bg-amber-500/10 text-amber-300'}`}>
                      {farmInfOn ? '♾️ MODO INFINITO: LIGADO · 10 turnos' : '📙 MODO NÍVEIS: 5 turnos · Infinito OFF'}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {g.ids.map(id => {
                    const s = SCN.find(x => x.id === id)
                    if (!s) return null
                    const on = scenario === id
                    return (
                      <button key={id} onClick={() => setScenario(id)}
                        className={`px-2.5 py-1 rounded-md border text-[11px] transition-colors ${on
                          ? 'border-emerald-400 bg-emerald-500/10 text-emerald-300 font-bold shadow shadow-emerald-500/10'
                          : 'border-stone-700 bg-stone-800/50 text-slate-300 hover:border-stone-500'}`}>
                        {s.icon} {s.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
          {/* detalhe do cenário selecionado */}
          <div className="mt-2.5 rounded-lg border border-stone-700 bg-stone-800/40 p-3">
            <p className="text-[11px] text-slate-300 leading-relaxed"><b className="text-slate-100">{sc.icon} {sc.name}</b> — {sc.desc}</p>
            <ul className="mt-1.5 space-y-0.5">
              {sc.tips.slice(0, 2).map((t, i) => (
                <li key={i} className="text-[10px] text-slate-500 leading-snug">▸ {t}</li>
              ))}
            </ul>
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
          {ENEMY_OF[scenario] && (
            <p className="text-[10px] font-mono text-slate-400 mb-3">
              vs {ENEMY_OF[scenario]} · régua própria desta aba — notas NÃO comparam entre abas
            </p>
          )}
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
              {progress ? '🧩 montando o quebra-cabeça…' : 'Nenhuma sinergia de chase encontrada no pool para este filtro. Tente outro Main ou marque mais ninjas.'}
            </p>
          ) : (
            <div className="space-y-3">
              {results.map((r, i) => (
                <DominusCard key={i} rank={i + 1} r={r} above={i > 0 ? results[i - 1] : undefined} scId={scenario} onLoadTeam={onLoadTeam} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 🎯 PRÓXIMAS AQUISIÇÕES — o farm de hoje paga a próxima vaga do time */}
      {data?.acq && data.acq.length > 0 && (
        <Card className="bg-stone-900/70 border-cyan-500/30">
          <CardContent className="p-4">
            <h3 className="font-black text-cyan-300 tracking-widest text-sm mb-1">🎯 PRÓXIMAS AQUISIÇÕES — {sc.name.toUpperCase()}</h3>
            <p className="text-[11px] text-slate-400 mb-3">
              Farme as masmorras com as comps acima → cupons/fragmentos → contrate NESTA ORDEM. Cada alvo foi encaixado
              nas suas melhores comps e medido na MESMA simulação: o ganho é real para a SUA conta, não é hype de banner.
              Personagem-base que você já possui não entra (o jogo proíbe 2× o mesmo personagem) — é a ponte do pool limitado
              para os primeiros S e direto nos SS.
            </p>
            <div className="grid md:grid-cols-2 gap-2">
              {data.acq.map((a, i) => {
                const n = NINJA_BY_ID[a.id]
                if (!n) return null
                return (
                  <div key={a.id} className="rounded-lg border border-stone-700 bg-stone-800/40 p-2.5 flex items-center gap-2">
                    <span className={`w-6 h-6 rounded-full font-black text-xs flex items-center justify-center shrink-0 ${i === 0 ? 'bg-cyan-400 text-black' : 'bg-stone-700 text-slate-300'}`}>{i + 1}</span>
                    <NinjaFace ninja={n} size={34} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-slate-100 truncate">{a.name.split(' (')[0]}</p>
                      <p className="text-[10px] text-slate-500 truncate">encaixe medido: {a.via.join(' + ')}{a.amplifier ? ' · ⚡ amplificador' : ''}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-[11px] font-mono font-black ${a.saturated ? 'text-amber-300' : 'text-cyan-300'}`}
                        title={a.saturated
                          ? 'nota já no TETO 200 — ganho medido pela curva crua (dano/score real, que continua pagando ranking no jogo)'
                          : 'ganho na nota da simulação determinística'}>
                        +{a.gain.toFixed(1)}{a.saturated ? ' ⤴' : ''}
                      </p>
                      <p className="text-[10px] font-mono text-slate-500">{a.baseScore.toFixed(1)} → {a.bestScore.toFixed(1)}</p>
                    </div>
                    <GradeBadge grade={a.grade} />
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ⚔️ VS COMUNIDADE — as comps verificadas em vídeo, medidas na SUA conta */}
      {ccDungeon && data?.cc && data.cc.length > 0 && (
        <CommunityCompare dungeon={ccDungeon} runs={data.cc} dominusBest={results[0] || null} sourceLabel={CC_DUNGEONS.sourceLabel} updatedAt={CC_DUNGEONS.updatedAt} />
      )}

      <TrustPanel />

      {/* 🤖 TREINO AUTOMÁTICO — o ciclo de 30 min mede campeões reais por bucket */}
      <details className="rounded-xl border border-cyan-500/25 bg-stone-900/60">
        <summary className="cursor-pointer select-none px-4 py-3 text-sm font-black text-cyan-300 tracking-widest">
          🤖 TREINO AUTOMÁTICO — {SELFTRAIN.battles.toLocaleString('pt-BR')} batalhas · {SELFTRAIN.buckets} campeões medidos
        </summary>
        <div className="px-4 pb-4 space-y-2">
          <p className="text-[11px] text-slate-400 leading-relaxed">
            O ciclo inteligente (3 tasks em sequência, a cada 30 min) varre <b className="text-cyan-300">12 cenários × níveis × modos × pools</b> —
            {' '}{SELFTRAIN.buckets} combinações simuladas — e grava o campeão real de cada bucket. Cada comp acima já passou pela matriz:
            SEM CLONE, turnos 5/10 e determinismo verificados em TODAS ({SELFTRAIN.failures === 0 ? '✅ 0 falhas' : `⚠️ ${SELFTRAIN.failures} falhas`}).
            Tradução das descrições: <b className="text-cyan-300">{(100 - SELFTRAIN.translation.desResidualPct).toFixed(1)}% PT-BR</b> ·
            buckets com nota no teto: {SELFTRAIN.saturation} (ganho medido pela curva crua).
          </p>
          <div className="grid md:grid-cols-2 gap-1.5">
            {SELFTRAIN.champions?.map((c, i) => (
              <div key={i} className="rounded-lg border border-stone-700 bg-stone-800/40 px-2.5 py-1.5 flex items-center gap-2">
                <span className="text-[10px] font-mono font-black text-cyan-300 w-8">{c.simScore.toFixed(1)}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold text-slate-200 truncate">
                    {c.scenario === 'fukuru' ? '🐱' : c.scenario === 'abWolves' ? '🐺' : c.scenario === 'phantom' ? '🧩' : c.scenario === 'guildboss' ? '🏰' : '⚡'} {c.team.join(' + ')}
                  </p>
                  <p className="text-[10px] text-slate-500">{c.mode === 'infinito' ? '♾️ Infinito · 10 turnos' : '📙 Níveis · 5 turnos'} · {c.rounds} rodadas{c.saturated ? ' · no teto' : ''}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-slate-600 font-mono">última varredura: {SELFTRAIN.updatedAtBrt} · determinística: mesma conta → mesmo campeão, sempre</p>
        </div>
      </details>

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
            Regra OFICIAL do posicionamento: 1-2-3 = frente · 4-5-6 = meio · 7-8-9 = fundo — o NÚMERO da célula é o slot de ação da rodada (mov1 age primeiro). Tanque no Nº2, abridor de Interrupção no Nº1, cura no Nº9. Chakra: 20 inicial + 20/rodada (teto 100); Mains com passiva de chakra estendem os jutsus místicos.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

/** ⚔️ VS COMUNIDADE — comp verificada em vídeo vs melhor do DOMINUS para a SUA conta. */
function CommunityCompare({ dungeon, runs, dominusBest, sourceLabel, updatedAt }: {
  dungeon: CCDungeon
  runs: CCRun[]
  dominusBest: DominusResult | null
  sourceLabel: string
  updatedAt: string
}) {
  const domScore = dominusBest?.simScore ?? 0
  const bestRun = runs.reduce<CCRun | null>((b, r) => ((r.result?.simScore ?? -1) > (b?.result?.simScore ?? -1) ? r : b), null)
  const ccBest = bestRun?.result?.simScore ?? 0
  const max = Math.max(domScore, ccBest, 1)
  const domWins = domScore >= ccBest
  const fmt = (v: number) => v >= 1000 ? Math.round(v).toLocaleString('pt-BR') : v.toFixed(1)
  return (
    <Card className="bg-stone-900/70 border-amber-500/30">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <h3 className="font-black text-amber-300 tracking-widest text-sm">⚔️ VS COMUNIDADE — {dungeon.icon} {dungeon.pt.toUpperCase()}</h3>
          <Badge variant="outline" className="text-[10px] border-stone-600 text-slate-400">verificado em vídeo · {updatedAt}</Badge>
        </div>
        <p className="text-[11px] text-slate-400 mb-1"><b className="text-slate-200">Como o modo funciona:</b> {dungeon.mechanic} · <b className="text-slate-200">Prêmio:</b> {dungeon.goal}</p>
        <p className="text-[11px] text-slate-500 mb-3">
          O núcleo de cada comp da comunidade entra TRAVADO no engine (posições × invocações × talentos refinados igual)
          e as lacunas são completadas pelo SEU pool — depois tudo é comparado com a Nº1 da busca exaustiva na MESMA simulação determinística.
        </p>
        <div className="space-y-2">
          {runs.map(r => {
            const s = r.result?.simScore ?? 0
            const pct = r.result ? Math.max(4, (s / max) * 100) : 0
            const beats = dominusBest && r.result && s > domScore
            return (
              <div key={r.tierIdx} className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className={`text-[10px] font-black border ${beats ? 'bg-amber-500/15 text-amber-300 border-amber-500/40' : 'bg-stone-700/40 text-slate-200 border-stone-600'}`}>{r.tier.label}</Badge>
                  {r.tier.mainPt && <span className="text-[10px] text-slate-400 font-bold">Main: {r.tier.mainPt}</span>}
                  <span className="text-[10px] text-slate-500">Invocação: {r.tier.summon}</span>
                  {r.result && <span className="ml-auto text-[11px] font-mono font-black text-amber-200">⚔️ {fmt(s)}</span>}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap mt-2">
                  {r.tier.members.map((m, i) => {
                    const n = m.id ? NINJA_BY_ID[m.id] : null
                    const owned = !!m.id && r.locked.includes(m.id!)
                    if (n && owned) {
                      return (
                        <span key={i} title={m.note || n.namePt} className="flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/5 pl-0.5 pr-2 py-0.5">
                          <NinjaFace ninja={n} size={26} />
                          <span className="text-[10px] font-bold text-emerald-200">✔ {n.namePt.split(' (')[0]}</span>
                        </span>
                      )
                    }
                    const gapTip = m.id
                      ? 'não está no seu pool — marque no card A MINHA CONTA para o engine medir com ele'
                      : 'sem kit no banco: o ninja NÃO existe no servidor-base (CN) que alimenta o engine — sem id, stats ou chases para simular · a vaga dele recebe o melhor substituto do SEU pool'
                    return (
                      <span key={i} title={m.note || gapTip} className="rounded-md border border-red-500/40 bg-red-500/5 px-2 py-1 text-[10px] font-bold text-red-300">
                        ✖ {m.pt}<span className="font-normal text-red-300/70"> ({m.id ? 'não tem' : 'sem dados'})</span>
                      </span>
                    )
                  })}
                </div>
                {r.result ? (
                  <div className="mt-2">
                    <div className="h-1.5 bg-stone-800 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${beats ? 'bg-gradient-to-r from-amber-500 to-yellow-300' : 'bg-gradient-to-r from-stone-600 to-stone-500'}`} style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">núcleo travado: {r.locked.length}/{r.tier.members.length} · lacunas completadas pelo seu pool{r.tier.members.some(m => !m.id) ? ' · chip vermelho = ninja sem dados no servidor-base (a vaga dele recebe o melhor substituto)' : ''}</p>
                  </div>
                ) : (
                  <p className="text-[10px] text-red-300/80 mt-2">nenhum membro do núcleo está na sua conta — a comp não pode ser medida ainda</p>
                )}
                <p className="text-[11px] text-slate-300 mt-2 leading-relaxed">{r.tier.why}</p>
                <p className="text-[10px] text-slate-600 font-mono mt-1">📍 {r.tier.src}</p>
              </div>
            )
          })}
        </div>
        {dominusBest && bestRun?.result && (
          <p className={`text-[11px] font-bold rounded-lg border p-2.5 mt-3 ${domWins ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-200' : 'border-amber-500/30 bg-amber-500/5 text-amber-200'}`}>
            {domWins
              ? `⚡ Veredito para a SUA conta: a busca exaustiva do DOMINUS empata ou supera a comunidade — Nº1 ${fmt(domScore)} vs melhor comp da comunidade (${bestRun.tier.label}) ${fmt(ccBest)} (${domScore > ccBest ? '+' : ''}${fmt(domScore - ccBest)} pts).`
              : `👥 Veredito para a SUA conta: a comp da comunidade segue à frente — (${bestRun.tier.label}) ${fmt(ccBest)} vs Nº1 do DOMINUS ${fmt(domScore)} (${fmt(ccBest - domScore)} pts a favor). Vale montar a da comunidade até você completar as lacunas.`}
          </p>
        )}
        {!dominusBest && (
          <p className="text-[11px] text-slate-400 rounded-lg border border-stone-700 p-2.5 mt-3">
            Sem Nº1 do DOMINUS para comparar neste filtro — escolha outro Main ou amplie o pool.
          </p>
        )}
        {dungeon.extra && <p className="text-[11px] text-slate-300 rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-2.5 mt-2">📌 {dungeon.extra}</p>}
        <p className="text-[10px] text-slate-600 font-mono mt-2">Fonte: {sourceLabel} · nomes/mecânicas conforme os vídeos — calibração fina com prints do servidor continua aberta</p>
      </CardContent>
    </Card>
  )
}

/** 🛡️ COMO A SIMULAÇÃO FUNCIONA — o que é GARANTIDO, o que ENTRA e o que fica FORA por honestidade. */
function TrustPanel() {
  return (
    <details className="rounded-xl border border-cyan-500/25 bg-stone-900/60">
      <summary className="cursor-pointer select-none px-4 py-3 text-sm font-black text-cyan-300 tracking-widest">
        🛡️ COMO A SIMULAÇÃO FUNCIONA — O QUE É GARANTIDO E O QUE FICA FORA
      </summary>
      <div className="px-4 pb-4 space-y-2 text-[11px] leading-relaxed">
        <p className="text-slate-300">
          <b className="text-emerald-300">✅ O que é GARANTIDO:</b> a busca testou TODAS as triplas do seu pool × todos os mains ×
          todas as posições do grid oficial × todos os talentos desbloqueados × invocações × pares de passivas — e cada finalista
          passou por batalha SIMULADA determinística (zero RNG) com os dados oficiais do jogo. Mesma conta → mesmo ranking, SEMPRE
          (até EMPATE tem desempate por regra explícita: sim → cadeia → aberturas → poder → trio).
        </p>
        <p className="text-slate-300">
          <b className="text-sky-300">📥 O que ENTRA na conta (só dado REAL do seu lado):</b> kits oficiais das 346 cartas (custo de
          chakra, cooldown, entrada, efeitos, estados de movimento), economia de chakra (20 + 20/rodada, teto 100), ordem oficial
          das células 1-9, autômato de perseguições com orçamento dinâmico (+chase), ritmo de Interrupção, auras do esquadrão,
          DoT/cura/crescimento, evolução por nível do Main — e a pergunta que o ranking responde: <b>dadas TODAS as regras de cada
          modo, qual comp produz a MELHOR SAÍDA?</b> A nota só mede o que o SEU time produz: dano causado, abates, CC aplicado,
          cura aplicada, combos, gatilhos. O que o inimigo faria na batalha <u>não existe nos nossos dados</u> — então não é
          exibido nem pontuado (v7.16: % de sobrevivência e &quot;margem&quot; saíram do site).
        </p>
        <p className="text-slate-300">
          <b className="text-amber-300">⚠️ O que fica FORA por honestidade:</b> ① kit/dano/IA do inimigo real — o adversário da
          simulação é uma RÉGUA NEUTRA (mesma régua para todas as comps), não uma previsão da luta real; ② RNG do jogo (acerto/
          crítico) — o simulador usa a expectativa matemática exata; ③ nível/equipamento do inimigo variável. Efeito prático:
          comps separadas por 1–3 pontos são equivalentes NA PRÁTICA — a SELEÇÃO do top não muda, a ordem dentro dela pode oscilar.
        </p>
        <p className="text-slate-300">
          <b className="text-amber-300">🐾 Invocações — regra v7.17 (dado oficial confirmado):</b> a mecânica de BATALHA das 12 do
          banco está COMPLETA e vem da fonte oficial do jogo (estados 30000053-56 do combo.js + modelo de 3 variantes por treino).
          Então o AUTO testa as 12 × variantes e anexa a que estende a sua cadeia (🐾 no ranking). Se você marcar as SUAS em Minha
          Conta, elas têm prioridade; ✗ Sem invocação desliga tudo. Falta no banco (não afeta a simulação): FOTOS e nomes
          estrela-a-estrela — mande prints para completar a apresentação.
        </p>
        <p className="text-slate-300">
          <b className="text-red-300">⚔️ Como o % de dano é medido — por que a NOTA vale sem conhecer sua força:</b> a batalha roda
          contra uma RÉGUA DE REFERÊNCIA com vida fixa e conhecida — o número exibido é a FRAÇÃO da régua que a sua comp destruiu.
          Sua força real de conta (nível, estrelas, equipamento) multiplica o dano de TODAS as comps NA MESMA PROPORÇÃO — e uma
          multiplicação igual não muda a ordem: quem destrói mais da régua no simulador continua destruindo mais na partida.
          A escolha ideal é INVARIÁVEL à sua força; o que muda com ela é só o tamanho absoluto do número. Por isso o site otimiza
          a ORDENAÇÃO (matematicamente exata) e nunca promete valor absoluto de partida.
        </p>
        <p className="text-slate-300">
          <b className="text-emerald-300">📌 Regras de uso:</b> ① use EXATAMENTE os talentos e células indicados (o mov1 abre a cadeia);
          ② trocou 1 ninja ou subiu de nível → recalcule (o cache re-roda sozinho); ③ a comp é a melhor PARA SUA CONTA (pool + nível +
          talentos), não um meta global de servidor; ④ prefira a Nº1–Nº3 pela margem — as demais são sidegrades por estilo.
        </p>
      </div>
    </details>
  )
}

function DominusCard({ rank, r, above, scId, onLoadTeam }: { rank: number; r: DominusResult; above?: DominusResult; scId: string; onLoadTeam: Props['onLoadTeam'] }) {
  const leader = LEADER_BY_ID[r.leaderId]
  const [showAll, setShowAll] = useState(false)
  const chains = showAll ? r.chains.slice(0, 4) : r.chains.slice(0, 1)
  const memberOf = (cell: number): MemberFit | undefined => r.plan.find(p => p.cell === cell)
  const why = whyThisComp(r, scId)
  const gap = above ? rankGap(r, above, rank - 1) : null

  return (
    <div className="rounded-xl border border-stone-700 bg-stone-800/40 p-4 hover:border-emerald-500/40 transition-colors">
      <div className="flex items-center gap-2 mb-2 flex-wrap">
        <span className="w-7 h-7 rounded-full bg-emerald-500 text-black font-black text-sm flex items-center justify-center">{rank}</span>
        <Badge className="bg-emerald-500/15 text-emerald-300 border-emerald-500/40 font-mono">SCORE {r.score}</Badge>
        {r.simScore > 0 && (
          <Badge className="bg-red-500/15 text-red-300 border-red-500/40 font-mono" title="Nota da batalha simulada (determinística) contra o adversário de referência do modo">⚔️ SIM {r.simScore}</Badge>
        )}
        <Badge className="bg-amber-500/15 text-amber-300 border-amber-500/40 font-mono" title="Poder médio das 4 unidades (raridade × recência × meta × kit)">🔥 PODER {r.powerAvg}</Badge>
        <Badge className="bg-amber-500/15 text-amber-300 border-amber-500/40">Combo {r.metrics.maxChain}</Badge>
        {r.petName && (
          <Badge className="bg-amber-500/15 text-amber-300 border-amber-500/40">🐾 {r.petName}</Badge>
        )}
        {r.reasons.some(x => x.includes('chase') || x.includes('Salto dos Cinco Montes')) && (
          <Badge className="bg-amber-500/15 text-amber-300 border-amber-500/40" title="Amplificador de cadeia: +1 chase para o time / dano de campo (Salto dos Cinco Montes)">⚡ AMPLIFICADOR</Badge>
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
        <span>·</span><span className="text-amber-300/80">⛓️ cadeia {r.breakdown.combo}</span>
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
                    <span className="absolute bottom-0 inset-x-0 bg-emerald-500/85 text-black text-[10px] font-black text-center leading-3">Nº{cell}·mov{r.leaderMov}</span>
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
                  <span className="absolute bottom-0 inset-x-0 bg-black/75 text-emerald-300 text-[10px] font-black text-center leading-3">Nº{cell}·mov{m!.mov}</span>
                </div>
              )
            })}
          </div>
          <p className="text-[10px] text-slate-500 text-center mt-1 font-mono">◀ FUNDO (7-8-9) · INIMIGOS à direita · FRENTE (1-2-3) ▶</p>
          {/* Ordem de ação oficial (número da célula = slot de ação) */}
          <div className="mt-1.5 rounded-lg bg-stone-900/60 border border-stone-700/70 p-1.5">
            <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">⚡ Ordem de ação (mov) — célula 1 age primeiro</p>
            <div className="flex items-center gap-1 flex-wrap">
              {r.order.map(o => (
                <span key={o.mov} className="inline-flex items-center gap-0.5 text-[10px] font-mono">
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
              const gradeColor = n.grade === 'SS' ? 'text-amber-300' : n.grade === 'S' ? 'text-amber-300' : n.grade === 'A' ? 'text-slate-400' : 'text-stone-500'
              return (
                <span key={id}>
                  <span className={isCarry ? 'text-amber-300 font-bold' : ''}>{n.elementIcon} {n.namePt}</span>
                  {isCarry && <span title="Carry validado do meta atual (meta_tiers T1 ou solo-carry medido)">⭐</span>}
                  <span className={`font-mono text-[10px] ${gradeColor}`}> [{n.grade}]</span>
                  <span className="text-slate-500">, </span>
                </span>
              )
            })}
          </p>

          {/* TALENTOS DO MAIN — qual slot usar nesta composição */}
          <TalentStrip leaderId={r.leaderId} cfg={r.cfg} />
          {r.bestChain && (
            <div className="rounded-lg bg-stone-900/60 border border-stone-700 p-2 mb-2">
              <p className="text-[10px] uppercase text-slate-500 mb-1">
                Melhor cadeia ({r.bestChain.length} golpes)
                {typeof r.chainMin === 'number' && r.chainMin > 0 && r.chainMin < r.bestChain.length && (
                  <span className="text-amber-300/80 normal-case"> · piso {r.chainMin} se 一定概率 falhar</span>
                )}
              </p>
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
                    {s.memberIdx > 0 && <GradeBadge grade={NINJA_BY_ID[r.memberIds[s.memberIdx - 1]]?.grade || 'A'} />}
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
          {(why.length > 0 || gap) && (
            <details className="mt-2">
              <summary className="text-[11px] text-cyan-400 hover:text-cyan-300 cursor-pointer font-mono select-none">
                🧠 {rank === 1 ? 'por que é a Nº1?' : 'por quê nesta posição?'}
              </summary>
              <div className="mt-1.5 space-y-1 rounded-lg bg-cyan-500/5 border border-cyan-500/20 p-2">
                {gap && <p className="text-[11px] text-cyan-200 font-semibold leading-relaxed">{gap}</p>}
                {why.map((w, i) => (
                  <p key={i} className="text-[11px] text-slate-400 leading-relaxed">· {w}</p>
                ))}
              </div>
            </details>
          )}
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

/** TALENTOS DO MAIN: qual slot de jutsu místico/ataque normal/chase + passivas usar nesta composição. */
function TalentStrip({ leaderId, cfg }: { leaderId: string; cfg: LeaderCfg }) {
  const l = LEADER_BY_ID[leaderId]
  if (!l) return null
  const clean = (s?: string) => (s || '').replace(/[【】]/g, '')
  const slotRow = (icon: string, label: string, list: { name: string; des?: string }[], chosen: number) => (
    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
      <span className="text-[10px] font-bold text-slate-400 w-[92px] shrink-0">{icon} {label}</span>
      <span className="flex gap-0.5 shrink-0">
        {list.map((_, i) => (
          <span key={i} className={`w-[26px] text-center text-[10px] font-mono rounded px-0.5 py-0.5 border ${i === chosen
            ? 'bg-emerald-500 text-black border-emerald-400 font-black'
            : 'border-stone-700 text-slate-600'}`}>
            s{i + 1}
          </span>
        ))}
      </span>
      <span className="text-[10px] text-emerald-300 font-semibold truncate max-w-[240px]" title={clean(list[chosen]?.des)}>
        {list[chosen]?.name ? ptSkillName(list[chosen].name) : '—'}
      </span>
    </div>
  )
  return (
    <div className="rounded-lg bg-stone-900/60 border border-amber-500/25 p-2 mb-2 space-y-1">
      <p className="text-[10px] uppercase tracking-wider text-amber-300/80 font-bold">🎛️ Talentos do Main — use exatamente estes slots</p>
      {slotRow('⚔️', 'Mística', l.mystics, cfg.mystic)}
      {slotRow('🗡️', 'Normal', l.normals, cfg.normal)}
      {slotRow('⛓️', 'Chase', l.chases, cfg.chase)}
      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
        <span className="text-[10px] font-bold text-slate-400 w-[92px] shrink-0">📜 Passivas</span>
        <span className="text-[10px] text-emerald-300 font-semibold truncate" title={`${clean(l.passivesA[cfg.passA]?.des)}\n${clean(l.passivesB[cfg.passB]?.des)}`}>
          {l.passivesA[cfg.passA]?.name ? ptSkillName(l.passivesA[cfg.passA].name) : '—'} + {l.passivesB[cfg.passB]?.name ? ptSkillName(l.passivesB[cfg.passB].name) : '—'}
        </span>
      </div>
    </div>
  )
}

/** Total de slots de talento desbloqueados (normal+chase+mística). */
function talentCount(a: DominusAccount): number {
  // Defensivo: estado malformado no localStorage não pode derrubar o app
  // (auditoria v7.36). Shape esperado: { normal: boolean[], chase: boolean[], mystic: boolean[] }.
  const u = a?.unlocked
  const cnt = (x?: unknown) => (Array.isArray(x) ? x.filter(Boolean).length : 0)
  return cnt(u?.normal) + cnt(u?.chase) + cnt(u?.mystic)
}

/** Resolve o id da invocação pelo nome (badge → Simulador); aceita PT-BR e CN. */
function petIdByName(name: string): string | null {
  return PETS.find(p => p.namePt === name || p.name === name)?.id ?? null
}
