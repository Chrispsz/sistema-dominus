// ============================================================
// DOMINUS v7.36 — A COMP DO COMENTÁRIO NO NOSSO SIMULADOR
// Jogador (conta 60+): Hanabi Nº1 · Hinata Nº2 · Main Raio Nº3 · Sasuke Nº4
// Claims a testar: (1) Hanabi abrindo com crítico insano; (2) Sasuke com
// buff de dano a ninja de Raio [verificado: é o Sasuke (Shippuden) 雷遁·结界,
// NÃO o Sasuke (Jovem) — medimos as duas versões]; (3) Main Raio full-left.
// Conta local: Main 15, SEM invocação, pool dos 15 marcados + adquiríveis.
// Uso: bun scripts/hanabi_comp_v736.mts
// ============================================================
import { SCENARIOS, LEADERS, NINJA_BY_ID } from '../src/lib/nol'
import type { LeaderCfg } from '../src/lib/nol'
import { optimizeDominus, unlockedAtLevel, DEFAULT_ACCOUNT, RUN_STATS, simLine } from '../src/lib/dominus'
import { ninjaPower } from '../src/lib/power'
import { buildOurs, scenarioScore, buildWave, buildMirror, buildBoss } from '../src/lib/scenarios'
import { simulateBattle } from '../src/lib/sim'

const BASE = ['1', '2', '3', '6', '9', '10', '11', '12', '13', '14', '15', '16', '17', '34', '35']
const HANABI = 'AD0003', HINATA = '14', SASUKE = '2', SASUKE_SHP = '97', HINATA_CDN = 'AD0005'
const RAIO = '63'

const acc = () => ({
  ...DEFAULT_ACCOUNT, mainLevel: 15, unlocked: unlockedAtLevel(15),
  petId: 'none' as const, petVariant: -1, farmInfinite: false,
})

const short = (id: string) => (NINJA_BY_ID[id]?.namePt ?? id).replace(/ \(Jovem\)/, '')
const tn = (id: string) => (NINJA_BY_ID[id]?.namePt ?? id).split(' (')[0]

function avgStatsOf(poolIds: string[]) {
  const pool = poolIds.map(id => NINJA_BY_ID[id]).filter(Boolean)
    .sort((a, b) => ninjaPower(b).total - ninjaPower(a).total).slice(0, Math.min(24, poolIds.length))
  const acc = { life: 0, attack: 0, defense: 0, ninjutsu: 0, resistance: 0 }
  for (const n of pool) {
    acc.life += n.stats.life; acc.attack += n.stats.attack; acc.defense += n.stats.defense
    acc.ninjutsu += n.stats.ninjutsu; acc.resistance += n.stats.resistance
  }
  const k = pool.length
  return { life: acc.life / k, attack: acc.attack / k, defense: acc.defense / k, ninjutsu: acc.ninjutsu / k, resistance: acc.resistance / k }
}

/** Réplica fiel de scenarioVerdict (arena/beginner = iniciativa nos dois sentidos). */
function verdict(scId: string, side: ReturnType<typeof buildOurs>, avg: ReturnType<typeof avgStatsOf>) {
  const report = scId === 'exam' ? simulateBattle(side, buildBoss(avg))
    : scId === 'farm' ? simulateBattle(side, buildWave(avg))
    : simulateBattle(side, buildMirror(avg, false))
  let score = scenarioScore(scId, report)
  if (scId === 'arena' || scId === 'beginner') {
    score = Math.round((score + scenarioScore(scId, simulateBattle(side, buildMirror(avg, true)))) / 2)
  }
  return { report, score }
}

async function coreRun(tag: string, pool: string[], coreIds: string[], scId: string) {
  const sc = SCENARIOS.find(s => s.id === scId)!
  const res = await optimizeDominus(pool, sc, 1, RAIO, acc(), undefined, { coreIds })
  const r = res[0]
  const l = LEADERS.find(x => x.id === r.leaderId)!
  const c: LeaderCfg = r.cfg
  const cfgNames = `mist:${l.mystics[c.mystic]?.name?.replace(/[【】]/g, '')} · normal:${l.normals[c.normal]?.name?.replace(/[【】]/g, '')} · chase:${l.chases[c.chase]?.name?.replace(/[【】]/g, '')}`
  console.log(`[${tag} · ${scId}] SCORE ${r.score} · SIM ${r.simScore} · combo pico ${r.metrics.maxChain}${r.chainMin != null ? ` (piso ${r.chainMin})` : ''} · poder ${r.powerAvg}`)
  console.log(`    Main Raio Nº${r.leaderCell} + ${r.memberIds.map(short).join(' + ')}`)
  console.log(`    🧭 ${r.order.map(o => `${o.name.split(' (')[0]} Nº${o.cell}·mov${o.mov}`).join(', ')}`)
  console.log(`    🎯 ${cfgNames} · passA/passB ${c.passA}/${c.passB}`)
  console.log(`    ${simLine(scId, r.sim!)}`)
  return r
}

// ---------- 1) linha de base (reprodução) ----------
console.log('================ BASELINE (pool 15, Main 15, sem invocação) ================')
for (const scId of ['farm', 'arena', 'exam']) await coreRun('baseline', BASE, [], scId)

// ---------- 2) comp do comentário, literal na conta ----------
// Hanabi + Hinata (Jovem) + Sasuke (Jovem) — o Sasuke que a conta TEM
console.log('\n================ COMP DO COMENTÁRIO (Hanabi + Hinata + Sasuke Jovem) ================')
const poolA = [...BASE, HANABI]
for (const scId of ['farm', 'arena', 'exam']) await coreRun('literal-conta', poolA, [HANABI, HINATA, SASUKE], scId)

// ---------- 3) comp como a comunidade joga (Sasuke Shippuden = buff de Raio) ----------
console.log('\n================ COMP COM SASUKE (SHIPPUDEN) — 雷遁·结界 +30% Raio ================')
const poolB = [...BASE, HANABI, SASUKE_SHP]
for (const scId of ['farm', 'arena', 'exam']) await coreRun('comunidade', poolB, [HANABI, HINATA, SASUKE_SHP], scId)

// ---------- 4) variante Hinata (Caminho do Ninja) ----------
console.log('\n================ VARIANTE: Hinata (CDN) no lugar da Hinata (Jovem) ================')
const poolC = [...BASE, HANABI, HINATA_CDN]
for (const scId of ['farm', 'arena', 'exam']) await coreRun('cdn', poolC, [HANABI, HINATA_CDN, SASUKE], scId)

// ---------- 4b) Hanabi + Sasuke Jovem + TERCEIRA VAGA LIVRE (sem Hinata nenhuma) ----------
// (mede quem merece a 4ª cadeira na conta — resultado do run anterior com pool sem CDN)
console.log('\n================ HANABI + SASUKE + VAGA LIVRE (sem Hinata) ================')
for (const scId of ['farm', 'arena', 'exam']) await coreRun('livre', poolA, [HANABI, SASUKE], scId)

// ---------- 5) FORMAÇÃO LITERAL do jogador (células fixas 1/2/3/4) ----------
console.log('\n================ FORMAÇÃO LITERAL: Hanabi Nº1 · Hinata Nº2 · Raio Nº3 · Sasuke Nº4 ================')
const poolIds = poolA
const avg = avgStatsOf(poolIds)
const leader = LEADERS.find(l => l.id === RAIO)!
const members = [HANABI, HINATA, SASUKE].map(id => NINJA_BY_ID[id]!)
const LITERALS = {
  'literal 1/2/3/4': { cells: [1, 2, 4], leaderCell: 3 },
  'literal c/ Main Nº5': { cells: [1, 2, 4], leaderCell: 5 },
  'literal c/ Main Nº5, Sasuke Nº7': { cells: [1, 2, 7], leaderCell: 5 },
}
for (const scId of ['farm', 'arena', 'exam']) {
  const row: string[] = []
  for (const [name, f] of Object.entries(LITERALS)) {
    let best: { score: number; ci: number } | null = null
    for (const ci of [0, 1]) { // chase ladder Main 15: slots 0 e 1
      const cfg: LeaderCfg = { mystic: 0, normal: 0, chase: ci, passA: 0, passB: 0 }
      const side = buildOurs({ leader, cfg, members, cells: f.cells, leaderCell: f.leaderCell, mainLevel: 15, pet: null, petVariant: 0 })
      const { score } = verdict(scId, side, avg)
      if (!best || score > best.score) best = { score, ci }
    }
    row.push(`${name}: SIM ${best!.score} (chase${best!.ci})`)
  }
  console.log(`  [${scId}] ${row.join('  ·  ')}`)
}

console.log(`\n-- RUN_STATS: trios ${RUN_STATS.triosTested} · sims ${RUN_STATS.simsRun} · ${(RUN_STATS.msElapsed / 1000).toFixed(1)}s`)
