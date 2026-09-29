#!/usr/bin/env python3
"""Mostra contexto de cada ocorrência CJK nos arquivos de UI."""
import re, pathlib

CJK = re.compile(r'[\u4e00-\u9fff]+')
FILES = [
    'app/layout.tsx', 'app/page.tsx', 'components/nol/database.tsx',
    'components/nol/dominus.tsx', 'components/nol/doutrina.tsx',
    'components/nol/guide.tsx', 'components/nol/intel.tsx',
    'components/nol/roster.tsx', 'components/nol/simulator.tsx',
]
ROOT = pathlib.Path('/home/z/my-project/src')

for rel in FILES:
    f = ROOT / rel
    if not f.exists():
        continue
    lines = f.read_text(encoding='utf-8').splitlines()
    print(f'\n======== {rel}')
    for i, ln in enumerate(lines, 1):
        if CJK.search(ln):
            print(f'  L{i}: {ln.strip()[:190]}')
