#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Fusão Intel v7.6: rewardsChain (8 nós) + abundance (7 modos + gato + veredito)
→ UMA estrutura 'masmorras' (cada modo aparece EXATAMENTE UMA vez).
Reaproveita os textos já traduzidos (v7.5), adiciona tip da abundance por modo,
ccId (comps da comunidade) e scId (atalho para o cenário do DOMINUS).
"""
import json, io, sys

PATH = 'src/data/intel.json'
d = json.load(open(PATH, encoding='utf-8'))

rc = d.get('rewardsChain')
ab = d.get('abundance')
assert rc and ab, 'rewardsChain/abundance ausentes'

# tip por modo (da abundance) — casamento por palavra-chave
TIP_KEY = [
    ('EXP', 'Masmorra de EXP (Experience Trial)'),
    ('Moedas', 'Masmorra de Moedas (Bounty Trial)'),
    ('Reputação', 'Masmorra de Reputação (Repute Trial)'),
    ('Lobo', 'Lobo Infinito (Masmorra do Lobo)'),
    ('Nove-Caudas', 'Batalha das Nove-Caudas (3 fases)'),
    ('Gato', 'Gato Infinito (Fukurukumaru)'),
    ('Fase de Evento', 'Fase de Evento (Boruto/época)'),
]
tips = {m['name']: m['tip'] for m in ab['modes']}

# cenário do DOMINUS por item (para o botão de atalho) + comps da comunidade
SC_ID = [
    ('Masmorra de EXP', 'abExp'),
    ('Masmorra de Moedas', 'abCoin'),
    ('Masmorra de Reputação', 'abRepute'),
    ('Lobo', 'abWolves'),
    ('Gato', 'fukuru'),
    ('Nove-Caudas', 'kyuubi1'),
    ('Fase de Evento', 'abEra'),
]
CC_ID = [('Gato', 'gato'), ('Lobo', 'lobo'), ('Fase de Evento', 'phantom')]

modes = []
for it in rc['items']:
    name = it['name']
    mode = dict(it)
    # tip: primeiro match de keyword
    tip = None
    for kw, abname in TIP_KEY:
        if kw in name:
            tip = tips.get(abname)
            break
    if tip:
        if 'Gato' in name:
            tip = tip.rstrip() + ' Quando a janela abre, é prioridade máxima da rotina do dia.'
        mode['tip'] = tip
    mode['scId'] = None
    for kw, sid in SC_ID:
        if kw in name:
            mode['scId'] = sid
            break
    mode['ccId'] = None
    for kw, cid in CC_ID:
        if kw in name:
            mode['ccId'] = cid
            break
    modes.append(mode)

masmorras = {
    'title': 'MASMORRAS & RENDA — do dia ao prêmio semanal',
    'note': 'Cada modo aparece UMA vez: o que pede, o que paga no dia, o que acumula para a semana, '
            'as equipes da comunidade (set/2026) e o cenário do DOMINUS que calcula a melhor comp PARA A SUA CONTA.',
    'order': rc['order'],
    'resetNote': rc['resetNote'],
    'verdict': ab['verdict'],
    'modes': modes,
}

d['masmorras'] = masmorras
d.pop('rewardsChain', None)
d.pop('abundance', None)

with io.open(PATH, 'w', encoding='utf-8') as f:
    json.dump(d, f, ensure_ascii=False, indent=1)
    f.write('\n')

print('OK — masmorras com', len(modes), 'modos')
for m in modes:
    print(' -', m['icon'], m['name'], '| scId:', m['scId'], '| ccId:', m['ccId'], '| tip:', 'sim' if 'tip' in m else '—')
