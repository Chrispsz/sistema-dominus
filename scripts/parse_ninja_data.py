#!/usr/bin/env python3
"""Parse JSONP ninja database from Tencent CDN into clean JSON."""
import json, re, sys

def parse_jsonp(path):
    raw = open(path, 'rb').read()
    try:
        text = raw.decode('utf-8')
    except UnicodeDecodeError:
        text = raw.decode('gbk', errors='replace')
    m = re.search(r'^[\w(]+\(?(.*)\);?\s*$', text, re.S)
    body = m.group(1).strip() if m else text
    if body.endswith(';'):
        body = body[:-1]
    return json.loads(body)

ninjas = parse_jsonp('/home/z/my-project/research/ninja_list_raw.json')
print(f"Total ninjas: {len(ninjas)}")

# Analyze keys
keys = set()
for n in ninjas:
    keys.update(n.keys())
print("All keys:", sorted(keys))

# Show one full record
print("\n=== SAMPLE RECORD (Naruto suit) ===")
print(json.dumps(ninjas[0], ensure_ascii=False, indent=1)[:3000])

# Grades distribution
from collections import Counter
grades = Counter(n.get('game_grade','?') for n in ninjas)
print("\nGrades:", grades)

# Properties
props = Counter(n.get('property','?') for n in ninjas)
print("Properties:", props)

# Save clean json
with open('/home/z/my-project/research/ninja_list_clean.json', 'w', encoding='utf-8') as f:
    json.dump(ninjas, f, ensure_ascii=False)

# Count chase-capable ninjas (have attack_state fields)
chase_count = 0
for n in ninjas:
    if any(n.get(f'attack_state{k}', '') for k in ['', ''] ) or n.get('attack_state'):
        chase_count += 1
print("Ninjas with attack_state field:", chase_count)

# sample of attack fields
sample = ninjas[0]
atk_keys = [k for k in sample.keys() if 'attack' in k or 'effect' in k or 'upanishad' in k or 'normal' in k]
print("Attack/effect keys in sample:", atk_keys)
print({k: sample[k] for k in atk_keys if sample[k]})
