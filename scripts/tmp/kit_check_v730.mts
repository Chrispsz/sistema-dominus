import { NINJA_BY_ID } from '../../src/lib/nol'
import { parseNinjaKit } from '../../src/lib/kit'
const ids = ['93', '9', '11', '14', '16', '10', '218', '235', '208', '20', '242', '172', '7', '5']
for (const id of ids) {
  const n = NINJA_BY_ID[id], k = parseNinjaKit(n)
  console.log(`${id} ${n.name}: extraNormals=${k.extraNormals} onCast=${k.mystic.extraNormalsOnCast ?? 0} burst1st=${!!k.burstOnFirstMystic} revive=${k.reviveCharges} immune=${k.hasImmune}`)
}
