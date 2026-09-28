'use client'
import { useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { NINJAS, STARTER_PACK, PETS } from '@/lib/nol'
import { DominusAccount, TALENT_LADDER, unlockedAtLevel } from '@/lib/dominus'
import { GradeBadge, ElementChip, NinjaFace, SectionTitle } from './ui-bits'

interface Props {
  ownedIds: string[]
  setOwned: (ids: string[]) => void
  account: DominusAccount
  setAccount: (a: DominusAccount) => void
  setMainLevel: (lv: number) => void
}

export default function Roster({ ownedIds, setOwned, account, setAccount, setMainLevel }: Props) {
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
      {/* Main & Invocação — configuração da conta */}
      <Card className="bg-stone-900/70 border-amber-500/25">
        <CardContent className="p-4">
          <SectionTitle icon="🎯" title="Main & Invocação" sub="O nível do Main desbloqueia talentos (escada padrão da comunidade CN — ajuste os toggles se a sua conta divergir). A invocação entra na cadeia como um perseguidor a mais." />
          <div className="grid md:grid-cols-3 gap-3">
            {/* Nível */}
            <div className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
              <p className="text-xs font-bold text-slate-200 mb-2">Nível do Main</p>
              <div className="flex items-center gap-2">
                <Input
                  type="number" min={1} max={100}
                  value={account.mainLevel}
                  onChange={e => setMainLevel(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
                  className="bg-stone-800 border-stone-600 w-20 text-center font-mono font-black text-amber-300"
                />
                <input
                  type="range" min={1} max={100} value={account.mainLevel}
                  onChange={e => setMainLevel(Number(e.target.value))}
                  className="flex-1 accent-amber-400"
                />
              </div>
              <p className="text-[10px] text-slate-500 mt-2">
                Subiu de nível? Arraste e os talentos desbloqueiam pela escada: Ataque Normal lv.{TALENT_LADDER.normal.join('/')} · Chase lv.{TALENT_LADDER.chase.join('/')} · Jutsu Místico lv.{TALENT_LADDER.mystic.join('/')}
              </p>
            </div>
            {/* Talentos desbloqueados */}
            <div className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
              <p className="text-xs font-bold text-slate-200 mb-2">Talentos disponíveis para o engine</p>
              <div className="grid grid-cols-3 gap-2">
                {(['normal', 'chase', 'mystic'] as const).map(kind => (
                  <div key={kind}>
                    <p className="text-[9px] uppercase tracking-wider text-slate-500 mb-1">
                      {kind === 'normal' ? 'Ataque Normal' : kind === 'chase' ? 'Chase' : 'Jutsu Místico'}
                    </p>
                    <div className="space-y-1">
                      {account.unlocked[kind].map((on, i) => (
                        <button
                          key={i}
                          onClick={() => setAccount({ ...account, unlocked: { ...account.unlocked, [kind]: account.unlocked[kind].map((v, j) => j === i ? !v : v) } })}
                          className={`w-full text-[10px] px-1.5 py-1 rounded border font-mono ${on
                            ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                            : 'border-stone-700 bg-stone-900/50 text-slate-600 line-through'}`}
                        >
                          slot {i + 1} {on ? '✓' : '✗'}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setAccount({ ...account, unlocked: unlockedAtLevel(account.mainLevel) })}
                className="text-[10px] text-cyan-400 hover:text-cyan-300 mt-2 font-mono"
              >
                ↻ recalcular pelo nível {account.mainLevel}
              </button>
            </div>
            {/* Invocação */}
            <div className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
              <p className="text-xs font-bold text-slate-200 mb-2">Invocações (Kuchiyose)</p>
              <Select value={account.petId} onValueChange={v => setAccount({ ...account, petId: v })}>
                <SelectTrigger className="bg-stone-800 border-stone-600 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-stone-900 border-stone-700">
                  <SelectItem value="auto">🤖 AUTO — engine escolhe a melhor</SelectItem>
                  <SelectItem value="none">✗ Sem invocação</SelectItem>
                  {PETS.map(p => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.namePt || p.name} ({p.grade}) — {p.des}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[10px] text-slate-500 mt-2">
                Cada invocação tem 3 variantes de chase (2 destravam com treino). No AUTO o engine testa todas e anexa a que estende sua cadeia — veja 🐾 no ranking.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-stone-900/70 border-stone-700/60">
        <CardContent className="p-4">
          <SectionTitle icon="📦" title="Meus Ninjas" sub="Marque os ninjas da sua conta — o DOMINUS usa este pool para montar as melhores formações" />
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
            <StatBox label="Total" value={stats.total} />
            <StatBox label="SS" value={stats.SS} />
            <StatBox label="S" value={stats.S} />
            <StatBox label="A" value={stats.A} />
            <StatBox label="B" value={stats.B} />
            <StatBox label="Com chase" value={stats.withChase} />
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
              Só com chase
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
                          <Badge variant="outline" className="text-[8px] px-1 py-0 border-emerald-500/40 text-emerald-300">chase</Badge>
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
