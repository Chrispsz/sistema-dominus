// ============================================================
// SISTEMA DOMINUS — SIMULADOR DE BATALHA v6 (matemática absoluta)
// Motor determinístico de expectativa (ZERO RNG): reproduz a
// máquina de estados real do jogo —
//   rodadas → ORDEM POR CÉLULA OFICIAL (1-9: 123 frente, 456
//   meio, 789 fundo — a célula É o slot de ação "mov") → chakra
//   (20 inicial, +20/rodada, teto 100, +passivas do Main) →
//   mística (custo/cooldown/entrada, INCLUINDO místicas de buff
//   puro como a 沸遁·怪力无双 do 汉) → normal (frente primeiro) →
//   RESOLUÇÃO DE PERSEGUIÇÕES (autômato: estado→chase→estado,
//   com ORÇAMENTO DINÂMICO: 追打次数+1 dobra o orçamento do
//   esquadrão na rodada) → COMBO → 连击率 (janelas extras de
//   normal, expectativa determinística fracionária) → pets de
//   limiar (忍犬 5/10/20 · 蜘蛛/山椒鱼 10/20/30) → 五山跳 (dano
//   total em TODO o campo carregado pela cadeia própria) →
//   DoT no fim da rodada.
// Mecânicas de era: 打断 (ritmo determinístico), 免疫 (self/team),
//   复活 (1 carga, 30% HP), 必中, 刷新 de cooldown, 成长,
//   消耗生命, 追加普攻, auras passivas (连击率/忍术 do time),
//   九面兽 (chase extra após 奥义 inimiga), 治愈之舞 (rodada 3).
// Escalas CALIBRADAS e documentadas — afetam o valor absoluto,
// não a ORDENAÇÃO (todos os times passam pela mesma função).
// ============================================================
import { KitSkill, UnitKit, relayChases } from './kit'
import { STATE_KB, STATE_KD, STATE_FLA } from './nol'

export interface SimUnit {
  id: string; name: string; row: 0 | 1 | 2 // 0=FRENTE 1=MEIO 2=FUNDO
  cell: number              // célula oficial 1-9 (1-3 frente, 4-6 meio, 7-9 fundo) = slot de ação
  hpMax: number; atk: number; nin: number; def: number; res: number
  isLeader: boolean
  kit: UnitKit
  clans?: string[] // v7.33: clãs do ninja (tags oficiais) — alimenta gatilhos de clã dos aliados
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
  /** AURA de fase (Nove-Caudas): multiplicadores no dano que o chefe RECEBE por tipo.
   *  chase: 0 = imune a perseguição. chase 6 = perseguição +500%. mystic 11 = mística +1000%. */
  aura?: { chase?: number; normal?: number; mystic?: number }
  /** Referência de normalização p/ cenários de DANO ACUMULADO (default = maxHp). */
  refHp?: number
  /** v8.4 — HORDAS QUE SE REERGUEM (Lobo/Phantom INFINITO do jogo): a cada
   *  pacote derrotado, um novo pacote completo entra no turno seguinte até
   *  acabarem os pacotes ou os turnos. 0/undefined = comportamento antigo. */
  respawnPacks?: number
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
  dmgTypes: { chase: number; normal: number; mystic: number } // nosso dano ao chefe, por tipo
  refHp: number // referência de normalização (chefe de dano acumulado); default = maxHp real
  comboPeak: number
  chainHits: number
  petTriggers: number
  campReleases: number     // 五山跳 / dano de campo liberado
  chaseBonusRounds: number // rodadas com 追打次数+1 ativo
  ourCcRounds: number
  enemyCcRounds: number
  mysticsCast: number
  /** v7.16 VERDADE-REAL: cura TOTAL aplicada pelo NOSSO lado (dado REAL do
   *  nosso kit — substitui "X% de vida" nas notas, que dependia do dano
   *  do inimigo = dado que não possuímos). */
  healDone: number
  /** v8.4 — inimigos ABATIDOS na batalha inteira (soma dos pacotes de horda;
   *  sem hordas = os mortos do pacote único). Régua de volume do Lobo/Phantom. */
  killsTotal: number
}

// ---------------- Escalas calibradas ----------------
const ATK_SCALE = 11
const DEF_SCALE = 6.2
export const HP_SCALE = 62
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
  campCharge: number      // cargas de 五山跳 (própria chase)
  campReleased: number    // liberações na rodada atual
  comboFrac: number       // acumulador fracionário de 连击率 (determinístico)
  taken?: { chase?: number; normal?: number; mystic?: number } // aura do lado DEFENSOR (chefe de fase)
  deterrenceOn: boolean   // v7.30 【威慑】: ativa enquanto não lançou a 1ª mística (决裂)
  breakNormals: number    // v7.30 extras de normal da 决裂 (= rodada do 1º místico)
}

interface PendingState { target: number; state: string; /** v7.26: quedas acumuladas deste elo (REP→DER) */ __drops?: number; /** v7.33: clãs do CAUSADOR do estado (gatilho de clã 木叶/秘传/宇智波) */ clans?: string[] }

interface Tally {
  dmg: number; combo: number; chainHits: number; petTriggers: number
  campReleases: number; chaseBonusRounds: number
  /** v7.26: pico do contador de combo DENTRO de uma rodada (o contador do jogo
   *  acumula na rodada e zera na próxima — não acumula a batalha inteira). */
  comboPeak: number
  heal: number // v7.16: cura aplicada pelo lado DONO deste tally
  dmgByRound: number[]
  dmgTypes: { chase: number; normal: number; mystic: number }
}

/** Mods do lado na rodada corrente (aura + místicas de buff + condicionais). */
interface RoundMods {
  chaseBonus: number    // 追打次数+N do esquadrão NESTA rodada
  comboRate: number     // 连击率 +N% do esquadrão NESTA rodada
  normalBonus: number   // 普攻次数+N do esquadrão NESTA rodada
  enemyMysticSeen: boolean // inimigo JÁ lançou 奥义 na batalha (九面兽, sticky)
  enemyDeterrence: number // v7.30: 威慑 inimiga viva → % que este lado perde de 连击率/忍术
}

const newLive = (u: SimUnit, taken?: LiveState['taken']): LiveState => ({
  hp: u.hpMax, growth: 0, cc: new Map(), dots: [], immune: 0,
  revived: false, mysticCd: u.kit.mystic.entryCd || 0, refreshUsed: false,
  campCharge: 0, campReleased: 0, comboFrac: 0, taken,
  deterrenceOn: !!u.kit.deterrence, breakNormals: 0,
})

const blocksAction = (cc: Map<string, number>) =>
  ['40000204', '40000205', '40000202'].some(id => (cc.get(id) || 0) > 0)

function actionOrder(units: SimUnit[]): number[] {
  // ORDEM OFICIAL: número da célula = slot de ação (1 age primeiro)
  return units
    .map((u, i) => ({ i, u }))
    .filter(x => x.u.hpMax > 0)
    .sort((a, b) =>
      a.u.cell - b.u.cell ||
      (a.u.isLeader ? 0 : 1) - (b.u.isLeader ? 0 : 1))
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

function applyDamage(live: LiveState, raw: number, tally: Tally, type?: 'chase' | 'normal' | 'mystic'): void {
  // aura de fase do defensor (Nove-Caudas): multiplica o dano recebido por tipo
  const mult = type && live.taken ? (live.taken[type] ?? 1) : 1
  const dmg = raw * mult
  live.hp -= dmg
  tally.dmg += dmg
  if (type) tally.dmgTypes[type] += dmg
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

/** Mística tem efeito executável (inclui buffs puros — v3). */
function mysticHasEffect(m: KitSkill): boolean {
  return m.dmg + m.heal > 0 ||
    (m.chaseBonusTeam || 0) > 0 || (m.chaseBonusSelf || 0) > 0 ||
    (m.normalBonusTeam || 0) > 0 || (m.normalBonusSelf || 0) > 0 ||
    (m.comboRateTeam || 0) > 0 || (m.comboRateSelf || 0) > 0 ||
    m.growth > 0 || m.flags.includes('refresh') || m.flags.includes('immune')
}

export function simulateBattle(ours: SimSide, enemy: EnemySpec): SimReport {
  // v7.26: o relay segue a ORDEM DE AÇÃO (célula 1 age primeiro) — regra do jogo
  // decifrada nos rodapés 追打详情: o chase resolve no 1手位→4手位, não líder-primeiro.
  const mkRelay = (units: SimUnit[]): RelChase[] =>
    units
      .map((u, oi) => ({ u, oi }))
      .sort((a, b) => (a.u.cell - b.u.cell) || (a.u.isLeader ? 0 : 1) - (b.u.isLeader ? 0 : 1))
      .flatMap(({ u, oi }) => relayChases([u.kit]).map(c => ({ ...c, _used: 0, _owner: oi })))
  const ourChases = mkRelay(ours.units)
  const enemyChases = mkRelay(enemy.units)
  const ourLive = ours.units.map(u => newLive(u))
  const enemyLive = enemy.units.map(u => newLive(u, enemy.aura))
  // v8.4 — hordas que se reerguem (Lobo/Phantom INFINITO): pacotes extras + abates
  const packSize = enemy.units.reduce((a, u) => a + (u.hpMax > 0 ? 1 : 0), 0)
  let packsLeft = enemy.respawnPacks ?? 0
  let hordeKills = 0

  // auras passivas de 连击率/忍术 do time (enquanto o dono está vivo)
  const auraCombo = (units: SimUnit[], live: LiveState[]) =>
    units.reduce((a, u, i) => a + (live[i].hp > 0 ? u.kit.aura.comboRate : 0), 0)
  const auraNin = (units: SimUnit[], live: LiveState[]) =>
    units.reduce((a, u, i) => a + (live[i].hp > 0 ? u.kit.aura.teamNinPct : 0), 0)
  const auraChase = (units: SimUnit[], live: LiveState[]) =>
    units.reduce((a, u, i) => a + (live[i].hp > 0 ? u.kit.aura.chaseBonus : 0), 0)
  // 九面兽: bônus condicionado a 奥义 inimiga na rodada anterior
  const condChase = (units: SimUnit[], live: LiveState[]) =>
    units.some((u, i) => live[i].hp > 0 && u.kit.onEnemyMysticChaseBonus > 0)
      ? Math.max(...units.map(u => u.kit.onEnemyMysticChaseBonus || 0))
      : 0

  const ourTally: Tally = { dmg: 0, combo: 0, comboPeak: 0, chainHits: 0, petTriggers: 0, campReleases: 0, chaseBonusRounds: 0, heal: 0, dmgByRound: [], dmgTypes: { chase: 0, normal: 0, mystic: 0 } }
  const enemyTally: Tally = { dmg: 0, combo: 0, comboPeak: 0, chainHits: 0, petTriggers: 0, campReleases: 0, chaseBonusRounds: 0, heal: 0, dmgByRound: [], dmgTypes: { chase: 0, normal: 0, mystic: 0 } }
  let ourCcRounds = 0
  let enemyCcRounds = 0
  let mysticsCast = 0

  // mods da rodada (mutáveis — místicas de buff alteram NO meio da rodada)
  const ourMods: RoundMods = { chaseBonus: 0, comboRate: 0, normalBonus: 0, enemyMysticSeen: false, enemyDeterrence: 0 }
  const enemyMods: RoundMods = { chaseBonus: 0, comboRate: 0, normalBonus: 0, enemyMysticSeen: false, enemyDeterrence: 0 }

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
        const u = ourChases === relay ? ours.units[pet._owner] : enemy.units[pet._owner]
        void u
        const unitsSelf = ourChases === relay ? ours.units : enemy.units
        const liveSelf = ourChases === relay ? ourLive : enemyLive
        const pow = unitsSelf[pet._owner].atk * (1 + liveSelf[pet._owner].growth / 100)
        const victims = aliveIdxs(foeUnits, foeLive).slice(0, Math.max(1, Math.min(pet.targets, 4)))
        for (const v of victims) {
          applyDamage(foeLive[v], (pet.dmg / 100) * pow * mit(foeUnits[v].def), tally, 'chase')
          for (const id of pet.cc) {
            if (!ccImmune && foeLive[v].immune <= 0) foeLive[v].cc.set(id, Math.max(foeLive[v].cc.get(id) || 0, 1))
          }
        }
        void target
      }
    }
  }

  // 五山跳: dano total em TODO o campo, carregado pela própria cadeia
  const tryCampRelease = (
    selfUnits: SimUnit[], selfLive: LiveState[], owner: number,
    foeUnits: SimUnit[], foeLive: LiveState[], tally: Tally,
  ): void => {
    const u = selfUnits[owner]
    const st = selfLive[owner]
    const cd = u.kit.campDmg
    if (!cd || st.hp <= 0) return
    if (st.campReleased >= cd.capPerRound) return
    if (st.campCharge < cd.threshold) return
    st.campCharge = 0
    st.campReleased++
    tally.campReleases++
    const pow = u.atk * (1 + st.growth / 100)
    const victims = aliveIdxs(foeUnits, foeLive)
    if (!victims.length) return
    // "总计200%": total dividido entre os vivos (contra o Gato = hit único de 200%)
    // 老紫[四尾]: dobra contra alvos com 点燃 (DoT ativo)
    const per = victims.map(v => ((cd.total / 100) * pow * mit(foeUnits[v].def)) *
      (cd.igniteDouble && foeLive[v].dots.length > 0 ? 2 : 1))
      .reduce((a, b) => a + b, 0) / victims.length
    for (const v of victims) applyDamage(foeLive[v], per, tally, 'chase')
  }

  // resolução do autômato de perseguições (com orçamento dinâmico)
  // v7.31-SIM-REF: chases de NINJA disparadas por limiar de 连击 (comboCount,
  // slot='chase') agora DISPARAM — no estado pendente OU na fase combo-only.
  // Pets mantêm a fase própria (fireThresholds, semântica provada da v7.25).
  const resolveChases = (
    selfUnits: SimUnit[], selfLive: LiveState[], selfRelay: RelChase[],
    foeUnits: SimUnit[], foeLive: LiveState[], pending: PendingState[],
    tally: Tally, ccImmuneFoe: boolean, mods: RoundMods, foeTally: Tally,
  ): void => {
    const fireNinjaChase = (ch: RelChase, target: number): void => {
      const u = selfUnits[ch._owner]
      const st = selfLive[ch._owner]
      const ninAura = ch.ninjutsuBased ? (1 + (auraNin(selfUnits, selfLive) - (mods.enemyDeterrence || 0)) / 100) : 1
      const pow = (ch.ninjutsuBased ? u.nin : u.atk) * ninAura * (1 + st.growth / 100)
      const defPow = ch.ninjutsuBased ? foeUnits[target].res : foeUnits[target].def
      applyDamage(foeLive[target], (ch.dmg / 100) * pow * mit(defPow), tally, 'chase')
      tally.combo += Math.max(1, ch.comboGain || 1) // v7.31: o golpe injeta seus hits de 连击
      tally.chainHits++
      const targetOpen = !foeLive[target].deterrenceOn // v7.30: 威慑 ativa = imune a estados ruins
      if (targetOpen) {
        for (const id of ch.cc) {
          if (!ccImmuneFoe && foeLive[target].immune <= 0) foeLive[target].cc.set(id, Math.max(foeLive[target].cc.get(id) || 0, 1))
        }
        if (ch.dot > 0) foeLive[target].dots.push({ pct: ch.dot, rounds: 2 })
      }
      for (const s of ch.moveStates) pending.push({ target, state: s, clans: selfUnits[ch._owner].clans || [] })
      // 五山跳: cada chase PRÓPRIA carrega a transformação (汉: 2 cargas → 1 liberação/rodada)
      if (selfUnits[ch._owner].kit.campDmg) selfLive[ch._owner].campCharge++
      tryCampRelease(selfUnits, selfLive, ch._owner, foeUnits, foeLive, tally)
    }
    const comboEligible = (ch: RelChase, combo: number): boolean =>
      ch.flags.includes('comboCount') && ch.slot === 'chase' && ch.threshold != null && combo >= ch.threshold &&
      !selfLive[ch._owner].deterrenceOn &&
      ch._used < ch.times + (selfLive[ch._owner].hp > 0 ? (selfUnits[ch._owner].kit.aura.chaseBonusSelf || 0) : 0) + mods.chaseBonus
    let guard = 0
    while (pending.length && guard++ < 500) { // v7.33: 64→500 — mesmo limite do motor de cadeias (R2/R3 limitam de verdade)
      const p = pending.shift()!
      if (foeLive[p.target].hp <= 0) continue
      const comboBefore = tally.combo
      let fired = false
      for (const ch of selfRelay) {
        // v7.31: elegibilidade UNIFORME (R1) — estado do golpe OU limiar de combo atingido
        // v7.33: OU estado causado por ninja do clã exigido pela chase (木叶/秘传/宇智波)
        const stateMatch = ch.triggers.includes(p.state)
        const comboMatch = comboEligible(ch, comboBefore)
        const clanMatch = !!ch.clanAny && (p.clans || []).includes(ch.clanAny)
        if (!stateMatch && !comboMatch && !clanMatch) continue
        // v7.30 【威慑】: dono com a Dissuasão ativa NÃO persegue
        if (selfLive[ch._owner].deterrenceOn) continue
        // orçamento dinâmico: 追打次数+1 (esquadrão) + auras próprias do dono
        const owner = selfUnits[ch._owner]
        const ownerLive = selfLive[ch._owner]
        const selfBonus = ownerLive.hp > 0 ? (owner.kit.aura.chaseBonusSelf || 0) : 0
        const effTimes = ch.times + selfBonus + mods.chaseBonus
        if (ch._used >= effTimes) continue
        ch._used++
        fired = true
        fireNinjaChase(ch, p.target)
        if (stateMatch) {
          fireThresholds(selfRelay, comboBefore, tally, foeUnits, foeLive, p.target, ccImmuneFoe)
          break // um estado → uma chase por vez
        }
        // v7.31 R10b: disparo por COMBO não consome o evento de estado —
        // o p retorna à fila e o relay de estado acontece no passo seguinte.
        // (v7.33: disparo por CLÃ idem — cai no mesmo ramo, evento permanece.)
        pending.unshift(p)
        fireThresholds(selfRelay, comboBefore, tally, foeUnits, foeLive, p.target, ccImmuneFoe)
        break
      }
      if (!fired) {
        // v7.26 REGRA DO JOGO: 击退 (REP) não perseguido → o alvo CAI e fica 倒地
        // (DER) e a cadeia continua — elo invisível (sem golpe, sem dano, sem combo).
        // v7.54 (31/12): hipótese “大浮空 também cai” TESTADA E REFUTADA pelo rodapé
        // real [14,35,2] (jogo: 3 golpes, FLA sem perseguidor encerra). Só REP cai.
        if (p.state === STATE_KB) {
          const drops = p.__drops || 0
          if (drops < 3) { pending.unshift({ target: p.target, state: STATE_KD, __drops: drops + 1, clans: p.clans }); continue }
        }
        fireThresholds(selfRelay, comboBefore, tally, foeUnits, foeLive, p.target, ccImmuneFoe)
      }
    }
    // v7.31 R10 — FASE COMBO-ONLY: chases de ninja por limiar de 连击 não precisam
    // de estado pendente; a cadeia continua enquanto o contador cruzar limiares
    // (ex.: 追打[20连击] do 我爱罗[五代风影] após uma normal de [10连击]).
    let cguard = 0
    while (cguard++ < 24) {
      if (!aliveIdxs(foeUnits, foeLive).length) break
      const ch = selfRelay.find(c => comboEligible(c, tally.combo))
      if (!ch) break
      ch._used++
      const target = frontMostIdx(foeUnits, foeLive)
      if (target < 0) break
      fireNinjaChase(ch, target)
      fireThresholds(selfRelay, tally.combo, tally, foeUnits, foeLive, target, ccImmuneFoe)
    }
    void foeTally
  }

  const execUnit = (
    selfUnits: SimUnit[], selfLive: LiveState[], selfRelay: RelChase[], selfChakraBox: { v: number },
    foeUnits: SimUnit[], foeLive: LiveState[], foeRelay: RelChase[],
    tally: Tally, foeTally: Tally, i: number,
    mysticBlocked: boolean, ccImmuneFoe: boolean,
    mods: RoundMods, foeMods: RoundMods, roundNo: number,
  ): void => {
    const u = selfUnits[i]
    const st = selfLive[i]
    if (u.hpMax <= 0 || st.hp <= 0) return
    if (blocksAction(st.cc)) return

    // ---- mística (agora INCLUSIVE buffs puros: 沸遁·怪力无双 etc.) ----
    const m = u.kit.mystic
    const payByHp = m.flags.includes('hpCost')
    const canPay = selfChakraBox.v >= m.chakra || (payByHp && st.hp > u.hpMax * HP_COST_PCT)
    if (!mysticBlocked && st.mysticCd <= 0 && !st.cc.has('40000203') && mysticHasEffect(m) && canPay) {
      if (selfChakraBox.v >= m.chakra) selfChakraBox.v -= m.chakra
      else st.hp -= u.hpMax * HP_COST_PCT
      st.mysticCd = m.cooldown
      if (selfUnits === ours.units) mysticsCast++
      else foeMods.enemyMysticSeen = true // 九面兽: alimenta o bônus condicional do lado oposto (sticky)
      // v7.30 【决裂】 (auto-derivada do detail_v2 do 兜[疾风传]): no 1º místico do dono,
      // a 【威慑】 desativa e ele ganha extras de normal = rodada atual (nesta rodada).
      if (st.deterrenceOn && u.kit.deterrenceBreak) {
        st.deterrenceOn = false
        st.breakNormals = Math.max(1, roundNo)
      }
      if (m.flags.includes('refresh') && !st.refreshUsed) {
        st.refreshUsed = true
        selfLive.forEach(ls => { ls.mysticCd = 0 })
      }
      if (m.flags.includes('immune')) {
        const team = m.immuneScope === 'team'
        selfLive.forEach((ls, k) => {
          if (team || k === i) ls.immune = 1
        })
      }
      if (m.growth > 0) {
        const teamWide = m.targets >= 999 || m.heal > 0
        if (teamWide) selfLive.forEach(ls => { if (ls.hp > 0) ls.growth += m.growth })
        else st.growth += m.growth
      }
      // ---- AMPLIFICADORES (v3): entram em vigor IMEDIATAMENTE ----
      if (m.chaseBonusTeam) mods.chaseBonus += m.chaseBonusTeam
      if (m.comboRateTeam) mods.comboRate += m.comboRateTeam
      if (m.normalBonusTeam) mods.normalBonus += m.normalBonusTeam
      if (m.heal > 0) {
        const healVal = (m.heal / 100) * u.nin
        const wounded = selfLive.map((ls, k) => ({ ls, k }))
          .filter(x => selfUnits[x.k].hpMax > 0 && x.ls.hp > 0)
          .sort((a, b) => (a.ls.hp / selfUnits[a.k].hpMax) - (b.ls.hp / selfUnits[b.k].hpMax))
        const n = m.targets >= 999 ? wounded.length : 1
        // v7.16: cura REAL aplicada entra no tally do lado que curou
        let healed = 0
        wounded.slice(0, n).forEach(x => {
          const before = x.ls.hp
          x.ls.hp = Math.min(selfUnits[x.k].hpMax, x.ls.hp + healVal)
          healed += x.ls.hp - before
        })
        tally.heal += healed
      }
      if (m.dmg > 0) {
        const pow = (m.ninjutsuBased ? u.nin : u.atk) * (1 + st.growth / 100) *
          (m.ninjutsuBased ? (1 + (auraNin(selfUnits, selfLive) - (mods.enemyDeterrence || 0)) / 100) : 1)
        const victims = aliveIdxs(foeUnits, foeLive).slice(0, Math.max(1, Math.min(m.targets, 4)))
        tally.combo += Math.max(1, m.comboGain || 1) // v7.31: 连击 da mística (ex.: 八卦一百二十八掌 = 16 hits)
        for (const v of victims) {
          const defPow = m.ninjutsuBased ? foeUnits[v].res : foeUnits[v].def
          applyDamage(foeLive[v], (m.dmg / 100) * pow * mit(defPow), tally, 'mystic')
          // v7.30: 威慑 ativa no alvo = imune a estados ruins (CC e DoT)
          if (!foeLive[v].deterrenceOn) {
            for (const id of m.cc) {
              if (!ccImmuneFoe && foeLive[v].immune <= 0) foeLive[v].cc.set(id, Math.max(foeLive[v].cc.get(id) || 0, 1))
            }
            if (m.dot > 0) foeLive[v].dots.push({ pct: m.dot, rounds: 2 })
          }
          const pend = m.moveStates.map(s => ({ target: v, state: s, clans: u.clans || [] }))
          resolveChases(selfUnits, selfLive, selfRelay, foeUnits, foeLive, pend, tally, ccImmuneFoe, mods, foeTally)
        }
      }
    }
    if (st.hp <= 0) return

    // v7.30 【威慑】 ativa: o dono NÃO faz 普攻 (nem 追打 — já barrado no relay)
    if (st.deterrenceOn) return

    // ---- normal (1 + extras + bônus de 连击率 fracionário + extras da 决裂) ----
    const normals = 1 + u.kit.extraNormals + mods.normalBonus + st.breakNormals
    st.breakNormals = 0
    for (let n = 0; n < normals; n++) {
      if (st.cc.get('40000201')) break // 目盲: normal erra
      if (st.cc.get('40000206')) { // 混乱: ataca aliado
        const ally = aliveIdxs(selfUnits, selfLive).find(k => k !== i)
        if (ally !== undefined) {
          applyDamage(selfLive[ally], (u.kit.normal.dmg / 100) * u.atk * mit(selfUnits[ally].def), foeTally)
          foeTally.combo += Math.max(1, u.kit.normal.comboGain || 1) // v7.31: combo conta mesmo confuso
          const pend = u.kit.normal.moveStates.map(s => ({ target: ally, state: s, clans: u.clans || [] }))
          resolveChases(selfUnits, selfLive, selfRelay, selfUnits, selfLive, pend, foeTally, false, mods, foeTally)
        }
        break
      }
      const v = frontMostIdx(foeUnits, foeLive)
      if (v < 0) return
      applyDamage(foeLive[v], (u.kit.normal.dmg / 100) * u.atk * (1 + st.growth / 100) * mit(foeUnits[v].def), tally, 'normal')
      tally.combo += Math.max(1, u.kit.normal.comboGain || 1) // v7.31: 连击 da normal (ex.: 天天[10连击])
      const pend = u.kit.normal.moveStates.map(s => ({ target: v, state: s, clans: u.clans || [] }))
      resolveChases(selfUnits, selfLive, selfRelay, foeUnits, foeLive, pend, tally, ccImmuneFoe, mods, foeTally)
    }
    // 连击率 → janela extra de normal (expectativa determinística fracionária)
    // v7.30: 威慑 inimiga viva derruba a 连击率 do campo (mods.enemyDeterrence)
    const rate = (u.kit.aura.comboRate + mods.comboRate - (mods.enemyDeterrence || 0)) / 100
    if (rate > 0 && st.hp > 0 && !st.cc.get('40000201') && !st.cc.get('40000206')) {
      st.comboFrac += rate
      while (st.comboFrac >= 1) {
        st.comboFrac -= 1
        const v = frontMostIdx(foeUnits, foeLive)
        if (v < 0) break
        applyDamage(foeLive[v], (u.kit.normal.dmg / 100) * u.atk * (1 + st.growth / 100) * mit(foeUnits[v].def), tally, 'normal')
        tally.combo += Math.max(1, u.kit.normal.comboGain || 1) // v7.31: janela extra também injeta 连击
        const pend = u.kit.normal.moveStates.map(s => ({ target: v, state: s, clans: u.clans || [] }))
        resolveChases(selfUnits, selfLive, selfRelay, foeUnits, foeLive, pend, tally, ccImmuneFoe, mods, foeTally)
      }
    }
  }

  let round = 0
  const enemyMaxHp = enemy.units.reduce((a, u) => a + (u.hpMax > 0 ? u.hpMax : 0), 0) || 1
  const ourMaxHp = ours.units.reduce((a, u) => a + u.hpMax, 0) || 1

  while (round < enemy.maxRounds) {
    round++
    // ---- início de rodada: chakra (base + passivas do Main), resets ----
    const leaderUs = ours.units.find(u => u.isLeader && u.hpMax > 0)
    const leaderFoe = enemy.units.find(u => u.isLeader && u.hpMax > 0)
    const ourChakra = { v: Math.min(CHAKRA_CAP, CHAKRA_START + round * CHAKRA_REGEN + (leaderUs?.kit.leaderPassive?.chakraPerRound || 0) * 1) }
    const enemyChakra = { v: Math.min(CHAKRA_CAP, CHAKRA_START + round * CHAKRA_REGEN + (leaderFoe?.kit.leaderPassive?.chakraPerRound || 0) * 1) }
    ourChases.forEach(c => { c._used = 0 })
    enemyChases.forEach(c => { c._used = 0 })
    // v7.26: o contador de combo do jogo ACUMULA NA RODADA e zera na próxima —
    // o "pico 60" antigo acumulava a batalha inteira (conceito sem correspondência).
    ourTally.comboPeak = Math.max(ourTally.comboPeak, ourTally.combo)
    enemyTally.comboPeak = Math.max(enemyTally.comboPeak, enemyTally.combo)
    ourTally.combo = 0
    enemyTally.combo = 0
    ourLive.forEach(ls => { ls.campReleased = 0 })
    enemyLive.forEach(ls => { ls.campReleased = 0 })
    const dmgBefore = ourTally.dmg

    // mods de rodada: auras + condicional 九面兽 (sticky desde a 1ª 奥义 inimiga)
    ourMods.chaseBonus = auraChase(ours.units, ourLive) + (ourMods.enemyMysticSeen ? condChase(ours.units, ourLive) : 0)
    enemyMods.chaseBonus = auraChase(enemy.units, enemyLive) + (enemyMods.enemyMysticSeen ? condChase(enemy.units, enemyLive) : 0)
    ourMods.comboRate = auraCombo(ours.units, ourLive)
    enemyMods.comboRate = auraCombo(enemy.units, enemyLive)
    ourMods.normalBonus = 0
    enemyMods.normalBonus = 0
    // v7.30 【威慑】: enquanto o dono inimigo está vivo com a Dissuasão ativa, o lado
    // oposto perde 连击率 e 忍术 (field debuff — automático, sem entrada manual)
    const deterDebuff = (units: SimUnit[], live: LiveState[]) =>
      units.reduce((a, u, k) => (live[k].hp > 0 && live[k].deterrenceOn && u.kit.deterrence)
        ? Math.max(a, u.kit.deterrence.comboRateDown) : a, 0)
    ourMods.enemyDeterrence = deterDebuff(enemy.units, enemyLive)
    enemyMods.enemyDeterrence = deterDebuff(ours.units, ourLive)

    // 治愈之舞 (Main Vento): rodada 3 — cura em área + limpa CC
    for (const [side, live, units] of [[ours, ourLive, ours.units], [enemy, enemyLive, enemy.units]] as [SimSide, LiveState[], SimUnit[]][]) {
      if (round !== 3) continue
      const lp = units.find(u => u.isLeader)?.kit.leaderPassive
      if (!lp || !lp.round3HealPct) continue
      const ln = units.find(u => u.isLeader)!.nin
      live.forEach((ls, k) => {
        if (ls.hp <= 0 || units[k].hpMax <= 0) return
        ls.hp = Math.min(units[k].hpMax, ls.hp + (lp.round3HealPct / 100) * ln)
        if (lp.round3Cleanse) ls.cc.clear()
      })
    }

    const actUs = () => {
      for (const i of actionOrder(ours.units)) {
        execUnit(ours.units, ourLive, ourChases, ourChakra, enemy.units, enemyLive, enemyChases,
          ourTally, enemyTally, i, enemyRhythm > 0 && round % enemyRhythm === 0, enemy.ccImmune,
          ourMods, enemyMods, round)
        applyLethalChecks(enemy.units, enemyLive)
        checkDeaths(enemy.units, enemyLive)
      }
    }
    const actEnemy = () => {
      for (const i of actionOrder(enemy.units)) {
        execUnit(enemy.units, enemyLive, enemyChases, enemyChakra, ours.units, ourLive, ourChases,
          enemyTally, ourTally, i, ourRhythm > 0 && round % ourRhythm === 0, false,
          enemyMods, ourMods, round)
        applyLethalChecks(ours.units, ourLive)
        checkDeaths(ours.units, ourLive)
      }
    }
    if (!enemy.weFirst) { actUs(); actEnemy() } else { actEnemy(); actUs() }

    // tally do amplificador: valor da rodada DEPOIS das ações (místicas de buff entram no meio)
    if (ourMods.chaseBonus > 0) ourTally.chaseBonusRounds++
    if (enemyMods.chaseBonus > 0) enemyTally.chaseBonusRounds++

    // fim de rodada: DoT, durações, cooldowns
    // DoT = % do HP MÁXIMO da vítima (jogo real) — o dano é atribuído ao TALLY
    // do lado que APLICOU (nossos venenos/ignições no chefe = nosso dano).
    for (const [side, live, units] of [[0, ourLive, ours.units], [1, enemyLive, enemy.units]] as [0 | 1, LiveState[], SimUnit[]][]) {
      const dotTally = side === 0 ? enemyTally : ourTally // dots em NOSSO lado foram causados pelo inimigo e vice-versa
      live.forEach((st, k) => {
        if (st.hp <= 0 || units[k].hpMax <= 0) return
        if (st.dots.length) {
          const dotDmg = st.dots.reduce((a, d) => a + (d.pct / 100) * units[k].hpMax, 0)
          st.hp -= dotDmg
          dotTally.dmg += dotDmg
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
    // v8.5 — VERDADE-JOGO da tela 赏金试炼 (print 01/01/2027): no 无限/炼狱 o
    // 福禄丸 VOLTA a cada derrota (“福禄丸会不断刷新，共10回合”). O respawn agora
    // vale para TODO modo com respawnPacks — incluindo 'damage' (o Gato).
    if (enemyDead && packsLeft > 0) {
      packsLeft--
      hordeKills += packSize
      for (let i = 0; i < enemyLive.length; i++) enemyLive[i] = newLive(enemy.units[i], enemy.aura)
    }
    else if (enemy.mode === 'damage') { if (round >= enemy.maxRounds) break }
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
    dmgTypes: ourTally.dmgTypes,
    refHp: enemy.refHp || enemyMaxHp,
    comboPeak: ourTally.comboPeak,
    chainHits: ourTally.chainHits,
    petTriggers: ourTally.petTriggers,
    campReleases: ourTally.campReleases,
    chaseBonusRounds: ourTally.chaseBonusRounds,
    ourCcRounds,
    enemyCcRounds,
    mysticsCast,
    healDone: ourTally.heal,
    killsTotal: hordeKills + enemyLive.filter((st, k) => st.hp <= 0 && enemy.units[k].hpMax > 0).length,
  }
}
