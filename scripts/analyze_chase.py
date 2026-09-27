#!/usr/bin/env python3
"""Deep analysis of ninja chase data structure."""
import json
from collections import Counter

d = json.load(open('/home/z/my-project/research/ninja_list_clean.json'))

STATE_NAMES = {
    '30000053': '倒地', '30000054': '小浮空', '30000055': '大浮空',
    '30000056': '击退', '40000101': '点燃', '40000102': '中毒',
}

# How is attack_skill_id structured? multi-chase via | separator
multi = 0; single = 0; none = 0
for n in d:
    aid = (n.get('attack_skill_id') or '').strip()
    if not aid:
        none += 1
    elif '|' in aid:
        multi += 1
    else:
        single += 1
print(f"attack_skill_id: multi={multi}, single={single}, none={none}")

# Sample a multi-chase ninja
for n in d:
    aid = (n.get('attack_skill_id') or '')
    if '|' in aid and n.get('available_Protagonist') != '1':
        print('\n=== MULTI-CHASE SAMPLE:', n['name'], f"(id={n['id']}, grade={n['game_grade']})")
        for k in ['attack_skill_id','attack_state','attack_effect','attack_times','combo_tags']:
            print(f"  {k}: {n.get(k)}")
        # skills 3-6
        for i in range(3, 7):
            nm = n.get(f'skill_{i}_name'); ds = n.get(f'skill_{i}_des'); sid = n.get(f'skill_{i}_id')
            if nm or ds: print(f"  skill_{i}: [{nm}] ({sid}) {str(ds)[:80]}")
        break

# Count ninjas whose chase skill ids match skill_3..6 ids
match_counts = Counter()
for n in d:
    aids = [a.strip() for a in (n.get('attack_skill_id') or '').split('|') if a.strip()]
    for aid in aids:
        found = False
        for i in range(3, 7):
            if n.get(f'skill_{i}_id','').strip() == aid:
                found = True; break
        match_counts[found] += 1
print("\nChase ids found in skill_3..6:", dict(match_counts))

# stats: ninjas by grade available in simulator
av = Counter((n.get('available_simulator') or '0').strip() for n in d)
print("available_simulator:", av)

# normal_effect & upanishad_effect coverage
ne = sum(1 for n in d if n.get('normal_effect'))
ue = sum(1 for n in d if n.get('upanishad_effect'))
print(f"normal_effect: {ne}, upanishad_effect: {ue} of {len(d)}")

# Sample normal/upanishad effect values distribution
print("\nupanishad_effect values:", Counter(n.get('upanishad_effect') or 'none' for n in d).most_common(12))
print("\nnormal_effect values:", Counter(n.get('normal_effect') or 'none' for n in d).most_common(12))

# Tags distribution
print("\nninja_tags sample:", Counter((n.get('ninja_tags') or '') for n in d).most_common(15))

# attr stats
n0 = [n for n in d if n.get('attr_life')][0]
print("\nattr sample:", {k: n0[k] for k in ['attr_life','attr_body','attr_defense','attr_ninjutsu','attr_resistance']})
