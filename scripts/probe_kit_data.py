#!/usr/bin/env python3
# Sonda: cobertura de multiplicadores de dano e flags mecânicas nas descrições do banco
import json, re, collections

ninjas = json.load(open('/home/z/my-project/src/data/ninjas.json'))
leaders = json.load(open('/home/z/my-project/src/data/leaders.json'))

DAMAGE_RE = re.compile(r'造成\[(\d+)%\]伤害')
HEAL_RE = re.compile(r'回复\[(\d+)%\]')
SHIELD_RE = re.compile(r'护盾|吸收')
GROW_RE = re.compile(r'成长\[(\d+)%\]')
FLAGS = {
    '打断': 'interrupt', '免疫': 'immune', '复活': 'revive', '必中': 'truehit',
    '无视防御': 'penetrate', '驱散': 'cleanse', '刷新': 'refresh', '额外普攻': 'extraNormal',
    '消耗生命': 'hpCost', '连击': 'comboCount', '成长': 'growth', '吸血': 'lifesteal',
    '无敌': 'invuln', '致命': 'execute', '分裂': 'split',
}
cov = collections.Counter()
total_chase = total_mystic = 0
chase_dmg_vals = []
mystic_dmg_vals = []
no_dmg_chase = []
no_dmg_mystic = []
flag_counts = collections.Counter()
for n in ninjas:
    for c in n.get('chases', []):
        total_chase += 1
        d = c.get('des', '') or ''
        m = DAMAGE_RE.search(d)
        if m:
            cov['chase_dmg'] += 1
            chase_dmg_vals.append(int(m.group(1)))
        else:
            if len(no_dmg_chase) < 8: no_dmg_chase.append((n['name'], d[:60]))
        for kw in FLAGS:
            if kw in d: flag_counts[FLAGS[kw]] += 1
    ms = n.get('mystic', {})
    total_mystic += 1
    d = ms.get('des', '') or ''
    m = DAMAGE_RE.search(d)
    if m:
        cov['mystic_dmg'] += 1
        mystic_dmg_vals.append(int(m.group(1)))
    else:
        if len(no_dmg_mystic) < 6: no_dmg_mystic.append((n['name'], d[:60]))
    for kw in FLAGS:
        if kw in d: flag_counts[FLAGS[kw]] += 1
    # normal des
    nd = (n.get('normal') or {}).get('des', '') or ''
    if DAMAGE_RE.search(nd): cov['normal_dmg'] += 1
    for kw in FLAGS:
        if kw in nd: flag_counts[FLAGS[kw]] += 1

print(f'ninjas={len(ninjas)} chases={total_chase} mystics={total_mystic}')
print(f'chase com [X%]伤害: {cov["chase_dmg"]}/{total_chase} ({100*cov["chase_dmg"]/max(1,total_chase):.0f}%)')
print(f'mystic com [X%]伤害: {cov["mystic_dmg"]}/{total_mystic} ({100*cov["mystic_dmg"]/max(1,total_mystic):.0f}%)')
print(f'normal com [X%]伤害: {cov["normal_dmg"]}')
if chase_dmg_vals:
    chase_dmg_vals.sort()
    print(f'chase dmg%: min={chase_dmg_vals[0]} med={chase_dmg_vals[len(chase_dmg_vals)//2]} max={chase_dmg_vals[-1]}')
if mystic_dmg_vals:
    mystic_dmg_vals.sort()
    print(f'mystic dmg%: min={mystic_dmg_vals[0]} med={mystic_dmg_vals[len(mystic_dmg_vals)//2]} max={mystic_dmg_vals[-1]}')
print('flags:', dict(flag_counts))
print('exemplos chase SEM dano:', no_dmg_chase[:4])
print('exemplos mystic SEM dano:', no_dmg_mystic[:4])
# distribuição de stats
lifes = sorted(n['stats']['life'] for n in ninjas)
atks = sorted(n['stats']['attack'] for n in ninjas)
print(f'stats life: min={lifes[0]} p50={lifes[len(lifes)//2]} max={lifes[-1]}; attack p50={atks[len(atks)//2]}')
