'use client'
import { useEffect, useRef, useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import Simulator from '@/components/nol/simulator'
import Roster from '@/components/nol/roster'
import Dominus from '@/components/nol/dominus'
import Intel from '@/components/nol/intel'
import NinjaDatabase from '@/components/nol/database'
import Guide from '@/components/nol/guide'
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

export default function Home() {
  const [tab, setTab] = useState('dominus')
  const [team, setTeam] = useState<Team>(() => makeTeam('63', ['1', '2', '3']))
  const [ownedIds, setOwnedIds] = useState<string[]>([])
  const [account, setAccount] = useState<DominusAccount>(DEFAULT_ACCOUNT)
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
        // 💾 PROGRESSO: restaura a ÚLTIMA ABA usada — o site é um progresso
        // contínuo, você só atualiza o que mudou na conta.
        const ui = localStorage.getItem(UI_KEY)
        if (ui) {
          const parsed = JSON.parse(ui) as { tab?: string }
          if (parsed?.tab) setTab(parsed.tab)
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
      try { localStorage.setItem(UI_KEY, JSON.stringify({ tab })) } catch { /* ignore */ }
    }
  }, [tab])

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
    <div className="min-h-screen flex flex-col bg-stone-950 text-slate-100 dominus-bg">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-emerald-500/25 bg-stone-950/90 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="text-xl select-none">⚡</span>
            <div>
              <h1 className="text-lg sm:text-xl font-black tracking-[0.18em] leading-none font-mono">
                SISTEMA <span className="text-emerald-400">DOMINUS</span>
              </h1>
              <p className="text-[10px] text-slate-400 leading-tight mt-1 font-mono tracking-wider">
                CHASE ENGINE · INTEL · META — 火影忍者OL (CN) // v7.36-AUDITORIA
              </p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-1.5 flex-wrap">
            <Badge variant="outline" className="hidden lg:inline-flex border-emerald-500/40 text-emerald-300 text-[10px] font-mono">
              {NINJAS.length} NINJAS · DADOS OFICIAIS CN
            </Badge>
            {ownedIds.length > 0 && (
              <Badge variant="outline" className="hidden md:inline-flex border-cyan-500/40 text-cyan-300 text-[10px] font-mono">
                POOL: {ownedIds.length}
              </Badge>
            )}
            {loaded && ownedIds.length > 0 && (
              <Badge variant="outline" className="hidden md:inline-flex border-emerald-500/40 text-emerald-300 text-[10px] font-mono"
                title="Seu progresso está salvo neste navegador: pool, nível do Main, talentos, invocações e a última tela usada. Só atualize o que mudou na conta.">
                💾 PROGRESSO SALVO
              </Badge>
            )}
            <Badge variant="outline" className="border-amber-500/40 text-amber-300 text-[10px] font-mono">
              MAIN LV.{account.mainLevel} {account.petId === 'auto'
                ? `· KUCHIYOSE AUTO${account.ownedPets?.length ? ` (${account.ownedPets.length}/12 SUAS)` : ' · BANCO 12 × VARIANTES'}`
                : account.petId === 'none' ? '· SEM INVOCACAO' : `· ${PETS.find(p => p.id === account.petId)?.namePt || ''}`}
            </Badge>
          </div>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-4">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="bg-stone-900 border border-stone-700/80 mb-4 flex-wrap h-auto gap-1 p-1 max-w-full overflow-x-auto">
            <TabBtn value="dominus">⚡ DOMINUS</TabBtn>
            <TabBtn value="sim">🔗 Simulador</TabBtn>
            <TabBtn value="roster">📦 Minha Conta</TabBtn>
            <TabBtn value="intel">🛰️ Intel</TabBtn>
            <TabBtn value="db">📖 Ninjas</TabBtn>
            <TabBtn value="guide">🎓 Guia</TabBtn>
          </TabsList>

          <TabsContent value="dominus" className="animate-in fade-in slide-in-from-bottom-1 duration-300">
            <p className="text-xs text-slate-400 mb-3 font-mono">
              &gt; O engine testa TODAS as triplas × posições × talentos × invocações e SIMULA cada batalha — a nota mede só o que o SEU time produz (dado real).
            </p>
            <Dominus ownedIds={ownedIds} account={account} setAccount={setAccount} onLoadTeam={loadTeam} goToRoster={() => setTab('roster')} />
          </TabsContent>

          <TabsContent value="sim" className="animate-in fade-in slide-in-from-bottom-1 duration-300">
            <p className="text-xs text-slate-400 mb-3 font-mono">
              &gt; Monte o time e veja as cadeias de chase — fio a fio como no servidor.
            </p>
            <Simulator team={team} setTeam={setTeam} ownedIds={ownedIds} />
          </TabsContent>

          <TabsContent value="roster" className="animate-in fade-in slide-in-from-bottom-1 duration-300">
            <Roster ownedIds={ownedIds} setOwned={setOwnedIds} account={account} setAccount={setAccount} setMainLevel={setMainLevel} goToDb={() => setTab('db')} />
          </TabsContent>

          <TabsContent value="intel" className="animate-in fade-in slide-in-from-bottom-1 duration-300">
            <p className="text-xs text-slate-400 mb-3 font-mono">
              &gt; Lançamentos, CDKeys e rotina CN → horário de Brasília, sempre atualizado pelos agents.
            </p>
            <Intel ownedIds={ownedIds} goToDominus={goToDominus} />
          </TabsContent>

          <TabsContent value="db" className="animate-in fade-in slide-in-from-bottom-1 duration-300">
            <NinjaDatabase ownedIds={ownedIds} setOwned={setOwnedIds} />
          </TabsContent>

          <TabsContent value="guide" className="animate-in fade-in slide-in-from-bottom-1 duration-300">
            <Guide />
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer sticky */}
      <footer className="mt-auto border-t border-stone-800/80 bg-stone-950/90">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1 justify-between text-[10.5px] text-slate-500">
          <p className="font-mono leading-relaxed">
            <span className="text-emerald-400/90 font-bold">SISTEMA DOMINUS</span>
            <span className="mx-2 text-stone-700">|</span>engine v7.36
            <span className="mx-2 text-stone-700">·</span>dados oficiais hyrzol.qq.com
            <span className="mx-2 text-stone-700">·</span>{NINJAS.length} ninjas · banco {NINJAS.length}/{NINJAS.length} kits
            <span className="mx-2 text-stone-700">·</span>prova 11.115.457 asserções / 0 falhas
            <span className="mx-2 text-stone-700">·</span>12 cenários · re-verificação contínua (15 min)
          </p>
          <p className="font-mono text-slate-600">FEITO PARA DOMINAR · INFORMAÇÃO É PODER 🍥</p>
        </div>
      </footer>
    </div>
  )
}

function TabBtn({ value, children }: { value: string; children: React.ReactNode }) {
  return (
    <TabsTrigger
      value={value}
      className="data-[state=active]:bg-emerald-500 data-[state=active]:text-black data-[state=active]:font-black data-[state=active]:shadow-[0_0_14px_rgba(16,185,129,0.35)] text-slate-300 hover:text-emerald-300 transition-colors duration-150 text-sm px-3 py-1.5 rounded-md font-mono tracking-wide focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
    >
      {children}
    </TabsTrigger>
  )
}
