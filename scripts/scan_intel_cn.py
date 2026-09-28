#!/usr/bin/env python3
"""Lista campos do intel.json que contêm CJK, com contexto."""
import re, json, pathlib

CJK = re.compile(r'[\u4e00-\u9fff]+')
j = json.loads(pathlib.Path('/home/z/my-project/src/data/intel.json').read_text(encoding='utf-8'))

def walk(node, path=''):
    if isinstance(node, dict):
        for k, v in node.items():
            walk(v, f'{path}.{k}')
    elif isinstance(node, list):
        for i, v in enumerate(node):
            walk(v, f'{path}[{i}]')
    elif isinstance(node, str):
        hits = CJK.findall(node)
        if hits:
            print(f'{path}\n    "{node[:150]}"\n    CN: {hits[:8]}')

walk(j)
