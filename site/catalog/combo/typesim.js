/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Type x simulation combo cards: a starling murmuration that writes, a word hidden in animal-skin Turing patterns, and a printed cloth banner that tears.
(function () {
  const C = EX.C, W = 640, H = 360, FONT = 'Bahnschrift, "Segoe UI", sans-serif', TAU = Math.PI * 2;
  const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const toStage = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * stage.width / r.width, (e.clientY - r.top) * stage.height / r.height]; };
  const fitFont = (g, word, weight, max, width) => { g.font = `${weight} ${max}px ${FONT}`; const s = Math.min(max, max * width / Math.max(1, g.measureText(word).width)); g.font = `${weight} ${s}px ${FONT}`; return s; };
  const stops = (gr, list) => { for (let i = 0; i < list.length; i++) gr.addColorStop(list[i][0], list[i][1]); return gr; };
  const noGL = stage => { const g = stage.getContext('2d'); g.fillStyle = C.bg; g.fillRect(0, 0, W, H); g.fillStyle = C.cream; g.font = `600 16px ${FONT}`; g.textAlign = 'center'; g.fillText('This card needs WebGL2.', W / 2, H / 2); return () => {}; };
  const label = (g, txt, x, y, size, weight, color, align, spacing) => { g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.letterSpacing = spacing + 'px'; g.fillText(txt, x, y); g.letterSpacing = '0px'; };

  const FLOCK_WORDS = ['FLOCK', 'DUSK', 'MURMUR'], FCYC = 12, CS = 20, GW = 32, GH = 18, NMAX = 2400, NB = 12, WORD_Y = H * 0.42;
  let flockArt = null;

  function sampleWord(word, seed) {
    const c = mkCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true });
    fitFont(g, word, 700, 200, W * 0.8);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(word, W / 2, WORD_Y);
    const d = g.getImageData(0, 0, W, H).data, r = EX.rng(seed), out = [];
    for (let y = 1; y < H; y += 3) for (let x = 1; x < W; x += 3) if (d[(y * W + x) * 4 + 3] > 128) out.push([x + (r() - 0.5) * 2, y + (r() - 0.5) * 2]);
    out.sort((a, b) => a[0] - b[0]);
    const pts = new Float32Array(Math.max(2, out.length * 2));
    out.forEach((p, i) => { pts[i * 2] = p[0]; pts[i * 2 + 1] = p[1]; });
    return pts;
  }

  function duskSky() {
    const c = mkCanvas(W, H), g = c.getContext('2d'), r = EX.rng(5);
    g.fillStyle = stops(g.createLinearGradient(0, 0, 0, H), [[0, '#110e24'], [0.32, '#2b2047'], [0.56, '#7b3d62'], [0.76, '#e2735a'], [0.88, '#ffb35e'], [1, '#ffd89c']]); g.fillRect(0, 0, W, H);
    g.fillStyle = stops(g.createRadialGradient(452, 300, 0, 452, 300, 230), [[0, 'rgba(255,214,150,0.75)'], [0.25, 'rgba(255,170,100,0.3)'], [1, 'rgba(255,140,90,0)']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) {
      const y = 70 + r() * 200, hi = y > 200;
      g.fillStyle = hi ? `rgba(255,${170 + (r() * 40) | 0},150,${0.1 + r() * 0.12})` : `rgba(24,16,44,${0.18 + r() * 0.18})`;
      g.beginPath(); g.ellipse(r() * W, y, 90 + r() * 180, 2 + r() * 6, 0, 0, TAU); g.fill();
    }
    g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(452, 300, 22, 0, TAU); g.fill();
    g.fillStyle = '#5a3152'; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) g.lineTo(x, 300 - EX.noise(x * 0.008, 1.3) * 34);
    g.lineTo(W, H); g.fill();
    g.fillStyle = stops(g.createLinearGradient(0, 310, 0, H), [[0, '#e88a5e'], [1, '#3a2342']]); g.fillRect(0, 312, W, H - 312);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,226,170,${0.25 + r() * 0.5})`; const w = 6 + r() * 30; g.fillRect(452 - w / 2 + (r() - 0.5) * 50, 316 + r() * 40, w, 1.2); }
    return c;
  }

  function duskReeds() {
    const c = mkCanvas(W, H), g = c.getContext('2d'), r = EX.rng(9);
    g.fillStyle = '#120a17'; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) g.lineTo(x, 344 - EX.noise(x * 0.02, 4.2) * 14);
    g.lineTo(W, H); g.fill();
    g.strokeStyle = '#120a17'; g.fillStyle = '#120a17'; g.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      const x = r() * W, edge = Math.min(x, W - x) < 110 ? 1.6 : 1, h = (18 + r() * 52) * edge, lean = (r() - 0.35) * 14, bx = x, by = H;
      g.lineWidth = 0.8 + r() * 1.1; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + lean * 0.3, by - h * 0.6, bx + lean, by - h); g.stroke();
      if (r() < 0.45) { g.beginPath(); g.ellipse(bx + lean, by - h - 5, 2.2, 7, lean * 0.03, 0, TAU); g.fill(); }
    }
    return c;
  }

  function makeFlock(n) {
    const r = EX.rng(31), F = () => new Float32Array(NMAX);
    const S = { n, rng: EX.rng(77), x: F(), y: F(), vx: F(), vy: F(), hx: F(), hy: F(), sz: F(), ph: F(), tgt: new Int32Array(NMAX), ord: new Int32Array(NMAX), cell: new Int32Array(NMAX), sorted: new Int32Array(NMAX), start: new Int32Array(GW * GH + 1), fill: new Int32Array(GW * GH), f: new Float32Array(2), wi: -1, gPrev: 0, fx: -300, fy: -300, fpx: -300, fpy: -300, fOn: 0, px: 0, py: 0, ptrT: -99, time: 0, cx: W / 2, cy: H * 0.4, gth: 0 };
    for (let i = 0; i < NMAX; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * 80, s = 70 + r() * 40;
      S.x[i] = W / 2 + Math.cos(a) * d * 1.8; S.y[i] = H * 0.38 + Math.sin(a) * d * 0.6;
      S.vx[i] = Math.cos(0.3) * s; S.vy[i] = Math.sin(0.3) * s; S.hx[i] = 1; S.sz[i] = 0.65 + r() * 0.65; S.ph[i] = r() * TAU;
    }
    return S;
  }

  function flockGrid(S) {
    const st = S.start, n = S.n; st.fill(0);
    for (let i = 0; i < n; i++) { const gx = Math.min(GW - 1, Math.max(0, (S.x[i] / CS) | 0)), gy = Math.min(GH - 1, Math.max(0, (S.y[i] / CS) | 0)), c = gy * GW + gx; S.cell[i] = c; st[c + 1]++; }
    for (let c = 0; c < GW * GH; c++) { st[c + 1] += st[c]; S.fill[c] = st[c]; }
    for (let i = 0; i < n; i++) S.sorted[S.fill[S.cell[i]]++] = i;
  }

  function boidForce(S, i) {
    const x = S.x[i], y = S.y[i], c = S.cell[i], gx = c % GW, gy = (c / GW) | 0;
    let sx = 0, sy = 0, ax = 0, ay = 0, mx = 0, my = 0, k = 0;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const X = gx + ox, Y = gy + oy; if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue;
      const cc = Y * GW + X, e = S.start[cc + 1];
      for (let q = S.start[cc]; q < e && k < NB; q++) {
        const j = S.sorted[q]; if (j === i) continue;
        const dx = S.x[j] - x, dy = S.y[j] - y, d2 = dx * dx + dy * dy; if (d2 > CS * CS) continue;
        k++; ax += S.vx[j]; ay += S.vy[j]; mx += dx; my += dy;
        if (d2 < 64) { const s = 1 / Math.max(d2, 1); sx -= dx * s; sy -= dy * s; }
      }
    }
    S.f[0] = sx * 700; S.f[1] = sy * 700;
    if (k) { S.f[0] += (ax / k - S.vx[i]) * 1.5 + mx / k * 1.2; S.f[1] += (ay / k - S.vy[i]) * 1.5 + my / k * 1.2; }
  }

  function assignTargets(S, wi) {
    const n = S.n, m = S.words[wi].length / 2, o = S.ord.subarray(0, n);
    for (let i = 0; i < n; i++) o[i] = i;
    o.sort((a, b) => S.x[a] - S.x[b]);
    for (let k = 0; k < n; k++) S.tgt[o[k]] = Math.min(m - 1, Math.floor((k + 0.5) * m / n));
    S.wi = wi;
  }

  function burst(S) {
    for (let i = 0; i < S.n; i++) {
      const dx = S.x[i] - W / 2, dy = S.y[i] - WORD_Y, d = Math.hypot(dx, dy) + 1, s = 70 + 150 * S.rng();
      S.vx[i] += dx / d * s + (S.rng() - 0.5) * 50; S.vy[i] += dy / d * s * 0.6 - 30;
    }
  }

  function falcon(S, ct, t, d) {
    const live = t - S.ptrT < 2.5;
    let tx = -300, ty = -300, on = 0;
    if (live) { tx = S.px; ty = S.py; on = 1; }
    else if (ct > 1.6 && ct < 4.2) { const k = EX.ease.inOut(EX.seg(ct, 1.6, 4.2)); tx = EX.lerp(-90, W + 90, k); ty = S.cy - 120 + 210 * k + Math.sin(k * Math.PI) * 40; on = 1; }
    else if (ct > 7.4 && ct < 9.6) { const k = EX.seg(ct, 7.4, 9.6); tx = EX.lerp(W + 90, -90, k); ty = WORD_Y + Math.sin(k * 7) * 26; on = 1; }
    if (on && !S.fOn) { S.fx = tx; S.fy = ty; }
    S.fpx = S.fx; S.fpy = S.fy;
    const e = live ? Math.min(1, d * 14) : 1;
    S.fx += (tx - S.fx) * e; S.fy += (ty - S.fy) * e; S.fOn = on;
  }

  function freeForce(S, i, t, fa) {
    const x = S.x[i], y = S.y[i];
    boidForce(S, i);
    let fx = S.f[0], fy = S.f[1];
    const dx = S.cx - x, dy = (S.cy - y) * 1.7, dist = Math.hypot(dx, dy) + 0.01;
    if (dist > 70) { fx += dx / dist * (dist - 70) * 2.4; fy += dy / dist * (dist - 70) * 2.4; }
    const a = EX.noise(x * 0.005, y * 0.006, t * 0.22) * 4 * TAU; fx += Math.cos(a) * 48; fy += Math.sin(a) * 48;
    if (x < 24) fx += (24 - x) * 10; else if (x > W - 24) fx -= (x - W + 24) * 10;
    if (y < 18) fy += (18 - y) * 10; else if (y > H * 0.74) fy -= (y - H * 0.74) * 10;
    S.f[0] = fx * fa; S.f[1] = fy * fa;
  }

  function flockStep(S, P, t, d) {
    const ct = t % FCYC, wi = Math.floor(t / FCYC) % FLOCK_WORDS.length;
    const gth = ct < 4.8 ? 0 : ct < 6.8 ? EX.ease.inOut(EX.seg(ct, 4.8, 6.8)) : ct < 10 ? 1 : 0;
    if (gth > 0 && S.wi !== wi) assignTargets(S, wi);
    if (gth === 0) { if (S.gPrev > 0.5) burst(S); S.wi = -1; }
    S.gPrev = gth; S.gth = gth; S.time = t;
    S.cx = W * (0.5 + 0.24 * Math.sin(t * 0.23) + 0.06 * Math.sin(t * 0.71)); S.cy = H * (0.36 + 0.09 * Math.sin(t * 0.31 + 1));
    falcon(S, ct, t, d); flockGrid(S);
    const sp = P.speed, fr = P.fear, pts = S.words[wi], kk = 24 * P.pull * gth, damp = 2 + 5 * gth;
    for (let i = 0; i < S.n; i++) {
      let fx = 0, fy = 0;
      if (gth < 1) { freeForce(S, i, t, 1 - gth); fx = S.f[0]; fy = S.f[1]; }
      if (gth > 0) {
        const q = S.tgt[i] * 2, tx = pts[q] + Math.sin(t * 1.7 + i) * 1.3, ty = pts[q + 1] + Math.sin(t * 2.3 - pts[q] * 0.03) * 3.2;
        fx += (tx - S.x[i]) * kk - S.vx[i] * damp; fy += (ty - S.y[i]) * kk - S.vy[i] * damp;
      }
      if (S.fOn) {
        const dx = S.x[i] - S.fx, dy = S.y[i] - S.fy, d2 = dx * dx + dy * dy;
        if (d2 < fr * fr) { const dd = Math.sqrt(d2) + 0.01, s = 1 - dd / fr; fx += dx / dd * s * s * 3400; fy += dy / dd * s * s * 3400; }
      }
      S.vx[i] += fx * d; S.vy[i] += fy * d;
      const v = Math.hypot(S.vx[i], S.vy[i]) + 0.001, lo = gth < 0.05 ? 55 * sp : 0, hi = gth < 0.05 ? 150 * sp : 420, lim = v < lo ? lo / v : v > hi ? hi / v : 1;
      S.vx[i] *= lim; S.vy[i] *= lim; S.x[i] += S.vx[i] * d; S.y[i] += S.vy[i] * d;
      if (v > 10) { const hx = S.hx[i] + (S.vx[i] / v - S.hx[i]) * 0.3, hy = S.hy[i] + (S.vy[i] / v - S.hy[i]) * 0.3, hl = Math.hypot(hx, hy) + 1e-4; S.hx[i] = hx / hl; S.hy[i] = hy / hl; }
    }
  }

  function drawBirds(g, S, t, near) {
    g.beginPath();
    for (let i = 0; i < S.n; i++) {
      if ((S.sz[i] > 1.02) !== near) continue;
      const s = S.sz[i] * 2.5, x = S.x[i], y = S.y[i], hx = S.hx[i], hy = S.hy[i], w = s * (0.3 + 0.7 * Math.abs(Math.sin(t * 12 + S.ph[i]))), bx = x - hx * s * 0.6, by = y - hy * s * 0.6;
      g.moveTo(bx - hy * w, by + hx * w); g.lineTo(x + hx * s * 0.5, y + hy * s * 0.5); g.lineTo(bx + hy * w, by - hx * w);
    }
    g.stroke();
  }

  function drawFalcon(g, S, t) {
    if (!S.fOn) return;
    const a = Math.atan2(S.fy - S.fpy, S.fx - S.fpx || 0.001), live = t - S.ptrT < 2.5, flap = Math.sin(t * 9) * 3;
    g.save(); g.translate(S.fx, S.fy); g.rotate(live ? 0.2 * Math.sin(t * 2) : a);
    g.fillStyle = '#0b0610'; g.beginPath();
    g.moveTo(11, 0); g.lineTo(2, -2); g.lineTo(-6, -13 - flap); g.lineTo(-2, -2); g.lineTo(-11, -3); g.lineTo(-14, 0); g.lineTo(-11, 3); g.lineTo(-2, 2); g.lineTo(-6, 13 + flap); g.lineTo(2, 2);
    g.closePath(); g.fill(); g.restore();
  }

  function flockHud(g, S, t) {
    const wi = Math.floor(t / FCYC) % FLOCK_WORDS.length, ct = t % FCYC;
    label(g, 'MURMURATION', 22, H - 30, 11, 700, 'rgba(255,233,205,0.9)', 'left', 3);
    label(g, `${S.n.toLocaleString('en-US')} starlings, 12 neighbors each, one headline`, 22, H - 15, 10, 400, 'rgba(255,233,205,0.6)', 'left', 0.5);
    label(g, `0${wi + 1} / 0${FLOCK_WORDS.length}`, W - 22, 30, 11, 700, 'rgba(255,233,205,0.85)', 'right', 2);
    g.fillStyle = 'rgba(255,233,205,0.18)'; g.fillRect(W - 96, 38, 74, 2);
    g.fillStyle = C.amber; g.fillRect(W - 96, 38, 74 * ct / FCYC, 2);
    label(g, S.gth > 0 ? FLOCK_WORDS[wi] : 'free flight', W - 22, 54, 10, 400, 'rgba(255,233,205,0.6)', 'right', 1.5);
  }

  EX.add({
    cat: 'combo', id: 'combo-typesim-murmur', title: 'Murmuration that writes', aka: 'starling murmuration, boid headline, flocking typography, swarm lettering, predator scatter',
    tool: 'Canvas 2D (boids on a spatial grid + pixel-sampled text targets)', runs: 'CPU', mix: ['boids', 'particletext'],
    notice: 'Fifteen hundred starlings fly a dusk murmuration: each bird steers by separation, alignment and cohesion with at most 12 neighbors from a spatial grid, which gives the rolling density waves. Every 12 seconds the headline is sampled into points like particle text, the birds are sorted by x and handed the points in the same order, and a fourth steering force pours the flock into the word from left to right. A falcon (your pointer, or its own pass) punches a hole that heals as the birds return to their points.',
    use: 'title sequences, nature and travel brands, event openers, data stories about crowds',
    params: [{ key: 'count', label: 'Birds', min: 600, max: 2400, step: 100, value: 1500, restart: true }, { key: 'pull', label: 'Headline pull', min: 0.4, max: 2, step: 0.1, value: 1 }, { key: 'fear', label: 'Falcon reach', min: 40, max: 140, step: 5, value: 85, unit: ' px' }, { key: 'speed', label: 'Flight speed', min: 0.5, max: 1.8, step: 0.1, value: 1 }],
    prompt: 'Starling murmuration at dusk that writes a headline: {count} boids (separation, alignment, cohesion, at most 12 neighbors through a spatial grid) drawn as tiny flapping V shapes over a reed bed and a lake, navy to amber sky with a low sun; every 12 s sample the words FLOCK, DUSK, MURMUR into points, sort the birds by x and give them the points in order, then add a fourth steering force (strength {pull}) so the flock pours into the word, holds it for 3 s with a soft wave, and bursts apart; a falcon (the pointer) scatters every bird within {fear}, flight speed {speed}, deterministic seed.',
    setup(stage, L) {
      const g = /** @type {HTMLCanvasElement} */ (stage).getContext('2d');
      if (!flockArt) flockArt = { sky: duskSky(), reeds: duskReeds(), words: FLOCK_WORDS.map((w, i) => sampleWord(w, 90 + i)) };
      const S = Object.assign(makeFlock(Math.min(NMAX, Math.round(L.p.count))), { words: flockArt.words });
      stage.style.touchAction = 'none';
      const ptr = e => { const p = toStage(stage, e); S.px = p[0]; S.py = p[1]; S.ptrT = S.time; };
      stage.addEventListener('pointermove', ptr); stage.addEventListener('pointerdown', ptr);
      stage.addEventListener('pointerleave', () => { S.ptrT = -99; });
      return (t, dt) => {
        flockStep(S, L.p, t, Math.min(dt, 1 / 30));
        g.drawImage(flockArt.sky, 0, 0);
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = 'rgba(26,14,34,0.55)'; g.lineWidth = 0.9; drawBirds(g, S, t, false);
        g.strokeStyle = 'rgba(14,7,20,0.92)'; g.lineWidth = 1.3; drawBirds(g, S, t, true);
        drawFalcon(g, S, t);
        g.drawImage(flockArt.reeds, 0, 0);
        flockHud(g, S, t);
      };
    },
  });

  const SK_WORDS = ['WILD', 'HIDE', 'PREY'], RW = 640, RH = 360, SK_OUT = 0.55, SK_IN = 0.45, SK_STAG = 0.14, SK_RISE = 0.9, SK_FEED = [0.03, 0.029];
  const SK_KIT = [
    { name: 'ZEBRA', light: [0.95, 0.92, 0.85], dark: [0.07, 0.06, 0.07], tint: [1.0, 0.82, 0.6] },
    { name: 'LEOPARD', light: [0.9, 0.62, 0.28], dark: [0.17, 0.09, 0.05], tint: [1.0, 0.93, 0.75] },
    { name: 'TIGER', light: [0.98, 0.47, 0.13], dark: [0.05, 0.04, 0.05], tint: [1.0, 0.95, 0.85] },
  ];
  let skGL = null;

  function skInit() {
    const G = EX.G, gl = G.gl, c = mkCanvas(RW, RH);
    const mk = () => {
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, RW, RH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    };
    skGL = {
      mask: [mk(), mk()], cur: 0, c, g: c.getContext('2d'), pp: G.pingpong(RW, RH, true, true),
      seed: G.prog('uniform float uSeed; void main(){float s=step(.97,hash21(floor(vUv*uRes/3.)+uSeed)); o=vec4(1.-.5*s,.5*s,0,1);}'),
      step: G.prog(`uniform sampler2D uS,uM,uM0; uniform vec2 uIn,uOut; uniform vec3 uP; uniform float uSeed;
        void main(){vec2 px=1./uRes; vec2 c=texture(uS,vUv).rg;
        vec2 lap=-c+.2*(texture(uS,vUv+vec2(px.x,0)).rg+texture(uS,vUv-vec2(px.x,0)).rg+texture(uS,vUv+vec2(0,px.y)).rg+texture(uS,vUv-vec2(0,px.y)).rg)
          +.05*(texture(uS,vUv+px).rg+texture(uS,vUv-px).rg+texture(uS,vUv+vec2(px.x,-px.y)).rg+texture(uS,vUv+vec2(-px.x,px.y)).rg);
        vec2 fk=mix(uOut,uIn,smoothstep(.3,.7,texture(uM,vUv).r));
        float a=c.r,b=c.g,abb=a*b*b; a+=lap.r-abb+fk.x*(1.-a); b+=.5*lap.g+abb-(fk.x+fk.y)*b;
        if(uP.z>0.&&length(vUv*uRes-uP.xy)<uP.z) b=max(b,.8);
        if(abs(texture(uM,vUv).r-texture(uM0,vUv).r)>.15){float s=step(.96,hash21(floor(vUv*uRes/3.)+uSeed)); a=1.-.5*s; b=.5*s;}
        o=vec4(clamp(a,0.,1.),clamp(b,0.,1.),0,1);}`),
      show: G.prog(`uniform sampler2D uS,uM; uniform vec3 uLi,uDk,uTi;
        void main(){vec2 px=1./vec2(${RW}.,${RH}.); float b=texture(uS,vUv).g;
        float bx=texture(uS,vUv+vec2(px.x,0)).g-texture(uS,vUv-vec2(px.x,0)).g, by=texture(uS,vUv+vec2(0,px.y)).g-texture(uS,vUv-vec2(0,px.y)).g;
        vec3 n=normalize(vec3(-bx*3.,-by*3.,1.)); float l=dot(n,normalize(vec3(-.4,.5,.8)));
        float m=smoothstep(.3,.7,texture(uM,vUv).r), hair=vnoise(vUv*vec2(40.,300.)+vec2(0.,vnoise(vUv*vec2(5.,3.))*6.));
        float k=smoothstep(.2,.3,b+(hair-.5)*.06);
        vec3 col=mix(uLi*mix(vec3(1),uTi,m*.55),uDk,k); col*=.8+.25*l+(hair-.5)*.12;
        vec2 v=vUv-.5; col*=1.-dot(v,v)*.8; o=vec4(col,1);}`),
    };
  }

  function skWord(g, word, ct, start, out) {
    fitFont(g, word, 700, RH * 0.95, RW * 0.84); g.letterSpacing = '2px';
    const ch = [...word], ws = ch.map(c => g.measureText(c).width + 2), tw = ws.reduce((a, b) => a + b, 0), base = RH * 0.78, lift = RH * 0.8;
    let x = (RW - tw) / 2;
    for (let i = 0; i < ch.length; i++) {
      const k = EX.seg(ct, start + i * SK_STAG, start + i * SK_STAG + (out ? SK_OUT : SK_RISE));
      const dy = out ? EX.ease.inExpo(k) * lift : (1 - EX.ease.expo(k)) * lift;
      g.fillText(ch[i], x, base + dy); x += ws[i];
    }
    g.letterSpacing = '0px';
  }

  function skMask(R, cyc, ct) {
    const g = R.g, n = SK_WORDS.length;
    g.fillStyle = '#000'; g.fillRect(0, 0, RW, RH);
    g.save(); g.beginPath(); g.rect(0, 0, RW, RH * 0.8); g.clip();
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.filter = 'blur(2px)';
    if (cyc > 0 && ct < SK_OUT + 0.6) skWord(g, SK_WORDS[(cyc - 1) % n], ct, 0, true);
    skWord(g, SK_WORDS[cyc % n], ct, cyc > 0 ? SK_IN : 0.2, false);
    g.restore();
    R.cur = 1 - R.cur; const gl = EX.G.gl; gl.bindTexture(gl.TEXTURE_2D, R.mask[R.cur]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, R.c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }

  function skOverlay(g, P, cyc, ct) {
    const kit = SK_KIT[cyc % SK_KIT.length], a = EX.clamp01(ct * 2) * 0.92;
    g.fillStyle = 'rgba(11,11,16,0.62)'; g.fillRect(0, 0, W, 46);
    label(g, `SKIN STUDY 0${(cyc % SK_KIT.length) + 1}  ${kit.name}`, 22, 20, 11, 700, `rgba(244,239,230,${a})`, 'left', 3);
    label(g, 'Gray-Scott: spots inside the letters, stripes outside', 22, 36, 10, 400, 'rgba(244,239,230,0.65)', 'left', 0.5);
    label(g, `spots  f ${SK_FEED[0]}  k ${P.kin.toFixed(4)}`, W - 22, 20, 10, 600, 'rgba(255,176,32,0.9)', 'right', 1);
    label(g, `stripes  f ${SK_FEED[1]}  k ${P.kout.toFixed(4)}`, W - 22, 36, 10, 600, 'rgba(43,196,230,0.9)', 'right', 1);
  }

  const skMixKit = (cyc, ct) => {
    const n = SK_KIT.length, a = SK_KIT[(cyc + n - 1) % n], b = SK_KIT[cyc % n], k = cyc === 0 ? 1 : EX.ease.inOut(EX.seg(ct, 0.2, 1.6));
    const m = key => [0, 1, 2].map(i => EX.lerp(a[key][i], b[key][i], k));
    return { uLi: m('light'), uDk: m('dark'), uTi: m('tint') };
  };

  EX.add({
    cat: 'combo', id: 'combo-typesim-coral', title: 'A word hidden in animal skin', aka: 'Turing pattern type, reaction-diffusion lettering, zebra and leopard print headline, animal-print reveal, Gray-Scott regimes',
    tool: 'WebGL2 fragment shaders (Gray-Scott ping-pong in float textures, canvas-drawn letter mask)', runs: 'GPU', mix: ['reaction', 'maskreveal'],
    notice: 'One Gray-Scott reaction-diffusion covers the frame like a hide, but its feed and kill rates come from a mask: outside the letters they settle into stripes, inside into spots, so the word is written by the kind of pattern, with only a faint tint and no outline. The mask is a masked letter reveal: the old word drops out of a slot letter by letter and the new one rises in with a stagger, and wherever a letter passes, the skin is wiped and regrows from fresh seeds in the right pattern, while the palette turns from zebra to leopard to tiger. Drag to scratch new marks into the skin.',
    use: 'fashion and animal-print brands, wildlife and documentary titles, hidden-word posters, slow ambient backgrounds',
    params: [{ key: 'kin', label: 'Kill in letters (spots)', min: 0.059, max: 0.0615, step: 0.0005, value: 0.06, dec: 4 }, { key: 'kout', label: 'Kill outside (stripes)', min: 0.054, max: 0.062, step: 0.0005, value: 0.057, dec: 4 }, { key: 'rate', label: 'Growth speed', min: 4, max: 48, step: 1, value: 28, unit: ' steps/frame' }, { key: 'hold', label: 'Time per word', min: 6, max: 16, step: 1, value: 9, unit: ' s' }],
    prompt: 'A word hidden in animal skin: one Gray-Scott reaction-diffusion (640 x 360 ping-pong float textures, {rate}) fills the frame; a canvas-drawn mask of the words WILD, HIDE, PREY picks the regime, feed 0.03 and kill {kin} inside the letters for spots, feed 0.029 and kill {kout} outside for labyrinth stripes, so the word reads as a patch of spots in a striped hide, with a faint lighter tint and no outline. Every {hold} the mask runs a masked letter reveal: the old letters drop out of a slot with a stagger and the new ones rise in with ease-out-expo, and every cell a moving letter passes over is cleared and reseeded, so the hide regrows spots inside the new word and stripes where the old one was. Shade it as fur with fine hair streaks and a soft emboss, palette crossfading zebra (cream and black), leopard (gold and dark brown), tiger (orange and black); field-guide labels on a dark top bar; pointer drag scratches new marks.',
    setup(stage, L) {
      const G = EX.G; if (!G.gl) return noGL(stage);
      const ctx = /** @type {HTMLCanvasElement} */ (stage).getContext('2d');
      if (!skGL) skInit();
      const R = skGL, ptr = [0, 0, 0]; let seeded = false, maskAt = -1;
      stage.style.touchAction = 'none';
      const move = e => { const p = toStage(stage, e); ptr[0] = p[0] * RW / W; ptr[1] = (1 - p[1] / H) * RH; };
      stage.addEventListener('pointerdown', e => { move(e); ptr[2] = 6; });
      stage.addEventListener('pointermove', move);
      const up = () => { ptr[2] = 0; }; stage.addEventListener('pointerup', up); stage.addEventListener('pointerleave', up); stage.addEventListener('pointercancel', up);
      return t => {
        const P = L.p, cyc = Math.floor(t / P.hold), ct = t - cyc * P.hold;
        if (!seeded) { G.draw(R.seed, R.pp.write, { uSeed: 7 }); R.pp.swap(); seeded = true; }
        const m0 = R.mask[R.cur], fresh = ct < 2.4 || maskAt !== cyc;
        if (fresh) { skMask(R, cyc, ct); maskAt = cyc; }
        const m = R.mask[R.cur], u = { uS: null, uM: m, uM0: fresh ? m0 : m, uIn: [SK_FEED[0], P.kin], uOut: [SK_FEED[1], P.kout], uP: ptr, uSeed: (t * 61) % 997 };
        for (let i = 0; i < Math.round(P.rate); i++) { u.uS = R.pp.read; G.draw(R.step, R.pp.write, u); R.pp.swap(); }
        G.draw(R.show, null, Object.assign({ uS: R.pp.read, uM: m }, skMixKit(cyc, ct)), W, H); G.copy(ctx, W, H);
        skOverlay(ctx, P, cyc, ct);
      };
    },
  });

  const CLW = 46, CLH = 26, CLN = CLW * CLH, RINGS = 10, RSTEP = 5, POLE_Y = 66, BAN_X = 110, BAN_W = 420, REST = BAN_W / (CLW - 1), FOCAL = 900, SLIDE = 560;
  const CL_WORDS = ['MOTION', 'HOLD ON', 'LET GO'], CL_KICK = ['MOTION STUDIO PRESENTS', 'GALE FORCE 8 TONIGHT', 'SEE YOU NEXT TIME'];
  const HN = (CLW - 1) * CLH, VN = CLW * (CLH - 1);
  let clGL = null;

  function clothLinks() {
    const A = [], B = [], R = [], E1 = [], E2 = [], add = (a, b, r, e1, e2) => { A.push(a); B.push(b); R.push(r); E1.push(e1); E2.push(e2); };
    for (let j = 0; j < CLH; j++) for (let i = 0; i < CLW - 1; i++) add(j * CLW + i, j * CLW + i + 1, REST, -1, -1);
    for (let j = 0; j < CLH - 1; j++) for (let i = 0; i < CLW; i++) add(j * CLW + i, (j + 1) * CLW + i, REST, -1, -1);
    for (let j = 0; j < CLH; j++) for (let i = 0; i < CLW - 2; i++) add(j * CLW + i, j * CLW + i + 2, REST * 2, j * (CLW - 1) + i, j * (CLW - 1) + i + 1);
    for (let j = 0; j < CLH - 2; j++) for (let i = 0; i < CLW; i++) add(j * CLW + i, (j + 2) * CLW + i, REST * 2, HN + j * CLW + i, HN + (j + 1) * CLW + i);
    return { A: Uint16Array.from(A), B: Uint16Array.from(B), R: Float32Array.from(R), E1: Int32Array.from(E1), E2: Int32Array.from(E2), n: A.length, ns: HN + VN };
  }

  function bannerArt(k) {
    const c = mkCanvas(1024, 576), g = c.getContext('2d');
    g.fillStyle = C.cream; g.fillRect(0, 0, 1024, 576);
    g.fillStyle = 'rgba(120,96,70,0.05)';
    for (let y = 0; y < 576; y += 4) g.fillRect(0, y, 1024, 1.5);
    for (let x = 0; x < 1024; x += 4) g.fillRect(x, 0, 1.5, 576);
    g.fillStyle = C.navy; g.fillRect(0, 0, 1024, 56);
    for (let r = 0; r < RINGS; r++) { const x = Math.min(1004, Math.max(20, r * RSTEP / (CLW - 1) * 1024)); g.fillStyle = '#c9ccd6'; g.beginPath(); g.arc(x, 28, 13, 0, TAU); g.fill(); g.fillStyle = '#0c0b1c'; g.beginPath(); g.arc(x, 28, 7, 0, TAU); g.fill(); }
    g.fillStyle = C.coral; g.fillRect(0, 516, 1024, 60); g.fillStyle = C.amber; g.fillRect(0, 504, 1024, 6);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    label(g, CL_KICK[k], 512, 128, 30, 600, C.coral, 'center', 10);
    g.fillStyle = C.navy; fitFont(g, CL_WORDS[k], 700, 260, 880); g.fillText(CL_WORDS[k], 512, 318);
    label(g, '46 x 26 VERLET CLOTH', 512, 470, 20, 600, 'rgba(29,27,58,0.55)', 'center', 6);
    return c;
  }

  function compile(gl, vs, fs) {
    const p = gl.createProgram();
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); };
    mk(gl.VERTEX_SHADER, vs); mk(gl.FRAGMENT_SHADER, fs); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    return p;
  }

  const CL_VS = `#version 300 es
in vec3 aP; in vec3 aN; in vec2 aUv; uniform vec2 uRes; uniform float uF; out vec2 vUv; out vec3 vN; out float vZ;
void main(){float s=uF/(uF+aP.z); vec2 c=uRes*.5, p=c+(aP.xy-c)*s; vUv=aUv; vN=aN; vZ=aP.z; gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,aP.z/1500.,1.);}`;
  const CL_FS = `#version 300 es
precision highp float; in vec2 vUv; in vec3 vN; in float vZ; uniform sampler2D uTex; out vec4 o;
void main(){vec3 n=normalize(vN); vec3 c=texture(uTex,vUv).rgb; if(n.z>0.){n=-n; c=mix(c,vec3(.93,.89,.83),.6)*.86;}
vec3 ld=normalize(vec3(-.45,-.6,-.66)); float w=.5+.5*dot(n,ld), d=max(dot(n,ld),0.);
vec3 col=c*(.38+.72*w)+pow(d,24.)*.12+vec3(.04,.05,.09)*clamp(vZ/160.,0.,1.);
col*=1.+.035*sin(vUv.x*2200.)*sin(vUv.y*1300.); o=vec4(col,1);}`;

  function clothGLInit() {
    const gl = EX.G.gl, prog = compile(gl, CL_VS, CL_FS), vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = (loc, data, size, usage) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); return b; };
    const uv = new Float32Array(CLN * 2);
    for (let v = 0; v < CLN; v++) { uv[v * 2] = (v % CLW) / (CLW - 1); uv[v * 2 + 1] = Math.floor(v / CLW) / (CLH - 1); }
    const pos = buf(gl.getAttribLocation(prog, 'aP'), CLN * 12, 3, gl.DYNAMIC_DRAW), nrm = buf(gl.getAttribLocation(prog, 'aN'), CLN * 12, 3, gl.DYNAMIC_DRAW);
    buf(gl.getAttribLocation(prog, 'aUv'), uv, 2, gl.STATIC_DRAW);
    const ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, (CLW - 1) * (CLH - 1) * 12, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(null);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    clGL = { prog, vao, pos, nrm, tex, links: clothLinks(), art: CL_WORDS.map((w, i) => bannerArt(i)), bg: clothBackdrop(), uRes: gl.getUniformLocation(prog, 'uRes'), uF: gl.getUniformLocation(prog, 'uF'), uTex: gl.getUniformLocation(prog, 'uTex') };
  }

  function clothBackdrop() {
    const c = mkCanvas(W, H), g = c.getContext('2d'), r = EX.rng(21);
    g.fillStyle = stops(g.createLinearGradient(0, 0, 0, H), [[0, '#a9c6da'], [0.55, '#e3e2da'], [1, '#f1e4d0']]); g.fillRect(0, 0, W, H);
    g.fillStyle = stops(g.createRadialGradient(540, 40, 0, 540, 40, 260), [[0, 'rgba(255,246,226,0.9)'], [1, 'rgba(255,246,226,0)']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * W, 30 + r() * 120, 60 + r() * 120, 6 + r() * 10, 0, 0, TAU); g.fill(); }
    const city = (base, hMin, hMax, col, win) => {
      let x = -10;
      for (let i = 0; i < 60 && x < W + 10; i++) {
        const w = 22 + r() * 46, h = hMin + r() * (hMax - hMin); g.fillStyle = col; g.fillRect(x, base - h, w, h + 40);
        if (win) { g.fillStyle = win; for (let y = base - h + 8; y < base - 6; y += 9) for (let wx = x + 5; wx < x + w - 6; wx += 8) if (r() < 0.5) g.fillRect(wx, y, 3, 4); }
        x += w + r() * 6;
      }
    };
    city(H, 60, 190, '#b8bfce', null); city(H, 30, 120, '#959db3', 'rgba(255,240,210,0.35)');
    g.fillStyle = stops(g.createLinearGradient(0, 0, 18, 0), [[0, '#6e7487'], [0.4, '#d8dbe3'], [1, '#585e70']]);
    g.fillRect(84, POLE_Y - 18, 9, H); g.fillRect(547, POLE_Y - 18, 9, H);
    g.fillStyle = stops(g.createLinearGradient(0, POLE_Y - 4, 0, POLE_Y + 4), [[0, '#e9ebf0'], [0.5, '#9aa0ae'], [1, '#4f5464']]); g.fillRect(80, POLE_Y - 3.5, 480, 7);
    g.fillStyle = C.amber; g.beginPath(); g.arc(88.5, POLE_Y - 22, 7, 0, TAU); g.arc(551.5, POLE_Y - 22, 7, 0, TAU); g.fill();
    return c;
  }

  function clothReset(S, word) {
    const p = S.p;
    for (let v = 0; v < CLN; v++) { const i = v % CLW, j = Math.floor(v / CLW); p[v * 3] = BAN_X - SLIDE + i * REST; p[v * 3 + 1] = POLE_Y + 4 + j * REST; p[v * 3 + 2] = (j * 0.7) * Math.sin(i * 0.5); }
    S.o.set(p); S.alive.fill(1); S.pin.fill(0); S.ringOn.fill(1);
    for (let k = 0; k < RINGS; k++) S.pin[k * RSTEP] = 1;
    S.word = word; S.life = 0; S.tornAt = -1; S.grab = -1; S.dirty = true;
    const gl = EX.G.gl; gl.bindTexture(gl.TEXTURE_2D, clGL.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, clGL.art[word % CL_WORDS.length]); gl.generateMipmap(gl.TEXTURE_2D);
  }

  function clothNormals(S) {
    const p = S.p, n = S.n;
    for (let v = 0; v < CLN; v++) {
      const i = v % CLW, j = Math.floor(v / CLW), l = (i > 0 ? v - 1 : v) * 3, r = (i < CLW - 1 ? v + 1 : v) * 3, u = (j > 0 ? v - CLW : v) * 3, d = (j < CLH - 1 ? v + CLW : v) * 3;
      const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2];
      const nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax, ln = Math.hypot(nx, ny, nz) + 1e-6;
      n[v * 3] = nx / ln; n[v * 3 + 1] = ny / ln; n[v * 3 + 2] = nz / ln;
    }
  }

  function clothDirector(S, P, t, d) {
    S.life += d;
    if (S.grab >= 0 && S.life > 9) S.life = 9;
    if (S.tornAt > 0 && S.grab < 0 && S.life < 11.9 && S.life - S.tornAt > 2.4) S.life = 11.9;
    const life = S.life;
    S.storm = EX.seg(life, 10.4, 12);
    for (let k = 0; k < RINGS; k++) {
      const v = k * RSTEP;
      if (S.ringOn[k] && life > 12 + k * 0.2) { S.ringOn[k] = 0; if (S.grab !== v) S.pin[v] = 0; }
      if (!S.ringOn[k] || S.grab === v) continue;
      const delay = (RINGS - 1 - k) * 0.07, x = BAN_X + v * REST - SLIDE * (1 - EX.ease.out(EX.seg(life, delay, delay + 1.7)));
      S.o[v * 3] = S.p[v * 3]; S.o[v * 3 + 1] = S.p[v * 3 + 1]; S.o[v * 3 + 2] = S.p[v * 3 + 2];
      S.p[v * 3] = x; S.p[v * 3 + 1] = POLE_Y + 4; S.p[v * 3 + 2] = 0;
    }
    if (life > 16.5) clothReset(S, S.word + 1);
    S.gust = P.wind * (0.35 + 1.3 * Math.pow(EX.noise(t * 0.4, 3.1), 2.2)) * (1 + 2.4 * S.storm);
    S.windPhase += S.gust * d * 300;
  }

  function clothStep(S, P, t, d) {
    const p = S.p, o = S.o, n = S.n, h2 = d * d, grav = 900 * P.weight, wy = -0.1 - 0.6 * S.storm, wz = 1, wx = 0.5 + 0.6 * S.storm;
    clothNormals(S);
    for (let v = 0; v < CLN; v++) {
      if (S.pin[v]) continue;
      const q = v * 3, x = p[q], y = p[q + 1], z = p[q + 2];
      const local = S.gust * (0.4 + 1.1 * EX.noise(x * 0.006 - t * 1.4, y * 0.008, t * 0.35));
      const wn = (n[q] * wx + n[q + 1] * wy + n[q + 2] * wz) * local * 520;
      let ax = n[q] * wn + wx * local * 70, ay = grav + n[q + 1] * wn + wy * local * 70, az = n[q + 2] * wn + wz * local * 70;
      if (S.puff[2] > 0) { const dx = x - S.puff[0], dy = y - S.puff[1], dd = Math.hypot(dx, dy); if (dd < 130) { const s = (1 - dd / 130) * S.puff[2] * 9000; ax += dx / (dd + 1) * s * 0.4; ay += dy / (dd + 1) * s * 0.4; az += s; } }
      p[q] = x + (x - o[q]) * 0.988 + ax * h2; p[q + 1] = y + (y - o[q + 1]) * 0.988 + ay * h2; p[q + 2] = z + (z - o[q + 2]) * 0.988 + az * h2;
      o[q] = x; o[q + 1] = y; o[q + 2] = z;
    }
    S.puff[2] = Math.max(0, S.puff[2] - d * 4);
    if (S.grab >= 0) { const q = S.grab * 3; o[q] = p[q]; o[q + 1] = p[q + 1]; o[q + 2] = p[q + 2]; p[q] += (S.gx - p[q]) * 0.6; p[q + 1] += (S.gy - p[q + 1]) * 0.6; p[q + 2] *= 0.8; }
    clothSolve(S, P, S.life > 2.6 && S.life < 12);
  }

  function clothSolve(S, P, tearOn) {
    const Lk = clGL.links, p = S.p, it = Math.max(1, Math.min(16, Math.round(P.iters))), lim = P.tear, al = S.alive, pin = S.pin;
    let torn = false;
    for (let r = 0; r < it; r++) {
      for (let e = 0; e < Lk.n; e++) {
        if (!al[e]) continue;
        const ia = Lk.A[e], ib = Lk.B[e], a = ia * 3, b = ib * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
        const dl = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6, rest = Lk.R[e], st = e < Lk.ns;
        if (st && tearOn && dl > rest * lim) { al[e] = 0; torn = true; continue; }
        const wa = pin[ia] ? 0 : 1, wb = pin[ib] ? 0 : 1; if (!(wa + wb)) continue;
        const k = (st ? 1 : 0.3) * (dl - rest) / (dl * (wa + wb));
        p[a] += dx * k * wa; p[a + 1] += dy * k * wa; p[a + 2] += dz * k * wa;
        p[b] -= dx * k * wb; p[b + 1] -= dy * k * wb; p[b + 2] -= dz * k * wb;
      }
    }
    if (!torn) return;
    for (let e = Lk.ns; e < Lk.n; e++) if (al[e] && (!al[Lk.E1[e]] || !al[Lk.E2[e]])) al[e] = 0;
    S.dirty = true; S.tornAt = S.life;
  }

  function clothIndices(S) {
    const al = S.alive, idx = S.idx; let k = 0;
    for (let j = 0; j < CLH - 1; j++) for (let i = 0; i < CLW - 1; i++) {
      const v1 = HN + j * CLW + i;
      if (!(al[j * (CLW - 1) + i] && al[(j + 1) * (CLW - 1) + i] && al[v1] && al[v1 + 1])) continue;
      const a = j * CLW + i; idx[k++] = a; idx[k++] = a + 1; idx[k++] = a + CLW; idx[k++] = a + 1; idx[k++] = a + CLW + 1; idx[k++] = a + CLW;
    }
    S.idxN = k; S.dirty = false;
    const gl = EX.G.gl; gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, idx, 0, k);
  }

  function clothRender(S) {
    const gl = EX.G.gl, R = clGL;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, EX.G.canvas.width, EX.G.canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    gl.useProgram(R.prog); gl.bindVertexArray(R.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.pos); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.nrm); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.n);
    if (S.dirty) clothIndices(S);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.tex); gl.uniform1i(R.uTex, 0); gl.uniform2f(R.uRes, W, H); gl.uniform1f(R.uF, FOCAL);
    gl.drawElements(gl.TRIANGLES, S.idxN, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null);
  }

  function clothWind(g, S) {
    const r = EX.rng(4), a = Math.min(0.5, 0.12 + S.gust * 0.14);
    g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 1.2; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i < 26; i++) {
      const y = 20 + r() * (H - 60), sp = 0.6 + r() * 0.8, len = 24 + r() * 50 * Math.min(2, S.gust), x = ((r() * 900 + S.windPhase * sp) % (W + 200)) - 100;
      g.moveTo(x, y); g.quadraticCurveTo(x + len * 0.5, y - 3 - r() * 4, x + len, y + 1);
    }
    g.stroke();
  }

  function clothFront(g, S) {
    const p = S.p;
    for (let k = 0; k < RINGS; k++) {
      const q = k * RSTEP * 3, s = FOCAL / (FOCAL + p[q + 2]), x = W / 2 + (p[q] - W / 2) * s, y = H / 2 + (p[q + 1] - H / 2) * s;
      if (x < -20 || x > W + 20 || y > H + 20) continue;
      g.strokeStyle = '#4f5464'; g.lineWidth = 3.2; g.beginPath(); g.ellipse(x, y - 4, 4.5 * s, 7 * s, 0, 0, TAU); g.stroke();
      g.strokeStyle = '#e4e6ec'; g.lineWidth = 1.3; g.beginPath(); g.ellipse(x, y - 4, 4.5 * s, 7 * s, 0, Math.PI * 1.1, Math.PI * 1.8); g.stroke();
    }
    label(g, 'GUST', 22, H - 18, 10, 700, 'rgba(29,27,58,0.75)', 'left', 2.5);
    for (let i = 0; i < 12; i++) { g.fillStyle = i < S.gust * 4 ? (i > 8 ? C.coral : C.navy) : 'rgba(29,27,58,0.15)'; g.fillRect(64 + i * 7, H - 26, 4, 9); }
    if (S.tornAt > 0 && S.life < 12) label(g, 'TORN, RE-HANGING', W - 22, H - 18, 10, 700, C.coral, 'right', 2.5);
  }

  function clothPointer(stage, S) {
    stage.style.touchAction = 'none';
    stage.addEventListener('pointerdown', e => {
      const q = toStage(stage, e); let best = -1, bd = 34 * 34;
      for (let v = 0; v < CLN; v++) { const s = FOCAL / (FOCAL + S.p[v * 3 + 2]), dx = W / 2 + (S.p[v * 3] - W / 2) * s - q[0], dy = H / 2 + (S.p[v * 3 + 1] - H / 2) * s - q[1], d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; best = v; } }
      S.gx = q[0]; S.gy = q[1];
      if (best >= 0) { S.grab = best; S.pin[best] = 2; } else { S.puff[0] = q[0]; S.puff[1] = q[1]; S.puff[2] = 1; }
    });
    stage.addEventListener('pointermove', e => { const q = toStage(stage, e); S.gx = q[0]; S.gy = q[1]; });
    const up = () => { if (S.grab < 0) return; const v = S.grab, k = v / RSTEP; S.pin[v] = v < CLW && v % RSTEP === 0 && S.ringOn[k] ? 1 : 0; S.grab = -1; };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('pointerleave', up);
  }

  EX.add({
    cat: 'combo', id: 'combo-typesim-banner', title: 'Banner that tears in the wind', aka: 'cloth banner type, tearing verlet cloth, wind-blown headline, printed fabric simulation, flag rip',
    tool: 'JavaScript Verlet cloth (3D, with tearing) rendered as a lit WebGL2 mesh with a canvas-printed texture', runs: 'GPU', mix: ['cloth2d', 't2-flag'],
    notice: 'A printed banner hangs by ten rings from a rod. The Verlet cloth from the cloth card runs in 3D here, and the wind pushes each point along its own normal, so the fabric billows and flaps instead of only swinging; the headline is the texture of the cloth mesh, as on the flag card, so it folds, catches the light and shows through mirrored on the back. Drag the cloth to pull it: a link stretched past the tear limit breaks, the banner rips, then the rings pop off, the wind takes it away and the next banner slides in along the rod.',
    use: 'event and sale announcements, sports and festival titles, playful 404 pages, product launches with a reveal',
    params: [{ key: 'wind', label: 'Wind', min: 0, max: 2, step: 0.05, value: 1 }, { key: 'tear', label: 'Tear limit', min: 1.4, max: 4, step: 0.1, value: 2.2, unit: 'x' }, { key: 'weight', label: 'Fabric weight', min: 0.4, max: 2, step: 0.1, value: 1 }, { key: 'iters', label: 'Solver passes', min: 2, max: 16, step: 1, value: 8 }],
    prompt: 'A printed cloth banner as a 46 x 26 Verlet cloth in 3D: structural and bend links, {iters} solver passes, fabric weight {weight}, hung by ten rings from a metal rod between two posts over a hazy morning skyline; wind {wind} with traveling gust pockets pushes every point along its normal so the cloth billows and flaps; the headline (MOTION, HOLD ON, LET GO, with a small kicker line, navy hem with grommets, coral bottom band) is a canvas texture on the WebGL2 mesh, lit with wrap lighting and a faded mirror print on the back; the pointer grabs and drags the cloth, a link stretched past {tear} its rest length breaks so the banner rips; then a storm builds, the rings pop off one by one, the wind takes the banner away and the next one slides in along the rod with a stagger; wind streaks and a gust meter.',
    setup(stage, L) {
      const G = EX.G; if (!G.gl) return noGL(stage);
      const ctx = /** @type {HTMLCanvasElement} */ (stage).getContext('2d');
      if (!clGL) clothGLInit();
      const S = { p: new Float32Array(CLN * 3), o: new Float32Array(CLN * 3), n: new Float32Array(CLN * 3), alive: new Uint8Array(clGL.links.n), pin: new Uint8Array(CLN), ringOn: new Uint8Array(RINGS), idx: new Uint16Array((CLW - 1) * (CLH - 1) * 6), idxN: 0, dirty: true, word: 0, life: 0, tornAt: -1, grab: -1, gx: 0, gy: 0, puff: new Float32Array(3), storm: 0, gust: 0, windPhase: 0 };
      clothReset(S, 0); clothPointer(stage, S);
      return (t, dt) => {
        const d = Math.min(dt, 1 / 30);
        clothDirector(S, L.p, t, d); clothStep(S, L.p, t, d); clothRender(S);
        ctx.drawImage(clGL.bg, 0, 0); clothWind(ctx, S);
        ctx.drawImage(G.canvas, 0, 0, G.canvas.width, G.canvas.height, 0, 0, W, H);
        clothFront(ctx, S);
      };
    },
  });
})();
