#!/usr/bin/env python3
"""Zoom v3 — caixa mais larga para capturar TODOS os dígitos."""
from PIL import Image
import os

SRC = '/home/z/my-project/research/prints/gato_37a59'
OUT = '/home/z/my-project/research/prints/zoom'

ALVO = [
    ('gato47dourado.jpg',   0.24, 0.30, 0.60, 0.40),
    ('gato47vermelho.jpg',  0.20, 0.30, 0.58, 0.40),
    ('gato59roxo.jpg',      0.16, 0.26, 0.56, 0.36),
    ('gato59vermelho.jpg',  0.22, 0.28, 0.60, 0.38),
    ('gato47roxo.jpg',      0.24, 0.30, 0.62, 0.41),
]

for fname, l, t, r, b in ALVO:
    img = Image.open(os.path.join(SRC, fname)).convert('RGB')
    W, H = img.size
    crop = img.crop((int(W*l), int(H*t), int(W*r), int(H*b)))
    scale = max(1, int(1700 / crop.width))
    zoom = crop.resize((crop.width * scale, crop.height * scale), Image.LANCZOS)
    out = os.path.join(OUT, 'z3_' + fname.replace('.jpg', '.png'))
    zoom.save(out)
    print(f'{fname} -> {zoom.size}')
