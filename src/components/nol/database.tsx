'use client'
import { useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { NINJAS, MOVE_STATES, statePt, ALIAS_BY_ID } from '@/lib/nol'
import { ptSkillName, ptSkillDes, cnResidual, ptSummary } from '@/lib/skillTranslate'
import { GradeBadge, ElementChip, StateChip, NinjaFace, SectionTitle } from './ui-bits'
import { BookOpen } from 'lucide-react'

const TRIGGERS = [
  { id: 'all', label: 'Gatilho: todos' },
  { id: '30000053', label: 'Persegue Derrubado' },
  { id: '30000054', label: 'Persegue Flut. Baixa' },
  { id: '30000055', label: 'Persegue Flut. Alta' },
  { id: '30000056', label: 'Persegue Repulsão' },
  { id: 'none', label: 'Sem chase' },
]

interface Props {
  ownedIds: string[]
  setOwned: (ids: string[]) => void
}

/**
 * v7.15 — UMA PÁGINA SÓ: ler o kit completo E marcar posse no mesmo lugar
 * (a antiga grade duplicada do Minha Conta foi unificada aqui).
 * Clique na carta = abre o kit · ✓ no canto = marca/desmarca na sua conta.
 */
export default function NinjaDatabase({ ownedIds, setOwned }: Props) {
  const [search, setSearch] = useState('')
  const [element, setElement] = useState('all')
  const [grade, setGrade] = useState('all')
  const [trigger, setTrigger] = useState('all')
  const [mineOnly, setMineOnly] = useState(false)
  const [detail, setDetail] = useState<typeof NINJAS[number] | null>(null)
  const ownedSet = useMemo(() => new Set(ownedIds), [ownedIds])

  const toggleOwned = (id: string) =>
    setOwned(ownedIds.includes(id) ? ownedIds.filter(x => x !== id) : [...ownedIds, id])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return NINJAS.filter(n => {
      if (mineOnly && !ownedSet.has(n.id)) return false
      if (element !== 'all' && n.element !== element) return false
      if (grade !== 'all' && n.grade !== grade) return false
      if (trigger === 'none' && n.chases.length > 0) return false
      if (trigger !== 'all' && trigger !== 'none' && !n.chases.some(c => c.triggers.includes(trigger))) return false
      if (q && !n.namePt.toLowerCase().includes(q) && !n.name.includes(q)) {
        const a = ALIAS_BY_ID[n.id]
        if (!a || ![a.alias, ...(a.also || [])].some(x => x.toLowerCase().includes(q))) return false
      }
      return true
    })
  }, [search, element, grade, trigger, mineOnly, ownedSet])

  return (
    <div className="space-y-4">
      <Card className="panel">
        <CardContent className="p-5">
          <SectionTitle icon={<BookOpen />} title="Banco de Ninjas · Minha Conta" sub="Uma página só: clique na carta para ler o kit completo, ✓ no canto para marcar como seu — o DOMINUS usa o pool marcado" />
          <div className="flex gap-2 flex-wrap mb-3">
            <Input placeholder="Buscar por nome (PT, CN ou apelido)..." value={search} onChange={e => setSearch(e.target.value)}
              className="bg-white/[0.04] border-white/10 text-sm flex-1 min-w-[180px]" />
            <Select value={element} onValueChange={setElement}>
              <SelectTrigger className="bg-white/[0.04] border-white/10 w-[135px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-popover border-white/10">
                <SelectItem value="all">Elemento: todos</SelectItem>
                {['Água', 'Fogo', 'Vento', 'Raio', 'Terra'].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={grade} onValueChange={setGrade}>
              <SelectTrigger className="bg-white/[0.04] border-white/10 w-[105px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-popover border-white/10">
                <SelectItem value="all">Grau: todos</SelectItem>
                {['SS', 'S', 'A', 'B'].map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={trigger} onValueChange={setTrigger}>
              <SelectTrigger className="bg-white/[0.04] border-white/10 w-[170px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-popover border-white/10">
                {TRIGGERS.map(t => <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button size="sm" variant={mineOnly ? 'default' : 'outline'}
              className={mineOnly ? 'bg-emerald-500' : 'border-emerald-500/40 text-emerald-300'}
              onClick={() => setMineOnly(!mineOnly)}>
              ✓ só meus ({ownedIds.length})
            </Button>
          </div>
          <p className="text-xs text-zinc-500 mb-2">{filtered.length} ninjas · clique = ler o kit · ✓ = marcar posse</p>
          <ScrollArea className="max-h-[560px] pr-2">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-2">
              {filtered.map(n => {
                const owned = ownedSet.has(n.id)
                return (
                  <div key={n.id}
                    onClick={() => setDetail(n)}
                    className={`relative flex flex-col items-center p-2 rounded-lg border text-center cursor-pointer transition-colors ${owned ? 'border-emerald-400/40 bg-emerald-500/[0.05] hover:border-emerald-400/60' : 'border-white/10 bg-white/[0.02] hover:border-white/[0.2]'}`}>
                    <button
                      onClick={e => { e.stopPropagation(); toggleOwned(n.id) }}
                      title={owned ? 'desmarcar da minha conta' : 'marcar como meu'}
                      className={`absolute top-1 right-1 w-5 h-5 rounded border flex items-center justify-center text-[10px] font-semibold ${owned ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-white/[0.12] panel text-transparent hover:text-zinc-500'}`}>
                      ✓
                    </button>
                    <NinjaFace ninja={n} size={64} owned={owned} />
                    <p className="text-[11px] font-semibold text-zinc-200 mt-1 leading-tight line-clamp-2">{n.namePt}</p>
                    {ALIAS_BY_ID[n.id] && (
                      <p className="text-[10px] font-semibold text-amber-300/90 leading-tight mt-0.5">🔊 “{[ALIAS_BY_ID[n.id].alias, ...(ALIAS_BY_ID[n.id].also || [])].join(' · ')}”</p>
                    )}
                    <div className="flex gap-1 items-center mt-1">
                      <GradeBadge grade={n.grade} />
                      <ElementChip element={n.element} />
                    </div>
                  </div>
                )
              })}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      <Dialog open={!!detail} onOpenChange={o => !o && setDetail(null)}>
        <DialogContent className="bg-popover border-white/10 max-w-2xl max-h-[85vh] overflow-y-auto">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle className="text-zinc-100 flex items-center gap-2 flex-wrap">
                  <GradeBadge grade={detail.grade} />
                  {detail.namePt}
                  {ALIAS_BY_ID[detail.id] && (
                    <Badge className="text-[10px] bg-amber-500/15 text-amber-300 border-amber-500/40">🔊 “{[ALIAS_BY_ID[detail.id].alias, ...(ALIAS_BY_ID[detail.id].also || [])].join(' · ')}” na comunidade</Badge>
                  )}
                  <span className="text-sm text-zinc-500 font-normal">{detail.name}</span>
                  <ElementChip element={detail.element} />
                </DialogTitle>
              </DialogHeader>
              <div className="flex flex-col sm:flex-row gap-4">
                <img src={detail.img.painting} alt={detail.namePt} className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover border border-white/10 self-center" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-zinc-400 mb-2">{ptSummary(detail)}</p>
                  <div className="grid grid-cols-5 gap-1">
                    {(['life', 'attack', 'defense', 'ninjutsu', 'resistance'] as const).map(k => (
                      <div key={k} className="text-center">
                        <p className="text-sm font-bold text-zinc-200">{detail.stats[k]}</p>
                        <p className="text-[10px] text-zinc-500">
                          {k === 'life' ? 'Vida' : k === 'attack' ? 'Ataque' : k === 'defense' ? 'Defesa' : k === 'ninjutsu' ? 'Ninjutsu' : 'Resist.'}
                        </p>
                      </div>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    className={`mt-2 w-full font-bold ${ownedSet.has(detail.id) ? 'bg-emerald-500 hover:bg-emerald-500/90 text-[#09090b] font-medium' : 'border border-emerald-500/40 bg-transparent text-emerald-300 hover:bg-emerald-500/10'}`}
                    onClick={() => toggleOwned(detail.id)}>
                    {ownedSet.has(detail.id) ? '✓ na MINHA CONTA — toque p/ desmarcar' : '+ MARCAR COMO MEU (entra no pool)'}
                  </Button>
                  {detail.tags.length > 0 && (
                    <div className="flex gap-1 flex-wrap mt-2">
                      {detail.tags.map(t => <Badge key={t} variant="outline" className="text-[10px] border-white/[0.12] text-zinc-400">{t}</Badge>)}
                    </div>
                  )}
                </div>
              </div>
              <SkillBlock title="Jutsu Místico" skill={detail.mystic} showChakra />
              <SkillBlock title="Ataque Normal" skill={detail.normal} />
              {detail.chases.length > 0 && (
                <div>
                  <p className="text-sm font-bold text-emerald-300 mb-1">Chases (emendam o combo)</p>
                  {detail.chases.map((c, i) => {
                    const nm = ptSkillName(c.name), de = ptSkillDes(c.des)
                    return (
                    <div key={i} className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2 mb-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-zinc-100">{nm}</span>
                        <span className="text-[10px] text-zinc-400">dispara <b>{c.times}×</b>/rodada</span>
                        <div className="ml-auto flex gap-1 items-center">
                          <span className="text-[10px] text-zinc-500">gatilho:</span>
                          {c.triggers.map(t => <StateChip key={t} id={t} />)}
                          <span className="text-emerald-400">→</span>
                          {c.effects.length ? c.effects.map(e => <StateChip key={e} id={e} />) : <span className="text-[10px] text-zinc-500">sem estado</span>}
                        </div>
                      </div>
                      <p className="text-[11px] text-zinc-300 mt-1">{de}</p>
                      {cnResidual(de) > 0 && (
                        <details className="mt-1">
                          <summary className="text-[10px] text-zinc-600 cursor-pointer select-none hover:text-zinc-500">texto original CN (para achar no jogo)</summary>
                          <p className="text-[10px] text-zinc-500 font-mono mt-0.5">{c.des}</p>
                        </details>
                      )}
                    </div>
                    )
                  })}
                </div>
              )}
              {detail.passives.length > 0 && (
                <div>
                  <p className="text-sm font-bold text-purple-300 mb-1">Passivas</p>
                  {detail.passives.map((p, i) => {
                    const nm = ptSkillName(p.name), de = ptSkillDes(p.des)
                    return (
                    <div key={i} className="rounded-lg border border-purple-500/20 bg-purple-500/5 p-2 mb-1.5">
                      <span className="text-xs font-bold text-zinc-100">{nm}</span>
                      <p className="text-[11px] text-zinc-300 mt-0.5">{de}</p>
                      {cnResidual(de) > 0 && (
                        <details className="mt-1">
                          <summary className="text-[10px] text-zinc-600 cursor-pointer select-none hover:text-zinc-500">texto original CN (para achar no jogo)</summary>
                          <p className="text-[10px] text-zinc-500 font-mono mt-0.5">{p.des}</p>
                        </details>
                      )}
                    </div>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function SkillBlock({ title, skill, showChakra }: { title: string; skill: { name: string; des: string; effects: string[] }; showChakra?: boolean }) {
  const nm = ptSkillName(skill.name)
  const de = ptSkillDes(skill.des)
  return (
    <div>
      <p className="text-sm font-bold text-sky-300 mb-1">{title}
        {showChakra && 'chakra' in skill && (skill as { chakra?: number }).chakra ? (
          <span className="text-[10px] text-zinc-400 ml-2">💧 {(skill as { chakra?: number }).chakra} chakra</span>
        ) : null}
      </p>
      <div className="rounded-lg border border-sky-500/20 bg-sky-500/5 p-2">
        <span className="text-xs font-bold text-zinc-100">{nm}</span>
        {cnResidual(nm) > 0 && <span className="text-[10px] text-zinc-500 font-mono ml-1.5">{skill.name.replace(/[【】]/g, '')}</span>}
        <p className="text-[11px] text-zinc-300 mt-0.5">{de}</p>
        {cnResidual(de) > 0 && (
          <details className="mt-1">
            <summary className="text-[10px] text-zinc-600 cursor-pointer select-none hover:text-zinc-500">texto original CN (para achar no jogo)</summary>
            <p className="text-[10px] text-zinc-500 font-mono mt-0.5">{skill.des}</p>
          </details>
        )}
        {skill.effects.length > 0 && (
          <div className="flex gap-1 mt-1 items-center">
            <span className="text-[10px] text-zinc-500">estados:</span>
            {skill.effects.map(e => <StateChip key={e} id={e} />)}
          </div>
        )}
      </div>
    </div>
  )
}
