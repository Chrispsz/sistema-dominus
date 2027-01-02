'use client'
// ============================================================
// SISTEMA DOMINUS — INTEL (enxuta, tool-first)
// Blocos acionáveis: relógio, masmorras & renda, prioridades de
// investimento, regras de recurso, eventos, CDKeys, calendário,
// wave nova, ranking de mains, progressão & guilda, checklist e fontes.
// ============================================================
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import intelJson from '@/data/intel.json'
import bossProgressionJson from '@/data/boss_progression.json'
import ccJson from '@/data/community_comps.json'
import { leaderAvatarUrl, LEADER_BY_ID, NINJA_BY_ID } from '@/lib/nol'
import { ptSkillName, ptSkillDes } from '@/lib/skillTranslate'
import { NinjaFace, Chip, SumHead } from './ui-bits'

interface IntelEvent { day: string; name: string; cn: string; br: string; conf: string; tip: string }
interface IntelSource { name: string; url: string; desc: string; tag: string }
interface MainEntry {
  id: string; namePt: string; verdict: string; overall: number; f2p: number
  role: string; why: string; signature: string
}
interface CCMember { id: string | null; pt: string; note?: string }
interface CCTier { label: string; mainId: string | null; mainPt: string | null; members: CCMember[]; summon: string; why: string; src: string }
interface CCDungeon { id: string; icon: string; pt: string; scenarioHint: string; goal: string; mechanic: string; tiers: CCTier[]; extra?: string }
const CC_META_WASH = ccJson as unknown as { updatedAt: string; sourceLabel: string; dungeons: CCDungeon[] }

// v7.38 — wash CN->PT no ingest: dados sincronizados pelo worker chegam com
// referências CN (eventos, kits); o site exibe 100% PT-BR sem editar o JSON.
// v8.3 — sem emoji decorativo vindo do JSON (★ e ✓/✗ são símbolos de avaliação e ficam)
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}](?:\uFE0F|\u200D[\u{1F300}-\u{1FAFF}])?/gu
const wash = (t: string): string =>
  ptSkillDes(ptSkillName(t))
    .replace(EMOJI_RE, '')
    .replace(/\(([^()]*[\u4e00-\u9fff][^()]*)\)/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\b([\wÀ-ÿ]{3,}) \1\b/g, '$1')
    .replace(/\b([\wÀ-ÿ][\wÀ-ÿ ]*?) \(\1\)/g, '$1')
    .replace(/\b([\wÀ-ÿ][\wÀ-ÿ ]{2,}?) \(([^()]+)\)/g, (m: string, pre: string, inner: string) => {
      const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, '')
      return norm(pre) === norm(inner) || pre.includes(inner) ? pre.trim() : m
    })
    .trim()

const deepWash = (x: unknown): unknown => {
  if (typeof x === 'string') return wash(x)
  if (Array.isArray(x)) return x.map(deepWash)
  if (x && typeof x === 'object') {
    const o: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(x as Record<string, unknown>)) o[k] = deepWash(v)
    return o
  }
  return x
}
const CC_META = deepWash(CC_META_WASH) as unknown as { updatedAt: string; sourceLabel: string; dungeons: CCDungeon[] }
const CC_DUNGEON_LIST = CC_META.dungeons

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

  const meta = deepWash(intelJson) as unknown as {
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
      accountBonus?: { sys: string; detail: string }[]
    }
  }

  const gatoCurve = (bossProgressionJson as { gato?: Record<string, unknown> }).gato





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
    <div className="space-y-5">
      {/* Relógios + resets */}
      <Card className="panel">
        <CardContent className="p-5">
          <h3 className="h-card mb-3">Relógio CN ↔ Brasília</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="tile p-3 text-center border-cyan-400/25 bg-cyan-500/[0.04]">
              <p className="h-overline text-cyan-400/90 whitespace-nowrap">China (UTC+8)</p>
              <p className="font-mono text-2xl font-semibold text-cyan-200 tabular-nums">{now?.cn ?? '--:--:--'}</p>
            </div>
            <div className="tile p-3 text-center border-orange-400/25 bg-orange-500/[0.04]">
              <p className="h-overline text-orange-400/90 whitespace-nowrap">Brasília (UTC-3)</p>
              <p className="font-mono text-2xl font-semibold text-orange-200 tabular-nums">{now?.br ?? '--:--:--'}</p>
            </div>
          </div>
          <p className="text-xs text-zinc-400 mt-3">
            BR = CN − 11h · Reset diário <b className="text-cyan-300">{meta.dailyReset.cn} CN</b> ={' '}
            <b className="text-orange-300">{meta.dailyReset.br} BR</b> (energias/dailies) · Reset semanal segunda {meta.weeklyReset.cn} CN.
          </p>
          {/* v8.0 — cadência dos anúncios colapsada por padrão: é referência,
              não leitura diária (menos parede de texto no Intel). */}
          <details className="tile p-3 mt-3 group">
            <SumHead className="!text-[11px] py-0" label={<span className="text-[11px]">Cadência dos anúncios oficiais (CN × BRT)</span>} />
            <div className="space-y-1 mt-2">
              <p className="text-[11px] leading-relaxed">
                <span className="text-zinc-500 font-bold">terça · canal QQ</span>
                <span className="text-cyan-300 font-mono ml-2">terça 10:00 CN</span>
                <span className="text-orange-300 font-mono ml-2">= segunda 23:00 BRT</span>
              </p>
              <p className="text-[11px] leading-relaxed">
                <span className="text-zinc-500 font-bold">quinta · canal WeChat</span>
                <span className="text-cyan-300 font-mono ml-2">quinta 10:00 CN</span>
                <span className="text-orange-300 font-mono ml-2">= quarta 23:00 BRT</span>
              </p>
              <p className="text-[10px] text-zinc-500 mt-2">
                RESSALVA: este é o ritmo da Tencent no servidor oficial. Servidor privado abre quando o OPERADOR quer —
                não é previsível por calendário; o anúncio de dez/2026 existe (pub. 30/11, live 18/12) e a 合服 de 28/12 reseta o ranking.
              </p>
            </div>
          </details>
        </CardContent>
      </Card>

      {/* MASMORRAS & RENDA — cada modo UMA vez (fusão v7.6: cadeia + abundância) */}
      <Card className="panel">
        <CardContent className="p-5">
          <h3 className="h-card mb-1">{meta.masmorras.title}</h3>
          <p className="t-dim mb-2 line-clamp-2" title={meta.masmorras.note}>{meta.masmorras.note}</p>
          {/* v8.2 — ordem do dia: lista numerada no mobile (1 por linha), fluxo com setas no desktop */}
          <div className="rounded-lg border border-orange-500/30 bg-orange-500/10 px-3 py-2 mb-2 grid grid-cols-1 sm:grid-cols-[auto_1fr_auto] sm:items-center gap-x-3 gap-y-1.5">
            <p className="h-overline text-orange-300 !text-[10px]">Ordem do dia</p>
            <ol className="flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-y-1">
              {['Gato (ryos)', 'Lobo (comida)', 'Ninjas (fragmentos)', 'Diárias', 'Nove-Caudas 2×'].map((step, i) => (
                <li key={step} className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-4 shrink-0 rounded bg-orange-500/20 text-[10px] font-mono text-orange-200 inline-flex items-center justify-center">{i + 1}</span>
                  <span className="text-[11px] font-bold text-orange-200">{step}</span>
                  {i < 4 && <span className="hidden sm:inline text-orange-400/70 text-[10px] ml-1.5 mr-0.5">→</span>}
                </li>
              ))}
            </ol>
            <p className="text-[10px] text-orange-200/60 sm:text-right">~15 min</p>
          </div>
          <details className="mb-2">
            <SumHead className="!text-[10px] py-0.5" label={<span className="text-[10px] text-zinc-400">como rodar cada passo</span>} open="detalhes" />
            <p className="t-dim mt-1">{meta.masmorras.order}</p>
          </details>
          {'dailiesNote' in meta.masmorras && (
            <p className="text-[10px] text-zinc-400 tile p-2.5 mb-3 line-clamp-2" title={(meta.masmorras as { dailiesNote?: string }).dailiesNote}>{(meta.masmorras as { dailiesNote?: string }).dailiesNote}</p>
          )}
          <div className="space-y-2">
            {meta.masmorras.modes.map((m, i) => {
              const cc = m.ccId ? CC_DUNGEON_LIST.find(d => d.id === m.ccId) : null
              return (
                <div key={i} className="tile p-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-zinc-100">{m.name}</span>
                    <Chip tone="cool" className="ml-auto">{m.cadence.replace(/ \((\d+) turnos\)/g, '·$1t')}</Chip>
                  </div>
                  <ul className="mt-2 space-y-1 text-[11px]">
                    <li className="text-zinc-300 line-clamp-2" title={m.req}><b className="text-sky-300">O que pede:</b> {m.req}</li>
                    <li className="text-zinc-300 line-clamp-2" title={m.gain}><b className="text-amber-300">Paga no dia:</b> {m.gain}</li>
                    <li className="text-zinc-300 line-clamp-2" title={m.weekly}><b className="text-orange-300">Vale para a semana:</b> {m.weekly}</li>
                  </ul>
                  {m.tip && <p className="text-[10px] text-zinc-400 mt-1.5">{m.tip}</p>}
                  {m.scId && (
                    <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] text-orange-300/90 font-mono truncate">"{m.scenario}" no DOMINUS</span>
                      <button className="btn-ghost !py-1 !text-[10px] ml-auto shrink-0" onClick={() => goToDominus(m.scId || undefined)}>
                        {m.ccId ? 'medir no engine' : 'abrir cenário →'}
                      </button>
                    </div>
                  )}
                  {cc && (
                    <details className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/5 open:border-amber-500/40">
                      <summary className="cursor-pointer select-none list-none px-2.5 py-2 text-[11px] font-semibold text-amber-300">
                        Equipes da comunidade · 3 níveis de conta ({CC_META.updatedAt}) — abrir ▾
                      </summary>
                      <div className="px-2.5 pb-2.5 space-y-2">
                        <p className="text-[10px] text-zinc-400"><b className="text-zinc-200">Mecânica:</b> {cc.mechanic} · <b className="text-zinc-200">Prêmio:</b> {cc.goal}</p>
                        {cc.tiers.map((t, ti) => {
                          const own = t.members.filter(mm => mm.id && ownedIds.includes(mm.id)).length
                          return (
                            <div key={ti} className="rounded border border-white/10 bg-white/[0.02] p-2.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Chip>{t.label}</Chip>
                                {t.mainPt && <span className="text-[10px] text-zinc-400 font-bold">Main: {t.mainPt}</span>}
                                <span className="text-[10px] text-zinc-500">Invocação: {t.summon}</span>
                                <span className={`ml-auto text-[10px] font-mono font-bold ${own > 0 ? 'text-orange-300/90' : 'text-zinc-500'}`}>{own}/{t.members.length} no seu pool</span>
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                                {t.members.map((mm, j) => {
                                  const n = mm.id ? NINJA_BY_ID[mm.id] : null
                                  const has = !!mm.id && ownedIds.includes(mm.id)
                                  if (n) {
                                    return (
                                      <span key={j} title={mm.note || n.namePt} className={`flex items-center gap-1 rounded-md border pl-0.5 pr-1.5 py-0.5 ${has ? 'border-orange-500/40 bg-orange-500/5' : 'border-red-500/40 bg-red-500/5'}`}>
                                        <NinjaFace ninja={n} size={22} />
                                        <span className={`text-[10px] font-bold ${has ? 'text-orange-200' : 'text-red-300'}`}>{has ? '✓' : '✗'} {n.namePt.split(' (')[0]}</span>
                                      </span>
                                    )
                                  }
                                  return (
                                    <span key={j} title={mm.note || 'fora do catálogo do engine'} className="rounded-md border border-red-500/40 bg-red-500/5 px-1.5 py-1 text-[10px] font-bold text-red-300">
                                      {mm.pt} (sem dados)
                                    </span>
                                  )
                                })}
                              </div>
                              <p className="text-[11px] text-zinc-300 mt-1.5">{t.why}</p>
                              <p className="text-[10px] text-zinc-600 font-mono mt-0.5">{t.src}</p>
                            </div>
                          )
                        })}
                        {cc.extra && <p className="text-[10px] text-zinc-300 rounded border border-cyan-500/20 bg-cyan-500/5 p-2">{cc.extra}</p>}
                        <p className="text-[10px] text-zinc-600 font-mono">Fonte: {CC_META.sourceLabel} · medidas no engine na aba DOMINUS (núcleo travado vs busca exaustiva)</p>
                      </div>
                    </details>
                  )}
                </div>
              )
            })}
          </div>
          <p className="text-[11px] text-amber-200/90 rounded-lg border border-amber-500/25 bg-amber-500/5 p-2.5 mt-3 line-clamp-2" title={meta.masmorras.resetNote}>
            {meta.masmorras.resetNote}
          </p>
          <p className="text-xs text-zinc-200 mt-3 rounded-lg border border-orange-500/30 bg-orange-500/5 p-3 line-clamp-3" title={meta.masmorras.verdict}>
            <b className="text-orange-300">Veredito de investimento:</b> {meta.masmorras.verdict}
          </p>
        </CardContent>
      </Card>

      {/* PRIORIDADES DE INVESTIMENTO — quem buscar primeiro (comunidade set/2026) */}
      <Card className="panel">
        <CardContent className="p-5">
          <h3 className="h-card mb-1">{meta.investPriority.title}</h3>
          <p className="t-dim mb-3 line-clamp-2" title={meta.investPriority.note}>{meta.investPriority.note}</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {meta.investPriority.stages.map((st, i) => (
              <div key={i} className="tile p-3 space-y-2">
                <p className="text-xs font-semibold text-purple-200">{st.icon} {st.label}</p>
                {st.items.map((it, j) => {
                  const n = it.id ? NINJA_BY_ID[it.id] : null
                  return (
                    <div key={j} className="rounded border border-white/[0.06] bg-black/30 p-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {n && <NinjaFace ninja={n} size={22} />}
                        <span className="text-[11px] font-bold text-zinc-100">{it.name}</span>
                        <Chip tone="mind" className="ml-auto">{it.tag}</Chip>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2" title={it.why}>{it.why}</p>
                      {it.note && <p className="text-[10px] text-zinc-600 mt-1 italic">{it.note}</p>}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
          <div className="rounded-lg border border-cyan-500/25 bg-cyan-500/5 p-3 mt-3">
            <p className="text-[11px] font-semibold text-cyan-300 mb-1.5">{meta.investPriority.expedition.title}</p>
            <div className="space-y-1">
              {meta.investPriority.expedition.order.map((o, i) => {
                const n = o.id ? NINJA_BY_ID[o.id] : null
                return (
                  <div key={i} className="flex items-start gap-1.5 flex-wrap text-[11px]">
                    <span className="font-mono font-semibold text-cyan-200">{o.pos}</span>
                    {n && <NinjaFace ninja={n} size={20} />}
                    <span className="font-bold text-zinc-100">{o.name}</span>
                    <span className="text-zinc-400 min-w-0 flex-1">— {o.why}</span>
                    {o.note && <span className="text-[10px] text-zinc-600 italic">{o.note}</span>}
                  </div>
                )
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* REGRAS DE OURO DO RECURSO — v8.0: colapsado (referência, não leitura diária) */}
      <details className="panel panel-hover group">
        <SumHead className="px-5 py-4" label={meta.f2pEconomy.title} note={`${meta.f2pEconomy.rules.length} regras`} />
        <div className="px-5 pb-5">
          <p className="text-[11px] text-zinc-400 mb-3">{meta.f2pEconomy.note}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {meta.f2pEconomy.rules.map((r, i) => (
              <div key={i} className="tile p-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-[11px] font-bold text-zinc-100">{r.name}</p>
                  <Chip tone={r.priority === 'crítica' ? 'warn' : r.priority === 'alta' ? 'gold' : 'base'} className="ml-auto">{r.priority}</Chip>
                </div>
                <p className="text-[11px] text-zinc-400 mt-1">{r.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </details>

      {/* Painel de eventos */}
      <Card className="panel">
        <CardContent className="p-5">
          <h3 className="h-card mb-1">Eventos da semana do servidor</h3>
          <p className="text-[11px] text-zinc-500 mb-3">
            conf = <span className="text-orange-400">oficial</span> ou <span className="text-amber-400">padrão</span> (confirme no anúncio semanal)
          </p>
          <div className="space-y-2">
            {meta.events.map((e, i) => (
              <div key={i} className="tile p-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <Chip>{e.day}</Chip>
                  <p className="text-sm font-bold text-zinc-100">{e.name}</p>
                  <Chip tone={e.conf === 'oficial' ? 'hot' : 'gold'}>{e.conf}</Chip>
                </div>
                <p className="text-xs text-zinc-400 mt-1 font-mono">
                  🇨🇳 {e.cn} <span className="text-orange-400">→</span> 🇧🇷 {e.br}
                </p>
                <p className="text-[11px] text-zinc-500 mt-1 line-clamp-2" title={e.tip}>{e.tip}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* CDKeys — modelo de janela */}
      <Card className="panel">
        <CardContent className="p-5">
          <h3 className="h-card mb-1">CDKeys — janelas ativas</h3>
          <p className="t-dim mb-3 line-clamp-2" title="Códigos nascem SÓ no canal oficial do WeChat (Naruto OL: Nova Geração Ninja) após cada manutenção com queda (~12:00 CN / 01:00 BR) e morrem no prazo · 1 resgate por conta.">
            Códigos nascem no WeChat oficial após cada manutenção (~01:00 BR) · 1 resgate por conta.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-3 [&>*]:min-w-0">
            {meta.cdkeys.activeWindows.map((w, i) => (
              <div key={i} className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 min-w-0 break-words">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-semibold text-amber-200 text-sm">{w.label}</span>
                  <Chip tone={w.status.includes('ATIVA') ? 'hot' : 'base'} className="text-left whitespace-normal break-words max-w-full">{w.status}</Chip>
                </div>
                <p className="text-xs text-zinc-300 mt-1.5">{w.reward}</p>
                <p className="text-[11px] text-zinc-400 mt-1 font-mono">vale até {w.validUntilCn} CN <span className="text-orange-400">→</span> {w.validUntilBr} BR</p>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-zinc-400 mb-3">
            Resgatar: no jogo, <b className="text-zinc-200">Benefícios → Centro de Trocas</b> · ou no site oficial de CDK (servidor + personagem + código).
          </p>
          <div className="flex gap-2 flex-wrap">
            {meta.cdkeys.officialChannels.map((o, i) => (
              <a key={i} href={o.url} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                {o.name}
              </a>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Calendário de lançamentos — v8.0: colapsado */}
      <details className="panel panel-hover group">
        <SumHead className="px-5 py-4" label={meta.releaseCalendar.title} note={`${meta.releaseCalendar.entries.length} lançamentos`} />
        <div className="px-5 pb-5">
          <p className="text-[11px] text-zinc-500 mb-3">{meta.releaseCalendar.note}</p>
          <div className="space-y-1.5">
            {meta.releaseCalendar.entries.map((e, i) => (
              <div key={i} className="flex items-center gap-2 tile px-2.5 py-1.5 flex-wrap">
                <code className="font-mono text-[11px] text-purple-300">{e.date}</code>
                <GradeDot grade={e.grade} />
                <span className="text-xs font-bold text-zinc-100">{e.pt}</span>
                <Chip className="ml-auto">{e.how}</Chip>
                <span className={`text-[10px] font-semibold font-mono ${e.status.includes('PRÓXIMO') ? 'text-purple-300' : e.status.includes('AO VIVO') ? 'text-orange-300' : 'text-zinc-600'}`}>{e.status}</span>
              </div>
            ))}
          </div>
          <ul className="mt-3 space-y-1">
            {meta.releaseCalendar.pattern.slice(0, 3).map((p, i) => (
              <li key={i} className="text-[11px] text-zinc-400 flex gap-1.5"><span className="text-purple-400">▸</span>{p}</li>
            ))}
          </ul>
        </div>
      </details>

      {/* WAVE NOVA — kits mapeados (v8.0: card todo colapsado) */}
      <details className="panel panel-hover group">
        <SumHead className="px-5 py-4" label={meta.newNinjas.title} note={`${meta.newNinjas.ninjas.length} kits`} />
        <div className="px-5 pb-5">
          <p className="text-[11px] text-zinc-500 mb-3">{meta.newNinjas.note}</p>
          <div className="space-y-2">
            {meta.newNinjas.ninjas.map((n) => (
              <details key={n.id} className="group tile">
                <summary className="cursor-pointer list-none px-3 py-2.5 flex items-center gap-2 flex-wrap">
                  <GradeDot grade={n.grade} />
                  <span className="text-sm font-semibold text-zinc-100">{n.pt}</span>
                  <Chip tone="warn">{n.element}</Chip>
                  <Chip>{n.release}</Chip>
                  <span className="ml-auto text-[10px] font-mono text-red-300/70 group-open:hidden">abrir kit ▾</span>
                </summary>
                <div className="px-3 pb-3">
                  <p className="text-[11px] text-zinc-400 font-mono mb-2">{n.how}</p>
                  <p className="text-xs text-red-200/90 bg-red-500/5 border border-red-500/20 rounded p-2 mb-2">{n.verdict}</p>
                  <div className="space-y-1">
                    {n.kit.map((k, j) => (
                      <div key={j} className="tile px-2.5 py-1.5">
                        <p className="text-xs font-bold text-zinc-200">
                          <Chip className="mr-1.5">{k.slot}</Chip>{k.name}
                        </p>
                        <p className="text-[11px] text-zinc-400 mt-0.5">{k.des}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </details>
            ))}
          </div>
        </div>
      </details>

      {/* Ranking de mains */}
      <Card className="panel">
        <CardContent className="p-5">
          <h3 className="h-card mb-3">Ranking de Mains</h3>
          <div className="space-y-2">
            {meta.mains.map((m, i) => {
              const l = LEADER_BY_ID[m.id]
              return (
                <div key={m.id} className={`tile p-3 ${i === 0 ? 'border-amber-400/30 bg-amber-500/[0.04]' : 'border-white/10 bg-white/[0.025]'}`}>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-semibold text-lg text-zinc-500">#{i + 1}</span>
                    {l && <Image src={leaderAvatarUrl(l.id)} alt={m.namePt} width={40} height={40} className="w-10 h-10 rounded-lg border border-white/[0.12] object-cover" loading="lazy"
                      onError={e => { (e.currentTarget as HTMLImageElement).src = '/img/avatar-fallback.png' }} />}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-zinc-100">{m.namePt}</p>
                      <p className="text-[10px] font-semibold tracking-wider text-amber-300">{m.verdict}</p>
                    </div>
                    <div className="ml-auto">
                      <div className="text-center">
                        <p className="text-[10px] text-zinc-500 uppercase">Overall</p>
                        <p className="font-mono font-semibold text-orange-300">{m.overall.toFixed(1)}</p>
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-2 line-clamp-2" title={m.why}>{m.why}</p>
                </div>
              )
            })}
          </div>
          <p className="text-xs text-zinc-300 mt-3 tile tile-active p-3">
            <b className="text-orange-300">Resumo:</b> comece com <b>Terra</b> (PvE mais barato), migre para <b>Raio</b> quando tiver carries de burst — é o main do meta.
          </p>
        </CardContent>
      </Card>

      {/* PROGRESSÃO & GUILDA — caminho de CP + chefes de guilda */}
      <Card className="panel">
        <CardContent className="p-5">
          <h3 className="h-card mb-1">{meta.progressao.title}</h3>
          <p className="t-dim mb-3 line-clamp-2" title={meta.progressao.note}>{meta.progressao.note}</p>
          <div className="space-y-1.5 mb-3">
            {meta.progressao.cpPath.map((c, i) => (
              <div key={i} className="flex items-start gap-2 tile px-2.5 py-1.5">
                <span className="font-mono font-semibold text-cyan-300 text-xs mt-0.5">{c.step}</span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-zinc-100">{c.name}</p>
                  <p className="text-[11px] text-zinc-400">{c.detail}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-purple-200/90 rounded border border-purple-500/25 bg-purple-500/5 p-2 mb-3 line-clamp-2" title={meta.progressao.sets}>{meta.progressao.sets}</p>
          {meta.progressao.accountBonus && meta.progressao.accountBonus.length > 0 && (
            <>
              <p className="text-[11px] font-semibold text-zinc-200 mb-1.5">Bônus de conta — somam no esquadrão inteiro (8 sistemas)</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 mb-3">
                {meta.progressao.accountBonus.map((s, i) => (
                  <div key={i} className="tile px-2.5 py-1.5">
                    <p className="text-xs font-bold text-amber-200">{s.sys}</p>
                    <p className="text-[11px] text-zinc-400">{s.detail}</p>
                  </div>
                ))}
              </div>
            </>
          )}
          {gatoCurve && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5 mb-3">
              <p className="text-[11px] font-semibold text-amber-200 mb-1">HP real dos chefes — Gato do Dinheiro</p>
              <p className="text-[11px] text-amber-100/85 leading-relaxed mt-1 mb-1">HP real — o alvo da régua:</p>
              <div className="flex flex-wrap gap-1.5 mb-1.5">
                {GATO_HP_ORDEM.filter(k => typeof gatoHp[k] === 'number').map(k => {
                  const [tier, cor] = k.split('/')
                  const flag = gatoRevisar.includes(k) ? ' ⚠' : ''
                  return (
                    <span key={k} className={`text-[10px] font-mono rounded px-1.5 py-0.5 border ${GATO_COR_CLS[cor] ?? 'text-zinc-300 border-white/[0.12]'}`}>
                      {tier} {GATO_COR_PT[cor] ?? cor} · {(gatoHp[k] as number).toLocaleString('pt-BR')}{flag}
                    </span>
                  )
                })}
                {['infinito', 'purgatorio'].filter(k => typeof gatoHp[k] === 'number').map(k => (
                  <span key={k} className="text-[10px] font-mono rounded px-1.5 py-0.5 border text-amber-300 border-amber-500/40">
                    {k === 'infinito' ? 'Infinito' : 'Purgatório'} · {(gatoHp[k] as number).toLocaleString('pt-BR')}
                  </span>
                ))}
              </div>
            </div>
          )}
          <p className="text-[11px] font-semibold text-zinc-200 mb-1.5">Chefes de guilda — cada um pontua diferente</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {meta.progressao.guildBosses.map((b, i) => (
              <div key={i} className="tile p-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-[11px] font-bold text-zinc-100">{b.boss}</p>
                  <Chip tone="cool" className="ml-auto">{b.goal}</Chip>
                </div>
                <p className="text-[11px] text-zinc-300 mt-1"><b className="text-orange-300">Time:</b> {b.team}</p>
                <p className="text-[11px] text-zinc-400 mt-0.5">{b.comp}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Rotina semanal — v8.0: colapsado */}
      <details className="panel panel-hover group">
        <SumHead className="px-5 py-4" label="Checklist semanal — a rotina que paga" note={`${meta.f2pEconomy.weeklyChecklist.length} itens`} />
        <div className="px-5 pb-5">
          <ul className="space-y-1.5">
            {meta.f2pEconomy.weeklyChecklist.map((c, i) => (
              <li key={i} className="text-[11px] text-zinc-300 flex gap-1.5"><span className="text-orange-400">▸</span>{c}</li>
            ))}
          </ul>
        </div>
      </details>

      {/* Fontes oficiais — botões compactos */}
      <Card className="panel">
        <CardContent className="p-5">
          <h3 className="h-card mb-3">Fontes oficiais</h3>
          <div className="flex gap-2 flex-wrap">
            {meta.sources.map((s, i) => (
              <a key={i} href={s.url} target="_blank" rel="noopener noreferrer" title={s.desc}
                className={`chip cursor-pointer hover:opacity-80 whitespace-normal text-left max-w-full h-auto py-1.5 leading-snug break-words ${s.tag === 'OFICIAL' || s.tag === 'WECHAT' ? 'chip-hot' : s.tag === 'DADOS' ? 'chip-cool' : s.tag === 'FERRAMENTA' ? 'chip-mind' : 'chip-gold'}`}>
                {s.name}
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
    B: 'bg-gradient-to-br from-zinc-500 to-zinc-600 text-white',
  }
  return (
    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${style[grade] || style.B}`}>{grade}</span>
  )
}
