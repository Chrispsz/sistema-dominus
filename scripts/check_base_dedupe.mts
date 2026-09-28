// v7.11 — checagem estática: comps curadas + comps da comunidade não repetem personagem-base
import { BASE_CHAR_BY_ID, CURATED_FORMATIONS } from '../src/lib/nol'
import cc from '../src/data/community_comps.json'

let bad = 0
for (const cf of CURATED_FORMATIONS as unknown as { name: string; memberIds: string[] }[]) {
  const keys = cf.memberIds.map(id => BASE_CHAR_BY_ID[id])
  if (new Set(keys).size !== keys.length) { bad++; console.log('CURATED dup:', cf.name, keys.join(',')) }
}
for (const d of (cc as unknown as { dungeons: { id: string; tiers: { label: string; members: { id: string | null }[] }[] }[] }).dungeons) {
  for (const t of d.tiers) {
    const ids = t.members.map(m => m.id).filter(Boolean) as string[]
    const keys = ids.map(id => BASE_CHAR_BY_ID[id])
    if (new Set(keys).size !== keys.length) { bad++; console.log('CC dup:', d.id, t.label, keys.join(',')) }
  }
}
console.log('violações em comps estáticas:', bad)
console.log('exemplos de chave-base: 170→' + BASE_CHAR_BY_ID['170'] + ' · AD0006→' + BASE_CHAR_BY_ID['AD0006'] + ' · 1→' + BASE_CHAR_BY_ID['1'] + ' · 198→' + BASE_CHAR_BY_ID['198'] + ' · 75→' + BASE_CHAR_BY_ID['75'] + ' · 6→' + BASE_CHAR_BY_ID['6'])
process.exit(bad ? 1 : 0)
