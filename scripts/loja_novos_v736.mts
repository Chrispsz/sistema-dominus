// ============================================================
// DOMINUS v7.36 — LOJA ROTATIVA: os 2 novos do 2º print do jogador
// (狩[秽土转生] AD0038 a 3📜 · 丸星古介 AD0040 a 8📜) + contagem final.
// Uso: bun scripts/loja_novos_v736.mts
// ============================================================
import { SCENARIOS, LEADERS, NINJA_BY_ID } from '../src/lib/nol'
import { optimizeDominus, unlockedAtLevel, DEFAULT_ACCOUNT } from '../src/lib/dominus'

const BASE = ['1', '2', '3', '6', '9', '10', '11', '12', '13', '14', '15', '16', '17', '34', '35']
const CAND: Record<string, { nome: string; preco: number }> = {
  'AD0038': { nome: 'Shū/Kari [Edo] (狩)', preco: 3 },
  'AD0040': { nome: 'Maruboshi Kosuke', preco: 8 },
}

const acc = (level: number) => ({
  ...DEFAULT_ACCOUNT, mainLevel: level, unlocked: unlockedAtLevel(level),
  petId: 'none' as const, petVariant: -1, farmInfinite: false,
})
const short = (id: string) => (NINJA_BY_ID[id]?.namePt ?? id).replace(/ \(Jovem\)/, '')
const star = (id: string, marks: Set<string>) => (marks.has(id) ? '★' : '') + short(id)

console.log('================ BASELINE ================')
const BL: Record<string, number> = {}
for (const scId of ['farm', 'arena', 'exam']) {
  const sc = SCENARIOS.find(s => s.id === scId)!
  const res = await optimizeDominus(BASE, sc, 1, 'auto', acc(15))
  BL[scId] = res[0].score
}
console.log(`  farm ${BL.farm} · arena ${BL.arena} · exam ${BL.exam}`)

for (const [id, info] of Object.entries(CAND)) {
  console.log(`\n================ + ${info.nome} (${id}) — ${info.preco}📜 ================`)
  const del: Record<string, number> = {}
  for (const scId of ['farm', 'arena', 'exam']) {
    const sc = SCENARIOS.find(s => s.id === scId)!
    const res = await optimizeDominus([...BASE, id], sc, 2, 'auto', acc(15))
    const b = res[0]
    del[scId] = b.score
    const marks = new Set([id])
    const inTop = b.memberIds.filter(x => marks.has(x)).length > 0
    const l = LEADERS.find(x => x.id === b.leaderId)!
    console.log(`  [${scId}] #1 SCORE ${b.score} · SIM ${b.simScore} · combo ${b.metrics.maxChain}${inTop ? ` · ★${info.nome} NO TIME` : ' · ★fora do top'}`)
    console.log(`      🧭 ${b.order.map(o => `${o.name} Nº${o.cell}·mov${o.mov}`).join(', ')}`)
  }
  const soma = del.farm - BL.farm + del.arena - BL.arena + del.exam - BL.exam
  const custo = info.preco * 4
  console.log(`  ⇒ Σ ${soma} · ${custo}📜 (80 frags) · ${(soma / custo).toFixed(2)} Σ/📜`)
}
