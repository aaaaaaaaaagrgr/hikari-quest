# -*- coding: utf-8 -*-
"""タイルシート（赤グリッド）を不透明な正方形タイルに切り出す。"""
import os
import numpy as np
from PIL import Image

SRC = r"C:\Users\kaite\Documents\Codex\2026-06-10"
OUT = r"C:\Users\kaite\hikari-quest\assets"
os.makedirs(OUT, exist_ok=True)

TERRAIN = (r"16-bit-retro-jrpg-pixel-art\outputs\retro_jrpg_terrain_tileset_4x4.png", 4, 4,
  ["grass","tallgrass","forest","water","mountain","snow","bridge","dirt",
   "floor_cave","wall_cave","floor_temple","wall_temple",
   "floor_tower","wall_tower","floor_castle","wall_castle"])
TOWN = (r"16-bit-retro-jrpg-pixel-art\outputs\retro_jrpg_town_castle_tileset_4x4.png", 4, 4,
  ["wall_house","wall_window","roof_red","roof_blue","door","cobble","stairs","wall_brick",
   "sand","dock","carpet","marble","wall_torch","wall_banner","grass_flower","plaza"])

OUTSIZE = 64

def red_mask(arr):
    r,g,b = arr[...,0].astype(int), arr[...,1].astype(int), arr[...,2].astype(int)
    return (r>150) & (g<105) & (b<105)

def line_groups(frac, thresh=0.4):
    hot = frac > thresh
    groups, i, n = [], 0, len(hot)
    while i < n:
        if hot[i]:
            j = i
            while j < n and hot[j]: j += 1
            groups.append((i, j-1)); i = j
        else:
            i += 1
    return groups

def bands(arr, axis, count):
    rm = red_mask(arr)
    frac = rm.mean(axis=1) if axis==0 else rm.mean(axis=0)
    groups = line_groups(frac)
    out = []
    if len(groups) >= count+1:
        for k in range(len(groups)-1):
            s, e = groups[k][1]+1, groups[k+1][0]-1
            if e-s > 10: out.append((s,e))
    if len(out) != count:
        L = arr.shape[0] if axis==0 else arr.shape[1]
        s0 = groups[0][1]+1 if groups else 0
        e0 = groups[-1][0]-1 if groups else L-1
        span = (e0-s0)/count
        out = [(int(s0+span*k), int(s0+span*(k+1))-1) for k in range(count)]
    return out

def square_center(im):
    w,h = im.size
    s = min(w,h)
    return im.crop(((w-s)//2, (h-s)//2, (w-s)//2+s, (h-s)//2+s))

def do(sheet):
    rel, rows, cols, names = sheet
    src = os.path.join(SRC, rel)
    print(f"[tiles] {os.path.basename(src)}")
    im = Image.open(src).convert("RGB")
    arr = np.array(im)
    rb = bands(arr, 0, rows)
    cb = bands(arr, 1, cols)
    idx = 0
    inset = 5
    for (ry0,ry1) in rb:
        for (cx0,cx1) in cb:
            if idx >= len(names): continue
            cell = im.crop((cx0+inset, ry0+inset, cx1-inset, ry1-inset))
            tile = square_center(cell).resize((OUTSIZE,OUTSIZE), Image.LANCZOS)
            path = os.path.join(OUT, names[idx]+".png")
            tile.save(path)
            print(f"  -> {names[idx]}.png")
            idx += 1

do(TERRAIN)
do(TOWN)
print("DONE")
