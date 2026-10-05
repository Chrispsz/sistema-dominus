# -*- coding: utf-8 -*-
# v7.28 — IDENTIFICAÇÃO DE UNIDADES: casa os avatares dos rodapés dos prints
# 主角天赋 (29/09) com os avatares oficiais do CDN (game.gtimg.cn) por
# correlação normalizada (32x32 grayscale). Decide QUAL Temari/Kimimaro/etc.
# está em cada time — elimina a ambiguidade que impede fechar as contagens.
from PIL import Image
import os, urllib.request, math

SRC = 'upload'
OUT = 'research/prints/mains_v728/avatars'
os.makedirs(OUT, exist_ok=True)

FILES = {
    'raio':  'Screenshot From 2026-09-29 20-57-04.png',
    'vento': 'Screenshot From 2026-09-29 21-00-03.png',
    'agua':  'Screenshot From 2026-09-29 21-00-57.png',
    'fogo':  'Screenshot From 2026-09-29 21-01-59.png',
    'terra': 'Screenshot From 2026-09-29 21-03-27.png',
}

CANDIDATES = ['35', '79', '184', '41', '50', '165', '6', '55', '75', '197', '32', '93', '183', '1', '67', '46', '22']

def gray32(img):
    g = img.convert('L').resize((32, 32), Image.LANCZOS)
    px = list(g.getdata())
    m = sum(px) / len(px)
    v = [p - m for p in px]
    n = math.sqrt(sum(x * x for x in v)) or 1
    return [x / n for x in v]

def corr(a, b):
    return sum(x * y for x, y in zip(a, b))

# baixa avatares do CDN
cdns = {}
for cid in CANDIDATES:
    fn = f'{OUT}/cdn_{cid}.png'
    if not os.path.exists(fn):
        try:
            urllib.request.urlretrieve(
                f'https://game.gtimg.cn/images/hyrzol/act/a2018ninjaresource/{cid}/avatar.png', fn)
        except Exception as e:
            print(f'  cdn {cid}: FALHOU {e}')
            continue
    cdns[cid] = gray32(Image.open(fn))
print(f'CDN avatares: {len(cdns)}')

# recorta os 4 avatares do rodapé (posições medidas nos prints 1920x1080)
SLOTS = [(0.055, 0.775), (0.295, 0.775), (0.535, 0.775), (0.775, 0.775)]  # x do centro, y
HALF = 0.052
for key, fn in FILES.items():
    img = Image.open(os.path.join(SRC, fn)).convert('RGB')
    W, H = img.size
    row = []
    for si, (cx, cy) in enumerate(SLOTS):
        box = (int((cx - HALF) * W), int((cy - HALF * 0.9) * H), int((cx + HALF) * W), int((cy + HALF * 1.1) * H))
        crop = img.crop(box).resize((96, 96), Image.LANCZOS)
        crop.save(f'{OUT}/{key}_slot{si + 1}.png')
        g = gray32(crop)
        ranked = sorted(((corr(g, c), cid) for cid, c in cdns.items()), reverse=True)[:3]
        row.append(f"  slot{si + 1}: " + ' | '.join(f'{cid} {s:.3f}' for s, cid in ranked))
    print(f'{key}:')
    print('\n'.join(row))
