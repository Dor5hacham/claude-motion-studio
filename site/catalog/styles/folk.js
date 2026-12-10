/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Art style cards on folk and craft traditions: strip weaving after kente, Ndebele house painting and papel picado.
(function () {
  const W = 640, H = 360, TAU = Math.PI * 2;
  const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctx2d = c => /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const toStage = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * stage.width / r.width, (e.clientY - r.top) * stage.height / r.height]; };
  const rgb = hex => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const lin = (t, a, d) => EX.clamp01((t - a) / d);

  function grain(hex, amp, seed, scale) {
    const c = canvas2d(W, H), g = ctx2d(c), im = g.createImageData(W, H), d = im.data, r = EX.rng(seed), b = rgb(hex);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = 1 + amp * (EX.noise(x / scale, y / scale, seed) - 0.5) * 2 + amp * (EX.noise(x / 7, y / 7, seed + 9) - 0.5) + (r() - 0.5) * amp, i = (y * W + x) * 4;
      d[i] = b[0] * v; d[i + 1] = b[1] * v; d[i + 2] = b[2] * v; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }

  function speckle(n, seed, dark, light) {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(seed);
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? dark : light; g.fillRect(r() * W, r() * H, 1 + r() * 1.6, 1 + r() * 1.2); }
    return c;
  }

  const KT = {
    sw: 44, h: 336, top: 12, rows: 84, stagger: 4,
    pal: ['#E8B923', '#C8102E', '#1E7B3A', '#1F3A93', '#111111', '#F5F0E1', '#6B1E23'].map(rgb),
    sets: [[0, 1, 2, 4, 4, 0, 1, 2, 0, 4], [3, 0, 1, 4, 6, 0, 5, 4, 0, 2], [6, 0, 2, 4, 4, 0, 5, 0, 6, 4], [2, 0, 1, 4, 4, 0, 1, 1, 0, 4]],
    warps: [[[3, 2], [1, 4], [0, 4], [2, 2], [0, 6], [1, 2], [0, 2]], [[3, 2], [0, 4], [1, 2], [2, 2], [1, 2], [0, 6], [2, 4]], [[3, 2], [2, 2], [0, 2], [1, 6], [0, 4], [2, 2], [1, 4]]],
  };

  function kenteMotif(kind, cx, cy) {
    if (cy === 0 || cy === 13) return 2;
    if (cy === 1 || cy === 12) return 0;
    const ax = Math.abs(cx - 5), ay = Math.floor(Math.abs(cy - 6.5)), d = ax + ay;
    if (kind === 0) return d % 3 === 0 ? 1 : d % 3 === 1 ? 0 : 2;
    if (kind === 1) return (cy + ax) % 4 < 2 ? 1 : (cy + ax) % 4 === 2 ? 2 : 0;
    if (kind === 2) return (((ax + 1) >> 1) + (cy >> 1)) % 2 ? 1 : 0;
    if (kind === 3) return Math.abs(ax - ay) < 1 ? 1 : d % 2 ? 0 : 2;
    if (kind === 4) { const m = Math.max(ax, ay); return m % 2 ? 0 : m % 4 === 0 ? 1 : 2; }
    return cy === 6 || cy === 7 ? 2 : ax % 2 ? 0 : 1;
  }

  function kentePixel(st, x, y, set, kA, kB) {
    const s = Math.floor(x / KT.sw), u = x - s * KT.sw, row = (y >> 2) + (s % 2) * 14, ph = row % 28, which = Math.floor(row / 28) % 2;
    const wc = st.warp[u < 22 ? u : 43 - u], i = (y * st.n * KT.sw + x) * 4, d = st.img.data, b = st.bare.data;
    let ci = wc, sh = (u % 2 ? 0.8 : 1.07) * (((u >> 1) + (y >> 1)) % 2 ? 0.93 : 1) * st.yarn[256 + (((x >> 1) * 7) & 255)];
    if (ph < 14) { ci = set[4 + which * 3 + kenteMotif(which ? kB : kA, u >> 2, ph)]; sh = (y % 2 ? 0.82 : 1.06) * (u % 4 === 3 ? 0.9 : 1) * st.yarn[((y >> 1) * 3 + s * 29) & 255]; }
    if (u === 0 || u === 43) sh *= 0.5;
    const c = KT.pal[ci], w = KT.pal[wc], lift = (sh - 0.9) * 30;
    d[i] = c[0] * sh + lift; d[i + 1] = c[1] * sh + lift; d[i + 2] = c[2] * sh + lift; d[i + 3] = 255;
    b[i] = w[0] * 0.75 + 14; b[i + 1] = w[1] * 0.75 + 14; b[i + 2] = w[2] * 0.75 + 14; b[i + 3] = u % 2 ? 0 : 255;
  }

  function kenteCloth(st, cycle) {
    const r = EX.rng(311 + cycle * 17), set = KT.sets[cycle % KT.sets.length], spec = KT.warps[cycle % KT.warps.length], w = st.n * KT.sw;
    const kA = Math.floor(r() * 6), kB = (kA + 1 + Math.floor(r() * 5)) % 6;
    let q = 0;
    for (let i = 0; i < spec.length; i++) for (let k = 0; k < spec[i][1]; k++) st.warp[q++] = set[spec[i][0]];
    for (let i = 0; i < 512; i++) st.yarn[i] = 0.92 + r() * 0.14;
    for (let y = 0; y < KT.h; y++) for (let x = 0; x < w; x++) kentePixel(st, x, y, set, kA, kB);
    st.cg.putImageData(st.img, 0, 0); st.bg.putImageData(st.bare, 0, 0);
  }

  function kenteBack() {
    const c = grain('#1b130d', 0.16, 11, 34), g = ctx2d(c);
    for (let k = 0; k < 2; k++) {
      const y = k * 348;
      g.fillStyle = '#4a2f1a'; g.fillRect(0, y, W, 12); g.fillStyle = '#2a1a0e'; g.fillRect(0, y + (k ? 0 : 11), W, 1);
      g.fillStyle = 'rgba(255,220,170,.12)'; g.fillRect(0, y + 3, W, 1); g.fillRect(0, y + 7, W, 1);
    }
    return c;
  }

  function kenteStrip(g, st, i, x, p) {
    const rows = Math.max(0, Math.min(KT.rows, Math.floor((st.tc - st.tA) * p.beat - i * KT.stagger))), hp = rows * 4, sx = i * KT.sw;
    const y = KT.top + Math.round(lin(st.tc, st.tD + i * 0.08, 0.6) * 90) * 4;
    if (hp > 0) g.drawImage(st.cloth, sx, 0, KT.sw, hp, x, y, KT.sw, hp);
    if (hp < KT.h && st.tc >= i * 0.05) g.drawImage(st.bareCv, sx, hp, KT.sw, KT.h - hp, x, y + hp, KT.sw, KT.h - hp);
    if (rows > 0 && rows < KT.rows) { g.fillStyle = '#F5F0E1'; g.fillRect(x, y + hp, KT.sw, 1); g.fillRect(rows % 2 ? x + 27 : x + 3, y + hp + 2, 14, 3); }
  }

  function kenteFrame(g, st, t, p) {
    const n = st.n, tB = st.tA + (KT.rows + (n - 1) * KT.stagger) / p.beat + 0.3, tD = tB + (n - 1) * 0.1 + 0.5 + p.hold, end = tD + (n - 1) * 0.08 + 0.9;
    let tc = t - st.start + st.skip;
    if (tc >= end || tc < 0) { st.cycle++; st.start = t; st.skip = 0; tc = 0; kenteCloth(st, st.cycle); }
    st.tc = tc; st.tD = tD;
    let total = n * KT.sw;
    for (let j = 0; j < n - 1; j++) {
      const near = st.ptr.inside ? Math.max(0, 1 - Math.abs(st.x0 + (j + 1) * KT.sw - st.ptr.x) / 80) : 0;
      st.gaps[j] = Math.round(p.gap * (1 - lin(tc, tB + j * 0.1, 0.3)) + 6 * near); total += st.gaps[j];
    }
    g.drawImage(st.back, 0, 0);
    let x = Math.round((W - total) / 2);
    for (let i = 0; i < n; i++) { kenteStrip(g, st, i, x, p); x += KT.sw + (i < n - 1 ? st.gaps[i] : 0); }
    g.drawImage(st.back, 0, 348, W, 12, 0, 348, W, 12);
  }

  EX.add({
    cat: 'style', id: 'style-folk-kente', title: 'Strip weaving after kente: narrow strips sewn into one cloth',
    aka: 'inspired by Asante and Ewe kente, Ghana, 1600s to present; narrow-strip weaving, weft-float blocks',
    tool: 'Canvas 2D (weave texture baked per pixel into ImageData, strip blits on a beat clock)', runs: 'CPU',
    notice: 'Kente is a prestige cloth from the Asante and Ewe weaving towns of Ghana: weavers make narrow strips on treadle looms, with warp stripes that alternate with blocks of weft pattern, and sew the strips edge to edge. Here each strip grows down its warp one shuttle pass per beat, and every second strip runs half a period behind, so the checkerboard shows only when the strips slide together. The patterns are new and built on the weave grid: a study of the technique, not a named cloth. Move the pointer to open the seams; click to start the next cloth.',
    use: 'title cards and wipes built from strips, pattern reveals on a beat, loaders that weave, textile-inspired backgrounds that credit their source',
    params: [
      { key: 'beat', label: 'Shuttle beat', min: 6, max: 30, step: 1, value: 14, unit: ' per s' },
      { key: 'strips', label: 'Strips', min: 6, max: 12, step: 1, value: 12, restart: true },
      { key: 'gap', label: 'Loom gap', min: 2, max: 9, step: 1, value: 7, unit: ' px' },
      { key: 'hold', label: 'Hold', min: 2, max: 12, step: 1, value: 4, unit: ' s' },
    ],
    prompt: 'Style recipe, strip weaving inspired by kente (Asante and Ewe, Ghana). Palette of dyed yarn: gold #E8B923, red #C8102E, green #1E7B3A, blue #1F3A93, black #111111, white #F5F0E1, maroon #6B1E23. Shapes: {strips} narrow vertical strips, each a sequence of warp-striped sections and weft blocks with small stepped motifs on a 4 px weave grid (diamonds, chevrons, checks, nested squares); no curves, no gradients, and no motif crosses a seam. Texture: visible threads, vertical in the warp sections and horizontal in the weft blocks, with a dark selvedge line at every seam. Composition: all strips share one symmetric warp pattern and the block sequence A-B-A-B, and every second strip is shifted by half a period, so the blocks make a checkerboard across the cloth. Motion: each strip grows along the warp one weft row per shuttle pass, at {beat}, in hard steps, with a shuttle that jumps from side to side; strips start 4 passes apart and hang {gap} apart on the loom, then slide together linearly, seam by seam, and the cloth holds for {hold}. The wipe to the next cloth is strip by strip. No overshoot, no rotation, no blur. Do not copy a named cloth, and call the result inspired by kente.',
    setup(stage, L) {
      const g = ctx2d(stage), n = Math.round(L.p.strips), w = n * KT.sw, cloth = canvas2d(w, KT.h), bareCv = canvas2d(w, KT.h), cg = ctx2d(cloth), bg = ctx2d(bareCv);
      const st = { n, cycle: 0, start: 0, skip: 0, tc: 0, tA: 0.8, tD: 1e9, x0: (W - w) / 2, ptr: { x: 0, inside: false }, gaps: new Float32Array(16), warp: new Uint8Array(22), yarn: new Float32Array(512), back: kenteBack(), cloth, bareCv, cg, bg, img: cg.createImageData(w, KT.h), bare: bg.createImageData(w, KT.h) };
      kenteCloth(st, 0);
      stage.onpointermove = e => { st.ptr.x = toStage(stage, e)[0]; st.ptr.inside = true; };
      stage.onpointerleave = () => { st.ptr.inside = false; };
      stage.onpointerdown = () => { if (st.tc < st.tD) st.skip += st.tD - st.tc; };
      return t => kenteFrame(g, st, t, L.p);
    },
  });

  const ND = { pal: ['#4FA3D9', '#F2B705', '#2E8B57', '#A63A24', '#6E2B1E'], ink: '#141414' };
  const ndRect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const ndMid = (y, w, h) => [[320, y], [320 + w / 2, y], [320 + w / 2, y + h], [320 - w / 2, y + h], [320 - w / 2, y]];
  const ndTri = (cx, y, w, h, up) => up ? [[cx, y], [cx + w / 2, y + h], [cx - w / 2, y + h]] : [[cx, y + h], [cx - w / 2, y], [cx + w / 2, y]];
  const ndDia = (cx, cy, w, h) => [[cx, cy - h / 2], [cx + w / 2, cy], [cx, cy + h / 2], [cx - w / 2, cy]];
  const ndVee = (cx, y, w, h, th, up) => [[cx - w / 2, 0], [cx, h - th], [cx + w / 2, 0], [cx + w / 2, th], [cx, h], [cx - w / 2, th]].map(q => [q[0], up ? y + h - q[1] : y + q[1]]);

  function ndShape(raw, col, r, wob) {
    const out = []; let cx = 0;
    for (let i = 0; i < raw.length; i++) {
      const a = raw[i], b = raw[(i + 1) % raw.length], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), n = Math.max(1, Math.round(len / 16));
      cx += a[0] / raw.length;
      for (let k = 0; k < n; k++) { const f = k / n, o = (r() - 0.5) * (k ? 2 : 0.8) * wob; out.push(a[0] + dx * f - dy / len * o, a[1] + dy * f + dx / len * o); }
    }
    out.push(out[0], out[1]);
    const pts = new Float32Array(out), cum = new Float32Array(pts.length / 2);
    for (let i = 1; i < cum.length; i++) cum[i] = cum[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
    return { pts, cum, len: cum[cum.length - 1], cx, col, slot: -1, twin: -1, lined: false, filled: false };
  }

  function ndMirror(s) {
    const pts = new Float32Array(s.pts);
    for (let i = 0; i < pts.length; i += 2) pts[i] = W - pts[i];
    return { ...s, pts, cx: W - s.cx };
  }

  function ndBorders(add, r) {
    const kind = Math.floor(r() * 3), c0 = Math.floor(r() * 4);
    add(ndMid(304, 608, 38), 4);
    for (let k = 0; k <= 6; k++) {
      const cx = 320 - k * 46, c = (c0 + k) % 4;
      add(kind === 0 ? (k ? ndRect(cx - 19, 18, 38, 30) : ndMid(18, 38, 30)) : kind === 1 ? ndTri(cx, 18, 40, 30, k % 2 === 0) : ndDia(cx, 33, 38, 30), c);
      add(ndTri(cx, 274, 44, 30, true), k % 2 ? 3 : 1);
      add(ndDia(cx, 323, 24, 22), k % 2 ? 1 : 0);
    }
  }

  function ndCenter(add, r) {
    const ws = [188, 140, 92, 44], top = 96, th = 44, raw = [[320, top]], c = Math.floor(r() * 3);
    for (let k = 3; k >= 0; k--) raw.push([320 + ws[k] / 2, top + (3 - k) * th], [320 + ws[k] / 2, top + (4 - k) * th]);
    for (let k = 0; k <= 3; k++) raw.push([320 - ws[k] / 2, top + (4 - k) * th], [320 - ws[k] / 2, top + (3 - k) * th]);
    add(raw, c);
    add(ndTri(320, 58, 64, 32, true), 3);
    add(ndMid(241, 160, 18), (c + 1) % 3);
    add(ndMid(197, 112, 18), (c + 2) % 3);
    add(ndDia(320, 162, 44, 32), 3);
    add(ndTri(320, 105, 26, 26, r() < 0.5), 1);
  }

  function ndSides(add, r) {
    const kind = Math.floor(r() * 3), up = r() < 0.5, c = Math.floor(r() * 4);
    add(ndRect(86, 66, 124, 200), -1);
    for (let k = 0; k < 3; k++) {
      const y = 78 + k * 62;
      if (kind === 0) add(ndVee(148, y, 100, 52, 22, up), (c + k) % 4);
      else if (kind === 1) { add(ndRect(100, y, 96, 52), (c + k) % 4); add(ndDia(148, y + 26, 60, 36), (c + k + 2) % 4); }
      else { add(ndTri(148, y, 96, 24, false), (c + k) % 4); add(ndTri(148, y + 28, 96, 24, true), (c + k + 1) % 4); }
    }
    for (let k = 0; k < 4; k++) {
      const y = 66 + k * 51;
      add(k % 2 ? ndTri(48, y, 44, 47, up) : ndRect(26, y, 44, 47), (c + k + 1) % 4);
    }
  }

  function ndBuild(st, wob) {
    const r = EX.rng(71 + st.cycle * 13), list = [];
    const add = (raw, col) => {
      const s = ndShape(raw, col, r, wob); list.push(s);
      if (Math.abs(s.cx - 320) > 1) { const m = ndMirror(s); s.twin = list.length; m.twin = list.length - 1; list.push(m); }
    };
    ndBorders(add, r); ndCenter(add, r); ndSides(add, r);
    const idx = list.map((_, i) => i).sort((a, b) => Math.abs(list[a].cx - 320) - Math.abs(list[b].cx - 320) || a - b);
    let slot = -1; st.maxLen = 0;
    for (let k = 0; k < idx.length; k++) {
      const s = list[idx[k]];
      s.slot = s.twin >= 0 && list[s.twin].slot >= 0 ? list[s.twin].slot : ++slot;
      st.maxLen = Math.max(st.maxLen, s.len);
    }
    st.list = list; st.slots = slot + 1; st.hover = -1;
    st.fg.clearRect(0, 0, W, H); st.lg.clearRect(0, 0, W, H);
  }

  function ndStroke(g, s, u, lw) {
    const n = s.cum.length, half = Math.min(u, s.len) / 2, p = s.pts, c = s.cum;
    g.strokeStyle = ND.ink; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(p[0], p[1]);
    let i = 1;
    for (; i < n && c[i] <= half; i++) g.lineTo(p[i * 2], p[i * 2 + 1]);
    if (i < n) { const f = (half - c[i - 1]) / (c[i] - c[i - 1]); g.lineTo(EX.lerp(p[i * 2 - 2], p[i * 2], f), EX.lerp(p[i * 2 - 1], p[i * 2 + 1], f)); }
    g.moveTo(p[0], p[1]);
    let j = n - 2;
    for (; j >= 0 && s.len - c[j] <= half; j--) g.lineTo(p[j * 2], p[j * 2 + 1]);
    if (j >= 0) { const f = (half - (s.len - c[j + 1])) / (c[j + 1] - c[j]); g.lineTo(EX.lerp(p[j * 2 + 2], p[j * 2], f), EX.lerp(p[j * 2 + 3], p[j * 2 + 1], f)); }
    g.stroke();
  }

  function ndFills(st) {
    const g = st.fg; g.clearRect(0, 0, W, H);
    for (let i = 0; i < st.list.length; i++) {
      const s = st.list[i], p = s.pts;
      if (!s.filled) continue;
      g.fillStyle = ND.pal[s.col]; g.beginPath(); g.moveTo(p[0], p[1]);
      for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]);
      g.fill();
    }
  }

  function ndHit(st, x, y) {
    for (let i = st.list.length - 1; i >= 0; i--) {
      const s = st.list[i], p = s.pts; let inside = false;
      if (s.col < 0) continue;
      for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) if ((p[a + 1] > y) !== (p[b + 1] > y) && x < (p[b] - p[a]) * (y - p[a + 1]) / (p[b + 1] - p[a + 1]) + p[a]) inside = !inside;
      if (inside) return i;
    }
    return -1;
  }

  function ndWash(g, st, u) {
    if (u <= 0) return;
    g.fillStyle = '#FFFFFF';
    for (let k = 0; k < 58; k++) {
      const ex = Math.min(W, u * (W + 140) - st.rag[k]);
      if (ex <= 0) continue;
      g.drawImage(st.wall, 0, k * 6, ex, 6, 0, k * 6, ex, 6);
      if (ex < W) g.fillRect(ex - 1, k * 6, 5, 6);
    }
  }

  function ndFrame(g, st, t, p) {
    const stag = 67 / p.speed, tF = st.slots * stag + st.maxLen / (2 * p.speed) + 0.4, tW = tF + st.slots * 0.085 + 0.3 + p.hold, end = tW + 1.8;
    let tc = t - st.start + st.skip, dirty = false;
    if (tc >= end || tc < 0) { st.cycle++; st.start = t; st.skip = 0; tc = 0; ndBuild(st, p.wobble); }
    st.tc = tc; st.tW = tW;
    for (let i = 0; i < st.list.length; i++) {
      const s = st.list[i];
      if (!s.lined && (tc - s.slot * stag) * 2 * p.speed >= s.len) { s.lined = true; ndStroke(st.lg, s, s.len, p.line); }
      if (!s.filled && s.col >= 0 && tc >= tF + s.slot * 0.085) { s.filled = true; dirty = true; }
    }
    if (dirty) ndFills(st);
    g.drawImage(st.wall, 0, 0); g.drawImage(st.fillCv, 0, 0); g.drawImage(st.lineCv, 0, 0);
    for (let i = 0; i < st.list.length; i++) {
      const s = st.list[i], u = (tc - s.slot * stag) * 2 * p.speed;
      if (!s.lined && u > 0) ndStroke(g, s, u, p.line);
    }
    ndWash(g, st, (tc - tW) / 1.5);
    g.drawImage(st.grain, 0, 0);
  }

  function ndWall() {
    const c = grain('#F4F1E8', 0.04, 3, 70), g = ctx2d(c);
    g.fillStyle = '#4a2c1c'; g.fillRect(0, 348, W, 12); g.fillStyle = '#35200f'; g.fillRect(0, 348, W, 1);
    return c;
  }

  EX.add({
    cat: 'style', id: 'style-folk-ndebele', title: 'Ndebele house painting: a wall outlined in black, then filled',
    aka: 'Ndzundza Ndebele wall painting, South Africa (Mpumalanga), bright polychrome style from the 1940s to present',
    tool: 'Canvas 2D (wobbled polygon outlines drawn by path length, baked line and fill layers, plaster grain overlay)', runs: 'CPU',
    notice: 'Ndebele women in South Africa paint the outer walls of their homes with large symmetric designs: a black outline on whitewash first, then flat color in every shape. The card follows that order. The outline runs from the center axis outward at a steady hand speed with a small wobble, both mirror halves at once; each shape then fills in one step, and a whitewash pass clears the wall for a new original design, like the repaint after the summer rains. Move the pointer over a shape to repaint it; click to whitewash now.',
    use: 'layouts and logos that draw first and fill second, mural-style title cards, symmetric pattern reveals, a wipe that resets a scene',
    params: [
      { key: 'speed', label: 'Hand speed', min: 150, max: 900, step: 10, value: 420, unit: ' px/s' },
      { key: 'wobble', label: 'Hand wobble', min: 0, max: 2.5, step: 0.1, value: 0.9, unit: ' px', restart: true },
      { key: 'line', label: 'Outline width', min: 2, max: 7, step: 0.5, value: 4, unit: ' px', restart: true },
      { key: 'hold', label: 'Hold', min: 2, max: 12, step: 1, value: 4, unit: ' s' },
    ],
    prompt: 'Style recipe, Ndebele house painting (Ndzundza Ndebele women, South Africa). Palette: limestone whitewash #F4F1E8 ground, soot black #141414 outline, sky blue #4FA3D9, yellow-gold #F2B705, green #2E8B57, red clay #A63A24, dark earth #6E2B1E. Shapes: stepped pyramids, chevrons, triangles, diamonds and rectangles in flat color, each inside a black outline {line} wide; no gradients, no shadows, no perspective, and no fill crosses an outline. Texture: matte paint on rough plaster, hand-drawn straight lines with a wobble of {wobble}. Composition: one mirror axis in the center, a stepped center form, framed side panels that repeat one module with small variations, a frieze on top and a dark plinth band below. Motion: first draw every outline at a steady {speed}, from the center axis outward, the two mirror halves at the same time; then fill the shapes one per beat with a hard pop of flat color; hold {hold}; then a whitewash wipe with a ragged brush edge clears the wall and a new design starts. Make an original design: do not copy the work of a named painter.',
    setup(stage, L) {
      const g = ctx2d(stage), r = EX.rng(5), fillCv = canvas2d(W, H), lineCv = canvas2d(W, H);
      const st = { cycle: 0, start: 0, skip: 0, tc: 0, tW: 1e9, list: [], slots: 0, maxLen: 0, hover: -1, wall: ndWall(), grain: speckle(5200, 8, 'rgba(50,30,12,.08)', 'rgba(255,255,255,.10)'), fillCv, lineCv, fg: ctx2d(fillCv), lg: ctx2d(lineCv), rag: new Float32Array(60) };
      for (let k = 0; k < 60; k++) st.rag[k] = 62 + 46 * Math.sin(k * 0.5) + r() * 14;
      ndBuild(st, L.p.wobble);
      stage.onpointermove = e => {
        const q = toStage(stage, e), i = st.tc < st.tW ? ndHit(st, q[0], q[1]) : -1;
        if (i === st.hover) return;
        st.hover = i;
        if (i < 0 || !st.list[i].filled) return;
        const s = st.list[i]; s.col = (s.col + 1) % ND.pal.length;
        if (s.twin >= 0) st.list[s.twin].col = s.col;
        ndFills(st);
      };
      stage.onpointerdown = () => { if (st.tc < st.tW) st.skip += st.tW - st.tc; };
      return t => ndFrame(g, st, t, L.p);
    },
  });

  const PP = { w: 104, h: 132, cx: 52, cy: 62, max: 16, sets: [['#7B2D8E', '#F47B20', '#FFC20E', '#D62828', '#1B8F4D'], ['#D62828', '#FFFFFF', '#1B8F4D'], ['#F47B20', '#FFC20E', '#7B2D8E', '#FFFFFF']] };

  function ppNgon(cx, cy, rx, ry, n, dir) {
    const a = new Float32Array(n * 2), c = Math.cos(dir), s = Math.sin(dir);
    for (let i = 0; i < n; i++) { const q = i / n * TAU, x = rx * Math.cos(q), y = ry * Math.sin(q); a[i * 2] = cx + x * c - y * s; a[i * 2 + 1] = cy + x * s + y * c; }
    return a;
  }

  function ppInside(kind, x, y) {
    const dx = x - PP.cx, dy = y - PP.cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    if (kind === 0) { const f = Math.abs((a / TAU * 12 % 1 + 1) % 1 - 0.5) * 2; return r < 19 + 17 * (1 - f); }
    if (kind === 1) return r < 10 + 26 * Math.pow(Math.abs(Math.cos(a * 4)), 0.7);
    if (kind === 2) { const X = dx / 29, Y = -(dy - 5) / 29, q = X * X + Y * Y - 1; return q * q * q - X * X * Y * Y * Y < 0; }
    return Math.max(Math.abs(dx), Math.abs(dy)) < 25 || Math.abs(dx) + Math.abs(dy) < 35.5;
  }

  function ppDetails(kind, out) {
    const cx = PP.cx, cy = PP.cy;
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * TAU, b = k / 8 * TAU, h = (k + 0.5) / 12 * TAU;
      if (kind === 0) out.push(ppNgon(cx + 12.5 * Math.cos(a), cy + 12.5 * Math.sin(a), 4, 1.7, 4, a));
      if (kind === 1 && k < 8) out.push(ppNgon(cx + 22 * Math.cos(b), cy + 22 * Math.sin(b), 9, 2.6, 4, b));
      if (kind === 2) out.push(ppNgon(cx + 16 * Math.pow(Math.sin(h), 3), cy + 3 - (13 * Math.cos(h) - 5 * Math.cos(2 * h) - 2 * Math.cos(3 * h) - Math.cos(4 * h)), 2.2, 2.2, 6, 0));
      if (kind === 3 && k < 8) out.push(ppNgon(cx + 16 * Math.cos(b), cy + 16 * Math.sin(b), 2.6, 2.6, 6, 0));
    }
    out.push(ppNgon(cx, cy + (kind === 2 ? 4 : 0), 5, 5, kind === 3 ? 4 : 6, 0));
  }

  function ppEdge(kind, a) {
    const ox = PP.cx, oy = PP.cy + (kind === 2 ? 5 : 0); let lo = 2, hi = 50;
    for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (ppInside(kind, ox + m * Math.cos(a), oy + m * Math.sin(a))) lo = m; else hi = m; }
    return [ox + lo * Math.cos(a), oy + lo * Math.sin(a)];
  }

  function ppContour(kind, out) {
    const n = kind === 2 ? 40 : kind === 3 ? 32 : 48;
    for (let k = 0; k < n; k++) {
      const p = ppEdge(kind, k / n * TAU), q = ppEdge(kind, (k + 1) / n * TAU), dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len * 1.1, ny = dx / len * 1.1;
      const ax = p[0] + dx * 0.2, ay = p[1] + dy * 0.2, bx = p[0] + dx * 0.8, by = p[1] + dy * 0.8;
      out.push(new Float32Array([ax - nx, ay - ny, bx - nx, by - ny, bx + nx, by + ny, ax + nx, ay + ny]));
    }
  }

  function ppNear(kind, x, y) {
    for (let k = 0; k < 8; k++) if (ppInside(kind, x + 6 * Math.cos(k * TAU / 8), y + 6 * Math.sin(k * TAU / 8))) return true;
    return ppInside(kind, x, y);
  }

  function ppCuts(kind) {
    const out = [], lat = [];
    for (let k = 0; k <= 8; k++) out.push(new Float32Array([k * 13 - 6.5, 134, k * 13, 121, k * 13 + 6.5, 134]));
    ppContour(kind, out);
    for (let j = 0; j < 12; j++) for (let i = 0; i < 10; i++) {
      const x = 16 + i * 8, y = 18 + j * 8;
      if (ppNear(kind, x, y)) continue;
      lat.push({ d: Math.hypot(x - PP.cx, y - PP.cy), c: ppNgon(x, y, 3, 3, 4, 0) });
    }
    lat.sort((a, b) => a.d - b.d);
    for (let i = 0; i < lat.length; i++) out.push(lat[i].c);
    ppDetails(kind, out);
    for (let k = 0; k < 9; k++) { out.push(ppNgon(12 + k * 10, 9, 2.3, 2.3, 6, 0)); if (k < 8) out.push(ppNgon(k * 13 + 6.5, 118, 2, 2, 6, 0)); }
    return out;
  }

  function ppTint(c, color, st, paper) {
    const g = ctx2d(c);
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, PP.w, PP.h); g.fillStyle = color; g.fillRect(0, 0, PP.w, PP.h);
    if (paper) { g.drawImage(st.crinkle, 0, 0); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, 0, PP.w, 4); }
    g.globalCompositeOperation = 'destination-in'; g.drawImage(st.mask, 0, 0);
  }

  function ppSprites(st) {
    for (let i = 0; i < st.cols.length; i++) { ppTint(st.paper[i], st.cols[i], st, true); ppTint(st.shade[i], st.dark[i], st, false); }
  }

  function ppPunch(st, target) {
    const g = st.mg; g.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 80 && st.done < target; k++) {
      const p = st.cuts[st.done++];
      g.beginPath(); g.moveTo(p[0], p[1]);
      for (let q = 2; q < p.length; q += 2) g.lineTo(p[q], p[q + 1]);
      g.fill();
    }
    ppSprites(st);
  }

  function ppReset(st) {
    st.cuts = ppCuts(st.cycle % 4); st.done = 0; st.cols = PP.sets[st.cycle % PP.sets.length];
    st.dark = st.cols.map(c => { const q = rgb(c); return `rgb(${Math.round(q[0] * 0.25 + 4)},${Math.round(q[1] * 0.25 + 8)},${Math.round(q[2] * 0.25 + 22)})`; });
    st.mg.globalCompositeOperation = 'source-over'; st.mg.fillStyle = '#fff'; st.mg.fillRect(0, 0, PP.w, PP.h);
    ppSprites(st);
  }

  function ppLayout(st, n) {
    const sc = Math.min(1, (600 - (n - 1) * 12) / (n * PP.w)), step = PP.w * sc + 12, x0 = (W - (n * step - 12)) / 2 + PP.w * sc / 2;
    st.scale = sc; st.count = n * 2 - 1;
    for (let i = 0; i < st.count; i++) { const low = i >= n, k = low ? i - n : i; st.xs[i] = x0 + k * step + (low ? step / 2 : 0); st.yb[i] = low ? 184 : 14; st.dir[i] = low ? -1 : 1; }
  }

  function ppSwing(st, t, dt, wind) {
    const P = 5.2, g0 = Math.floor(t / P);
    for (let i = 0; i < st.count; i++) {
      const ti = t - (st.xs[i] / 140 + (st.dir[i] < 0 ? 0.8 : 0)) * 0.45;
      let a = 0.15 * Math.sin(1.1 * ti) + 0.09 * Math.sin(2.3 * ti + 1);
      for (let m = 0; m < 2; m++) { const tau = ti - (g0 - m) * P; if (tau > 0) a += (0.4 + 0.3 * Math.abs(Math.sin((g0 - m) * 12.9898))) * Math.exp(-0.6 * tau) * Math.sin(4.2 * tau); }
      const tg = t - st.gust.t - Math.abs(st.xs[i] - st.gust.x) / 500;
      if (tg > 0 && tg < 12) a += 0.75 * Math.exp(-0.6 * tg) * Math.sin(4.2 * tg);
      st.vel[i] += (-34 * st.ang[i] - 2.4 * st.vel[i]) * dt; st.ang[i] += st.vel[i] * dt;
      st.th[i] = Math.max(-1.2, Math.min(1.2, a * wind + st.ang[i]));
    }
  }

  function ppSheet(g, st, i, t, shadow) {
    const x = st.xs[i] + st.xo[i];
    if (x < -90 || x > W + 90) return;
    const u = (x - 320) / 320, y = st.yb[i] + 20 * (1 - u * u) + st.kick * 1.5, th = st.th[i], k = (i >= (st.count + 1) / 2 ? i + 2 : i) % st.cols.length, img = shadow ? st.shade[k] : st.paper[k];
    g.setTransform(st.scale, 0, 0, st.scale, x, y); g.rotate(Math.atan(-40 * u / 320));
    g.globalAlpha = shadow ? 0.34 : 1;
    let yy = shadow ? 9 : 0;
    for (let s = 0; s < 11; s++) {
      const v = (s + 0.5) / 11, a = th * (0.5 + v) + 0.12 * v * Math.sin(t * 6.5 - s * 0.8 + i * 1.7) * Math.min(1, Math.abs(th) * 4 + 0.25), hh = 12 * Math.cos(a);
      const xx = -PP.w / 2 + 9 * v * v * Math.sin(a * 1.3) + (shadow ? 11 + 34 * v * Math.sin(Math.abs(a)) : 0);
      g.drawImage(img, 0, s * 12, PP.w, 12, xx, yy, PP.w, hh + (shadow ? 0 : 0.5));
      yy += hh;
    }
    g.globalAlpha = 1;
  }

  function ppCords(g, st) {
    g.lineWidth = 1.6;
    for (let k = 0; k < 4; k++) {
      const y = (k % 2 ? 184 : 14) + st.kick * 1.5, sh = k < 2;
      g.strokeStyle = sh ? 'rgba(6,12,28,.34)' : '#e9dcc0';
      g.beginPath(); g.moveTo(-10 + (sh ? 11 : 0), y + (sh ? 9 : 0)); g.quadraticCurveTo(320 + (sh ? 11 : 0), y + 40 + (sh ? 9 : 0), 650 + (sh ? 11 : 0), y + (sh ? 9 : 0)); g.stroke();
    }
  }

  function ppFrame(g, st, t, dt, p) {
    const n = st.count, tP = 1 + n * 0.07, tO = tP + st.cuts.length / p.beat + p.hold, end = tO + 1 + n * 0.07;
    let tc = t - st.start + st.skip;
    if (tc >= end || tc < 0) { st.cycle++; st.start = t; st.skip = 0; tc = 0; ppReset(st); }
    const target = Math.max(0, Math.min(st.cuts.length, Math.floor((tc - tP) * p.beat)));
    if (st.done < target) { ppPunch(st, target); st.kick = 1; }
    st.kick *= Math.exp(-dt * 16); st.t = t;
    ppSwing(st, t, Math.min(dt, 0.05), p.wind);
    for (let i = 0; i < n; i++) st.xo[i] = st.dir[i] * ((1 - lin(tc, i * 0.07, 0.8)) * 720 - lin(tc, tO + i * 0.07, 0.8) * 760);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(st.wall, 0, 0);
    ppCords(g, st);
    for (let i = 0; i < n; i++) ppSheet(g, st, i, t, true);
    for (let i = 0; i < n; i++) ppSheet(g, st, i, t, false);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  function ppCrinkle() {
    const c = canvas2d(PP.w, PP.h), g = ctx2d(c), r = EX.rng(21);
    for (let i = 0; i < 90; i++) {
      const x = r() * PP.w, y = r() * PP.h, a = r() * TAU, l = 6 + r() * 26;
      g.strokeStyle = i % 2 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.06)'; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    return c;
  }

  function ppState(n) {
    const mask = canvas2d(PP.w, PP.h), mk = () => canvas2d(PP.w, PP.h);
    const st = { cycle: 0, start: 0, skip: 0, t: 0, kick: 0, done: 0, count: 0, scale: 1, cuts: [], cols: [], dark: [], mask, mg: ctx2d(mask), crinkle: ppCrinkle(), wall: grain('#1f4470', 0.09, 17, 46), paper: [mk(), mk(), mk(), mk(), mk()], shade: [mk(), mk(), mk(), mk(), mk()], gust: { t: -100, x: 0 }, ptr: { x: 0, on: false }, xs: new Float32Array(PP.max), yb: new Float32Array(PP.max), dir: new Float32Array(PP.max), xo: new Float32Array(PP.max), th: new Float32Array(PP.max), ang: new Float32Array(PP.max), vel: new Float32Array(PP.max) };
    ppLayout(st, n); ppReset(st);
    return st;
  }

  EX.add({
    cat: 'style', id: 'style-folk-papel', title: 'Papel picado: banners punched on a beat, swinging in the wind',
    aka: 'Mexican punched tissue paper banners, San Salvador Huixcolotla (Puebla), mid 1800s to present; papel de China',
    tool: 'Canvas 2D (one shared cut mask, tinted sheet sprites, sliced pendulum sheets with cast shadows)', runs: 'CPU',
    notice: 'Papel picado is a Mexican banner craft: the artisan punches a design through a stack of tissue sheets with small chisels and a mallet, and the identical sheets hang in a row on a cord. Here every mallet beat cuts one small hole in all sheets at once, and the image is the paper that remains, held together by thin bridges. The sheets swing from the top edge as damped pendulums with a phase offset, so each gust travels along the cord, and the colors change with every new stack. Move the pointer through the sheets to blow them; click for a gust.',
    use: 'festive headers and overlays, logos revealed by subtraction, wind-driven loops, a stack that fans out into a row',
    params: [
      { key: 'beat', label: 'Mallet beat', min: 4, max: 30, step: 1, value: 16, unit: ' per s' },
      { key: 'wind', label: 'Wind', min: 0, max: 2, step: 0.1, value: 1 },
      { key: 'sheets', label: 'Sheets per cord', min: 3, max: 7, step: 1, value: 5, restart: true },
      { key: 'hold', label: 'Hold', min: 3, max: 20, step: 1, value: 8, unit: ' s' },
    ],
    prompt: 'Style recipe, Mexican papel picado (punched tissue paper banners, Puebla). Palette of tissue dyes: purple #7B2D8E, orange #F47B20, marigold #FFC20E, red #D62828, green #1B8F4D, white #FFFFFF, on a flat painted wall. Shapes: every shape is a hole and the image is the paper that remains: one solid motif (sun, flower, heart or star) outlined by short slits, a lattice of small diamonds around it, a row of round holes, a sawtooth bottom edge; curves are faceted from small straight cuts and thin bridges keep the sheet in one piece. Texture: thin flat tissue with faint creases, crisp punched edges, a hard colored shadow on the wall, no fills or gradients inside the sheet. Composition: two cords with {sheets} identical rectangular sheets on the upper one, each sheet symmetric, the colors in a repeating festive set. Motion: holes appear one per mallet beat, at {beat}, in hard steps, and one cut makes the same hole in every sheet at once; never draw a cut as a continuous line. The sheets swing from the top edge as damped pendulums, wind strength {wind}, with a phase offset from sheet to sheet so a wave travels along the cord, and the lower edge flutters most. Hold {hold}, then the row slides off along the cord and a new uncut stack fans in. Nothing floats free of a sheet. Use original templates, not the designs of a named workshop.',
    setup(stage, L) {
      const g = ctx2d(stage), st = ppState(Math.round(L.p.sheets));
      stage.onpointermove = e => {
        const q = toStage(stage, e), dx = st.ptr.on ? Math.max(-40, Math.min(40, q[0] - st.ptr.x)) : 0;
        st.ptr.x = q[0]; st.ptr.on = true;
        for (let i = 0; i < st.count; i++) st.vel[i] += dx * 0.05 * Math.max(0, 1 - Math.hypot(st.xs[i] - q[0], st.yb[i] + 86 - q[1]) / 130);
      };
      stage.onpointerleave = () => { st.ptr.on = false; };
      stage.onpointerdown = e => { st.gust.t = st.t; st.gust.x = toStage(stage, e)[0]; };
      return (t, dt) => ppFrame(g, st, t, dt, L.p);
    },
  });
})();
