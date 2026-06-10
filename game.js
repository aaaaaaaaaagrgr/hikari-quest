// ============================================================
// game.js — エンジン本体（フィールド・UI・メニュー・イベント）
// ============================================================
'use strict';

const TS = 32, VW = 22, VH = 14, W = VW*TS, H = VH*TS;
const SAVE_KEY = 'hikari_quest_save_v1';

let cv, ctx;
let scene = 'title';          // title | story | field | battle | ending
let G = null;                 // プレイヤー状態
let curMap = 'world';
let hero = {x:0,y:0,px:0,py:0,tx:0,ty:0,dir:'down',moving:false};
let npcRT = [];
let keysDown = {};
let keyWaiters = [];
let frame = 0;
let msgState = null;          // {lines, shown, total}
let menuStack = [];
let eventLock = false;
let encGrace = 0;
let gateCd = 0;
let mapBanner = 0;
let fadeT = 0;
let toast = null;
let playStart = Date.now();
let endResolver = null;

// ---------------- ユーティリティ ----------------
function ri(a,b){ return a + Math.floor(Math.random()*(b-a+1)); }
function pick(arr){ return arr[Math.floor(Math.random()*arr.length)]; }
function pickWeighted(acts){
  const total = acts.reduce((s,a)=>s+a.w,0);
  let r = Math.random()*total;
  for(const a of acts){ r -= a.w; if(r<0) return a; }
  return acts[0];
}
function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }
function fmtTime(ms){
  const s = Math.floor(ms/1000);
  const h = Math.floor(s/3600), m = Math.floor(s%3600/60), ss = s%60;
  return `${h}:${String(m).padStart(2,'0')}:${String(ss).padStart(2,'0')}`;
}

// ---------------- 派生ステータス ----------------
function maxHp(){ return LEVELS[G.lv].hp; }
function maxMp(){ return LEVELS[G.lv].mp; }
function heroStr(){ return LEVELS[G.lv].str + (G.strB||0); }
function heroAgi(){ return LEVELS[G.lv].agi + (G.agiB||0); }
function heroAtk(){ return heroStr() + (G.weapon ? ITEMS[G.weapon].pow : 0); }
function heroDef(){
  return Math.floor(heroAgi()/2) + (G.defB||0)
    + (G.armor ? ITEMS[G.armor].pow : 0)
    + (G.shield ? ITEMS[G.shield].pow : 0);
}
function crystals(){ return ['c1','c2','c3'].filter(f=>G.flags[f]).length; }

// ---------------- インベントリ ----------------
function addItem(id, n=1){
  const e = G.inv.find(i=>i.id===id);
  if(e) e.n += n; else G.inv.push({id, n});
}
function removeItem(id, n=1){
  const i = G.inv.findIndex(e=>e.id===id);
  if(i<0) return;
  G.inv[i].n -= n;
  if(G.inv[i].n<=0) G.inv.splice(i,1);
}

// ---------------- 入力 ----------------
const KEYMAP = {
  ArrowUp:'up', ArrowDown:'down', ArrowLeft:'left', ArrowRight:'right',
  w:'up', s:'down', a:'left', d:'right', W:'up', S:'down', A:'left', D:'right',
  z:'ok', Z:'ok', Enter:'ok', ' ':'ok',
  x:'cancel', X:'cancel', Escape:'cancel', Backspace:'cancel',
};

function initInput(){
  window.addEventListener('keydown', e=>{
    ensureAudio();
    if(e.key==='m' || e.key==='M'){
      const on = toggleSound();
      toast = {text: on ? '♪ サウンド ON' : '♪ サウンド OFF', t:80};
      return;
    }
    if(e.key==='Shift'){ keysDown.shift = true; return; }
    const k = KEYMAP[e.key];
    if(!k) return;
    e.preventDefault();
    keysDown[k] = true;
    // 待機中のUIへ
    for(let i=0;i<keyWaiters.length;i++){
      if(keyWaiters[i].accept.includes(k)){
        const wtr = keyWaiters.splice(i,1)[0];
        wtr.res(k);
        return;
      }
    }
    // フィールドでの決定/メニュー
    if(scene==='field' && !eventLock && !msgState && menuStack.length===0 && !hero.moving){
      if(k==='ok') interact();
      else if(k==='cancel') openFieldMenu();
    }
  });
  window.addEventListener('keyup', e=>{
    if(e.key==='Shift'){ keysDown.shift = false; return; }
    const k = KEYMAP[e.key];
    if(k) keysDown[k] = false;
  });
}

function waitKey(accept=['ok','cancel','up','down','left','right']){
  return new Promise(res=>keyWaiters.push({accept, res}));
}

// ---------------- メッセージ ----------------
async function msg(...args){
  const flat = args.flat().filter(l=>l!==undefined && l!==null);
  for(let i=0;i<flat.length;i+=3){
    const lines = flat.slice(i, i+3);
    msgState = {lines, shown:0, total: lines.join('').length};
    for(;;){
      const k = await waitKey(['ok','cancel']);
      if(msgState.shown < msgState.total){ msgState.shown = msgState.total; }
      else { SFX.cursor(); break; }
    }
  }
  msgState = null;
}

// ---------------- メニュー ----------------
// items: [{label, right?}] か文字列配列。戻り値 index / -1(キャンセル)
async function choiceMenu(items, opts={}){
  const list = items.map(it=> typeof it==='string' ? {label:it} : it);
  const m = {
    items: list, cursor: 0, scroll: 0,
    x: opts.x!==undefined ? opts.x : 240,
    y: opts.y!==undefined ? opts.y : 96,
    w: opts.w || Math.max(...list.map(i=>(i.label.length+(i.right?i.right.length:0))*19+76), 140),
    view: opts.view || Math.min(list.length, 9),
    title: opts.title || null,
  };
  menuStack.push(m);
  try{
    for(;;){
      const k = await waitKey(['up','down','ok','cancel']);
      if(k==='up'){ m.cursor = (m.cursor + list.length - 1) % list.length; SFX.cursor(); }
      else if(k==='down'){ m.cursor = (m.cursor + 1) % list.length; SFX.cursor(); }
      else if(k==='ok'){ SFX.ok(); return m.cursor; }
      else if(k==='cancel'){
        if(opts.cancelable===false) continue;
        SFX.cancel(); return -1;
      }
      if(m.cursor < m.scroll) m.scroll = m.cursor;
      if(m.cursor >= m.scroll + m.view) m.scroll = m.cursor - m.view + 1;
    }
  } finally {
    menuStack.pop();
  }
}

async function yesno(question, opts={}){
  if(question) await msgPrompt(question);
  const i = await choiceMenu(['はい','いいえ'], {x:opts.x||500, y:opts.y||170, w:130, ...opts});
  msgState = null;
  return i===0;
}
// 選択肢を出す間メッセージを表示したままにする
async function msgPrompt(...args){
  const flat = args.flat();
  msgState = {lines:flat, shown:flat.join('').length, total:flat.join('').length};
}

// ---------------- マップアクセス ----------------
function getTile(mapId, x, y){
  const m = MAPS[mapId];
  if(y<0 || y>=m.tiles.length) return m.pad || '~';
  const row = m.tiles[y];
  if(x<0 || x>=row.length) return m.pad || '~';
  return row[x];
}
function npcAt(x, y){
  return npcRT.find(n=>n.x===x && n.y===y);
}
function objAt(mapId, x, y){
  const m = MAPS[mapId];
  return (m.objects||[]).find(o=>{
    if(o.x!==x || o.y!==y) return false;
    if(o.type==='chest') return !G.chests[o.id];
    if(o.type==='boss') return !G.flags[o.flag];
    return false;
  });
}
function ahead(x, y, dir){
  if(dir==='up') return [x, y-1];
  if(dir==='down') return [x, y+1];
  if(dir==='left') return [x-1, y];
  return [x+1, y];
}

function passable(x, y){
  const t = getTile(curMap, x, y);
  if(t==='g'){
    if(G.flags.gate) { /* 開門済み */ }
    else {
      if(gateCd===0 && !eventLock) gateEvent();
      return false;
    }
  } else if(!WALKABLE.has(t)) return false;
  if(npcAt(x,y)) return false;
  if(objAt(curMap,x,y)) return false;
  return true;
}

// ---------------- マップ遷移 ----------------
function enterMap(id, x, y){
  curMap = id;
  const m = MAPS[id];
  hero.x = x; hero.y = y;
  hero.px = x*TS; hero.py = y*TS;
  hero.moving = false;
  G.map = id; G.x = x; G.y = y;
  npcRT = (m.npcs||[]).map(n=>({...n, hx:n.x, hy:n.y, t:ri(60,180)}));
  if(m.town) G.lastTown = id;
  playBgm(m.bgm);
  mapBanner = 110;
  encGrace = 5;
}

// ---------------- フィールド更新 ----------------
function canMoveNow(){
  return scene==='field' && !msgState && menuStack.length===0 && !eventLock;
}

function updateField(){
  if(gateCd>0) gateCd--;
  if(hero.moving){
    const sp = keysDown.shift ? 8 : 4;
    const txp = hero.tx*TS, typ = hero.ty*TS;
    hero.px += Math.sign(txp-hero.px) * Math.min(sp, Math.abs(txp-hero.px));
    hero.py += Math.sign(typ-hero.py) * Math.min(sp, Math.abs(typ-hero.py));
    if(hero.px===txp && hero.py===typ){
      hero.moving = false;
      hero.x = hero.tx; hero.y = hero.ty;
      G.x = hero.x; G.y = hero.y;
      onStep();
    }
  } else if(canMoveNow()){
    let d = null;
    if(keysDown.up) d='up';
    else if(keysDown.down) d='down';
    else if(keysDown.left) d='left';
    else if(keysDown.right) d='right';
    if(d){
      hero.dir = d;
      const [nx,ny] = ahead(hero.x, hero.y, d);
      if(passable(nx,ny)){ hero.moving = true; hero.tx = nx; hero.ty = ny; }
    }
  }
  // NPC徘徊
  if(canMoveNow()){
    for(const n of npcRT){
      if(!n.wander) continue;
      if(--n.t > 0) continue;
      n.t = ri(60, 200);
      const d = pick(['up','down','left','right']);
      const [nx,ny] = ahead(n.x, n.y, d);
      if(Math.abs(nx-n.hx)>2 || Math.abs(ny-n.hy)>2) continue;
      const t = getTile(curMap, nx, ny);
      if(t!=='.' && t!=='S') continue;
      if(nx===hero.x && ny===hero.y) continue;
      if(npcAt(nx,ny)) continue;
      n.x = nx; n.y = ny;
    }
  }
}

function onStep(){
  const t = getTile(curMap, hero.x, hero.y);
  const m = MAPS[curMap];
  if(t==='>'){ // ダンジョン・町から出る
    enterMap('world', m.exitTo.x, m.exitTo.y);
    return;
  }
  if(m.world && ENTRANCES[t]){
    const id = ENTRANCES[t];
    enterMap(id, MAPS[id].entry.x, MAPS[id].entry.y);
    return;
  }
  rollEncounter(t);
}

function rollEncounter(t){
  if(eventLock) return;
  if(encGrace>0){ encGrace--; return; }
  let table = null, rate = 0;
  const m = MAPS[curMap];
  if(m.world){
    if(t==='F'){ table='forestF'; rate=11; }
    else if(t==='S'){ table='snowField'; rate=14; }
    else if(t===','){ table='southField'; rate=11; }
    else if(t==='.'){ table = hero.y>=22 ? 'southField' : 'midField'; rate=15; }
  } else if(m.enc && t==='-'){
    table = m.enc.table; rate = m.enc.rate;
  }
  if(!table) return;
  if(Math.random()*rate < 1) doEncounter(table);
}

async function doEncounter(table){
  eventLock = true;
  const group = pick(ENC_TABLES[table]);
  const r = await runBattle(group, {});
  encGrace = 7;
  if(r==='dead') await handleDeath();
  eventLock = false;
}

// ---------------- しらべる / 会話 ----------------
async function interact(){
  const [fx,fy] = ahead(hero.x, hero.y, hero.dir);
  const npc = npcAt(fx,fy);
  if(npc) return npcTalk(npc);
  const obj = objAt(curMap, fx, fy);
  if(obj) return objInteract(obj);
}

async function npcTalk(npc){
  eventLock = true;
  try{
    if(npc.inn !== undefined) await innFlow(npc);
    else if(npc.shop) await shopFlow(npc.shop);
    else if(npc.elder) await elderFlow();
    else if(npc.msg) await msg(npc.msg);
  } finally { eventLock = false; }
}

async function innFlow(npc){
  const ok = await yesno([`「やどに とまるかい？ ひとばん ${npc.inn}ゴールドだよ。」`]);
  if(!ok){ await msg('「また おいでね。」'); return; }
  if(G.gold < npc.inn){ await msg('「おや、ゴールドが たりないようだね…」'); return; }
  G.gold -= npc.inn;
  fadeT = 80;
  SFX.inn();
  await sleep(1400);
  G.hp = maxHp(); G.mp = maxMp();
  await msg('「おはよう！ よく ねむれたかい？」','HPとMPが かんぜんに かいふくした！');
}

async function elderFlow(){
  if(!G.flags.q0){
    await msg(`「おお ${G.name}！ まちわびたぞ。」`,
      '「ふっかつした まおうザルバが せかいを やみで おおいつつある…」');
    await msg('「でんせつに いわく 3つのクリスタルを あつめし もののみが」',
      '「みずうみに そびえる まおうじょうの けっかいを やぶれる という。」');
    await msg('「まずは ひがしの 風の洞窟じゃ。」',
      '「そこに 大地のクリスタルが ねむっておる。」');
    SFX.gold();
    G.gold += 120; addItem('herb', 2);
    await msg('たびのしたくにと 120ゴールドと やくそう2つを さずかった！',
      '「みせで ぶきと よろいを ととのえるのじゃぞ！」');
    G.flags.q0 = 1;
  } else if(crystals()>=3){
    await msg('「おお… 3つの クリスタルが そろったか！」',
      '「みずうみの もんへ ゆけ！」',
      '「せかいの うんめいは おぬしに たくされた！」');
  } else {
    await msg(`「クリスタルは あと ${3-crystals()}つじゃ。」`,
      '「ひがしの 風の洞窟、 きたの 森の神殿、」',
      '「ゆきはらの こおりの古塔… たのんだぞ。」');
  }
}

async function objInteract(obj){
  eventLock = true;
  try{
    if(obj.type==='chest'){
      SFX.chest();
      G.chests[obj.id] = 1;
      if(obj.gold){
        G.gold += obj.gold;
        await msg(`たからばこを あけた！`, `${obj.gold}ゴールドを てにいれた！`);
      } else {
        addItem(obj.item);
        await msg(`たからばこを あけた！`, `${ITEMS[obj.item].name}を てにいれた！`);
      }
    } else if(obj.type==='boss'){
      const mon = MONSTERS[obj.monster];
      await msg(`${mon.name}が ゆくてを ふさいでいる！`);
      const go = await yesno(['たたかいますか？']);
      if(!go) return;
      const r = await runBattle([obj.monster], {boss:true});
      if(r==='dead'){ await handleDeath(); return; }
      if(r!=='win') return;
      G.flags[obj.flag] = 1;
      if(obj.crystal){
        SFX.crystal();
        const c = crystals();
        await msg(`✨ ${obj.crystal}を てにいれた！ ✨`,
          c>=3 ? '3つの クリスタルが そろった！ みずうみの もんへ いそげ！'
               : `あつめた クリスタル: ${c} / 3`);
      }
      if(obj.final) await endingSeq();
    }
  } finally { eventLock = false; }
}

async function gateEvent(){
  eventLock = true; gateCd = 45;
  try{
    if(crystals()>=3){
      SFX.crystal();
      await msg('かかげた 3つの クリスタルが まばゆく かがやきだした！');
      SFX.gate();
      G.flags.gate = 1;
      await msg('まじゅつの もんが ゆっくりと ひらいていく……！');
    } else {
      await msg('もんは まじゅつで かたく とざされている。',
        `ひらくには クリスタルが 3つ ひつようだ。（いま ${crystals()}こ）`);
    }
  } finally { eventLock = false; }
}

// ---------------- 店 ----------------
async function shopFlow(shopId){
  const stock = SHOPS[shopId];
  await msg('「いらっしゃい！ なにを おもとめだい？」');
  for(;;){
    const sel = await choiceMenu(['かう','うる','やめる'], {x:60, y:120, title:'おみせ'});
    if(sel===0){ await buyFlow(stock); }
    else if(sel===1){ await sellFlow(); }
    else break;
  }
  await msg('「まいど あり！ また きてくれよな！」');
}

function equipMark(id){
  const it = ITEMS[id];
  if(it.type==='weapon' && G.weapon===null) return '';
  return '';
}

async function buyFlow(stock){
  for(;;){
    const items = stock.map(id=>({label:ITEMS[id].name, right:`${ITEMS[id].price}G`}));
    const i = await choiceMenu(items, {x:60, y:120, title:`もちがね ${G.gold}G`});
    if(i<0) return;
    const id = stock[i];
    const it = ITEMS[id];
    if(G.gold < it.price){ await msg('「ゴールドが たりないみたいだぜ。」'); continue; }
    let info = [];
    if(it.type!=='tool'){
      const cur = it.type==='weapon' ? G.weapon : it.type==='armor' ? G.armor : G.shield;
      const diff = it.pow - (cur ? ITEMS[cur].pow : 0);
      info.push(`（${it.type==='weapon'?'こうげき力':'しゅび力'} ${diff>=0?'+':''}${diff}）`);
    }
    const ok = await yesno([`${it.name}を ${it.price}ゴールドで かいますか？`, ...info]);
    if(!ok) continue;
    G.gold -= it.price;
    SFX.gold();
    if(it.type==='tool'){
      addItem(id);
      await msg(`${it.name}を かった！`);
    } else {
      addItem(id);
      const eq = await yesno([`${it.name}を かった！ すぐに そうびしますか？`]);
      if(eq) await equipItem(id);
    }
  }
}

async function sellFlow(){
  for(;;){
    const sellable = G.inv.filter(e=>ITEMS[e.id].price>0);
    if(sellable.length===0){ await msg('「うれる ものは ないみたいだな。」'); return; }
    const items = sellable.map(e=>({label:`${ITEMS[e.id].name}${e.n>1?' x'+e.n:''}`, right:`${Math.floor(ITEMS[e.id].price/2)}G`}));
    const i = await choiceMenu(items, {x:60, y:120, title:'どれを うる？'});
    if(i<0) return;
    const id = sellable[i].id;
    const price = Math.floor(ITEMS[id].price/2);
    const ok = await yesno([`${ITEMS[id].name}を ${price}ゴールドで うりますか？`]);
    if(!ok) continue;
    removeItem(id);
    G.gold += price;
    SFX.gold();
    await msg(`${ITEMS[id].name}を うった！`);
  }
}

async function equipItem(id){
  const it = ITEMS[id];
  const slot = it.type==='weapon' ? 'weapon' : it.type==='armor' ? 'armor' : 'shield';
  const old = G[slot];
  G[slot] = id;
  removeItem(id);
  if(old) addItem(old);
  SFX.ok();
  await msg(`${it.name}を そうびした！`);
}

// ---------------- フィールドメニュー ----------------
async function openFieldMenu(){
  eventLock = true;
  try{
    SFX.ok();
    for(;;){
      const sel = await choiceMenu(['じゅもん','どうぐ','つよさ','セーブ'], {x:24, y:130, title:'メニュー', w:170});
      if(sel<0) break;
      if(sel===0){ if(await spellMenuField()) break; }
      else if(sel===1) await itemMenuField();
      else if(sel===2) await statsScreen();
      else if(sel===3) await doSave();
    }
  } finally { eventLock = false; }
}

async function spellMenuField(){
  for(;;){
    if(G.spells.length===0){ await msg('まだ じゅもんを おぼえていない。'); return false; }
    const items = G.spells.map(id=>({label:SPELLS[id].name, right:`MP${SPELLS[id].mp}`}));
    const i = await choiceMenu(items, {x:210, y:130, title:`MP ${G.mp}/${maxMp()}`});
    if(i<0) return false;
    const id = G.spells[i];
    const sp = SPELLS[id];
    if(!sp.field){ await msg('それは たたかいの なかでしか つかえない！'); continue; }
    if(G.mp < sp.mp){ await msg('MPが たりない！'); continue; }
    if(sp.t==='heal'){
      if(G.hp>=maxHp()){ await msg('HPは まんたんだ！'); continue; }
      G.mp -= sp.mp;
      const n = Math.min(ri(sp.min,sp.max), maxHp()-G.hp);
      G.hp += n;
      SFX.heal();
      await msg(`${G.name}は ${sp.name}を となえた！`, `HPが ${n} かいふくした！`);
    } else if(sp.t==='return'){
      const ok = await yesno([`${MAPS[G.lastTown].name}へ もどりますか？`]);
      if(!ok) continue;
      G.mp -= sp.mp;
      SFX.spell();
      await msg(`${G.name}は リターンを となえた！`);
      const dst = MAPS[G.lastTown].exitTo;
      enterMap('world', dst.x, dst.y);
      return true;
    }
  }
}

async function itemMenuField(){
  for(;;){
    if(G.inv.length===0){ await msg('なにも もっていない。'); return; }
    const items = G.inv.map(e=>({label:ITEMS[e.id].name + (e.n>1?` x${e.n}`:''), right: ITEMS[e.id].type!=='tool' ? 'そうび' : ''}));
    const i = await choiceMenu(items, {x:210, y:130, title:'どうぐ'});
    if(i<0) return;
    const id = G.inv[i].id;
    const it = ITEMS[id];
    if(it.type!=='tool'){ await equipItem(id); continue; }
    if(it.t==='heal'){
      if(G.hp>=maxHp()){ await msg('HPは まんたんだ！'); continue; }
      const n = Math.min(ri(it.min,it.max), maxHp()-G.hp);
      G.hp += n; removeItem(id);
      SFX.heal();
      await msg(`${it.name}を つかった！`, `HPが ${n} かいふくした！`);
    } else if(it.t==='mp'){
      if(G.mp>=maxMp()){ await msg('MPは まんたんだ！'); continue; }
      const n = Math.min(it.amt, maxMp()-G.mp);
      G.mp += n; removeItem(id);
      SFX.heal();
      await msg(`${it.name}を つかった！`, `MPが ${n} かいふくした！`);
    } else if(it.t==='cure'){
      await msg('いまは どくに かかっていない。');
    } else if(it.t==='seed'){
      removeItem(id);
      SFX.levelup();
      if(it.stat==='str'){ G.strB=(G.strB||0)+it.amt; await msg(`${it.name}を たべた！`, `ちからが ${it.amt} あがった！`); }
      else if(it.stat==='def'){ G.defB=(G.defB||0)+it.amt; await msg(`${it.name}を たべた！`, `しゅびりょくが ${it.amt} あがった！`); }
      else { G.agiB=(G.agiB||0)+it.amt; await msg(`${it.name}を たべた！`, `すばやさが ${it.amt} あがった！`); }
    } else if(it.t==='return'){
      const ok = await yesno([`${MAPS[G.lastTown].name}へ もどりますか？`]);
      if(!ok) continue;
      removeItem(id);
      SFX.spell();
      await msg(`${it.name}を つかった！`);
      const dst = MAPS[G.lastTown].exitTo;
      enterMap('world', dst.x, dst.y);
      return;
    }
  }
}

async function statsScreen(){
  menuStack.push({statsPanel:true});
  await waitKey(['ok','cancel']);
  SFX.cancel();
  menuStack.pop();
}

async function doSave(){
  const playMs = G.playMs + (Date.now()-playStart);
  G.playMs = playMs; playStart = Date.now();
  const data = {G, map:curMap, x:hero.x, y:hero.y};
  try{
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    SFX.heal();
    await msg('ぼうけんのしょに きろくした！');
  }catch(e){
    await msg('セーブに しっぱいした……');
  }
}

function loadGame(){
  const data = JSON.parse(localStorage.getItem(SAVE_KEY));
  G = data.G;
  playStart = Date.now();
  enterMap(data.map, data.x, data.y);
}

// ---------------- 経験値・レベルアップ ----------------
async function gainExpGold(exp, gold){
  G.exp += exp; G.gold += gold;
  await msg(`けいけんち ${exp}ポイントを かくとく！`, `${gold}ゴールドを てにいれた！`);
  while(G.lv < MAX_LV && G.exp >= LEVELS[G.lv+1].exp){
    const old = {hp:maxHp(), mp:maxMp(), str:heroStr(), agi:heroAgi()};
    G.lv++;
    G.hp += maxHp()-old.hp;
    G.mp += maxMp()-old.mp;
    SFX.levelup();
    await msg(`${G.name}は レベル${G.lv}に あがった！`,
      `さいだいHP+${maxHp()-old.hp}  さいだいMP+${maxMp()-old.mp}`,
      `ちから+${heroStr()-old.str}  すばやさ+${heroAgi()-old.agi}`);
    const spId = LEARN[G.lv];
    if(spId && !G.spells.includes(spId)){
      G.spells.push(spId);
      SFX.spell();
      await msg(`じゅもん『${SPELLS[spId].name}』を おぼえた！`);
    }
  }
}

// ---------------- 死亡 ----------------
async function handleDeath(){
  stopBgm();
  SFX.die();
  await msg(`${G.name}は ちからつきた……`, 'めのまえが まっくらに なった……');
  G.gold = Math.floor(G.gold/2);
  G.hp = maxHp(); G.mp = maxMp();
  enterMap('village', MAPS.village.entry.x, MAPS.village.entry.y);
  scene = 'field';
  await msg('「しっかりせい！ ゆうしゃさま！」',
    'ナナシ村まで はこばれたようだ。',
    'しょじきんが はんぶんに なってしまった……');
}

// ---------------- ニューゲーム・オープニング ----------------
async function newGame(){
  let name = '';
  try{ name = window.prompt('ゆうしゃの なまえを いれてください（6もじまで）','ユウ') || ''; }catch(e){}
  name = name.trim().slice(0,6) || 'ユウ';
  G = {
    name, lv:1, exp:0, hp:LEVELS[1].hp, mp:LEVELS[1].mp, gold:50,
    strB:0, defB:0, agiB:0,
    weapon:null, armor:null, shield:null,
    inv:[], spells:[],
    map:'village', x:10, y:12, flags:{}, chests:{},
    lastTown:'village', playMs:0,
  };
  playStart = Date.now();
  scene = 'story';
  stopBgm();
  await msg('とおい むかし──',
    'せかいを ほろぼさんとした まおうザルバは',
    '3にんの けんじゃの ちからで ふういんされた。');
  await msg('しかし ながい ときが ながれ ふういんは とけた…',
    'よみがえった まおうは みずうみに うかぶ しろに',
    'やみの ぐんぜいを あつめている──。');
  await msg(`ナナシ村の わかもの ${name}は`,
    'むらおさに よばれ たびだちの あさを むかえる。',
    '── ヒカリの伝説が いま はじまる ──');
  enterMap('village', MAPS.village.entry.x, MAPS.village.entry.y);
}

// ---------------- タイトル ----------------
async function titleScreen(){
  scene = 'title';
  playBgm('title');
  await waitKey(['ok']);
  SFX.ok();
  const has = !!localStorage.getItem(SAVE_KEY);
  const items = has ? ['つづきから','はじめから'] : ['はじめから'];
  const i = await choiceMenu(items, {x:W/2-95, y:300, w:190, cancelable:false});
  return (has && i===0) ? 'load' : 'new';
}

// ---------------- エンディング ----------------
async function endingSeq(){
  stopBgm();
  SFX.crystal();
  await msg('まおうザルバは ほろび','せかいを おおっていた やみは きえさった……！');
  scene = 'ending';
  playBgm('ending');
  await msg('クリスタルの ひかりが そらに のぼり','だいちに めぐみの あめが ふりそそぐ。');
  await msg(`ゆうしゃ ${G.name}の なは でんせつとなり`,'えいえんに かたりつがれる ことだろう。');
  const ms = G.playMs + (Date.now()-playStart);
  await msg(`クリアタイム： ${fmtTime(ms)}`,
    `とうたつレベル： ${G.lv}`,
    '── THE END ── あそんでくれて ありがとう！');
  await waitKey(['ok']);
  if(endResolver){ const r = endResolver; endResolver = null; r(); }
}

// ============================================================
// 描画
// ============================================================
function txt(s, x, y, size=18, color='#fff', align='left'){
  ctx.font = `${size}px "DotGothic16","MS Gothic",monospace`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
  ctx.textAlign = 'left';
}
function emoji(s, x, y, size=26){
  ctx.font = `${size}px "Segoe UI Emoji",serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}
function drawWin(x, y, w, h){
  ctx.fillStyle = 'rgba(6,8,18,0.9)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x+2, y+2, w-4, h-4, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x+7, y+7, w-14, h-14, 4); ctx.stroke();
}

const THEMES = {
  village:{wall:'#9a7b50', floor:'#caa46a'},
  port:   {wall:'#8a7b6a', floor:'#c8b48a'},
  yukino: {wall:'#7a8aa0', floor:'#c8d4e4'},
  cave:   {wall:'#3a2d24', floor:'#6b5640'},
  temple: {wall:'#1f3a28', floor:'#41684c'},
  tower:  {wall:'#26344c', floor:'#5b7a9c'},
  castle: {wall:'#241a2e', floor:'#473754'},
  world:  {wall:'#555',    floor:'#888'},
};

// 画像タイルで描けたら true。ダメなら drawTileProc へフォールバック
function drawTile(ch, sx, sy, x, y){
  if(assetsReady && drawTileImg(ch, sx, sy, x, y)) return;
  drawTileProc(ch, sx, sy, x, y);
}

function drawTileImg(ch, sx, sy, x, y){
  const dt = DUNGEON_TEX[curMap];
  switch(ch){
    case '.': return drawGround('grass', sx,sy,x,y, true);
    case ',': return drawGround('tallgrass', sx,sy,x,y, true);
    case 'F': return drawGround('forest', sx,sy,x,y, true);
    case '~': return drawGround('water', sx,sy,x,y, true);
    case 'm': return drawGround('mountain', sx,sy,x,y, true);
    case 'S': return drawGround('snow', sx,sy,x,y, true);
    case '=': return drawGround('bridge', sx,sy,x,y, false);
    case 'T': return drawGround(curMap==='yukino' ? 'snow' : 'forest', sx,sy,x,y, true);
    case 'W': return drawGround('wall_house', sx,sy,x,y, false);
    case 'n': return drawGround('wall_window', sx,sy,x,y, false);
    case 'r': return drawGround('roof_red', sx,sy,x,y, false);
    case 'b': return drawGround('roof_blue', sx,sy,x,y, false);
    case 'D': return drawGround('door', sx,sy,x,y, false);
    case '#': {
      if(!dt) return false;
      let name = dt.wall;
      if(curMap==='castle' && (x===12||x===14) && y>=4 && y<=11 && (y%2===0)) name='wall_torch';
      else if(curMap==='castle' && (x===11||x===15) && y<=4) name='wall_banner';
      return drawGround(name, sx,sy,x,y, false);
    }
    case '-': {
      if(!dt) return false;
      let name = dt.floor, flip = true;
      if(curMap==='castle'){
        if(x===13 && y>=1 && y<=12){ name='carpet'; flip=false; }
        else if(y<=3){ name='marble'; flip=false; }
      }
      return drawGround(name, sx,sy,x,y, flip);
    }
    case '>': return drawGround('stairs', sx,sy,x,y, false);
    case 'g': {
      if(!drawGround('bridge', sx,sy,x,y,false)) return false;
      if(!(G && G.flags.gate)) drawIconFit('gate', sx+16, sy+15, 34);
      return true;
    }
    case '1': case '2': case 'c': case 'f': case 'C':
      if(!drawGround('grass', sx,sy,x,y,false)) return false;
      drawIconFit(TILE_IMG[ch], sx+16, sy+15, 34);
      return true;
    case '3': case 't':
      if(!drawGround('snow', sx,sy,x,y,false)) return false;
      drawIconFit(TILE_IMG[ch], sx+16, sy+15, 34);
      return true;
  }
  return false;
}

function drawTileProc(ch, sx, sy, x, y){
  const th = THEMES[curMap] || THEMES.world;
  const v = (x*7 + y*13) % 5; // 決定的なバリエーション
  switch(ch){
    case '.': {
      ctx.fillStyle = '#3f9e3f'; ctx.fillRect(sx,sy,TS,TS);
      if(v===0){ ctx.fillStyle='#37913a'; ctx.fillRect(sx+8,sy+10,3,3); ctx.fillRect(sx+20,sy+22,3,3); }
      break;
    }
    case ',': {
      ctx.fillStyle = '#379337'; ctx.fillRect(sx,sy,TS,TS);
      ctx.strokeStyle = '#2a7d2e'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx+8,sy+24); ctx.lineTo(sx+8,sy+14);
      ctx.moveTo(sx+16,sy+26); ctx.lineTo(sx+16,sy+12);
      ctx.moveTo(sx+24,sy+24); ctx.lineTo(sx+24,sy+14);
      ctx.stroke();
      break;
    }
    case 'F': {
      ctx.fillStyle = '#2e7d32'; ctx.fillRect(sx,sy,TS,TS);
      ctx.fillStyle = '#6d4c33'; ctx.fillRect(sx+14,sy+22,5,7);
      ctx.fillStyle = '#1b5e20';
      ctx.beginPath(); ctx.moveTo(sx+16,sy+3); ctx.lineTo(sx+28,sy+23); ctx.lineTo(sx+4,sy+23); ctx.closePath(); ctx.fill();
      break;
    }
    case '~': {
      ctx.fillStyle = '#2b59c3'; ctx.fillRect(sx,sy,TS,TS);
      ctx.strokeStyle = 'rgba(160,200,255,0.5)'; ctx.lineWidth = 2;
      const ph = Math.floor(frame/24 + v) % 2;
      ctx.beginPath();
      ctx.moveTo(sx+4, sy+12+ph*8); ctx.quadraticCurveTo(sx+10, sy+8+ph*8, sx+16, sy+12+ph*8);
      ctx.quadraticCurveTo(sx+22, sy+16+ph*8, sx+28, sy+12+ph*8);
      ctx.stroke();
      break;
    }
    case 'm': {
      const snow = curMap==='world' && y<10;
      ctx.fillStyle = snow ? '#e8f0f8' : '#3f9e3f'; ctx.fillRect(sx,sy,TS,TS);
      ctx.fillStyle = '#7d6555';
      ctx.beginPath(); ctx.moveTo(sx+16,sy+3); ctx.lineTo(sx+30,sy+29); ctx.lineTo(sx+2,sy+29); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(sx+16,sy+3); ctx.lineTo(sx+21,sy+12); ctx.lineTo(sx+11,sy+12); ctx.closePath(); ctx.fill();
      break;
    }
    case 'S': {
      ctx.fillStyle = '#e8f0f8'; ctx.fillRect(sx,sy,TS,TS);
      if(v<2){ ctx.fillStyle='#cdd9ea'; ctx.fillRect(sx+6+v*10,sy+8+v*9,3,3); }
      break;
    }
    case '=': {
      ctx.fillStyle = '#2b59c3'; ctx.fillRect(sx,sy,TS,TS);
      ctx.fillStyle = '#9c6b3f'; ctx.fillRect(sx+2,sy,TS-4,TS);
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2;
      for(let i=1;i<4;i++){ ctx.beginPath(); ctx.moveTo(sx+2,sy+i*8); ctx.lineTo(sx+TS-2,sy+i*8); ctx.stroke(); }
      break;
    }
    case 'T': {
      ctx.fillStyle = curMap==='yukino' ? '#e8f0f8' : '#3f9e3f'; ctx.fillRect(sx,sy,TS,TS);
      ctx.fillStyle = '#6d4c33'; ctx.fillRect(sx+13,sy+20,6,9);
      ctx.fillStyle = curMap==='yukino' ? '#4a7d5a' : '#1e6b24';
      ctx.beginPath(); ctx.arc(sx+16,sy+13,11,0,7); ctx.fill();
      break;
    }
    case 'W': {
      ctx.fillStyle = th.wall; ctx.fillRect(sx,sy,TS,TS);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx,sy+11); ctx.lineTo(sx+TS,sy+11);
      ctx.moveTo(sx,sy+22); ctx.lineTo(sx+TS,sy+22);
      ctx.moveTo(sx+16,sy); ctx.lineTo(sx+16,sy+11);
      ctx.moveTo(sx+8,sy+11); ctx.lineTo(sx+8,sy+22);
      ctx.moveTo(sx+24,sy+22); ctx.lineTo(sx+24,sy+32);
      ctx.stroke();
      break;
    }
    case '#': {
      ctx.fillStyle = th.wall; ctx.fillRect(sx,sy,TS,TS);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1;
      ctx.strokeRect(sx+1,sy+1,TS-2,TS-2);
      ctx.beginPath(); ctx.moveTo(sx,sy+16); ctx.lineTo(sx+TS,sy+16); ctx.stroke();
      break;
    }
    case '-': {
      ctx.fillStyle = th.floor; ctx.fillRect(sx,sy,TS,TS);
      ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1;
      ctx.strokeRect(sx,sy,TS,TS);
      break;
    }
    case '>': {
      ctx.fillStyle = th.floor; ctx.fillRect(sx,sy,TS,TS);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(sx+6,sy+6,20,20);
      ctx.fillStyle = '#ddd';
      ctx.fillRect(sx+8,sy+20,16,4); ctx.fillRect(sx+11,sy+14,13,4); ctx.fillRect(sx+14,sy+8,10,4);
      break;
    }
    case 'g': {
      if(G && G.flags.gate){ drawTileProc('=', sx, sy, x, y); }
      else {
        ctx.fillStyle = '#2b59c3'; ctx.fillRect(sx,sy,TS,TS);
        if(!drawIconFit('gate', sx+16, sy+15, 34)) emoji('🔒', sx+16, sy+17, 18);
      }
      break;
    }
    case '1': case '2': case 'c': case 'f': case 'C':
      ctx.fillStyle='#3f9e3f'; ctx.fillRect(sx,sy,TS,TS);
      if(!drawIconFit(TILE_IMG[ch], sx+16, sy+15, 34)) emoji('🏠',sx+16,sy+16,24);
      break;
    case '3': case 't':
      ctx.fillStyle='#e8f0f8'; ctx.fillRect(sx,sy,TS,TS);
      if(!drawIconFit(TILE_IMG[ch], sx+16, sy+15, 34)) emoji('🏠',sx+16,sy+16,24);
      break;
    default: ctx.fillStyle = '#000'; ctx.fillRect(sx,sy,TS,TS);
  }
}

function getCam(){
  const m = MAPS[curMap];
  const mw = m.tiles[0].length*TS, mh = m.tiles.length*TS;
  let cx = hero.px + TS/2 - W/2;
  let cy = hero.py + TS/2 - H/2;
  if(mw <= W) cx = (mw-W)/2; else cx = Math.max(0, Math.min(cx, mw-W));
  if(mh <= H) cy = (mh-H)/2; else cy = Math.max(0, Math.min(cy, mh-H));
  return [cx, cy];
}

function drawField(){
  const m = MAPS[curMap];
  const [cx, cy] = getCam();
  const x0 = Math.floor(cx/TS)-1, y0 = Math.floor(cy/TS)-1;
  for(let y=y0; y<=y0+VH+2; y++){
    for(let x=x0; x<=x0+VW+2; x++){
      drawTile(getTile(curMap,x,y), Math.round(x*TS-cx), Math.round(y*TS-cy), x, y);
    }
  }
  // オブジェクト
  for(const o of (m.objects||[])){
    const sx = Math.round(o.x*TS-cx), sy = Math.round(o.y*TS-cy);
    if(sx<-TS||sy<-TS||sx>W||sy>H) continue;
    if(o.type==='chest' && !G.chests[o.id]){
      if(!drawIconFit('chest', sx+16, sy+16, 30)) emoji('📦', sx+16, sy+17, 24);
    }
    if(o.type==='boss' && !G.flags[o.flag]){
      if(!drawSpriteBottom(monImg(o.monster), sx+16, sy+34, 42)) emoji(MONSTERS[o.monster].emoji, sx+16, sy+16, 26);
    }
  }
  // NPC
  for(const n of npcRT){
    const sx = Math.round(n.x*TS-cx), sy = Math.round(n.y*TS-cy);
    if(sx<-TS||sy<-TS||sx>W||sy>H) continue;
    if(!drawSpriteBottom(NPC_IMG[n.emoji], sx+16, sy+33, 40)) emoji(n.emoji, sx+16, sy+15, 24);
  }
  // 勇者
  {
    const sx = Math.round(hero.px-cx), sy = Math.round(hero.py-cy);
    const d = hero.dir;
    const hname = d==='up' ? 'hero_back' : (d==='left'||d==='right') ? 'hero_side' : 'hero_front';
    if(!drawSpriteBottom(hname, sx+16, sy+33, 42, d==='right')){
      emoji('🦸', sx+16, sy+15, 26);
      ctx.fillStyle = '#ffe34d';
      const dx = d==='left'?4 : d==='right'?28 : 16;
      const dy = d==='up'?4 : d==='down'?29 : 17;
      ctx.beginPath(); ctx.arc(sx+dx, sy+dy, 2.4, 0, 7); ctx.fill();
    }
  }
  // マップ名バナー
  if(mapBanner>0){
    const name = m.name;
    const w2 = name.length*20+48;
    drawWin(W/2-w2/2, 14, w2, 42);
    txt(name, W/2, 42, 19, '#fff', 'center');
  }
  drawStatus();
}

function drawStatus(){
  if(!G) return;
  drawWin(8, 8, 178, 116);
  txt(G.name, 24, 36, 18, '#fff');
  txt(`ＬＶ ${G.lv}`, 118, 36, 18, '#ffe34d');
  txt(`ＨＰ ${G.hp}/${maxHp()}`, 24, 62, 17, G.hp<=maxHp()/4 ? '#ff7a6b' : '#fff');
  txt(`ＭＰ ${G.mp}/${maxMp()}`, 24, 84, 17, '#fff');
  txt(`Ｇ  ${G.gold}`, 24, 106, 17, '#ffe34d');
}

function drawTitle(){
  const g = ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#06061a'); g.addColorStop(1,'#1a1040');
  ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
  for(let i=0;i<40;i++){
    const x = (i*97)%W, y = (i*61)%(H-160);
    ctx.fillStyle = `rgba(255,255,255,${0.3+0.5*Math.abs(Math.sin(frame/40+i))})`;
    ctx.fillRect(x, y, 2, 2);
  }
  if(!drawIconFit('logo', W/2, 130, 200)){
    emoji('🏰', W/2, 120, 64);
    emoji('⚔️', W/2-150, 150, 40);
    emoji('✨', W/2+150, 150, 40);
  }
  txt('ヒカリの伝説', W/2, 250, 52, '#ffe34d', 'center');
  ctx.lineWidth = 1;
  txt('〜 三つのクリスタル 〜', W/2, 286, 22, '#fff', 'center');
  if(menuStack.length===0 && Math.floor(frame/30)%2===0){
    txt('PRESS Z', W/2, 330, 22, '#fff', 'center');
  }
  txt('© 2026 placeholder graphics edition', W/2, H-20, 12, '#667', 'center');
}

function drawEnding(){
  const g = ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#0a0a2a'); g.addColorStop(1,'#2a1a4a');
  ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
  for(let i=0;i<60;i++){
    const x = (i*113)%W, y = (i*71)%H;
    ctx.fillStyle = `rgba(255,255,220,${0.3+0.5*Math.abs(Math.sin(frame/30+i*2))})`;
    ctx.fillRect(x, y, 2, 2);
  }
  emoji('🏰', W/2, 110, 70);
  emoji('✨', W/2-80, 80, 30);
  emoji('✨', W/2+80, 140, 30);
  emoji('🦸', W/2, 200, 48);
  txt('せかいに ひかりが もどった', W/2, 270, 26, '#ffe34d', 'center');
}

function drawMsg(){
  if(!msgState) return;
  drawWin(16, H-126, W-32, 112);
  let remain = msgState.shown;
  let yy = H-92;
  let allShown = true;
  for(const line of msgState.lines){
    const take = Math.max(0, Math.min(line.length, remain));
    txt(line.slice(0, take), 40, yy, 19);
    remain -= line.length;
    if(take < line.length) allShown = false;
    yy += 30;
  }
  if(allShown && Math.floor(frame/20)%2===0){
    txt('▼', W/2, H-26, 16, '#fff', 'center');
  }
}

function drawMenus(){
  for(const m of menuStack){
    if(m.statsPanel){ drawStatsPanel(); continue; }
    const titleH = m.title ? 30 : 0;
    const h = titleH + m.view*30 + 26;
    drawWin(m.x, m.y, m.w, h);
    if(m.title) txt(m.title, m.x+18, m.y+30, 16, '#9fd0ff');
    const end = Math.min(m.items.length, m.scroll + m.view);
    for(let i=m.scroll; i<end; i++){
      const yy = m.y + titleH + 30*(i-m.scroll) + 32;
      if(i===m.cursor) txt('▶', m.x+12, yy, 17, '#ffe34d');
      txt(m.items[i].label, m.x+34, yy, 18);
      if(m.items[i].right) txt(m.items[i].right, m.x+m.w-16, yy, 17, '#ffe34d', 'right');
    }
    if(m.scroll>0) txt('▲', m.x+m.w/2, m.y+16, 12, '#aaa', 'center');
    if(end<m.items.length) txt('▼', m.x+m.w/2, m.y+h-8, 12, '#aaa', 'center');
  }
}

function drawStatsPanel(){
  drawWin(150, 30, 410, 384);
  const eq = id => id ? ITEMS[id].name : '──';
  const next = G.lv>=MAX_LV ? '──' : (LEVELS[G.lv+1].exp - G.exp);
  const rows = [
    ['なまえ', G.name],
    ['レベル', G.lv],
    ['けいけんち', G.exp],
    ['つぎのレベルまで', next],
    ['ＨＰ', `${G.hp} / ${maxHp()}`],
    ['ＭＰ', `${G.mp} / ${maxMp()}`],
    ['こうげき力', heroAtk()],
    ['しゅび力', heroDef()],
    ['すばやさ', heroAgi()],
    ['ぶき', eq(G.weapon)],
    ['よろい', eq(G.armor)],
    ['たて', eq(G.shield)],
    ['クリスタル', `${crystals()} / 3`],
    ['ぼうけんじかん', fmtTime(G.playMs + (Date.now()-playStart))],
  ];
  let yy = 62;
  for(const [k,v] of rows){
    txt(k, 176, yy, 17, '#9fd0ff');
    txt(String(v), 380, yy, 17);
    yy += 24;
  }
}

// ---------------- メインループ ----------------
function update(){
  frame++;
  if(msgState && msgState.shown < msgState.total) msgState.shown += 2;
  if(toast && --toast.t <= 0) toast = null;
  if(mapBanner>0) mapBanner--;
  if(fadeT>0) fadeT--;
  if(scene==='field') updateField();
}

function draw(){
  ctx.clearRect(0,0,W,H);
  if(scene==='loading'){ drawLoading(); return; }
  if(scene==='title') drawTitle();
  else if(scene==='story'){ ctx.fillStyle='#000'; ctx.fillRect(0,0,W,H); }
  else if(scene==='field') drawField();
  else if(scene==='battle') drawBattle();
  else if(scene==='ending') drawEnding();
  drawMsg();
  drawMenus();
  if(toast){
    drawWin(W-190, 8, 180, 40);
    txt(toast.text, W-100, 34, 15, '#fff', 'center');
  }
  if(fadeT>0){
    ctx.fillStyle = `rgba(0,0,0,${Math.sin(Math.min(1,fadeT/80)*Math.PI)})`;
    ctx.fillRect(0,0,W,H);
  }
}

function loop(){
  update();
  draw();
  requestAnimationFrame(loop);
}

// ---------------- ゲームフロー ----------------
async function gameFlow(){
  for(;;){
    const sel = await titleScreen();
    if(sel==='new') await newGame();
    else loadGame();
    scene = 'field';
    if(!MAPS[curMap].bgm) playBgm('field');
    await new Promise(res=>{ endResolver = res; });
    stopBgm();
  }
}

function drawLoading(){
  const g = ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#06061a'); g.addColorStop(1,'#1a1040');
  ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
  txt('ヒカリの伝説', W/2, H/2-40, 32, '#ffe34d', 'center');
  const bw = 360, bx = W/2-bw/2, by = H/2+10;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, 18);
  ctx.fillStyle = '#5ad6ff'; ctx.fillRect(bx+2, by+2, (bw-4)*assetProgress, 14);
  txt(`now loading… ${Math.floor(assetProgress*100)}%`, W/2, by+50, 16, '#aab', 'center');
}

window.addEventListener('load', ()=>{
  cv = document.getElementById('game');
  ctx = cv.getContext('2d');
  initInput();
  scene = 'loading';
  requestAnimationFrame(loop);
  loadAssets(()=>{ gameFlow(); });
});
