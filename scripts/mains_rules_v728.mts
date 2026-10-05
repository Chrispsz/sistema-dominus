// ============================================================
// v7.28-MAINS-REAIS — VALIDAÇÃO: os 5 prints 主角天赋→追打详情
// (29/09 20:57-21:03, um por Main) como asserções contra o motor.
//
// EVIDÊNCIA DIRETA (blocos lidos nos prints):
//  RAIO  [Main63(1手), 君麻呂50(2手), 卡卡西6(3手), 手鞠35(4手)] rodapé 5/6/6/5
//        cadeia do Main: 一闪(DER) → 雷光¹(FLB) → 吹飞(FLA) → 柳之舞(REP) → [queda] → 雷光²(FLB)
//  VENTO [手鞠41(1手), 兜32(2手), Main62(3手), 君麻呂50(4手)] rodapé 3/1/3/2
//        cadeia do Main: 旋风之舞(FLB) → 吹飞(FLA) → 柳之舞(REP)   [41 = Traje de Banho!]
//  ÁGUA  [手鞠41(1手), 兜32(2手), Main64(3手), 君麻呂50(4手)] rodapé 3/1/3/2
//        cadeia do Main: 短刀斩(FLB) → 吹飞(FLA) → 水龙弹(REP)   ← 水龙弹 persegue 大浮空!
//  FOGO  [君麻呂50(1手), 鸣人1(2手), Main65(3手), 手鞠41(4手)] rodapé 2/3/1/3
//        普攻起手 = 1追打 com REP inicial → PROVA: abertura NÃO sofre queda (R8)
//  TERRA [兜32(1手), 手鞠35(2手), Main66(3手), 君麻呂50(4手)] rodapé 4/4/5/5
//        cadeia do Main: 体术攻击(FLA) → 柳之舞(REP) → 岩拳术·坠(FLB) → 吹飞(FLA) → 柳之舞(REP)
//        ← 坠 persegue 击退! 柳之舞 2× (times=2) · rodapés do 兜/手鞠 = cadeias da MÍSTICA
// ============================================================
import { NINJA_BY_ID, LEADER_BY_ID, buildChains, DEFAULT_LEADER_CFG, type Team } from '../src/lib/nol'

let ok = 0, fail = 0
const check = (name: string, cond: boolean, detail = '') => {
  const good = cond
  good ? ok++ : fail++
  console.log(`${good ? '✓' : '✗ FAIL'} ${name}${!good ? ' — ' + detail : ''}`)
}

const mk = (leaderId: string, slots: (string | null)[], order: number[]): Team => ({
  leader: LEADER_BY_ID[leaderId],
  cfg: { ...DEFAULT_LEADER_CFG },
  members: slots.map(id => (id ? NINJA_BY_ID[id] ?? null : null)),
  pet: null, petVariant: -1,
})

// cadeia que abre com a NORMAL do ninja idx, como sequência de passos
const normalChain = (t: Team, order: number[], idx: number) => {
  const chains = buildChains(t, 0, order)
  return chains.find(c => c.memberIdx === idx && c.kind === 'normal')
}
const mysticChain = (t: Team, order: number[], idx: number) => {
  const chains = buildChains(t, 0, order)
  return chains.find(c => c.memberIdx === idx && c.kind === 'mystic')
}
const stepsOf = (c: ReturnType<typeof normalChain>) =>
  c ? c.steps.map(s => s.chase.name) : []
const lenOf = (c: ReturnType<typeof normalChain>) => c?.length ?? 0

// ===== RAIO (print 20:57) — fecha 100% com o dado atual =====
{
  const t = mk('63', ['50', '6', '35'], [0, 1, 2, 3])
  const m = normalChain(t, [0, 1, 2, 3], 0)
  check('RAIO Main 普攻起手 = 5', lenOf(m) === 5, `got ${lenOf(m)}`)
  check('RAIO Main passos = [雷光奈落剑,吹飞,柳之舞,雷光奈落剑]',
    JSON.stringify(stepsOf(m)) === JSON.stringify(['【雷光奈落剑】', '【风遁·吹飞】', '【尸骨脉·柳之舞】', '【雷光奈落剑】']),
    JSON.stringify(stepsOf(m)))
  check('RAIO 君麻呂 = 6', lenOf(normalChain(t, [0, 1, 2, 3], 1)) === 6)
  check('RAIO 卡卡西 = 6', lenOf(normalChain(t, [0, 1, 2, 3], 2)) === 6)
  check('RAIO 手鞠35 = 5', lenOf(normalChain(t, [0, 1, 2, 3], 3)) === 5)
}
// ===== VENTO (print 21:00:03) — Temari = 41 (Traje de Banho); ordem real: 41→兜→Main→君麻呂 =====
{
  const t = mk('62', ['41', '32', '50'], [1, 2, 0, 3])
  const m = normalChain(t, [1, 2, 0, 3], 0)
  check('VENTO Main 普攻起手 = 3', lenOf(m) === 3, `got ${lenOf(m)}`)
  check('VENTO Main passos = [吹飞(temari41), 柳之舞]',
    JSON.stringify(stepsOf(m)) === JSON.stringify(['【风遁·吹飞】', '【尸骨脉·柳之舞】']),
    JSON.stringify(stepsOf(m)))
  check('VENTO 手鞠41 = 3', lenOf(normalChain(t, [1, 2, 0, 3], 1)) === 3)
  check('VENTO 兜 = 1 (normal sem estado)', lenOf(normalChain(t, [1, 2, 0, 3], 2)) === 0)
  check('VENTO 君麻呂 = 2', lenOf(normalChain(t, [1, 2, 0, 3], 3)) === 2)
}
// ===== ÁGUA (print 21:00:57) — 水龙弹 persegue 大浮空 (print vence des) =====
{
  const t = mk('64', ['41', '32', '50'], [1, 2, 0, 3])
  const m = normalChain(t, [1, 2, 0, 3], 0)
  check('ÁGUA Main 普攻起手 = 3', lenOf(m) === 3, `got ${lenOf(m)}`)
  check('ÁGUA Main passos = [吹飞, 水龙弹之术]',
    JSON.stringify(stepsOf(m)) === JSON.stringify(['【风遁·吹飞】', '【水遁·水龙弹之术】']),
    JSON.stringify(stepsOf(m)))
  check('ÁGUA 水龙弹 causa 击退 (print)', m?.steps[1]?.caused === '30000056')
  check('ÁGUA 手鞠41 = 3', lenOf(normalChain(t, [1, 2, 0, 3], 1)) === 3)
  check('ÁGUA 兜 = 1', lenOf(normalChain(t, [1, 2, 0, 3], 2)) === 0)
  check('ÁGUA 君麻呂 = 2', lenOf(normalChain(t, [1, 2, 0, 3], 3)) === 2)
}
// ===== FOGO (print 21:01:59) — R8: abertura com REP NÃO cai =====
{
  const t = mk('65', ['50', '1', '41'], [1, 2, 0, 3])
  const m = normalChain(t, [1, 2, 0, 3], 0)
  check('FOGO Main 普攻起手 = 1 (REP não cai na abertura)', lenOf(m) === 0, `got len ${lenOf(m)} (0 = sem chase = 1 bloco)`)
  check('FOGO 鸣人 = 3 (起空脚 FLB→FLA)', lenOf(normalChain(t, [1, 2, 0, 3], 2)) === 3,
    `got ${lenOf(normalChain(t, [1, 2, 0, 3], 2))}`)
  check('FOGO 手鞠41 = 3', lenOf(normalChain(t, [1, 2, 0, 3], 3)) === 3)
  check('FOGO 君麻呂 = 2', lenOf(normalChain(t, [1, 2, 0, 3], 1)) === 2)
  const m2 = mysticChain(t, [1, 2, 0, 3], 0)
  check('FOGO Main 奥义起手 = 1 (mística sem estado)', lenOf(m2) === 0)
}
// ===== TERRA (print 21:03:27) — Kabuto = 93 (兜[疾风传], chase de limiar: não dispara por estado); 坠 persegue REP; 柳之舞 2× =====
{
  const t = mk('66', ['93', '35', '50'], [1, 2, 0, 3])
  const m = normalChain(t, [1, 2, 0, 3], 0)
  check('TERRA Main 普攻起手 = 5', lenOf(m) === 5, `got ${lenOf(m)}`)
  check('TERRA Main passos = [柳之舞, 岩拳术·坠, 吹飞, 柳之舞]',
    JSON.stringify(stepsOf(m)) === JSON.stringify(['【尸骨脉·柳之舞】', '【岩拳术·坠】', '【风遁·吹飞】', '【尸骨脉·柳之舞】']),
    JSON.stringify(stepsOf(m)))
  check('TERRA 岩拳术·坠 persegue 击退 (print)', m?.steps[1]?.trigger === '30000056')
  check('TERRA 君麻呂 = 5 (柳之舞 2×)', lenOf(normalChain(t, [1, 2, 0, 3], 3)) === 5)
  // rodapé do 兜93 (4) = cadeia da NORMAL dele (normal causa REP; a chase dele é de limiar — não dispara por estado)
  const kb = normalChain(t, [1, 2, 0, 3], 1)
  check('TERRA 兜93 = 4 (REP na abertura não cai; chase dele é de limiar)', lenOf(kb) === 4,
    `got ${lenOf(kb)} steps=${JSON.stringify(stepsOf(kb))}`)
  // rodapé da 手鞠35 (4): normal DER abre 1 (rep 3 com a chase do 兜 inactive? não: DER → ninguém) · mística REP abre 4
  const t35n = lenOf(normalChain(t, [1, 2, 0, 3], 2))
  const t35m = lenOf(mysticChain(t, [1, 2, 0, 3], 2))
  check('TERRA 手鞠35 rodapé 4 = mística (normal abre 1 bloco sem chase = 0)', t35n === 0 && t35m === 4,
    `normal=${t35n} mistica=${t35m}`)
}

// ===== REGRESSÃO v7.26: os 3 prints 追打详情 (contagens da NORMAL) =====
{
  const L63 = LEADER_BY_ID['63']
  const t1: Team = { leader: L63, cfg: { ...DEFAULT_LEADER_CFG }, members: ['16', '2', '3'].map(id => NINJA_BY_ID[id]!), pet: null, petVariant: -1 }
  check('IMG1 Main=4', lenOf(normalChain(t1, [0, 1, 2, 3], 0)) === 4)
  check('IMG1 Lee=5', lenOf(normalChain(t1, [0, 1, 2, 3], 1)) === 5)
  check('IMG1 Sasuke=4', lenOf(normalChain(t1, [0, 1, 2, 3], 2)) === 4)
  check('IMG1 Sakura=5', lenOf(normalChain(t1, [0, 1, 2, 3], 3)) === 5)
  const t2: Team = { leader: L63, cfg: { ...DEFAULT_LEADER_CFG }, members: ['14', '35', '2'].map(id => NINJA_BY_ID[id]!), pet: null, petVariant: -1 }
  check('IMG3 Main=3', lenOf(normalChain(t2, [0, 1, 2, 3], 0)) === 3)
  check('IMG3 Hinata=3', lenOf(normalChain(t2, [0, 1, 2, 3], 1)) === 3)
  check('IMG3 Temari35=3 (normal DER → 3)', lenOf(normalChain(t2, [0, 1, 2, 3], 2)) === 3)
  check('IMG3 Sasuke=3', lenOf(normalChain(t2, [0, 1, 2, 3], 3)) === 3)
  const t3: Team = { leader: L63, cfg: { ...DEFAULT_LEADER_CFG }, members: ['14', '2', '16'].map(id => NINJA_BY_ID[id]!), pet: null, petVariant: -1 }
  check('IMG5 Hinata=5', lenOf(normalChain(t3, [1, 2, 0, 3], 1)) === 5)
  check('IMG5 Sasuke=5', lenOf(normalChain(t3, [1, 2, 0, 3], 2)) === 5)
  check('IMG5 Main=5', lenOf(normalChain(t3, [1, 2, 0, 3], 0)) === 5)
  check('IMG5 Lee=6', lenOf(normalChain(t3, [1, 2, 0, 3], 3)) === 6)
}

console.log(`\n${ok} ok · ${fail} falhas ${fail === 0 ? '— OS 5 PRINTS FECHAM NO MOTOR ✔' : '— DIVERGÊNCIA ✗'}`)
process.exit(fail === 0 ? 0 : 1)
