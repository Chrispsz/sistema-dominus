# -*- coding: utf-8 -*-
"""
v7.30-AUTO-DERIVACAO — Kabuto [Shippuden] (id 93, ingame 11020201)

PENDENCIA resolvida por AUTO-DERIVACAO (diretiva do jogador: "se voce tem todo
o banco de dados, a logica e todos os dados para montar o quebra cabeca voce
mesmo pode fazer") — ZERO print.

Fonte oficial fresca: hyrzol.qq.com/zlkdatasys/ninja_detail_v2_jp/11020201.json
  skill_4_name: "【威慑】"
  skill_4_des:  "此忍者无法[普攻]和[追打]并免疫[不良状态]，且存活时降低全场[20%]连击率和忍术，无法叠加"
  skill_5_name: "【决裂】"
  skill_5_des:  "此忍者首次释放奥义时，[威慑]失效并获得等于[当前回合数]的额外普攻。"

O banco local so tinha a passiva 决裂 — a 威慑 (Dissuasao) faltava inteira.
Idempotente.
"""
import json
import re
import sys

PATH = 'src/data/ninjas.json'
SRC = 'research/talent_probe_v730/11020201.json'

raw = open(SRC, encoding='utf-8').read()
m = re.search(r'getNinjaData\((.*)\)\s*;?\s*$', raw, re.S)
d = json.loads(m.group(1))

WEISHE_NAME = d['skill_4_name'].strip()      # 【威慑】
WEISHE_DES = d['skill_4_des'].strip()        # 此忍者无法[普攻]和[追打]并免疫[不良状态]...
JUELE_NAME = d['skill_5_name'].strip()       # 【决裂】
JUELE_DES = d['skill_5_des'].strip()

with open(PATH, encoding='utf-8') as f:
    ninjas = json.load(f)

kabuto = next(n for n in ninjas if n['id'] == '93')
changed = []

pas = kabuto.get('passives') or []
has_weishe = any('威慑' in (p.get('name') or '') for p in pas)
if not has_weishe:
    # a 威慑 e a passiva #1 do kit oficial (skill_4 vem antes do skill_5 决裂)
    newp = {
        'name': WEISHE_NAME,
        'des': WEISHE_DES,
        'skillId': d.get('skill_4_id', '21020115').strip(),
        'nota': 'AUTO-DERIVADA v7.30 do detail_v2 oficial (11020201) sem print: '
                'enquanto ativa, o dono NAO pode 普攻 nem 追打, imune a estados ruins, '
                'e reduz 20% da 连击率 e do 忍术 de todo o campo (nao acumula). '
                'Desativada pela 决裂 no 1º mistico (extras de normal = rodada atual).',
    }
    pas.insert(0, newp)
    kabuto['passives'] = pas
    changed.append('威慑 inserida como passiva #1')

# nota da 决裂 atualizada com a ligacao mecanica
for p in kabuto['passives']:
    if '决裂' in (p.get('name') or '') and 'AUTO-DERIVADA' not in (p.get('nota') or ''):
        p['nota'] = 'AUTO-DERIVADA v7.30: no 1º mistico do dono, a 【威慑】 DESATIVA e ele ganha ' \
                    'extras de normal = rodada atual (mecanica modelada no sim.ts).'
        changed.append('决裂 nota ligada a 威慑')

kabuto.setdefault('derivations', [])
if 'weishe_v730' not in kabuto['derivations']:
    kabuto['derivations'].append('weishe_v730')
    changed.append('marca derivations+=weishe_v730')

if not changed:
    print('OK idempotente — nada a fazer')
    sys.exit(0)

with open(PATH, 'w', encoding='utf-8') as f:
    json.dump(ninjas, f, ensure_ascii=False, indent=1)
print('Kabuto[Shippuden] id93:', '; '.join(changed))
