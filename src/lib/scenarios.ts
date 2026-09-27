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
import { SimUnit, SimSide, EnemySpec, SimReport, scaleStats, HP_SCALE } from './sim'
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

// ---------------- Sala da Abundância (丰饶之间) ----------------
// Adversários de referência dos modos pesquisados nos guias CN (7xz/9game/
// biubiu/QQ oficial). Modelo calibrável — prints do jogo refinam os fatores.

/** 经验修炼 — onda FRACA de ninjas (stats×0.65). O requisito real é o 3★:
 *  os 4 do nosso lado precisam terminar de PÉ para liberar 扫荡 (sweep),
 *  que é a renda diária. Limpar rápido só economiza tempo. */
export function buildExpTrial(avg: typeof STAT0): EnemySpec {
  const kit = kitOf({ dmg: 55, targets: 1, cooldown: 3 }, [])
  return {
    name: 'Onda EXP', ccImmune: false, weFirst: true, maxRounds: 6, mode: 'kill', interruptRhythm: 0,
    units: [
      enemyUnit('e1', 0, 0, avg, 0.65, kit),
      enemyUnit('e2', 0, 2, avg, 0.65, kit),
      enemyUnit('e3', 1, 1, avg, 0.65, kit, true),
      enemyUnit('e4', 2, 1, avg, 0.65, kit),
    ],
  }
}

/** 赏金试炼 (铜币) — NPC ÚNICO com LIMITE DE TEMPO (guias: "单个NPC，在
 *  规定时间内将其击溃"; níveis lv19/32/44/56). NPC é controlável (ccImmune
 *  false) e tem HP suficiente para o ttk separar times de verdade. */
export function buildCoinBoss(avg: typeof STAT0): EnemySpec {
  const npcKit = kitOf({ dmg: 75, targets: 2, cooldown: 2 }, enemyChase(['30000054'], '30000053'))
  const npc = enemyUnit('赏金NPC', 0, 1, avg, 1.0, npcKit, true)
  npc.hpMax *= 2.5
  npc.def *= 1.15
  npc.res *= 1.15
  return { name: 'Bounty NPC', units: [npc], ccImmune: false, weFirst: true, maxRounds: 6, mode: 'kill', interruptRhythm: 0 }
}

/** 声望试炼 — chefe + 2 adds (luta mais longa, dano cruzado). Recompensa
 *  声望 → treina 通灵术 (invocações), que realimenta o próprio loop de chase. */
export function buildReputeTrial(avg: typeof STAT0): EnemySpec {
  const addKit = kitOf({ dmg: 55, targets: 1, cooldown: 2 }, [])
  const bossKit = kitOf({ dmg: 70, targets: 2, cooldown: 2, dot: 4 }, [])
  const boss = enemyUnit('声望BOSS', 1, 1, avg, 1.0, bossKit, true)
  boss.hpMax *= 3
  boss.def *= 1.1
  boss.res *= 1.1
  const a1 = enemyUnit('add1', 0, 1, avg, 0.9, addKit); a1.hpMax *= 1.5
  const a2 = enemyUnit('add2', 2, 1, avg, 0.9, addKit); a2.hpMax *= 1.5
  return { name: 'Reputação', units: [a1, boss, a2], ccImmune: false, weFirst: true, maxRounds: 8, mode: 'kill', interruptRhythm: 0 }
}

/** 无限狼 — MATILHA de 6 lobos agressivos (guia CN: "被一群狼群咬老是死").
 *  Score = lobos abatidos × sobrevivência × vida preservada — exatamente a
 *  doutrina dos guias (clones absorvem, AOE limpa o bando, mística todo round). */
export function buildWolfPack(avg: typeof STAT0): EnemySpec {
  const wolfKit = kitOf({ dmg: 45, targets: 1, cooldown: 3 }, [])
  const f = 0.7
  return {
    name: 'Matilha', ccImmune: false, weFirst: true, maxRounds: 8, mode: 'kill', interruptRhythm: 0,
    units: [
      enemyUnit('狼1', 0, 0, avg, f, wolfKit),
      enemyUnit('狼2', 0, 1, avg, f, wolfKit),
      enemyUnit('狼3', 0, 2, avg, f, wolfKit),
      enemyUnit('狼4', 1, 0, avg, f, wolfKit),
      enemyUnit('狼5', 1, 1, avg, f, wolfKit, true),
      enemyUnit('狼6', 2, 1, avg, f, wolfKit),
    ],
  }
}

/** Fase rotativa de época (新世代再来/慕留人) — esquadrão ELITE da era
 *  com perseguições e interrupt de verdade (não é onda fraca: é PvE de
 *  evento). Cair dá o item de troca para a loja do evento. */
export function buildEraPhase(avg: typeof STAT0): EnemySpec {
  const eliteKit = kitOf({ dmg: 85, targets: 2, cooldown: 2, cc: ['40000205'] }, enemyChase(['30000054'], '30000053'))
  return {
    name: 'Fase Boruto', ccImmune: false, weFirst: true, maxRounds: 8, mode: 'kill', interruptRhythm: 0,
    units: [
      enemyUnit('era1', 0, 1, avg, 1.1, eliteKit),
      enemyUnit('era2', 1, 1, avg, 1.1, eliteKit, true),
      enemyUnit('era3', 1, 2, avg, 1.1, eliteKit),
      enemyUnit('era4', 2, 1, avg, 1.1, eliteKit),
    ],
  }
}

/** 激战九尾 — BATALHA DAS NOVE-CAUDAS (evento com ranking; guia oficial jan/2026).
 *  2 tentativas/dia, recompensa por DANO ACUMULADO; a cada 10M/60M o chefe troca
 *  de fase e a AURA muda completamente o requisito do time:
 *    Fase 1: perseguição +500%                          → cadeia de chase rege
 *    Fase 2: normal +100% e o chefe fica IMUNE a chase  → normais extras reagem
 *    Fase 3: mística +1000% e imune a chase             → burst de mística rege
 *  A aura é aplicada DENTRO da simulação (dano por tipo) — o ranking separa
 *  naturalmente quem atende o requisito de cada fase de quem não atende. */
export function buildKyuubi(avg: typeof STAT0, phase: 1 | 2 | 3): EnemySpec {
  const bossKit = kitOf({ dmg: 70, targets: 4, cooldown: 2 }, [])
  const boss = enemyUnit('Nove-Caudas', 0, 1, avg, 1.0, bossKit, true)
  // HP ×15 (como o Gato). O veneno/ignição é % do HP MÁXIMO no jogo real —
  // multiplicadores gigantes saturariam qualquer nota; por isso a nota da
  // Nove-Caudas é por DANO ACUMULADO BRUTO (dmgTotal / refHp), igual ao
  // evento real (marcos de 10M → fase 2, 60M → fase 3, ranking por total).
  boss.hpMax *= 15
  boss.def *= 1.15
  boss.res *= 1.15
  boss.atk *= 0.5
  const baseHp = avg.life * HP_SCALE // HP "1×" do chefe, sem multiplicador
  const aura: EnemySpec['aura'] = phase === 1
    ? { chase: 6 }                       // +500% de perseguição
    : phase === 2
      ? { chase: 0, normal: 2 }          // imune a chase · normal +100%
      : { chase: 0, mystic: 11 }         // imune a chase · mística +1000%
  return { name: `Nove-Caudas · Fase ${phase}`, units: [boss], ccImmune: true, weFirst: true, maxRounds: 8, mode: 'damage', interruptRhythm: 0, aura, refHp: baseHp * 10 }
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
    case 'abExp': {
      // Requisito REAL do trial: 3★ = os 4 terminam de pé (sem sweep a
      // renda diária morre). Limpar rápido é bônus de tempo.
      let s = 60 + 0.7 * (r.enemyHpLostPct - r.ourHpLostPct)
      if (r.enemyAlive === 0) s += 20 - 3 * Math.max(0, r.ttk - 2)
      else s -= 12
      if (r.ourAlive === 4) s += 15 // 3★ garantido
      else s -= 25 * (4 - r.ourAlive) // sem sweep — o pior desfecho possível
      return clamp200(s)
    }
    case 'abCoin': {
      // NPC único + limite de tempo (guias CN): não matar = FALHOU.
      // ttk domina; CC medido na simulação compra rodadas de timer.
      let s = 118 - 13 * r.ttk + 0.2 * (100 - r.ourHpLostPct) + 2.5 * r.enemyCcRounds
      if (r.enemyAlive > 0) s -= 45
      return clamp200(s)
    }
    case 'abRepute': {
      // Chefe + adds, luta mais longa: limpar E preservar vida (声望 estável
      // toda semana sem gastar pílulas de revive).
      let s = 80 + 0.55 * (r.enemyHpLostPct - r.ourHpLostPct) - 5 * r.ttk
      if (r.enemyAlive === 0) s += 18
      else s -= 22
      if (r.ourAlive === 4) s += 8
      return clamp200(s)
    }
    case 'abWolves': {
      // Matilha: score por VOLUME — lobos abatidos (de 6) × nossa
      // sobrevivência × vida preservada. Doutrina dos guias: AOE + aguentar
      // o bando > matar 1 lobo rápido.
      const killed = 6 - r.enemyAlive
      let s = 8 * killed + 0.5 * (100 - r.ourHpLostPct) + 6 * (r.ourAlive - 2)
      if (killed === 6) s += 18
      return clamp200(s)
    }
    case 'abEra': {
      // Esquadrão elite da época: limpar dá o item de troca; 4 de pé mantém
      // o rendimento diário da janela no teto.
      let s = 55 + 0.8 * (r.enemyHpLostPct - r.ourHpLostPct)
      if (r.enemyAlive === 0) s += 22 - 4 * Math.max(0, r.ttk - 3)
      else s -= 18
      if (r.ourAlive === 4) s += 10
      return clamp200(s)
    }
    case 'kyuubi1':
    case 'kyuubi2':
    case 'kyuubi3': {
      // DANO ACUMULADO BRUTO (como o evento real): hits + veneno/ignição,
      // com a AURA da fase já multiplicando dentro da simulação. Normalizado
      // pela referência do chefe (refHp = HP base ×10, o marco da fase 1) —
      // não satura: quem mais dano causou, mais pontua, sempre.
      return clamp200(100 * r.dmgTotal / Math.max(1, r.refHp))
    }
    default:
      return clamp200(100 + 0.9 * (r.enemyHpLostPct - r.ourHpLostPct))
  }
}
