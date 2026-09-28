// Reescreve intel.json:
// 1) NOVA key rewardsChain — a cadeia "evento diário → requisito → recompensa → acumulado semanal"
// 2) Zero CN em campos de conteúdo (termos traduzidos p/ linguagem da comunidade BR)
// 3) CN mantido SÓ onde serve para ACHAR no jogo: menus (Benefícios/福利), canal WeChat, nomes de servidor/ninja (campos .cn/.zone)
import { readFileSync, writeFileSync } from 'fs'

const PATH = '/home/z/my-project/src/data/intel.json'
const j = JSON.parse(readFileSync(PATH, 'utf-8'))

// ---------- 1. REWARDS CHAIN (a resposta ao feedback: alinhamento com recompensa semanal) ----------
j.rewardsChain = {
  title: 'DO EVENTO DIÁRIO AO PRÊMIO SEMANAL',
  note: 'Cada evento exige UMA coisa da sua conta e devolve UMA moeda. Esta é a cadeia completa: o que o evento pede, o que paga no dia e o que acumula para a recompensa semanal.',
  order: 'Ordem do dia (~20 min): Masmorra de EXP → Masmorra de Moedas → Masmorra de Reputação → Lobo Infinito → missões diárias → Nove-Caudas 2× → Gato / Fase de Evento quando a janela abrir',
  resetNote: 'Reset diário 18:00 BR · Reset semanal SEGUNDA 18:00 BR (o rank do Lobo e as janelas semanais fecham). Perdeu 1 dia de masmorra = ~14% da renda semanal daquela moeda — varredura só compensa no mesmo dia.',
  items: [
    {
      icon: '💠', name: 'Masmorra de EXP (Trial Room)', cadence: 'DIÁRIA',
      req: 'Vencer com 4 ninjas VIVOS = 3 estrelas → destrava a VARREDURA (repetir o andar instantaneamente, sem batalhar).',
      gain: 'EXP da conta (subir de nível = mais talentos de Main) + material de upgrade.',
      weekly: 'A renda soma dia a dia; 3★ no andar mais alto mantém o valor/dia no teto. Com 3★, a varredura entrega o andar máximo em 2 toques.',
      scenario: 'Masmorra de EXP',
    },
    {
      icon: '🪙', name: 'Masmorra de Moedas (Bounty Trial)', cadence: 'DIÁRIA',
      req: 'Derrubar o NPC único ANTES do tempo acabar (dificuldade sobe com a conta: lv19/32/44/56).',
      gain: 'Cobre — a moeda que trava upgrade de equipamento e habilidades.',
      weekly: '7 dias de cobre = os upgrades de equipamento da semana. Subiu de andar? A recompensa do dia inteiro aumenta junto.',
      scenario: 'Masmorra de Moedas',
    },
    {
      icon: '📜', name: 'Masmorra de Reputação (Repute Trial)', cadence: 'DIÁRIA',
      req: 'Aguentar uma luta LONGA: chefe + 2 ajudantes — sobrevivência vale mais que burst.',
      gain: 'Reputação — a moeda que TREINA invocações (kuchiyose).',
      weekly: 'Reputação vira nível de invocação, que vira chase mais forte — realimenta o combo do seu time principal.',
      scenario: 'Masmorra de Reputação',
    },
    {
      icon: '🐺', name: 'Lobo Infinito (Masmorra do Lobo)', cadence: 'DIÁRIA',
      req: 'Matar o MÁXIMO de lobos da matilha antes de cair (6/6 = teto). Suportes primeiro, carry de burst por último.',
      gain: 'Recursos de personagens limitados + posição no ranking.',
      weekly: 'O ranking é SEMANAL e fecha no reset de segunda — o dano/abates acumulados da semana decidem o prêmio.',
      scenario: 'Lobo Infinito',
    },
    {
      icon: '🦊', name: 'Batalha das Nove-Caudas', cadence: '2×/DIA quando abre',
      req: 'Dano ACUMULADO bruto em 3 fases com aura diferente: F1 chase +500% · F2 ataque normal +100% (imune a chase) · F3 jutsu místico +1000% (imune a chase).',
      gain: 'Marcos de dano → cupons/recursos + ranking por dano.',
      weekly: 'As 2 tentativas do dia não acumulam para depois — dano que você não deu hoje NÃO entra no total. Nunca deixe tentativa morrer.',
      scenario: 'Nove-Caudas F1/F2/F3',
    },
    {
      icon: '🐱', name: 'Gato Infinito (Fukurukumaru)', cadence: 'JANELA DE EVENTO',
      req: 'Dano no gato de HP gigante (imune a controle) — quem fecha o loop de chase infinito domina. Tentativas grátis por dia na janela.',
      gain: 'CUPONS (moeda de recrutamento premium) por marco de dano.',
      weekly: 'A janela é CURTA — usar as tentativas grátis TODO dia de janela é a diferença entre 1 e 10-pulls de graça.',
      scenario: 'Gato Infinito',
    },
    {
      icon: '🎆', name: 'Fase de Evento (Boruto/época)', cadence: 'JANELA ROTATIVA',
      req: 'Esquadrão elite com chase forte — limpar as ondas (ideal: em 1 turno só, como ensinam os vídeos de ranking).',
      gain: 'Item de troca → loja do evento (fragmentos, adornos, recursos).',
      weekly: 'A loja FECHA junto com o evento — item que sobra e não é trocado vira nada. Priorize fragmentos que completam time.',
      scenario: 'Fase de Evento (Boruto)',
    },
    {
      icon: '✅', name: 'Missões diárias (atividade)', cadence: 'DIÁRIA',
      req: 'Completar as missões do dia — as 4 masmorras acima + duelos já entregam a maior parte da atividade.',
      gain: 'Cofres de atividade → convocações, energia e recursos.',
      weekly: 'A barra de atividade SEMANAL paga no topo — dia sem dailies quebra a barra da semana inteira.',
      scenario: '—',
    },
  ],
}

// ---------- 2. EVENTOS reescritos (PT primeiro, CN só como referência de busca) ----------
const EVENTS_NEW = [
  ['Torneio de Batalha (斗祭战场) — NOVO HORÁRIO', 'HORÁRIO MUDOU na atualização de 10/09 (era 20h). Challenges não usados acumulam até 10/semana — agora o F2P nunca perde tentativa por falta de tempo.'],
  ['Recarga de outubro: cashback + Loja de festival', 'Recarga acumulada dá equipamento limitado + pedras de forja. F2P: ignore, mas anote que os PACOTES de 25/09–02/10 são os únicos com nota C/B aceitável se você já decidiu investir pouco.'],
  ['PREVISÃO: novos servidores de outubro (anúncio oficial)', 'Toda véspera de mês a Tencent publica o calendário de servidores novos (fonte: feed oficial). Se você quer começar em OUTUBRO, espere o anúncio e entre no DIA 1 do servidor — bônus de abertura valem um S inteiro.'],
  ['Provação Gêmea 2v2 (双生试炼)', 'Duo ou match solo, 2v2, nível 50+. Recompensas boas para quem está subindo — jogue com um parceiro fixo da organização.'],
  ['Festival do Outono (月满金秋)', 'Corrida do Tonton e roleta do encontro diária (chance de Shizune [Fada]) até 02/10; bônus de outono: +2 duelos ranqueados, +1 recuperação de sobrevivência, bônus de moeda/exp até 09/10.'],
  ['Banner: Hanabi Hyuga [Fada] (S) + tarefas de redução', 'Recrutamento limitado 01/10→30/11 CN. Tarefas do festival da Hanabi (01–13/10) trocam adornos/martelos por fragmentos DELA + S aleatório + jade de treino. VEREDITO DA COMUNIDADE: suporte de iniciativa divertida, ok p/ contas novas, NÃO quebra o meta — F2P pode pular e guardar para o próximo Banner do Selo (SS).'],
  ['Expedição Ninja (忍界远征) — SS Teuchi no passe', 'Nível 60+. O SS Teuchi vem do passe da expedição. Fases de provisões: 300 até 25/09, 250 até 05/10, 200 até 23/10, 150 até 13/11, 100 até 17/12 — CADA DIA QUE PASSA VALE MENOS, avance cedo.'],
  ['Espaço-Tempo (时空间) — Novo Cross-Server (BO3)', 'Nível 60+ e 3 mains desbloqueados. Seletivas de 2 semanas em pontos; top 128 vai à Batalha do Pico. Precisa de TRÊS esquadrões fortes — o modo AUTO do DOMINUS prepara os três.'],
  ['Reset diário do servidor', 'Faça as missões diárias ANTES do reset: 18h de Brasília fecha o dia do servidor chinês.'],
  ['Manutenção com queda + NOVO código de brinde', 'Após a queda, ~12:00 CN (01:00 BR), o canal oficial do WeChat (火影忍者忍者新世代) publica o código do lote. É AÍ que nascem os códigos — veja o painel de CDKeys.'],
  ['Escolta da Organização (组织护送) — 2ª corrida ampliada', 'Ampliada em +30min na atualização de 10/09. Confirme com o líder da organização.'],
  ['Grandes eventos de guilda / cross-server', 'Fim de semana é o pico de eventos. Reserve a manhã de sábado/domingo no Brasil.'],
]
j.events.forEach((e, i) => {
  if (EVENTS_NEW[i]) { e.name = EVENTS_NEW[i][0]; e.tip = EVENTS_NEW[i][1] }
})

// ---------- 3. f2pEconomy: rules reescritas + checklist ----------
const RULES_NEW = [
  ['Regra do dia 1º', 'Todo dia 1º de mês abre um banner mensal de ninja S. Hanabi (01/10) é o de outubro. NUNCA gaste convocações fora do banner que você decidiu fechar — o resto do mês é só farm.', 'crítica'],
  ['Regra do Banner do Selo (SS premium)', 'SS premium via Selo (50 fragmentos + ciclo de apoio que devolve +30) é a ÚNICA rota que vale juntar fragmento fora de evento. Padrão 2026: 1 Banner do Selo a cada ~2–3 meses (Gengetsu 02 → Mū 05 → Homem Mascarado 08). Espere o próximo perto de nov/2026.', 'crítica'],
  ['Expedição Ninja = gerador de SS F2P', '2026 teve DOIS SS no passe: Fuka (03) e Teuchi (09). Cada temporada entrega um ninja de passe. Faça TODAS as temporadas: é 1 SS + adornos (Gato Negro 玄猫 / Escuridão 幽冥) + recursos por ~3 meses de jogo leve.', 'alta'],
  ['Banner de Força = só com desconto garantido', 'Banner de força (Jiraiya 07, A3 04, Tsunade 01) é caro. Entre só se o evento tiver preço promocional/cumulativo que você ia pagar de qualquer forma. Senão, passe.', 'média'],
  ['Código de brinde = renda obrigatória', '2 min por manutenção: pegue o código no canal oficial do WeChat e resgate no jogo. Lote atual EXPIRA 30/09. Próximo: ~08/10. Somado no ano equivale a vários 10-pulls de graça.', 'crítica'],
  ['Invocações: guarde pílulas para o rate-up', 'As janelas rate-up (pares por dia) voltam todo mês. Só treine invocação no dia do PAR que fecha SEU loop de chase (ex.: falta Queda? espere o par com chase de queda — janelas no bloco de invocações).', 'alta'],
  ['Marco de 60: expedicionário', 'A Expedição pede nível 60. De servidor novo: chegue no 60 na 1ª semana (dailies + energia comprada 2×/dia) para não perder a fase de provisões 300 (11/09→25/09 padrão de temporada).', 'alta'],
  ['Fusão de servidor não te derruba', 'Fusões juntam servidores velhos; servidor novo nunca é fundido cedo. Outra razão para começar num servidor de 24–29/09 em vez de um de 2024.', 'média'],
]
RULES_NEW.forEach(([name, detail, priority], i) => {
  if (j.f2pEconomy.rules[i]) { j.f2pEconomy.rules[i].name = name; j.f2pEconomy.rules[i].detail = detail; j.f2pEconomy.rules[i].priority = priority }
})

j.f2pEconomy.weeklyChecklist = [
  'SEG 18:00 BR (reset semanal CN): gastar as tentativas acumuladas do Torneio de Batalha (até 10/sem).',
  'Diário: Sala da Abundância até esgotar tentativas — EXP/cobre/reputação. Janela do Gato (Fukurukumaru) aberta? Faça as tentativas grátis do gato ANTES de qualquer outra daily (é a maior fonte de cupons).',
  'Diário: dailies antes das 18:00 BR + check-in do mini-programa WeChat.',
  '5ª feira pós-manutenção: ler o anúncio no feed oficial + pegar o código de brinde no canal oficial do WeChat.',
  'Sáb/Dom: eventos de organização (escolta 2ª corrida 07:00–08:30 BR) e lutas de guilda.',
  'Todo dia 1º do mês: decidir o banner do mês ANTES de gastar convocações.',
  'Nove-Caudas 2×/dia enquanto o evento estiver aberto (dano acumulado = ranking) — 1 clear por fase já libera a varredura da fase.',
]

// ---------- 4. summonsNews reescrito ----------
j.summonsNews.title = 'Sistema de Invocações (通灵) — o que mudou em setembro'
j.summonsNews.items = [
  {
    name: 'Isobu Filhote (Bijuu de 3 caudas)', type: 'NOVO — invocação de bijuu',
    detail: 'Aumenta o DANO dos chases e dá ao Main ganho de defesa+resistência quando persegue. Obtida na loja de invocações (通灵商店) — moeda de troca F2P.',
    why: 'É a invocação de ENDGAME para times de chase: multiplica o ciclo de chases inteiro.',
  },
  {
    name: 'Enma, o Rei Macaco (猿魔) — invocação de ORGANIZAÇÃO', type: 'NOVO — invocação de organização',
    detail: 'Desbloqueia ao levar o Pássaro de 3 Pernas (三足鸟) ao nível 120. Em campo: REDUZ taijutsu/ninjutsu inimigo e BUFFA os aliados.',
    why: 'Debuff de stat em toda a luta = o que separa arena de ponta. Combine com a organização ativa.',
  },
  {
    name: 'Rate-up rotativo de invocações (evento 04–09/09)', type: 'padrão recorrente',
    detail: 'Ordem das janelas: Enma & Gamakichi → Kamaitachi & Corvo → Oni Furioso & Lesminha → Tubarão & Serpente Azul → Aranha & Cão Ninja. Volta nos eventos — cada dia um par com chance alta.',
    why: 'Guarde pílulas de invocação/pergaminhos para as janelas do par que completa SUA cadeia quebrada (ex.: falta Queda? espere o par Lesminha/Oni Furioso).',
  },
  {
    name: 'Regra de ouro das invocações', type: 'mechanics',
    detail: 'Cada invocação tem 3 variantes de chase (a 1ª vem de graça; as outras 2 destravam com treinamento). A invocação persegue exatamente como um ninja: [gatilho] → [estado].',
    why: 'No simulador você escolhe a invocação + variante e a cadeia recalcula — teste qual variante fecha o seu loop infinito.',
  },
]

// ---------- 5. DICT global nos campos de texto restantes ----------
const DICT = [
  // combat terms (específicos primeiro)
  [/追打次数/g, 'chase extra'], [/追打/g, 'chase'],
  [/奥义/g, 'jutsu místico'], [/普攻次数/g, 'ataques normais extras'], [/普攻/g, 'ataque normal'],
  [/连击率/g, 'taxa de combo'], [/连击/g, 'combo'],
  [/倒地/g, 'Queda'], [/小浮空/g, 'Ar Leve'], [/大浮空/g, 'Ar Alto'], [/击退/g, 'Recuo'],
  [/点燃/g, 'Queimadura'], [/中毒/g, 'Veneno'], [/定身/g, 'Paralisia'], [/混乱/g, 'Confusão'],
  [/封穴/g, 'Bloqueio de Chakra'], [/打断/g, 'Interrupção'], [/免疫/g, 'Imunidade'], [/复活/g, 'Ressurreição'],
  [/每回合至多/g, 'até'],
  // economia
  [/招募券/g, 'convocações'], [/口令码/g, 'código de brinde'],
  [/公众号\s*火影忍者忍者新世代/g, 'canal oficial do WeChat (火影忍者忍者新世代)'],
  [/公众号/g, 'canal oficial do WeChat'],
  [/封印招募/g, 'Banner do Selo (SS)'], [/强忍降临/g, 'Banner de Força'],
  [/限定招募/g, 'banner mensal S'], [/通灵丸/g, 'pílulas de invocação'],
  [/体力/g, 'energia'], [/合服/g, 'fusão de servidor'],
  [/忍具/g, 'equipamento'], [/点券/g, 'tickets'], [/福袋/g, 'pacotes de sorte'], [/元宝/g, 'lingotes'],
  // eventos/sistemas
  [/新服开启预告/g, 'anúncio de novos servidores'], [/双生试炼/g, 'Provação Gêmea'],
  [/月满金秋/g, 'Festival do Outono'], [/豚豚奔月/g, 'corrida do Tonton'],
  [/佳人有约/g, 'roleta do encontro'], [/秋日助力/g, 'bônus de outono'],
  [/轻松减负/g, 'tarefas de redução'], [/花火缭乱/g, 'tarefas do festival da Hanabi'],
  [/发饰/g, 'adornos'], [/锤子/g, 'martelos'], [/修行灵玉/g, 'jade de treino'],
  [/忍界远征/g, 'Expedição Ninja'], [/令状/g, 'passe'], [/粮草/g, 'provisões'],
  [/时空间/g, 'Espaço-Tempo'], [/巅峰之战/g, 'Batalha do Pico'],
  [/组织护送/g, 'Escolta da Organização'], [/斗祭战场/g, 'Torneio de Batalha'],
  [/充值返利/g, 'cashback de recarga'], [/丰饶之间/g, 'Sala da Abundância'],
  [/福禄丸/g, 'Gato (Fukurukumaru)'], [/声望/g, 'reputação'], [/护送/g, 'escolta'],
  [/先攻/g, 'iniciativa'], [/B站/g, 'Bilibili'],
  [/玄猫/g, 'Gato Negro (玄猫)'], [/幽冥/g, 'Escuridão (幽冥)'],
  [/战令/g, 'passe'], [/手打/g, 'Teuchi'], [/不风/g, 'Fuka'], [/不动/g, 'Fudo'],
  // invocações
  [/幼年矶抚/g, 'Isobu Filhote'], [/猿魔/g, 'Enma'], [/组织通灵兽/g, 'invocação de organização'],
  [/三足鸟/g, 'Pássaro de 3 Pernas'], [/通灵商店/g, 'loja de invocações'],
  [/蛤蟆吉/g, 'Gamakichi'], [/镰鼬/g, 'Kamaitachi'], [/乌鸦/g, 'Corvo'],
  [/怒鬼/g, 'Oni Furioso'], [/小蛞蝓/g, 'Lesminha'], [/鲛鲨/g, 'Tubarão'],
  [/蓝蛇/g, 'Serpente Azul'], [/蜘蛛/g, 'Aranha'], [/忍犬/g, 'Cão Ninja'],
  [/卷轴/g, 'pergaminhos'], [/通灵/g, 'invocação'],
  // ninjas
  [/小南/g, 'Konan'], [/樱/g, 'Sakura'], [/井野/g, 'Ino'], [/佐井/g, 'Sai'],
  [/泳装/g, 'de verão'], [/忍者之路/g, 'Caminho Ninja (RTN)'],
  // servidores
  [/微信(\d+)区/g, 'WeChat-$1'], [/新区/g, 'servidores novos'],
  [/微信专区/g, 'zona WeChat'], [/手Q/g, 'QQ'],
]
const SKIP = /releaseCalendar\.entries\[\d+\]\.cn$|newServers\.entries\[\d+\]\.(zone|name)$|searchKeywords\[\d+\]\.cn$|mains\[\d+\]\.(namePt|signature|why)$|sources\.\d+\.(name|desc)$/
function scrub(node, path) {
  if (typeof node === 'string') {
    if (SKIP.test(path)) return node
    let s = node
    for (const [re, rep] of DICT) s = s.replace(re, rep)
    return s
  }
  if (Array.isArray(node)) return node.map((v, i) => scrub(v, `${path}[${i}]`))
  if (node && typeof node === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(node)) out[k] = scrub(v, path ? `${path}.${k}` : k)
    return out
  }
  return node
}
let out = scrub(j, '')

// fixes de dupla tradução
const FIXES = [
  [/perseguições \(chase\)/g, 'chases'],
  [/perseguições/g, 'chases'], [/perseguição/g, 'chase'],
  [/Teuchi \(Teuchi\)/g, 'Teuchi'],
  [/Yamata \(Yamata\)/g, 'Yamata'],
  [/Servidores QQ \(QQ\)/g, 'Servidores QQ'],
  [/Servidores WeChat \(zona WeChat\)/g, 'Servidores WeChat'],
  [/no WeChat canal oficial do WeChat/g, 'no canal oficial do WeChat'],
  [/passe passe/g, 'passe'],
  [/Banner de Força \(banner de força\)/g, 'Banner de Força'],
  [/Servidores novos \(servidores novos\)/g, 'Servidores novos'],
  [/Fusões \(fusão de servidor\)/g, 'Fusões de servidor'],
  [/fusão de servidor \(fusões\)/g, 'Fusões de servidor'],
  [/Menu Benefícios \(福利\)/g, 'Menu Benefícios (福利)'],
  [/Centro de Trocas \(兑换中心\)/g, 'Centro de Trocas (兑换中心)'],
  [/menu CDK兑换码/g, 'menu CDK'],
  [/de código de brinde \(código de voz\)/g, 'de código de brinde (口令码)'],
  [/código de brinde — lote/g, 'código de brinde — lote'],
  [/Os 3 do bond Caminho Ninja \(RTN\)/g, 'O trio do vínculo Caminho Ninja (RTN)'],
  [/LOJA DE INVOCações/g, 'loja de invocações'],
  [/忍界pergaminhos/g, 'pergaminhos do mundo ninja'],
  [/canal oficial do WeChat WeChat/g, 'canal oficial do WeChat'],
  [/os código de brinde/g, 'os códigos de brinde'],
  [/ÓTIMAs em área/g, 'Jutsus místicos em área'],
  [/ÓTIMA em área/g, 'Jutsu místico em área'],
  [/微信521–524/g, 'WeChat 521–524'],
  [/微信(\d+)–(\d+)/g, 'WeChat $1–$2'],
  [/janela 五月/g, 'janela de maio'],
  [/trava óTIMAs/g, 'trava jutsus místicos'],
  [/na 新忍之路/g, 'na rota de novato (新忍之路)'],
  [/qIuando/g, 'quando'],
]
function fixAll(node) {
  if (typeof node === 'string') { let s = node; for (const [re, rep] of FIXES) s = s.replace(re, rep); return s }
  if (Array.isArray(node)) return node.map(fixAll)
  if (node && typeof node === 'object') { const o = {}; for (const [k, v] of Object.entries(node)) o[k] = fixAll(v); return o }
  return node
}
out = fixAll(out)

// re-aplica eventos DEPOIS do scrub (o DICT traduzia o CN de referência dentro dos nomes)
j.events.forEach((e, i) => {
  if (EVENTS_NEW[i]) { e.name = EVENTS_NEW[i][0]; e.tip = EVENTS_NEW[i][1] }
})
out.events = j.events

// cdkeys howTo com menu CN de referência preservado
out.cdkeys.howTo = [
  'DENTRO DO JOGO: Menu Benefícios (福利) → Centro de Trocas (兑换中心) → cole o código.',
  'FORA DO JOGO: Site oficial (hyrzol.qq.com/cp/a20180807cdk/) ou WeChat → menu CDK → servidor + personagem → cole o código.',
]

writeFileSync(PATH, JSON.stringify(out, null, 1) + '\n', 'utf-8')

// relatório
const CN = /[\u4e00-\u9fff]+/g
let remaining = []
function report(node, path) {
  if (typeof node === 'string') { if (CN.test(node) && !SKIP.test(path)) remaining.push(path); return }
  if (Array.isArray(node)) return node.forEach((v, i) => report(v, `${path}[${i}]`))
  if (node && typeof node === 'object') return Object.entries(node).forEach(([k, v]) => report(v, path ? `${path}.${k}` : k))
}
report(out, '')
console.log('REWARDS CHAIN OK — items:', out.rewardsChain.items.length)
console.log('CN restante FORA de campos de referência:', remaining.length)
remaining.slice(0, 30).forEach(p => console.log('  ·', p))
