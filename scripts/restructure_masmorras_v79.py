# -*- coding: utf-8 -*-
"""
v7.9 — CORREÇÃO DEFINITIVA DAS MASMORRAS (palavra do jogador, que joga todo dia):
  · Só existem 3 masmorras de farm: GATO paga RYOS, LOBO paga COMIDA,
    NINJAS (Phantom) paga FRAGMENTOS.
  · TODAS têm NÍVEIS até liberar o MODO INFINITO = 10 turnos para marcar
    o máximo + RANKING SEMANAL que paga CUPONS no reset de segunda.
  · Trial Rooms (EXP/Moedas/Reputação) NÃO existem como masmorra separada —
    "Masmorra de Moedas" É o Gato. Saem de todos os dados.
  · Boruto: 3 fases de "só derrotar", SEM ranking — sai do grupo de farm.
Edita community_comps.json e intel.json (src/data/).
"""
import json, io

BASE = '/home/z/my-project/src/data/'

# ---------------- community_comps.json ----------------
p = BASE + 'community_comps.json'
d = json.load(open(p, encoding='utf-8'))
d['note'] = ('Equipes verificadas em vídeo pela comunidade BR (set/2026) e MEDIDAS pelo engine: '
             'o DOMINUS tranca o núcleo da comp, completa as lacunas com o SEU pool e compara com a busca '
             'exaustiva. As 3 masmorras de farm: GATO paga RYOS, LOBO paga COMIDA, NINJAS (Phantom) paga '
             'FRAGMENTOS — todas com níveis até liberar o MODO INFINITO (10 turnos de score) e RANKING '
             'SEMANAL que paga CUPONS no reset de segunda.')
for dg in d['dungeons']:
    did = dg['id']
    if did == 'gato':
        dg['mechanic'] = ('o gato do DINHEIRO (ryos): chefe de HP gigante, imune a controle — '
                          'MODO INFINITO de 10 turnos, DANO TOTAL decide o rank semanal')
        if dg.get('scenarioHint') != 'fukuru':
            dg['scenarioHint'] = 'fukuru'
    elif did == 'lobo':
        dg['mechanic'] = ('a matilha que não acaba: score por LOBOS ABATIDOS com o time de pé nos 10 turnos '
                          'do Modo Infinito; carry entra POR ÚLTIMO')
        if dg.get('scenarioHint') != 'abWolves':
            dg['scenarioHint'] = 'abWolves'
    elif did == 'phantom':
        dg['mechanic'] = ('ondas de elite com chase — limpar rápido (ideal: 1 turno) mantém a pontuação no '
                          'teto dos 10 turnos do Modo Infinito; paga FRAGMENTOS de ninja')
        dg['scenarioHint'] = 'phantom'  # antes: 'abEra' (Boruto) — hipótese corrigida
json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('community_comps.json OK')

# ---------------- intel.json ----------------
p = BASE + 'intel.json'
d = json.load(open(p, encoding='utf-8'))
m = d['masmorras']

m['title'] = 'MASMORRAS DE FARM — ryos, comida e fragmentos (níveis → Modo Infinito → cupons)'
m['note'] = ('A visão da comunidade: só existem 3 masmorras de farm — o GATO paga RYOS (dinheiro), o LOBO '
             'paga COMIDA e a dos NINJAS (Phantom) paga FRAGMENTOS. Todas têm NÍVEIS até liberar o MODO '
             'INFINITO: 10 turnos para marcar o máximo, que decide o RANKING SEMANAL — a recompensa são '
             'CUPONS pagos no reset de segunda. Por isso ter a MELHOR comp importa: mais pontos, mais cupons. '
             'Cada modo aparece UMA vez: o que pede, o que paga, as equipes da comunidade e o cenário do '
             'DOMINUS para a SUA conta.')
m['order'] = ('Ordem do dia (~15 min): 3 masmorras de farm (Gato → Lobo → Ninjas, pontue no Modo Infinito) → '
              'missões diárias → Nove-Caudas 2× quando abrir. O Boruto é SÓ DERROTAR as 3 fases — sem '
              'ranking, qualquer comp honesta fecha: não gasta tempo de quebra-cabeça.')
m['resetNote'] = ('⏰ Reset diário 18:00 BR · Reset semanal SEGUNDA 18:00 BR — fecha o RANKING das 3 '
                  'masmorras e PAGA os cupons. Perdeu 1 dia de pontuação = ~14% da renda semanal daquela '
                  'masmorra — pontue desde segunda.')

modes = m['modes']
# --- Lobo ---
lobo = modes[0]
lobo['cadence'] = 'NÍVEIS → MODO INFINITO'
lobo['req'] = ('Matar o MÁXIMO de lobos da matilha com o time de pé nos 10 turnos do Modo Infinito '
               '(6/6 = teto). Suportes primeiro, carry de burst por último.')
lobo['gain'] = 'COMIDA: o recurso que sobe os seus ninjas principais + posição no ranking semanal.'
lobo['weekly'] = ('O ranking é SEMANAL e fecha no reset de segunda — a pontuação paga CUPONS. '
                  'Os níveis liberam o Modo Infinito: é lá que o rank se decide.')
# --- Gato ---
gato = modes[1]
gato['cadence'] = 'NÍVEIS → MODO INFINITO'
gato['req'] = ('Dano no gato de HP gigante (imune a controle) nos 10 turnos do Modo Infinito — quem fecha '
               'o loop de chase infinito domina o score.')
gato['gain'] = 'RYOS (dinheiro): cobre/moedas — a moeda que paga equipamento, runas e talismãs (e trava a conta se faltar).'
gato['weekly'] = ('O ranking é SEMANAL e fecha no reset de segunda — a pontuação paga CUPONS. '
                  'Os níveis liberam o Modo Infinito: mais dano em 10 turnos = mais cupons.')
gato['tip'] = ('O chefe tem HP gigante, imune a controle — mais dano nos 10 turnos = mais cupons. Doutrina: '
               'combo infinito (autômato fechado) + invocações de limiar + amplicadores de chase. '
               'O Han[5-caudas] é o amplificador clássico aqui.')
# --- Phantom / Ninjas ---
ph = modes[2]
ph['icon'] = '🧩👻'
ph['name'] = 'Masmorra dos Ninjas (Phantom) — fragmentos'
ph['cadence'] = 'NÍVEIS → MODO INFINITO'
ph['req'] = ('Esquadrão elite com chase forte — limpar as ondas rápido (ideal: 1 turno) nos 10 turnos do '
             'Modo Infinito mantém a pontuação no teto.')
ph['gain'] = ('FRAGMENTOS de ninja: o recurso que soma estrelas dos seus ninjas — quanto maior o score '
              'semanal, maior o rendimento.')
ph['weekly'] = ('O ranking é SEMANAL e fecha no reset de segunda — a pontuação paga CUPONS. '
                'Os níveis liberam o Modo Infinito: limpar onda por turno é o que separa o topo.')
ph['scenario'] = 'Masmorra dos Ninjas (Phantom)'
ph['tip'] = ('Ondas de elite com chase de verdade: cadeia e interrupt dos dois lados. Limpar a onda no 1º '
             'turno mantém o score no teto — tempo é pontuação, e pontuação vira cupom no reset.')
ph['scId'] = 'phantom'
# --- Missões diárias (ajuste: Sala da Abundância 3× não existe mais) ---
mis = modes[4]
mis['req'] = ('Completar as missões do dia — as 3 masmorras de farm + duelos já entregam a maior parte '
              'da atividade.')

json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('intel.json OK')
