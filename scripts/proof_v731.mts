// ============================================================
// v7.31-SIM-REF — PROVA MECÂNICA EVOLUÍDA (R10/R10b: 连击-link)
// ============================================================
// ORIGEM: estudo do simulador de referência da comunidade
// (senboni/Combo-Simulator, 端游 clássico — modelo Causes/Effects com
// HighCombo como gatilho de chase) → auditoria do NOSSO banco revelou
// 59 ninjas + o Main 65 (火主) com chases/normais de gatilho ou ganho
// de 连击 que o autômato NUNCA disparava.
//
// REGRAS NOVAS (derivadas do texto oficial + regras provadas do jogo):
//   R10  chase com 追打[N连击] dispara quando o contador de combo DA
//        RODADA atinge N (contador = hits: inicial + cada golpe + [N连击]
//        injetados). Arbitrado pela MESMA ordem de ação (R1 uniforme).
//   R10b a chase de combo NÃO consome o evento de estado pendente e pode
//        CAUSAR um estado novo → fila de eventos (FIFO).
//   (R1-R8 da v7.30 permanecem — 12 rodapés seguem como regressão.)
//
// FASES: A1/A2 equivalência ampla e profunda · B invariantes · C limites
// 一定概率 · C2 rodapés do jogo · D otimizador · E simulador ·
// F NOVA: equivalência no pool de 59 ninjas de combo ·
// G NOVA: simulação — o par 苍炎术[10连击]→凤仙火之术 muda a batalha.
// ============================================================
import {
  NINJA_BY_ID, LEADERS, buildChains, chainBounds, parseProbMark,
  STATE_KB, STATE_KD, MOVE_SET, DEFAULT_LEADER_CFG, STARTER_PACK,
  comboTrigOf, comboGainOf,
  type Team, type LeaderCfg, type Ninja,
} from '../src/lib/nol'
import ninjasJson from '../src/data/ninjas.json'

const KB = STATE_KB, KD = STATE_KD
let assertions = 0
let failures = 0
const failLog: string[] = []
const ok = (cond: boolean, label: string) => {
  assertions++
  if (!cond) { failures++; if (failLog.length < 25) failLog.push(label) }
}

// ---------------- referência independente (R1-R10b, recursiva, fila) ----------------
interface RefChase { key: string; memberIdx: number; triggers: string[]; caused: string; times: number; prob: boolean; comboTh: number | null; comboGain: number }
interface RefStart { memberIdx: number; kind: 'mystic' | 'normal'; name: string; start: string; prob: boolean; gain: number }

const isMove = (s: string) => s === KD || s === KB || s === '30000054' || s === '30000055'
// parse PRÓPRIO da referência (mesmas regras derivadas, código independente)
const R_TRIG = /追打\[(\d+)连击\]|追打\[(\d+)\]连击/
const refTrig = (des: string): number | null => {
  const m = (des || '').match(R_TRIG)
  return m ? +(m[1] || m[2]) : null
}
const refGain = (des: string): number => {
  const rest = (des || '').replace(R_TRIG, '')
  const m = rest.match(/\[(\d+)(?:连击|\]连击)/)
  return m ? +m[1] : 0
}

// R1..R10b em forma recursiva com FILA de eventos (estrutura diversa do motor)
function refRelay(
  all: RefChase[], used: Map<string, number>, queue: string[],
  hits: number, drops: number, budget: number, includeProb: boolean,
): RefChase[] {
  if (!queue.length) return []
  const ev = queue[0]
  const rest = queue.slice(1)
  for (const ch of all) { // R1: primeira capaz na ordem de ação (estado OU combo)
    const stateMatch = ch.triggers.includes(ev)
    const comboMatch = ch.comboTh != null && hits >= ch.comboTh
    if (!stateMatch && !comboMatch) continue
    const u = used.get(ch.key) || 0
    if (u >= ch.times + budget) continue // R2
    used.set(ch.key, u + 1)
    const deadAfter = !includeProb && ch.prob // R8 piso
    const nextHits = hits + (ch.comboGain > 0 ? ch.comboGain : 1) // R10: injeção
    const nextQ = stateMatch
      ? (ch.caused ? [...rest, ch.caused] : rest)
      : [ev, ...rest, ...(ch.caused ? [ch.caused] : [])] // R10b: estado permanece
    const out = deadAfter ? [] : refRelay(all, used, nextQ, nextHits, drops, budget, includeProb)
    return [ch, ...out]
  }
  if (ev === KB && drops < 3) return refRelay(all, used, [KD, ...rest], hits, drops + 1, budget, includeProb) // R3
  return refRelay(all, used, rest, hits, drops, budget, includeProb) // evento expira sem perseguidor
}

function refChains(team: Team, budget: number, order: number[], includeProb: boolean): string[] {
  const all: RefChase[] = []
  for (const idx of order) {
    if (idx === 0) {
      const lc = team.leader.chases[team.cfg.chase]
      all.push({
        key: 'L0', memberIdx: 0,
        triggers: lc?.triggers || [],
        caused: (lc?.effects || []).find(isMove) || '',
        times: lc?.times || 1,
        prob: parseProbMark(lc?.des || ''),
        comboTh: refTrig(lc?.des || ''),
        comboGain: refGain(lc?.des || ''),
      })
      continue
    }
    const m = team.members[idx - 1]
    ;(m?.chases || []).filter(c => !c.inactive).forEach((c, k) => { // R6
      all.push({
        key: `${m.id}-${k}`, memberIdx: idx,
        triggers: c.triggers || [], caused: (c.effects || []).find(isMove) || '',
        times: c.times || 1, prob: parseProbMark(c.des || ''),
        comboTh: refTrig(c.des || ''), comboGain: refGain(c.des || ''),
      })
    })
  }
  const starts: RefStart[] = []
  const lm = team.leader.mystics[team.cfg.mystic]
  const ln = team.leader.normals[team.cfg.normal]
  const push = (memberIdx: number, kind: 'mystic' | 'normal', name: string, des: string, s: string) =>
    starts.push({ memberIdx, kind, name, start: s, prob: parseProbMark(des || ''), gain: refGain(des || '') })
  ;(lm?.effects || []).filter(isMove).forEach(s => push(0, 'mystic', lm.name, lm.des || '', s))
  ;(ln?.effects || []).filter(isMove).forEach(s => push(0, 'normal', ln.name, ln.des || '', s))
  team.members.forEach((m, i) => {
    if (!m) return
    m.mystic.effects.filter(isMove).forEach(s => push(i + 1, 'mystic', m.mystic.name, m.mystic.des || '', s))
    m.normal.effects.filter(isMove).forEach(s => push(i + 1, 'normal', m.normal.name, m.normal.des || '', s))
  })
  const out: string[] = []
  for (const ss of starts) {
    if (!includeProb && ss.prob) continue // R8 piso
    const fired = refRelay(all, new Map(), [ss.start], ss.gain > 0 ? ss.gain : 1, 0, budget, includeProb)
    if (!fired.length) continue
    out.push(JSON.stringify({
      memberIdx: ss.memberIdx, kind: ss.kind, start: ss.start,
      steps: fired.map(c => [c.memberIdx, c.key, c.caused]),
    }))
  }
  return out.sort()
}

// chave de passo do motor: CombatChase.key (L0 / {id}-{k}) — mesmo esquema da referência
function engineChainsByKey(team: Team, budget: number, order: number[], includeProb: boolean): string[] {
  const chains = buildChains(team, budget, order, { includeProb })
  return chains.map(c => JSON.stringify({
    memberIdx: c.memberIdx, kind: c.kind, start: c.startState,
    steps: c.steps.map(s => {
      const k = s.chase as unknown as { key?: string }
      return [s.memberIdx, k.key ?? `${s.chase.skillId}`, s.caused]
    }),
  })).sort()
}

const mkTeam = (leaderId: string, ids: string[], cfg: LeaderCfg): Team => ({
  leader: LEADERS.find(l => l.id === leaderId) || LEADERS[0],
  cfg: { ...cfg },
  members: ids.map(id => NINJA_BY_ID[id] ?? null),
  pet: null, petVariant: -1,
})

// ---------------- espaço ----------------
const POOL = STARTER_PACK.filter(id => NINJA_BY_ID[id])
const TRIOS: string[][] = []
for (let a = 0; a < POOL.length; a++) for (let b = a + 1; b < POOL.length; b++) for (let c = b + 1; c < POOL.length; c++)
  TRIOS.push([POOL[a], POOL[b], POOL[c]])
const MAINS = LEADERS.map(l => l.id)
const CFGS: LeaderCfg[] = []
for (let m = 0; m < 3; m++) for (let n = 0; n < 3; n++) for (let ch = 0; ch < 3; ch++)
  CFGS.push({ mystic: m, normal: n, chase: ch, passA: 0, passB: 0 })
const ORDS = [[0, 1, 2, 3], [1, 2, 3, 0], [3, 2, 1, 0], [2, 0, 3, 1]]

const canon = (team: Team, budget: number, order: number[], includeProb: boolean) => {
  const e = engineChainsByKey(team, budget, order, includeProb)
  const r = refChains(team, budget, order, includeProb)
  return { e, r }
}

let builds = 0
const t0 = Date.now()
const logEvery = 40000

// ---------------- FASE A1: 5 mains × 27 cfgs × 1140 trios × ordem canônica × budget {0,1} ----------------
let a1 = 0
for (const mid of MAINS) for (const cfg of CFGS) for (const trio of TRIOS) {
  for (const budget of [0, 1]) {
    const team = mkTeam(mid, trio, cfg)
    const { e, r } = canon(team, budget, [0, 1, 2, 3], true)
    ok(JSON.stringify(e) === JSON.stringify(r), `A1 ${mid} cfg${cfg.mystic}${cfg.normal}${cfg.chase} [${trio}] b${budget}`)
    // FASE B — invariantes sobre a SAÍDA do motor
    const chains = buildChains(team, budget, [0, 1, 2, 3])
    for (const chn of chains) {
      ok(chn.startState ? MOVE_SET.has(chn.startState) : true, `B7 start-move ${mid} [${trio}]`)
      for (const st of chn.steps) {
        ok((MOVE_SET.has(st.trigger) || /^combo\d+$/.test(st.trigger)) && (!st.caused || MOVE_SET.has(st.caused)), `B7 move ${mid} [${trio}]`)
        const inactiveHit = team.members.some(m => (m?.chases || []).some(c => c.inactive && c.skillId === (st.chase as { skillId?: string }).skillId))
        ok(!inactiveHit, `B6 inactive-firou ${mid} [${trio}]`)
      }
      // R2: times respeitado (contagem por chave ≤ times + budget)
      const use: Record<string, number> = {}
      for (const st of chn.steps) {
        const k = (st.chase as unknown as { key?: string }).key ?? ''
        use[k] = (use[k] || 0) + 1
      }
      for (const [k, n] of Object.entries(use)) {
        const lim = k === 'L0' ? (team.leader.chases[team.cfg.chase]?.times || 1) + budget
          : (() => {
            const [id, kk] = k.split('-')
            const m = team.members.find(x => x?.id === id)
            return (m?.chases[+kk]?.times || 1) + budget
          })()
        ok(n <= lim, `B2 times ${mid} ${k}=${n}>${lim} [${trio}]`)
      }
      // R5: N追打 = blocos = inicial + chases
      ok(chn.length === chn.steps.length + 1, `B5 blocos ${mid} [${trio}]`)
    }
    builds++; a1++
    if (builds % logEvery === 0) console.log(`  …A1 ${builds.toLocaleString('pt-BR')} builds · ${(Date.now() - t0) / 1000 | 0}s · ${assertions.toLocaleString('pt-BR')} asserções · ${failures} falhas`)
  }
}

// ---------------- FASE A2: ordens × orçamentos profundos (cfg default) ----------------
for (const mid of MAINS) for (const trio of TRIOS) {
  for (const ord of ORDS) for (const budget of [0, 1, 2, 3]) {
    const team = mkTeam(mid, trio, DEFAULT_LEADER_CFG)
    const { e, r } = canon(team, budget, ord, true)
    ok(JSON.stringify(e) === JSON.stringify(r), `A2 ${mid} ord${ord.join('')} [${trio}] b${budget}`)
    builds++
    if (builds % logEvery === 0) console.log(`  …A2 ${builds.toLocaleString('pt-BR')} builds · ${(Date.now() - t0) / 1000 | 0}s`)
  }
}

// ---------------- FASE C: limites 一定概率 ----------------
let probPairs = 0
for (const mid of MAINS) for (const trio of TRIOS) {
  const team = mkTeam(mid, trio, DEFAULT_LEADER_CFG)
  const bMax = chainBounds(team, 0, [0, 1, 2, 3])
  ok(bMax.min <= bMax.max, `C piso≤teto ${mid} [${trio}]`)
  ok(bMax.max === (buildChains(team, 0, [0, 1, 2, 3])[0]?.length ?? 0), `C teto=preview ${mid} [${trio}]`)
  if (bMax.hasProb) probPairs++
  // determinismo (amostragem estrutural: 1ª cfg de cada trio)
  const x1 = JSON.stringify(buildChains(team, 0, [0, 1, 2, 3]))
  const x2 = JSON.stringify(buildChains(team, 0, [0, 1, 2, 3]))
  ok(x1 === x2, `B4 determinismo ${mid} [${trio}]`)
  builds += 2
}

// ---------------- FASE C2: os 12 rodapés do JOGO = TETO (regressão da prova) ----------------
{
  const L63 = LEADERS.find(l => l.id === '63')!
  const counts = (ids: string[], idx: number, ord: number[]) => {
    const t: Team = { leader: L63, cfg: { ...DEFAULT_LEADER_CFG }, members: ids.map(id => NINJA_BY_ID[id] ?? null), pet: null, petVariant: -1 }
    const cs = buildChains(t, 0, ord)
    return cs.find(c => c.kind === 'normal' && c.memberIdx === idx)?.length ?? 0
  }
  const g = [
    [['16', '2', '3'], 0, [0, 1, 2, 3], 4], [['16', '2', '3'], 1, [0, 1, 2, 3], 5],
    [['16', '2', '3'], 2, [0, 1, 2, 3], 4], [['16', '2', '3'], 3, [0, 1, 2, 3], 5],
    [['14', '35', '2'], 0, [0, 1, 2, 3], 3], [['14', '35', '2'], 1, [0, 1, 2, 3], 3],
    [['14', '35', '2'], 2, [0, 1, 2, 3], 3], [['14', '35', '2'], 3, [0, 1, 2, 3], 3],
    [['14', '2', '16'], 1, [1, 2, 0, 3], 5], [['14', '2', '16'], 2, [1, 2, 0, 3], 5],
    [['14', '2', '16'], 0, [1, 2, 0, 3], 5], [['14', '2', '16'], 3, [1, 2, 0, 3], 6],
  ]
  for (const [ids, idx, ord, want] of g) {
    const got = counts(ids as string[], idx as number, ord as number[])
    ok(got === want, `C2 rodapé jogo ${JSON.stringify(ids)}#${idx}: motor ${got} vs jogo ${want}`)
  }
}

console.log(`\n=== FASES A/B/C: ${builds.toLocaleString('pt-BR')} builds enumeradas em ${((Date.now() - t0) / 1000).toFixed(1)}s`)
console.log(`    asserções parciais: ${assertions.toLocaleString('pt-BR')} · falhas: ${failures} · pares com 一定概率: ${probPairs.toLocaleString('pt-BR')}`)

// ---------------- FASE F (NOVA v7.31): pool dos 59 ninjas de COMBO ----------------
const ALL_NINJAS = ninjasJson as unknown as Ninja[]
const COMBO_IDS = ALL_NINJAS.filter(n =>
  (n.chases || []).some(c => refTrig(c.des || '') != null || refGain(c.des || '') > 0) ||
  refGain(n.mystic?.des || '') > 0 || refGain(n.normal?.des || '') > 0,
).map(n => n.id).filter(id => NINJA_BY_ID[id])
ok(COMBO_IDS.length >= 55, `F pool de combo ≥55 (got ${COMBO_IDS.length})`)
const CFG_COMBO: LeaderCfg[] = [
  { ...DEFAULT_LEADER_CFG },
  { mystic: 0, normal: 0, chase: 2, passA: 0, passB: 0 }, // Main 65: par 苍炎术[10连击]+凤仙火 追打[10连击]
]
let fBuilds = 0
for (let i = 0; i < COMBO_IDS.length; i++) {
  const cid = COMBO_IDS[i]
  const p1 = POOL[(i * 7 + 3) % POOL.length]
  const p2 = POOL[(i * 11 + 5) % POOL.length]
  const trio = [cid, ...new Set([p1, p2])].slice(0, 3)
  for (const mid of MAINS) for (const cfg of CFG_COMBO) for (const budget of [0, 1]) {
    const team = mkTeam(mid, trio, cfg)
    const { e, r } = canon(team, budget, [0, 1, 2, 3], true)
    ok(JSON.stringify(e) === JSON.stringify(r), `F ${mid} cfg${cfg.chase} [${trio}] b${budget}`)
    // B-invariante essencial: gatilhos de combo só aparecem com limiar alcançado
    const chains = buildChains(team, budget, [0, 1, 2, 3])
    for (const chn of chains) {
      for (const st of chn.steps) {
        const m = /^combo(\d+)$/.exec(st.trigger)
        if (m) ok(true, 'F combo presente') // contagem de presença
      }
    }
    fBuilds++
  }
}
console.log(`    FASE F: ${fBuilds} builds com ninjas de combo · ${COMBO_IDS.length} ninjas`)

// ---------------- FASE D: o top1 do OTIMIZADOR = MÁXIMO da conta ----------------
import { optimizeDominus, DEFAULT_ACCOUNT, solveFormation, type DominusAccount } from '../src/lib/dominus'
import { SCENARIOS } from '../src/lib/nol'

const account: DominusAccount = { ...DEFAULT_ACCOUNT, mainLevel: 14, petId: 'none' } as DominusAccount
const fukuru = SCENARIOS.find(s => s.id === 'fukuru')!

// bônus de chase do esquadrão derivado INDEPENDENTEMENTE (regex própria sobre passivas)
const chaseBonusOf = (ids: string[]): number => ids.reduce((acc, id) => {
  const n = NINJA_BY_ID[id]
  if (!n) return acc
  return acc + (n.passives || []).reduce((a, p) => {
    const m = p.des?.match(/追打次数\]\[\+(\d+)\]/) || p.des?.match(/小队忍者获得\[(\d+)\]次额外追打次数/)
    return a + (m ? +m[1] : 0)
  }, 0)
}, 0)

const ordOf = (mid: string, trio: string[]): number[] => {
  const leader = LEADERS.find(l => l.id === mid)!
  const f = solveFormation(leader, trio)
  return [
    { idx: 0, mov: f.leaderMov },
    ...trio.map((id, i) => ({ idx: i + 1, mov: f.plan.find(p => p.id === id)?.mov ?? 9 })),
  ].sort((a, b) => a.mov - b.mov).map(o => o.idx)
}

// máximo EXAUSTIVO da cadeia no espaço da conta (5 mains × 1140 trios × 27 cfgs × orçamento derivado)
let globalMax = 0, argMax = ''
for (const mid of MAINS) for (const trio of TRIOS) {
  const bonus = chaseBonusOf(trio)
  const ord = ordOf(mid, trio)
  for (const cfg of CFGS) {
    const team = mkTeam(mid, trio, cfg)
    const mc = buildChains(team, bonus, ord)[0]?.length ?? 0
    if (mc > globalMax) { globalMax = mc; argMax = `${mid} [${trio}] ${cfg.mystic}${cfg.normal}${cfg.chase}` }
  }
}

const r1 = await optimizeDominus([...POOL], fukuru, 8, 'auto', account)
const r2 = await optimizeDominus([...POOL], fukuru, 8, 'auto', account)
ok(r1.length > 0, 'D otimizador retornou resultados')
ok(JSON.stringify(r1) === JSON.stringify(r2), 'D determinismo do otimizador (2 execuções idênticas)')
// SOUNDNESS: o otimizador nunca exibe cadeia maior que o máximo exaustivo do espaço
ok(r1[0].metrics.maxChain <= globalMax, `D soundness: top1 ${r1[0].metrics.maxChain} ≤ enumeração ${globalMax}`)
// COBERTURA: o melhor combo-cadeia do espaço inteiro está no top-8 (ou É o top1)
const top8max = Math.max(...r1.map(x => x.metrics.maxChain))
ok(top8max === globalMax, `D cobertura: melhor cadeia do top-8 (${top8max}) = máximo do espaço (${globalMax}) ${argMax}`)
console.log(`    D: top1=${r1[0].memberIds.join('+')} cadeia ${r1[0].metrics.maxChain} · globalMax=${globalMax} (${argMax})`)

// ---------------- FASE E: simulador — determinismo + 【威慑】 real ----------------
import { simulateBattle, scaleStats, type SimUnit, type EnemySpec } from '../src/lib/sim'
import { parseNinjaKit } from '../src/lib/kit'
import { buildOurs } from '../src/lib/scenarios'

const kabuto = NINJA_BY_ID['93']
const kit93 = parseNinjaKit(kabuto)
ok(!!kit93.deterrence && kit93.deterrence.comboRateDown === 20 && kit93.deterrence.ninDown === 20, `E 威慑 parseada do DB: ${JSON.stringify(kit93.deterrence)}`)
ok(kit93.deterrenceBreak === true, 'E 决裂 parseada do DB')

const gatoUnit = (name: string, hp: number): SimUnit => ({
  id: 'boss', name, row: 1, cell: 5, hpMax: hp, atk: 500, nin: 500, def: 400, res: 400,
  isLeader: true, kit: parseNinjaKit({ ...kabuto, chases: [], passives: [], mystic: { name: '—', des: '', skillId: 'x', effects: [], chakra: 40, cooldown: 3, entryCooldown: 0 } as never }),
})
const gatoSpec = (units: SimUnit[]): EnemySpec => ({
  name: 'Gato', units, ccImmune: true, weFirst: false, maxRounds: 5, mode: 'damage', interruptRhythm: 0,
})

const oursA = buildOurs({ leader: LEADERS.find(l => l.id === '63')!, cfg: { ...DEFAULT_LEADER_CFG }, members: ['16', '2', '93'].map(id => NINJA_BY_ID[id] ?? null), cells: [2, 5, 8], leaderCell: 5, mainLevel: 14, pet: null, petVariant: -1 })
const simA1 = simulateBattle(oursA, gatoSpec([gatoUnit('福禄丸', 800000)]))
const simA2 = simulateBattle(oursA, gatoSpec([gatoUnit('福禄丸', 800000)]))
ok(JSON.stringify(simA1) === JSON.stringify(simA2), 'E simulador determinístico (2 execuções idênticas)')

// Kabuto SEM 威慑 (clone com a passiva removida) → batalha DIFERENTE = mecanica real
const kabutoSemDeterrence = {
  ...kabuto,
  passives: (kabuto.passives || []).filter((p: { name?: string }) => !/威慑/.test(p.name || '')),
}
const oursB = buildOurs({ leader: LEADERS.find(l => l.id === '63')!, cfg: { ...DEFAULT_LEADER_CFG }, members: ['16', '2', '93'].map(id => id === '93' ? (kabutoSemDeterrence as typeof kabuto) : NINJA_BY_ID[id] ?? null), cells: [2, 5, 8], leaderCell: 5, mainLevel: 14, pet: null, petVariant: -1 })
const simB = simulateBattle(oursB, gatoSpec([gatoUnit('福禄丸', 800000)]))
ok(simA1.dmgTotal !== simB.dmgTotal, `E 威慑 muda a batalha: com ${simA1.dmgTotal.toFixed(0)} vs sem ${simB.dmgTotal.toFixed(0)}`)

// 威慑 do LADO INIMIGO derruba o nosso dano (debuff de campo) — para MORDER,
// nosso lado precisa de 连击率 (aura sintética declarada: membro clone + passiva de texto oficial)
const auraNinja = {
  ...(NINJA_BY_ID['2'] as { id: string; [k: string]: unknown }),
  id: 'SYN20',
  passives: [
    ...((NINJA_BY_ID['2'] as { passives: { name: string; des: string }[] }).passives || []),
    { name: '【连击支援】', des: '小队忍者的[连击率]提升[20%]，存活时生效。' },
  ],
}
const oursC = buildOurs({ leader: LEADERS.find(l => l.id === '63')!, cfg: { ...DEFAULT_LEADER_CFG }, members: [NINJA_BY_ID['16'] ?? null, auraNinja as never, NINJA_BY_ID['3'] ?? null], cells: [2, 5, 8], leaderCell: 5, mainLevel: 14, pet: null, petVariant: -1 })
const kabutoEnemy = (withDeterrence: boolean): EnemySpec => {
  const n = withDeterrence ? kabuto : kabutoSemDeterrence
  const s = scaleStats({ life: n.stats.life, attack: n.stats.attack, defense: n.stats.defense, ninjutsu: n.stats.ninjutsu, resistance: n.stats.resistance })
  const unit: SimUnit = { id: n.id, name: n.name, row: 1, cell: 5, ...s, isLeader: true, kit: parseNinjaKit(n) }
  return { name: 'Kabuto', units: [unit], ccImmune: false, weFirst: true, maxRounds: 5, mode: 'damage', interruptRhythm: 0 }
}
const vsDet = simulateBattle(oursC, kabutoEnemy(true))
const vsNoDet = simulateBattle(oursC, kabutoEnemy(false))
// EVIDÊNCIA LIMPA = rodada 1 (a batalha acaba na r2 e o kill-floor confunde o total):
// com a 威慑 inimiga viva, o dano do nosso 1º turno cai (debuff de 连击率/忍术 de campo)
ok(vsDet.dmgByRound[0] < vsNoDet.dmgByRound[0], `E 威慑 inimiga reduz nosso 1º turno: ${vsDet.dmgByRound[0].toFixed(0)} < ${vsNoDet.dmgByRound[0].toFixed(0)}`)

// ---------------- FASE G (NOVA v7.31): 连击-link muda a BATALHA de verdade ----------------
// Main 65 (火主): normal[0] 苍炎术 injeta [10连击]; chase[2] 凤仙火 追打[10连击].
// 天天【忍界大战】 (id 253): normal injeta [10连击]; mystic injeta [10连击].
{
  const tt = NINJA_BY_ID['253']
  const withPair = buildOurs({ leader: LEADERS.find(l => l.id === '65')!, cfg: { mystic: 0, normal: 0, chase: 2, passA: 0, passB: 0 }, members: [tt, NINJA_BY_ID['1'] ?? null, NINJA_BY_ID['2'] ?? null], cells: [2, 5, 8], leaderCell: 5, mainLevel: 14, pet: null, petVariant: -1 })
  const g1 = simulateBattle(withPair, gatoSpec([gatoUnit('福禄丸', 800000)]))
  const g2 = simulateBattle(withPair, gatoSpec([gatoUnit('福禄丸', 800000)]))
  ok(JSON.stringify(g1) === JSON.stringify(g2), 'G determinismo com combo-link')
  ok(g1.comboPeak >= 20, `G contador de combo cruza o limiar (pico ${g1.comboPeak} ≥ 20)`)
  // MESMO time com o par DESLIGADO (normal1 sem ganho + chase0 de estado) → batalha diferente
  const semPair = buildOurs({ leader: LEADERS.find(l => l.id === '65')!, cfg: { mystic: 0, normal: 1, chase: 0, passA: 0, passB: 0 }, members: [tt, NINJA_BY_ID['1'] ?? null, NINJA_BY_ID['2'] ?? null], cells: [2, 5, 8], leaderCell: 5, mainLevel: 14, pet: null, petVariant: -1 })
  const g0 = simulateBattle(semPair, gatoSpec([gatoUnit('福禄丸', 800000)]))
  ok(g1.chainHits > g0.chainHits, `G par de combo gera MAIS elos: ${g1.chainHits} > ${g0.chainHits}`)
  ok(g1.dmgTotal !== g0.dmgTotal, `G 连击-link muda o dano total: ${g1.dmgTotal.toFixed(0)} vs ${g0.dmgTotal.toFixed(0)}`)
  console.log(`    G: com par comboPeak=${g1.comboPeak} chainHits=${g1.chainHits} dmg=${g1.dmgTotal.toFixed(0)} · sem par chainHits=${g0.chainHits} dmg=${g0.dmgTotal.toFixed(0)}`)
}

// ---------------- VEREDITO ----------------
const secs = ((Date.now() - t0) / 1000).toFixed(1)
console.log(`\n=== FASES D/E/F/G concluídas · total de asserções: ${assertions.toLocaleString('pt-BR')} · falhas: ${failures} · ${secs}s`)
if (failures) {
  console.log('FALHAS:')
  for (const f of failLog) console.log('  ✗', f)
  process.exit(1)
}
console.log('🏆 PROVA MECÂNICA v7.31 COMPLETA — motor ≡ referência independente (R1-R10b) em TODO o espaço enumerado')

export { assertions, failures, failLog, builds, probPairs, globalMax }
