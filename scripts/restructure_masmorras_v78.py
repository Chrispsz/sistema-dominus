# -*- coding: utf-8 -*-
# ============================================================
# SISTEMA DOMINUS — v7.8 (parte 2): dados de masmorras/comps
# 1) community_comps.json: Guruguru = AD0031 (Rosto Espiral, real!),
#    Black Zetsu = AD0049, pagamentos corrigidos pela doutrina BR:
#    Gato = DINHEIRO (cobre/moedas) · Lobo = COMIDA (recursos de
#    personagens) · Phantom = FRAGMENTOS de ninja
# 2) intel.json masmorras: card reestruturado na visão da comunidade —
#    os 3 de farm primeiro (Gato/Lobo/Phantom) + Nove-Caudas + Boruto;
#    Trial Rooms (EXP/Moedas/Reputação) saem do card (eram redundância)
#    e viram nota compacta de dailies.
# 3) investPriority: Black Zetsu AD0049 na ordem da Expedição
# ============================================================
import json

BASE = '/home/z/my-project/src/data/'

# ---------- community_comps.json ----------
cc = json.load(open(BASE + 'community_comps.json', encoding='utf-8'))

def fix_member(m):
    # Guruguru agora é REAL: AD0031 Rosto Espiral (Guerra Ninja)
    if m.get('pt', '').startswith('Guruguru'):
        return {'id': 'AD0031', 'pt': 'Rosto Espiral (Guerra Ninja)',
                'note': "o 'Guruguru' dos vídeos — agora com dados completos no engine"}
    return m

for d in cc['dungeons']:
    for t in d['tiers']:
        t['members'] = [fix_member(m) for m in t['members']]

by_id = {d['id']: d for d in cc['dungeons']}
by_id['gato']['goal'] = 'DINHEIRO — cobre/moedas que pagam equipamento, runas e talismãs'
by_id['lobo']['goal'] = 'COMIDA — recursos de personagens limitados + ranking SEMANAL de abates'
by_id['phantom']['goal'] = 'FRAGMENTOS de ninja — item de troca → loja do evento'

by_id['gato']['mechanic'] = 'o gato do DINHEIRO: chefe de HP gigante, imune a controle, rodadas limitadas — DANO TOTAL decide'
by_id['lobo']['mechanic'] = 'a matilha que não acaba: score por LOBOS ABATIDOS com o time de pé; carry entra POR ÚLTIMO'
by_id['phantom']['mechanic'] = 'ondas de elite com chase — limpar rápido (ideal: 1 turno) mantém a pontuação no teto'

cc['note'] = ('Equipes verificadas em vídeo pela comunidade BR (set/2026) e MEDIDAS pelo engine: o DOMINUS tranca o núcleo '
              'da comp, completa as lacunas com o SEU pool e compara com a busca exaustiva. As 3 masmorras de farm: '
              'GATO paga DINHEIRO, LOBO paga COMIDA, PHANTOM paga FRAGMENTOS de ninja — mais a fase do Boruto na janela.')
json.dump(cc, open(BASE + 'community_comps.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('community_comps: Guruguru ->', [m for m in by_id['gato']['tiers'][2]['members'] if m['id'] == 'AD0031'])

# ---------- intel.json ----------
d = json.load(open(BASE + 'intel.json', encoding='utf-8'))
m = d['masmorras']
m['title'] = 'MASMORRAS DE FARM — dinheiro, comida e fragmentos (do dia ao prêmio semanal)'
m['note'] = ('A visão da comunidade: só existem 3 masmorras de farm — o GATO paga DINHEIRO, o LOBO paga COMIDA '
             '(recursos de personagens limitados) e o PHANTOM paga FRAGMENTOS de ninja — mais a fase do BORUTO '
             'quando a janela abre. Cada modo aparece UMA vez: o que pede, o que paga, o que acumula, as equipes '
             'da comunidade e o cenário do DOMINUS para a SUA conta.')
m['order'] = ('Ordem do dia (~20 min): Sala da Abundância 3× (EXP → Moedas → Reputação, 3★ = varredura) → '
              'Lobo Infinito → missões diárias → Nove-Caudas 2× → Gato / Fase de Evento (Boruto) quando a janela abrir')
m['dailiesNote'] = ('💠 As dailies da SALA DA ABUNDÂNCIA (Masmorra de EXP · Masmorra de Moedas · Masmorra de Reputação) '
                    'são de graça e sem segredo: vença com 4 de pé = 3★ → destrava a VARREDURA e nunca mais farma na mão. '
                    'EXP sobe o Main, cobre paga o equipamento, reputação treina a invocação. Os cenários delas continuam '
                    'no DOMINUS (grupo Dailies da Abundância) para quem quer a comp exata.')

modes_old = {mm['name']: mm for mm in m['modes']}
novos = []
gato = modes_old['Gato Infinito (Fukurukumaru)']
gato['icon'] = '🐱💰'
gato['gain'] = 'DINHEIRO: cobre/moedas — a moeda que paga equipamento, runas e talismãs (e trava a conta se faltar).'
gato['req'] = 'Dano no gato de HP gigante (imune a controle) — quem fecha o loop de chase infinito domina. Tentativas grátis por dia na janela.'
gato['weekly'] = 'A janela é CURTA — usar as tentativas grátis TODO dia de janela é a diferença entre 1 e 10-pulls de graça no fim da semana.'
lobo = modes_old['Lobo Infinito (Masmorra do Lobo)']
lobo['icon'] = '🐺🍖'
lobo['gain'] = 'COMIDA: recursos de personagens limitados (o que sobe os seus ninjas principais) + posição no ranking.'
phantom = modes_old['Fase de Evento (Boruto/época)']
phantom['icon'] = '👻🧩'
phantom['name'] = 'Phantom — Masmorra de Equipe (fragmentos)'
phantom['gain'] = 'FRAGMENTOS de ninja: item de troca → loja do evento (fragmentos, adornos, recursos).'
phantom['weekly'] = 'A loja FECHA junto com o evento — item que sobra vira nada. Priorize os FRAGMENTOS que completam time.'
kyuubi = modes_old['Batalha das Nove-Caudas']
missoes = modes_old['Missões diárias (atividade)']
missoes['req'] = 'Completar as missões do dia — Sala da Abundância 3× + Lobo + duelos já entregam a maior parte da atividade.'

novos = [lobo, gato, phantom, kyuubi, missoes]
m['modes'] = novos
m['resetNote'] = ('⏰ Reset diário 18:00 BR · Reset semanal SEGUNDA 18:00 BR (fecha o rank do Lobo e as janelas semanais). '
                  'Perdeu 1 dia de masmorra = ~14% da renda semanal daquela moeda — varredura só compensa no mesmo dia.')

# investPriority: Black Zetsu AD0049
for o in d['investPriority']['expedition']['order']:
    if o['name'].startswith('Black Zetsu'):
        o['id'] = 'AD0049'
        o['name'] = 'Black Zetsu / Guran'
        o['note'] = 'Black Zetsu agora é real no engine (AD0049); Guran segue fora do catálogo'

d['updated'] = '2026-09-29'
json.dump(d, open(BASE + 'intel.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('intel masmorras modes:', [x['name'] for x in m['modes']])
