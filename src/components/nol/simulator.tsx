'use client'
import { useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Team, LeaderCfg, buildChains, teamMetrics, NINJAS, LEADERS, PETS, NINJA_BY_ID,
  leaderChases, TeamResult, Chain,
} from '@/lib/nol'
import { GradeBadge, ElementChip, StateChip, StateFlow, NinjaFace, LeaderFace, SectionTitle } from './ui-bits'

interface Props {
  team: Team
  setTeam: (t: Team) => void
  ownedIds: string[]
}

// posições ativas da grade 3×3 → índice do membro no time
const SLOT_MAP: Record<number, number> = { 0: 0, 2: 1, 7: 2 }
const SLOT_TITLE: Record<number, string> = { 0: 'Traseira Esq.', 2: 'Traseira Dir.', 7: 'Frente Centro' }

export default function Simulator({ team, setTeam, ownedIds }: Props) {
  const [picking, setPicking] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [onlyOwned, setOnlyOwned] = useState(true)
  const [element, setElement] = useState('all')
  const chains = useMemo(() => buildChains(team), [team])
  const metrics = useMemo(() => teamMetrics(team, chains), [team, chains])

  const setLeader = (id: string) => {
    const leader = LEADERS.find(l => l.id === id)!
    setTeam({ ...team, leader, cfg: { ...team.cfg }, pet: team.pet })
  }
  const setCfg = (k: keyof LeaderCfg, v: number) => setTeam({ ...team, cfg: { ...team.cfg, [k]: v } })
  const setMember = (slot: number, ninjaId: string | null) => {
    const members = [...team.members]
    members[slot] = ninjaId ? NINJA_BY_ID[ninjaId] : null
    setTeam({ ...team, members })
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return NINJAS.filter(n => {
      if (onlyOwned && !ownedIds.includes(n.id)) return false
      if (element !== 'all' && n.element !== element) return false
      if (team.members.some(m => m?.id === n.id)) return false
      if (q && !n.namePt.toLowerCase().includes(q) && !n.name.includes(q)) return false
      return true
    })
  }, [search, onlyOwned, element, ownedIds, team.members])

  // ordena por cadeia potencial
  const pickerResults = useMemo(() => [...filtered].sort((a, b) =>
    (b.chases.length * 1000 + (b.stats.life + b.stats.ninjutsu)) - (a.chases.length * 1000 + (a.stats.life + a.stats.ninjutsu))
  ), [filtered])

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      {/* ============ Coluna Esquerda: Formação ============ */}
      <div className="space-y-4 min-w-0 max-w-full">
        <Card className="bg-stone-900/70 border-stone-700/60 overflow-hidden">
          <CardContent className="p-4">
            <SectionTitle icon="🧭" title="Escolha seu Líder (Mestre)" sub="O líder ocupa o centro da formação e carrega os talentos" />
            <div className="flex gap-2 flex-wrap">
              {LEADERS.map(l => (
                <LeaderFace key={l.id} leader={l} selected={team.leader.id === l.id} onClick={() => setLeader(l.id)} size={60} />
              ))}
            </div>
            <div className="mt-2 flex items-center gap-2 flex-wrap min-w-0">
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40">{team.leader.elementIcon} {team.leader.namePt}</Badge>
              <span className="text-xs text-slate-400 min-w-0 break-words">{team.leader.intro?.slice(0, 110)}...</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-stone-900/70 border-stone-700/60">
          <CardContent className="p-4">
            <SectionTitle icon="🎛️" title="Talentos do Líder" sub="1 jutsu místico + 1 ataque normal + 1 chase + 2 passivas" />
            <div className="grid sm:grid-cols-2 gap-2 min-w-0 max-w-full">
              <TalentSelect label="Jutsu Místico" options={team.leader.mystics} value={team.cfg.mystic} onChange={v => setCfg('mystic', v)} />
              <TalentSelect label="Ataque Normal" options={team.leader.normals} value={team.cfg.normal} onChange={v => setCfg('normal', v)} />
              <TalentSelect label="Chase (emenda de combo)" options={team.leader.chases} value={team.cfg.chase} onChange={v => setCfg('chase', v)} />
              <TalentSelect label="Passiva A" options={team.leader.passivesA} value={team.cfg.passA} onChange={v => setCfg('passA', v)} />
              <TalentSelect label="Passiva B" options={team.leader.passivesB} value={team.cfg.passB} onChange={v => setCfg('passB', v)} />
              <div>
                <p className="text-[10px] uppercase tracking-wide text-slate-500 mb-1">Kuchiyose (opcional)</p>
                <Select
                  value={team.pet?.id || 'none'}
                  onValueChange={v => setTeam({ ...team, pet: PETS.find(p => p.id === v) || null, petVariant: 0 })}
                >
                  <SelectTrigger className="bg-stone-800 border-stone-700 h-9 text-xs w-full min-w-0 max-w-full [&>span]:truncate [&>span]:block"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-stone-900 border-stone-700">
                    <SelectItem value="none">Sem invocação</SelectItem>
                    {PETS.map(p => <SelectItem key={p.id} value={p.id}>{p.namePt || p.name} ({p.grade})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {team.pet && team.pet.variants.length > 1 && (
              <div className="mt-2">
                <p className="text-[10px] text-slate-500 mb-1">Nível da invocação</p>
                <div className="flex gap-1">
                  {team.pet.variants.map((_, i) => (
                    <Button key={i} size="sm" variant={team.petVariant === i ? 'default' : 'outline'}
                      className={`h-7 text-xs ${team.petVariant === i ? 'bg-emerald-500' : 'border-stone-700'}`}
                      onClick={() => setTeam({ ...team, petVariant: i })}>
                      Nv.{i + 1}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-stone-900/70 border-stone-700/60">
          <CardContent className="p-4">
            <SectionTitle icon="🀄" title="Formação 3×3" sub="Líder no centro · clique nas 3 posições ativas para escolher os ninjas" />
            <div className="grid grid-cols-3 gap-2 max-w-[340px] mx-auto">
              {Array.from({ length: 9 }).map((_, i) => {
                if (i === 4) {
                  return (
                    <div key={i} className="aspect-square rounded-lg border-2 border-emerald-400/70 bg-emerald-500/10 flex flex-col items-center justify-center overflow-hidden">
                      <img src={team.leader.img.avatar} alt={team.leader.namePt} className="w-10 h-10 rounded object-cover" />
                      <span className="text-[10px] text-emerald-300 text-center px-1 leading-tight mt-0.5">{team.leader.namePt}</span>
                    </div>
                  )
                }
                if (!(i in SLOT_MAP)) {
                  return (
                    <div key={i} className="aspect-square rounded-lg border border-stone-800 bg-stone-900/40 flex items-center justify-center" title="Posição decorativa">
                      <span className="text-stone-700 text-lg">·</span>
                    </div>
                  )
                }
                const slot = SLOT_MAP[i]
                const member = team.members[slot]
                return (
                  <button
                    key={i}
                    onClick={() => setPicking(slot)}
                    className={`aspect-square rounded-lg border flex flex-col items-center justify-center overflow-hidden transition-colors ${member ? 'border-emerald-500/40 bg-stone-800' : 'border-dashed border-stone-600 bg-stone-800/40 hover:border-emerald-400/60'}`}
                    title={SLOT_TITLE[i]}
                  >
                    {member ? (
                      <>
                        <img src={member.img.avatar} alt={member.namePt} className="w-10 h-10 rounded object-cover mt-1" />
                        <span className="text-[10px] text-slate-300 text-center px-1 leading-tight">{member.namePt}</span>
                      </>
                    ) : (
                      <span className="text-stone-500 text-2xl leading-none">+</span>
                    )}
                  </button>
                )
              })}
            </div>
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="outline" className="border-stone-700 text-xs"
                onClick={() => setTeam({ ...team, members: [null, null, null] })}>
                Limpar formação
              </Button>
              {team.members.every(Boolean) && (
                <Badge className="bg-emerald-500/15 text-emerald-300 border-emerald-500/40">Time completo ✓</Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ============ Coluna Direita: Análise ============ */}
      <div className="space-y-4 min-w-0 max-w-full">
        <Card className="bg-stone-900/70 border-stone-700/60">
          <CardContent className="p-4">
            <SectionTitle icon="📊" title="Resumo da Formação" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Stat label="Maior combo" value={`${metrics.maxChain} golpes`} highlight />
              <Stat label="Chases/rodada" value={String(metrics.teamHits)} />
              <Stat label="Controles" value={String(metrics.controlCount)} />
              <Stat label="Chakra (jutsus místicos)" value={String(metrics.chakraTotal)} />
            </div>
            {metrics.maxChain <= 1 && (
              <p className="text-xs text-amber-400 mt-2">
                ⚠️ Nenhuma cadeia detectada. Dica: combine ninjas cujos chases casem com os estados que o time causa
                (Flut. Baixa / Flut. Alta / Repulsão / Derrubado).
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-stone-900/70 border-stone-700/60">
          <CardContent className="p-4">
            <SectionTitle icon="🔗" title="Cadeias de Combo" sub="Simulação igual ao jogo: cada ação que causa estado dispara perseguições" />
            {!chains.length && <p className="text-sm text-slate-500">Sem cadeias ainda — monte o time ao lado.</p>}
            <ScrollArea className="max-h-[520px] pr-2">
              <div className="space-y-3">
                {chains.map((c, i) => <ChainView key={i} chain={c} team={team} />)}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* ============ Dialog de escolha de ninja ============ */}
      <Dialog open={picking !== null} onOpenChange={o => !o && setPicking(null)}>
        <DialogContent className="bg-stone-900 border-stone-700 max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="text-slate-100">
              Escolher Ninja — {picking !== null ? (picking === 0 ? 'Traseira Esq.' : picking === 1 ? 'Traseira Dir.' : 'Frente Centro') : ''}
            </DialogTitle>
          </DialogHeader>
          <div className="flex gap-2 flex-wrap">
            <Input placeholder="Buscar por nome..." value={search} onChange={e => setSearch(e.target.value)} className="bg-stone-800 border-stone-700 text-sm flex-1 min-w-[160px]" />
            <Select value={element} onValueChange={setElement}>
              <SelectTrigger className="bg-stone-800 border-stone-700 w-[130px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-stone-900 border-stone-700">
                <SelectItem value="all">Todos elementos</SelectItem>
                {['Água', 'Fogo', 'Vento', 'Raio', 'Terra'].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button size="sm" variant={onlyOwned ? 'default' : 'outline'} className={onlyOwned ? 'bg-emerald-500' : 'border-stone-700'}
              onClick={() => setOnlyOwned(!onlyOwned)}>
              {onlyOwned ? '✓ Só os meus' : 'Todos os ninjas'}
            </Button>
          </div>
          <ScrollArea className="max-h-[380px] pr-2">
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {pickerResults.slice(0, 120).map(n => (
                <button
                  key={n.id}
                  onClick={() => { if (picking !== null) setMember(picking, n.id); setPicking(null) }}
                  className="flex items-center gap-2 p-2 rounded-lg border border-stone-700 bg-stone-800/60 hover:border-emerald-400/60 text-left"
                >
                  <NinjaFace ninja={n} size={40} />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-200 truncate">{n.namePt}</p>
                    <div className="flex gap-1 items-center">
                      <GradeBadge grade={n.grade} />
                      <ElementChip element={n.element} />
                      {n.chases.length > 0 && (
                        <span className="text-[10px] text-emerald-300">{n.chases.length}× chase</span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-lg border p-2 text-center ${highlight ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-stone-700 bg-stone-800/50'}`}>
      <p className={`text-lg font-black ${highlight ? 'text-emerald-300' : 'text-slate-200'}`}>{value}</p>
      <p className="text-[10px] text-slate-500">{label}</p>
    </div>
  )
}

function TalentSelect({ label, options, value, onChange }: {
  label: string; options: { name: string; des?: string }[]; value: number; onChange: (v: number) => void
}) {
  return (
    <div className="min-w-0 max-w-full">
      <p className="text-[10px] uppercase tracking-wide text-slate-500 mb-1">{label}</p>
      <Select value={String(value)} onValueChange={v => onChange(Number(v))}>
        <SelectTrigger className="bg-stone-800 border-stone-700 h-9 text-xs w-full min-w-0 max-w-full [&>span]:truncate [&>span]:block">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="bg-stone-900 border-stone-700 max-w-[320px]">
          {options.map((o, i) => (
            <SelectItem key={i} value={String(i)} className="text-xs whitespace-normal">
              <span className="font-semibold">{cleanName(o.name)}</span>
              {o.des ? ` — ${shortDes(o.des)}` : ''}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function cleanName(n: string) { return n.replace(/[【】]/g, '') }
function shortDes(d: string) { return d.replace(/[【】]/g, '').slice(0, 60) }

function ChainView({ chain, team }: { chain: Chain; team: Team }) {
  const memberName = (idx: number) =>
    idx === 0 ? team.leader.namePt : team.members[idx - 1]?.namePt || '?'
  const memberImg = (idx: number) =>
    idx === 0 ? team.leader.img.avatar : team.members[idx - 1]?.img.avatar
  return (
    <div className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
      <div className="flex items-center gap-2 flex-wrap mb-2">
        <img src={memberImg(chain.memberIdx)} alt="" className="w-7 h-7 rounded object-cover" />
        <span className="text-xs font-bold text-slate-200">{cleanName(memberName(chain.memberIdx))}</span>
        <Badge variant="outline" className="text-[10px] border-stone-600 text-slate-400">
          {chain.kind === 'mystic' ? 'MÍSTICO' : 'NORMAL'} {cleanName(chain.skillName)}
        </Badge>
        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40 text-[10px]">{chain.length} golpes</Badge>
        <span className="ml-auto"><StateChip id={chain.startState} /></span>
      </div>
      <div className="space-y-1.5">
        {chain.steps.map((s, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="text-emerald-400 font-bold w-4 text-center">{i + 1}.</span>
            <img src={memberImg(s.memberIdx)} alt="" className="w-5 h-5 rounded object-cover" />
            <span className="text-slate-300 font-medium min-w-0 truncate max-w-[130px]">{cleanName(memberName(s.memberIdx))}</span>
            <span className="text-slate-400 truncate">{cleanName(s.chase.name)}</span>
            <span className="ml-auto"><StateFlow from={s.trigger} to={s.caused} /></span>
          </div>
        ))}
      </div>
    </div>
  )
}
