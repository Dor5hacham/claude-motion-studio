/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

/* Motion workbench: recipe mixer that combines a form, a motion, a surface and a timing into one live particle shot, and writes the prompt, the card of each part and a share string. */
whenShown(document.getElementById('wb-mixer'), () => {
  const root = /** @type {HTMLElement} */ (document.getElementById('wb-mixer')); if (!root) return;
  const N = 1500, TAU = Math.PI * 2, MAX_TEXT = 10, STEP = 0.04, BEAT = 0.5, LOOP = 4, SLOW = 0.2, PIECES = 36, CELL = 6, MAX_NB = 16, MAX_EL = 32, SAMPLES = 160, HT = 4, PUSH_R = 28;
  const KS = 180, CS = 13, GRAV = 520, BOUNCE = 0.42, BY_X = 17;
  const DISPLAY = 'Bahnschrift, "Segoe UI", sans-serif', MONO = '"Cascadia Mono", Consolas, monospace';
  const SWATCH = [[255, 90, 54], [255, 176, 32], [43, 196, 230], [169, 147, 255], [236, 231, 222]];
  const INK = ['#ff5a36', '#ef9800', '#1ba7c9', '#7a5cff', '#24212c'];
  const COL = { cream: '#ece7de', dim: '#8d8894', amber: '#ffb020', violet: '#a993ff', line: '#3b3b4e', chip: 'rgba(8,8,12,.74)' };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  const CYCLE = { stagger: 4.8, beat: 4 * BEAT, loop: LOOP, ramp: 4.4 };
  const ROWS = [
    { key: 'form', label: 'Form', opts: [['word', 'Word', 'particletext', 'Particle text'], ['logo', 'Logo mark', 'mg2-logogrid', 'Logo construction grid'], ['bars', 'Bar chart', 'mg2-chartmorph', 'Chart morph'], ['grid', 'Grid of dots', 'ledboard', 'LED matrix board']] },
    { key: 'motion', label: 'Motion', opts: [['flock', 'Flock', 'boids', 'Flocking'], ['fluid', 'Fluid', 'flowfield', 'Flow field'], ['spring', 'Spring', 'motion-springs', 'Spring layout shuffle'], ['shatter', 'Shatter', 't2-shatter', 'Shattered type'], ['pulse', 'Pulse', 'reactive', 'Audio-reactive visuals']] },
    { key: 'surface', label: 'Surface', opts: [['flat', 'Flat palette', 'mg2-bauhaus', 'Bauhaus tile grid'], ['halftone', 'Halftone', 'mg2-halftone', 'Halftone print look'], ['crt', 'Phosphor CRT', 'fxlab', 'Post-processing lab, CRT button'], ['glow', 'Glow', 't2-neon', 'Neon sign power-on'], ['dither', '1-bit dither', 'fxlab', 'Post-processing lab, Dither button']] },
    { key: 'timing', label: 'Timing', opts: [['stagger', 'Stagger in', 'anime-grid', 'Grid stagger ripple'], ['beat', 'On the beat', 'au2-drummotion', 'Drum hits as motion'], ['loop', 'Seamless loop', 'pendulumwave', 'Pendulum wave'], ['ramp', 'Speed ramp', 'l2-matter-wreck', 'Wrecking ball in slow motion']] },
  ];
  const S = { form: 'word', motion: 'flock', surface: 'crt', timing: 'stagger', text: 'MOTION', scene: 0, lt: -1, sc: 1, mean: 1, dir: 0, used: false, on: false, mx: 0, my: 0, W: 0, H: 0, K: 1, nel: 1, cx: 0, cy: 0, rad: 1, code: '', vig: null };
  const F32 = () => new Float32Array(N), Q32 = () => new Float32Array(PIECES);
  const px = F32(), py = F32(), vx = F32(), vy = F32(), hx = F32(), hy = F32(), sx = F32(), sy = F32(), cr = F32(), cg = F32(), cb = F32();
  const ang0 = F32(), dist0 = F32(), brk = F32(), lx = F32(), ly = F32();
  const el = new Uint8Array(N), pc = new Uint8Array(N), next = new Int32Array(N);
  const qx = Q32(), qy = Q32(), ox = Q32(), oy = Q32(), ovx = Q32(), ovy = Q32(), qa = Q32(), qav = Q32(), qr = Q32(), qn = Q32(), qc = Q32(), qs = Q32();
  const qel = new Uint8Array(PIECES), qbr = new Uint8Array(PIECES);
  const elB = new Float32Array(MAX_EL), lineB = new Float32Array(SAMPLES), lineS = new Float32Array(SAMPLES), WX = new Float32Array(3), WY = new Float32Array(3), NB = { fx: 0, fy: 0 };
  const B = { w: 0, h: 0, gw: 0, gh: 0, ccw: 0, cch: 0, cells: 0, aw: null, ar: null, ag: null, ab: null, bw: null, br: null, bg: null, bb: null, I: null, t1: null, t2: null, pr: null, pg: null, pb: null, bgL: null, map: null, qi: null, head: null, ccx: null, ccy: null, crr: null, cki: null, cv: null, ctx: null, img: null, s1: null, s2: null, mask: null, mctx: null, cand: null };

  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const smooth = x => { const k = x < 0 ? 0 : x > 1 ? 1 : x; return k * k * (3 - 2 * k); };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const word = () => (S.text.trim() ? S.text : 'MOTION').slice(0, MAX_TEXT);
  const optOf = r => r.opts.find(o => o[0] === S[r.key]) || r.opts[0];

  function brkAt(e, p) {
    if (S.timing === 'stagger') return 1 - smooth((p - 0.3 - e * STEP) / 0.2) + smooth((p - 3.1 - e * STEP) / 0.2);
    if (S.timing === 'beat') return smooth((p - 2 * BEAT) / 0.06);
    if (S.timing === 'loop') return smooth((p - 1.2) / 0.6) - smooth((p - 2.4) / 0.8);
    return smooth((p - 1.4) / 0.05) - smooth((p - 3) / 0.25);
  }
  function speedAt(p) { return S.timing === 'ramp' ? 1 - (1 - SLOW) * (smooth((p - 1.25) / 0.15) - smooth((p - 1.75) / 0.35)) : 1; }
  function flash() { return S.timing === 'beat' || S.motion === 'pulse' ? 1 + 0.6 * Math.exp(-(S.scene % BEAT) * 9) : 1; }
  function sampleLine() {
    const C = CYCLE[S.timing], mid = (S.nel - 1) >> 1;
    for (let j = 0; j < SAMPLES; j++) { const p = (j + 0.5) / SAMPLES * C; lineB[j] = brkAt(mid, p); lineS[j] = speedAt(p); }
  }

  function small(w, h) { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return { cv, ctx: cv.getContext('2d') }; }
  function alloc(w, h) {
    const n = w * h, f = () => new Float32Array(n), cw = Math.ceil(w / HT) + 1, ch = Math.ceil(h / HT) + 1;
    Object.assign(B, { w, h, aw: f(), ar: f(), ag: f(), ab: f(), bw: f(), br: f(), bg: f(), bb: f(), I: f(), t1: f(), t2: f(), pr: f(), pg: f(), pb: f(), bgL: f(), map: new Int32Array(n), qi: new Uint8Array(n) });
    Object.assign(B, { gw: Math.ceil(w / CELL), gh: Math.ceil(h / CELL), ccw: cw, cch: ch, cells: cw * ch, ccx: new Float32Array(cw * ch), ccy: new Float32Array(cw * ch), crr: new Float32Array(cw * ch), cki: new Uint8Array(cw * ch) });
    B.head = new Int32Array(B.gw * B.gh); B.cand = new Int32Array(4 * n);
    const buf = small(w, h); B.cv = buf.cv; B.ctx = buf.ctx; B.img = B.ctx.createImageData(w, h);
    B.s1 = small(w / 2, h / 2); B.s2 = small(w / 6, h / 6);
    B.mask = document.createElement('canvas'); B.mask.width = w * 2; B.mask.height = h * 2; B.mctx = B.mask.getContext('2d', { willReadFrequently: true });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x, nx = (x + 0.5) / w * 2 - 1, ny = (y + 0.5) / h * 2 - 1, f2 = 1 + 0.045 * (nx * nx + ny * ny), u = nx * f2, v = ny * f2;
      B.map[k] = Math.abs(u) >= 1 || Math.abs(v) >= 1 ? -1 : Math.floor((v + 1) / 2 * h) * w + Math.floor((u + 1) / 2 * w);
      const g = Math.max(0, 1 - Math.hypot(nx * 0.9, (ny - 1.15) * 1.1)); B.bgL[k] = 0.34 * g * g;
    }
  }

  const code = (e, c) => `rgb(${e * 15},${c * 40},255)`;
  function maskWord(m, MW, MH) {
    const txt = word();
    m.font = `700 100px ${DISPLAY}`; const w0 = m.measureText(txt).width || 1;
    const fs = Math.min(MH * 0.46, MW * 0.86 / w0 * 100); m.font = `700 ${fs}px ${DISPLAY}`;
    const x0 = (MW - m.measureText(txt).width) / 2; m.textBaseline = 'alphabetic';
    for (let i = 0; i < txt.length; i++) { m.fillStyle = code(i, 5); m.fillText(txt[i], x0 + m.measureText(txt.slice(0, i)).width, MH * 0.5 + fs * 0.35); }
    return Math.max(1, txt.length);
  }
  function maskLogo(m, MW, MH) {
    const R = Math.min(MW, MH) * 0.3, T = R * 0.34, cx = MW / 2, cy = MH / 2;
    m.lineWidth = T; m.strokeStyle = code(BY_X, 5); m.beginPath(); m.arc(cx, cy, R, 0, TAU); m.stroke();
    m.save(); m.translate(cx, cy); m.rotate(-Math.PI / 4); m.fillStyle = code(BY_X, 2); m.fillRect(-R * 1.5, -T * 0.42, R * 3, T * 0.84); m.restore();
    return 8;
  }
  function maskBars(m, MW, MH, tall) {
    const cw = MW * (tall ? 0.82 : 0.6), ch = MH * (tall ? 0.5 : 0.6), x0 = (MW - cw) / 2, base = MH * 0.5 + ch * 0.5, gap = cw / 5, bw = gap * 0.66, HTS = [0.42, 0.68, 0.55, 0.92, 0.76];
    for (let i = 0; i < 5; i++) { m.fillStyle = code(i, [0, 1, 2, 3, 0][i]); m.fillRect(x0 + gap * i + (gap - bw) / 2, base - ch * HTS[i], bw, ch * HTS[i]); }
    m.fillStyle = code(BY_X, 4); m.fillRect(x0 - gap * 0.1, base + MH * 0.025, cw + gap * 0.2, Math.max(4, MH * 0.016));
    return 5;
  }
  function maskGrid(m, MW, MH, tall) {
    const cols = tall ? 7 : 12, rows = tall ? 9 : 7, sp = Math.min(MW * 0.86 / cols, MH * 0.82 / rows), r = sp * 0.3, x0 = MW / 2 - sp * (cols - 1) / 2, y0 = MH / 2 - sp * (rows - 1) / 2;
    for (let c = 0; c < cols; c++) {
      m.fillStyle = code(c, 6); m.beginPath();
      for (let j = 0; j < rows; j++) { m.moveTo(x0 + c * sp + r, y0 + j * sp); m.arc(x0 + c * sp, y0 + j * sp, r, 0, TAU); }
      m.fill();
    }
    return cols;
  }
  const MASK = { word: maskWord, logo: maskLogo, bars: maskBars, grid: maskGrid };

  function buildForm() {
    const MW = B.w * 2, MH = B.h * 2, m = B.mctx, cand = B.cand;
    m.clearRect(0, 0, MW, MH);
    S.nel = Math.min(MAX_EL, MASK[S.form](m, MW, MH, MH > MW));
    const d = m.getImageData(0, 0, MW, MH).data; let n = 0;
    for (let k = 0; k < MW * MH; k++) if (d[k * 4 + 3] >= 200) cand[n++] = k;
    if (!n) return;
    const r = rng(9001 + S.form.length * 77 + word().length * 13);
    for (let i = 0; i < N; i++) {
      const k = n >= N ? cand[Math.min(n - 1, Math.floor((i + r()) * n / N))] : cand[Math.floor(r() * n)];
      hx[i] = ((k % MW) + r()) / 2; hy[i] = (Math.floor(k / MW) + r()) / 2;
      el[i] = Math.round(d[k * 4] / 15); sx[i] = Math.round(d[k * 4 + 1] / 40);
    }
    finishForm(r); buildPieces(r); sampleLine();
  }
  function paint(i, c, u) {
    let a = SWATCH[Math.min(4, c)], b = a, t = 0;
    if (c === 5) { a = SWATCH[0]; b = SWATCH[1]; t = u; }
    else if (c === 6) { a = SWATCH[u < 0.5 ? 0 : 1]; b = SWATCH[u < 0.5 ? 1 : 2]; t = u < 0.5 ? u * 2 : u * 2 - 1; }
    cr[i] = a[0] + (b[0] - a[0]) * t; cg[i] = a[1] + (b[1] - a[1]) * t; cb[i] = a[2] + (b[2] - a[2]) * t;
  }
  function finishForm(r) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, rad = 1;
    for (let i = 0; i < N; i++) { x0 = Math.min(x0, hx[i]); x1 = Math.max(x1, hx[i]); y0 = Math.min(y0, hy[i]); y1 = Math.max(y1, hy[i]); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, span = Math.max(1, x1 - x0);
    for (let i = 0; i < N; i++) {
      const u = (hx[i] - x0) / span, dx = hx[i] - cx, dy = hy[i] - cy;
      if (el[i] === BY_X) el[i] = Math.min(S.nel - 1, Math.floor(u * S.nel));
      el[i] = Math.min(S.nel - 1, el[i]); paint(i, sx[i], u);
      dist0[i] = Math.hypot(dx, dy); ang0[i] = Math.atan2(dy, dx); rad = Math.max(rad, dist0[i]);
      const a = ang0[i] + (r() - 0.5) * 1.4, k = 0.25 + r() * 0.75;
      sx[i] = clamp(hx[i] + dx * 0.8 + Math.cos(a) * k * B.w * 0.25, 4, B.w - 4); sy[i] = clamp(hy[i] + dy * 0.8 + Math.sin(a) * k * B.h * 0.32, 4, B.h - 4);
    }
    S.cx = cx; S.cy = cy; S.rad = rad;
  }
  function buildPieces(r) {
    for (let q = 0; q < PIECES; q++) { const s = Math.floor(r() * N); qx[q] = hx[s]; qy[q] = hy[s]; qel[q] = el[s]; }
    for (let i = 0; i < N; i++) {
      let best = 0, bd = 1e12;
      for (let q = 0; q < PIECES; q++) { const d = (hx[i] - qx[q]) ** 2 + (hy[i] - qy[q]) ** 2; if (d < bd) { bd = d; best = q; } }
      pc[i] = best;
    }
    ox.fill(0); oy.fill(0); qn.fill(0); qr.fill(1);
    for (let i = 0; i < N; i++) { ox[pc[i]] += hx[i]; oy[pc[i]] += hy[i]; qn[pc[i]]++; }
    for (let q = 0; q < PIECES; q++) if (qn[q]) { qx[q] = ox[q] / qn[q]; qy[q] = oy[q] / qn[q]; }
    for (let i = 0; i < N; i++) { const q = pc[i]; lx[i] = hx[i] - qx[q]; ly[i] = hy[i] - qy[q]; qr[q] = Math.max(qr[q], Math.hypot(lx[i], ly[i])); }
    resetPieces();
  }
  function resetPieces() {
    ox.fill(0); oy.fill(0);
    for (let i = 0; i < N; i++) { ox[pc[i]] += px[i] - hx[i]; oy[pc[i]] += py[i] - hy[i]; }
    for (let q = 0; q < PIECES; q++) { const n = Math.max(1, qn[q]); ox[q] /= n; oy[q] /= n; ovx[q] = 0; ovy[q] = 0; qa[q] = 0; qav[q] = 0; qbr[q] = elB[qel[q]] > 0.5 ? 1 : 0; }
  }

  function grid() {
    B.head.fill(-1);
    for (let i = 0; i < N; i++) {
      const c = clamp((px[i] / CELL) | 0, 0, B.gw - 1) + clamp((py[i] / CELL) | 0, 0, B.gh - 1) * B.gw;
      next[i] = B.head[c]; B.head[c] = i;
    }
  }
  function boid(i, x, y, ax, ay) {
    const gx = clamp((x / CELL) | 0, 0, B.gw - 1), gy = clamp((y / CELL) | 0, 0, B.gh - 1);
    let n = 0, sx0 = 0, sy0 = 0, mvx = 0, mvy = 0, mx = 0, my = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const cx = gx + b, cy = gy + a; if (cx < 0 || cy < 0 || cx >= B.gw || cy >= B.gh) continue;
      let j = B.head[cy * B.gw + cx];
      for (let k = 0; k < MAX_NB && j >= 0; k++, j = next[j]) {
        if (j === i) continue;
        const dx = x - px[j], dy = y - py[j], d2 = dx * dx + dy * dy;
        if (d2 > CELL * CELL) continue;
        n++; mvx += vx[j]; mvy += vy[j]; mx += px[j]; my += py[j];
        if (d2 < 9) { const s = 1 / (d2 + 0.5); sx0 += dx * s; sy0 += dy * s; }
      }
    }
    let fx = (ax - x) * 0.6 + Math.sin(S.scene * 1.7 + i) * 18, fy = (ay - y) * 0.6 + Math.cos(S.scene * 1.3 + i * 1.7) * 18;
    if (n) { fx += (mvx / n - vx[i]) * 2 + (mx / n - x) * 1.5 + sx0 * 90; fy += (mvy / n - vy[i]) * 2 + (my / n - y) * 1.5 + sy0 * 90; }
    const m = 10;
    if (x < m) fx += (m - x) * 30; if (x > B.w - m) fx -= (x - B.w + m) * 30; if (y < m) fy += (m - y) * 30; if (y > B.h - m) fy -= (y - B.h + m) * 30;
    NB.fx = fx; NB.fy = fy;
  }
  function flock(h) {
    grid();
    const w = TAU / LOOP, T = S.scene, ax = B.w * (0.5 + 0.28 * Math.cos(w * T)), ay = B.h * (0.5 + 0.22 * Math.sin(2 * w * T));
    for (let i = 0; i < N; i++) {
      const b = brk[i], x = px[i], y = py[i];
      let fx = 0, fy = 0;
      if (b > 0.001) { boid(i, x, y, ax, ay); fx = NB.fx * b; fy = NB.fy * b; }
      if (b < 0.999) {
        let dx = (hx[i] - x) * 6, dy = (hy[i] - y) * 6; const d = Math.hypot(dx, dy);
        if (d > 280) { dx *= 280 / d; dy *= 280 / d; }
        fx += (dx - vx[i]) * 9 * (1 - b); fy += (dy - vy[i]) * 9 * (1 - b);
      }
      vx[i] += fx * h; vy[i] += fy * h;
      if (b > 0.5) { const s = Math.hypot(vx[i], vy[i]), lim = s > 90 ? 90 / s : s < 28 && s > 0.01 ? 28 / s : 1; vx[i] *= lim; vy[i] *= lim; }
      px[i] += vx[i] * h; py[i] += vy[i] * h;
    }
  }
  function fluid(h) {
    const w = TAU / LOOP, T = S.scene, k = Math.min(1, h * 5), A = 1300;
    for (let i = 0; i < N; i++) {
      const x = px[i], y = py[i], b = brk[i], a = x * 0.045 + w * T, c = y * 0.05 - w * T, e = (0.7 * x - y) * 0.03 + 2 * w * T;
      const dx = 0.045 * Math.cos(a) * Math.cos(c) + 0.0126 * Math.cos(e), dy = -0.05 * Math.sin(a) * Math.sin(c) - 0.018 * Math.cos(e);
      let fx = (hx[i] - x) * 5, fy = (hy[i] - y) * 5; const d = Math.hypot(fx, fy);
      if (d > 240) { fx *= 240 / d; fy *= 240 / d; }
      let bx = dy * A + (hx[i] - x) * 0.3, by = -dx * A + (hy[i] - y) * 0.3 - 10;
      if (x < 6) bx += 60; if (x > B.w - 6) bx -= 60; if (y < 6) by += 60; if (y > B.h - 6) by -= 60;
      vx[i] += (fx + (bx - fx) * b - vx[i]) * k; vy[i] += (fy + (by - fy) * b - vy[i]) * k;
      px[i] += vx[i] * h; py[i] += vy[i] * h;
    }
  }
  function spring(h) {
    for (let i = 0; i < N; i++) {
      const b = brk[i], tx = hx[i] + (sx[i] - hx[i]) * b, ty = hy[i] + (sy[i] - hy[i]) * b;
      vx[i] += (KS * (tx - px[i]) - CS * vx[i]) * h; vy[i] += (KS * (ty - py[i]) - CS * vy[i]) * h;
      px[i] += vx[i] * h; py[i] += vy[i] * h;
    }
  }
  function kick(q) {
    const dx = qx[q] - S.cx, dy = qy[q] - S.cy, d = Math.hypot(dx, dy) + 1, s = 50 + (q * 37 % 11) * 9;
    ovx[q] += dx / d * s; ovy[q] += dy / d * s * 0.4 - 80 - (q * 13 % 7) * 14; qav[q] = ((q * 29 % 13) - 6) * 0.9;
  }
  function pieces(h) {
    const floor = B.h - 3;
    for (let q = 0; q < PIECES; q++) {
      const b = elB[qel[q]];
      if (b > 0.5 && !qbr[q]) { qbr[q] = 1; kick(q); }
      else if (b <= 0.5 && qbr[q]) { qbr[q] = 0; qa[q] = Math.atan2(Math.sin(qa[q]), Math.cos(qa[q])); }
      if (qbr[q]) {
        ovy[q] += GRAV * h; ox[q] += ovx[q] * h; oy[q] += ovy[q] * h; qa[q] += qav[q] * h;
        const cx = qx[q] + ox[q], cy = qy[q] + oy[q], r = qr[q] * 0.7;
        if (cy + r > floor) { oy[q] = floor - r - qy[q]; if (ovy[q] > 0) ovy[q] = ovy[q] < 40 ? 0 : -ovy[q] * BOUNCE; ovx[q] *= 0.86; qav[q] *= 0.75; }
        if ((cx - r < 0 && ovx[q] < 0) || (cx + r > B.w && ovx[q] > 0)) { ovx[q] = -ovx[q] * 0.6; }
      } else {
        ovx[q] += (-110 * ox[q] - 15 * ovx[q]) * h; ovy[q] += (-110 * oy[q] - 15 * ovy[q]) * h; qav[q] += (-110 * qa[q] - 15 * qav[q]) * h;
        ox[q] += ovx[q] * h; oy[q] += ovy[q] * h; qa[q] += qav[q] * h;
      }
      qc[q] = Math.cos(qa[q]); qs[q] = Math.sin(qa[q]);
    }
  }
  function shatter(h) {
    pieces(h);
    const k = Math.min(1, h * 22);
    for (let i = 0; i < N; i++) {
      const q = pc[i], tx = qx[q] + ox[q] + lx[i] * qc[q] - ly[i] * qs[q], ty = qy[q] + oy[q] + lx[i] * qs[q] + ly[i] * qc[q];
      px[i] += (tx - px[i]) * k; py[i] += (ty - py[i]) * k; vx[i] = ovx[q]; vy[i] = ovy[q];
    }
  }
  function pulse(h) {
    const ph = S.scene % BEAT, e = Math.exp(-ph * 7), rf = ph / BEAT * S.rad * 1.6, rot = S.scene * TAU / LOOP * 0.25, base = Math.min(B.w, B.h) * 0.42;
    for (let i = 0; i < N; i++) {
      const b = brk[i], d = dist0[i], a = ang0[i], ring = i & 3, wave = 7 * e * Math.exp(-(((d - rf) / 9) ** 2)), fr = d * (1 + 0.08 * e) + wave;
      const rr = base * (0.38 + ring * 0.2) * (1 + 0.1 * e), ra = a + rot * (ring & 1 ? 1 : -1);
      const tx = S.cx + Math.cos(a) * fr * (1 - b) + Math.cos(ra) * rr * b, ty = S.cy + Math.sin(a) * fr * (1 - b) + Math.sin(ra) * rr * b;
      vx[i] += (320 * (tx - px[i]) - 30 * vx[i]) * h; vy[i] += (320 * (ty - py[i]) - 30 * vy[i]) * h;
      px[i] += vx[i] * h; py[i] += vy[i] * h;
    }
  }
  const MOVE = { flock, fluid, spring, shatter, pulse };

  function push(dt) {
    if (!S.on) return;
    const R = PUSH_R, F = 2600 * dt, X = S.mx, Y = S.my;
    if (S.motion === 'shatter') {
      for (let q = 0; q < PIECES; q++) {
        const dx = qx[q] + ox[q] - X, dy = qy[q] + oy[q] - Y, d = Math.hypot(dx, dy) + 0.01, lim = R + qr[q];
        if (d < lim) { const f = F * 1.6 * (1 - d / lim) / d; ovx[q] += dx * f; ovy[q] += dy * f; qav[q] += (dx > 0 ? 1 : -1) * F * 0.02; }
      }
      return;
    }
    for (let i = 0; i < N; i++) {
      const dx = px[i] - X, dy = py[i] - Y, d2 = dx * dx + dy * dy;
      if (d2 < R * R && d2 > 0.01) { const d = Math.sqrt(d2), f = F * (1 - d / R) / d; vx[i] += dx * f; vy[i] += dy * f; }
    }
  }
  function step(dt) {
    const C = CYCLE[S.timing]; S.sc = speedAt(S.scene % C);
    const h = dt * S.sc; S.scene += h;
    const p = S.scene % C;
    for (let e = 0; e < S.nel; e++) elB[e] = clamp(brkAt(e, p), 0, 1);
    let sum = 0;
    for (let i = 0; i < N; i++) { brk[i] = elB[el[i]]; sum += brk[i]; }
    const mean = sum / N; if (Math.abs(mean - S.mean) > 1e-4) S.dir = mean > S.mean ? 1 : -1; S.mean = mean;
    push(dt); if (h > 0) MOVE[S.motion](h);
  }

  function splat() {
    const w = B.w, h = B.h, aw = B.aw, ar = B.ar, ag = B.ag, ab = B.ab;
    aw.fill(0); ar.fill(0); ag.fill(0); ab.fill(0);
    for (let i = 0; i < N; i++) {
      const x = px[i], y = py[i];
      if (!(x >= 1 && x < w - 1 && y >= 1 && y < h - 1)) continue;
      const ix = x | 0, iy = y | 0, fx = x - ix - 0.5, fy = y - iy - 0.5;
      WX[0] = 0.5 * (0.5 - fx) ** 2; WX[1] = 0.75 - fx * fx; WX[2] = 0.5 * (0.5 + fx) ** 2;
      WY[0] = 0.5 * (0.5 - fy) ** 2; WY[1] = 0.75 - fy * fy; WY[2] = 0.5 * (0.5 + fy) ** 2;
      for (let a = 0; a < 3; a++) {
        const row = (iy + a - 1) * w + ix - 1;
        for (let c = 0; c < 3; c++) { const k = row + c, q = WX[c] * WY[a]; aw[k] += q; ar[k] += q * cr[i]; ag[k] += q * cg[i]; ab[k] += q * cb[i]; }
      }
    }
  }
  function tone(gain) {
    const n = B.w * B.h, aw = B.aw, I = B.I, ar = B.ar, ag = B.ag, ab = B.ab, bw = B.bw, gf = flash() * gain;
    blur(aw, B.t1, bw, 1); blur(ar, B.t1, B.br, 1); blur(ag, B.t1, B.bg, 1); blur(ab, B.t1, B.bb, 1);
    for (let k = 0; k < n; k++) {
      const a = aw[k] * 0.5 + bw[k];
      if (a > 1e-4) { I[k] = 1 - Math.exp(-a * gf); ar[k] = (ar[k] * 0.5 + B.br[k]) / a; ag[k] = (ag[k] * 0.5 + B.bg[k]) / a; ab[k] = (ab[k] * 0.5 + B.bb[k]) / a; } else I[k] = 0;
    }
  }
  function nearest(r, g, b) {
    let best = 0, bd = 1e9;
    const top = Math.min(r, g, b) > 180 ? 5 : 4;
    for (let s = 0; s < top; s++) { const c = SWATCH[s], d = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2; if (d < bd) { bd = d; best = s; } }
    return best;
  }
  function blur(src, tmp, dst, r) {
    const w = B.w, h = B.h, k = 1 / (2 * r + 1);
    for (let y = 0; y < h; y++) {
      const row = y * w; let s = 0;
      for (let x = -r; x <= r; x++) s += src[row + clamp(x, 0, w - 1)];
      for (let x = 0; x < w; x++) { tmp[row + x] = s * k; s += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)]; }
    }
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += tmp[clamp(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) { dst[y * w + x] = s * k; s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; }
    }
  }
  function present(g, W, H) { B.ctx.putImageData(B.img, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(B.cv, 0, 0, W, H); g.imageSmoothingEnabled = true; }
  function bloom(g, W, H, a1, a2) {
    const s1 = B.s1, s2 = B.s2;
    s1.ctx.drawImage(B.cv, 0, 0, s1.cv.width, s1.cv.height); s2.ctx.drawImage(s1.cv, 0, 0, s2.cv.width, s2.cv.height);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = a1; g.drawImage(s1.cv, 0, 0, W, H); g.globalAlpha = a2; g.drawImage(s2.cv, 0, 0, W, H);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  function surfFlat(g, W, H) {
    tone(3.2);
    const w = B.w, h = B.h, I = B.I, d = B.img.data, qi = B.qi, TH = 0.42, SH = 2;
    for (let k = 0; k < w * h; k++) if (I[k] > TH) qi[k] = nearest(B.ar[k], B.ag[k], B.ab[k]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x, o = k * 4;
      if (I[k] > TH) { const s = SWATCH[qi[k]]; d[o] = s[0]; d[o + 1] = s[1]; d[o + 2] = s[2]; }
      else if (x >= SH && y >= SH && I[k - SH * w - SH] > TH) { d[o] = 52; d[o + 1] = 32; d[o + 2] = 98; }
      else { d[o] = 17; d[o + 1] = 16; d[o + 2] = 26; }
      d[o + 3] = 255;
    }
    present(g, W, H);
  }
  function surfGlow(g, W, H) {
    tone(2.6);
    const n = B.w * B.h, I = B.I, d = B.img.data;
    for (let k = 0; k < n; k++) { const v = I[k], o = k * 4; d[o] = 5 + B.ar[k] * v; d[o + 1] = 5 + B.ag[k] * v; d[o + 2] = 9 + B.ab[k] * v; d[o + 3] = 255; }
    present(g, W, H); bloom(g, W, H, 0.8, 1);
  }
  function surfCrt(g, W, H) {
    tone(3);
    const n = B.w * B.h, I = B.I, d = B.img.data, pr = B.pr, pg = B.pg, pb = B.pb, map = B.map;
    for (let k = 0; k < n; k++) { const v = I[k]; pr[k] = Math.max(B.ar[k] * v, pr[k] * 0.84); pg[k] = Math.max(B.ag[k] * v, pg[k] * 0.84); pb[k] = Math.max(B.ab[k] * v, pb[k] * 0.84); }
    for (let o = 0; o < n; o++) {
      const s = map[o], q = o * 4;
      if (s < 0) { d[q] = 0; d[q + 1] = 0; d[q + 2] = 0; } else { d[q] = 4 + pr[s]; d[q + 1] = 10 + pg[s]; d[q + 2] = 7 + pb[s]; }
      d[q + 3] = 255;
    }
    present(g, W, H); bloom(g, W, H, 0.5, 0.75);
    const s = H / B.h; g.fillStyle = 'rgba(0,0,0,.42)'; g.beginPath();
    for (let y = 0; y < B.h; y++) g.rect(0, (y + 0.62) * s, W, s * 0.38);
    g.fill(); g.fillStyle = S.vig; g.fillRect(0, 0, W, H);
  }
  function surfDither(g, W, H) {
    tone(3); blur(B.I, B.t1, B.t2, 2);
    const w = B.w, h = B.h, I = B.I, T = B.t2, L = B.bgL, d = B.img.data, f = flash();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x, o = k * 4, on = (I[k] * 0.85 + T[k] * 0.8) * f + L[k] > BAYER[((y & 3) << 2) | (x & 3)];
      d[o] = on ? 236 : 26; d[o + 1] = on ? 231 : 17; d[o + 2] = on ? 222 : 56; d[o + 3] = 255;
    }
    present(g, W, H);
  }
  function surfHalftone(g, W, H) {
    tone(3);
    const w = B.w, h = B.h, I = B.I, sc = W / w, cw = B.ccw, ch = B.cch;
    for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
      const x0 = cx * HT - (cy & 1 ? HT / 2 : 0), y0 = cy * HT, q = cy * cw + cx; let s = 0, r = 0, gg = 0, b = 0;
      for (let yy = y0; yy < y0 + HT; yy++) for (let xx = x0; xx < x0 + HT; xx++) {
        if (xx < 0 || xx >= w || yy >= h) continue;
        const k = yy * w + xx, v = I[k]; s += v; r += B.ar[k] * v; gg += B.ag[k] * v; b += B.ab[k] * v;
      }
      const m = s / (HT * HT);
      B.crr[q] = m > 0.02 ? Math.sqrt(m) * HT * 0.74 * sc : 0; B.ccx[q] = (x0 + HT / 2) * sc; B.ccy[q] = (y0 + HT / 2) * sc;
      if (s > 0) B.cki[q] = nearest(r / s, gg / s, b / s);
    }
    g.fillStyle = '#ece7de'; g.fillRect(0, 0, W, H);
    for (let ink = 0; ink < 5; ink++) {
      g.fillStyle = INK[ink]; g.beginPath();
      for (let q = 0; q < B.cells; q++) if (B.crr[q] > 0 && B.cki[q] === ink) { const x = B.ccx[q], y = B.ccy[q], r = B.crr[q]; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
      g.fill();
    }
  }
  const SURF = { flat: surfFlat, halftone: surfHalftone, crt: surfCrt, glow: surfGlow, dither: surfDither };

  function tag(g, s, x, y, c, right) {
    const K = S.K, w = g.measureText(s).width + 16 * K, hh = 22 * K, x0 = right ? x - w : x;
    g.fillStyle = COL.chip; g.beginPath(); g.roundRect(x0, y, w, hh, 6 * K); g.fill();
    g.fillStyle = c; g.fillText(s, x0 + 8 * K, y + hh / 2 + 0.5);
  }
  function status() {
    const C = CYCLE[S.timing], p = S.scene % C, st = S.mean < 0.03 ? 'FORMED' : S.mean > 0.97 ? 'BROKEN' : S.dir > 0 ? 'BREAKING' : 'FORMING';
    if (S.timing === 'beat') return `${st}  BEAT ${Math.floor(p / BEAT) + 1} OF 4`;
    if (S.timing === 'loop') return `${st}  ${p.toFixed(1)} / ${LOOP.toFixed(1)} S`;
    if (S.timing === 'ramp') return `${st}  SPEED ${S.sc.toFixed(2)}x`;
    return `${st}  40 MS PER ELEMENT`;
  }
  function timeline(g, W, H, pad) {
    const K = S.K, x0 = pad + 6 * K, x1 = W - pad - 6 * K, y = H - pad - 14 * K, bw = (x1 - x0) / SAMPLES, C = CYCLE[S.timing];
    g.fillStyle = COL.chip; g.beginPath(); g.roundRect(pad, y - 7 * K, W - pad * 2, 20 * K, 6 * K); g.fill();
    for (let pass = 0; pass < 3; pass++) {
      g.fillStyle = [COL.amber, COL.line, COL.violet][pass]; g.beginPath();
      for (let j = 0; j < SAMPLES; j++) {
        const slow = lineS[j] < 0.9, formed = lineB[j] < 0.5;
        if ((pass === 2 && slow) || (pass === 0 && !slow && formed) || (pass === 1 && !slow && !formed)) g.rect(x0 + j * bw, y, bw + 0.5, 6 * K);
      }
      g.fill();
    }
    g.fillStyle = '#fff'; g.fillRect(x0 + (S.scene % C) / C * (x1 - x0) - 1, y - 4 * K, 2, 14 * K);
  }
  function hud(g, W, H) {
    const K = S.K, pad = 12 * K, sc = W / B.w;
    g.font = `600 ${Math.round(12 * K)}px ${MONO}`; g.textBaseline = 'middle'; g.textAlign = 'left';
    tag(g, S.code, pad, pad, COL.cream, false);
    const phone = W < 600; tag(g, status(), phone ? pad : W - pad, phone ? pad + 28 * K : pad, S.timing === 'ramp' && S.sc < 0.9 ? COL.violet : COL.amber, !phone);
    timeline(g, W, H, pad);
    if (!S.used) { g.font = `${Math.round(11 * K)}px ${MONO}`; tag(g, 'drag on the picture to push the particles', pad, H - pad - 48 * K, COL.dim, false); }
    if (S.on) { g.strokeStyle = 'rgba(236,231,222,.7)'; g.lineWidth = 1.5; g.beginPath(); g.arc(S.mx * sc, S.my * sc, PUSH_R * sc, 0, TAU); g.stroke(); }
  }

  function resize(g, W, H, narrow) {
    const w = narrow ? 240 : 320, h = narrow ? 300 : 180, ow = B.w, oh = B.h;
    S.W = W; S.H = H;
    S.vig = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.55);
    S.vig.addColorStop(0, 'rgba(0,0,0,0)'); S.vig.addColorStop(1, 'rgba(0,0,0,.6)');
    if (w === ow && h === oh) return;
    alloc(w, h);
    const r = rng(77);
    for (let i = 0; i < N; i++) { if (ow) { px[i] *= w / ow; py[i] *= h / oh; } else { px[i] = r() * w; py[i] = r() * h; } }
    buildForm();
  }
  function draw(g, t, W, H, narrow) {
    if (W !== S.W || H !== S.H || !B.w) resize(g, W, H, narrow);
    const dt = S.lt < 0 ? 0 : clamp(t - S.lt, 0, 0.05); S.lt = t;
    step(dt); splat(); SURF[S.surface](g, W, H); hud(g, W, H);
  }

  function promptText() {
    const F = { word: `The word ${word()} as 1,500 particles`, logo: 'A logo mark, a ring crossed by a diagonal bar, as 1,500 particles', bars: 'A bar chart of 5 bars on a baseline as 1,500 particles', grid: 'A 12 x 7 grid of dots as 1,500 particles' };
    const M = {
      flock: 'that flock into place like boids (separation, alignment and cohesion, then each one steers to its own target point)',
      fluid: 'that dissolve into curl-noise currents and flow back into the form',
      spring: `that scatter and spring back on damped springs (stiffness ${KS}, damping ${CS}, about 18% overshoot)`,
      shatter: `that shatter into ${PIECES} pieces, fall with gravity, bounce on the floor and reassemble`,
      pulse: 'that pulse on every beat at 120 BPM (scale 1.08 and a ripple from the center) and open into 4 turning rings when the form breaks',
    };
    const T = { stagger: 'staggered 40 ms left to right', beat: 'on a 120 BPM beat: formed on beat 1, broken on beat 3 of every bar', loop: `as a seamless ${LOOP} s loop whose end flows into its start`, ramp: `with a speed ramp down to ${SLOW}x slow motion at the moment the form breaks` };
    const U = {
      flat: 'in a flat palette (coral, amber, cyan, violet and cream) with a hard 2 px offset shadow',
      halftone: `printed as halftone dots on a ${HT} px grid on cream paper`,
      crt: 'through a phosphor CRT pass with scanlines, glow, persistence and slight curvature',
      glow: 'with a glow: a blurred low-res copy added on top',
      dither: 'as a 1-bit ordered Bayer dither (4 x 4 matrix) in two colors',
    };
    return `${F[S.form]} ${M[S.motion]}, ${T[S.timing]}, ${U[S.surface]}, drawn on a 320x180 buffer scaled up crisp, 1280x720, 60 fps, 8 s.`;
  }
  const shareCode = () => `${S.form === 'word' && word() !== 'MOTION' ? 'word:' + word() : S.form}/${S.motion}/${S.surface}/${S.timing}`;
  function parse(s) {
    const parts = s.trim().split('/'); if (parts.length !== 4) return null;
    /** @type {Record<string, string>} */
    const pick = {}; let f = parts[0].trim();
    if (/^word:/i.test(f)) { pick.text = f.slice(5).slice(0, MAX_TEXT); f = 'word'; }
    for (let r = 0; r < ROWS.length; r++) {
      const id = (r ? parts[r] : f).trim().toLowerCase();
      if (!ROWS[r].opts.some(o => o[0] === id)) return null;
      pick[ROWS[r].key] = id;
    }
    if (pick.form === 'word' && pick.text === undefined) pick.text = 'MOTION';
    return pick;
  }

  function buildDom() {
    root.classList.add('wb-mixer');
    const row = r => `<div class="wb-mixer-row" data-k="${r.key}"><span class="wb-mixer-gl">${r.label}</span>${r.opts.map(o => `<button data-v="${o[0]}">${o[1]}</button>`).join('')}${r.key === 'form' ? `<input class="wb-mixer-text" type="text" maxlength="${MAX_TEXT}" spellcheck="false" autocomplete="off" aria-label="The word to show, up to ${MAX_TEXT} characters">` : ''}</div>`;
    const box = (cls, label, inner) => `<div class="wb-mixer-box ${cls}"><div class="wb-mixer-bar"><span>${label}</span><button class="wb-mixer-copy">Copy</button></div>${inner}</div>`;
    root.innerHTML = `<div class="head"><h3>Recipe mixer</h3><p class="dim">Good motion design is a combination: a form, a motion that breaks it and builds it again, a surface that gives it a look, and a timing that decides when. Pick one chip in each row. 4 forms, 5 motions, 5 surfaces and 4 timings make 400 recipes, all rendered live from the same 1,500 particles on a low-res buffer that is scaled up crisp. Drag on the picture to push the particles, then copy the prompt or open the card that shows each part alone.</p>
      <div class="wb-mixer-rows">${ROWS.map(row).join('')}</div><div class="btns wb-mixer-tools"><button class="wb-mixer-shuffle">Shuffle</button><span class="wb-mixer-n">400 recipes, one particle set</span></div></div>
      <div class="stage"><canvas id="wb-mixer-view" width="960" height="540" aria-label="The chosen recipe, live: particles that form a shape, break it and form it again"></canvas></div>
      <div class="foot"><div class="wb-mixer-out">${box('wb-mixer-say', 'Prompt', '<pre></pre>')}${box('wb-mixer-parts', 'See each part alone', '<ul></ul>')}${box('wb-mixer-share', 'Share string', '<div class="wb-mixer-code"><input type="text" spellcheck="false" autocomplete="off" aria-label="Share string: form/motion/surface/timing"></div><p class="wb-mixer-note"></p>')}</div></div>`;
  }
  buildDom();
  const q = sel => /** @type {HTMLElement} */ (root.querySelector(sel));
  const sayEl = q('.wb-mixer-say pre'), partsEl = q('.wb-mixer-parts ul'), noteEl = q('.wb-mixer-note');
  const textIn = /** @type {HTMLInputElement} */ (q('.wb-mixer-text')), codeIn = /** @type {HTMLInputElement} */ (q('.wb-mixer-code input'));
  const cv = /** @type {HTMLCanvasElement} */ (document.getElementById('wb-mixer-view'));
  const NOTE = 'Form/motion/surface/timing. Paste one and press Enter to load it; a word other than MOTION is written as word:HELLO.';

  function write() {
    S.code = shareCode();
    root.querySelectorAll('.wb-mixer-row').forEach(n => { const r = /** @type {HTMLElement} */ (n), k = r.dataset.k; r.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === S[k])); });
    sayEl.textContent = promptText();
    partsEl.innerHTML = ROWS.map(r => { const o = optOf(r); return `<li><span>${r.label}</span><b>${o[1]}</b><a href="#ex-${o[2]}">${o[3]}</a></li>`; }).join('');
    if (document.activeElement !== codeIn) codeIn.value = S.code;
    if (document.activeElement !== textIn) textIn.value = S.text;
    codeIn.classList.remove('bad'); noteEl.classList.remove('bad'); noteEl.textContent = NOTE;
  }
  function set(pick) {
    const old = { form: S.form, text: word(), motion: S.motion, surface: S.surface, timing: S.timing };
    Object.assign(S, pick);
    if (B.w && (old.form !== S.form || old.text !== word())) buildForm();
    if (B.w && S.motion === 'shatter' && old.motion !== 'shatter') resetPieces();
    if (old.timing !== S.timing) { S.scene = 0; sampleLine(); }
    if (old.surface !== S.surface && B.pr) { B.pr.fill(0); B.pg.fill(0); B.pb.fill(0); }
    write();
  }
  const deal = rng(20261210);
  function shuffle() {
    /** @type {Record<string, string>} */
    let pick = {};
    for (let t = 0; t < 8; t++) {
      pick = {}; let diff = 0;
      for (const r of ROWS) { const o = r.opts[Math.floor(deal() * r.opts.length)][0]; pick[r.key] = o; if (o !== S[r.key]) diff++; }
      if (diff >= 2) break;
    }
    set(pick);
  }
  function load() {
    const pick = parse(codeIn.value);
    if (!pick) { codeIn.classList.add('bad'); noteEl.classList.add('bad'); noteEl.textContent = 'Not a share string. Use form/motion/surface/timing, for example word/flock/crt/stagger.'; return; }
    set(pick);
  }
  function copyBtn(b, get) {
    b.onclick = () => navigator.clipboard.writeText(get()).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1200); }, () => { b.textContent = 'Copy failed'; });
  }
  function bind() {
    root.querySelectorAll('.wb-mixer-row button').forEach(n => {
      const b = /** @type {HTMLButtonElement} */ (n), k = /** @type {HTMLElement} */ (b.parentElement).dataset.k;
      b.onclick = () => set({ [k]: b.dataset.v });
    });
    textIn.addEventListener('input', () => { const v = textIn.value.replace(/\//g, '').slice(0, MAX_TEXT); if (v !== textIn.value) textIn.value = v; set({ text: v, form: 'word' }); });
    q('.wb-mixer-shuffle').onclick = shuffle;
    codeIn.addEventListener('keydown', e => { if (e.key === 'Enter') load(); });
    codeIn.addEventListener('change', load);
    const btns = /** @type {NodeListOf<HTMLButtonElement>} */ (root.querySelectorAll('.wb-mixer-copy'));
    copyBtn(btns[0], () => sayEl.textContent);
    copyBtn(btns[1], () => ROWS.map(r => { const o = optOf(r); return `${r.label}, ${o[1]}: ${o[3]} (index.html#ex-${o[2]})`; }).join('\n'));
    copyBtn(btns[2], () => codeIn.value);
    const at = e => { const r = cv.getBoundingClientRect(); S.mx = (e.clientX - r.left) * B.w / r.width; S.my = (e.clientY - r.top) * B.h / r.height; };
    cv.addEventListener('pointerdown', e => { S.on = true; S.used = true; at(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
    cv.addEventListener('pointermove', e => { if (S.on) at(e); });
    const end = () => { S.on = false; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  }

  write(); bind();
  addDemo(cv, (narrow, cw) => { const W = narrow ? 480 : 960; S.K = Math.min(1.6, Math.max(1, W / cw)); return narrow ? [480, 600] : [960, 540]; }, draw);
});
