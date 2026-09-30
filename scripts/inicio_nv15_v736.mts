// ============================================================
// DOMINUS v7.36 — INÍCIO CRU: Main 15, SEM invocação nenhuma (petId 'none')
// Objetivo do jogador: derrotar tudo e avançar com máxima facilidade (up agressivo).
// Cenários: farm (campanha/ondas) · beginner (arena de iniciante) ·
//   exam (exame/bosses do caminho) · arena (duelo, referência).
// Robustez: nv20 (2º normal abre) para ver o salto.
// Uso: bun scripts/inicio_nv15_v736.mts
// ============================================================
import { SCENARIOS, LEADERS, NINJA_BY_ID } from '../src/lib/nol'
import type { Leader, LeaderCfg } from '../src/lib/nol'
import { optimizeDominus, unlockedAtLevel, DEFAULT_ACCOUNT, RUN_STATS, simLine } from '../src/lib/dominus'
import type { DominusResult } from '../src/lib/dominus'

const POOL = ['1', '2', '3', '6', '9', '10', '11', '12', '13', '14', '15', '16', '17', '34', '35']

// petId 'none' = "✗ Sem invocação" (ownedPets vazio cairia no BANCO INTEIRO — armadilha evitada)
const acc = (level: number) => ({
  ...DEFAULT_ACCOUNT,
  mainLevel: level,
  unlocked: unlockedAtLevel(level),
  petId: 'none' as const,
  petVariant: -1,
  farmInfinite: false,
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

function printRes(scId: string, res: DominusResult[]) {
  for (const [i, r] of res.entries()) {
    const l = LEADERS.find(x => x.id === r.leaderId)!
    const t = talentNames(l, r.cfg)
    const grades = r.memberIds.map(id => `${label(id)} [${gradeOf(id)}]`).join(' + ')
    const movs = r.order.map(o => `${o.name} Nº${o.cell}·mov${o.mov}`).join(', ')
    const b = r.breakdown
    const piso = r.chainMin != null ? ` (piso ${r.chainMin})` : ''
    const sim = r.sim ? simLine(scId, r.sim) : '—'
    console.log(`  #${i + 1} SCORE ${r.score} · SIM ${r.simScore} · PODER ${Math.round(r.powerAvg)} · Combo ${r.metrics.maxChain} · CC ${b.cc}`)
    console.log(`      ⚔️sim ${b.sim} · poder ${b.power} · cadeia ${b.combo} · cc ${b.cc} · utilidade ${b.utility} · 🧭${b.position} · chakra ${b.chakra}`)
    console.log(`      MAIN ${l.namePt} (Nº${r.leaderCell}·mov${r.leaderMov}) — mística ${t.m} · normal ${t.n} · chase ${t.c} · passivas ${t.pa}+${t.pb}`)
    console.log(`      MEMBROS: ${grades}`)
    console.log(`      🧭 ${movs}`)
    console.log(`      cadeia máx ${r.metrics.maxChain}${piso} · ${sim}`)
  }
}

for (const scId of ['farm', 'beginner', 'exam', 'arena']) {
  const sc = SCENARIOS.find(s => s.id === scId)!
  for (const level of [15, 20]) {
    const t0 = Date.now()
    const res = await optimizeDominus(POOL, sc, 5, 'auto', acc(level))
    console.log(`\n=== ${sc.icon} ${sc.name} · Main ${level} · SEM invocação · pool ${POOL.length}→mantidos ${RUN_STATS.poolKept} · ${Date.now() - t0}ms ===`)
    printRes(sc.id, res)
  }
}
