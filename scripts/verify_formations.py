#!/usr/bin/env python3
"""Mirror of the combo engine to verify curated formations chain nicely."""
import json

MOVE = {'30000053','30000054','30000055','30000056'}
ninjas = {n['id']: n for n in json.load(open('/home/z/my-project/src/data/ninjas.json'))}
leaders = {l['id']: l for l in json.load(open('/home/z/my-project/src/data/leaders.json'))}

def chain(start_state, team_chases, initiator_name):
    """team_chases: list of (name, [chase dicts]) excluding initiator? No - all members can chase."""
    steps = []
    used = {}
    cur = start_state
    guard = 0
    while cur in MOVE and guard < 15:
        guard += 1
        fired = False
        for (nm, chases) in team_chases:
            for c in chases:
                if cur in c['triggers']:
                    u = used.get(c['skillId'], 0)
                    if u >= c['times']: continue
                    used[c['skillId']] = u + 1
                    nxt = next((e for e in c['effects'] if e in MOVE), '')
                    steps.append(f"{nm}: {c['name']} [{cn(cur)}→{cn(nxt) if nxt else 'fim'}]")
                    cur = nxt
                    fired = True
                    break
            if fired: break
        if not fired: break
    return steps

CN = {'30000053':'Derrubado','30000054':'FlutBaixa','30000055':'FlutAlta','30000056':'Repulsão','combo10':'C10'}
def cn(s): return CN.get(s, s)

def member(nid):
    n = ninjas[nid]
    return n

def simulate(leader_id, member_ids, chase_idx=0, normal_idx=0, mystic_idx=0):
    L = leaders[leader_id]
    team = []
    # leader entry
    lv_chase = [L['chases'][chase_idx]]
    team.append((L['namePt'] + f"(chase:{L['chases'][chase_idx]['name']})", lv_chase))
    for mid in member_ids:
        team.append((ninjas[mid]['namePt'], ninjas[mid]['chases']))
    results = []
    # leader mystic chain
    mv = L['mystics'][mystic_idx]
    start = next((e for e in mv['effects'] if e in MOVE), '')
    s = chain(start, team, 'leader')
    if s: results.append((f"ÓTIMA {L['namePt']} {mv['name']} (start={cn(start)})", s))
    # leader normal chain
    nv = L['normals'][normal_idx]
    start = next((e for e in nv['effects'] if e in MOVE), '')
    s = chain(start, team, 'leaderN')
    if s: results.append((f"NORM {L['namePt']} {nv['name']} (start={cn(start)})", s))
    for i, mid in enumerate(member_ids):
        n = ninjas[mid]
        for kind, key in (('ÓTIMA', n['mystic']), ('NORM', n['normal'])):
            start = next((e for e in key['effects'] if e in MOVE), '')
            s = chain(start, team, 'x')
            if s: results.append((f"{kind} {n['namePt']} {key['name']} (start={cn(start)})", s))
    return results

def show(title, leader_id, member_ids, ci=0, ni=0, mi=0):
    print('='*70)
    print(title)
    res = simulate(leader_id, member_ids, ci, ni, mi)
    best = max((len(s) for _, s in res), default=0)
    print(f"best chain steps: {best}")
    for label, s in res[:4]:
        print(f"  {label}")
        for st in s: print(f"     -> {st}")

# Candidates (leader ids: 62=Vento 63=Raio 64=Água 65=Fogo 66=Terra)
show("Time 7 Iniciante + Raio", '63', ['1','2','3'], ci=2, ni=0)      # Sasuke jovem chase?
show("Raio rápido: Sasuke+NarutoKurama+KakashiANBU", '63', ['2','46','55'], ci=2, ni=0)
show("Vento AoE: Temari jovem+Shikamaru+Naruto", '62', ['35','9','1'], ci=0, ni=0)
show("Água Névoa: Zabuza+Haku kimono+??", '64', ['7','72','38'], ci=2, ni=0)
show("Terra Exame: Iruka+Naruto+Asuma", '66', ['4','1','18'], ci=0, ni=0)
show("Fogo Akatsuki: Sasori+Deidara+Hidan?", '65', ['89','90','120'], ci=0, ni=0)
# quick check individual ninja chases
for nid in ['1','2','3','9','35','7','72','38','4','18','46','55','120','90','89','47','15','13','12','11']:
    n = ninjas[nid]
    ch = [(c['name'], [cn(t) for t in c['triggers']], [cn(e) for e in c['effects']]) for c in n['chases']]
    print(nid, n['namePt'], n['grade'], '| normal→', [cn(e) for e in n['normal']['effects']], '| mystic→', [cn(e) for e in n['mystic']['effects']], '| chases:', ch)
