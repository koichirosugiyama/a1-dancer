/* A1 Dancer — 画面の文言（日本語 / English）
 * HTML 側: data-i18n="key"（文字）/ data-i18n-html="key"（<b> などを含む）/ data-i18n-ph="key"（placeholder）
 * JS 側: A1I18N.t('key', {var: value})
 * 言語の決め方: ?lang=ja|en → 前回選んだ言語 → ブラウザの言語（ja 以外は英語）
 */
(function (root) {
  'use strict';
  const DICT = {
    ja: {
      title: 'A1 Dancer — ダンス作成',
      sub: '曲に合わせて振付を作り、動きをプレビューして、ダンス専用G-codeを書き出します（押出なし・ヒーターOFF・ホーミングなし・Yは動かさない）',
      s1: '1. 人形と取り付け', figure: '人形', znom_ph: '取り付け時に実測した値',
      znom_hint_beaver: '空のプレートでホーミング → setup.gcode で取り付け位置へ → 体を当てて Z を下げ、足がプレートに吸い付いたあと、腕が水平より約10°下になる Z。まだ測っていなければ 40 で setup.gcode を作ってください（作者の個体では 37.1）。',
      znom_hint_v1: '空のプレートでホーミング → setup.gcode で取り付け位置へ → ソールが平らに吸い付き、背骨が自然長になる Z。',
      s2: '2. 動きの大きさ', resetAmp: '推奨に戻す',
      x_amp: 'X振幅 ±mm', z_amp: 'Z振幅 ±mm', x_feed: 'X速度 mm/min', z_feed: 'Z速度 mm/min', acc: '加速度 mm/s²',
      rec_max: '推奨 {rec} / 上限 {max}', env_note: '（Zとの組み合わせはリンクの可動範囲でさらに制限）',
      rec_note: '推奨値は、実機で踊らせて確かめた値です。',
      accelAware: '加速度を考慮して、拍に間に合う量に縮める（音楽とずれにくい）',
      s3: '3. 曲', audio: '曲ファイル',
      audio_info: '曲なしでもメトロノームで確認できます。曲はこのPCの中だけで処理します（どこにも送りません）。',
      tap: 'タップ', first: '1拍目 (秒)', beat_minus: '−1拍', beat_plus: '＋1拍', bars: '小節数', barsAuto: '曲の長さに合わせる',
      loading: '読み込み中…', analyzing: 'テンポを解析中…',
      detected: '{name}（{dur} 秒）— 推定 BPM {bpm}、1拍目 {first} 秒。倍・半分になっていたら ×2 / ×½ で直してください。',
      audio_err: '曲を読み込めませんでした: ',
      s4: '4. 振付', randomize: 'ランダム', fillAll: '全部を選択中の振付に',
      paint_note: '上の色を選んでから小節をクリックすると塗れます。小節を右クリックでその位置から再生。',
      bar_title: '{n}小節目: {label}（{desc}）', bar_now: '{n}小節目: {label}', cue_wait: '合図→待ち', wait: '待ち',
      preview: 'プレビュー（模式図・縮尺は実寸）', play: '▶ 再生', pause: '❚❚ 一時停止',
      znom_missing: 'Z_nom 未入力（仮の値で表示中）', env_title: '動ける範囲（横 dx / 縦 dz, mm）',
      s5: '5. 書き出し', st_time: 'ダンスの長さ', st_bars: '小節', st_lines: 'G-code 行', st_clip: '縮めた移動',
      lead_in: '開始前の待ち', sec: '秒', cue: '待ちの頭で合図（Zを少し沈めて戻す）',
      dlDance: 'dance.gcode を保存', dlSetup: 'setup.gcode を保存',
      sd_note: 'SDカードに入れた素の .gcode で動くことを確認済みです（Bambu Studio / Handy からの送信は未確認）。初めての個体では、まず X±10・Z±2 くらいで動きを確かめてください。',
      show_gcode: 'G-code を見る',
      safety_stop: '安全チェックで止めました: ',
      clipped: '{n} 個の移動は、速度・加速度の上限で拍に間に合わないため小さくしています（音楽とずれないように）。大きく動かしたいときは BPM を下げるか速度・加速度を上げてください。',
      accel_off: '加速度を無視しています。実機では速い振付（シミー等）が遅れて、曲と少しずつずれます。',
      too_long: '振付が曲より長いです。',
      ok: '安全チェック OK（押出なし・ヒーター/ファンOFF・禁止コマンドなし・範囲内・速度内{env}）', ok_env: '・リンクの可動範囲内',
      live: '本番（プリンタと曲を合わせる）',
      step1: '空のプレートでホーミング済みにしておき、<b>setup.gcode</b> で取り付け位置へ移動 → 人形を取り付けて Z_nom を実測。',
      step2: '<b>dance.gcode</b> をプリンタで開始。基準位置に着くと、人形が少し沈んで戻ります（合図）。',
      step3: 'その<b>沈んだ瞬間に下のボタン</b>を押すと、待ち時間のあとダンスの1小節目と曲の1拍目がそろうように曲が流れます。',
      step4: 'ずれたら「ずれ補正」を調整（曲が早い → 値を大きく）。',
      cueBtn: '合図！', cueStop: '止める', live_clock: 'ダンス開始までの秒数 / 経過',
      offset: 'ずれ補正 (ms)', offset_hint: '＋で曲を遅らせる',
      privacy: '曲もG-codeもこのブラウザの中だけで作ります。どこにも送りません。',
    },
    en: {
      title: 'A1 Dancer — Dance Maker',
      sub: 'Choreograph a dance to your music, preview the motion, and export dance-only G-code (no extrusion, heaters off, no homing, Y never moves).',
      s1: '1. Figure and mounting', figure: 'Figure', znom_ph: 'Z measured when mounting',
      znom_hint_beaver: 'Home with an empty plate → run setup.gcode to go to the mounting position → hold the body on, lower Z until the feet snap to the plate, then keep lowering until the arms are about 10° below horizontal. Note that Z. Not measured yet? Make setup.gcode with 40 (the author\'s unit is 37.1).',
      znom_hint_v1: 'Home with an empty plate → run setup.gcode to go to the mounting position → the Z where the soles sit flat and the spine is at its natural length.',
      s2: '2. Motion size', resetAmp: 'Reset to recommended',
      x_amp: 'X amplitude ±mm', z_amp: 'Z amplitude ±mm', x_feed: 'X speed mm/min', z_feed: 'Z speed mm/min', acc: 'Acceleration mm/s²',
      rec_max: 'Recommended {rec} / max {max}', env_note: ' (combined with Z, further limited by the linkage range)',
      rec_note: 'The recommended values are the ones tested on a real printer.',
      accelAware: 'Account for acceleration and shorten moves so they land on the beat (stays in sync with the music)',
      s3: '3. Music', audio: 'Music file',
      audio_info: 'No music? You can check with the metronome. Your music is processed only on this computer and is never uploaded.',
      tap: 'Tap', first: 'First beat (s)', beat_minus: '−1 beat', beat_plus: '+1 beat', bars: 'Bars', barsAuto: 'Fit to song length',
      loading: 'Loading…', analyzing: 'Detecting tempo…',
      detected: '{name} ({dur} s) — estimated BPM {bpm}, first beat at {first} s. If the tempo is doubled or halved, fix it with ×2 / ×½.',
      audio_err: 'Could not load the music: ',
      s4: '4. Choreography', randomize: 'Random', fillAll: 'Fill all with the selected move',
      paint_note: 'Pick a color above, then click (or drag over) bars to paint them. Right-click a bar to play from there.',
      bar_title: 'Bar {n}: {label} ({desc})', bar_now: 'Bar {n}: {label}', cue_wait: 'Cue → wait', wait: 'Wait',
      preview: 'Preview (diagram, true scale)', play: '▶ Play', pause: '❚❚ Pause',
      znom_missing: 'Z_nom not set (showing a placeholder)', env_title: 'Reachable range (dx / dz, mm)',
      s5: '5. Export', st_time: 'Dance length', st_bars: 'Bars', st_lines: 'G-code lines', st_clip: 'Shortened moves',
      lead_in: 'Wait before start', sec: 's', cue: 'Cue at the start of the wait (dip Z slightly and back)',
      dlDance: 'Save dance.gcode', dlSetup: 'Save setup.gcode',
      sd_note: 'Plain .gcode from an SD card is confirmed to work (sending from Bambu Studio / Handy is not tested). On a new unit, try about X±10 / Z±2 first.',
      show_gcode: 'Show G-code',
      safety_stop: 'Stopped by the safety check: ',
      clipped: '{n} moves were made smaller because the speed/acceleration limits cannot reach them in time (to stay on the beat). For bigger moves, lower the BPM or raise the speed/acceleration.',
      accel_off: 'Acceleration is ignored. On the printer, fast moves (Shimmy etc.) will lag and slowly drift from the music.',
      too_long: 'The routine is longer than the song.',
      ok: 'Safety check OK (no extrusion, heaters/fans off, no forbidden commands, within range and speed{env})', ok_env: ', within the linkage range',
      live: 'Show time (sync the printer with the music)',
      step1: 'Home with an empty plate, run <b>setup.gcode</b> to go to the mounting position → attach the figure and measure Z_nom.',
      step2: 'Start <b>dance.gcode</b> on the printer. At the reference position the figure dips slightly and comes back (the cue).',
      step3: 'Press the button below <b>the moment it dips</b>. After the wait, the music plays so that bar 1 of the dance lines up with the first beat.',
      step4: 'If it drifts, adjust the sync offset (music early → larger value).',
      cueBtn: 'Cue!', cueStop: 'Stop', live_clock: 'Seconds to start / elapsed',
      offset: 'Sync offset (ms)', offset_hint: '+ delays the music',
      privacy: 'Music and G-code stay in this browser. Nothing is uploaded.',
    },
  };

  // ---- なぞって録る（rec.html） ----
  Object.assign(DICT.ja, {
    nav_rec: 'なぞって録る →', nav_edit: '← 振付を並べて作る',
    rec_title: 'A1 Dancer — なぞって録る',
    rec_sub: 'ビーバーをマウスで動かして、その動きをそのままダンスのG-codeにします。',
    ph1: '高さ', ph2: '録る', ph3: '書き出し',
    p1_h: '1. 腕が水平なときのノズルの高さ',
    p1_zh: 'Z（腕が水平）mm',
    p1_help: '空のプレートでホーミングしてから体を付け、ジョグで Z を下げていきます。足がプレートに吸い付いたあと、腕がちょうど水平になったときの、プリンタ画面の Z を入れてください（作者の個体では 35.0）。',
    p1_znom: '基準の高さ Z_nom = {zh} + {off} = {znom} mm（腕が水平より10°下の姿勢。ここから踊り始めます）',
    p1_speed: '動きの速さ', sp_rec: '推奨（実機で確認した速さ）', sp_max: '上限',
    sp_detail: 'X {x} mm/min・Z {z} mm/min・加速度 {a} mm/s²',
    p1_more: 'くわしい設定', p1_xbase: 'X_base（中心の X）mm',
    err_zh: '数値を入れてください', err_low: 'Z が低すぎます（{min} 以上）。ノズルが人形に近すぎるので、もう一度測ってください。',
    err_high: 'Z が高すぎます（{max} 以下）。測り直してください。',
    err_xbase: 'X_base は {min}〜{max}（手がプリンタの範囲内に収まるように）',
    next: '次へ →', back: '← 戻る',
    p2_h: '2. ビーバーを動かして録る',
    p2_help: '右のビーバー（または下の四角）をドラッグしてください。緑の範囲の外には出ません。速く動かしても、ビーバーはプリンタが出せる速さで追いかけます（白い丸が手の位置、ビーバーが実際の動き）。',
    rec_start: '● 録画開始', rec_stop: '■ 停止', rec_play: '▶ 再生', rec_play_stop: '■ 再生を止める', rec_clear: 'やり直し',
    st_idle: '練習中（録っていません）', st_rec: '録画中', st_play: '再生中', st_done: '{t} 秒 録りました',
    lag: '遅れ {d} mm', arms: '腕 右 {r}° / 左 {l}°（水平が 0°）',
    p3_h: '3. G-code に書き出す',
    p3_len: '長さ', p3_lines: 'G-code 行', p3_lead: '開始前の待ち',
    p3_ok: '安全チェック OK（押出なし・ヒーター/ファンOFF・禁止コマンドなし・範囲内・速度内・リンクの可動範囲内）',
    p3_save: 'dance_rec.gcode を保存', p3_setup: 'setup.gcode を保存',
    p3_help: 'SDカードに入れて、まず setup.gcode で体を付け、そのあと dance_rec.gcode を開始します。最初は少しだけ動かしたもので試してください。',
    p3_none: 'まだ録っていません。2 に戻って録ってください。',
    title_rec: 'なぞって録ったダンス / {t} 秒',
  });
  Object.assign(DICT.en, {
    nav_rec: 'Record by dragging →', nav_edit: '← Build from moves',
    rec_title: 'A1 Dancer — Record by Dragging',
    rec_sub: 'Move the beaver with your mouse and turn that motion straight into dance G-code.',
    ph1: 'Height', ph2: 'Record', ph3: 'Export',
    p1_h: '1. Nozzle height with the arms horizontal',
    p1_zh: 'Z (arms horizontal) mm',
    p1_help: 'Home with an empty plate, attach the body, and jog Z down. After the feet snap to the plate, keep lowering until the arms are exactly horizontal, and enter the Z shown on the printer screen (35.0 on the author\'s unit).',
    p1_znom: 'Reference height Z_nom = {zh} + {off} = {znom} mm (arms 10° below horizontal; the dance starts here)',
    p1_speed: 'Speed', sp_rec: 'Recommended (tested on a real printer)', sp_max: 'Maximum',
    sp_detail: 'X {x} mm/min, Z {z} mm/min, acceleration {a} mm/s²',
    p1_more: 'More settings', p1_xbase: 'X_base (center X) mm',
    err_zh: 'Enter a number', err_low: 'Z is too low (must be ≥ {min}). The nozzle would be too close to the figure; please measure again.',
    err_high: 'Z is too high (must be ≤ {max}). Please measure again.',
    err_xbase: 'X_base must be {min}–{max} (so the hands stay inside the printer)',
    next: 'Next →', back: '← Back',
    p2_h: '2. Move the beaver and record',
    p2_help: 'Drag the beaver on the right (or inside the box below). It cannot leave the green area. If you move fast, the beaver follows only as fast as the printer can (white circle = your hand, beaver = real motion).',
    rec_start: '● Record', rec_stop: '■ Stop', rec_play: '▶ Play', rec_play_stop: '■ Stop playback', rec_clear: 'Clear',
    st_idle: 'Practice (not recording)', st_rec: 'Recording', st_play: 'Playing', st_done: 'Recorded {t} s',
    lag: 'Lag {d} mm', arms: 'Arms R {r}° / L {l}° (0° = horizontal)',
    p3_h: '3. Export G-code',
    p3_len: 'Length', p3_lines: 'G-code lines', p3_lead: 'Wait before start',
    p3_ok: 'Safety check OK (no extrusion, heaters/fans off, no forbidden commands, within range and speed, within the linkage range)',
    p3_save: 'Save dance_rec.gcode', p3_setup: 'Save setup.gcode',
    p3_help: 'Put it on the SD card. Attach the body with setup.gcode first, then start dance_rec.gcode. Try a small, gentle recording first.',
    p3_none: 'Nothing recorded yet. Go back to step 2 and record.',
    title_rec: 'recorded by dragging / {t} s',
  });

  const KEY = 'a1dancer.lang';
  function pick() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q === 'ja' || q === 'en') return q;
      const s = localStorage.getItem(KEY);
      if (s === 'ja' || s === 'en') return s;
    } catch {}
    const nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    return /^ja\b/i.test(nav) ? 'ja' : 'en';
  }
  let lang = pick();

  function t(key, vars) {
    let s = (DICT[lang] && DICT[lang][key]) ?? DICT.ja[key] ?? key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    return s;
  }
  function apply(doc) {
    doc = doc || document;
    doc.documentElement.lang = lang;
    doc.title = t((doc.body && doc.body.dataset.titleKey) || 'title');
    doc.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    doc.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });   // 辞書は固定文字列だけ
    doc.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  }
  function set(l) {
    if (l !== 'ja' && l !== 'en') return;
    lang = l;
    try { localStorage.setItem(KEY, l); } catch {}
  }

  root.A1I18N = { t, apply, set, get lang() { return lang; }, DICT };
})(typeof window !== 'undefined' ? window : globalThis);
