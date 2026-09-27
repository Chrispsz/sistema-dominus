#!/usr/bin/env python3
"""Final verification of curated formations."""
import json

MOVE = {'30000053','30000054','30000055','30000056'}
ninjas = {n['id']: n for n in json.load(open('/home/z/my-project/src/data/ninjas.json'))}
leaders = {l['id']: l for l in json.load(open('/home/z/my-project/src/data/leaders.json'))}
CN = {'30000053':'KD','30000054':'LF','30000055':'HF','30000056':'RP','combo10':'C10'}

def build_chain(start, chasers):
    used = {}
    steps = []
    cur = start
    g = 0
    while cur in MOVE and g < 12:
        g += 1
        fired = False
        for ch in chasers:
            if cur in ch['triggers']:
                u = used.get(ch['key'], 0)
                if u >= ch['times']: continue
                used[ch['key']] = u+1
                nxt = next((e for e in ch['effects'] if e in MOVE), '')
                steps.append((ch['owner'], ch['name'], cur, nxt))
                cur = nxt
                fired = True
                break
        if not fired: break
    return steps

def verify(leader_id, member_ids, ci, ni=0, mi=0):
    L = leaders[leader_id]
    chasers = []
    lc = L['chases'][ci]
    chasers.append({'key':'L'+str(ci), 'owner':L['namePt'], 'name':lc['name'], 'triggers':lc['triggers'], 'effects':lc['effects'], 'times':lc['times']})
    for mid in member_ids:
        for k, c in enumerate(ninjas[mid]['chases']):
            chasers.append({'key':mid+str(k), 'owner':ninjas[mid]['namePt'], 'name':c['name'], 'triggers':c['triggers'], 'effects':c['effects'], 'times':c['times']})
    starts = []
    mst = L['mystics'][mi]
    s = next((e for e in mst['effects'] if e in MOVE), '')
    if s: starts.append((f"L.mystic {mst['name']}", s))
    nv = L['normals'][ni]
    s = next((e for e in nv['effects'] if e in MOVE), '')
    if s: starts.append((f"L.normal {nv['name']}", s))
    for mid in member_ids:
        n = ninjas[mid]
        s = next((e for e in n['mystic']['effects'] if e in MOVE), '')
        if s: starts.append((f"{n['namePt']} mystic {n['mystic']['name']}", s))
        s = next((e for e in n['normal']['effects'] if e in MOVE), '')
        if s: starts.append((f"{n['namePt']} normal {n['normal']['name']}", s))
    best = []
    for label, st in starts:
        steps = build_chain(st, chasers)
        best.append((len(steps), label, steps))
    best.sort(key=lambda x: -x[0])
    return best[:2]

FORMATIONS = [
    ("Time 7 Iniciante (F2P)", '63', ['1','2','3'], 2, 0, 0),
    ("Fúria do Raio (Duelo)", '63', ['46','2','20'], 0, 0, 0),
    ("Névoa Sangrenta (Burst Chefe)", '64', ['7','72','38'], 0, 0, 0),
    ("Muralha de Konoha (Exame)", '66', ['4','1','18'], 0, 0, 0),
    ("Vendaval de Folhas (Farm AoE)", '62', ['17','16','15'], 0, 0, 0),
    ("Teatro das Marionetes", '65', ['89','34','74'], 0, 0, 0),
    ("Chamas Akatsuki", '65', ['54','50','20'], 0, 0, 0),
    ("Controle Tático (Duelo)", '64', ['11','9','7'], 2, 0, 0),
    ("Serpentes Venenosas (Sobrevivência)", '66', ['126','33','93'], 1, 0, 0),
    ("Cura Eterna (Sobrevivência)", '64', ['99','120','38'], 0, 2, 2),
    ("Sannin Lendários (Endgame)", '62', ['58','21','99'], 0, 0, 0),
    ("Guerra Ninja Elite (Duelo)", '63', ['61','89','54'], 0, 0, 0),
]
for title, lid, mids, ci, ni, mi in FORMATIONS:
    res = verify(lid, mids, ci, ni, mi)
    print('='*60)
    print(title, f"(best chain: {res[0][0] if res else 0} golpes)")
    for ln, label, steps in res:
        print(f"  [{ln}] {label}")
        for owner, name, trig, nxt in steps:
            print(f"     {owner}: {name}  {CN.get(trig,trig)}→{CN.get(nxt,nxt) if nxt else '—'}")
