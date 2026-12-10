/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Set 3 simulation and generative demos: fractal flames, Substrate cracks and an ant colony (Canvas 2D, CPU).
(function () {
  const { C, lerp, ease, seg } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2, RAD = Math.PI / 180;
  const FONT = '600 11px Bahnschrift, "Segoe UI", sans-serif';
  const hexRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  let seed = 0x2545f491;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) * 2.3283064365386963e-10; };
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

  function trackPointer(cv) {
    const p = { x: W / 2, y: H / 2, on: false, down: false, t0: 0, x0: 0, y0: 0, taps: 0, tx: 0, ty: 0 };
    const at = e => { const r = cv.getBoundingClientRect(); p.x = (e.clientX - r.left) * cv.width / r.width; p.y = (e.clientY - r.top) * cv.height / r.height; };
    cv.onpointermove = e => { at(e); p.on = true; };
    cv.onpointerdown = e => { at(e); p.on = true; p.down = true; p.t0 = performance.now(); p.x0 = p.x; p.y0 = p.y; };
    cv.onpointerup = e => { at(e); if (p.down && performance.now() - p.t0 < 260 && Math.hypot(p.x - p.x0, p.y - p.y0) < 8) { p.taps++; p.tx = p.x; p.ty = p.y; } p.down = false; };
    cv.onpointerleave = () => { p.on = false; p.down = false; };
    return p;
  }

  function rampLUT(stops, n) {
    const out = new Float32Array(n * 3), rgb = stops.map(s => hexRGB(s[1]));
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1); let j = 0;
      for (let m = 0; m < stops.length - 2; m++) if (k > stops[m + 1][0]) j = m + 1;
      const f = EX.clamp01((k - stops[j][0]) / (stops[j + 1][0] - stops[j][0]));
      for (let c = 0; c < 3; c++) out[i * 3 + c] = lerp(rgb[j][c], rgb[j + 1][c], f);
    }
    return out;
  }

  const VN = ['linear', 'sinusoidal', 'spherical', 'swirl', 'horseshoe', 'polar', 'heart', 'disc', 'spiral', 'julia', 'bubble'];
  const FLAMES = [
    { name: 'Swirl', zoom: 0.62, xf: [
      { w: 1, col: 0.05, rot: 0.3, sx: 0.66, sy: 0.6, e: 0.42, f: 0.22, spin: 0.21, v: [[3, 0.8], [0, 0.2]] },
      { w: 0.9, col: 0.55, rot: 2.4, sx: 0.55, sy: 0.7, e: -0.55, f: 0.1, spin: -0.14, v: [[2, 0.45], [0, 0.55]] },
      { w: 0.6, col: 1, rot: -1.6, sx: 0.7, sy: 0.5, e: 0.05, f: -0.6, spin: 0.09, v: [[1, 0.6], [3, 0.4]] }] },
    { name: 'Bubbles', zoom: 0.5, xf: [
      { w: 1, col: 0, rot: 0.2, sx: 0.5, sy: 0.5, e: 0, f: 0.62, spin: 0.12, v: [[2, 0.75], [0, 0.25]] },
      { w: 1, col: 0.5, rot: -0.4, sx: 0.5, sy: 0.5, e: -0.6, f: -0.36, spin: -0.1, v: [[2, 0.75], [0, 0.25]] },
      { w: 1, col: 1, rot: 0.9, sx: 0.5, sy: 0.5, e: 0.6, f: -0.36, spin: 0.07, v: [[2, 0.75], [0, 0.25]] }] },
    { name: 'Julia', zoom: 1.05, xf: [
      { w: 1.2, col: 0.1, rot: 0.8, sx: 0.9, sy: 0.9, e: 0.3, f: -0.1, spin: 0.17, v: [[9, 1]] },
      { w: 0.8, col: 0.6, rot: -0.5, sx: 0.6, sy: 0.6, e: -0.4, f: 0.4, spin: -0.12, v: [[5, 0.3], [0, 0.7]] },
      { w: 0.5, col: 1, rot: 2, sx: 0.5, sy: 0.5, e: 0.5, f: 0.5, spin: 0.08, v: [[6, 0.4], [1, 0.6]] }] },
    { name: 'Spiral', zoom: 0.6, xf: [
      { w: 1, col: 0, rot: 0.5, sx: 0.55, sy: 0.55, e: 0, f: 0.6, spin: 0.12, v: [[8, 0.3], [0, 0.7]] },
      { w: 1, col: 0.5, rot: 2.6, sx: 0.55, sy: 0.55, e: -0.55, f: -0.32, spin: -0.09, v: [[8, 0.3], [0, 0.7]] },
      { w: 1, col: 1, rot: 4.7, sx: 0.55, sy: 0.55, e: 0.55, f: -0.32, spin: 0.06, v: [[3, 0.4], [0, 0.6]] }] },
  ];
  const NP = 4096;
  let VX = 0, VY = 0;

  function vary(id, w, x, y, r2, r) {
    switch (id) {
      case 0: VX += w * x; VY += w * y; break;
      case 1: VX += w * Math.sin(x); VY += w * Math.sin(y); break;
      case 2: VX += w * x / r2; VY += w * y / r2; break;
      case 3: { const s = Math.sin(r2), c = Math.cos(r2); VX += w * (x * s - y * c); VY += w * (x * c + y * s); break; }
      case 4: VX += w * (x - y) * (x + y) / r; VY += w * 2 * x * y / r; break;
      case 5: VX += w * Math.atan2(x, y) / Math.PI; VY += w * (r - 1); break;
      case 6: { const th = Math.atan2(x, y); VX += w * r * Math.sin(th * r); VY -= w * r * Math.cos(th * r); break; }
      case 7: { const th = Math.atan2(x, y) / Math.PI; VX += w * th * Math.sin(Math.PI * r); VY += w * th * Math.cos(Math.PI * r); break; }
      case 8: { const th = Math.atan2(x, y); VX += w * (Math.cos(th) + Math.sin(r)) / r; VY += w * (Math.sin(th) - Math.cos(r)) / r; break; }
      case 9: { const th = Math.atan2(y, x) * 0.5 + (rnd() < 0.5 ? 0 : Math.PI), q = Math.sqrt(r); VX += w * q * Math.cos(th); VY += w * q * Math.sin(th); break; }
      case 10: { const k = 4 / (r2 + 4); VX += w * k * x; VY += w * k * y; break; }
      default: break;
    }
  }

  function flameState() {
    const bg = new Uint8ClampedArray(W * H * 3), img = new ImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.hypot((x - W / 2) / W, (y - H / 2) / W) * 2, k = Math.max(0, 1 - d * 1.1), j = (y * W + x) * 3, n = (rnd() - 0.5) * 3;
      bg[j] = 7 + 16 * k * k + n; bg[j + 1] = 6 + 12 * k * k + n; bg[j + 2] = 13 + 34 * k * k + n;
    }
    img.data.fill(255);
    const F = { px: new Float32Array(NP), py: new Float32Array(NP), pc: new Float32Array(NP), hist: new Float32Array(W * H * 2), bg, img, max: 8, gamma: 0, lut: new Float32Array(1024), n: 0, tot: 1, dx: 0, dy: 0 };
    return Object.assign(F, { xf: new Float64Array(48), cw: new Float64Array(8), col: new Float32Array(8), vi: new Int8Array(32), vw: new Float32Array(32), rc: new Float64Array(8), rs: new Float64Array(8),
      pal: rampLUT([[0, '#3b5bd9'], [0.2, C.cyan], [0.42, C.violet], [0.66, C.coral], [0.86, C.amber], [1, C.cream]], 256) });
  }

  function flameXforms(F, P, t) {
    let tot = 0;
    for (let i = 0; i < P.xf.length; i++) {
      const x = P.xf[i], r = x.rot + x.spin * t, cr = Math.cos(r), sr = Math.sin(r), o = i * 6;
      F.xf[o] = x.sx * cr; F.xf[o + 1] = -x.sy * sr; F.xf[o + 2] = x.sx * sr; F.xf[o + 3] = x.sy * cr;
      F.xf[o + 4] = x.e + 0.1 * Math.sin(t * 0.37 + i * 2.1) + (i === 0 ? F.dx : 0);
      F.xf[o + 5] = x.f + 0.1 * Math.cos(t * 0.29 + i * 1.3) + (i === 0 ? F.dy : 0);
      tot += x.w; F.cw[i] = tot; F.col[i] = x.col;
      for (let k = 0; k < 4; k++) { const v = x.v[k]; F.vi[i * 4 + k] = v ? v[0] : -1; F.vw[i * 4 + k] = v ? v[1] : 0; }
    }
    F.n = P.xf.length; F.tot = tot;
  }

  function flameRun(F, n, sym, cam, zoom, plot) {
    const { px, py, pc, hist, xf, cw, col, vi, vw } = F, s = zoom * H * 0.5, ns = Math.max(1, Math.min(8, sym | 0));
    for (let k = 0; k < ns; k++) { F.rc[k] = Math.cos(cam + TAU * k / ns) * s; F.rs[k] = Math.sin(cam + TAU * k / ns) * s; }
    for (let q = 0; q < n; q++) {
      const i = q & (NP - 1), pick = rnd() * F.tot; let j = 0;
      for (let m = 0; m < F.n - 1; m++) if (pick > cw[m]) j = m + 1;
      const o = j * 6, x0 = px[i], y0 = py[i];
      const x = xf[o] * x0 + xf[o + 1] * y0 + xf[o + 4], y = xf[o + 2] * x0 + xf[o + 3] * y0 + xf[o + 5];
      VX = 0; VY = 0;
      const r2 = x * x + y * y + 1e-9, rr = Math.sqrt(r2);
      for (let m = 0; m < 4; m++) { const id = vi[j * 4 + m]; if (id < 0) break; vary(id, vw[j * 4 + m], x, y, r2, rr); }
      if (!(VX * VX + VY * VY < 1e6)) { px[i] = rnd() * 2 - 1; py[i] = rnd() * 2 - 1; continue; }
      px[i] = VX; py[i] = VY; const c = (pc[i] + col[j]) * 0.5; pc[i] = c;
      if (!plot) continue;
      const r = ns > 1 ? (rnd() * ns) | 0 : 0, X = W * 0.5 + VX * F.rc[r] - VY * F.rs[r], Y = H * 0.5 + VX * F.rs[r] + VY * F.rc[r];
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const h = ((Y | 0) * W + (X | 0)) * 2;
      hist[h] += c; hist[h + 1] += 1;
    }
  }

  function flameShow(F, g, gamma, decay) {
    if (F.gamma !== gamma) { F.gamma = gamma; for (let i = 0; i < 1024; i++) F.lut[i] = Math.pow(i / 1023, 1 / gamma); }
    const { hist, bg, lut, pal } = F, d = F.img.data, K2 = 0.06, inv = 1 / Math.log(1 + F.max * K2); let mx = 0;
    for (let p = 0, q = 0, b = 0, h = 0; p < W * H; p++, q += 4, b += 3, h += 2) {
      const n = hist[h + 1]; let r = bg[b], gg = bg[b + 1], bl = bg[b + 2];
      if (n > 0.02) {
        if (n > mx) mx = n;
        const a = lut[Math.min(1023, (Math.log(1 + n * K2) * inv * 1023) | 0)], ia = 1 - a, hot = a > 0.8 ? (a - 0.8) * 300 : 0, k = a * 1.15;
        const c = Math.min(255, (hist[h] / n * 255) | 0) * 3;
        r = r * ia + pal[c] * k + hot; gg = gg * ia + pal[c + 1] * k + hot; bl = bl * ia + pal[c + 2] * k + hot;
        hist[h] *= decay; hist[h + 1] = n * decay;
      } else if (n > 0) { hist[h] = hist[h + 1] = 0; }
      d[q] = r; d[q + 1] = gg; d[q + 2] = bl;
    }
    F.max = Math.max(8, lerp(F.max, mx, 0.2));
    g.putImageData(F.img, 0, 0);
  }

  function flameHud(g, F, P, L, k) {
    g.font = FONT; g.textBaseline = 'middle';
    for (let i = 0; i < P.xf.length; i++) {
      const x = P.xf[i], p = ((x.col * 255) | 0) * 3, y = 22 + i * 18;
      g.fillStyle = `rgb(${F.pal[p] | 0},${F.pal[p + 1] | 0},${F.pal[p + 2] | 0})`; g.beginPath(); g.arc(24, y, 4, 0, TAU); g.fill();
      g.fillStyle = 'rgba(244,239,230,0.72)'; g.fillText(x.v.map(v => `${VN[v[0]]} ${Math.round(v[1] * 100)}%`).join(' + '), 36, y);
    }
    g.fillStyle = 'rgba(244,239,230,0.45)';
    g.fillText(`${P.name}: ${P.xf.length} transforms, ${L.p.sym > 1 ? L.p.sym + '-fold symmetry' : 'no symmetry'}, ${L.p.k}k samples a frame`, 18, H - 18);
    if (k < 1) { g.fillStyle = `rgba(7,6,13,${1 - k})`; g.fillRect(0, 0, W, H); }
  }

  function flameSetup(cv, L) {
    const g = cv.getContext('2d'), F = flameState(), ptr = trackPointer(cv);
    if (L.preset === undefined) L.preset = 0;
    let cur = -1, since = 0, st = 0;
    return (t, dt) => {
      const P = FLAMES[L.preset];
      st += dt * L.p.speed;
      if (cur !== L.preset) {
        cur = L.preset; since = t; F.hist.fill(0); F.max = 8;
        for (let i = 0; i < NP; i++) { F.px[i] = rnd() * 2 - 1; F.py[i] = rnd() * 2 - 1; F.pc[i] = rnd(); }
        flameXforms(F, P, st); flameRun(F, NP * 12, 1, 0, P.zoom, false);
      }
      const s = 1 / (H * 0.5 * P.zoom), tx = ptr.on ? (ptr.x - W / 2) * s * 0.5 : 0.22 * Math.sin(t * 0.23), ty = ptr.on ? (ptr.y - H / 2) * s * 0.5 : 0.16 * Math.sin(t * 0.17 + 1);
      F.dx += (tx - F.dx) * Math.min(1, dt * 2.5); F.dy += (ty - F.dy) * Math.min(1, dt * 2.5);
      flameXforms(F, P, st);
      flameRun(F, L.p.k * 1000, L.p.sym, st * 0.05, P.zoom, true);
      flameShow(F, g, L.p.gamma, 0.96);
      flameHud(g, F, P, L, ease.out(seg(t - since, 0, 0.6)));
    };
  }

  EX.add({
    cat: 'sim', id: 'sim3-flame', title: 'Fractal flame', aka: 'Electric Sheep, Apophysis flame, iterated function system (IFS), chaos game, nonlinear variations, log-density display', tool: 'Canvas 2D (chaos game with nonlinear variations + log-density tone mapping)', runs: 'CPU',
    notice: 'Three transforms, each an affine move followed by a bent "variation" such as swirl or spherical. A point jumps through randomly chosen transforms over and over, and every landing adds light to a histogram; the color is the average of the transforms it passed. Log density with a gamma curve turns millions of hits into silk. Move the pointer to drag the first transform, and pick a variation set with the buttons.',
    use: 'luminous backgrounds, title-sequence textures, music visuals, abstract loops that never repeat',
    params: [
      { key: 'sym', label: 'Rotational symmetry', min: 1, max: 8, step: 1, value: 1 },
      { key: 'speed', label: 'Morph speed', min: 0, max: 3, step: 0.1, value: 1, unit: 'x' },
      { key: 'k', label: 'Samples a frame (thousands)', min: 20, max: 300, step: 10, value: 50 },
      { key: 'gamma', label: 'Gamma', min: 1.2, max: 6, step: 0.1, value: 3.2 },
    ],
    controls: FLAMES.map((f, i) => ({ label: f.name, on: i === 0, fn: L => { L.preset = i; } })),
    prompt: 'Fractal flame in the Electric Sheep style: 3 transforms, each an affine map followed by a weighted blend of nonlinear variations (swirl 80% + linear 20%, spherical 45% + linear 55%, sinusoidal 60% + swirl 40%), run with the chaos game on 4,096 walkers, {k} thousand samples a frame into a 640 x 360 histogram of hit count and color index that keeps 96% of its value each frame. Log-density tone mapping with gamma {gamma}, a white-hot core above 80% density, color from a cobalt, cyan, violet, coral, amber and cream gradient indexed by the running average of the color of each transform a point passed through. {sym}-fold rotational symmetry (1 means none), each transform rotates slowly at {speed} speed, the pointer drags the offset of the first transform, a legend lists each transform and its variations.',
    setup: flameSetup,
  });

  const SUB_PAPER = hexRGB(C.paper), SUB_INK = hexRGB('#1b1930'), MAXC = 240;
  const SUB_SAND = [C.coral, C.amber, C.cyan, C.violet, '#1d1b3a', '#4fae7c', '#d9738f', '#e8c27a', '#6b8fb0'].map(hexRGB);

  function subState() {
    const S = { cg: new Float32Array(W * H), buf: new Float32Array(W * H * 3), img: new ImageData(W, H), n: 0, rings: [], cells: new Int32Array(1 << 16), nc: 0 };
    S.img.data.fill(255);
    return Object.assign(S, { x: new Float32Array(MAXC), y: new Float32Array(MAXC), t: new Float32Array(MAXC), g: new Float32Array(MAXC), col: new Uint8Array(MAXC), born: new Float32Array(MAXC) });
  }

  function subReset(S, L) {
    S.cg.fill(10001); S.n = 0; S.nc = 0;
    for (let i = 0; i < W * H; i++) { const k = 0.985 + rnd() * 0.015; S.buf[i * 3] = SUB_PAPER[0] * k; S.buf[i * 3 + 1] = SUB_PAPER[1] * k; S.buf[i * 3 + 2] = SUB_PAPER[2] * k; }
    for (let k = 0; k < 16; k++) subMark(S, ((rnd() * H) | 0) * W + ((rnd() * W) | 0), rnd() * 360);
    for (let k = 0; k < 5; k++) subMake(S, L, 0);
    for (let s = 0; s < 640; s++) for (let i = 0; i < S.n; i++) subMove(S, i, L, -9);
  }

  function subMark(S, k, a) {
    if (S.cg[k] > 10000) { if (S.nc < S.cells.length) S.cells[S.nc++] = k; else S.cells[(rnd() * S.nc) | 0] = k; }
    S.cg[k] = a;
  }

  function subStart(S, i, ang) {
    const k = S.cells[(rnd() * S.nc) | 0], a = S.cg[k], px = k % W, py = (k / W) | 0;
    const t = a + (rnd() < 0.5 ? -1 : 1) * (ang + rnd() * 4.2 - 2.1);
    S.x[i] = px + 0.61 * Math.cos(t * RAD); S.y[i] = py + 0.61 * Math.sin(t * RAD); S.t[i] = t;
  }

  function subMake(S, L, now) {
    if (S.n >= Math.min(MAXC, L.p.maxc)) return;
    const i = S.n++; S.g[i] = rnd() * 0.2; S.col[i] = (rnd() * SUB_SAND.length) | 0; S.born[i] = now;
    subStart(S, i, L.p.angle);
  }

  function subPlot(b, x, y, c, a) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const j = ((y | 0) * W + (x | 0)) * 3;
    b[j] += (c[0] - b[j]) * a; b[j + 1] += (c[1] - b[j + 1]) * a; b[j + 2] += (c[2] - b[j + 2]) * a;
  }

  function subSand(S, i, x, y, st, ct, grains) {
    let rx = x, ry = y;
    for (let k = 0; k < 900; k++) {
      rx += 0.81 * st; ry -= 0.81 * ct;
      if (rx < 0 || ry < 0 || rx >= W || ry >= H || S.cg[(ry | 0) * W + (rx | 0)] < 10000) break;
    }
    if (grains < 2) return;
    const g = Math.min(1, Math.max(0, S.g[i] + (rnd() - 0.5) * 0.1)), c = SUB_SAND[S.col[i]], w = g / (grains - 1);
    S.g[i] = g;
    for (let k = 0; k < grains; k++) { const f = Math.sin(Math.sin(k * w)); subPlot(S.buf, x + (rx - x) * f, y + (ry - y) * f, c, 0.1 - k / (grains * 10)); }
  }

  function subMove(S, i, L, now) {
    const t = S.t[i], ct = Math.cos(t * RAD), st = Math.sin(t * RAD);
    const x = (S.x[i] += 0.42 * ct), y = (S.y[i] += 0.42 * st);
    const cx = Math.floor(x + rnd() * 0.66 - 0.33), cy = Math.floor(y + rnd() * 0.66 - 0.33);
    subSand(S, i, x, y, st, ct, L.p.sand);
    subPlot(S.buf, x + rnd() * 0.66 - 0.33, y + rnd() * 0.66 - 0.33, SUB_INK, 0.36);
    if (cx >= 0 && cy >= 0 && cx < W && cy < H) {
      const k = cy * W + cx, a = S.cg[k];
      if (a > 10000 || Math.abs(a - t) < 5) { subMark(S, k, t); return; }
      if (Math.abs(a - t) <= 2) return;
    }
    subStart(S, i, L.p.angle); S.born[i] = now; subMake(S, L, now);
  }

  function subSeed(S, L, x, y, now) {
    const a = rnd() * 360, k = Math.min(H - 1, Math.max(0, y | 0)) * W + Math.min(W - 1, Math.max(0, x | 0));
    subMark(S, k, a);
    for (let s = 0; s < 2; s++) {
      const i = S.n < MAXC ? S.n++ : (rnd() * S.n) | 0, t = a + 90 + s * 180;
      S.x[i] = x; S.y[i] = y; S.t[i] = t; S.g[i] = rnd() * 0.3; S.col[i] = (rnd() * SUB_SAND.length) | 0; S.born[i] = now;
    }
    S.rings.push({ x, y, t: now }); if (S.rings.length > 6) S.rings.shift();
  }

  function subShow(S, g, now, ptr, fade) {
    const d = S.img.data, b = S.buf;
    for (let p = 0, q = 0, j = 0; p < W * H; p++, q += 4, j += 3) { d[q] = b[j]; d[q + 1] = b[j + 1]; d[q + 2] = b[j + 2]; }
    g.putImageData(S.img, 0, 0);
    g.fillStyle = C.coral; g.beginPath();
    for (let i = 0; i < S.n; i++) { const r = 1.1 + 1.2 * ease.out(EX.clamp01(1 - (now - S.born[i]) * 2)); g.moveTo(S.x[i] + r, S.y[i]); g.arc(S.x[i], S.y[i], r, 0, TAU); }
    g.fill();
    g.lineWidth = 1.2;
    for (const r of S.rings) { const k = EX.clamp01((now - r.t) / 0.9); if (k >= 1) continue; g.strokeStyle = rgba(SUB_INK, 0.6 * (1 - k)); g.beginPath(); g.arc(r.x, r.y, 4 + 30 * ease.out(k), 0, TAU); g.stroke(); }
    if (ptr.on) { g.strokeStyle = rgba(SUB_INK, 0.5); g.lineWidth = 1; g.beginPath(); g.moveTo(ptr.x - 7, ptr.y); g.lineTo(ptr.x + 7, ptr.y); g.moveTo(ptr.x, ptr.y - 7); g.lineTo(ptr.x, ptr.y + 7); g.stroke(); }
    const label = `${S.n} cracks, branch angle ${fade.angle} deg`;
    g.font = FONT; g.textBaseline = 'middle'; g.fillStyle = rgba(SUB_PAPER, 0.92); g.fillRect(10, H - 28, g.measureText(label).width + 16, 22);
    g.fillStyle = rgba(SUB_INK, 0.7); g.fillText(label, 18, H - 17);
    if (fade.k > 0) { g.fillStyle = rgba(SUB_PAPER, fade.k); g.fillRect(0, 0, W, H); }
  }

  function subSetup(cv, L) {
    const g = cv.getContext('2d'), S = subState(), ptr = trackPointer(cv), LIFE = 24;
    let cyc = -1, acc = 0, taps = ptr.taps, lastDrag = 0;
    return (t, dt) => {
      const c = Math.floor(t / LIFE), lt = t - c * LIFE;
      if (c !== cyc) { cyc = c; subReset(S, L); acc = 0; }
      if (ptr.taps !== taps) { taps = ptr.taps; subSeed(S, L, ptr.tx, ptr.ty, t); }
      if (ptr.down && t - lastDrag > 0.18 && Math.hypot(ptr.x - ptr.x0, ptr.y - ptr.y0) > 10) { lastDrag = t; subSeed(S, L, ptr.x, ptr.y, t); }
      acc += L.p.steps * Math.min(dt, 0.05) * 60;
      const n = Math.min(120, acc | 0); acc -= n;
      for (let s = 0; s < n; s++) for (let i = 0; i < S.n; i++) subMove(S, i, L, t);
      subShow(S, g, t, ptr, { k: ease.inOut(seg(lt, LIFE - 1.6, LIFE)) + 1 - ease.out(seg(lt, 0, 0.5)), angle: L.p.angle });
    };
  }

  EX.add({
    cat: 'sim', id: 'sim3-substrate', title: 'Substrate city cracks', aka: 'Substrate (Jared Tarbell), crack growth, perpendicular branching, sand painting, generative city map', tool: 'Canvas 2D (crack walkers on an angle grid + sand painter strokes into a float pixel buffer)', runs: 'CPU',
    notice: 'Every crack walks in a straight line and writes its angle into a grid. When it meets a crack at another angle it stops, starts again from a random point on an old crack, turned about 90 degrees, and one more crack is born, up to a limit. Beside each crack a sand painter drops faint grains toward the next crack, so the blocks fill with soft color. Click or drag to plant new cracks.',
    use: 'aerial city and map textures, print-like generative posters, slow ambient backgrounds',
    params: [
      { key: 'steps', label: 'Steps a frame', min: 0.5, max: 8, step: 0.5, value: 1.5 },
      { key: 'maxc', label: 'Most cracks at once', min: 10, max: 240, step: 10, value: 40 },
      { key: 'sand', label: 'Sand grains a step', min: 0, max: 64, step: 2, value: 32 },
      { key: 'angle', label: 'Branch angle', min: 20, max: 90, step: 1, value: 90, unit: ' deg' },
    ],
    prompt: 'Substrate, after Jared Tarbell: on a 640 x 360 warm paper ground, crack walkers move 0.42 px a step in a straight line and write their angle into a grid; a crack stops when it meets a cell with an angle more than 5 degrees off, then restarts from a random cracked cell turned {angle} (plus or minus 2 degrees) and spawns one more crack, up to {maxc} at once, {steps} steps a frame. Beside each step a sand painter walks perpendicular to the next crack and drops {sand} grains of one palette color with alpha falling from 0.1 to 0, spaced by sin(sin(i * g)) where g wanders. Ink is navy at 36% alpha, growing tips are coral dots, a click plants two cracks with a ripple, the piece fades to paper and regrows every 24 s.',
    setup: subSetup,
  });

  const GW = 320, GH = 180, NEST = [92, 200], NA = 600, HS = 1 / 60, ANT_V = 46;
  const TWIG = [...Array(11)].map((_, i) => { const k = i / 10, n = 3 * Math.sin(k * 5.3) + 1.6 * Math.sin(k * 13 + 1); return [lerp(300, 345, k) + n * 0.98, lerp(60, 300, k) - n * 0.19, lerp(5, 8.5, k)]; });
  const PEBBLES = [[205, 262, 10], [452, 206, 9], [470, 52, 7], [186, 66, 7], [588, 196, 6], [412, 318, 9], [252, 150, 5]];
  const PILES = [[566, 92], [560, 292]];
  let antGround = null, antWall = null;

  function segDist(x, y, s) {
    const dx = s[2] - s[0], dy = s[3] - s[1], k = EX.clamp01(((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy));
    return Math.hypot(x - s[0] - dx * k, y - s[1] - dy * k);
  }

  function antPaintGround() {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), img = g.createImageData(W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = Math.hypot((x - W * 0.45) / W, (y - H * 0.5) / H), n = EX.noise(x * 0.018, y * 0.018, 3) * 0.6 + EX.noise(x * 0.09, y * 0.09, 7) * 0.4;
      const k = (1 - Math.min(1, v * 1.25)) * 0.55 + n * 0.45 + (rnd() - 0.5) * 0.12, q = (y * W + x) * 4;
      d[q] = 40 + 62 * k; d[q + 1] = 30 + 46 * k; d[q + 2] = 22 + 32 * k; d[q + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (let i = 0; i < 900; i++) { const l = rnd(); g.fillStyle = l < 0.5 ? 'rgba(20,14,10,0.35)' : 'rgba(170,140,105,0.25)'; g.beginPath(); g.arc(rnd() * W, rnd() * H, 0.4 + rnd() * 1.3, 0, TAU); g.fill(); }
    g.fillStyle = '#0c0806'; g.beginPath(); g.ellipse(NEST[0], NEST[1], 10, 7.5, 0.3, 0, TAU); g.fill();
    for (let i = 0; i < 120; i++) { const a = rnd() * TAU, r = 11 + rnd() * rnd() * 16; g.fillStyle = `rgba(${150 + rnd() * 40 | 0},${118 + rnd() * 30 | 0},${84 + rnd() * 20 | 0},0.8)`; g.beginPath(); g.arc(NEST[0] + Math.cos(a) * r, NEST[1] + Math.sin(a) * r * 0.8, 0.7 + rnd() * 0.9, 0, TAU); g.fill(); }
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 8; g.shadowOffsetX = 3; g.shadowOffsetY = 4;
    for (const p of PEBBLES) { const gr = g.createRadialGradient(p[0] - p[2] * 0.35, p[1] - p[2] * 0.4, 1, p[0], p[1], p[2]); gr.addColorStop(0, '#b3a594'); gr.addColorStop(1, '#5d5248'); g.fillStyle = gr; g.beginPath(); g.ellipse(p[0], p[1], p[2], p[2] * 0.86, p[0], 0, TAU); g.fill(); }
    g.lineCap = 'round';
    for (let i = 0; i < TWIG.length - 1; i++) { const a = TWIG[i], b = TWIG[i + 1]; g.strokeStyle = '#4a3222'; g.lineWidth = Math.min(a[2], b[2]) * 2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    g.shadowColor = 'transparent';
    for (let i = 0; i < TWIG.length - 1; i++) {
      const a = TWIG[i], b = TWIG[i + 1], w = Math.min(a[2], b[2]), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
      g.strokeStyle = '#7d5c40'; g.lineWidth = w * 0.7; g.beginPath(); g.moveTo(a[0] + nx * w * 0.3, a[1] + ny * w * 0.3); g.lineTo(b[0] + nx * w * 0.3, b[1] + ny * w * 0.3); g.stroke();
      g.strokeStyle = 'rgba(28,18,10,0.55)'; g.lineWidth = 0.8; g.beginPath();
      for (let k = 0; k < 7; k++) { const o = (rnd() - 0.5) * w * 1.5, u = rnd() * 0.7; g.moveTo(a[0] + dx * u + nx * o, a[1] + dy * u + ny * o); g.lineTo(a[0] + dx * (u + 0.3) + nx * o, a[1] + dy * (u + 0.3) + ny * o); }
      g.stroke();
    }
    return cv;
  }

  function antStatic() {
    if (antWall) return;
    antWall = new Uint8Array(GW * GH);
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const x = gx * 2 + 1, y = gy * 2 + 1;
      let w = false;
      for (let i = 0; i < TWIG.length - 1; i++) if (segDist(x, y, [TWIG[i][0], TWIG[i][1], TWIG[i + 1][0], TWIG[i + 1][1]]) < Math.min(TWIG[i][2], TWIG[i + 1][2]) + 1.5) w = true;
      for (const p of PEBBLES) if (Math.hypot(x - p[0], y - p[1]) < p[2] + 1.5) w = true;
      antWall[gy * GW + gx] = w ? 1 : 0;
    }
    antGround = antPaintGround();
  }

  function antState(n) {
    const A = { n, x: new Float32Array(NA), y: new Float32Array(NA), a: new Float32Array(NA), st: new Uint8Array(NA), tm: new Float32Array(NA), ph: new Float32Array(NA), side: new Uint8Array(NA), fx: new Float32Array(NA), fy: new Float32Array(NA), ws: new Int8Array(NA), wf: new Float32Array(NA) };
    for (let i = 0; i < NA; i++) { A.x[i] = NEST[0]; A.y[i] = NEST[1]; A.a[i] = rnd() * TAU; A.tm[i] = rnd() * 3; A.ph[i] = rnd() * TAU; A.ws[i] = rnd() < 0.5 ? -1 : 1; }
    const small = document.createElement('canvas'); small.width = GW; small.height = GH;
    const tiny = document.createElement('canvas'); tiny.width = GW / 4; tiny.height = GH / 4;
    return Object.assign(A, { fp: new Float32Array(GW * GH), hp: new Float32Array(GW * GH), small, sg: small.getContext('2d'), tiny, tg: tiny.getContext('2d'), img: new ImageData(GW, GH),
      piles: [{ x: PILES[0][0], y: PILES[0][1], n: 90, n0: 90, user: false, born: -9 }], next: 1, wait: 0, trips: new Uint8Array(30), it: 0, got: 0, share: [0.5, 0.5], steps: 0 });
  }

  function antFree(x, y, fing) {
    if (x < 3 || y < 3 || x >= W - 3 || y >= H - 3) return false;
    if (antWall[((y * 0.5) | 0) * GW + ((x * 0.5) | 0)]) return false;
    return !(fing && (x - fing.x) * (x - fing.x) + (y - fing.y) * (y - fing.y) < 484);
  }

  function antSense(g, x, y, a, fing) {
    const sx = x + Math.cos(a) * 11, sy = y + Math.sin(a) * 11;
    if (!antFree(sx, sy, fing)) return -1;
    const v = g[((sy * 0.5) | 0) * GW + ((sx * 0.5) | 0)];
    return v > 0.006 ? v : 0;
  }

  function antTarget(A, i) {
    const x = A.x[i], y = A.y[i], st = A.st[i];
    if (st === 1 || st === 2) return Math.hypot(x - NEST[0], y - NEST[1]) < 34 ? NEST : null;
    for (const p of A.piles) if (p.n > 0 && Math.hypot(x - p.x, y - p.y) < 40) return [p.x, p.y, p];
    return null;
  }

  function antArrive(A, i, tg) {
    const dist = Math.hypot(tg[0] - A.x[i], tg[1] - A.y[i]);
    if (tg[2] && dist < 8) { tg[2].n--; A.st[i] = 1; A.tm[i] = 0; A.side[i] = 0; A.fx[i] = tg[0]; A.fy[i] = tg[1]; A.ws[i] = rnd() < 0.5 ? -1 : 1; return Math.PI; }
    if (!tg[2] && dist < 7) { if (A.st[i] === 1) { A.got++; A.trips[A.it++ % 30] = A.side[i]; A.st[i] = 3; } else A.st[i] = 0; A.tm[i] = 0; A.ws[i] = rnd() < 0.5 ? -1 : 1; return Math.PI; }
    return 0;
  }

  function antPull(a, x, y, tx, ty, k) {
    let d = Math.atan2(ty - y, tx - x) - a; d -= Math.round(d / TAU) * TAU;
    return a + d * k;
  }

  function antSteer(A, i, L, fing) {
    let a = A.a[i];
    const tg = antTarget(A, i), sa = L.p.sense * RAD, x = A.x[i], y = A.y[i], st = A.st[i];
    if (tg) return antPull(a, x, y, tg[0], tg[1], 0.25) + antArrive(A, i, tg);
    if (st === 0 || st === 3) {
      const l = antSense(A.fp, x, y, a - sa, fing), c = antSense(A.fp, x, y, a, fing), r = antSense(A.fp, x, y, a + sa, fing);
      if (c < l || c < r) a += l > r ? -0.24 : 0.24;
      else if (c < 0) a += rnd() < 0.5 ? -0.6 : 0.6;
    }
    const free = A.wf[i] <= 0;
    if ((st === 1 || st === 2) && free) a = antPull(a, x, y, NEST[0], NEST[1], 0.06);
    else if (st === 3) { if (free) a = antPull(a, x, y, A.fx[i], A.fy[i], 0.04); if (Math.hypot(x - A.fx[i], y - A.fy[i]) < 12) { A.st[i] = 0; A.tm[i] = 0; } }
    const ix = (x < 18 ? 1 : 0) - (x > W - 18 ? 1 : 0), iy = (y < 18 ? 1 : 0) - (y > H - 18 ? 1 : 0);
    if (ix || iy) a = antPull(a, 0, 0, ix, iy, 0.2);
    return a + (rnd() - 0.5) * L.p.wander;
  }

  function antChoose(A, x, y, a) {
    let l = 0, r = 0;
    for (let k = 1; k <= 4; k++) {
      const lx = x + Math.cos(a - 1.57) * 9 * k, ly = y + Math.sin(a - 1.57) * 9 * k, rx = x + Math.cos(a + 1.57) * 9 * k, ry = y + Math.sin(a + 1.57) * 9 * k;
      if (lx > 0 && ly > 0 && lx < W && ly < H) l += A.fp[((ly * 0.5) | 0) * GW + ((lx * 0.5) | 0)];
      if (rx > 0 && ry > 0 && rx < W && ry < H) r += A.fp[((ry * 0.5) | 0) * GW + ((rx * 0.5) | 0)];
    }
    const pl = (0.03 + l) * (0.03 + l), pr = (0.03 + r) * (0.03 + r);
    return rnd() * (pl + pr) < pl ? -1 : 1;
  }

  function antStep(A, L, fing) {
    const dl = ANT_V * HS;
    for (let i = 0; i < A.n; i++) {
      let a = antSteer(A, i, L, fing);
      const nx = A.x[i] + Math.cos(a) * dl, ny = A.y[i] + Math.sin(a) * dl;
      if (antFree(nx, ny, fing)) { A.x[i] = nx; A.y[i] = ny; } else { if (A.wf[i] < -1.5) A.ws[i] = antChoose(A, A.x[i], A.y[i], a); a += A.ws[i] * (0.45 + rnd() * 0.3); A.wf[i] = 1.1; }
      A.a[i] = a; A.ph[i] += 0.55; A.tm[i] += HS; A.wf[i] -= HS;
      const st = A.st[i], cell = ((A.y[i] * 0.5) | 0) * GW + ((A.x[i] * 0.5) | 0), dep = Math.exp(-A.tm[i] / 6);
      if (st === 0) { A.hp[cell] = Math.min(1, A.hp[cell] + 0.012); if (A.tm[i] > 28) A.st[i] = 2; }
      else if (st === 1) { A.fp[cell] = Math.min(1, A.fp[cell] + 0.06 * dep); if (Math.abs(A.x[i] - 323) < 26) A.side[i] = A.y[i] < 180 ? 1 : 2; }
      else if (st === 3) A.fp[cell] = Math.min(1, A.fp[cell] + 0.008 * dep);
    }
    if ((++A.steps & 3) === 0) {
      const k = Math.pow(0.5, 4 * HS / L.p.life);
      for (let c = 0; c < GW * GH; c++) { A.fp[c] *= k; A.hp[c] *= k; }
    }
  }

  function antPiles(A, t, ptr, taps) {
    for (let i = A.piles.length - 1; i >= 0; i--) if (A.piles[i].n <= 0) { if (!A.piles[i].user) A.wait = t + 2.5; A.piles.splice(i, 1); }
    if (A.wait && t > A.wait) { A.wait = 0; const p = PILES[A.next++ % PILES.length]; A.piles.push({ x: p[0], y: p[1], n: 90, n0: 90, user: false, born: t }); }
    if (taps && antFree(ptr.tx, ptr.ty, null)) {
      if (A.piles.filter(p => p.user).length >= 2) A.piles.splice(A.piles.findIndex(p => p.user), 1);
      A.piles.push({ x: ptr.tx, y: ptr.ty, n: 40, n0: 40, user: true, born: t });
    }
  }

  function antTrails(g, A, fing) {
    const d = A.img.data, f = A.fp, h = A.hp;
    if (fing) for (let gy = Math.max(0, (fing.y - 24) >> 1); gy < Math.min(GH, (fing.y + 24) >> 1); gy++) for (let gx = Math.max(0, (fing.x - 24) >> 1); gx < Math.min(GW, (fing.x + 24) >> 1); gx++) { const dx = gx * 2 - fing.x, dy = gy * 2 - fing.y; if (dx * dx + dy * dy < 576) { f[gy * GW + gx] = 0; h[gy * GW + gx] = 0; } }
    for (let c = 0, q = 0; c < GW * GH; c++, q += 4) {
      const a = Math.min(1, Math.sqrt(f[c]) * 1.8), b = Math.min(1, Math.sqrt(h[c]) * 0.9);
      d[q] = 255 * a + 30 * b; d[q + 1] = 150 * a + 22 * b; d[q + 2] = 40 * a + 70 * b; d[q + 3] = 255;
    }
    A.sg.putImageData(A.img, 0, 0); A.tg.drawImage(A.small, 0, 0, GW / 4, GH / 4);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.drawImage(A.small, 0, 0, W, H);
    g.globalAlpha = 0.6; g.drawImage(A.tiny, 0, 0, W, H);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  function antBodies(g, A) {
    g.fillStyle = '#0f0906'; g.beginPath();
    for (let i = 0; i < A.n; i++) {
      const a = A.a[i], c = Math.cos(a), s = Math.sin(a), x = A.x[i], y = A.y[i];
      g.moveTo(x + c * 0.1, y + s * 0.1); g.ellipse(x - c * 2.4, y - s * 2.4, 2.5, 1.65, a, 0, TAU);
      g.moveTo(x + c * 1.3, y + s * 1.3); g.ellipse(x, y, 1.3, 0.85, a, 0, TAU);
      g.moveTo(x + c * 3.3, y + s * 3.3); g.ellipse(x + c * 2.15, y + s * 2.15, 1.15, 1, a, 0, TAU);
    }
    g.fill();
    g.strokeStyle = '#0f0906'; g.lineWidth = 0.7; g.beginPath();
    for (let i = 0; i < A.n; i++) {
      const x = A.x[i], y = A.y[i], a = A.a[i], ph = A.ph[i], hx = x + Math.cos(a) * 2.9, hy = y + Math.sin(a) * 2.9;
      for (let k = 0; k < 6; k++) {
        const sd = k < 3 ? -1 : 1, j = k % 3, b = a + sd * (0.8 + j * 0.7) + Math.sin(ph + (j + (sd > 0 ? 1 : 0)) * Math.PI) * 0.3;
        g.moveTo(x, y); g.lineTo(x + Math.cos(b) * 3.7, y + Math.sin(b) * 3.7);
      }
      g.moveTo(hx, hy); g.lineTo(hx + Math.cos(a - 0.55) * 2.8, hy + Math.sin(a - 0.55) * 2.8);
      g.moveTo(hx, hy); g.lineTo(hx + Math.cos(a + 0.55) * 2.8, hy + Math.sin(a + 0.55) * 2.8);
    }
    g.stroke();
    g.fillStyle = '#f4d58c'; g.beginPath();
    for (let i = 0; i < A.n; i++) if (A.st[i] === 1) { const x = A.x[i] + Math.cos(A.a[i]) * 4.4, y = A.y[i] + Math.sin(A.a[i]) * 4.4; g.moveTo(x + 1.6, y); g.arc(x, y, 1.6, 0, TAU); }
    g.fill();
  }

  function antPileDraw(g, A, t) {
    for (const p of A.piles) {
      const k = ease.back(EX.clamp01((t - p.born) / 0.7)), rr = Math.sqrt(p.n0) * 1.7 * k;
      g.fillStyle = 'rgba(10,6,4,0.35)'; g.beginPath(); g.ellipse(p.x + 2, p.y + 3, rr + 3, (rr + 3) * 0.8, 0, 0, TAU); g.fill();
      for (let c = 0; c < 2; c++) {
        g.fillStyle = c ? '#f6dc9a' : '#d99a3e'; g.beginPath();
        for (let j = c; j < p.n; j += 2) { const r = Math.sqrt(j + 0.5) * 1.7 * k, an = j * 2.39996, x = p.x + Math.cos(an) * r, y = p.y + Math.sin(an) * r * 0.85; g.moveTo(x + 1.7, y); g.ellipse(x, y, 1.7, 1.15, an, 0, TAU); }
        g.fill();
      }
    }
  }

  function antHud(g, A, ptr, dt) {
    let top = 0, bot = 0;
    for (let k = 0; k < Math.min(30, A.it); k++) { if (A.trips[k] === 1) top++; else if (A.trips[k] === 2) bot++; }
    const ft = top + bot ? top / (top + bot) : 0.5, x0 = 12, y0 = 286;
    A.share[0] += (ft - A.share[0]) * Math.min(1, dt * 3); A.share[1] = 1 - A.share[0];
    g.fillStyle = 'rgba(14,9,6,0.72)'; g.beginPath(); g.roundRect(x0, y0, 166, 62, 8); g.fill();
    g.font = FONT; g.textBaseline = 'middle'; g.fillStyle = 'rgba(244,239,230,0.62)';
    g.fillText(`Last 30 trips home, ${A.got} seeds`, x0 + 10, y0 + 13);
    const rows = ['over the top', 'around the bottom'];
    for (let r = 0; r < 2; r++) {
      const y = y0 + 32 + r * 17, v = A.share[r], win = v >= 0.5;
      g.fillStyle = 'rgba(244,239,230,0.75)'; g.fillText(rows[r], x0 + 10, y);
      g.fillStyle = 'rgba(244,239,230,0.12)'; g.fillRect(x0 + 104, y - 3, 34, 6);
      g.fillStyle = win ? C.amber : 'rgba(244,239,230,0.45)'; g.fillRect(x0 + 104, y - 3, 34 * v, 6);
      g.fillStyle = 'rgba(244,239,230,0.75)'; g.fillText(`${Math.round(v * 100)}%`, x0 + 142, y);
    }
    g.fillStyle = 'rgba(244,239,230,0.55)'; g.fillText('nest', NEST[0] - 11, NEST[1] + 28);
    if (ptr.down) { g.fillStyle = 'rgba(10,6,4,0.3)'; g.strokeStyle = 'rgba(244,239,230,0.7)'; g.lineWidth = 1.2; g.beginPath(); g.arc(ptr.x, ptr.y, 22, 0, TAU); g.fill(); g.stroke(); }
    else if (ptr.on) { g.strokeStyle = 'rgba(244,239,230,0.5)'; g.lineWidth = 1; g.beginPath(); g.arc(ptr.x, ptr.y, 6, 0, TAU); g.stroke(); }
  }

  function antSetup(cv, L) {
    antStatic();
    const g = cv.getContext('2d'), A = antState(Math.min(NA, L.p.ants | 0)), ptr = trackPointer(cv);
    let acc = 0, taps = ptr.taps;
    for (let s = 0; s < 300; s++) antStep(A, L, null);
    return (t, dt) => {
      const fing = ptr.down ? { x: ptr.x, y: ptr.y } : null, lapse = 1 + 11 * (1 - ease.inOut(seg(t, 1.5, 3.5)));
      antPiles(A, t, ptr, ptr.taps !== taps); taps = ptr.taps;
      acc += Math.min(dt, 0.1) * lapse; let n = 0;
      while (acc >= HS && n < 16) { antStep(A, L, fing); acc -= HS; n++; }
      if (n === 16) acc = 0;
      g.drawImage(antGround, 0, 0);
      antTrails(g, A, fing);
      antPileDraw(g, A, t);
      antBodies(g, A);
      antHud(g, A, ptr, dt);
      if (lapse > 1.05) { g.globalAlpha = EX.clamp01((lapse - 1) / 3); g.fillStyle = 'rgba(14,9,6,0.72)'; g.beginPath(); g.roundRect(12, 12, 104, 24, 6); g.fill(); g.fillStyle = C.cream; g.fillText(`time-lapse ${lapse.toFixed(0)}x`, 22, 24); g.globalAlpha = 1; }
    };
  }

  EX.add({
    cat: 'sim', id: 'sim3-ants', title: 'Ant colony trails', aka: 'ant colony optimization (ACO), shortest path, stigmergy, pheromone trails, double bridge experiment, path dependence, swarm intelligence', tool: 'Canvas 2D (ant agents + an evaporating pheromone grid with a bloom pass)', runs: 'CPU',
    notice: 'Scouts wander until one finds seeds. On the way home it lays scent, strongest near the food and weaker the longer it walks, and all scent evaporates. Where a homebound ant bumps into the twig it slides to the side that smells stronger, so the shorter way round, refreshed by quicker round trips, takes the traffic (the double bridge experiment). Once a trail exists the colony tends to keep it, even when the next pile makes the other way shorter, as real colonies do. Tap to drop seeds; hold to put a finger on the trail and force a new route.',
    use: 'nature and science explainers, optimization and emergence stories, organic network visuals',
    params: [
      { key: 'ants', label: 'Ants', min: 100, max: 600, step: 20, value: 320, restart: true },
      { key: 'life', label: 'Scent half-life', min: 2, max: 20, step: 0.5, value: 4, unit: ' s' },
      { key: 'sense', label: 'Sensor angle', min: 10, max: 70, step: 1, value: 35, unit: ' deg' },
      { key: 'wander', label: 'Wander a step', min: 0, max: 0.8, step: 0.02, value: 0.2, unit: ' rad' },
    ],
    prompt: 'Ant colony trail seen from above on dark soil: {ants} ants leave a nest on the left; a twig lies between the nest and a pile of 90 seeds, so going over its top is about 25% shorter than around its bottom. Scouts turn up to {wander} at random each step and follow scent with three sensors 11 px ahead at -{sense}, 0 and +{sense}, turning 0.24 rad toward the strongest. An ant with a seed heads home by path integration, slides along the twig when it bumps into it, picking the side with more scent with weight (0.03 + scent)^2, and lays 0.06 times exp(-time walked / 6 s) of scent; recruits walk back to the pile they remember. The 320 x 180 scent grid fades with a {life} half-life and glows amber with a bloom pass; ants have six legs in a tripod gait and carry a cream seed. A panel shows which way the last 30 trips home took. A new pile appears on the other side when one runs out, a tap drops 40 seeds, a held pointer is a finger that blocks ants and wipes scent, and the first 3 s run as a 12x time-lapse.',
    setup: antSetup,
  });
})();
