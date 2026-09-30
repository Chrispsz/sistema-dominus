// ============================================================
// DOMINUS v7.36 — LOJA DE NINJAS (rotativa diária) — os 10 S visíveis
// nos prints do jogador (tabs S, preços 3/8 📜 por compra de 20 frags).
// Conta: Main 15, SEM invocação, pool dos 15 marcados. farm/arena/exam.
// Uso: bun scripts/loja_rotativa_v736.mts
// ============================================================
import { SCENARIOS, LEADERS, NINJA_BY_ID } from '../src/lib/nol'
import { optimizeDominus, unlockedAtLevel, DEFAULT_ACCOUNT } from '../src/lib/dominus'

const BASE = ['1', '2', '3', '6', '9', '10', '11', '12', '13', '14', '15', '16', '17', '34', '35']
const CAND: Record<string, { nome: string; preco: number }> = {
  'AD0012': { nome: 'Fudō (不动)', preco: 3 },
  'AD0016': { nome: 'Biwa Jūzō [Akatsuki]', preco: 3 },
  'AD0022': { nome: 'Neji [Ano Novo]', preco: 3 },
  'AD0026': { nome: 'Dan Katō [Edo]', preco: 3 },
  'AD0032': { nome: 'Pakura [Edo]', preco: 3 },
  'AD0014': { nome: 'Fuen (不缘)', preco: 8 },
  'AD0019': { nome: 'Shin [Edo]', preco: 8 },
  'AD0024': { nome: 'Sakura [Gelo]', preco: 8 },
  'AD0030': { nome: 'Kakuzu [Mascárade]', preco: 8 },
  'AD0035': { nome: 'Ino [Fada]', preco: 8 },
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
  if (recId) {
    const rec = DELTA[recId] ?? (DELTA[recId] = { farm: 0, arena: 0, exam: 0 })
    rec[scId as 'farm' | 'arena' | 'exam'] = b.score
  }
}

console.log('================ BASELINE (pool 15, Main 15, sem invocação) ================')
const BL: Record<string, number> = {}
for (const scId of ['farm', 'arena', 'exam']) {
  const sc = SCENARIOS.find(s => s.id === scId)!
  const res = await optimizeDominus(BASE, sc, 1, 'auto', acc(15))
  BL[scId] = res[0].score
}
console.log(`  baseline: farm ${BL.farm} · arena ${BL.arena} · exam ${BL.exam}`)

for (const [id, info] of Object.entries(CAND)) {
  console.log(`\n================ + ${info.nome} (${id}) — ${info.preco}📜/compra ================`)
  for (const scId of ['farm', 'arena', 'exam']) {
    await run(scId, [...BASE, id], scId, 15, [id], id)
  }
}

// custo total: 20 frags/compra · S = 80 frags → 4 compras (se 60 frags → 3 compras, -25%)
console.log('\n================ TABELA: valor por 📜 (4 compras = 4× preço diário) ================')
console.log(`baseline farm/arena/exam = ${BL.farm}/${BL.arena}/${BL.exam}`)
const linhas = Object.entries(CAND).map(([id, info]) => {
  const d = DELTA[id] ?? { farm: 0, arena: 0, exam: 0 }
  const df = d.farm - BL.farm, da = d.arena - BL.arena, de = d.exam - BL.exam
  const soma = df + da + de
  const custo80 = info.preco * 4
  const eff = soma / custo80
  return { nome: info.nome, preco: info.preco, df, da, de, soma, custo80, eff }
})
linhas.sort((a, b) => b.eff - a.eff)
for (const r of linhas) {
  console.log(`  ${r.nome.padEnd(26)} ${r.preco}📜/dia · ${r.custo80}📜 total · Δ ${r.df}/+${r.da}/+${r.de} · Σ ${String(r.soma).padStart(3)} · ${r.eff.toFixed(2)} Σ/📜`)
}
console.log('  --- referências ---')
console.log('  Han [5 Caudas] Σ 78 (se girar na loja: 32📜 → 2.44 Σ/📜) · Guy [Portão] Σ 50 (32📜 → 1.56)')
console.log('  Hinata (CDN) Σ 56 por 30-60 selos · Menma Σ 96 por 220 selos · Mū Σ 48 por 220')
console.log('  Chōji [Shippuden] Σ 1 nesta conta — e custa 1960 CUPONS (980×2), moeda separada: NÃO comprar')
