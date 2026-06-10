// ============================================================
// battle.js — ターン制バトル（DQ風一人称視点）
// ============================================================
'use strict';

let BV = null; // バトル描画用ステート

function aliveFoes(foes){ return foes.filter(f=>!f.dead); }

function physDmg(atk, def){
  const base = atk/2 - def/4;
  if(base <= 0.5) return Math.random()<0.5 ? 0 : 1;
  return Math.max(0, Math.round(base * (0.85 + Math.random()*0.3)));
}

function makeFoe(id, idx, group){
  const m = MONSTERS[id];
  const dup = group.filter(g=>g===id).length > 1;
  return {
    key:id, name: m.name + (dup ? ['Ａ','Ｂ','Ｃ'][group.slice(0,idx).filter(g=>g===id).length] : ''),
    emoji:m.emoji, hp:m.hp, maxhp:m.hp,
    atk:m.atk, def:m.def, agi:m.agi, exp:m.exp, gold:m.gold,
    acts:m.acts || [{w:100,t:'atk'}],
    fireWeak:!!m.fireWeak, boss:!!m.boss, next:m.next || null,
    asleep:0, dead:false, shake:0, deadT:0, transformed:false,
  };
}

async function runBattle(group, opts={}){
  scene = 'battle';
  playBgm(opts.boss ? 'boss' : 'battle');
  SFX.encounter();
  const foes = group.map((id,i)=>makeFoe(id, i, group));
  BV = {foes, boss:!!opts.boss, shake:0, flash:0};
  let heroSleep = 0;

  // 出現メッセージ
  const seen = new Set();
  const lines = [];
  for(const f of foes){
    const base = MONSTERS[f.key].name;
    if(seen.has(base)) continue;
    seen.add(base);
    const cnt = foes.filter(x=>x.key===f.key).length;
    lines.push(cnt>1 ? `${base}たちが あらわれた！` : `${base}が あらわれた！`);
  }
  await msg(lines);

  for(;;){
    // --- コマンド入力 ---
    let action;
    if(heroSleep > 0) action = {t:'asleep'};
    else action = await heroCommand(foes, opts);

    // --- 行動順決定 ---
    const turns = [{hero:true, spd: heroAgi()*(0.7+Math.random()*0.6)}];
    for(const f of aliveFoes(foes)) turns.push({foe:f, spd: f.agi*(0.7+Math.random()*0.6)});
    turns.sort((a,b)=>b.spd-a.spd);

    let ran = false;
    for(const t of turns){
      if(G.hp<=0 || aliveFoes(foes).length===0) break;
      if(t.hero){
        if(heroSleep > 0){
          if(Math.random()<0.5){ heroSleep=0; await msg(`${G.name}は めを さました！`); }
          else { heroSleep--; await msg(`${G.name}は ぐっすり ねむっている……`); continue; }
          continue;
        }
        const r = await heroAct(action, foes, opts);
        if(r==='ran'){ ran = true; break; }
      } else {
        const f = t.foe;
        if(f.dead) continue;
        if(f.asleep > 0){
          if(Math.random()<0.5){ f.asleep=0; await msg(`${f.name}は めを さました！`); }
          else { f.asleep--; await msg(`${f.name}は ねむっている……`); continue; }
          continue;
        }
        heroSleep = await enemyAct(f, heroSleep);
        if(G.hp<0) G.hp = 0;
      }
    }

    if(ran){
      BV = null;
      scene = 'field';
      playBgm(MAPS[curMap].bgm);
      return 'ran';
    }
    if(G.hp<=0){
      G.hp = 0;
      await sleep(400);
      BV = null;
      return 'dead';
    }
    // 撃破判定（変身ボスはここでチェック）
    for(const f of foes){
      if(!f.dead && f.hp<=0) await foeDown(f);
    }
    if(aliveFoes(foes).length===0){
      stopBgm();
      SFX.levelup();
      await msg(BV.boss ? `${foes[foes.length-1].name}を うちたおした！！` : 'まものたちを やっつけた！');
      const exp = foes.reduce((s,f)=>s+f.exp,0);
      const gold = foes.reduce((s,f)=>s+f.gold,0);
      BV = null;
      scene = 'field';
      await gainExpGold(exp, gold);
      playBgm(MAPS[curMap].bgm);
      return 'win';
    }
  }
}

async function foeDown(f){
  if(f.next && !f.transformed){
    // 魔王 第二形態
    f.transformed = true;
    SFX.crit();
    await msg(`${f.name}は がっくりと ひざを ついた……`);
    await msg('「……よくぞ ここまで きたな ゆうしゃよ。」',
      '「だが みせてやろう…… これが しんの まおうの ちからだ！！」');
    const nm = MONSTERS[f.next];
    f.key = f.next; f.name = nm.name; f.emoji = nm.emoji;
    f.hp = nm.hp; f.maxhp = nm.hp;
    f.atk = nm.atk; f.def = nm.def; f.agi = nm.agi;
    f.exp = nm.exp; f.gold = nm.gold;
    f.acts = nm.acts || [{w:100,t:'atk'}];
    f.next = null; f.asleep = 0;
    BV.flash = 14; BV.shake = 16;
    SFX.encounter();
    await msg(`${f.name}が たちはだかった！！`);
  } else {
    f.dead = true; f.deadT = 20;
    SFX.hit();
    await msg(`${f.name}を たおした！`);
  }
}

// ---------------- 勇者のコマンド ----------------
async function heroCommand(foes, opts){
  for(;;){
    const c = await choiceMenu(['たたかう','じゅもん','どうぐ','にげる'],
      {x:16, y:138, w:160, title:G.name, cancelable:false});
    if(c===0){
      const t = await chooseTarget(foes);
      if(t===null) continue;
      return {t:'attack', target:t};
    }
    if(c===1){
      const sp = await battleSpellMenu(foes);
      if(sp) return sp;
      continue;
    }
    if(c===2){
      const it = await battleItemMenu();
      if(it) return it;
      continue;
    }
    if(c===3) return {t:'run'};
  }
}

async function chooseTarget(foes){
  const alive = aliveFoes(foes);
  if(alive.length===1) return alive[0];
  const i = await choiceMenu(alive.map(f=>f.name), {x:200, y:138, title:'どれに？'});
  if(i<0) return null;
  return alive[i];
}

async function battleSpellMenu(foes){
  if(G.spells.length===0){ await msg('まだ じゅもんを おぼえていない！'); return null; }
  const items = G.spells.map(id=>({label:SPELLS[id].name, right:`MP${SPELLS[id].mp}`}));
  const i = await choiceMenu(items, {x:200, y:138, title:`MP ${G.mp}/${maxMp()}`});
  if(i<0) return null;
  const id = G.spells[i];
  const sp = SPELLS[id];
  if(sp.t==='return'){ await msg('たたかいの さいちゅうに となえる じゅもんではない！'); return null; }
  if(G.mp < sp.mp){ await msg('MPが たりない！'); return null; }
  if(sp.t==='dmg'){
    const t = await chooseTarget(foes);
    if(t===null) return null;
    return {t:'spell', id, target:t};
  }
  return {t:'spell', id};
}

async function battleItemMenu(){
  if(G.inv.length===0){ await msg('どうぐを なにも もっていない！'); return null; }
  const items = G.inv.map(e=>({label:ITEMS[e.id].name + (e.n>1?` x${e.n}`:''), right:''}));
  const i = await choiceMenu(items, {x:200, y:138, title:'どうぐ'});
  if(i<0) return null;
  const id = G.inv[i].id;
  const it = ITEMS[id];
  if(it.t!=='heal' && it.t!=='mp'){ await msg('いまは つかえない！'); return null; }
  return {t:'item', id};
}

// ---------------- 勇者の行動 ----------------
async function heroAct(action, foes, opts){
  if(action.t==='attack'){
    let target = action.target;
    if(target.dead) target = aliveFoes(foes)[0];
    if(!target) return;
    await msg(`${G.name}の こうげき！`);
    SFX.slash();
    if(Math.random() < 1/24){
      const dmg = Math.round(heroAtk() * (0.75 + Math.random()*0.25));
      SFX.crit();
      target.hp -= dmg; target.shake = 12;
      BV.flash = 8;
      await msg('かいしんの いちげき！！', `${target.name}に ${dmg}の ダメージ！`);
    } else if(Math.random() < 1/24){
      SFX.miss();
      await msg('ミス！ ダメージを あたえられない！');
    } else {
      const dmg = physDmg(heroAtk(), target.def);
      target.hp -= dmg; target.shake = 10;
      await msg(`${target.name}に ${dmg}の ダメージ！`);
    }
    if(target.hp<=0) await foeDown(target);
  }
  else if(action.t==='spell'){
    const sp = SPELLS[action.id];
    G.mp -= sp.mp;
    await msg(`${G.name}は ${sp.name}を となえた！`);
    SFX.spell();
    BV.flash = 8;
    if(sp.t==='dmg'){
      let target = action.target;
      if(target.dead) target = aliveFoes(foes)[0];
      if(!target) return;
      let dmg = ri(sp.min, sp.max);
      let weak = false;
      if(sp.fire && target.fireWeak){ dmg = Math.round(dmg*1.5); weak = true; }
      target.hp -= dmg; target.shake = 10;
      await msg((weak?'こうかは ばつぐんだ！ ':'') + `${target.name}に ${dmg}の ダメージ！`);
      if(target.hp<=0) await foeDown(target);
    } else if(sp.t==='dmgall'){
      for(const f of aliveFoes(foes)){
        let dmg = ri(sp.min, sp.max);
        f.hp -= dmg; f.shake = 10;
        await msg(`${f.name}に ${dmg}の ダメージ！`);
      }
      for(const f of foes) if(!f.dead && f.hp<=0) await foeDown(f);
    } else if(sp.t==='heal'){
      const n = Math.min(ri(sp.min,sp.max), maxHp()-G.hp);
      G.hp += n;
      SFX.heal();
      await msg(`HPが ${n} かいふくした！`);
    } else if(sp.t==='sleep'){
      for(const f of aliveFoes(foes)){
        if(f.boss || Math.random()<0.25){
          await msg(`しかし ${f.name}には きかなかった！`);
        } else {
          f.asleep = ri(2,3);
          await msg(`${f.name}は ねむってしまった！`);
        }
      }
    }
  }
  else if(action.t==='item'){
    const it = ITEMS[action.id];
    await msg(`${G.name}は ${it.name}を つかった！`);
    if(it.t==='heal'){
      const n = Math.min(ri(it.min,it.max), maxHp()-G.hp);
      G.hp += n; removeItem(action.id);
      SFX.heal();
      await msg(`HPが ${n} かいふくした！`);
    } else if(it.t==='mp'){
      const n = Math.min(it.amt, maxMp()-G.mp);
      G.mp += n; removeItem(action.id);
      SFX.heal();
      await msg(`MPが ${n} かいふくした！`);
    }
  }
  else if(action.t==='run'){
    if(opts.boss){
      SFX.miss();
      await msg(`${G.name}は にげだした！`, 'しかし まわりこまれてしまった！');
      return;
    }
    const avgAgi = aliveFoes(foes).reduce((s,f)=>s+f.agi,0) / aliveFoes(foes).length;
    if(Math.random() < (heroAgi()*2) / (heroAgi()*2 + avgAgi)){
      SFX.run();
      await msg(`${G.name}は にげだした！`);
      return 'ran';
    }
    SFX.miss();
    await msg(`${G.name}は にげだした！`, 'しかし まわりこまれてしまった！');
  }
}

// ---------------- 敵の行動 ----------------
async function enemyAct(f, heroSleep){
  const act = pickWeighted(f.acts);
  const hurt = async (dmg, srcMsg)=>{
    G.hp -= dmg;
    if(dmg>0){ SFX.hit(); BV.shake = 12; }
    else SFX.miss();
    await msg(srcMsg, dmg>0 ? `${G.name}は ${dmg}の ダメージを うけた！` : 'ダメージを うけなかった！');
  };
  if(act.t==='atk'){
    await hurt(physDmg(f.atk, heroDef()), `${f.name}の こうげき！`);
  } else if(act.t==='strong'){
    await hurt(physDmg(Math.round(f.atk*(act.mul||1.4)), heroDef()), `${f.name}は ${act.msg||'すさまじい こうげきを はなった！'}`);
  } else if(act.t==='double'){
    await hurt(physDmg(f.atk, heroDef()), `${f.name}の れんぞく こうげき！`);
    if(G.hp>0) await hurt(physDmg(f.atk, heroDef()), `さらに たたみかけてきた！`);
  } else if(act.t==='spell'){
    SFX.spell(); BV.flash = 8;
    await hurt(ri(act.min,act.max), `${f.name}は ${act.name}を となえた！`);
  } else if(act.t==='breath'){
    SFX.spell(); BV.flash = 10;
    await hurt(ri(act.min,act.max), `${f.name}は ${act.name}を はいた！`);
  } else if(act.t==='poison'){
    await hurt(ri(act.min,act.max), `${f.name}の ${act.name}！`);
  } else if(act.t==='sleep'){
    await msg(`${f.name}は ${act.name}を まきちらした！`);
    if(Math.random()<0.55){
      heroSleep = ri(1,2);
      await msg(`${G.name}は ねむってしまった！`);
    } else {
      await msg(`しかし ${G.name}は ねむらなかった！`);
    }
  }
  return heroSleep;
}

// ---------------- バトル描画 ----------------
const BATTLE_BG = {
  world: ['#79b4e8','#3f9e3f'],
  cave:  ['#241a12','#4a3b2a'],
  temple:['#10261a','#2e5238'],
  tower: ['#16243c','#3e5a7c'],
  castle:['#170f20','#332441'],
};

function drawBattle(){
  if(!BV){ ctx.fillStyle='#000'; ctx.fillRect(0,0,W,H); return; }
  const colors = BATTLE_BG[curMap] || BATTLE_BG.world;
  ctx.save();
  if(BV.shake>0){ ctx.translate(ri(-4,4), ri(-4,4)); BV.shake--; }
  const bgName = BATTLE_BG_IMG[curMap] || 'bg_grassland';
  if(imgOk(bgName)){
    ctx.imageSmoothingEnabled = false;
    const im = IMG[bgName];
    // 幅いっぱい、上端から。足りない分は下を地面色で
    const dw = W+16, dh = dw * im.naturalHeight/im.naturalWidth;
    ctx.drawImage(im, -8, -8, dw, dh);
    if(dh < H+8){ ctx.fillStyle = colors[1]; ctx.fillRect(-8, dh-8, dw, H+16-dh); }
  } else {
    const g = ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0, colors[0]); g.addColorStop(1, colors[1]);
    ctx.fillStyle = g; ctx.fillRect(-8,-8,W+16,H+16);
  }
  // 地面
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(W/2, 268, 250, 38, 0, 0, 7); ctx.fill();

  const alive = BV.foes;
  const n = alive.length;
  alive.forEach((f, i)=>{
    if(f.dead && f.deadT<=0) return;
    const fx = W/2 + (i-(n-1)/2)*180;
    const groundY = 258;
    let size = f.boss ? 196 : 120;
    if(n>=3) size = f.boss ? 168 : 98;
    const fy = groundY - size/2;       // 中心。底が地面ラインに来る
    if(f.dead){ f.deadT--; ctx.globalAlpha = Math.max(0, f.deadT/20); }
    let ox = 0, oy = 0;
    if(f.shake>0){ ox = ri(-4,4); oy = ri(-2,2); f.shake--; }
    if(!f.dead && !f.boss) oy += Math.sin(frame/20 + i*2)*4;
    if(!f.dead && f.boss) oy += Math.sin(frame/26)*6;
    // 地面の影
    if(!f.dead){
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath(); ctx.ellipse(fx+ox, groundY+6, size*0.30, size*0.09, 0, 0, 7); ctx.fill();
    }
    if(!drawSpriteCenter(monImg(f.key), fx+ox, fy+oy, size)){
      emoji(f.emoji, fx+ox, fy+oy, f.boss?130:84);
    }
    ctx.globalAlpha = 1;
    if(!f.dead){
      txt(f.name, fx, 300, 15, '#fff', 'center');
      const bw = 90;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(fx-bw/2, 308, bw, 8);
      const r = Math.max(0, f.hp/f.maxhp);
      ctx.fillStyle = r>0.5 ? '#5ad65a' : r>0.25 ? '#ffd34d' : '#ff6b5a';
      ctx.fillRect(fx-bw/2+1, 309, (bw-2)*r, 6);
      if(f.asleep>0) emoji('💤', fx+30, fy-30, 20);
    }
  });
  ctx.restore();
  if(BV.flash>0){
    ctx.fillStyle = `rgba(255,255,255,${BV.flash/24})`;
    ctx.fillRect(0,0,W,H);
    BV.flash--;
  }
  drawStatus();
}
