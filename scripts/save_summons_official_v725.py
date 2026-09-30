#!/usr/bin/env python3
"""v7.25 — Baixa e normaliza a API oficial das invocações (通灵兽) para o engine.
Fonte: https://hyrzol.qq.com/zlkdatasys/tls_list/list.json (JSONP getTlsList)
Saída: src/data/summons_official.json (12 invocações clássicas, skills completas).
"""
import json, re, urllib.request

SRC = 'https://hyrzol.qq.com/zlkdatasys/tls_list/list.json'
OUT = '/home/z/my-project/src/data/summons_official.json'

req = urllib.request.Request(SRC, headers={'User-Agent': 'Mozilla/5.0'})
raw = urllib.request.urlopen(req, timeout=30).read().decode('utf-8')
m = re.search(r'getTlsList\((.*)\)\s*$', raw, re.S)
assert m, 'JSONP getTlsList não encontrado'
arr = json.loads(m.group(1))

from collections import Counter
grades = Counter(a.get('game_grade') for a in arr)

doc = {
    'fonte': 'API oficial hyrzol.qq.com/zlkdatasys/tls_list/list.json (JSONP getTlsList) — a mesma estação de dados dos ninjas',
    'extraidoEm': '2026-09-30',
    'total': len(arr),
    'grades': dict(grades),
    'nota': 'KIT BASE clássico completo com skills (3 variações de 追打 por talento do protagonista + 1 passiva): resolve a extração habilidade-por-habilidade SEM prints. Invocações novas (深作, 蛤蟆寅, etc.) NÃO estão nesta lista — para essas, print da skill via long-press.',
    'estados': {
        '30000053': '倒地 (derrubada)', '30000054': '小浮空 (flutuação baixa)',
        '30000055': '大浮空 (flutuação alta)', '30000056': '击退 (repulsão)'
    },
    'summons': arr,
}

with open(OUT, 'w', encoding='utf-8') as f:
    json.dump(doc, f, ensure_ascii=False, indent=1)

print('OK', OUT, '-', len(arr), 'invocações,', sum(1 for a in arr for k in a if k.startswith('skill') and k.endswith('des')), 'skill descriptions')
