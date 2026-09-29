// Teste de fumaça do motor DOMINUS v6 — matemática absoluta + amplificadores
// Uso: bun scripts/test_engine.ts
import { NINJAS, SCENARIOS, BASE_CHAR_BY_ID, PETS } from '../src/lib/nol'
import { optimizeDominus, acquisitionVerdicts, DEFAULT_ACCOUNT, unlockedAtLevel, starterMainVerdicts, cmpDominusResult, RUN_STATS } from '../src/lib/dominus'

const all = NINJAS.map(n => n.id)
// v7.12: o toggle do Modo Infinito é 100% MANUAL — a conta do teste liga o
// Infinito explicitamente (a ausência do campo = NÍVEIS, 5 turnos).
const account = { ...DEFAULT_ACCOUNT, mainLevel: 60, unlocked: unlockedAtLevel(60), petId: 'auto', petVariant: -1, farmInfinite: true }

let failures = 0
const assert = (cond: boolean, msg: string) => {
  console.log(`${cond ? '✅' : '❌ FALHA:'} ${msg}`)
  if (!cond) failures++
}

for (const sc of SCENARIOS) {
  const t0 = Date.now()
  const res = await optimizeDominus(all, sc, 8, "auto", account)
  const ms = Date.now() - t0
  console.log(`\n=== ${sc.icon} ${sc.name} · ${ms}ms · pool ${all.length} · ${res.length} resultados ===`)
  assert(res.length > 0, `${sc.name}: retornou resultados`)
  assert(res.every(r => r.sim), `${sc.name}: todos os resultados têm simulação`)
  assert(res.every(r => r.plan.length === 3 && r.leaderCell >= 1 && r.leaderCell <= 9), `${sc.name}: formação com células oficiais 1-9`)
  assert(res.every(r => r.order.length === 4 && r.order.map(o => o.mov).join() === '1,2,3,4'), `${sc.name}: ordem de ação mov1→mov4 completa`)
  for (const r of res.slice(0, 5)) {
    const grades = r.memberIds.map(id => {
      const n = NINJAS.find(x => x.id === id)!
      return `${n.namePt.split(' (')[0]}[${n.grade}]`
    })
    const movs = r.order.map(o => `mov${o.mov}:${o.name.split(' (')[0]}#N${o.cell}`).join(' → ')
    console.log(
      `S${String(r.score).padStart(3)} SIM${String(r.simScore ?? 0).padStart(3)} 🔥${String(r.powerAvg).padStart(3)} ⛓️${r.metrics.maxChain}` +
      ` | ${r.leaderId} + ${grades.join(' + ')}${r.petName ? ' 🐾' + r.petName : ''}` +
      (r.carries.length ? ` ⭐${r.carries.length}` : ''),
    )
    console.log(`   🧭 ${movs}`)
  }
  console.log(`   ${res[0]?.reasons[0] ?? ''}`)
}

// Determinismo: 2 rodadas idênticas → ranking idêntico
const sc = SCENARIOS[0]
const a = await optimizeDominus(all, sc, 6, "auto", account)
const b = await optimizeDominus(all, sc, 6, "auto", account)
const keyA = a.map(r => `${r.leaderId}|${[...r.memberIds].sort().join('+')}|${r.score}`).join(';')
const keyB = b.map(r => `${r.leaderId}|${[...r.memberIds].sort().join('+')}|${r.score}`).join(';')
assert(keyA === keyB, 'DETERMINISMO: mesma entrada → mesmo ranking (resultado único e definitivo)')

// Invariante FUKURU×HAN: o amplificador de cadeia 汉[五尾人柱力] DEVE manter o
// núcleo dele no TETO do Gato (guia CN: "丰饶之间必备忍者" + Bilibili
// "招募丰饶必备五尾汉"). v7.9: modo real = MODO INFINITO de 10 turnos —
// com o roster COMPLETO de SS, o Genma assume o topo absoluto, mas o núcleo
// com Han fica a ~97% da nota livre (medido) — "必备" significa que a comp
// com ele NÃO perde praticamente nada. Regra: ≥95% da nota do topo livre.
const fk = SCENARIOS.find(s => s.id === 'fukuru')!
const fkRes = await optimizeDominus(all, fk, 8, "auto", account)
const fkNinja = (id: string) => NINJAS.find(x => x.id === id)!
console.log('\n=== FUKURU detalhado ===')
for (const r of fkRes.slice(0, 8)) {
  console.log(`S${r.score} | ${r.leaderId} + ${r.memberIds.map(id => `${fkNinja(id).namePt}[${fkNinja(id).grade}]`).join(' + ')} · ${r.reasons[0]}`)
}
const hanCore = await optimizeDominus(all, fk, 8, "auto", account, undefined, { coreIds: ['136'] })
const ratio = hanCore[0].score / Math.max(1, fkRes[0].score)
assert(ratio >= 0.95, `FUKURU×HAN: núcleo com 汉[五尾人柱力] a ${(ratio * 100).toFixed(1)}% do topo livre (mín 95% — 必备 segue valendo no Modo Infinito)`)
const withAmplifier = fkRes.slice(0, 8).filter(r => r.reasons.some(x => x.includes('chase') || x.includes('Salto dos Cinco Montes')))
assert(withAmplifier.length > 0, 'FUKURU: arquétipo amplificador (+N chase / Salto dos Cinco Montes) reconhecido nos reasons')
assert(fkRes[0].sim!.comboPeak >= 4, `FUKURU: pico de combo medido (${fkRes[0].sim!.comboPeak} hits)`)
assert(fkRes[0].sim!.enemyHpLostPct > 10, `FUKURU: dano real no gato (${fkRes[0].sim!.enemyHpLostPct.toFixed(1)}% do HP)`)

// Invariante de individualidade: carries T1 nunca expulsos quando o pool é cheio
const allTop = await optimizeDominus(all, SCENARIOS[0], 10, "auto", account)
const temCarry = allTop.some(r => r.carries.length > 0)
assert(temCarry, 'INDIVIDUALIDADE: carries do meta presentes no topo da arena')

// Invariante arena×Mascarado: 九面兽 (chase+1 pós-奥义 inimiga) não pode sumir do topo
const maskedTop = allTop.slice(0, 8).some(r => r.memberIds.includes('AD0006'))
assert(maskedTop, 'ARENA: Homem Mascarado (九面兽) segue no topo do PvP')

// v7: volume da busca (milhares e milhares de batalhas) reportado
console.log(`📊 BUSCA v7 — triplas×mains: ${RUN_STATS.triosTested.toLocaleString('pt-BR')} · sobreviventes: ${RUN_STATS.survivors.toLocaleString('pt-BR')} · configs de talento: ${RUN_STATS.configsSwept.toLocaleString('pt-BR')} · BATALHAS SIMULADAS: ${RUN_STATS.simsRun.toLocaleString('pt-BR')} · ${RUN_STATS.msElapsed}ms`)
assert(RUN_STATS.simsRun >= 20000, `MEGA BUSCA: ≥20 mil batalhas por busca (${RUN_STATS.simsRun.toLocaleString('pt-BR')})`)

// v7: talentos escolhidos respeitam os slots desbloqueados da conta
const acc60 = { ...DEFAULT_ACCOUNT, mainLevel: 60, unlocked: unlockedAtLevel(60), petId: 'auto', petVariant: -1 }
const arenaRes = await optimizeDominus(all, SCENARIOS[0], 8, "auto", acc60)
assert(arenaRes.length > 0 && arenaRes.every(r =>
  acc60.unlocked.mystic[r.cfg.mystic] && acc60.unlocked.normal[r.cfg.normal] && acc60.unlocked.chase[r.cfg.chase]),
  'TALENTOS: slots escolhidos estão desbloqueados no nível da conta')

// v7: veredito de MAIN INICIAL (conta nova) com notas kit data-driven
const starter = await starterMainVerdicts(all)
assert(starter.length >= 3 && starter[0].score > 0 && starter[0].notes.length > 0,
  `MAIN INICIAL: veredito kit (${starter[0]?.leaderId} · ${starter[0]?.notes.length} notas · score ${starter[0]?.score})`)

// v7.6: CORE-LOCK (VS COMUNIDADE) — núcleo travado aparece no resultado e a busca continua determinística
const ccPool = ['212', '209', '112', '158', '136', 'AD0065', 'AD0017', '206', '73', '174', '7', '58', '61', '155']
const ccAcc = { ...DEFAULT_ACCOUNT, mainLevel: 60, unlocked: unlockedAtLevel(60), petId: 'auto', petVariant: -1 }
const fukuruSc = SCENARIOS.find(s => s.id === 'fukuru')!
const ccFree = await optimizeDominus(ccPool, fukuruSc, 4, 'auto', ccAcc)
const ccLocked = await optimizeDominus(ccPool, fukuruSc, 4, 'auto', ccAcc, undefined, { coreIds: ['212', '209'], leaderId: '66' })
assert(ccFree.length > 0 && ccLocked.length > 0, 'CORE-LOCK: comp livre e travada retornam resultados')
assert(ccLocked.every(r => r.memberIds.includes('212') && r.memberIds.includes('209')),
  'CORE-LOCK: núcleo travado (Gengetsu + Mū) presente em TODOS os resultados')
const coreTop = ccLocked[0]!
console.log(`   ⚔️ CORE-LOCK top: ${coreTop.leaderId} + ${coreTop.memberIds.join('+')} · SIM ${coreTop.simScore.toFixed(1)} (livre: ${ccFree[0]!.simScore.toFixed(1)})`)

// v7.11: REGRA DO JOGO — o MESMO personagem não pode se repetir na equipe,
// nem em versões diferentes (2× Naruto é proibido; cartas ≠ personagem).
// Vale para a busca livre, para o core-lock E para TODOS os cenários.
let dupBases = 0
for (const sc of SCENARIOS) {
  const res = await optimizeDominus(all, sc, 8, 'auto', account)
  for (const r of res) {
    const keys = r.memberIds.map(id => BASE_CHAR_BY_ID[id])
    if (new Set(keys).size !== keys.length) dupBases++
  }
}
assert(dupBases === 0, `SEM CLONE: nenhuma comp repete personagem-base (${dupBases} violações em ${SCENARIOS.length} cenários)`)
const dupProbe = await optimizeDominus(['170', 'AD0006', '136', '58', '61'], SCENARIOS.find(s => s.id === 'arena')!, 8, 'auto', account)
assert(dupProbe.every(r => !(r.memberIds.includes('170') && r.memberIds.includes('AD0006'))),
  'SEM CLONE: probe 2× Homem Mascarado (170 + AD0006) nunca aparece junto — o caso do usuário')

// v7.12: TOGGLE MANUAL dos turnos — NÍVEIS = 5 turnos · INFINITO = 10 turnos.
// Sem automático por nível: quem manda é o campo farmInfinite da conta.
const fkNiv = await optimizeDominus(all, fk, 5, 'auto', { ...account, farmInfinite: false })
assert(fkNiv.length > 0 && fkNiv.every(r => r.sim && r.sim.rounds <= 5),
  `TURNOS NÍVEIS: gato simulado com teto de 5 turnos (${fkNiv[0]?.sim?.rounds ?? '?'} rodadas no topo)`)
const fkInf = await optimizeDominus(all, fk, 5, 'auto', { ...account, farmInfinite: true })
assert(fkInf.length > 0 && fkInf.every(r => r.sim && r.sim.rounds === 10),
  `TURNOS INFINITO: gato VOLTA e a batalha vai até o turno 10 (${fkInf[0]?.sim?.rounds ?? '?'} rodadas no topo)`)
const wolfNiv = await optimizeDominus(all, SCENARIOS.find(s => s.id === 'abWolves')!, 3, 'auto', { ...account, farmInfinite: false })
const phantNiv = await optimizeDominus(all, SCENARIOS.find(s => s.id === 'phantom')!, 3, 'auto', { ...account, farmInfinite: false })
assert(wolfNiv.every(r => r.sim && r.sim.rounds <= 5) && phantNiv.every(r => r.sim && r.sim.rounds <= 5),
  'TURNOS NÍVEIS: Lobo e Phantom também respeitam o teto de 5 turnos')

// v7.13: BURACO DE REFINAMENTO FECHADO — a busca livre deve alcançar (ou superar)
// QUALQUER comp de núcleo travado na MESMA conta. Caso real medido: Gato Infinito,
// pool de teste — a busca livre parava em 196.0 enquanto o core-lock media 200.0
// (Han+Darui+Jiraiya com o Mestre do Fogo), porque o trio tinha heurística média e
// ficava fora do corte de finalistas (nunca recebia posição/invocação/passiva).
// Cota de finalistas por main ordenada POR SIMULAÇÃO resolveu.
const qaPool = ['209', '212', 'AD0031', 'AD0006', 'AD0065', '136', '158', '112', '206', '73', '174', '58', '61', '1', '2', '3']
const qaAcc = { ...DEFAULT_ACCOUNT, mainLevel: 40, unlocked: unlockedAtLevel(40), petId: 'auto', petVariant: -1, farmInfinite: true }
const fkInfFree = await optimizeDominus(qaPool, fk, 3, 'auto', qaAcc)
const fkInfCore = await optimizeDominus(qaPool, fk, 1, 'auto', qaAcc, undefined, { coreIds: ['136', '158'], leaderId: '65' })
assert(fkInfFree[0]!.simScore >= fkInfCore[0]!.simScore - 0.01,
  `FINALISTAS×SIM: busca livre (${fkInfFree[0]!.simScore.toFixed(1)}) alcança/supera o core-lock (${fkInfCore[0]!.simScore.toFixed(1)}) na mesma conta`)

// v7.14: PRÓXIMAS AQUISIÇÕES — a ponte do pool limitado para os primeiros S/SS.
// Ganho medido na simulação na MESMA conta; quando a nota satura no teto 200
// (Gato Infinito), a medição cai para a curva CRUA do cenário (dano/score real).
const acqAcc = { ...DEFAULT_ACCOUNT, mainLevel: 40, unlocked: unlockedAtLevel(40), petId: 'auto', petVariant: -1, farmInfinite: true }
const acqBase = await optimizeDominus(qaPool, fk, 3, 'auto', acqAcc)
const acq1 = await acquisitionVerdicts(qaPool, fk, acqAcc, acqBase)
assert(acq1.length > 0, `AQUISIÇÕES: lista não vazia no Gato Infinito (${acq1.length} alvos medidos)`)
assert(acq1.every(a => !qaPool.includes(a.id)), 'AQUISIÇÕES: nenhum alvo já possuído aparece na lista')
assert(acq1.every(a => a.gain > 0), 'AQUISIÇÕES: ganhos estritamente positivos')
assert(acq1.every(a => !acq1.some(b => b !== a && b.id === a.id)), 'AQUISIÇÕES: sem alvos duplicados')
const acq2 = await acquisitionVerdicts(qaPool, fk, acqAcc, acqBase)
assert(JSON.stringify(acq1) === JSON.stringify(acq2), 'AQUISIÇÕES: determinismo (mesma entrada → mesma ordem)')
console.log(`   🎯 topo das aquisições (pool QA × Gato Infinito): ${acq1.slice(0, 3).map(a => `${a.name.split(' (')[0]} +${a.gain.toFixed(1)}${a.saturated ? ' ⤴' : ''}`).join(' · ')}`)

// v7.14: INÍCIO DE CONTA — pool de 8 ninjas de entrada ainda gera comps ótimas
// nos DOIS modos (é a fase que o jogador descreveu: ninjas limitados farmando
// recursos desde cedo até alcançar os primeiros S e os SS)
const earlyPool = [...new Set(['1', '2', '3', 'AD0060', '15', '27', '243', '112'])]
for (const inf of [false, true]) {
  const eAcc = { ...DEFAULT_ACCOUNT, mainLevel: 25, unlocked: unlockedAtLevel(25), petId: 'auto', petVariant: -1, farmInfinite: inf }
  const eRes = await optimizeDominus(earlyPool, SCENARIOS.find(s => s.id === 'abWolves')!, 3, 'auto', eAcc)
  assert(eRes.length > 0 && eRes.every(r => r.sim), `INÍCIO DE CONTA (inf=${inf}): Lobo gera comps simuladas com pool de ${earlyPool.length}`)
  assert(eRes.every(r => new Set(r.memberIds.map(id => BASE_CHAR_BY_ID[id])).size === 3), `INÍCIO DE CONTA (inf=${inf}): SEM CLONE mantido`)
  if (inf) assert(eRes.every(r => (r.sim?.rounds ?? 0) <= 10), 'INÍCIO DE CONTA (inf=true): teto de 10 turnos')
  else assert(eRes.every(r => (r.sim?.rounds ?? 0) <= 5), 'INÍCIO DE CONTA (inf=false): teto de 5 turnos')
}

// v7.15: CHEFE DA GUILDA — cenário da organização com exigências próprias
// (HP compartilhado ×25, dano acumulado em 10 turnos, imune a controle)
const gb = SCENARIOS.find(s => s.id === 'guildboss')!
const gbRes = await optimizeDominus(all, gb, 3, 'auto', account)
assert(gbRes.length > 0 && gbRes.every(r => r.sim && r.sim.rounds <= 10),
  `CHEFE DA GUILDA: dano acumulado medido em até 10 turnos (${gbRes[0]?.sim?.rounds ?? '?'} rodadas no topo · SIM ${gbRes[0]?.simScore.toFixed(1)})`)
assert(gbRes.every(r => new Set(r.memberIds.map(id => BASE_CHAR_BY_ID[id])).size === 3), 'CHEFE DA GUILDA: SEM CLONE mantido')

// v7.15: MULTI-INVOCATIONS — no AUTO as marcadas na conta têm PRIORIDADE sobre o banco
const petAcc = { ...DEFAULT_ACCOUNT, mainLevel: 60, unlocked: unlockedAtLevel(60), petId: 'auto', petVariant: -1, ownedPets: ['2'] }
const petRes = await optimizeDominus(all, SCENARIOS.find(s => s.id === 'exam')!, 4, 'auto', petAcc)
const pet2Name = PETS.find(p => p.id === '2')?.namePt
assert(petRes.every(r => !r.petName || r.petName === pet2Name),
  `MULTI-INVOCATIONS: AUTO com 1 marcada anexa só ela (${petRes.map(r => r.petName).filter(Boolean).slice(0, 2).join(', ') || 'nenhuma'})`)

// v7.17: AUTO-BANCO — o JOGADOR autorizou o banco (mecânica de batalha completa,
// fonte oficial combo.js): sem marcação, o engine testa as 12 × variantes e toda
// invocação anexada pertence ao banco (nomes PT-BR/CN oficiais do pets.json)
const bankNames = new Set(PETS.flatMap(p => [p.name, p.namePt]))
const noPetAcc = { ...DEFAULT_ACCOUNT, mainLevel: 60, unlocked: unlockedAtLevel(60), petId: 'auto', petVariant: -1 }
const noPetRes = await optimizeDominus(all, SCENARIOS.find(s => s.id === 'exam')!, 4, 'auto', noPetAcc)
assert(noPetRes.every(r => !r.petName || bankNames.has(r.petName)),
  `AUTO-BANCO: toda invocação anexada pertence ao banco oficial (${noPetRes.filter(r => r.petName).map(r => r.petName).slice(0, 3).join(', ') || 'nenhuma anexada neste cenário'})`)
// ✗ Sem invocação continua desligando TUDO (nenhum pet do banco entra)
const nonePetAcc = { ...DEFAULT_ACCOUNT, mainLevel: 60, unlocked: unlockedAtLevel(60), petId: 'none', petVariant: -1 }
const nonePetRes = await optimizeDominus(all, SCENARIOS.find(s => s.id === 'exam')!, 4, 'auto', nonePetAcc)
assert(nonePetRes.every(r => !r.petName),
  `SEM INVOCAÇÃO: petId 'none' desliga o banco por completo (${nonePetRes.filter(r => r.petName).length} comps com pet)`)
assert(typeof fkRes[0]!.sim!.healDone === 'number' && fkRes[0]!.sim!.healDone >= 0,
  `VERDADE-REAL: cura aplicada medida no relatório (${Math.round(fkRes[0]!.sim!.healDone)} de cura no topo do Gato)`)

// v7.16: DESPATE TOTAL — duas comps com nota idêntica NUNCA dependem do sort do
// motor JS: score → sim → cadeia → aberturas → poder → trio (ordem estável)
const tieA = await optimizeDominus(all, SCENARIOS[0], 10, 'auto', account)
const tieB = await optimizeDominus(all, SCENARIOS[0], 10, 'auto', account)
const tieKey = (rs: typeof tieA) => rs.map(r => `${r.score}|${r.simScore}|${[...r.memberIds].sort().join('+')}`).join(';')
assert(tieKey(tieA) === tieKey(tieB), 'DESEMPATE TOTAL: ranking com empates é estável entre execuções')
// a lista final já vem em ORDEM CANÔNICA (cmpDominusResult) — reordenar não muda nada
const canon = [...tieA].sort(cmpDominusResult)
assert(canon.map(r => `${r.leaderId}|${[...r.memberIds].sort().join('+')}|${r.score}|${r.simScore}`).join(';') ===
  tieA.map(r => `${r.leaderId}|${[...r.memberIds].sort().join('+')}|${r.score}|${r.simScore}`).join(';'),
  'DESEMPATE TOTAL: lista final já está em ordem canônica (re-sort é identidade)')

console.log(failures === 0 ? '\n🏁 TODOS OS INVARIANTES OK' : `\n💥 ${failures} invariantes violados`)
process.exit(failures === 0 ? 0 : 1)
