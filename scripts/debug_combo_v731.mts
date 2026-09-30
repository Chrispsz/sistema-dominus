// DEBUG v7.31: divergência motor × referência v730 num trio com gatilho de combo
import { NINJA_BY_ID, LEADERS, buildChains, DEFAULT_LEADER_CFG, type Team } from '../src/lib/nol'

const mid = '65'
const trio = ['1', '2', '9']
const cfg = { mystic: 0, normal: 0, chase: 2, passA: 0, passB: 0 }
const team: Team = {
  leader: LEADERS.find(l => l.id === mid)!,
  cfg: { ...DEFAULT_LEADER_CFG, ...cfg },
  members: trio.map(id => NINJA_BY_ID[id] ?? null),
  pet: null, petVariant: -1,
}
console.log('== MAIN', mid, LEADERS.find(l => l.id === mid)!.name)
for (const ch of team.leader.chases[team.cfg.chase] ? [team.leader.chases[team.cfg.chase]] : []) {
  console.log('  LCHASE:', ch.name, '| triggers:', JSON.stringify(ch.triggers), '| des:', ch.des?.slice(0, 60))
}
for (const m of team.members) {
  if (!m) continue
  console.log('== MEMBRO', m.id, m.name)
  for (const c of m.chases) {
    const hasCombo = /追打\[(\d+)连击\]|追打\[(\d+)\]连击/.test(c.des || '')
    if (hasCombo || (c.triggers || []).some(t => String(t).startsWith('combo'))) {
      console.log('  COMBO-CHASE:', c.name, '| triggers:', JSON.stringify(c.triggers), '| des:', c.des?.slice(0, 70))
    }
  }
  const mg = /追打\[\d+连击\]|追打\[\d+\]连击/.test(m.mystic.des || '')
  const ng = /(?<!追打\[\d+\]?)\[\d+连击\]|(?<!追打\[\d+\]?)\[\d+\]连击/.test(m.mystic.des || '') || /\[\d+连击\]|\[\d+\]连击/.test(m.normal.des || '')
  if (mg || ng) console.log('  GAIN? mystic:', m.mystic.des?.slice(0, 60), '| normal:', m.normal.des?.slice(0, 60))
}
const chains = buildChains(team, 0, [0, 1, 2, 3])
console.log('\n== CADEIAS DO MOTOR (teto):')
for (const c of chains.slice(0, 4)) {
  console.log(`  #${c.memberIdx} ${c.kind} ${c.skillName} start=${c.startState} len=${c.length}`)
  for (const s of c.steps) console.log(`     → ${s.chase.name} [${s.trigger}→${s.caused || 'fim'}]`)
}

// ---- diff motor × referência v730 (copiada da prova) ----
const isMove = (s: string) => s === '30000056' || s === '30000053' || s === '30000054' || s === '30000055'
interface RefChase { key: string; memberIdx: number; triggers: string[]; caused: string; times: number }
function refWalk(all: RefChase[], used: Map<string, number>, cur: string, budget: number, drops: number): RefChase[] {
  if (!isMove(cur)) return []
  for (const ch of all) {
    if (!ch.triggers.includes(cur)) continue
    const u = used.get(ch.key) || 0
    if (u >= ch.times + budget) continue
    used.set(ch.key, u + 1)
    const rest = refWalk(all, used, ch.caused, budget, drops)
    return [ch, ...rest]
  }
  if (cur === '30000056' && drops < 3) return refWalk(all, used, '30000053', budget, drops + 1)
  return []
}
function refChains(team: Team, budget: number, order: number[]): string[] {
  const all: RefChase[] = []
  for (const idx of order) {
    if (idx === 0) {
      const lc = team.leader.chases[team.cfg.chase]
      all.push({ key: 'L0', memberIdx: 0, triggers: lc?.triggers || [], caused: (lc?.effects || []).find(isMove) || '', times: lc?.times || 1 })
      continue
    }
    const m = team.members[idx - 1]
    ;(m?.chases || []).filter(c => !c.inactive).forEach((c, k) => {
      all.push({ key: `${m.id}-${k}`, memberIdx: idx, triggers: c.triggers || [], caused: (c.effects || []).find(isMove) || '', times: c.times || 1 })
    })
  }
  const starts: { memberIdx: number; kind: string; start: string }[] = []
  const lm = team.leader.mystics[team.cfg.mystic]
  const ln = team.leader.normals[team.cfg.normal]
  ;(lm?.effects || []).filter(isMove).forEach(s => starts.push({ memberIdx: 0, kind: 'mystic', start: s }))
  ;(ln?.effects || []).filter(isMove).forEach(s => starts.push({ memberIdx: 0, kind: 'normal', start: s }))
  team.members.forEach((m, i) => {
    if (!m) return
    m.mystic.effects.filter(isMove).forEach(s => starts.push({ memberIdx: i + 1, kind: 'mystic', start: s }))
    m.normal.effects.filter(isMove).forEach(s => starts.push({ memberIdx: i + 1, kind: 'normal', start: s }))
  })
  const out: string[] = []
  for (const ss of starts) {
    const fired = refWalk(all, new Map(), ss.start, budget, 0)
    if (!fired.length) continue
    out.push(JSON.stringify({ memberIdx: ss.memberIdx, kind: ss.kind, start: ss.start, steps: fired.map(c => [c.memberIdx, c.key, c.caused]) }))
  }
  return out.sort()
}
const e = buildChains(team, 0, [0, 1, 2, 3]).map(c => JSON.stringify({
  memberIdx: c.memberIdx, kind: c.kind, start: c.startState,
  steps: c.steps.map(s => {
    const k = s.chase as unknown as { key?: string }
    return [s.memberIdx, k.key ?? `${s.chase.skillId}`, s.caused]
  }),
})).sort()
const r = refChains(team, 0, [0, 1, 2, 3])
console.log('\n== DIFF (teto):')
console.log('MOTOR  :', JSON.stringify(e))
console.log('REF730 :', JSON.stringify(r))
console.log('IGUAIS?', JSON.stringify(e) === JSON.stringify(r))
