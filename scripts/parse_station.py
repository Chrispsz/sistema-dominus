#!/usr/bin/env python3
"""Parseia o calendário oficial de lançamentos (estação a20241212) + tenta endpoint de notícias gicp."""
import json, re

raw = open('research/fresh_ninja_station.json', encoding='utf-8').read().strip()
m = re.match(r'^[a-zA-Z_]+\((.*)\)\s*;?\s*$', raw, re.S)
data = json.loads(m.group(1)) if m else json.loads(raw)
lst = data['list'] if isinstance(data, dict) and 'list' in data else data
print(f"Registros na estação nova: {len(lst)}")
print("Campos:", list(lst[0].keys()))

# nome -> PT conhecido via zlkdatasys (id zlk = rzwyID - 11000000?)
# zlk ids: 160, 234..253 etc. rzwyID: 11160201 => 160? veja: 11160201-11160000=201? não. Teste alguns cruzes depois.
rows = []
for x in lst:
    rows.append({
        'rzwyID': x.get('rzwyID'),
        'name': x.get('rzmc'),
        'release': x.get('rzsxsj'),
        'rzsx': x.get('rzsx'),
        'rzsxxh': x.get('rzsxxh'),
        'grade': x.get('rzfs') or x.get('pd') or x.get('grade'),
    })
rows.sort(key=lambda r: r['release'] or '', reverse=True)
print("\n=== 30 LANÇAMENTOS MAIS RECENTES (calendário oficial) ===")
for r in rows[:30]:
    print(f"  {r['release']}  id={r['rzwyID']}  rzsx={r['rzsx']}  {r['name']}  {r['grade'] or ''}")

print("\n=== PRÓXIMOS (futuro) ===")
import datetime
now = '2026-09-27'
for r in rows:
    if r['release'] and r['release'][:10] >= now:
        print(f"  {r['release']}  id={r['rzwyID']}  {r['name']}")

json.dump(rows, open('research/release_calendar.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print("\nSalvo: research/release_calendar.json")
