// ============================================================
// SISTEMA DOMINUS — SIMULADOR DE BATALHA v5 (matemática absoluta)
// Motor determinístico de expectativa (ZERO RNG): reproduz a
// máquina de estados real do jogo —
//   rodadas → iniciativa por fileira → chakra (20 inicial,
//   +20/rodada, teto 100) → mística (custo/cooldown/entrada) →
//   normal (frente primeiro) → RESOLUÇÃO DE PERSEGUIÇÕES
//   (autômato: cada estado aplica uma chase, que gera o estado
//   seguinte, com limite `times`/rodada) → contador de COMBO →
//   pets de limiar (忍犬 5/10/20 · 蜘蛛/山椒鱼 10/20/30) →
//   DoT no fim da rodada.
// Mecânicas de era: 打断 (ritmo determinístico), 免疫, 复活
// (1 carga, 30% HP), 必中, 驱散 implícito via imunidade,
// 刷新 de cooldown, 成长 (acúmulo %), 消耗生命, 追加普攻.
// Escalas são CALIBRADAS e documentadas — afetam o valor
// absoluto, não a ORDENAÇÃO (todos os times passam pela mesma
// função). O ranking é invariante a elas.
// ============================================================
import { KitSkill, UnitKit, relayChases } from './kit'

export interface SimUnit {
  id: string; name: string; row: 0 | 1 | 2 // 0=FRENTE 1=MEIO 2=FUNDO
  hpMax: number; atk: number; nin: number; def: number; res: number
  isLeader: boolean
  kit: UnitKit
}

export interface SimSide {
  units: SimUnit[]
  chakra: number
}

export interface EnemySpec {
  name: string
  units: SimUnit[]
  ccImmune: boolean
  weFirst: boolean
  maxRounds: number
  mode: 'kill' | 'damage' | 'survive'
  interruptRhythm: number // 0 = nunca; N = bloqueia místicas inimigas a cada N rodadas
}

export interface SimReport {
  rounds: number
  enemyHpLostPct: number
  ourHpLostPct: number
  ourAlive: number
  enemyAlive: number
  ttk: number
  dmgTotal: number
  dmgByRound: number[]
  comboPeak: number
  chainHits: number
  petTriggers: number
  ourCcRounds: number
  enemyCcRounds: number
  mysticsCast: number
}

// ---------------- Escalas calibradas ----------------
const ATK_SCALE = 11
const DEF_SCALE = 6.2
const HP_SCALE = 62
const K_DEF = 900
const CHAKRA_START = 20
const CHAKRA_REGEN = 20
const CHAKRA_CAP = 100
const HP_COST_PCT = 0.10
const REVIVE_HP = 0.30

export function scaleStats(
  s: { life: number; attack: number; defense: number; ninjutsu: number; resistance: number }, f = 1,
) {
  return {
    hpMax: s.life * HP_SCALE * f,
    atk: s.attack * ATK_SCALE * f,
    nin: s.ninjutsu * ATK_SCALE * f,
    def: s.defense * DEF_SCALE * f,
    res: s.resistance * DEF_SCALE * f,
  }
}

const mit = (d: number) => K_DEF / (K_DEF + Math.max(0, d))

// ---------------- Chase com dono e orçamento ----------------
interface RelChase extends KitSkill { _used: number; _owner: number }

interface LiveState {
  hp: number; growth: number
  cc: Map<string, number>
  dots: { pct: number; rounds: number }[]
  immune: number
  revived: boolean
  mysticCd: number
  refreshUsed: boolean
}

interface PendingState { target: number; state: string }

interface Tally {
  dmg: number; combo: number; chainHits: number; petTriggers: number
  dmgByRound: number[]
}

const newLive = (u: SimUnit): LiveState => ({
  hp: u.hpMax, growth: 0, cc: new Map(), dots: [], immune: 0,
  revived: false, mysticCd: u.kit.mystic.entryCd || 0, refreshUsed: false,
})

const blocksAction = (cc: Map<string, number>) =>
  ['40000204', '40000205', '40000202'].some(id => (cc.get(id) || 0) > 0)

function actionOrder(units: SimUnit[]): number[] {
  return units
    .map((u, i) => ({ i, u }))
    .filter(x => x.u.hpMax > 0)
    .sort((a, b) =>
      a.u.row - b.u.row ||
      (a.u.isLeader ? 0 : 1) - (b.u.isLeader ? 0 : 1) ||
      b.u.atk - a.u.atk)
    .map(x => x.i)
}

function frontMostIdx(units: SimUnit[], live: LiveState[]): number {
  for (const row of [0, 1, 2] as const) {
    for (let i = 0; i < units.length; i++) {
      if (units[i].hpMax > 0 && live[i].hp > 0 && units[i].row === row) return i
    }
  }
  return -1
}

function aliveIdxs(units: SimUnit[], live: LiveState[]): number[] {
  const out: number[] = []
  for (const row of [0, 1, 2] as const) {
    for (let i = 0; i < units.length; i++) {
      if (units[i].hpMax > 0 && live[i].hp > 0 && units[i].row === row) out.push(i)
    }
  }
  return out
}

function applyDamage(live: LiveState, raw: number, tally: Tally): void {
  live.hp -= raw
  tally.dmg += raw
}

function checkDeaths(units: SimUnit[], live: LiveState[]): void {
  live.forEach((st, i) => {
    const u = units[i]
    if (u.hpMax <= 0) return
    if (st.hp <= 0 && !st.revived && u.kit.reviveCharges > 0) {
      st.revived = true
      st.hp = u.hpMax * REVIVE_HP
    }
  })
}

function applyLethalChecks(units: SimUnit[], live: LiveState[]): void {
  live.forEach((st, i) => {
    if (st.hp < 0) st.hp = Math.min(st.hp, 0)
    void units
  })
}

export function simulateBattle(ours: SimSide, enemy: EnemySpec): SimReport {
  const mkRelay = (units: SimUnit[]): RelChase[] =>
    units.flatMap((u, oi) => relayChases([u.kit]).map(c => ({ ...c, _used: 0, _owner: oi })))
  const ourChases = mkRelay(ours.units)
  const enemyChases = mkRelay(enemy.units)
  const ourLive = ours.units.map(newLive)
  const enemyLive = enemy.units.map(newLive)

  const ourTally: Tally = { dmg: 0, combo: 0, chainHits: 0, petTriggers: 0, dmgByRound: [] }
  const enemyTally: Tally = { dmg: 0, combo: 0, chainHits: 0, petTriggers: 0, dmgByRound: [] }
  let ourCcRounds = 0
  let enemyCcRounds = 0
  let mysticsCast = 0

  // ritmos de 打断 determinísticos: 2+ fontes → a cada 2 rodadas, 1 → a cada 3
  const rhythmOf = (units: SimUnit[]) => {
    const n = units.filter(u => u.hpMax > 0 && u.kit.hasInterrupt).length
    return n >= 2 ? 2 : n === 1 ? 3 : 0
  }
  const ourRhythm = rhythmOf(ours.units)
  const enemyRhythm = enemy.interruptRhythm

  // dispara pets de limiar de combo (cada limiar 1×/rodada por pet)
  const fireThresholds = (
    relay: RelChase[], comboBefore: number, tally: Tally,
    foeUnits: SimUnit[], foeLive: LiveState[], target: number, ccImmune: boolean,
  ): void => {
    for (const pet of relay) {
      if (!pet.flags.includes('comboCount') || !pet.threshold) continue
      if (pet._used >= pet.times) continue
      if (comboBefore >= pet.threshold) {
        pet._used++
        tally.petTriggers++
        const owner = foeUnits // dano no alvo atual
        void owner
        const u = ourChases === relay ? ours.units[pet._owner] : enemy.units[pet._owner]
        void u
        const unitsSelf = ourChases === relay ? ours.units : enemy.units
        const liveSelf = ourChases === relay ? ourLive : enemyLive
        const pow = unitsSelf[pet._owner].atk * (1 + liveSelf[pet._owner].growth / 100)
        const victims = aliveIdxs(foeUnits, foeLive).slice(0, Math.max(1, Math.min(pet.targets, 4)))
        for (const v of victims) {
          applyDamage(foeLive[v], (pet.dmg / 100) * pow * mit(foeUnits[v].def), tally)
          for (const id of pet.cc) {
            if (!ccImmune && foeLive[v].immune <= 0) foeLive[v].cc.set(id, Math.max(foeLive[v].cc.get(id) || 0, 1))
          }
        }
        void target
      }
    }
  }

  // resolução do autômato de perseguições
  const resolveChases = (
    selfUnits: SimUnit[], selfLive: LiveState[], selfRelay: RelChase[],
    foeUnits: SimUnit[], foeLive: LiveState[], pending: PendingState[],
    tally: Tally, ccImmuneFoe: boolean,
  ): void => {
    let guard = 0
    while (pending.length && guard++ < 48) {
      const p = pending.shift()!
      if (foeLive[p.target].hp <= 0) continue
      const comboBefore = tally.combo
      let fired = false
      for (const ch of selfRelay) {
        if (!ch.triggers.includes(p.state)) continue
        if (ch.flags.includes('comboCount')) continue
        if (ch._used >= ch.times) continue
        ch._used++
        fired = true
        const u = selfUnits[ch._owner]
        const st = selfLive[ch._owner]
        const pow = (ch.ninjutsuBased ? u.nin : u.atk) * (1 + st.growth / 100)
        const defPow = ch.ninjutsuBased ? foeUnits[p.target].res : foeUnits[p.target].def
        applyDamage(foeLive[p.target], (ch.dmg / 100) * pow * mit(defPow), tally)
        tally.combo++
        tally.chainHits++
        for (const id of ch.cc) {
          if (!ccImmuneFoe && foeLive[p.target].immune <= 0) foeLive[p.target].cc.set(id, Math.max(foeLive[p.target].cc.get(id) || 0, 1))
        }
        if (ch.dot > 0) foeLive[p.target].dots.push({ pct: ch.dot, rounds: 2 })
        for (const s of ch.moveStates) pending.push({ target: p.target, state: s })
        fireThresholds(selfRelay, comboBefore, tally, foeUnits, foeLive, p.target, ccImmuneFoe)
        break // um estado → uma chase por vez
      }
      if (!fired) {
        fireThresholds(selfRelay, comboBefore, tally, foeUnits, foeLive, p.target, ccImmuneFoe)
      }
    }
  }

  const execUnit = (
    selfUnits: SimUnit[], selfLive: LiveState[], selfRelay: RelChase[], selfChakraBox: { v: number },
    foeUnits: SimUnit[], foeLive: LiveState[], foeRelay: RelChase[],
    tally: Tally, foeTally: Tally, i: number,
    mysticBlocked: boolean, ccImmuneFoe: boolean,
  ): void => {
    const u = selfUnits[i]
    const st = selfLive[i]
    if (u.hpMax <= 0 || st.hp <= 0) return
    if (blocksAction(st.cc)) return

    // ---- mística ----
    const m = u.kit.mystic
    const payByHp = m.flags.includes('hpCost')
    const canPay = selfChakraBox.v >= m.chakra || (payByHp && st.hp > u.hpMax * HP_COST_PCT)
    if (!mysticBlocked && st.mysticCd <= 0 && !st.cc.has('40000203') && (m.dmg + m.heal > 0) && canPay) {
      if (selfChakraBox.v >= m.chakra) selfChakraBox.v -= m.chakra
      else st.hp -= u.hpMax * HP_COST_PCT
      st.mysticCd = m.cooldown
      if (selfUnits === ours.units) mysticsCast++
      if (m.flags.includes('refresh') && !st.refreshUsed) {
        st.refreshUsed = true
        selfLive.forEach(ls => { ls.mysticCd = 0 })
      }
      if (m.flags.includes('immune')) selfLive.forEach(ls => { ls.immune = 1 })
      if (m.growth > 0) {
        const teamWide = m.targets >= 999 || m.heal > 0
        if (teamWide) selfLive.forEach(ls => { if (ls.hp > 0) ls.growth += m.growth })
        else st.growth += m.growth
      }
      if (m.heal > 0) {
        const healVal = (m.heal / 100) * u.nin
        const wounded = selfLive.map((ls, k) => ({ ls, k }))
          .filter(x => selfUnits[x.k].hpMax > 0 && x.ls.hp > 0)
          .sort((a, b) => (a.ls.hp / selfUnits[a.k].hpMax) - (b.ls.hp / selfUnits[b.k].hpMax))
        const n = m.targets >= 999 ? wounded.length : 1
        wounded.slice(0, n).forEach(x => { x.ls.hp = Math.min(selfUnits[x.k].hpMax, x.ls.hp + healVal) })
      }
      if (m.dmg > 0) {
        const pow = (m.ninjutsuBased ? u.nin : u.atk) * (1 + st.growth / 100)
        const victims = aliveIdxs(foeUnits, foeLive).slice(0, Math.max(1, Math.min(m.targets, 4)))
        for (const v of victims) {
          const defPow = m.ninjutsuBased ? foeUnits[v].res : foeUnits[v].def
          applyDamage(foeLive[v], (m.dmg / 100) * pow * mit(defPow), tally)
          for (const id of m.cc) {
            if (!ccImmuneFoe && foeLive[v].immune <= 0) foeLive[v].cc.set(id, Math.max(foeLive[v].cc.get(id) || 0, 1))
          }
          if (m.dot > 0) foeLive[v].dots.push({ pct: m.dot, rounds: 2 })
          const pend = m.moveStates.map(s => ({ target: v, state: s }))
          resolveChases(selfUnits, selfLive, selfRelay, foeUnits, foeLive, pend, tally, ccImmuneFoe)
        }
      }
    }
    if (st.hp <= 0) return

    // ---- normal (1 + extras) ----
    const normals = 1 + u.kit.extraNormals
    for (let n = 0; n < normals; n++) {
      if (st.cc.get('40000201')) break // 目盲: normal erra
      if (st.cc.get('40000206')) { // 混乱: ataca aliado
        const ally = aliveIdxs(selfUnits, selfLive).find(k => k !== i)
        if (ally !== undefined) {
          applyDamage(selfLive[ally], (u.kit.normal.dmg / 100) * u.atk * mit(selfUnits[ally].def), foeTally)
          const pend = u.kit.normal.moveStates.map(s => ({ target: ally, state: s }))
          resolveChases(selfUnits, selfLive, selfRelay, selfUnits, selfLive, pend, foeTally, false)
        }
        break
      }
      const v = frontMostIdx(foeUnits, foeLive)
      if (v < 0) return
      applyDamage(foeLive[v], (u.kit.normal.dmg / 100) * u.atk * (1 + st.growth / 100) * mit(foeUnits[v].def), tally)
      const pend = u.kit.normal.moveStates.map(s => ({ target: v, state: s }))
      resolveChases(selfUnits, selfLive, selfRelay, foeUnits, foeLive, pend, tally, ccImmuneFoe)
    }
  }

  let round = 0
  const enemyMaxHp = enemy.units.reduce((a, u) => a + (u.hpMax > 0 ? u.hpMax : 0), 0) || 1
  const ourMaxHp = ours.units.reduce((a, u) => a + u.hpMax, 0) || 1

  while (round < enemy.maxRounds) {
    round++
    const ourChakra = { v: Math.min(CHAKRA_CAP, CHAKRA_START + round * CHAKRA_REGEN) }
    const enemyChakra = { v: Math.min(CHAKRA_CAP, CHAKRA_START + round * CHAKRA_REGEN) }
    ourChases.forEach(c => { c._used = 0 })
    enemyChases.forEach(c => { c._used = 0 })
    const dmgBefore = ourTally.dmg

    const actUs = () => {
      for (const i of actionOrder(ours.units)) {
        execUnit(ours.units, ourLive, ourChases, ourChakra, enemy.units, enemyLive, enemyChases,
          ourTally, enemyTally, i, enemyRhythm > 0 && round % enemyRhythm === 0, enemy.ccImmune)
        applyLethalChecks(enemy.units, enemyLive)
        checkDeaths(enemy.units, enemyLive)
      }
    }
    const actEnemy = () => {
      for (const i of actionOrder(enemy.units)) {
        execUnit(enemy.units, enemyLive, enemyChases, enemyChakra, ours.units, ourLive, ourChases,
          enemyTally, ourTally, i, ourRhythm > 0 && round % ourRhythm === 0, false)
        applyLethalChecks(ours.units, ourLive)
        checkDeaths(ours.units, ourLive)
      }
    }
    if (!enemy.weFirst) { actUs(); actEnemy() } else { actEnemy(); actUs() }

    // fim de rodada: DoT, durações, cooldowns
    for (const [live, units] of [[ourLive, ours.units], [enemyLive, enemy.units]] as [LiveState[], SimUnit[]][]) {
      live.forEach((st, k) => {
        if (st.hp <= 0 || units[k].hpMax <= 0) return
        if (st.dots.length) {
          st.hp -= st.dots.reduce((a, d) => a + (d.pct / 100) * units[k].hpMax, 0)
          st.dots = st.dots.map(d => ({ ...d, rounds: d.rounds - 1 })).filter(d => d.rounds > 0)
        }
        st.cc.forEach((v, id) => { if (v <= 1) st.cc.delete(id); else st.cc.set(id, v - 1) })
        if (st.immune > 0) st.immune--
        if (st.mysticCd > 0) st.mysticCd--
      })
      checkDeaths(units, live)
    }
    ourCcRounds += ourLive.filter(st => st.hp > 0 && blocksAction(st.cc)).length
    enemyCcRounds += enemyLive.filter((st, k) => st.hp > 0 && enemy.units[k].hpMax > 0 && blocksAction(st.cc)).length
    ourTally.dmgByRound.push(ourTally.dmg - dmgBefore)

    const enemyDead = enemyLive.every((st, k) => st.hp <= 0 || enemy.units[k].hpMax <= 0)
    const weDead = ourLive.every((st, k) => st.hp <= 0 || ours.units[k].hpMax <= 0)
    if (enemy.mode === 'damage') { if (round >= enemy.maxRounds) break }
    else if (enemy.mode === 'survive') { if (round >= enemy.maxRounds || weDead) break }
    else if (enemyDead || weDead) break
  }

  const enemyHpLeft = enemyLive.reduce((a, st, k) => a + (enemy.units[k].hpMax > 0 ? Math.max(0, st.hp) : 0), 0)
  const ourHpLeft = ourLive.reduce((a, st) => a + Math.max(0, st.hp), 0)
  const enemyAlive = enemyLive.filter((st, k) => st.hp > 0 && enemy.units[k].hpMax > 0).length
  const ourAlive = ourLive.filter(st => st.hp > 0).length
  let ttk = enemy.maxRounds
  let acc = 0
  for (let r = 0; r < ourTally.dmgByRound.length; r++) {
    acc += ourTally.dmgByRound[r]
    if (acc >= enemyMaxHp) { ttk = r + 1; break }
  }
  return {
    rounds: round,
    enemyHpLostPct: (100 * (enemyMaxHp - enemyHpLeft)) / enemyMaxHp,
    ourHpLostPct: (100 * (ourMaxHp - ourHpLeft)) / ourMaxHp,
    ourAlive,
    enemyAlive,
    ttk,
    dmgTotal: ourTally.dmg,
    dmgByRound: ourTally.dmgByRound,
    comboPeak: ourTally.combo,
    chainHits: ourTally.chainHits,
    petTriggers: ourTally.petTriggers,
    ourCcRounds,
    enemyCcRounds,
    mysticsCast,
  }
}
