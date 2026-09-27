'use client'
import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import intelJson from '@/data/intel.json'
import { leaderAvatarUrl, LEADER_BY_ID } from '@/lib/nol'

interface IntelEvent { day: string; name: string; cn: string; br: string; conf: string; tip: string }
interface IntelSource { name: string; url: string; desc: string; tag: string }
interface MainEntry {
  id: string; namePt: string; verdict: string; overall: number; f2p: number
  role: string; why: string; signature: string
}

const TAG_STYLE: Record<string, string> = {
  OFICIAL: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  DADOS: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
  WECHAT: 'bg-emerald-600/15 text-emerald-300 border-emerald-600/40',
  COMUNIDADE: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  GUIAS: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
  FERRAMENTA: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
}

export default function Intel() {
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
    newServers: { title: string; note: string; entries: { date: string; br: string; zone: string; name: string; status: string }[]; advice: string[] }
    summonsNews: { title: string; items: { name: string; type: string; detail: string; why: string }[] }
    patchNotes: { title: string; items: string[] }
    servers: { zones: { name: string; desc: string; verdict: string }[]; loginTips: string[] }
    sources: IntelSource[]
    searchKeywords: { cn: string; pt: string }[]
    mains: MainEntry[]
    metaReport: { title: string; summary: string[] }
    newNinjas: { title: string; note: string; ninjas: { id: string; pt: string; cn: string; grade: string; element: string; how: string; release: string; verdict: string; kit: { slot: string; name: string; des: string }[] }[] }
    f2pEconomy: { title: string; note: string; rules: { name: string; detail: string; priority: string }[]; weeklyChecklist: string[] }
  }

  return (
    <div className="space-y-4">
      {/* Relógios */}
      <Card className="bg-stone-900/70 border-cyan-500/20">
        <CardContent className="p-4">
          <h3 className="font-black text-cyan-300 tracking-widest text-sm mb-3">🛰️ SINCRONIA DE SERVIDORES — TEMPO REAL</h3>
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
            <b className="text-slate-200">{meta.timezone.rule}.</b> Reset diário: <b className="text-cyan-300">{meta.dailyReset.cn} CN</b> ={' '}
            <b className="text-emerald-300">{meta.dailyReset.br} BR</b> — {meta.dailyReset.desc}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Reset semanal: <b className="text-cyan-300">{meta.weeklyReset.cn} CN</b> = <b className="text-emerald-300">{meta.weeklyReset.br} BR</b>.
          </p>
        </CardContent>
      </Card>

      {/* Painel de eventos */}
      <Card className="bg-stone-900/70 border-stone-700/60">
        <CardContent className="p-4">
          <h3 className="font-black text-slate-100 text-sm mb-1">📅 Painel de Eventos — semana do servidor</h3>
          <p className="text-[11px] text-slate-500 mb-3">
            Convertido para o fuso de Brasília · conf = <span className="text-emerald-400">oficial</span> (confirmado pelo site) ou <span className="text-amber-400">padrão</span> (rotina Tencent — confirme no anúncio semanal)
          </p>
          <div className="space-y-2">
            {meta.events.map((e, i) => (
              <div key={i} className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="text-[10px] font-black border-stone-600 text-slate-300">{e.day}</Badge>
                  <p className="text-sm font-bold text-slate-100">{e.name}</p>
                  <Badge className={`text-[9px] ${e.conf === 'oficial'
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
          <h3 className="font-black text-amber-300 tracking-widest text-sm mb-1">🎁 CDKEYS & CÓDIGOS (modelo de janela · atualizado {meta.updated})</h3>
          <p className="text-[11px] text-slate-500 mb-3">Códigos NÃO circulam na web aberta: nascem no WeChat após cada manutenção com queda e morrem no prazo. Este painel rastreia a JANELA, não listas congeladas.</p>
          <div className="grid md:grid-cols-2 gap-2 mb-3 [&>*]:min-w-0">
            {meta.cdkeys.activeWindows.map((w, i) => (
              <div key={i} className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 min-w-0 break-words">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-black text-amber-200 text-sm">{w.label}</span>
                  <Badge className={`text-[9px] border ${w.status.includes('ATIVA') ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' : 'bg-slate-500/15 text-slate-300 border-slate-500/40'}`}>{w.status}</Badge>
                </div>
                <p className="text-xs text-slate-300 mt-1.5">{w.reward}</p>
                <p className="text-[11px] text-slate-400 mt-1 font-mono">🇨🇳 vale até {w.validUntilCn} <span className="text-emerald-400">→</span> 🇧🇷 até {w.validUntilBr}</p>
                <p className="text-[10px] text-slate-500 mt-1">📍 {w.where}</p>
              </div>
            ))}
          </div>
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 mb-3">
            <p className="text-xs font-bold text-amber-200 mb-2"> Como os códigos nascem de verdade (verificado 10/09/2026)</p>
            <ul className="space-y-1">
              {meta.cdkeys.model.map((h, i) => (
                <li key={i} className="text-[11px] text-slate-300 flex gap-1.5"><span className="text-amber-400">{i + 1}.</span>{h}</li>
              ))}
            </ul>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <div className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
              <p className="text-xs font-bold text-slate-200 mb-2">Como resgatar</p>
              <ul className="space-y-1.5">
                {meta.cdkeys.howTo.map((h, i) => (
                  <li key={i} className="text-[11px] text-slate-400 flex gap-1.5"><span className="text-amber-400">▸</span>{h}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
              <p className="text-xs font-bold text-slate-200 mb-2">Rotina WeChat (renda semanal F2P)</p>
              <ul className="space-y-1.5">
                {meta.cdkeys.wechatRoutine.map((h, i) => (
                  <li key={i} className="text-[11px] text-slate-400 flex gap-1.5"><span className="text-emerald-400">▸</span>{h}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-3 flex gap-2 flex-wrap">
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

      {/* WAVE NOVA — kits mapeados */}
      <Card className="bg-stone-900/70 border-rose-500/25">
        <CardContent className="p-4">
          <h3 className="font-black text-rose-300 tracking-widest text-sm mb-1">🔥 {meta.newNinjas.title}</h3>
          <p className="text-[11px] text-slate-500 mb-3">{meta.newNinjas.note}</p>
          <div className="space-y-2">
            {meta.newNinjas.ninjas.map((n) => (
              <details key={n.id} className="group rounded-lg border border-stone-700 bg-stone-800/40 open:border-rose-500/40">
                <summary className="cursor-pointer list-none px-3 py-2.5 flex items-center gap-2 flex-wrap">
                  <GradeDot grade={n.grade} />
                  <span className="text-sm font-black text-slate-100">{n.pt}</span>
                  <span className="text-[10px] text-slate-500">{n.cn}</span>
                  <Badge variant="outline" className="text-[9px] border-rose-500/40 text-rose-300">{n.element}</Badge>
                  <Badge variant="outline" className="text-[9px] border-stone-600 text-slate-400">{n.release}</Badge>
                  <span className="ml-auto text-[9px] font-mono text-rose-300/70 group-open:hidden">abrir kit ▾</span>
                </summary>
                <div className="px-3 pb-3">
                  <p className="text-[11px] text-slate-400 font-mono mb-2">📍 {n.how}</p>
                  <p className="text-xs text-rose-200/90 bg-rose-500/5 border border-rose-500/20 rounded p-2 mb-2">{n.verdict}</p>
                  <div className="space-y-1">
                    {n.kit.map((k, j) => (
                      <div key={j} className="rounded border border-stone-800 bg-stone-900/60 px-2.5 py-1.5">
                        <p className="text-xs font-bold text-slate-200">
                          <Badge variant="outline" className="mr-1.5 text-[8px] border-stone-600 text-slate-400">{k.slot}</Badge>{k.name}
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

      {/* Calendário de lançamentos */}
      <Card className="bg-stone-900/70 border-fuchsia-500/20">
        <CardContent className="p-4">
          <h3 className="font-black text-fuchsia-300 tracking-widest text-sm mb-1">🚀 {meta.releaseCalendar.title}</h3>
          <p className="text-[11px] text-slate-500 mb-3">{meta.releaseCalendar.note}</p>
          <div className="space-y-1.5">
            {meta.releaseCalendar.entries.map((e, i) => (
              <div key={i} className="flex items-center gap-2 rounded border border-stone-800 bg-stone-900/50 px-2.5 py-1.5 flex-wrap">
                <code className="font-mono text-[11px] text-fuchsia-300">{e.date}</code>
                <GradeDot grade={e.grade} />
                <span className="text-xs font-bold text-slate-100">{e.pt}</span>
                <span className="text-[10px] text-slate-500">{e.cn}</span>
                <Badge variant="outline" className="ml-auto text-[9px] border-stone-600 text-slate-400">{e.how}</Badge>
                <span className={`text-[9px] font-black font-mono ${e.status.includes('PRÓXIMO') ? 'text-fuchsia-300' : e.status.includes('AO VIVO') ? 'text-emerald-300' : 'text-slate-600'}`}>{e.status}</span>
              </div>
            ))}
          </div>
          <ul className="mt-3 space-y-1">
            {meta.releaseCalendar.pattern.map((p, i) => (
              <li key={i} className="text-[11px] text-slate-400 flex gap-1.5"><span className="text-fuchsia-400">▸</span>{p}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Economia F2P */}
      <Card className="bg-stone-900/70 border-emerald-500/25">
        <CardContent className="p-4">
          <h3 className="font-black text-emerald-300 tracking-widest text-sm mb-1">💰 {meta.f2pEconomy.title}</h3>
          <p className="text-[11px] text-slate-500 mb-3">{meta.f2pEconomy.note}</p>
          <div className="grid md:grid-cols-2 gap-2">
            {meta.f2pEconomy.rules.map((r, i) => (
              <div key={i} className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-xs font-bold text-slate-100">{r.name}</p>
                  <Badge className={`text-[8px] border ${r.priority === 'crítica' ? 'bg-rose-500/15 text-rose-300 border-rose-500/40' : r.priority === 'alta' ? 'bg-amber-500/15 text-amber-300 border-amber-500/40' : 'bg-slate-500/15 text-slate-300 border-slate-500/40'}`}>{r.priority}</Badge>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{r.detail}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3">
            <p className="text-xs font-bold text-emerald-200 mb-2">Rotina semanal do dominador</p>
            <ul className="space-y-1">
              {meta.f2pEconomy.weeklyChecklist.map((c, i) => (
                <li key={i} className="text-[11px] text-slate-300 flex gap-1.5"><span className="text-emerald-400">▸</span>{c}</li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Servidores novos */}
      <Card className="bg-stone-900/70 border-cyan-500/20">
        <CardContent className="p-4">
          <h3 className="font-black text-cyan-300 tracking-widest text-sm mb-1">🆕 {meta.newServers.title}</h3>
          <p className="text-[11px] text-slate-500 mb-3">{meta.newServers.note}</p>
          <div className="grid md:grid-cols-3 gap-1.5">
            {meta.newServers.entries.map((s, i) => (
              <div key={i} className={`rounded border p-2 ${s.status.includes('RECOMENDADO') ? 'border-cyan-400/60 bg-cyan-500/10' : 'border-stone-800 bg-stone-900/50'}`}>
                <p className="text-[10px] font-mono text-cyan-300">{s.zone}</p>
                <p className="text-xs font-bold text-slate-100">{s.name}</p>
                <p className="text-[10px] text-slate-500 font-mono">🇨🇳 {s.date} → 🇧🇷 {s.br}</p>
                {s.status !== 'aberto' && <p className={`text-[9px] font-black mt-0.5 ${s.status.includes('PRÓXIMO') ? 'text-fuchsia-300' : 'text-emerald-300'}`}>{s.status}</p>}
              </div>
            ))}
          </div>
          <ul className="mt-3 space-y-1">
            {meta.newServers.advice.map((a, i) => (
              <li key={i} className="text-[11px] text-slate-400 flex gap-1.5"><span className="text-cyan-400">▸</span>{a}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Invocações */}
      <Card className="bg-stone-900/70 border-orange-500/20">
        <CardContent className="p-4">
          <h3 className="font-black text-orange-300 tracking-widest text-sm mb-3">🐾 {meta.summonsNews.title}</h3>
          <div className="grid md:grid-cols-2 gap-2">
            {meta.summonsNews.items.map((s, i) => (
              <div key={i} className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-xs font-bold text-slate-100">{s.name}</p>
                  <Badge variant="outline" className="text-[9px] border-orange-500/40 text-orange-300">{s.type}</Badge>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{s.detail}</p>
                <p className="text-[10px] text-orange-300/90 mt-1">✦ {s.why}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Patch notes relevantes */}
      <Card className="bg-stone-900/60 border-stone-700/60">
        <CardContent className="p-4">
          <h3 className="font-black text-slate-100 text-sm mb-3">🔧 {meta.patchNotes.title}</h3>
          <ul className="space-y-1.5">
            {meta.patchNotes.items.map((p, i) => (
              <li key={i} className="text-[11px] text-slate-400 flex gap-1.5"><span className="text-slate-600">▸</span>{p}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Melhores Mains */}
      <Card className="bg-stone-900/70 border-emerald-500/20">
        <CardContent className="p-4">
          <h3 className="font-black text-emerald-300 tracking-widest text-sm mb-3">👑 RANKING DE MAINS — OVERALL & F2P</h3>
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
                    <div className="ml-auto flex gap-2">
                      <div className="text-center">
                        <p className="text-[9px] text-slate-500 uppercase">Overall</p>
                        <p className="font-mono font-black text-emerald-300">{m.overall.toFixed(1)}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[9px] text-slate-500 uppercase">F2P</p>
                        <p className="font-mono font-black text-cyan-300">{m.f2p.toFixed(1)}</p>
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2">{m.why}</p>
                  <p className="text-[10px] text-slate-500 mt-1 font-mono">Assinatura: {m.signature}</p>
                </div>
              )
            })}
          </div>
          <p className="text-xs text-slate-300 mt-3 rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3">
            <b className="text-emerald-300">Resumo para começar:</b> inicie com <b>Mestre da Terra</b> (F2P máximo, Exame Ninja barato),
            migre para <b>Mestre do Raio</b> quando tiver ninjas de burst — é o main do meta com maior potencial overkill.
          </p>
        </CardContent>
      </Card>

      {/* Servidores */}
      <Card className="bg-stone-900/70 border-stone-700/60">
        <CardContent className="p-4">
          <h3 className="font-black text-slate-100 text-sm mb-3">🌐 Servidores CN — QQ vs WeChat</h3>
          <div className="grid md:grid-cols-2 gap-3 mb-3">
            {meta.servers.zones.map((z, i) => (
              <div key={i} className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
                <p className="text-sm font-bold text-slate-100">{z.name}</p>
                <p className="text-[11px] text-slate-400 mt-1">{z.desc}</p>
                <p className="text-[11px] text-emerald-300 mt-2">✦ {z.verdict}</p>
              </div>
            ))}
          </div>
          <ul className="space-y-1">
            {meta.servers.loginTips.map((t, i) => (
              <li key={i} className="text-[11px] text-slate-400 flex gap-1.5"><span className="text-cyan-400">▸</span>{t}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Diretório de fontes */}
      <Card className="bg-stone-900/70 border-stone-700/60">
        <CardContent className="p-4">
          <h3 className="font-black text-slate-100 text-sm mb-1">📡 Diretório de Inteligência — onde os dados nascem</h3>
          <p className="text-[11px] text-slate-500 mb-3">Canais oficiais e comunitários que dispersam dados atualizados. Rotina recomendada: 5ª feira pós-manutenção = novos códigos + banner.</p>
          <div className="grid md:grid-cols-2 gap-2 [&>*]:min-w-0">
            {meta.sources.map((s, i) => (
              <a key={i} href={s.url} target="_blank" rel="noopener noreferrer"
                className="rounded-lg border border-stone-700 bg-stone-800/40 p-3 hover:border-emerald-500/40 transition-colors block min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Badge className={`text-[9px] font-black border shrink-0 ${TAG_STYLE[s.tag] || TAG_STYLE.GUIAS}`}>{s.tag}</Badge>
                  <p className="text-xs font-bold text-slate-100 truncate min-w-0">{s.name}</p>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 break-words">{s.desc}</p>
              </a>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Cheat sheet de busca */}
      <Card className="bg-stone-900/60 border-stone-700/60">
        <CardContent className="p-4">
          <h3 className="font-black text-slate-100 text-sm mb-3">🔍 Cheat-sheet de busca (CN → PT)</h3>
          <div className="grid md:grid-cols-2 gap-1.5 [&>*]:min-w-0">
            {meta.searchKeywords.map((k, i) => (
              <div key={i} className="flex items-center gap-2 text-[11px] rounded border border-stone-800 bg-stone-900/50 px-2 py-1.5 min-w-0">
                <code className="font-mono text-cyan-300 break-all shrink-0 max-w-[45%]">{k.cn}</code>
                <span className="text-slate-600 shrink-0">→</span>
                <span className="text-slate-300 break-words min-w-0">{k.pt}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Relatório de meta */}
      <Card className="bg-stone-900/70 border-cyan-500/20">
        <CardContent className="p-4">
          <h3 className="font-black text-cyan-300 tracking-widest text-sm mb-3">📊 {meta.metaReport.title}</h3>
          <div className="space-y-2.5">
            {meta.metaReport.summary.map((p, i) => (
              <p key={i} className="text-xs text-slate-300 leading-relaxed">{p}</p>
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
    S: 'bg-gradient-to-br from-yellow-400 to-orange-500 text-black',
    A: 'bg-gradient-to-br from-violet-500 to-indigo-500 text-white',
    B: 'bg-gradient-to-br from-slate-500 to-slate-600 text-white',
  }
  return (
    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${style[grade] || style.B}`}>{grade}</span>
  )
}
