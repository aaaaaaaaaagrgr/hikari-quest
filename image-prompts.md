# 画像生成プロンプト集（コピペ用）

## 生成時の共通ルール（重要）

- **正方形・1024px以上**で生成（グリッド物）
- 全シートに**同じ書き出し文**を使うと絵柄が統一される
- 生成AIがグリッドを無視したら、そのシートだけ再生成すればOK
- 透過は生成AIでは作れないので**背景は真っ白指定**→こちらで透過化する
- セルの順番が多少入れ替わっても、切り出し時にこちらで判別するので大丈夫

---

## ① ザコモンスターA（3x3 / 9体）

```
16-bit retro JRPG pixel art, Dragon Quest inspired monster sprite sheet.
A 1024x1024 image divided into a 3x3 grid of equal square cells by thick bright red (#FF0000) grid lines.
Each cell has a pure white background and contains exactly ONE monster, centered, facing the viewer,
fully inside its cell and not touching the red lines. No text, no labels, no drop shadows.
Cells in order, left to right, top to bottom:
1. a round blue slime with a cute mischievous face
2. a giant brown rat with red eyes, bared teeth
3. a large purple bat with spread wings
4. a small green goblin holding a wooden club
5. a skeleton soldier with a rusty sword and round shield
6. a giant segmented mud-colored earthworm monster
7. an orc warrior with a boar-like face holding a battle axe
8. an evil sorcerer in a blue robe and pointy hat holding a magic staff
9. a giant wasp with a glowing venomous stinger
```

→ スライム / おおねずみ / おおこうもり / ゴブリン / がいこつへい / マッドワーム / オーク / まどうし / どくバチ

## ② ザコモンスターB（3x3 / 9体）

```
16-bit retro JRPG pixel art, Dragon Quest inspired monster sprite sheet.
A 1024x1024 image divided into a 3x3 grid of equal square cells by thick bright red (#FF0000) grid lines.
Each cell has a pure white background and contains exactly ONE monster, centered, facing the viewer,
fully inside its cell and not touching the red lines. No text, no labels, no drop shadows.
Cells in order, left to right, top to bottom:
1. a carnivorous flower monster with red petals and fangs
2. a dark elf warrior with silver hair holding twin daggers
3. an evil walking tree monster (treant) with an angry face
4. a white snow wolf with ice-blue eyes, snarling
5. a translucent pale-blue ice ghost spirit
6. a hulking golem made of ice boulders
7. a red demon with bat wings holding a trident
8. a dark knight in black full plate armor with glowing red eyes and a greatsword
9. a green dragon with smoke rising from its nostrils
```

→ マッドフラワー / ダークエルフ / トレント / スノーウルフ / アイスゴースト / フロストゴーレム / デーモン / ダークナイト / ドラゴン

## ③ ボス4体（2x2）※大きく使うので4分割

```
16-bit retro JRPG pixel art, Dragon Quest inspired BOSS monster sprite sheet.
A 1024x1024 image divided into a 2x2 grid of equal square cells by thick bright red (#FF0000) grid lines.
Each cell has a pure white background and contains exactly ONE large impressive boss monster, centered,
fully inside its cell and not touching the red lines. No text, no labels, no drop shadows.
Cells in order, left to right, top to bottom:
1. a colossal earth worm covered in rock armor plates, huge round open mouth with rings of teeth
2. an ancient giant evil tree with a sinister face and glowing green eyes, roots like tentacles
3. a towering ice titan emperor made of glacial ice wearing a frozen crown
4. a demon lord in ornate dark armor with a tattered cape, curved horns and burning eyes
```

→ ガイアワーム / グランツリー / ひょうていグラシエス / 魔王ザルバ（第一形態）

## ④ 真・魔王ザルバ（1枚もの・ラスボスは豪華に）

```
16-bit retro JRPG pixel art, Dragon Quest inspired final boss.
A single gigantic demon dragon with black scales, huge wings, burning dark-purple flames
rising from its body, terrifying and majestic, full body visible, centered,
pure white background, no text, no shadows.
```

## ⑤ キャラクター（3x3 / 9枚）

```
16-bit retro JRPG pixel art, Dragon Quest inspired character sprite sheet.
A 1024x1024 image divided into a 3x3 grid of equal square cells by thick bright red (#FF0000) grid lines.
Each cell has a pure white background and contains exactly ONE full-body chibi character,
centered, fully inside its cell, not touching the red lines. No text, no labels, no shadows.
Cells in order, left to right, top to bottom:
1. a young hero in blue tunic with a sword, seen from the FRONT
2. the same young hero in blue tunic, seen from BEHIND
3. the same young hero in blue tunic, SIDE view walking right
4. an old village elder man with a long white beard and a wooden staff
5. a kind old woman in a headscarf
6. a cheerful little boy villager
7. a young village woman in an apron
8. a male merchant villager with an honest face
9. a town guard soldier with a spear and light armor
```

→ 勇者(正面/背面/横※左向きは反転でOK) / 村長 / 老婆 / 子供 / 女性 / 男性 / 兵士

## ⑥ マップアイコン＆小物（3x3 / 9個）

```
16-bit retro JRPG pixel art icon sheet, Dragon Quest inspired.
A 1024x1024 image divided into a 3x3 grid of equal square cells by thick bright red (#FF0000) grid lines.
Each cell has a pure white background and contains exactly ONE object icon, centered,
fully inside its cell, not touching the red lines. No text, no labels, no shadows.
Cells in order, left to right, top to bottom:
1. a closed wooden treasure chest with iron bands
2. a small cozy cottage with a red roof
3. an ominous dark castle with purple towers
4. a cave entrance in a rocky hillside
5. a mystical stone shrine gate covered in vines
6. a tall ancient stone tower covered in ice
7. a ship anchor
8. a massive locked magical gate glowing with runes
9. a radiant glowing crystal gemstone
```

→ 宝箱 / 村 / 魔王城 / 洞窟 / 神殿 / 塔 / 港 / 封印の門 / クリスタル

---

## ⑦〜⑨ 戦闘背景（任意・横長推奨 16:9）

1枚に2シーン入れる場合は「上下2分割」で：

```
16-bit retro JRPG pixel art battle backgrounds, Dragon Quest inspired.
The image is split into a TOP half and a BOTTOM half by one thick bright red (#FF0000) horizontal line.
TOP half: a peaceful green grassland plain under a blue sky with distant mountains.
BOTTOM half: a dark cave interior with brown rock walls and stalactites.
No characters, no monsters, no text. Wide scenic views.
```

- ⑦ 草原＋洞窟（上のプロンプト）
- ⑧ 深い森の神殿＋氷の塔の内部（TOP: deep mystical forest shrine / BOTTOM: frozen ice cavern interior）
- ⑨ 魔王城の玉座の間（1枚もの：dark demon castle throne room with purple flames）

## ⑩ タイトルロゴ（任意）

```
Retro JRPG game logo illustration, pixel art style.
A legendary glowing sword surrounded by three floating crystals (earth-brown, forest-green, ice-blue),
epic fantasy composition on a pure white background, no text.
```

---

## まとめ

| 優先度 | シート | 枚数 |
|---|---|---|
| ★必須 | ①②ザコ ③ボス ④ラスボス ⑤キャラ ⑥アイコン | 6枚 |
| ☆任意 | ⑦⑧⑨背景 ⑩ロゴ | 4枚 |

**超節約プラン（4枚）**：①と②を「4x5グリッドに18体」に統合、③と④を「2x3に5体」に統合、⑤⑥はそのまま。
※1体あたりの解像度が下がるので画質はやや落ちます。ゲーム内表示は84〜130pxなので3x3推奨。

---

# 地面タイル（追加）

タイルは透過しない・正方形・敷き詰め用。各セルは赤線いっぱいまで埋める。

## ⑪ 地形タイルシート1（オーバーワールド＋ダンジョン / 4x4=16）

```
16-bit retro JRPG pixel art TILESET, top-down orthographic view, Dragon Quest / SNES Final Fantasy style.
A 1024x1024 image divided into a 4x4 grid of 16 equal square cells by thin bright red (#FF0000) grid lines.
Each cell is ONE SEAMLESS TILEABLE terrain texture that completely fills the cell from edge to edge.
No white background, no inner border, no central single object — each texture is evenly and repeatingly textured so it can tile when repeated. Flat top-down ground textures only.
Cells in order, left to right, top to bottom:
1. lush bright green grass field
2. darker green grass with tall grass blades and small weeds
3. dense green forest treetops seen directly from above
4. deep blue rippling water
5. gray rocky mountain stone seen from above
6. clean white snow ground with faint sparkles
7. brown wooden plank bridge, vertical boards
8. packed brown dirt path
9. cave floor of brown dirt and scattered small rocks
10. dark jagged cave rock wall
11. mossy gray stone temple floor tiles
12. mossy gray stone brick temple wall
13. pale blue icy floor with frost patterns
14. icy blue stone brick wall
15. dark purple-gray castle floor tiles
16. dark stone castle brick wall with subtle cracks
No characters, no monsters, no text, no labels, no shadows, no vignette. Every texture must reach all four edges of its cell so tiles connect seamlessly.
```

## ⑫ 地形タイルシート2（町＆城の内装 / 4x4=16）

```
16-bit retro JRPG pixel art TILESET, top-down orthographic view, Dragon Quest / SNES Final Fantasy style.
A 1024x1024 image divided into a 4x4 grid of 16 equal square cells by thin bright red (#FF0000) grid lines.
Each cell is ONE TILE texture that completely fills the cell from edge to edge (no white background, no inner border). For wall tiles that have a feature (window, door, torch, banner), the feature sits on a full wall texture that still reaches all four edges. Flat top-down / front-facing tile art.
Cells in order, left to right, top to bottom:
1. light cream plaster-and-timber house wall
2. house wall with a warm glowing yellow window
3. orange-red roof shingles seen from above
4. teal blue-gray roof shingles seen from above
5. an arched wooden front door set in a stone frame
6. gray cobblestone town path
7. a stone staircase descending into darkness, seen from above
8. polished warm wooden plank floor
9. pale soft sandy beach ground
10. weathered wooden dock and pier planks
11. royal red carpet runner with gold trim edges
12. ornate cream marble palace floor with subtle patterns
13. dark castle stone wall with a lit flaming wall torch
14. dark castle stone wall with a hanging red royal banner
15. green grass sprinkled with small red and yellow flowers
16. neat paved stone plaza with a decorative tile pattern
No characters, no monsters, no text, no labels, no drop shadows. Every tile must reach all four edges of its cell so tiles connect seamlessly.
```

切り出し時：透過なし・赤線除去後に中央正方形クロップ・64x64へリサイズ。
組み込み時：1マスごとに反転/微妙な明度変化を加えて繰り返し感を抑える。
