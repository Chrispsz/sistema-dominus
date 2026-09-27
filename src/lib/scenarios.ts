// ============================================================
// SISTEMA DOMINUS — ADVERSÁRIOS DE REFERÊNCIA + PONTUAÇÃO v5
// "O melhor possível" só existe CONTRA algo. Aqui definimos os
// oponentes padrão calibrados pelo próprio meta (stats médios do
// top do pool) e a conversão matemática dos relatórios de batalha
// em nota 0..200 por cenário REAL do jogo:
//   arena    → espelho do meta (ida e volta de iniciativa)
//   exam     → chefe (HP×8, def×1.2, imune a CC)
//   farm     → esquadrão de onda (stats×0.75)
//   survival → desgaste (místicas de DoT, 6 rodadas)
//   fukuru   → GATO DO DINHEIRO 福禄丸 (HP×15, def×1.35, imune
//              a CC, rodadas limitadas) = dano máximo + gatilhos
//              de invocação + pico de combo (doutrina do
//              combo infinito).
// ============================================================
import { SimUnit, SimSide, EnemySpec, SimReport, scaleStats } from './sim'
import { UnitKit, parseLeaderKit, parseNinjaKit, petChaseKit } from './kit'
import { Leader, LeaderCfg, Ninja, Pet, MOVE_SET } from './nol'

export type Row = 0 | 1 | 2 // 0=FRENTE 1=MEIO 2=FUNDO

const STAT0 = { life: 80, attack: 80, defense: 80, ninjutsu: 80, resistance: 80 }

function kitOf(mystic: Partial<UnitKit['mystic']>, chases: UnitKit['chases']): UnitKit {
  return {
    mystic: {
      slot: 'mystic', name: 'Mística', triggers: [], dmg: 90, targets: 2, aoe: true, heal: 0, growth: 0, dot: 0,
      cc: [], moveStates: [], flags: [], times: 1, threshold: undefined, chakra: 40,
      cooldown: 2, entryCd: 1, ninjutsuBased: true, ...mystic,
    },
    normal: {
      slot: 'normal', name: 'Normal', triggers: [], dmg: 50, targets: 1, aoe: false, heal: 0, growth: 0, dot: 0,
      cc: [], moveStates: [], flags: [], times: 1, threshold: undefined, chakra: 0,
      cooldown: 0, entryCd: 0, ninjutsuBased: false,
    },
    chases,
    hasInterrupt: false, hasImmune: false, hasCleanse: false, hasRefresh: false,
    growthRounds: 0, extraNormals: 0, reviveCharges: 0,
    aura: { chaseBonus: 0, chaseBonusSelf: 0, comboRate: 0, normalBonus: 0, teamNinPct: 0 },
    campDmg: null, onEnemyMysticChaseBonus: 0, leaderPassive: null,
  }
}

/** Pet → chase usável no relé (limiar de combo ou estado). */
export function petToChase(pet: Pet, variant: number): UnitKit['chases'][number] | null {
  const v = pet.variants[variant]
  if (!v) return null
  return petChaseKit(pet.namePt || pet.name, pet.des, v.triggers, v.effects.filter(e => MOVE_SET.has(e)), 1)
}

export interface BuildArgs {
  leader: Leader
  cfg: LeaderCfg
  members: (Ninja | null)[]
  cells: number[]           // célula OFICIAL 1-9 de cada membro (1-3 frente, 4-6 meio, 7-9 fundo)
  leaderCell: number        // célula oficial do Main (padrão 5 = centro)
  mainLevel: number
  pet: Pet | null
  petVariant: number
}

/** Célula oficial pela profundidade (0=FRENTE 1=MEIO 2=FUNDO) e ordem na fileira. */
export function cellOf(row: Row, slot: number): number {
  return row * 3 + 1 + Math.max(0, Math.min(2, slot)) // frente 1-3 · meio 4-6 · fundo 7-9
}

/** Monta NOSSO lado (Main + 3 membros em células oficiais 1-9). */
export function buildOurs(a: BuildArgs): SimSide {
  const lvF = 0.75 + a.mainLevel / 240
  const units: SimUnit[] = []
  const lk = parseLeaderKit(a.leader, a.cfg)
  if (a.pet) {
    const pc = petToChase(a.pet, a.petVariant)
    if (pc) lk.chases.push(pc)
  }
  const ls = scaleStats(a.leader.stats, lvF)
  units.push({ id: `L${a.leader.id}`, name: a.leader.namePt, row: 1, cell: a.leaderCell || 5, ...ls, isLeader: true, kit: lk })
  a.members.forEach((m, i) => {
    if (!m) return
    const kit = parseNinjaKit(m)
    const cell = a.cells[i] || 5
    const row: Row = cell <= 3 ? 0 : cell <= 6 ? 1 : 2
    units.push({ id: m.id, name: m.namePt, row, cell, ...scaleStats(m.stats), isLeader: false, kit })
  })
  return { units, chakra: 0 }
}

// ---------------- Adversários ----------------
function enemyUnit(id: string, row: Row, slot: number, stats: typeof STAT0, f: number, kit: UnitKit, isLeader = false): SimUnit {
  return { id, name: id, row, cell: cellOf(row, slot), ...scaleStats(stats, f), isLeader, kit }
}

const enemyChase = (triggers: string[], caused: string): UnitKit['chases'] => [{
  slot: 'chase', name: 'Perseguição', triggers, dmg: 25, targets: 1, aoe: false, heal: 0, growth: 0, dot: 0,
  cc: [], moveStates: [caused], flags: [], times: 1, threshold: undefined,
  chakra: 0, cooldown: 0, entryCd: 0, ninjutsuBased: false,
}]

/** Espelho do meta: stats médios do topo do pool + kit padrão de controle. */
export function buildMirror(avg: typeof STAT0, weFirst: boolean, maxRounds = 6): EnemySpec {
  const kit = kitOf({ dmg: 90, targets: 2, cc: ['40000205'], flags: ['interrupt'] }, enemyChase(['30000054'], '30000053'))
  const units = [
    enemyUnit('meta-front', 0, 1, avg, 1.0, { ...kit, chases: enemyChase(['30000054'], '30000053') }),
    enemyUnit('meta-mid', 1, 1, avg, 1.0, kit, true),
    enemyUnit('mid2', 1, 2, avg, 1.0, kit),
    enemyUnit('meta-back', 2, 1, avg, 1.0, kit),
  ]
  return { name: 'Espelho do Meta', units, ccImmune: false, weFirst, maxRounds, mode: 'kill', interruptRhythm: 0 }
}

/** Chefe de Exame: HP×4, def×1.1, imune a CC, mística em área.
 *  CALIBRADO (M10): com stats REAIS do pool (mediana ~90), um time do meta
 *  mata em ~5 rodadas; um time de kits velhos precisa de 7+ — a separação
 *  vem dos multiplicadores de kit (a raridade compra KEYWORD, não stats).
 *  (Antes HP×8 com mit 0.23 — NINGUÉM matava e o ranking virava ruído.) */
export function buildBoss(avg: typeof STAT0): EnemySpec {
  const bossKit = kitOf({ dmg: 70, targets: 4, cooldown: 2 }, [])
  const boss = enemyUnit('BOSS', 0, 1, avg, 1.0, bossKit, true)
  boss.hpMax *= 4
  boss.def *= 1.1
  boss.res *= 1.1
  return { name: 'Chefe', units: [boss], ccImmune: true, weFirst: true, maxRounds: 8, mode: 'kill', interruptRhythm: 0 }
}

/** Onda PvE: 4 unidades fracas. */
export function buildWave(avg: typeof STAT0): EnemySpec {
  const kit = kitOf({ dmg: 80, targets: 1, cooldown: 3 }, [])
  return {
    name: 'Onda', ccImmune: false, weFirst: true, maxRounds: 6, mode: 'kill', interruptRhythm: 0,
    units: [
      enemyUnit('w1', 0, 0, avg, 0.75, kit),
      enemyUnit('w2', 0, 2, avg, 0.75, kit),
      enemyUnit('w3', 1, 1, avg, 0.75, kit, true),
      enemyUnit('w4', 2, 1, avg, 0.75, kit),
    ],
  }
}

/** Desgaste (Sobrevivência): inimigos com DoT insistente. */
export function buildAttrition(avg: typeof STAT0): EnemySpec {
  const kit = kitOf({ dmg: 60, targets: 2, cooldown: 2, dot: 5 }, enemyChase(['30000054'], '30000053'))
  return {
    name: 'Desgaste', ccImmune: false, weFirst: true, maxRounds: 6, mode: 'survive', interruptRhythm: 0,
    units: [
      enemyUnit('a1', 0, 1, avg, 0.9, kit),
      enemyUnit('a2', 1, 1, avg, 0.9, kit, true),
      enemyUnit('a3', 1, 2, avg, 0.9, kit),
      enemyUnit('a4', 2, 1, avg, 0.9, kit),
    ],
  }
}

/** 福禄丸 — o Gato do Dinheiro: HP×15, def×1.35, imune a CC,
 *  quase não revida. Vence quem maximiza dano/rodada + combo. */
export function buildMoneyCat(avg: typeof STAT0): EnemySpec {
  const catKit = kitOf({ dmg: 0, heal: 0, targets: 1, cooldown: 9, chakra: 999 }, [])
  const cat = enemyUnit('福禄丸', 0, 1, avg, 1.0, catKit, true)
  cat.hpMax *= 15
  cat.def *= 1.35
  cat.res *= 1.35
  cat.atk *= 0.35
  return { name: 'Fukurukumaro', units: [cat], ccImmune: true, weFirst: true, maxRounds: 6, mode: 'damage', interruptRhythm: 0 }
}

// ---------------- Nota 0..200 por cenário ----------------
const clamp200 = (x: number) => Math.max(0, Math.min(200, Math.round(x)))

export function scenarioScore(sc: string, r: SimReport): number {
  switch (sc) {
    case 'arena':
    case 'beginner': {
      const margin = r.enemyHpLostPct - r.ourHpLostPct
      let s = 100 + 0.9 * margin - 5 * r.ourCcRounds + 0.5 * r.enemyCcRounds
      if (r.enemyAlive === 0) s += 25 - 4 * Math.max(0, r.ttk - 3)
      if (r.ourAlive === 0) s -= 35
      return clamp200(s)
    }
    case 'exam': {
      let s = 120 - 12 * r.ttk + 0.25 * (100 - r.ourHpLostPct)
      if (r.enemyAlive > 0) s -= 30
      return clamp200(s)
    }
    case 'farm': {
      let s = 70 + 0.8 * (r.enemyHpLostPct - r.ourHpLostPct)
      if (r.enemyAlive === 0) s += 20 - 3 * Math.max(0, r.ttk - 2)
      else s -= 10
      return clamp200(s)
    }
    case 'survival': {
      let s = 40 + 1.15 * (100 - r.ourHpLostPct)
      if (r.ourAlive === 4) s += 15
      if (r.ourAlive === 0) s -= 30
      return clamp200(s)
    }
    case 'fukuru': {
      // dano relativo ao HP do gato + gatilhos de invocação + pico de combo.
      // v7: curva reescalada p/ NÃO saturar na faixa real (40-80% de dano) —
      // antes 58% e 72% viravam a mesma nota 200 e a corrida de dano perdia
      // resolução (o amplificador 汉[五尾] caía no empate por PODER).
      return clamp200(2.3 * r.enemyHpLostPct + 4 * Math.min(r.petTriggers, 4) + 0.35 * Math.min(r.comboPeak, 60))
    }
    default:
      return clamp200(100 + 0.9 * (r.enemyHpLostPct - r.ourHpLostPct))
  }
}
