// ============================================================
// SISTEMA DOMINUS — Módulo A: Chase Engine de Permutações v7 (MEGA QUEBRA-CABEÇA)
// BUSCA EXAUSTIVA COM PODA HONESTA — 4 estágios:
//   Estágio 1 — TODAS as triplas do pool × 5 mains: teto de cadeia
//     (autômato com índice por estado) + poder raridade×qualidade×meta
//     + carry + especialistas → poda que NUNCA exclui um arquétipo
//     (amplificadores / suportes / relés de cadeia entram sempre).
//   Estágio 2 — varredura COMPLETA dos talentos do Main em cada
//     sobrevivente (buildChains real por talento).
//   Estágio 3 — SIMULAÇÃO DE BATALHA DETERMINÍSTICA de TODOS os
//     sobreviventes (não só um top-140: o simulador roda a ~9.000
//     batalhas/s, o que permite cobertura TOTAL). Arena/Conta Nova:
//     iniciativa testada nos DOIS sentidos e média.
//   Estágio 4 — FINALISTAS: permutações de posição (6 fileiras ×
//     célula do Main), TODAS as invocações e pares de passivas
//     escolhidos POR SIMULAÇÃO, não por heurística.
//   PRINCÍPIO: zero viés de aquisição, zero opinião. Nota final
//   dominada pela simulação (máx 136/250) + poder (raridade×
//   qualidade×meta) + cadeia + CC + utilidade. Mesmo input,
//   mesmo ranking, SEMPRE.
// v7: pool expandido (88 ninjas avaliados), SIM_CAP 30.000 (dezenas de
//   milhares de batalhas por busca), progresso ao vivo (worker não bloqueia
//   a UI), talentos do Main EXPOSTOS na composição e veredito de Main
//   inicial (conta nova, talento slot 1).
// ============================================================
import {
  NINJA_BY_ID, NINJAS, LEADERS, PETS, buildChains, teamMetrics,
  Team, TeamMetrics, Chain, LeaderCfg, DEFAULT_LEADER_CFG, Scenario, MOVE_SET, Leader, Ninja,
  SCENARIOS, BASE_CHAR_BY_ID, Pet,
} from './nol'
import { ninjaPower, leaderPower, TeamPower } from './power'
import { SimReport, simulateBattle } from './sim'
import {
  buildOurs, buildMirror, buildBoss, buildWave, buildAttrition, buildMoneyCat,
  buildWolfPack, buildPhantomWaves, buildKyuubi, buildGuildBoss, scenarioScore, setFarmInfinite, farmInfiniteActive,
} from './scenarios'
import { parseLeaderKit, UnitKit } from './kit'
import { kitOfNinjaCache } from './kitcache'

// ---------------- Modelo de posições (Grid OFICIAL 1-9) ----------------
// Regra oficial (guia CN de 布阵 + simulador da comunidade):
//   células 1,2,3 = FRENTE (agem primeiro) · 4,5,6 = MEIO · 7,8,9 = FUNDO
//   O NÚMERO da célula é o slot de ação ("mov1, mov2...") dentro da rodada.
//   Guia: "2号位…适合站肉类" → tanque na célula 2 (centro da frente);
//   abridor com 打断 na célula 1 (corta a 奥义 inimiga primeiro).
export type RowRole = 'FRENTE' | 'MEIO' | 'FUNDO'

export const ROW_CELLS: Record<RowRole, number[]> = {
  FRENTE: [1, 2, 3],
  MEIO: [4, 5, 6],
  FUNDO: [7, 8, 9],
}

export const ROW_DESC: Record<RowRole, string> = {
  FRENTE: 'Células 1-2-3: agem PRIMEIRO (mov1-3). Tanque no Nº2 (guia oficial), abridor de Interrupção no Nº1',
  MEIO: 'Células 4-5-6: segunda onda de ação. Main padrão no Nº5 (centro)',
  FUNDO: 'Células 7-8-9: agem por último. Curandeiro no Nº9 (cura após o dano), apoio/buffer no Nº7',
}

const tankIndex = (s: { life: number; defense: number }) => s.life + s.defense * 1.4
const rangedIndex = (s: { ninjutsu: number; resistance: number }) => s.ninjutsu + s.resistance

export interface MemberFit { cell: number; mov: number; role: RowRole; id: string; fitNote: string }

export interface FormationPlan {
  plan: MemberFit[]                       // 3 membros: célula oficial + mov
  leaderCell: number
  leaderMov: number
  leaderNote: string
  order: { name: string; cell: number; mov: number }[]  // ordem de ação completa (mov1→mov4)
  quality: number
}

/**
 * Distribui Main + 3 membros nas células OFICIAIS 1-9 e deriva a ordem
 * de ação (mov1-mov4). Regras da comunidade/guia oficial:
 *   · tanque → célula 2 (centro da frente)
 *   · abridor com 打断 → célula 1 (age primeiro e corta a 奥义 inimiga)
 *   · apoio/cura → fundo (cura no Nº9: age depois do dano)
 *   · Main no centro (Nº5), exceto se ele for o único abridor → Nº1
 */
export function solveFormation(leader: Leader, memberIds: string[]): FormationPlan {
  const ninjas = memberIds.map(id => NINJA_BY_ID[id]).filter(Boolean)
  const empty: FormationPlan = { plan: [], leaderCell: 5, leaderMov: 2, leaderNote: '', order: [], quality: 0 }
  if (ninjas.length < 3) return empty

  const kits = new Map(ninjas.map(n => [n.id, kitOfNinjaCache(n)]))
  const isSupport = (n: (typeof ninjas)[number]) => {
    const k = kits.get(n.id)!
    return k.hasCleanse || k.hasRefresh || k.mystic.heal > 0 || k.aura.comboRate > 0 || k.aura.normalBonus > 0
  }
  const hasInterrupt = (n: (typeof ninjas)[number]) => kits.get(n.id)!.hasInterrupt
  // Main: 打断 pode vir de QUALQUER talento de mística desbloqueável
  const leaderInterrupt = leader.mystics.some(m => /打断|中断|封穴/.test(m.des || ''))

  // papel por fileira: frente = tanque (não-apoio), fundo = apoio/alcance, meio = restante
  const sorted = [...ninjas]
  const tank = [...sorted].filter(n => !isSupport(n)).sort((a, b) => tankIndex(b.stats) - tankIndex(a.stats))[0]
    || [...sorted].sort((a, b) => tankIndex(b.stats) - tankIndex(a.stats))[0]
  const supporters = sorted.filter(n => isSupport(n))
  const back = supporters.length
    ? supporters.sort((a, b) => rangedIndex(b.stats) - rangedIndex(a.stats))[0]
    : [...sorted].filter(n => n.id !== tank.id).sort((a, b) => rangedIndex(b.stats) - rangedIndex(a.stats))[0]
  const mid = sorted.find(n => n.id !== tank.id && n.id !== back.id)
  if (!mid) return empty

  // células (com oficinas de troca Main↔frente quando o Main é o único abridor)
  const memberInterrupt = hasInterrupt(tank) || hasInterrupt(mid) || hasInterrupt(back)
  let leaderCell = 5
  if (leaderInterrupt && !memberInterrupt) leaderCell = 1 // Main corta a 奥义 inimiga primeiro

  const entries: { n: (typeof ninjas)[number]; role: RowRole }[] = [
    { n: tank, role: 'FRENTE' }, { n: mid, role: 'MEIO' }, { n: back, role: 'FUNDO' },
  ]
  const used = new Set<number>([leaderCell])
  const pick = (role: RowRole, prefer: number[]): number => {
    for (const c of prefer) if (!used.has(c)) { used.add(c); return c }
    return 0
  }
  const plan: { n: (typeof ninjas)[number]; role: RowRole; cell: number; note: string }[] = []
  for (const e of entries) {
    let cell: number
    let note: string
    if (e.role === 'FRENTE') {
      // Main ficou na célula 1 → tanque vai para o 2 (guia); senão abridor 1 / tanque 2
      if (leaderCell === 1) { cell = pick('FRENTE', [2, 3]); note = 'Tanque da frente (Nº2 do guia oficial)' }
      else if (hasInterrupt(e.n)) { cell = pick('FRENTE', [1, 2]); note = 'Abridor: Interrupção na célula 1 (mov1)' }
      else { cell = pick('FRENTE', [2, 1, 3]); note = `Tanque da equipe (vida+def ${Math.round(tankIndex(e.n.stats))})` }
    } else if (e.role === 'MEIO') {
      cell = pick('MEIO', [4, 6]) // age antes do Main (Nº5): buffs/abertura primeiro
      note = 'Segunda onda: prepara e pressiona antes do Main'
    } else {
      cell = pick('FUNDO', isSupport(e.n) ? [9, 7] : [7, 8, 9])
      note = isSupport(e.n) ? 'Apoio no fundo (Nº9: cura após o dano)' : `Longo alcance (nin+res ${Math.round(rangedIndex(e.n.stats))})`
    }
    plan.push({ n: e.n, role: e.role, cell, note })
  }
  if (plan.some(p => !p.cell)) return empty

  // ordem de ação = número da célula (1 age primeiro)
  const all = [
    { name: leader.namePt, cell: leaderCell },
    ...plan.map(p => ({ name: p.n.namePt, cell: p.cell })),
  ].sort((a, b) => a.cell - b.cell)
  const movOf = (cell: number) => all.findIndex(a => a.cell === cell) + 1
  const leaderNote = leaderCell === 1
    ? 'Main abridor: Interrupção na célula 1 (mov1 do esquadrão)'
    : 'Main no centro (Nº5) — pela regra oficial 1-3 frente · 4-6 meio · 7-9 fundo'

  return {
    plan: plan.map(p => ({ cell: p.cell, mov: movOf(p.cell), role: p.role, id: p.n.id, fitNote: p.note })),
    leaderCell,
    leaderMov: movOf(leaderCell),
    leaderNote,
    order: all.map(a => ({ name: a.name, cell: a.cell, mov: all.findIndex(x => x.cell === a.cell) + 1 })),
    quality: 0.75,
  }
}

// ---------------- Conta + escada de talento ----------------
export interface DominusAccount {
  mainLevel: number
  unlocked: { mystic: boolean[]; normal: boolean[]; chase: boolean[] }
  petId: string
  petVariant: number
  /** Modo das masmorras de farm — 100% MANUAL: true = MODO INFINITO (10 turnos,
   *  o chefe volta) · false/ausente = NÍVEIS (5 turnos; derrotou, acabou).
   *  Sem automático por nível — o botão é o comando (pedido do jogador). */
  farmInfinite?: boolean
  /** v7.17 — Invocações MARCADAS pela conta: têm PRIORIDADE no AUTO (o engine
   *  testa todas as marcadas × variantes). Vazio/ausente = AUTO usa o BANCO
   *  oficial (12 × variantes — mecânica de batalha completa, fonte combo.js). */
  ownedPets?: string[]
}

// v7.54 (31/12) — CORRIGIDO pelo print do dono (主角天赋 nv5, conta nova):
//   a 2ª opção de CADA categoria (奥义/普攻/追打) já está LIBERADA no nv5; a 3ª
//   travada; passivas (2 fileiras) TODAS travadas no nv5; 通灵兽 selada (封).
//   Ladder antigo (normal 20/45 · chase 15/40 · mystic 25/50) estava ERRADO —
//   subestimava o espaço de talentos pré-20. 99 = nível desconhecido → NÃO
//   recomendar até o print do dono mostrar o nível exato (protocolo v754).
export const TALENT_LADDER = {
  normal: [1, 5, 99],
  chase: [1, 5, 99],
  mystic: [1, 5, 99],
} as const

export function unlockedAtLevel(level: number): DominusAccount['unlocked'] {
  return {
    normal: TALENT_LADDER.normal.map(lv => level >= lv),
    chase: TALENT_LADDER.chase.map(lv => level >= lv),
    mystic: TALENT_LADDER.mystic.map(lv => level >= lv),
  }
}

export const DEFAULT_ACCOUNT: DominusAccount = {
  mainLevel: 30,
  unlocked: unlockedAtLevel(30),
  petId: 'auto',
  petVariant: -1,
}

// ---------------- Resultado ----------------
export interface ScoreBreakdown {
  sim: number; power: number; combo: number; cc: number; utility: number
  position: number; chakra: number; pet: number
}

export interface DominusResult {
  leaderId: string
  memberIds: string[]
  cfg: LeaderCfg
  chains: Chain[]
  metrics: TeamMetrics
  score: number
  breakdown: ScoreBreakdown
  powerAvg: number
  powerNorm: number
  carries: string[]
  plan: MemberFit[]
  leaderCell: number
  leaderMov: number
  order: { name: string; cell: number; mov: number }[]
  positionQuality: number
  reasons: string[]
  bestChain: Chain | null
  chainCount: number
  petName: string | null
  petVariantIdx: number | null
  petBonus: number
  petChainGain: number
  sim: SimReport | null
  simScore: number
  /** v7.30: PISO da melhor cadeia (nenhum 一定概率 dispara) — o TETO é metrics.maxChain (= preview do jogo). */
  chainMin?: number
}

// ---------------- Progresso ao vivo + yields (UI fluida sem worker) ----------------
export interface EngineProgress {
  stage: number        // 1 trios · 2 talentos · 3 simulação · 4 finalistas
  label: string        // texto curto PT-BR do que está rodando
  pct: number          // 0-100 global
  triosTested: number
  simsRun: number
  ms: number
}
export type ProgressCb = (p: EngineProgress) => void | Promise<void>

/** Yield ao event loop via MessageChannel (~0.1ms, permite paint entre chunks). */
function yieldToUi(): Promise<void> {
  return new Promise(res => {
    if (typeof MessageChannel === 'undefined') { setTimeout(res, 0); return }
    const ch = new MessageChannel()
    ch.port1.onmessage = () => { ch.port1.close(); res() }
    ch.port2.postMessage(null)
  })
}

/**
 * Ticker async: reporta progresso (throttle ~90ms) e devolve o controle ao
 * event loop — a UI pinta entre os chunks e a barra anda de verdade.
 * Sem callback (testes/CLI), executa 100% síncrono e determinístico.
 */
function makeTicker(cb?: ProgressCb): (stage: number, label: string, pct: number) => Promise<void> {
  let last = 0
  return async (stage, label, pct) => {
    if (!cb) return
    const now = Date.now()
    if (now - last < 90 && pct < 100) return
    last = now
    cb({ stage, label, pct, triosTested: RUN_STATS.triosTested, simsRun: RUN_STATS.simsRun, ms: Date.now() - t0_GLOBAL })
    await yieldToUi()
  }
}
let t0_GLOBAL = 0

// ---------------- Estatísticas da última busca (transparência UI) ----------------
export const RUN_STATS = {
  poolReceived: 0,   // ninjas recebidos
  poolKept: 0,       // ninjas após poda honesta (poder + todos os arquétipos)
  triosTested: 0,    // triplas × mains avaliadas no Estágio 1
  survivors: 0,      // trios que passaram a poda (Entrada do Estágio 2)
  configsSwept: 0,   // varreduras de talento (Estágio 2)
  simsRun: 0,        // batalhas simuladas (Estágios 3+4)
  msElapsed: 0,      // duração total
}

// ---------------- Pesos por cenário (nova geração) ----------------
// minChain = cadeia mínima p/ sobreviver à poda em cenários de cadeia;
// carries T1 e times de elite sempre passam (burst/individualidade).
const DOM_W: Record<string, { power: number; combo: number; cc: number; util: number; minChain: number }> = {
  arena:    { power: 1.00, combo: 0.85, cc: 1.40, util: 0.80, minChain: 4 },
  exam:     { power: 1.00, combo: 1.30, cc: 0.60, util: 0.55, minChain: 5 },
  farm:     { power: 0.85, combo: 0.80, cc: 0.55, util: 1.60, minChain: 3 },
  survival: { power: 0.85, combo: 0.65, cc: 1.10, util: 1.90, minChain: 3 },
  beginner: { power: 1.00, combo: 0.90, cc: 0.80, util: 1.00, minChain: 3 },
  // Gato: corrida de dano contra boneco imune a CC — raridade pesa MENOS que
  // volume de cadeia (o guia oficial chama 汉 de "必备" aqui; poder dele é só "S")
  fukuru:   { power: 0.55, combo: 1.60, cc: 0.30, util: 0.70, minChain: 5 },
  // Masmorras de farm: Lobo (comida) e Ninjas/Phantom (fragmentos) — o modelo
  // real é NÍVEIS → MODO INFINITO (10 turnos) → ranking semanal paga cupons
  abWolves: { power: 0.85, combo: 1.10, cc: 0.50, util: 1.30, minChain: 4 },
  phantom:  { power: 0.90, combo: 1.00, cc: 0.90, util: 1.10, minChain: 4 },
  // Chefe da Guilda: HP compartilhado da org — dano acumulado + sobrevivência
  guildboss: { power: 0.95, combo: 1.00, cc: 0.35, util: 1.00, minChain: 4 },
  // Nove-Caudas: a AURA da fase manda — F1 chase-stack, F2 normal-stack, F3 mística
  kyuubi1:  { power: 0.55, combo: 1.60, cc: 0.30, util: 0.60, minChain: 5 },
  kyuubi2:  { power: 0.85, combo: 0.90, cc: 0.40, util: 0.80, minChain: 3 },
  kyuubi3:  { power: 0.90, combo: 0.80, cc: 0.30, util: 0.70, minChain: 4 },
}

const weightsFor = (sc: Scenario) => DOM_W[sc.id] || DOM_W.arena

function makeBreak(
  w: ReturnType<typeof weightsFor>, tp: TeamPower, m: TeamMetrics,
  chainCount: number, positionQuality: number, sim0: number,
): ScoreBreakdown {
  const comboN = Math.min(m.maxChain, 12) / 12
  const ccN = Math.min(m.controlCount, 6) / 6
  const aoeN = Math.min(m.aoeCount, 4) / 4
  const sustainN = Math.min(m.healCount + m.dotCount * 0.5, 4) / 4
  const utilN = Math.min(1, 0.45 * aoeN + 0.55 * sustainN)
  const varN = Math.min(chainCount, 10) / 10
  return {
    // A SIMULAÇÃO REGE (até 136/250): batalha determinística real
    sim: Math.round(Math.min(200, sim0) * 0.68),
    power: Math.round(60 * w.power * tp.norm),
    combo: Math.round(30 * w.combo * (0.85 * Math.pow(comboN, 0.75) + 0.15 * varN)),
    cc: Math.round(20 * w.cc * ccN),
    utility: Math.round(14 * w.util * utilN),
    position: Math.round(8 * positionQuality),
    chakra: -Math.round(6 * Math.min(1, m.chakraTotal / 120)),
    pet: 0, // preenchido pelos finalistas (valor real já está dentro da sim)
  }
}
const sumBreak = (b: ScoreBreakdown) =>
  b.sim + b.power + b.combo + b.cc + b.utility + b.position + b.chakra + b.pet

// ---------------- Estágio 3: SIMULAÇÃO (a verdade final) ----------------
// O simulador roda ~9.000 batalhas/s (benchmark M10). v7.16: com a invocação
// não confirmada fora da batalha (VERDADE-REAL), o orçamento de sim que as
// 12 pets consumiam foi REINVESTIDO na busca — mais trios sobrevivem, mais
// finalistas recebem refinamento de posição/passiva (teste ainda mais
// possibilidades, pedido permanente do jogador).
const SIM_CAP = 30000           // teto p/ dispositivos fracos (worker não bloqueia a UI)
const FINALIST_CAP = 180        // quem recebe permutação de posição + invocação + passivas
const SURVIVOR_CAP = 1800       // por Main, entrada do Estágio 2

function avgStatsOf(pool: Ninja[]): { life: number; attack: number; defense: number; ninjutsu: number; resistance: number } {
  if (!pool.length) return { life: 80, attack: 80, defense: 80, ninjutsu: 80, resistance: 80 }
  const acc = { life: 0, attack: 0, defense: 0, ninjutsu: 0, resistance: 0 }
  for (const n of pool) {
    acc.life += n.stats.life; acc.attack += n.stats.attack; acc.defense += n.stats.defense
    acc.ninjutsu += n.stats.ninjutsu; acc.resistance += n.stats.resistance
  }
  const k = pool.length
  return {
    life: acc.life / k, attack: acc.attack / k, defense: acc.defense / k,
    ninjutsu: acc.ninjutsu / k, resistance: acc.resistance / k,
  }
}

export function simLine(sc: string, r: SimReport): string {
  const inf = farmInfiniteActive()
  // v7.16 VERDADE-REAL: toda frase mede SAÍDA NOSSA (dano/abates/CC/cura/combos
  // aplicados na régua de referência) — zero "% de vida" ou margem, que dependem
  // do dano do inimigo (dado que não possuímos).
  if (sc === 'abWolves')
    return `⚔️ SIM: ${6 - r.enemyAlive}/6 lobos abatidos${inf ? ' · a matilha não acaba — 10 turnos de volume' : ' · nível limpo no teto de 5 turnos'} · pico ${r.comboPeak} combos · ${r.mysticsCast} místicos lançados`
  if (sc === 'guildboss')
    return `⚔️ SIM: ${Math.round(100 * r.dmgTotal / Math.max(1, r.refHp ?? 1))}% da referência semanal do chefe em ${r.rounds} rodadas · ${r.chainHits} golpes de cadeia · ${Math.round(r.healDone)} de cura aplicada`
  if (sc === 'phantom')
    return `⚔️ SIM: onda elite ${r.enemyAlive === 0 ? `limpa em ${r.ttk} turno(s)${inf ? ' · a próxima entra na hora (10 turnos de score)' : ' · teto de 5 turnos'}` : `${r.enemyAlive} de pé`} · pico ${r.comboPeak} combos · ${r.chainHits} golpes de cadeia`
  if (sc === 'kyuubi1' || sc === 'kyuubi2' || sc === 'kyuubi3') {
    const t = r.dmgTypes
    const tot = Math.max(1, t.chase + t.normal + t.mystic)
    const part = (x: number) => Math.round((x / tot) * 100)
    const nota = sc === 'kyuubi1' ? 'chases (aura ×6)' : sc === 'kyuubi2' ? 'ataques normais (aura ×2)' : 'jutsus místicos (aura ×11)'
    const acc = Math.round((100 * r.dmgTotal) / Math.max(1, r.refHp))
    return `⚔️ SIM: dano acumulado ${acc}% da referência da fase em ${r.rounds} rodadas · ${part(sc === 'kyuubi1' ? t.chase : sc === 'kyuubi2' ? t.normal : t.mystic)}% veio de ${nota}`
  }
  if (sc === 'fukuru')
    return inf
      ? `⚔️ SIM: ${(r.dmgTotal / Math.max(1, r.refHp)).toFixed(1)} barras de HP do Gato (${r.killsTotal} abate${r.killsTotal === 1 ? '' : 's'}) em ${r.rounds}/10 turnos · ${r.petTriggers} gatilhos de invocação · pico ${r.comboPeak} combos${r.campReleases > 0 ? ` · campo ×${r.campReleases}` : ''}${r.chaseBonusRounds > 0 ? ` · chase+1 em ${r.chaseBonusRounds} rodadas` : ''}`
      : r.enemyAlive === 0
        ? `⚔️ SIM: gato do nível derrotado em ${r.ttk}/5 turnos · pico ${r.comboPeak} combos · ${r.mysticsCast} místicos lançados`
        : `⚔️ SIM: ${Math.round(r.enemyHpLostPct)}% de dano no gato do nível após os 5 turnos`
  if (sc === 'exam')
    return r.enemyAlive > 0
      ? `⚔️ SIM: chefe a ${Math.round(100 - r.enemyHpLostPct)}% de vida após ${r.rounds} rodadas`
      : `⚔️ SIM: chefe morto em ${r.ttk} rodadas · ${r.chainHits} golpes de cadeia · ${Math.round(r.healDone)} de cura aplicada`
  if (sc === 'farm')
    return `⚔️ SIM: onda limpa em ${r.ttk} rodadas · ${r.enemyAlive === 0 ? 'varredura total' : `${r.enemyAlive} inimigos de pé`}`
  if (sc === 'survival')
    return `⚔️ SIM: ${Math.round(r.healDone)} de cura aplicada em ${r.rounds} rodadas · CC aplicado em ${r.enemyCcRounds} rodada(s) · ${r.ourAlive}/4 de pé`
  return r.enemyAlive === 0
    ? `⚔️ SIM: vitória em ${r.ttk} rodadas · pico ${r.comboPeak} combos · ${r.mysticsCast} místicos lançados`
    : `⚔️ SIM: espelho não caiu em ${r.rounds} rodadas · pico ${r.comboPeak} combos · ${r.enemyCcRounds} rodada(s) de CC aplicado`
}

/** Roda a batalha determinística do cenário contra o adversário de referência. */
function runScenarioSims(sc: string, side: ReturnType<typeof buildOurs>, avg: ReturnType<typeof avgStatsOf>): SimReport {
  RUN_STATS.simsRun++
  if (sc === 'exam') return simulateBattle(side, buildBoss(avg))
  if (sc === 'farm') return simulateBattle(side, buildWave(avg))
  if (sc === 'survival') return simulateBattle(side, buildAttrition(avg))
  if (sc === 'fukuru') return simulateBattle(side, buildMoneyCat(avg))
  if (sc === 'abWolves') return simulateBattle(side, buildWolfPack(avg))
  if (sc === 'phantom') return simulateBattle(side, buildPhantomWaves(avg))
  if (sc === 'guildboss') return simulateBattle(side, buildGuildBoss(avg))
  if (sc === 'kyuubi1') return simulateBattle(side, buildKyuubi(avg, 1))
  if (sc === 'kyuubi2') return simulateBattle(side, buildKyuubi(avg, 2))
  if (sc === 'kyuubi3') return simulateBattle(side, buildKyuubi(avg, 3))
  return simulateBattle(side, buildMirror(avg, false)) // arena/beginner (nós primeiro)
}

/** Nota final do cenário; arena/beginner testam iniciativa NOS DOIS SENTIDOS. */
function scenarioVerdict(sc: string, side: ReturnType<typeof buildOurs>, avg: ReturnType<typeof avgStatsOf>): { report: SimReport; score: number } {
  const report = runScenarioSims(sc, side, avg)
  let score = scenarioScore(sc, report)
  if (sc === 'arena' || sc === 'beginner') {
    const mirrored = scenarioScore(sc, simulateBattle(side, buildMirror(avg, true)))
    RUN_STATS.simsRun++
    score = Math.round((score + mirrored) / 2) // iniciativa nos dois sentidos
  }
  return { report, score }
}

// ---------------- Estágio 1: teto de cadeia (união de talentos) ----------------
interface UnionEval { max: number; openings: number }

/** Há fonte de 追打次数+N no time? (mística de buff ou aura passiva) */
function hasChaseTeamBonus(leader: Leader, members: (Ninja | null)[]): number {
  let bonus = 0
  if (leader.mystics.some(m => /追打次数/.test(m.des || ''))) bonus = 1
  for (const m of members) {
    if (!m) continue
    const k = kitOfNinjaCache(m)
    if ((k.mystic.chaseBonusTeam || 0) > 0 || k.aura.chaseBonus > 0 || k.onEnemyMysticChaseBonus > 0) bonus = 1
  }
  return bonus
}

/** Relay pré-compilado p/ o autômato rápido (índice por estado de gatilho). */
interface FastRelay { triggers: string[]; effect: string; times: number; key: number }

const FAST_RELAY_CACHE = new Map<string, { relays: FastRelay[]; byState: Map<string, number[]> }>()
function fastRelaysOf(n: Ninja | Leader, kind: 'ninja' | 'leader'): { relays: FastRelay[]; byState: Map<string, number[]> } {
  const ck = `${kind}:${n.id}`
  let v = FAST_RELAY_CACHE.get(ck)
  if (v) return v
  const chases = kind === 'leader' ? (n as Leader).chases : (n as Ninja).chases
  const relays: FastRelay[] = []
  chases.forEach(c => {
    const eff = c.effects.find(e => MOVE_SET.has(e)) || ''
    relays.push({ triggers: c.triggers, effect: eff, times: c.times || 1, key: relays.length })
  })
  const byState = new Map<string, number[]>()
  relays.forEach((r, i) => r.triggers.forEach(t => {
    const arr = byState.get(t) || []; arr.push(i); byState.set(t, arr)
  }))
  v = { relays, byState }
  FAST_RELAY_CACHE.set(ck, v)
  return v
}

const FAST_STARTS_CACHE = new Map<string, string[]>()
function fastStartsOf(n: Ninja | Leader, kind: 'ninja' | 'leader', un?: DominusAccount['unlocked']): string[] {
  const ck = `${kind}:${n.id}:${un ? 'u' : 'a'}`
  let v = FAST_STARTS_CACHE.get(ck)
  if (v) return v
  const starts: string[] = []
  const push = (effects: string[]) => effects.forEach(e => { if (MOVE_SET.has(e)) starts.push(e) })
  if (kind === 'leader') {
    const l = n as Leader
    l.mystics.forEach((m, i) => { if (!un || un.mystic[i] !== false) push(m.effects) })
    l.normals.forEach((m, i) => { if (!un || un.normal[i] !== false) push(m.effects) })
  } else {
    const x = n as Ninja
    push(x.mystic.effects)
    push(x.normal.effects)
  }
  v = [...new Set(starts)]
  FAST_STARTS_CACHE.set(ck, v)
  return v
}

/**
 * TETO DE CADEIA (rápido e exato para orçamento de relés): autômato de
 * estados com índice por gatilho e orçamento por relé (times base +
 * 追打次数+1 do esquadrão, quando presente). Orçamento por abertura:
 * consome ao avançar e desfaz ao terminar — aberturas independentes.
 */
function unionChainEval(leader: Leader, members: (Ninja | null)[], un: DominusAccount['unlocked']): UnionEval {
  const chaseBonus = hasChaseTeamBonus(leader, members)
  const sources: { relays: FastRelay[]; byState: Map<string, number[]> }[] = [
    fastRelaysOf(leader, 'leader'),
  ]
  for (const m of members) if (m) sources.push(fastRelaysOf(m, 'ninja'))

  // junta com orçamento global por (fonte, relé)
  const entries: { r: FastRelay; src: number }[] = []
  sources.forEach((s, si) => s.relays.forEach(r => entries.push({ r, src: si })))
  const byState = new Map<string, number[]>()
  entries.forEach((e, i) => e.r.triggers.forEach(t => {
    const arr = byState.get(t) || []; arr.push(i); byState.set(t, arr)
  }))
  const budgets = new Map<number, number>() // entryIdx → usos
  const effTimes = (i: number) => entries[i].r.times + chaseBonus

  let max = 0
  let openings = 0
  const starts = new Set<string>(fastStartsOf(leader, 'leader', un))
  for (const m of members) if (m) fastStartsOf(m, 'ninja').forEach(s => starts.add(s))

  for (const start of starts) {
    let len = 1
    let cur = start
    let guard = 0
    let fired = false
    while (guard++ < 14) {
      const cand = byState.get(cur)
      if (!cand) break
      let firedIdx = -1
      for (const i of cand) {
        if ((budgets.get(i) || 0) >= effTimes(i)) continue
        firedIdx = i
        break
      }
      if (firedIdx < 0) break
      budgets.set(firedIdx, (budgets.get(firedIdx) || 0) + 1)
      cur = entries[firedIdx].r.effect
      len++
      fired = true
      if (!MOVE_SET.has(cur)) break
    }
    if (fired) {
      // desfaz o orçamento desta abertura (avaliação por abertura é independente)
      let cur2 = start
      let g2 = 0
      while (g2++ < 14) {
        const cand = byState.get(cur2)
        if (!cand) break
        let usedOne = -1
        for (const i of cand) {
          if ((budgets.get(i) || 0) > 0) { usedOne = i; break }
        }
        if (usedOne < 0) break
        budgets.set(usedOne, (budgets.get(usedOne) || 0) - 1)
        cur2 = entries[usedOne].r.effect
        if (!MOVE_SET.has(cur2)) break
      }
      max = Math.max(max, len)
      openings++
    }
  }
  return { max, openings }
}

// ---------------- Otimizador principal ----------------
const POOL_CAP = 50          // topo por PODER (raridade×qualidade×meta)
const AMPLIFIER_CAP = 20     // amplificadores de EQUIPE (valor fora do poder individual)
const SUPPORT_CAP = 8        // 刷新/驱散
const RELAY_CAP = 10         // relés de cadeia com cobertura de estados única

// Cache de kits: fonte única (kitcache.ts) — parse é caro (346 ninjas)
function kitOfNinja(n: Ninja): UnitKit {
  return kitOfNinjaCache(n)
}

/**
 * CLASSES DE ESPECIALISTAS (v3):
 *  · AMPLIFICADOR — multiplicador de EQUIPE (追打次数+1, 连击率 aura,
 *    普攻次数+1, 五山跳/dano de campo, 九面兽): o valor do time não cabe
 *    no poder individual.
 *  · SUPORTE — 刷新/驱散: reseta a economia de 奥义 do esquadrão.
 *  · RELÉ — perseguidores com cobertura de estados que fecha o ciclo
 *    (LF→RP→KD→LF): sem eles a cadeia quebra no meio.
 */
function isAmplifier(n: Ninja): boolean {
  const k = kitOfNinjaCache(n)
  if ((k.mystic.chaseBonusTeam || 0) > 0 || k.aura.chaseBonus > 0 || k.aura.chaseBonusSelf > 0) return true
  if (k.aura.comboRate > 0 || k.aura.normalBonus > 0) return true
  if (k.onEnemyMysticChaseBonus > 0 || k.campDmg) return true
  const md = n.mystic?.des || ''
  return md.includes('追打次数') || md.includes('连击率') || md.includes('普攻次数')
}
function isSupportSpec(n: Ninja): boolean {
  if (isAmplifier(n)) return false
  const k = kitOfNinjaCache(n)
  return k.hasRefresh || k.hasCleanse
}
/** Cobertura de relé: nº de perseguições × estados distintos que gera. */
function relayCoverage(n: Ninja): number {
  const triggers = new Set<string>()
  const caused = new Set<string>()
  for (const c of n.chases) {
    c.triggers.forEach(t => triggers.add(t))
    c.effects.forEach(e => { if (MOVE_SET.has(e)) caused.add(e) })
  }
  return n.chases.length * 10 + triggers.size * 6 + caused.size * 6
}

/** Impacto de EQUIPE do amplificador (decide a cota — não é poder individual). */
function amplifierImpact(n: Ninja): number {
  const k = kitOfNinjaCache(n)
  return (k.mystic.chaseBonusTeam || 0) * 100 +
    (k.aura.chaseBonus > 0 ? 90 : 0) +
    (k.campDmg ? 80 : 0) +
    (k.onEnemyMysticChaseBonus > 0 ? 60 : 0) +
    (k.aura.normalBonus > 0 ? 40 : 0) +
    (k.mystic.normalBonusTeam || 0) * 30 +
    (k.aura.chaseBonusSelf > 0 ? 25 : 0) +
    (k.aura.comboRate || 0) * 1.5 +
    (k.mystic.comboRateTeam || 0) * 1.2 +
    ninjaPower(n).total * 0.2
}

/**
 * Passivas do Main escolhidas POR REGRA de cenário (a varredura fina
 * acontece nos FINALISTAS, por simulação — aqui é só a escolha inicial).
 */
function chooseLeaderPassives(leader: Leader, scId: string): { passA: number; passB: number; altA: number; altB: number } {
  const score = (p: { des: string } | undefined): number => {
    const des = p?.des || ''
    let s = 0
    if (/恢复\[\d+\]查克拉/.test(des)) s += scId === 'fukuru' || scId === 'exam' ? 5 : 3 // 红莲绽放: combustível de 奥义
    if (/忍术吸血和/.test(des)) s += scId === 'fukuru' || scId === 'exam' ? 4 : 2      // 忍术支援: +15% 忍术 do time
    if (/第\[3\]回合/.test(des) && /驱散/.test(des)) s += scId === 'survival' ? 6 : 1  // 治愈之舞
    if (/每回合进行\[\d+\]次普攻/.test(des)) s += scId === 'arena' ? 3 : 1             // 鬼人
    if (/冷却/.test(des)) s += 1                                                        // 红莲秘传
    if (/免疫/.test(des)) s += scId === 'arena' ? 2 : 1
    return s
  }
  const rankedA = (leader.passivesA || []).map((p, i) => ({ i, s: score(p) + (i === 0 ? 0.5 : 0) })).sort((a, b) => b.s - a.s)
  const rankedB = (leader.passivesB || []).map((p, i) => ({ i, s: score(p) + (i === 0 ? 0.5 : 0) })).sort((a, b) => b.s - a.s)
  return { passA: rankedA[0]?.i || 0, passB: rankedB[0]?.i || 0, altA: rankedA[1]?.i ?? 0, altB: rankedB[1]?.i ?? 0 }
}

function makeTeam(leaderId: string, memberIds: string[], cfg: LeaderCfg): Team {
  const leader = LEADERS.find(l => l.id === leaderId)!
  return { leader, cfg, members: memberIds.map(id => NINJA_BY_ID[id] || null), pet: null, petVariant: 0 }
}

function petCandidates(account: DominusAccount): { petId: string | null; variant: number }[] {
  if (account.petId === 'none') return [{ petId: null, variant: 0 }]
  if (account.petId === 'auto') {
    // v7.17 INVOCACOES-OK (autorização do JOGADOR): a mecânica de BATALHA das 12
    // do banco está completa e com procedência oficial (estados 30000053-56 do
    // combo.js do jogo + modelo de 3 variantes do treino/修炼). O engine então
    // testa o BANCO INTEIRO × variantes. Marcadas em Minha Conta têm prioridade
    // (dado confirmado pela conta); ✗ Sem invocação desliga tudo.
    const owned = (account.ownedPets || [])
      .map(id => PETS.find(p => p.id === id))
      .filter((p): p is Pet => !!p)
    const src = owned.length ? owned : PETS
    const out: { petId: string; variant: number }[] = []
    for (const p of src) for (let v = 0; v < p.variants.length; v++) out.push({ petId: p.id, variant: v })
    return out
  }
  const p = PETS.find(x => x.id === account.petId)
  if (!p) return [{ petId: null, variant: 0 }]
  if (account.petVariant >= 0 && p.variants[account.petVariant]) return [{ petId: p.id, variant: account.petVariant }]
  return p.variants.map((_, v) => ({ petId: p.id, variant: v }))
}

/**
 * Otimizador DOMINUS v7 (MEGA QUEBRA-CABEÇA) — busca EXAUSTIVA com poda honesta.
 * Estágio 1 poda por arquétipo (nunca exclui amplificador/suporte/relé);
 * Estágio 3 simula TODOS os sobreviventes; Estágio 4 refina finalistas
 * (posições × invocações × passivas) por simulação real.
 * Decisão 100% por dados da conta: nível do Main, pool, talentos, movesets.
 * onProgress: callback de progresso ao vivo (worker → UI).
 */
export async function optimizeDominus(
  ownedIds: string[],
  scenario: Scenario,
  limit = 8,
  leaderFilter: string = 'auto',
  account: DominusAccount = DEFAULT_ACCOUNT,
  onProgress?: ProgressCb,
  opts?: { coreIds?: string[]; leaderId?: string; diversityCap?: number },
): Promise<DominusResult[]> {
  const t0 = Date.now()
  t0_GLOBAL = t0
  const tick = makeTicker(onProgress)
  // MODO DAS MASMORRAS DE FARM — TOGGLE MANUAL: true = MODO INFINITO (10 turnos
  // de score, o chefe VOLTA) · false = NÍVEIS (5 turnos; derrotou, acabou).
  // Nada de automático por nível: o botão manda e o engine otimiza o modo exato.
  setFarmInfinite(account.farmInfinite === true)
  RUN_STATS.poolReceived = ownedIds.length
  RUN_STATS.triosTested = 0
  RUN_STATS.survivors = 0
  RUN_STATS.configsSwept = 0
  RUN_STATS.simsRun = 0

  let pool = ownedIds.map(id => NINJA_BY_ID[id]).filter(Boolean)
  if (pool.length < 3) return []
  if (scenario.gradeCap) {
    const capped = pool.filter(n => scenario.gradeCap!.includes(n.grade))
    if (capped.length >= 6) pool = capped
  }
  const w = weightsFor(scenario)

  // CORE-LOCK (VS COMUNIDADE): mede uma composição ESPECÍFICA (ex.: comp da comunidade)
  // na MESMA conta. Membros válidos do núcleo são travados; as vagas restantes do trio
  // são completadas pelo pool. Membros fora do catálogo/pool são simplesmente não-travados
  // (a UI mostra a lacuna) — a medição continua possível.
  const core = (opts?.coreIds || []).filter(id => NINJA_BY_ID[id] && ownedIds.includes(id))

  // PODA HONESTA: topo por PODER + UNIÃO COMPLETA DE ARQUÉTIPOS.
  // Nenhum amplificador, suporte ou relé relevante é excluído — o valor
  // de EQUIPE não cabe no poder individual (lição do 汉[五尾]).
  if (pool.length > POOL_CAP + AMPLIFIER_CAP + SUPPORT_CAP + RELAY_CAP) {
    const byPower = [...pool].sort((a, b) => ninjaPower(b).total - ninjaPower(a).total)
    const base = byPower.slice(0, POOL_CAP)
    const baseIds = new Set(base.map(n => n.id))
    const amplifiers = byPower
      .filter(n => !baseIds.has(n.id) && isAmplifier(n))
      .sort((a, b) => amplifierImpact(b) - amplifierImpact(a))
      .slice(0, AMPLIFIER_CAP)
    const ampIds = new Set(amplifiers.map(n => n.id))
    const supports = byPower
      .filter(n => !baseIds.has(n.id) && !ampIds.has(n.id) && isSupportSpec(n))
      .slice(0, SUPPORT_CAP)
    const supIds = new Set(supports.map(n => n.id))
    const relays = byPower
      .filter(n => !baseIds.has(n.id) && !ampIds.has(n.id) && !supIds.has(n.id) && n.chases.length >= 2)
      .sort((a, b) => relayCoverage(b) - relayCoverage(a))
      .slice(0, RELAY_CAP)
    pool = [...base, ...amplifiers, ...supports, ...relays]
  }
  // núcleo travado NUNCA cai na poda de pool
  if (core.length) {
    const have = new Set(pool.map(p => p.id))
    for (const id of core) {
      if (!have.has(id)) pool.push(NINJA_BY_ID[id]!)
    }
  }
  RUN_STATS.poolKept = pool.length

  const leaderFilterEff = opts?.leaderId && LEADERS.some(l => l.id === opts.leaderId) ? opts.leaderId : leaderFilter
  const leaders = leaderFilterEff === 'auto' ? LEADERS : LEADERS.filter(l => l.id === leaderFilterEff)
  const un = account.unlocked
  const results: DominusResult[] = []
  const trioIds = pool.map(p => p.id)
  const combos0 = core.length
    ? core.length >= 3
      ? [core.slice(0, 3)]
      : (() => {
          const rest = pool.filter(p => !core.includes(p.id)).map(p => p.id)
          const fill = kCombinations(rest, 3 - core.length).map(c => [...core, ...c])
          return fill.length ? fill : kCombinations(trioIds, Math.min(3, trioIds.length))
        })()
    : kCombinations(trioIds, Math.min(3, trioIds.length))
  // REGRA DO JOGO: o MESMO personagem não pode se repetir na equipe — nem em
  // versões diferentes (2× 鸣人 = 2× Naruto [Jovem] + [Modo Sábio] é PROIBIDO).
  // Filtra triplas por chave-base; o núcleo travado da comunidade fica intacto
  // (fidelidade da medição — a UI mostra a violação se houver).
  const combos = core.length >= 3 ? combos0 : combos0.filter(c => {
    const seen = new Set<string>()
    for (const id of c) {
      const k = BASE_CHAR_BY_ID[id]
      if (!k) continue
      if (seen.has(k)) return false
      seen.add(k)
    }
    return true
  })
  const totalTrioEvals = combos.length * Math.max(1, leaders.length)
  await tick(1, `testando TODAS as ${combos.length.toLocaleString('pt-BR')} triplas × ${leaders.length} main(s)`, 2)

  // Cache por trio: soma de poder dos MEMBROS (Main tratado por líder), carries
  const powerCache = new Map<string, { memberSum: number; carries: string[]; newest: string | null }>()
  const trioInfo = (combo: string[]) => {
    const key = [...combo].sort().join('+')
    let v = powerCache.get(key)
    if (!v) {
      const members = combo.map(id => NINJA_BY_ID[id]).filter(Boolean)
      let memberSum = 0
      const carries: string[] = []
      let newest: string | null = null
      let newestDate = ''
      for (const m of members) {
        const b = ninjaPower(m)
        memberSum += b.total
        if (b.carry) carries.push(m.namePt)
        if (b.releaseDate && b.releaseDate > newestDate) { newestDate = b.releaseDate; newest = m.namePt }
      }
      v = { memberSum, carries, newest }
      powerCache.set(key, v)
    }
    return v
  }

  for (let li = 0; li < leaders.length; li++) {
    const leader = leaders[li]
    const lpTotal = leaderPower(leader).total
    // ---- ESTÁGIO 1: sobreviventes por teto de cadeia / poder / carry
    const survivors: { combo: string[]; union: UnionEval; tp: TeamPower }[] = []
    for (const combo of combos) {
      RUN_STATS.triosTested++
      if ((RUN_STATS.triosTested & 4095) === 0) {
        await tick(1, `triplas × ${leader.namePt.split(' (')[0]} (${li + 1}/${leaders.length})`, 2 + (RUN_STATS.triosTested / Math.max(1, totalTrioEvals)) * 42)
      }
      const members = combo.map(id => NINJA_BY_ID[id] || null)
      const info = trioInfo(combo)
      const tp: TeamPower = {
        avg: Math.round((lpTotal * 1.35 + info.memberSum) / 4),
        norm: 0,
        carries: info.carries,
        newest: info.newest,
      }
      tp.norm = Math.max(0, Math.min(1, (tp.avg - 95) / 100))
      const union = unionChainEval(leader, members, un)
      const hasSpec = combo.some(id => {
        const n = NINJA_BY_ID[id]
        return n ? isAmplifier(n) || isSupportSpec(n) : false
      })
      // core-lock: as triplas já são poucas — mantém TODAS (medir a comp fielmente)
      const keep = core.length > 0 || union.max >= w.minChain - 1 || tp.norm >= 0.62 || info.carries.length > 0 || hasSpec
      if (keep) survivors.push({ combo, union, tp })
    }
    RUN_STATS.survivors += Math.min(survivors.length, SURVIVOR_CAP)
    survivors.sort((a, b) =>
      (b.union.max * 8 + b.tp.norm * 120) - (a.union.max * 8 + a.tp.norm * 120))
    const shortlist = survivors.slice(0, SURVIVOR_CAP)

    // ---- ESTÁGIO 2: varredura completa de talentos nas sobreviventes
    await tick(2, 'varrendo TODOS os talentos do Main nas sobreviventes', 46)
    const mysticIdx = [0, 1, 2].filter(i => un.mystic[i])
    const chaseIdx = [0, 1, 2].filter(i => un.chase[i])
    const normalsHaveStates = leader.normals.some((n, i) => un.normal[i] && n.effects.some(e => MOVE_SET.has(e)))
    const normalIdx = normalsHaveStates ? [0, 1, 2].filter(i => un.normal[i]) : [un.normal.findIndex(Boolean) >= 0 ? un.normal.findIndex(Boolean) : 0]
    let swept = 0
    for (const s of shortlist) {
      swept++
      if ((swept & 31) === 0) {
        await tick(2, `talentos × ${leader.namePt.split(' (')[0]} — ${swept.toLocaleString('pt-BR')}/${shortlist.length.toLocaleString('pt-BR')} trios`, 46 + (swept / Math.max(1, shortlist.length)) * 7)
      }
      const info = trioInfo(s.combo)
      const formation = solveFormation(leader, s.combo)
      if (!formation.plan.length) continue
      const chaseBonus = hasChaseTeamBonus(leader, s.combo.map(id => NINJA_BY_ID[id] || null))
      // v7.26: ordem de chase = ordem de ação (mov por célula) — regra dos rodapés 追打详情
      const actionOrder = [
        { idx: 0, mov: formation.leaderMov },
        ...s.combo.map((id, i) => ({ idx: i + 1, mov: formation.plan.find(p => p.id === id)?.mov ?? 9 })),
      ].sort((a, b) => a.mov - b.mov).map(o => o.idx)
      let bestForTrio: DominusResult | null = null
      for (const mi of mysticIdx) for (const ci of chaseIdx) for (const ni of normalIdx) {
        RUN_STATS.configsSwept++
        const cfg: LeaderCfg = { mystic: mi, normal: ni, chase: ci, passA: 0, passB: 0 }
        const team = makeTeam(leader.id, s.combo, cfg)
        const chains = buildChains(team, chaseBonus, actionOrder)
        if (!chains.length) continue
        const metrics = teamMetrics(team, chains)
        const breakdown = makeBreak(w, s.tp, metrics, chains.length, formation.quality, 0)
        const r: DominusResult = {
          leaderId: leader.id,
          memberIds: s.combo,
          cfg,
          chains,
          metrics,
          score: sumBreak(breakdown),
          breakdown,
          powerAvg: s.tp.avg,
          powerNorm: s.tp.norm,
          carries: info.carries,
          plan: formation.plan,
          leaderCell: formation.leaderCell,
          leaderMov: formation.leaderMov,
          order: formation.order,
          positionQuality: formation.quality,
          reasons: dominusReasons(w, s.tp, metrics, chains.length, formation.plan),
          bestChain: chains[0] || null,
          chainCount: chains.length,
          petName: null,
          petVariantIdx: null,
          petBonus: 0,
          petChainGain: 0,
          sim: null,
          simScore: 0,
        }
        if (!bestForTrio || r.score > bestForTrio.score) bestForTrio = r
      }
      if (bestForTrio) results.push(bestForTrio)
    }
  }

  results.sort(cmpDominusResult)
  await tick(2, 'talentos varridos — montando shortlist da simulação', 53)

  // ---- ESTÁGIO 3: SIMULAÇÃO DE TODOS OS SOBREVIVENTES (a verdade final) ----
  // O simulador roda ~9.000 batalhas/s: dentro do SIM_CAP, TODOS os trios
  // vivos são simulados — nenhum candidato forte depende de heurística.
  results.length = Math.min(results.length, SIM_CAP)
  await tick(3, `SIMULANDO ${results.length.toLocaleString('pt-BR')} batalhas reais`, 55)
  const topPool = [...pool].sort((a, b) => ninjaPower(b).total - ninjaPower(a).total).slice(0, Math.min(24, pool.length))
  const avg = avgStatsOf(topPool)
  const totalHead = Math.max(1, results.length)
  let headDone = 0
  const head: DominusResult[] = []
  for (const r of results) {
    headDone++
    if ((headDone & 255) === 0 || headDone === totalHead) {
      await tick(3, `SIMULANDO batalha ${headDone.toLocaleString('pt-BR')}/${totalHead.toLocaleString('pt-BR')}`, 55 + (headDone / totalHead) * 35)
    }
    const leader = LEADERS.find(l => l.id === r.leaderId)
    if (!leader) { head.push(r); continue }
    const members = r.memberIds.map(id => NINJA_BY_ID[id] || null)
    // células oficiais 1-9 vindas da formação + passivas do Main por regra de cenário
    const cells = repairCells(members.map(m => {
      const f = m ? r.plan.find(p => p.id === m.id) : null
      return f ? f.cell : 5
    }), r.leaderCell)
    const pass = chooseLeaderPassives(leader, scenario.id)
    const cfgWithPass = { ...r.cfg, passA: pass.passA, passB: pass.passB }
    const side = buildOurs({
      leader, cfg: cfgWithPass, members, cells, leaderCell: r.leaderCell,
      mainLevel: account.mainLevel,
      pet: null, petVariant: 0,
    })
    const { report, score: sim0 } = scenarioVerdict(scenario.id, side, avg)
    const breakdown = makeBreak(w, { avg: r.powerAvg, norm: r.powerNorm, carries: r.carries, newest: null }, r.metrics, r.chainCount, r.positionQuality, sim0)
    const ampReasons = amplifierReasons(members, leader, cfgWithPass, report)
    head.push({
      ...r,
      cfg: cfgWithPass,
      sim: report,
      simScore: sim0,
      breakdown,
      reasons: [simLine(scenario.id, report), ...ampReasons, ...r.reasons].slice(0, 7),
    })
  }
  head.forEach(h => { h.score = sumBreak(h.breakdown) })
  head.sort(cmpDominusResult)

  // ---- ESTÁGIO 4: FINALISTAS — posições × invocações × passivas POR SIMULAÇÃO ----
  // v7.13: quem entra no refinamento agora é escolhido por DUAS filas — a nota
  // heurística (já inclui sim0) E a nota de SIMULAÇÃO pura (a verdade final).
  // Buraco fechado: um trio com heurística média mas simulação de topo (ex.:
  // Han+Darui+Jiraiya no Gato Infinito — a busca livre parava em 196.0 enquanto o
  // core-lock media 200.0 na MESMA conta) ficava fora do corte dos 144 e nunca
  // recebia refinamento de posição/invocação/passiva. União das filas = o mesmo
  // orçamento (FINALIST_CAP) cobrindo os dois sinais.
  const FINAL_BY_SIM = Math.ceil(FINALIST_CAP * 0.6)
  const PER_LEADER_FINALIST = Math.ceil(FINALIST_CAP / Math.max(1, leaders.length))
  const bySimRank = [...head].sort((a, b) => (b.simScore - a.simScore) || (b.score - a.score))
  const chosen = new Set<DominusResult>()
  // COTA POR MAIN: cada main manda seus melhores trios POR SIMULAÇÃO direto ao
  // refinamento. Sem a cota, um trio sensível a posição com heurística média
  // (ex.: Han+Darui+Jiraiya com o Mestre do Fogo no Gato Infinito — a busca livre
  // parava em 196.0 enquanto o core-lock media 200.0 na MESMA conta) ficava fora
  // do corte global (144) e nunca recebia refinamento de posição/invocação/passiva.
  for (const leader of leaders) {
    const mine = head.filter(r => r.leaderId === leader.id)
      .sort((a, b) => (b.simScore - a.simScore) || (b.score - a.score))
    let c = 0
    for (const r of mine) { chosen.add(r); if (++c >= PER_LEADER_FINALIST) break }
  }
  for (const r of bySimRank) { chosen.add(r); if (chosen.size >= FINALIST_CAP) break }
  for (const r of head) { chosen.add(r); if (chosen.size >= FINALIST_CAP) break }
  const finalists = [...chosen]
  await tick(4, 'refinando finalistas: posições × invocações × passivas', 92)
  await refineFinalists(finalists, scenario, account, avg, finalists.length, async (i, n) =>
    tick(4, `refinando finalista ${i + 1}/${n} (posições × invocações × passivas)`, 92 + ((i + 1) / n) * 7))
  head.sort(cmpDominusResult)

  // Diversidade: máx. 3 por main (default de UI; análises batch podem pedir
  // mais via opts.diversityCap), trio único
  const divCap = opts?.diversityCap ?? 3
  const perLeader: Record<string, number> = {}
  const perTrio = new Set<string>()
  const final: DominusResult[] = []
  for (const r of head) {
    const trio = [...r.memberIds].sort().join('+')
    if (perTrio.has(trio)) continue
    const c = perLeader[r.leaderId] || 0
    if (c >= divCap) continue
    perLeader[r.leaderId] = c + 1
    perTrio.add(trio)
    // v7.30: piso 一定概率 só para os FINALISTAS (custo zero na varredura)
    try {
      const leader = LEADERS.find(l => l.id === r.leaderId)
      if (!leader) throw new Error('líder do finalista sumiu')
      const members = r.memberIds.map(id => NINJA_BY_ID[id] ?? null)
      const pet = r.petName ? PETS.find(p => (p.namePt || p.name) === r.petName) ?? null : null
      const team: Team = { leader, cfg: r.cfg, members, pet, petVariant: r.petVariantIdx ?? -1 }
      const actionOrder = [
        { idx: 0, mov: r.leaderMov },
        ...r.plan.map((p, i) => ({ idx: i + 1, mov: p.mov ?? 9 })),
      ].sort((a, b) => a.mov - b.mov).map(o => o.idx)
      const minC = buildChains(team, hasChaseTeamBonus(leader, members), actionOrder, { includeProb: false })
      r.chainMin = minC.length ? minC[0].length : 0
    } catch { /* piso é cosmético — nunca derruba o ranking */ }
    final.push(r)
    if (final.length >= limit) break
  }
  RUN_STATS.msElapsed = Date.now() - t0
  await tick(4, 'quebra-cabeça completo', 100)
  return final
}

// ---------------- ESTÁGIO 4: refinamento por simulação ----------------
const ROW_PICK: Record<RowRole, number[]> = { FRENTE: [2, 1, 3], MEIO: [4, 6, 5], FUNDO: [9, 7, 8] }
const PERM3 = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]

function cellsForPerm(members: (Ninja | null)[], perm: number[], leaderCell: number): number[] {
  const used = new Set<number>([leaderCell])
  const cells: number[] = []
  // perm[i] = fileira do membro i (0=FRENTE 1=MEIO 2=FUNDO)
  const byRow: number[][] = [[], [], []]
  members.forEach((_, i) => byRow[perm[i]].push(i))
  for (const row of [0, 1, 2] as const) {
    const role: RowRole = row === 0 ? 'FRENTE' : row === 1 ? 'MEIO' : 'FUNDO'
    for (const mi of byRow[row]) {
      const prefer = ROW_PICK[role].filter(c => c !== 5 || leaderCell !== 5)
      let cell = prefer.find(c => !used.has(c)) || prefer[0]
      used.add(cell)
      cells[mi] = cell
    }
  }
  return cells
}

/**
 * Garante 4 células DISTINTAS (líder + 3 membros) — célula duplicada ou vazia
 * quebra a ordem de ação oficial (mov1→mov4). Repara preferindo a MESMA fileira
 * da célula original (guia: 1-3 frente · 4-6 meio · 7-9 fundo).
 */
function repairCells(cells: number[], leaderCell: number): number[] {
  const used = new Set<number>([leaderCell])
  const rowOf = (c: number) => (c <= 3 ? ROW_CELLS.FRENTE : c <= 6 ? ROW_CELLS.MEIO : ROW_CELLS.FUNDO)
  const freeIn = (row: number[]) => row.find(c => !used.has(c)) || 0
  const out = cells.map(c => (typeof c === 'number' ? c : 0))
  for (let i = 0; i < out.length; i++) {
    if (!out[i] || used.has(out[i])) {
      const orig = out[i] || 5
      out[i] = freeIn(rowOf(orig)) || freeIn([...ROW_CELLS.FRENTE, ...ROW_CELLS.MEIO, ...ROW_CELLS.FUNDO]) || out[i] || (i + 1)
    }
    used.add(out[i])
  }
  return out
}

async function refineFinalists(
  head: DominusResult[], scenario: Scenario, account: DominusAccount,
  avg: ReturnType<typeof avgStatsOf>, count: number,
  onStep?: (i: number, total: number) => Promise<void> | void,
): Promise<void> {
  const w = weightsFor(scenario)
  const pets = petCandidates(account)
  for (let fi = 0; fi < Math.min(count, head.length); fi++) {
    const r = head[fi]
    if (onStep) await onStep(fi, count)
    const leader = LEADERS.find(l => l.id === r.leaderId)
    if (!leader) continue
    const members = r.memberIds.map(id => NINJA_BY_ID[id] || null)
    let best = {
      simScore: r.simScore,
      cells: repairCells(members.map(m => r.plan.find(p => p.id === m?.id)?.cell || 5), r.leaderCell),
      leaderCell: r.leaderCell,
      plan: r.plan,
      leaderMov: r.leaderMov,
      order: r.order,
      positionQuality: r.positionQuality,
      cfg: r.cfg,
      petId: null as string | null,
      petVariant: 0,
      petName: null as string | null,
    }

    const trySim = (cells: number[], leaderCell: number, cfg: LeaderCfg, petId: string | null, petVariant: number): number => {
      const pet = petId ? PETS.find(p => p.id === petId) || null : null
      const side = buildOurs({ leader, cfg, members, cells, leaderCell, mainLevel: account.mainLevel, pet, petVariant })
      const { score } = scenarioVerdict(scenario.id, side, avg)
      return score
    }

    // 1) PERMUTAÇÕES DE FILEIRA (6) × célula do Main (5 sempre; 1 se o Main tem 打断)
    const leaderHasInterrupt = leader.mystics.some(m => /打断|中断|封穴/.test(m.des || ''))
    const leaderCells = leaderHasInterrupt ? [5, 1] : [5]
    for (const perm of PERM3) {
      for (const lc of leaderCells) {
        const cells = repairCells(cellsForPerm(members, perm, lc), lc)
        if (cells.some(c => !c)) continue
        const s = trySim(cells, lc, best.cfg, best.petId, best.petVariant)
        if (s > best.simScore) {
          best = { ...best, simScore: s, cells, leaderCell: lc }
        }
      }
    }

    // 2) TODAS AS INVOCAÇÕES × variantes (valor real medido na batalha)
    let baseScoreNoPet = best.simScore
    for (const cand of pets) {
      if (!cand.petId) continue
      const s = trySim(best.cells, best.leaderCell, best.cfg, cand.petId, cand.variant)
      if (s > best.simScore) {
        const pet = PETS.find(p => p.id === cand.petId)!
        best = { ...best, simScore: s, petId: cand.petId, petVariant: cand.variant, petName: pet.namePt || pet.name }
      }
    }
    const petImproves = best.petId && best.simScore > baseScoreNoPet + 2

    // 3) PASSIVAS: par alternativo por regra (se existir) — medido por simulação
    const pass = chooseLeaderPassives(leader, scenario.id)
    if (pass.altA !== pass.passA || pass.altB !== pass.passB) {
      const altCfg = { ...best.cfg, passA: pass.altA, passB: pass.altB }
      const s = trySim(best.cells, best.leaderCell, altCfg, best.petId, best.petVariant)
      if (s > best.simScore) best = { ...best, simScore: s, cfg: altCfg }
    }

    // 4) consolida o vencedor do refinamento
    if (best.simScore > r.simScore) {
      const pet = best.petId ? PETS.find(p => p.id === best.petId)! : null
      const team: Team = { leader, cfg: best.cfg, members, pet, petVariant: best.petVariant }
      const chaseBonus = hasChaseTeamBonus(leader, members)
      // v7.26: ordem de chase = ordem de ação pela célula (célula 1 age primeiro)
      const actionOrder = [
        { idx: 0, cell: best.leaderCell },
        ...members.map((m, i) => ({ idx: i + 1, cell: best.cells[i] || 5 })),
      ].sort((a, b) => a.cell - b.cell).map(o => o.idx)
      const chains = buildChains(team, chaseBonus, actionOrder)
      const metrics = chains.length ? teamMetrics(team, chains) : r.metrics
      const formation: FormationPlan = {
        plan: members.map((m, i) => {
          const cell = best.cells[i] || 5
          const row: RowRole = cell <= 3 ? 'FRENTE' : cell <= 6 ? 'MEIO' : 'FUNDO'
          return { cell, mov: 1, role: row, id: m!.id, fitNote: r.plan.find(p => p.id === m?.id)?.fitNote || 'Refinado por simulação' }
        }),
        leaderCell: best.leaderCell,
        leaderMov: 1,
        leaderNote: '',
        order: [],
        quality: 0.9,
      }
      // mov = ordem pela célula
      const all = [
        { name: leader.namePt, cell: best.leaderCell },
        ...members.map((m, i) => ({ name: m?.namePt || '?', cell: best.cells[i] || 5 })),
      ].sort((a, b) => a.cell - b.cell)
      formation.order = all.map(a => ({ name: a.name, cell: a.cell, mov: all.findIndex(x => x.cell === a.cell) + 1 }))
      formation.plan.forEach(p => { p.mov = all.findIndex(x => x.cell === p.cell) + 1 })
      formation.leaderMov = all.findIndex(x => x.cell === best.leaderCell) + 1

      const breakdown = makeBreak(w, { avg: r.powerAvg, norm: r.powerNorm, carries: r.carries, newest: null }, metrics, chains.length || r.chainCount, formation.quality, best.simScore)
      breakdown.pet = petImproves ? Math.min(12, Math.round((best.simScore - baseScoreNoPet) * 0.15)) : r.breakdown.pet
      r.simScore = best.simScore
      r.sim = (() => {
        const pet2 = best.petId ? PETS.find(p => p.id === best.petId) || null : null
        const side = buildOurs({ leader, cfg: best.cfg, members, cells: best.cells, leaderCell: best.leaderCell, mainLevel: account.mainLevel, pet: pet2, petVariant: best.petVariant })
        return runScenarioSims(scenario.id, side, avg)
      })()
      r.cfg = best.cfg
      r.chains = chains.length ? chains : r.chains
      r.metrics = metrics
      r.chainCount = chains.length || r.chainCount
      r.bestChain = chains[0] || r.bestChain
      r.plan = formation.plan
      r.leaderCell = formation.leaderCell
      r.leaderMov = formation.leaderMov
      r.order = formation.order
      r.positionQuality = formation.quality
      r.petName = best.petName
      r.petVariantIdx = best.petId ? best.petVariant : r.petVariantIdx
      r.breakdown = breakdown
      r.score = sumBreak(breakdown)
    }
  }
  head.sort(cmpDominusResult)
}

/** Motivos de AMPLIFICADOR (v3): o que o poder individual nunca mostrou. */
function amplifierReasons(
  members: (Ninja | null)[], leader: Leader, cfg: LeaderCfg, report: SimReport,
): string[] {
  const r: string[] = []
  let chaseTeam = 0
  let comboAura = 0
  let campName: string | null = null
  for (const m of members) {
    if (!m) continue
    const k = kitOfNinjaCache(m)
    const mt = k.mystic.chaseBonusTeam || 0
    if (mt > 0) chaseTeam += mt
    if (k.onEnemyMysticChaseBonus > 0) r.push(`⚡ ${m.namePt.split(' (')[0]}: +${k.onEnemyMysticChaseBonus} chase ao time após o jutsu místico inimigo (Nove-Faces)`)
    if (k.campDmg) campName = m.namePt.split(' (')[0]
    comboAura += k.aura.comboRate
  }
  const lk = parseLeaderKit(leader, cfg)
  if (lk.mystic.chaseBonusTeam) chaseTeam += lk.mystic.chaseBonusTeam
  if (report.chaseBonusRounds > 0 && chaseTeam > 0) r.push(`⚡ Amplificador: +${chaseTeam} chase em ${report.chaseBonusRounds} rodadas — a CADEIA INTEIRA dispara ${1 + chaseTeam}× mais`)
  if (campName && report.campReleases > 0) r.push(`🐱 Salto dos Cinco Montes de ${campName} liberado ${report.campReleases}× — dano total em TODO o campo inimigo`)
  if (comboAura > 0) r.push(`🎯 Taxa de combo +${comboAura}% de aura passiva para o esquadrão`)
  if (lk.leaderPassive && lk.leaderPassive.chakraPerRound > 0) r.push(`🜂 ${lk.leaderPassive.name}: +${lk.leaderPassive.chakraPerRound} chakra/rodada — jutsu místico TODA rodada`)
  else if (lk.leaderPassive && lk.leaderPassive.teamNinPct > 0) r.push(`🜂 ${lk.leaderPassive.name}: +${lk.leaderPassive.teamNinPct}% ninjutsu do esquadrão`)
  return r.slice(0, 3)
}

function dominusReasons(
  w: ReturnType<typeof weightsFor>, tp: TeamPower, m: TeamMetrics,
  chainCount: number, plan: MemberFit[],
): string[] {
  const r: string[] = []
  // PODER primeiro — é o rei do score
  if (tp.avg >= 180) r.push(`Poder de fogo ABSOLUTO (média ${tp.avg}) — topo do jogo`)
  else if (tp.avg >= 165) r.push(`Núcleo forte da geração atual (média ${tp.avg})`)
  if (tp.carries.length >= 1) r.push(`⭐ Carry do meta no núcleo (${tp.carries.length})`)
  if (m.maxChain >= 8) r.push(`Combo devastador: ${m.maxChain} golpes encadeados`)
  else if (m.maxChain >= 5) r.push(`Combo forte: ${m.maxChain} golpes encadeados`)
  else if (m.maxChain >= 3) r.push(`Combo funcional: ${m.maxChain} golpes`)
  if (m.controlCount >= 2) r.push(`${m.controlCount} tipos de CC real (paralisar/selar/imobilizar/confundir)`)
  if (chainCount >= 8) r.push(`${chainCount} aberturas de cadeia — imprevisível`)
  if (m.aoeCount >= 2) r.push('Múltiplos jutsus místicos em área')
  if (m.healCount >= 2) r.push('Sustentação de cura presente')
  if (m.dotCount >= 1) r.push('Dano contínuo (Ignição/Veneno)')
  const front = plan.find(p => p.role === 'FRENTE')
  if (front && m.maxChain >= 4) r.push('Tanque na frente · alcance no fundo')
  return r.slice(0, 6)
}

// ---------------- Melhor Main ----------------
export interface MainVerdict {
  leaderId: string
  bestScore: number
  avgTopScore: number
  maxChain: number
  powerAvg: number
}

export async function bestMainVerdicts(
  ownedIds: string[], scenario: Scenario, account: DominusAccount = DEFAULT_ACCOUNT,
  precomputed?: DominusResult[],
): Promise<MainVerdict[]> {
  const perLeader = precomputed ?? await optimizeDominus(ownedIds, scenario, 30, 'auto', account)
  const byLeader: Record<string, DominusResult[]> = {}
  perLeader.forEach(r => {
    byLeader[r.leaderId] = byLeader[r.leaderId] || []
    byLeader[r.leaderId].push(r)
  })
  return Object.entries(byLeader).map(([leaderId, rs]) => {
    const top = rs.slice(0, 5)
    return {
      leaderId,
      bestScore: rs[0]?.score || 0,
      avgTopScore: Math.round(top.reduce((a, r) => a + r.score, 0) / Math.max(1, top.length)),
      maxChain: Math.max(...top.map(r => r.metrics.maxChain), 0),
      powerAvg: Math.round(top.reduce((a, r) => a + r.powerAvg, 0) / Math.max(1, top.length)),
    }
  }).sort((a, b) => b.bestScore - a.bestScore)
}

// ---------------- 🎯 PRÓXIMAS AQUISIÇÕES (o farm paga a próxima vaga) ----------------
export interface AcquisitionVerdict {
  id: string
  name: string
  grade: string
  gain: number        // Δ de SIM sobre a melhor comp do pool ATUAL (mesma conta)
  baseScore: number   // nota da melhor comp sem o reforço
  bestScore: number   // nota com o reforço no melhor encaixe medido
  via: string[]       // nomes do trio que recebeu o reforço
  amplifier: boolean  // amplificador de equipe (+chase/dano de campo)?
  saturated?: boolean // nota já no teto 200 — ganho medido pela curva CRUA (dano/score real)
}

const ACQ_PET_BY_NAME = new Map<string, Pet>(PETS.flatMap(p => [[p.name, p], [p.namePt, p]] as [string, Pet][]))

/**
 * Métrica CRUA do cenário (sem o clamp de nota): quando a nota 0-200 satura
 * (ex.: Gato Infinito com dano ≥75%), o ganho de uma aquisição some da escala —
 * mas no jogo real mais dano = mais score do ranking. A curva crua mantém a
 * medição honesta acima do teto da nota.
 */
function rawScenarioMetric(sc: string, r: SimReport): number {
  const inf = farmInfiniteActive()
  const killSpeed = (rep: SimReport) =>
    rep.enemyAlive === 0 ? 1000 - 100 * rep.ttk - rep.ourHpLostPct : rep.enemyHpLostPct - 0.5 * rep.ourHpLostPct
  if (sc === 'fukuru') {
    return inf
      ? 2.3 * r.enemyHpLostPct + 4 * Math.min(r.petTriggers, 4) + 0.35 * Math.min(r.comboPeak, 60)
      : killSpeed(r)
  }
  if (sc === 'abWolves') return (6 - r.enemyAlive) * 100 + (100 - r.ourHpLostPct) + 0.3 * (6 - r.enemyAlive) * (100 - r.ourHpLostPct)
  if (sc === 'phantom' || sc === 'exam' || sc === 'farm') return killSpeed(r)
  return r.enemyHpLostPct - r.ourHpLostPct + (r.enemyAlive === 0 ? 100 : 0)
}

/**
 * v7.14 · INÍCIO DE CONTA — "essas comps no início onde se tem ninjas limitados
 * vão ajudar a farmar recursos desde cedo e dar uma segurada de pegar alguns
 * ninjas S e já ir direto nos SS".
 *
 * Para cada candidato S/SS fora do pool (que não clone personagem-base já
 * possuído), mede na SIMULAÇÃO o ganho real de encaixá-lo nas melhores comps
 * atuais (troca por cada um dos 3 membros, herdando célula/talentos/invocação
 * do refinamento). Ranqueia por ganho: a lista diz ONDE gastar o farm primeiro.
 * Determinístico: mesmo pool → mesma ordem, sempre.
 */
export async function acquisitionVerdicts(
  ownedIds: string[], scenario: Scenario, account: DominusAccount,
  baseline: DominusResult[], limit = 6, maxCandidates = 48, maxBaselines = 12,
): Promise<AcquisitionVerdict[]> {
  if (baseline.length === 0) return []
  const owned = new Set(ownedIds)
  const ownedBases = new Set(ownedIds.map(id => BASE_CHAR_BY_ID[id]).filter(Boolean))

  // candidatos: S/SS fora do pool · SEM CLONE já na loja — não adianta comprar
  // um 2º personagem-base repetido (o jogo proíbe escalar o mesmo personagem)
  let cands = NINJAS.filter(n => !owned.has(n.id) &&
    (n.grade === 'S' || n.grade === 'SS') &&
    !ownedBases.has(BASE_CHAR_BY_ID[n.id]))
  if (scenario.gradeCap) cands = cands.filter(n => scenario.gradeCap!.includes(n.grade))
  const ranked = [...cands].sort((a, b) => {
    const amp = (isAmplifier(b) ? 1 : 0) - (isAmplifier(a) ? 1 : 0)
    if (amp !== 0) return amp
    return ninjaPower(b).total - ninjaPower(a).total
  }).slice(0, maxCandidates)
  if (!ranked.length) return []

  // média de stats igual à da busca (referência do adversário idêntica)
  const topPool = [...NINJAS.filter(n => owned.has(n.id))]
    .sort((a, b) => ninjaPower(b).total - ninjaPower(a).total)
    .slice(0, Math.min(24, Math.max(1, owned.size)))
  const avg = avgStatsOf(topPool)

  const best: Map<string, AcquisitionVerdict> = new Map()
  for (const r of baseline.slice(0, maxBaselines)) {
    const leader = LEADERS.find(l => l.id === r.leaderId)
    if (!leader || !r.sim) continue
    const pet = r.petName ? ACQ_PET_BY_NAME.get(r.petName) || null : null
    const petVariant = r.petVariantIdx ?? 0
    const memberCells = r.memberIds.map(id => r.plan.find(p => p.id === id)?.cell || 5)
    // nota saturada no teto 200 → mede o ganho pela curva CRUA (dano/score real,
    // que no jogo continua pagando ranking mesmo com a nota interna no teto)
    const saturated = r.simScore >= 199.5
    const baseRaw = rawScenarioMetric(scenario.id, r.sim)
    for (const cand of ranked) {
      const candBase = BASE_CHAR_BY_ID[cand.id]
      for (let slot = 0; slot < 3; slot++) {
        const others = r.memberIds.filter((_, i) => i !== slot)
        // SEM CLONE: o candidato não pode repetir personagem-base dos demais
        if (others.some(id => BASE_CHAR_BY_ID[id] === candBase)) continue
        const members = others.slice(0, slot).map(id => NINJA_BY_ID[id] || null)
        members.push(cand)
        others.slice(slot).forEach(id => members.push(NINJA_BY_ID[id] || null))
        if (members.some(m => !m)) continue
        const cells = [...memberCells]
        const side = buildOurs({
          leader, cfg: r.cfg, members, cells, leaderCell: r.leaderCell,
          mainLevel: account.mainLevel, pet, petVariant,
        })
        const { report, score } = scenarioVerdict(scenario.id, side, avg)
        const gain = saturated ? rawScenarioMetric(scenario.id, report) - baseRaw : score - r.simScore
        const prev = best.get(cand.id)
        if (!prev || gain > prev.gain) {
          best.set(cand.id, {
            id: cand.id,
            name: cand.namePt,
            grade: cand.grade,
            gain,
            baseScore: r.simScore,
            bestScore: score,
            via: r.memberIds.map(id => NINJA_BY_ID[id]?.namePt.split(' (')[0] || id),
            amplifier: isAmplifier(cand),
            saturated,
          })
        }
      }
    }
  }
  return [...best.values()]
    .filter(v => v.gain > 0.5)
    .sort((a, b) => b.gain - a.gain || (a.name < b.name ? -1 : 1))
    .slice(0, limit)
}

// ---------------- Melhor Main PARA COMEÇAR (conta nova, talento slot 1) ----------------
export interface StarterVerdict {
  leaderId: string
  score: number
  maxChain: number
  notes: string[]
  bestTrioNames: string[]
}

/**
 * Veredito de MAIN INICIAL: roda o motor com conta nova (lv 20 — só os
 * primeiros talentos desbloqueados, cenário Conta Nova) e deriva notas
 * DIRETO DO KIT do Main no slot 1: 打断 na mística 1, cadeia própria,
 * passiva de chakra, CC. No jogo real cada 5 níveis libera o próximo
 * Main (guia oficial CN) — esta recomendação cobre a fase de 1 Main só.
 */
export async function starterMainVerdicts(ownedIds: string[]): Promise<StarterVerdict[]> {
  const lv = 20
  const acc: DominusAccount = { mainLevel: lv, unlocked: unlockedAtLevel(lv), petId: 'auto', petVariant: -1 }
  const sc = SCENARIOS.find(s => s.id === 'beginner')
  if (!sc) return []
  const res = await optimizeDominus(ownedIds, sc, 12, 'auto', acc)
  const byLeader: Record<string, DominusResult[]> = {}
  res.forEach(r => { (byLeader[r.leaderId] = byLeader[r.leaderId] || []).push(r) })
  const un20 = unlockedAtLevel(lv)
  return Object.entries(byLeader).map(([leaderId, rs]) => {
    const l = LEADERS.find(x => x.id === leaderId)
    const best = rs[0]
    const notes: string[] = []
    if (l) {
      const m0 = l.mystics[0]?.des || ''
      if (/打断|中断|封穴/.test(m0)) notes.push('Jutsu místico slot 1 já tem Interrupção — corta o jutsu inimigo no mov1')
      const solo = unionChainEval(l, [null, null, null], un20)
      if (solo.max >= 3) notes.push(`Cadeia própria de ${solo.max} golpes já com os talentos iniciais`)
      if ((l.passivesA || []).some(p => /恢复\[\d+\]查克拉/.test(p.des))) notes.push('Passiva A devolve +20 chakra/rodada — jutsu místico mais frequente')
      if (l.chases[0] && (l.chases[0].times || 1) > 1) notes.push(`Chase do Main dispara ${(l.chases[0].times || 1)}× por rodada`)
      if (best && best.metrics.controlCount > 0) notes.push(`${best.metrics.controlCount} tipo(s) de CC no esquadrão inicial`)
    }
    return {
      leaderId,
      score: best?.score || 0,
      maxChain: best?.metrics.maxChain || 0,
      notes: notes.slice(0, 4),
      bestTrioNames: best ? best.memberIds.map(id => NINJA_BY_ID[id]?.namePt.split(' (')[0] || id) : [],
    }
  }).sort((a, b) => b.score - a.score)
}

// ---------------- Utilidades ----------------
function kCombinations(ids: string[], k: number): string[][] {
  const res: string[][] = []
  const rec = (start: number, acc: number[]) => {
    if (acc.length === k) { res.push(acc.map(i => ids[i])); return }
    for (let i = start; i < ids.length; i++) { acc.push(i); rec(i + 1, acc); acc.pop() }
  }
  rec(0, [])
  return res
}

/**
 * v7.16 — ORDEM TOTAL determinística (desempate matemático completo):
 * score → simScore → cadeia máxima → aberturas → poder → trio (lexicográfico).
 * Comps com nota IDÊNTICA nunca mais dependem da estabilidade do sort do
 * motor JS: mesma conta → mesma ordem, sempre (precisão absurda = até o
 * EMPATE é resolvido por regra explícita, não por acaso).
 */
export function cmpDominusResult(a: DominusResult, b: DominusResult): number {
  if (b.score !== a.score) return b.score - a.score
  const sa = a.simScore || 0
  const sb = b.simScore || 0
  if (sb !== sa) return sb - sa
  if (b.metrics.maxChain !== a.metrics.maxChain) return b.metrics.maxChain - a.metrics.maxChain
  if (b.chainCount !== a.chainCount) return b.chainCount - a.chainCount
  if (b.powerAvg !== a.powerAvg) return b.powerAvg - a.powerAvg
  const ka = [...a.memberIds].sort().join('+')
  const kb = [...b.memberIds].sort().join('+')
  if (ka !== kb) return ka < kb ? -1 : 1
  return a.leaderId < b.leaderId ? -1 : a.leaderId > b.leaderId ? 1 : 0
}

// ---------------- v7.40 — VALIDAÇÃO CRUZADA CONTRA O META (confiabilidade) ----------------
// O engine provou equivalência mecânica (proof-engine, 11M+ asserções); o que falta
// é CALIBRAÇÃO: o ranking que ele produz bate com as comps TOP conhecidas da
// comunidade? A validação é uma PROVA, não opinião — para cada cenário das comps
// curadas, roda a busca EXAUSTIVA completa com o CATÁLOGO INTEIRO como pool
// (todos os ninjas do banco, sem filtro de conta — "servidor privado") e mede:
//   1. RANK da comp curada na busca livre (em que posição ela aparece no ranking);
//   2. NOTA da comp curada medida com núcleo travado (core-lock — a comp em si,
//      mesmíssima simulação determinística) contra a Nº1 da busca livre.
// Determinístico: mesma conta → mesma resposta, sempre.
export interface MetaProbeFormation {
  id: string; name: string; scenario: string; leaderId: string; memberIds: string[]
}
export interface MetaProbeRow {
  id: string
  name: string
  scenarioId: string
  /** Posição (1-based) na busca LIVRE do cenário — null = fora do top `limit`. */
  rank: number | null
  /** Tamanho do ranking consultado na busca livre. */
  limit: number
  /** Nota de simulação da comp medida com o núcleo travado (0 = não mediu). */
  lockedSim: number
  /** Nota de simulação da Nº1 da busca livre — a régua do cenário. */
  topSim: number
  /** lockedSim/topSim em % — 100 = a comp curada empata a Nº1. */
  gapPct: number
  /** Todos os membros existem no banco (sem kit = impossível ranquear). */
  known: boolean
}
export interface MetaProbeScenario {
  scenarioId: string
  poolReceived: number
  poolKept: number
  triosTested: number
  simsRun: number
  ms: number
}
export interface MetaProbeReport {
  rows: MetaProbeRow[]
  hitsTop10: number
  hitsTop20: number
  total: number
  /** Catálogo inteiro que entrou na busca (352 — sem filtro de conta). */
  poolSize: number
  scenarios: MetaProbeScenario[]
  ms: number
}

/**
 * Valida o motor contra formações conhecidas da comunidade.
 * `curated` aceita CURATED_FORMATIONS (campo extra `scenario: 'all'` é ignorado
 * com rank null — cenário inexistente não tem régua).
 */
export async function validateAgainstMeta(
  account: DominusAccount,
  curated: MetaProbeFormation[],
  opts: { limit?: number; onProgress?: (doneScenarios: number, ofScenarios: number, label: string) => void } = {},
): Promise<MetaProbeReport> {
  const limit = opts.limit ?? 30
  const t0 = Date.now()
  const poolIds = NINJAS.map(n => n.id)
  // agrupa por cenário (ordem de primeira aparição) — UMA busca livre por cenário
  const byScenario = new Map<string, MetaProbeFormation[]>()
  for (const f of curated) {
    if (!f.scenario || f.scenario === 'all') continue
    const arr = byScenario.get(f.scenario) || []
    arr.push(f)
    byScenario.set(f.scenario, arr)
  }
  const rows: MetaProbeRow[] = []
  const scenarios: MetaProbeScenario[] = []
  let done = 0
  const of = byScenario.size
  for (const [scId, formations] of byScenario) {
    const sc = SCENARIOS.find(s => s.id === scId)
    if (!sc) {
      for (const f of formations) {
        rows.push({ id: f.id, name: f.name, scenarioId: scId, rank: null, limit, lockedSim: 0, topSim: 0, gapPct: 0, known: f.memberIds.every(id => NINJA_BY_ID[id]) })
      }
      continue
    }
    opts.onProgress?.(done, of, `${sc.icon} ${sc.name} — busca exaustiva com o catálogo inteiro`)
    // (1) BUSCA LIVRE com o catálogo inteiro — o ranking oficial do engine
    const results = await optimizeDominus(poolIds, sc, limit, 'auto', account)
    const st: MetaProbeScenario = {
      scenarioId: scId,
      poolReceived: RUN_STATS.poolReceived,
      poolKept: RUN_STATS.poolKept,
      triosTested: RUN_STATS.triosTested,
      simsRun: RUN_STATS.simsRun,
      ms: RUN_STATS.msElapsed,
    }
    scenarios.push(st)
    const topSim = results[0]?.simScore ?? 0
    // (2) cada comp curada: rank na busca livre + nota própria (core-lock)
    for (const f of formations) {
      const key = [...f.memberIds].sort().join('+')
      const idx = results.findIndex(r => r.leaderId === f.leaderId && [...r.memberIds].sort().join('+') === key)
      let lockedSim = 0
      try {
        const locked = await optimizeDominus(poolIds, sc, 2, 'auto', account, undefined, { coreIds: f.memberIds, leaderId: f.leaderId })
        lockedSim = locked[0]?.simScore ?? 0
      } catch { lockedSim = 0 }
      rows.push({
        id: f.id,
        name: f.name,
        scenarioId: scId,
        rank: idx >= 0 ? idx + 1 : null,
        limit,
        lockedSim,
        topSim,
        gapPct: topSim > 0 ? Math.round((lockedSim / topSim) * 100) : 0,
        known: f.memberIds.every(id => NINJA_BY_ID[id]),
      })
    }
    done++
  }
  const hitsTop10 = rows.filter(r => r.rank !== null && r.rank <= 10).length
  const hitsTop20 = rows.filter(r => r.rank !== null && r.rank <= 20).length
  return { rows, hitsTop10, hitsTop20, total: rows.length, poolSize: poolIds.length, scenarios, ms: Date.now() - t0 }
}

export const DEFAULT_CFG = DEFAULT_LEADER_CFG
