'use client'
import { useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { NINJAS, STARTER_PACK } from '@/lib/nol'
import { GradeBadge, ElementChip, NinjaFace, SectionTitle } from './ui-bits'

interface Props {
  ownedIds: string[]
  setOwned: (ids: string[]) => void
}

export default function Roster({ ownedIds, setOwned }: Props) {
  const [search, setSearch] = useState('')
  const [element, setElement] = useState('all')
  const [grade, setGrade] = useState('all')
  const [onlyChase, setOnlyChase] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return NINJAS.filter(n => {
      if (element !== 'all' && n.element !== element) return false
      if (grade !== 'all' && n.grade !== grade) return false
      if (onlyChase && n.chases.length === 0) return false
      if (q && !n.namePt.toLowerCase().includes(q) && !n.name.includes(q)) return false
      return true
    })
  }, [search, element, grade, onlyChase])

  const toggle = (id: string) => {
    setOwned(ownedIds.includes(id) ? ownedIds.filter(x => x !== id) : [...ownedIds, id])
  }
  const ownedSet = new Set(ownedIds)

  const owned = useMemo(() => NINJAS.filter(n => ownedIds.includes(n.id)), [ownedIds])
  const stats = {
    total: owned.length,
    SS: owned.filter(n => n.grade === 'SS').length,
    S: owned.filter(n => n.grade === 'S').length,
    A: owned.filter(n => n.grade === 'A').length,
    B: owned.filter(n => n.grade === 'B').length,
    withChase: owned.filter(n => n.chases.length > 0).length,
  }

  return (
    <div className="space-y-4">
      <Card className="bg-stone-900/70 border-stone-700/60">
        <CardContent className="p-4">
          <SectionTitle icon="📦" title="Meus Ninjas" sub="Marque os ninjas da sua conta — o Recomendador usa este pool para montar as melhores formações" />
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
            <StatBox label="Total" value={stats.total} />
            <StatBox label="SS" value={stats.SS} />
            <StatBox label="S" value={stats.S} />
            <StatBox label="A" value={stats.A} />
            <StatBox label="B" value={stats.B} />
            <StatBox label="Com 追打" value={stats.withChase} />
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-white"
              onClick={() => setOwned(STARTER_PACK)}>
              🍥 Marcar pacote de iniciante F2P
            </Button>
            <Button size="sm" variant="outline" className="border-stone-700"
              onClick={() => setOwned(NINJAS.map(n => n.id))}>
              Marcar todos
            </Button>
            <Button size="sm" variant="outline" className="border-stone-700"
              onClick={() => setOwned([])}>
              Limpar
            </Button>
            <Badge variant="outline" className="border-stone-600 text-slate-400 text-xs self-center">
              Salvo automaticamente no seu navegador
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-stone-900/70 border-stone-700/60">
        <CardContent className="p-4">
          <div className="flex gap-2 flex-wrap mb-3">
            <Input placeholder="Buscar por nome..." value={search} onChange={e => setSearch(e.target.value)}
              className="bg-stone-800 border-stone-700 text-sm flex-1 min-w-[160px]" />
            <Select value={element} onValueChange={setElement}>
              <SelectTrigger className="bg-stone-800 border-stone-700 w-[135px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-stone-900 border-stone-700">
                <SelectItem value="all">Elemento: todos</SelectItem>
                {['Água', 'Fogo', 'Vento', 'Raio', 'Terra'].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={grade} onValueChange={setGrade}>
              <SelectTrigger className="bg-stone-800 border-stone-700 w-[110px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-stone-900 border-stone-700">
                <SelectItem value="all">Grau: todos</SelectItem>
                {['SS', 'S', 'A', 'B'].map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button size="sm" variant={onlyChase ? 'default' : 'outline'}
              className={onlyChase ? 'bg-emerald-500' : 'border-stone-700'}
              onClick={() => setOnlyChase(!onlyChase)}>
              Só com perseguição
            </Button>
          </div>
          <ScrollArea className="max-h-[540px] pr-2">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
              {filtered.map(n => {
                const owned = ownedSet.has(n.id)
                return (
                  <button
                    key={n.id}
                    onClick={() => toggle(n.id)}
                    className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-colors ${owned ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-stone-700 bg-stone-800/50 hover:border-emerald-400/50'}`}
                  >
                    <NinjaFace ninja={n} size={44} owned={owned} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-200 truncate">{n.namePt}</p>
                      <p className="text-[9px] text-slate-500 truncate">{n.name}</p>
                      <div className="flex gap-1 items-center mt-0.5">
                        <ElementChip element={n.element} />
                        {n.chases.length > 0 && (
                          <Badge variant="outline" className="text-[8px] px-1 py-0 border-emerald-500/40 text-emerald-300">追打</Badge>
                        )}
                      </div>
                    </div>
                    <span className={`w-4 h-4 rounded border shrink-0 flex items-center justify-center text-[10px] ${owned ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-stone-600'}`}>
                      {owned ? '✓' : ''}
                    </span>
                  </button>
                )
              })}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}

function StatBox({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-stone-700 bg-stone-800/50 p-2 text-center">
      <p className="text-lg font-black text-slate-100">{value}</p>
      <p className="text-[10px] text-slate-500">{label}</p>
    </div>
  )
}
