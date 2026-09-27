#!/usr/bin/env python3
# Parser dos JSONPs da estação a20241212 → dicionário plano + dump legível
import json, sys, glob, os

def load(f):
    t = open(f).read()
    s = t[t.find('['):t.rfind(']')+1] if t.lstrip().startswith('getNinjaData([') else t[t.find('{'):t.rfind('}')+1]
    return json.loads(s)

def flatten(node, out):
    if isinstance(node, dict):
        if 'children' in node and node.get('children'):
            for c in node['children']: flatten(c, out)
        else:
            nm = node.get('name') or node.get('cname')
            val = node.get('value', node.get('cname',''))
            if nm: out[nm] = val
    elif isinstance(node, list):
        for n in node: flatten(n, out)

if __name__ == '__main__':
    f = sys.argv[1]
    data = load(f)
    out = {}
    flatten(data, out)
    print(json.dumps(out, ensure_ascii=False, indent=1))
