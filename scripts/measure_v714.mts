// v7.14 — AUDITORIA "MENMA ENCONTRADO" + INÍCIO DE CONTA
// O jogador revelou a identidade: "Menma" dos vídeos = Homem Mascarado (Caminho
// do Ninja) 神秘面具男[忍者之路] = AD0006 (kit completo no banco). As 2 vagas que
// eram lacuna ("✖ sem dados") agora travam o ninja REAL — re-medir o placar
// vídeo×engine e validar o modo INÍCIO DE CONTA (pool limitado + aquisições).
import { optimizeDominus, acquisitionVerdicts, unlockedAtLevel, DEFAULT_ACCOUNT, RUN_STATS } from '../src/lib/dominus'
import { SCENARIOS, NINJAS, NINJA_BY_ID, BASE_CHAR_BY_ID } from '../src/lib/nol'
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
const accEarly = (inf: boolean) => ({
  ...DEFAULT_ACCOUNT, mainLevel: 25, unlocked: unlockedAtLevel(25),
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

// ---- CHECAGEM MENMA: nenhuma vaga "Menma" pode ficar sem id agora ----
console.log('═'.repeat(78))
console.log('CHECK 0 · MENMA = AD0006 (Homem Mascarado · Caminho do Ninja)')
for (const d of DUNGEONS) {
  for (const t of d.tiers) {
    const m = t.members.find(x => x.pt === 'Menma')
    if (m) {
      assert(m.id === 'AD0006', `${d.id}/${t.label}: Menma deveria estar resolvido para AD0006 (got ${m.id})`)
      const n = NINJA_BY_ID['AD0006']
      console.log(`   ✅ ${d.id}/${t.label}: "Menma" → ${n.namePt} [${n.grade}·${n.element}] — 神秘面具男[忍者之路], kit 大螺旋轮虞 + 九面兽 no banco`)
    }
  }
}

let winsFree = 0, winsVideo = 0, ties = 0

async function runPass(passLabel: string, pool: string[], acc: (inf: boolean) => ReturnType<typeof accQA>, scenarios: string[], verbose = true) {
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
        if (verbose) console.log(`     · ${tier.label.padEnd(16)} vídeo ${fmt(s).padStart(8)} vs livre ${fmt(freeBest).padStart(8)} → ${verdict} (${(s - freeBest >= 0 ? '+' : '')}${fmt(s - freeBest)})` +
          (gapIds.length ? ` · lacunas [${gapIds.join(', ')}] ← ${fillNames.join(' + ')}` : ''))
      }
      if (verbose) console.log(`     ▸ livre nº1: Main ${livre[0]?.leaderId} + ${livre[0]?.memberIds.map(name).join(' + ')} → ${fmt(freeBest)} (${livre[0]?.sim?.rounds} rodadas)`)
    }
  }
}

// PASS A — conta de teste (espelho da conta do usuário no QA) — AGORA com Menma travado
await runPass('PASS A · CONTA DE TESTE (main 40, pool do usuário, Menma = AD0006 TRAVADO)', OWNED_QA, accQA, ['fukuru', 'abWolves', 'phantom'])

// PASS B — roster COMPLETO, foco no card que o usuário olhou (Lobo Intermediário)
console.log('\n' + '═'.repeat(78))
console.log('PASS B · ROSTRO COMPLETO (346) — Lobo Intermediário com o ninja REAL do vídeo')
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

// PASS C — INÍCIO DE CONTA: pool LIMITADO (8 ninhas de entrada) × os 3 cenários de farm × 2 modos.
// É o caso do usuário: "comps no início onde se tem ninjas limitados vão ajudar a
// farmar recursos desde cedo e dar uma segurada de pegar alguns ninjas S e já ir direto nos SS".
console.log('\n' + '═'.repeat(78))
{
  const starters = ['1', '2', '3']
  const cheapAB = NINJAS.filter(n => (n.grade === 'A' || n.grade === 'B'))
    .sort((a, b) => (a.stats.attack + a.stats.ninjutsu) - (b.stats.attack + b.stats.ninjutsu))
    .slice(0, 6).map(n => n.id)
  const earlyPool = [...new Set([...starters, ...cheapAB])]
  console.log(`PASS C · INÍCIO DE CONTA (main 25, pool de ${earlyPool.length} ninjas de entrada)`)
  console.log(`   pool: ${earlyPool.map(name).join(', ')}`)
  for (const scId of ['fukuru', 'abWolves', 'phantom']) {
    const sc = SCENARIOS.find(s => s.id === scId)!
    for (const inf of [false, true]) {
      const account = accEarly(inf)
      const res = await optimizeDominus(earlyPool, sc, 3, 'auto', account)
      assert(res.length > 0, `início de conta ${scId} inf=${inf}: engine retornou comps mesmo com pool de ${earlyPool.length}`)
      for (const r of res) {
        const keys = r.memberIds.map(id => BASE_CHAR_BY_ID[id])
        assert(new Set(keys).size === keys.length, `início ${scId}: SEM CLONE violado [${r.memberIds.join(',')}]`)
        if (inf) assert((r.sim?.rounds ?? 0) <= 10, `início ${scId}: INFINITO passou de 10 turnos`)
        else assert((r.sim?.rounds ?? 0) <= 5, `início ${scId}: NÍVEIS passou de 5 turnos`)
      }
      // 🎯 aquisições: a ponte do pool limitado para os primeiros S/SS
      const acq = await acquisitionVerdicts(earlyPool, sc, account, res)
      assert(acq.length > 0, `início de conta ${scId} inf=${inf}: acquisitionVerdicts vazio`)
      assert(acq.every(a => !earlyPool.includes(a.id)), `início ${scId}: aquisição já possuída apareceu`)
      assert(acq.every(a => a.gain > 0), `início ${scId}: aquisição com ganho negativo`)
      if (inf) {
        console.log(`   🎯 ${sc.icon} INFINITO — contrate nesta ordem:`)
        for (const a of acq.slice(0, 4)) {
          console.log(`      ${a.amplifier ? '⚡' : '·'} ${a.name.split(' (')[0]} [${a.grade}] +${fmt(a.gain)}${a.saturated ? ' ⤴ curva crua' : ''} (${fmt(a.baseScore)} → ${fmt(a.bestScore)}) via ${a.via.join(' + ')}`)
        }
      }
    }
  }
  // determinismo das aquisições
  const sc = SCENARIOS.find(s => s.id === 'fukuru')!
  const account = accEarly(false)
  const res = await optimizeDominus(earlyPool, sc, 3, 'auto', account)
  const a1 = await acquisitionVerdicts(earlyPool, sc, account, res)
  const a2 = await acquisitionVerdicts(earlyPool, sc, account, res)
  assert(JSON.stringify(a1) === JSON.stringify(a2), 'início de conta: aquisições determinísticas (2 rodadas idênticas)')
}

console.log('\n' + '═'.repeat(78))
console.log(`PLACAR GLOBAL (tiers mensuráveis): ⚡ DOMINUS melhor em ${winsFree} · 🏆 vídeo melhor em ${winsVideo} · 🤝 empate ${ties}`)
console.log(`📊 BUSCA total desta auditoria: ${RUN_STATS.simsRun.toLocaleString('pt-BR')} batalhas simuladas`)
console.log(failures === 0 ? '🏁 AUDITORIA v7.14 OK — zero invariantes violados' : `💥 ${failures} invariantes violados`)
process.exit(failures === 0 ? 0 : 1)
