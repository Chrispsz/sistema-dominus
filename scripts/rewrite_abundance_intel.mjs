// reescreve intel.json → abundance em linguagem da comunidade BR + Nove-Caudas + doutrina corrigida
const path = '/home/z/my-project/src/data/intel.json'
const j = await Bun.file(path).json()

j.abundance = {
  title: "MASMORRAS DE FARM — Sala da Abundância, Gato, Lobo e Nove-Caudas",
  note: "O combustível diário/semanal da conta: EXP, moedas, reputação e CUPONS. Cada masmorra tem um requisito próprio — o DOMINUS roda a simulação com o requisito real de cada uma.",
  modes: [
    {
      name: "Masmorra de EXP (Experience Trial)",
      cn: "diária",
      reward: "EXP da conta + material de upgrade",
      tip: "Daily obrigatória: é daqui que sai o level do Main. Termine com os 4 de pé = 3★ → libera a VARREDURA (sweep) e você nunca mais farma na mão."
    },
    {
      name: "Masmorra de Moedas (Bounty Trial)",
      cn: "diária",
      reward: "moedas de equipamento/skill",
      tip: "NPC ÚNICO com LIMITE DE TEMPO: não matou = falhou. Dano por rodada manda; equipamento come mais moeda do que produz, então nunca perca a tentativa."
    },
    {
      name: "Masmorra de Reputação (Repute Trial)",
      cn: "diária",
      reward: "reputação → treina invocações",
      tip: "A reputação treina as INVOCAÇÕES — que alimentam o próprio combo infinito. Renda composta: leve sustentação (cura/escudo) e termine os 4 de pé."
    },
    {
      name: "Gato Infinito (Fukurukumaru)",
      cn: "janela de evento",
      reward: "cupons/moedas por DANO total",
      tip: "O chefe tem HP gigante, imune a controle, rodadas limitadas — mais dano = mais cupons. Doutrina: combo infinito (autômato fechado) + invocações de limiar + amplicadores de chase. O Han[5-caudas] é o amplificador clássico aqui."
    },
    {
      name: "Lobo Infinito (Masmorra do Lobo)",
      cn: "diária/semanal",
      reward: "recursos p/ personagens limitados",
      tip: "Matilha que não acaba: score por LOBOS ABATIDOS com o time de pé. Doutrina BR (Eveline): carry estilo Gengetsu posicionado POR ÚLTIMO recebendo os buffs (Moo/White Zetsu/Choji/Darui); invocação Panda (Cão p/ iniciantes)."
    },
    {
      name: "Batalha das Nove-Caudas (3 fases)",
      cn: "evento com ranking",
      reward: "dano ACUMULADO → recompensa + ranking",
      tip: "2 tentativas/dia. A AURA muda por fase e TROCA o requisito do time: F1 perseguição +500% · F2 ataque normal +100% e IMUNE a chase · F3 mística +1000% e imune a chase. Cuidado: time de chase em F2/F3 causa ZERO."
    },
    {
      name: "Fase de Evento (Boruto/época)",
      cn: "janela rotativa",
      reward: "item de troca → loja do evento",
      tip: "Esquadrão elite da época dentro da Sala da Abundância. Jogue todo dia a janela aberta, guarde o item e decida a loja SÓ NO FIM — a melhor troca nem sempre é o ninja da vez."
    }
  ],
  cat: {
    name: "GATO DO DINHEIRO (Fukurukumaru) — a máquina de cupons",
    rules: [
      "Volta em JANELAS de evento (não é daily fixa o ano todo): quando abre, é prioridade máxima — 2 tentativas grátis/dia nos eventos típicos, recompensa por MARCO de dano.",
      "A recompensa escala com DANO TOTAL no gato (HP gigante, imune a controle) → mais dano = mais cupons em TODA janela.",
      "Combo infinito é a doutrina: amplificador de perseguições (chase +N) + invocações de limiar (5/10/20/30 combos) + dano de campo. O Han[5-caudas] (S!) é o amplificador clássico.",
      "FERRAMENTA: rode o cenário 🐱 Gato Infinito no DOMINUS — o motor simula a corrida de dano do SEU pool e diz quem fecha o loop infinito."
    ],
    doctrine: "ORDEM DA COMUNIDADE (Eveline/Tio Jeffrey): PRIMEIRO o SS do meta (classe Gengetsu) — ele NÃO é só PvP: é o carry da Masmorra do Lobo e escala com todo suporte do jogo. As equipes de farm (Kidomaru/Deidara/Han, Ringo/Choji/Sasori) vêm num SEGUNDO momento, reaproveitando os mesmos suportes. Equipe de farm é PvE puro — não espere performance dela em PvP."
  },
  verdict: "Resposta direta: SS do meta primeiro (classe Gengetsu — carry de PvP E da Masmorra do Lobo), suportes genéricos (Choji etc.) servem ao farm junto. Depois invista nos ninjas de farm anti-bestas (Han/Deidara/Kidomaru/Ringo) para multiplicar a renda do Gato/Lobo/Nove-Caudas. O DOMINUS valida com o SEU pool: rode os cenários e compare.",
  scenarios: [
    "💠 Masmorra de EXP (3★ = varredura)",
    "🪙 Masmorra de Moedas (NPC no tempo)",
    "📜 Masmorra de Reputação (invocações)",
    "🐺 Lobo Infinito (matilha)",
    "🦊 Nove-Caudas F1 (chase +500%)",
    "🥊 Nove-Caudas F2 (normal +100%)",
    "💥 Nove-Caudas F3 (mística +1000%)",
    "🎆 Fase de Evento (Boruto)",
    "🐱 Gato Infinito (cupons)"
  ]
}

// weeklyChecklist: garante item da Nove-Caudas 2×/dia
const wk = j.f2pEconomy?.weeklyChecklist
if (Array.isArray(wk)) {
  const hasKyuubi = wk.some((s) => /Nove-Caudas|九尾/i.test(s))
  if (!hasKyuubi) wk.push("Nove-Caudas 2×/dia enquanto o evento abre (dano acumulado = ranking) — 1 clear por fase já libera a varredura da fase.")
}

await Bun.write(path, JSON.stringify(j, null, 1) + '\n')
console.log('intel.json abundance reescrito ✓')
