'use client'
import { useEffect, useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import Simulator from '@/components/nol/simulator'
import Roster from '@/components/nol/roster'
import Dominus from '@/components/nol/dominus'
import Intel from '@/components/nol/intel'
import NinjaDatabase from '@/components/nol/database'
import Guide from '@/components/nol/guide'
import Automation from '@/components/nol/automation'
import { Team, LEADERS, DEFAULT_LEADER_CFG, NINJA_BY_ID, NINJAS, PETS } from '@/lib/nol'
import { DominusAccount, DEFAULT_ACCOUNT, unlockedAtLevel } from '@/lib/dominus'

const OWNED_KEY = 'nol-owned-v1'
const ACCOUNT_KEY = 'nol-account-v1'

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

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = localStorage.getItem(OWNED_KEY)
        if (raw) setOwnedIds(JSON.parse(raw))
        const acc = localStorage.getItem(ACCOUNT_KEY)
        if (acc) {
          const parsed = JSON.parse(acc) as DominusAccount
          if (parsed && typeof parsed.mainLevel === 'number' && parsed.unlocked) setAccount(parsed)
        }
      } catch { /* ignore */ }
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

  return (
    <div className="min-h-screen flex flex-col bg-stone-950 text-slate-100 dominus-bg">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-emerald-500/25 bg-stone-950/90 backdrop-blur dominus-glow-line">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="text-3xl select-none dominus-sigil">⚡</span>
            <div>
              <h1 className="text-lg sm:text-xl font-black tracking-[0.18em] leading-none font-mono">
                SISTEMA <span className="text-emerald-400 dominus-glow">DOMINUS</span>
              </h1>
              <p className="text-[10px] text-slate-400 leading-tight mt-1 font-mono tracking-wider">
                CHASE ENGINE · INTEL · META — 火影忍者OL (CN) // v3.0-BUSCA-EXAUSTIVA
              </p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="border-emerald-500/40 text-emerald-300 text-[10px] font-mono">
              {NINJAS.length} NINJAS · DADOS OFICIAIS CN
            </Badge>
            {ownedIds.length > 0 && (
              <Badge variant="outline" className="border-cyan-500/40 text-cyan-300 text-[10px] font-mono">
                POOL: {ownedIds.length}
              </Badge>
            )}
            <Badge variant="outline" className="border-amber-500/40 text-amber-300 text-[10px] font-mono">
              MAIN LV.{account.mainLevel} {account.petId === 'auto' ? '· KUCHIYOSE AUTO' : account.petId === 'none' ? '· SEM INVOCACAO' : `· ${PETS.find(p => p.id === account.petId)?.namePt || ''}`}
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
            <TabBtn value="auto">🤖 Automação</TabBtn>
          </TabsList>

          <TabsContent value="dominus">
            <p className="text-xs text-slate-400 mb-3 font-mono">
              &gt; ENGINE DE BUSCA EXAUSTIVA v3 (MATEMÁTICA ABSOLUTA): estágio 1 testa TODAS as triplas do pool × 5 mains
              com poda honesta por arquétipo (amplificadores, suportes e relés de cadeia nunca são excluídos); estágio 2
              varre TODOS os talentos do Main (nível {account.mainLevel}); estágio 3 SIMULA batalha real (determinística,
              zero RNG) de TODO sobrevivente contra o adversário de referência de cada modo — multiplicadores oficiais
              das descrições, autômato de estados 追打, combo, invocações, CC, cura e 打断; estágio 4 refina os finalistas
              testando por simulação: permutações de posição, TODAS as invocações e pares de passivas. Poder = raridade ×
              qualidade × meta validada. A simulação domina a nota. Zero viés, resultado único e reproduzível.
            </p>
            <Dominus ownedIds={ownedIds} account={account} onLoadTeam={loadTeam} goToRoster={() => setTab('roster')} />
          </TabsContent>

          <TabsContent value="sim">
            <p className="text-xs text-slate-400 mb-3 font-mono">
              &gt; MONTE E SIMULE: a simulação usa a lógica oficial de perseguições (追打) do jogo — cada ação que
              causa um estado dispara automaticamente as perseguições dos aliados, fio a fio como no servidor.
            </p>
            <Simulator team={team} setTeam={setTeam} ownedIds={ownedIds} />
          </TabsContent>

          <TabsContent value="roster">
            <Roster ownedIds={ownedIds} setOwned={setOwnedIds} account={account} setAccount={setAccount} setMainLevel={setMainLevel} />
          </TabsContent>

          <TabsContent value="intel">
            <p className="text-xs text-slate-400 mb-3 font-mono">
              &gt; CENTRAL DE INTELIGÊNCIA: horários CN→Brasília em tempo real, CDKeys, rotina WeChat, servidores,
              diretório de fontes e o estado do meta 2026 — tudo traduzido e adaptado para o fuso do Brasil.
            </p>
            <Intel />
          </TabsContent>

          <TabsContent value="db">
            <NinjaDatabase />
          </TabsContent>

          <TabsContent value="guide">
            <Guide />
          </TabsContent>

          <TabsContent value="auto">
            <p className="text-xs text-slate-400 mb-3 font-mono">
              &gt; VIDA PRÓPRIA: agents alimentam o banco 2×/dia, QA poline diariamente, watchdog re-executa falhas até
              concluir e a varredura semanal compara a obra inteira com o banco — tudo convertido CN→PT-BR.
            </p>
            <Automation />
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer sticky */}
      <footer className="mt-auto border-t border-stone-700/60 bg-stone-950/90">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center gap-2 justify-between text-[11px] text-slate-500">
          <p className="font-mono">
            SISTEMA DOMINUS · dados oficiais hyrzol.qq.com (estação admin) · {NINJAS.length} ninjas + 5 mains + 12 invocações · pipeline autônomo 6 agentes
          </p>
          <p className="font-mono">FEITO PARA DOMINAR · INFORMAÇÃO É PODER 🍥</p>
        </div>
      </footer>
    </div>
  )
}

function TabBtn({ value, children }: { value: string; children: React.ReactNode }) {
  return (
    <TabsTrigger
      value={value}
      className="data-[state=active]:bg-emerald-500 data-[state=active]:text-black data-[state=active]:font-black text-slate-300 text-sm px-3 py-1.5 rounded-md font-mono tracking-wide"
    >
      {children}
    </TabsTrigger>
  )
}
