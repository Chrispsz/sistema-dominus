// ============================================================
// DOMINUS v7.36 — COMPS DE INÍCIO IMEDIATO (conta nova)
// Pool = os 15 ninjas marcados com ✓ pelo jogador (posse real):
//   1 Naruto (Jovem) B · 2 Sasuke (Jovem) A · 3 Sakura (Jovem) B
//   6 Kakashi S · 9 Shikamaru A · 10 Chōji B · 11 Ino B · 12 Shino A
//   13 Kiba A · 14 Hinata B · 15 Neji A · 16 Rock Lee B · 17 Tenten B
//   34 Kankurō A · 35 Temari A
// Conta: Main nível 30 (padrão do engine) e 45 (robustez) · invocação:
//   SÓ o Gato Ninja (id 1) liberado ("não tem lobo, gato liberado").
// Cenários: farm (PvE/Eventos) · beginner (Conta Nova = arena de iniciante)
//   · arena (Duelo PvP, só comparação).
// Uso: bun scripts/inicio_imediato_v736.mts
// ============================================================
import { SCENARIOS, LEADERS, NINJA_BY_ID } from '../src/lib/nol'
import type { Leader, LeaderCfg } from '../src/lib/nol'
import { optimizeDominus, unlockedAtLevel, DEFAULT_ACCOUNT, RUN_STATS, simLine } from '../src/lib/dominus'
import type { DominusResult } from '../src/lib/dominus'

const POOL = ['1', '2', '3', '6', '9', '10', '11', '12', '13', '14', '15', '16', '17', '34', '35']

const acc = (level: number, pets: string[]) => ({
  ...DEFAULT_ACCOUNT,
  mainLevel: level,
  unlocked: unlockedAtLevel(level),
  petId: 'auto',
  petVariant: -1,
  ownedPets: pets,
  farmInfinite: false, // início = modo NÍVEIS (5 turnos)
})

const label = (id: string) => NINJA_BY_ID[id]?.namePt ?? id
const gradeOf = (id: string) => NINJA_BY_ID[id]?.grade ?? '?'

function talentNames(l: Leader, cfg: LeaderCfg) {
  return {
    m: l.mystics[cfg.mystic]?.name ?? '?',
    n: l.normals[cfg.normal]?.name ?? '?',
    c: l.chases[cfg.chase]?.name ?? '?',
    pa: l.passivesA[cfg.passA]?.name ?? '?',
    pb: l.passivesB[cfg.passB]?.name ?? '?',
  }
}

function printRes(scId: string, res: DominusResult[], tag: string) {
  for (const [i, r] of res.entries()) {
    const l = LEADERS.find(x => x.id === r.leaderId)!
    const t = talentNames(l, r.cfg)
    const grades = r.memberIds.map(id => `${label(id)} [${gradeOf(id)}]`).join(' + ')
    const movs = r.order.map(o => `${o.name} Nº${o.cell}·mov${o.mov}`).join(', ')
    const b = r.breakdown
    const piso = r.chainMin != null ? ` (piso ${r.chainMin})` : ''
    const sim = r.sim ? simLine(scId, r.sim) : '—'
    console.log(`  #${i + 1} [${tag}] SCORE ${r.score} · SIM ${r.simScore} · PODER ${Math.round(r.powerAvg)} · Combo ${r.metrics.maxChain} · CC ${b.cc}`)
    console.log(`      ⚔️sim ${b.sim} · poder ${b.power} · cadeia ${b.combo} · cc ${b.cc} · utilidade ${b.utility} · 🧭${b.position} · chakra ${b.chakra}${r.petName ? ` · inv ${r.petName}` : ''}`)
    console.log(`      MAIN ${l.namePt} (Nº${r.leaderCell}·mov${r.leaderMov}) — mística ${t.m} · normal ${t.n} · chase ${t.c} · passivas ${t.pa}+${t.pb}`)
    console.log(`      MEMBROS: ${grades}`)
    console.log(`      🧭 ${movs}`)
    console.log(`      cadeia máx ${r.metrics.maxChain}${piso} · ${sim}`)
    console.log(`      ${r.reasons.slice(0, 2).join(' · ')}`)
  }
}

// ---------- RODADA PRINCIPAL: só o Gato Ninja liberado (realidade da conta) ----------
for (const scId of ['farm', 'beginner', 'arena']) {
  const sc = SCENARIOS.find(s => s.id === scId)!
  for (const level of [30, 45]) {
    const t0 = Date.now()
    const res = await optimizeDominus(POOL, sc, 5, 'auto', acc(level, ['1']))
    console.log(`\n=== ${sc.icon} ${sc.name} · Main ${level} · pool ${POOL.length}→mantidos ${RUN_STATS.poolKept} · ${Date.now() - t0}ms · triplas ${RUN_STATS.triosTested} · sims ${RUN_STATS.simsRun} ===`)
    printRes(sc.id, res, `Gato · nv${level}`)
  }
}

// ---------- COMPARAÇÃO: banco completo de invocações (se um dia liberar tudo) ----------
for (const scId of ['farm', 'beginner']) {
  const sc = SCENARIOS.find(s => s.id === scId)!
  const t0 = Date.now()
  const res = await optimizeDominus(POOL, sc, 3, 'auto', acc(30, []))
  console.log(`\n=== ${sc.icon} ${sc.name} · Main 30 · invocações: BANCO INTEIRO (comparação) · ${Date.now() - t0}ms ===`)
  printRes(sc.id, res, 'banco · nv30')
}

// ---------- PISO ROBUSTO: Main 25 (antes do 2º talento) só para confirmar estabilidade ----------
{
  const sc = SCENARIOS.find(s => s.id === 'farm')!
  const res = await optimizeDominus(POOL, sc, 3, 'auto', acc(25, ['1']))
  console.log(`\n=== ${sc.icon} ${sc.name} · Main 25 (early absoluto) ===`)
  printRes(sc.id, res, 'Gato · nv25')
}
