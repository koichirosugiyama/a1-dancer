# A1 Dancer — Dance Maker

[日本語は下](#日本語)

A browser tool that makes your **A1 Dancer** figure dance on a Bambu Lab A1. Load a song, paint a routine bar by bar, preview the motion, and save dance-only G-code made for **your** printer's Z value.

- Runs entirely in your browser. Your music is never uploaded. Works offline (save the page and open `index.html`).
- The G-code only moves X and Z: no extrusion, heaters and fans off, no homing/leveling/wiping, the bed (Y) never moves. Every file passes a safety check before it can be saved.

## How to use
1. Home the printer with an empty plate.
2. Enter **Z_nom** (not measured yet? use 40), save **setup.gcode**, and run it from the SD card. The head moves to the mounting position.
3. Attach the body, jog Z down until the feet snap to the plate, then keep lowering until the arms are about 10° below horizontal. That Z is your Z_nom.
4. Enter your Z_nom, load a song (or use the metronome), paint the routine, and save **dance.gcode**.
5. Start dance.gcode. When the figure dips at the start (the cue), press **Cue!** — the music starts so bar 1 lands on the first beat. If it drifts, adjust the sync offset.

Plain `.gcode` from the SD card is confirmed to work. Sending from Bambu Studio / Bambu Handy is not tested.

---

## 日本語

Bambu Lab A1 で **A1 Dancer** の人形を踊らせるためのブラウザツールです。曲を読み込み、振付を小節ごとに塗って、動きをプレビューし、**あなたのプリンタの Z** に合わせたダンス専用 G-code を保存します。

- すべてブラウザの中で動きます。曲はどこにも送りません。オフラインでも使えます（ページを保存して `index.html` を開く）。
- G-code は X と Z だけを動かします。押出なし、ヒーターとファンは OFF、ホーミング・レベリング・清掃なし、ベッド（Y）は動かしません。保存する前に、毎回安全チェックを通します。

## 使い方
1. 空のプレートでホーミングしておく。
2. **Z_nom** を入れて（まだ測っていなければ 40）、**setup.gcode** を保存し、SD カードから流す。ヘッドが取り付け位置へ動く。
3. 体を当てて、ジョグで Z を下げる。足がプレートに吸い付いたあと、腕が水平より約10°下になるまで下げる。この Z が Z_nom。
4. Z_nom を入れ、曲を読み込み（なければメトロノーム）、振付を塗って、**dance.gcode** を保存する。
5. dance.gcode を開始する。最初に人形が少し沈んだら（合図）**合図！** を押す。1小節目と曲の1拍目がそろうように曲が流れる。ずれたら「ずれ補正」で直す。

SD カードに入れた素の `.gcode` で動くことを確認済みです。Bambu Studio / Bambu Handy からの送信は未確認です。

## Record by dragging / なぞって録る（`rec.html`）
Three steps: **1. Height** — enter the Z where the arms are exactly horizontal (Z_nom is computed from the linkage: +2.14 mm). **2. Record** — drag the beaver; it cannot leave the safe range, and it follows only as fast as the printer can, with the linkage moving live. **3. Export** — save the G-code (0.1 s per line, safety-checked).

3つの手順です。**1. 高さ**: 腕がちょうど水平になる Z を入れる（Z_nom はリンクの計算から +2.14 mm）。**2. 録る**: ビーバーをドラッグ。安全な範囲の外には出ず、プリンタが出せる速さでしか追いかけない。リンクもその場で動く。**3. 書き出し**: G-code を保存（0.1 秒ごとに1行。安全チェック付き）。

## Files / ファイル
- `index.html` — UI (build from moves / 振付を並べて作る)
- `rec.html` — record by dragging / なぞって録る
- `dance_core.js` — G-code generation and safety check / 生成と安全チェック
- `i18n.js` — Japanese / English text / 日本語・英語の文言（`?lang=en` / `?lang=ja` で指定も可）

## License / ライセンス
MIT (see `LICENSE`). Use at your own risk: always watch the printer while it dances. / 自己責任でお使いください。踊らせている間はプリンタから目を離さないでください。
