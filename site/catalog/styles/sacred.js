/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Art style cards for sacred and medieval art: a Byzantine mosaic set cube by cube, an Insular knot drawn as one ribbon, and a Gothic rose window lit from behind.
(function () {
  const W = 640, H = 360, CX = 320, CY = 180, TAU = Math.PI * 2;
  const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctx2d = c => /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const smooth = (a, b, x) => { const u = EX.clamp01((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const rgbOf = hex => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const tone = (rgb, k, w) => { const f = v => Math.round(Math.min(255, v * k) * (1 - w) + 255 * w); return `rgb(${f(rgb[0])},${f(rgb[1])},${f(rgb[2])})`; };
  const pointer = stage => {
    const p = { x: CX, y: CY, on: false, w: 0, down: false };
    const at = e => { const r = stage.getBoundingClientRect(); p.x = (e.clientX - r.left) * stage.width / r.width; p.y = (e.clientY - r.top) * stage.height / r.height; p.on = true; };
    stage.onpointermove = at; stage.onpointerdown = e => { at(e); p.down = true; }; stage.onpointerleave = () => { p.on = false; };
    return p;
  };

  const MOS = { pal: ['#D4A72C', '#1E3F8F', '#2F8F83', '#5A2D62', '#A8372C', '#ECE5D2', '#2B211C'], press: 0.16, trace: 2.4, hold: 18, fade: 2, cy: 164, r0: 98, sx: 200, sy: 18, r1: 54, halo: 2, reach: 250, edge: 5, meadow: 4 };
  const MOS_COL = MOS.pal.map((h, n) => { const c = rgbOf(h), out = []; for (let k = 0; k < 6; k++) out.push(n ? tone(c, 0.72 + k * 0.09, k > 4 ? 0.1 : 0) : tone(c, 0.86 + k * 0.07, k > 3 ? 0.07 * (k - 3) : 0)); return out; });

  function mosTess(r, x, y, a, w, h, reg) {
    const q = []; for (let i = 0; i < 8; i++) q.push((r() - 0.5) * 0.16 * h);
    const ta = r() * TAU, tr = Math.sqrt(r()) * 1.1;
    return { x, y, a: a + (r() - 0.5) * 0.16, w: w * (0.92 + r() * 0.08), h: h * (0.92 + r() * 0.08), reg, q, tx: Math.cos(ta) * tr, ty: Math.sin(ta) * tr, sv: r(), u: 0, v: 0, ko: -1, idx: 0, c: 0, sh: 0, key: 0 };
  }

  function mosRings(out, r, m, s) {
    for (let k = 0; k < m.K + MOS.halo; k++) {
      const rad = (k + 0.5) * s, n = Math.max(1, Math.round(TAU * rad / s)), step = TAU / n;
      for (let i = 0; i < n; i++) {
        const th = -Math.PI / 2 + (i + 0.5) * step, t = mosTess(r, m.x + Math.cos(th) * rad, m.y + Math.sin(th) * rad, th + Math.PI / 2, rad * step * 0.92, s * 0.92, m.reg);
        t.u = rad; t.v = th; t.ko = m.K - 1 - k; t.idx = i; out.push(t);
      }
    }
  }

  function mosGrid(out, r, G, meds, s) {
    const free = (x, y) => meds.every(m => Math.hypot(x - m.x, y - m.y) > (m.K + MOS.halo - 0.3) * s), ws = new Float32Array(G.NC);
    for (let j = 0; j < G.NR; j++) {
      const y = (j + 0.5) * G.ph, rowEdge = j < MOS.edge || j >= G.NR - MOS.edge;
      for (let i = 0; i < G.NC; i++) {
        const bi = Math.min(i, j, G.NC - 1 - i, G.NR - 1 - j); if (bi >= MOS.edge) continue;
        const t = mosTess(r, (i + 0.5) * G.pw, y, 0, G.pw * 0.92, G.ph * 0.92, 0); t.u = i; t.v = j; t.ko = bi; out.push(t);
      }
      if (rowEdge) continue;
      const n = G.NC - 2 * MOS.edge, x0 = MOS.edge * G.pw, span = W - 2 * x0, wave = j < G.NR - MOS.edge - MOS.meadow ? 1.3 : 0; let sum = 0, x = x0;
      for (let i = 0; i < n; i++) { ws[i] = 0.75 + r() * 0.5; sum += ws[i]; }
      for (let i = 0; i < n; i++) {
        const w = ws[i] / sum * span, mx = x + w / 2, my = y + wave * Math.sin(mx * 0.03 + j * 1.3); x += w;
        if (!free(mx, my)) continue;
        const t = mosTess(r, mx, my, 0, w - G.pw * 0.08, G.ph * 0.92, 0); t.u = mx; t.v = j; out.push(t);
      }
    }
  }

  function mosLayout(s) {
    const r = EX.rng(11), list = [], NR = Math.round(H / s), NC = Math.round(W / s), G = { NR, NC, ph: H / NR, pw: W / NC, jc: Math.round(MOS.cy * NR / H) };
    const meds = [{ x: CX, y: MOS.cy, K: Math.round(MOS.r0 / s), reg: 1, rim: 5 }, { x: CX - MOS.sx, y: MOS.cy + MOS.sy, K: Math.round(MOS.r1 / s), reg: 2, rim: 4 }, { x: CX + MOS.sx, y: MOS.cy + MOS.sy, K: Math.round(MOS.r1 / s), reg: 3, rim: 4 }];
    for (const m of meds) mosRings(list, r, m, s);
    mosGrid(list, r, G, meds, s);
    return { list, meds, G, lines: [MOS.edge * G.ph, (NR - MOS.edge) * G.ph, (NR - MOS.edge - MOS.meadow) * G.ph] };
  }

  function mosMotif(v, rho, th, e) {
    if (v === 0) {
      const q = Math.PI / 4, m = ((th % q) + q) % q, phi = Math.min(m, q - m), by = 0.4 * Math.sin(q / 2), bx = 0.4 * Math.cos(q / 2);
      const edge = 0.82 * by / (Math.cos(phi) * by - Math.sin(phi) * (bx - 0.82));
      if (rho < 0.13) return [4, 1];
      if (rho < 0.26) return [2, 1];
      if (rho < edge - e * 0.9) return [0, 1];
      if (rho < edge + e * 0.3) return [5, 0];
      return [rho > 0.86 ? 2 : 1, 2];
    }
    if (v === 1) {
      const pet = 0.34 + 0.56 * Math.pow(Math.abs(Math.cos(6 * th)), 0.6);
      if (rho < 0.14) return [0, 1];
      if (rho < pet - e) return [Math.floor(th * 12 / TAU + 12.5) % 2 ? 5 : 2, 1];
      if (rho < pet) return [6, 0];
      return [rho > 0.84 ? 4 : 3, 2];
    }
    const band = Math.floor(rho * 4.4 + 0.24 * Math.cos(12 * th) + 0.3);
    return rho < 0.14 ? [4, 1] : [[0, 1, 5, 2, 1, 5][band % 6], band % 2 ? 1 : 2];
  }

  function mosRingColor(t, v, s) {
    const big = t.reg === 1, rim = big ? [6, 5, 4, 5, 6] : [6, 5, [4, 2, 3][v], 6];
    if (t.ko < 0) return [0, 5];
    if (t.ko < rim.length) return [big && t.ko === 2 && t.idx % 3 === 0 ? 5 : rim[t.ko], 0];
    const rin = (t.u / s + 0.5 + t.ko - rim.length) * s, rho = t.u / rin;
    if (big) return mosMotif(v, rho, t.v, s / rin);
    if (rho < 0.22) return [4, 1];
    return rho < 0.36 + 0.5 * Math.abs(Math.cos(2 * t.v)) ? [v === 1 ? 0 : 5, 1] : [[1, 1, 3][v], 2];
  }

  function mosGridColor(t, G) {
    t.sh = Math.floor(t.sv * 6);
    if (t.ko >= 0) {
      const tb = t.ko === t.v || t.ko === G.NR - 1 - t.v, along = tb ? t.u : t.v;
      t.key = 3e6 + (tb ? Math.abs(t.x - CX) : 400 + Math.abs(t.y - CY)) * 10;
      return [6, 4, along % 4 === 0 ? 5 : along % 4 === 2 ? (along % 8 === 2 ? 2 : 1) : 4, 4, 5][t.ko];
    }
    const mj = t.v - (G.NR - MOS.edge - MOS.meadow);
    if (mj < 0) { t.key = 5e6 + 6000 + Math.abs(t.v - G.jc) * 1e4 + Math.abs(t.x - CX) * 10; return 0; }
    const iu = Math.floor(t.x / G.pw);
    t.key = 4e6 + mj * 4000 + Math.abs(t.x - CX) * 10; t.sh = mj === 0 ? 0 : Math.floor(t.sv * 3);
    if (mj === 2 && iu % 3 === 0) { t.sh = 3 + Math.floor(t.sv * 3); return iu % 6 === 0 ? 5 : 4; }
    return 2;
  }

  function mosDesign(st, v) {
    const T = st.T, s = st.s;
    for (let i = 0; i < T.length; i++) {
      const t = T[i];
      if (t.reg === 0) { t.c = mosGridColor(t, st.G); continue; }
      const q = mosRingColor(t, v, s), ph = q[1], a = t.v + Math.PI / 2, top = a > Math.PI ? TAU - a : a, side = t.reg > 1;
      t.c = q[0]; t.sh = Math.floor(t.sv * 6);
      t.key = ph === 5 ? 5e6 + (side ? 3000 : 0) + (-t.ko - 1) * 1500 + top * 400 : ph * 1e6 + (side ? 4e5 : 0) + (ph === 0 ? t.ko : t.u / s) * 1500 + top * 400;
    }
    T.sort((a, b) => a.key - b.key);
  }

  function mosDraw(g, q, k, bevel) {
    const c = Math.cos(q.a) * k, s = Math.sin(q.a) * k, w = q.w / 2, h = q.h / 2, j = q.q;
    g.setTransform(c, s, -s, c, q.x, q.y);
    g.beginPath(); g.moveTo(-w + j[0], -h + j[1]); g.lineTo(w + j[2], -h + j[3]); g.lineTo(w + j[4], h + j[5]); g.lineTo(-w + j[6], h + j[7]); g.closePath();
    g.fillStyle = MOS_COL[q.c][q.sh]; g.fill();
    if (!bevel) return;
    g.lineWidth = 0.9; g.strokeStyle = 'rgba(255,248,220,.3)';
    g.beginPath(); g.moveTo(-w + j[6], h + j[7]); g.lineTo(-w + j[0], -h + j[1]); g.lineTo(w + j[2], -h + j[3]); g.stroke();
    g.strokeStyle = 'rgba(24,12,6,.34)';
    g.beginPath(); g.moveTo(w + j[2], -h + j[3]); g.lineTo(w + j[4], h + j[5]); g.lineTo(-w + j[6], h + j[7]); g.stroke();
  }

  function mosBed() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(3);
    g.fillStyle = '#8d7d69'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      const x = r() * W, y = r() * H, rad = 40 + r() * 120, gr = g.createRadialGradient(x, y, 0, x, y, rad), ink = r() < 0.5 ? '60,46,34' : '196,180,156';
      gr.addColorStop(0, `rgba(${ink},.14)`); gr.addColorStop(1, `rgba(${ink},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,30,22' : '230,218,196'},${(r() * 0.16).toFixed(3)})`; g.fillRect(r() * W, r() * H, 0.6 + r() * 1.8, 0.6 + r()); }
    return c;
  }

  function mosSpark() {
    const c = canvas2d(48, 48), g = ctx2d(c), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    gr.addColorStop(0, 'rgba(255,244,206,.9)'); gr.addColorStop(0.25, 'rgba(255,214,130,.3)'); gr.addColorStop(1, 'rgba(255,200,110,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 48, 48);
    return c;
  }

  function mosTrace(g, st, tau) {
    const pr = EX.seg(tau, 0.15, MOS.trace); if (pr <= 0) return;
    g.strokeStyle = 'rgba(122,46,30,.72)'; g.fillStyle = 'rgba(122,46,30,.8)'; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath();
    for (const m of st.meds) {
      for (const k of [m.K, m.K - m.rim]) { g.moveTo(m.x, m.y - k * st.s); g.arc(m.x, m.y, k * st.s, -Math.PI / 2, -Math.PI / 2 + TAU * pr); }
      g.fillRect(m.x - 1.5, m.y - 1.5, 3, 3);
    }
    for (const y of st.lines) { g.moveTo(CX - 296 * pr, y); g.lineTo(CX + 296 * pr, y); }
    g.stroke();
  }

  function mosLight(g, st, n, fade, p) {
    const T = st.T, lx = st.lx, ly = st.ly, pool = g.createRadialGradient(lx, ly, 30, lx, ly, 470);
    pool.addColorStop(0, '#ffffff'); pool.addColorStop(0.45, '#d6c7ab'); pool.addColorStop(1, '#8b7862');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.fillStyle = pool; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter'; g.fillStyle = '#fff1c2';
    for (let i = 0; i < n; i++) {
      const q = T[i], dx = (lx - q.x) / MOS.reach - q.tx, dy = (ly - q.y) / MOS.reach - q.ty, d = dx * dx + dy * dy;
      if (d > 0.08) continue;
      const I = 1 - d / 0.08, a = I * I * (q.c === 0 ? 1 : 0.38) * p.glitter * fade; if (a < 0.02) continue;
      const c = Math.cos(q.a), s = Math.sin(q.a), z = q.h * 2.2;
      g.globalAlpha = Math.min(1, a * 0.8); g.setTransform(c, s, -s, c, q.x, q.y); g.fillRect(-q.w / 2, -q.h / 2, q.w, q.h);
      g.globalAlpha = Math.min(1, a * a * 0.9); g.drawImage(st.spark, -z, -z, z * 2, z * 2);
    }
    const glow = g.createRadialGradient(lx, ly, 0, lx, ly, 190);
    glow.addColorStop(0, 'rgba(255,208,130,.17)'); glow.addColorStop(1, 'rgba(255,208,130,0)');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = glow; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
  }

  function mosFrame(g, st, t, dt, p) {
    const T = st.T, n = T.length, k = Math.floor(t / st.cyc), tau = t - k * st.cyc;
    if (k !== st.k) { st.k = k; mosDesign(st, k % 3); st.tg.setTransform(1, 0, 0, 1, 0, 0); st.tg.clearRect(0, 0, W, H); st.done = 0; }
    const raw = (tau - MOS.trace) * st.pace, count = Math.max(0, Math.min(n, Math.floor(raw))), settled = Math.max(0, Math.min(n, Math.floor(raw - st.pace * MOS.press)));
    for (let i = st.done; i < settled; i++) mosDraw(st.tg, T[i], 1, true);
    st.done = Math.max(st.done, settled);
    st.ph += dt * p.sweep; st.ptr.w += ((st.ptr.on ? 1 : 0) - st.ptr.w) * Math.min(1, dt * 3);
    const tx = EX.lerp(CX + 330 * Math.sin(0.23 * st.ph + 0.6), st.ptr.x, st.ptr.w), ty = EX.lerp(140 + 80 * Math.sin(0.31 * st.ph), st.ptr.y, st.ptr.w);
    st.lx += (tx - st.lx) * Math.min(1, dt * 5); st.ly += (ty - st.ly) * Math.min(1, dt * 5);
    const fade = 1 - EX.seg(tau, st.cyc - MOS.fade, st.cyc);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(st.bed, 0, 0); mosTrace(g, st, tau);
    g.globalAlpha = fade; g.drawImage(st.layer, 0, 0);
    for (let i = st.done; i < count; i++) {
      const age = EX.clamp01((raw - i) / (st.pace * MOS.press));
      g.globalAlpha = fade * Math.min(1, 0.3 + age * 2); mosDraw(g, T[i], 1.45 - 0.45 * age, false);
    }
    mosLight(g, st, st.done, fade, p);
  }

  EX.add({
    cat: 'style', id: 'style-sacred-mosaic', title: 'Byzantine mosaic: a gold ground set cube by cube',
    aka: 'c. 330 to 1453, Byzantine Empire (Constantinople, Ravenna, Greece, Sicily); tesserae, gold ground, smalti, wall mosaic',
    tool: 'Canvas 2D (tesserae on contour rows, incremental stamp layer, one tilt per cube for the gold glints)', runs: 'CPU',
    notice: 'Byzantine wall mosaics are pictures made of small hand-set cubes of colored glass and gold-leaf glass, made for the churches of the Byzantine Empire from about 330 to 1453. Here an underdrawing is traced on the plaster, then each cube is pressed in along rows that follow the contours: outlines first, then the fill, then the flat gold ground from the center out. Nothing bounces or morphs; the life is in the gold, where each cube has its own tilt and flashes when the light passes. Move the pointer to carry the light.',
    use: 'title cards and logo reveals with a precious, ancient look, heritage and museum films, luxury packaging loops, chapter openers',
    params: [
      { key: 'tess', label: 'Tessera size', min: 5, max: 8, step: 0.5, value: 6.5, unit: ' px', restart: true },
      { key: 'pace', label: 'Cubes per second', min: 150, max: 1200, step: 10, value: 420, restart: true },
      { key: 'glitter', label: 'Gold glitter', min: 0, max: 2, step: 0.05, value: 1 },
      { key: 'sweep', label: 'Light speed', min: 0, max: 3, step: 0.1, value: 1 },
    ],
    prompt: 'Style recipe, Byzantine mosaic (c. 330 to 1453). Build every form from tesserae {tess} wide with visible plaster joints; each cube is a little irregular, slightly rotated and has its own shade. Palette: gold leaf #D4A72C, cobalt #1E3F8F, turquoise #2F8F83, manganese purple #5A2D62, copper red #A8372C, white #ECE5D2, brown-black #2B211C. Composition: a flat gold ground with no depth, one large central medallion and two smaller ones lower at the sides, a jewel border of red, white and blue cubes, a green strip of ground with flowers at the base; frontal and symmetric, the highest rank in the center. Motion: trace the underdrawing in red-brown at constant speed, then set {pace} cubes per second along rows that follow each contour, outline first, then fill, then the gold from the center out; each cube arrives with a short press and a hard stop. No bounce, no morph, no parallax. Hold for a long time while a light sweeps at {sweep}x speed and single gold cubes flash at different moments (glitter {glitter}x); then fade linearly and build the next medallion.',
    setup(stage, L) {
      const g = ctx2d(stage), s = L.p.tess, lay = mosLayout(s), layer = canvas2d(W, H), pace = L.p.pace;
      const st = { T: lay.list, meds: lay.meds, G: lay.G, lines: lay.lines, s, pace, layer, tg: ctx2d(layer), bed: mosBed(), spark: mosSpark(), k: -1, done: 0, lx: CX, ly: 120, ph: 0, ptr: pointer(stage),
        cyc: MOS.trace + lay.list.length / pace + MOS.press + MOS.hold + MOS.fade };
      return (t, dt) => mosFrame(g, st, t, Math.min(dt, 0.05), L.p);
    },
  });

  const KN = { ink: '#2A1D14', vel: '#E9DDC0', yellow: '#E3B62B', red: '#D2492A', blue: '#2B3F6B', cols: ['#E3B62B', '#D2492A', '#E9DDC0', '#4C7A45'], box: [142, 42, 356, 276], ds: 2, hold: 16, edge: 1.5, per: 5, tail: 46, beat: 6,
    rounds: [[75, 92, 28], [75, 180, 36], [75, 268, 28], [565, 92, 28], [565, 180, 36], [565, 268, 28]] };

  function knotWalk(m, n, wall, seen, i, j, dx, dy) {
    const Wd = 2 * m + 1, nodes = [], max = 16 * m * n + 8, port = (a, b, x, y) => (b * Wd + a) * 4 + (x > 0 ? 1 : 0) + (y > 0 ? 2 : 0);
    for (let k = 0; k < max && !seen[port(i, j, dx, dy)]; k++) {
      seen[port(i, j, dx, dy)] = 1; i += dx; j += dy; seen[port(i, j, -dx, -dy)] = 1;
      const w = wall[j * Wd + i], fx = i === 0 || i === 2 * m || w === 2, fy = j === 0 || j === 2 * n || w === 1;
      nodes.push({ i, j, turn: fx || fy, over: (i % 2 === 0) === (dx * dy > 0) });
      if (fx) dx = -dx;
      if (fy) dy = -dy;
    }
    return nodes;
  }

  function knotLoops(m, n, wall) {
    const Wd = 2 * m + 1, seen = new Uint8Array(Wd * (2 * n + 1) * 4), loops = [];
    for (let j = 0; j <= 2 * n; j++) for (let i = (j + 1) % 2; i <= 2 * m; i += 2) for (let d = 0; d < 4; d++) {
      const dx = d & 1 ? 1 : -1, dy = d & 2 ? 1 : -1;
      if (i + dx < 0 || i + dx > 2 * m || j + dy < 0 || j + dy > 2 * n || seen[(j * Wd + i) * 4 + d]) continue;
      loops.push(knotWalk(m, n, wall, seen, i, j, dx, dy));
    }
    return loops;
  }

  function knotPlan(m, n, breaks, seed) {
    const r = EX.rng(seed), Wd = 2 * m + 1, wall = new Uint8Array(Wd * (2 * n + 1));
    for (let a = 0; a < 240; a++) {
      wall.fill(0);
      for (let b = 0; b < breaks; b++) {
        let i = 1 + Math.floor(r() * (2 * m - 1)); const j = 1 + Math.floor(r() * (2 * n - 1)), typ = r() < 0.5 ? 1 : 2;
        if ((i + j) % 2 === 0) i += i < 2 * m - 1 ? 1 : -1;
        wall[j * Wd + i] = typ; wall[(2 * n - j) * Wd + 2 * m - i] = typ;
      }
      const loops = knotLoops(m, n, wall);
      if (loops.length === 1) return { nodes: loops[0], n };
    }
    wall.fill(0);
    for (let k = n; k > 1; k--) { const loops = knotLoops(m, k, wall); if (loops.length === 1) return { nodes: loops[0], n: k }; }
    return { nodes: knotLoops(m, 1, wall)[0], n: 1 };
  }

  function knotDense(nodes, u, ox, oy) {
    const N = nodes.length, px = [], py = [], cum = [], ev = []; let len = 0;
    for (let k = 0; k < N; k++) {
      const a = nodes[(k + N - 1) % N], b = nodes[k], c = nodes[(k + 1) % N], h = b.turn ? 0.36 : 0.5, bx = ox + b.i * u, by = oy + b.j * u;
      const x0 = ox + (a.i + b.i) / 2 * u, y0 = oy + (a.j + b.j) / 2 * u, x3 = ox + (b.i + c.i) / 2 * u, y3 = oy + (b.j + c.j) / 2 * u;
      const x1 = x0 + (bx - x0) * h, y1 = y0 + (by - y0) * h, x2 = x3 + (bx - x3) * h, y2 = y3 + (by - y3) * h;
      for (let q = 0; q < 8; q++) {
        const t = q / 8, v = 1 - t, x = v * v * v * x0 + 3 * v * v * t * x1 + 3 * v * t * t * x2 + t * t * t * x3, y = v * v * v * y0 + 3 * v * v * t * y1 + 3 * v * t * t * y2 + t * t * t * y3;
        if (px.length) len += Math.hypot(x - px[px.length - 1], y - py[py.length - 1]);
        px.push(x); py.push(y); cum.push(len);
        if (q === 4 && !b.turn) ev.push({ s: len, over: b.over, col: '' });
      }
    }
    cum.push(len + Math.hypot(px[0] - px[px.length - 1], py[0] - py[py.length - 1]));
    return { px, py, cum, ev };
  }

  function knotCurve(nodes, m, n) {
    const [bx, by, bw, bh] = KN.box, u = Math.min(bw / (2 * m), bh / (2 * n)), ox = bx + (bw - 2 * m * u) / 2, oy = by + (bh - 2 * n * u) / 2;
    const D = knotDense(nodes, u, ox, oy), P = D.px.length, len = D.cum[P], cnt = Math.round(len / KN.ds), x = new Float32Array(cnt), y = new Float32Array(cnt); let k = 0;
    for (let i = 0; i < cnt; i++) {
      const s = i * len / cnt;
      for (let q = 0; q < 16 && k < P - 1 && D.cum[k + 1] < s; q++) k++;
      const f = (s - D.cum[k]) / (D.cum[k + 1] - D.cum[k] || 1), b = (k + 1) % P;
      x[i] = EX.lerp(D.px[k], D.px[b], f); y[i] = EX.lerp(D.py[k], D.py[b], f);
    }
    const secs = []; let a = 0, ci = 0, under = 0;
    for (const e of D.ev) { if (!e.over && ++under % KN.per === 0) { secs.push({ a, b: e.s, col: KN.cols[ci % 4] }); a = e.s; ci++; } }
    secs.push({ a, b: len, col: KN.cols[0] });
    for (const e of D.ev) e.col = (secs.find(s => e.s >= s.a && e.s < s.b) || secs[0]).col;
    return { x, y, n: cnt, ds: len / cnt, len, u, ev: D.ev, secs, ox, oy, m, rows: n };
  }

  function knotStroke(g, K, a, b) {
    const n = K.n, i0 = Math.floor(a / K.ds), i1 = Math.ceil(b / K.ds); if (i1 <= i0) return;
    const k0 = ((i0 % n) + n) % n;
    g.beginPath(); g.moveTo(K.x[k0], K.y[k0]);
    for (let i = i0 + 1; i <= i1; i++) { const k = ((i % n) + n) % n; g.lineTo(K.x[k], K.y[k]); }
    g.stroke();
  }

  function knotBody(g, K, tail, head, w) {
    g.lineJoin = 'round'; g.lineCap = 'butt'; g.strokeStyle = KN.ink; g.lineWidth = w + 2 * KN.edge; knotStroke(g, K, tail, head);
    g.lineWidth = w;
    for (const s of K.secs) { const a = Math.max(s.a, tail), b = Math.min(s.b, head); if (b > a) { g.strokeStyle = s.col; knotStroke(g, K, a, b); } }
  }

  function knotOvers(g, K, tail, head, w, light, ps) {
    const d = w / 2 + KN.edge + 0.5;
    for (const e of K.ev) {
      if (!e.over) continue;
      const a = Math.max(e.s - d, tail), b = Math.min(e.s + d, head); if (b <= a) continue;
      g.lineCap = 'butt'; g.strokeStyle = KN.ink; g.lineWidth = w + 2 * KN.edge; knotStroke(g, K, a, b);
      g.strokeStyle = e.col; g.lineWidth = w; knotStroke(g, K, Math.max(a - 2, tail), Math.min(b + 2, head));
      if (!light) continue;
      for (let o = 0; o < 2; o++) {
        const lo = Math.max(a + o * K.len, ps - KN.tail), hi = Math.min(b + o * K.len, ps); if (hi <= lo) continue;
        g.strokeStyle = light; g.lineWidth = w * 0.42; knotStroke(g, K, lo, hi);
      }
    }
  }

  function knotVellum(g) {
    const r = EX.rng(41);
    g.fillStyle = KN.vel; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      const x = r() * W, y = r() * H, rad = 30 + r() * 120, gr = g.createRadialGradient(x, y, 0, x, y, rad), ink = r() < 0.6 ? '170,134,80' : '252,246,228';
      gr.addColorStop(0, `rgba(${ink},.13)`); gr.addColorStop(1, `rgba(${ink},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.55 ? '92,66,36' : '255,250,236'},${(r() * 0.1).toFixed(3)})`; g.fillRect(r() * W, r() * H, 0.5 + r() * 1.8, 0.5); }
    const vg = g.createRadialGradient(CX, CY, 150, CX, CY, 400); vg.addColorStop(0, 'rgba(120,88,44,0)'); vg.addColorStop(1, 'rgba(120,88,44,.42)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }

  function knotPanels(g) {
    const by = KN.box[1], bh = KN.box[3];
    for (const x of [30, 520]) {
      g.fillStyle = KN.ink; g.fillRect(x, by - 4, 90, bh + 8);
      g.strokeStyle = KN.yellow; g.lineWidth = 1.2; g.strokeRect(x + 4, by, 82, bh);
      for (const cy of [136, 224]) for (let k = -2; k <= 2; k++) {
        const hw = (3 - Math.abs(k)) * 3.5;
        g.fillStyle = k === 0 ? KN.yellow : KN.red; g.fillRect(x + 45 - hw, cy + k * 3.5 - 1.75, hw * 2, 3.5);
      }
    }
    for (const [cx, cy, R] of KN.rounds) {
      g.strokeStyle = KN.yellow; g.lineWidth = 1.6; g.beginPath(); g.arc(cx, cy, R + 2.5, 0, TAU); g.stroke();
      g.fillStyle = KN.red; g.beginPath();
      const n = Math.round(TAU * (R + 6.5) / 6.5);
      for (let i = 0; i < n; i++) { const a = i * TAU / n, x = cx + Math.cos(a) * (R + 6.5), y = cy + Math.sin(a) * (R + 6.5); g.moveTo(x + 1.2, y); g.arc(x, y, 1.2, 0, TAU); }
      g.fill();
    }
  }

  function knotPage() {
    const c = canvas2d(W * 2, H * 2), g = ctx2d(c), [bx, by, bw, bh] = KN.box;
    g.scale(2, 2); knotVellum(g);
    g.strokeStyle = KN.yellow; g.lineWidth = 8; g.strokeRect(14, 12, 612, 336);
    g.fillStyle = KN.ink;
    for (let x = 26; x < 616; x += 12) { g.fillRect(x, 8, 1.2, 8); g.fillRect(x + 6, 344, 1.2, 8); }
    for (let y = 22; y < 340; y += 12) { g.fillRect(10, y, 8, 1.2); g.fillRect(622, y + 6, 8, 1.2); }
    g.strokeStyle = KN.ink; g.lineWidth = 1.4; g.strokeRect(10, 8, 620, 344); g.strokeRect(18, 16, 604, 328);
    for (const [x, y] of [[7, 5], [619, 5], [7, 341], [619, 341]]) {
      g.fillStyle = KN.blue; g.fillRect(x, y, 14, 14); g.strokeRect(x, y, 14, 14);
      g.fillStyle = KN.yellow; g.fillRect(x + 5, y + 5, 4, 4);
    }
    g.fillStyle = KN.ink; g.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
    g.strokeStyle = 'rgba(227,182,43,.55)'; g.lineWidth = 1; g.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
    knotPanels(g);
    return c;
  }

  function knotDotRing() {
    const [x, y, w, h] = KN.box, pad = 10, a = w + 2 * pad, b = h + 2 * pad, per = 2 * (a + b), n = Math.round(per / 8), pts = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) / n * per + a / 2) % per, k = i * 2;
      if (s < a) { pts[k] = x - pad + s; pts[k + 1] = y - pad; }
      else if (s < a + b) { pts[k] = x + w + pad; pts[k + 1] = y - pad + s - a; }
      else if (s < 2 * a + b) { pts[k] = x + w + pad - (s - a - b); pts[k + 1] = y + h + pad; }
      else { pts[k] = x - pad; pts[k + 1] = y + h + pad - (s - 2 * a - b); }
    }
    return pts;
  }

  function knotDots(g, st, t) {
    const pts = st.dots, n = pts.length / 2, beat = t * KN.beat, shown = Math.min(n, Math.floor(beat)), tick = Math.floor(beat) % n, f = beat - Math.floor(beat);
    g.fillStyle = KN.red; g.beginPath();
    for (let i = 0; i < shown; i++) { g.moveTo(pts[i * 2] + 1.5, pts[i * 2 + 1]); g.arc(pts[i * 2], pts[i * 2 + 1], 1.5, 0, TAU); }
    g.fill();
    g.beginPath(); g.arc(pts[tick * 2], pts[tick * 2 + 1], 3.2 - 1.7 * Math.min(1, f * 2), 0, TAU); g.fill();
  }

  function knotSpirals(g, t) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let r = 0; r < KN.rounds.length; r++) {
      const [cx, cy, R] = KN.rounds[r], dir = r % 2 ? -1 : 1, wind = 0.75 + 0.6 * (0.5 - 0.5 * Math.cos(t * 0.3 + r * 0.9)), rot = dir * t * 0.12 + r;
      g.strokeStyle = KN.cols[r % 3 === 1 ? 0 : r % 3 === 0 ? 2 : 1]; g.lineWidth = R * 0.12; g.beginPath();
      for (let a = 0; a < 3; a++) for (let k = 0; k <= 30; k++) {
        const f = k / 30, th = rot + a * TAU / 3 + dir * f * wind * TAU, rad = R * (0.06 + 0.82 * f), x = cx + Math.cos(th) * rad, y = cy + Math.sin(th) * rad;
        if (k) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.stroke();
      g.fillStyle = KN.red; g.beginPath(); g.arc(cx, cy, R * 0.1, 0, TAU); g.fill();
    }
  }

  function knotPricks(g, K) {
    g.fillStyle = 'rgba(233,221,192,.2)'; g.beginPath();
    for (let j = 0; j <= 2 * K.rows; j += 2) for (let i = 0; i <= 2 * K.m; i += 2) g.rect(K.ox + i * K.u - 0.6, K.oy + j * K.u - 0.6, 1.2, 1.2);
    g.fill();
  }

  function knotStep(st, dt, p) {
    const K = st.K;
    if (st.ptr.down) { st.ptr.down = false; if (st.phase < 2) st.phase = 2; }
    if (st.phase === 0) { st.head = Math.min(K.len, st.head + p.speed * dt); if (st.head >= K.len) { st.phase = 1; st.timer = 0; } }
    else if (st.phase === 1) { st.timer += dt; st.pulse += p.speed * 0.45 * dt; if (st.timer > KN.hold) st.phase = 2; }
    else {
      st.tail = Math.min(st.head, st.tail + 6 * p.speed * dt);
      if (st.tail >= st.head) { st.seed++; st.K = knotMake(st.cols, st.breaks, st.seed); st.phase = 0; st.head = 0; st.tail = 0; st.pulse = KN.tail; st.timer = 0; }
    }
    st.glow += ((st.phase === 1 ? 1 : 0) - st.glow) * Math.min(1, dt * 2);
    st.ptr.w += ((st.ptr.on ? 1 : 0) - st.ptr.w) * Math.min(1, dt * 3);
  }

  function knotMake(cols, breaks, seed) {
    const plan = knotPlan(cols, Math.max(2, Math.round(KN.box[3] * cols / KN.box[2])), breaks, seed);
    return knotCurve(plan.nodes, cols, plan.n);
  }

  function knotFrame(g, st, t, dt, p) {
    knotStep(st, dt, p);
    const K = st.K, w = K.u * p.width / 100, ps = KN.tail + st.pulse % K.len, hi = Math.floor((st.phase === 1 ? ps : st.head) / K.ds) % K.n, hx = K.x[hi], hy = K.y[hi];
    const auto = st.phase === 1 ? smooth(0.5, 7, st.timer) : 0, zt = 1 + (p.zoom - 1) * Math.max(auto, st.ptr.w);
    st.z += (zt - st.z) * Math.min(1, dt * 1.4);
    st.fx += (EX.lerp(hx, st.ptr.x, st.ptr.w) - st.fx) * Math.min(1, dt * 1.6); st.fy += (EX.lerp(hy, st.ptr.y, st.ptr.w) - st.fy) * Math.min(1, dt * 1.6);
    const z = st.z;
    g.setTransform(z, 0, 0, z, st.fx * (1 - z), st.fy * (1 - z)); g.globalAlpha = 1;
    g.drawImage(st.page, 0, 0, W, H);
    knotPricks(g, K); knotDots(g, st, t); knotSpirals(g, t);
    knotBody(g, K, st.tail, st.head, w);
    const light = st.glow > 0.01 ? `rgba(255,250,232,${(0.62 * st.glow).toFixed(3)})` : '';
    if (light) { g.lineCap = 'round'; g.strokeStyle = light; g.lineWidth = w * 0.42; knotStroke(g, K, ps - KN.tail, ps); }
    knotOvers(g, K, st.tail, st.head, w, light, ps);
    if (st.phase === 0 && st.head > 0) {
      g.fillStyle = KN.ink; g.beginPath(); g.arc(hx, hy, w / 2 + KN.edge, 0, TAU); g.fill();
      g.fillStyle = '#fffaea'; g.beginPath(); g.arc(hx, hy, w * 0.3, 0, TAU); g.fill();
    }
  }

  EX.add({
    cat: 'style', id: 'style-sacred-knot', title: 'Insular knotwork: one ribbon drawn over and under',
    aka: 'c. 600 to 900, Ireland, Iona and Northumbria; Celtic knot, interlace, carpet page, Hiberno-Saxon art, triskele',
    tool: 'Canvas 2D (knot planned on a lattice with breaks, one closed path resampled by arc length, crossing patches for over and under)', runs: 'CPU',
    notice: 'Insular art comes from the monasteries of Ireland and Britain, about 600 to 900: gospel books and metalwork covered with interlace, spirals and rows of red dots, flat and dense, with a dark contour around each bright color. Here a new knot is planned on a grid of prick marks and drawn as one continuous ribbon at a steady pen speed; it goes over, then under, at each crossing and closes on itself. Spirals wind and unwind, red dots tick around the panel as an even beat, and the view pushes slowly into the detail. Move the pointer to look closer; click for a new knot.',
    use: 'logo and monogram reveals, borders and dividers that draw themselves, loading loops with no start and no end, folk music and heritage titles',
    params: [
      { key: 'cols', label: 'Knot columns', min: 4, max: 11, step: 1, value: 7, restart: true },
      { key: 'breaks', label: 'Pairs of breaks', min: 0, max: 8, step: 1, value: 4, restart: true },
      { key: 'speed', label: 'Pen speed', min: 120, max: 900, step: 10, value: 300, unit: ' px/s' },
      { key: 'width', label: 'Ribbon width', min: 30, max: 66, step: 1, value: 54, unit: '%' },
      { key: 'zoom', label: 'Push in', min: 1, max: 2.4, step: 0.05, value: 1.5, unit: 'x' },
    ],
    prompt: 'Style recipe, Insular knotwork (Ireland and Britain, c. 600 to 900). Palette: calf vellum #E9DDC0 with grain, iron gall ink #2A1D14, orpiment yellow #E3B62B, red lead #D2492A, green #4C7A45, woad blue #2B3F6B, lichen purple #6E3A5E; no gold leaf, no shading, no depth. Composition: a rigid rectangular frame divided into panels with pattern on every surface, a central knot panel {cols} cells wide with {breaks} pairs of breaks in the plait, side panels of three-arm spirals, rings of red dots. Line: even ribbons {width} of a cell wide with a dark contour; the ribbon changes color only where it passes under. Motion: one closed ribbon draws on like a pen line at {speed}, strictly over, then under, at each crossing, and joins its own start; spirals wind and unwind with slow ease-in-out; red dots appear one by one as an even beat; then a slow push to {zoom} follows a point of light along the ribbon. No loose ends, no two overs in a row, no drop shadows, no fast cuts.',
    setup(stage, L) {
      const g = ctx2d(stage), cols = L.p.cols, breaks = L.p.breaks;
      const st = { K: knotMake(cols, breaks, 7), cols, breaks, seed: 7, phase: 0, head: 0, tail: 0, timer: 0, pulse: KN.tail, glow: 0, z: 1, fx: CX, fy: CY, page: knotPage(), dots: knotDotRing(), ptr: pointer(stage) };
      return (t, dt) => knotFrame(g, st, t, Math.min(dt, 0.05), L.p);
    },
  });

  const RO = { pal: ['#1B3FA0', '#B01E28', '#2F7D4A', '#6A2E6B', '#E8B923', '#DAD8C4'], lead: '#14110F', perm: [1, 0, 3, 2, 5, 4], levels: 64, R: 158, lanX: [22, 78, 516, 572], lanW: 46, spring: 100, bot: 342, rows: 7, flash: 0.7 };
  const RO_LUT = RO.pal.map((h, c) => {
    const rgb = rgbOf(h), out = [], dim = c > 3 ? 0.78 : 1;
    for (let l = 0; l < RO.levels; l++) { const b = l / (RO.levels - 1) * 1.5; out.push(tone(rgb, (0.04 + 1.55 * Math.min(b, 1.1)) * dim, Math.max(0, b - 1) * 0.8)); }
    return out;
  });
  const roArc = (r0, r1, a0, a1) => { const p = new Path2D(); p.arc(CX, CY, r1, a0, a1); p.arc(CX, CY, r0, a1, a0, true); p.closePath(); return p; };
  const roDisc = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };
  const roPoly = pts => { const p = new Path2D(); p.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]); p.closePath(); return p; };
  const roRect = (x, y, w, h) => roPoly([x, y, x + w, y, x + w, y + h, x, y + h]);
  const roSec = a => Math.floor((((a + Math.PI / 2) % TAU + TAU) % TAU) / (TAU / 12) + 1e-6);

  function roPane(P, path, c, role, delay, x, y) { P.list.push({ path, c, role, delay, x, y, u: 0.7 + P.r() * 0.3, eye: false }); }

  function roRing(P, r0, r1, n, cols, role, grp, off) {
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + (i + off) * TAU / n, a1 = a0 + TAU / n, am = (a0 + a1) / 2, rm = (r0 + r1) / 2;
      roPane(P, roArc(r0, r1, a0, a1), cols[i % cols.length], role, grp * 12 + roSec(am), CX + Math.cos(am) * rm, CY + Math.sin(am) * rm);
    }
  }

  function roMedal(P, x, y, r, rot, cOut, cIn, delay) {
    for (let k = 0; k < 4; k++) {
      const a0 = rot + k * TAU / 4, a1 = a0 + TAU / 4, p = new Path2D(); p.arc(x, y, r, a0, a1); p.arc(x, y, r * 0.58, a1, a0, true); p.closePath();
      roPane(P, p, cOut[k % cOut.length], 1, delay, x + Math.cos(a0 + 0.78) * r * 0.8, y + Math.sin(a0 + 0.78) * r * 0.8);
    }
    roPane(P, roDisc(x, y, r * 0.58), cIn, 1, delay, x, y); P.list[P.list.length - 1].eye = true;
  }

  function roDiamond(P, x, y, r, rot, cols, cIn, delay) {
    for (let k = 0; k < 4; k++) {
      const a0 = rot + k * TAU / 4, a1 = a0 + TAU / 4;
      roPane(P, roPoly([x, y, x + Math.cos(a0) * r, y + Math.sin(a0) * r, x + Math.cos(a1) * r, y + Math.sin(a1) * r]), cols[k % cols.length], 1, delay, x + Math.cos(a0 + 0.78) * r * 0.5, y + Math.sin(a0 + 0.78) * r * 0.5);
    }
    roPane(P, roDisc(x, y, r * 0.34), cIn, 1, delay, x, y); P.list[P.list.length - 1].eye = true;
  }

  function roRose(P) {
    roRing(P, 0.5, 26, 12, [1, 0], 1, 1, 0); roPane(P, roDisc(CX, CY, 10), 4, 1, 0, CX, CY);
    roRing(P, 26, 44, 12, [0, 3], 0, 2, 0.5); roRing(P, 44, 60, 24, [0, 1, 0, 2], 0, 3, 0);
    roRing(P, 60, 80, 24, [0], 0, 4, 0); roRing(P, 80, 100, 24, [0], 0, 5, 0);
    for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + (i + 0.5) * TAU / 12; roMedal(P, CX + Math.cos(a) * 80, CY + Math.sin(a) * 80, 15.5, a, [1], i % 2 ? 4 : 5, 60 + i); }
    roRing(P, 100, 108, 36, [5, 1], 2, 6, 0);
    roRing(P, 108, 125, 36, [1], 0, 7, 0); roRing(P, 125, 142, 36, [1], 0, 8, 0);
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI / 2 + i * TAU / 12, b = a + TAU / 24;
      roDiamond(P, CX + Math.cos(a) * 125, CY + Math.sin(a) * 125, 15, a, [0, 2], 4, 96 + roSec(a));
      roPane(P, roDisc(CX + Math.cos(b) * 125, CY + Math.sin(b) * 125, 6.5), 5, 1, 96 + roSec(b), CX + Math.cos(b) * 125, CY + Math.sin(b) * 125);
    }
    roRing(P, 142, RO.R + 2, 24, [0, 3], 2, 9, 0);
    for (let i = 0; i < 24; i++) { const a = -Math.PI / 2 + (i + 0.5) * TAU / 24, x = CX + Math.cos(a) * 150, y = CY + Math.sin(a) * 150; roPane(P, roDisc(x, y, 4.6), i % 2 ? 5 : 4, 1, 108 + roSec(a), x, y); }
  }

  function roLancet(P, x0, idx) {
    const w = RO.lanW, top = RO.spring - 44, uh = (RO.bot - top) / RO.rows, iw = (w - 14) / 2;
    for (let r = 0; r < RO.rows; r++) {
      const y0 = RO.bot - (r + 1) * uh, d = 6 + r * 16 + idx * 3;
      for (let k = 0; k < 4; k++) {
        const bx = k % 2 ? x0 + w - 7 : x0, by = y0 + (k >> 1) * uh / 2, gx = x0 + 7 + (k % 2) * iw;
        roPane(P, roRect(bx, by, 7, uh / 2), [1, 5, 0, 5][(r * 2 + (k >> 1)) % 4], 2, d, bx + 3.5, by + uh / 4);
        roPane(P, roRect(gx, by, iw, uh / 2), (k + (k >> 1) + r) % 2 ? 0 : 1, 0, d, gx + iw / 2, by + uh / 4);
      }
      if (r % 2) roMedal(P, x0 + w / 2, y0 + uh / 2, 13, Math.PI / 4, [2, 3], 5, d + 2);
      else roDiamond(P, x0 + w / 2, y0 + uh / 2, 15, 0, [3, 2], 4, d + 2);
    }
  }

  function roLancetPath(x0) {
    const p = new Path2D(), w = RO.lanW, ys = RO.spring;
    p.moveTo(x0, RO.bot); p.lineTo(x0, ys); p.arc(x0 + w, ys, w, Math.PI, Math.PI * 4 / 3); p.arc(x0, ys, w, -Math.PI / 3, 0); p.lineTo(x0 + w, RO.bot); p.closePath();
    return p;
  }

  function roStone(holes) {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(19);
    g.fillStyle = '#0e0d14'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(190,186,210,.045)';
    for (let y = 0, j = 0; y < H; y += 30, j++) { g.fillRect(0, y, W, 1); for (let x = j % 2 ? 30 : 0; x < W; x += 60) g.fillRect(x, y, 1, 30); }
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '200,196,220'},${(r() * 0.06).toFixed(3)})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1); }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; holes.forEach(h => g.fill(h));
    g.globalCompositeOperation = 'source-over'; g.lineJoin = 'round';
    g.strokeStyle = '#2b2835'; g.lineWidth = 5; holes.forEach(h => g.stroke(h));
    g.strokeStyle = '#08070c'; g.lineWidth = 1.6; holes.forEach(h => g.stroke(h));
    return c;
  }

  function roLead(P) {
    const c = canvas2d(W, H), g = ctx2d(c);
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(8,6,4,.2)'; g.lineWidth = 5; P.list.forEach(q => g.stroke(q.path));
    g.strokeStyle = 'rgba(12,9,6,.75)'; g.lineWidth = 0.9; g.lineCap = 'round';
    for (const q of P.list) {
      if (!q.eye) continue;
      g.beginPath();
      for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.78; g.moveTo(q.x, q.y); g.quadraticCurveTo(q.x + Math.cos(a - 0.5) * 4.5, q.y + Math.sin(a - 0.5) * 4.5, q.x + Math.cos(a) * 4.2, q.y + Math.sin(a) * 4.2); }
      g.stroke();
    }
    g.strokeStyle = RO.lead; g.lineWidth = 1.7; P.list.forEach(q => g.stroke(q.path));
    g.lineWidth = 3; g.beginPath();
    for (const rad of [26, 60, 100, 108, 142]) { g.moveTo(CX + rad, CY); g.arc(CX, CY, rad, 0, TAU); }
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.moveTo(CX + Math.cos(a) * 26, CY + Math.sin(a) * 26); g.lineTo(CX + Math.cos(a) * RO.R, CY + Math.sin(a) * RO.R); }
    const uh = (RO.bot - RO.spring + 44) / RO.rows;
    for (const x of RO.lanX) for (let r = 1; r < RO.rows; r++) { g.moveTo(x, RO.bot - r * uh); g.lineTo(x + RO.lanW, RO.bot - r * uh); }
    g.stroke();
    return c;
  }

  function roGlass() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(29);
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) {
      const x = r() * W, y = r() * H, a = r() * TAU, l = 3 + r() * 12;
      g.strokeStyle = `rgba(0,0,0,${(0.04 + r() * 0.13).toFixed(3)})`; g.lineWidth = 0.6 + r() * 2.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${(0.08 + r() * 0.2).toFixed(3)})`; g.beginPath(); g.arc(r() * W, r() * H, 0.4 + r() * 1.1, 0, TAU); g.fill(); }
    return c;
  }

  function roPanes(gg, st, t, p) {
    const list = st.list, stag = p.stag / 1000, cyc = p.hold + st.maxDelay * stag + 1, ct = t * p.cloud;
    for (let i = 0; i < list.length; i++) {
      const q = list[i], lag = q.delay * stag, tau = t - lag, k = Math.max(0, Math.floor(tau / cyc)), since = tau - k * cyc;
      const sc = k % 3, c = sc === 0 ? q.c : sc === 1 ? RO.perm[q.c] : q.role === 0 ? (q.c === 1 ? 4 : 5) : q.c;
      const dawn = 0.1 + 0.9 * smooth(0, 2.4, t - 0.3 - lag * 0.7), cl = smooth(0.25, 0.75, EX.noise(q.x * 0.006 + ct * 0.06, q.y * 0.006, ct * 0.04 + 3));
      const dx = q.x - st.sx, dy = q.y - st.sy, sun = Math.exp(-(dx * dx + dy * dy) / 16000);
      const fl = k > 0 && since < RO.flash ? Math.sin(Math.PI * since / RO.flash) : 0;
      const b = dawn * q.u * (0.3 + 0.48 * cl + 0.8 * sun) + fl * 0.45;
      gg.fillStyle = RO_LUT[c][Math.min(RO.levels - 1, Math.max(0, Math.round(b / 1.5 * (RO.levels - 1))))]; gg.fill(q.path);
    }
  }

  function roFrame(g, st, t, dt, p) {
    const gg = st.gg, ptr = st.ptr;
    ptr.w += ((ptr.on ? 1 : 0) - ptr.w) * Math.min(1, dt * 3);
    const tx = EX.lerp(CX + 250 * Math.sin(0.13 * t + 0.5), ptr.x, ptr.w), ty = EX.lerp(150 + 80 * Math.sin(0.09 * t + 2), ptr.y, ptr.w);
    st.sx += (tx - st.sx) * Math.min(1, dt * 4); st.sy += (ty - st.sy) * Math.min(1, dt * 4);
    gg.globalCompositeOperation = 'source-over'; gg.fillStyle = '#000'; gg.fillRect(0, 0, W, H);
    roPanes(gg, st, t, p);
    gg.globalCompositeOperation = 'multiply'; gg.drawImage(st.tex, 0, 0);
    gg.globalCompositeOperation = 'source-over'; gg.drawImage(st.lead, 0, 0); gg.drawImage(st.stone, 0, 0);
    st.bg.drawImage(st.glass, 0, 0, 160, 90);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(st.glass, 0, 0);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.42; g.drawImage(st.small, 0, 0, W, H);
    g.globalAlpha = 0.34 * p.spill; g.drawImage(st.small, -48 + (CX - st.sx) * 0.16, -6 + (CY - st.sy) * 0.1 + 24, W * 1.15, H * 1.15);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  EX.add({
    cat: 'style', id: 'style-sacred-rose', title: 'Gothic stained glass: a rose window lit from behind',
    aka: 'c. 1140 to 1550, France, England and Germany; rose window, lancets, medallion window, pot metal glass, grisaille, lead came',
    tool: 'Canvas 2D (one Path2D per pane, brightness lookup per glass color, static lead and stone layers, blurred bloom)', runs: 'CPU',
    notice: 'Gothic stained glass is made of small pieces of colored glass, painted with dark line, joined with lead and held in an iron frame, so that daylight itself carries the picture; deep blue and ruby rule the windows of France from about 1140. Here the black lead network never moves: only the light changes, pane by pane, as clouds and the sun pass behind the uneven glass. The colors change cell by cell, in 30 degree steps from the center of the rose out and from the bottom of each lancet to the top, and the third scene is a pale grisaille window. Move the pointer to move the sun.',
    use: 'calm hero backgrounds, title cards for history and music films, color scheme transitions that wipe cell by cell, holiday and choir visuals',
    params: [
      { key: 'stag', label: 'Cell stagger', min: 20, max: 160, step: 5, value: 60, unit: ' ms' },
      { key: 'hold', label: 'Scene hold', min: 4, max: 20, step: 0.5, value: 8, unit: ' s' },
      { key: 'cloud', label: 'Cloud speed', min: 0, max: 3, step: 0.1, value: 1 },
      { key: 'spill', label: 'Light spill', min: 0, max: 1, step: 0.05, value: 0.5 },
    ],
    prompt: 'Style recipe, Gothic stained glass (France, c. 1140 to 1550). A dark stone wall with a rose window and four lancets, lit only from behind. Palette: cobalt blue #1B3FA0, flashed ruby #B01E28, green #2F7D4A, manganese purple #6A2E6B, silver stain yellow #E8B923, grisaille white #DAD8C4, lead and paint #14110F. Shapes: a twelve-lobe eye, rings of twelve medallions and lozenges, pearl bands, lancets with stacked medallions and striped borders; every piece is small, flat in color and bounded by lead. Texture: uneven streaky glass, dark patina near the leads, a bloom around bright panes. Motion: the lead never moves and no color crosses a lead line; each pane only changes brightness, with slow clouds (speed {cloud}x) and a sun that drifts or follows the pointer. After a hold of {hold} the colors change cell by cell with {stag} between cells, by 30 degree steps from the center of the rose out and from the bottom of each lancet up: blue and ruby, then the reverse, then grisaille with color kept for the medallions. Colored light spills on the stone at strength {spill}.',
    setup(stage, L) {
      const g = ctx2d(stage), P = { list: [], r: EX.rng(53) }, glass = canvas2d(W, H), small = canvas2d(160, 90), bg = ctx2d(small);
      roRose(P); RO.lanX.forEach((x, i) => roLancet(P, x, i));
      bg.filter = 'blur(3px)';
      const st = { list: P.list, maxDelay: P.list.reduce((m, q) => Math.max(m, q.delay), 0), glass, gg: ctx2d(glass), small, bg, tex: roGlass(), lead: roLead(P),
        stone: roStone([roDisc(CX, CY, RO.R), ...RO.lanX.map(roLancetPath)]), sx: CX, sy: 150, ptr: pointer(stage) };
      return (t, dt) => roFrame(g, st, t, Math.min(dt, 0.05), L.p);
    },
  });
})();
