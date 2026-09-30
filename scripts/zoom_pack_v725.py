#!/usr/bin/env python3
"""Zoom crops do pack v7.25: estrelas das invocações, gacha swap, contagens do grid."""
from PIL import Image
import os

UP = '/home/z/my-project/upload'
OUT = '/home/z/my-project/research/prints/pack_v725'
os.makedirs(OUT, exist_ok=True)

def crop(src, box, name, scale=3):
    im = Image.open(src)
    w, h = im.size
    b = (int(box[0]*w), int(box[1]*h), int(box[2]*w), int(box[3]*h))
    c = im.crop(b)
    c = c.resize((c.width*scale, c.height*scale), Image.LANCZOS)
    c.save(os.path.join(OUT, name))
    print(name, 'ok', c.size)

# 16-28-52: painel direito 深作 (estrelas) + grid owned
f1 = f'{UP}/Screenshot From 2026-09-29 16-28-52.png'
crop(f1, (0.83, 0.10, 1.00, 0.55), 'z_fukasaku_stars.png')
crop(f1, (0.03, 0.13, 0.50, 1.00), 'z_grid_owned.png', 2)

# 16-29-06: 小蛞蝓 estrelas + lista 尚未召唤
f2 = f'{UP}/Screenshot From 2026-09-29 16-29-06.png'
crop(f2, (0.83, 0.10, 1.00, 0.60), 'z_slug_stars.png')
crop(f2, (0.03, 0.13, 0.50, 1.00), 'z_unowned.png', 2)

# 16-29-14: 蛤蟆寅 estrelas + grid
f3 = f'{UP}/Screenshot From 2026-09-29 16-29-14.png'
crop(f3, (0.83, 0.10, 1.00, 0.60), 'z_tora_stars.png')

# gacha 奖励更换: 3 cartas
f4 = f'{UP}/Screenshot From 2026-09-29 16-24-53.png'
crop(f4, (0.15, 0.20, 0.90, 0.95), 'z_swap_cards.png', 2)
