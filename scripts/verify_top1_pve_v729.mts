// ============================================================
// v7.29 — PROVA DA TOP1 PVE: "a top1 realmente destrói ou tem melhor?"
// Conta nível 14, sem invocação, pool inicial (starter pack + Haku 8).
// A) Reproduzir o ranking farm do jogador (mesmas premissas do engine)
// B) Estressar as top comps contra as 5 régues de PVE (onda/chefe/elite/
//    desgaste/matilha) — onde cada uma brilha
// C) Pool AMPLIADO (todos os A/B do início) — existe algo acima da top1?
// D) Sensibilidade da régua (f 0.6/0.75/0.9) — a ESCOLHA é invariante?
// ============================================================
import {
  NINJA_BY_ID, LEADER_BY_ID, SCENARIOS, STARTER_PACK, type Scenario,
} from '../src/lib/nol'
import {
  optimizeDominus, DEFAULT_ACCOUNT, unlockedAtLevel, type DominusAccount, type DominusResult,
} from '../src/lib/dominus'
import {
  buildOurs, buildWave, buildBoss, buildAttrition, buildPhantomWaves, buildWolfPack,
  scenarioScore, cellOf, type Row,
} from '../src/lib/scenarios'
import { simulateBattle, scaleStats, type SimReport } from '../src/lib/sim'
import { ninjaPower } from '../src/lib/power'
import type { UnitKit, SimUnit, SimSide } from '../src/lib/sim'
import type { EnemySpec } from '../src/lib/sim'

let ok = 0, fail = 0
const check = (name: string, cond: boolean, detail = '') => {
  cond ? ok++ : fail++
  console.log(`${cond ? '✓' : '✗ FAIL'} ${name}${!cond ? ' — ' + detail : ''}`)
}

const account: DominusAccount = {
  ...DEFAULT_ACCOUNT,
  mainLevel: 14,
  unlocked: unlockedAtLevel(14),
  petId: 'none',
  petVariant: -1,
}
const farm = SCENARIOS.find(s => s.id === 'farm') as Scenario

// ---------------- média de stats do pool (régua neutra, espelha avgStatsOf) ----------------
function avgStatsOf(ids: string[]) {
  const pool = ids.map(id => NINJA_BY_ID[id]).filter(Boolean)
    .sort((a, b) => ninjaPower(b).total - ninjaPower(a).total).slice(0, Math.min(24, ids.length))
  const acc = { life: 0, attack: 0, defense: 0, ninjutsu: 0, resistance: 0 }
  for (const n of pool) {
    acc.life += n.stats.life; acc.attack += n.stats.attack; acc.defense += n.stats.defense
    acc.ninjutsu += n.stats.ninjutsu; acc.resistance += n.stats.resistance
  }
  const k = Math.max(1, pool.length)
  return {
    life: acc.life / k, attack: acc.attack / k, defense: acc.defense / k,
    ninjutsu: acc.ninjutsu / k, resistance: acc.resistance / k,
  }
}

// ---------------- régua de onda paramétrica (f = força relativa) ----------------
// espelha buildWave de scenarios.ts (kit genérico d=80 t=1 cd3) com f variável
function waveKit(): UnitKit['chases'] { return [] }
function buildWaveF(avg: ReturnType<typeof avgStatsOf>, f: number): EnemySpec {
  const mystic = {
    slot: 'mystic' as const, name: 'Mística', triggers: [], dmg: 80, targets: 1, aoe: false, heal: 0,
    growth: 0, dot: 0, cc: [], moveStates: [], flags: [], times: 1, threshold: undefined,
    chakra: 40, cooldown: 3, entryCd: 1, ninjutsuBased: true,
  }
  const normal = {
    slot: 'normal' as const, name: 'Normal', triggers: [], dmg: 50, targets: 1, aoe: false, heal: 0,
    growth: 0, dot: 0, cc: [], moveStates: [], flags: [], times: 1, threshold: undefined,
    chakra: 0, cooldown: 0, entryCd: 0, ninjutsuBased: false,
  }
  const kit: UnitKit = {
    mystic, normal, chases: waveKit(),
    hasInterrupt: false, hasImmune: false, hasCleanse: false, hasRefresh: false,
    growthRounds: 0, extraNormals: 0, reviveCharges: 0,
    aura: { chaseBonus: 0, chaseBonusSelf: 0, comboRate: 0, normalBonus: 0, teamNinPct: 0 },
    campDmg: null, onEnemyMysticChaseBonus: 0, leaderPassive: null,
  }
  const mk = (id: string, row: Row, slot: number, isLeader = false): SimUnit => ({
    id, name: id, row, cell: cellOf(row, slot),
    ...scaleStats(avg, f), isLeader, kit, tags: [],
  }) as unknown as SimUnit
  return {
    name: `Onda f=${f}`, ccImmune: false, weFirst: true, maxRounds: 6, mode: 'kill', interruptRhythm: 0,
    units: [mk('w1', 0, 0), mk('w2', 0, 2), mk('w3', 1, 1, true), mk('w4', 2, 1)],
  } as unknown as EnemySpec
}
void (null as unknown as SimSide | null)

// ---------------- lado nosso a partir do resultado ----------------
function sideOf(r: DominusResult, mainLevel: number) {
  const leader = LEADER_BY_ID[r.leaderId]
  const members = r.memberIds.map(id => NINJA_BY_ID[id])
  const cells = r.plan.map(p => p.cell)
  return buildOurs({
    leader, cfg: r.cfg, members, cells, leaderCell: r.leaderCell,
    mainLevel, pet: null, petVariant: 0,
  })
}

const label = (r: DominusResult) =>
  `${LEADER_BY_ID[r.leaderId].namePt.split(' (')[0]} + [${r.memberIds.map(id => NINJA_BY_ID[id].namePt).join(', ')}]`

async function runRank(owned: string[], tag: string, limit = 8) {
  const res = await optimizeDominus(owned, farm, limit, 'auto', account)
  console.log(`\n===== RANKING FARM · ${tag} (pool ${owned.length}) =====`)
  for (let i = 0; i < res.length; i++) {
    const r = res[i]
    const b = r.breakdown
    const cells = r.plan.map(p => `${NINJA_BY_ID[p.id].namePt}(Nº${p.cell}·mov${p.mov})`).join(' ')
    console.log(
      `#${i + 1} score ${r.score} | ⚔️${b.sim} 🔥${b.power} combo${b.combo} cc${b.cc} 💚${b.utility} 🧭${b.position} chakra${b.chakra} | ${label(r)} | ${cells} | ${r.sim ? simShort(r.sim) : ''}`,
    )
  }
  return res
}

const simShort = (s: SimReport) =>
  `ttk ${s.ttk} · inimigos de pé ${s.enemyAlive} · nossos de pé ${s.ourAlive} · pico ${s.comboPeak} · rounds ${s.rounds}`

// ================= A) reproduzir o ranking da conta =================
const starterPlusHaku = [...new Set([...STARTER_PACK, '8'])]
const rankA = await runRank(starterPlusHaku, 'CONTa lv14 (starter+Haku)')

// ================= B) estresse das top3 × 5 régues =================
console.log('\n===== ESTRESSE × 5 RÉGUAS (top3 da conta lv14) =====')
const avgA = avgStatsOf(starterPlusHaku)
const regs: [string, EnemySpec][] = [
  ['Onda (Campanha)', buildWave(avgA)],
  ['Chefe (Exame)', buildBoss(avgA)],
  ['Elite (Phantom)', buildPhantomWaves(avgA)],
  ['Desgaste (Sobrev.)', buildAttrition(avgA)],
  ['Matilha (Lobo)', buildWolfPack(avgA)],
]
for (let i = 0; i < Math.min(3, rankA.length); i++) {
  const r = rankA[i]
  console.log(`\n--- #${i + 1} ${label(r)} ---`)
  for (const [nm, spec] of regs) {
    const rep = simulateBattle(sideOf(r, 14), spec)
    const sc = scenarioScore(nm.includes('Campanha') ? 'farm' : nm.includes('Exame') ? 'exam' : nm.includes('Phantom') ? 'phantom' : nm.includes('Sobrev') ? 'survival' : 'abWolves', rep)
    console.log(`  ${nm.padEnd(20)} score ${String(sc).padStart(3)} · ${simShort(rep)} · cura ${Math.round(rep.healDone)}`)
  }
}

// ================= C) pool AMPLIADO — tem melhor? =================
// Todos os B/A do começo do catálogo (o que a conta pode ter após gacha cedo)
const earlyAB = Object.values(NINJA_BY_ID)
  .filter(n => (n.grade === 'B' || n.grade === 'A') && Number(n.id) <= 60)
  .map(n => n.id)
const expanded = [...new Set([...starterPlusHaku, ...earlyAB])]
const rankC = await runRank(expanded, 'POOL AMPLIADO (todos A/B ≤60)')

// ================= D) sensibilidade da régua =================
console.log('\n===== SENSIBILIDADE DA RÉGUA (top2 head-to-head, onda f variável) =====')
for (const f of [0.6, 0.75, 0.9]) {
  const rows: string[] = []
  for (let i = 0; i < Math.min(3, rankA.length); i++) {
    const rep = simulateBattle(sideOf(rankA[i], 14), buildWaveF(avgA, f))
    rows.push(`#${i + 1}: ttk ${rep.ttk} · pé ${rep.enemyAlive} · score ${scenarioScore('farm', rep)}`)
  }
  console.log(`  f=${f}  ${rows.join('  |  ')}`)
}

// ================= veredito automático =================
console.log('\n===== VEREDITO =====')
const top1 = rankA[0]
const top2 = rankA[1]
check('A conta lv14 tem ranking reproduzido (≥5 resultados)', rankA.length >= 5, `got ${rankA.length}`)
check('Top1 varre a onda de referência (0 inimigos de pé)', top1?.sim?.enemyAlive === 0, JSON.stringify(top1?.sim?.enemyAlive))
check('Top1 mantém o time vivo (4/4)', top1?.sim?.ourAlive === 4, JSON.stringify(top1?.sim?.ourAlive))
const d = (top1?.score ?? 0) - (top2?.score ?? 0)
console.log(`  Δ top1−top2 = ${d} ponto(s) — ${d <= 2 ? 'EMPATE TÉCNICO (alternar é seguro)' : 'vantagem clara'}`)
const bestC = rankC[0]
console.log(`  Pool ampliado: melhor score = ${bestC.score} (${label(bestC)}) — top1 da conta ${top1.score} (${label(top1)})`)
check('Nada no pool ampliado supera a top1 por margem >3', bestC.score <= top1.score + 3, `ampliado ${bestC.score} vs conta ${top1.score}`)

console.log(`\nRESULTADO: ${ok} ok · ${fail} falhas`)
if (fail > 0) process.exit(1)
