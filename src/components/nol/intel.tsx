'use client'
// ============================================================
// SISTEMA DOMINUS — INTEL (enxuta, tool-first)
// Blocos acionáveis: relógio, masmorras & renda, prioridades de
// investimento, regras de recurso, eventos, CDKeys, calendário,
// wave nova, ranking de mains, progressão & guilda, checklist e fontes.
// ============================================================
import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import intelJson from '@/data/intel.json'
import bossProgressionJson from '@/data/boss_progression.json'
import chainCalibJson from '@/data/chain_calibration.json'
import talentDerivationsJson from '@/data/talent_derivations.json'
import comboDerivJson from '@/data/combo_derivations.json'
import ccJson from '@/data/community_comps.json'
import { leaderAvatarUrl, LEADER_BY_ID, NINJA_BY_ID } from '@/lib/nol'
import { NinjaFace } from './ui-bits'

interface IntelEvent { day: string; name: string; cn: string; br: string; conf: string; tip: string }
interface IntelSource { name: string; url: string; desc: string; tag: string }
interface MainEntry {
  id: string; namePt: string; verdict: string; overall: number; f2p: number
  role: string; why: string; signature: string
}
interface CCMember { id: string | null; pt: string; note?: string }
interface CCTier { label: string; mainId: string | null; mainPt: string | null; members: CCMember[]; summon: string; why: string; src: string }
interface CCDungeon { id: string; icon: string; pt: string; scenarioHint: string; goal: string; mechanic: string; tiers: CCTier[]; extra?: string }
const CC_META = ccJson as unknown as { updatedAt: string; sourceLabel: string; dungeons: CCDungeon[] }
const CC_DUNGEON_LIST = CC_META.dungeons

const TAG_STYLE: Record<string, string> = {
  OFICIAL: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  DADOS: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
  WECHAT: 'bg-emerald-600/15 text-emerald-300 border-emerald-600/40',
  COMUNIDADE: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  GUIAS: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  FERRAMENTA: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
}

export default function Intel({ ownedIds, goToDominus }: {
  ownedIds: string[]
  goToDominus: (scId?: string) => void
}) {
  const [now, setNow] = useState<{ cn: string; br: string } | null>(null)

  useEffect(() => {
    const tick = () => {
      const d = new Date()
      const cn = d.toLocaleTimeString('pt-BR', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      const br = d.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      setNow({ cn, br })
    }
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [])

  const meta = intelJson as unknown as {
    updated: string; timezone: { cnOffset: string; brOffset: string; rule: string }
    dailyReset: { cn: string; br: string; desc: string }
    weeklyReset: { cn: string; br: string; desc: string }
    events: IntelEvent[]
    cdkeys: { model: string[]; activeWindows: { label: string; reward: string; validUntilCn: string; validUntilBr: string; status: string; where: string }[]; howTo: string[]; wechatRoutine: string[]; officialChannels: { name: string; url: string; desc: string }[] }
    releaseCalendar: { title: string; note: string; entries: { date: string; pt: string; cn: string; grade: string; how: string; status: string }[]; pattern: string[] }
    sources: IntelSource[]
    mains: MainEntry[]
    newNinjas: { title: string; note: string; ninjas: { id: string; pt: string; cn: string; grade: string; element: string; how: string; release: string; verdict: string; kit: { slot: string; name: string; des: string }[] }[] }
    f2pEconomy: { title: string; note: string; rules: { name: string; detail: string; priority: string }[]; weeklyChecklist: string[] }
    masmorras: {
      title: string; note: string; order: string; resetNote: string; verdict: string
      modes: { icon: string; name: string; cadence: string; req: string; gain: string; weekly: string; scenario: string; tip?: string; scId: string | null; ccId: string | null }[]
    }
    investPriority: {
      title: string; note: string
      stages: { icon: string; label: string; items: { id: string | null; note?: string; name: string; tag: string; why: string }[] }[]
      expedition: { title: string; order: { id: string | null; note?: string; name: string; pos: string; why: string }[] }
    }
    progressao: {
      title: string; note: string; sets: string
      cpPath: { step: string; name: string; detail: string }[]
      guildBosses: { boss: string; goal: string; team: string; comp: string }[]
      growthAxes?: { axis: string; detail: string }[]
      accountBonus?: { sys: string; detail: string }[]
      invariance?: string
      printCalibration?: string
    }
  }

  const gatoCurve = (bossProgressionJson as { gato?: Record<string, unknown>; petTrials?: Record<string, unknown>; summons?: Record<string, unknown> }).gato
  const petTrials = (bossProgressionJson as { petTrials?: Record<string, unknown> }).petTrials
  const summonsInfo = (bossProgressionJson as { summons?: Record<string, unknown> }).summons
  const chainCalib = chainCalibJson as unknown as { titulo: string; regras: string[]; validacao: string[]; diagnosticoAnterior: string[]; revisar: string[] }
  const derivations = talentDerivationsJson as unknown as { titulo: string; diretiva: string; fontePrincipal: string; derivacoes: { id: string; pendencia: string; resultado: string; evidencia: string; mecanica: string; implementado: string; prova: string }[] }
  const comboDeriv = comboDerivJson as unknown as { fonte: string; inspiracao: string; fixed: { ninja: string; grade: string; skill: string; antes: string[]; depois: string[] }[]; verified: number; gains: { ninja: string; skill: string; comboGain: number }[]; ninja_gains: number; suspeitos: unknown[] }
  const gatoHp = ((gatoCurve?.hpByLevel ?? {}) as Record<string, number>)
  const gatoRevisar = ((gatoCurve?.revisar ?? []) as string[])
  const GATO_HP_ORDEM = ['37/normal', '37/dificil', '37/extremo', '47/normal', '47/dificil', '47/extremo', '59/normal', '59/dificil', '59/extremo']
  const GATO_COR_PT: Record<string, string> = { normal: 'Normal', dificil: 'Difícil', extremo: 'Extremo' }
  const GATO_COR_CLS: Record<string, string> = {
    normal: 'text-purple-300 border-purple-400/40',
    dificil: 'text-amber-300 border-amber-400/40',
    extremo: 'text-red-300 border-red-400/40',
  }

  return (
    <div className="space-y-4">
      {/* Relógios + resets */}
      <Card className="bg-stone-900/70 border-cyan-500/20">
        <CardContent className="p-4">
          <h3 className="font-black text-cyan-300 tracking-widest text-sm mb-3">🛰️ RELÓGIO CN ↔ BRASÍLIA</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/5 p-3 text-center">
              <p className="text-[10px] uppercase tracking-wider text-cyan-400 font-bold">Servidor CN (UTC+8)</p>
              <p className="font-mono text-2xl font-black text-cyan-200">{now?.cn ?? '--:--:--'}</p>
            </div>
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-center">
              <p className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">Brasília (UTC-3)</p>
              <p className="font-mono text-2xl font-black text-emerald-200">{now?.br ?? '--:--:--'}</p>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-3">
            BR = CN − 11h · Reset diário <b className="text-cyan-300">{meta.dailyReset.cn} CN</b> ={' '}
            <b className="text-emerald-300">{meta.dailyReset.br} BR</b> (energias/dailies) · Reset semanal segunda {meta.weeklyReset.cn} CN.
          </p>
        </CardContent>
      </Card>

      {/* MASMORRAS & RENDA — cada modo UMA vez (fusão v7.6: cadeia + abundância) */}
      <Card className="bg-gradient-to-b from-emerald-950/60 to-stone-900/70 border-emerald-500/40">
        <CardContent className="p-4">
          <h3 className="font-black text-emerald-300 tracking-widest text-base mb-1">🗺️ {meta.masmorras.title}</h3>
          <p className="text-[11px] text-slate-400 mb-2">{meta.masmorras.note}</p>
          <p className="text-[11px] font-bold text-emerald-200 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 mb-2">{meta.masmorras.order}</p>
          {'dailiesNote' in meta.masmorras && (
            <p className="text-[10px] text-slate-400 rounded-lg border border-stone-700 bg-stone-900/60 p-2.5 mb-3">{(meta.masmorras as { dailiesNote?: string }).dailiesNote}</p>
          )}
          <div className="space-y-2">
            {meta.masmorras.modes.map((m, i) => {
              const cc = m.ccId ? CC_DUNGEON_LIST.find(d => d.id === m.ccId) : null
              return (
                <div key={i} className="rounded-lg border border-stone-700 bg-stone-900/60 p-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base">{m.icon}</span>
                    <span className="text-xs font-black text-slate-100">{m.name}</span>
                    <Badge className="ml-auto text-[10px] bg-cyan-500/15 text-cyan-300 border-cyan-500/40">{m.cadence}</Badge>
                  </div>
                  <ul className="mt-2 space-y-1 text-[11px]">
                    <li className="text-slate-300"><b className="text-sky-300">O que pede:</b> {m.req}</li>
                    <li className="text-slate-300"><b className="text-amber-300">Paga no dia:</b> {m.gain}</li>
                    <li className="text-slate-300"><b className="text-emerald-300">Vale para a semana:</b> {m.weekly}</li>
                  </ul>
                  {m.tip && <p className="text-[10px] text-slate-400 mt-1.5">💡 {m.tip}</p>}
                  {m.scId && (
                    <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                      <p className="text-[10px] text-emerald-300/90 font-mono">⚡ Cenário "{m.scenario}" no DOMINUS — busca exaustiva para a comp exata deste modo</p>
                      <Button size="sm" variant="outline" className="h-6 text-[10px] border-emerald-500/40 text-emerald-300" onClick={() => goToDominus(m.scId || undefined)}>
                        {m.ccId ? '⚔️ medir no engine' : 'abrir cenário →'}
                      </Button>
                    </div>
                  )}
                  {cc && (
                    <details className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/5 open:border-amber-500/40">
                      <summary className="cursor-pointer select-none list-none px-2.5 py-2 text-[11px] font-black text-amber-300">
                        👥 Equipes da comunidade · 3 níveis de conta ({CC_META.updatedAt}) — abrir ▾
                      </summary>
                      <div className="px-2.5 pb-2.5 space-y-2">
                        <p className="text-[10px] text-slate-400"><b className="text-slate-200">Mecânica:</b> {cc.mechanic} · <b className="text-slate-200">Prêmio:</b> {cc.goal}</p>
                        {cc.tiers.map((t, ti) => {
                          const own = t.members.filter(mm => mm.id && ownedIds.includes(mm.id)).length
                          return (
                            <div key={ti} className="rounded border border-stone-700 bg-stone-900/60 p-2.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge className="text-[10px] bg-stone-700/40 text-slate-100 border-stone-600">{t.label}</Badge>
                                {t.mainPt && <span className="text-[10px] text-slate-400 font-bold">Main: {t.mainPt}</span>}
                                <span className="text-[10px] text-slate-500">Invocação: {t.summon}</span>
                                <span className={`ml-auto text-[10px] font-mono font-bold ${own > 0 ? 'text-emerald-300/90' : 'text-slate-500'}`}>{own}/{t.members.length} no seu pool</span>
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                                {t.members.map((mm, j) => {
                                  const n = mm.id ? NINJA_BY_ID[mm.id] : null
                                  const has = !!mm.id && ownedIds.includes(mm.id)
                                  if (n) {
                                    return (
                                      <span key={j} title={mm.note || n.namePt} className={`flex items-center gap-1 rounded-md border pl-0.5 pr-1.5 py-0.5 ${has ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-red-500/40 bg-red-500/5'}`}>
                                        <NinjaFace ninja={n} size={22} />
                                        <span className={`text-[10px] font-bold ${has ? 'text-emerald-200' : 'text-red-300'}`}>{has ? '✔' : '✖'} {n.namePt.split(' (')[0]}</span>
                                      </span>
                                    )
                                  }
                                  return (
                                    <span key={j} title={mm.note || 'fora do catálogo do engine'} className="rounded-md border border-red-500/40 bg-red-500/5 px-1.5 py-1 text-[10px] font-bold text-red-300">
                                      ✖ {mm.pt} (sem dados)
                                    </span>
                                  )
                                })}
                              </div>
                              <p className="text-[11px] text-slate-300 mt-1.5">{t.why}</p>
                              <p className="text-[10px] text-slate-600 font-mono mt-0.5">📍 {t.src}</p>
                            </div>
                          )
                        })}
                        {cc.extra && <p className="text-[10px] text-slate-300 rounded border border-cyan-500/20 bg-cyan-500/5 p-2">📌 {cc.extra}</p>}
                        <p className="text-[10px] text-slate-600 font-mono">Fonte: {CC_META.sourceLabel} · medidas no engine na aba DOMINUS (núcleo travado vs busca exaustiva)</p>
                      </div>
                    </details>
                  )}
                </div>
              )
            })}
          </div>
          <p className="text-[11px] text-amber-200/90 rounded-lg border border-amber-500/25 bg-amber-500/5 p-2.5 mt-3">
            ⏰ {meta.masmorras.resetNote}
          </p>
          <p className="text-xs text-slate-200 mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
            <b className="text-emerald-300">🎯 Veredito de investimento:</b> {meta.masmorras.verdict}
          </p>
        </CardContent>
      </Card>

      {/* PRIORIDADES DE INVESTIMENTO — quem buscar primeiro (comunidade set/2026) */}
      <Card className="bg-gradient-to-b from-purple-950/60 to-stone-900/70 border-purple-500/40">
        <CardContent className="p-4">
          <h3 className="font-black text-purple-300 tracking-widest text-base mb-1">{meta.investPriority.title}</h3>
          <p className="text-[11px] text-slate-400 mb-3">{meta.investPriority.note}</p>
          <div className="grid md:grid-cols-3 gap-2">
            {meta.investPriority.stages.map((st, i) => (
              <div key={i} className="rounded-lg border border-stone-700 bg-stone-900/60 p-3 space-y-2">
                <p className="text-xs font-black text-purple-200">{st.icon} {st.label}</p>
                {st.items.map((it, j) => {
                  const n = it.id ? NINJA_BY_ID[it.id] : null
                  return (
                    <div key={j} className="rounded border border-stone-800 bg-stone-950/40 p-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {n && <NinjaFace ninja={n} size={22} />}
                        <span className="text-[11px] font-bold text-slate-100">{it.name}</span>
                        <Badge className="ml-auto text-[10px] bg-purple-500/15 text-purple-300 border-purple-500/40">{it.tag}</Badge>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{it.why}</p>
                      {it.note && <p className="text-[10px] text-slate-600 mt-1 italic">⚙️ {it.note}</p>}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
          <div className="rounded-lg border border-cyan-500/25 bg-cyan-500/5 p-3 mt-3">
            <p className="text-[11px] font-black text-cyan-300 mb-1.5">🎫 {meta.investPriority.expedition.title}</p>
            <div className="space-y-1">
              {meta.investPriority.expedition.order.map((o, i) => {
                const n = o.id ? NINJA_BY_ID[o.id] : null
                return (
                  <div key={i} className="flex items-start gap-1.5 flex-wrap text-[11px]">
                    <span className="font-mono font-black text-cyan-200">{o.pos}</span>
                    {n && <NinjaFace ninja={n} size={20} />}
                    <span className="font-bold text-slate-100">{o.name}</span>
                    <span className="text-slate-400 min-w-0 flex-1">— {o.why}</span>
                    {o.note && <span className="text-[10px] text-slate-600 italic">⚙️ {o.note}</span>}
                  </div>
                )
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* REGRAS DE OURO DO RECURSO — f2pEconomy (32k, 220 pulls, Chōji, lojas...) */}
      <Card className="bg-stone-900/70 border-amber-500/25">
        <CardContent className="p-4">
          <h3 className="font-black text-amber-300 tracking-widest text-sm mb-1">💎 {meta.f2pEconomy.title}</h3>
          <p className="text-[11px] text-slate-400 mb-3">{meta.f2pEconomy.note}</p>
          <div className="grid md:grid-cols-2 gap-2">
            {meta.f2pEconomy.rules.map((r, i) => (
              <div key={i} className="rounded-lg border border-stone-700 bg-stone-900/60 p-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-[11px] font-bold text-slate-100">{r.name}</p>
                  <Badge className={`ml-auto text-[10px] border ${r.priority === 'crítica'
                    ? 'bg-red-500/15 text-red-300 border-red-500/40'
                    : r.priority === 'alta'
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                      : 'bg-slate-500/15 text-slate-300 border-slate-500/40'}`}>{r.priority}</Badge>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{r.detail}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Painel de eventos */}
      <Card className="bg-stone-900/70 border-stone-700/60">
        <CardContent className="p-4">
          <h3 className="font-black text-slate-100 text-sm mb-1">📅 Eventos da semana do servidor</h3>
          <p className="text-[11px] text-slate-500 mb-3">
            conf = <span className="text-emerald-400">oficial</span> ou <span className="text-amber-400">padrão</span> (confirme no anúncio semanal)
          </p>
          <div className="space-y-2">
            {meta.events.map((e, i) => (
              <div key={i} className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="text-[10px] font-black border-stone-600 text-slate-300">{e.day}</Badge>
                  <p className="text-sm font-bold text-slate-100">{e.name}</p>
                  <Badge className={`text-[10px] ${e.conf === 'oficial'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/40'} border`}>
                    {e.conf}
                  </Badge>
                </div>
                <p className="text-xs text-slate-400 mt-1 font-mono">
                  🇨🇳 {e.cn} <span className="text-emerald-400">→</span> 🇧🇷 {e.br}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">{e.tip}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* CDKeys — modelo de janela */}
      <Card className="bg-stone-900/70 border-amber-500/20">
        <CardContent className="p-4">
          <h3 className="font-black text-amber-300 tracking-widest text-sm mb-1">🎁 CDKEYS — janelas ativas</h3>
          <p className="text-[11px] text-slate-500 mb-3">
            Códigos nascem SÓ no canal oficial do WeChat (火影忍者忍者新世代) após cada manutenção com queda (~12:00 CN / 01:00 BR) e morrem no prazo · 1 resgate por conta.
          </p>
          <div className="grid md:grid-cols-2 gap-2 mb-3 [&>*]:min-w-0">
            {meta.cdkeys.activeWindows.map((w, i) => (
              <div key={i} className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 min-w-0 break-words">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-black text-amber-200 text-sm">{w.label}</span>
                  <Badge className={`text-[10px] border ${w.status.includes('ATIVA') ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' : 'bg-slate-500/15 text-slate-300 border-slate-500/40'}`}>{w.status}</Badge>
                </div>
                <p className="text-xs text-slate-300 mt-1.5">{w.reward}</p>
                <p className="text-[11px] text-slate-400 mt-1 font-mono">🇨🇳 vale até {w.validUntilCn} <span className="text-emerald-400">→</span> 🇧🇷 até {w.validUntilBr}</p>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-400 mb-3">
            📍 Resgatar: no jogo, <b className="text-slate-200">Benefícios (福利) → Centro de Trocas (兑换中心)</b> · ou no site oficial de CDK (servidor + personagem + código).
          </p>
          <div className="flex gap-2 flex-wrap">
            {meta.cdkeys.officialChannels.map((o, i) => (
              <a key={i} href={o.url} target="_blank" rel="noopener noreferrer">
                <Button size="sm" variant="outline" className="border-cyan-500/40 text-cyan-300 text-[11px]">
                  🔗 {o.name}
                </Button>
              </a>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Calendário de lançamentos */}
      <Card className="bg-stone-900/70 border-purple-500/20">
        <CardContent className="p-4">
          <h3 className="font-black text-purple-300 tracking-widest text-sm mb-1">🚀 {meta.releaseCalendar.title}</h3>
          <p className="text-[11px] text-slate-500 mb-3">{meta.releaseCalendar.note}</p>
          <div className="space-y-1.5">
            {meta.releaseCalendar.entries.map((e, i) => (
              <div key={i} className="flex items-center gap-2 rounded border border-stone-800 bg-stone-900/50 px-2.5 py-1.5 flex-wrap">
                <code className="font-mono text-[11px] text-purple-300">{e.date}</code>
                <GradeDot grade={e.grade} />
                <span className="text-xs font-bold text-slate-100">{e.pt}</span>
                <span className="text-[10px] text-slate-500">{e.cn}</span>
                <Badge variant="outline" className="ml-auto text-[10px] border-stone-600 text-slate-400">{e.how}</Badge>
                <span className={`text-[10px] font-black font-mono ${e.status.includes('PRÓXIMO') ? 'text-purple-300' : e.status.includes('AO VIVO') ? 'text-emerald-300' : 'text-slate-600'}`}>{e.status}</span>
              </div>
            ))}
          </div>
          <ul className="mt-3 space-y-1">
            {meta.releaseCalendar.pattern.slice(0, 3).map((p, i) => (
              <li key={i} className="text-[11px] text-slate-400 flex gap-1.5"><span className="text-purple-400">▸</span>{p}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* WAVE NOVA — kits mapeados (colapsado por padrão) */}
      <Card className="bg-stone-900/70 border-red-500/25">
        <CardContent className="p-4">
          <h3 className="font-black text-red-300 tracking-widest text-sm mb-1">🔥 {meta.newNinjas.title}</h3>
          <p className="text-[11px] text-slate-500 mb-3">{meta.newNinjas.note}</p>
          <div className="space-y-2">
            {meta.newNinjas.ninjas.map((n) => (
              <details key={n.id} className="group rounded-lg border border-stone-700 bg-stone-800/40 open:border-red-500/40">
                <summary className="cursor-pointer list-none px-3 py-2.5 flex items-center gap-2 flex-wrap">
                  <GradeDot grade={n.grade} />
                  <span className="text-sm font-black text-slate-100">{n.pt}</span>
                  <span className="text-[10px] text-slate-500">{n.cn}</span>
                  <Badge variant="outline" className="text-[10px] border-red-500/40 text-red-300">{n.element}</Badge>
                  <Badge variant="outline" className="text-[10px] border-stone-600 text-slate-400">{n.release}</Badge>
                  <span className="ml-auto text-[10px] font-mono text-red-300/70 group-open:hidden">abrir kit ▾</span>
                </summary>
                <div className="px-3 pb-3">
                  <p className="text-[11px] text-slate-400 font-mono mb-2">📍 {n.how}</p>
                  <p className="text-xs text-red-200/90 bg-red-500/5 border border-red-500/20 rounded p-2 mb-2">{n.verdict}</p>
                  <div className="space-y-1">
                    {n.kit.map((k, j) => (
                      <div key={j} className="rounded border border-stone-800 bg-stone-900/60 px-2.5 py-1.5">
                        <p className="text-xs font-bold text-slate-200">
                          <Badge variant="outline" className="mr-1.5 text-[10px] border-stone-600 text-slate-400">{k.slot}</Badge>{k.name}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{k.des}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </details>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Ranking de mains */}
      <Card className="bg-stone-900/70 border-emerald-500/20">
        <CardContent className="p-4">
          <h3 className="font-black text-emerald-300 tracking-widest text-sm mb-3">👑 RANKING DE MAINS</h3>
          <div className="space-y-2">
            {meta.mains.map((m, i) => {
              const l = LEADER_BY_ID[m.id]
              return (
                <div key={m.id} className={`rounded-lg border p-3 ${i === 0 ? 'border-amber-400/50 bg-amber-500/5' : 'border-stone-700 bg-stone-800/40'}`}>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-black text-lg text-slate-500">#{i + 1}</span>
                    {l && <img src={leaderAvatarUrl(l.id)} alt={m.namePt} className="w-10 h-10 rounded-lg border border-stone-600 object-cover" />}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-100">{m.namePt}</p>
                      <p className="text-[10px] font-black tracking-wider text-amber-300">{m.verdict}</p>
                    </div>
                    <div className="ml-auto">
                      <div className="text-center">
                        <p className="text-[10px] text-slate-500 uppercase">Overall</p>
                        <p className="font-mono font-black text-emerald-300">{m.overall.toFixed(1)}</p>
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2">{m.why}</p>
                </div>
              )
            })}
          </div>
          <p className="text-xs text-slate-300 mt-3 rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3">
            <b className="text-emerald-300">Resumo:</b> comece com <b>Terra</b> (PvE mais barato), migre para <b>Raio</b> quando tiver carries de burst — é o main do meta.
          </p>
        </CardContent>
      </Card>

      {/* PROGRESSÃO & GUILDA — caminho de CP + chefes de guilda */}
      <Card className="bg-stone-900/70 border-cyan-500/20">
        <CardContent className="p-4">
          <h3 className="font-black text-cyan-300 tracking-widest text-sm mb-1">{meta.progressao.title}</h3>
          <p className="text-[11px] text-slate-400 mb-3">{meta.progressao.note}</p>
          <div className="space-y-1.5 mb-3">
            {meta.progressao.cpPath.map((c, i) => (
              <div key={i} className="flex items-start gap-2 rounded border border-stone-800 bg-stone-900/50 px-2.5 py-1.5">
                <span className="font-mono font-black text-cyan-300 text-xs mt-0.5">{c.step}</span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-100">{c.name}</p>
                  <p className="text-[11px] text-slate-400">{c.detail}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-purple-200/90 rounded border border-purple-500/25 bg-purple-500/5 p-2 mb-3">{meta.progressao.sets}</p>
          {meta.progressao.growthAxes && meta.progressao.growthAxes.length > 0 && (
            <>
              <p className="text-[11px] font-black text-slate-200 mb-1.5">🧬 OS 5 EIXOS DE CRESCIMENTO DE CADA CARTA (fontes CN oficiais)</p>
              <div className="grid md:grid-cols-2 gap-1.5 mb-3">
                {meta.progressao.growthAxes.map((g, i) => (
                  <div key={i} className="rounded border border-stone-800 bg-stone-900/50 px-2.5 py-1.5">
                    <p className="text-xs font-bold text-sky-200">{g.axis}</p>
                    <p className="text-[11px] text-slate-400">{g.detail}</p>
                  </div>
                ))}
              </div>
            </>
          )}
          {meta.progressao.accountBonus && meta.progressao.accountBonus.length > 0 && (
            <>
              <p className="text-[11px] font-black text-slate-200 mb-1.5">🏦 BÔNUS DE CONTA — somam no esquadrão INTEIRO (8 sistemas)</p>
              <div className="grid md:grid-cols-2 gap-1.5 mb-3">
                {meta.progressao.accountBonus.map((s, i) => (
                  <div key={i} className="rounded border border-stone-800 bg-stone-900/50 px-2.5 py-1.5">
                    <p className="text-xs font-bold text-amber-200">{s.sys}</p>
                    <p className="text-[11px] text-slate-400">{s.detail}</p>
                  </div>
                ))}
              </div>
            </>
          )}
          {meta.progressao.invariance && (
            <p className="text-[11px] text-emerald-200 rounded border border-emerald-500/30 bg-emerald-500/10 p-2.5 mb-2">🧮 {meta.progressao.invariance}</p>
          )}
          {meta.progressao.printCalibration && (
            <p className="text-[11px] text-cyan-200/90 rounded border border-cyan-500/25 bg-cyan-500/5 p-2.5 mb-3">📸 {meta.progressao.printCalibration}</p>
          )}
          {gatoCurve && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5 mb-3">
              <p className="text-[11px] font-black text-amber-200 mb-1">📊 CURVA DOS CHEFES — GATO ABSORVIDO</p>
              <p className="text-[11px] text-amber-100/85 leading-relaxed">🐱 Menu (29/09): 3 faixas de conta (37 / 47 / 59) × 3 dificuldades (普通 Normal · 困难 Dourado · 极限 Extremo) + 2 infinitos (无限 respawn · 炼狱 combo +40% e abate = +1 普攻) · 2 entradas/dia · perseguição +1000% · 东珠 +20%/+100%.</p>
              <p className="text-[11px] text-amber-100/85 leading-relaxed mt-1 mb-1">📈 HP REAL (pack 2, 29/09) — o alvo da régua:</p>
              <div className="flex flex-wrap gap-1.5 mb-1.5">
                {GATO_HP_ORDEM.filter(k => typeof gatoHp[k] === 'number').map(k => {
                  const [tier, cor] = k.split('/')
                  const flag = gatoRevisar.includes(k) ? ' ⚠' : ''
                  return (
                    <span key={k} className={`text-[10px] font-mono rounded px-1.5 py-0.5 border ${GATO_COR_CLS[cor] ?? 'text-slate-300 border-stone-600'}`}>
                      {tier} {GATO_COR_PT[cor] ?? cor} · {(gatoHp[k] as number).toLocaleString('pt-BR')}{flag}
                    </span>
                  )
                })}
                {['infinito', 'purgatorio'].filter(k => typeof gatoHp[k] === 'number').map(k => (
                  <span key={k} className="text-[10px] font-mono rounded px-1.5 py-0.5 border text-amber-300 border-amber-500/40">
                    {k === 'infinito' ? '无限' : '炼狱'} · {(gatoHp[k] as number).toLocaleString('pt-BR')}
                  </span>
                ))}
              </div>
              <p className="text-[10px] text-amber-100/60 leading-relaxed">37 é aritmética limpa (9.000 × 7/8/9) · 47 sem passo único · ✅ 59 Dourado = 188.000 confirmado pelo jogador (o print de 160k era o roxo repetido) · ⚠ migrou para o 59 EXTREMO (padrão sugere ~215k+, não inventar) · ∞ 无限: renasce MAIS FORTE a cada abate (220k = HP inicial).</p>
              <p className="text-[11px] text-amber-100/85 leading-relaxed">⚖️ Escala absoluta: top1 do servidor no 炼狱 = 65.9亿 · seus recordes: 炼狱 9487.3万 · 无限 2964.2万.</p>
              <p className="text-[11px] text-amber-100/60 leading-relaxed">⏳ FALTA: âncora de conta (1 tela de status por conta) → HP real × âncora = viabilidade absoluta (turnos até matar).</p>
            </div>
          )}
          {petTrials && (
            <div className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-2.5 mb-3">
              <p className="text-[11px] font-black text-sky-200 mb-1">🐾 PROVAÇÃO DAS INVOCAÇÕES (通灵兽试炼) — ESTRUTURA ABSORVIDA</p>
              <p className="text-[11px] text-sky-100/85 leading-relaxed">3 provas de 7 rodadas: 🐸 体术 dano (estrelas nv5: 52k/108k/160k — popup absorvido 29/09) · 🐍 追打 PERSEGUIÇÕES (60/120/180) · 🐌 异常 ESTADOS (70/150/220) — dificuldade selecionável, marcos 25/50/75/100%, botão 扫荡 nos popups.</p>
              <p className="text-[11px] text-emerald-200/90 leading-relaxed">💡 Perseguições e estados são ESTRUTURAIS (contagem do kit) — o engine pode prever essas estrelas SEM dado de conta; a prova de dano espera a âncora.</p>
              <p className="text-[10px] text-sky-100/60 leading-relaxed">⏳ falta: níveis de dificuldade além do 5.</p>
            </div>
          )}
          {summonsInfo && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2.5 mb-3">
              <p className="text-[11px] font-black text-emerald-200 mb-1">🔮 INVOCAÇÕES (通灵兽) — BASE OFICIAL NO ENGINE + TELA ABSORVIDA</p>
              <p className="text-[11px] text-emerald-100/85 leading-relaxed">✅ DOR RESOLVIDA: a API oficial (tls_list/list.json) traz as 12 clássicas (6S/5A/1B) com as 4 skills COMPLETAS cada — salvas em summons_official.json; NÃO precisa mais print habilidade por habilidade para as clássicas. As NOVAS (深作, 蛤蟆寅, panda…) não estão na API → 1 print de long-press por invocação nova.</p>
              <p className="text-[11px] text-emerald-100/85 leading-relaxed">🎮 Tela (29/09): ordenar por raridade/追打/造成 · skills só por LONG-PRESS (limitação do jogo) · fragments S 0/40 · 9 S ainda não convocadas · 深作 2★, 蛤蟆寅 2★, 小蛞蝓 4★ de 6.</p>
              <p className="text-[11px] text-amber-200/90 leading-relaxed">⚖️ REGRA DE OURO confirmada pela tela: &lsquo;cada invocação dá bônus a TODOS os ninjas em campo&rsquo; = multiplicador UNIFORME → não muda a ESCOLHA (invariância), entra no k da conta.</p>
            </div>
          )}
          {chainCalib && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2.5 mb-3">
              <p className="text-[11px] font-black text-emerald-200 mb-1">🧩 AUTO-DERIVAÇÃO v7.30 — o motor fecha as próprias peças (banco oficial + lógica, sem print)</p>
              <p className="text-[10px] text-emerald-100/60 leading-relaxed mb-1">“{derivations.diretiva}” · fonte: {derivations.fontePrincipal}</p>
              {derivations.derivacoes.map((d, i) => (
                <div key={i} className="mb-1.5">
                  <p className="text-[11px] text-emerald-200/95 leading-relaxed">🔸 <b>{d.pendencia}</b> → {d.resultado}</p>
                  <p className="text-[10px] text-emerald-100/70 leading-relaxed">📋 {d.evidencia}</p>
                  <p className="text-[10px] text-emerald-100/70 leading-relaxed">⚙️ {d.mecanica}</p>
                  <p className="text-[10px] text-amber-200/70 leading-relaxed">🧪 {d.prova}</p>
                </div>
              ))}
              <p className="text-[10px] text-red-100/60 leading-relaxed">⏳ Restante: banda do dano absoluto (âncora k — a ordem das comps já é invariante) · 59 EXTREMO do Gato (cosmético).</p>
            </div>
          )}
          {comboDeriv && (
            <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/5 p-2.5 mb-3">
              <p className="text-[11px] font-black text-cyan-200 mb-1">🎮 ESTUDO DOS SIMULADORES (v7.31-SIM-REF) — 连击-link: 59 ninjas + 火主 entram no quebra-cabeça</p>
              <p className="text-[10px] text-cyan-100/60 leading-relaxed mb-1">🔍 {comboDeriv.inspiracao} · {comboDeriv.fonte}</p>
              <p className="text-[11px] text-cyan-100/90 leading-relaxed">🔸 GATILHO de combo (追打[N连击]): dispara quando o contador DA RODADA atinge N — <b>{comboDeriv.fixed.length}</b> limiares corrigidos/derivados do texto oficial (o scrape colapsava tudo em combo10; o jogo tem 5/10/15/20/25/30) + {comboDeriv.verified} verificados.</p>
              <p className="text-[11px] text-cyan-100/90 leading-relaxed">🔸 GANHO de combo ([N连击] no efeito): o golpe INJETA N hits (八卦六十四掌 = 16) — {comboDeriv.gains.length} chases + {comboDeriv.ninja_gains} normais/místicas.</p>
              <p className="text-[11px] text-cyan-200/95 leading-relaxed">🔸 PAR DO 火主 desenhado pelo próprio jogo: 苍炎术 [10连击] alimenta 凤仙火之术 追打[10连击] — o motor agora fecha esses pares (R10/R10b: fila de eventos).</p>
              <p className="text-[10px] text-amber-200/70 leading-relaxed">🧪 Prova: proof_v731 — 11.111.926 asserções · 0 falhas · motor ≡ referência independente com fila (410.400 builds + 1.540 no pool de combo) · batalha real muda (cadeia 15 vs 10 elos).</p>
            </div>
          )}
          {chainCalib && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2.5 mb-3">
              <p className="text-[11px] font-black text-emerald-200 mb-1">🧪 CALIBRAÇÃO DE CADEIA — RESOLVIDA: o motor reproduz o jogo 12/12 (rodapés 追打详情 29/09)</p>
              {chainCalib.regras.map((r, i) => (
                <p key={i} className="text-[11px] text-emerald-100/85 leading-relaxed">⚙️ {r}</p>
              ))}
              {chainCalib.validacao.map((v, i) => (
                <p key={i} className="text-[11px] text-emerald-200/90 leading-relaxed">✓ {v}</p>
              ))}
              <p className="text-[11px] text-amber-200/90 leading-relaxed mt-1">💡 Hipótese do clone (v7.25) substituída: a divergência era ordem de chase + queda do 击退 + normais de Sasuke/Temari — sem clones. {chainCalib.diagnosticoAnterior[1]}</p>
              <p className="text-[10px] text-red-100/60 leading-relaxed">⏳ {chainCalib.revisar.join(' · ')}.</p>
            </div>
          )}
          <p className="text-[11px] font-black text-slate-200 mb-1.5">🐉 CHEFES DE GUILDA — cada um pontua diferente</p>
          <div className="grid md:grid-cols-3 gap-2">
            {meta.progressao.guildBosses.map((b, i) => (
              <div key={i} className="rounded-lg border border-stone-700 bg-stone-900/60 p-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-[11px] font-bold text-slate-100">{b.boss}</p>
                  <Badge className="ml-auto text-[10px] bg-cyan-500/15 text-cyan-300 border-cyan-500/40">{b.goal}</Badge>
                </div>
                <p className="text-[11px] text-slate-300 mt-1"><b className="text-emerald-300">Time:</b> {b.team}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{b.comp}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Rotina semanal */}
      <Card className="bg-stone-900/70 border-stone-700/60">
        <CardContent className="p-4">
          <h3 className="font-black text-slate-100 text-sm mb-3">⏱️ CHECKLIST SEMANAL — a rotina que paga</h3>
          <ul className="space-y-1.5">
            {meta.f2pEconomy.weeklyChecklist.map((c, i) => (
              <li key={i} className="text-[11px] text-slate-300 flex gap-1.5"><span className="text-emerald-400">▸</span>{c}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Fontes oficiais — botões compactos */}
      <Card className="bg-stone-900/70 border-stone-700/60">
        <CardContent className="p-4">
          <h3 className="font-black text-slate-100 text-sm mb-3">📡 Fontes oficiais</h3>
          <div className="flex gap-2 flex-wrap">
            {meta.sources.map((s, i) => (
              <a key={i} href={s.url} target="_blank" rel="noopener noreferrer" title={s.desc}>
                <Badge variant="outline" className={`text-[10px] font-black cursor-pointer hover:opacity-80 ${TAG_STYLE[s.tag] || TAG_STYLE.GUIAS}`}>
                  {s.name}
                </Badge>
              </a>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function GradeDot({ grade }: { grade: string }) {
  const style: Record<string, string> = {
    SS: 'bg-gradient-to-br from-amber-500 to-red-500 text-white',
    S: 'bg-gradient-to-br from-yellow-400 to-amber-500 text-black',
    A: 'bg-gradient-to-br from-purple-500 to-cyan-500 text-white',
    B: 'bg-gradient-to-br from-slate-500 to-slate-600 text-white',
  }
  return (
    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${style[grade] || style.B}`}>{grade}</span>
  )
}
