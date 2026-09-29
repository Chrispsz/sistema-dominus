// selftask-train — MATRIZ QUÂNTICA DE TREINO (v7.15)
// Varre pools × níveis × modos × 12 cenários medindo os CAMPEÕES reais do
// engine por bucket. 100% determinística (mesma entrada → mesma saída).
// Grava src/data/selftrain.json — o site exibe no painel 🤖 TREINO AUTOMÁTICO
// e o ciclo de 30 min sobrescreve a cada rodada (aprendizado contínuo).
import fs from 'fs'
import { optimizeDominus, unlockedAtLevel, DEFAULT_ACCOUNT, RUN_STATS } from '../src/lib/dominus'
import { SCENARIOS, NINJAS, BASE_CHAR_BY_ID } from '../src/lib/nol'
import { ptSkillDes, cnResidual } from '../src/lib/skillTranslate'

const QA_POOL = ['209', '212', 'AD0031', 'AD0006', 'AD0065', '136', '158', '112', '206', '73', '174', '58', '61', '1', '2', '3']
const starters = ['1', '2', '3']
const cheapAB = NINJAS.filter(n => (n.grade === 'A' || n.grade === 'B'))
  .sort((a, b) => (a.stats.attack + a.stats.ninjutsu) - (b.stats.attack + b.stats.ninjutsu))
  .slice(0, 6).map(n => n.id)
const EARLY_POOL = [...new Set([...starters, ...cheapAB])]
const POOLS = [
  { id: 'qa16', label: 'conta em desenvolvimento (16 ninjas)', pool: QA_POOL },
  { id: 'early8', label: 'início de conta (8 ninjas)', pool: EARLY_POOL },
]
const LEVELS = [20, 40, 60]

interface Bucket {
  scenario: string; scenarioName: string; mode: 'niveis' | 'infinito'
  level: number; pool: string; poolLabel: string
  leaderId: string; members: string[]; memberNames: string[]
  score: number; simScore: number; rounds: number; pet: string | null
  saturated: boolean
}

const buckets: Bucket[] = []
let failures = 0
const t0 = Date.now()

for (const sc of SCENARIOS) {
  for (const inf of [false, true]) {
    // Kyoobi-fases e farm-modes: o modo do toggle só afeta as masmorras de farm,
    // mas a matriz mede os dois modos para TODOS os cenários (custo igual, dados cheios)
    for (const lv of LEVELS) {
      for (const P of POOLS) {
        const account = { ...DEFAULT_ACCOUNT, mainLevel: lv, unlocked: unlockedAtLevel(lv), petId: 'auto', petVariant: -1, farmInfinite: inf }
        const res = await optimizeDominus(P.pool, sc, 1, 'auto', account)
        const r = res[0]
        if (!r) { failures++; continue }
        buckets.push({
          scenario: sc.id, scenarioName: sc.name, mode: inf ? 'infinito' : 'niveis',
          level: lv, pool: P.id, poolLabel: P.label,
          leaderId: r.leaderId, members: r.memberIds,
          memberNames: r.memberIds.map(id => NINJAS.find(x => x.id === id)?.namePt.split(' (')[0] || id),
          score: r.score, simScore: Math.round(r.simScore * 10) / 10, rounds: r.sim?.rounds ?? 0,
          pet: r.petName ?? null, saturated: r.simScore >= 199.5,
        })
        // invariantes em TODO bucket (a composição precisa cumprir TODOS os testes)
        const keys = r.memberIds.map(id => BASE_CHAR_BY_ID[id])
        if (new Set(keys).size !== keys.length) { failures++; console.error(`SEM CLONE violado em ${sc.id} lv${lv} ${P.id}`) }
        if (!inf && (r.sim?.rounds ?? 0) > 5 && ['fukuru', 'abWolves', 'phantom'].includes(sc.id)) { failures++; console.error(`teto 5 turnos violado em ${sc.id} lv${lv}`) }
        if (inf && (r.sim?.rounds ?? 0) > 10) { failures++; console.error(`teto 10 turnos violado em ${sc.id} lv${lv}`) }
      }
    }
  }
}

// cobertura de tradução (mesma métrica da auditoria, de graça)
let desTot = 0, desCn = 0
for (const n of NINJAS) {
  for (const s of [n.mystic, n.normal, ...n.chases, ...n.passives]) {
    desTot += (s.des || '').length
    desCn += cnResidual(ptSkillDes(s.des || ''))
  }
}

const name = (id: string) => NINJAS.find(x => x.id === id)?.namePt ?? id
const out = {
  version: 'v7.15',
  updatedAt: new Date().toISOString(),
  updatedAtBrt: new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 16).replace('T', ' ') + ' BRT',
  battles: RUN_STATS.simsRun,
  ms: Date.now() - t0,
  failures,
  buckets: buckets.length,
  saturation: buckets.filter(b => b.saturated).length,
  translation: {
    desResidualPct: Math.round((100 * desCn / Math.max(1, desTot)) * 10) / 10,
    desTotalChars: desTot,
  },
  // amostra legível: campeões do pool principal por cenário × modo (lv 40)
  champions: buckets
    .filter(b => b.level === 40 && b.pool === 'qa16')
    .map(b => ({
      scenario: b.scenario, mode: b.mode, leader: b.leaderId,
      team: b.members.map(name), simScore: b.simScore, rounds: b.rounds,
      saturated: b.saturated,
    })),
  all: buckets,
}

fs.writeFileSync('/home/z/my-project/src/data/selftrain.json', JSON.stringify(out, null, 1))
console.log(`🤖 TREINO: ${buckets.length} buckets · ${out.battles.toLocaleString('pt-BR')} batalhas · ${failures} falhas · ${(out.ms / 1000).toFixed(1)}s · tradução ${(100 - out.translation.desResidualPct).toFixed(1)}% PT`)
process.exit(failures === 0 ? 0 : 1)
