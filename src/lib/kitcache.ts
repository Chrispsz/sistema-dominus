// ============================================================
// SISTEMA DOMINUS — CACHE GLOBAL DE KITS (parse caro: 346 ninjas)
// Fonte única de kits parseados para power.ts, dominus.ts e afins.
// ============================================================
import { Ninja } from './nol'
import { parseNinjaKit, UnitKit } from './kit'

const CACHE = new Map<string, UnitKit>()

export function kitOfNinjaCache(n: Ninja): UnitKit {
  let k = CACHE.get(n.id)
  if (!k) { k = parseNinjaKit(n); CACHE.set(n.id, k) }
  return k
}
