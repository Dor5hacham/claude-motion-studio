/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Brand motion kit: one set of motion rules turns a name, three colors, a mood and a font into four live assets, design tokens, a Remotion prompt and WebM recordings.
whenShown(document.getElementById('brandkit-root'), () => {
  const root = /** @type {HTMLElement} */ (document.getElementById('brandkit-root')); if (!root) return;
  const W = 960, H = 540, TAU = Math.PI * 2, LUT = 256, MAXN = 40, MAXT = 60, FPS = 60, BITRATE = 8000000;
  const STING = 3, STING_FIT = 2.85, STING_REST = 0.9, FADE = 0.35, LOOP = 4, GAP_IN = 0.3, GAP_OUT = 0.5, OUT_K = 0.8, TRAVEL_K = 1.25;
  const LIGHT = '#fbf9f4', DARK = '#0e0e13', MONO = '"Cascadia Mono", Consolas, monospace', MIN_SHAPE = 1.7, MIN_TEXT = 3;
  const TRACK = 10, WHO = 'Alex Rivera', ROLE = 'Head of design, ', FALLBACK = 'Your brand';
  /** @type {Record<string, {dur: number, ease: number[], stagger: number, hold: number, tex: string, shape: string}>} */
  const MOODS = {
    Calm: { dur: 900, ease: [0.45, 0.05, 0.25, 1], stagger: 110, hold: 2200, tex: 'grain', shape: 'circle' },
    Energetic: { dur: 360, ease: [0.2, 1.3, 0.3, 1], stagger: 35, hold: 1100, tex: 'glow', shape: 'slash' },
    Playful: { dur: 600, ease: [0.34, 1.56, 0.64, 1], stagger: 70, hold: 1500, tex: 'none', shape: 'round' },
    Technical: { dur: 420, ease: [0.83, 0, 0.17, 1], stagger: 30, hold: 1600, tex: 'glow', shape: 'square' },
    Luxurious: { dur: 1300, ease: [0.76, 0, 0.24, 1], stagger: 150, hold: 2600, tex: 'grain', shape: 'diamond' },
  };
  /** @type {[string, string, string, string][]} */
  const PRESETS = [['Harbor', '#0e1a2b', '#2bc4e6', '#f4efe6'], ['Ember', '#1a0f0c', '#ff5a36', '#ffb020'], ['Orchard', '#f4efe6', '#2f6b4f', '#ff7a59'], ['Pop', '#ff5a36', '#1d1b3a', '#fff1c1'], ['Gilded', '#101014', '#c9a45c', '#efe8dc']];
  /** @type {[string, string, number, string][]} */
  const FONTS = [
    ['Bahnschrift', 'Bahnschrift, "DIN Alternate", "Segoe UI", sans-serif', 700, 'Bahnschrift, "DIN Alternate", "Segoe UI", sans-serif'],
    ['Segoe UI', '"Segoe UI", system-ui, -apple-system, sans-serif', 700, '"Segoe UI", system-ui, -apple-system, sans-serif'],
    ['Georgia', 'Georgia, "Times New Roman", serif', 700, 'Georgia, "Times New Roman", serif'],
    ['Consolas', 'Consolas, "Cascadia Mono", Menlo, monospace', 700, 'Consolas, "Cascadia Mono", Menlo, monospace'],
    ['Impact', 'Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif', 400, '"Segoe UI", system-ui, -apple-system, sans-serif'],
  ];
  const TEX = {
    grain: ['Film grain over every frame', 'animated film grain, 12 to 16% opacity in overlay blend mode'],
    glow: ['Glow on the mark, type and lines', 'a soft glow in the primary color (shadow blur 10 to 30 px) on the mark, type and lines'],
    none: ['Flat color, no texture', 'none, flat color only'],
  };
  const SHAPE_NAME = { circle: 'circle', slash: 'slanted slab', round: 'rounded square', square: 'square', diamond: 'diamond' };
  const MARK_TXT = {
    circle: 'a primary ring stroke sweeps 360 degrees, the disc fills out from the center, the initial rises into it, and an accent dot swings onto a thin orbit',
    slash: 'a slanted primary slab shoots in from the left with three accent speed lines, a slanted accent slab follows behind it, and the slanted initial lands from 150% scale',
    round: 'a rounded primary square scales up from 0 while it turns 35 degrees into place, an accent dot pops onto its top right corner, then the initial pops in',
    square: 'a primary square outline draws itself edge by edge, the fill rises from the bottom and reveals the initial, an accent scan line crosses it, and four accent corner brackets close in',
    diamond: 'a thin accent diamond outline traces itself, a primary diamond grows inside it, the initial fades in from 110% scale, and two accent hairlines reach out to the sides',
  };
  const LETTER_TXT = {
    circle: 'each letter fades in and rises 24 px', slash: 'each letter slides up into a mask from below the baseline', round: 'each letter scales up from 0 on its baseline',
    square: 'the letters are typed one by one behind an accent block cursor', diamond: 'each letter fades in while {track} px of extra letter spacing closes to 0',
  };
  const WIPE_TXT = {
    circle: 'a curtain with a soft curved top edge rises from the bottom (it falls from the top on the way back)',
    slash: 'a slanted edge sweeps from left to right (right to left on the way back)',
    round: 'a 9 x 5 grid of circles grows from the top left corner and merges (from the top right on the way back)',
    square: 'a 12 x 7 grid of tiles grows column by column from the left (from the right on the way back)',
    diamond: 'a vertical split opens from the center (a horizontal split on the way back)',
  };
  const LOOP_TXT = {
    circle: 'five large soft glows in the primary and accent colors drift on closed orbits behind seven thin rings that breathe',
    slash: 'wide slanted bands drift 240 px per loop, slanted primary dashes of mixed lengths race right 1280 px per loop (one full pattern), even accent dashes run left 640 px per loop, thin streaks cross at two speeds, and a soft light sweeps across twice',
    round: 'a 9 x 5 grid of primary circles, accent rounded squares and thin rings bobs in a diagonal wave, and the squares turn a quarter turn per loop',
    square: 'a 60 px grid whose dots swell in a ripple from the center twice per loop, a scan line that crosses once, accent packets that travel along three rows, and a frame counter',
    diamond: 'two rosettes of thin accent ellipses (12 and 8) turn in opposite directions by one symmetry step per loop inside a thin frame, with a soft primary sheen circling behind them',
  };

  const S = { name: 'Northwind', tag: 'Built for the long haul', c: [PRESETS[0][1], PRESETS[0][2], PRESETS[0][3]], mood: 'Energetic', font: 0, preset: 0 };
  const R = { D: 0, S: 0, Hd: 0, over: 0, exit: [0, 0, 0, 1], tex: 'none', shape: 'slash' };
  const K = { base: '', prim: '', acc: '', ink: '', inkP: '', accP: '', base2: '', bar: '', tagC: '', dark: true };
  const F = { name: '', tag: '', init: '', ltName: '', ltTitle: '', label: '', mono: '' };
  const LAY = { stack: false, M: 150, ch: 'N', initDy: 0, n: 0, chars: /** @type {string[]} */ ([]), lx: new Float32Array(MAXN + 1), nx: 0, ny: 0, nw: 0, size: 0, cap: 0, track: 0, tag: '', tx: 0, ty: 0, mx: 0, my: 0 };
  const ST = { D: 1, S: 0, m0: 0, mv0: 0, n0: 0, Ls: 0, t0: 0, end: 0 };
  const LT = { title: '', x: 0, y: 366, nh: 60, th: 42, nw: 0, tw: 0, ncap: 0, tcap: 0, nbw: 0, tbw: 0, mx: 0, my: 0, ms: 0, h1: 0, Do: 0, dur: 1 };
  const TR = { travel: 0, Tw: 0, hold: 0, dur: 1 };
  const LIN = new Float32Array(LUT + 1), LOUT = new Float32Array(LUT + 1);
  const SQ = [-1, -1, 1, -1, 1, 1, -1, 1], DI = [0, -1, 1, 0, 0, 1, -1, 0], PACKET_ROWS = [2, 5, 7];
  const RAIL_A = [110, 40, 76, 26, 118, 48, 88, 34], RAIL_B = [60, 60, 60, 60, 60, 60, 60, 60], RAIL_S = [220, 0, 90, 0, 260, 0, 140, 0];
  const FRAMES = Array.from({ length: LOOP * FPS }, (_, i) => 'FRAME ' + String(i).padStart(3, '0') + ' / ' + LOOP * FPS);
  const meas = /** @type {CanvasRenderingContext2D} */ (document.createElement('canvas').getContext('2d'));
  const canvas = () => document.createElement('canvas');
  const glowP = canvas(), glowA = canvas(), grain = canvas(), back = canvas();

  const clamp1 = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const mixN = (a, b, k) => a + (b - a) * k;
  const hexRgb = s => { const n = parseInt(s.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgbHex = c => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
  const lin = v => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
  const lum = s => { const c = hexRgb(s); return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const mix = (a, b, k) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex([0, 1, 2].map(i => x[i] + (y[i] - x[i]) * k)); };
  const onColor = s => contrast(s, LIGHT) >= contrast(s, DARK) ? LIGHT : DARK;
  function ensure(c, bg, min) {
    const ink = onColor(bg); let out = c;
    for (let i = 1; i <= 10 && contrast(out, bg) < min; i++) out = mix(c, ink, i * 0.1);
    return out;
  }
  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  const bz = (a, b, t) => { const u = 1 - t; return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t; };
  const dbz = (a, b, t) => { const u = 1 - t; return 3 * u * u * a + 6 * u * t * (b - a) + 3 * t * t * (1 - b); };
  function solveT(x1, x2, x) {
    let t = x;
    for (let i = 0; i < 8; i++) { const e = bz(x1, x2, t) - x, d = dbz(x1, x2, t); if (Math.abs(e) < 1e-7) return t; if (Math.abs(d) < 1e-6) break; t -= e / d; if (t < 0 || t > 1) break; }
    let lo = 0, hi = 1; t = x;
    for (let i = 0; i < 40; i++) { const v = bz(x1, x2, t); if (Math.abs(v - x) < 1e-7) return t; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    return t;
  }
  function fillLut(lut, p) { for (let i = 0; i <= LUT; i++) lut[i] = bz(p[1], p[3], solveT(p[0], p[2], i / LUT)); }
  function overshoot(p) { let hi = 1; for (let i = 0; i <= 200; i++) hi = Math.max(hi, bz(p[1], p[3], i / 200)); return hi - 1; }
  const look = (lut, x) => { if (x <= 0) return 0; if (x >= 1) return 1; const f = x * LUT, i = f | 0; return lut[i] + (lut[i + 1] - lut[i]) * (f - i); };
  const ein = (t, a, d) => look(LIN, (t - a) / d);
  const eout = (t, a, d) => look(LOUT, (t - a) / d);
  const bez = p => `cubic-bezier(${p.map(v => +v.toFixed(3)).join(', ')})`;
  const shownName = () => S.name.trim() || FALLBACK;
  const fr = s => +(s * FPS).toFixed(1);
  const snap = s => Math.ceil(s * FPS - 1e-6) / FPS;

  function colors() {
    const b = S.c[0];
    K.base = b; K.ink = onColor(b); K.dark = K.ink === LIGHT;
    K.prim = ensure(S.c[1], b, MIN_SHAPE); K.acc = ensure(S.c[2], b, MIN_SHAPE);
    K.inkP = onColor(K.prim); K.accP = ensure(K.acc, K.prim, MIN_SHAPE);
    K.base2 = mix(b, K.ink, 0.07); K.bar = mix(b, K.ink, 0.1);
    K.tagC = contrast(K.acc, b) >= MIN_TEXT ? K.acc : mix(K.ink, b, 0.2);
  }
  function layoutSting() {
    const f = FONTS[S.font], name = shownName(), chars = [...name].slice(0, MAXN), tag = S.tag.trim().slice(0, MAXT);
    meas.font = `${f[2]} 100px ${f[1]}`;
    const w100 = Math.max(1, meas.measureText(chars.join('')).width);
    let M = 150, stack = false, size = Math.min(104, (W - 144 - M) / w100 * 100);
    if (size < 60) { stack = true; M = 120; size = Math.min(96, (W - 100) / w100 * 100); }
    F.name = `${f[2]} ${size.toFixed(1)}px ${f[1]}`; meas.font = F.name;
    Object.assign(LAY, { n: chars.length, chars, stack, M, size, tag });
    for (let i = 0; i <= LAY.n; i++) LAY.lx[i] = meas.measureText(chars.slice(0, i).join('')).width;
    LAY.nw = LAY.lx[LAY.n]; LAY.cap = meas.measureText('H').actualBoundingBoxAscent || size * 0.7;
    meas.font = `400 100px ${f[3]}`;
    const tmax = stack ? W - 100 : W - 144 - M, ts = tag ? Math.max(12, Math.min(30, tmax / Math.max(1, meas.measureText(tag).width) * 100)) : 0;
    F.tag = `400 ${ts.toFixed(1)}px ${f[3]}`; meas.font = F.tag;
    const tw = tag ? meas.measureText(tag).width : 0, gap = tag ? 22 : 0, blockH = LAY.cap + (tag ? gap + ts * 0.75 : 0);
    if (!stack) {
      const total = M + 44 + Math.max(LAY.nw, tw), x0 = (W - total) / 2, top = (H - blockH) / 2;
      Object.assign(LAY, { mx: x0 + M / 2, my: H / 2, nx: x0 + M + 44, ny: top + LAY.cap, tx: x0 + M + 44 });
    } else {
      const top = (H - (M + 40 + blockH)) / 2;
      Object.assign(LAY, { mx: W / 2, my: top + M / 2, nx: (W - LAY.nw) / 2, ny: top + M + 40 + LAY.cap, tx: (W - tw) / 2 });
    }
    LAY.ty = LAY.ny + gap + ts * 0.75;
    LAY.track = Math.max(0, Math.min(TRACK, stack ? ((W - LAY.nw) / 2 - 30) / Math.max(1, (LAY.n - 1) / 2) : (W - 40 - LAY.nx - LAY.nw) / Math.max(1, LAY.n - 1)));
    LAY.ch = (chars[0] || 'N').toUpperCase();
    F.init = `${f[2]} ${Math.round(LAY.M * 0.52)}px ${f[1]}`; meas.font = F.init;
    const im = meas.measureText(LAY.ch); LAY.initDy = (im.actualBoundingBoxAscent - im.actualBoundingBoxDescent) / 2;
  }
  function timeSting() {
    const D = R.D, Sg = R.S, n = Math.max(1, LAY.n), Ls = Math.min(Sg * 0.4, 0.5 / n);
    const m0 = 0.1, mv0 = m0 + D * 0.7 + 2 * Sg, n0 = mv0 + D * 0.25, t0 = n0 + D * 0.45 + (n - 1) * Ls;
    const end = LAY.tag ? t0 + D : n0 + (n - 1) * Ls + D, k = Math.min(1, STING_FIT / end);
    Object.assign(ST, { D: D * k, S: Sg * k, m0: m0 * k, mv0: mv0 * k, n0: n0 * k, Ls: Ls * k, t0: t0 * k, end: end * k });
  }
  function layoutLT() {
    const f = FONTS[S.font], maxW = W - 128 - 88;
    LT.title = ROLE + shownName();
    meas.font = `${f[2]} 100px ${f[1]}`; const ns = Math.min(40, (maxW - 48) / Math.max(1, meas.measureText(WHO).width) * 100);
    meas.font = `400 100px ${f[3]}`; const ts = Math.max(12, Math.min(24, (maxW - 40) / Math.max(1, meas.measureText(LT.title).width) * 100));
    F.ltName = `${f[2]} ${ns.toFixed(1)}px ${f[1]}`; F.ltTitle = `400 ${ts.toFixed(1)}px ${f[3]}`; F.label = `600 17px ${f[3]}`; F.mono = `600 13px ${MONO}`;
    meas.font = F.ltName; const nm = meas.measureText(WHO); LT.nw = nm.width; LT.ncap = nm.actualBoundingBoxAscent;
    meas.font = F.ltTitle; const tm = meas.measureText(LT.title); LT.tw = tm.width; LT.tcap = meas.measureText('H').actualBoundingBoxAscent;
    LT.x = 64 + 88; LT.nbw = LT.nw + 48; LT.tbw = LT.tw + 40; LT.mx = 64 + 36; LT.my = LT.y + (LT.nh + LT.th) / 2; LT.ms = 72 / LAY.M;
    LT.Do = R.D * OUT_K; LT.h1 = GAP_IN + 4 * R.S + R.D + R.Hd; LT.dur = snap(LT.h1 + 4 * R.S + LT.Do + GAP_OUT);
    TR.travel = R.D * TRAVEL_K; TR.Tw = TR.travel + 2 * R.S; TR.hold = Math.max(0.7, R.Hd * 0.5); TR.dur = snap(2 * (TR.hold + TR.Tw));
  }
  function paintGlow(cv, color) {
    cv.width = cv.height = 256; const g = cv.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, color); gr.addColorStop(0.45, color + '66'); gr.addColorStop(1, color + '00');
    g.clearRect(0, 0, 256, 256); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }
  function paintGrain() {
    grain.width = 480; grain.height = 270; const g = grain.getContext('2d'), img = g.createImageData(480, 270), d = img.data, r = rng(4242);
    for (let i = 0; i < d.length; i += 4) { const v = r() * 255; d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255; }
    g.putImageData(img, 0, 0);
  }
  function paintBack() {
    back.width = W; back.height = H; const g = back.getContext('2d'), r = rng(77);
    g.filter = 'none'; g.fillStyle = K.base; g.fillRect(0, 0, W, H);
    g.filter = 'blur(16px)';
    g.fillStyle = K.base2; g.fillRect(-40, H * 0.64, W + 80, H);
    g.globalAlpha = 0.6; g.drawImage(glowP, 470, -200, 700, 700); g.globalAlpha = 0.4; g.drawImage(glowA, -140, 20, 460, 460);
    for (let i = 0; i < 10; i++) { g.globalAlpha = 0.12 + r() * 0.16; g.fillStyle = i % 2 ? K.acc : K.prim; g.beginPath(); g.arc(r() * W, r() * H * 0.55, 12 + r() * 30, 0, TAU); g.fill(); }
    g.filter = 'none'; g.globalAlpha = 1;
    const sc = g.createLinearGradient(0, 300, 0, H); sc.addColorStop(0, K.base + '00'); sc.addColorStop(1, K.base + 'cc');
    g.fillStyle = sc; g.fillRect(0, 300, W, H - 300);
  }
  function derive() {
    const m = MOODS[S.mood];
    R.D = m.dur / 1000; R.S = m.stagger / 1000; R.Hd = m.hold / 1000; R.tex = m.tex; R.shape = m.shape;
    R.exit = [1 - m.ease[2], 1 - m.ease[3], 1 - m.ease[0], 1 - m.ease[1]];
    fillLut(LIN, m.ease); fillLut(LOUT, R.exit); R.over = overshoot(m.ease);
    colors(); layoutSting(); timeSting(); layoutLT();
    paintGlow(glowP, K.prim); paintGlow(glowA, K.acc); paintBack();
    write();
  }

  function reset(g) { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.shadowBlur = 0; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineCap = 'butt'; g.lineJoin = 'miter'; }
  function glow(g, color, blur) { if (R.tex !== 'glow') return; g.shadowColor = color; g.shadowBlur = blur * (K.dark ? 1 : 0.5) * g.canvas.width / W; }
  let grainN = 0;
  function texture(g) {
    if (R.tex !== 'grain') return;
    grainN = (grainN + 1) % 1000; const ox = grainN * 37 % 64, oy = grainN * 23 % 36;
    g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = K.dark ? 0.16 : 0.12; g.drawImage(grain, -ox, -oy, W + 64, H + 36); g.restore();
  }
  function shapePath(g, kind, x, y, r) {
    if (kind === 'circle') { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
    else if (kind === 'slash') { const s = r * 0.32; g.moveTo(x - r * 0.72 + s, y - r); g.lineTo(x + r * 0.72 + s, y - r); g.lineTo(x + r * 0.72 - s, y + r); g.lineTo(x - r * 0.72 - s, y + r); g.closePath(); }
    else if (kind === 'round') g.roundRect(x - r, y - r, 2 * r, 2 * r, r * 0.42);
    else if (kind === 'square') g.rect(x - r, y - r, 2 * r, 2 * r);
    else { g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); }
  }
  function trace(g, P, r, f) {
    const e = clamp1(f) * 4; g.beginPath(); g.moveTo(P[0] * r, P[1] * r);
    for (let i = 0; i < 4 && i < e; i++) { const j = (i + 1) % 4, k = Math.min(1, e - i); g.lineTo(mixN(P[i * 2], P[j * 2], k) * r, mixN(P[i * 2 + 1], P[j * 2 + 1], k) * r); }
    if (e >= 4) g.closePath();
    g.stroke();
  }
  const part = (t, i) => ein(t, ST.m0 + i * ST.S, ST.D);
  function initial(g, a, color, dy) {
    if (a <= 0) return;
    g.globalAlpha = Math.min(1, a); g.fillStyle = color; g.font = F.init; g.textAlign = 'center';
    g.fillText(LAY.ch, 0, LAY.initDy + dy); g.textAlign = 'left'; g.globalAlpha = 1;
  }

  function markCircle(g, t) {
    const r = LAY.M / 2, p0 = part(t, 0), p1 = part(t, 1), p2 = part(t, 2), p3 = part(t, 3);
    if (p3 > 0) {
      const a = -Math.PI / 2 + TAU * (0.125 - 0.6 * (1 - p3)), o = r * 1.32;
      g.globalAlpha = Math.min(1, p3) * 0.35; g.strokeStyle = K.ink; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, o, 0, TAU); g.stroke(); g.globalAlpha = 1;
      g.fillStyle = K.acc; g.beginPath(); g.arc(Math.cos(a) * o, Math.sin(a) * o, r * 0.13, 0, TAU); g.fill();
    }
    if (p0 > 0) { g.strokeStyle = K.prim; g.lineWidth = r * 0.12; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, r * 0.92, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, p0)); g.stroke(); g.lineCap = 'butt'; }
    if (p1 > 0) { g.fillStyle = K.prim; g.beginPath(); g.arc(0, 0, r * 0.98 * Math.min(1, p1), 0, TAU); g.fill(); }
    initial(g, p2, K.inkP, (1 - Math.min(1, p2)) * r * 0.3);
  }
  function markSlash(g, t) {
    const r = LAY.M / 2, p0 = part(t, 0), p1 = part(t, 1), p2 = part(t, 2);
    if (p0 > 0 && p0 < 1) {
      const len = r * 2.2 * (1 - p0) * Math.min(1, p0 * 5), x0 = -r * 1.05 - (1 - p0) * r * 2.6;
      g.fillStyle = K.acc; g.globalAlpha = 0.85; for (let i = 0; i < 3; i++) g.fillRect(x0 - len, -r * 0.55 + i * r * 0.55, len, r * 0.07); g.globalAlpha = 1;
    }
    if (p1 > 0) { g.globalAlpha = Math.min(1, p1 * 3); g.fillStyle = K.acc; g.beginPath(); shapePath(g, 'slash', r * 0.34 - (1 - p1) * r * 2.6, r * 0.18, r * 0.94); g.fill(); }
    if (p0 > 0) { g.globalAlpha = Math.min(1, p0 * 3); g.fillStyle = K.prim; g.beginPath(); shapePath(g, 'slash', -(1 - p0) * r * 2.6, 0, r); g.fill(); }
    g.globalAlpha = 1;
    if (p2 > 0) { g.save(); g.transform(1, 0, -0.24, 1, 0, 0); const s = 1 + (1 - Math.min(1, p2)) * 0.5; g.scale(s, s); initial(g, p2, K.inkP, 0); g.restore(); }
  }
  function markRound(g, t) {
    const r = LAY.M / 2, p0 = part(t, 0), p1 = part(t, 1), p2 = part(t, 2);
    if (p0 > 0) { g.save(); g.rotate((1 - p0) * -0.6); g.scale(p0, p0); g.fillStyle = K.prim; g.beginPath(); g.roundRect(-r, -r, 2 * r, 2 * r, r * 0.44); g.fill(); g.restore(); }
    if (p1 > 0) { g.fillStyle = K.acc; g.beginPath(); g.arc(r * 0.86, -r * 0.86, r * 0.3 * p1, 0, TAU); g.fill(); }
    if (p2 > 0) { g.save(); g.scale(p2, p2); initial(g, 1, K.inkP, 0); g.restore(); }
  }
  function markSquare(g, t) {
    const r = LAY.M / 2, p0 = part(t, 0), p1 = part(t, 1), p2 = part(t, 2), p3 = part(t, 3);
    if (p1 > 0) { const h = 2 * r * Math.min(1, p1); g.save(); g.beginPath(); g.rect(-r, r - h, 2 * r, h); g.clip(); g.fillStyle = K.prim; g.fillRect(-r, -r, 2 * r, 2 * r); initial(g, 1, K.inkP, 0); g.restore(); }
    if (p0 > 0) { g.strokeStyle = K.prim; g.lineWidth = r * 0.08; g.lineCap = 'square'; trace(g, SQ, r, p0); g.lineCap = 'butt'; }
    if (p2 > 0 && p2 < 1) { g.fillStyle = K.acc; g.globalAlpha = 1 - p2; g.fillRect(-r * 1.1, -r + 2 * r * p2, r * 2.2, 3); g.globalAlpha = 1; }
    if (p3 > 0) {
      const d = r * (1.24 + 0.4 * (1 - Math.min(1, p3))), l = r * 0.28;
      g.strokeStyle = K.acc; g.lineWidth = r * 0.05; g.globalAlpha = Math.min(1, p3); g.beginPath();
      for (let i = 0; i < 4; i++) { const sx = SQ[i * 2], sy = SQ[i * 2 + 1]; g.moveTo(sx * d, sy * (d - l)); g.lineTo(sx * d, sy * d); g.lineTo(sx * (d - l), sy * d); }
      g.stroke(); g.globalAlpha = 1;
    }
  }
  function markDiamond(g, t, mv) {
    const r = LAY.M / 2 * 1.12, p0 = part(t, 0), p1 = part(t, 1), p2 = part(t, 2), p3 = part(t, 3);
    const l = r * 1.4 * Math.min(1, p3) * (1 - mv);
    if (l > 1) { g.fillStyle = K.acc; g.fillRect(r + 16, -0.75, l, 1.5); g.fillRect(-r - 16 - l, -0.75, l, 1.5); }
    if (p1 > 0) { g.globalAlpha = Math.min(1, p1); g.fillStyle = K.prim; g.beginPath(); shapePath(g, 'diamond', 0, 0, r * (0.56 + 0.24 * Math.min(1, p1))); g.fill(); g.globalAlpha = 1; }
    if (p0 > 0) { g.strokeStyle = K.acc; g.lineWidth = 2; g.lineJoin = 'miter'; trace(g, DI, r, p0); }
    if (p2 > 0) { g.save(); const s = 0.78 * (1 + 0.1 * (1 - Math.min(1, p2))); g.scale(s, s); initial(g, p2, K.inkP, 0); g.restore(); }
  }
  const MARK = { circle: markCircle, slash: markSlash, round: markRound, square: markSquare, diamond: markDiamond };

  function letter(g, i, p) {
    const sh = R.shape, x = LAY.nx + LAY.lx[i], y = LAY.ny, c = LAY.chars[i], q = Math.min(1, p);
    if (sh === 'circle') { g.globalAlpha = q; g.fillText(c, x, y + (1 - p) * 24); }
    else if (sh === 'slash') g.fillText(c, x, y + (1 - p) * LAY.size * 1.1);
    else if (sh === 'round') { const w = (LAY.lx[i + 1] - LAY.lx[i]) / 2; g.save(); g.translate(x + w, y); g.scale(p, p); g.fillText(c, -w, 0); g.restore(); }
    else if (sh === 'square') g.fillText(c, x, y);
    else { g.globalAlpha = q; g.fillText(c, x + (i - (LAY.stack ? (LAY.n - 1) / 2 : 0)) * LAY.track * (1 - p), y); }
    g.globalAlpha = 1;
  }
  function stingName(g, t) {
    let last = -1;
    g.save(); g.font = F.name; g.fillStyle = K.ink; glow(g, K.prim, 16);
    if (R.shape === 'slash') { g.beginPath(); g.rect(LAY.nx - 30, LAY.ny - LAY.size * 1.1, LAY.nw + 60, LAY.size * 1.4); g.clip(); }
    for (let i = 0; i < LAY.n; i++) { const p = ein(t, ST.n0 + i * ST.Ls, ST.D); if (p <= 0) break; last = i; letter(g, i, p); }
    g.restore();
    if (R.shape !== 'square' || t < ST.n0 - 0.25 || t > ST.end + 0.4) return;
    if (last >= LAY.n - 1 && Math.floor(t * 4) % 2) return;
    g.fillStyle = K.acc; g.fillRect(LAY.nx + LAY.lx[last + 1] + 6, LAY.ny - LAY.cap, LAY.size * 0.42, LAY.cap);
  }
  function stingTag(g, t) {
    if (!LAY.tag) return; const p = ein(t, ST.t0, ST.D); if (p <= 0) return;
    const sl = R.shape === 'slash';
    g.font = F.tag; g.fillStyle = K.tagC; g.globalAlpha = Math.min(1, p);
    g.fillText(LAY.tag, LAY.tx - (sl ? (1 - p) * 40 : 0), LAY.ty + (sl ? 0 : (1 - p) * 14)); g.globalAlpha = 1;
  }
  function drawSting(g, t) {
    reset(g); g.fillStyle = K.base; g.fillRect(0, 0, W, H);
    const mv = ein(t, ST.mv0, ST.D), mc = Math.min(1, mv), x = mixN(W / 2, LAY.mx, mv), y = mixN(H / 2, LAY.my, mv), s = 1.12 - 0.12 * mc;
    g.globalAlpha = 0.2 * clamp1(part(t, 0) * 2); g.drawImage(glowP, x - 380, y - 380, 760, 760); g.globalAlpha = 1;
    g.save(); g.translate(x, y); g.scale(s, s); glow(g, K.prim, 28); MARK[R.shape](g, t, mc); g.restore();
    stingName(g, t); stingTag(g, t); texture(g);
  }
  function stingPreview(g, t) {
    const u = t % (STING + STING_REST), f = (u - (STING + STING_REST - FADE)) / FADE;
    drawSting(g, Math.min(u, STING));
    if (f > 0) { g.globalAlpha = Math.min(1, f); g.fillStyle = K.base; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }

  const ltAmt = (t, i) => t < LT.h1 ? ein(t, GAP_IN + i * R.S, R.D) : 1 - eout(t, LT.h1 + (4 - i) * R.S, LT.Do);
  function barPath(g, x, y, w, h) {
    const sh = R.shape; g.beginPath();
    if (w <= 0) return;
    if (sh === 'slash') { const s = h * 0.28; g.moveTo(x + s, y); g.lineTo(x + w + s, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); }
    else g.roundRect(x, y, w, h, sh === 'round' ? Math.min(h / 2, w / 2) : sh === 'circle' ? Math.min(8, w / 2) : 0);
  }
  function capMark(g, x, y, h, p) {
    if (p <= 0.02) return;
    const sh = R.shape; g.fillStyle = K.acc; g.beginPath();
    if (sh === 'round') g.arc(x + 16, y + h / 2, 7 * Math.min(1, p), 0, TAU);
    else if (sh === 'slash') { const s = h * 0.28; g.moveTo(x + s + 8, y); g.lineTo(x + s + 20, y); g.lineTo(x + 20, y + h); g.lineTo(x + 8, y + h); g.closePath(); }
    else g.rect(x + 6, y, 6, h);
    g.fill();
  }
  function ltBars(g, nb, nt, tb, tt) {
    const x = LT.x, y = LT.y, nh = LT.nh, th = LT.th;
    if (tb > 0.001) { g.fillStyle = K.bar; g.globalAlpha = 0.94; barPath(g, x, y + nh, LT.tbw * tb, th); g.fill(); g.globalAlpha = 1; }
    if (tt > 0.001) {
      g.save(); barPath(g, x, y + nh, LT.tbw * Math.max(0, tb), th); g.clip(); g.globalAlpha = Math.min(1, tt);
      g.font = F.ltTitle; g.fillStyle = K.ink; g.fillText(LT.title, x + 20 - (1 - tt) * 24, y + nh + th / 2 + LT.tcap / 2); g.restore();
    }
    if (nb > 0.001) { g.save(); glow(g, K.prim, 18); g.fillStyle = K.prim; barPath(g, x, y, LT.nbw * nb, nh); g.fill(); g.restore(); capMark(g, x + LT.nbw * nb, y, nh, nb); }
    if (nt > 0.001) {
      g.save(); barPath(g, x, y, LT.nbw * Math.max(0, nb), nh); g.clip(); g.globalAlpha = Math.min(1, nt);
      g.font = F.ltName; g.fillStyle = K.inkP; g.fillText(WHO, x + 24 - (1 - nt) * 36, y + nh / 2 + LT.ncap / 2); g.restore();
    }
  }
  function ltLine(g, nb, nt, tb, tt) {
    const x = LT.x, y = LT.y;
    g.font = F.ltName; g.fillStyle = K.ink; g.globalAlpha = clamp1(nt); g.fillText(WHO, x + (1 - nt) * 20, y + LT.nh / 2 + LT.ncap / 2 + 2);
    g.globalAlpha = clamp1(nb * 2); g.fillStyle = K.acc; g.fillRect(x, y + LT.nh - 1, Math.max(LT.nbw, LT.tbw) * Math.max(0, nb), 1.5);
    g.font = F.ltTitle; g.fillStyle = K.tagC; g.globalAlpha = clamp1(tt) * clamp1(tb * 2); g.fillText(LT.title, x, y + LT.nh + LT.th / 2 + LT.tcap / 2 + 4); g.globalAlpha = 1;
  }
  function brackets(g, p) {
    if (p <= 0.01) return;
    const x0 = LT.x - 12, y0 = LT.y - 12, x1 = LT.x + Math.max(LT.nbw, LT.tbw) + 24, y1 = LT.y + LT.nh + LT.th + 12, l = 16 * Math.min(1, p);
    g.strokeStyle = K.acc; g.lineWidth = 2; g.globalAlpha = Math.min(1, p); g.beginPath();
    g.moveTo(x0, y0 + l); g.lineTo(x0, y0); g.lineTo(x0 + l, y0); g.moveTo(x1 - l, y0); g.lineTo(x1, y0); g.lineTo(x1, y0 + l);
    g.moveTo(x1, y1 - l); g.lineTo(x1, y1); g.lineTo(x1 - l, y1); g.moveTo(x0 + l, y1); g.lineTo(x0, y1); g.lineTo(x0, y1 - l);
    g.stroke(); g.globalAlpha = 1;
  }
  function drawLT(g, t) {
    reset(g); const ph = TAU * t / LT.dur;
    g.drawImage(back, -24 + 14 * Math.cos(ph), -14 + 8 * Math.sin(ph), W + 48, H + 28);
    const m = ltAmt(t, 0), nb = ltAmt(t, 1), nt = ltAmt(t, 2), tb = ltAmt(t, 3), tt = ltAmt(t, 4);
    if (m > 0.001) { g.save(); g.translate(LT.mx, LT.my); g.scale(m * LT.ms, m * LT.ms); glow(g, K.prim, 14); MARK[R.shape](g, 99, 1); g.restore(); }
    if (R.shape === 'diamond') ltLine(g, nb, nt, tb, tt); else ltBars(g, nb, nt, tb, tt);
    if (R.shape === 'square') brackets(g, Math.min(nb, tb));
    texture(g);
  }

  function frameA(g, t) {
    const f = Math.sin(TAU * t / TR.dur), sh = R.shape;
    g.fillStyle = K.base; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.25; g.drawImage(glowP, 330, -170, 780, 780); g.globalAlpha = 1;
    g.fillStyle = K.prim; g.beginPath(); shapePath(g, sh, 690, 262 + f * 10, 168); g.fill();
    g.strokeStyle = K.acc; g.lineWidth = 6; g.beginPath(); shapePath(g, sh, 852 - f * 8, 432, 50); g.stroke();
    g.fillStyle = K.ink; g.beginPath(); g.roundRect(88, 214, 300, 34, 4); g.fill();
    g.globalAlpha = 0.4; g.beginPath(); g.roundRect(88, 272, 240, 12, 3); g.roundRect(88, 296, 190, 12, 3); g.fill(); g.globalAlpha = 1;
    g.font = F.label; g.fillStyle = K.tagC; g.fillText('SCENE 01', 88, 180);
  }
  function frameB(g, t) {
    const ph = TAU * t / TR.dur, sh = R.shape;
    g.fillStyle = K.prim; g.fillRect(0, 0, W, H);
    g.fillStyle = K.base; g.beginPath(); g.roundRect(84, 104, 400, 332, sh === 'round' ? 28 : sh === 'circle' ? 14 : 0); g.fill();
    g.fillStyle = K.acc; g.beginPath(); shapePath(g, sh, 196, 222 + Math.sin(ph) * 6, 54); g.fill();
    g.fillStyle = K.ink; g.beginPath(); g.roundRect(128, 318, 250, 22, 3); g.fill();
    g.globalAlpha = 0.4; g.beginPath(); g.roundRect(128, 356, 300, 10, 3); g.roundRect(128, 376, 220, 10, 3); g.fill();
    g.globalAlpha = 0.24; g.fillStyle = K.inkP; g.beginPath();
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i !== 2 || j !== 1) shapePath(g, sh, 600 + i * 82, 168 + j * 82 + Math.sin(ph + i * 0.7 + j) * 4, 20);
    g.fill(); g.globalAlpha = 1;
    g.fillStyle = K.accP; g.beginPath(); shapePath(g, sh, 764, 250 + Math.sin(ph + 2.4) * 4, 20); g.fill();
    g.font = F.label; g.fillStyle = K.inkP; g.fillText('SCENE 02', 600, 112);
  }
  function wipeDots(g, u, D) {
    const c = 120, R0 = c * 0.76, cols = 9, rows = 5, oy = (H - (rows - 1) * c) / 2;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const r = ein(u, (i + j) / (cols + rows - 2) * D * 0.48, D * 0.52) * R0;
      if (r > 0.5) { const x = i * c, y = oy + j * c; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
    }
  }
  function wipeTiles(g, u, D) {
    const cols = 12, rows = 7, cw = W / cols, ch = H / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const s = Math.min(1, ein(u, i / (cols - 1) * D * 0.5 + (j % 2) * D * 0.06, D * 0.44));
      if (s > 0.01) g.rect(i * cw + cw * (1 - s) / 2, j * ch + ch * (1 - s) / 2, cw * s + 0.6, ch * s + 0.6);
    }
  }
  function wipePath(g, u, dir) {
    const sh = R.shape, D = TR.travel;
    g.save();
    if (dir < 0 && sh === 'circle') { g.translate(0, H); g.scale(1, -1); } else if (dir < 0 && sh !== 'diamond') { g.translate(W, 0); g.scale(-1, 1); }
    if (sh === 'circle') { const p = ein(u, 0, D), y = H + 70 - p * (H + 180); g.moveTo(-10, H + 10); g.lineTo(-10, y + 50); g.quadraticCurveTo(W / 2, y - 50, W + 10, y + 50); g.lineTo(W + 10, H + 10); g.closePath(); }
    else if (sh === 'slash') { const s = 220, x = -s - 20 + ein(u, 0, D) * (W + s + 40); g.moveTo(-10, -10); g.lineTo(x + s, -10); g.lineTo(x, H + 10); g.lineTo(-10, H + 10); g.closePath(); }
    else if (sh === 'round') wipeDots(g, u, D);
    else if (sh === 'square') wipeTiles(g, u, D);
    else if (dir > 0) { const hw = ein(u, 0, D) * (W / 2 + 10); g.rect(W / 2 - hw, -10, 2 * hw, H + 20); }
    else { const hh = ein(u, 0, D) * (H / 2 + 10); g.rect(-10, H / 2 - hh, W + 20, 2 * hh); }
    g.restore();
  }
  function wipe(g, t, u, dir) {
    const fwd = dir > 0;
    if (fwd) frameA(g, t); else frameB(g, t);
    for (let i = 0; i < 3; i++) {
      g.save(); g.beginPath(); wipePath(g, u - i * R.S, dir);
      if (i < 2) { g.fillStyle = i === 0 ? K.acc : fwd ? K.prim : K.base; g.fill(); }
      else { g.clip(); if (fwd) frameB(g, t); else frameA(g, t); }
      g.restore();
    }
  }
  function drawTR(g, t) {
    reset(g); const a = TR.hold, b = a + TR.Tw, c = b + TR.hold;
    if (t < a) frameA(g, t); else if (t < b) wipe(g, t, t - a, 1); else if (t < c) frameB(g, t); else wipe(g, t, t - c, -1);
    texture(g);
  }

  function loopCalm(g, t) {
    const ph = TAU * t / LOOP;
    for (let i = 0; i < 5; i++) {
      const a = (i % 2 ? ph : -ph) + i * 1.26, s = 560 + 120 * Math.sin(ph + i * 2.1);
      const x = W / 2 + Math.cos(a) * (170 + i * 42), y = H / 2 + Math.sin(2 * a) * 110;
      g.globalAlpha = 0.5; g.drawImage(i % 2 ? glowA : glowP, x - s / 2, y - s / 2, s, s);
    }
    g.globalAlpha = 0.1; g.strokeStyle = K.ink; g.lineWidth = 1.5; g.beginPath();
    for (let i = 0; i < 7; i++) { const r = 70 + i * 52 + 12 * Math.sin(ph - i * 0.9); g.moveTo(W / 2 + r, H / 2); g.arc(W / 2, H / 2, r, 0, TAU); }
    g.stroke(); g.globalAlpha = 1;
  }
  function rail(g, color, y, shift, h, lens) {
    const P = 160, SPAN = P * 8, sl = h * 0.6;
    g.save(); g.fillStyle = color; glow(g, color, 20); g.beginPath();
    for (let i = 0; i < 8; i++) { const x = (((i * P + shift * SPAN) % SPAN) + SPAN) % SPAN - P * 2, len = lens[i]; g.moveTo(x + sl, y - h / 2); g.lineTo(x + len + sl, y - h / 2); g.lineTo(x + len, y + h / 2); g.lineTo(x, y + h / 2); g.closePath(); }
    g.fill(); g.restore();
  }
  function loopEnergetic(g, t) {
    const u = t / LOOP, sl = 300;
    g.fillStyle = K.base2; g.beginPath();
    for (let i = -2; i < 6; i++) { const x = i * 240 + u * 240; g.moveTo(x + sl, 0); g.lineTo(x + sl + 110, 0); g.lineTo(x + 110, H); g.lineTo(x, H); g.closePath(); }
    g.fill();
    g.globalAlpha = 0.22; rail(g, K.ink, 112, u * 2, 3, RAIL_S); rail(g, K.ink, 276, -u * 2, 2, RAIL_A); rail(g, K.ink, 446, u * 3, 3, RAIL_S); g.globalAlpha = 1;
    rail(g, K.prim, 196, u, 46, RAIL_A); rail(g, K.acc, 352, -u * 0.5, 20, RAIL_B);
    const sx = -400 + ((u * 2) % 1) * (W + 800);
    g.globalAlpha = 0.3; g.drawImage(glowA, sx - 250, H / 2 - 250, 500, 500); g.globalAlpha = 1;
  }
  function loopPlayful(g, t) {
    const ph = TAU * t / LOOP;
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) {
      const a = ph + (i + j) * 0.7, x = 60 + i * 105, y = 60 + j * 105 + Math.sin(a) * 16, k = (i + j) % 3, s = 0.85 + 0.15 * Math.sin(2 * ph + i * 0.9), q = 1 + 0.16 * Math.abs(Math.cos(a));
      if (k === 0) { g.fillStyle = K.prim; g.beginPath(); g.ellipse(x, y, 26 * s / q, 26 * s * q, 0, 0, TAU); g.fill(); }
      else if (k === 1) { g.save(); g.translate(x, y); g.rotate(ph / 4 + i); g.fillStyle = K.acc; g.beginPath(); g.roundRect(-22 * s, -22 * s, 44 * s, 44 * s, 12 * s); g.fill(); g.restore(); }
      else { g.strokeStyle = K.ink; g.globalAlpha = 0.3; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 17 * s, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    }
  }
  function loopTech(g, t) {
    const u = t / LOOP, sp = 60;
    g.strokeStyle = K.ink; g.globalAlpha = 0.08; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i <= 16; i++) { g.moveTo(i * sp + 0.5, 0); g.lineTo(i * sp + 0.5, H); }
    for (let j = 0; j <= 9; j++) { g.moveTo(0, j * sp + 0.5); g.lineTo(W, j * sp + 0.5); }
    g.stroke(); g.globalAlpha = 1;
    g.save(); g.fillStyle = K.prim; glow(g, K.prim, 10); g.beginPath();
    for (let i = 0; i <= 16; i++) for (let j = 0; j <= 9; j++) {
      const d = Math.hypot(i * sp - W / 2, j * sp - H / 2), w = Math.pow(0.5 + 0.5 * Math.cos(TAU * (2 * u - d / 360)), 6), r = 1.5 + 4.5 * w;
      g.moveTo(i * sp + r, j * sp); g.arc(i * sp, j * sp, r, 0, TAU);
    }
    g.fill(); g.restore();
    const sy = -50 + u * (H + 100); g.fillStyle = K.acc; g.globalAlpha = 0.08; g.fillRect(0, sy - 40, W, 40); g.globalAlpha = 0.6; g.fillRect(0, sy, W, 2); g.globalAlpha = 1;
    g.save(); g.fillStyle = K.acc; glow(g, K.acc, 12);
    for (let k = 0; k < 3; k++) { const x = (((u * (k === 1 ? 2 : 1) + k / 3) % 1) * (W + 200)) - 100, y = PACKET_ROWS[k] * sp; g.globalAlpha = 0.3; g.fillRect(x - 90, y - 1, 90, 2); g.globalAlpha = 1; g.fillRect(x, y - 3, 22, 6); }
    g.restore();
    g.font = F.mono; g.fillStyle = K.ink; g.globalAlpha = 0.6; g.fillText(FRAMES[Math.min(FRAMES.length - 1, Math.floor(u * FRAMES.length))], 24, H - 22); g.globalAlpha = 1;
  }
  function rosette(g, n, rx, ry, rot) {
    g.beginPath();
    for (let i = 0; i < n; i++) { const r = rot + i * Math.PI / n; g.moveTo(Math.cos(r) * rx, Math.sin(r) * rx); g.ellipse(0, 0, rx, ry, r, 0, TAU); }
    g.stroke();
  }
  function loopLux(g, t) {
    const ph = TAU * t / LOOP, x = W / 2 + Math.cos(ph) * 220, y = H / 2 + Math.sin(ph) * 70;
    g.globalAlpha = 0.32; g.drawImage(glowP, x - 340, y - 340, 680, 680);
    g.save(); g.translate(W / 2, H / 2); g.strokeStyle = K.acc; g.lineWidth = 1.2;
    g.globalAlpha = 0.55; rosette(g, 12, 250, 70, ph / 24);
    g.globalAlpha = 0.4; rosette(g, 8, 150, 44, -ph / 16);
    g.globalAlpha = 0.35; g.beginPath(); g.arc(0, 0, 268, 0, TAU); g.stroke();
    g.globalAlpha = 1; g.fillStyle = K.acc; g.beginPath(); shapePath(g, 'diamond', 0, 0, 7); g.fill(); g.restore();
    g.globalAlpha = 0.3; g.strokeStyle = K.acc; g.lineWidth = 1; g.strokeRect(24.5, 24.5, W - 49, H - 49); g.globalAlpha = 1;
  }
  const LOOPS = { circle: loopCalm, slash: loopEnergetic, round: loopPlayful, square: loopTech, diamond: loopLux };
  function drawLoop(g, t) { reset(g); g.fillStyle = K.base; g.fillRect(0, 0, W, H); LOOPS[R.shape](g, t % LOOP); texture(g); }

  const ASSETS = [
    { id: 'sting', title: 'Logo sting', dur: () => STING, draw: drawSting, L: null, aria: 'Logo sting: the mark builds from the brand initial and shapes, then the name and tagline come in' },
    { id: 'lower', title: 'Lower third', dur: () => LT.dur, draw: drawLT, L: null, aria: 'Lower third: name and title bars animate in, hold and animate out' },
    { id: 'wipe', title: 'Transition', dur: () => TR.dur, draw: drawTR, L: null, aria: 'Transition: a branded wipe between two placeholder frames and back' },
    { id: 'loop', title: 'Loop background', dur: () => LOOP, draw: drawLoop, L: null, aria: 'Loop background: a seamless 4 second loop in the brand colors' },
  ];
  function buildDom() {
    const sw = p => `<span class="brandkit-sw"><i style="background:${p[1]}"></i><i style="background:${p[2]}"></i><i style="background:${p[3]}"></i></span>`;
    const box = (cls, label) => `<div class="brandkit-box ${cls}"><div class="brandkit-bar"><span>${label}</span><button class="brandkit-copy">Copy</button></div><pre></pre></div>`;
    const tile = a => `<figure class="brandkit-tile"><canvas id="brandkit-${a.id}" width="${W}" height="${H}" aria-label="${a.aria}"></canvas><figcaption class="brandkit-cap"><b>${a.title}</b><span class="brandkit-meta"></span><button class="brandkit-rec">Record</button><a class="brandkit-dl" hidden></a></figcaption></figure>`;
    root.classList.add('brandkit');
    root.innerHTML = `<div class="head"><h3>Brand motion kit</h3><p class="dim">The mood sets six motion rules: duration, easing, overshoot, stagger, hold and texture. All four assets below use only these rules, the three colors and the font, so they look like one brand. Text color follows the contrast of each background, and long names shrink to fit. Record any asset as a WebM file of exactly one loop, or copy the tokens and the prompt.</p>
      <div class="brandkit-top"><div class="brandkit-ctl">
        <div class="brandkit-fields"><label class="brandkit-field"><span>Name</span><input class="brandkit-name" type="text" maxlength="${MAXN}" spellcheck="false" autocomplete="off"></label><label class="brandkit-field"><span>Tagline</span><input class="brandkit-tag" type="text" maxlength="${MAXT}" spellcheck="false" autocomplete="off"></label></div>
        <div class="brandkit-row"><span class="brandkit-gl">Colors</span>${['Base', 'Primary', 'Accent'].map(n => `<label class="brandkit-color"><input type="color" aria-label="${n} color"><span>${n}</span></label>`).join('')}</div>
        <div class="brandkit-row brandkit-presets"><span class="brandkit-gl">Palettes</span>${PRESETS.map((p, i) => `<button data-p="${i}">${sw(p)}${p[0]}</button>`).join('')}</div>
        <p class="brandkit-note"></p>
        <div class="brandkit-row brandkit-moods"><span class="brandkit-gl">Mood</span>${Object.keys(MOODS).map(m => `<button data-v="${m}">${m}</button>`).join('')}</div>
        <div class="brandkit-row brandkit-fonts"><span class="brandkit-gl">Font</span>${FONTS.map((f, i) => `<button data-v="${i}" style='font-family:${f[1]};font-weight:${f[2] > 400 ? 600 : 400}'>${f[0]}</button>`).join('')}</div>
      </div><div class="brandkit-rules"><div class="brandkit-bar"><span>Motion rules</span><b class="brandkit-mood"></b></div><table><tbody></tbody></table></div></div></div>
      <div class="stage brandkit-stage">${ASSETS.map(tile).join('')}</div>
      <div class="foot"><div class="brandkit-out">${box('brandkit-css', 'Design tokens, CSS')}${box('brandkit-json', 'Design tokens, JSON')}${box('brandkit-say', 'Prompt for Remotion, 1920x1080 at 60 fps')}</div></div>`;
  }
  buildDom();
  const q = sel => /** @type {HTMLElement} */ (root.querySelector(sel));
  const colorIns = /** @type {HTMLInputElement[]} */ ([...root.querySelectorAll('.brandkit-color input')]);
  const outCss = q('.brandkit-css pre'), outJson = q('.brandkit-json pre'), outSay = q('.brandkit-say pre');

  function tokens() {
    const m = MOODS[S.mood], f = FONTS[S.font];
    return {
      brand: shownName(), mood: S.mood,
      color: { base: K.base, primary: K.prim, accent: K.acc, onBase: K.ink, onPrimary: K.inkP },
      font: { family: f[1], weight: f[2], taglineFamily: f[3], taglineWeight: 400 },
      duration: { fast: Math.round(m.dur * 0.6), base: m.dur, slow: Math.round(m.dur * 1.5), hold: m.hold },
      easing: { enter: bez(m.ease), exit: bez(R.exit) },
      stagger: { elements: m.stagger, letters: Math.round(m.stagger * 0.4) },
      overshoot: +R.over.toFixed(3), texture: m.tex,
      assets: { logoSting: STING * 1000, lowerThird: Math.round(LT.dur * 1000), transition: Math.round(TR.dur * 1000), loop: LOOP * 1000 },
    };
  }
  function cssText(o) {
    return [':root {', `  --brand-color-base: ${o.color.base};`, `  --brand-color-primary: ${o.color.primary};`, `  --brand-color-accent: ${o.color.accent};`,
      `  --brand-color-on-base: ${o.color.onBase};`, `  --brand-color-on-primary: ${o.color.onPrimary};`, `  --brand-font: ${o.font.family};`, `  --brand-font-tagline: ${o.font.taglineFamily};`,
      `  --brand-duration-fast: ${o.duration.fast}ms;`, `  --brand-duration-base: ${o.duration.base}ms;`, `  --brand-duration-slow: ${o.duration.slow}ms;`, `  --brand-duration-hold: ${o.duration.hold}ms;`,
      `  --brand-ease-enter: ${o.easing.enter};`, `  --brand-ease-exit: ${o.easing.exit};`, `  --brand-stagger: ${o.stagger.elements}ms;`, `  --brand-stagger-letters: ${o.stagger.letters}ms;`,
      `  --brand-overshoot: ${o.overshoot};`, `  --brand-texture: ${o.texture};`, '}', '',
      '.brand-enter {', '  transition: transform var(--brand-duration-base) var(--brand-ease-enter), opacity var(--brand-duration-base) var(--brand-ease-enter);',
      '  transition-delay: calc(var(--i, 0) * var(--brand-stagger));', '}'].join('\n');
  }
  function promptText() {
    const m = MOODS[S.mood], f = FONTS[S.font], name = shownName(), tag = LAY.tag, sh = R.shape;
    const over = R.over > 0.001 ? `${(R.over * 100).toFixed(1)}% overshoot` : 'no overshoot';
    return [
      `Build a brand motion kit in Remotion for "${name}"${tag ? `, tagline "${tag}"` : ''}. Make four compositions at 1920x1080, 60 fps, render each one to MP4 (H.264), and keep the motion rules in one shared tokens file that every composition imports.`,
      '', `Motion rules (mood: ${S.mood}). Use only these:`,
      `- Base duration ${m.dur} ms (${fr(R.D)} frames). Fast ${Math.round(m.dur * 0.6)} ms, slow ${Math.round(m.dur * 1.5)} ms.`,
      `- Entrance easing ${bez(m.ease)}, written as Easing.bezier(${m.ease.join(', ')}) in interpolate(); ${over}. Exit easing ${bez(R.exit)}, the mirror.`,
      `- Stagger ${m.stagger} ms (${fr(R.S)} frames) between elements, ${Math.round(m.stagger * 0.4)} ms between letters (less for long names, so the sting fits).`,
      `- Hold ${m.hold} ms (${fr(R.Hd)} frames).`, `- Texture: ${TEX[m.tex][1]}.`,
      `- Colors: base ${K.base}, primary ${K.prim}, accent ${K.acc}. Text is ${K.ink} on the base and ${K.inkP} on the primary, picked by WCAG contrast.`,
      `- Font: ${f[1]}, weight ${f[2]}, for names; tagline and titles in ${f[3]}, weight 400. Shrink text to fit; never let it overflow.`,
      '',
      `1. LogoSting, ${fr(STING)} frames: on the base color, ${MARK_TXT[sh]}. The mark is built from the initial "${LAY.ch}"; its parts start ${fr(ST.S)} frames apart from frame ${fr(ST.m0)} and each takes ${fr(ST.D)} frames. From frame ${fr(ST.mv0)} the mark moves ${LAY.stack ? 'up' : 'to the left'} over ${fr(ST.D)} frames to make room for the name "${name}": ${LETTER_TXT[sh].replace('{track}', LAY.track.toFixed(1))}, from frame ${fr(ST.n0)}, one letter every ${fr(ST.Ls)} frames.${tag ? ` The tagline fades in from frame ${fr(ST.t0)} over ${fr(ST.D)} frames.` : ''} Everything is still by frame ${fr(ST.end)} and holds to the end.`,
      `2. LowerThird, ${fr(LT.dur)} frames: over a slow-panning, blurred placeholder shot, "${WHO}" over "${LT.title}" at x ${LT.x * 2}, y ${LT.y * 2} in 1920x1080. From frame ${fr(GAP_IN)}, ${fr(R.S)} frames apart: a small copy of the mark pops in, the primary name bar wipes in from the left, the name slides in inside the bar, the title bar wipes in, then the title. Hold ${fr(R.Hd)} frames, then the five parts leave in reverse order with the exit easing, ${fr(LT.Do)} frames each.`,
      `3. Transition, ${fr(TR.dur)} frames, a loop: frame A (base color, a large primary ${SHAPE_NAME[sh]}, text placeholders) holds ${fr(TR.hold)} frames, then ${WIPE_TXT[sh]}, in three layers ${fr(R.S)} frames apart (accent, primary, then frame B), each layer ${fr(TR.travel)} frames. Frame B (primary background, a base-color card) holds ${fr(TR.hold)} frames, then the wipe runs back to frame A.`,
      `4. LoopBackground, ${fr(LOOP)} frames: ${LOOP_TXT[sh]}. Every motion completes a whole number of cycles in ${fr(LOOP)} frames, so frame ${fr(LOOP)} equals frame 0.`,
      '', 'Other sizes and distances come from a 960x540 preview: double them. Show me one still of each composition at its busiest frame before you render.',
    ].join('\n');
  }
  function icon(p) {
    const X = x => (x * 20).toFixed(1), Y = y => (15 - y * 15).toFixed(1);
    return `<svg viewBox="-2 -9 24 28" aria-hidden="true"><path d="M0 15C${X(p[0])} ${Y(p[1])} ${X(p[2])} ${Y(p[3])} 20 0"/></svg>`;
  }
  function rulesHtml() {
    const m = MOODS[S.mood], o = (R.over * 100).toFixed(1);
    const rows = [
      ['Base duration', `${m.dur} ms`, `Every entrance. Fast ${Math.round(m.dur * 0.6)} ms, slow ${Math.round(m.dur * 1.5)} ms.`],
      ['Easing', `${icon(m.ease)}${bez(m.ease)}`, `Entrances. Exits use the mirror, ${bez(R.exit)}.`],
      ['Overshoot', `${o}%`, R.over > 0.001 ? 'How far a move passes its target, read from the easing.' : 'None. Every move lands without passing its target.'],
      ['Stagger', `${m.stagger} ms`, `Between mark parts, bars and wipe layers. Letters use ${Math.round(m.stagger * 0.4)} ms.`],
      ['Hold', `${m.hold} ms`, 'Lower third on screen. Frames between wipes hold half of it.'],
      ['Texture', m.tex, TEX[m.tex][0] + '.'],
    ];
    return rows.map(r => `<tr><th scope="row">${r[0]}</th><td><b>${r[1]}</b><span>${r[2]}</span></td></tr>`).join('');
  }
  function noteText() {
    const parts = [`Text on base ${contrast(K.ink, K.base).toFixed(1)}:1, on primary ${contrast(K.inkP, K.prim).toFixed(1)}:1.`];
    if (K.prim !== S.c[1]) parts.push(`Primary shifted to ${K.prim} to stand out from the base.`);
    if (K.acc !== S.c[2]) parts.push(`Accent shifted to ${K.acc} to stand out from the base.`);
    return parts.join(' ');
  }
  function write() {
    const o = tokens();
    outCss.textContent = cssText(o); outJson.textContent = JSON.stringify(o, null, 2); outSay.textContent = promptText();
    q('.brandkit-rules tbody').innerHTML = rulesHtml(); q('.brandkit-mood').textContent = S.mood;
    q('.brandkit-note').textContent = noteText();
    root.querySelectorAll('.brandkit-moods button').forEach(b => b.classList.toggle('on', /** @type {HTMLElement} */ (b).dataset.v === S.mood));
    root.querySelectorAll('.brandkit-fonts button').forEach(b => b.classList.toggle('on', /** @type {HTMLElement} */ (b).dataset.v === String(S.font)));
    root.querySelectorAll('.brandkit-presets button').forEach(b => b.classList.toggle('on', /** @type {HTMLElement} */ (b).dataset.p === String(S.preset)));
    root.querySelectorAll('.brandkit-meta').forEach((el, i) => { const d = ASSETS[i].dur(); el.textContent = `${d.toFixed(2)} s, ${Math.round(d * FPS)} frames`; });
  }

  const rec = { busy: false, warm: false, cv: canvas() }, WARM_SLICE = 100, WARM_CHUNKS = 6, WARM_MAX = 4000;
  rec.cv.width = W; rec.cv.height = H;
  const recG = /** @type {CanvasRenderingContext2D} */ (rec.cv.getContext('2d'));
  const recBtns = /** @type {HTMLButtonElement[]} */ ([...root.querySelectorAll('.brandkit-rec')]);
  const slug = () => shownName().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'brand';
  function finish(a, chunks, link, btn) {
    const blob = new Blob(chunks, { type: 'video/webm' }), old = link.getAttribute('href');
    if (old) URL.revokeObjectURL(old);
    link.href = URL.createObjectURL(blob); link.download = `${slug()}-${a.id}.webm`;
    link.textContent = `Download WebM, ${(blob.size / 1e6).toFixed(1)} MB`; link.hidden = false;
    rec.busy = false; btn.textContent = 'Record'; btn.classList.remove('on'); recBtns.forEach(b => { b.disabled = false; });
  }
  function warm(MR, mime, a, go) {
    if (rec.warm) { go(); return; }
    const stream = rec.cv.captureStream(0), track = /** @type {CanvasCaptureMediaStreamTrack} */ (stream.getVideoTracks()[0]), t0 = performance.now();
    const mr = new MR(stream, { mimeType: mime, videoBitsPerSecond: BITRATE });
    let chunks = 0;
    mr.ondataavailable = e => { if (e.data.size) chunks++; };
    mr.onstop = () => { stream.getTracks().forEach(tr => tr.stop()); rec.warm = true; go(); };
    recG.setTransform(1, 0, 0, 1, 0, 0); mr.start(WARM_SLICE);
    const step = now => {
      if (chunks >= WARM_CHUNKS || now - t0 > WARM_MAX) { mr.stop(); return; }
      a.draw(recG, ((now - t0) / 1000) % a.dur()); track.requestFrame(); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function record(a, btn, link) {
    const MR = window.MediaRecorder, mime = MR ? ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(m => MR.isTypeSupported(m)) : '';
    if (rec.busy) return;
    if (!mime || !rec.cv.captureStream) { btn.textContent = 'Not supported here'; return; }
    rec.busy = true; recBtns.forEach(b => { b.disabled = true; }); btn.classList.add('on'); btn.textContent = 'Preparing';
    warm(MR, mime, a, () => capture(MR, mime, a, btn, link));
  }
  function capture(MR, mime, a, btn, link) {
    const dur = a.dur(), total = Math.round(dur * FPS), stream = rec.cv.captureStream(0), chunks = [];
    const track = /** @type {CanvasCaptureMediaStreamTrack} */ (stream.getVideoTracks()[0]), mr = new MR(stream, { mimeType: mime, videoBitsPerSecond: BITRATE });
    mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    mr.onstop = () => { stream.getTracks().forEach(tr => tr.stop()); finish(a, chunks, link, btn); };
    let last = 0;
    const shoot = k => { a.draw(recG, k / FPS); track.requestFrame(); btn.textContent = `Recording frame ${k + 1} of ${total}`; };
    recG.setTransform(1, 0, 0, 1, 0, 0); mr.start(); shoot(0);
    const t0 = performance.now();
    const step = now => {
      const k = Math.floor((now - t0) / 1000 * FPS);
      if (k >= total) { mr.stop(); return; }
      if (k > last) { last = k; shoot(k); }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function copyBtn(b, get) {
    b.onclick = () => navigator.clipboard.writeText(get()).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1200); }, () => { b.textContent = 'Copy failed'; });
  }
  const restart = () => { const now = performance.now(); ASSETS.forEach(a => { if (a.L) a.L.t0 = now; }); };
  function bindChoices() {
    root.querySelectorAll('.brandkit-presets button').forEach(n => {
      const b = /** @type {HTMLButtonElement} */ (n);
      b.onclick = () => { const p = PRESETS[+b.dataset.p]; S.c = [p[1], p[2], p[3]]; S.preset = +b.dataset.p; colorIns.forEach((inp, i) => { inp.value = S.c[i]; }); derive(); restart(); };
    });
    root.querySelectorAll('.brandkit-moods button').forEach(n => { const b = /** @type {HTMLButtonElement} */ (n); b.onclick = () => { S.mood = b.dataset.v; derive(); restart(); }; });
    root.querySelectorAll('.brandkit-fonts button').forEach(n => { const b = /** @type {HTMLButtonElement} */ (n); b.onclick = () => { S.font = +b.dataset.v; derive(); restart(); }; });
    colorIns.forEach((inp, i) => { inp.value = S.c[i]; inp.addEventListener('input', () => { S.c[i] = inp.value; S.preset = -1; derive(); }); });
  }
  function bind() {
    const nameIn = /** @type {HTMLInputElement} */ (q('.brandkit-name')), tagIn = /** @type {HTMLInputElement} */ (q('.brandkit-tag'));
    nameIn.value = S.name; tagIn.value = S.tag;
    nameIn.addEventListener('input', () => { S.name = nameIn.value.slice(0, MAXN); derive(); });
    tagIn.addEventListener('input', () => { S.tag = tagIn.value.slice(0, MAXT); derive(); });
    bindChoices();
    const copies = /** @type {HTMLButtonElement[]} */ ([...root.querySelectorAll('.brandkit-copy')]);
    copyBtn(copies[0], () => outCss.textContent); copyBtn(copies[1], () => outJson.textContent); copyBtn(copies[2], () => outSay.textContent);
    recBtns.forEach((b, i) => { const link = /** @type {HTMLAnchorElement} */ (b.nextElementSibling); b.onclick = () => record(ASSETS[i], b, link); });
  }

  paintGrain(); derive(); bind();
  ASSETS.forEach(a => {
    const cv = /** @type {HTMLCanvasElement} */ (document.getElementById('brandkit-' + a.id));
    a.L = addDemo(cv, () => [W, H], (g, t) => { if (a.id === 'sting') stingPreview(g, t); else a.draw(g, t % a.dur()); });
  });
});
