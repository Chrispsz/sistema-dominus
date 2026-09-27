// Validação final v3: casos-limite
import { createJiti } from 'jiti'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const jiti = createJiti(import.meta.url, { alias: { '@': path.resolve(__dirname, '../src') } })

const { NINJAS, SCENARIOS, LEADER_BY_ID, STARTER_PACK } = await jiti.import('@/lib/nol')
const { optimizeDominus, unlockedAtLevel } = await jiti.import('@/lib/dominus')

const run = (label, ids, scId, account) => {
  try {
    const sc = SCENARIOS.find(s => s.id === scId)
    const t0 = Date.now()
    const rs = optimizeDominus(ids, sc, 3, 'auto', account)
    const ms = Date.now() - t0
    const top = rs[0]
    const desc = top ? top.memberIds.map(id => NINJAS.find(x => x.id === id)?.namePt.split(' (')[0]).join(' + ') : '—'
    console.log(`✓ ${label} [${scId}]: ${rs.length} resultados em ${ms}ms | #1 ${top ? top.score : '-'} ${desc}`)
  } catch (e) {
    console.log(`✗ ${label} [${scId}]: ERRO ${e.message}`)
  }
}

const acc60 = { mainLevel: 60, unlocked: unlockedAtLevel(60), petId: 'auto', petVariant: -1 }
const accNoPet = { mainLevel: 60, unlocked: unlockedAtLevel(60), petId: 'none', petVariant: 0 }
const accLow = { mainLevel: 15, unlocked: unlockedAtLevel(15), petId: 'auto', petVariant: -1 }

const allIds = NINJAS.map(n => n.id)
console.log('=== CASOS-LIMITE ===')
run('STARTER_PACK (20 F2P)', [...STARTER_PACK], 'beginner', acc60)
run('STARTER_PACK (20 F2P)', [...STARTER_PACK], 'arena', acc60)
run('Pool 5 ninjas', allIds.slice(0, 5), 'arena', acc60)
run('Pool 4 ninjas', allIds.slice(0, 4), 'exam', acc60)
run('Pool 3 ninjas', allIds.slice(0, 3), 'fukuru', acc60)
run('Sem invocação', allIds, 'arena', accNoPet)
run('Nível 15 (1 talento)', allIds, 'survival', accLow)
run('Pool vazio', [], 'arena', acc60)
run('Filtro main 62', allIds, 'farm', { ...acc60, petId: 'auto' })

// determinismo: mesma entrada → mesma saída
const a = optimizeDominus(allIds, SCENARIOS.find(s => s.id === 'arena'), 8, 'auto', acc60).map(r => r.score).join(',')
const b = optimizeDominus(allIds, SCENARIOS.find(s => s.id === 'arena'), 8, 'auto', acc60).map(r => r.score).join(',')
console.log(`\nDETERMINISMO: ${a === b ? '✓ idêntico' : '✗ DIVERGE'}\n  run1: ${a}\n  run2: ${b}`)
