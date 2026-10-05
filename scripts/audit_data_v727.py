# -*- coding: utf-8 -*-
# ============================================================
# v7.27-QUEBRA-CABECA — AUDITORIA DE INDIVIDUALIDADE (dados)
# Compara a DESCRIÇÃO OFICIAL (CN) de TODAS as skills de chase
# (346 ninjas + 5 Mains) com os campos estruturados do JSON:
#   triggers / effects / times / comboN / clã condicional / multi-hit.
# Regra do projeto: todo número e todo estado vêm da descrição
# oficial — qualquer divergência des×dado é um ERRO DE BUILD.
# Saída: lista de divergências com evidência (para o fix script).
# ============================================================
import json, re, sys

CN = {'倒地': '30000053', '小浮空': '30000054', '大浮空': '30000055', '击退': '30000056'}
ID2CN = {v: k for k, v in CN.items()}
CLAN = {'木叶': 'Konoha', '宇智波': 'Uchiha', '秘传': 'Hiden'}

NINJAS = json.load(open('src/data/ninjas.json'))
LEADERS = json.load(open('src/data/leaders.json'))

def parse_des(des):
    """Extrai da descrição oficial o que o dado DEVE conter."""
    out = {'trig_states': [], 'combo': None, 'clan': None, 'caused': [], 'times': None, 'comboGain': None}
    # os prints antigos usam 【】 em vez de [] — normaliza (mesma semântica)
    des = des.replace('【', '[').replace('】', ']')
    rest = des
    # gatilho(s) de estado: 追打[X] / 追打[X]或[Y] / 追打[X]和[Y] — TODOS disparam
    m = re.search(r'追打\[(倒地|小浮空|大浮空|击退)\](?:或|和)\[(倒地|小浮空|大浮空|击退)\]', des)
    if m:
        out['trig_states'] = [CN[m.group(1)], CN[m.group(2)]]
        rest = rest.replace(m.group(0), '', 1)
    else:
        m = re.search(r'追打\[(倒地|小浮空|大浮空|击退)\]', des)
        if m:
            out['trig_states'].append(CN[m.group(1)])
            rest = rest.replace(m.group(0), '', 1)
    # trigger de contagem de combo: 追打[10连击] ou 追打[10]连击
    m = re.search(r'追打\[(\d+)连击\]', des) or re.search(r'追打\[(\d+)\]连击', des)
    if m:
        out['combo'] = int(m.group(1))
        rest = rest.replace(m.group(0), '', 1)
    # trigger condicional de clã: 追打[木叶]… / [秘传]… / [宇智波]…
    m = re.search(r'追打\[(木叶|秘传|宇智波)\]', des)
    if m:
        out['clan'] = CLAN[m.group(1)]
        rest = rest.replace(m.group(0), '', 1)
    # estados CAUSADOS: todo [estado] restante fora da posição de gatilho
    out['caused'] = [CN[s] for s in re.findall(r'\[(倒地|小浮空|大浮空|击退)\]', rest)]
    # times oficial: 至多触发[N]次 / 每回合…触发[N]次 / 每回合[N]次
    m = (re.search(r'至多触发\[?(\d+)\]?次', des) or
         re.search(r'每回合(?:首次)?(?:可)?触发\[(\d+)\]次', des) or
         re.search(r'每回合\[(\d+)\]次', des))
    if m:
        out['times'] = int(m.group(1))
    # multi-hit declarado: 造成…、[X]连击 (a chase em si adiciona N hits)
    m = re.search(r'[、和]\[(\d+)\]连击', des)
    if m:
        out['comboGain'] = int(m.group(1))
    return out

issues = []
def flag(owner, skill, kind, detail, des):
    issues.append((owner, skill, kind, detail, des))

def audit(owner, chases):
    for c in chases:
        des = c.get('des', '') or ''
        if 'v7.28' in (c.get('nota') or '') or 'vence' in (c.get('nota') or ''):
            continue  # v7.28: divergência INTENCIONAL — o print do jogo venceu a des
        p = parse_des(des)
        trig = c.get('triggers', []) or []
        eff = c.get('effects', []) or []
        # 1) trigger de estado na des ausente no dado
        for t in p['trig_states']:
            if t not in trig and not p['clan'] and not p['combo']:
                flag(owner, c.get('name'), 'TRIGGER', f'des exige {t} ({ID2CN[t]}), dado tem {trig}', des)
        # 2) combo na des ausente no dado (dado vazio OU sem comboN)
        if p['combo'] and f"combo{p['combo']}" not in trig:
            flag(owner, c.get('name'), 'COMBO_TRIGGER', f'des 追打[{p["combo"]}连击], dado tem {trig}', des)
        # 3) clã na des ausente no dado
        if p['clan'] and not c.get('condClan'):
            flag(owner, c.get('name'), 'CLAN_TRIGGER', f'des 追打[{p["clan"]}], dado sem condClan (trig={trig})', des)
        # 4) estado causado na des ausente em effects
        for e in p['caused']:
            if e not in eff:
                flag(owner, c.get('name'), 'CAUSED', f'des causa {e} ({ID2CN[e]}), dado tem {eff}', des)
        # 5) times oficial divergente
        if p['times'] is not None and c.get('times') != p['times']:
            flag(owner, c.get('name'), 'TIMES', f'des diz {p["times"]}×, dado tem {c.get("times")}', des)
        # 6) comboGain (multi-hit) ausente
        if p['comboGain'] and not c.get('comboGain'):
            flag(owner, c.get('name'), 'COMBO_GAIN', f'des declara [{p["comboGain"]}]连击, dado sem comboGain', des)
        # 7) REVERSA: dado tem estado de movimento que a des NÃO justifica
        just = set(p['trig_states']) | set(p['caused'])
        if p['clan']:
            just |= set(CN.values())  # clã persegue QUALQUER estado de movimento
        for t in trig:
            if t in ID2CN and t not in just:
                flag(owner, c.get('name'), 'TRIGGER_EXTRA', f'dado tem {t} ({ID2CN[t]}), des não declara', des)
        for e in eff:
            if e in ID2CN and e not in just:
                flag(owner, c.get('name'), 'CAUSED_EXTRA', f'dado causa {e} ({ID2CN[e]}), des não declara', des)

for n in NINJAS:
    audit(f"{n['id']} {n['name']}", n.get('chases', []))
for l in LEADERS:
    audit(f"MAIN {l['id']} {l['name']}", l.get('chases', []))

print(f'DIVERGÊNCIAS des×dado: {len(issues)}')
from collections import Counter
kinds = Counter(i[2] for i in issues)
print('por tipo:', dict(kinds))
print()
by_kind = {}
for o, s, k, d, des in issues:
    by_kind.setdefault(k, []).append((o, s, d, des))
for k, lst in by_kind.items():
    print(f'=== {k} ({len(lst)}) ===')
    for o, s, d, des in lst:
        print(f'  [{o}] {s} — {d}')
        print(f'      des: {des[:90]}')
