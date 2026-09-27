#!/usr/bin/env python3
"""Diff da API oficial fresca vs. banco local — acha ninjas novos e mudanças."""
import json, re

def parse_jsonp(path):
    raw = open(path, encoding='utf-8').read().strip()
    m = re.match(r'^[a-zA-Z_]+\((.*)\)\s*$', raw, re.S)
    data = json.loads(m.group(1)) if m else json.loads(raw)
    return data

fresh = parse_jsonp('research/fresh_ninja_list.json')
print(f"API fresca: {len(fresh)} ninjas")

# banco antigo
old = json.load(open('research/ninja_list_clean.json', encoding='utf-8'))
if isinstance(old, dict):
    old = old.get('ninjas', old)
old_ids = {str(x.get('id')) for x in old}
fresh_ids = {str(x.get('id')) for x in fresh}
new_ids = sorted(fresh_ids - old_ids, key=int)
gone_ids = sorted(old_ids - fresh_ids, key=int)

print(f"\n=== NOVOS ninjas na API ({len(new_ids)}) ===")
for x in fresh:
    if str(x.get('id')) in new_ids:
        grade = x.get('game_grade') or x.get('grade')
        prop = x.get('property')
        print(f"  id={x['id']}  {x.get('name')}  grau={grade}  elemento={prop}")

print(f"\n=== Ninjas removidos da API ({len(gone_ids)}) ===")
for nid in gone_ids[:20]:
    nm = next((x.get('name') for x in old if str(x.get('id')) == nid), '?')
    print(f"  id={nid}  {nm}")

# graus atuais na API
from collections import Counter
print("\n=== Distribuição de graus na API fresca ===")
print(Counter((x.get('game_grade') or '?') for x in fresh))

# ultimos 15 ids numericos mais altos (novos tendem a ter id alto)
def idnum(x):
    try: return int(x['id'])
    except: return 0
print("\n=== 20 maiores IDs (mais recentes) ===")
for x in sorted(fresh, key=idnum)[-20:]:
    print(f"  id={x['id']}  {x.get('name')}  grau={x.get('game_grade')}  sim={x.get('available_simulator')}")

# invocações / pets
try:
    fresh_tls = parse_jsonp('research/fresh_tls_list.json')
    print(f"\n=== Invocações (通灵兽) na API: {len(fresh_tls)} ===")
    for t in fresh_tls:
        print(f"  {json.dumps(t, ensure_ascii=False)[:180]}")
except Exception as e:
    print("tls:", e)

# salvar lista fresca limpa
json.dump(fresh, open('research/fresh_ninja_list_clean.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print("\nSalvo: research/fresh_ninja_list_clean.json")
