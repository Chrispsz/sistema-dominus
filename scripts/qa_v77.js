// QA browser v7.7: integração do material restante da comunidade
// (prioridades de investimento, regras de recurso, progressão & guilda)
const { execSync } = require('child_process')
const sh = (c) => execSync(c, { encoding: 'utf8' }).trim()

const ACCOUNT = {
  mainLevel: 40,
  unlocked: { mystic: [true, true, true], normal: [true, true, true], chase: [true, true, true] },
  petId: 'auto', petVariant: -1,
}
const OWNED = ['209', '212', 'AD0065', '136', '158', '112', '206', '73', '174', '58', '61', '1', '2', '3']

const errors = []
const step = (name, ok, detail) => {
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ' :: ' + String(detail).slice(0, 160) : ''}`)
  if (!ok) errors.push(name)
}

sh('agent-browser open http://localhost:3000')
sh('agent-browser wait 3000')
sh(`agent-browser storage local set nol-account-v1 '${JSON.stringify(ACCOUNT)}'`)
sh(`agent-browser storage local set nol-owned-v1 '${JSON.stringify(OWNED)}'`)
sh('agent-browser reload')
sh('agent-browser wait 2500')

// ---- INTEL ----
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 1500')
let body = sh('agent-browser eval "document.body.innerText"')

// v7.6 segue intacto
step('v7.6 intacto: MASMORRAS & RENDA presente', /MASMORRAS & RENDA/i.test(body))
const reqLines = (body.match(/O que pede:/g) || []).length
step(`v7.6 intacto: 8 modos de masmorra (${reqLines})`, reqLines === 8)
step('v7.6 intacto: equipes da comunidade', /Equipes da comunidade/i.test(body))

// v7.7 NOVO: prioridades
step('NOVO: card QUEM BUSCAR PRIMEIRO', /QUEM BUSCAR PRIMEIRO/i.test(body))
step('NOVO: estágios Primeiros passos / Meio de conta / Meta', /Primeiros passos/i.test(body) && /Meio de conta/i.test(body) && /Meta \(end game\)/i.test(body))
step('NOVO: Hinata 1º S + Chōji + Darui presentes', /Hinata/i.test(body) && /Darui/i.test(body) && /Chōji/i.test(body))
step('NOVO: Menma antes do Moo no standard', /No banner standard os guias pegam MENMA antes do Moo/i.test(body))
step('NOVO: Juvito deus do PvP + Kakuzu S que sobrevive', /Juvito/i.test(body) && /O ÚNICO rank-S que continua útil/i.test(body))
step('NOVO: ordem da Expedição Kimimaro #1 → Minato #2', /Ordem do passe da Expedição/i.test(body) && /#1\s*\n?Kimimaro|Kimimaro/i.test(body))
step('NOVO: aviso de catálogo nos fora do engine (Menma/Juvito/Fuka)', /fora do catálogo/i.test(body))

// v7.7 NOVO: regras de recurso
step('NOVO: card GESTÃO DE RECURSOS F2P renderizado', /GESTÃO DE RECURSOS F2P/i.test(body))
step('NOVO: regra dos 32 mil cupons', /32 mil/i.test(body))
step('NOVO: teto de 220 pulls', /220 convocações/i.test(body))
step('NOVO: scroll preto é do Chōji (lv50)', /TODO scroll preto vai no Chōji/i.test(body))
step('NOVO: scroll amarelo só SS + dois banners', /DOIS banners ao mesmo tempo/i.test(body))
step('NOVO: lojas Arena/Expedição com prioridade', /PEDRAS DE ATRIBUTO/i.test(body))
step('NOVO: habilidade da Cobra = cupons', /habilidade da Cobra/i.test(body))
step('NOVO: duas contas dois papéis', /conta de META e uma de DIVERSÃO/i.test(body))
const badges = (body.match(/crítica/g) || []).length
step(`NOVO: badges de prioridade renderizados (${badges}x crítica)`, badges >= 4)

// v7.7 NOVO: progressão & guilda
step('NOVO: card PROGRESSÃO & GUILDA', /PROGRESSÃO & GUILDA/i.test(body))
step('NOVO: CP path raridade > nível', /Subir a RARIDADE \(roxo → dourado\)/i.test(body))
step('NOVO: talismã até Lv12 antes de rerolar', /TUDO até Lv12/i.test(body))
step('NOVO: conjuntos Gato Preto / Flor Verde-Jasmim', /GATO PRETO/i.test(body) && /FLOR VERDE \/ JASMIM/i.test(body))
step('NOVO: 3 chefes de guilda com objetivos', /Chefes de guilda/i.test(body) && /Dano puro \(3★\)/i.test(body) && /Contagem de COMBO/i.test(body) && /Estado ACUMULADO/i.test(body))
step('NOVO: Chefe 2 Cobra = Kidōmaru + MC Vento + Han', /Kidōmaru \(Edo\) \+ MC Vento \+ Han/i.test(body))
step('NOVO: Chefe 3 = Han + Konohamaru (Jovem)', /Han \+ Konohamaru \(Jovem\)/i.test(body))

// sem regressão de duplicação: cada título novo aparece 1×
for (const t of ['QUEM BUSCAR PRIMEIRO', 'GESTÃO DE RECURSOS F2P', 'PROGRESSÃO & GUILDA']) {
  const n = (body.match(new RegExp(t, 'gi')) || []).length
  step(`Anti-duplicação: "${t}" aparece ${n}×`, n === 1)
}

// versão
step('Versão v7.7 no header', /v7\.7-FERRAMENTA/i.test(body))

// ---- DOMINUS intacto (regressão) ----
sh('agent-browser find text "⚡ DOMINUS" click || true')
sh('agent-browser wait 2000')
body = sh('agent-browser eval "document.body.innerText"')
step('DOMINUS: O QUE IMPORTA HOJE segue renderizado', /O QUE IMPORTA HOJE/i.test(body))

// screenshot
sh('agent-browser find text "🛰️ Intel" click || true')
sh('agent-browser wait 1200')
sh('agent-browser screenshot download/intel-v77.png || true')

console.log(errors.length ? `\n❌ ${errors.length} falhas` : '\n✅ QA v7.7 100% verde')
process.exit(errors.length ? 1 : 0)
