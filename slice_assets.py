# -*- coding: utf-8 -*-
"""
赤線グリッドのスプライトシートを切り出し、白背景を透過化して
hikari-quest/assets/ に保存する。
"""
import os
from collections import deque
import numpy as np
from PIL import Image

SRC = r"C:\Users\kaite\Documents\Codex\2026-06-10"
OUT = r"C:\Users\kaite\hikari-quest\assets"
os.makedirs(OUT, exist_ok=True)

def find(path_parts):
    p = os.path.join(SRC, *path_parts)
    return p

# シート定義: (相対パス, グリッド行, グリッド列, [出力名...] 左→右 上→下)
SHEETS = {
  "monA": ("a-3x3-9-16-bit-retro/outputs/zako_monster_A_3x3_16bit.png", 3, 3,
           ["slime","rat","bat","goblin","skeleton","worm","orc","mage","bee"]),
  "monB": ("b-3x3-9-16-bit-retro/outputs/zako_monster_b_3x3_16bit.png", 3, 3,
           ["madflower","darkelf","trent","wolf","ghost","fgolem","demon","dknight","dragon"]),
  "boss": ("b-3x3-9-16-bit-retro/outputs/boss_4_2x2_16bit.png", 2, 2,
           ["gaiaworm","grantree","glacies","zarba"]),
  "char": ("3x3-9-16-bit-retro-jrpg/outputs/character_3x3_16bit_retro_jrpg.png", 3, 3,
           ["hero_front","hero_back","hero_side","elder","oldwoman","boy","woman","merchant","guard"]),
  "icon": ("3x3-9-16-bit-retro-jrpg-2/outputs/map_icons_props_3x3.png", 3, 3,
           ["chest","cottage","castle","cave","shrine","tower","anchor","gate","crystal"]),
}
SINGLES = {
  "zarba2": "b-3x3-9-16-bit-retro/outputs/shin_maou_zalba_final_boss_16bit.png",
  "logo":   "retro-jrpg-game-logo-illustration-pixel/outputs/retro_jrpg_sword_crystals_logo_illustration.png",
}
# 背景: (相対パス, 'split2' or 'single', [出力名...])
BGS = {
  "bg_grassland|bg_cave": ("2-16-bit-retro-jrpg-pixel/outputs/battle_background_07_grassland_cave.png", "split2"),
  "bg_forest|bg_ice":     ("2-16-bit-retro-jrpg-pixel/outputs/battle_background_08_forest_shrine_ice_tower.png", "split2"),
  "bg_castle":            ("1-16-bit-retro-jrpg-pixel/outputs/09_demon_castle_throne_room_battle_background.png", "single"),
}

def red_mask(arr):
    r,g,b = arr[...,0].astype(int), arr[...,1].astype(int), arr[...,2].astype(int)
    return (r>150) & (g<105) & (b<105)

def line_groups(mask_1d, thresh=0.45):
    """赤割合がthresh超の連続インデックスを区切りグループとして返す"""
    hot = mask_1d > thresh
    groups, i, n = [], 0, len(hot)
    while i < n:
        if hot[i]:
            j = i
            while j < n and hot[j]:
                j += 1
            groups.append((i, j-1))
            i = j
        else:
            i += 1
    return groups

def cell_bands(arr, axis, count):
    """赤区切りに基づきcount個のセル帯 (start,end) を返す。失敗時は均等割り。"""
    rm = red_mask(arr)
    frac = rm.mean(axis=1) if axis==0 else rm.mean(axis=0)
    groups = line_groups(frac)
    # 帯 = 区切りグループ間の隙間
    bands = []
    if len(groups) >= count+1:
        for k in range(len(groups)-1):
            s = groups[k][1] + 1
            e = groups[k+1][0] - 1
            if e - s > 10:
                bands.append((s, e))
    if len(bands) != count:
        # フォールバック: 端の赤枠だけ除いて均等割り
        L = arr.shape[0] if axis==0 else arr.shape[1]
        s0 = groups[0][1]+1 if groups else 0
        e0 = groups[-1][0]-1 if groups else L-1
        span = (e0 - s0) / count
        bands = [(int(s0+span*k), int(s0+span*(k+1))-1) for k in range(count)]
    return bands

def make_transparent(cell):
    """端の白背景をフラッドフィルで透過化"""
    arr = np.array(cell.convert("RGBA"))
    h, w = arr.shape[:2]
    r,g,b = arr[...,0].astype(int), arr[...,1].astype(int), arr[...,2].astype(int)
    whiteish = (r>=232) & (g>=232) & (b>=232)
    redish = red_mask(arr)
    bg_candidate = whiteish | redish  # 赤線残りも消す
    visited = np.zeros((h,w), bool)
    dq = deque()
    for x in range(w):
        for y in (0, h-1):
            if bg_candidate[y,x] and not visited[y,x]:
                visited[y,x]=True; dq.append((y,x))
    for y in range(h):
        for x in (0, w-1):
            if bg_candidate[y,x] and not visited[y,x]:
                visited[y,x]=True; dq.append((y,x))
    while dq:
        y,x = dq.popleft()
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
            ny,nx = y+dy, x+dx
            if 0<=ny<h and 0<=nx<w and not visited[ny,nx] and bg_candidate[ny,nx]:
                visited[ny,nx]=True; dq.append((ny,nx))
    arr[visited, 3] = 0
    return Image.fromarray(arr, "RGBA")

def trim(img):
    arr = np.array(img)
    if arr.shape[2]==4:
        ys, xs = np.where(arr[...,3] > 8)
    else:
        ys, xs = np.where(np.ones(arr.shape[:2], bool))
    if len(xs)==0:
        return img
    pad = 2
    x0,x1 = max(0,xs.min()-pad), min(arr.shape[1], xs.max()+pad+1)
    y0,y1 = max(0,ys.min()-pad), min(arr.shape[0], ys.max()+pad+1)
    return img.crop((x0,y0,x1,y1))

def cap(img, maxside):
    w,h = img.size
    m = max(w,h)
    if m > maxside:
        s = maxside/m
        img = img.resize((round(w*s), round(h*s)), Image.LANCZOS)
    return img

def save(img, name):
    path = os.path.join(OUT, name+".png")
    img.save(path)
    print(f"  -> {name}.png  {img.size}")

# --- グリッドシート ---
for key,(rel,rows,cols,names) in SHEETS.items():
    src = find(rel.split("/"))
    print(f"[{key}] {os.path.basename(src)}")
    im = Image.open(src).convert("RGB")
    arr = np.array(im)
    rb = cell_bands(arr, 0, rows)
    cb = cell_bands(arr, 1, cols)
    idx = 0
    maxside = 320 if key=="boss" else 256
    for ri,(ry0,ry1) in enumerate(rb):
        for ci,(cx0,cx1) in enumerate(cb):
            if idx >= len(names):
                continue
            inset = 3
            cell = im.crop((cx0+inset, ry0+inset, cx1-inset, ry1-inset))
            t = trim(make_transparent(cell))
            t = cap(t, maxside)
            save(t, names[idx])
            idx += 1

# --- 単体 ---
for name, rel in SINGLES.items():
    src = find(rel.split("/"))
    print(f"[single] {name}")
    im = Image.open(src).convert("RGB")
    t = trim(make_transparent(im))
    t = cap(t, 512 if name=="zarba2" else 400)
    save(t, name)

# --- 背景 ---
for names, (rel, mode) in BGS.items():
    src = find(rel.split("/"))
    im = Image.open(src).convert("RGB")
    print(f"[bg] {os.path.basename(src)} ({mode})")
    nm = names.split("|")
    if mode == "split2":
        arr = np.array(im)
        rm = red_mask(arr).mean(axis=1)
        groups = line_groups(rm)
        # 中央付近の最大グループを分割線に
        mid = im.height//2
        sep = min(groups, key=lambda gp: abs((gp[0]+gp[1])//2 - mid)) if groups else (mid,mid)
        top = im.crop((0,0,im.width, sep[0]))
        bot = im.crop((0, sep[1]+1, im.width, im.height))
        save(cap(top, 704), nm[0])
        save(cap(bot, 704), nm[1])
    else:
        save(cap(im, 704), nm[0])

print("DONE")
