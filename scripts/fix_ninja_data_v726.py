#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v7.26-CADEIA-VERDADE — correções de DADO desmentidas pelos rodapés 追打详情 (prints 29/09 17:43-17:45).

FATOS PROVADOS pelos 12 rodapés (4 ninja × 3 formações):
  1. 佐助[少年篇] normal 体术攻击 causa 倒地 (DER) — texto antigo dizia 小浮空 (FLB);
     provado em 3 rodapés independentes (img1: Sasuke start = 4; img3: 3; img5: 5 — só fecham com DER).
  2. 手鞠[少年篇] normal 体术攻击 causa 倒地 (DER) — texto antigo dizia 小浮空;
     provado no rodapé img3 (todos = 3; com FLB daria 2 ou 5, nunca 3).
  3. 樱[少年篇] chase 暴怒一击 NÃO dispara na conta do jogador (nv14) — o rodapé dela
     (5) e a cadeia do Main (4) só fecham sem esse chase; o REP foi para a queda.
     Texto oficial existe (追打[击退]) → marcado inactive com nota (nível/ativação a confirmar).
     Sakura e Lee normais = 大浮空 e Hinata = 倒地 CONTINUAM (rodapés confirmam).
"""
import json, io

P = "/home/z/my-project/src/data/ninjas.json"
with io.open(P, "r", encoding="utf-8") as f:
    ninjas = json.load(f)

def find(nid):
    return [n for n in ninjas if str(n.get("id")) == nid][0]

# 1) Sasuke (2): normal 小浮空 → 倒地
sas = find("2")
assert sas["normal"]["effects"] == ["30000054"], sas["normal"]["effects"]
sas["normal"]["effects"] = ["30000053"]
sas["normal"]["des"] = sas["normal"]["des"].replace("小浮空", "倒地")
print("Sasuke normal ->", sas["normal"]["effects"])

# 2) Temari (35): normal 小浮空 → 倒地
tem = find("35")
assert tem["normal"]["effects"] == ["30000054"], tem["normal"]["effects"]
tem["normal"]["effects"] = ["30000053"]
tem["normal"]["des"] = tem["normal"]["des"].replace("小浮空", "倒地")
print("Temari normal ->", tem["normal"]["effects"])

# 3) Sakura (3): chase 暴怒一击 inativo na conta nv14 (rodapés 29/09)
sak = find("3")
ch = sak["chases"][0]
assert ch["name"] == "【暴怒一击】", ch["name"]
ch["inactive"] = True
ch["nota"] = "NÃO dispara na conta nv14 (prints 29/09: REP seguido de QUEDA, não deste chase). Texto oficial existe — revalidar com print quando o ninja evoluir."
print("Sakura chase -> inactive:", ch.get("inactive"))

with io.open(P, "w", encoding="utf-8") as f:
    json.dump(ninjas, f, ensure_ascii=False, indent=1)
print("OK ninjas.json")
