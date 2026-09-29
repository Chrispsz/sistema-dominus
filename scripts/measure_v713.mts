// v7.13 — AUDITORIA "TESTA TUDO": as builds estão perfeitas dadas as condições?
// Para cada masmorra de farm (Gato/Lobo/Phantom) × modo (NÍVEIS 5t / INFINITO 10t):
//   1. comp da comunidade com núcleo TRAVADO + lacunas do pool (igual ao VS COMUNIDADE)
//   2. busca LIVRE do engine na mesma conta
//   3. veredito por número + invariantes (SEM CLONE, teto de turnos)
// Condições: PASS A = conta de teste (pool QA, main 40) · PASS B = roster completo.
import { optimizeDominus, unlockedAtLevel, DEFAULT_ACCOUNT, RUN_STATS } from '../src/lib/dominus'
import { SCENARIOS, NINJAS, BASE_CHAR_BY_ID } from '../src/lib/nol'
import cc from '../src/data/community_comps.json'

const OWNED_QA = ['209', '212', 'AD0031', 'AD0006', 'AD0065', '136', '158', '112', '206', '73', '174', '58', '61', '1', '2', '3']
const ALL = NINJAS.map(n => n.id)

const accQA = (inf: boolean) => ({
  ...DEFAULT_ACCOUNT, mainLevel: 40, unlocked: unlockedAtLevel(40),
  petId: 'auto', petVariant: -1, farmInfinite: inf,
})
const accFull = (inf: boolean) => ({
  ...DEFAULT_ACCOUNT, mainLevel: 60, unlocked: unlockedAtLevel(60),
  petId: 'auto', petVariant: -1, farmInfinite: inf,
})

let failures = 0
const assert = (cond: boolean, msg: string) => {
  if (!cond) { failures++; console.log(`   ❌ FALHA: ${msg}`) }
}
const name = (id: string) => NINJAS.find(x => x.id === id)?.namePt ?? id
const fmt = (v: number) => v >= 1000 ? Math.round(v).toLocaleString('pt-BR') : v.toFixed(1)

type Member = { id: string | null; pt: string }
type Tier = { label: string; mainId: string | null; members: Member[]; summon: string }
type Dungeon = { id: string; pt: string; scenarioHint: string; tiers: Tier[] }
const DUNGEONS = (cc as { dungeons: Dungeon[] }).dungeons

let winsFree = 0, winsVideo = 0, ties = 0

async function runPass(passLabel: string, pool: string[], acc: (inf: boolean) => ReturnType<typeof accQA>, scenarios: string[]) {
  console.log('\n' + '═'.repeat(78))
  console.log(`${passLabel} · pool ${pool.length} ninjas`)
  for (const scId of scenarios) {
    const sc = SCENARIOS.find(s => s.id === scId)!
    const dungeon = DUNGEONS.find(d => d.scenarioHint === scId)!
    console.log('\n' + '─'.repeat(78))
    console.log(`${sc.icon} ${dungeon.pt.toUpperCase()} (${sc.name})`)
    for (const inf of [false, true]) {
      const account = acc(inf)
      const modo = inf ? '♾️ INFINITO (10 turnos, boss volta — score máx)' : '📙 NÍVEIS (5 turnos — destruir o chefe)'
      console.log(`\n  ${modo}`)
      const livre = await optimizeDominus(pool, sc, 3, 'auto', account)
      const freeBest = livre[0]?.simScore ?? 0
      // invariantes da busca livre
      assert(livre.length > 0, `${dungeon.id} inf=${inf}: busca livre retornou resultados`)
      for (const r of livre) {
        const keys = r.memberIds.map(id => BASE_CHAR_BY_ID[id])
        assert(new Set(keys).size === keys.length, `${dungeon.id} inf=${inf}: SEM CLONE violado na busca livre [${r.memberIds.join(',')}]`)
        if (inf) assert((r.sim?.rounds ?? 0) <= 10, `${dungeon.id}: INFINITO passou de 10 turnos`)
        else assert((r.sim?.rounds ?? 0) <= 5, `${dungeon.id}: NÍVEIS passou do teto de 5 turnos (${r.sim?.rounds})`)
      }
      for (const tier of dungeon.tiers) {
        const locked = [...new Set(tier.members.filter(m => m.id && pool.includes(m.id)).map(m => m.id!))]
        if (locked.length === 0) {
          console.log(`     · ${tier.label}: nenhum membro do núcleo no pool — não mensurável (como na UI)`)
          continue
        }
        const res = await optimizeDominus(pool, sc, 1, 'auto', account, undefined,
          { coreIds: locked, leaderId: tier.mainId || undefined })
        const top = res[0]
        assert(!!top, `${dungeon.id}/${tier.label} inf=${inf}: core-lock sem resultado`)
        if (!top) continue
        const keys = top.memberIds.map(id => BASE_CHAR_BY_ID[id])
        assert(new Set(keys).size === keys.length, `SEM CLONE violado no core-lock ${dungeon.id}/${tier.label}: [${top.memberIds.join(',')}]`)
        locked.forEach(id => assert(top.memberIds.includes(id), `núcleo travado ${id} sumiu em ${dungeon.id}/${tier.label}`))
        const s = top.simScore
        const gapIds = tier.members.filter(m => !m.id || !pool.includes(m.id)).map(m => m.pt)
        const fillNames = top.memberIds.filter(id => !locked.includes(id)).map(name)
        const verdict = s > freeBest ? '🏆 vídeo GANHA' : (Math.abs(s - freeBest) < 0.5 ? '🤝 EMPATE' : '⚡ DOMINUS melhor')
        if (s > freeBest + 0.5) winsVideo++
        else if (s < freeBest - 0.5) winsFree++
        else ties++
        console.log(`     · ${tier.label.padEnd(16)} vídeo ${fmt(s).padStart(8)} vs livre ${fmt(freeBest).padStart(8)} → ${verdict} (${(s - freeBest >= 0 ? '+' : '')}${fmt(s - freeBest)})` +
          (gapIds.length ? ` · lacunas [${gapIds.join(', ')}] ← ${fillNames.join(' + ')}` : ''))
      }
      console.log(`     ▸ livre nº1: Main ${livre[0]?.leaderId} + ${livre[0]?.memberIds.map(name).join(' + ')} → ${fmt(freeBest)} (${livre[0]?.sim?.rounds} rodadas)`)
    }
  }
}

// PASS A — condições da conta de teste (espelho da conta do usuário no QA)
await runPass('PASS A · CONTA DE TESTE (main 40, pool do usuário)', OWNED_QA, accQA, ['fukuru', 'abWolves', 'phantom'])

// PASS B — roster COMPLETO: o vídeo segue atrás mesmo com tudo liberado?
console.log('\n' + '═'.repeat(78))
console.log('PASS B · ROSTRO COMPLETO (346) — foco no card que o usuário olhou (Lobo Intermediário)')
{
  const sc = SCENARIOS.find(s => s.id === 'abWolves')!
  const dungeon = DUNGEONS.find(d => d.scenarioHint === 'abWolves')!
  const tier = dungeon.tiers.find(t => t.label === 'Intermediário')!
  for (const inf of [false, true]) {
    const account = accFull(inf)
    const livre = await optimizeDominus(ALL, sc, 2, 'auto', account)
    const freeBest = livre[0]?.simScore ?? 0
    const locked = [...new Set(tier.members.filter(m => m.id && ALL.includes(m.id)).map(m => m.id!))]
    const res = await optimizeDominus(ALL, sc, 1, 'auto', account, undefined, { coreIds: locked })
    const top = res[0]
    const s = top?.simScore ?? 0
    console.log(`  ${inf ? '♾️ INFINITO' : '📙 NÍVEIS'}: vídeo [${locked.map(name).join(' + ')}] ${fmt(s)} vs livre ${fmt(freeBest)} → ${s > freeBest ? '🏆 vídeo' : '⚡ DOMINUS'} (${(s - freeBest).toFixed(1)})`)
    console.log(`     livre nº1: Main ${livre[0]?.leaderId} + ${livre[0]?.memberIds.map(name).join(' + ')} · ${livre[0]?.sim?.rounds} rodadas`)
    const keys = (top?.memberIds ?? []).map(id => BASE_CHAR_BY_ID[id])
    assert(new Set(keys).size === keys.length, 'PASS B: SEM CLONE violado no core-lock')
  }
}

console.log('\n' + '═'.repeat(78))
console.log(`PLACAR GLOBAL (tiers mensuráveis): ⚡ DOMINUS melhor em ${winsFree} · 🏆 vídeo melhor em ${winsVideo} · 🤝 empate ${ties}`)
console.log(`📊 BUSCA total desta auditoria: ${RUN_STATS.simsRun.toLocaleString('pt-BR')} batalhas simuladas`)
console.log(failures === 0 ? '🏁 AUDITORIA OK — zero invariantes violados' : `💥 ${failures} invariantes violados`)
process.exit(failures === 0 ? 0 : 1)
