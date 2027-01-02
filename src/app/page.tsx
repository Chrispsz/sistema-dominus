'use client'
import { useEffect, useRef, useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Zap, Workflow, Package, Radar, BookOpen } from 'lucide-react'
import Simulator from '@/components/nol/simulator'
import Roster from '@/components/nol/roster'
import Dominus from '@/components/nol/dominus'
import Intel from '@/components/nol/intel'
import NinjaDatabase from '@/components/nol/database'
import { Team, LEADERS, DEFAULT_LEADER_CFG, NINJA_BY_ID, NINJAS, PETS } from '@/lib/nol'
import { DominusAccount, DEFAULT_ACCOUNT, unlockedAtLevel } from '@/lib/dominus'

const OWNED_KEY = 'nol-owned-v1'
const ACCOUNT_KEY = 'nol-account-v1'
const UI_KEY = 'nol-ui-v1'

// Valida/repara o shape do account vindo do localStorage.
// Estado corrompido ou de versão antiga NUNCA pode quebrar o app:
// reconstrói o que estiver malformado a partir do mainLevel.
function repairAccount(parsed: DominusAccount): DominusAccount {
  const mainLevel = typeof parsed.mainLevel === 'number' && parsed.mainLevel > 0
    ? Math.min(60, Math.floor(parsed.mainLevel)) : DEFAULT_ACCOUNT.mainLevel
  const u = parsed.unlocked
  const okShape = !!u
    && Array.isArray(u.normal) && Array.isArray(u.chase) && Array.isArray(u.mystic)
    && u.normal.every(x => typeof x === 'boolean')
    && u.chase.every(x => typeof x === 'boolean')
    && u.mystic.every(x => typeof x === 'boolean')
  return {
    ...DEFAULT_ACCOUNT,
    ...parsed,
    mainLevel,
    unlocked: okShape ? u : unlockedAtLevel(mainLevel),
    ownedPets: Array.isArray(parsed.ownedPets) ? parsed.ownedPets : [],
    petVariant: typeof parsed.petVariant === 'number' ? parsed.petVariant : -1,
  }
}

function makeTeam(
  leaderId: string,
  memberIds: string[],
  cfg?: { mystic?: number; normal?: number; chase?: number },
  petId?: string | null,
  petVariant?: number,
): Team {
  const pet = petId && petId !== 'none' && petId !== 'auto'
    ? PETS.find(p => p.id === petId) || null
    : null
  return {
    leader: LEADERS.find(l => l.id === leaderId) || LEADERS[1],
    cfg: { ...DEFAULT_LEADER_CFG, ...cfg },
    members: [0, 1, 2].map(i => (memberIds[i] ? NINJA_BY_ID[memberIds[i]] || null : null)),
    pet,
    petVariant: pet ? Math.max(0, petVariant || 0) : 0,
  }
}

const TAB_META: Record<string, { icon: React.ReactNode; label: string }> = {
  dominus: { icon: <Zap className="h-4 w-4" />, label: 'Dominus' },
  sim: { icon: <Workflow className="h-4 w-4" />, label: 'Simulador' },
  roster: { icon: <Package className="h-4 w-4" />, label: 'Conta' },
  intel: { icon: <Radar className="h-4 w-4" />, label: 'Intel' },
  db: { icon: <BookOpen className="h-4 w-4" />, label: 'Ninjas' },
}

export default function Home() {
  const [tab, setTab] = useState('dominus')
  const [team, setTeam] = useState<Team>(() => makeTeam('63', ['1', '2', '3']))
  const [ownedIds, setOwnedIds] = useState<string[]>([])
  const [account, setAccount] = useState<DominusAccount>(DEFAULT_ACCOUNT)
  // v7.46 BLOCO 3 — presets nomeados do pool (viajam dentro de nol-ui-v1:
  // allowlist de chaves preservada — nada de chave nova no localStorage)
  const [presets, setPresets] = useState<Record<string, string[]>>({})
  const [loaded, setLoaded] = useState(false)
  const uiHydratedRef = useRef(false)

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = localStorage.getItem(OWNED_KEY)
        if (raw) setOwnedIds(JSON.parse(raw))
        const acc = localStorage.getItem(ACCOUNT_KEY)
        if (acc) {
          const parsed = JSON.parse(acc) as DominusAccount
          if (parsed && typeof parsed === 'object') {
            // Migração do modo das masmorras: valor antigo 'auto'/'on'/'off' → boolean
            // (o toggle agora é 100% MANUAL — sem automático por nível).
            // repairAccount valida/repara o shape inteiro — estado corrompido
            // nunca derruba o app (auditoria v7.36: white-screen em unlocked malformado).
            const inf = parsed.farmInfinite === true || (parsed.farmInfinite as unknown) === 'on'
            setAccount(repairAccount({ ...parsed, farmInfinite: inf }))
          }
        }
        // PROGRESSO: restaura a ÚLTIMA ABA usada — o site é um progresso
        // contínuo, você só atualiza o que mudou na conta.
        const ui = localStorage.getItem(UI_KEY)
        if (ui) {
          const parsed = JSON.parse(ui) as { tab?: string; presets?: Record<string, string[]> }
          if (parsed?.tab) setTab(parsed.tab)
          if (parsed?.presets && typeof parsed.presets === 'object') setPresets(parsed.presets)
        }
      } catch { /* ignore */ }
      uiHydratedRef.current = true
      setLoaded(true)
    }, 0)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (loaded) localStorage.setItem(OWNED_KEY, JSON.stringify(ownedIds))
  }, [ownedIds, loaded])

  useEffect(() => {
    if (loaded) localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account))
  }, [account, loaded])

  useEffect(() => {
    if (uiHydratedRef.current) {
      try { localStorage.setItem(UI_KEY, JSON.stringify({ tab, presets })) } catch { /* ignore */ }
    }
  }, [tab, presets])

  // Servidor privado: ninja forte é fácil de pegar — marca TODO o catálogo como
  // seu de uma vez (352 ids → localStorage nol-owned-v1). O engine fica sem
  // filtro de aquisição: pool = banco inteiro, como o dono pediu (v7.40).
  const markAllOwned = () => setOwnedIds(NINJAS.map(n => n.id))

  // v7.46 BLOCO 3 — preset do pool: salva o snapshot atual com nome amigável
  const savePreset = (name: string, ids: string[]) => setPresets(p => ({ ...p, [name]: ids }))

  const setMainLevel = (lv: number) => {
    setAccount(a => ({ ...a, mainLevel: lv, unlocked: unlockedAtLevel(lv) }))
  }

  const loadTeam = (
    leaderId: string,
    memberIds: string[],
    cfg?: { mystic?: number; normal?: number; chase?: number },
    petId?: string | null,
    petVariant?: number,
  ) => {
    setTeam(makeTeam(leaderId, memberIds, cfg, petId, petVariant))
    setTab('sim')
  }

  // Intel → DOMINUS: pula para a aba e abre o cenário do modo
  const goToDominus = (scId?: string) => {
    if (scId) window.dispatchEvent(new CustomEvent('dominus:scenario', { detail: scId }))
    setTab('dominus')
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground dominus-bg">
      {/* v8.1 Header — uma linha, um chip de status: o resto vive nas abas */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-background/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-14 flex items-center gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-500 shadow-[0_0_16px_rgba(224,127,63,0.45)]">
              <Zap className="h-4 w-4 text-[#1a0f06]" strokeWidth={2.5} />
            </span>
            <div className="leading-none min-w-0">
              <h1 className="text-[15px] font-semibold tracking-[-0.01em] text-zinc-100 truncate">
                Sistema <span className="text-orange-300">Dominus</span>
              </h1>
              <p className="hidden sm:block text-[10px] text-zinc-500 tracking-wide mt-1 font-mono truncate">
                CHASE ENGINE · INTEL · META — NARUTO OL
              </p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-1.5 min-w-0">
            <span
              className="chip chip-gold whitespace-nowrap"
              title={`Main lv.${account.mainLevel} · ${
                account.petId === 'auto' ? 'invocação AUTO' : account.petId === 'none' ? 'sem invocação' : 'invocação fixa'
              } — ajuste na aba Conta`}
            >
              MAIN LV.{account.mainLevel}
            </span>
            {loaded && ownedIds.length > 0 && (
              <span className="chip whitespace-nowrap hidden sm:inline-flex" title="Ninjas marcados como seus (aba Ninjas) — é o pool do engine">
                POOL {ownedIds.length}/{NINJAS.length}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Conteúdo — Apple: whitespace generoso, largura focada */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8">
        <Tabs value={tab} onValueChange={setTab}>
          {/* v8.2 — as 5 abas cabem em 360px: sem ícone no mobile, largura distribuída;
              acima de sm volta o padrão compacto à esquerda */}
          <TabsList className="bg-white/[0.03] border border-white/[0.06] mb-6 h-auto gap-0.5 sm:gap-1 p-1 w-full justify-between sm:w-fit sm:justify-start max-w-full overflow-x-auto no-scrollbar rounded-xl">
            {Object.entries(TAB_META).map(([value, meta]) => (
              <TabBtn key={value} value={value} icon={meta.icon}>{meta.label}</TabBtn>
            ))}
          </TabsList>

          <TabsContent value="dominus" className="animate-in fade-in slide-in-from-bottom-1 duration-300">
            <p className="t-dim mb-4 max-w-2xl">
              Testa todas as combinações do seu pool e simula cada batalha — a nota é o que o seu time produz de verdade.
            </p>
            <Dominus ownedIds={ownedIds} account={account} setAccount={setAccount} onLoadTeam={loadTeam} goToRoster={() => setTab('roster')} markAllOwned={markAllOwned} />
          </TabsContent>

          <TabsContent value="sim" className="animate-in fade-in slide-in-from-bottom-1 duration-300">
            <p className="t-dim mb-4 max-w-2xl">
              Monte o time e veja as cadeias de chase fio a fio, igual ao servidor.
            </p>
            <Simulator team={team} setTeam={setTeam} ownedIds={ownedIds} />
          </TabsContent>

          <TabsContent value="roster" className="animate-in fade-in slide-in-from-bottom-1 duration-300">
            <Roster ownedIds={ownedIds} setOwned={setOwnedIds} account={account} setAccount={setAccount} setMainLevel={setMainLevel} goToDb={() => setTab('db')} presets={presets} savePreset={savePreset} />
          </TabsContent>

          <TabsContent value="intel" className="animate-in fade-in slide-in-from-bottom-1 duration-300">
            <p className="t-dim mb-4 max-w-2xl">
              Lançamentos, CDKeys e rotina do servidor — no horário de Brasília, sempre atualizado.
            </p>
            <Intel ownedIds={ownedIds} goToDominus={goToDominus} />
          </TabsContent>

          <TabsContent value="db" className="animate-in fade-in slide-in-from-bottom-1 duration-300">
            <NinjaDatabase ownedIds={ownedIds} setOwned={setOwnedIds} />
          </TabsContent>
        </Tabs>
      </main>

      {/* v8.1 Footer — uma linha, hierarquia por opacidade */}
      <footer className="mt-auto border-t border-white/[0.06] bg-background/60">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 justify-between text-[11px] text-zinc-500">
          <p className="num">
            <span className="text-zinc-300 font-medium">Sistema Dominus</span>
            <span className="mx-2 text-zinc-700">/</span>engine v8.1 · {NINJAS.length} ninjas · dados oficiais CN
          </p>
          <p className="num text-zinc-600">INFORMAÇÃO É PODER</p>
        </div>
      </footer>
    </div>
  )
}

function TabBtn({ value, children, icon }: { value: string; children: React.ReactNode; icon: React.ReactNode }) {
  return (
    <TabsTrigger
      value={value}
      className="gap-1.5 rounded-lg px-2 sm:px-3 py-2 text-[12px] sm:text-[13px] font-medium text-zinc-400 transition-all duration-150
        flex-1 sm:flex-none justify-center whitespace-nowrap
        hover:text-zinc-200 hover:bg-white/[0.04]
        data-[state=active]:bg-white/[0.08] data-[state=active]:text-zinc-100 data-[state=active]:shadow-[0_1px_2px_rgba(0,0,0,0.4)]
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/50 shrink-0"
    >
      <span className="hidden sm:inline-flex [&>svg]:h-4 [&>svg]:w-4 [&>svg]:text-current">{icon}</span>
      {children}
    </TabsTrigger>
  )
}
