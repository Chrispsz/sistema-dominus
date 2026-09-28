#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v7.10 — masmorras: pesquisa de turnos confirmada (fontes CN: títulos Bilibili +
tgbus/gamersky/9game). Cadeia real: NÍVEIS (derrotou, acabou) → MODO INFINITO
(10 turnos, boss VOLTA ao ser derrotado) → INFERNO (炼狱). Ranking semanal paga
~1.000 cupons/semana (~4.000/mês, fonte tgbus). Lobo = 'prova de EXP' no jogo
(经验试炼) porque comida É o EXP dos ninjas. Boruto = 3 salas, 2 tentativas/dia.
"""
import json

P = 'src/data/intel.json'
d = json.load(open(P, encoding='utf-8'))
m = d['masmorras']

m['title'] = 'MASMORRAS DE FARM — ryos, comida e fragmentos (níveis → Infinito → Inferno → cupons)'

m['note'] = (
    'A visão da comunidade: só existem 3 masmorras de farm — o GATO paga RYOS (dinheiro), '
    'o LOBO paga COMIDA e a dos NINJAS (Phantom) paga FRAGMENTOS. Todas seguem a MESMA cadeia: '
    'NÍVEIS (derrotou o chefe, acabou — sem score, é limpeza de progresso) → MODO INFINITO '
    '(10 TURNOS: o chefe VOLTA ao ser derrotado, então marque o MÁXIMO até o turno 10) → '
    'INFERNO (炼狱: o mesmo modo no teto, o HP inflado do ranking dos monstros). A pontuação do '
    'Infinito/Inferno decide o RANKING SEMANAL, que paga ~1.000 CUPONS por semana (~4.000/mês) '
    'no reset de segunda. Curiosidade que fecha a confusão: no jogo CN o LOBO é a "prova de EXP" '
    '(经验试炼) — porque COMIDA é o EXP dos ninjas; não existe masmorra de EXP separada.'
)

m['order'] = (
    'Ordem do dia (~15 min): 3 masmorras de farm (Gato → Lobo → Ninjas, pontue no Modo Infinito) '
    '→ missões diárias → Nove-Caudas 2× quando abrir. O BORUTO são 3 salas limitadas (2 tentativas/dia) '
    'dentro da Sala da Abundância — SÓ DERROTAR, recompensa de progresso, sem ranking: qualquer comp '
    'honesta fecha; não gasta tempo de quebra-cabeça.'
)

m['resetNote'] = (
    '⏰ Reset diário 18:00 BR · Reset semanal SEGUNDA 18:00 BR — fecha o RANKING das 3 masmorras e '
    'PAGA os cupons (~1.000/semana no conjunto das faixas; a faixa do ranking muda o valor). '
    'Perdeu 1 dia de pontuação = ~14% da renda semanal daquela masmorra — pontue desde segunda.'
)

MODES = {mo['scId']: mo for mo in m['modes']}

# 🐺 Lobo
lobo = MODES['abWolves']
lobo['cadence'] = 'NÍVEIS → MODO INFINITO → INFERNO'
lobo['req'] = (
    'NÍVEIS: derrotou o lobo, acabou (limpeza de progresso, sem score). No MODO INFINITO a matilha '
    'não acaba: cada lobo abatido é seguido de outro — mate o MÁXIMO com o time de pé nos 10 turnos '
    '(6/6 por rodada = teto). No topo, repita tudo no INFERNO. Suportes primeiro, carry de burst por último.'
)
lobo['gain'] = (
    'COMIDA: o recurso que sobe os seus ninjas principais + posição no ranking semanal. '
    'No jogo CN o modo se chama "prova de EXP" (经验试炼) — comida É o EXP dos ninjas.'
)
lobo['weekly'] = (
    'O ranking é SEMANAL e fecha no reset de segunda — a pontuação paga ~1.000 CUPONS/semana '
    '(faixa do ranking muda o valor). Os níveis só liberam o modo: o rank se decide no Infinito/Inferno.'
)
lobo['tip'] = (
    'Matilha que não acaba: score por LOBOS ABATIDOS com o time de pé — os vídeos falam em "formatura" '
    'quando fecha o contador da temporada (ex.: 525 lobos). Doutrina BR (Eveline): carry estilo Gengetsu '
    'posicionado POR ÚLTIMO recebendo os buffs (Moo/White Zetsu/Choji/Darui); invocação Panda (Cão p/ iniciantes).'
)

# 🐱 Gato
gato = MODES['fukuru']
gato['cadence'] = 'NÍVEIS → MODO INFINITO → INFERNO'
gato['req'] = (
    'NÍVEIS: derrotou o gato, acabou (limpeza de progresso, sem score). No MODO INFINITO o gato VOLTA '
    'ao ser derrotado — dano TOTAL no chefe de HP gigante (imune a controle) nos 10 turnos; quem fecha '
    'o loop de chase infinito domina o score. No topo, o INFERNO com HP inflado pelo ranking.'
)
gato['gain'] = (
    'RYOS (dinheiro): cobre/moedas — a moeda que paga equipamento, runas e talismãs (e trava a conta '
    'se faltar) + posição no ranking semanal.'
)
gato['weekly'] = (
    'O ranking é SEMANAL e fecha no reset de segunda — a pontuação paga ~1.000 CUPONS/semana '
    '(faixa do ranking muda o valor). Mais dano em 10 turnos = mais cupons.'
)
gato['tip'] = (
    'O chefe tem HP gigante, imune a controle — mais dano nos 10 turnos = mais cupons; os vídeos medem '
    'formatura por GATOS abatidos (o boss volta). Doutrina: combo infinito (autômato fechado) + invocações '
    'de limiar + amplicadores de chase. O Han[5-caudas] é o amplificador clássico aqui.'
)

# 🧩 Phantom
phant = MODES['phantom']
phant['cadence'] = 'NÍVEIS → MODO INFINITO → INFERNO'
phant['req'] = (
    'NÍVEIS: derrotou, acabou (limpeza de progresso, sem score). No MODO INFINITO as ondas não param: '
    'a próxima entra na hora que a anterior cai — limpe o MÁXIMO nos 10 turnos (ideal: 1 turno por onda). '
    'No topo, o INFERNO. Esquadrão elite com chase forte.'
)
phant['gain'] = (
    'FRAGMENTOS de ninja: o recurso que soma estrelas dos seus ninjas — quanto maior o score semanal, '
    'maior o rendimento.'
)
phant['weekly'] = (
    'O ranking é SEMANAL e fecha no reset de segunda — a pontuação paga ~1.000 CUPONS/semana '
    '(faixa do ranking muda o valor). Limpar onda por turno é o que separa o topo.'
)
phant['tip'] = (
    'Ondas de elite com chase de verdade: cadeia e interrupt dos dois lados — a comunidade fala em "formatura" '
    'por ondas fechadas (ex.: 232 ondas). Limpar a onda no 1º turno mantém o score no teto — tempo é pontuação, '
    'e pontuação vira cupom no reset.'
)

json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('intel.json masmorras updated: cadence/req/gain/weekly/tip ×3 + note/order/resetNote')
