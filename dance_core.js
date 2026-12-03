/* A1 Dancer — ダンス専用G-code生成のコア（gen_dance.py の移植）
 * 押出なし・ヒーター/ファンOFF・ホーミングなし・Yは動かさない。
 * 加速度を考慮しない モード（accelAware:false）は gen_dance.py と同じ出力になる（freestyle の乱数だけは別）。
 * 加速度を考慮する モード（既定）は、台形加減速で拍に間に合う量に移動を縮め、F もそれに合わせて決める。
 */
(function (root) {
  'use strict';

  // ---- 各モデルの設計上限（gen_dance.py と同じ値。変えるなら DESIGN.md を先に直す） ----
  // attach: ノズル先端から人形の取り付け中心（カバー中心）までの高さ [mm]（プレビューの絵にだけ使う）
  const FIGURES = {
    beaver: {
      label: 'ビーバー（リンク式）', label_en: 'Beaver (linkage)', x_amp: 34, z_amp: 8, x_feed: 12000, z_feed: 900, acc: 5000, hand: 69,
      z_floor: 25, setup_lift: 15, def_x_amp: 22, def_z_amp: 7, attach: 50,
      env: [[-8, 34], [-6, 32], [-4, 30], [-2, 28], [0, 26], [2, 23], [4, 20], [6, 16], [8, 11], [10, 4]],
      design: 'claude/a1_beaver/DESIGN.md',
    },
    v1: {
      label: 'v1（TPU背骨）', label_en: 'v1 (TPU spine)', x_amp: 50, z_amp: 10, x_feed: 12000, z_feed: 900, acc: 5000, hand: 59,
      z_floor: 60, setup_lift: 5, def_x_amp: 30, def_z_amp: 5, attach: 54.5, env: null,
      design: 'main/DESIGN.md §4',
    },
  };
  const DEF_FEED = { x_feed: 6000, z_feed: 600, acc: 2000 };
  const ENV_MARGIN = 0.9;
  const BED_X = [0, 256];
  const FORBIDDEN = ['G28', 'G29', 'M109', 'M190', 'M104 S1', 'M140 S1', 'M620', 'M621', 'M1002'];

  function envDx(env, dz) {
    if (!env) return Infinity;
    if (dz <= env[0][0]) return env[0][1] * ENV_MARGIN;
    for (let i = 0; i + 1 < env.length; i++) {
      const [z0, x0] = env[i], [z1, x1] = env[i + 1];
      if (dz <= z1) return (x0 + (x1 - x0) * (dz - z0) / (z1 - z0)) * ENV_MARGIN;
    }
    return env[env.length - 1][1] * ENV_MARGIN;
  }

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  // 言語: p.lang === 'en' のときだけ英語。既定（日本語）の出力は gen_dance.py と同じ
  const L = (p, ja, en) => (p && p.lang === 'en' ? en : ja);

  // Python の f"{v:.Nf}" と同じ丸め（ちょうど半分のときは偶数側）
  function fmt(v, n) {
    const s = v * Math.pow(10, n);
    const fl = Math.floor(s);
    if (s - fl === 0.5 && Number.isFinite(s)) {
      const r = (fl % 2 === 0 ? fl : fl + 1) / Math.pow(10, n);
      return r.toFixed(n);
    }
    let out = v.toFixed(n);
    if (/^-0\.?0*$/.test(out)) out = out.slice(1);
    return out;
  }
  // Python の str(float) 相当（ヘッダ用）
  const pyf = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));

  function mulberry32(seed) {
    let a = (seed >>> 0) || 0x9e3779b9;
    const next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return { random: next, uniform: (lo, hi) => lo + (hi - lo) * next(), choice: (arr) => arr[Math.floor(next() * arr.length)] };
  }

  class Dance {
    constructor(o) {
      Object.assign(this, o);       // x0 z0 xAmp zAmp xFeed zFeed acc env accelAware
      this.x = this.x0; this.z = this.z0;
      this.lines = []; this.segs = [];
      this.t = 0; this.clipped = 0;
    }

    move(dx, dz, dur) {
      dx = clamp(dx, -this.xAmp, this.xAmp);
      dz = clamp(dz, -this.zAmp, this.zAmp);
      let lim = envDx(this.env, dz) - 0.1;          // 丸め（0.01mm）と急な境界の分の余裕
      dx = clamp(dx, -lim, lim);
      let tx = this.x0 + dx, tz = this.z0 + dz;
      let ddx = tx - this.x, ddz = tz - this.z;
      let dist = Math.hypot(ddx, ddz);
      const seg = { t0: this.t, t1: this.t + dur, xa: this.x, za: this.z };
      if (dist < 1e-6) {
        this.lines.push(`G4 P${Math.trunc(dur * 1000)}`);
        Object.assign(seg, { xb: this.x, zb: this.z, v: 0 });
        this.segs.push(seg);
        this.t += dur;
        return;
      }
      // 速度上限（ベクトル速度 ≤ x_feed、Z成分 ≤ z_feed）
      let fMax = this.xFeed;
      if (Math.abs(ddz) > 1e-6) fMax = Math.min(fMax, this.zFeed * dist / Math.abs(ddz));
      const shrinkTo = (k) => {
        ddx *= k; ddz *= k;
        tx = this.x + ddx; tz = this.z + ddz;
        lim = envDx(this.env, tz - this.z0) - 0.1;  // 縮めた先も可動範囲内に
        tx = this.x0 + clamp(tx - this.x0, -lim, lim);
        this.clipped += 1;
      };
      let f, v = null;
      if (!this.accelAware) {
        // gen_dance.py と同じ: 拍に間に合わない移動は、速度を上げずに移動量を縮める
        f = dist / dur * 60;
        if (f > fMax) { shrinkTo(fMax / f); f = fMax; }
      } else {
        // 台形加減速（毎回 0 から加速して 0 で止まる、という安全側の仮定）で dur 内に終わる距離に縮める
        const a = this.acc, vmax = fMax / 60;
        const dAllow = dur >= 2 * vmax / a ? vmax * (dur - vmax / a) : a * dur * dur / 4;
        if (dist > dAllow) shrinkTo(dAllow / dist);
        const d2 = Math.hypot(tx - this.x, tz - this.z);
        // d = v (dur - v/a) を v について解く（ちょうど dur で終わる巡航速度）
        v = (a * dur - Math.sqrt(Math.max(0, a * a * dur * dur - 4 * a * d2))) / 2;
        v = Math.min(v, vmax);
        f = Math.max(1, v * 60);
      }
      this.lines.push(`G1 X${fmt(tx, 2)} Z${fmt(tz, 2)} F${fmt(f, 0)}`);
      Object.assign(seg, { xb: tx, zb: tz, v: v, a: this.acc });
      this.segs.push(seg);
      this.x = tx; this.z = tz;
      this.t += dur;
    }
  }

  // ---- 振り付け（1小節 = 4拍）。各関数は (d: Dance, beat: 秒, rng) ----
  const MOVES = {
    sway: { label: 'スウェイ', desc: '左右にゆったり', label_en: 'Sway', desc_en: 'Slow side to side', color: '#4e79a7', fn(d, b) { const a = d.xAmp * 0.8; for (const s of [1, -1, 1, -1]) d.move(s * a, 0, b); } },
    bounce: { label: 'バウンス', desc: 'その場で膝カン', label_en: 'Bounce', desc_en: 'Knee bounce in place', color: '#f28e2b', fn(d, b) { for (let i = 0; i < 4; i++) { d.move(0, -d.zAmp * 0.6, b / 2); d.move(0, 0, b / 2); } } },
    wave: { label: 'ウェーブ', desc: '8の字', label_en: 'Wave', desc_en: 'Figure eight', color: '#59a14f', fn(d, b) { const n = 16; for (let i = 1; i <= n; i++) { const ph = 2 * Math.PI * i / n; d.move(d.xAmp * 0.7 * Math.sin(ph), d.zAmp * 0.5 * Math.sin(2 * ph), 4 * b / n); } } },
    shimmy: { label: 'シミー', desc: '小刻みに速く（腕がバタつく）', label_en: 'Shimmy', desc_en: 'Fast and small (arms flap)', color: '#e15759', fn(d, b) { const a = Math.min(8, d.xAmp); for (let i = 0; i < 16; i++) d.move(i % 2 === 0 ? a : -a, 0, b / 4); d.move(0, 0, b / 4); } },
    step_touch: { label: 'ステップタッチ', desc: '横に出て沈む', label_en: 'Step touch', desc_en: 'Step aside and dip', color: '#76b7b2', fn(d, b) { const a = d.xAmp * 0.6; for (const s of [1, -1]) { d.move(s * a, 0, b); d.move(s * a, -d.zAmp * 0.5, b); } } },
    jump: { label: 'ジャンプ', desc: '沈んで伸び上がる', label_en: 'Jump', desc_en: 'Crouch and spring up', color: '#edc948', fn(d, b) { d.move(0, -d.zAmp * 0.7, b); d.move(0, d.zAmp * 0.5, b); d.move(0, 0, b); d.move(0, 0, b); } },
    updown: { label: '上下', desc: '上下（Xは動かさない）', label_en: 'Up-down', desc_en: 'Up and down (X stays)', color: '#9c755f', fn(d, b) { for (const dz of [d.zAmp * 0.5, -d.zAmp * 0.8, d.zAmp * 0.5, 0]) d.move(0, dz, b); } },
    leftright: { label: '左右', desc: '左右いっぱい（Zは動かさない）', label_en: 'Left-right', desc_en: 'Full left and right (Z stays)', color: '#2f6f8f', fn(d, b) { for (const dx of [d.xAmp, -d.xAmp, d.xAmp, 0]) d.move(dx, 0, b); } },
    circle: { label: '円', desc: '楕円を1小節で1周', label_en: 'Circle', desc_en: 'One ellipse per bar', color: '#8cd17d', fn(d, b) {
      const rz = d.zAmp * 0.5, zc = -d.zAmp * 0.15, rx = d.xAmp * 0.9, n = 24;
      d.move(rx, zc, b / 2);
      for (let i = 1; i <= n; i++) { const ph = 2 * Math.PI * i / n; d.move(rx * Math.cos(ph), zc + rz * Math.sin(ph), 3 * b / n); }
      d.move(0, 0, b / 2);
    } },
    freestyle: { label: 'フリー', desc: 'ランダム', label_en: 'Free', desc_en: 'Random', color: '#b07aa1', fn(d, b, rng) { for (let i = 0; i < 4; i++) d.move(rng.uniform(-1, 1) * d.xAmp, rng.uniform(-1, 0.5) * d.zAmp, b); } },
  };
  const MOVE_NAMES = Object.keys(MOVES);

  function header(lines, p, title) {
    lines.push(
      `; A1 Dancer (${p.figure}) — ${title}`,
      L(p, '; 押出なし / ヒーター・ファンOFF / G28・レベリング・清掃なし / Y（ベッド）は動かさない',
        '; no extrusion / heaters & fans OFF / no G28, leveling or wiping / Y (bed) does not move'),
      `; X_base=${pyf(p.x_base)} Z_nom=${pyf(p.z_nom)} X±${pyf(p.x_amp)} Z±${pyf(p.z_amp)} Xfeed≤${pyf(p.x_feed)} Zfeed≤${pyf(p.z_feed)} acc=${pyf(p.acc)}`,
      L(p, 'M104 S0 ; ノズルOFF', 'M104 S0 ; nozzle off'),
      L(p, 'M140 S0 ; ベッドOFF', 'M140 S0 ; bed off'),
      'M106 P1 S0',
      'M106 P2 S0',
      'M106 P3 S0',
      L(p, 'G90 ; 絶対座標', 'G90 ; absolute coordinates'),
      `M204 S${fmt(p.acc, 0)}`,
    );
  }

  function validate(p) {
    const F = FIGURES[p.figure];
    const errs = [];
    if (!F) return [L(p, '不明な人形', 'Unknown figure')];
    if (!Number.isFinite(p.z_nom)) errs.push(L(p, 'Z_nom（取り付け時に実測したZ）を入れてください', 'Enter Z_nom (the Z you measured when mounting)'));
    if (!(p.x_amp > 0 && p.x_amp <= F.x_amp)) errs.push(L(p, `X振幅は 0〜${F.x_amp}`, `X amplitude must be 0–${F.x_amp}`));
    if (!(p.z_amp > 0 && p.z_amp <= F.z_amp)) errs.push(L(p, `Z振幅は 0〜${F.z_amp}`, `Z amplitude must be 0–${F.z_amp}`));
    if (!(p.x_feed > 0 && p.x_feed <= F.x_feed)) errs.push(L(p, `X速度は ≤${F.x_feed}`, `X speed must be ≤${F.x_feed}`));
    if (!(p.z_feed > 0 && p.z_feed <= F.z_feed)) errs.push(L(p, `Z速度は ≤${F.z_feed}`, `Z speed must be ≤${F.z_feed}`));
    if (!(p.acc > 0 && p.acc <= F.acc)) errs.push(L(p, `加速度は ≤${F.acc}`, `Acceleration must be ≤${F.acc}`));
    if (!Number.isFinite(p.x_base) || p.x_base - p.x_amp - F.hand < BED_X[0] || p.x_base + p.x_amp + F.hand > BED_X[1])
      errs.push(L(p, `手先がX範囲外: X_base±(振幅+${F.hand}) を 0〜256 に収めること`, `Hands would leave the X range: keep X_base ± (amplitude + ${F.hand}) within 0–256`));
    if (Number.isFinite(p.z_nom) && p.z_nom - p.z_amp < F.z_floor)
      errs.push(L(p, `Z_nom−振幅 が ${F.z_floor} 未満（ノズルが人形に近すぎる。Z_nom の実測値を確認）`, `Z_nom − amplitude is below ${F.z_floor} (nozzle too close to the figure; check your measured Z_nom)`));
    if (!p.setup) {
      if (!(p.bpm >= 40 && p.bpm <= 240)) errs.push(L(p, 'BPM は 40〜240', 'BPM must be 40–240'));
      if (!(p.seq && p.seq.length >= 1)) errs.push(L(p, '振付が1小節もありません', 'The routine has no bars'));
      for (const m of p.seq || []) if (!MOVES[m]) errs.push(L(p, `不明な振付: ${m}`, `Unknown move: ${m}`));
      if (p.cue && !(p.lead_in >= 1)) errs.push(L(p, '合図を使うときは待ち時間を 1 秒以上に', 'With the cue on, the wait must be at least 1 s'));
      if (!(p.lead_in >= 0 && p.lead_in <= 60)) errs.push(L(p, '待ち時間は 0〜60 秒', 'Wait must be 0–60 s'));
    }
    return errs;
  }

  /** p: {lang ('ja'|'en'), figure, z_nom, x_base, x_amp, z_amp, x_feed, z_feed, acc, bpm, seq[], seed, lead_in, cue, accelAware, setup} */
  function build(p) {
    const F = FIGURES[p.figure];
    const lines = [];
    if (p.setup) {
      header(lines, p, L(p, '取り付け位置へ移動', 'move to mounting position'));
      lines.push(
        `G1 Z${fmt(p.z_nom + F.setup_lift, 2)} F600 ; ` + L(p, '先にZを上げる', 'raise Z first'),
        `G1 X${fmt(p.x_base, 2)} F3000`,
        'M400',
        L(p, '; ここで人形を取り付け、画面のジョグでZを下げて基準姿勢になる Z を Z_nom として記録する',
          '; now attach the figure, jog Z down on the printer screen to the reference pose, and note that Z as Z_nom'),
      );
      return { lines };
    }
    const bars = p.seq.length;
    header(lines, p, L(p, `BPM ${pyf(p.bpm)} / ${bars}小節 / seed ${p.seed}`, `BPM ${pyf(p.bpm)} / ${bars} bars / seed ${p.seed}`));
    lines.push(`G1 X${fmt(p.x_base, 2)} Z${fmt(p.z_nom, 2)} F300 ; ` + L(p, '基準位置（取り付け済みならその場）', 'reference position (no motion if already mounted)'), 'M400');
    const d = new Dance({
      x0: p.x_base, z0: p.z_nom, xAmp: p.x_amp, zAmp: p.z_amp, xFeed: p.x_feed, zFeed: p.z_feed,
      acc: p.acc, env: F.env, accelAware: !!p.accelAware,
    });
    // 合図（音楽を手で合わせるため）と待ち時間。ダンスの 0 秒 = 合図の動き始めから lead_in 秒後
    let lead = p.lead_in || 0;
    if (p.cue && lead > 0) {
      const c = Math.min(1.5, p.z_amp);
      d.lines.push(L(p, `; 合図: Zを${fmt(c, 1)}mm沈めて戻す（ここでブラウザの「合図」ボタンを押す）→ ${fmt(lead, 2)} 秒後にダンス開始`,
        `; cue: dip Z by ${fmt(c, 1)} mm and come back (press "Cue" in the browser now) -> dance starts in ${fmt(lead, 2)} s`));
      d.move(0, -c, 0.25);
      d.move(0, 0, 0.25);
      d.move(0, 0, lead - 0.5);
    } else if (lead > 0) {
      d.lines.push(L(p, `; 待ち ${fmt(lead, 2)} 秒`, `; wait ${fmt(lead, 2)} s`));
      d.move(0, 0, lead);
    }
    const t0 = d.t;
    const rng = mulberry32(p.seed || 1);
    const beat = 60 / p.bpm;
    const barTimes = [];
    p.seq.forEach((name, i) => {
      d.lines.push(`; bar ${i + 1}: ${name}`);
      barTimes.push(d.t - t0);
      MOVES[name].fn(d, beat, rng);
    });
    d.move(0, 0, 1.0);
    lines.push(...d.lines);
    lines.push('M400', p.accelAware
      ? L(p, `; 推定時間 ${fmt(d.t, 1)} s（台形加減速 ${fmt(p.acc, 0)} mm/s² で計算）/ 拍に間に合うよう縮めた移動 ${d.clipped} 個`,
          `; estimated ${fmt(d.t, 1)} s (trapezoidal accel ${fmt(p.acc, 0)} mm/s^2) / moves shortened to stay on the beat: ${d.clipped}`)
      : L(p, `; 推定時間 ${fmt(d.t, 1)} s（加速度は無視）/ 速度上限で上限で縮めた移動 ${d.clipped} 個`,
          `; estimated ${fmt(d.t, 1)} s (acceleration ignored) / moves shortened by the speed limit: ${d.clipped}`));
    // segs の時刻をダンス開始 = 0 に揃える
    const segs = d.segs.map((s) => Object.assign({}, s, { t0: s.t0 - t0, t1: s.t1 - t0 }));
    return { lines, segs, t: d.t, t0, clipped: d.clipped, barTimes, beat, end: d.t - t0 };
  }

  /** 出力の安全チェック。違反があれば Error を投げる（gen_dance.py の check と同じ） */
  function check(p, lines) {
    const F = FIGURES[p.figure];
    const xmin = p.x_base - p.x_amp, xmax = p.x_base + p.x_amp;
    const zmin = p.z_nom - p.z_amp, zmax = p.z_nom + Math.max(p.z_amp, p.setup ? F.setup_lift : 0);
    for (const ln of lines) {
      const code = ln.split(';')[0].trim();
      if (!code) continue;
      for (const bad of FORBIDDEN) if (code.startsWith(bad)) throw new Error(L(p, '禁止コマンド', 'Forbidden command') + `: ${ln}`);
      const parts = code.split(/\s+/);
      const w = {};
      for (const t of parts.slice(1)) w[t[0]] = t.slice(1);
      if (['M104', 'M140', 'M106'].includes(parts[0]) && parseFloat(w.S || '0') !== 0) throw new Error(L(p, 'ヒーター/ファンがON', 'Heater/fan ON') + `: ${ln}`);
      if (code.startsWith('G0') || code.startsWith('G1')) {
        if ('E' in w || 'Y' in w) throw new Error(L(p, 'E/Y を含む移動', 'Move with E/Y') + `: ${ln}`);
        if ('X' in w && !(xmin - 1e-6 <= +w.X && +w.X <= xmax + 1e-6)) throw new Error(L(p, 'X範囲外', 'X out of range') + `: ${ln}`);
        if ('Z' in w && !(zmin - 1e-6 <= +w.Z && +w.Z <= zmax + 1e-6)) throw new Error(L(p, 'Z範囲外', 'Z out of range') + `: ${ln}`);
        if ('F' in w && +w.F > p.x_feed + 1) throw new Error(L(p, '速度超過', 'Too fast') + `: ${ln}`);
        if (!p.setup && 'X' in w && 'Z' in w) {
          const dx = +w.X - p.x_base, dz = +w.Z - p.z_nom;
          if (Math.abs(dx) > envDx(F.env, dz) + 0.02) throw new Error(L(p, 'リンクの可動範囲外', 'Outside the linkage range') + ` (dx=${dx.toFixed(2)}, dz=${dz.toFixed(2)}): ${ln}`);
        }
      }
    }
  }

  /** ダンス開始からの時刻 tau [s] での (x, z)。segs は build() の結果 */
  function posAt(res, p, tau) {
    const segs = res.segs;
    if (!segs || !segs.length) return { x: p.x_base, z: p.z_nom };
    if (tau <= segs[0].t0) return { x: segs[0].xa, z: segs[0].za };
    let lo = 0, hi = segs.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (segs[m].t0 <= tau) lo = m; else hi = m - 1; }
    const s = segs[lo];
    if (tau >= s.t1) return { x: s.xb, z: s.zb };
    const dur = s.t1 - s.t0, tt = tau - s.t0;
    let u;
    if (s.v) {   // 台形加減速
      const d = Math.hypot(s.xb - s.xa, s.zb - s.za);
      const a = s.a, v = s.v, ta = Math.min(v / a, dur / 2);
      let sd;
      if (tt < ta) sd = 0.5 * a * tt * tt;
      else if (tt < dur - ta) sd = 0.5 * a * ta * ta + v * (tt - ta);
      else sd = d - 0.5 * a * (dur - tt) * (dur - tt);
      u = d > 0 ? clamp(sd / d, 0, 1) : 1;
    } else u = tt / dur;
    return { x: s.xa + (s.xb - s.xa) * u, z: s.za + (s.zb - s.za) * u };
  }

  root.A1Dance = { FIGURES, DEF_FEED, MOVES, MOVE_NAMES, ENV_MARGIN, envDx, build, check, validate, posAt, mulberry32, fmt };
})(typeof window !== 'undefined' ? window : globalThis);
