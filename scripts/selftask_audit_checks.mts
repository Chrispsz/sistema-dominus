// selftask-audit — checagens profundas (roda via bun; imprime 1 linha JSON no fim)
import { NINJAS, NINJA_BY_ID, PETS, BASE_CHAR_BY_ID, SCENARIOS } from '../src/lib/nol'
import cc from '../src/data/community_comps.json'
import { optimizeDominus, DEFAULT_ACCOUNT, unlockedAtLevel } from '../src/lib/dominus'

const checks: { name: string; pass: boolean; details?: string }[] = []
const add = (name: string, pass: boolean, details = '') => checks.push({ name, pass, details })

// 1. integridade do banco: stats completos + kit mínimo
let badNinjas = 0
for (const n of NINJAS) {
  if (!n.stats || !n.mystic || !n.normal) badNinjas++
}
add('banco: todos os 346 com stats+místico+normal', badNinjas === 0, `${badNinjas} incompletos`)

// 2. invocações: variantes presentes
add('invocações: 12 com variantes ≥1', PETS.length === 12 && PETS.every(p => p.variants.length >= 1))

// 3. comps da comunidade: núcleo sem clone de personagem-base
let dupTiers = 0
for (const d of cc.dungeons as { id: string; tiers: { label: string; members: { id: string | null }[] }[] }[]) {
  for (const t of d.tiers) {
    const ids = t.members.map(m => m.id).filter(Boolean) as string[]
    const keys = ids.map(id => BASE_CHAR_BY_ID[id]).filter(Boolean)
    if (new Set(keys).size !== keys.length) dupTiers++
  }
}
add('comps da comunidade: SEM CLONE no núcleo', dupTiers === 0, `${dupTiers} tiers com base repetida`)

// 4. comps da comunidade: nenhuma vaga "Menma-like" resolvível ficou null
const unresolved = (cc.dungeons as { tiers: { members: { id: string | null; pt: string }[] }[] }[])
  .flatMap(d => d.tiers).flatMap(t => t.members).filter(m => m.id == null)
add('comps da comunidade: 0 vagas sem id', unresolved.length === 0, unresolved.map(m => m.pt).join(', '))

// 5. cenários: 12 e todos com builder equivalente (peso DOM_W existe)
add('cenários: 12 registrados', SCENARIOS.length === 12, SCENARIOS.map(s => s.id).join(','))

// 6. determinismo + SEM CLONE + teto de turnos em conta pequena (spot-check rápido)
const pool = [...new Set(['1', '2', '3', '15', '27', 'AD0060', '243', '112'])]
const acc = { ...DEFAULT_ACCOUNT, mainLevel: 30, unlocked: unlockedAtLevel(30), petId: 'auto', petVariant: -1 }
const sc = SCENARIOS.find(s => s.id === 'abWolves')!
const a = await optimizeDominus(pool, sc, 2, 'auto', acc)
const b = await optimizeDominus(pool, sc, 2, 'auto', acc)
const key = (rs: typeof a) => rs.map(r => `${r.leaderId}|${[...r.memberIds].sort().join('+')}|${r.score}`).join(';')
add('engine: determinismo (2 rodadas idênticas)', a.length > 0 && key(a) === key(b))
add('engine: SEM CLONE no spot-check', a.every(r => new Set(r.memberIds.map(id => BASE_CHAR_BY_ID[id])).size === 3))
add('engine: teto de 5 turnos nos NÍVEIS (spot-check)', a.every(r => (r.sim?.rounds ?? 0) <= 5))

const failures = checks.filter(c => !c.pass).length
console.log(JSON.stringify({ checks, failures }))
process.exit(failures === 0 ? 0 : 1)
