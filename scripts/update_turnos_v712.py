#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
v7.12-TURNOS-5-10 — atualiza intel.json com a regra CONFIRMADA pelo jogador:
  · NÍVEIS = 5 turnos (derrotou o chefe, acabou — sem score)
  · MODO INFINITO = 10 turnos (o chefe VOLTA ao ser derrotado — pontue o MÁXIMO)
E registra o toggle MANUAL no site (sem automático por nível de conta).
"""
import json

PATH = 'src/data/intel.json'
with open(PATH, encoding='utf-8') as f:
    d = json.load(f)

m = d['masmorras']

m['note'] = (
    'A visão da comunidade: só existem 3 masmorras de farm — o GATO paga RYOS (dinheiro), o LOBO paga COMIDA '
    'e a dos NINJAS (Phantom) paga FRAGMENTOS. Todas seguem a MESMA cadeia: NÍVEIS (5 TURNOS: derrotou o chefe, '
    'acabou — sem score, é limpeza de progresso) → MODO INFINITO (10 TURNOS: o chefe VOLTA ao ser derrotado, '
    'então marque o MÁXIMO até o turno 10) → INFERNO (炼狱: o mesmo modo no teto, o HP inflado do ranking dos '
    'monstros). A pontuação do Infinito/Inferno decide o RANKING SEMANAL, que paga ~1.000 CUPONS por semana '
    '(~4.000/mês) no reset de segunda. No site o modo é um BOTÃO MANUAL (Níveis ↔ Infinito) — o engine otimiza '
    'exatamente o modo que você escolheu. Curiosidade que fecha a confusão: no jogo CN o LOBO é a "prova de EXP" '
    '(经验试炼) — porque COMIDA é o EXP dos ninjas; não existe masmorra de EXP separada.'
)

m['order'] = (
    'Ordem do dia (~15 min): 3 masmorras de farm (Gato → Lobo → Ninjas; nos NÍVEIS limpe rápido nos 5 turnos, '
    'no Modo Infinito ponha a melhor comp de 10 turnos) → missões diárias → Nove-Caudas 2× quando abrir. '
    'O BORUTO são 3 salas limitadas (2 tentativas/dia) dentro da Sala da Abundância — SÓ DERROTAR, recompensa de '
    'progresso, sem ranking: qualquer comp honesta fecha; não gasta tempo de quebra-cabeça.'
)

# mode 0 = Lobo
m['modes'][0]['cadence'] = 'NÍVEIS (5 turnos) → MODO INFINITO (10 turnos) → INFERNO'
m['modes'][0]['req'] = (
    'NÍVEIS: TETO DE 5 TURNOS — derrotou o lobo, acabou (limpeza de progresso, sem score). No MODO INFINITO '
    'a matilha não acaba: cada lobo abatido é seguido de outro — mate o MÁXIMO com o time de pé nos 10 turnos '
    '(6/6 por rodada = teto). No topo, repita tudo no INFERNO. Suportes primeiro, carry de burst por último.'
)
# mode 1 = Gato
m['modes'][1]['cadence'] = 'NÍVEIS (5 turnos) → MODO INFINITO (10 turnos) → INFERNO'
m['modes'][1]['req'] = (
    'NÍVEIS: TETO DE 5 TURNOS — derrotou o gato, acabou (limpeza de progresso, sem score). No MODO INFINITO '
    'o gato VOLTA ao ser derrotado — dano TOTAL no chefe de HP gigante (imune a controle) nos 10 turnos; quem '
    'fecha o loop de chase infinito domina o score. No topo, o INFERNO com HP inflado pelo ranking.'
)
m['modes'][1]['weekly'] = (
    'O ranking é SEMANAL e fecha no reset de segunda — a pontuação paga ~1.000 CUPONS/semana (faixa do ranking '
    'muda o valor). Mais dano em 10 turnos = mais cupons.'
)
m['modes'][1]['tip'] = (
    'O chefe tem HP gigante, imune a controle — mais dano nos 10 turnos = mais cupons; os vídeos medem formatura '
    'por GATOS abatidos (o boss volta). NOS NÍVEIS o teto é 5 turnos: comp de kill rápido cumpre o progresso. '
    'Doutrina: combo infinito (autômato fechado) + invocações de limiar + amplificadores de chase.'
)
# mode 2 = Phantom
m['modes'][2]['cadence'] = 'NÍVEIS (5 turnos) → MODO INFINITO (10 turnos) → INFERNO'
m['modes'][2]['req'] = (
    'NÍVEIS: TETO DE 5 TURNOS — derrotou, acabou (limpeza de progresso, sem score). No MODO INFINITO as ondas '
    'não param: a próxima entra na hora que a anterior cai — limpe o MÁXIMO nos 10 turnos (ideal: 1 turno por '
    'onda). No topo, o INFERNO. Esquadrão elite com chase forte.'
)
# weeklyChecklist: regra 5/10 turnos
for i, item in enumerate(d.get('f2pEconomy', {}).get('weeklyChecklist', [])):
    if isinstance(item, str) and 'MODO INFINITO (10 turnos)' in item:
        d['f2pEconomy']['weeklyChecklist'][i] = item.replace(
            'Nos níveis, limpe com 3★; no MODO INFINITO (10 turnos), ponha a melhor comp — é ela que decide o RANKING SEMAN',
            'Nos NÍVEIS (5 turnos), limpe com 3★; no MODO INFINITO (10 turnos), ponha a melhor comp — é ela que decide o RANKING SEMAN',
        )

with open(PATH, 'w', encoding='utf-8') as f:
    json.dump(d, f, ensure_ascii=False, indent=2)
    f.write('\n')

print('intel.json atualizado: NÍVEIS = 5 turnos · INFINITO = 10 turnos · toggle manual registrado')
