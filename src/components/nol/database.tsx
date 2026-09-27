'use client'
import { useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { NINJAS, MOVE_STATES, statePt } from '@/lib/nol'
import { GradeBadge, ElementChip, StateChip, NinjaFace, SectionTitle } from './ui-bits'

const TRIGGERS = [
  { id: 'all', label: 'Gatilho: todos' },
  { id: '30000053', label: 'Persegue Derrubado' },
  { id: '30000054', label: 'Persegue Flut. Baixa' },
  { id: '30000055', label: 'Persegue Flut. Alta' },
  { id: '30000056', label: 'Persegue Repulsão' },
  { id: 'none', label: 'Sem perseguição' },
]

export default function NinjaDatabase() {
  const [search, setSearch] = useState('')
  const [element, setElement] = useState('all')
  const [grade, setGrade] = useState('all')
  const [trigger, setTrigger] = useState('all')
  const [detail, setDetail] = useState<typeof NINJAS[number] | null>(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return NINJAS.filter(n => {
      if (element !== 'all' && n.element !== element) return false
      if (grade !== 'all' && n.grade !== grade) return false
      if (trigger === 'none' && n.chases.length > 0) return false
      if (trigger !== 'all' && trigger !== 'none' && !n.chases.some(c => c.triggers.includes(trigger))) return false
      if (q && !n.namePt.toLowerCase().includes(q) && !n.name.includes(q)) return false
      return true
    })
  }, [search, element, grade, trigger])

  return (
    <div className="space-y-4">
      <Card className="bg-stone-900/70 border-stone-700/60">
        <CardContent className="p-4">
          <SectionTitle icon="📖" title="Banco de Ninjas" sub={`${NINJAS.length} ninjas com dados oficiais completos — habilidades, perseguições, estados e stats`} />
          <div className="flex gap-2 flex-wrap mb-3">
            <Input placeholder="Buscar por nome (PT ou CN)..." value={search} onChange={e => setSearch(e.target.value)}
              className="bg-stone-800 border-stone-700 text-sm flex-1 min-w-[180px]" />
            <Select value={element} onValueChange={setElement}>
              <SelectTrigger className="bg-stone-800 border-stone-700 w-[135px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-stone-900 border-stone-700">
                <SelectItem value="all">Elemento: todos</SelectItem>
                {['Água', 'Fogo', 'Vento', 'Raio', 'Terra'].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={grade} onValueChange={setGrade}>
              <SelectTrigger className="bg-stone-800 border-stone-700 w-[105px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-stone-900 border-stone-700">
                <SelectItem value="all">Grau: todos</SelectItem>
                {['SS', 'S', 'A', 'B'].map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={trigger} onValueChange={setTrigger}>
              <SelectTrigger className="bg-stone-800 border-stone-700 w-[170px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-stone-900 border-stone-700">
                {TRIGGERS.map(t => <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs text-slate-500 mb-2">{filtered.length} ninjas encontrados</p>
          <ScrollArea className="max-h-[560px] pr-2">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-2">
              {filtered.map(n => (
                <button key={n.id} onClick={() => setDetail(n)}
                  className="flex flex-col items-center p-2 rounded-lg border border-stone-700 bg-stone-800/50 hover:border-emerald-400/60 text-center">
                  <NinjaFace ninja={n} size={64} />
                  <p className="text-[11px] font-semibold text-slate-200 mt-1 leading-tight line-clamp-2">{n.namePt}</p>
                  <div className="flex gap-1 items-center mt-1">
                    <GradeBadge grade={n.grade} />
                    <ElementChip element={n.element} />
                  </div>
                </button>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      <Dialog open={!!detail} onOpenChange={o => !o && setDetail(null)}>
        <DialogContent className="bg-stone-900 border-stone-700 max-w-2xl max-h-[85vh] overflow-y-auto">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle className="text-slate-100 flex items-center gap-2 flex-wrap">
                  <GradeBadge grade={detail.grade} />
                  {detail.namePt}
                  <span className="text-sm text-slate-500 font-normal">{detail.name}</span>
                  <ElementChip element={detail.element} />
                </DialogTitle>
              </DialogHeader>
              <div className="flex gap-4 flex-wrap">
                <img src={detail.img.painting} alt={detail.namePt} className="w-28 h-28 rounded-lg object-cover border border-stone-700" />
                <div className="flex-1 min-w-[200px]">
                  <p className="text-xs text-slate-400 mb-2">{detail.summary}</p>
                  <div className="grid grid-cols-5 gap-1">
                    {(['life', 'attack', 'defense', 'ninjutsu', 'resistance'] as const).map(k => (
                      <div key={k} className="text-center">
                        <p className="text-sm font-bold text-slate-200">{detail.stats[k]}</p>
                        <p className="text-[9px] text-slate-500">
                          {k === 'life' ? 'Vida' : k === 'attack' ? 'Ataque' : k === 'defense' ? 'Defesa' : k === 'ninjutsu' ? 'Ninjutsu' : 'Resist.'}
                        </p>
                      </div>
                    ))}
                  </div>
                  {detail.tags.length > 0 && (
                    <div className="flex gap-1 flex-wrap mt-2">
                      {detail.tags.map(t => <Badge key={t} variant="outline" className="text-[9px] border-stone-600 text-slate-400">{t}</Badge>)}
                    </div>
                  )}
                </div>
              </div>
              <SkillBlock title="ÓTIMA (Místico)" skill={detail.mystic} showChakra />
              <SkillBlock title="Ataque Normal" skill={detail.normal} />
              {detail.chases.length > 0 && (
                <div>
                  <p className="text-sm font-bold text-emerald-300 mb-1">Perseguições (追打)</p>
                  {detail.chases.map((c, i) => (
                    <div key={i} className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2 mb-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-100">{c.name.replace(/[【】]/g, '')}</span>
                        <span className="text-[10px] text-slate-400">dispara <b>{c.times}×</b>/rodada</span>
                        <div className="ml-auto flex gap-1 items-center">
                          <span className="text-[9px] text-slate-500">gatilho:</span>
                          {c.triggers.map(t => <StateChip key={t} id={t} />)}
                          <span className="text-emerald-400">→</span>
                          {c.effects.length ? c.effects.map(e => <StateChip key={e} id={e} />) : <span className="text-[10px] text-slate-500">sem estado</span>}
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{c.des}</p>
                    </div>
                  ))}
                </div>
              )}
              {detail.passives.length > 0 && (
                <div>
                  <p className="text-sm font-bold text-purple-300 mb-1">Passivas</p>
                  {detail.passives.map((p, i) => (
                    <div key={i} className="rounded-lg border border-purple-500/20 bg-purple-500/5 p-2 mb-1.5">
                      <span className="text-xs font-bold text-slate-100">{p.name.replace(/[【】]/g, '')}</span>
                      <p className="text-[11px] text-slate-400 mt-0.5">{p.des}</p>
                    </div>
                  ))}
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
  return (
    <div>
      <p className="text-sm font-bold text-sky-300 mb-1">{title}
        {showChakra && 'chakra' in skill && (skill as { chakra?: number }).chakra ? (
          <span className="text-[10px] text-slate-400 ml-2">💧 {(skill as { chakra?: number }).chakra} chakra</span>
        ) : null}
      </p>
      <div className="rounded-lg border border-sky-500/20 bg-sky-500/5 p-2">
        <span className="text-xs font-bold text-slate-100">{skill.name.replace(/[【】]/g, '')}</span>
        <p className="text-[11px] text-slate-400 mt-0.5">{skill.des}</p>
        {skill.effects.length > 0 && (
          <div className="flex gap-1 mt-1 items-center">
            <span className="text-[9px] text-slate-500">estados:</span>
            {skill.effects.map(e => <StateChip key={e} id={e} />)}
          </div>
        )}
      </div>
    </div>
  )
}
