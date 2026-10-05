# -*- coding: utf-8 -*-
# ============================================================
# v7.27-QUEBRA-CABECA — CORREÇÃO DE INDIVIDUALIDADE (des = verdade)
# Aplica ao JSON exatamente o que a descrição OFICIAL declara:
#   TRIGGER        → gatilho alternativo ausente (追打[X]或[Y]/和[Y])
#   COMBO_TRIGGER  → threshold de combo correto (comboN; haviam 10≠20!)
#   CLAN_TRIGGER   → condClan + gatilhos = 4 estados (追打[木叶/秘传/宇智波])
#   CAUSED         → estados causados = exatamente os da descrição
#   TIMES          → 每回合至多触发[N]次 honrado
#   COMBO_GAIN     → multi-hit declarado ([10]连击 do 锁牢爆)
#   EXTRA          → remove estado de movimento que a des NÃO declara
# Não toca em normais/místicas, nem em flags (inactive) existentes.
# ============================================================
import json, re, sys

CN = {'倒地': '30000053', '小浮空': '30000054', '大浮空': '30000055', '击退': '30000056'}
CLAN = {'木叶': 'Konoha', '宇智波': 'Uchiha', '秘传': 'Hiden'}
MOVE_IDS = set(CN.values())

def parse_des(des):
    out = {'trig_states': [], 'combo': None, 'clan': None, 'caused': [], 'times': None, 'comboGain': None}
    des = des.replace('【', '[').replace('】', ']')
    rest = des
    m = re.search(r'追打\[(倒地|小浮空|大浮空|击退)\](?:或|和)\[(倒地|小浮空|大浮空|击退)\]', des)
    if m:
        out['trig_states'] = [CN[m.group(1)], CN[m.group(2)]]
        rest = rest.replace(m.group(0), '', 1)
    else:
        m = re.search(r'追打\[(倒地|小浮空|大浮空|击退)\]', des)
        if m:
            out['trig_states'].append(CN[m.group(1)])
            rest = rest.replace(m.group(0), '', 1)
    m = re.search(r'追打\[(\d+)连击\]', des) or re.search(r'追打\[(\d+)\]连击', des)
    if m:
        out['combo'] = int(m.group(1))
        rest = rest.replace(m.group(0), '', 1)
    m = re.search(r'追打\[(木叶|秘传|宇智波)\]', des)
    if m:
        out['clan'] = CLAN[m.group(1)]
        rest = rest.replace(m.group(0), '', 1)
    out['caused'] = [CN[s] for s in re.findall(r'\[(倒地|小浮空|大浮空|击退)\]', rest)]
    m = (re.search(r'至多触发\[?(\d+)\]?次', des) or
         re.search(r'每回合(?:首次)?(?:可)?触发\[(\d+)\]次', des) or
         re.search(r'每回合\[(\d+)\]次', des))
    if m:
        out['times'] = int(m.group(1))
    m = re.search(r'[、和]\[(\d+)\]连击', des)
    if m:
        out['comboGain'] = int(m.group(1))
    return out

def fixed_chase(c):
    """Retorna (c, [mudanças]) — aplica a verdade da des ao dado."""
    des = c.get('des', '') or ''
    p = parse_des(des)
    changes = []
    trig = c.get('triggers', []) or []
    eff = c.get('effects', []) or []

    # 1) triggers: combo > clã > estados
    if p['combo'] is not None:
        want = [f"combo{p['combo']}"]
        if trig != want:
            changes.append(f"triggers {trig}→{want} (des 追打[{p['combo']}连击])")
            c['triggers'] = want
    elif p['clan']:
        want = sorted(MOVE_IDS)
        if c.get('condClan') != p['clan'] or sorted(trig) != want:
            changes.append(f"condClan={p['clan']} triggers {trig}→{want} (des 追打[{p['clan']}])")
            c['condClan'] = p['clan']
            c['triggers'] = want
    elif p['trig_states']:
        want = list(p['trig_states'])
        missing = [t for t in want if t not in trig]
        extra = [t for t in trig if t in MOVE_IDS and t not in want]
        if missing or extra:
            new = [t for t in trig if t not in extra] + [t for t in missing if t not in trig]
            changes.append(f"triggers {trig}→{new} (des {p['trig_states']})")
            c['triggers'] = new

    # 2) effects = exatamente os estados causados pela des (ordem da des)
    want_eff = list(p['caused'])
    if eff != want_eff:
        changes.append(f"effects {eff}→{want_eff} (des causa {want_eff})")
        c['effects'] = want_eff

    # 3) times oficial
    if p['times'] is not None and c.get('times') != p['times']:
        changes.append(f"times {c.get('times')}→{p['times']} (des)")
        c['times'] = p['times']

    # 4) comboGain (multi-hit)
    if p['comboGain'] and c.get('comboGain') != p['comboGain']:
        changes.append(f"comboGain→{p['comboGain']}")
        c['comboGain'] = p['comboGain']

    return c, changes

def run(path, is_leader=False):
    data = json.load(open(path))
    n_fix = 0
    log = []
    for n in data:
        chases = n.get('chases', [])
        for i, c in enumerate(chases):
            c2, changes = fixed_chase(c)
            if changes:
                n_fix += 1
                who = f"{n['id']} {n['name']}"
                for ch in changes:
                    log.append(f"  [{who}] {c.get('name')} — {ch}")
                chases[i] = c2
    json.dump(data, open(path, 'w'), ensure_ascii=False, indent=2)
    return n_fix, log

nf1, log1 = run('src/data/ninjas.json')
nf2, log2 = run('src/data/leaders.json')
print(f'ninjas.json: {nf1} chases corrigidas')
print(f'leaders.json: {nf2} chases corrigidas')
for l in log1 + log2:
    print(l)
print(f'TOTAL: {nf1 + nf2} correções aplicadas')
