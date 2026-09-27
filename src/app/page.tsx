'use client'
import { useEffect, useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import Simulator from '@/components/nol/simulator'
import Roster from '@/components/nol/roster'
import Recommender from '@/components/nol/recommender'
import NinjaDatabase from '@/components/nol/database'
import Guide from '@/components/nol/guide'
import { Team, LEADERS, DEFAULT_LEADER_CFG, NINJA_BY_ID, NINJAS } from '@/lib/nol'

const OWNED_KEY = 'nol-owned-v1'

function makeTeam(leaderId: string, memberIds: string[], cfg?: { mystic?: number; normal?: number; chase?: number }): Team {
  return {
    leader: LEADERS.find(l => l.id === leaderId) || LEADERS[1],
    cfg: { ...DEFAULT_LEADER_CFG, ...cfg },
    members: [0, 1, 2].map(i => (memberIds[i] ? NINJA_BY_ID[memberIds[i]] || null : null)),
    pet: null,
    petVariant: 0,
  }
}

export default function Home() {
  const [tab, setTab] = useState('sim')
  const [team, setTeam] = useState<Team>(() => makeTeam('63', ['1', '2', '3']))
  const [ownedIds, setOwnedIds] = useState<string[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = localStorage.getItem(OWNED_KEY)
        if (raw) setOwnedIds(JSON.parse(raw))
      } catch { /* ignore */ }
      setLoaded(true)
    }, 0)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (loaded) localStorage.setItem(OWNED_KEY, JSON.stringify(ownedIds))
  }, [ownedIds, loaded])

  const loadTeam = (leaderId: string, memberIds: string[], cfg?: { mystic?: number; normal?: number; chase?: number }) => {
    setTeam(makeTeam(leaderId, memberIds, cfg))
    setTab('sim')
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-stone-950 via-stone-900 to-stone-950 text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-stone-700/60 bg-stone-950/85 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="text-3xl select-none">🍥</span>
            <div>
              <h1 className="text-lg sm:text-xl font-black tracking-tight leading-none">
                Naruto OL — <span className="text-orange-400">Central do Ninja</span>
              </h1>
              <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                Simulador de Combos &amp; Formações · 火影忍者：忍者新世代
              </p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="border-orange-500/40 text-orange-300 text-[10px]">
              {NINJAS.length} ninjas · dados oficiais
            </Badge>
            {ownedIds.length > 0 && (
              <Badge variant="outline" className="border-emerald-500/40 text-emerald-300 text-[10px]">
                ✓ {ownedIds.length} seus
              </Badge>
            )}
          </div>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-4">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="bg-stone-900 border border-stone-700 mb-4 flex-wrap h-auto gap-1 p-1">
            <TabBtn value="sim">🔗 Simulador</TabBtn>
            <TabBtn value="roster">📦 Minha Conta</TabBtn>
            <TabBtn value="rec">🎯 Recomendador</TabBtn>
            <TabBtn value="db">📖 Ninjas</TabBtn>
            <TabBtn value="guide">🎓 Guia</TabBtn>
          </TabsList>

          <TabsContent value="sim">
            <p className="text-xs text-slate-400 mb-3">
              Monte seu time 4×4 (líder + 3): a simulação usa a lógica oficial de perseguições (追打) do jogo —
              cada ação que causa um estado dispara automaticamente as perseguições dos aliados.
            </p>
            <Simulator team={team} setTeam={setTeam} ownedIds={ownedIds} />
          </TabsContent>

          <TabsContent value="roster">
            <Roster ownedIds={ownedIds} setOwned={setOwnedIds} />
          </TabsContent>

          <TabsContent value="rec">
            <Recommender ownedIds={ownedIds} onLoadTeam={loadTeam} goToRoster={() => setTab('roster')} />
          </TabsContent>

          <TabsContent value="db">
            <NinjaDatabase />
          </TabsContent>

          <TabsContent value="guide">
            <Guide />
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer sticky */}
      <footer className="mt-auto border-t border-stone-700/60 bg-stone-950/85">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center gap-2 justify-between text-[11px] text-slate-500">
          <p>
            Dados oficiais do simulador da comunidade (hyrzol.qq.com/zlkdatasys) · {NINJAS.length} ninjas + 5 líderes + 12 invocações
          </p>
          <p>Feito para a comunidade BR 🍥 · formação perfeita &gt; raridade</p>
        </div>
      </footer>
    </div>
  )
}

function TabBtn({ value, children }: { value: string; children: React.ReactNode }) {
  return (
    <TabsTrigger
      value={value}
      className="data-[state=active]:bg-orange-500 data-[state=active]:text-white text-slate-300 text-sm px-3 py-1.5 rounded-md"
    >
      {children}
    </TabsTrigger>
  )
}
