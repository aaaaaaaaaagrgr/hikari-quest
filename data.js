// ============================================================
// data.js — ゲームデータ（レベル・呪文・アイテム・モンスター・マップ・NPC）
// ============================================================
'use strict';

// ---------------- レベルテーブル (index = level) ----------------
const LEVELS = [null,
  {hp:18, mp:0,   str:6,  agi:4,  exp:0},
  {hp:24, mp:6,   str:8,  agi:5,  exp:7},
  {hp:31, mp:12,  str:11, agi:7,  exp:20},
  {hp:38, mp:18,  str:14, agi:9,  exp:45},
  {hp:46, mp:24,  str:17, agi:11, exp:90},
  {hp:55, mp:32,  str:21, agi:13, exp:160},
  {hp:64, mp:40,  str:25, agi:16, exp:260},
  {hp:74, mp:48,  str:29, agi:19, exp:400},
  {hp:85, mp:58,  str:34, agi:22, exp:590},
  {hp:96, mp:68,  str:39, agi:26, exp:840},
  {hp:108,mp:80,  str:45, agi:30, exp:1160},
  {hp:120,mp:92,  str:51, agi:34, exp:1560},
  {hp:133,mp:104, str:57, agi:38, exp:2050},
  {hp:146,mp:118, str:64, agi:43, exp:2640},
  {hp:160,mp:132, str:72, agi:48, exp:3340},
];
const MAX_LV = 15;

// ---------------- 呪文 ----------------
const SPELLS = {
  fire:     {name:'ファイア',   mp:2,  t:'dmg',    min:8,  max:16, fire:true},
  heal:     {name:'ヒール',     mp:3,  t:'heal',   min:25, max:35, field:true},
  sleep:    {name:'スリプル',   mp:3,  t:'sleep'},
  ret:      {name:'リターン',   mp:6,  t:'return', field:true},
  fira:     {name:'ファイラ',   mp:5,  t:'dmg',    min:28, max:44, fire:true},
  healra:   {name:'ヒーラ',     mp:6,  t:'heal',   min:70, max:90, field:true},
  thunder:  {name:'サンダー',   mp:8,  t:'dmgall', min:32, max:48},
  megafire: {name:'メガファイア',mp:10, t:'dmg',    min:60, max:90, fire:true},
};
const LEARN = {2:'fire', 3:'heal', 5:'sleep', 6:'ret', 7:'fira', 9:'healra', 11:'thunder', 13:'megafire'};

// ---------------- アイテム・装備 ----------------
const ITEMS = {
  herb:     {name:'やくそう',     type:'tool', price:8,   t:'heal', min:30, max:40},
  antidote: {name:'どくけしそう', type:'tool', price:12,  t:'cure'},
  mwater:   {name:'まほうのみず', type:'tool', price:90,  t:'mp', amt:30},
  wing:     {name:'かえりのつばさ',type:'tool', price:60,  t:'return'},
  seedstr:  {name:'ちからのたね', type:'tool', price:0,   t:'seed', stat:'str', amt:3},
  seeddef:  {name:'まもりのたね', type:'tool', price:0,   t:'seed', stat:'def', amt:4},
  seedagi:  {name:'すばやさのたね',type:'tool', price:0,   t:'seed', stat:'agi', amt:5},
  w_stick:  {name:'ひのきのぼう', type:'weapon', price:10,   pow:2},
  w_copper: {name:'どうのつるぎ', type:'weapon', price:100,  pow:7},
  w_steel:  {name:'はがねのつるぎ',type:'weapon', price:450,  pow:15},
  w_flame:  {name:'ほのおのけん', type:'weapon', price:1500, pow:24},
  w_hero:   {name:'ゆうしゃのつるぎ',type:'weapon', price:0,  pow:35},
  a_cloth:  {name:'ぬののふく',   type:'armor', price:15,   pow:2},
  a_leather:{name:'かわのよろい', type:'armor', price:90,   pow:6},
  a_chain:  {name:'くさりかたびら',type:'armor', price:400,  pow:12},
  a_steel:  {name:'はがねのよろい',type:'armor', price:1200, pow:20},
  a_light:  {name:'ひかりのよろい',type:'armor', price:0,    pow:30},
  s_leather:{name:'かわのたて',   type:'shield', price:60,  pow:3},
  s_iron:   {name:'てつのたて',   type:'shield', price:350, pow:8},
};

const SHOPS = {
  village: ['w_stick','w_copper','a_cloth','a_leather','s_leather','herb','antidote'],
  port:    ['w_steel','a_chain','s_iron','herb','mwater','wing'],
  yukino:  ['w_flame','a_steel','herb','mwater','wing'],
};

// ---------------- モンスター ----------------
// acts: {w:weight, t:'atk'|'strong'|'spell'|'breath'|'sleep'|'poison'|'double'}
const MONSTERS = {
  slime:    {name:'スライム',       emoji:'👾', hp:8,  atk:10, def:3,  agi:3,  exp:3,  gold:5},
  rat:      {name:'おおねずみ',     emoji:'🐀', hp:12, atk:12, def:4,  agi:5,  exp:5,  gold:7},
  bat:      {name:'おおこうもり',   emoji:'🦇', hp:10, atk:11, def:2,  agi:8,  exp:4,  gold:6},
  goblin:   {name:'ゴブリン',       emoji:'👺', hp:18, atk:15, def:6,  agi:6,  exp:9,  gold:13},
  skeleton: {name:'がいこつへい',   emoji:'💀', hp:26, atk:19, def:8,  agi:7,  exp:14, gold:19},
  worm:     {name:'マッドワーム',   emoji:'🪱', hp:30, atk:18, def:10, agi:4,  exp:15, gold:17},
  gaiaworm: {name:'ガイアワーム',   emoji:'🐛', hp:110, atk:30, def:12, agi:6, exp:80, gold:150, boss:true,
             acts:[{w:65,t:'atk'},{w:35,t:'strong',mul:1.4,msg:'おおきな あごで かみついた！'}]},
  orc:      {name:'オーク',         emoji:'🐗', hp:40, atk:26, def:12, agi:8,  exp:20, gold:30},
  mage:     {name:'まどうし',       emoji:'🧙', hp:28, atk:18, def:8,  agi:10, exp:22, gold:35,
             acts:[{w:55,t:'atk'},{w:45,t:'spell',name:'ファイア',min:10,max:16}]},
  nightbat: {name:'ナイトバット',   emoji:'🦇', hp:24, atk:22, def:6,  agi:14, exp:15, gold:20},
  bee:      {name:'どくバチ',       emoji:'🐝', hp:16, atk:17, def:4,  agi:12, exp:9,  gold:10,
             acts:[{w:70,t:'atk'},{w:30,t:'poison',name:'どくばり',min:6,max:10}]},
  madflower:{name:'マッドフラワー', emoji:'🌺', hp:35, atk:24, def:12, agi:8,  exp:28, gold:38, fireWeak:true,
             acts:[{w:60,t:'atk'},{w:40,t:'sleep',name:'ねむりのこな'}]},
  darkelf:  {name:'ダークエルフ',   emoji:'🧝', hp:45, atk:30, def:14, agi:16, exp:35, gold:50,
             acts:[{w:60,t:'atk'},{w:40,t:'spell',name:'ファイラ',min:20,max:30}]},
  trent:    {name:'トレント',       emoji:'🌳', hp:55, atk:32, def:18, agi:6,  exp:40, gold:45, fireWeak:true},
  grantree: {name:'もりのぬし グランツリー', emoji:'🌲', hp:260, atk:48, def:20, agi:8, exp:220, gold:300, boss:true, fireWeak:true,
             acts:[{w:50,t:'atk'},{w:25,t:'sleep',name:'ねむりのこな'},{w:25,t:'strong',mul:1.4,msg:'ふとい えだを ふりおろした！'}]},
  wolf:     {name:'スノーウルフ',   emoji:'🐺', hp:50, atk:36, def:16, agi:20, exp:45, gold:55},
  ghost:    {name:'アイスゴースト', emoji:'👻', hp:44, atk:32, def:14, agi:18, exp:42, gold:50,
             acts:[{w:55,t:'atk'},{w:45,t:'spell',name:'アイスボルト',min:18,max:26}]},
  fgolem:   {name:'フロストゴーレム',emoji:'🗿', hp:80, atk:42, def:28, agi:6,  exp:70, gold:80},
  glacies:  {name:'ひょうてい グラシエス', emoji:'⛄', hp:380, atk:60, def:26, agi:14, exp:500, gold:600, boss:true,
             acts:[{w:45,t:'atk'},{w:35,t:'breath',name:'こおりのいき',min:25,max:35},{w:20,t:'double'}]},
  demon:    {name:'デーモン',       emoji:'😈', hp:70, atk:48, def:24, agi:18, exp:90,  gold:110,
             acts:[{w:60,t:'atk'},{w:40,t:'spell',name:'ファイラ',min:28,max:40}]},
  dknight:  {name:'ダークナイト',   emoji:'🤺', hp:90, atk:54, def:30, agi:20, exp:110, gold:130,
             acts:[{w:70,t:'atk'},{w:30,t:'strong',mul:1.4,msg:'ざんこくな いちげきを はなった！'}]},
  dragon:   {name:'ドラゴン',       emoji:'🐉', hp:120, atk:58, def:28, agi:16, exp:150, gold:170,
             acts:[{w:50,t:'atk'},{w:50,t:'breath',name:'かえんのいき',min:30,max:45}]},
  zarba:    {name:'まおう ザルバ',  emoji:'👿', hp:300, atk:64, def:30, agi:20, exp:0, gold:0, boss:true, next:'zarba2',
             acts:[{w:45,t:'atk'},{w:35,t:'spell',name:'ダークボール',min:30,max:42},{w:20,t:'strong',mul:1.3,msg:'やみの ちからを たたきつけた！'}]},
  zarba2:   {name:'しんのまおう ザルバ', emoji:'🐲', hp:420, atk:84, def:32, agi:24, exp:1200, gold:0, boss:true,
             acts:[{w:35,t:'atk'},{w:35,t:'breath',name:'やみのほのお',min:38,max:52},{w:30,t:'double'}]},
};

// ---------------- エンカウントテーブル ----------------
const ENC_TABLES = {
  southField: [['slime'],['slime','slime'],['rat'],['bat'],['goblin'],['slime','bat']],
  cave:       [['skeleton'],['worm'],['goblin','goblin'],['skeleton','bat'],['worm','rat']],
  midField:   [['orc'],['mage'],['nightbat'],['orc','mage'],['bee','bee']],
  forestF:    [['bee'],['madflower'],['orc'],['bee','madflower']],
  temple:     [['madflower'],['darkelf'],['trent'],['darkelf','bee'],['trent','madflower']],
  snowField:  [['wolf'],['ghost'],['wolf','ghost']],
  tower:      [['ghost'],['wolf','wolf'],['fgolem'],['ghost','fgolem'],['wolf','ghost']],
  castle:     [['demon'],['dknight'],['dragon'],['demon','demon'],['dknight','demon']],
};

// ---------------- マップ生成ヘルパー ----------------
function gridBlank(w,h,ch){ return Array.from({length:h},()=>ch.repeat(w)); }
function carve(g,x1,y1,x2,y2,ch='-'){
  for(let y=y1;y<=y2;y++){
    const r=g[y].split('');
    for(let x=x1;x<=x2;x++) r[x]=ch;
    g[y]=r.join('');
  }
}

// ---------------- ワールドマップ (44 x 36) ----------------
const WORLD_TILES = [
"~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
"~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
"~~SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS~~",
"~~SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS~~",
"~~SSSSmmSSSSSSSSSSSSSSSSSSSSSSSSSStSSSSSSS~~",
"~~SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS~~",
"~~SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS~~",
"~~SSSSSSSSSSSSSSSSSSSSSSSSSS3SSSSSSSSSSSSS~~",
"~~SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS~~",
"~~mmmmmmmmmmmmmmmmmmmmmmmmmmmmSmmmmmmmmmmm~~",
"~~........................................~~",
"~~FFFFFFFFFFFF............................~~",
"~~FFFFfFFFFFFF...~~~~~~~~~~~..............~~",
"~~FFFFFFFFFFFF...~~~.....~~~..............~~",
"~~FFFFFFFFFFFF...~~~..C..~~~..............~~",
"~~...............~~~.....~~~..............~~",
"~~....2..........~~~.....~~~..............~~",
"~~...............~~~~~=~~~~~..............~~",
"~~...............~~~~~=~~~~~..............~~",
"~~...............~~~~~=~~~~~..............~~",
"~~...........~........g...................~~",
"~~...........~............................~~",
"~~...........~.................mmmmmmmmmmm~~",
"~~...........~.................mmmmmmmmmmm~~",
"~~...........=.................mmmmmmmmmmm~~",
"~~...........~.....................cmmmmmm~~",
"~~...........~.................mmmmmmmmmmm~~",
"~~...........~.................mmmmmmmmmmm~~",
"~~...........~......1..........mmmmmmmmmmm~~",
"~~...........~,,,,,,,,,,,,,,,,,,,,,,,,,,,,~~",
"~~...........~,,,,,,,,,,,,,,,,,,,,,,,,,,,,~~",
"~~...........~............................~~",
"~~...........~............................~~",
"~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
"~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
"~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
];

// ---------------- 町マップ ----------------
const VILLAGE_TILES = [
"TTTTTTTTTTTTTTTTTTTTTT",
"T....................T",
"T.rrrr..bbbb..rrrr...T",
"T.WnnW..WnnW..WnnW...T",
"T.WWDW..WWDW..WWDW...T",
"T....................T",
"T....................T",
"T.......~~~..........T",
"T.......~~~..........T",
"T....................T",
"T....................T",
"T....................T",
"T....................T",
"TTTTTTTTTT>>TTTTTTTTTT",
];

const PORT_TILES = [
"TTTTTTTTTTTTTTTTTTTTTTTT",
"T......................T",
"T.rrrr...bbbb...rrrr...T",
"T.WnnW...WnnW...WnnW...T",
"T.WWDW...WWDW...WWDW...T",
"T......................T",
"T......................T",
"T......................T",
"T......................T",
"T......................T",
"T......................T",
"T.~~~~~~~~..~~~~~~~~~~.T",
"T.~~~~~~~~..~~~~~~~~~~.T",
"TTTTTTTTTTT>TTTTTTTTTTTT",
];

const YUKINO_TILES = [
"TTTTTTTTTTTTTTTTTT",
"TSSSSSSSSSSSSSSSST",
"TSbbbbSSSSrrrrSSST",
"TSWnnWSSSSWnnWSSST",
"TSWWDWSSSSWWDWSSST",
"TSSSSSSSSSSSSSSSST",
"TSSSSSSSSSSSSSSSST",
"TSSSSSSSSSSSSSSSST",
"TSSSSSSSSSSSSSSSST",
"TSSSSSSSSSSSSSSSST",
"TSSSSSSSSSSSSSSSST",
"TTTTTTTT>>TTTTTTTT",
];

// ---------------- ダンジョン（自動彫刻） ----------------
function buildCave(){
  const g = gridBlank(26,20,'#');
  carve(g,10,14,16,18);      // 入口の間
  carve(g,13,11,13,14);      // 通路
  carve(g,4,6,21,11);        // 大広間
  carve(g,4,3,4,6);          // 西通路
  carve(g,2,1,8,3);          // ボスの間
  carve(g,21,6,24,6);        // 東通路
  carve(g,22,2,24,5);        // 宝物庫
  carve(g,23,5,23,6);
  carve(g,6,12,6,13);        // 袋小路
  carve(g,13,18,13,18,'>');  // 出口
  return g;
}
function buildTemple(){
  const g = gridBlank(24,18,'#');
  carve(g,9,13,14,16);       // 入口の間
  carve(g,11,9,11,13);       // 通路
  carve(g,5,5,18,9);         // 大広間
  carve(g,2,2,7,4);          // 西の間
  carve(g,5,4,5,5);
  carve(g,16,2,21,4);        // 東の間
  carve(g,18,4,18,5);
  carve(g,2,7,4,8);          // 西の袋小路
  carve(g,10,1,13,3);        // ボスの間
  carve(g,11,3,11,5);
  carve(g,11,16,11,16,'>');
  return g;
}
function buildTower(){
  const g = gridBlank(24,18,'#');
  carve(g,9,13,14,16);       // 入口の間
  carve(g,11,12,11,13);
  carve(g,3,9,20,12);        // 下広間
  carve(g,19,5,19,9);        // 東階段通路
  carve(g,4,5,4,9);          // 西通路
  carve(g,4,3,20,5);         // 上広間
  carve(g,9,1,14,3);         // ボスの間
  carve(g,11,16,11,16,'>');
  return g;
}
function buildCastle(){
  const g = gridBlank(26,22,'#');
  carve(g,11,18,15,21);      // 入口の間
  carve(g,5,12,21,17);       // 大広間
  carve(g,8,14,8,14,'#');    // 柱
  carve(g,18,14,18,14,'#');  // 柱
  carve(g,2,7,7,10);         // 西の間
  carve(g,5,10,5,12);
  carve(g,18,7,23,10);       // 東の間
  carve(g,20,10,20,12);
  carve(g,13,4,13,12);       // 玉座への通路
  carve(g,9,1,17,3);         // 玉座の間
  carve(g,13,21,13,21,'>');
  return g;
}

// ---------------- マップ定義 ----------------
const MAPS = {
  world: {
    name:'ひかりの大陸', tiles:WORLD_TILES, bgm:'field', world:true, pad:'~',
    npcs:[], objects:[],
  },
  village: {
    name:'ナナシ村', tiles:VILLAGE_TILES, bgm:'town', town:true, pad:'T',
    entry:{x:10,y:12}, exitTo:{x:20,y:29},
    npcs:[
      {x:4, y:5, emoji:'👩', inn:6},
      {x:10,y:5, emoji:'👨', shop:'village'},
      {x:16,y:5, emoji:'👴', elder:true},
      {x:6, y:8, emoji:'👵', msg:['メニュー(Xキー)から いつでも セーブできるよ。','こまめに セーブするんだよ。']},
      {x:13,y:7, emoji:'🧒', msg:['くさむらは モンスターが でやすいんだって！','よわってたら にげるのも ゆうきだよ！'], wander:true},
      {x:17,y:10,emoji:'👨', msg:['ひがしの 風の洞窟には おおきなムシが すみついて','大地のクリスタルを まもっているらしい…'], wander:true},
      {x:4, y:10,emoji:'👩', msg:['にしの はしを わたって きたへ いくと','みなとまち ポルトに つくよ。'], wander:true},
    ],
    objects:[],
  },
  port: {
    name:'みなとまち ポルト', tiles:PORT_TILES, bgm:'town', town:true, pad:'T',
    entry:{x:11,y:12}, exitTo:{x:6,y:17},
    npcs:[
      {x:4, y:5, emoji:'👩', inn:20},
      {x:11,y:5, emoji:'👨', shop:'port'},
      {x:18,y:5, emoji:'💂', msg:['みずうみの しまに そびえる まおうじょう…','もんは 3つの クリスタルが ないと ひらかないと いう。']},
      {x:6, y:8, emoji:'👴', msg:['きたの もりの しんでんには 森のクリスタルが ねむっている。','もりのぬしは ほのおの じゅもんに よわいらしいぞ。'], wander:true},
      {x:14,y:8, emoji:'🧒', msg:['ゆきぐにの むら ユキノは きたの とうげを','こえた ずーっと さきに あるんだって。'], wander:true},
      {x:20,y:9, emoji:'👵', msg:['ゆきやまの とうの まものは こおりのいきを はく。','HPは つねに まんたんに しておくのじゃ。'], wander:true},
    ],
    objects:[],
  },
  yukino: {
    name:'ゆきのむら ユキノ', tiles:YUKINO_TILES, bgm:'town', town:true, pad:'T',
    entry:{x:8,y:10}, exitTo:{x:28,y:8},
    npcs:[
      {x:4, y:5, emoji:'👵', inn:40},
      {x:12,y:5, emoji:'👨', shop:'yukino'},
      {x:6, y:8, emoji:'👴', msg:['ひがしの ふるい とうに 氷のクリスタルが ある。','とうのぬし ひょうてい グラシエスは てごわいぞ…'], wander:true},
      {x:9, y:7, emoji:'🧒', msg:['ほのおのけん かっこいい！ むらの じまんなんだ！'], wander:true},
      {x:13,y:9, emoji:'👩', msg:['クリスタルを 3つ あつめたら みずうみの もんへ…','どうか せかいを すくってください…！'], wander:true},
    ],
    objects:[],
  },
  cave: {
    name:'風の洞窟', tiles:buildCave(), bgm:'dungeon', dungeon:true, pad:'#',
    entry:{x:13,y:17}, exitTo:{x:34,y:25}, enc:{table:'cave', rate:13},
    npcs:[],
    objects:[
      {id:'cv_g', type:'chest', x:23, y:3,  gold:120},
      {id:'cv_h', type:'chest', x:5,  y:7,  item:'herb'},
      {id:'cv_s', type:'chest', x:6,  y:13, item:'seedstr'},
      {id:'cv_b', type:'boss',  x:5,  y:2,  monster:'gaiaworm', flag:'c1', crystal:'大地のクリスタル'},
    ],
  },
  temple: {
    name:'森の神殿', tiles:buildTemple(), bgm:'dungeon', dungeon:true, pad:'#',
    entry:{x:11,y:15}, exitTo:{x:6,y:13}, enc:{table:'temple', rate:13},
    npcs:[],
    objects:[
      {id:'tp_g', type:'chest', x:3,  y:3, gold:300},
      {id:'tp_m', type:'chest', x:20, y:3, item:'mwater'},
      {id:'tp_d', type:'chest', x:2,  y:8, item:'seeddef'},
      {id:'tp_b', type:'boss',  x:11, y:2, monster:'grantree', flag:'c2', crystal:'森のクリスタル'},
    ],
  },
  tower: {
    name:'こおりの古塔', tiles:buildTower(), bgm:'dungeon', dungeon:true, pad:'#',
    entry:{x:11,y:15}, exitTo:{x:34,y:5}, enc:{table:'tower', rate:13},
    npcs:[],
    objects:[
      {id:'tw_g', type:'chest', x:3,  y:12, gold:800},
      {id:'tw_m', type:'chest', x:5,  y:4,  item:'mwater'},
      {id:'tw_a', type:'chest', x:20, y:3,  item:'seedagi'},
      {id:'tw_b', type:'boss',  x:11, y:2,  monster:'glacies', flag:'c3', crystal:'氷のクリスタル'},
    ],
  },
  castle: {
    name:'まおうじょう', tiles:buildCastle(), bgm:'dungeon', dungeon:true, pad:'#',
    entry:{x:13,y:20}, exitTo:{x:22,y:15}, enc:{table:'castle', rate:11},
    npcs:[],
    objects:[
      {id:'cs_w', type:'chest', x:3,  y:8, item:'w_hero'},
      {id:'cs_a', type:'chest', x:22, y:8, item:'a_light'},
      {id:'cs_g', type:'chest', x:22, y:9, gold:600},
      {id:'cs_b', type:'boss',  x:13, y:2, monster:'zarba', flag:'clear', final:true},
    ],
  },
};

// ワールドの入口タイル → マップ
const ENTRANCES = {
  '1':'village', '2':'port', '3':'yukino',
  'c':'cave', 'f':'temple', 't':'tower', 'C':'castle',
};

// タイル歩行可否（共通）。'g' はゲート（特別処理）
const WALKABLE = new Set(['.', ',', 'F', 'S', 's', '=', '-', '>', '1','2','3','c','f','t','C']);
