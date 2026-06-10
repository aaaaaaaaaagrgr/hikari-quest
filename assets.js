// ============================================================
// assets.js — 画像プリロード＆描画ヘルパー
// ============================================================
'use strict';

const IMG = {};
let assetsReady = false;
let assetProgress = 0;

const ASSET_NAMES = [
  // モンスター
  'slime','rat','bat','goblin','skeleton','worm','orc','mage','bee',
  'madflower','darkelf','trent','wolf','ghost','fgolem','demon','dknight','dragon',
  // ボス
  'gaiaworm','grantree','glacies','zarba','zarba2',
  // キャラ
  'hero_front','hero_back','hero_side','elder','oldwoman','boy','woman','merchant','guard',
  // アイコン
  'chest','cottage','castle','cave','shrine','tower','anchor','gate','crystal',
  // 背景
  'bg_grassland','bg_cave','bg_forest','bg_ice','bg_castle',
  // ロゴ
  'logo',
  // 地形タイル
  'grass','tallgrass','forest','water','mountain','snow','bridge','dirt',
  'floor_cave','wall_cave','floor_temple','wall_temple','floor_tower','wall_tower','floor_castle','wall_castle',
  // 町＆城タイル
  'wall_house','wall_window','roof_red','roof_blue','door','cobble','stairs','wall_brick',
  'sand','dock','carpet','marble','wall_torch','wall_banner','grass_flower','plaza',
];

// ダンジョンごとの床・壁タイル
const DUNGEON_TEX = {
  cave:   {floor:'floor_cave',   wall:'wall_cave'},
  temple: {floor:'floor_temple', wall:'wall_temple'},
  tower:  {floor:'floor_tower',  wall:'wall_tower'},
  castle: {floor:'floor_castle', wall:'wall_castle'},
};

// モンスターキー → 画像名（基本同名、例外のみ）
const MON_IMG = { nightbat:'bat' };
function monImg(key){ return MON_IMG[key] || key; }

// NPC絵文字 → 画像名
const NPC_IMG = {
  '👴':'elder', '👵':'oldwoman', '🧒':'boy',
  '👩':'woman', '👨':'merchant', '💂':'guard',
};

// ワールド入口タイル → アイコン画像名
const TILE_IMG = {
  '1':'cottage', '2':'anchor', '3':'cottage',
  'c':'cave', 'f':'shrine', 't':'tower', 'C':'castle',
};

// 戦闘背景: マップ → 画像名
const BATTLE_BG_IMG = {
  world:'bg_grassland', cave:'bg_cave', temple:'bg_forest',
  tower:'bg_ice', castle:'bg_castle',
};

function loadAssets(done){
  let loaded = 0;
  const total = ASSET_NAMES.length;
  if(total===0){ assetsReady = true; done(); return; }
  for(const name of ASSET_NAMES){
    const im = new Image();
    im.onload = im.onerror = ()=>{
      loaded++;
      assetProgress = loaded/total;
      if(loaded===total){ assetsReady = true; done(); }
    };
    im.src = 'assets/' + name + '.png';
    IMG[name] = im;
  }
}

function imgOk(name){
  const im = IMG[name];
  return im && im.complete && im.naturalWidth > 0;
}

// 足元(cx,bottomY)を基準に、高さtargetHで描画（フィールドのキャラ・モンスター）
function drawSpriteBottom(name, cx, bottomY, targetH, flip){
  if(!imgOk(name)) return false;
  const im = IMG[name];
  const s = targetH / im.naturalHeight;
  const w = im.naturalWidth * s, h = targetH;
  const ctx2 = ctx;
  ctx2.save();
  ctx2.imageSmoothingEnabled = false;
  if(flip){
    ctx2.translate(cx, 0); ctx2.scale(-1,1);
    ctx2.drawImage(im, -w/2, bottomY-h, w, h);
  } else {
    ctx2.drawImage(im, cx-w/2, bottomY-h, w, h);
  }
  ctx2.restore();
  return true;
}

// 中心(cx,cy)基準、最大辺boxに収めて描画（バトルのモンスター等）
function drawSpriteCenter(name, cx, cy, targetH){
  if(!imgOk(name)) return false;
  const im = IMG[name];
  const s = targetH / im.naturalHeight;
  const w = im.naturalWidth * s, h = targetH;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, cx-w/2, cy-h/2, w, h);
  ctx.restore();
  return true;
}

// 地面タイルを TS×TS で敷く。allowFlipなら(x,y)で左右反転して繰り返し感を抑える
function drawGround(name, sx, sy, x, y, allowFlip){
  if(!imgOk(name)) return false;
  const im = IMG[name];
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  if(allowFlip && (((x*3+y) & 1) === 0)){
    ctx.translate(sx+TS, sy); ctx.scale(-1,1);
    ctx.drawImage(im, 0, 0, TS, TS);
  } else {
    ctx.drawImage(im, sx, sy, TS, TS);
  }
  ctx.restore();
  return true;
}

// box(正方)内にフィットさせ中心(cx,cy)描画（タイルアイコン）
function drawIconFit(name, cx, cy, box){
  if(!imgOk(name)) return false;
  const im = IMG[name];
  const s = box / Math.max(im.naturalWidth, im.naturalHeight);
  const w = im.naturalWidth*s, h = im.naturalHeight*s;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, cx-w/2, cy-h/2, w, h);
  ctx.restore();
  return true;
}
