'use client'
import { useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  SCENARIOS, ScenarioId, recommendTeams, TeamResult, CURATED_FORMATIONS,
  NINJA_BY_ID, LEADER_BY_ID, leaderAvatarUrl,
} from '@/lib/nol'
import { GradeBadge, ElementChip, StateFlow, NinjaFace, LeaderFace, SectionTitle } from './ui-bits'

interface Props {
  ownedIds: string[]
  onLoadTeam: (leaderId: string, memberIds: string[], cfg?: { mystic?: number; normal?: number; chase?: number }) => void
  goToRoster: () => void
}

export default function Recommender({ ownedIds, onLoadTeam, goToRoster }: Props) {
  const [scenario, setScenario] = useState<ScenarioId>('arena')

  const sc = SCENARIOS.find(s => s.id === scenario)!
  // recomendações são puras: computadas sincronamente em render (memoizadas por pool+cenário)
  const results = useMemo(() => {
    if (!ownedIds.length) return []
    return recommendTeams(ownedIds, scenario, 6)
  }, [ownedIds, scenario])

  const curated = CURATED_FORMATIONS.filter(f => f.scenario === scenario)

  return (
    <div className="space-y-4">
      <Card className="bg-stone-900/70 border-stone-700/60">
        <CardContent className="p-4">
          <SectionTitle icon="🎯" title="Recomendador de Formações" sub="Analisa TODAS as combinações do seu pool de ninjas e ranqueia por cenário" />
          {ownedIds.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-2xl mb-2">📦</p>
              <p className="text-sm text-slate-300 mb-3">
                Você ainda não marcou seus ninjas! Vá em <b>Minha Conta</b> e marque os ninjas que você tem
                (ou use o pacote de iniciante F2P).
              </p>
              <Button className="bg-orange-500 hover:bg-orange-600 text-white" onClick={goToRoster}>
                Ir para Minha Conta
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              {SCENARIOS.map(s => (
                <button
                  key={s.id}
                  onClick={() => setScenario(s.id)}
                  className={`rounded-lg border p-3 text-left transition-colors ${scenario === s.id ? 'border-orange-400 bg-orange-500/10' : 'border-stone-700 bg-stone-800/50 hover:border-stone-500'}`}
                >
                  <span className="text-xl">{s.icon}</span>
                  <p className={`text-sm font-bold mt-1 ${scenario === s.id ? 'text-orange-300' : 'text-slate-200'}`}>{s.name}</p>
                  <p className="text-[10px] text-slate-500 leading-tight mt-0.5">{s.desc}</p>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {ownedIds.length > 0 && (
        <>
          <Card className="bg-stone-900/70 border-stone-700/60">
            <CardContent className="p-4">
              <SectionTitle
                icon={sc.icon} title={`Melhores formações — ${sc.name}`}
                sub={`${ownedIds.length} ninjas no pool · pesado por: cadeia ${sc.weights.chain}× · controle ${sc.weights.control} · área ${sc.weights.aoe} · cura ${sc.weights.heal}`}
              />
              <div className="flex gap-2 flex-wrap mb-3">
                {sc.modes.map(m => <Badge key={m} variant="outline" className="text-[10px] border-stone-600 text-slate-400">{m}</Badge>)}
              </div>
              <div className="space-y-3">
                {results.length === 0 && <p className="text-sm text-slate-500">Calculando formações...</p>}
                {results.map((r, i) => (
                  <ResultCard key={i} r={i + 1} result={r} onLoadTeam={onLoadTeam} />
                ))}
              </div>
            </CardContent>
          </Card>

          {curated.length > 0 && (
            <Card className="bg-stone-900/70 border-stone-700/60">
              <CardContent className="p-4">
                <SectionTitle icon="📜" title="Formações clássicas comprovadas para este cenário" sub="Curadas a partir de guias da comunidade e verificadas nos dados" />
                <div className="grid md:grid-cols-2 gap-3">
                  {curated.map(f => <CuratedCard key={f.id} f={f} onLoadTeam={onLoadTeam} />)}
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="bg-stone-900/70 border-stone-700/60">
            <CardContent className="p-4">
              <SectionTitle icon="💡" title="Dicas do cenário" />
              <ul className="space-y-1">
                {sc.tips.map((t, i) => (
                  <li key={i} className="text-sm text-slate-300 flex gap-2">
                    <span className="text-orange-400">▸</span> {t}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}

function ResultCard({ r, result, onLoadTeam }: { r: number; result: TeamResult; onLoadTeam: Props['onLoadTeam'] }) {
  const { team, metrics, reasons, bestChain } = result
  const memberName = (idx: number) => (idx === 0 ? team.leader.namePt : team.members[idx - 1]?.namePt)
  const memberImg = (idx: number) => (idx === 0 ? team.leader.img.avatar : team.members[idx - 1]?.img.avatar)
  return (
    <div className="rounded-xl border border-stone-700 bg-stone-800/40 p-4">
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <span className="w-7 h-7 rounded-full bg-orange-500 text-white font-black text-sm flex items-center justify-center">{r}</span>
        <Badge className="bg-orange-500/20 text-orange-300 border-orange-500/40">Score {result.score}</Badge>
        <Badge className="bg-emerald-500/15 text-emerald-300 border-emerald-500/40">Combo {metrics.maxChain}</Badge>
        <Badge variant="outline" className="border-stone-600 text-slate-400">{team.leader.namePt}</Badge>
        <Button size="sm" className="ml-auto bg-orange-500 hover:bg-orange-600 text-white"
          onClick={() => onLoadTeam(team.leader.id, team.members.map(m => m!.id), { mystic: team.cfg.mystic, normal: team.cfg.normal, chase: team.cfg.chase })}>
          Abrir no Simulador →
        </Button>
      </div>
      <div className="flex gap-3 items-center flex-wrap mb-3">
        <div className="flex -space-x-2">
          {[0, 1, 2, 3].map(i => (
            <img key={i} src={memberImg(i)} alt={memberName(i)} title={memberName(i)}
              className="w-11 h-11 rounded-lg border-2 border-stone-900 object-cover" />
          ))}
        </div>
        <div className="text-xs text-slate-300 space-y-0.5">
          <p><b className="text-slate-100">{team.leader.namePt}</b> <span className="text-slate-500">+ </span>
            {team.members.map(m => m!.namePt).join(', ')}</p>
          <p className="text-slate-500">Chakra {metrics.chakraTotal} · Controles {metrics.controlCount} · Área {metrics.aoeCount} · Cura {metrics.healCount}</p>
        </div>
      </div>
      {bestChain && (
        <div className="rounded-lg bg-stone-900/60 border border-stone-700 p-2 mb-2">
          <p className="text-[10px] uppercase text-slate-500 mb-1">Melhor cadeia ({bestChain.length} golpes)</p>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs text-slate-300">{memberName(bestChain.memberIdx)}: <i>{bestChain.skillName.replace(/[【】]/g, '')}</i></span>
            {bestChain.steps.map((s, i) => (
              <span key={i} className="inline-flex items-center gap-1">
                <span className="text-orange-400">→</span>
                <img src={memberImg(s.memberIdx)} alt="" className="w-4 h-4 rounded object-cover" />
                <span className="text-xs text-slate-300">{s.chase.name.replace(/[【】]/g, '')}</span>
                <StateFlow from={s.trigger} to={s.caused} />
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="flex gap-1.5 flex-wrap">
        {reasons.map((r2, i) => (
          <Badge key={i} variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-300/90">✦ {r2}</Badge>
        ))}
      </div>
    </div>
  )
}

function CuratedCard({ f, onLoadTeam }: { f: (typeof CURATED_FORMATIONS)[number]; onLoadTeam: Props['onLoadTeam'] }) {
  const leader = LEADER_BY_ID[f.leaderId]
  const members = f.memberIds.map(id => NINJA_BY_ID[id]).filter(Boolean)
  return (
    <div className="rounded-xl border border-stone-700 bg-stone-800/40 p-4">
      <p className="font-bold text-slate-100 mb-1">{f.name}</p>
      <p className="text-xs text-slate-400 mb-3">{f.desc}</p>
      <div className="flex gap-2 items-center mb-3 flex-wrap">
        <img src={leaderAvatarUrl(leader.id)} alt={leader.namePt} className="w-10 h-10 rounded-lg border-2 border-orange-400/60 object-cover" />
        <span className="text-xs font-semibold text-orange-300">{leader.namePt}</span>
        <span className="text-slate-600 text-xs">+</span>
        {members.map(m => <NinjaFace key={m.id} ninja={m} size={40} />)}
      </div>
      <ul className="text-[11px] text-slate-400 space-y-0.5 mb-3">
        {f.howto.map((h, i) => <li key={i}>• {h}</li>)}
      </ul>
      <Button size="sm" variant="outline" className="border-orange-500/50 text-orange-300"
        onClick={() => onLoadTeam(f.leaderId, f.memberIds, f.cfg)}>
        Carregar no Simulador →
      </Button>
    </div>
  )
}
