# -*- coding: utf-8 -*-
# Adiciona o bloco "abundance" (Sala da Abundância 丰饶之间 + 福禄丸 + cupons)
# ao intel.json — cobertura pedida pelo usuário (foco F2P: renda antes de prestígio).
import json

P = '/home/z/my-project/src/data/intel.json'
d = json.load(open(P, encoding='utf-8'))

abundance = {
    "title": "SALA DA ABUNDÂNCIA (丰饶之间) — a fábrica de renda F2P",
    "note": "Diária que sustenta a CONTA INTEIRA (EXP/cobre/声望) + o 福禄丸 (a gata do dinheiro), que converte combo infinito em cupons. Quem ignora isso farma na mão pra sempre.",
    "modes": [
        {
            "name": "Treino de EXP (经验)",
            "cn": "经验修炼",
            "reward": "EXP da conta + material de upgrade",
            "tip": "Daily obrigatório: é daqui que sai o level do Main (e cada 5 níveis = próximo Main liberado). Faça sweep (扫荡) após 3★."
        },
        {
            "name": "Cobre (铜币)",
            "cn": "铜币争夺",
            "reward": "铜币 (moeda de equipamento/skill points)",
            "tip": "Equipamento come mais cobre do que produz — nunca deixe as tentativas acumularem. Complementa com 组织战 (guilda) e prêmios de rank."
        },
        {
            "name": "Reputação (声望)",
            "cn": "声望试炼",
            "reward": "声望 → 修炼通灵术 (invocações/passivas)",
            "tip": "A opinião comum de guia: '每日挑战丰饶之间可获得大量经验、铜币和声望' — o 声望 treina o sistema de invocações, que alimenta o próprio loop de chase."
        },
        {
            "name": "Fases rotativas de evento (ex.: Nova Geração)",
            "cn": "新世代再来 / fases 慕留人 (Boruto)",
            "reward": "Itens de evento → loja de troca (ninjas era Boruto, frags, recursos)",
            "tip": "Cada evento de época (Boruto/新世代) abre UMA fase dentro da 丰饶之间: jogue todo dia, guarde o item de troca e decida a loja NO FIM — a melhor troca nem sempre é o ninja da vez."
        }
    ],
    "cat": {
        "name": "讨伐福禄丸 — a gata do dinheiro (福禄丸)",
        "rules": [
            "Requisito lv 20+. Volta em JANELAS de evento (ex.: 福禄丸拜年 = 2 tentativas GRÁTIS/dia) — não é daily fixa o ano todo: quando o evento abre, é prioridade máxima.",
            "A recompensa escala com DANO TOTAL na gata (HP gigante, imune a CC, rodadas limitadas) → marcos de dano pagam cupons/点券/loja. Mais dano = mais renda, TODA janela.",
            "Combo infinito é a doutrina oficial: 追打次数+1 (amplificador) + 五山跳 (dano de campo) + pets de limiar (5/10/20/30连) convertem VOLUME de cadeia em dano — o guia CN chama 汉[五尾人柱力] (S!) de 丰饶之间必备忍者.",
            "FERRAMENTA: rode o cenário 🐱 Fukurukumaro no módulo DOMINUS — o motor simula a corrida de dano real do SEU pool e diz quem fecha o loop infinito (pesos: cadeia 1.60 × poder 0.55 — raridade compra keyword, não dano de gata)."
        ],
        "doctrine": "REGRA F2P: ativo que GERA RENDA vem antes de ativo de prestígio. Um ninja S do loop do gato se paga sozinho (mais cupons em TODA janela → mais 招募券/recursos → o SS chega mais rápido). SS pode esperar o banner certo; a janela do gato, não."
    },
    "verdict": "Resposta direta: pegue PRIMEIRO o pecinha que fecha o combo infinito da gata (o motor aponta quem do SEU pool fecha o loop — e se falta 1, é o alvo do próximo banner S barato). SS premium fica para o 封印招募/expedição planejada. Ninjas de evento podem adiar: entre eles e a renda da gata, a renda vence."
}

d['abundance'] = abundance
d['f2pEconomy']['weeklyChecklist'].insert(1, "Diário: 丰饶之间 (Sala da Abundância) até esgotar tentativas — EXP/cobre/声望. Se há evento de 福禄丸 aberto: as tentativas grátis do gato ANTES de qualquer outra daily (é a maior fonte de cupons).")

json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('abundance block added · weeklyChecklist =', len(d['f2pEconomy']['weeklyChecklist']))
