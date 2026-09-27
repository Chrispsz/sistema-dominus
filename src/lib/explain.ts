// ============================================================
// SISTEMA DOMINUS — CAMADA DE EXPLICAÇÃO ("por quê?")
// Traduz a decisão do engine em português SEM opinião:
//   · rankGap      — head-to-head determinístico entre vizinhas do
//     ranking (decomposição do score, componente a componente)
//   · whyThisComp  — história da batalha simulada (SimReport) +
//     estrutura da cadeia (autômato que não trava)
// Tudo derivado de números que o motor JÁ produziu — mesma conta,
// mesma explicação, SEMPRE (determinismo igual ao ranking).
// ============================================================
import { DominusResult } from './dominus'

const LABEL: Record<string, string> = {
  sim: '⚔️ sim', power: '🔥 poder', combo: '⛓️ cadeia', cc: '🎯 CC',
  utility: '💚 utilidade', position: '🧭 posição', chakra: 'chakra', pet: '🐾 invocação',
}

const COMPONENTS = ['sim', 'power', 'combo', 'cc', 'utility', 'position', 'chakra', 'pet'] as const

/**
 * Head-to-head contra a vizinha de ranking. `other` é a comp na posição
 * `otherRank` (para a Nº1 passamos a Nº2 — a comparação inverte o sinal
 * naturalmente pela diferença de score). Cita os 2 componentes de maior
 * diferença ABSOLUTA com os valores reais (nossa×dele).
 */
export function rankGap(r: DominusResult, other: DominusResult, otherRank: number): string {
  const diffs = COMPONENTS
    .map(k => ({ k, d: (r.breakdown[k] || 0) - (other.breakdown[k] || 0) }))
    .filter(x => x.d !== 0)
    .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))
  const total = r.score - other.score
  const fmt = (d: number) => `${d > 0 ? '+' : ''}${d}`
  if (!diffs.length) {
    return total === 0
      ? `empate ABSOLUTO em todos os componentes com a #${otherRank} — desempate interno do engine (estabilidade da busca)`
      : `mesma decomposição, diferença só no total (${fmt(total)})`
  }
  const top = diffs
    // atrás → abre com a MAIOR perda; à frente → abre com a MAIOR vantagem
    .sort((a, b) => (total >= 0 ? b.d - a.d : a.d - b.d))
    .slice(0, 2)
    .map(x => `${LABEL[x.k]} ${fmt(x.d)} (${r.breakdown[x.k]}×${other.breakdown[x.k]})`)
  const ahead = total > 0
  const technical = Math.abs(total) <= 2 ? ' — empate técnico: alternar é seguro' : ''
  if (total === 0) {
    return `empate TOTAL com a #${otherRank}: ${top.join(' · ')} compensam — desempate interno do engine`
  }
  return ahead
    ? `vantagem sobre a #${otherRank}: ${top.join(' · ')} (total ${fmt(total)})${technical}`
    : `fica atrás da #${otherRank}: ${top.join(' · ')} (total ${fmt(total)})${technical}`
}

/**
 * História da batalha simulada + estrutura da cadeia, em até 4 bullets.
 * Complementa (não repete) a linha ⚔️ SIM do badge.
 */
export function whyThisComp(r: DominusResult, scId: string): string[] {
  const out: string[] = []
  const s = r.sim
  if (s) {
    // 1) desfecho por cenário (o que a vitória SIGNIFICA aqui)
    switch (scId) {
      case 'farm':
        out.push(s.enemyAlive === 0
          ? `varredura TOTAL da onda de referência em ${s.ttk} rodadas — nenhum inimigo sobra de pé`
          : `${s.enemyAlive} inimigo(s) sobrevivem à onda de referência (a simulação pune isso)`)
        break
      case 'exam':
        out.push(s.enemyAlive === 0
          ? `chefe de referência morto em ${s.ttk} rodadas`
          : `chefe ainda a ${Math.round(100 - s.enemyHpLostPct)}% de vida no fim do limite`)
        break
      case 'survival':
        out.push(`${s.ourAlive}/4 de pé após ${s.rounds} rodadas de desgaste`)
        break
      case 'fukuru':
        out.push(`${Math.round(s.enemyHpLostPct)}% do HP do Gato · ${s.petTriggers} gatilho(s) de invocação · pico ${s.comboPeak} combos`)
        break
      case 'abExp':
        out.push(s.enemyAlive === 0 && s.ourAlive === 4
          ? `onda EXP varrida em ${s.ttk} rodadas com os 4 de pé — 3★ e a VARREDURA (sweep) garantidos`
          : s.enemyAlive === 0
            ? `onda limpa, mas só ${s.ourAlive}/4 terminam de pé — SEM 3★, sem varredura: a renda diária morre`
            : `onda EXP não termina: ${s.enemyAlive} inimigo(s) de pé (a simulação pune isso)`)
        break
      case 'abCoin':
        out.push(s.enemyAlive === 0
          ? `NPC da Masmorra de Moedas cai em ${s.ttk} rodadas — dentro do limite de tempo, moeda no teto`
          : `NPC sobrevive ao limite de tempo (${Math.round(s.enemyHpLostPct)}% de dano) — tentativa desperdiçada`)
        break
      case 'abRepute':
        out.push(s.enemyAlive === 0
          ? `chefe + 2 adicionais limpos em ${s.ttk} rodadas — reputação no teto para treinar invocações`
          : `chefe + adicionais não caem no limite (${Math.round(s.enemyHpLostPct)}% de dano) — reputação parcial`)
        break
      case 'abWolves':
        out.push(`${6 - s.enemyAlive}/6 lobos abatidos com ${s.ourAlive}/4 de pé — quem AGUENTA a matilha pontua no ranking`)
        break
      case 'kyuubi1':
      case 'kyuubi2':
      case 'kyuubi3': {
        const t = s.dmgTypes
        const tot = Math.max(1, t.chase + t.normal + t.mystic)
        const share = (x: number) => Math.round((x / tot) * 100)
        const acc = Math.round((100 * s.dmgTotal) / Math.max(1, s.refHp))
        if (scId === 'kyuubi1')
          out.push(`dano acumulado ${acc}% da referência · ${share(t.chase)}% saiu de PERSEGUIÇÕES (aura ×6) — o requisito da fase é volume de cadeia`)
        else if (scId === 'kyuubi2')
          out.push(`dano acumulado ${acc}% da referência · ${share(t.normal)}% veio de ATAQUES NORMAIS (aura ×2) — perseguição causa ZERO nesta fase`)
        else
          out.push(`dano acumulado ${acc}% da referência · ${share(t.mystic)}% veio de MÍSTICAS (aura ×11) — burst de alto coeficiente rege`)
        break
      }
      case 'abEra':
        out.push(s.enemyAlive === 0
          ? `esquadrão elite da época limpo em ${s.ttk} rodadas — item de troca do evento garantido`
          : `${s.enemyAlive} inimigo(s) de elite sobrevivem — item parcial da fase`)
        break
      default:
        out.push(`margem de ${Math.round(s.enemyHpLostPct - s.ourHpLostPct)}% contra o espelho do meta (iniciativa média ida e volta)`)
    }
    // 2) sobrevivência (o outro lado da moeda)
    if (['farm', 'exam', 'fukuru', 'abRepute', 'abWolves', 'kyuubi1', 'kyuubi2', 'kyuubi3', 'abEra'].includes(scId)) {
      if (s.ourAlive === 4 && s.ourHpLostPct < 40) {
        out.push(`os 4 terminam de pé com ${Math.round(100 - s.ourHpLostPct)}% de vida — margem para erros e lutas seguidas`)
      } else if (s.ourAlive < 4) {
        out.push(`${s.ourAlive}/4 sobrevivem — vitória real, mas com custo`)
      }
    }
    // 3) forma do dano: quanto cai na 1ª rodada
    if (s.dmgTotal > 0 && s.dmgByRound.length > 0) {
      const first = Math.round((s.dmgByRound[0] / s.dmgTotal) * 100)
      if (first >= 35) out.push(`${first}% do dano total cai na PRIMEIRA rodada — mata antes de tomar retorno (abertura mov1 pesada)`)
    }
    // 4) CC medido na simulação (não no kit: no COMBATE real)
    if (s.enemyCcRounds > 0) out.push(`inimigo sem agir em ${s.enemyCcRounds} rodada(s) — CC que aconteceu de verdade na batalha`)
  }
  // 5) por que a cadeia NÃO trava (estrutura do autômato)
  const bc = r.bestChain
  if (bc && bc.steps.length >= 4) {
    const states = new Set(bc.steps.map(st => st.trigger))
    if (bc.steps.length > states.size) {
      const opener = r.order.find(o => o.mov === 1)
      out.push(`a cadeia de ${bc.length} golpes cicla os MESMOS estados ${bc.steps.length > states.size ? 'mais de uma vez' : ''} — relés se revezam e o autômato não trava${opener ? ` (${opener.name.split(' (')[0]} abre no mov1)` : ''}`)
    }
  }
  return out.slice(0, 4)
}
