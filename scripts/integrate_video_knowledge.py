# -*- coding: utf-8 -*-
# ============================================================
# SISTEMA DOMINUS — v7.7: integra o material RESTANTE dos vídeos
# da comunidade BR (tiojeffreybr / ferus9908-Eveline / Mizutmoon):
#   1) regras de recursos (32k, 220 pulls, Fuin/Choji, Cobra, lojas, dupla conta)
#   2) prioridades de investimento (Hinata/Chōji/Darui → Menma/Gengetsu/Han
#      → Jiraiya/Juvito/Kakuzu) + ordem do passe da Expedição
#   3) chefes de guilda (Boss1 dano / Boss2 cobra combo / Boss3 estado)
#      + caminho de CP (raridade > nível, talismã Lv12, coleções...)
# Tudo em linguagem de jogador, sem jargão CN.
# ============================================================
import json, io

P = '/home/z/my-project/src/data/intel.json'
d = json.load(open(P, encoding='utf-8'))

# ---------- 1) f2pEconomy: +7 regras de bolso da comunidade ----------
d['f2pEconomy']['note'] = (
    d['f2pEconomy']['note']
    + ' As regras de bolso abaixo somam o que a comunidade BR repete em TODOS os '
      'guias de conta (vídeos de set/2026) — 32 mil, 220 pulls, scroll preto no Chōji.'
)

novas_regras = [
    {
        "name": "A regra dos 32 mil cupons",
        "detail": "Cupom guardado é pull garantido: a comunidade NÃO gasta convocações em banner comum — junta na casa dos 32 MIL e usa de uma vez onde o estoque rende mais (loja do mercador / evento certo). Gastar 10 aqui e 10 ali é a receita para nunca fechar banner nenhum.",
        "priority": "crítica"
    },
    {
        "name": "Teto de 220 pulls no banner SS",
        "detail": "F2P nunca passa de 220 convocações num mesmo banner SS: a garantia de fragmentos fecha a conta aí. Bateu o teto sem fechar? Para, guarda o resto e mira no próximo — o contador volta do zero de qualquer jeito.",
        "priority": "crítica"
    },
    {
        "name": "Fuin primeiro; scroll preto é do Chōji",
        "detail": "No começo da conta o scroll de selo (Fuin) empurra o progresso. Depois do nível 50, TODO scroll preto vai no Chōji [Shippuden] — ele é requisito de farm no Gato E no Phantom, então não é gasto, é investimento.",
        "priority": "alta"
    },
    {
        "name": "Scroll amarelo só em banner SS",
        "detail": "Nunca queime scroll amarelo em banner de S/A. SS novo quase sempre abre em DOIS banners ao mesmo tempo — decida ANTES qual dos dois você fecha e ignore o outro até fechar.",
        "priority": "alta"
    },
    {
        "name": "Lojas: onde cada moeda rende",
        "detail": "Loja da Arena (compra SEMANAL) = fragmentos de bestas + material de evolução. Loja da Expedição = PEDRAS DE ATRIBUTO em primeiro lugar, sempre. Mercador = só com o estoque cheio (regra dos 32 mil).",
        "priority": "alta"
    },
    {
        "name": "Habilidade da Cobra = destino dos cupons",
        "detail": "Os fragmentos da habilidade da Cobra (invocação de end-game) se compram com cupons na loja — destino melhor do que banner comum, e o farm de fim de conta sente a diferença.",
        "priority": "média"
    },
    {
        "name": "Duas contas, dois papéis",
        "detail": "Quem leva a sério roda uma conta de META e uma de DIVERSÃO. F2P que tenta ser as duas coisas na mesma conta não fecha banner nenhum — escolha o papel antes de gastar.",
        "priority": "média"
    },
]
names_existentes = {r['name'] for r in d['f2pEconomy']['rules']}
for r in novas_regras:
    if r['name'] not in names_existentes:
        d['f2pEconomy']['rules'].append(r)

# ---------- 2) investPriority (NOVO) ----------
d['investPriority'] = {
    "title": "🎯 QUEM BUSCAR PRIMEIRO — a ordem de investimento da comunidade",
    "note": "Prioridades que os vídeos da comunidade BR repetem em todo guia de conta nova (set/2026), cruzadas com as exigências das masmorras do card acima. Regra de ouro dos guias: SS do meta PRIMEIRO — time de farm é o segundo passo, não o primeiro.",
    "stages": [
        {
            "icon": "🌱",
            "label": "Primeiros passos",
            "items": [
                {
                    "id": "248",
                    "name": "Hinata",
                    "tag": "1º S obrigatório",
                    "why": "O primeiro S que os guias mandam garantir. O kit dela segura o early game inteiro enquanto o time não fecha — utilidade imediata, sem investimento escondido."
                },
                {
                    "id": "112",
                    "name": "Chōji [Shippuden]",
                    "tag": "S obrigatório",
                    "why": "Amplifica o crítico do time e derruba defesa/resistência. Aparece nas comps do Gato, do Lobo E do Phantom — o suporte que mais rende por fragmento gasto."
                },
                {
                    "id": "158",
                    "name": "Darui",
                    "tag": "rank-S grátis",
                    "why": "O melhor rank-S que se pega de graça: dano de raio alto + buff forte. Os vídeos tratam como peça obrigatória do início ao meio de conta."
                }
            ]
        },
        {
            "icon": "⚔️",
            "label": "Meio de conta",
            "items": [
                {
                    "id": None,
                    "note": "Menma fora do catálogo do engine (346) — o DOMINUS escolhe o melhor substituto do seu pool",
                    "name": "Menma",
                    "tag": "SS do banner standard",
                    "why": "No banner standard os guias pegam MENMA antes do Moo: escala melhor no farm e entra no lugar do Kidōmaru no Gato nível 2."
                },
                {
                    "id": "212",
                    "name": "Gengetsu Hōzuki (Edo)",
                    "tag": "carry universal",
                    "why": "Carrega o Gato e o Lobo no nível meta e ainda é carry de PvP — nenhum outro SS serve em tantos lugares. Se for fechar UM banner caro, é esse."
                },
                {
                    "id": "136",
                    "name": "Han (5 Caudas)",
                    "tag": "amplificador",
                    "why": "+chase pro time todo round e imunidade a debuff: o suporte que faz o farm render no Gato, no Lobo e nos chefes de guilda."
                }
            ]
        },
        {
            "icon": "👑",
            "label": "Meta (end game)",
            "items": [
                {
                    "id": "58",
                    "note": "use a versão limitada mais recente de Jiraiya que tiver — a do engine (58) é a aproximação",
                    "name": "Jiraiya (limitado)",
                    "tag": "SS do momento",
                    "why": "O limitado mais forte do meta atual: dano e suporte no mesmo kit. Domina o Lobo nível 2 e o Phantom nível 2 nos guias."
                },
                {
                    "id": None,
                    "note": "Obito Jinchūriki do Jūbi — fora do catálogo do engine",
                    "name": "Juvito",
                    "tag": "deus do PvP",
                    "why": "O PvP de set/2026 gira em TORNO do time de FOGO dele: Juvito é o núcleo absoluto, com Madara, Menma e Tsunade no tier 0. Raikage e Moo ficam de fora do PvP — faltam suportes."
                },
                {
                    "id": "90",
                    "name": "Kakuzu",
                    "tag": "o S que sobrevive",
                    "why": "O ÚNICO rank-S que continua útil no meta alto (sobrevivência + passiva). Os outros S viram enfeite — por isso os guias mandam pular S no scroll amarelo."
                }
            ]
        }
    ],
    "expedition": {
        "title": "Ordem do passe da Expedição Ninja — quem fechar primeiro",
        "order": [
            {
                "id": "AD0034",
                "name": "Kimimaro (Edo)",
                "pos": "#1",
                "why": "#1 absoluto dos guias: dano alto, barreira + espinhos e sobrevive no PvP — raro para ninja de passe."
            },
            {
                "id": "61",
                "name": "Minato (4º Hokage)",
                "pos": "#2",
                "why": "Buff + escudo: serve no farm e divide entre vários times — o suporte mais reutilizável do passe."
            },
            {
                "id": "211",
                "name": "Hashirama (Edo)",
                "pos": "#3",
                "why": "SS sólido que fecha vaga de time meta quando não há limitado melhor na conta."
            },
            {
                "id": None,
                "note": "fora do catálogo (passe 03/2026)",
                "name": "Fuka",
                "pos": "#4",
                "why": "SS da temporada de 03/2026 — pegue se o passe da época ainda estiver aberto."
            },
            {
                "id": "57",
                "note": "par de ÁGUA com Kushina (195) — liga com o Minato",
                "name": "Tobirama / Kushina",
                "pos": "#5",
                "why": "Time de ÁGUA e liga com o Minato — uso situacional, só com o topo já coberto."
            },
            {
                "id": "155",
                "note": "Zetsu é a aproximação do catálogo; Guran fora dele",
                "name": "Black Zetsu / Guran",
                "pos": "#6",
                "why": "PvE / completa facção — só quando tudo acima estiver coberto."
            }
        ]
    }
}

# ---------- 3) progressao (NOVO): CP + guilda ----------
d['progressao'] = {
    "title": "📈 PROGRESSÃO & GUILDA — onde cada recurso vira poder",
    "note": "O caminho de CP que os guias da comunidade seguem, NA ORDEM, + a receita dos 3 chefes de guilda. CP mal gasto queima o plano de 12 meses inteiro — siga a sequência e só então pule a fila.",
    "cpPath": [
        {
            "step": "1",
            "name": "Equipamento da Expedição",
            "detail": "Subir a RARIDADE (roxo → dourado) vale mais que subir o nível do item. Primeiro destino de recurso — antes de qualquer upgrade caro."
        },
        {
            "step": "2",
            "name": "Talismãs",
            "detail": "No gacha de cobre: primeiro sobe TUDO até Lv12, só depois começa a rerolar. Rerolar antes do 12 é queimar cobre à toa."
        },
        {
            "step": "3",
            "name": "Coleções & aniversariantes",
            "detail": "Ninjas de coleção e convites de aniversário dão buff de velocidade de iniciação — barato e permanente. Kakashi (convite de aniversário) é o da temporada."
        },
        {
            "step": "4",
            "name": "Facção, dormitório e guilda",
            "detail": "Bônus passivos de conta: facção > dormitório > contribuição diária da guilda. Nenhum pede grana — pedem rotina."
        },
        {
            "step": "5",
            "name": "Bestas",
            "detail": "Fecham o pacote: os fragmentos saem da compra SEMANAL da loja da Arena (regra das lojas no card de recursos)."
        }
    ],
    "sets": "Conjuntos do momento (notícias de set/2026): 🐈‍⬛ GATO PRETO = dano (par do Menma) · 🌸 FLOR VERDE / JASMIM = sobrevivência e escudo.",
    "guildBosses": [
        {
            "boss": "Chefe 1",
            "goal": "Dano puro (3★)",
            "team": "seu maior burst + amplificadores",
            "comp": "Sem pegadinha: é prova de dano total. Leve o carry de maior dano e quem o buffa — o mesmo time que brilha no Gato costuma fechar 3★ aqui."
        },
        {
            "boss": "Chefe 2 (Cobra)",
            "goal": "Contagem de COMBO",
            "team": "Kidōmaru (Edo) + MC Vento + Han",
            "comp": "Pontua por COMBO: cadeia longa de chase é o que vale. O trio clássico empilha chases sem parar — mesmo DNA do farm do Gato."
        },
        {
            "boss": "Chefe 3",
            "goal": "Estado ACUMULADO",
            "team": "Han + Konohamaru (Jovem) + rotativos",
            "comp": "Pontua quem empilha EFEITO DE ESTADO: núcleo com Han e o Jovem Konohamaru, trocando as vagas restantes por ninjas que aplicam estado."
        }
    ]
}

d['updated'] = '2026-09-29'

json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('OK — rules:', len(d['f2pEconomy']['rules']),
      '| investPriority stages:', len(d['investPriority']['stages']),
      '| progressao cpPath:', len(d['progressao']['cpPath']),
      '| guildBosses:', len(d['progressao']['guildBosses']))
