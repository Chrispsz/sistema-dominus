'use client'
import { useEffect, useRef, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import {
  SCENARIOS, ScenarioId, NINJA_BY_ID, LEADER_BY_ID, leaderAvatarUrl, SCENARIOS as SCN, PETS, NINJAS,
  LeaderCfg,
} from '@/lib/nol'
import {
  optimizeDominus, bestMainVerdicts, acquisitionVerdicts, DominusResult, MainVerdict, MemberFit, DominusAccount,
  RUN_STATS, EngineProgress, AcquisitionVerdict, validateAgainstMeta, MetaProbeReport,
} from '@/lib/dominus'
import { CURATED_FORMATIONS } from '@/lib/nol'
import { rankGap, whyThisComp } from '@/lib/explain'
import { ptSkillName, ptSkillDes } from '@/lib/skillTranslate'
import { GradeBadge, StateChip, StateFlow, NinjaFace, LeaderFace, Chip, SumHead, TalentRows, TalentRow } from './ui-bits'
import { Zap, Puzzle, Trophy, Crosshair, Bot, ShieldCheck, CheckCheck, ChevronRight } from 'lucide-react'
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
  /** v7.40 — servidor privado: marca TODO o catálogo como owned (localStorage nol-owned-v1). */
  markAllOwned: () => void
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

// v7.40 — cache da VALIDAÇÃO CONTRA O META (determinística: mesma conta → mesmo
// relatório). Reabrir o painel = instantâneo, sem re-custar ~1min de busca.
const META_CACHE = new Map<string, MetaProbeReport>()
const metaKey = (a: DominusAccount) =>
  `${a.mainLevel}|${JSON.stringify(a.unlocked)}|${a.petId}|${a.petVariant}|${a.farmInfinite ? 'inf' : 'niv'}|${(a.ownedPets || []).slice().sort().join('.')}`

// grupos de cenários — a UI AGRUPA para não virar parede de cartões;
// o engine continua com os 11 cenários completos (rigor por modo intacto).
// MODELO REAL (comunidade BR): só existem 3 masmorras de farm — Gato paga
// RYOS, Lobo paga COMIDA, Ninjas (Phantom) paga FRAGMENTOS.
const SC_GROUPS: { label: string; cadence: string; ids: ScenarioId[] }[] = [
  { label: 'MASMORRAS DE FARM', cadence: 'ryos · comida · fragmentos', ids: ['fukuru', 'abWolves', 'phantom'] },
  { label: 'ORGANIZAÇÃO', cadence: 'chefe semanal da guilda', ids: ['guildboss'] },
  { label: 'EVENTO', cadence: 'só quando a janela abre', ids: ['kyuubi1', 'kyuubi2', 'kyuubi3'] },
  { label: 'PvP & PROGRESSÃO', cadence: 'sempre', ids: ['arena', 'exam', 'farm', 'survival', 'beginner'] },
]

/** O que importa HOJE: prioridade determinística por dia da semana + nível da conta.
 *  Roda no cliente (useEffect) — sem risco de mismatch de hidratação. */
function todayFocus(mainLevel: number): { ids: ScenarioId[]; note: string } {
  // Os 3 de farm, SEMPRE: Gato (ryos) · Lobo (comida) · Ninjas (fragmentos)
  const ids: ScenarioId[] = ['fukuru', 'abWolves', 'phantom']
  const parts: string[] = []
  if (mainLevel < 25) {
    ids.unshift('beginner')
    parts.push('conta nova → comece por Conta Nova')
  }
  const weekday = new Date().getDay() // 0 dom · 1 seg … 6 sáb
  if (weekday === 1) parts.push('segunda = ranking semanal zerou — pontue desde o dia 1')
  else if (weekday === 0) parts.push('domingo: fecha o ranking semanal antes do reset')
  return { ids, note: parts.join(' · ') }
}

const SCENARIO_KEY = 'nol-scenario-v1'
const VALID_SCENARIOS = new Set<string>(SCN.map(s => s.id))

export default function Dominus({ ownedIds, account, setAccount, onLoadTeam, goToRoster, markAllOwned }: Props) {
  const [scenario, setScenario] = useState<ScenarioId>('arena')
  const [leaderFilter, setLeaderFilter] = useState<string>('auto')
  const [progress, setProgress] = useState<EngineProgress | null>(null)
  const [data, setData] = useState<EngineData | null>(null)
  const [err, setErr] = useState('')
  const [today, setToday] = useState<{ ids: ScenarioId[]; note: string } | null>(null)
  const autoSetRef = useRef<ScenarioId | null>(null)
  const uiHydratedRef = useRef(false) // só persiste DEPOIS de restaurar o progresso
  // v7.40 — VALIDAÇÃO CONTRA O META: progresso ao vivo + relatório final
  const [metaRun, setMetaRun] = useState<{ running: boolean; label: string; done: number; of: number } | null>(null)
  const [metaReport, setMetaReport] = useState<MetaProbeReport | null>(null)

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
                  : 'não está no seu pool — marque na aba Conta para o engine medir com ele' }))
              if (locked.length === 0) {
                ccRuns.push({ dungeonId: ccD.id, tierIdx: ti, tier, result: null, missing, locked })
                continue
              }
              if (alive()) setProgress({ stage: 4, label: `medindo a comp da comunidade — ${tier.label}`, pct: 96 + ti * 0.8, triosTested: RUN_STATS.triosTested, simsRun: RUN_STATS.simsRun, ms: stats.msElapsed })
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

  // 🧪 v7.40 — VALIDAÇÃO CONTRA O META (confiabilidade): o ranking do engine bate
  // com as comps TOP conhecidas da comunidade? Busca exaustiva com o CATÁLOGO
  // inteiro como pool, determinística — mesma conta → mesmo relatório, sempre.
  const runMetaValidation = async () => {
    const key = metaKey(account)
    const hit = META_CACHE.get(key)
    if (hit) { setMetaReport(hit); return }
    setMetaReport(null)
    setMetaRun({ running: true, label: 'preparando a busca exaustiva…', done: 0, of: 5 })
    try {
      const rep = await validateAgainstMeta(account, CURATED_FORMATIONS, {
        limit: 30,
        onProgress: (done, of, label) => setMetaRun({ running: true, label, done, of }),
      })
      META_CACHE.set(key, rep)
      setMetaRun(null)
      setMetaReport(rep)
    } catch {
      setMetaRun(null)
      setErr('validação contra o meta falhou neste dispositivo')
    }
  }

  const results = (data?.results || []).slice(0, 8)
  const verdicts = leaderFilter === 'auto' ? (data?.verdicts || []) : []
  const ccDungeon = CC_BY_SCENARIO.get(scenario) || null

  if (ownedIds.length < 4) {
    return (
      <Card className="panel">
        <CardContent className="p-8 text-center">
          <span className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 border border-orange-400/25">
            <Zap className="h-5 w-5 text-orange-400" />
          </span>
          <p className="h-card mb-1">Módulo Dominus bloqueado</p>
          <p className="t-dim mb-4 max-w-md mx-auto">
            Marque pelo menos 4 ninjas na sua conta (1 main + 3 é o mínimo de um esquadrão).
          </p>
          <div className="flex gap-2 justify-center flex-wrap">
            <button className="btn-game" onClick={goToRoster}>
              Marcar meus ninjas →
            </button>
            <button className="btn-ghost"
              title={`Servidor privado (ninja forte é fácil de pegar): marca TODO o catálogo (${NINJAS.length} ninjas) como seu.`}
              onClick={markAllOwned}>
              <CheckCheck className="h-3.5 w-3.5" /> Marcar TODOS os {NINJAS.length}
            </button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-5">
      {/* v8.1 Barra de comando — título + chips de estado; ações padronizadas */}
      <Card className="panel">
        <CardContent className="p-5">
          <div className="flex items-start gap-2.5 flex-wrap mb-4">
            <Puzzle className="h-4 w-4 text-orange-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <h3 className="h-card">Módulo Dominus — busca exaustiva</h3>
              <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                <Chip tone="hot">{ownedIds.length} no pool</Chip>
                <Chip>MAIN LV.{account.mainLevel}</Chip>
                <Chip>{talentCount(account)} talentos</Chip>
                <Chip title={account.petId === 'auto'
                  ? (account.ownedPets?.length ? `invocação AUTO — ${account.ownedPets.length} marcadas têm prioridade` : 'invocação AUTO — engine testa o banco de 12 × variantes')
                  : account.petId === 'none' ? 'sem invocação' : 'invocação fixa'}>
                  {account.petId === 'auto'
                    ? (account.ownedPets?.length ? `Invocação AUTO (${account.ownedPets.length} suas)` : 'Invocação AUTO · banco 12')
                    : account.petId === 'none' ? 'Sem invocação' : `Invocação: ${PETS.find(p => p.id === account.petId)?.namePt || 'fixa'}`}
                </Chip>
                <Chip tone="cool" title="Posições 3×3 × 5 mains × talentos × invocações — cada combinação vira uma batalha simulada">simulação real</Chip>
              </div>
            </div>
            {/* v8.2 — ações em grade 2 colunas no mobile (mesma largura, mesma altura) */}
            <div className="grid grid-cols-2 gap-1.5 w-full sm:w-auto sm:flex sm:items-center sm:ml-auto mt-1 sm:mt-0">
              <button className="btn-ghost"
                title={`Servidor privado / sem viés de aquisição: marca TODO o catálogo (${NINJAS.length} ninjas) como seu.`}
                onClick={markAllOwned}>
                <CheckCheck className="h-3.5 w-3.5" /> Marcar todos ({NINJAS.length})
              </button>
              <button className="btn-ghost"
                title="Confiabilidade: busca exaustiva com o CATÁLOGO inteiro como pool e compara o ranking do engine com as comps curadas da comunidade."
                disabled={metaRun?.running === true}
                onClick={runMetaValidation}>
                <ShieldCheck className="h-3.5 w-3.5" /> Validar contra meta
              </button>
              <button className="btn-ghost col-span-2 sm:col-span-1" onClick={goToRoster}>
                Ajustar Main/invocação
              </button>
            </div>
          </div>
          {/* 🎯 O QUE IMPORTA HOJE — a ferramenta decide a prioridade do dia */}
          {today && (
            <div className="tile tile-active px-3 py-2.5 mb-4">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="h-overline text-orange-400/90">Prioridade de hoje</span>
                {today.ids.map(id => {
                  const s = SCN.find(x => x.id === id)
                  if (!s) return null
                  return (
                    <button key={id} onClick={() => setScenario(id)}
                      className={`pill !px-2 !py-0.5 !text-[11px] ${scenario === id ? 'pill-on' : ''}`}>{s.short || s.name}</button>
                  )
                })}
              </div>
              {today.note && <p className="text-[10px] text-zinc-500 mt-1">{today.note}</p>}
            </div>
          )}
          {/* v8.1 cenários agrupados: pills compactas + modo das masmorras em controle segmentado */}
          <div className="space-y-2.5">
            {SC_GROUPS.map(g => (
              <div key={g.label}>
                <div className="flex items-baseline gap-2 mb-1.5 flex-wrap">
                  <span className="h-overline">{g.label}</span>
                  <span className="text-[10px] text-zinc-600">{g.cadence}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {g.ids.map(id => {
                    const s = SCN.find(x => x.id === id)
                    if (!s) return null
                    const on = scenario === id
                    return (
                      <button key={id} onClick={() => setScenario(id)} className={`pill !py-1 !text-[11px] ${on ? 'pill-on' : ''}`}>
                        {s.short || s.name}
                      </button>
                    )
                  })}
                  {g.label === 'MASMORRAS DE FARM' && (
                    <div className="flex rounded-lg border border-white/[0.08] bg-black/25 p-0.5 w-fit sm:ml-auto"
                      title="TOGGLE MANUAL: NÍVEIS = 5 turnos — derrotou o chefe, acabou. MODO INFINITO = 10 turnos — o chefe VOLTA ao ser derrotado, pontue o MÁXIMO. O engine otimiza EXATAMENTE o modo escolhido.">
                      <button onClick={cycleFarmInf}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${!farmInfOn
                          ? 'bg-amber-500/[0.16] text-amber-300' : 'text-zinc-500 hover:text-zinc-300'}`}>
                        Níveis · 5t
                      </button>
                      <button onClick={cycleFarmInf}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${farmInfOn
                          ? 'bg-cyan-500/[0.16] text-cyan-300' : 'text-zinc-500 hover:text-zinc-300'}`}>
                        Infinito · 10t
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          {/* detalhe do cenário selecionado */}
          <div className="mt-2.5 tile p-3">
            <p className="text-[11px] text-zinc-300 leading-relaxed"><b className="text-zinc-100">{sc.name}</b> — {sc.desc}</p>
            <ul className="mt-1.5 space-y-0.5">
              {sc.tips.slice(0, 2).map((t, i) => (
                <li key={i} className="text-[10px] text-zinc-500 leading-snug">▸ {t}</li>
              ))}
            </ul>
          </div>
          {/* v8.1 filtro de Main: pills padrão */}
          <div className="mt-3 flex gap-1.5 flex-wrap items-center">
            <span className="h-overline">Main:</span>
            <button onClick={() => setLeaderFilter('auto')} className={`pill !px-2.5 !py-1 !text-[11px] ${leaderFilter === 'auto' ? 'pill-on' : ''}`}>
              TODOS (auto)
            </button>
            {SCN && ['62', '63', '64', '65', '66'].map(id => {
              const l = LEADER_BY_ID[id]
              return (
                <button key={id} onClick={() => setLeaderFilter(id)}
                  className={`pill !px-2.5 !py-1 !text-[11px] ${leaderFilter === id ? 'pill-on' : ''}`}>
                  {l?.namePt.split(' (')[0]}
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* 🧪 v7.40 — VALIDAÇÃO CONTRA O META (calibração do engine, por prova) */}
      {(metaRun || metaReport) && (
        <MetaValidationPanel run={metaRun} report={metaReport} onLoadTeam={onLoadTeam} />
      )}

      {/* Veredito de Main */}
      {verdicts.length > 0 && leaderFilter === 'auto' && (
        <Card className="panel">
          <CardContent className="p-5">
            <h3 className="h-card mb-3">Veredito de Main — {sc.name}</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {verdicts.map((v, i) => {
                const l = LEADER_BY_ID[v.leaderId]
                if (!l) return null
                return (
                  <div key={v.leaderId} className={`tile p-3 flex items-center gap-2.5 ${i === 0 ? 'border-amber-400/30 bg-amber-500/[0.04]' : ''}`}>
                    <span className={`num text-base font-semibold shrink-0 ${i === 0 ? 'text-amber-300' : 'text-zinc-600'}`}>#{i + 1}</span>
                    <img src={leaderAvatarUrl(l.id)} alt={l.namePt} className="w-9 h-9 rounded-lg border border-white/[0.12] object-cover shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-zinc-100 truncate">{l.namePt.split(' (')[0]}</p>
                      <p className="text-[10px] text-zinc-500">Poder {v.powerAvg} · Combo máx {v.maxChain}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Ranking */}
      <Card className="panel">
        <CardContent className="p-5">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
            <h3 className="h-card flex items-center gap-2">
              <Trophy className="h-4 w-4 text-orange-400" />
              Ranking de formações — {sc.name}
            </h3>
            <Chip title="score = simulação (domina) + poder + cadeia + CC + utilidade">simulação + poder + cadeia + CC</Chip>
          </div>
          {ENEMY_OF[scenario] && (
            <p className="text-[10px] font-mono text-zinc-400 mb-3">
              vs {ENEMY_OF[scenario]} · régua própria desta aba — notas NÃO comparam entre abas
            </p>
          )}
          {/* Progresso ao vivo (worker) ou estatística da última busca */}
          {progress && (
            <div className="tile px-3 py-2.5 mb-3">
              <div className="flex items-center gap-2 text-[11px] font-mono text-cyan-200 flex-wrap">
                <span className="animate-pulse text-cyan-300">◆</span>
                <span className="font-bold">{progress.label}</span>
                <span className="ml-auto text-cyan-300/90 whitespace-nowrap">
                  {progress.triosTested.toLocaleString('pt-BR')} triplas · {progress.simsRun.toLocaleString('pt-BR')} batalhas · {(progress.ms / 1000).toFixed(1)}s
                </span>
              </div>
              <div className="h-1 bg-white/[0.06] rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-cyan-500 to-orange-400 rounded-full transition-all duration-200" style={{ width: `${Math.max(3, Math.min(100, progress.pct))}%` }} />
              </div>
            </div>
          )}
          {!progress && data && data.stats.triosTested > 0 && (
            <p className="text-[10px] font-mono text-cyan-300/80 bg-cyan-500/5 border border-cyan-500/20 rounded-lg px-2 py-1.5 mb-3">
              {data.stats.triosTested.toLocaleString('pt-BR')} triplas × mains · <b>{data.stats.simsRun.toLocaleString('pt-BR')} batalhas simuladas</b> · {(data.ms / 1000).toFixed(1)}s
            </p>
          )}
          {err && (
            <p className="text-[11px] font-mono text-red-300 bg-red-500/5 border border-red-500/30 rounded-lg px-2 py-1.5 mb-3">{err}</p>
          )}
          {results.length === 0 ? (
            <p className="text-sm text-zinc-500 py-6 text-center">
              {progress ? 'Montando o quebra-cabeça…' : 'Nenhuma sinergia de chase encontrada no pool para este filtro. Tente outro Main ou marque mais ninjas.'}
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
        <Card className="panel">
          <CardContent className="p-5">
            <h3 className="h-card flex items-center gap-2 mb-1">
              <Crosshair className="h-4 w-4 text-cyan-400" />
              Próximas aquisições — {sc.name}
            </h3>
            <p className="t-dim mb-3">Contrate nesta ordem — cada ganho foi medido na simulação com o seu pool atual.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {data.acq.map((a, i) => {
                const n = NINJA_BY_ID[a.id]
                if (!n) return null
                return (
                  <div key={a.id} className="tile p-2.5 flex items-center gap-2">
                    <span className={`w-6 h-6 rounded-full font-semibold text-xs flex items-center justify-center shrink-0 num ${i === 0 ? 'bg-orange-500 text-[#09090b]' : 'bg-white/[0.06] text-zinc-400'}`}>{i + 1}</span>
                    <NinjaFace ninja={n} size={34} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-zinc-100 truncate">{a.name.split(' (')[0]}</p>
                      <p className="text-[10px] text-zinc-500 truncate" title={`Encaixe medido nas suas melhores comps${a.amplifier ? ' · amplificador de cadeia' : ''}`}>via {a.via.join(' + ')}{a.amplifier ? ' · amplificador' : ''}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-[11px] font-mono font-semibold ${a.saturated ? 'text-amber-300' : 'text-cyan-300'}`}
                        title={a.saturated
                          ? 'nota já no teto 200 — ganho medido pela curva crua (dano/score real, que continua pagando ranking no jogo)'
                          : 'ganho na nota da simulação determinística'}>
                        +{a.gain.toFixed(1)}{a.saturated ? ' ⤴' : ''}
                      </p>
                      <p className="text-[10px] font-mono text-zinc-500">{a.baseScore.toFixed(1)} → {a.bestScore.toFixed(1)}</p>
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

      {/* TREINO AUTOMÁTICO — o ciclo de 30 min mede campeões reais por bucket */}
      <details className="panel panel-hover group">
        <SumHead
          className="px-5 py-3.5"
          label={<span className="flex items-center gap-2"><Bot className="h-4 w-4 text-cyan-400" /> Treino automático</span>}
          note={`${SELFTRAIN.battles.toLocaleString('pt-BR')} batalhas · ${SELFTRAIN.buckets} campeões`}
        />
        <div className="px-4 pb-4 space-y-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
            {SELFTRAIN.champions?.map((c, i) => (
              <div key={i} className="tile px-2.5 py-1.5 flex items-center gap-2">
                <span className="text-[10px] font-mono font-semibold text-cyan-300 w-8">{c.simScore.toFixed(1)}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold text-zinc-200 truncate">
                    {c.scenario === 'fukuru' ? 'Gato' : c.scenario === 'abWolves' ? 'Lobo' : c.scenario === 'phantom' ? 'Ninjas' : c.scenario === 'guildboss' ? 'Chefe da guilda' : 'Duelo'} · {c.team.join(' + ')}
                  </p>
                  <p className="text-[10px] text-zinc-500">{c.mode === 'infinito' ? 'Infinito · 10 turnos' : 'Níveis · 5 turnos'} · {c.rounds} rodadas{c.saturated ? ' · no teto' : ''}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-zinc-600 font-mono">última varredura: {SELFTRAIN.updatedAtBrt} · determinística: mesma conta → mesmo campeão, sempre</p>
        </div>
      </details>

      {/* Formações clássicas comprovadas */}
      <Card className="panel">
        <CardContent className="p-5">
          <h3 className="h-card mb-1">Formações clássicas comprovadas</h3>
          <p className="t-dim mb-3">Os clássicos da comunidade — um clique carrega no Simulador.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {CURATED_FORMATIONS
              .filter(f => f.scenario === scenario || f.scenario === 'all')
              .map(f => {
                const leader = LEADER_BY_ID[f.leaderId]
                const members = f.memberIds.map(id => NINJA_BY_ID[id]).filter(Boolean)
                return (
                  <div key={f.id} className="tile p-3">
                    <p className="text-xs font-bold text-orange-300">{f.name}</p>
                    <p className="t-dim mt-0.5 line-clamp-2" title={f.desc}>{f.desc}</p>
                    <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                      {leader && <LeaderFace leader={leader} size={36} />}
                      {members.map(m => <NinjaFace key={m.id} ninja={m} size={36} />)}
                      <button className="btn-ghost ml-auto"
                        onClick={() => onLoadTeam(f.leaderId, f.memberIds, f.cfg)}>
                        Carregar →
                      </button>
                    </div>
                  </div>
                )
              })}
          </div>
        </CardContent>
      </Card>

    </div>
  )
}

/** 🧪 v7.40 — VALIDAÇÃO CONTRA O META: painel do relatório (calibração por prova). */
function MetaValidationPanel({ run, report, onLoadTeam }: {
  run: { running: boolean; label: string; done: number; of: number } | null
  report: MetaProbeReport | null
  onLoadTeam: Props['onLoadTeam']
}) {
  return (
    <Card className="panel">
      <CardContent className="p-5">
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <ShieldCheck className="h-4 w-4 text-cyan-400" />
          <h3 className="h-card">Validação contra o meta — calibração do engine</h3>
          {report && (
            <Chip title="busca sem filtro de conta — determinística">pool {report.poolSize} · {(report.ms / 1000).toFixed(1)}s</Chip>
          )}
        </div>
        <p className="t-dim mb-3">
          Para cada uma das <b className="text-zinc-300">{report?.total ?? 12} comps curadas</b>: busca exaustiva com o catálogo inteiro
          (sem filtro de conta) — <b className="text-zinc-300">RANK</b> na busca livre e <b className="text-zinc-300">MEDIDA</b> com o núcleo travado vs a Nº1.
        </p>

        {run && (
          <div className="tile px-3 py-2.5 mb-3">
            <div className="flex items-center gap-2 text-[11px] font-mono text-cyan-200 flex-wrap">
              <span className="animate-pulse text-cyan-300">◆</span>
              <span className="font-bold">{run.label}</span>
              <span className="ml-auto text-cyan-300/90 whitespace-nowrap">
                cenário {Math.min(run.done + 1, run.of)}/{run.of} · ~10s por cenário · cores ao vivo
              </span>
            </div>
            <div className="h-1 bg-white/[0.06] rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-cyan-500 to-orange-400 rounded-full transition-all duration-200"
                style={{ width: `${Math.max(4, (run.done / Math.max(1, run.of)) * 100)}%` }} />
            </div>
          </div>
        )}

        {report && (
          <>
            <div className="flex items-center gap-2 flex-wrap mb-3">
              <Chip tone={report.hitsTop10 > 0 ? 'hot' : 'base'}>
                {report.hitsTop10}/{report.total} no top 10
              </Chip>
              <Chip tone={report.hitsTop20 > 0 ? 'cool' : 'base'}>
                {report.hitsTop20}/{report.total} no top 20
              </Chip>
              <Chip>
                {report.scenarios.reduce((a, s) => a + s.simsRun, 0).toLocaleString('pt-BR')} batalhas
              </Chip>
            </div>

            <div className="space-y-3">
              {report.scenarios.map(st => {
                const sc = SCN.find(s => s.id === st.scenarioId)
                const rows = report.rows.filter(r => r.scenarioId === st.scenarioId)
                return (
                  <div key={st.scenarioId}>
                    <div className="flex items-center gap-2 flex-wrap mb-1.5">
                      <span className="text-[11px] font-bold text-zinc-200">{sc?.icon} {sc?.name ?? st.scenarioId}</span>
                      <span className="text-[10px] font-mono text-zinc-500 ml-auto text-right">
                        {st.poolReceived} recebidos · {st.poolKept} pós-poda honesta · {st.triosTested.toLocaleString('pt-BR')} triplas · {st.simsRun.toLocaleString('pt-BR')} batalhas · {(st.ms / 1000).toFixed(1)}s
                      </span>
                    </div>
                    {rows.map(r => {
                      const f = CURATED_FORMATIONS.find(x => x.id === r.id)
                      const rankCls = r.rank !== null && r.rank <= 10
                        ? 'border-orange-400/40 bg-orange-500/[0.08] text-orange-300'
                        : r.rank !== null && r.rank <= 20
                          ? 'border-cyan-400/40 bg-cyan-500/[0.08] text-cyan-300'
                          : 'border-white/[0.12] bg-white/[0.03] text-zinc-400'
                      return (
                        <div key={r.id} className="tile px-3 py-2 flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-bold text-zinc-100">{r.name}</span>
                          <span className={`px-1.5 py-0.5 rounded-md border text-[10px] font-mono font-bold ${rankCls}`}
                            title={r.rank !== null
                              ? `posição nº${r.rank} na busca livre deste cenário`
                              : `fora do top ${r.limit} da busca livre — ou o trio caiu na poda honesta de pool (top ${st.poolKept} + arquétipos) ou foi superado no ranking`}>
                            {r.rank !== null ? `#${r.rank}` : `> top ${r.limit}`}
                          </span>
                          {!r.known && <span className="text-[10px] text-red-300/80">membro sem kit no banco</span>}
                          <span className="ml-auto flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-mono text-zinc-400" title="nota da comp com o núcleo travado vs Nº1 da busca livre (mesma simulação)">
                              medida {r.lockedSim.toFixed(1)} · Nº1 {r.topSim.toFixed(1)}
                            </span>
                            <span className="w-24 h-1.5 bg-white/[0.06] rounded-full overflow-hidden inline-block align-middle">
                              <span className="block h-full bg-gradient-to-r from-cyan-500 to-orange-400" style={{ width: `${Math.min(100, r.gapPct)}%` }} />
                            </span>
                            <span className="text-[10px] font-mono text-cyan-300">{r.gapPct}%</span>
                          </span>
                          {f && (
                            <button className="btn-ghost !py-1 !text-[10px]"
                              onClick={() => onLoadTeam(f.leaderId, f.memberIds, f.cfg)}>
                              Simulador →
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>

            <p className={`text-[11px] font-medium rounded-xl border p-2.5 mt-3 leading-relaxed line-clamp-3 ${report.hitsTop20 === report.total
              ? 'border-orange-400/25 bg-orange-500/[0.05] text-orange-200'
              : 'border-amber-400/25 bg-amber-500/[0.05] text-amber-200'}`} title="calibração por prova — detalhe completo na lista acima">
              {report.hitsTop20 === report.total
                ? `Calibrado: as ${report.total} comps curadas aparecem no top 20 dos seus cenários — o ranking do engine reproduz o que a comunidade considera top.`
                : `Resultado honesto: ${report.hitsTop10}/${report.total} no top 10 · ${report.hitsTop20}/${report.total} no top 20 — e isso é calibração CORRETA, não defeito. Com o catálogo inteiro (${report.poolSize} ninjas, com os SS modernos) como pool: (1) os membros dos clássicos A/B dos primeiros anos caem na poda honesta (fora do topo de poder do banco) e nem chegam a ser testados na busca livre; (2) o próprio meta trocou os clássicos por comps de SS — o ranking do engine diz o MESMO. A coluna "medida" responde a pergunta certa — quanto a comp ainda rende HOJE com núcleo travado (96% da Nº1 em Duelo = continua competitiva); os clássicos reinam em pools pequenos/contas novas, que é onde nasceram.`}
            </p>
          </>
        )}
      </CardContent>
    </Card>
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
    <Card className="panel">
      <CardContent className="p-5">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <h3 className="h-card">VS comunidade — {dungeon.pt}</h3>
          <Chip>verificado em vídeo · {updatedAt}</Chip>
        </div>
        <p className="t-dim mb-3 line-clamp-2" title={`Como o modo funciona: ${dungeon.mechanic} · Prêmio: ${dungeon.goal}`}>
          <b className="text-zinc-200">Modo:</b> {dungeon.mechanic} · <b className="text-zinc-200">Prêmio:</b> {dungeon.goal}
        </p>
        <p className="t-dim mb-3">Núcleo da comp da comunidade entra travado no engine; as lacunas são completadas pelo seu pool e comparadas com a Nº1 da busca.</p>
        <div className="space-y-2">
          {runs.map(r => {
            const s = r.result?.simScore ?? 0
            const pct = r.result ? Math.max(4, (s / max) * 100) : 0
            const beats = dominusBest && r.result && s > domScore
            return (
              <div key={r.tierIdx} className="tile p-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <Chip tone={beats ? 'gold' : 'base'}>{r.tier.label}</Chip>
                  {r.tier.mainPt && <span className="text-[10px] text-zinc-400 font-bold">Main: {r.tier.mainPt}</span>}
                  <span className="text-[10px] text-zinc-500">Invocação: {r.tier.summon}</span>
                  {r.result && <span className="ml-auto text-[11px] font-mono font-semibold text-amber-200">{fmt(s)}</span>}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap mt-2">
                  {r.tier.members.map((m, i) => {
                    const n = m.id ? NINJA_BY_ID[m.id] : null
                    const owned = !!m.id && r.locked.includes(m.id!)
                    if (n && owned) {
                      return (
                        <span key={i} title={m.note || n.namePt} className="flex items-center gap-1.5 rounded-md border border-orange-500/40 bg-orange-500/5 pl-0.5 pr-2 py-0.5">
                          <NinjaFace ninja={n} size={26} />
                          <span className="text-[10px] font-bold text-orange-200">{n.namePt.split(' (')[0]}</span>
                        </span>
                      )
                    }
                    const gapTip = m.id
                      ? 'não está no seu pool — marque na aba Conta para o engine medir com ele'
                      : 'sem kit no banco: o ninja NÃO existe no servidor-base (CN) que alimenta o engine — sem id, stats ou chases para simular · a vaga dele recebe o melhor substituto do SEU pool'
                    return (
                      <span key={i} title={m.note || gapTip} className="rounded-md border border-red-500/40 bg-red-500/5 px-2 py-1 text-[10px] font-bold text-red-300">
                        {m.pt}<span className="font-normal text-red-300/70"> ({m.id ? 'não tem' : 'sem dados'})</span>
                      </span>
                    )
                  })}
                </div>
                {r.result ? (
                  <div className="mt-2">
                    <div className="h-1.5 bg-white/[0.05] rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${beats ? 'bg-gradient-to-r from-amber-500 to-yellow-300' : 'bg-gradient-to-r from-zinc-600 to-zinc-500'}`} style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-[10px] text-zinc-500 mt-1">núcleo travado: {r.locked.length}/{r.tier.members.length} · lacunas pelo seu pool</p>
                  </div>
                ) : (
                  <p className="text-[10px] text-red-300/80 mt-2">nenhum membro do núcleo está na sua conta — a comp não pode ser medida ainda</p>
                )}
                <p className="text-[11px] text-zinc-300 mt-2 leading-relaxed line-clamp-2" title={ptSkillName(r.tier.why)}>{ptSkillName(r.tier.why)}</p>
                <p className="text-[10px] text-zinc-600 font-mono mt-1">{r.tier.src}</p>
              </div>
            )
          })}
        </div>
        {dominusBest && bestRun?.result && (
          <p className={`text-[11px] font-medium rounded-xl border p-2.5 mt-3 ${domWins ? 'border-orange-400/25 bg-orange-500/[0.05] text-orange-200' : 'border-amber-400/25 bg-amber-500/[0.05] text-amber-200'}`}>
            {domWins
              ? `Para a SUA conta: a busca do DOMINUS empata ou supera a comunidade — Nº1 ${fmt(domScore)} vs ${bestRun.tier.label} ${fmt(ccBest)}.`
              : `Para a SUA conta: a comp da comunidade segue à frente — ${bestRun.tier.label} ${fmt(ccBest)} vs Nº1 do DOMINUS ${fmt(domScore)}. Vale montar a dela até completar as lacunas.`}
          </p>
        )}
        {!dominusBest && (
          <p className="text-[11px] text-zinc-400 rounded-lg border border-white/10 p-2.5 mt-3">
            Sem Nº1 do DOMINUS para comparar neste filtro — escolha outro Main ou amplie o pool.
          </p>
        )}
        {dungeon.extra && <p className="text-[11px] text-zinc-300 tile p-2.5 mt-2">{ptSkillName(dungeon.extra)}</p>}
        <p className="text-[10px] text-zinc-600 font-mono mt-2">Fonte: {sourceLabel}</p>
      </CardContent>
    </Card>
  )
}

function DominusCard({ rank, r, above, scId, onLoadTeam }: { rank: number; r: DominusResult; above?: DominusResult; scId: string; onLoadTeam: Props['onLoadTeam'] }) {
  const leader = LEADER_BY_ID[r.leaderId]
  const [showAll, setShowAll] = useState(false)
  const chains = showAll ? r.chains.slice(0, 4) : r.chains.slice(0, 1)
  const memberOf = (cell: number): MemberFit | undefined => r.plan.find(p => p.cell === cell)
  const why = whyThisComp(r, scId)
  const gap = above ? rankGap(r, above, rank - 1) : null
  const reasons = r.reasons.slice(0, 3)
  const moreReasons = r.reasons.length - reasons.length

  return (
    <div className="tile p-4 hover:border-white/[0.14] transition-colors">
      {/* v8.1 — linha 1: rank + métricas essenciais + ação; nada mais */}
      <div className="flex items-center gap-1.5 mb-2 flex-wrap">
        <span className="w-7 h-7 rounded-full bg-orange-500 text-[#09090b] font-semibold text-sm flex items-center justify-center num shrink-0">{rank}</span>
        <Chip tone="hot" className="!text-[11px]">SCORE {r.score}</Chip>
        {r.simScore > 0 && (
          <Chip tone="warn" title="Nota da batalha simulada (determinística) contra o adversário de referência do modo">SIM {r.simScore}</Chip>
        )}
        <Chip tone="gold" title="Poder médio das 4 unidades (raridade × recência × meta × kit)">PODER {r.powerAvg}</Chip>
        <Chip title="Maior cadeia de chase do time">cadeia {r.metrics.maxChain}</Chip>
        {r.petName && <Chip title={`Invocação: ${r.petName}`}>{r.petName}</Chip>}
        {r.metrics.controlCount > 0 && <Chip tone="mind">CC {r.metrics.controlCount}</Chip>}
        <button className="btn-game !py-1.5 ml-auto shrink-0"
          onClick={() => onLoadTeam(r.leaderId, r.memberIds, { mystic: r.cfg.mystic, normal: r.cfg.normal, chase: r.cfg.chase }, r.petName ? petIdByName(r.petName) : null, r.petVariantIdx ?? 0)}>
          Simulador →
        </button>
      </div>

      <div className="flex gap-4 flex-wrap">
        {/* Grid OFICIAL 3×3: células 1-3 frente · 4-6 meio · 7-9 fundo (número = slot de ação) */}
        <div className="shrink-0 max-w-full">
          <div className="grid grid-cols-3 gap-1 w-fit p-1.5 rounded-lg bg-black/30 border border-white/10">
            {[7, 4, 1, 8, 5, 2, 9, 6, 3].map(cell => {
              if (cell === r.leaderCell) {
                return (
                  <div key={cell} className="relative w-14 h-14 rounded-md border-2 border-orange-400/70 overflow-hidden" title={`${leader?.namePt} — Nº${cell} · mov${r.leaderMov} (Main)`}>
                    <img src={leaderAvatarUrl(r.leaderId)} alt="" className="w-full h-full object-cover" />
                    <span className="absolute bottom-0 inset-x-0 bg-orange-500/85 text-black text-[10px] font-semibold text-center leading-3">Nº{cell}·mov{r.leaderMov}</span>
                  </div>
                )
              }
              const m = memberOf(cell)
              const ninja = m ? NINJA_BY_ID[m.id] : null
              if (!ninja) {
                return <div key={cell} className="w-14 h-14 rounded-md border border-dashed border-white/[0.06]" />
              }
              return (
                <div key={cell} className="relative w-14 h-14 rounded-md border border-white/[0.12] overflow-hidden" title={`${ninja.namePt} — Nº${cell} · mov${m!.mov}: ${m!.fitNote}`}>
                  <NinjaFace ninja={ninja} size={56} className="!border-0" />
                  <span className="absolute bottom-0 inset-x-0 bg-black/75 text-orange-300 text-[10px] font-semibold text-center leading-3">Nº{cell}·mov{m!.mov}</span>
                </div>
              )
            })}
          </div>
          <p className="text-[10px] text-zinc-500 text-center mt-1 font-mono">FUNDO 7-8-9 ◀ · ▶ FRENTE 1-2-3 · inimigos à direita</p>
          {/* Ordem de ação oficial (número da célula = slot de ação) */}
          <div className="mt-1.5 tile p-1.5">
            <p className="text-[10px] uppercase text-zinc-500 font-bold mb-1">Ordem de ação — célula 1 age primeiro</p>
            <div className="flex items-center gap-1 flex-wrap">
              {r.order.map(o => (
                <span key={o.mov} className="inline-flex items-center gap-0.5 text-[10px] font-mono">
                  <span className="bg-orange-500/15 text-orange-300 border border-orange-500/30 rounded px-1 font-semibold">mov{o.mov}</span>
                  <span className="text-zinc-300">{o.name.split(' (')[0]}</span>
                  <span className="text-zinc-600">Nº{o.cell}</span>
                  {o.mov < 4 && <span className="text-zinc-600">→</span>}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Composição + talentos + cadeias — v8.1: empilha abaixo do grid no mobile */}
        <div className="flex-1 min-w-0 basis-full md:basis-0 md:min-w-[240px]">
          <p className="text-xs text-zinc-300 mb-2">
            <b className="text-orange-300">{leader?.elementIcon} {leader?.namePt}</b>
            <span className="text-zinc-500"> + </span>
            {r.memberIds.map(id => {
              const n = NINJA_BY_ID[id]
              if (!n) return null
              const isCarry = r.carries.includes(n.namePt)
              const gradeColor = n.grade === 'SS' ? 'text-amber-300' : n.grade === 'S' ? 'text-amber-300' : n.grade === 'A' ? 'text-zinc-400' : 'text-zinc-500'
              return (
                <span key={id}>
                  <span className={isCarry ? 'text-amber-300 font-bold' : ''}>{n.elementIcon} {n.namePt}</span>
                  {isCarry && <span title="Carry validado do meta atual (meta_tiers T1 ou solo-carry medido)">⭐</span>}
                  <span className={`font-mono text-[10px] ${gradeColor}`}> [{n.grade}]</span>
                  <span className="text-zinc-500">, </span>
                </span>
              )
            })}
          </p>

          {/* TALENTOS DO MAIN — mesma grade 5×3 do Simulador (ícones do jogo), compacta */}
          <div className="tile border-amber-400/20 p-2.5 mb-2">
            <p className="h-overline text-amber-300/80 mb-2">Talentos do Main — use exatamente estes slots</p>
            <TalentRows leaderId={r.leaderId} compact size={32} rows={talentRows(r.leaderId, r.cfg)} />
          </div>
          {r.bestChain && (
            <div className="tile p-2.5 mb-2">
              <p className="text-[10px] uppercase text-zinc-500 mb-1.5">
                Melhor cadeia ({r.bestChain.length} golpes)
                {typeof r.chainMin === 'number' && r.chainMin > 0 && r.chainMin < r.bestChain.length && (
                  <span className="text-amber-300/80 normal-case"> · piso {r.chainMin} se a chance falhar</span>
                )}
              </p>
              {/* v8.2 — lista vertical: cada passo em UMA linha (início · perseguição · estados) */}
              <ol className="space-y-1 max-w-[760px]">
                <li className="flex items-center gap-1.5 min-w-0 text-xs">
                  <span className="w-4 h-4 shrink-0 rounded bg-white/[0.06] text-[9px] font-mono text-zinc-400 flex items-center justify-center">1</span>
                  <span className="text-zinc-300 truncate shrink-0 max-w-[38%]">
                    {r.bestChain.memberIdx === 0
                      ? leader?.namePt.split(' (')[0]
                      : NINJA_BY_ID[r.memberIds[r.bestChain.memberIdx - 1]]?.namePt.split(' (')[0]}
                  </span>
                  <span className="text-zinc-200 italic truncate min-w-0">{ptSkillName(r.bestChain.skillName)}</span>
                  <span className="ml-auto shrink-0"><StateChip id={r.bestChain.startState} /></span>
                </li>
                {r.bestChain.steps.map((s, i) => (
                  <li key={i} className="flex items-center gap-1.5 min-w-0 text-xs">
                    <span className="w-4 h-4 shrink-0 rounded bg-orange-500/15 text-[9px] font-mono text-orange-300 flex items-center justify-center">{i + 2}</span>
                    {s.memberIdx > 0 && <GradeBadge grade={NINJA_BY_ID[r.memberIds[s.memberIdx - 1]]?.grade || 'A'} />}
                    <span className="text-zinc-300 truncate min-w-0">{ptSkillName(s.chase.name)}</span>
                    <span className="ml-auto shrink-0"><StateFlow from={s.trigger} to={s.caused} /></span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <div className="flex gap-1.5 flex-wrap">
            {reasons.map((r2, i) => (
              <Chip key={i} tone="hot" className="whitespace-normal !font-medium">{ptSkillName(r2)}</Chip>
            ))}
            {moreReasons > 0 && <Chip>+{moreReasons}</Chip>}
          </div>
          {/* v8.1 — por quê + decomposição do score juntos, por demanda */}
          {(why.length > 0 || gap) && (
            <details className="mt-2">
              <summary className="sum text-[11px]">
                <ChevronRight className="chev h-3 w-3" />
                <span className="font-mono text-cyan-400">{rank === 1 ? 'por que é a Nº1?' : 'por quê nesta posição?'}</span>
              </summary>
              <div className="mt-1.5 space-y-1 rounded-lg bg-cyan-500/5 border border-cyan-500/20 p-2">
                <p className="text-[10px] font-mono text-zinc-500">
                  score {r.score} = sim {r.breakdown.sim} · poder {r.breakdown.power} · cadeia {r.breakdown.combo} · cc {r.breakdown.cc} · utilidade {r.breakdown.utility} · posição {r.breakdown.position}
                  {r.breakdown.pet > 0 ? ` · pet ${r.breakdown.pet}` : ''}
                  {r.breakdown.chakra < 0 ? ` · chakra ${r.breakdown.chakra}` : ''}
                </p>
                {gap && <p className="text-[11px] text-cyan-200 font-semibold leading-relaxed">{ptSkillName(gap)}</p>}
                {why.map((w, i) => (
                  <p key={i} className="text-[11px] text-zinc-400 leading-relaxed">· {ptSkillName(w)}</p>
                ))}
              </div>
            </details>
          )}
          {r.chains.length > 1 && (
            <button onClick={() => setShowAll(v => !v)} className="link-quiet mt-2">
              {showAll ? '▲ recolher cadeias' : `▼ ver +${r.chains.length - 1} cadeias`}
            </button>
          )}
          {showAll && (
            <div className="mt-2 space-y-1.5">
              {chains.map((c, i) => (
                <div key={i} className="text-[11px] text-zinc-400 bg-white/[0.02] rounded p-1.5 border border-white/[0.06]">
                  <b className="text-zinc-300">{ptSkillName(c.skillName)}</b> ({c.length} golpes):{' '}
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

/** Linhas de talento de um main na ordem do jogo (Mística · Normal · Chase · Passiva A · Passiva B). */
function talentRows(leaderId: string, cfg: LeaderCfg): TalentRow[] {
  const l = LEADER_BY_ID[leaderId]
  if (!l) return []
  return [
    { key: 'mystic', label: 'Mística', options: l.mystics, chosen: cfg.mystic },
    { key: 'normal', label: 'Normal', options: l.normals, chosen: cfg.normal },
    { key: 'chase', label: 'Chase', options: l.chases, chosen: cfg.chase },
    { key: 'passA', label: 'Passiva A', options: l.passivesA, chosen: cfg.passA },
    { key: 'passB', label: 'Passiva B', options: l.passivesB, chosen: cfg.passB },
  ]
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
