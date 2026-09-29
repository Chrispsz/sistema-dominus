#!/usr/bin/env python3
"""Varre src/ procurando caracteres CJK e termos técnicos que confundem o usuário."""
import re, json, pathlib

CJK = re.compile(r'[\u4e00-\u9fff]+')
ROOT = pathlib.Path('/home/z/my-project/src')

results = {}
for f in sorted(ROOT.rglob('*')):
    if f.suffix not in ('.ts', '.tsx', '.json'):
        continue
    try:
        txt = f.read_text(encoding='utf-8')
    except Exception:
        continue
    hits = CJK.findall(txt)
    if hits:
        # contar ocorrências por termo
        from collections import Counter
        c = Counter(hits)
        results[str(f.relative_to(ROOT))] = c.most_common(25)

for f, terms in results.items():
    print(f'=== {f}')
    for t, n in terms:
        print(f'   {n:3d}x {t}')
print(f'\nTOTAL arquivos: {len(results)}')
