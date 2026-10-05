// ============================================================
// v7.29 — ESTRESSE DAS COMPS EXATAS DO RANKING DO JOGADOR
// (coladas por ele: células Nº + mov + talentos do Main)
// Responde: "a top1 realmente destrói ou tem melhor?"
//   U1: Raio Nº1·mov1 · Lee Nº2·mov2 · Sasuke Nº4·mov3 · Sakura Nº9·mov4
//   U2: Sasuke Nº2·mov1 · Kiba Nº4·mov2 · Raio Nº5·mov3 · Lee Nº9·mov4
//   U3: Raio Nº1·mov1 · Sasuke Nº2·mov2 · Chōji Nº4·mov3 · Ino Nº9·mov4
// ============================================================
import { NINJA_BY_ID, LEADER_BY_ID } from '../src/lib/nol'
import { buildOurs, buildWave, buildBoss, buildAttrition, buildPhantomWaves, buildWolfPack , scenarioScore } from '../src/lib/scenarios'
import { simulateBattle, scaleStats, type SimUnit } from '../src/lib/sim'
import type { EnemySpec, UnitKit } from '../src/lib/sim'
import type { LeaderCfg } from '../src/lib/nol'

const RAIO_CFG: LeaderCfg = { mystic: 0, normal: 0, chase: 0, passA: 2, passB: 1 } // 拔刀斩·一闪·雷光奈落剑·无双+鬼人

interface Comp { tag: string; members: string[]; cells: number[]; leaderCell: number; movs: number[] }
const COMPS: Comp[] = [
  { tag: 'U1 TOP1 (Raio+Lee+Sasuke+Sakura)', members: ['2', '16', '3'], cells: [4, 2, 9], leaderCell: 1, movs: [3, 2, 4] },
  { tag: 'U2 TOP2 (Raio+Sasuke+Kiba+Lee)', members: ['13', '2', '16'], cells: [4, 2, 9], leaderCell: 5, movs: [2, 1, 4] },
  { tag: 'U3 TOP3 (Raio+Sasuke+Chōji+Ino)', members: ['10', '2', '11'], cells: [4, 2, 9], leaderCell: 1, movs: [3, 2, 4] },
]

// média do pool visível no ranking do jogador (9 ninjas + Main) — régua idêntica à do app
const POOL_VISIBLE = ['1', '2', '3', '8', '9', '10', '11', '13', '16']
const avg = (() => {
  const acc = { life: 0, attack: 0, defense: 0, ninjutsu: 0, resistance: 0 }
  for (const id of POOL_VISIBLE) {
    const n = NINJA_BY_ID[id]
    acc.life += n.stats.life; acc.attack += n.stats.attack; acc.defense += n.stats.defense
    acc.ninjutsu += n.stats.ninjutsu; acc.resistance += n.stats.resistance
  }
  const k = POOL_VISIBLE.length
  return {
    life: acc.life / k, attack: acc.attack / k, defense: acc.defense / k,
    ninjutsu: acc.ninjutsu / k, resistance: acc.resistance / k,
  }
})()

// régua de onda paramétrica (espelha buildWave)
function buildWaveF(f: number): EnemySpec {
  const kit: UnitKit = {
    mystic: {
      slot: 'mystic', name: 'Mística', triggers: [], dmg: 80, targets: 1, aoe: false, heal: 0, growth: 0, dot: 0,
      cc: [], moveStates: [], flags: [], times: 1, threshold: undefined, chakra: 40, cooldown: 3, entryCd: 1, ninjutsuBased: true,
    },
    normal: {
      slot: 'normal', name: 'Normal', triggers: [], dmg: 50, targets: 1, aoe: false, heal: 0, growth: 0, dot: 0,
      cc: [], moveStates: [], flags: [], times: 1, threshold: undefined, chakra: 0, cooldown: 0, entryCd: 0, ninjutsuBased: false,
    },
    chases: [], hasInterrupt: false, hasImmune: false, hasCleanse: false, hasRefresh: false,
    growthRounds: 0, extraNormals: 0, reviveCharges: 0,
    aura: { chaseBonus: 0, chaseBonusSelf: 0, comboRate: 0, normalBonus: 0, teamNinPct: 0 },
    campDmg: null, onEnemyMysticChaseBonus: 0, leaderPassive: null,
  }
  const mk = (id: string, row: 0 | 1 | 2, slot: number, isLeader = false): SimUnit =>
    ({ id, name: id, row, cell: row * 3 + 1 + slot, ...scaleStats(avg, f), isLeader, kit, tags: [] }) as unknown as SimUnit
  return {
    name: `Onda f=${f}`, ccImmune: false, weFirst: true, maxRounds: 6, mode: 'kill', interruptRhythm: 0,
    units: [mk('w1', 0, 0), mk('w2', 0, 2), mk('w3', 1, 1, true), mk('w4', 2, 1)],
  } as unknown as EnemySpec
}

const sideOf = (c: Comp) => buildOurs({
  leader: LEADER_BY_ID['63'], cfg: RAIO_CFG,
  members: c.members.map(id => NINJA_BY_ID[id]),
  cells: c.cells, leaderCell: c.leaderCell, mainLevel: 14, pet: null, petVariant: 0,
})

const REGS: [string, EnemySpec, string][] = [
  ['Onda (Campanha)', buildWave(avg), 'farm'],
  ['Chefe (Exame)', buildBoss(avg), 'exam'],
  ['Elite (Phantom)', buildPhantomWaves(avg), 'phantom'],
  ['Desgaste (Sobrev.)', buildAttrition(avg), 'survival'],
  ['Matilha (Lobo)', buildWolfPack(avg), 'abWolves'],
]

console.log('===== COMPS DO JOGADOR × 5 RÉGUAS (Main lv14, sem invocação) =====')
for (const c of COMPS) {
  console.log(`\n--- ${c.tag} ---`)
  for (const [nm, spec, sc] of REGS) {
    const rep = simulateBattle(sideOf(c), spec)
    console.log(
      `  ${nm.padEnd(19)} score ${String(scenarioScore(sc, rep)).padStart(3)} · ttk ${rep.ttk} · inim. de pé ${rep.enemyAlive} · nossos de pé ${rep.ourAlive}/4 · pico ${rep.comboPeak} · cura ${Math.round(rep.healDone)}`,
    )
  }
}

console.log('\n===== SENSIBILIDADE (onda f variável — a ESCOLHA muda?) =====')
for (const f of [0.6, 0.75, 0.9, 1.05]) {
  const cells: string[] = []
  for (const c of COMPS) {
    const rep = simulateBattle(sideOf(c), buildWaveF(f))
    cells.push(`${c.tag.slice(0, 2)}: ttk ${rep.ttk} · pé ${rep.enemyAlive} · ${rep.ourAlive}/4`)
  }
  console.log(`  f=${String(f).padEnd(5)} ${cells.join('  |  ')}`)
}

console.log('\n===== CADEIA DA TOP1 (bloco a bloco, ordem de ação real) =====')
const { buildChains } = await import('../src/lib/nol')
const u1 = COMPS[0]
const team = {
  leader: LEADER_BY_ID['63'], cfg: RAIO_CFG,
  members: u1.members.map(id => NINJA_BY_ID[id]), pet: null, petVariant: -1,
}
const order = [0, 1, 2, 3] // Raio mov1 → Lee mov2 → Sasuke mov3 → Sakura mov4
for (const ch of buildChains(team as never, 0, order).slice(0, 4)) {
  const owner = ch.memberIdx === 0 ? 'Main (Raio)' : NINJA_BY_ID[u1.members[ch.memberIdx - 1]].namePt
  console.log(`  ${owner} [${ch.kind}] len ${ch.length}: ${ch.steps.map(s => s.chase.name.replace(/[【】]/g, '')).join(' → ') || '—'}`)
}
