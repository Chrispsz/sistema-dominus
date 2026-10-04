'use client'
import { useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { NINJAS, STARTER_PACK, PETS } from '@/lib/nol'
import { DominusAccount, TALENT_LADDER, unlockedAtLevel } from '@/lib/dominus'
import { GradeBadge, SectionTitle } from './ui-bits'

interface Props {
  ownedIds: string[]
  setOwned: (ids: string[]) => void
  account: DominusAccount
  setAccount: (a: DominusAccount) => void
  setMainLevel: (lv: number) => void
  goToDb: () => void
}

/**
 * v7.15 — ABA SLIM: a grade de ninjas MOROU na aba 📖 Ninjas (mesma página:
 * clique = ler o kit completo, ✓ = marcar como seu). Aqui fica SÓ a conta:
 * Main, talentos e invocações — zero redundância de 346 cartas duas vezes.
 */
export default function Roster({ ownedIds, setOwned, account, setAccount, setMainLevel, goToDb }: Props) {
  const ownedPets = account.ownedPets || []
  const togglePet = (id: string) => {
    const has = ownedPets.includes(id)
    const nextPets = has ? ownedPets.filter(x => x !== id) : [...ownedPets, id]
    // desmarcou a invocação que estava FIXADA → volta para AUTO
    const nextPetId = !has ? account.petId : (account.petId === id ? 'auto' : account.petId)
    setAccount({ ...account, ownedPets: nextPets, petId: nextPetId })
  }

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
          <div className="grid md:grid-cols-2 gap-3">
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
                Ataque Normal lv.{TALENT_LADDER.normal.join('/')} · Chase lv.{TALENT_LADDER.chase.join('/')} · Jutsu Místico lv.{TALENT_LADDER.mystic.join('/')}
              </p>
            </div>
            {/* Talentos desbloqueados */}
            <div className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
              <p className="text-xs font-bold text-slate-200 mb-2">Talentos disponíveis para o engine</p>
              <div className="grid grid-cols-3 gap-2">
                {(['normal', 'chase', 'mystic'] as const).map(kind => (
                  <div key={kind}>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                      {kind === 'normal' ? 'Ataque Normal' : kind === 'chase' ? 'Chase' : 'Jutsu Místico'}
                    </p>
                    <div className="space-y-1">
                      {(account.unlocked?.[kind] ?? []).map((on, i) => (
                        <button
                          key={i}
                          onClick={() => setAccount({ ...account, unlocked: { ...account.unlocked, [kind]: (account.unlocked?.[kind] ?? []).map((v, j) => j === i ? !v : v) } })}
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
          </div>

          {/* Invocações — MULTI-SELEÇÃO (v7.15): marque TODAS as que a conta tem */}
          <div className="rounded-lg border border-stone-700 bg-stone-800/40 p-3 mt-3">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <p className="text-xs font-bold text-slate-200">Invocações (Kuchiyose) — marque TODAS as suas</p>
              <Badge variant="outline" className="text-[10px] border-cyan-500/40 text-cyan-300 font-mono">
                {ownedPets.length > 0 ? `${ownedPets.length}/12 marcadas` : 'nenhuma marcada = AUTO usa o banco (12 × variantes)'}
              </Badge>
              <Select value={account.petId === 'auto' || account.petId === 'none' ? account.petId : account.petId} onValueChange={v => setAccount({ ...account, petId: v })}>
                <SelectTrigger className="bg-stone-800 border-stone-600 text-xs w-fit ml-auto h-7"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-stone-900 border-stone-700">
                  <SelectItem value="auto">🤖 AUTO — as SUAS marcadas (senão, banco 12)</SelectItem>
                  <SelectItem value="none">✗ Sem invocação</SelectItem>
                  {PETS.filter(p => ownedPets.includes(p.id)).map(p => (
                    <SelectItem key={p.id} value={p.id}>📌 fixar: {p.namePt || p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
              {PETS.map(p => {
                const has = ownedPets.includes(p.id)
                return (
                  <button key={p.id} onClick={() => togglePet(p.id)} title={p.desPt || p.des}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-left transition-colors ${has
                      ? 'border-emerald-500/50 bg-emerald-500/10'
                      : 'border-stone-700 bg-stone-900/40 hover:border-emerald-400/40'}`}>
                    <span className={`w-4 h-4 rounded border shrink-0 flex items-center justify-center text-[10px] ${has ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-stone-600'}`}>
                      {has ? '✓' : ''}
                    </span>
                    <div className="min-w-0">
                      <p className={`text-[11px] font-bold truncate ${has ? 'text-emerald-200' : 'text-slate-400'}`}>{p.namePt || p.name}</p>
                      <p className="text-[10px] text-slate-500 truncate">{p.variants.length} variante(s) · {p.grade}</p>
                    </div>
                  </button>
                )
              })}
            </div>
            <p className="text-[10px] text-slate-500 mt-2">
              Regra v7.17: a mecânica de batalha das 12 do banco é COMPLETA (fonte oficial do jogo) — no AUTO o engine testa o banco
              INTEIRO × variantes e anexa a que estende a sua cadeia (veja 🐾 no ranking). Marcou as SUAS aqui? Elas têm prioridade.
              Fixar uma = só ela entra na conta. ✗ Sem invocação desliga tudo. Faltam FOTOS e escalas por estrela (não afetam a
              simulação) — mande prints para completar a apresentação.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Pool da conta — SEM grade duplicada: as 346 cartas vivem na aba 📖 Ninjas */}
      <Card className="bg-stone-900/70 border-stone-700/60">
        <CardContent className="p-4">
          <SectionTitle icon="📦" title="Meu Pool" sub="As cartas agora moram num lugar só: a aba 📖 Ninjas tem busca, filtros, o kit completo E o ✓ de posse na mesma página" />
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
            <StatBox label="Total" value={stats.total} />
            <StatBox label="SS" value={stats.SS} />
            <StatBox label="S" value={stats.S} />
            <StatBox label="A" value={stats.A} />
            <StatBox label="B" value={stats.B} />
            <StatBox label="Com chase" value={stats.withChase} />
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-white" onClick={() => setOwned(STARTER_PACK)}>
              🍥 Marcar pacote de iniciante F2P
            </Button>
            <Button size="sm" variant="outline" className="border-stone-700" onClick={() => setOwned(NINJAS.map(n => n.id))}>
              Marcar todos
            </Button>
            <Button size="sm" variant="outline" className="border-stone-700" onClick={() => setOwned([])}>
              Limpar
            </Button>
            <Button size="sm" variant="outline" className="border-cyan-500/40 text-cyan-300" onClick={goToDb}>
              📖 marcar/ler os ninjas →
            </Button>
            <Badge variant="outline" className="border-stone-600 text-slate-400 text-xs self-center">
              Salvo automaticamente no seu navegador
            </Badge>
          </div>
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
