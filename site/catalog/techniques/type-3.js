/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Third set of type-in-motion demos: a range selector text animator, a live text runaround and an envelope warp.
(function () {
  const { C, ease, clamp01, lerp } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  const DISP = 'Bahnschrift, "Segoe UI", sans-serif', BODY = '"Segoe UI", Bahnschrift, sans-serif', MONO = '"Cascadia Mono", Consolas, monospace';
  const INK = '#17161d', DASH = [5, 4], NODASH = [];
  const rgbOf = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mixRgb = (a, b, k) => `rgb(${Math.round(lerp(a[0], b[0], k))},${Math.round(lerp(a[1], b[1], k))},${Math.round(lerp(a[2], b[2], k))})`;
  const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };

  function track(el) {
    const P = { x: W / 2, y: H / 2, in: false, down: false };
    const at = e => { const r = el.getBoundingClientRect(); P.x = (e.clientX - r.left) * W / r.width; P.y = (e.clientY - r.top) * H / r.height; P.in = true; };
    el.onpointermove = at; el.onpointerenter = at;
    el.onpointerleave = () => { P.in = false; P.down = false; };
    el.onpointerdown = e => { at(e); P.down = true; el.setPointerCapture(e.pointerId); };
    el.onpointerup = el.onpointercancel = () => { P.down = false; };
    return P;
  }

  const SHAPES = ['Ramp up', 'Triangle', 'Round', 'Smooth', 'Square', 'Ramp down'];
  const TAKE = 2.4, SWEEP = 1.8, INKC = rgbOf(INK), CORC = rgbOf(C.coral);

  function amountOf(k, u0, u1, s, e) {
    const q = ((u0 + u1) / 2 - s) / Math.max(1e-4, e - s);
    if (k === 0) return clamp01(q);
    if (k === 5) return 1 - clamp01(q);
    if (k === 4) return u1 > u0 ? clamp01((Math.min(e, u1) - Math.max(s, u0)) / (u1 - u0)) : (q >= 0 && q < 1 ? 1 : 0);
    if (q <= 0 || q >= 1) return 0;
    if (k === 1) return 1 - Math.abs(2 * q - 1);
    if (k === 2) return Math.sqrt(1 - (2 * q - 1) * (2 * q - 1));
    return 0.5 - 0.5 * Math.cos(TAU * q);
  }

  function selLayout(g) {
    const text = 'LETTER BY LETTER';
    g.font = `700 100px ${DISP}`;
    const fs = Math.round(100 * 470 / g.measureText(text).width);
    g.font = `700 ${fs}px ${DISP}`;
    const tw = g.measureText(text).width, x0 = (W - tw) / 2, letters = [];
    for (let i = 0; i < text.length; i++) {
      if (text[i] === ' ') continue;
      const l = x0 + g.measureText(text.slice(0, i)).width, w = g.measureText(text[i]).width;
      letters.push({ ch: text[i], cx: l + w / 2, w, u0: (l - x0) / tw, u1: (l + w - x0) / tw });
    }
    return { fs, x0, x1: x0 + tw, tw, letters, base: 190 };
  }

  function selClock(st, L, P, lay, dt) {
    const sp = L.p.spread / 100, fixed = L.shapeSel == null ? -1 : L.shapeSel;
    st.w += ((P.in ? 1 : 0) - st.w) * (1 - Math.exp(-dt * 5));
    st.clk += dt * (1 - st.w);
    let p;
    if (fixed < 0) { st.k = Math.floor(st.clk / TAKE) % SHAPES.length; p = ease.inOut(clamp01((st.clk % TAKE) / SWEEP)); }
    else { const c = st.clk % (2 * TAKE); st.k = fixed; p = c < TAKE ? ease.inOut(clamp01(c / SWEEP)) : 1 - ease.inOut(clamp01((c - TAKE) / SWEEP)); }
    const want = (clamp01((P.x - lay.x0) / lay.tw) + sp / 2) / (1 + sp);
    st.pp += (want - st.pp) * (1 - Math.exp(-dt * 12));
    st.off = lerp(-sp, 1, lerp(p, st.pp, st.w)); st.s = st.off; st.e = st.off + sp;
  }

  function bracket(g, x, y0, y1, dir) {
    if (x < -10 || x > W + 10) return;
    g.fillStyle = C.cyan; g.fillRect(x - 0.75, y0, 1.5, y1 - y0);
    g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 8 * dir, y0 + 5.5); g.lineTo(x, y0 + 11); g.fill();
  }

  function selTrack(lay, amt, tr, xs) {
    let sum = 0;
    for (let i = 0; i < amt.length; i++) sum += tr * amt[i];
    let acc = -sum / 2;
    for (let i = 0; i < amt.length; i++) { xs[i] = lay.letters[i].cx + acc + tr * amt[i] / 2; acc += tr * amt[i]; }
  }

  function selStage(g, lay, amt, xs, st, L) {
    const base = lay.base, rot = L.p.rot * Math.PI / 180, sc = L.p.scale / 100;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
    g.font = `600 10.5px ${MONO}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = 'rgba(23,22,29,0.55)';
    g.fillText('TEXT ANIMATOR 1', 24, 32);
    g.textAlign = 'right'; g.fillText(`POSITION 0, ${-L.p.rise}   ROTATION ${L.p.rot}°   SCALE ${L.p.scale}%   TRACKING ${L.p.track}   FILL`, 596, 32);
    g.fillStyle = C.coral; g.fillRect(602, 23, 14, 11);
    const bs = lay.x0 + st.s * lay.tw, be = lay.x0 + st.e * lay.tw, a0 = Math.max(0, bs), a1 = Math.min(W, be);
    if (a1 > a0) { g.fillStyle = 'rgba(43,196,230,0.09)'; g.fillRect(a0, 52, a1 - a0, base - 30); }
    bracket(g, bs, 52, base + 22, 1); bracket(g, be, 52, base + 22, -1);
    g.fillStyle = 'rgba(23,22,29,0.22)'; g.fillRect(lay.x0 - 12, base + 16, lay.tw + 24, 1);
    for (let i = 0; i < lay.letters.length; i++) {
      const it = lay.letters[i], a = amt[i];
      g.fillStyle = 'rgba(23,22,29,0.3)'; g.fillRect(it.cx - 0.5, base + 17, 1, 4);
      if (a > 0.01) { g.fillStyle = `rgba(23,22,29,${0.13 * a})`; g.beginPath(); g.ellipse(xs[i], base + 6, it.w * (0.5 - 0.18 * a), 3.4, 0, 0, TAU); g.fill(); }
    }
    g.font = `700 ${lay.fs}px ${DISP}`; g.textAlign = 'center';
    for (let i = 0; i < lay.letters.length; i++) {
      const it = lay.letters[i], a = amt[i], s = lerp(1, sc, a);
      g.setTransform(s * Math.cos(rot * a), s * Math.sin(rot * a), -s * Math.sin(rot * a), s * Math.cos(rot * a), xs[i], base - L.p.rise * a);
      g.fillStyle = mixRgb(INKC, CORC, a * a * (3 - 2 * a)); g.fillText(it.ch, 0, 0);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  function selCurve(g, lay, st, gy0, gy1) {
    for (let pass = 0; pass < 2; pass++) {
      g.beginPath(); if (!pass) g.moveTo(lay.x0, gy1);
      for (let i = 0; i <= 160; i++) {
        const u = i / 160, x = lay.x0 + u * lay.tw, y = lerp(gy1, gy0, amountOf(st.k, u, u, st.s, st.e));
        if (i || !pass) g.lineTo(x, y); else g.moveTo(x, y);
      }
      if (!pass) { g.lineTo(lay.x1, gy1); g.closePath(); g.fillStyle = 'rgba(255,90,54,0.16)'; g.fill(); }
      else { g.strokeStyle = 'rgba(244,239,230,0.85)'; g.lineWidth = 1.5; g.stroke(); }
    }
  }

  function selPanel(g, lay, amt, st, L) {
    const py = 232, gy0 = py + 42, gy1 = py + 106, name = SHAPES[st.k].toUpperCase();
    g.fillStyle = C.navy; g.beginPath(); g.roundRect(14, py, W - 28, 120, 12); g.fill();
    g.textAlign = 'left'; g.font = `600 12px ${BODY}`; g.fillStyle = C.cream; g.fillText('Range Selector 1', 30, py + 23);
    g.font = `500 10.5px ${MONO}`; g.fillStyle = 'rgba(244,239,230,0.6)';
    g.fillText(`START 0%   END ${L.p.spread}%   OFFSET ${Math.round(st.off * 100)}%`, 152, py + 23);
    g.textAlign = 'right'; g.font = `700 12px ${BODY}`; g.fillStyle = C.coral; g.fillText(name, W - 30, py + 23);
    const nw = g.measureText(name).width; g.font = `500 10.5px ${MONO}`; g.fillStyle = 'rgba(244,239,230,0.6)'; g.fillText('SHAPE', W - 38 - nw, py + 23);
    g.textAlign = 'left'; g.font = `500 9px ${MONO}`;
    for (let k = 0; k <= 2; k++) {
      const y = lerp(gy1, gy0, k / 2);
      g.fillStyle = 'rgba(244,239,230,0.1)'; g.fillRect(lay.x0 - 12, y, lay.tw + 24, 1);
      g.fillStyle = 'rgba(244,239,230,0.45)'; g.fillText(`${k * 50}%`, 28, y + 3);
    }
    selCurve(g, lay, st, gy0, gy1);
    g.strokeStyle = C.cyan; g.lineWidth = 1; g.setLineDash(DASH);
    for (const u of [st.s, st.e]) { const x = lay.x0 + u * lay.tw; if (x > lay.x0 - 20 && x < lay.x1 + 20) { g.beginPath(); g.moveTo(x, gy0 - 8); g.lineTo(x, gy1 + 5); g.stroke(); } }
    g.setLineDash(NODASH);
    for (let i = 0; i < lay.letters.length; i++) {
      const it = lay.letters[i], a = amt[i], h = Math.max(1, a * (gy1 - gy0));
      g.fillStyle = `rgba(255,90,54,${0.3 + 0.7 * a})`; g.beginPath(); g.roundRect(it.cx - 5, gy1 - h, 10, h, 2); g.fill();
      g.fillStyle = C.cream; dot(g, it.cx, gy1 - h, 2.4);
    }
  }

  EX.add({
    cat: 'type', id: 'ty3-selector', title: 'Text animator with a range selector', aka: 'After Effects text animator, range selector shapes, per-character offset, cascade text, selector offset',
    tool: 'Canvas 2D (per-character transforms weighted by a range selector)', runs: 'CPU',
    notice: 'One animator holds the target values (rise, turn, scale, tracking and a coral fill), and a range selector decides how much of them each letter gets, from 0 to 100 percent. The selector is a window with a start, an end and an offset; its shape (ramp up, triangle, round, smooth, square, ramp down) turns the place of a letter inside the window into that amount. Only the offset moves, so one sweep gives a cascade in, a wave or a cascade out, and the panel graphs the amount of every letter live. Hover to scrub the offset.',
    use: 'title cards, lower thirds, kinetic quotes, any per-letter cascade you would build with an After Effects text animator or a GSAP SplitText stagger',
    params: [
      { key: 'rise', label: 'Position Y', min: 0, max: 120, step: 1, value: 56, unit: ' px' },
      { key: 'rot', label: 'Rotation', min: -90, max: 90, step: 1, value: -14, unit: '°' },
      { key: 'scale', label: 'Scale', min: 100, max: 220, step: 5, value: 130, unit: '%' },
      { key: 'track', label: 'Tracking', min: 0, max: 30, step: 1, value: 10, unit: ' px' },
      { key: 'spread', label: 'Window (end)', min: 10, max: 100, step: 1, value: 40, unit: '%' },
    ],
    controls: [{ label: 'Auto', on: true, fn: L => { L.shapeSel = -1; } }, ...SHAPES.map((s, i) => ({ label: s, fn: L => { L.shapeSel = i; } }))],
    prompt: 'After Effects style text animator on the line "LETTER BY LETTER" in heavy Bahnschrift, ink on warm paper: one animator moves each letter up {rise}, rotates it {rot}, scales it to {scale}, adds {track} of tracking and fills it coral, and a range selector {spread} wide sets how much of that each letter gets. Animate only the selector offset (1.8 s sweeps, ease in-out, 0.6 s holds) and cycle the shapes ramp up (cascade in), triangle, round, smooth, square and ramp down (cascade out). Under the text, a navy panel graphs the selector shape with one amount bar per letter and live start, end and offset readouts; cyan start and end brackets mark the window over the text. Hover scrubs the offset.',
    setup(cv, L) {
      const g = cv.getContext('2d'), lay = selLayout(g), P = track(cv);
      const st = { clk: 0, w: 0, pp: 0.5, k: 0, off: 0, s: 0, e: 0 }, amt = new Float32Array(lay.letters.length), xs = new Float32Array(amt.length);
      return (t, dt) => {
        selClock(st, L, P, lay, dt);
        for (let i = 0; i < amt.length; i++) { const it = lay.letters[i]; amt[i] = amountOf(st.k, it.u0, it.u1, st.s, st.e); }
        selTrack(lay, amt, L.p.track, xs);
        selStage(g, lay, amt, xs, st, L);
        selPanel(g, lay, amt, st, L);
      };
    },
  });

  const COPY = [
    'Every line on this page is set again on every frame. The layout walks down each column one line at a time and asks the two circles which part of that line they cover. A circle covers a span that is widest at its middle and narrow near its poles, so the free space on a line is the column minus that span, minus the wrap offset that keeps the type off the edge.',
    'Words pour into the free gaps from left to right until the next one does not fit, and each gap is justified by sharing the spare width between its spaces. A gap too narrow for two short words is skipped, because one lonely word in a slot reads as a mistake.',
    'Print designers call this a runaround; CSS calls it shape-outside. Here it runs sixty times a second, and no word is animated at all: each frame is a complete, valid layout, so the smooth path of the circle is all the motion the text needs. When the circles cover too much, the last words wait behind the red overset mark.',
  ];
  const COLX = [36, 336], COLW = 268, TOP = 100, LH = 18, LINES = 13, INDENT = 14;

  function runPrep(g) {
    g.font = `13px ${BODY}`;
    const words = [];
    for (let p = 0; p < COPY.length; p++) {
      const ws = COPY[p].split(' ');
      for (let i = 0; i < ws.length; i++) words.push({ s: ws[i], w: g.measureText(ws[i]).width, p: i === 0 && p > 0, tx: 0, ty: 0, a: 0, ta: 0, line: -1 });
    }
    return { words, space: g.measureText(' ').width, seg: new Float64Array(8), tmp: new Float64Array(8), next: 0, brk: false };
  }

  function freeSegs(R, x0, x1, y, discs, pad, minSeg) {
    const s = R.seg, t = R.tmp; let n = 1; s[0] = x0; s[1] = x1;
    for (let d = 0; d < discs.length; d++) {
      const D = discs[d], r = D.r + pad, dy = Math.max(0, y - 10 - D.y, D.y - y - 4);
      if (dy >= r) continue;
      const hw = Math.sqrt(r * r - dy * dy), a = D.x - hw, b = D.x + hw; let m = 0;
      for (let i = 0; i < n; i++) {
        const s0 = s[2 * i], s1 = s[2 * i + 1];
        if (b <= s0 || a >= s1) { t[2 * m] = s0; t[2 * m + 1] = s1; m++; continue; }
        if (a > s0) { t[2 * m] = s0; t[2 * m + 1] = a; m++; }
        if (b < s1) { t[2 * m] = b; t[2 * m + 1] = s1; m++; }
      }
      for (let i = 0; i < 2 * m; i++) s[i] = t[i];
      n = m;
    }
    let m = 0;
    for (let i = 0; i < n; i++) if (s[2 * i + 1] - s[2 * i] >= minSeg) { s[2 * m] = s[2 * i]; s[2 * m + 1] = s[2 * i + 1]; m++; }
    return m;
  }

  function place(w, x, y, line) {
    if (w.line < 0) w.a = 0;
    w.line = line;
    w.tx = x; w.ty = y; w.ta = 1;
  }

  function fillSeg(R, s0, s1, y, line, fresh, jmax) {
    const ws = R.words, N = ws.length, i0 = R.next; let x = s0, i = i0;
    R.brk = false;
    for (; i < N; i++) {
      const w = ws[i];
      if (w.p && (i > i0 || !fresh)) { R.brk = true; break; }
      const nx = x + (i > i0 ? R.space : 0) + (w.p ? INDENT : 0);
      if (nx + w.w > s1 + (w.line === line ? 4 : 0)) break;
      place(w, nx, y, line); x = nx + w.w;
    }
    const cnt = i - i0, gap = cnt > 1 && i < N && !R.brk ? (s1 - x) / (cnt - 1) : 0;
    if (gap > 0 && gap <= jmax) for (let k = 1; k < cnt; k++) ws[i0 + k].tx += gap * k;
    R.next = i;
  }

  function runLayout(R, discs, L) {
    const ws = R.words, N = ws.length; R.next = 0;
    for (let c = 0; c < 2; c++) for (let li = 0; li < LINES; li++) {
      const y = TOP + li * LH, start = R.next, n = freeSegs(R, COLX[c], COLX[c] + COLW, y, discs, L.p.pad, L.p.minseg);
      for (let s = 0; s < n && R.next < N; s++) { fillSeg(R, R.seg[2 * s], R.seg[2 * s + 1], y, (c * LINES + li) * 4 + s, R.next === start, L.p.jmax); if (R.brk) break; }
    }
    for (let i = R.next; i < N; i++) { ws[i].ta = 0; ws[i].line = -2; }
    return R.next < N;
  }

  function runFade(ws, dt) {
    const fin = 1 - Math.exp(-dt * 6), fout = 1 - Math.exp(-dt * 30);
    for (let i = 0; i < ws.length; i++) { const w = ws[i]; w.a += (w.ta - w.a) * (w.ta > w.a ? fin : fout); }
  }

  function runDiscs(st, P, t, dt, L, D) {
    const ax = 320 + 196 * Math.sin(t * 0.3), ay = 200 + 60 * Math.sin(t * 0.5 + 0.9);
    const tx = P.in ? Math.min(620, Math.max(20, P.x)) : ax, ty = P.in ? Math.min(300, Math.max(96, P.y)) : ay, om = 5, h = dt / 2;
    for (let k = 0; k < 2; k++) {
      st.vx += (om * om * (tx - st.x) - 1.4 * om * st.vx) * h; st.x += st.vx * h;
      st.vy += (om * om * (ty - st.y) - 1.4 * om * st.vy) * h; st.y += st.vy * h;
    }
    const r = L.p.radius * (1 + 0.03 * Math.sin(t * 2.2)), a = t * 0.9;
    D[0].x = st.x; D[0].y = st.y; D[0].r = r;
    D[1].x = st.x + Math.cos(a) * (r + 46); D[1].y = st.y + Math.sin(a) * (r + 46) * 0.6; D[1].r = 16;
  }

  function runChrome(g) {
    g.globalAlpha = 1; g.fillStyle = C.cream; g.fillRect(0, 0, W, H);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.font = `600 10px ${MONO}`; g.fillStyle = C.coral; g.fillText('TYPESETTING  /  RUNAROUND', 36, 32);
    g.font = `700 29px ${DISP}`; g.fillStyle = INK; g.fillText('Text that makes room', 34, 64);
    g.font = `italic 12px ${BODY}`; g.fillStyle = 'rgba(23,22,29,0.6)'; g.textAlign = 'right'; g.fillText('Set live, sixty times a second', 604, 64);
    g.fillStyle = INK; g.fillRect(36, 76, 568, 1.5);
    g.strokeStyle = 'rgba(43,196,230,0.32)'; g.lineWidth = 1;
    for (let c = 0; c < 2; c++) g.strokeRect(COLX[c] - 3.5, TOP - 14.5, COLW + 7, LINES * LH + 6);
    g.fillStyle = 'rgba(23,22,29,0.35)'; g.fillRect(36, 334, 568, 1);
    g.font = `500 9.5px ${MONO}`; g.fillStyle = 'rgba(23,22,29,0.55)'; g.textAlign = 'left'; g.fillText('MOTION STUDIO  12', 36, 348);
    g.textAlign = 'right'; g.fillText('TWO COLUMNS, 13 PX, JUSTIFIED', 604, 348);
  }

  function runDraw(g, R, D, t, L, over) {
    runChrome(g);
    g.textAlign = 'left'; g.font = `13px ${BODY}`; g.fillStyle = INK;
    for (let i = 0; i < R.words.length; i++) { const w = R.words[i]; if (w.a < 0.02) continue; g.globalAlpha = w.a; g.fillText(w.s, w.tx, w.ty); }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(23,22,29,0.1)'; dot(g, D[0].x + 5, D[0].y + 8, D[0].r);
    g.fillStyle = C.coral; dot(g, D[0].x, D[0].y, D[0].r);
    g.fillStyle = C.navy; dot(g, D[1].x, D[1].y, D[1].r);
    g.save(); g.translate(D[0].x, D[0].y); g.rotate(0.22 * Math.sin(t * 0.8));
    g.font = `700 ${Math.round(D[0].r * 1.3)}px ${DISP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.cream; g.fillText('&', 0, D[0].r * 0.06);
    g.restore(); g.textBaseline = 'alphabetic';
    g.strokeStyle = C.cyan; g.lineWidth = 1.2; g.setLineDash(DASH); g.lineDashOffset = -t * 14;
    for (let k = 0; k < 2; k++) { g.beginPath(); g.arc(D[k].x, D[k].y, D[k].r + L.p.pad, 0, TAU); g.stroke(); }
    g.setLineDash(NODASH); g.lineDashOffset = 0;
    if (over) {
      const x = COLX[1] + COLW - 5, y = TOP - 14 + LINES * LH + 2;
      g.fillStyle = C.cream; g.fillRect(x, y, 10, 10); g.strokeStyle = '#e23a2e'; g.lineWidth = 1.2; g.strokeRect(x + 0.5, y + 0.5, 9, 9);
      g.fillStyle = '#e23a2e'; g.fillRect(x + 2.5, y + 4.5, 5, 1.2); g.fillRect(x + 4.4, y + 2.5, 1.2, 5);
    }
  }

  EX.add({
    cat: 'type', id: 'ty3-runaround', title: 'Text runaround that reflows live', aka: 'text wrap, runaround, shape-outside, exclusion zone, live reflow, magazine layout',
    tool: 'Canvas 2D (per-line exclusion spans, greedy line breaking, justification)', runs: 'CPU',
    notice: 'The two-column page is typeset again on every frame. For each line the layout cuts the spans the two circles cover (plus the wrap offset) out of the column, drops gaps that are too narrow, pours the words in from left to right and justifies each gap. No word is tweened: every frame is a complete layout, so the smooth spring path of the disc is all the motion the text needs, and nothing smears or overlaps. A word that is already in a gap may overhang it by 4 px (into the wrap offset) before it moves on, which stops words flicking between lines, and words that no longer fit fade behind an overset mark. Move the pointer to push the disc through the text.',
    use: 'editorial layouts, magazine and annual-report motion, product pages where copy wraps a moving object, explainer frames',
    params: [
      { key: 'radius', label: 'Circle radius', min: 40, max: 110, step: 1, value: 66, unit: ' px' },
      { key: 'pad', label: 'Wrap offset', min: 0, max: 30, step: 1, value: 10, unit: ' px' },
      { key: 'minseg', label: 'Smallest gap', min: 20, max: 120, step: 1, value: 44, unit: ' px' },
      { key: 'jmax', label: 'Max justify gap', min: 0, max: 30, step: 1, value: 12, unit: ' px' },
    ],
    prompt: 'Live text runaround on a two-column magazine page: justified 13 px Segoe UI body copy wraps on both sides around a coral disc ({radius} radius) with a cream ampersand and a small navy moon orbiting it, each with a {pad} wrap offset drawn as a dashed cyan boundary. Typeset every frame: for each line, subtract the circles\' spans from the column, skip gaps under {minseg}, pour words in greedily and justify each gap. Justify a gap only while the extra space per word gap stays under {jmax}, else set it ragged; a word may overhang its gap by 4 px before it moves on, so words do not flick between lines; no per-word tweening, every frame is a full layout; an InDesign style red overset mark shows when text no longer fits. The disc follows the pointer, else drifts on a slow Lissajous path.',
    setup(cv, L) {
      const g = cv.getContext('2d'), R = runPrep(g), P = track(cv);
      const D = [{ x: 0, y: 0, r: 0 }, { x: 0, y: 0, r: 0 }], st = { x: 320, y: 200 + 60 * Math.sin(0.9), vx: 0, vy: 0 };
      return (t, dt) => {
        runDiscs(st, P, t, dt, L, D);
        const over = runLayout(R, D, L);
        runFade(R.words, dt);
        runDraw(g, R, D, t, L, over);
      };
    },
  });

  const ENV = { X0: 100, X1: 540, Y0: 110, Y1: 250 };
  const PRESETS = ['None', 'Arc', 'Bulge', 'Flag', 'Rise', 'Squeeze', 'Arch', 'Perspective'], STEP = 2.1;
  const DY = {
    Bulge: [0, -0.7, -0.7, 0, 0, 0.7, 0.7, 0], Flag: [0, -0.75, 0.75, 0, 0, -0.75, 0.75, 0], Rise: [0.45, 0.45, -0.45, -0.45, 0.45, 0.45, -0.45, -0.45],
    Squeeze: [0, 0.45, 0.45, 0, 0, -0.45, -0.45, 0], Arch: [0, -0.8, -0.8, 0, 0, -0.8, -0.8, 0], Perspective: [0.3, 0.1, -0.1, -0.3, -0.3, -0.1, 0.1, 0.3],
  };
  const PAIR = [1, -1, -1, 2, 5, -1, -1, 6];
  const bz = (p, o, u, k) => { const s = 1 - u; return s * s * s * p[o + k] + 3 * s * s * u * p[o + 2 + k] + 3 * s * u * u * p[o + 4 + k] + u * u * u * p[o + 6 + k]; };

  const WARP_FS = `uniform sampler2D uTex; uniform vec2 uT0, uT1, uT2, uT3, uB0, uB1, uB2, uB3; uniform float uRest;
vec2 bz(vec2 a, vec2 b, vec2 c, vec2 d, float t){float s=1.-t;return s*s*s*a+3.*s*s*t*b+3.*s*t*t*c+t*t*t*d;}
float side(float u, vec2 p){vec2 T=bz(uT0,uT1,uT2,uT3,u),D=bz(uB0,uB1,uB2,uB3,u)-T,q=p-T;return D.x*q.y-D.y*q.x;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y),uv=vec2(-1.);
  float u0=0.,g0=side(0.,p);
  for(int i=1;i<=48;i++){
    float u1=float(i)/48.,g1=side(u1,p);
    if(g0*g1<=0.){
      float a=u0,b=u1,ga=g0;
      for(int k=0;k<10;k++){float m=.5*(a+b),gm=side(m,p);if(ga*gm<=0.)b=m;else{a=m;ga=gm;}}
      float u=.5*(a+b);vec2 T=bz(uT0,uT1,uT2,uT3,u),D=bz(uB0,uB1,uB2,uB3,u)-T;float v=dot(p-T,D)/dot(D,D);
      if(v>=0.&&v<=1.){uv=vec2(u,v);break;}
    }
    u0=u1;g0=g1;
  }
  vec2 dx=dFdx(uv),dy=dFdy(uv);float area=abs(dx.x*dy.y-dx.y*dy.x);
  float sh=clamp(pow(uRest/max(area,1e-9),.22),.8,1.22);
  if(uv.x<0.){o=vec4(0);return;}
  vec4 c=texture(uTex,uv);o=vec4(c.rgb*sh,c.a);
}`;
  const COMP_FS = `uniform sampler2D uA; uniform float uDepth;
void main(){
  vec2 px=1./uRes,uv=gl_FragCoord.xy*px,p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  float r=length((p-vec2(320.,175.))*vec2(1.,1.3));
  vec3 bg=mix(vec3(.17,.155,.33),vec3(.055,.05,.11),smoothstep(30.,420.,r));
  vec2 gp=mod(p,24.)-12.;bg+=vec3(.04,.045,.08)*smoothstep(1.5,.4,length(gp));
  float sh=0.;
  for(int k=0;k<12;k++){float a=float(k)*2.39996;vec2 d=vec2(cos(a),sin(a))*sqrt(float(k)/12.)*16.;sh+=texture(uA,uv+(vec2(12.,-20.)+d)*px).a;}
  bg*=1.-.5*sh/12.;
  float ex=0.,ek=0.;
  for(int k=1;k<=24;k++){if(float(k)>uDepth)break;float a=texture(uA,uv+vec2(-.6,.8)*float(k)*px).a;if(a>ex+.002){ex=a;ek=float(k);}}
  vec3 side=mix(vec3(.72,.24,.17),vec3(.27,.08,.15),ek/max(uDepth,1.));
  vec3 col=mix(bg,side,ex);
  vec4 f=texture(uA,uv);col=f.rgb+(1.-f.a)*col;
  o=vec4(col,1);
}`;

  function envTexture() {
    const TW = 1024, TH = 326, m = 16, NAVY = C.navy, c = document.createElement('canvas'); c.width = TW; c.height = TH;
    const g = c.getContext('2d'), grd = g.createLinearGradient(0, m, 0, TH - m);
    grd.addColorStop(0, '#ff7a4e'); grd.addColorStop(1, '#ea4429');
    g.fillStyle = grd; g.beginPath(); g.roundRect(m, m, TW - 2 * m, TH - 2 * m, 64); g.fill();
    g.strokeStyle = C.cream; g.lineWidth = 5; g.beginPath(); g.roundRect(m + 20, m + 20, TW - 2 * m - 40, TH - 2 * m - 40, 46); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = NAVY;
    g.letterSpacing = '12px'; g.font = `700 30px ${DISP}`; g.fillText('ENVELOPE DISTORT', TW / 2 + 6, 86);
    g.letterSpacing = '9px'; g.font = `600 24px ${DISP}`; g.fillText('ARC   BULGE   FLAG   RISE', TW / 2 + 4, 277);
    g.letterSpacing = '0px'; g.font = `700 186px ${DISP}`;
    const sx = Math.min(1, 800 / g.measureText('WARPED').width);
    g.setTransform(sx, 0, 0, 1, TW / 2 + 7, 244); g.fillText('WARPED', 0, 0);
    const wc = document.createElement('canvas'); wc.width = TW; wc.height = TH;
    const w = wc.getContext('2d'); w.font = g.font; w.textAlign = 'center'; w.fillStyle = C.cream;
    w.setTransform(sx, 0, 0, 1, TW / 2, 237); w.fillText('WARPED', 0, 0); w.setTransform(1, 0, 0, 1, 0, 0);
    w.globalCompositeOperation = 'source-atop'; w.fillStyle = NAVY;
    w.fillRect(0, 181, TW, 5); w.fillRect(0, 198, TW, 8); w.fillRect(0, 218, TW, 12);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(wc, 0, 0);
    return c;
  }

  let EG = null;
  function envGL() {
    if (EG) return EG;
    const G = EX.G, gl = G.gl, tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, envTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    EG = { tex, A: G.target(W, H, false, true), warp: G.prog(WARP_FS), comp: G.prog(COMP_FS) };
    return EG;
  }

  function presetPts(name, b, out) {
    const { X0, X1, Y0, Y1 } = ENV, w = X1 - X0, h = Y1 - Y0;
    for (let i = 0; i < 4; i++) { out[2 * i] = X0 + w * i / 3; out[2 * i + 1] = Y0; out[8 + 2 * i] = X0 + w * i / 3; out[9 + 2 * i] = Y1; }
    if (name === 'Arc') { arcPts(Math.max(0.002, b) * 1.25, out); return; }
    const d = DY[name]; if (!d) return;
    for (let i = 0; i < 8; i++) out[2 * i + 1] += d[i] * b * h;
  }

  function arcPts(th, out) {
    const { X0, X1, Y0, Y1 } = ENV, h = Y1 - Y0, rm = (X1 - X0) / th, cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2 + rm;
    for (let e = 0; e < 2; e++) {
      const r = rm + (e ? -h / 2 : h / 2), k = 4 / 3 * Math.tan(th / 4) * r, o = e * 8, a0 = -th / 2, a1 = th / 2;
      out[o] = cx + r * Math.sin(a0); out[o + 1] = cy - r * Math.cos(a0);
      out[o + 6] = cx + r * Math.sin(a1); out[o + 7] = cy - r * Math.cos(a1);
      out[o + 2] = out[o] + k * Math.cos(a0); out[o + 3] = out[o + 1] + k * Math.sin(a0);
      out[o + 4] = out[o + 6] - k * Math.cos(a1); out[o + 5] = out[o + 7] - k * Math.sin(a1);
    }
  }

  function envInput(st, P, S) {
    let best = -1, bd = 34 * 34;
    if (P.in) for (let j = 0; j < 8; j++) { const dx = S.pos[2 * j] - P.x, dy = S.pos[2 * j + 1] - P.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = j; } }
    st.hover = st.drag >= 0 ? st.drag : best;
    if (P.down && !st.was && best >= 0) st.drag = best;
    if (!P.down && st.drag >= 0) { st.drag = -1; st.hold = 1.6; }
    st.was = P.down;
    if (st.drag < 0) return;
    const j = st.drag, dx = P.x - S.tgt[2 * j] - S.off[2 * j], dy = P.y - S.tgt[2 * j + 1] - S.off[2 * j + 1], q = PAIR[j];
    S.off[2 * j] += dx; S.off[2 * j + 1] += dy; st.dirty = true;
    if (q >= 0) { S.off[2 * q] += dx; S.off[2 * q + 1] += dy; }
  }

  function envSpring(st, L, S, dt) {
    if (st.hold > 0) st.hold -= dt;
    if (st.drag < 0 && st.hold <= 0) { st.clk += dt; if (st.dirty) { S.off.fill(0); st.dirty = false; } }
    st.k = Math.floor(st.clk / STEP) % PRESETS.length;
    presetPts(PRESETS[st.k], L.p.bend / 100, S.tgt);
    const om = 11, ze = lerp(1, 0.14, L.p.wobble), h = dt / 2;
    for (let s = 0; s < 2; s++) for (let i = 0; i < 16; i++) { S.vel[i] += (om * om * (S.tgt[i] + S.off[i] - S.pos[i]) - 2 * ze * om * S.vel[i]) * h; S.pos[i] += S.vel[i] * h; }
  }

  function envMesh(g, p, cols) {
    const rows = Math.max(2, Math.round(cols / 2.5));
    g.strokeStyle = 'rgba(43,196,230,0.45)'; g.lineWidth = 1; g.beginPath();
    for (let j = 1; j < cols; j++) { const u = j / cols; g.moveTo(bz(p, 0, u, 0), bz(p, 0, u, 1)); g.lineTo(bz(p, 8, u, 0), bz(p, 8, u, 1)); }
    for (let r = 1; r < rows; r++) {
      const v = r / rows;
      for (let i = 0; i <= 40; i++) {
        const u = i / 40, x = lerp(bz(p, 0, u, 0), bz(p, 8, u, 0), v), y = lerp(bz(p, 0, u, 1), bz(p, 8, u, 1), v);
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
    }
    g.stroke();
    g.strokeStyle = C.cyan; g.lineWidth = 1.6; g.beginPath(); g.moveTo(p[0], p[1]); g.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]);
    g.lineTo(p[14], p[15]); g.bezierCurveTo(p[12], p[13], p[10], p[11], p[8], p[9]); g.closePath(); g.stroke();
  }

  function envHandles(g, p, hover) {
    g.strokeStyle = 'rgba(244,239,230,0.75)'; g.lineWidth = 1; g.beginPath();
    for (let j = 0; j < 8; j++) if (PAIR[j] >= 0) { g.moveTo(p[2 * j], p[2 * j + 1]); g.lineTo(p[2 * PAIR[j]], p[2 * PAIR[j] + 1]); }
    g.stroke();
    for (let j = 0; j < 8; j++) {
      const x = p[2 * j], y = p[2 * j + 1];
      if (PAIR[j] >= 0) { g.fillStyle = C.cream; g.fillRect(x - 4, y - 4, 8, 8); g.strokeStyle = C.cyan; g.lineWidth = 1.5; g.strokeRect(x - 4, y - 4, 8, 8); }
      else { g.fillStyle = C.cyan; dot(g, x, y, 4); }
      if (j === hover) { g.strokeStyle = C.cream; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 10, 0, TAU); g.stroke(); }
    }
  }

  function envLabels(g, st, L, chips) {
    const custom = st.drag >= 0 || st.dirty, name = custom ? 'Custom' : PRESETS[st.k];
    g.fillStyle = 'rgba(11,11,16,0.55)'; g.beginPath(); g.roundRect(18, 16, 214, 32, 8); g.fill();
    g.strokeStyle = 'rgba(244,239,230,0.16)'; g.lineWidth = 1; g.stroke();
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `500 11px ${BODY}`; g.fillStyle = 'rgba(244,239,230,0.55)'; g.fillText('Warp style', 30, 32);
    g.font = `700 13px ${BODY}`; g.fillStyle = custom ? C.amber : C.cream; g.fillText(name, 96, 32);
    g.textAlign = 'right'; g.font = `500 10px ${MONO}`; g.fillStyle = 'rgba(244,239,230,0.55)'; g.fillText(`BEND ${L.p.bend}%`, 222, 32);
    g.fillText('DRAG A HANDLE', 622, 32);
    g.textAlign = 'center'; g.font = `600 11px ${BODY}`;
    for (let i = 0; i < PRESETS.length; i++) {
      const on = i === st.k && !custom, c = chips[i];
      if (on) { g.fillStyle = C.coral; g.beginPath(); g.roundRect(c.x - c.w / 2 - 9, 328, c.w + 18, 20, 10); g.fill(); }
      g.fillStyle = on ? C.cream : 'rgba(244,239,230,0.45)'; g.fillText(PRESETS[i], c.x, 338.5);
    }
    g.textBaseline = 'alphabetic';
  }

  function chipLayout(g) {
    g.font = `600 11px ${BODY}`;
    const ws = PRESETS.map(n => g.measureText(n).width), gap = 26, total = ws.reduce((s, v) => s + v, 0) + gap * (ws.length - 1);
    let x = (W - total) / 2;
    return ws.map(w => { const c = { x: x + w / 2, w }; x += w + gap; return c; });
  }

  EX.add({
    cat: 'type', id: 'ty3-envelope', title: 'Envelope warp text', aka: 'warp text, envelope distort, arc text, bulge, flag, rise, perspective type, Bezier envelope',
    tool: 'WebGL2 fragment shader (per-pixel inverse of a two-curve envelope) on a canvas-drawn texture', runs: 'GPU',
    notice: 'The flat badge is stretched between two cubic Bezier curves, a top edge and a bottom edge: each column of the artwork becomes the straight line between the matching points of the two curves. The shader runs that map backwards for every pixel, scanning along the curves for the column that passes through it and then reading the height on that column, so the type stays sharp at any bend. The warp styles are just eight control-point layouts that the points chase on springs, and stretched areas are lit a little brighter. Drag any anchor or handle to bend it yourself.',
    use: 'retro logo lockups, badges and stickers, sports and music titles, bending a word to fit an arc or a wave without re-typesetting it',
    params: [
      { key: 'bend', label: 'Bend', min: 0, max: 100, step: 1, value: 70, unit: '%' },
      { key: 'wobble', label: 'Wobble', min: 0, max: 1, step: 0.01, value: 0.5 },
      { key: 'depth', label: 'Extrude', min: 0, max: 24, step: 1, value: 12, unit: ' px' },
      { key: 'mesh', label: 'Mesh columns', min: 2, max: 16, step: 1, value: 8 },
    ],
    prompt: 'Envelope warp (Photoshop Warp Text) on a retro coral badge that says "WARPED" in cream Bahnschrift with navy speed stripes: map the flat lockup between a top and a bottom cubic Bezier curve (each column is the line between matching points) and invert the map per pixel in a fragment shader. Cycle the styles none, arc, bulge, flag, rise, squeeze, arch and perspective every 2.1 s at {bend} bend; the 8 control points chase each style on springs with {wobble} wobble. Add a {depth} stepped extrusion, a soft shadow and slightly brighter shading where the type is stretched, on a deep navy dot grid. Overlay the envelope in cyan: outline, {mesh} mesh columns, square anchors and round handles you can drag.',
    setup(cv, L) {
      if (!EX.G.gl) { const g0 = cv.getContext('2d'); g0.fillStyle = C.bg; g0.fillRect(0, 0, W, H); return () => {}; }
      const g = cv.getContext('2d'), E = envGL(), P = track(cv), chips = chipLayout(g);
      cv.style.touchAction = 'pan-y';
      const st = { clk: 0, k: 0, drag: -1, hold: 0, was: false, dirty: false, hover: -1, ov: 0.6, cur: '' };
      const S = { pos: new Float32Array(16), vel: new Float32Array(16), tgt: new Float32Array(16), off: new Float32Array(16) };
      presetPts('None', 0, S.pos);
      const U = /** @type {Record<string, any>} */ ({ uTex: E.tex, uRest: 1 / ((ENV.X1 - ENV.X0) * (ENV.Y1 - ENV.Y0)) });
      const V = ['uT0', 'uT1', 'uT2', 'uT3', 'uB0', 'uB1', 'uB2', 'uB3'].map(k => (U[k] = new Float32Array(2)));
      const U2 = { uA: E.A, uDepth: 0 };
      return (t, dt) => {
        envInput(st, P, S);
        envSpring(st, L, S, dt);
        for (let j = 0; j < 8; j++) { V[j][0] = S.pos[2 * j]; V[j][1] = S.pos[2 * j + 1]; }
        U2.uDepth = L.p.depth;
        EX.G.draw(E.warp, E.A, U); EX.G.draw(E.comp, null, U2, W, H); EX.G.copy(g, W, H);
        st.ov += ((P.in ? 1 : 0.6) - st.ov) * (1 - Math.exp(-dt * 6));
        g.globalAlpha = st.ov; envMesh(g, S.pos, L.p.mesh | 0); envHandles(g, S.pos, st.hover); g.globalAlpha = 1;
        envLabels(g, st, L, chips);
        const want = st.drag >= 0 ? 'grabbing' : st.hover >= 0 ? 'grab' : '';
        if (want !== st.cur) { cv.style.cursor = want; st.cur = want; }
      };
    },
  });
})();
