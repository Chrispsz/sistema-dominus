#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v7.26 — fatos das cadeias nos prints do JOGO (tela 主角天赋→追打详情).
Zoom nos painéis de cadeia para contar blocos/avatares/tags com nitidez."""
from PIL import Image
import os

UP = "/home/z/my-project/upload"
OUT = "/home/z/my-project/research/prints/chain_v726"
os.makedirs(OUT, exist_ok=True)

# (arquivo, caixa (l,t,r,b) em fração da largura/altura, nome)
CROPS = [
    # img 17-43-17: cadeia 普攻起手 4追打 (linha de blocos)
    ("Screenshot From 2026-09-29 17-43-17.png", (0.47, 0.42, 1.00, 0.68), "c1_normal4_steps"),
    ("Screenshot From 2026-09-29 17-43-17.png", (0.47, 0.75, 1.00, 1.00), "c1_rodape"),
    # img 17-44-22: cadeia 普攻起手 3追打
    ("Screenshot From 2026-09-29 17-44-22.png", (0.47, 0.42, 1.00, 0.68), "c3_normal3_steps"),
    ("Screenshot From 2026-09-29 17-44-22.png", (0.47, 0.75, 1.00, 1.00), "c3_rodape"),
    # img 17-45-11: cadeia 普攻起手 5追打
    ("Screenshot From 2026-09-29 17-45-11.png", (0.47, 0.40, 1.00, 0.72), "c5_normal5_steps"),
    ("Screenshot From 2026-09-29 17-45-11.png", (0.47, 0.75, 1.00, 1.00), "c5_rodape"),
]

for fn, (l, t, r, b), name in CROPS:
    im = Image.open(os.path.join(UP, fn)).convert("RGB")
    W, H = im.size
    box = (int(l * W), int(t * H), int(r * W), int(b * H))
    crop = im.crop(box)
    # ampliar 3x
    crop = crop.resize((crop.width * 3, crop.height * 3), Image.LANCZOS)
    out = os.path.join(OUT, f"z_{name}.png")
    crop.save(out)
    print(f"OK {out}  ({crop.width}x{crop.height})")
