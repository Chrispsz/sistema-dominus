// ============================================================
// SISTEMA DOMINUS — ADVERSÁRIOS DE REFERÊNCIA + PONTUAÇÃO v5.2 (VERDADE-REAL)
// "O melhor possível" só existe CONTRA algo — mas a NOTA só mede o que é
// DADO REAL NOSSO (v7.16): dano que CAUSAMOS, abates, CC que APLICAMOS,
// cura que APLICAMOS, combos, gatilhos — saída determinística do nosso kit.
// O que o INIMIGO nos causa (HP perdido, CC recebido) depende de dados que
// NÃO possuímos (kit/dano/IA do inimigo real) — saiu da nota e das frases.
// O adversário aqui é RÉGUA NEUTRA: mesmo input, mesma régua, sempre.
//   arena    → espelho do meta (ida e volta de iniciativa)
//   exam     → chefe (HP×4, def×1.1, imune a CC)
//   farm     → esquadrão de onda (stats×0.75)
//   survival → desgaste (místicas de DoT, 6 rodadas)
//   fukuru   → GATO DO DINHEIRO 福禄丸 (HP×15 infinito / ×4 níveis)
// ============================================================
import { SimUnit, SimSide, EnemySpec, SimReport, scaleStats, HP_SCALE } from './sim'
import { UnitKit, parseLeaderKit, parseNinjaKit, petChaseKit } from './kit'
import { Leader, LeaderCfg, Ninja, Pet, MOVE_SET, clanTagsOf } from './nol'

// ---------------- MODO DAS MASMORRAS DE FARM (toggle 100% MANUAL) ----------------
// true  = MODO INFINITO (10 turnos de score; o chefe VOLTA ao ser derrotado)
// false = só NÍVEIS (5 turnos; derrotou o chefe, acabou — sem score, sem respawn)
// SEM automático por nível: o jogador aperta o botão e o engine otimiza
// EXATAMENTE para o modo escolhido (pedido do jogador — menos sujeito a erro).
// (No jogo, o Infinito libera por volta do nível de conta 6 — só informativo.)
let FARM_INFINITE = false
export function setFarmInfinite(v: boolean) { FARM_INFINITE = v }
export function farmInfiniteActive(): boolean { return FARM_INFINITE }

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
    deterrence: null, deterrenceBreak: false,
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
  units.push({ id: `L${a.leader.id}`, name: a.leader.namePt, row: 1, cell: a.leaderCell || 5, ...ls, isLeader: true, kit: lk, clans: clanTagsOf(a.leader.tags as string[] | undefined) })
  a.members.forEach((m, i) => {
    if (!m) return
    const kit = parseNinjaKit(m)
    const cell = a.cells[i] || 5
    const row: Row = cell <= 3 ? 0 : cell <= 6 ? 1 : 2
    units.push({ id: m.id, name: m.namePt, row, cell, ...scaleStats(m.stats), isLeader: false, kit, clans: clanTagsOf(m.tags as string[] | undefined) })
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

/** 福禄丸 — o Gato do Dinheiro.
 *  MODO INFINITO: o gato tem a MESMA casca dos níveis (HP×4) mas VOLTA a cada
 *  derrota — v8.5 VERDADE-DONO: “time forte mata o gato 1× por turno” (loop de
 *  10 abates), tela 赏金试炼: “无限和炼狱模式中，福禄丸会不断刷新，共10回合”.
 *  O ×15 antigo era suposição — NINGUÉM fazia loop; agora o rank separa quem
 *  SUSTENTA o abate por turno (dano acumulado decide, decai após 1亿).
 *  NÍVEIS: gato normal de fase, TETO DE 5 TURNOS — derrotou, acabou. */
export function buildMoneyCat(avg: typeof STAT0): EnemySpec {
  const inf = FARM_INFINITE
  const catKit = kitOf({ dmg: 0, heal: 0, targets: 1, cooldown: 9, chakra: 999 }, [])
  const cat = enemyUnit('福禄丸', 0, 1, avg, 1.0, catKit, true)
  cat.hpMax *= 4
  cat.def *= 1.15
  cat.res *= 1.15
  cat.atk *= 0.35
  return {
    name: inf ? 'Fukurukumaro ∞' : 'Fukurukumaro (nível)', units: [cat], ccImmune: true, weFirst: true,
    maxRounds: inf ? 10 : 5, mode: inf ? 'damage' : 'kill', interruptRhythm: 0,
    // v8.5 — 9 retornos: 1 abate por turno × 10 turnos = teto de 10 gatos
    respawnPacks: inf ? 9 : 0,
  }
}

// ---------------- Masmorras de farm (3, com Modo Infinito) ----------------
// GATO paga RYOS · LOBO paga COMIDA · NINJAS (Phantom) paga FRAGMENTOS.
// Modelo real (comunidade BR): níveis liberam o MODO INFINITO = 10 turnos
// para marcar o máximo → RANKING SEMANAL paga CUPONS no reset de segunda.

/** 无限狼 — MATILHA de 6 lobos agressivos (guia CN: "被一群狼群咬老是死").
 *  Score = lobos abatidos × sobrevivência × vida preservada — exatamente a
 *  doutrina dos guias (clones absorvem, AOE limpa o bando, mística todo round).
 *  NÍVEIS: teto de 5 turnos (matou os lobos da fase, acabou).
 *  MODO INFINITO: 10 turnos de score — a matilha não acaba. */
export function buildWolfPack(avg: typeof STAT0): EnemySpec {
  const inf = FARM_INFINITE
  const wolfKit = kitOf({ dmg: 45, targets: 1, cooldown: 3 }, [])
  const f = 0.7
  // Score = lobos abatidos × CC/combo aplicados — volume medido, sem dado do inimigo
  return {
    name: 'Matilha', ccImmune: false, weFirst: true, maxRounds: inf ? 10 : 5, mode: 'kill', interruptRhythm: 0,
    units: [
      enemyUnit('狼1', 0, 0, avg, f, wolfKit),
      enemyUnit('狼2', 0, 1, avg, f, wolfKit),
      enemyUnit('狼3', 0, 2, avg, f, wolfKit),
      enemyUnit('狼4', 1, 0, avg, f, wolfKit),
      enemyUnit('狼5', 1, 1, avg, f, wolfKit, true),
      enemyUnit('狼6', 2, 1, avg, f, wolfKit),
    ],
    // v8.4 — VERDADE-JOGO (regras na tela 挑战狼群): no INFINITO a horda volta
    // a cada clara (recompensa decai após 300 lobos) → 49 pacotes extras de 6.
    respawnPacks: inf ? 49 : 0,
  }
}

/** Masmorra dos NINJAS (Phantom) — ondas de ELITE com perseguições e
 *  interrupt de verdade (não é onda fraca). NÍVEIS: teto de 5 turnos —
 *  derrotou, acabou. MODO INFINITO: 10 turnos — limpar as ondas rápido
 *  (ideal 1 turno) mantém o score no teto e o ranking semanal paga CUPONS.
 *  Paga FRAGMENTOS de ninja. */
export function buildPhantomWaves(avg: typeof STAT0): EnemySpec {
  const inf = FARM_INFINITE
  const eliteKit = kitOf({ dmg: 85, targets: 2, cooldown: 2, cc: ['40000205'] }, enemyChase(['30000054'], '30000053'))
  return {
    name: 'Ninjas Elite', ccImmune: false, weFirst: true, maxRounds: inf ? 10 : 5, mode: 'kill', interruptRhythm: 0,
    units: [
      enemyUnit('nin1', 0, 1, avg, 1.1, eliteKit),
      enemyUnit('nin2', 1, 1, avg, 1.1, eliteKit, true),
      enemyUnit('nin3', 1, 2, avg, 1.1, eliteKit),
      enemyUnit('nin4', 2, 1, avg, 1.1, eliteKit),
    ],
    // v8.4 — VERDADE-JOGO (regras na tela 幻象试炼): infinito/purgatório de 10
    // turnos com onda nova a cada clara → pacotes extras de 4 elites.
    respawnPacks: inf ? 49 : 0,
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

/** Chefe da GUILDA (organização) — HP×25 compartilhado, def×1.2, imune a CC.
 *  Modelo real: o chefe semanal da org tem vida compartilhada entre os membros;
 *  cada time contribui DANO ACUMULADO (10 turnos) e a guilda soma o total.
 *  refHp = HP base ×10 — a nota é o dano bruto relativo (não satura). */
export function buildGuildBoss(avg: typeof STAT0): EnemySpec {
  const bossKit = kitOf({ dmg: 75, targets: 4, cooldown: 2 }, enemyChase(['30000054'], '30000053'))
  const boss = enemyUnit('CHEFE-ORG', 0, 1, avg, 1.0, bossKit, true)
  boss.hpMax *= 25
  boss.def *= 1.2
  boss.res *= 1.2
  boss.atk *= 0.6
  const baseHp = avg.life * HP_SCALE
  return { name: 'Chefe da Guilda', units: [boss], ccImmune: true, weFirst: true, maxRounds: 10, mode: 'damage', interruptRhythm: 0, refHp: baseHp * 10 }
}

// ---------------- Nota 0..200 por cenário ----------------
const clamp200 = (x: number) => Math.max(0, Math.min(200, Math.round(x)))

export function scenarioScore(sc: string, r: SimReport): number {
  switch (sc) {
    case 'arena':
    case 'beginner': {
      // VERDADE-REAL: dano e CC que NÓS aplicamos no espelho. O que o
      // espelho nos causa não entra (dado do inimigo — variável e sem fonte).
      let s = 100 + 0.45 * r.enemyHpLostPct + 0.5 * r.enemyCcRounds
      if (r.enemyAlive === 0) s += 25 - 4 * Math.max(0, r.ttk - 3)
      if (r.ourAlive === 0) s -= 35
      return clamp200(s)
    }
    case 'exam': {
      // Matar o chefe rápido rege; cura aplicada = sustain real do kit.
      let s = 120 - 12 * r.ttk + 0.15 * Math.min(200, r.healDone)
      if (r.enemyAlive > 0) s -= 30
      return clamp200(s)
    }
    case 'farm': {
      let s = 70 + 0.8 * r.enemyHpLostPct
      if (r.enemyAlive === 0) s += 20 - 3 * Math.max(0, r.ttk - 2)
      else s -= 10
      return clamp200(s)
    }
    case 'survival': {
      // Sustain REAL: cura aplicada pelo kit + CC que aplicamos. Mortes
      // à régua seguem como sinal binário (wipe = falha catastrófica).
      let s = 45 + 0.25 * Math.min(240, r.healDone) + 1.5 * Math.min(12, r.enemyCcRounds)
      if (r.ourAlive === 4) s += 15
      if (r.ourAlive === 0) s -= 30
      return clamp200(s)
    }
    case 'fukuru': {
      // MODO INFINITO (v8.5 VERDADE-JOGO, tela 赏金试炼): o gato VOLTA a cada
      // derrota — 10 turnos, DANO ACUMULADO decide o rank (decai após 1亿).
      // Régua: BARRAS de HP do gato transpostas (1 abate/turno = 10 no teto) +
      // gatilhos de invocação + pico de combo. Quem não mata o gato NÃO satura —
      // cada barra vale nota, igual ao ranking real de dano.
      if (farmInfiniteActive()) {
        const bars = r.dmgTotal / Math.max(1, r.refHp)
        return clamp200(18.5 * bars + 0.8 * Math.min(r.petTriggers, 4) + 0.12 * Math.min(r.comboPeak, 60))
      }
      // NÍVEIS: derrotou o gato (HP×4), acabou — limpar RÁPIDO vale mais;
      // volume de combo real complementa (autômato que não trava).
      if (r.enemyAlive === 0) return clamp200(120 - 8 * Math.max(0, r.ttk - 1) + 0.3 * Math.min(60, r.comboPeak))
      return clamp200(40 + 1.6 * r.enemyHpLostPct)
    }
    case 'abWolves': {
      // Matilha: score por VOLUME — lobos abatidos × CC aplicado × combo.
      // v8.4 VERDADE-JOGO (tela 挑战狼群): no INFINITO a horda SE REERGUE a
      // cada clara (10 turnos; recompensa decai após 300) → régua por ABATES
      // ACUMULADOS. Nos NÍVEIS, matar tudo RÁPIDO dá bônus extra.
      const killed = r.killsTotal ?? (6 - r.enemyAlive)
      if (farmInfiniteActive()) {
        return clamp200(28 + 1.7 * killed + 1.5 * Math.min(12, r.enemyCcRounds) + 6 * (r.ourAlive - 2) + 0.1 * Math.min(100, r.comboPeak) - (r.ourAlive === 0 ? 30 : 0))
      }
      let s = 8 * killed + 1.5 * Math.min(12, r.enemyCcRounds) + 6 * (r.ourAlive - 2) + 0.1 * Math.min(100, r.comboPeak)
      if (killed === 6) s += 18 - 3 * Math.max(0, r.ttk - 3)
      return clamp200(s)
    }
    case 'phantom': {
      // Masmorra dos Ninjas (Phantom): ondas de elite. v8.4 VERDADE-JOGO
      // (tela 幻象试炼): no INFINITO a onda nova entra a cada clara (10
      // turnos) → régua por ABATES ACUMULADOS; nos NÍVEIS vale limpar rápido.
      if (farmInfiniteActive()) {
        const killed = r.killsTotal ?? (6 - r.enemyAlive)
        return clamp200(34 + 2.4 * killed + 0.8 * Math.min(60, r.comboPeak) + (r.ourAlive === 4 ? 8 : 0) - (r.ourAlive === 0 ? 30 : 0))
      }
      let s = 55 + 0.8 * r.enemyHpLostPct
      if (r.enemyAlive === 0) s += 22 - 4 * Math.max(0, r.ttk - 2)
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
    case 'guildboss': {
      // Chefe da guilda: HP COMPARTILHADO da org — o que vale é o dano acumulado
      // do time na janela semanal + sustain real aplicado (cura do kit).
      return clamp200(90 * r.dmgTotal / Math.max(1, r.refHp) + 0.1 * Math.min(200, r.healDone) + 4 * r.ourAlive)
    }
    default:
      return clamp200(100 + 0.45 * r.enemyHpLostPct)
  }
}
