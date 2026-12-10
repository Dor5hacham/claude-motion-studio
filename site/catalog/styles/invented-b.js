/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Art style cards for three styles invented for this project: Poolvine (stems that grow and fill by pooling), Ragged Cursor (a cursor that sets type on a cell grid) and Lamp Grain (sprayed grain on a wall under a moving lamp).
(function () {
  const W = 640, H = 360, TAU = 6.2832, RAD = 0.01745;
  const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctx2d = c => /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const toStage = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * stage.width / r.width, (e.clientY - r.top) * stage.height / r.height]; };
  const track = (stage, ptr, click) => {
    stage.onpointermove = e => { const q = toStage(stage, e); ptr.x = q[0]; ptr.y = q[1]; ptr.on = true; };
    stage.onpointerleave = () => { ptr.on = false; };
    stage.onpointerdown = e => { const q = toStage(stage, e); ptr.x = q[0]; ptr.y = q[1]; ptr.on = true; click(); };
  };
  const bez = (x1, y1, x2, y2) => x => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let s = x;
    for (let i = 0; i < 8; i++) {
      const m = 1 - s, cx = 3 * m * m * s * x1 + 3 * m * s * s * x2 + s * s * s, dx = 3 * m * m * x1 + 6 * m * s * (x2 - x1) + 3 * s * s * (1 - x2);
      s = EX.clamp01(s - (cx - x) / Math.max(dx, 1e-3));
    }
    const m = 1 - s;
    return 3 * m * m * s * y1 + 3 * m * s * s * y2 + s * s * s;
  };
  const mixHex = (a, b, k) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), ch = s => Math.round(EX.lerp(p >> s & 255, q >> s & 255, k)); return `rgb(${ch(16)},${ch(8)},${ch(0)})`; };
  const hexVec = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

  const PV = { gold: '#C8A548', dark: '#2A211A', green: '#3D7E5B', blue: '#2A4B9A', red: '#B43A30', cream: '#F2EDE0', n: 64, stems: 6, flick: 0.14, leafT: 0.42, drain: 0.6, retract: 0.9, unit: 96, word: 'Poolvine', font: 'italic 21px "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif' };
  const PV_GROW = bez(0.5, 0, 0.1, 1), PV_FLICK = bez(0.3, 1.6, 0.5, 1), PV_POOL = bez(0.16, 1, 0.3, 1), PV_DRAIN = bez(0.7, 0, 0.84, 0);
  const PV_PATH = { leaf: new Path2D('M0,0 C0.25,-0.36 0.7,-0.32 1,0 C0.72,0.16 0.3,0.22 0,0 Z'), petal: new Path2D('M0,0 C0.15,-0.5 0.9,-0.52 1,0 C0.9,0.52 0.15,0.5 0,0 Z'), bud: new Path2D('M0,0 C0.3,-0.42 0.75,-0.34 1,0 C0.75,0.34 0.3,0.42 0,0 Z') };
  const PV_PIG = [[PV.green, PV.blue, PV.red], [PV.green, PV.cream, PV.red], [PV.blue, PV.green, PV.cream], [PV.green, PV.blue, PV.cream], [PV.green, PV.dark, PV.cream]];
  const PV_BUD = [PV.red, PV.cream, PV.blue], PV_PETAL = [PV.cream, PV.red, PV.blue];
  const PV_BAND = new Path2D('M-10,262 C150,300 300,214 650,244 L650,318 C330,286 170,356 -10,328 Z');
  const NODE = { x: 0, y: 0, a: 0 }, PV_T = { drainAt: 0, retractAt: 0, pool: 0.9 };
  const cr = (a, b, c, d, u) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);

  function pvField() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(41);
    g.fillStyle = PV.gold; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 80) for (let x = 0; x < W; x += 80) {
      const k = r();
      g.fillStyle = k < 0.35 ? 'rgba(242,237,224,0.05)' : 'rgba(42,33,26,0.04)';
      if (k < 0.7) g.fillRect(x, y, 80, 80);
    }
    for (let x = 80; x < W; x += 80) { g.fillStyle = 'rgba(42,33,26,0.16)'; g.fillRect(x, 0, 1, H); g.fillStyle = 'rgba(242,237,224,0.14)'; g.fillRect(x + 1, 0, 1, H); }
    for (let y = 80; y < H; y += 80) { g.fillStyle = 'rgba(42,33,26,0.16)'; g.fillRect(0, y, W, 1); g.fillStyle = 'rgba(242,237,224,0.14)'; g.fillRect(0, y + 1, W, 1); }
    return c;
  }

  function pvWater() {
    const U = PV.unit, c = canvas2d(U, 144), g = ctx2d(c);
    g.fillStyle = PV.blue; g.fillRect(0, 0, U, 144);
    g.strokeStyle = PV.cream; g.lineWidth = 1.5; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let row = 0; row < 6; row++) for (let rep = -1; rep <= 1; rep++) {
      const y = 16 + row * 24, x0 = (row % 2 ? U / 2 : 0) + rep * U;
      g.beginPath();
      for (let i = 0; i <= 48; i++) g.lineTo(x0 + i * 2, y + 5 * Math.sin(i / 48 * TAU));
      g.stroke(); g.beginPath();
      for (let i = 0; i <= 40; i++) { const a = 1.5708 + i / 40 * 2.1 * TAU, rad = 7.5 * (1 - 0.85 * i / 40); g.lineTo(x0 + 72 + rad * Math.cos(a), y - 12.5 + rad * Math.sin(a)); }
      g.stroke();
    }
    return c;
  }

  function pvBand(g, water, t) {
    const off = (t * PV.unit / 12) % PV.unit;
    g.save(); g.clip(PV_BAND);
    for (let k = 0; k < 8; k++) g.drawImage(water, off + (k - 1) * PV.unit, 212);
    g.restore();
  }

  function pvSpline(pts, n) {
    const M = 160, dx = new Float32Array(M + 1), dy = new Float32Array(M + 1), ds = new Float32Array(M + 1), segs = pts.length - 1;
    for (let i = 0; i <= M; i++) {
      const f = Math.min(segs - 1e-4, i / M * segs), k = Math.floor(f), u = f - k;
      const p0 = pts[Math.max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[Math.min(segs, k + 2)];
      dx[i] = cr(p0[0], p1[0], p2[0], p3[0], u); dy[i] = cr(p0[1], p1[1], p2[1], p3[1], u);
      ds[i] = i ? ds[i - 1] + Math.hypot(dx[i] - dx[i - 1], dy[i] - dy[i - 1]) : 0;
    }
    const x = new Float32Array(n + 1), y = new Float32Array(n + 1);
    let j = 0;
    for (let i = 0; i <= n; i++) {
      const s = ds[M] * i / n;
      for (let guard = 0; guard < M && j < M - 1 && ds[j + 1] < s; guard++) j++;
      const u = EX.clamp01((s - ds[j]) / Math.max(1e-4, ds[j + 1] - ds[j]));
      x[i] = EX.lerp(dx[j], dx[j + 1], u); y[i] = EX.lerp(dy[j], dy[j + 1], u);
    }
    return { x, y, len: ds[M] };
  }

  function pvPass(st, u) {
    if (u >= 0.88) return st.dur + PV.flick * (u - 0.88) / 0.12;
    for (let k = 0; k <= 100; k++) if (0.88 * PV_GROW(k / 100) >= u) return st.dur * k / 100;
    return st.dur;
  }

  function pvPart(u, side, spread, len, path, pig, kf, dx) {
    return { u, side, spread, len, path, base: pig[0], pool: pig[1], pool2: pig[2], edge: mixHex(pig[1], PV.dark, 0.6), edge2: mixHex(pig[2], PV.dark, 0.6), kf, dx, t0: 0, d2: -1, mx: 0, my: 0, full: false };
  }

  function pvParts(st, i, r, hasWord) {
    const m = 5 + Math.floor(r() * 2), end = st.start + st.dur + PV.flick + 0.12;
    let prev = 0;
    for (let j = 0; j < m; j++) {
      const u = 0.2 + 0.58 * (j + 0.35 * r()) / (m - 1), inWord = hasWord && u < 0.58;
      if (inWord && j % 2 === 0) continue;
      const l = pvPart(u, inWord || j % 2 ? 1 : -1, 0.8 + 0.35 * r(), (30 + 16 * r()) * (1 - 0.4 * u), PV_PATH.leaf, PV_PIG[Math.floor(r() * PV_PIG.length)], 0.8, 0.22);
      l.t0 = Math.max(st.start + pvPass(st, u) + 0.12, prev + 0.09); prev = l.t0; st.parts.push(l);
    }
    const bud = pvPart(0.76 + 0.08 * r(), i % 2 ? 1 : -1, 0.5, 14, PV_PATH.bud, PV_BUD, 0.62, 0.2);
    bud.t0 = Math.max(st.start + pvPass(st, bud.u) + 0.12, prev + 0.09); st.parts.push(bud);
    const petals = i % 2 ? 1 : 5;
    for (let j = 0; j < petals; j++) {
      const l = petals > 1 ? pvPart(1, 1, 0.5 + j * 1.2566, 17 + 3 * r(), PV_PATH.petal, PV_PETAL, 0.62, 0.08) : pvPart(1, 1, 0.15, 19, PV_PATH.bud, PV_BUD, 0.62, 0.2);
      l.t0 = end + j * 0.09; st.tops.push(l);
    }
  }

  function pvLetters(st, g) {
    g.font = PV.font;
    let s = st.len * 0.2;
    for (const ch of PV.word) {
      const w = g.measureText(ch).width, u = (s + w / 2) / st.len;
      st.letters.push({ ch, u, t0: st.start + pvPass(st, u) + 0.12 }); s += w + 1.5;
    }
  }

  function pvStem(i, r, t0, p, g) {
    const n = PV.n, x0 = 38 + i * 102 + (r() - 0.5) * 18, h = (i % 2 ? 196 : 258) + r() * 44, lean = 10 + r() * 22, top = 366 - h;
    const pts = [[x0, 366], [x0 - 12 - r() * 16, 366 - h * 0.36], [x0 + lean * 0.5 + 10 + r() * 12, 366 - h * 0.74], [x0 + lean, top], [x0 + lean + 15 + r() * 6, top + 9 + r() * 6]];
    const sp = pvSpline(pts, n);
    const st = { bx: sp.x, by: sp.y, len: sp.len, px: new Float32Array(n + 1), py: new Float32Array(n + 1), start: t0 + 0.3 + i * 0.26, dur: p.grow / 1000 * (0.78 + 0.44 * r()), phase: r() * TAU, a: 0, va: 0, tgt: 0, k: 30 + r() * 16, parts: [], tops: [], letters: [], frac: 0, flick: 0, flower: i % 2 === 0 };
    pvParts(st, i, r, i === 2);
    if (i === 2) pvLetters(st, g);
    return st;
  }

  function pvArrange(seed, t0, p, g) {
    const r = EX.rng(seed * 977 + 13), stems = [];
    let endGrow = t0;
    for (let i = 0; i < PV.stems; i++) {
      const st = pvStem(i, r, t0, p, g); stems.push(st);
      for (const l of st.parts) endGrow = Math.max(endGrow, l.t0);
      for (const l of st.tops) endGrow = Math.max(endGrow, l.t0);
    }
    return { stems, endGrow: endGrow + 0.3 + p.pool / 1000, click: 1e9, lastDrop: 0, now: t0 };
  }

  const pvDrainAt = (A, p) => Math.min(A.click, A.endGrow + p.hold);

  function pvFrac(st, t, retractAt, i) {
    const e = t - st.start;
    let f = 0;
    st.flick = 0;
    if (e > 0 && e < st.dur) f = 0.88 * PV_GROW(e / st.dur);
    else if (e > 0) { const fe = PV_FLICK(Math.min(1, (e - st.dur) / PV.flick)); f = 0.88 + 0.12 * Math.min(1, fe); st.flick = Math.max(0, fe - 1) / 0.11 * 6 * RAD; }
    const o = (t - retractAt - (PV.stems - 1 - i) * 0.06) / PV.retract;
    if (o > 0) f *= 1 - PV_GROW(Math.min(1, o));
    st.frac = f;
  }

  function pvBend(st, lx, ly, dt, maxBend) {
    const n = PV.n, piv = Math.round(n * 0.45), cx = st.bx[piv], cy = st.by[piv];
    let d = Math.atan2(ly - cy, lx - cx) - Math.atan2(st.by[n - 4] - cy, st.bx[n - 4] - cx);
    d = Math.atan2(Math.sin(d), Math.cos(d));
    st.tgt += (maxBend * Math.tanh(1.6 * d) - st.tgt) * Math.min(1, dt * 5);
    st.va += (st.k * (st.tgt - st.a) - 4.2 * st.va) * dt; st.a += st.va * dt;
  }

  function pvPoints(st, t, amp) {
    const n = PV.n, piv = Math.round(n * 0.45), ph = st.phase - t * TAU / 5;
    for (let i = 0; i <= n; i++) {
      const u = i / n, i0 = Math.max(0, i - 1), i1 = Math.min(n, i + 1), tx = st.bx[i1] - st.bx[i0], ty = st.by[i1] - st.by[i0];
      const w = amp * Math.min(1, u * 3.5) * Math.sin(u * 8.5 + ph) / Math.hypot(tx, ty);
      st.px[i] = st.bx[i] - ty * w; st.py[i] = st.by[i] + tx * w;
    }
    const cx = st.px[piv], cy = st.py[piv];
    for (let i = piv + 1; i <= n; i++) {
      const u = i / n, a = st.a * Math.pow((u - 0.45) / 0.55, 1.5) + st.flick * EX.clamp01((u - 0.8) / 0.2) ** 2, c = Math.cos(a), s = Math.sin(a), x = st.px[i] - cx, y = st.py[i] - cy;
      st.px[i] = cx + x * c - y * s; st.py[i] = cy + x * s + y * c;
    }
  }

  function pvNode(st, u) {
    const f = u * PV.n, i = Math.min(PV.n - 1, Math.floor(f)), k = f - i;
    NODE.x = EX.lerp(st.px[i], st.px[i + 1], k); NODE.y = EX.lerp(st.py[i], st.py[i + 1], k);
    NODE.a = Math.atan2(st.py[i + 1] - st.py[i], st.px[i + 1] - st.px[i]);
  }

  function pvDrawStem(g, st) {
    const n = PV.n, m = st.frac * n, k = Math.min(n - 1, Math.floor(m)), f = m - k;
    if (m < 0.05) return;
    const ex = EX.lerp(st.px[k], st.px[k + 1], f), ey = EX.lerp(st.py[k], st.py[k + 1], f);
    g.beginPath();
    for (let pass = 0; pass < 2; pass++) for (let j = 0; j <= k + 1; j++) {
      const i = pass ? k + 1 - j : j, last = i === k + 1, x = last ? ex : st.px[i], y = last ? ey : st.py[i];
      const i0 = Math.max(0, i - 1), i1 = Math.min(n, i + 1), tx = st.px[i1] - st.px[i0], ty = st.py[i1] - st.py[i0];
      const q = (pass ? -1 : 1) * (2.5 - 1.75 * (last ? m / n : i / n)) / Math.hypot(tx, ty);
      g.lineTo(x - ty * q, y + tx * q);
    }
    g.closePath(); g.fillStyle = PV.dark; g.fill();
    g.beginPath(); g.arc(ex, ey, 2.5 - 1.75 * m / n, 0, TAU); g.fill();
  }

  function pvPool(g, path, dx, k, color, edgeColor, edgeA, s) {
    g.save(); g.translate(dx, 0); g.scale(k, k); g.translate(-dx, 0);
    g.fillStyle = color; g.fill(path);
    if (edgeA > 0.01) {
      g.clip(path); g.strokeStyle = edgeColor;
      g.globalAlpha = 0.4 * edgeA; g.lineWidth = 6 / (s * k); g.stroke(path);
      g.globalAlpha = 0.65 * edgeA; g.lineWidth = 2.6 / (s * k); g.stroke(path);
      g.globalAlpha = 1;
    }
    g.restore();
  }

  function pvDrawPart(g, st, l, t) {
    const e = t - l.t0, T = PV_T;
    if (e <= 0) return;
    let grow = PV_POOL(Math.min(1, e / PV.leafT));
    if (t > T.retractAt) grow *= EX.clamp01((st.frac - l.u * 0.9) / 0.1);
    const s = l.len * grow;
    if (s < 0.6) return;
    pvNode(st, l.u);
    const out = t > T.drainAt, drain = out ? 1 - PV_DRAIN(Math.min(1, (t - T.drainAt) / PV.drain)) : 1, eo = out ? 1 - EX.clamp01((t - T.drainAt) / 0.2) : 1;
    const lin = (e - 0.3) / T.pool, k = lin > 0 ? PV_POOL(Math.min(1, lin)) * drain * l.kf : 0;
    const lin2 = l.d2 >= 0 ? (t - l.d2) / T.pool : 0, k2 = lin2 > 0 ? PV_POOL(Math.min(1, lin2)) * drain * 0.46 : 0;
    const ang = NODE.a + l.side * l.spread + 0.07 * l.side * Math.sin(l.u * 8.5 + st.phase - t * TAU / 5 - 0.7);
    l.mx = NODE.x + Math.cos(ang) * l.len * 0.5; l.my = NODE.y + Math.sin(ang) * l.len * 0.5; l.full = lin >= 1 && !out;
    g.save(); g.translate(NODE.x, NODE.y); g.rotate(ang); g.scale(s, s * l.side);
    g.fillStyle = l.base; g.fill(l.path);
    if (k > 0.01) pvPool(g, l.path, l.dx, k, l.pool, l.edge, EX.clamp01((lin - 0.667) * 3) * eo, s);
    if (k2 > 0.01) pvPool(g, l.path, 0.6, k2, l.pool2, l.edge2, EX.clamp01((lin2 - 0.667) * 3) * eo, s);
    g.restore();
  }

  function pvDrawTop(g, st, t) {
    for (const l of st.tops) pvDrawPart(g, st, l, t);
    const e = t - st.tops[0].t0;
    if (!st.flower || e <= 0 || st.frac < 0.99) return;
    pvNode(st, 1);
    g.fillStyle = PV.dark; g.beginPath(); g.arc(NODE.x, NODE.y, 3 * PV_POOL(Math.min(1, e / PV.leafT)), 0, TAU); g.fill();
  }

  function pvDrawLetters(g, st, t) {
    if (!st.letters.length) return;
    g.font = PV.font; g.fillStyle = PV.dark; g.textAlign = 'center';
    for (const c of st.letters) {
      let s = PV_POOL(EX.clamp01((t - c.t0) / 0.3));
      if (t > PV_T.retractAt) s *= EX.clamp01((st.frac - c.u * 0.9) / 0.1);
      if (s < 0.03) continue;
      pvNode(st, c.u);
      g.save(); g.translate(NODE.x, NODE.y); g.rotate(NODE.a); g.scale(s, s); g.fillText(c.ch, 0, -8); g.restore();
    }
    g.textAlign = 'start';
  }

  function pvDrop(A, lx, ly, t) {
    if (t - A.lastDrop < 0.45) return;
    let best = null, bd = 70 * 70;
    for (const st of A.stems) for (const l of st.parts) {
      if (!l.full || l.d2 >= 0) continue;
      const d = (l.mx - lx) ** 2 + (l.my - ly) ** 2;
      if (d < bd) { bd = d; best = l; }
    }
    if (best) { best.d2 = t; A.lastDrop = t; }
  }

  function pvFrame(g, A, t, dt, p, ptr, field, water) {
    const T = PV_T, lx = ptr.on ? ptr.x : 320 + 262 * Math.sin(0.23 * t + 1), ly = ptr.on ? ptr.y : 150 + 95 * Math.sin(0.37 * t);
    T.drainAt = pvDrainAt(A, p); T.retractAt = T.drainAt + PV.drain; T.pool = p.pool / 1000;
    g.drawImage(field, 0, 0); pvBand(g, water, t);
    if (t < T.drainAt) pvDrop(A, lx, ly, t);
    for (let i = 0; i < A.stems.length; i++) {
      const st = A.stems[i];
      pvFrac(st, t, T.retractAt, i); pvBend(st, lx, ly, dt, p.bend * RAD); pvPoints(st, t, p.sway);
    }
    for (const st of A.stems) {
      for (const l of st.parts) pvDrawPart(g, st, l, t);
      pvDrawStem(g, st); pvDrawTop(g, st, t); pvDrawLetters(g, st, t);
    }
  }

  EX.add({
    cat: 'style', id: 'style-new-poolvine', title: 'Poolvine: six stems that grow, flick and fill with pooled color', aka: 'invented here: Art Nouveau x Rimpa gold screens x Arts and Crafts pattern', tool: 'Canvas 2D (arc-length stems with changing weight, clipped pool fills, spring follow-through)', runs: 'CPU',
    notice: 'Poolvine is a style invented for this project: a line grows like a stem, and color arrives as a drop that pools inside the leaf and stops with a dark edge. It takes the whiplash line from Art Nouveau, the flat gold ground, the water band and the pooled pigment from the Rimpa school, and the repeat of one motif across six panels from Arts and Crafts pattern design. Each stem draws on from its root, flicks at the tip, and its leaves follow parent before child and fill by pooling; the pointer is the light that the tips bend toward and the next drop of pigment, and a click drains every pool and grows a new arrangement.',
    use: 'botanical title cards, packaging and label animation, chapter openers, loading states that should feel grown and not drawn',
    params: [
      { key: 'grow', label: 'Stem growth', min: 1400, max: 2200, step: 50, value: 1800, unit: ' ms' },
      { key: 'pool', label: 'Pool fill', min: 400, max: 1800, step: 50, value: 900, unit: ' ms' },
      { key: 'bend', label: 'Tip bend to the light', min: 0, max: 20, step: 1, value: 14, unit: ' deg' },
      { key: 'sway', label: 'Stem wave', min: 0, max: 8, step: 0.5, value: 4, unit: ' px' },
      { key: 'hold', label: 'Hold before regrowth', min: 4, max: 30, step: 1, value: 13, unit: ' s' },
    ],
    prompt: 'STYLE RECIPE, Poolvine (an invented style: Art Nouveau line x Rimpa pooled pigment x Arts and Crafts repeat). Palette: gold ground #C8A548, dark key #2A211A, leaf green #3D7E5B, blue #2A4B9A, red #B43A30, cream #F2EDE0. Ground: a flat gold field with square leaf seams every 80 px that never moves, crossed by one band of stylized water curls (cream lines on blue). Shapes: six stems on asymmetric S-curves that rise from the bottom edge, one in each of six panel divisions, with small changes of size and angle; leaves, buds and five-petal flowers with no outline, each one attached to its stem; no ground line, no horizon, no figure. Line: a stem is one dark contour, 5 px wide at the root and 1.5 px at the tip. Fill: flat color, then a second pigment that spreads from a drop point at the node end and stops with a darker soft edge of 2 to 3 px, the only soft edge in the style. Type: one short word in an old-style serif italic (Palatino or Georgia) on a curved path along a stem, in the dark key color, letters appearing in growth order. Motion rules: each stem draws on from the root in about {grow} with cubic-bezier(0.5, 0, 0.1, 1); the last 12 percent is a flick of 140 ms with cubic-bezier(0.3, 1.6, 0.5, 1) and a tip overshoot of 6 degrees; the six stems stagger by 260 ms. Parent before child: a leaf starts 120 ms after the stem passes its node and leaves on one stem stagger by 90 ms. Pool fill: the drop spreads in {pool} with cubic-bezier(0.16, 1, 0.3, 1) and the dark edge appears in the last third. Loop: a sine wave of {sway} with a period of 5000 ms travels along each stem from root to tip, and the water band scrolls one repeat unit in 12000 ms with linear timing. Pointer: stem tips bend up to {bend} toward it with a delayed follow-through, and the nearest leaf receives a second drop. Exit after {hold} or on a click: all pools drain to their drop points in 600 ms with cubic-bezier(0.7, 0, 0.84, 0), then the stems retract tip first and a new arrangement grows. Forbidden: straight slides, hard cuts, linear timing on a stem, a leaf without a parent, cast shadows, perspective, any gradient other than the pooled edge.',
    setup(stage, L) {
      const g = ctx2d(stage), field = pvField(), water = pvWater(), ptr = { x: 0, y: 0, on: false };
      let seed = 3, A = null;
      track(stage, ptr, () => { if (A) A.click = Math.min(A.click, A.now); });
      return (t, dt) => {
        if (!A || t > pvDrainAt(A, L.p) + PV.drain + PV.retract + 0.8) A = pvArrange(seed++, t, L.p, g);
        A.now = t; pvFrame(g, A, t, dt, L.p, ptr, field, water);
      };
    },
  });

  const RC = { cw: 16, ch: 24, cols: 40, rows: 15, mod: 4, paper: '#FFFFFF', ink: '#111111', grey: '#9B9B9B', font: '"Cascadia Mono", Consolas, Menlo, "DejaVu Sans Mono", monospace', blink: 0.53, wipe: 60, blocks: 12, pause: 0.12, stagger: 0.08, wordRow: 1, barRow: 6, rulerRow: 14 };
  const RC_SLIDE = bez(0.2, 0, 0, 1), RC_AUTO = [4, 12, 8, 16];
  const RC_CUT = [[1.7, -1.3, 0.14], [-1.9, 1.5, -0.2], [1.2, 1.9, 0.1], [-1.4, -1.8, -0.12]];
  const RC_CARDS = [
    { word: 'RAGGED', accent: '#E2231A', bar: 12, barH: 1, text: 'Type is set by a cursor on a strict grid: flush left, ragged right. Nothing is centered.' },
    { word: 'CURSOR', accent: '#1D4E9E', bar: 4, barH: 2, text: 'One solid cell writes in reading order, thirty characters a second, then it blinks and waits.' },
    { word: 'GRID', accent: '#F28C28', bar: 20, barH: 1, text: 'Forty columns by fifteen rows. Every bar, rule and letter takes whole cells and no halves.' },
    { word: 'BARS', accent: '#E2231A', bar: 16, barH: 3, text: 'Cut paper carries each line in and out. The ends are a little off square.' },
    { word: 'FLUSH', accent: '#1D4E9E', bar: 8, barH: 2, text: 'Hierarchy comes from size and order. Two sizes only: one cell high and four cells high.' },
    { word: 'WIPE', accent: '#F28C28', bar: 24, barH: 1, text: 'A bar erases the line cell by cell, left to right. Then the bar leaves and the page is clear.' },
  ];
  const rcMeasure = m => Math.min(30, RC.cols - 2 - m);
  const rcMax = c => Math.min(16, RC.cols - 4 - RC.mod * c.word.length, RC.cols - 4 - c.bar);
  const rcBeat = (S, t, beat) => S.t0 + Math.ceil((t - S.t0) / beat - 1e-6) * beat;

  function rcAtlas(color) {
    const c = canvas2d(95 * RC.cw, RC.ch), g = ctx2d(c);
    g.font = `22px ${RC.font}`; g.textAlign = 'center'; g.fillStyle = color;
    for (let i = 0; i < 95; i++) g.fillText(String.fromCharCode(32 + i), i * RC.cw + RC.cw / 2, 18);
    return c;
  }

  function rcBig() {
    const big = {};
    for (const card of RC_CARDS) for (const ch of card.word) {
      if (big[ch]) continue;
      const c = canvas2d(RC.cw * RC.mod, RC.ch * 4), g = ctx2d(c);
      g.font = `700 88px ${RC.font}`; g.textAlign = 'center'; g.fillStyle = RC.ink; g.fillText(ch, RC.cw * 2, 78); big[ch] = c;
    }
    return big;
  }

  function rcShade() {
    const c = canvas2d(RC.cw, RC.ch), g = ctx2d(c);
    g.fillStyle = RC.grey;
    for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) g.fillRect(x * 4 + (y % 2 ? 2 : 0), y * 4 + 1, 2, 2);
    return c;
  }

  function rcWrap(text, measure, out) {
    out.length = 0;
    let s = 0;
    for (let k = 0; k < 12 && s < text.length; k++) {
      let n = Math.min(measure, text.length - s);
      if (s + n < text.length) { const cut = text.lastIndexOf(' ', s + n); n = cut > s ? cut - s : n; }
      out.push({ s, n }); s += n;
      if (text[s] === ' ') s++;
    }
  }

  function rcBar(g, x, y, w, h, color, cut) {
    if (w <= 0) return;
    const a = Math.tan(cut[0] * RAD) * h / 2, b = Math.tan(cut[1] * RAD) * h / 2, r = Math.tan(cut[2] * RAD) * w / 2;
    g.fillStyle = color; g.beginPath(); g.moveTo(x + a, y - r); g.lineTo(x + w + b, y + r); g.lineTo(x + w - b, y + h + r); g.lineTo(x - a, y + h - r); g.closePath(); g.fill();
  }

  function rcState() {
    const wipes = [];
    for (let i = 0; i < 10; i++) wipes.push({ row: 0, h: 1, cells: 0, s: 0 });
    return { card: 0, t0: 0, ps: 0, phase: 0, margin: 4, blocks: 0, typed: 0, acc: 0, act: 0, lines: [], bar: { x0: 0, x1: 0, t0: -9 }, barIn: false, barOut: false, holdStart: 0, holdEnd: 0, exitEnd: 0, autoBase: 0, wipes, nw: 0 };
  }

  function rcStart(S, card, t) {
    const c = RC_CARDS[card];
    S.card = card; S.t0 = t; S.ps = t; S.phase = 0; S.blocks = 0; S.typed = 0; S.acc = 0; S.act = t; S.barIn = false; S.barOut = false; S.nw = 0; S.bar.t0 = -9;
    S.margin = Math.max(4, Math.min(rcMax(c), S.margin)); rcWrap(c.text, rcMeasure(S.margin), S.lines);
  }

  function rcMargin(S, want, t, slide) {
    const c = RC_CARDS[S.card], m = Math.max(4, Math.min(rcMax(c), want));
    if (m === S.margin || S.phase === 1 || S.phase === 4 || t < S.bar.t0 + slide) return;
    if (S.barIn) { S.bar.x0 = S.margin; S.bar.x1 = m; S.bar.t0 = t; }
    S.margin = m; rcWrap(c.text, rcMeasure(m), S.lines);
  }

  function rcType(S, t, dt, p, beat) {
    const text = RC_CARDS[S.card].text;
    S.acc += dt;
    for (let k = 0; k < 8 && S.typed < text.length; k++) {
      let brk = false;
      for (let i = 1; i < S.lines.length; i++) brk = brk || S.lines[i].s === S.typed;
      const cost = 1 / p.cps + (brk ? RC.pause : 0);
      if (S.acc < cost) break;
      S.acc -= cost; S.typed++; S.act = t;
    }
    if (S.typed >= text.length) { S.phase = 3; S.holdStart = rcBeat(S, t, beat); S.holdEnd = S.holdStart + p.hold * beat; S.autoBase = Math.max(0, RC_AUTO.indexOf(S.margin)); }
  }

  function rcExit(S, slide) {
    const c = RC_CARDS[S.card], E = S.holdEnd, textRow = RC.barRow + c.barH + 1;
    let n = 0, end = E + 2 * RC.stagger + slide;
    const add = (row, h, cells, k) => { const w = S.wipes[n++]; w.row = row; w.h = h; w.cells = cells; w.s = E + k * RC.stagger; end = Math.max(end, w.s + cells / RC.wipe + slide); };
    add(RC.wordRow, 2, RC.mod * c.word.length, 0); add(RC.wordRow + 2, 2, RC.mod * c.word.length, 1);
    for (let i = 0; i < S.lines.length && i < 6; i++) add(textRow + i, 1, S.lines[i].n, 3 + i);
    S.nw = n; S.phase = 4; S.ps = E; S.exitEnd = end;
  }

  function rcStep(S, t, dt, p, ptr) {
    const c = RC_CARDS[S.card], beat = p.beat / 1000, slide = p.slide / 1000, e = t - S.ps;
    if (S.phase === 0) {
      S.blocks = Math.min(c.word.length, 1 + Math.floor(e * RC.blocks));
      if (e >= c.word.length / RC.blocks) { S.phase = 1; S.ps = rcBeat(S, t, beat); }
    } else if (S.phase === 1 && e >= 0) {
      if (!S.barIn) { S.barIn = true; S.bar.x0 = -c.bar; S.bar.x1 = S.margin; S.bar.t0 = S.ps; }
      else if (e >= slide) { S.phase = 2; S.ps = rcBeat(S, t, beat); S.acc = 0; }
    } else if (S.phase === 2 && e >= 0) rcType(S, t, dt, p, beat);
    else if (S.phase === 3 && t >= S.holdEnd) rcExit(S, slide);
    else if (S.phase === 4) {
      if (!S.barOut && t >= S.holdEnd + 2 * RC.stagger) { S.barOut = true; S.bar.x0 = S.margin; S.bar.x1 = RC.cols; S.bar.t0 = S.holdEnd + 2 * RC.stagger; }
      if (t >= S.exitEnd) rcStart(S, (S.card + 1) % RC_CARDS.length, rcBeat(S, t, beat));
    }
    let want = S.margin;
    if (ptr.on) want = Math.floor(ptr.x / RC.cw / RC.mod) * RC.mod;
    else if (S.phase === 3 && t >= S.holdStart) want = RC_AUTO[(S.autoBase + Math.floor((t - S.holdStart) / (3 * beat))) % RC_AUTO.length];
    rcMargin(S, want, t, slide);
  }

  function rcText(g, atlas, text, s, n, col, row) {
    for (let i = 0; i < n && i < RC.cols; i++) {
      const k = text.charCodeAt(s + i) - 32;
      if (k > 0 && k < 95) g.drawImage(atlas, k * RC.cw, 0, RC.cw, RC.ch, (col + i) * RC.cw, row * RC.ch, RC.cw, RC.ch);
    }
  }

  function rcRuler(g, S, res) {
    const y = RC.rulerRow * RC.ch;
    for (let c = 0; c < S.margin; c++) g.drawImage(res.shade, c * RC.cw, y);
    for (let m = S.margin; m < RC.cols; m += RC.mod) {
      const a = m === S.margin ? res.ink : res.grey, tens = 16 + Math.floor(m / 10), ones = 16 + m % 10;
      g.drawImage(a, tens * RC.cw, 0, RC.cw, RC.ch, m * RC.cw, y, RC.cw, RC.ch); g.drawImage(a, ones * RC.cw, 0, RC.cw, RC.ch, (m + 1) * RC.cw, y, RC.cw, RC.ch);
    }
  }

  const rcGone = (S, i, t) => S.phase === 4 && i < S.nw && t - S.wipes[i].s >= S.wipes[i].cells / RC.wipe;

  function rcWipes(g, S, t, slide) {
    for (let i = 0; i < S.nw; i++) {
      const w = S.wipes[i], e = t - w.s, full = w.cells / RC.wipe, u = (e - full) / slide;
      if (e < 0 || u >= 1) continue;
      const x = S.margin + (u > 0 ? (RC.cols - S.margin) * RC_SLIDE(u) : 0), cells = u > 0 ? w.cells : Math.floor(e * RC.wipe);
      rcBar(g, x * RC.cw, w.row * RC.ch, cells * RC.cw, w.h * RC.ch, RC.ink, RC_CUT[i % RC_CUT.length]);
    }
  }

  function rcCursor(g, S, t) {
    const c = RC_CARDS[S.card], idle = t - S.act;
    if (S.phase === 4 || (idle > 0.3 && idle % (2 * RC.blink) >= RC.blink)) return;
    let col = S.margin + RC.mod * S.blocks, row = RC.wordRow + 3;
    if (S.phase >= 2) {
      const textRow = RC.barRow + c.barH + 1;
      for (let i = 0; i < S.lines.length; i++) if (S.typed >= S.lines[i].s) { col = S.margin + Math.min(S.typed - S.lines[i].s, S.lines[i].n); row = textRow + i; }
    }
    g.fillStyle = RC.ink; g.fillRect(Math.min(RC.cols - 1, col) * RC.cw, row * RC.ch, RC.cw, RC.ch);
  }

  function rcDraw(g, S, t, p, res) {
    const c = RC_CARDS[S.card], slide = p.slide / 1000, textRow = RC.barRow + c.barH + 1, half = RC.ch * 2;
    g.fillStyle = RC.paper; g.fillRect(0, 0, W, H);
    rcRuler(g, S, res);
    for (let i = 0; i < S.blocks; i++) {
      const x = (S.margin + RC.mod * i) * RC.cw, y = RC.wordRow * RC.ch, im = res.big[c.word[i]];
      if (!rcGone(S, 0, t)) g.drawImage(im, 0, 0, 64, half, x, y, 64, half);
      if (!rcGone(S, 1, t)) g.drawImage(im, 0, half, 64, half, x, y + half, 64, half);
    }
    if (S.barIn) {
      const u = RC_SLIDE(EX.clamp01((t - S.bar.t0) / slide));
      rcBar(g, EX.lerp(S.bar.x0, S.bar.x1, u) * RC.cw, RC.barRow * RC.ch, c.bar * RC.cw, c.barH * RC.ch, c.accent, RC_CUT[S.card % RC_CUT.length]);
    }
    for (let i = 0; i < S.lines.length && i < 6; i++) {
      const ln = S.lines[i];
      if (!rcGone(S, 2 + i, t)) rcText(g, res.ink, c.text, ln.s, Math.max(0, Math.min(ln.n, S.typed - ln.s)), S.margin, textRow + i);
    }
    rcWipes(g, S, t, slide); rcCursor(g, S, t);
  }

  EX.add({
    cat: 'style', id: 'style-new-ragged-cursor', title: 'Ragged Cursor: title cards typed on a cell grid and wiped by paper bars', aka: 'invented here: Swiss International Typographic Style x ASCII and ANSI art x Saul Bass style film titles', tool: 'Canvas 2D (40 x 15 cell grid, glyph atlas, bars as cut polygons, beat clock)', runs: 'CPU',
    notice: 'Ragged Cursor is a style invented for this project: type is set by a cursor on a strict grid, flush left and ragged right, and cut-paper bars carry every line in and out. It takes the grid, the flush-left setting and the two type sizes from the Swiss International Typographic Style, the character cell, the solid cursor and the shade characters from ASCII and ANSI art, and the hand-cut bars that move on straight paths from Saul Bass style film titles. The cursor writes at a constant rate, every start falls on a beat of 500 ms and a bar wipes each line cell by cell; the pointer moves the left margin to the module column below it, so the lines flow again and the bar slides to follow, and a click types the next card.',
    use: 'title sequences, lower thirds, terminal-flavored explainers, kinetic type that must stay readable, section cards for talks',
    params: [
      { key: 'cps', label: 'Typing rate', min: 10, max: 60, step: 1, value: 30, unit: ' chars/s' },
      { key: 'beat', label: 'Beat', min: 300, max: 800, step: 10, value: 500, unit: ' ms' },
      { key: 'slide', label: 'Bar slide', min: 120, max: 480, step: 120, value: 240, unit: ' ms' },
      { key: 'hold', label: 'Hold', min: 4, max: 24, step: 1, value: 12, unit: ' beats' },
    ],
    prompt: 'STYLE RECIPE, Ragged Cursor (an invented style: Swiss International Typographic Style x ASCII and ANSI art x Saul Bass style film titles). Palette: paper #FFFFFF, ink #111111, grey #9B9B9B and one accent in each composition, chosen from red #E2231A, blue #1D4E9E and orange #F28C28. Grid: the character cell is 16 by 24 px, 40 columns by 15 rows at 640 x 360, and every shape takes whole cells. Type: one monospaced family (Cascadia Mono, Consolas, Menlo or DejaVu Sans Mono) in two sizes only, 1 cell high and 4 cells high, flush left and ragged right on a module of 4 columns, never centered and never justified. Shapes: one display word, one accent bar of 1 to 3 rows with ends cut 1 to 2 degrees off square, three or four lines of small text, a solid one-cell cursor, and a ruler row where shade characters tone the margin. Flat ink only: no pictures, shadows, gradients or glow. Motion rules: every start is on a beat of {beat}. Entry order: the display word appears one whole block at a time at 12 blocks per second; then the bar slides in on a straight horizontal path, a whole number of cells, in {slide} with cubic-bezier(0.2, 0, 0, 1) and an abrupt stop; then the cursor writes the small text in reading order at {cps} with linear timing and a pause of 120 ms at each line break. Idle: the cursor blinks as a hard step, 530 ms on and 530 ms off. Margin change: the text block snaps to the new module column in one step, the lines flow again ragged right and the bar slides to follow. Exit after {hold}: lines leave with a stagger of 80 ms; a black bar wipes each line out cell by cell from left to right at 60 cells per second, then the bar leaves to the right. Forbidden: positions between cells at rest, opacity fades, scale changes, rotated glyphs, centered or justified text, bounce, crossing bars, more than one accent color. Pointer sets the left margin; click types the next card.',
    setup(stage, L) {
      const g = ctx2d(stage), res = { ink: rcAtlas(RC.ink), grey: rcAtlas(RC.grey), big: rcBig(), shade: rcShade() }, S = rcState(), ptr = { x: 0, y: 0, on: false };
      let now = 0;
      rcStart(S, 0, 0);
      track(stage, ptr, () => rcStart(S, (S.card + 1) % RC_CARDS.length, now));
      return (t, dt) => { now = t; rcStep(S, t, dt, L.p, ptr); rcDraw(g, S, t, L.p, res); };
    },
  });

  const LG = { slots: 12, setTime: 28, loop: 14, leave: 0.9, dark: 0.5, lag: 0.18, lit: 0.6, stagger: 0.4, pen: 220, wall: '#E4D9C3' };
  const LG_SPRAY = bez(0.25, 0.1, 0.25, 1), LG_MOVE = bez(0.45, 0, 0.55, 1), LG_POSE = [0, 1, 2, 1], TG = { x: 0, y: 0 };
  const LG_SETS = [
    { a: '#C99A3B', b: '#A0402A', mover: 1, rest: [330, 112], shapes: [[0, 165, 146, 58, 0, 0, 22], [2, 184, 156, 68, 11, -0.5, 12], [4, 356, 226, 74, 46, -0.3, 34], [1, 366, 238, 84, 9, -0.35, 12], [3, 512, 130, 58, 0, 0, 20], [0, 534, 150, 27, 0, 0, 10]] },
    { a: '#FF48B0', b: '#0075BF', mover: 3, rest: [300, 250], shapes: [[3, 474, 214, 62, 0, 0, 20], [1, 462, 198, 76, 10, 0.5, 12], [0, 286, 124, 52, 0, 0, 18], [0, 324, 146, 52, 0, 0, 18], [2, 136, 226, 60, 13, 0.3, 14], [4, 150, 204, 62, 34, 0.9, 30]] },
    { a: '#C99A3B', b: '#0075BF', mover: 3, rest: [330, 300], shapes: [[1, 200, 122, 94, 17, 0.18, 16], [3, 236, 138, 46, 0, 0, 16], [0, 436, 204, 66, 0, 0, 24], [2, 436, 204, 50, 9, 2.6, 10], [4, 136, 252, 68, 40, -0.4, 32], [0, 136, 252, 13, 0, 0, 8]] },
  ];
  const LG_FS = `
uniform vec4 uS0[12]; uniform vec4 uS1[12]; uniform vec4 uS2[12];
uniform vec2 uLamp, uRegA, uRegB; uniform float uRad, uBright, uDark, uSeed, uOn;
uniform vec3 uInkA, uInkB, uSet, uProg; uniform sampler2D uLine;
float speck(vec2 p, float s){ vec2 c=floor(p*.5); float big=step(.7,hash21(c+s*7.13+91.)); return mix(hash21(floor(p)+s*3.7+5.), hash21(c+s*5.3+17.), big); }
float box(vec2 q, vec2 b){ vec2 d=abs(q)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float dens(int i, vec2 p){
  vec4 a=uS0[i], b=uS1[i], c=uS2[i]; vec2 q=p-a.xy; float cs=cos(b.y), sn=sin(b.y); q=vec2(cs*q.x+sn*q.y, cs*q.y-sn*q.x);
  int ty=int(b.x+.5); float d=length(q)-a.z, ref=a.z, hole=1.;
  if(ty==1){ d=box(q, a.zw); ref=a.w; }
  else if(ty==2){ d=max(abs(length(q)-a.z)-a.w, q.y-a.z*.25); ref=a.w; }
  else if(ty==3){ d=length(q)-a.z*(.7+.6*vnoise(q*.04+c.y*9.1)); ref=a.z*.7; }
  else if(ty==4){ hole=smoothstep(-1.,3.,box(q, vec2(a.w, a.w*.36))); }
  float body=1.-smoothstep(-c.x*.6, c.x*.4, d);
  float e=clamp(1.+d/max(ref,1.),0.,1.);
  return c.z*body*hole*clamp(b.w*2.-e,0.,1.);
}
void main(){
  vec2 p=vec2(vUv.x,1.-vUv.y)*uRes, ip=floor(p);
  float rl=fbm(p*.011+3.1), rx=fbm((p+vec2(3.,0.))*.011+3.1), ry=fbm((p+vec2(0.,3.))*.011+3.1);
  vec2 ld=normalize(uLamp-p+.001);
  float tone=clamp(.2+(.5-rl)*.7-dot(vec2(rx-rl,ry-rl),ld)*22.+.3*smoothstep(.6,.82,vnoise(p*.33)),.02,.85);
  vec3 col=vec3(.894,.851,.765)*mix(1.,.72,step(hash21(ip+2.2),tone));
  vec2 pw=p+(vec2(vnoise(p*.018+11.),vnoise(p*.018+47.))-.5)*9.;
  float dA=0., dB=0.;
  for(int i=0;i<12;i++){ if(uS1[i].w<=0.) continue; if(uS1[i].z<.5) dA=max(dA,dens(i,pw-uRegA)); else dB=max(dB,dens(i,pw-uRegB)); }
  float takes=step(hash21(ip+8.7), .95-.32*smoothstep(.58,.85,vnoise(p*.27+5.)));
  if(speck(p-uRegA,uSeed)<dA*takes) col*=uInkA;
  if(speck(p-uRegB,uSeed+31.)<dB*takes) col*=uInkB;
  float v=dot(texelFetch(uLine, ivec2(ip), 0).rgb, uSet);
  if(v>0.){
    float bb=floor(v*255.+.5)-1., j=floor(bb/84.), loc=(bb-j*84.-2.)/79., pj=j<.5?uProg.x:(j<1.5?uProg.y:uProg.z);
    if(pj>0. && loc<=pj && speck(p,uSeed+77.)<.9-.6*smoothstep(.5,.8,vnoise(p*.3+9.))) col*=vec3(.227,.22,.212);
  }
  float l=uOn*(1.-smoothstep(uRad*.5,uRad*1.05,length(p-uLamp)));
  float lq=min(1.,floor(l*6.+speck(p,uSeed+53.))/6.);
  o=vec4(mix(col*uDark*vec3(.84,.88,1.), col*vec3(1.,.95,.86)*uBright, lq),1.);
}`;
  let lgCache = null;

  function lgStroke(g, s, j, r) {
    const N = 60, a0 = r() * TAU, span = 3.2 + r() * 1.8, c = Math.cos(s[5]), sn = Math.sin(s[5]);
    const rx = s[0] === 1 ? s[3] + 12 : s[0] === 2 ? s[3] + s[4] + 8 : s[0] === 4 ? s[4] + 7 : s[3] + 7, ry = s[0] === 1 ? s[4] + 12 : s[0] === 4 ? s[4] * 0.36 + 7 : rx;
    let px = 0, py = 0, len = 0;
    g.lineCap = 'round';
    for (let i = 0; i <= N; i++) {
      const a = a0 + span * i / N, wob = 1 + 0.045 * Math.sin(i * 0.7 + j) + (r() - 0.5) * 0.03, lx = rx * wob * Math.cos(a), ly = ry * wob * Math.sin(a);
      const x = s[1] + lx * c - ly * sn, y = s[2] + lx * sn + ly * c;
      if (i) {
        g.strokeStyle = `rgb(${3 + j * 84 + Math.round((i - 1) / (N - 1) * 79)},0,0)`; g.lineWidth = 1.5 + 1.7 * r();
        g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); len += Math.hypot(x - px, y - py);
      }
      px = x; py = y;
    }
    return len;
  }

  function lgLines(gl) {
    const out = new Uint8Array(W * H * 4), c = canvas2d(W, H), g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d', { willReadFrequently: true })), lens = [];
    for (let k = 0; k < LG_SETS.length; k++) {
      const r = EX.rng(90 + k), row = [];
      g.clearRect(0, 0, W, H);
      for (let j = 0; j < 3; j++) row.push(lgStroke(g, LG_SETS[k].shapes[2 * j], j, r));
      lens.push(row);
      const d = g.getImageData(0, 0, W, H).data;
      for (let i = 0; i < W * H; i++) { out[i * 4 + k] = d[i * 4 + 3] > 110 ? d[i * 4] : 0; out[i * 4 + 3] = 255; }
    }
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
    return { tex, lens };
  }

  function lgState(lines) {
    const slots = [], base = [];
    for (let i = 0; i < LG.slots; i++) slots.push({ type: 0, x: 0, y: 0, a: 0, b: 0, rot: 0, fall: 12, seed: i * 0.37, ink: i % 2, start: -1 });
    for (let i = 0; i < 3; i++) base.push({ lit: 0, next: 0, last: -9, line: 0 });
    const uni = { uLamp: [0, 0], uRad: 150, uBright: 1, uDark: 0.12, uSeed: 0, uOn: 1, uInkA: [1, 1, 1], uInkB: [1, 1, 1], uRegA: [0, 0], uRegB: [0, 0], uLine: lines.tex, uSet: [1, 0, 0], uProg: [0, 0, 0] };
    return { set: 0, setStart: 0, pathStart: 0, phase: 3, ps: 0, lx: 0, ly: 0, fx: 0, fy: 0, slots, base, clicks: 0, bq: -1, stops: [], lens: lines.lens, rng: EX.rng(77), s0: new Float32Array(LG.slots * 4), s1: new Float32Array(LG.slots * 4), s2: new Float32Array(LG.slots * 4), uni };
  }

  function lgLoad(S, k, t) {
    const set = LG_SETS[k], a = hexVec(set.a), b = hexVec(set.b);
    S.set = k; S.setStart = t; S.pathStart = t + LG.leave; S.clicks = 0; S.stops.length = 0;
    for (let i = 0; i < LG.slots; i++) {
      const s = S.slots[i], q = set.shapes[i];
      s.start = -1;
      if (!q) continue;
      s.type = q[0]; s.x = q[1]; s.y = q[2]; s.a = q[3]; s.b = q[4]; s.rot = q[5]; s.fall = q[6]; s.ink = i % 2;
      if (i % 2 === 0) S.stops.push([q[1], q[2]]);
    }
    S.stops.push(set.rest);
    for (let i = 0; i < 3; i++) { const o = S.base[i]; o.lit = 0; o.next = 0; o.last = -9; o.line = 0; S.uni.uInkA[i] = a[i]; S.uni.uInkB[i] = b[i]; S.uni.uSet[i] = i === k ? 1 : 0; }
  }

  function lgTarget(S, t, ptr) {
    if (ptr.on) { TG.x = ptr.x; TG.y = ptr.y; return; }
    const leg = LG.loop / 4, tau = (((t - S.pathStart) % LG.loop) + LG.loop) % LG.loop, k = Math.min(3, Math.floor(tau / leg)), u = LG_MOVE(tau / leg - k), a = S.stops[k], b = S.stops[(k + 1) % 4];
    TG.x = EX.lerp(a[0], b[0], u); TG.y = EX.lerp(a[1], b[1], u);
  }

  function lgLamp(S, t, dt, p, ptr) {
    const e = t - S.ps, far = p.radius + 70;
    lgTarget(S, t, ptr);
    if (S.phase === 0) {
      const k = 1 - Math.exp(-dt / LG.lag);
      S.lx += (TG.x - S.lx) * k; S.ly += (TG.y - S.ly) * k;
      if (t - S.setStart > LG.setTime) { S.phase = 1; S.ps = t; S.fx = S.lx; S.fy = S.ly; }
    } else if (S.phase === 1) {
      S.lx = EX.lerp(S.fx, -far, LG_MOVE(Math.min(1, e / LG.leave)));
      if (e >= LG.leave) { S.phase = 2; S.ps = t; }
    } else if (S.phase === 2) {
      if (e >= LG.dark) { lgLoad(S, (S.set + 1) % LG_SETS.length, t); S.phase = 3; S.ps = t; }
    } else {
      const u = LG_MOVE(Math.min(1, e / LG.leave));
      S.lx = EX.lerp(W + far, TG.x, u); S.ly = EX.lerp(H / 2, TG.y, u);
      if (e >= LG.leave) S.phase = 0;
    }
  }

  function lgSpray(S, t, dt, p) {
    const sp = p.spray / 1000;
    for (let i = 0; i < 3; i++) {
      const o = S.base[i], A = S.slots[2 * i], B = S.slots[2 * i + 1];
      const lit = S.phase === 0 && Math.hypot(S.lx - A.x, S.ly - A.y) < p.radius * 0.62;
      o.lit = lit ? o.lit + dt : 0;
      if (o.lit >= LG.lit && t - o.last >= LG.stagger) {
        if (o.next === 0) { A.start = t; o.next = 1; o.last = t; o.lit = 0; }
        else if (o.next === 1) { B.start = t; o.next = 2; o.last = t; o.lit = 0; }
        else if (o.next === 2 && t - B.start >= sp) o.next = 3;
      }
      if (o.next === 3 && o.line < 1) o.line = Math.min(1, o.line + dt * LG.pen * (1 + 0.15 * Math.sin(t * 5.1 + i * 2)) / S.lens[S.set][i]);
      S.uni.uProg[i] = o.line;
    }
  }

  function lgClick(S, t, ptr) {
    if (S.phase !== 0) return;
    const s = S.slots[6 + S.clicks % 6], r = S.rng;
    s.type = Math.floor(r() * 5); s.x = ptr.x; s.y = ptr.y; s.rot = r() * 3.14; s.seed = r() * 9; s.ink = (S.clicks + 1) % 2; s.start = t;
    s.a = s.type === 1 ? 44 + r() * 40 : s.type === 4 ? 50 + r() * 20 : 28 + r() * 30;
    s.b = s.type === 1 ? 7 + r() * 9 : s.type === 2 ? 7 + r() * 6 : s.a * 0.55;
    s.fall = s.type === 4 ? 30 : 10 + r() * 14;
    S.clicks++;
  }

  function lgFill(S, t, p) {
    const sp = p.spray / 1000, d = Math.floor(t * 24 / p.hold), u = S.uni, mover = LG_SETS[S.set].mover, pose = LG_POSE[Math.floor(d / 3) % 4] - 1;
    const h = n => { const x = Math.sin(n * 127.1 + 3.3) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < LG.slots; i++) {
      const s = S.slots[i], o = i * 4, k = i === mover ? pose : 0;
      S.s0[o] = s.x + k * 6; S.s0[o + 1] = s.y - k * 3; S.s0[o + 2] = s.a; S.s0[o + 3] = s.b;
      S.s1[o] = s.type; S.s1[o + 1] = s.rot + k * 0.16; S.s1[o + 2] = s.ink; S.s1[o + 3] = s.start < 0 ? 0 : Math.max(0.001, LG_SPRAY(Math.min(1, (t - s.start) / sp)));
      S.s2[o] = s.fall; S.s2[o + 1] = s.seed; S.s2[o + 2] = 0.9;
    }
    const ra = Math.min(p.reg, 1 + (p.reg - 1) * h(d)), rb = Math.min(p.reg, 1 + (p.reg - 1) * h(d + 0.5)), aa = TAU * h(d + 0.25), ab = TAU * h(d + 0.75);
    u.uRegA[0] = ra * Math.cos(aa); u.uRegA[1] = ra * Math.sin(aa); u.uRegB[0] = rb * Math.cos(ab); u.uRegB[1] = rb * Math.sin(ab);
    const q = Math.floor(t * 3);
    if (q !== S.bq) { S.bq = q; if (S.rng() < 0.55) u.uBright = 1 + 0.06 * (Math.floor(S.rng() * 3) - 1); }
    u.uLamp[0] = S.lx; u.uLamp[1] = S.ly; u.uRad = p.radius; u.uDark = p.dark / 100; u.uSeed = (d % 997) * 1.37; u.uOn = S.phase === 2 ? 0 : 1;
  }

  function lgNoGL(stage) {
    const g = ctx2d(stage);
    g.fillStyle = '#1b1917'; g.fillRect(0, 0, W, H); g.fillStyle = LG.wall; g.font = '600 16px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.fillText('This card needs WebGL2.', W / 2, H / 2);
    return () => {};
  }

  EX.add({
    cat: 'style', id: 'style-new-lamp-grain', title: 'Lamp Grain: sprayed shapes on a rough wall, shown by a moving lamp', aka: 'invented here: Paleolithic cave painting x Risograph and zine print look', tool: 'WebGL2 fragment shader (speck-density inks, multiply overprint, stroke-order texture for the charcoal line)', runs: 'GPU',
    notice: 'Lamp Grain is a style invented for this project: pigment passes a stencil onto a rough wall, two inks at a time, and a moving lamp decides what you can see. It takes the sprayed pigment, the negative stencil, the relief of the wall and the lamp from Paleolithic cave painting, but none of its figures or signs, and the spot inks, the overprint that makes a third color, the grain and the loose register from the risograph print look. All tone is speck density, the grain boils on threes with a new register offset on each drawing, a shape sprays on from its center once the lamp has stayed on it, and the charcoal line comes last; the pointer is the lamp, and a click sprays a new stencil shape in the next ink.',
    use: 'textured title backgrounds, music and zine visuals, reveal interactions, moody loops where light is the editor',
    params: [
      { key: 'radius', label: 'Lamp radius', min: 80, max: 240, step: 5, value: 150, unit: ' px' },
      { key: 'hold', label: 'Frames per drawing', min: 1, max: 6, step: 1, value: 3 },
      { key: 'reg', label: 'Register offset', min: 0, max: 6, step: 0.5, value: 3, unit: ' px' },
      { key: 'spray', label: 'Spray-on time', min: 400, max: 2400, step: 50, value: 1100, unit: ' ms' },
      { key: 'dark', label: 'Visibility in the dark', min: 0, max: 40, step: 1, value: 12, unit: '%' },
    ],
    prompt: 'STYLE RECIPE, Lamp Grain (an invented style: Paleolithic cave painting technique x risograph print look). Palette: wall #E4D9C3, red ochre #A0402A, yellow ochre #C99A3B, charcoal #3A3836, blue #0075BF, fluorescent pink #FF48B0; two inks in each composition plus the charcoal line, never more than four. Ground: a rough wall in the dark with a low relief that bends the placement of the shapes; no frame, no ground line. Shapes: large spot shapes made by spray through or around a stencil: discs, bars, arcs, torn blobs, and negative shapes where the stencil leaves bare wall inside a sprayed cloud. No animal figures, no hand stencils, no copies of cave signs, no lettering. Texture: all tone is grain; each ink is a field of specks 1 to 2 px wide, dense in the center and sparse at the edge over 10 to 24 px; layers multiply into a third color; specks of the wall take no ink; a few charcoal contour strokes have a dry, broken edge. Motion rules: animate at 24 frames per second and hold each drawing for {hold} frames; on each drawing the grain gets a new seed and each ink layer a new register offset of 1 to {reg}. Spray-on: speck density rises from 0 to full in {spray} with cubic-bezier(0.25, 0.1, 0.25, 1), center first and edge last; layers stagger by 400 ms, light ink before dark ink; the charcoal line comes last at 220 px per second with speed changes of 15 percent. Light: a pool of warm light with a radius of {radius} moves between stops with cubic-bezier(0.45, 0, 0.55, 1), one loop in 14 s, and its brightness changes in steps of 6 percent, at most 3 in one second; outside the pool everything falls to {dark} visibility, and the edge of the pool is grain, not a gradient. A shape that moves is shown by 3 offset poses swapped every 375 ms, never by a tween. Transition every 28 s: the lamp leaves, the wall stays dark for 500 ms, and the lamp comes back on a new set of layers. Pointer: the lamp follows it with a lag of 180 ms, and a shape that stays lit for 600 ms receives its next ink layer; a click sprays a new stencil shape at the pointer in the next ink. Forbidden: smooth morphs, vector edges, opacity tints in place of speck density, perspective camera moves, cast shadows, strong or fast flicker.',
    setup(stage, L) {
      const G = EX.G, gl = G.gl;
      if (!gl) return lgNoGL(stage);
      const g = ctx2d(stage), prog = G.prog(LG_FS), ptr = { x: 0, y: 0, on: false };
      lgCache = lgCache || lgLines(gl);
      const S = lgState(lgCache);
      let now = 0;
      lgLoad(S, 0, 0);
      track(stage, ptr, () => lgClick(S, now, ptr));
      return (t, dt) => {
        now = t; lgLamp(S, t, dt, L.p, ptr); lgSpray(S, t, dt, L.p); lgFill(S, t, L.p);
        gl.useProgram(prog.p); gl.uniform4fv(prog.u.uS0, S.s0); gl.uniform4fv(prog.u.uS1, S.s1); gl.uniform4fv(prog.u.uS2, S.s2);
        G.draw(prog, null, S.uni, W, H); G.copy(g, W, H);
      };
    },
  });
})();
