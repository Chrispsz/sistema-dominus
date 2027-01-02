'use client'
import { useMemo, useRef } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { NINJAS, STARTER_PACK, PETS, NINJA_BY_ID } from '@/lib/nol'
import { DominusAccount, TALENT_LADDER, unlockedAtLevel } from '@/lib/dominus'
import { GradeBadge, SectionTitle, Chip } from './ui-bits'
import { Crosshair, Package, Download, Upload, ChevronRight } from 'lucide-react'
import summonCatalogJson from '@/data/summon_catalog.json'

const SUMMON_CATALOG = summonCatalogJson as { pending: { cn: string; pt: string | null }[] }

// v8.4 — presets fixos: a conta real do dono lida do print de 01/01/2027
// (Main Raio lv46 · Homem Mascarado [Ninja Road] 5★ · os 4 iniciais B).
// v8.6 — 'servidor 5 · 02/01': + Obito (Lança do Pântano) [Juubito] —
// coleção do print de 31/12 11:20 confirma o SS em conta (ele usa no PvP padrão).
// Próximos alvos já calculados (v8.6): + Han 136 (fragmentos) e, do baú/roleta,
// Madara (Edo Tensei · Libertado) AD0036 + Pain (Reunião dos Seis Caminhos) AD0029.
const BUILTIN_PRESETS: Record<string, string[]> = {
  'servidor 5 · 01/01': ['16', '17', '11', '14', 'AD0006'],
  'servidor 5 · 02/01': ['16', '17', '11', '14', 'AD0006', 'AD0002'],
  'servidor 5 · 02/01 + alvos v8.6': ['16', '17', '11', '14', 'AD0006', 'AD0002', '136', 'AD0036', 'AD0029'],
}

interface Props {
  ownedIds: string[]
  setOwned: (ids: string[]) => void
  account: DominusAccount
  setAccount: (a: DominusAccount) => void
  setMainLevel: (lv: number) => void
  goToDb: () => void
  presets: Record<string, string[]>
  savePreset: (name: string, ids: string[]) => void
}

/**
 * ABA SLIM: a grade de ninjas mora na aba 📖 Ninjas (mesma página: clique =
 * ler o kit, ✓ = marcar como seu). Aqui fica SÓ a conta: Main, talentos e
 * invocações — zero redundância de cartas duas vezes.
 */
export default function Roster({ ownedIds, setOwned, account, setAccount, setMainLevel, goToDb, presets, savePreset }: Props) {
  const ownedPets = account.ownedPets || []
  const togglePet = (id: string) => {
    const has = ownedPets.includes(id)
    const nextPets = has ? ownedPets.filter(x => x !== id) : [...ownedPets, id]
    // desmarcou a invocação que estava FIXADA → volta para AUTO
    const nextPetId = !has ? account.petId : (account.petId === id ? 'auto' : account.petId)
    setAccount({ ...account, ownedPets: nextPets, petId: nextPetId })
  }

  const owned = useMemo(() => NINJAS.filter(n => ownedIds.includes(n.id)), [ownedIds])
  const fileRef = useRef<HTMLInputElement | null>(null)

  // EXPORT/IMPORT JSON do owned: migra a conta entre navegadores sem remarcar
  const exportOwned = () => {
    const payload = { app: 'sistema-dominus', chave: 'nol-owned-v1', versao: 'v8.1', exportadoEm: new Date().toISOString(), total: ownedIds.length, ownedIds }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `dominus-pool-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const importOwned = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as unknown
      const ids = Array.isArray(parsed) ? parsed : (parsed as { ownedIds?: unknown }).ownedIds
      if (!Array.isArray(ids)) throw new Error('shape inesperado')
      const valid = ids.filter(x => typeof x === 'string' && NINJA_BY_ID[x])
      setOwned(valid)
    } catch { window.alert('Arquivo inválido — exporte do Sistema Dominus (nol-owned-v1).') }
  }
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
      <Card className="panel">
        <CardContent className="p-5">
          <SectionTitle icon={<Crosshair />} title="Main & Invocação" sub="O nível do Main desbloqueia talentos; a invocação entra na cadeia como um perseguidor a mais." />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Nível */}
            <div className="tile p-3">
              <p className="text-xs font-bold text-zinc-200 mb-2">Nível do Main</p>
              <div className="flex items-center gap-2">
                <Input
                  type="number" min={1} max={100}
                  value={account.mainLevel}
                  onChange={e => setMainLevel(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
                  className="bg-white/[0.04] border-white/10 w-20 text-center font-mono font-semibold text-amber-300"
                />
                <input
                  type="range" min={1} max={100} value={account.mainLevel}
                  onChange={e => setMainLevel(Number(e.target.value))}
                  className="flex-1 accent-amber-400"
                />
              </div>
              <p className="text-[10px] text-zinc-500 mt-2">
                Escada padrão da comunidade CN — desbloqueios lv.{TALENT_LADDER.normal.join('/')}. Ajuste os toggles se a sua conta divergir.
              </p>
            </div>
            {/* Talentos desbloqueados */}
            <div className="tile p-3">
              <p className="text-xs font-bold text-zinc-200 mb-2">Talentos disponíveis para o engine</p>
              {/* v8.2 — rótulo com 2 linhas reservadas: os slots das 3 colunas ficam na mesma altura */}
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {(['normal', 'chase', 'mystic'] as const).map(kind => (
                  <div key={kind} className="min-w-0">
                    <p className="h-overline mb-1 leading-tight min-h-[2.4em] flex items-end">
                      {kind === 'normal' ? 'Ataque Normal' : kind === 'chase' ? 'Chase' : 'Jutsu Místico'}
                    </p>
                    <div className="space-y-1">
                      {(account.unlocked?.[kind] ?? []).map((on, i) => (
                        <button
                          key={i}
                          onClick={() => setAccount({ ...account, unlocked: { ...account.unlocked, [kind]: (account.unlocked?.[kind] ?? []).map((v, j) => j === i ? !v : v) } })}
                          className={`w-full text-[10px] px-1.5 py-1.5 rounded border font-mono ${on
                            ? 'border-orange-400/40 bg-orange-500/[0.07] text-orange-300'
                            : 'border-white/10 bg-white/[0.02] text-zinc-600 line-through'}`}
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
                className="link-quiet mt-2">
                ↻ recalcular pelo nível {account.mainLevel}
              </button>
            </div>
          </div>

          {/* Invocações — MULTI-SELEÇÃO: marque TODAS as que a conta tem */}
          <div className="tile p-3 mt-3">
            <div className="flex items-center gap-2 flex-wrap mb-2.5">
              <p className="text-xs font-bold text-zinc-200">Invocações (Kuchiyose)</p>
              <Chip tone="cool">
                {ownedPets.length > 0 ? `${ownedPets.length}/12 marcadas` : '0/12 · AUTO usa o banco'}
              </Chip>
              {/* v8.2 — no mobile o seletor ocupa a linha inteira (não disputa espaço com o título) */}
              <Select value={account.petId} onValueChange={v => setAccount({ ...account, petId: v })}>
                <SelectTrigger className="bg-white/[0.04] border-white/10 text-xs w-full sm:w-72 md:ml-auto h-9 max-w-full basis-full sm:basis-auto [&>span]:truncate [&>span]:block [&>span]:min-w-0"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-popover border-white/10">
                  <SelectItem value="auto">AUTO · suas marcadas (ou banco 12)</SelectItem>
                  <SelectItem value="none">Sem invocação</SelectItem>
                  {PETS.filter(p => ownedPets.includes(p.id)).map(p => (
                    <SelectItem key={p.id} value={p.id}>Fixar: {p.namePt || p.name}</SelectItem>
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
                      ? 'border-orange-400/40 bg-orange-500/[0.07]'
                      : 'border-white/10 bg-white/[0.02] hover:border-orange-400/40'}`}>
                    <span className={`w-4 h-4 rounded border shrink-0 flex items-center justify-center text-[10px] ${has ? 'bg-orange-500 border-orange-500 text-white' : 'border-white/30 bg-black/30'}`}>
                      {has ? '✓' : ''}
                    </span>
                    <div className="min-w-0">
                      <p className={`text-[11px] font-bold truncate ${has ? 'text-orange-200' : 'text-zinc-400'}`}>{p.namePt || p.name}</p>
                      <p className="text-[10px] text-zinc-500 truncate">{p.variants.length} variante(s) · {p.grade}</p>
                    </div>
                  </button>
                )
              })}
            </div>
            <p className="t-dim mt-2 line-clamp-2" title="No AUTO o engine testa o banco INTEIRO (12 × variantes) e anexa a invocação que estende a sua cadeia (veja a marca de invocação no ranking). As SUAS marcadas têm prioridade. Fixar uma = só ela entra. ✗ Sem invocação desliga tudo. Faltam FOTOS e escalas por estrela (não afetam a simulação) — mande prints para completar.">
              No AUTO o engine testa o banco inteiro (12 × variantes) e anexa a que estende a sua cadeia — as suas marcadas têm prioridade.
            </p>
            {/* v8.3 — catálogo do jogo: 12 com kit no engine + as que faltam (print da skill) */}
            <details className="mt-3">
              <summary className="sum text-[11px]">
                <ChevronRight className="chev h-3 w-3" />
                <span className="font-semibold text-zinc-200">Catálogo de invocações do jogo</span>
                <span className="chip">{PETS.length} no engine · {SUMMON_CATALOG.pending.length} aguardando print</span>
              </summary>
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
                {PETS.map(p => (
                  <div key={p.id} className="tile px-2 py-1.5 flex items-center gap-1.5 min-w-0" title={p.name}>
                    <span className="text-[11px] font-semibold text-zinc-200 truncate">{p.namePt}</span>
                    <span className="ml-auto text-[9px] font-mono text-cyan-300 shrink-0">{p.grade}</span>
                  </div>
                ))}
                {SUMMON_CATALOG.pending.map(s => (
                  <div key={s.cn} className="tile px-2 py-1.5 flex items-center gap-1.5 min-w-0 opacity-80" title={`No jogo: ${s.cn}`}>
                    <span className="text-[11px] text-zinc-400 truncate">{s.pt || s.cn}</span>
                    <span className="ml-auto text-[9px] font-mono text-amber-400/80 shrink-0" title="kit ainda não está no engine — mande o print da skill (segure o dedo na invocação)">print</span>
                  </div>
                ))}
              </div>
              <p className="t-dim mt-2">
                As {PETS.length} com kit completo já entram na simulação. Para as outras, abra a skill no jogo (segure o dedo na invocação) e mande o print — o kit entra no engine.
              </p>
            </details>
          </div>
        </CardContent>
      </Card>

      {/* Pool da conta — SEM grade duplicada: as cartas vivem na aba 📖 Ninjas */}
      <Card className="panel">
        <CardContent className="p-5">
          <SectionTitle icon={<Package />} title="Meu Pool" sub="Busca, filtros, kit completo e o ✓ de posse moram na aba Ninjas — um lugar só." />
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
            <StatBox label="Total" value={stats.total} />
            <StatBox label="SS" value={stats.SS} />
            <StatBox label="S" value={stats.S} />
            <StatBox label="A" value={stats.A} />
            <StatBox label="B" value={stats.B} />
            <StatBox label="Com chase" value={stats.withChase} />
          </div>
          <div className="flex gap-2 flex-wrap">
            <button className="btn-game" onClick={() => setOwned(NINJAS.map(n => n.id))}>
              <GradeBadge grade="SS" className="!ring-0" /> Marcar todos
            </button>
            <button className="btn-ghost" onClick={() => setOwned(STARTER_PACK)}>
              Pacote de iniciante
            </button>
            <button className="btn-ghost" onClick={() => setOwned([])}>
              Limpar
            </button>
            <button className="btn-ghost" onClick={goToDb}>
              Marcar/ler os ninjas →
            </button>
          </div>
          <p className="t-dim mt-2">Tudo salvo automaticamente neste navegador — exporte o JSON para migrar de aparelho.</p>

          {/* PRESETS nomeados: 1 clique salva/restaura o pool inteiro */}
          <div className="tile p-3 mt-3">
            <p className="text-xs font-bold text-zinc-200 mb-2">Presets do pool — salvar / restaurar em 1 clique</p>
            <div className="flex gap-2 flex-wrap items-center">
              {[...Object.keys(BUILTIN_PRESETS), 'conta nova', 'conta atual', 'sonho'].map(name => {
                const ids = presets[name] ?? BUILTIN_PRESETS[name]
                const builtin = !presets[name] && !!BUILTIN_PRESETS[name]
                const active = ids && ids.length === ownedIds.length && ids.every((id, i) => ownedIds[i] === id)
                return (
                  <div key={name} className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 ${active ? 'border-orange-400/40 bg-orange-500/[0.07]' : 'border-white/10 bg-white/[0.02]'}`}>
                    <span className={`text-[11px] font-bold ${active ? 'text-orange-300' : 'text-zinc-300'}`}>
                      {name}{ids?.length ? ` (${ids.length})` : ''}
                    </span>
                    {!builtin && (
                      <button onClick={() => savePreset(name, ownedIds)}
                        title="Sobrescreve este preset com o pool ATUAL"
                        className="link-quiet !text-[11px] px-1">salvar</button>
                    )}
                    {ids?.length ? (
                      <button onClick={() => setOwned(ids)}
                        title={builtin ? `Conta do servidor 5 em 01/01/2027: ${ids.map(id => NINJA_BY_ID[id]?.namePt).filter(Boolean).join(' · ')}` : `Restaurar: marca os ${ids.length} deste preset`}
                        className="link-quiet !text-[11px] !text-amber-400 hover:!text-amber-300 px-1">restaurar</button>
                    ) : (
                      <span className="text-[10px] text-zinc-600 font-mono px-1">vazio</span>
                    )}
                  </div>
                )
              })}
            </div>
            <p className="t-dim mt-2 line-clamp-2" title='Use "conta nova" no servidor recém-aberto, "conta atual" para o dia a dia e "sonho" como lista de desejos (marque os SS que pretende comprar).'>
              "conta nova" no servidor recém-aberto · "conta atual" no dia a dia · "sonho" como wishlist.
            </p>
          </div>

          {/* EXPORT/IMPORT: o pool viaja em JSON */}
          <div className="flex gap-2 flex-wrap mt-3">
            <button className="btn-ghost" onClick={exportOwned}>
              <Download className="h-3.5 w-3.5" /> Exportar pool (JSON)
            </button>
            <button className="btn-ghost" onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Importar pool (JSON)
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) importOwned(f); e.target.value = '' }} />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function StatBox({ label, value }: { label: string; value: number }) {
  return (
    <div className="tile p-2.5 text-center">
      <p className="text-lg font-semibold num text-zinc-100">{value}</p>
      <p className="text-[10px] text-zinc-500">{label}</p>
    </div>
  )
}
