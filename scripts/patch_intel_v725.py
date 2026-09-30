#!/usr/bin/env python3
"""v7.25 — atualiza progressao.printCalibration no intel.json via json (sem briga de chars)."""
import json

P = '/home/z/my-project/src/data/intel.json'
d = json.load(open(P, encoding='utf-8'))
old = d['progressao']['printCalibration']
sufixo = (" CADEIA DE PERSEGUIÇÕES — a tela 主角天赋 → 追打详情 do jogo COMPUTA a cadeia do seu time: "
          "1 print por composição = verdade absoluta do N追打; em conta INICIANTE o motor dá o PISO "
          "(jogo ≥ motor: relays de clone 影分身 + pet ainda não modelados) — 2 comps já absorvidas como "
          "calibração (chain_calibration.json).")
if 'CADEIA DE PERSEGUIÇÕES' not in old:
    d['progressao']['printCalibration'] = old.rstrip() + sufixo
json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('printCalibration atualizado · invariance CONFIRMAÇÃO presente:', 'CONFIRMAÇÃO 29/09' in json.dumps(d, ensure_ascii=False))
