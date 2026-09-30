// ============================================================
// DOMINUS v7.36 — ECONOMIA DO SELO AMARELO (moeda única):
// banner Hinata CDN (30-60) · baú SS (220) · loja nv50 S anteriores (60-80).
// Mede 13 candidatos (loja/rank/grátis) contra a conta do jogador:
// Main 15, SEM invocação, pool dos 15 marcados. Cenários farm/arena/exam.
// Uso: bun scripts/loja_selos_v736.mts
// ============================================================
import { SCENARIOS, LEADERS, NINJA_BY_ID } from '../src/lib/nol'
import type { LeaderCfg } from '../src/lib/nol'
import { optimizeDominus, unlockedAtLevel, DEFAULT_ACCOUNT } from '../src/lib/dominus'

const BASE = ['1', '2', '3', '6', '9', '10', '11', '12', '13', '14', '15', '16', '17', '34', '35']
const CAND: Record<string, { nome: string; nota: string }> = {
  '248': { nome: 'Hinata [Ninja World War]', nota: 'Raio · guias: "1º S obrigatório"' },
  '158': { nome: 'Darui', nota: 'Raio · rank-S GRÁTIS (melhor de graça)' },
  '67':  { nome: 'Naruto [Shippuden]', nota: 'Vento · clássico' },
  '97':  { nome: 'Sasuke [Shippuden]', nota: 'Raio · clássico' },
  '139': { nome: 'Sasuke [Selo Maldito II]', nota: 'Raio · clássico forte' },
  '51':  { nome: 'Sasuke [Selo Maldito]', nota: 'Raio' },
  '20':  { nome: 'Guy', nota: 'Raio' },
  '84':  { nome: 'Guy [Portão do Choque]', nota: 'Terra' },
  '136': { nome: 'Han [5 Caudas]', nota: 'Fogo · +1 chase pro time (amplificador)' },
  '77':  { nome: 'Gaara [Shippuden]', nota: 'Vento · GRÁTIS em servidor novo' },
  '18':  { nome: 'Asuma', nota: 'Vento · clássico de farm' },
  '110': { nome: 'Konan', nota: 'Vento' },
  '112': { nome: 'Chōji [Shippuden]', nota: 'GRAU A no banco · guias: "mais rende por fragmento"' },
}

const acc = (level: number) => ({
  ...DEFAULT_ACCOUNT, mainLevel: level, unlocked: unlockedAtLevel(level),
  petId: 'none' as const, petVariant: -1, farmInfinite: false,
})

const short = (id: string) => (NINJA_BY_ID[id]?.namePt ?? id).replace(/ \(Jovem\)/, '')
const star = (id: string, marks: Set<string>) => (marks.has(id) ? '★' : '') + short(id)

const DELTA: Record<string, { farm: number; arena: number; exam: number }> = {}

async function run(tag: string, pool: string[], scId: string, level: number, marks: string[], recId?: string) {
  const sc = SCENARIOS.find(s => s.id === scId)!
  const res = await optimizeDominus(pool, sc, 2, 'auto', acc(level))
  const markSet = new Set(marks)
  const b = res[0]
  const inTop = b.memberIds.filter(id => markSet.has(id)).map(id => CAND[id]?.nome ?? id)
  console.log(`  [${tag}] #1 SCORE ${b.score} · SIM ${b.simScore} · combo ${b.metrics.maxChain}${inTop.length ? ` · ★${inTop.join('+')} NO TIME` : ' · ★fora do top'}`)
  const l = LEADERS.find(x => x.id === b.leaderId)!
  const c = b.cfg
  console.log(`      ${l.namePt} Nº${b.leaderCell} (mist:${l.mystics[c.mystic]?.name} · chase:${l.chases[c.chase]?.name}) + ${b.memberIds.map(id => star(id, markSet)).join(' + ')}`)
  console.log(`      🧭 ${b.order.map(o => `${o.name} Nº${o.cell}·mov${o.mov}`).join(', ')}`)
  if (recId && scId in { farm: 1, arena: 1, exam: 1 }) {
    const rec = DELTA[recId] ?? (DELTA[recId] = { farm: 0, arena: 0, exam: 0 })
    const key = scId as 'farm' | 'arena' | 'exam'
    rec[key] = b.score
  }
}

// ---------- linha de base ----------
console.log('================ BASELINE (pool 15, Main 15, sem invocação) ================')
const BL: Record<string, number> = {}
for (const scId of ['farm', 'arena', 'exam']) {
  const sc = SCENARIOS.find(s => s.id === scId)!
  const res = await optimizeDominus(BASE, sc, 1, 'auto', acc(15))
  BL[scId] = res[0].score
  console.log(`  [base] ${scId}: SCORE ${res[0].score} · SIM ${res[0].simScore} · combo ${res[0].metrics.maxChain}`)
}
console.log(`  baseline: farm ${BL.farm} · arena ${BL.arena} · exam ${BL.exam}`)

// ---------- cada candidato isolado ----------
for (const [id, info] of Object.entries(CAND)) {
  console.log(`\n================ + ${info.nome} (${id}) — ${info.nota} ================`)
  for (const scId of ['farm', 'arena', 'exam']) {
    await run(scId, [...BASE, id], scId, 15, [id], id)
  }
}

// ---------- tabela de eficiência ----------
console.log('\n================ TABELA: Δ por selo amarelo (loja 60-80 / baú 220) ================')
console.log(`baseline farm/arena/exam = ${BL.farm}/${BL.arena}/${BL.exam}`)
const custos: Record<string, number> = { '248': 70, '158': 70, '67': 70, '97': 70, '139': 70, '51': 70, '20': 70, '84': 70, '136': 70, '77': 0, '18': 70, '110': 70, '112': 0, 'AD0005': 60, 'AD0006': 220, 'AD0001': 220 }
// 70 = média 60-80 (loja, preço exato não confirmado pelo jogador)
const medidos: Record<string, typeof DELTA[string]> = {}
for (const [id, d] of Object.entries(DELTA)) medidos[id] = d
const linhas = Object.entries(CAND).map(([id, info]) => {
  const d = DELTA[id] ?? { farm: 0, arena: 0, exam: 0 }
  const df = d.farm - BL.farm, da = d.arena - BL.arena, de = d.exam - BL.exam
  const soma = df + da + de
  const custo = custos[id] ?? 70
  const eff = custo > 0 ? (soma / custo).toFixed(2) : 'GRÁTIS'
  return { id, nome: info.nome, df, da, de, soma, custo, eff }
})
linhas.sort((a, b) => b.soma - a.soma)
for (const r of linhas) {
  console.log(`  ${r.nome.padEnd(28)} Δfarm ${String(r.df).padStart(3)} · Δarena ${String(r.da).padStart(3)} · Δexam ${String(r.de).padStart(3)} · Σ ${String(r.soma).padStart(3)} · ${r.custo ? `${r.custo} selos` : 'grátis/fragmento'} · ${r.eff} Σ/selo`)
}
// referências já medidas (runner anterior)
console.log('  --- referências v7.36 anteriores ---')
console.log('  Hinata (CDN) AD0005: Δ +11/+24/+21 · Σ 56 · 60 selos · ~0.93 Σ/selo')
console.log('  Hanabi (Fada) AD0003: Δ +15/+26/+16 · Σ 57 · ~10 SELOS PRETOS (moeda separada)')
console.log('  Menma AD0006: Δ +26/+37/+33 · Σ 96 · 220 selos · ~0.44 Σ/selo')
console.log('  Mū AD0001: Δ +17/+17/+14 · Σ 48 · 220 selos · ~0.22 Σ/selo')
