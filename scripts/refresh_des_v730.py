# -*- coding: utf-8 -*-
# ============================================================
# v7.30-REFRESH — RE-BAIXA as descrições oficiais de TODOS os
# ninjas (fonte viva 30/09) e faz DIFF skill-a-skill contra o
# snapshot de 27/09 (research/ninja_data_new). Saída:
#   research/pipeline/des_refresh_0930.json  (evidência)
#   stdout: resumo das mudanças por ninja/skill
# ============================================================
import json, re, os, sys, time
from concurrent.futures import ThreadPoolExecutor, as_completed
from urllib.request import urlopen, Request
from urllib.error import URLError, HTTPError

ROOT = '/home/z/my-project'
OUT = f'{ROOT}/research/ninja_data_fresh_0930'
EV = f'{ROOT}/research/pipeline/des_refresh_0930.json'
os.makedirs(OUT, exist_ok=True)
os.makedirs(f'{ROOT}/research/pipeline', exist_ok=True)

# ids a baixar: união do snapshot 27/09 + releases.json + ninjas.json
ids = set()
for f in os.listdir(f'{ROOT}/research/ninja_data_new'):
    if f.endswith('.json') and not f.endswith('_clean.json'):
        ids.add(f.replace('.json', ''))

def load_jsonp(path):
    raw = open(path, encoding='utf-8').read()
    m = re.search(r'getNinjaData\((.*)\)\s*$', raw, re.S)
    if not m:
        return None
    return json.loads(m.group(1))

def skills_of(d):
    """{chave: des} — d é a lista de grupos do getNinjaData."""
    out = {}
    if not isinstance(d, list):
        return out
    for g in d:
        if g.get('name') != 'rzptjn' and g.get('name') != 'rzay':
            # grupo de habilidades pode vir pelo cname
            if g.get('cname') not in ('忍者普通技能', '忍者奥义'):
                continue
        for ch in g.get('children', []):
            for sk in ch.get('children', []):
                nm = sk.get('name', '')
                if not re.match(r'^(ay|jn)\d+ms$', nm):
                    continue
                for leaf in sk.get('children', []):
                    if leaf.get('name') == nm.replace('ms', 'mc'):
                        pass
                # estrutura: ay1 -> children [ay1tbID, ay1mc, ay1ms]
            # descobrir skills de 2 níveis: ch (jn1) tem children com jn1ms dentro
            for sk in ch.get('children', []):
                leaves = sk.get('children', [])
                mc = next((l.get('value') for l in leaves if l.get('name') == sk['name'] + 'mc'), '')
                ms = next((l.get('value') for l in leaves if l.get('name') == sk['name'] + 'ms'), '')
                if ms:
                    out[f"{g['name']}:{sk['name']}:{mc}"] = ms
    return out

def fetch(idn):
    err = 'sem resposta'
    for attempt in range(3):
        for url in (f'https://hyrzol.qq.com/act/a20241212hyol_admin_json/ninja-data/{idn}.json',
                    f'https://hyrzol.qq.com/zlkdatasys/ninja_detail_v2_jp/{idn}.json'):
            try:
                req = Request(url, headers={'User-Agent': 'Mozilla/5.0'})
                raw = urlopen(req, timeout=25).read().decode('utf-8')
                m = re.search(r'getNinjaData\((.*)\)\s*$', raw, re.S)
                d = json.loads(m.group(1) if m else raw)
                json.dump(d, open(f'{OUT}/{idn}.json', 'w', encoding='utf-8'), ensure_ascii=False)
                return idn, 'ok', None
            except Exception as e:
                err = f'{url.split("/")[2]}: {type(e).__name__}: {e}'
        time.sleep(0.8 * (attempt + 1))
    return idn, 'fail', err

idn_list = sorted(ids)
print(f'baixando {len(idn_list)} detalhes oficiais…')
results, fails = [], []
t0 = time.time()
with ThreadPoolExecutor(max_workers=10) as ex:
    futs = [ex.submit(fetch, i) for i in idn_list]
    for fu in as_completed(futs):
        r = fu.result()
        results.append(r)
        if r[1] == 'fail':
            fails.append(r)
ok = sum(1 for r in results if r[1] == 'ok')
print(f'ok {ok} · fail {len(fails)} · {time.time()-t0:.1f}s')
if fails:
    print('falhas:', [f[0] for f in fails][:20])

# ---------------- DIFF des 27/09 × 30/09 ----------------
changes, missing_old = [], []
for i in sorted(ids):
    old_p, new_p = f'{ROOT}/research/ninja_data_new/{i}.json', f'{OUT}/{i}.json'
    if not os.path.exists(new_p):
        continue
    try:
        old_d, new_d = load_jsonp(old_p), json.load(open(new_p, encoding='utf-8'))
    except Exception as e:
        changes.append({'id': i, 'erro': f'parse: {e}'})
        continue
    if old_d is None:
        missing_old.append(i)
        continue
    s_old, s_new = skills_of(old_d), skills_of(new_d)
    for key in sorted(set(s_old) | set(s_new)):
        a, b = s_old.get(key, '<AUSENTE>'), s_new.get(key, '<AUSENTE>')
        if a != b:
            changes.append({'id': i, 'skill': key, 'des_2709': a, 'des_3009': b})

json.dump({'at': '2026-09-30', 'ok': ok, 'fails': fails, 'missing_old': missing_old,
           'changes': changes}, open(EV, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'\n=== DIVERGÊNCIAS des 27/09 × 30/09: {len(changes)} ===')
for c in changes[:40]:
    print(json.dumps(c, ensure_ascii=False)[:420])
