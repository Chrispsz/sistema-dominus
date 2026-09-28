// Medição: valor do Han[五尾人柱力] no GATO com o MODO INFINITO real (10 turnos)
// Pergunta: com o pool COMPLETO (346), um núcleo com Han fica a quanto do topo?
import { SCENARIOS, NINJAS, NINJA_BY_ID } from '../src/lib/nol'
import { optimizeDominus } from '../src/lib/dominus'

const account = {
  mainLevel: 60,
  unlocked: { mystic: [true, true, true], normal: [true, true, true], chase: [true, true, true] },
  petId: 'auto', petVariant: -1,
}
const all = NINJAS.map(n => n.id)
const fk = SCENARIOS.find(s => s.id === 'fukuru')!

const free = await optimizeDominus(all, fk, 8, 'auto', account)
const han = await optimizeDominus(all, fk, 8, 'auto', account, undefined, { coreIds: ['136'] })

const name = (id: string) => NINJA_BY_ID[id]?.namePt ?? id
console.log('TOP-5 LIVRE (10 turnos):')
free.slice(0, 5).forEach((r, i) =>
  console.log(`  #${i + 1} S${r.score} · ${r.leaderId} + ${r.memberIds.map(name).join(' + ')}`))
console.log('TOP-5 COM NÚCLEO HAN (core-lock 136):')
han.slice(0, 5).forEach((r, i) =>
  console.log(`  #${i + 1} S${r.score} · ${r.leaderId} + ${r.memberIds.map(name).join(' + ')} · Han? ${r.memberIds.includes('136')}`))

const topFree = free[0]?.score ?? 1
const topHan = han[0]?.score ?? 0
console.log(`\nRazão Han-core / livre: ${(topHan / topFree * 100).toFixed(1)}%`)
