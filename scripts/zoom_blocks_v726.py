#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v7.26 — zoom extremo: blocos individuais da cadeia img1 (17-43-17) vs slots do Main."""
from PIL import Image
import os

UP = "/home/z/my-project/upload"
OUT = "/home/z/my-project/research/prints/chain_v726"
os.makedirs(OUT, exist_ok=True)
im = Image.open(os.path.join(UP, "Screenshot From 2026-09-29 17-43-17.png")).convert("RGB")
W, H = im.size
print("size", W, H)

# Linha da cadeia 普攻起手 4追打: blocos em ~y 0.46-0.58 (medido nos crops anteriores)
# crops anteriores: caixa (0.47,0.42,1.00,0.68) -> blocos ocupavam a faixa central
def crop(l, t, r, b, name, scale=4):
    c = im.crop((int(l*W), int(t*H), int(r*W), int(b*H)))
    c = c.resize((c.width*scale, c.height*scale), Image.LANCZOS)
    p = os.path.join(OUT, name)
    c.save(p)
    print("OK", p, c.size)

# 4 blocos distribuídos de x~0.47 a x~0.97
crop(0.47, 0.44, 0.62, 0.62, "b1.png")
crop(0.60, 0.44, 0.75, 0.62, "b2.png")
crop(0.73, 0.44, 0.88, 0.62, "b3.png")
crop(0.86, 0.44, 1.00, 0.62, "b4.png")
# slots de chase do Main (coluna esquerda, linha 追打 = 3ª linha de skills)
crop(0.28, 0.30, 0.48, 0.42, "slots_chase.png", 4)
# slots de 普攻 (2ª linha)
crop(0.28, 0.21, 0.48, 0.32, "slots_normal.png", 4)
