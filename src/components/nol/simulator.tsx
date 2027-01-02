'use client'
import Image from 'next/image'
import { useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Team, LeaderCfg, buildChains, teamMetrics, NINJAS, LEADERS, PETS, NINJA_BY_ID,
  Chain,
} from '@/lib/nol'
import { GradeBadge, ElementChip, StateChip, StateFlow, NinjaFace, LeaderFace, SectionTitle, Chip, TalentRows } from './ui-bits'
import { ptSkillName, ptSkillDes } from '@/lib/skillTranslate'
import { Compass, SlidersHorizontal, Grid3x3, BarChart3, Link2 } from 'lucide-react'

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
    <div className="grid lg:grid-cols-2 gap-5">
      {/* ============ Coluna Esquerda: Formação ============ */}
      <div className="space-y-4 min-w-0 max-w-full">
        <Card className="panel overflow-hidden">
          <CardContent className="p-5">
            <SectionTitle icon={<Compass />} title="Escolha seu Líder (Mestre)" sub="O líder ocupa o centro da formação e carrega os talentos" />
            {/* v8.2 — grade 5 fixa: os 5 mains na MESMA linha em qualquer largura */}
            <div className="grid grid-cols-5 gap-2 max-w-[360px]">
              {LEADERS.map(l => (
                <LeaderFace key={l.id} leader={l} selected={team.leader.id === l.id} onClick={() => setLeader(l.id)} fill />
              ))}
            </div>
            <div className="mt-2.5 flex items-start gap-2 min-w-0">
              <Chip tone="hot" className="mt-0.5 shrink-0">{team.leader.elementIcon} {team.leader.namePt}</Chip>
              <span className="t-dim min-w-0 line-clamp-2 sm:line-clamp-none">{team.leader.intro}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="panel">
          <CardContent className="p-5">
            <SectionTitle icon={<SlidersHorizontal />} title="Talentos do Líder" sub="5 categorias × 3 opções, na ordem do jogo — toque no ícone para trocar" />
            {/* v8.3 — mesma forma da tela 天赋 do jogo: 5 linhas × 3 ícones */}
            <div className="tile p-3">
              <TalentRows
                leaderId={team.leader.id}
                selectable
                onPick={(k, i) => setCfg(k as keyof LeaderCfg, i)}
                rows={[
                  { key: 'mystic', label: 'Mística', options: team.leader.mystics, chosen: team.cfg.mystic },
                  { key: 'normal', label: 'Normal', options: team.leader.normals, chosen: team.cfg.normal },
                  { key: 'chase', label: 'Chase', options: team.leader.chases, chosen: team.cfg.chase },
                  { key: 'passA', label: 'Passiva A', options: team.leader.passivesA, chosen: team.cfg.passA },
                  { key: 'passB', label: 'Passiva B', options: team.leader.passivesB, chosen: team.cfg.passB },
                ]}
              />
            </div>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-end">
              <div className="min-w-0">
                <p className="h-overline mb-1">Invocação (Kuchiyose)</p>
                <Select
                  value={team.pet?.id || 'none'}
                  onValueChange={v => setTeam({ ...team, pet: PETS.find(p => p.id === v) || null, petVariant: 0 })}
                >
                  <SelectTrigger className="bg-white/[0.04] border-white/10 h-10 text-xs w-full min-w-0 max-w-full [&>span]:truncate [&>span]:block [&>span]:min-w-0"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-popover border-white/10">
                    <SelectItem value="none">Sem invocação</SelectItem>
                    {PETS.map(p => <SelectItem key={p.id} value={p.id}>{p.namePt || p.name} ({p.grade})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {team.pet && team.pet.variants.length > 1 && (
                <div className="min-w-0">
                  <p className="h-overline mb-1">Nível da invocação</p>
                  <div className="flex gap-1 flex-wrap">
                    {team.pet.variants.map((_, i) => (
                      <button key={i} type="button"
                        className={`pill !py-1.5 ${team.petVariant === i ? 'pill-on' : ''}`}
                        onClick={() => setTeam({ ...team, petVariant: i })}>
                        Nv.{i + 1}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="panel">
          <CardContent className="p-5">
            <SectionTitle icon={<Grid3x3 />} title="Formação 3×3" sub="Líder no centro · toque nas 3 vagas tracejadas para escolher os ninjas" />
            <div className="grid grid-cols-3 gap-2 max-w-[340px] mx-auto">
              {Array.from({ length: 9 }).map((_, i) => {
                if (i === 4) {
                  return (
                    <div key={i} className="aspect-square rounded-lg border-2 border-orange-400/60 bg-orange-500/[0.06] flex flex-col items-center justify-center overflow-hidden">
                      <Image src={team.leader.img.avatar} alt="" width={40} height={40} className="w-10 h-10 rounded object-cover" loading="lazy"
                        onError={e => { (e.currentTarget as HTMLImageElement).src = '/img/avatar-fallback.png' }} />
                      <span className="text-[10px] text-orange-300 text-center px-1 leading-tight mt-0.5">{team.leader.namePt}</span>
                    </div>
                  )
                }
                if (!(i in SLOT_MAP)) {
                  return (
                    <div key={i} className="aspect-square rounded-lg border border-white/[0.06] bg-black/25" title="Posição decorativa" />
                  )
                }
                const slot = SLOT_MAP[i]
                const member = team.members[slot]
                return (
                  <button
                    key={i}
                    onClick={() => setPicking(slot)}
                    className={`aspect-square rounded-lg border flex flex-col items-center justify-center overflow-hidden transition-colors ${member ? 'border-orange-400/40 bg-orange-500/[0.05]' : 'border-dashed border-white/[0.14] bg-white/[0.025] hover:border-orange-400/60'}`}
                    title={SLOT_TITLE[i]}
                  >
                    {member ? (
                      <>
                        <Image src={member.img.avatar} alt="" width={40} height={40} className="w-10 h-10 rounded object-cover mt-1" loading="lazy"
                          onError={e => { (e.currentTarget as HTMLImageElement).src = '/img/avatar-fallback.png' }} />
                        <span className="text-[10px] text-zinc-300 text-center px-1 leading-tight">{member.namePt}</span>
                      </>
                    ) : (
                      <span className="text-zinc-500 text-2xl leading-none">+</span>
                    )}
                  </button>
                )
              })}
            </div>
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              <button className="btn-ghost" onClick={() => setTeam({ ...team, members: [null, null, null] })}>
                Limpar formação
              </button>
              {team.members.every(Boolean) && (
                <Chip tone="hot" className="ml-auto">Time completo ✓</Chip>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ============ Coluna Direita: Análise ============ */}
      <div className="space-y-4 min-w-0 max-w-full">
        <Card className="panel">
          <CardContent className="p-5">
            <SectionTitle icon={<BarChart3 />} title="Resumo da Formação" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Stat label="Maior combo" value={`${metrics.maxChain} golpes`} highlight />
              <Stat label="Chases/rodada" value={String(metrics.teamHits)} />
              <Stat label="Controles" value={String(metrics.controlCount)} />
              <Stat label="Chakra (místicos)" value={String(metrics.chakraTotal)} />
            </div>
            {metrics.maxChain <= 1 && (
              <p className="t-dim mt-2 text-amber-400/90">
                Nenhuma cadeia — combine ninjas cujos chases casem com os estados que o time causa.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="panel">
          <CardContent className="p-5">
            <SectionTitle icon={<Link2 />} title="Cadeias de Combo" sub="Cada ação que causa estado dispara perseguições, igual ao jogo" />
            {!chains.length && <p className="t-dim">Sem cadeias ainda — monte o time ao lado.</p>}
            <div className="scroll-y max-h-[560px] pr-1">
              <div className="space-y-3">
                {chains.map((c, i) => <ChainView key={i} chain={c} team={team} />)}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ============ Dialog de escolha de ninja (v8.1: mobile-first) ============ */}
      <Dialog open={picking !== null} onOpenChange={o => !o && setPicking(null)}>
        {/* v8.2 — coluna flex: cabeçalho/filtros fixos, SÓ a lista rola (scroll nativo,
            min-h-0) — no mobile nada é cortado nem sobrepõe */}
        <DialogContent className="bg-popover border-white/10 max-w-3xl max-h-[90vh] flex flex-col gap-3 p-4 sm:p-6">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-zinc-100 flex items-center gap-2 flex-wrap text-base">
              Escolher Ninja
              <Chip tone="hot">{picking !== null ? (picking === 0 ? 'Traseira Esq.' : picking === 1 ? 'Traseira Dir.' : 'Frente Centro') : ''}</Chip>
            </DialogTitle>
            <p className="t-dim">Toque no card para colocar no time.</p>
          </DialogHeader>
          <div className="grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_auto_auto] gap-2 shrink-0">
            <Input placeholder="Buscar por nome..." value={search} onChange={e => setSearch(e.target.value)} className="bg-white/[0.04] border-white/10 text-sm h-10 w-full min-w-0" />
            <Select value={element} onValueChange={setElement}>
              <SelectTrigger className="bg-white/[0.04] border-white/10 w-[136px] sm:w-40 text-sm h-10 shrink-0"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-popover border-white/10">
                <SelectItem value="all">Todos elementos</SelectItem>
                {['Água', 'Fogo', 'Vento', 'Raio', 'Terra'].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
            <button className={`pill h-10 justify-center col-span-2 sm:col-span-1 ${onlyOwned ? 'pill-on' : ''}`}
              onClick={() => setOnlyOwned(!onlyOwned)}>
              {onlyOwned ? 'Só os meus' : 'Todos os ninjas'}
            </button>
          </div>
          <p className="text-[11px] text-zinc-400 shrink-0">{pickerResults.length} disponíveis · ordenados por potencial de combo</p>
          <div className="scroll-y flex-1 min-h-0 -mx-1 px-1 pt-1 pb-2">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 auto-rows-fr">
              {pickerResults.slice(0, 120).map(n => (
                <PickerCard key={n.id} n={n} onClick={() => { if (picking !== null) setMember(picking, n.id); setPicking(null) }} />
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** Carta do picker: 3 faixas fixas (nome 2 linhas · rodapé 1 linha) para todas as
 *  cartas da grade ficarem alinhadas, mesmo com nomes longos. */
function PickerCard({ n, onClick }: { n: (typeof NINJAS)[number]; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 p-2.5 tile hover:border-orange-400/60 text-left min-w-0 h-full"
    >
      <NinjaFace ninja={n} size={44} />
      <div className="min-w-0 flex-1 flex flex-col self-stretch">
        <p className="text-xs font-semibold text-zinc-200 leading-tight line-clamp-2 min-h-[2.5em]">{n.namePt}</p>
        <p className="flex items-center gap-1 mt-auto pt-1.5 min-w-0 flex-nowrap">
          <GradeBadge grade={n.grade} />
          <ElementChip element={n.element} className="!text-[9px] !px-1" />
          <span className="ml-auto text-[10px] text-orange-300 font-bold whitespace-nowrap" title={`${n.chases.length} chase(s) no kit`}>
            {n.chases.length > 0 ? `${n.chases.length}×` : ''}
          </span>
        </p>
      </div>
    </button>
  )
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`tile p-3 text-center ${highlight ? 'tile-active' : ''}`}>
      <p className={`text-lg font-semibold num ${highlight ? 'text-orange-300' : 'text-zinc-100'}`}>{value}</p>
      <p className="text-[10px] text-zinc-500 mt-0.5">{label}</p>
    </div>
  )
}

function cleanName(n: string) { return n.replace(/[【】]/g, '') }

function ChainView({ chain, team }: { chain: Chain; team: Team }) {
  const memberName = (idx: number) =>
    idx === 0 ? team.leader.namePt : team.members[idx - 1]?.namePt || '?'
  const memberImg = (idx: number) =>
    idx === 0 ? team.leader.img.avatar : team.members[idx - 1]?.img.avatar
  return (
    <div className="tile p-3">
      <div className="flex items-center gap-2 flex-wrap mb-2">
        <Image src={memberImg(chain.memberIdx) || '/img/avatar-fallback.png'} alt="" width={28} height={28} className="w-7 h-7 rounded object-cover shrink-0" loading="lazy"
          onError={e => { (e.currentTarget as HTMLImageElement).src = '/img/avatar-fallback.png' }} />
        <span className="text-xs font-bold text-zinc-200 truncate">{cleanName(memberName(chain.memberIdx))}</span>
        <Chip>{chain.kind === 'mystic' ? 'MÍSTICO' : 'NORMAL'} {ptSkillName(chain.skillName)}</Chip>
        <Chip tone="hot">{chain.length} golpes</Chip>
        <span className="ml-auto flex items-center gap-1"><StateChip id={chain.startState} /></span>
      </div>
      <div className="space-y-1.5">
        {chain.steps.map((s, i) => (
          <div key={i} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span className="text-orange-400 font-bold w-4 shrink-0">{i + 1}.</span>
            <Image src={memberImg(s.memberIdx) || '/img/avatar-fallback.png'} alt="" width={20} height={20} className="w-5 h-5 rounded object-cover shrink-0" loading="lazy"
              onError={e => { (e.currentTarget as HTMLImageElement).src = '/img/avatar-fallback.png' }} />
            <span className="text-zinc-300 font-medium min-w-0 max-w-[40%] truncate shrink-0">{cleanName(memberName(s.memberIdx))}</span>
            <span className="text-zinc-400 min-w-0 truncate">{ptSkillName(s.chase.name)}</span>
            {/* v8.2 — estados na própria linha no mobile (indentados), à direita no desktop */}
            <span className="basis-full sm:basis-auto flex sm:ml-auto items-center gap-1 shrink-0 pl-[44px] sm:pl-0"><StateFlow from={s.trigger} to={s.caused} /></span>
          </div>
        ))}
      </div>
    </div>
  )
}
