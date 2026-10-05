# -*- coding: utf-8 -*-
# v7.28 — ZOOM FORENSE dos 5 prints 主角天赋→追打详情 (29/09 20:57-21:03)
# Extrai: (a) talentos selecionados (s1/s2/s3 por fileira), (b) blocos da cadeia
# 普攻起手 (avatar + skill + estado causado), (c) rodapés N追打 por 手位.
# Recortes por proporção da tela (880x520) + LANCZOS 4x.
from PIL import Image
import os

SRC = 'upload'
OUT = 'research/prints/mains_v728'
os.makedirs(OUT, exist_ok=True)

FILES = {
    'raio':  'Screenshot From 2026-09-29 20-57-04.png',
    'vento': 'Screenshot From 2026-09-29 21-00-03.png',
    'agua':  'Screenshot From 2026-09-29 21-00-57.png',
    'fogo':  'Screenshot From 2026-09-29 21-01-59.png',
    'terra': 'Screenshot From 2026-09-29 21-03-27.png',
}

# regiões (x0,y0,x1,y1) em fração da imagem
REGIONS = {
    'talentos': (0.30, 0.10, 0.52, 0.98),   # grade de skills
    'cadeia':   (0.52, 0.13, 1.00, 0.75),   # painel 追打详情 (cadeias)
    'rodape':   (0.52, 0.68, 1.00, 1.00),   # time + N追打
}

for key, fn in FILES.items():
    img = Image.open(os.path.join(SRC, fn)).convert('RGB')
    W, H = img.size
    for rname, (fx0, fy0, fx1, fy1) in REGIONS.items():
        box = (int(fx0 * W), int(fy0 * H), int(fx1 * W), int(fy1 * H))
        crop = img.crop(box)
        crop = crop.resize((crop.width * 4, crop.height * 4), Image.LANCZOS)
        crop.save(f'{OUT}/{key}_{rname}.png')
    print(f'{key}: {W}x{H} → 3 recortes')
print('ok →', OUT)
