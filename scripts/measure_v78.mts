// v7.8 — QUEBRA-CABEÇA PERFEITO nas masmorras de farm com roster completo:
// mede as comps da comunidade (tiers) vs a busca exaustiva livre, agora com
// Guruguru REAL (AD0031) e Genma (AD0006) no banco.
import { optimizeDominus } from '../src/lib/dominus'
import { SCENARIOS } from '../src/lib/nol'

const account = {
  mainLevel: 60,
  unlocked: { mystic: [true, true, true], normal: [true, true, true], chase: [true, true, true] },
  petId: 'auto', petVariant: -1,
}
// pool: meta do Gato N3 completo + iniciante + farm do Tio Jeffrey + elenco util
const POOL = ['209', '212', 'AD0031', 'AD0065', '136', '158', '112', '206', '73', '174', '58', '61', 'AD0006', '155', '248', '90']

const fmt = (r: { leaderId: string; memberIds: string[]; score: number }) =>
  `Main ${r.leaderId} + ${r.memberIds.join(' + ')} → ${r.score.toFixed(1)}`

async function medir(scId: string, label: string, cores: string[][]) {
  const sc = SCENARIOS.find(s => s.id === scId)!
  console.log('═'.repeat(72))
  console.log(`${label} (${sc.name})`)
  for (const core of cores) {
    const res = await optimizeDominus(POOL, sc, 1, 'auto', account, undefined, { coreIds: core })
    const top = res[0]
    if (!top) { console.log(`  núcleo [${core.join(',')}] — sem resultado`); continue }
    const temNucleo = core.every(c => top.memberIds.includes(c))
    console.log(`  🔒 [${core.join(' + ')}] → núcleo completo: ${temNucleo ? 'SIM' : 'NÃO'} · ${fmt(top)}`)
  }
  const livre = await optimizeDominus(POOL, sc, 2, 'auto', account)
  console.log(`  🆓 busca LIVRE (top ${livre.length}):`)
  livre.forEach((r, i) => console.log(`     ${i + 1}º ${fmt(r)}`))
  if (cores.length && livre[0]) {
    const resTrav = await optimizeDominus(POOL, sc, 1, 'auto', account, undefined, { coreIds: cores[0] })
    const diff = (resTrav[0]?.score ?? 0) - livre[0].score
    console.log(`  ⚖️ comunidade vs livre: ${diff >= 0 ? 'DOMINUS empata/supera' : 'livre supera em'} ${Math.abs(diff).toFixed(1)} pts`)
  }
}

await medir('fukuru', '🐱 GATO — meta N3 (Mū+Gengetsu+Guruguru REAL) e N1 (Kidōmaru+Han+Darui)', [
  ['209', '212', 'AD0031'],
  ['AD0065', '136', '158'],
])
await medir('abWolves', '🐺 LOBO — doutrina Gengetsu+Mū+White Zetsu(155)', [
  ['212', '209', '155'],
])
console.log('═'.repeat(72))
