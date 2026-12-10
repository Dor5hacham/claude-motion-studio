/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Growth combo cards: a signature that grows a flowering canopy, a line-drawn skyline overgrown by L-system plants, and differential-growth coral lit inside a letter.
(function () {
  const { C, ease, seg, lerp, rng, clamp01 } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  function pointer(stage) {
    const P = { x: W / 2, y: H / 2, down: false, inside: false, clicks: 0, onDown: null, onMove: null };
    const at = e => { const r = stage.getBoundingClientRect(); P.x = (e.clientX - r.left) * stage.width / r.width; P.y = (e.clientY - r.top) * stage.height / r.height; };
    stage.onpointerdown = e => { at(e); P.down = true; P.inside = true; P.clicks++; stage.setPointerCapture(e.pointerId); if (P.onDown) P.onDown(); };
    stage.onpointermove = e => { at(e); P.inside = true; if (P.onMove) P.onMove(); };
    stage.onpointerup = e => { P.down = false; if (e.pointerType !== 'mouse') P.inside = false; };
    stage.onpointercancel = () => { P.down = false; P.inside = false; };
    stage.onpointerleave = () => { if (!P.down) P.inside = false; };
    return P;
  }

  function layer() { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }

  function colonizer(NA, MAXN) {
    const CS = 20, GW = Math.ceil(W / CS), GH = Math.ceil(H / CS);
    const o = {
      na: 0, n: 0, steps: 0, ax: new Float32Array(NA), ay: new Float32Array(NA), alive: new Uint8Array(NA),
      x: new Float32Array(MAXN), y: new Float32Array(MAXN), par: new Int32Array(MAXN), desc: new Int32Array(MAXN),
      gen: new Uint16Array(MAXN), kids: new Uint16Array(MAXN), born: new Int32Array(MAXN), seen: new Uint8Array(MAXN),
      reset: null, attr: null, node: null, step: null,
    };
    const sx = new Float32Array(MAXN), sy = new Float32Array(MAXN), cnt = new Uint16Array(MAXN), head = new Int32Array(GW * GH), nxt = new Int32Array(MAXN);
    o.reset = () => { o.na = 0; o.n = 0; o.steps = 0; };
    o.attr = (x, y) => { if (o.na >= NA) return false; o.ax[o.na] = x; o.ay[o.na] = y; o.alive[o.na++] = 1; return true; };
    o.node = (x, y, p) => {
      if (o.n >= MAXN) return -1;
      const i = o.n++; o.x[i] = x; o.y[i] = y; o.par[i] = p; o.desc[i] = 0; o.kids[i] = 0; o.seen[i] = 0; o.born[i] = o.steps; o.gen[i] = p < 0 ? 0 : o.gen[p] + 1;
      for (let a = p, k = 0; a >= 0 && k < MAXN; a = o.par[a], k++) o.desc[a]++;
      if (p >= 0) o.kids[p]++;
      return i;
    };
    o.step = (D, KILL, STEP, r) => {
      head.fill(-1);
      for (let i = 0; i < o.n; i++) { const c = clamp((o.y[i] / CS) | 0, 0, GH - 1) * GW + clamp((o.x[i] / CS) | 0, 0, GW - 1); nxt[i] = head[c]; head[c] = i; sx[i] = 0; sy[i] = 0; cnt[i] = 0; }
      const D2 = D * D, rc = Math.ceil(D / CS); let grew = 0;
      for (let a = 0; a < o.na; a++) {
        if (!o.alive[a]) continue;
        const px = o.ax[a], py = o.ay[a], gx = (px / CS) | 0, gy = (py / CS) | 0; let best = -1, bd = D2;
        for (let oy = -rc; oy <= rc; oy++) {
          const yy = gy + oy; if (yy < 0 || yy >= GH) continue;
          for (let ox = -rc; ox <= rc; ox++) {
            const xx = gx + ox; if (xx < 0 || xx >= GW) continue;
            for (let j = head[yy * GW + xx], q = 0; j >= 0 && q < MAXN; j = nxt[j], q++) { const dx = px - o.x[j], dy = py - o.y[j], d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; best = j; } }
          }
        }
        if (best < 0) continue;
        if (bd < KILL * KILL) { o.alive[a] = 0; continue; }
        const d = Math.sqrt(bd); sx[best] += (px - o.x[best]) / d; sy[best] += (py - o.y[best]) / d; cnt[best]++;
      }
      const n0 = o.n;
      for (let i = 0; i < n0; i++) {
        if (!cnt[i]) continue;
        const l = Math.hypot(sx[i], sy[i]); if (l < 0.2) continue;
        const a = Math.atan2(sy[i], sx[i]) + (EX.noise(o.x[i] * 0.035, o.y[i] * 0.035, 3.7) - 0.5) * 1.6 + (r() - 0.5) * 0.3;
        if (o.node(o.x[i] + Math.cos(a) * STEP, o.y[i] + Math.sin(a) * STEP, i) >= 0) grew++;
      }
      o.steps++; return grew;
    };
    return o;
  }

  function paperLayer() {
    const c = layer(), x = c.getContext('2d'), r = rng(5);
    x.fillStyle = C.paper; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 3000; i++) { x.fillStyle = r() < 0.5 ? 'rgba(90,64,40,0.06)' : 'rgba(255,255,255,0.22)'; x.fillRect(r() * W, r() * H, 1 + r() * 1.6, 1); }
    x.strokeStyle = 'rgba(29,27,58,0.16)'; x.lineWidth = 1; x.setLineDash([2, 5]); x.beginPath(); x.moveTo(92, 312.5); x.lineTo(W - 92, 312.5); x.stroke(); x.setLineDash([]);
    x.fillStyle = 'rgba(29,27,58,0.35)'; x.font = '500 13px Bahnschrift, Segoe UI'; x.fillText('x', 78, 316);
    const v = x.createRadialGradient(W / 2, H / 2, 140, W / 2, H / 2, 430); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(96,64,32,0.24)');
    x.fillStyle = v; x.fillRect(0, 0, W, H);
    return c;
  }

  function makeSignature(S) {
    const r = rng(S.seed * 13 + 1), K = 6 + Math.floor(r() * 3), adv = 330 / K, y0 = 236, PER = 44, X = S.sx, Y = S.sy, LIFT = S.lift;
    for (let k = 0; k < K; k++) S.hk[k] = k === 0 ? 82 + r() * 14 : (r() < 0.3 ? 48 + r() * 16 : (r() < 0.13 ? -(30 + r() * 10) : 15 + r() * 9));
    let m = 0;
    for (let i = 0; i < 12; i++) { X[m] = -30 + i * 2.5; Y[m] = y0 + 12 - i; LIFT[m] = i === 0 ? 1 : 0; m++; }
    for (let i = 1; i <= K * PER && m < S.NS - 120; i++) {
      const k = Math.floor((i - 1) / PER), u = i / PER * TAU, hk = S.hk[k], rr = adv * (k === 0 ? 0.95 : 0.42 + Math.abs(hk) / 150);
      const yy = y0 - hk * (1 - Math.cos(u)) / 2;
      X[m] = adv * i / PER + rr * Math.sin(u) + (y0 - yy) * 0.36; Y[m] = yy; LIFT[m] = 0; m++;
    }
    const xe = X[m - 1], ux = -36 + r() * 20;
    for (let i = 0; i <= 50; i++) { const f = i / 50, a = 1 - f; X[m] = a * a * ux + 2 * a * f * (xe * 0.45) + f * f * (xe + 40); Y[m] = a * a * (y0 + 48) + 2 * a * f * (y0 + 66) + f * f * (y0 + 24); LIFT[m] = i === 0 ? 1 : 0; m++; }
    const dk = 1 + Math.floor(r() * (K - 1)), dx = adv * (dk + 0.5) + 6, dy = y0 - Math.max(30, S.hk[dk] + 18);
    for (let i = 0; i < 4; i++) { X[m] = dx + i * 1.2; Y[m] = dy + i * 0.8; LIFT[m] = i === 0 ? 1 : 0; m++; }
    let lo = 1e9, hi = -1e9;
    for (let i = 0; i < m; i++) { lo = Math.min(lo, X[i]); hi = Math.max(hi, X[i]); }
    const sh = W / 2 - (lo + hi) / 2;
    for (let i = 0; i < m; i++) X[i] += sh;
    return m;
  }

  function penTimes(S, m) {
    let t = 0, pa = 0; S.st[0] = 0;
    for (let i = 1; i < m; i++) {
      if (S.lift[i]) { t += 0.3; S.st[i] = t; pa = Math.atan2(S.sy[i + 1] - S.sy[i], S.sx[i + 1] - S.sx[i]); continue; }
      const dx = S.sx[i] - S.sx[i - 1], dy = S.sy[i] - S.sy[i - 1], ds = Math.hypot(dx, dy) || 0.01, a = Math.atan2(dy, dx);
      let da = Math.abs(a - pa); if (da > Math.PI) da = TAU - da; pa = a;
      t += ds / (150 + 380 / (1 + da / ds * 26)); S.st[i] = t;
    }
    return t;
  }

  function feed(S, x, y, lift) {
    if (lift || !S.has) { S.has = true; S.lx = x; S.ly = y; S.sArc = 0; S.w = 1; return; }
    const dx = x - S.lx, dy = y - S.ly, ds = Math.hypot(dx, dy); if (ds < 0.6) return;
    const down = clamp01(dy / ds), w = lerp(S.w, 1 + 2.8 * Math.pow(down, 0.8), 0.3);
    S.ig.beginPath(); S.ig.moveTo(S.lx, S.ly); S.ig.lineTo(x, y); S.ig.lineWidth = 1.35 * w * Math.min(1, 0.4 + S.sArc / 26); S.ig.stroke(); S.w = w;
    const tx = dx / ds, ty = dy / ds; let nx = -ty, ny = tx; if (ny > 0) { nx = -nx; ny = -ny; }
    S.rootAcc += ds; S.attrAcc += ds * S.L.p.spread / 46; S.arc += ds; S.sArc += ds;
    for (let k = 0; k < 16 && S.rootAcc >= 7; k++) { S.rootAcc -= 7; const f = S.rootAcc / ds; S.co.node(x - dx * f, y - dy * f, -1); }
    const loc = S.L.p.spread * (0.4 + 1.2 * EX.noise(S.arc * 0.008, S.seed * 0.37));
    for (let k = 0; k < 60 && S.attrAcc >= 1; k++) {
      S.attrAcc -= 1; const f = S.r(), up = S.r() < 0.76, d = 8 + (up ? loc : loc * 0.45) * Math.pow(S.r(), 0.8), j = (S.r() - 0.5) * 26, sd = up ? 1 : -1;
      const ax = x - dx * f + nx * d * sd + tx * j, ay = y - dy * f + ny * d * sd + ty * j;
      if (ax > 12 && ax < W - 12 && ay > 30 && ay < 322) S.co.attr(ax, ay);
    }
    S.lx = x; S.ly = y;
  }

  function sigReset(S, user) {
    S.co.reset(); S.F.n = 0; S.LV.n = 0; S.ig.clearRect(0, 0, W, H); S.has = false; S.arc = 0; S.rootAcc = 0; S.attrAcc = 0; S.acc = 0;
    S.seed = 11 + S.cyc * 7 + S.user * 3; S.r = rng(S.seed); S.si = 0; S.auto = !user; S.t0 = S.clock; S.lt = 0;
    if (!user) { S.m = makeSignature(S); S.dur = penTimes(S, S.m); }
  }

  function addLeaf(S, i) {
    const co = S.co, p = co.par[i], LV = S.LV; if (p < 0 || LV.n >= LV.x.length) return;
    const a = Math.atan2(co.y[i] - co.y[p], co.x[i] - co.x[p]) + (S.r() < 0.5 ? 1 : -1) * (0.6 + 0.5 * S.r());
    LV.x[LV.n] = co.x[i]; LV.y[LV.n] = co.y[i]; LV.a[LV.n] = a; LV.b[LV.n] = S.clock; LV.s[LV.n] = 0.75 + S.r() * 0.5; LV.n++;
  }

  function bloomScan(S) {
    const co = S.co, F = S.F;
    for (let i = 0; i < co.n && F.n < F.x.length; i++) {
      if (co.seen[i] || co.par[i] < 0 || co.kids[i] > 0 || co.steps - co.born[i] < 14 || co.gen[i] < 5) continue;
      co.seen[i] = 1; if (S.r() > 0.34) continue;
      F.x[F.n] = co.x[i]; F.y[F.n] = co.y[i]; F.a[F.n] = S.r() * TAU; F.b[F.n] = S.clock; F.s[F.n] = 0.7 + S.r() * 0.6; F.c[F.n] = Math.floor(S.r() * 3); F.n++;
    }
  }

  function sigGrow(S, dt) {
    const co = S.co, p = S.L.p; S.acc = Math.min(4, S.acc + dt * p.rate);
    for (let k = 0; k < 4 && S.acc >= 1; k++) {
      S.acc -= 1; const n0 = co.n; co.step(p.reach, 7, 3.2, S.r);
      for (let i = n0; i < co.n; i++) if (co.gen[i] % 6 === 3 && S.r() < 0.5) addLeaf(S, i);
      if (co.steps % 5 === 0) bloomScan(S);
    }
  }

  const WB = [0.45, 0.65, 0.9, 1.25, 1.7, 2.3];
  function drawBranches(g, co, bk) {
    for (let i = 0; i < co.n; i++) bk[i] = Math.min(5, (Math.log2(co.desc[i] + 1) * 0.8) | 0);
    g.lineCap = 'round'; g.strokeStyle = '#2b2236';
    for (let b = 0; b < WB.length; b++) {
      g.beginPath();
      for (let i = 0; i < co.n; i++) { const p = co.par[i]; if (p < 0 || bk[i] !== b) continue; g.moveTo(co.x[p], co.y[p]); g.lineTo(co.x[i], co.y[i]); }
      g.lineWidth = WB[b]; g.stroke();
    }
  }

  function drawLeaves(g, S) {
    const LV = S.LV;
    for (let c = 0; c < 2; c++) {
      g.beginPath();
      for (let i = c; i < LV.n; i += 2) {
        const s = ease.back(clamp01((S.clock - LV.b[i]) / 0.6)) * LV.s[i]; if (s <= 0.02) continue;
        const a = LV.a[i] + Math.sin(S.clock * 1.4 + i * 0.7) * 0.06, rx = 5 * s, cx = LV.x[i] + Math.cos(a) * rx, cy = LV.y[i] + Math.sin(a) * rx;
        g.moveTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * rx); g.ellipse(cx, cy, rx, 1.9 * s, a, 0, TAU);
      }
      g.fillStyle = c ? '#6d9a6c' : '#4f7d5b'; g.fill();
    }
  }

  function flowerAt(S, i, lt) {
    const F = S.F, pop = ease.back(clamp01((S.clock - F.b[i]) / 0.7)); if (pop <= 0.01) return false;
    const tf = lt - (S.FALL + F.x[i] / W * 1.8 + (i % 7) * 0.09);
    S.fx = F.x[i]; S.fy = F.y[i]; S.fa = F.a[i] + Math.sin(S.clock * 1.6 + i) * 0.08; S.fs = pop * F.s[i] * S.L.p.bloom;
    if (tf > 0) { S.fx += Math.sin(tf * 2.3 + i) * 16 + tf * 26; S.fy += 22 * tf + 30 * tf * tf; S.fa += tf * 2.4; }
    return S.fy < H + 12;
  }

  const PET = [C.coral, '#f2907a', C.amber];
  function drawFlowers(g, S, lt) {
    const F = S.F;
    for (let c = 0; c < 4; c++) {
      g.beginPath();
      for (let i = 0; i < F.n; i++) {
        if ((c < 3 && F.c[i] !== c) || !flowerAt(S, i, lt)) continue;
        const s = S.fs;
        if (c === 3) { g.moveTo(S.fx + s * 0.28, S.fy); g.arc(S.fx, S.fy, s * 0.28, 0, TAU); continue; }
        for (let k = 0; k < 5; k++) { const a = S.fa + k * TAU / 5, cx = S.fx + Math.cos(a) * s * 0.62, cy = S.fy + Math.sin(a) * s * 0.62; g.moveTo(cx + Math.cos(a) * s * 0.6, cy + Math.sin(a) * s * 0.6); g.ellipse(cx, cy, s * 0.6, s * 0.36, a, 0, TAU); }
      }
      g.fillStyle = c < 3 ? PET[c] : C.navy; g.fill();
    }
  }

  function sigDraw(S, g) {
    const lt = S.lt, co = S.co, fade = 1 - ease.inOut(seg(lt, S.LOOP - 2.4, S.LOOP - 0.4));
    g.globalAlpha = 1; g.drawImage(S.paper, 0, 0);
    g.globalAlpha = fade; drawBranches(g, co, S.bk); drawLeaves(g, S); g.drawImage(S.ink, 0, 0);
    g.globalAlpha = 1; drawFlowers(g, S, lt);
    if (S.auto && S.si > 0 && S.si < S.m) { g.fillStyle = 'rgba(29,27,58,0.18)'; g.beginPath(); g.arc(S.lx + 3, S.ly + 4, 5, 0, TAU); g.fill(); g.fillStyle = C.navy; g.beginPath(); g.arc(S.lx, S.ly, 2.8, 0, TAU); g.fill(); }
    g.fillStyle = C.navy; g.globalAlpha = 0.55 * fade; g.font = '500 11px Cascadia Mono, Consolas, monospace';
    g.fillText(`${co.n} nodes  /  ${S.LV.n} leaves  /  ${S.F.n} blooms`, 18, 344);
    g.globalAlpha = (S.user ? 0 : 0.5) * ease.out(seg(lt, 1, 2)); g.textAlign = 'right'; g.font = '600 12px Bahnschrift, Segoe UI'; g.fillText('DRAG TO SIGN', W - 18, 26); g.textAlign = 'left';
    g.globalAlpha = 1;
  }

  function signatureSetup(stage, L) {
    const g = stage.getContext('2d'), NS = 1400, NF = 360, NL = 900, ink = layer();
    const S = {
      L, co: colonizer(3600, 7000), ink, ig: ink.getContext('2d'), paper: paperLayer(), bk: new Uint8Array(7000), r: rng(3), seed: 0, cyc: 0, t0: 0, clock: 0, lt: 0,
      sx: new Float32Array(NS), sy: new Float32Array(NS), st: new Float32Array(NS), lift: new Uint8Array(NS), hk: new Float32Array(12), NS, m: 0, si: 0, dur: 0,
      auto: true, has: false, lx: 0, ly: 0, w: 1, arc: 0, sArc: 0, rootAcc: 0, attrAcc: 0, acc: 0, FALL: 15.5, LOOP: 22, user: 0, fx: 0, fy: 0, fa: 0, fs: 0,
      F: { n: 0, x: new Float32Array(NF), y: new Float32Array(NF), a: new Float32Array(NF), b: new Float32Array(NF), s: new Float32Array(NF), c: new Uint8Array(NF) },
      LV: { n: 0, x: new Float32Array(NL), y: new Float32Array(NL), a: new Float32Array(NL), b: new Float32Array(NL), s: new Float32Array(NL) },
      P: pointer(stage),
    };
    S.ig.strokeStyle = C.navy; S.ig.lineCap = 'round'; S.ig.lineJoin = 'round';
    stage.style.touchAction = 'none';
    S.P.onDown = () => { S.user++; if (S.lt > 10.5 || S.co.n > 5200 || S.co.na > 3000) sigReset(S, true); S.auto = false; feed(S, S.P.x, S.P.y, true); };
    S.P.onMove = () => { if (S.P.down) feed(S, S.P.x, S.P.y, false); };
    sigReset(S, false);
    return (t, dt) => {
      S.clock = t; if (S.P.down) S.t0 += dt;
      if (t - S.t0 >= S.LOOP) { S.cyc++; sigReset(S, false); }
      S.lt = t - S.t0;
      for (let k = 0; S.auto && k < 200 && S.si < S.m && S.st[S.si] <= S.lt - 0.5; k++) { feed(S, S.sx[S.si], S.sy[S.si], S.lift[S.si] === 1 || S.si === 0); S.si++; }
      if (S.lt < S.FALL) sigGrow(S, dt);
      sigDraw(S, g);
    };
  }

  EX.add({
    cat: 'combo', id: 'combo-growth-signature', title: 'A signature that grows a garden', aka: 'signature bloom, handwriting to branches, space colonization from a stroke, ink botanical',
    tool: 'Canvas 2D (pen path with speed and pressure, space colonization, pipe-model widths)', runs: 'CPU',
    notice: 'A pen writes a signature on paper, slowing in tight curves and pressing harder on downstrokes. Each millimetre of ink seeds the space colonization growth: roots along the line, attractors in a band above it, so branches climb out of the letters while the pen is still moving, then leaves unfold and stalled tips bloom. Drag to sign your own name and it grows the same way; later the petals fall and the page clears.',
    use: 'signature and personal-brand reveals, wedding and botanical invitations, "your name grows" social posts',
    mix: ['t2-hello', 's2-venation', 'tree'],
    params: [
      { key: 'spread', label: 'Canopy height', min: 40, max: 150, step: 5, value: 80, unit: ' px' },
      { key: 'reach', label: 'Pull reach', min: 24, max: 80, step: 2, value: 46, unit: ' px' },
      { key: 'rate', label: 'Growth rate', min: 8, max: 60, step: 1, value: 30, unit: ' steps/s' },
      { key: 'bloom', label: 'Bloom size', min: 2, max: 8, step: 0.5, value: 4.5, unit: ' px' },
    ],
    prompt: 'On warm paper, a navy pen writes a looping cursive signature with an underline and a dot: the pen slows in tight curves and is thicker on downstrokes. Every 7 px of ink plants a root node, and the ink seeds space colonization attractors in a noisy band up to {spread} above the line (a shorter band below for roots). Nodes step 3.2 px toward the attractors within {reach}, bent a little by value noise, at {rate}; attractors die within 7 px. Branches are thin ink lines, wider by the pipe model; every sixth node unfolds a sage leaf with a back ease; tips that stall bloom into five-petal coral and amber flowers of {bloom}. At 15.5 s the petals fall in a wave from left to right, then the page fades and a new signature starts. Dragging draws your own stroke, which grows the same way.',
    setup: signatureSetup,
  });

  const LSYS = [
    { ax: 'X', r: { X: 'F+[[X]-X]-F[-FX]+X', F: 'FF' }, n: 4, rel: 1, rule: 'X → F+[[X]-X]-F[-FX]+X   F → FF' },
    { ax: 'F', r: { F: 'FF+[+F-F-F]-[-F+F+F]' }, n: 3, rel: 0.9, rule: 'F → FF+[+F-F-F]-[-F+F+F]' },
    { ax: 'X', r: { X: 'F[+X]F[-X]+X', F: 'FF' }, n: 5, rel: 0.8, rule: 'X → F[+X]F[-X]+X   F → FF' },
    { ax: 'X', r: { X: 'F[+X][-X]FX', F: 'FF' }, n: 5, rel: 1.05, rule: 'X → F[+X][-X]FX   F → FF' },
  ];
  const MAXSEG = 2400, GY = 318, FLC = [C.coral, C.amber, '#ff8fb1', C.cream];
  let TPL = null;

  function compile(T) {
    let s = T.ax;
    for (let k = 0; k < T.n; k++) { let o = ''; for (let i = 0; i < s.length && o.length < 60000; i++) o += T.r[s[i]] || s[i]; s = o; }
    const par = new Int32Array(MAXSEG), kk = new Int8Array(MAXSEG), lev = new Uint8Array(MAXSEG), d = new Uint16Array(MAXSEG), tip = new Uint8Array(MAXSEG), st = [];
    let cur = -1, turn = 0, l = 0, n = 0, dmax = 1;
    for (let i = 0; i < s.length && n < MAXSEG; i++) {
      const c = s[i];
      if (c === 'F') { par[n] = cur; kk[n] = turn; lev[n] = l; d[n] = cur < 0 ? 0 : d[cur] + 1; dmax = Math.max(dmax, d[n] + 1); cur = n++; turn = 0; }
      else if (c === '+') turn++;
      else if (c === '-') turn--;
      else if (c === '[') { st.push(cur, turn, l); l++; }
      else if (c === ']' && st.length >= 3) { if (cur >= 0) tip[cur] = 1; l = st.pop(); turn = st.pop(); cur = st.pop(); }
    }
    if (cur >= 0) tip[cur] = 1;
    const tips = []; for (let i = 0; i < n; i++) if (tip[i]) tips.push(i);
    const fl = new Uint8Array(n), every = Math.max(1, Math.round(tips.length / 8));
    for (let k = 0; k < tips.length; k++) if (k % every === 0) fl[tips[k]] = 1;
    return { n, par, k: kk, lev, d, tips: Int32Array.from(tips), fl, dmax, rel: T.rel, rule: T.rule };
  }

  function skyLayer() {
    const c = layer(), x = c.getContext('2d'), r = rng(21), gr = x.createLinearGradient(0, 0, 0, GY);
    gr.addColorStop(0, '#0d0b20'); gr.addColorStop(0.55, '#221a44'); gr.addColorStop(0.84, '#45285a'); gr.addColorStop(1, '#7a3a56');
    x.fillStyle = gr; x.fillRect(0, 0, W, GY);
    const gd = x.createLinearGradient(0, GY, 0, H); gd.addColorStop(0, '#120f22'); gd.addColorStop(1, '#07060e'); x.fillStyle = gd; x.fillRect(0, GY, W, H - GY);
    for (let i = 0; i < 170; i++) { x.globalAlpha = 0.15 + r() * 0.6; x.fillStyle = C.cream; const s = r() < 0.08 ? 1.7 : 1; x.fillRect(r() * W, r() * GY * 0.72, s, s); }
    x.globalAlpha = 1;
    return c;
  }

  function glowSprite() {
    const c = document.createElement('canvas'); c.width = 240; c.height = 240; const x = c.getContext('2d');
    const gr = x.createRadialGradient(120, 120, 20, 120, 120, 120); gr.addColorStop(0, 'rgba(255,226,190,0.42)'); gr.addColorStop(0.4, 'rgba(255,170,150,0.12)'); gr.addColorStop(1, 'rgba(255,150,150,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 240, 240);
    return c;
  }

  function polyline(b, pts) {
    const p = Float32Array.from(pts), cum = new Float32Array(pts.length / 2);
    for (let i = 1; i < cum.length; i++) cum[i] = cum[i - 1] + Math.hypot(p[2 * i] - p[2 * i - 2], p[2 * i + 1] - p[2 * i - 1]);
    b.lines.push({ p, cum, len: cum[cum.length - 1] });
  }

  function makeBuilding(S, r, x, w) {
    const mid = Math.sin(Math.PI * clamp01((x + w / 2) / W)), h = 56 + r() * 64 + mid * 96, type = Math.floor(r() * 4), top = GY - h;
    const b = { x, w, h, top, type, lines: [], st: 0.5 + Math.abs(x + w / 2 - W / 2) / (W / 2) * 1.4, sb: 0, inset: 0 };
    if (type === 1) {
      const i = Math.min(14, w * 0.2), s = 22 + r() * 18; b.sb = s; b.inset = i;
      polyline(b, [x, GY, x, top + s, x + i, top + s, x + i, top, x + w - i, top, x + w - i, top + s, x + w, top + s, x + w, GY]);
      S.anchors.push([x + i * 0.5, top + s, 1], [x + w - i * 0.5, top + s, 1], [x + w / 2, top, 0]);
    } else if (type === 2) {
      polyline(b, [x, GY, x, top + 16, x + w / 2, top - 10, x + w, top + 16, x + w, GY]);
      S.anchors.push([x + 3, top + 16, 2], [x + w - 3, top + 16, 3]);
    } else {
      polyline(b, [x, GY, x, top, x + w, top, x + w, GY]);
      polyline(b, [x + 3, top + 6, x + w - 3, top + 6]);
      if (type === 3) polyline(b, [x + w * 0.7, top, x + w * 0.7, top - 30, x + w * 0.7 - 5, top - 22, x + w * 0.7 + 5, top - 22]);
      S.anchors.push([x + 7, top, 0], [x + w - 7, top, 0], [x + 2, top, 2], [x + w - 2, top, 3]);
    }
    const cols = Math.max(1, Math.floor((w - 12) / 10)), rows = Math.max(0, Math.floor((h - 24 - b.sb) / 13)), ox = x + (w - cols * 10 + 5) / 2;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols && S.nW < S.WX.length; i++) {
      S.WX[S.nW] = ox + i * 10; S.WY[S.nW] = top + b.sb + 14 + j * 13; S.WT[S.nW] = r() < 0.62 ? 5 + r() * 11 : 99; S.WC[S.nW] = r() < 0.1 ? 1 : 0; S.WB[S.nW] = S.B.length; S.nW++;
    }
    S.B.push(b);
    return b;
  }

  function buildCity(S, c) {
    const r = rng(101 + c * 17); S.B = []; S.anchors = []; S.plants = []; S.nW = 0; S.far = [];
    let x = 8;
    for (let k = 0; k < 18 && x < W - 30; k++) { const w = Math.min(42 + r() * 50, W - 8 - x); makeBuilding(S, r, x, w); x += w + 3 + r() * 9; }
    for (let k = 0, fx = -10; k < 30 && fx < W; k++) { const w = 24 + r() * 40; S.far.push([fx, w, 80 + r() * 120]); fx += w + 2; }
    const N = Math.min(S.L.p.plants, S.anchors.length);
    for (let k = 0; k < N; k++) {
      const j = k + Math.floor(r() * (S.anchors.length - k)), a = S.anchors[j]; S.anchors[j] = S.anchors[k]; S.anchors[k] = a;
      const dr = a[2] >= 2, tpl = dr ? 2 : [0, 1, 3][Math.floor(r() * 3)];
      addPlant(S, tpl, a[0], a[1], dr ? (a[2] === 2 ? Math.PI / 2 + 0.45 : Math.PI / 2 - 0.45) : -Math.PI / 2 + (r() - 0.5) * 0.2, 3 + k * 0.55 + r() * 0.3, r);
    }
    S.base = S.plants.length;
  }

  function addPlant(S, tpl, x, y, h, birth, r) {
    const T = TPL[tpl], dr = Math.sin(h) > 0, size = dr ? 46 + r() * 40 : 34 + r() * 36;
    const pl = { T, x, y, h, dir: dr ? -1 : 1, mir: r() < 0.5 ? -1 : 1, len: size / (T.dmax * (tpl === 1 ? 0.62 : 0.72)), birth, ph: r() * TAU, col: Math.floor(r() * (FLC.length - 0.6)) };
    if (S.plants.length < 26) S.plants.push(pl); else S.plants[S.base + (S.slot++ % Math.max(1, 26 - S.base))] = pl;
  }

  function sub(g, L, a, b, tip) {
    const p = L.p, cum = L.cum; let started = false;
    for (let i = 1; i < cum.length; i++) {
      const l0 = cum[i - 1], l1 = cum[i]; if (l1 <= a || l0 >= b) continue;
      const k = l1 - l0 || 1, s = (Math.max(a, l0) - l0) / k, e = (Math.min(b, l1) - l0) / k;
      const x0 = p[2 * i - 2], y0 = p[2 * i - 1], x1 = p[2 * i], y1 = p[2 * i + 1];
      if (!started) { g.moveTo(lerp(x0, x1, s), lerp(y0, y1, s)); started = true; }
      tip[0] = lerp(x0, x1, e); tip[1] = lerp(y0, y1, e); g.lineTo(tip[0], tip[1]);
    }
  }

  function drawCity(S, g) {
    const lt = S.lt, tip = S.tip;
    g.drawImage(S.sky, 0, 0);
    const my = 66 + Math.pow((S.mx - W / 2) / (W / 2), 2) * 40, mf = ease.inOut(seg(lt, 0.2, 1.8)) * (1 - ease.inOut(seg(lt, 23.2, 24.6)));
    g.globalAlpha = mf; g.drawImage(S.glow, S.mx - 120, my - 120); g.fillStyle = 'rgba(244,239,230,0.92)'; g.beginPath(); g.arc(S.mx, my, 22 * ease.back(seg(lt, 0.6, 1.6)), 0, TAU); g.fill();
    g.globalAlpha = 0.45 * mf; g.fillStyle = '#2a2050';
    for (let i = 0; i < S.far.length; i++) g.fillRect(S.far[i][0], GY - S.far[i][2], S.far[i][1], S.far[i][2]);
    g.globalAlpha = 1; g.lineJoin = 'round'; g.lineCap = 'round';
    for (let i = 0; i < S.B.length; i++) {
      const b = S.B[i], f = ease.inOut(seg(lt, b.st, b.st + 1.5)), e = ease.inOut(seg(lt, 21.6 + b.st * 0.5, 23 + b.st * 0.5)), fill = ease.out(seg(lt, b.st + 1.1, b.st + 1.8)) * (1 - e);
      if (fill > 0) { const L0 = b.lines[0]; g.globalAlpha = fill; g.fillStyle = '#141127'; g.beginPath(); for (let k = 0; k < L0.cum.length; k++) g.lineTo(L0.p[2 * k], L0.p[2 * k + 1]); g.fill(); }
      g.globalAlpha = 1; g.strokeStyle = 'rgba(244,239,230,0.88)'; g.lineWidth = 1.3; g.beginPath();
      for (let k = 0; k < b.lines.length; k++) sub(g, b.lines[k], e * b.lines[k].len, f * b.lines[k].len, tip);
      g.stroke();
      if (f > 0 && f < 1) { g.fillStyle = C.amber; g.beginPath(); g.arc(tip[0], tip[1], 2.2, 0, TAU); g.fill(); }
    }
    drawWindows(S, g, lt);
    const gf = ease.inOut(seg(lt, 0.1, 1.2)), ge = ease.inOut(seg(lt, 23, 24.4));
    g.strokeStyle = 'rgba(244,239,230,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(W / 2 - (W / 2) * gf * (1 - ge), GY + 0.5); g.lineTo(W / 2 + (W / 2) * gf * (1 - ge), GY + 0.5); g.stroke();
  }

  function drawWindows(S, g, lt) {
    g.lineWidth = 1; g.strokeStyle = 'rgba(244,239,230,0.13)'; g.beginPath();
    for (let i = 0; i < S.nW; i++) { const b = S.B[S.WB[i]]; if (lt < b.st + 1.5 || lt > 21.6 + b.st * 0.5) continue; g.rect(S.WX[i] + 0.5, S.WY[i] + 0.5, 5, 7); }
    g.stroke();
    for (let c = 0; c < 2; c++) {
      g.fillStyle = c ? C.cyan : C.amber; g.beginPath();
      for (let i = 0; i < S.nW; i++) {
        if (S.WC[i] !== c) continue; const dt2 = lt - S.WT[i], off = lt - (21.2 + S.WB[i] * 0.04);
        if (dt2 < 0 || off > 0 || (dt2 < 0.2 && (dt2 * 25 | 0) % 2 === 1)) continue;
        g.rect(S.WX[i], S.WY[i], 6, 8);
      }
      g.globalAlpha = 0.85; g.fill(); g.globalAlpha = 1;
    }
  }

  function growPlant(S, pl, front, paths) {
    const T = pl.T, ex = S.ex, ey = S.ey, an = S.an, A = S.L.p.angle * Math.PI / 180 * T.rel * pl.mir;
    const bend = (clamp((S.mx - pl.x) / 240, -1, 1) * 0.5 + Math.sin(S.clock * 1.2 + pl.ph) * 0.14 * S.L.p.wind) * pl.dir / T.dmax * 1.6;
    for (let i = 0; i < T.n; i++) {
      const v = front - T.d[i]; if (v <= 0) continue;
      const p = T.par[i], a = (p < 0 ? pl.h : an[p]) + T.k[i] * A + bend, sx = p < 0 ? pl.x : ex[p], sy = p < 0 ? pl.y : ey[p], l = pl.len * Math.min(1, v);
      an[i] = a; ex[i] = sx + Math.cos(a) * l; ey[i] = sy + Math.sin(a) * l;
      const b = Math.min(3, T.lev[i]); paths[b].moveTo(sx, sy); paths[b].lineTo(ex[i], ey[i]);
    }
    for (let k = 0; k < T.tips.length; k++) {
      const i = T.tips[k], v = front - T.d[i] - 1; if (v <= 0) continue;
      const s = ease.back(clamp01(v / 2.2));
      if (T.fl[i]) { const rr = 2.3 * s, q = paths[4 + pl.col]; for (let j = 0; j < 5; j++) { const a = j * TAU / 5 + pl.ph, cx = ex[i] + Math.cos(a) * rr, cy = ey[i] + Math.sin(a) * rr; q.moveTo(cx + rr * 0.7, cy); q.arc(cx, cy, rr * 0.7, 0, TAU); } paths[8].moveTo(ex[i] + 1.1 * s, ey[i]); paths[8].arc(ex[i], ey[i], 1.1 * s, 0, TAU); }
      else if (k % 2) { const a = an[i] + (k % 4 === 1 ? 0.7 : -0.7); paths[9].moveTo(ex[i], ey[i]); paths[9].lineTo(ex[i] + Math.cos(a) * 3.4 * s, ey[i] + Math.sin(a) * 3.4 * s); }
    }
  }

  const STEM = ['#2f8656', '#3fa268', '#4fbb7a', '#5fd38d'], STW = [2.3, 1.6, 1.1, 0.75];
  function drawPlants(S, g) {
    const lt = S.lt, paths = []; for (let i = 0; i < 10; i++) paths.push(new Path2D());
    const shrink = 1 - ease.inOut(seg(lt, 20.4, 22.4)), dur = S.L.p.grow;
    S.recent = null;
    for (let i = 0; i < S.plants.length; i++) { const pl = S.plants[i]; if (pl.birth <= lt && (!S.recent || pl.birth >= S.recent.birth)) S.recent = pl; const f = ease.out(seg(lt, pl.birth, pl.birth + dur)) * shrink * (pl.T.dmax + 3); if (f > 0) growPlant(S, pl, f, paths); }
    g.lineCap = 'round';
    for (let b = 0; b < 4; b++) { g.strokeStyle = STEM[b]; g.lineWidth = STW[b]; g.stroke(paths[b]); }
    g.strokeStyle = '#5fd38d'; g.lineWidth = 2.2; g.stroke(paths[9]);
    for (let c = 0; c < 4; c++) { g.fillStyle = FLC[c]; g.fill(paths[4 + c]); }
    g.fillStyle = C.navy; g.fill(paths[8]);
    const ff = ease.inOut(seg(lt, 9, 11)) * shrink, np = S.plants.length;
    if (ff > 0 && np) {
      g.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 28; j++) {
        const pl = S.plants[j % np], x = pl.x + (EX.noise(j * 1.7, S.clock * 0.25) - 0.5) * 150, y = pl.y - 34 + (EX.noise(j * 1.7 + 9, S.clock * 0.25) - 0.5) * 110, a = ff * (0.5 + 0.5 * Math.sin(S.clock * 3 + j * 2.1));
        g.fillStyle = `rgba(255,190,90,${0.16 * a})`; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.fillStyle = `rgba(255,230,160,${0.9 * a})`; g.beginPath(); g.arc(x, y, 1.4, 0, TAU); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
    }
  }

  function drawOverlay(S, g) {
    const lt = S.lt, k = S.click;
    if (k[2] > -1 && S.clock - k[2] < 0.7) { const e = ease.out((S.clock - k[2]) / 0.7); g.strokeStyle = `rgba(95,211,141,${1 - e})`; g.lineWidth = 1.5; g.beginPath(); g.arc(k[0], k[1], 4 + e * 22, 0, TAU); g.stroke(); }
    const pl = S.recent, a = ease.out(seg(lt, 3, 4)) * (1 - ease.inOut(seg(lt, 22, 23)));
    if (pl && a > 0) {
      g.globalAlpha = 0.75 * a; g.fillStyle = C.cream; g.font = '500 11px Cascadia Mono, Consolas, monospace';
      g.fillText(`L-system   ${pl.T.rule}   ${S.L.p.angle.toFixed(0)}°`, 16, 344);
      g.textAlign = 'right'; g.fillStyle = C.green; g.fillText(`${S.plants.length} plants`, W - 16, 344); g.textAlign = 'left';
    }
    g.globalAlpha = 0.5 * ease.out(seg(lt, 1.5, 2.5)) * (1 - ease.inOut(seg(lt, 22, 23)));
    g.fillStyle = C.cream; g.font = '600 11px Bahnschrift, Segoe UI'; g.fillText('MOVE THE MOON  /  CLICK A ROOF TO PLANT', 16, 24);
    g.globalAlpha = 1;
  }

  function plantAt(S) {
    const x = S.P.x, lt = S.lt; if (lt < 2.5 || lt > 20) return;
    let best = null; for (let i = 0; i < S.B.length; i++) { const b = S.B[i]; if (x >= b.x && x <= b.x + b.w) best = b; }
    if (!best) return;
    const b = best, mx = b.x + b.w / 2;
    let y = b.top; if (b.type === 2) y = b.top + 16 - (1 - Math.abs(x - mx) / (b.w / 2)) * 26; else if (b.type === 1 && (x < b.x + b.inset || x > b.x + b.w - b.inset)) y = b.top + b.sb;
    const r = rng(S.P.clicks * 31 + S.cyc);
    addPlant(S, [0, 1, 3][S.P.clicks % 3], x, y, -Math.PI / 2 + (r() - 0.5) * 0.3, lt, r);
    S.click[0] = x; S.click[1] = y; S.click[2] = S.clock;
  }

  function skylineSetup(stage, L) {
    const g = stage.getContext('2d'), MW = 1400;
    if (!TPL) TPL = LSYS.map(compile);
    const S = {
      L, P: pointer(stage), sky: skyLayer(), glow: glowSprite(), B: [], far: [], anchors: [], plants: [], base: 0, slot: 0, recent: null, cyc: -1, lt: 0, clock: 0, mx: W * 0.72,
      ex: new Float32Array(MAXSEG), ey: new Float32Array(MAXSEG), an: new Float32Array(MAXSEG), tip: new Float32Array(2), click: new Float32Array([0, 0, -1]),
      WX: new Float32Array(MW), WY: new Float32Array(MW), WT: new Float32Array(MW), WC: new Uint8Array(MW), WB: new Uint8Array(MW), nW: 0, LOOP: 25,
    };
    S.P.onDown = () => plantAt(S);
    return (t, dt) => {
      S.clock = t; const c = Math.floor(t / S.LOOP); if (c !== S.cyc) { S.cyc = c; buildCity(S, c); }
      S.lt = t - c * S.LOOP;
      const target = S.P.inside ? clamp(S.P.x, 30, W - 30) : W / 2 + Math.sin(t * 0.21 + 0.9) * 240;
      S.mx = lerp(S.mx, target, 1 - Math.exp(-dt * 3));
      drawCity(S, g); drawPlants(S, g); drawOverlay(S, g);
    };
  }

  EX.add({
    cat: 'combo', id: 'combo-growth-skyline', title: 'Skyline overgrown by L-systems', aka: 'line-art city, green roofs, rooftop garden reveal, trim paths with procedural plants, phototropism',
    tool: 'Canvas 2D (trim-path reveal on polylines, L-system strings drawn by a turtle every frame)', runs: 'CPU',
    notice: 'A dusk skyline draws itself as cream line art, each building traced from the centre outwards with a spark at the pen point, then fills and lights its windows. When the outlines are done, plants from four L-system rule sets sprout from the roofs and drape over the eaves, growing by turtle depth so every branch extends from its parent before the flowers pop. The turtle runs every frame, so the plants lean toward the moon you move, and a click on a roof plants a new seed; at the end the plants grow back down and the lines erase.',
    use: 'sustainability and urban-greening stories, architecture and real-estate openers, calm ambient loops',
    mix: ['trimpaths', 'tree'],
    params: [
      { key: 'angle', label: 'Branch angle', min: 12, max: 40, step: 1, value: 24, unit: '°' },
      { key: 'grow', label: 'Growth time', min: 3, max: 12, step: 0.5, value: 7, unit: ' s' },
      { key: 'wind', label: 'Sway', min: 0, max: 3, step: 0.1, value: 1 },
      { key: 'plants', label: 'Plants', min: 4, max: 22, step: 1, value: 13, restart: true },
    ],
    prompt: 'A dusk city skyline in cream line art on a violet-to-rose gradient sky with stars and a low moon. Trim paths reveal each building outline from the centre outwards over 1.5 s with an amber spark at the pen point, then the bodies fill navy and the windows flicker on in amber, a few in cyan. From 3 s, {plants} L-system plants sprout from the roof corners and setback ledges, and drape over the eaves: rules X → F+[[X]-X]-F[-FX]+X, F → FF+[+F-F-F]-[-F+F+F], X → F[+X]F[-X]+X and X → F[+X][-X]FX, branch angle {angle}, each grown by turtle depth over {grow} with an ease-out, stems thinner per bracket level, leaf dabs and a few coral, amber, pink or cream five-dot flowers at the tips. The turtle runs every frame, so the plants bend toward the moon, which follows the pointer, with a sway of {wind}; a click on a roof plants a new seed. Fireflies drift after 9 s. At 20 s the plants grow back down, the lines erase, and a new skyline draws. 25 s loop.',
    setup: skylineSetup,
  });

  const LETTERS = 'GROW', LX = 236, SW = 160, SH = 90, GWC = 80, GHC = 45, MAXC = 3200;
  let LCACHE = null, CPROG = null;

  function chamfer(src, val, out) {
    const N = SW * SH, E = Math.SQRT2;
    for (let i = 0; i < N; i++) out[i] = src[i] === val ? 0 : 1e6;
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      const i = y * SW + x; let d = out[i];
      if (x > 0) d = Math.min(d, out[i - 1] + 1);
      if (y > 0) { d = Math.min(d, out[i - SW] + 1); if (x > 0) d = Math.min(d, out[i - SW - 1] + E); if (x < SW - 1) d = Math.min(d, out[i - SW + 1] + E); }
      out[i] = d;
    }
    for (let y = SH - 1; y >= 0; y--) for (let x = SW - 1; x >= 0; x--) {
      const i = y * SW + x; let d = out[i];
      if (x < SW - 1) d = Math.min(d, out[i + 1] + 1);
      if (y < SH - 1) { d = Math.min(d, out[i + SW] + 1); if (x < SW - 1) d = Math.min(d, out[i + SW + 1] + E); if (x > 0) d = Math.min(d, out[i + SW - 1] + E); }
      out[i] = d;
    }
  }

  function letterData(ch) {
    const c = layer(), x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 330px Bahnschrift, "Segoe UI", sans-serif';
    const m = x.measureText(ch); x.fillText(ch, LX, H / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const px = x.getImageData(0, 0, W, H).data, ins = new Uint8Array(SW * SH); let area = 0;
    for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) { const v = px[((j * 4 + 2) * W + i * 4 + 2) * 4] > 127 ? 1 : 0; ins[j * SW + i] = v; area += v; }
    const a = new Float32Array(SW * SH), b = new Float32Array(SW * SH), sdf = new Float32Array(SW * SH); chamfer(ins, 1, a); chamfer(ins, 0, b);
    let best = 0; for (let i = 0; i < SW * SH; i++) { sdf[i] = (a[i] - b[i]) * 4; if (sdf[i] < sdf[best]) best = i; }
    const blur = layer(), bx = blur.getContext('2d'); bx.filter = 'blur(2.5px)'; bx.drawImage(c, 0, 0); bx.filter = 'none';
    return { ch, sdf, blur, area: area * 16, sx: (best % SW) * 4 + 2, sy: ((best / SW) | 0) * 4 + 2 };
  }

  function sdfAt(f, x, y) {
    const gx = clamp(x / 4 - 0.5, 0, SW - 1.001), gy = clamp(y / 4 - 0.5, 0, SH - 1.001), i = gx | 0, j = gy | 0, fx = gx - i, fy = gy - j, k = j * SW + i;
    return lerp(lerp(f[k], f[k + 1], fx), lerp(f[k + SW], f[k + SW + 1], fx), fy);
  }

  function coralForce(S, i, R) {
    const n = S.n, x = S.x, y = S.y, a = (i + n - 1) % n, b = (i + 1) % n, px = x[i], py = y[i], reach = Math.ceil(R / 8), gx = (px / 8) | 0, gy = (py / 8) | 0;
    let fx = ((x[a] + x[b]) / 2 - px) * 0.35, fy = ((y[a] + y[b]) / 2 - py) * 0.35, rx = 0, ry = 0;
    for (let oy = -reach; oy <= reach; oy++) {
      const yy = gy + oy; if (yy < 0 || yy >= GHC) continue;
      for (let ox = -reach; ox <= reach; ox++) {
        const xx = gx + ox; if (xx < 0 || xx >= GWC) continue;
        for (let j = S.head[yy * GWC + xx], q = 0; j >= 0 && q < MAXC; j = S.next[j], q++) { if (j === i) continue; const dx = px - x[j], dy = py - y[j], d2 = dx * dx + dy * dy; if (d2 < R * R && d2 > 1e-6) { const d = Math.sqrt(d2), k = (R - d) / R / d; rx += dx * k; ry += dy * k; } }
      }
    }
    fx += rx * 0.5; fy += ry * 0.5;
    const f = S.f.sdf, s = sdfAt(f, px, py), m = R * 0.55;
    if (s > -m) { const ex = sdfAt(f, px + 2, py) - sdfAt(f, px - 2, py), ey = sdfAt(f, px, py + 2) - sdfAt(f, px, py - 2), gm = Math.hypot(ex, ey) || 1, k = (s + m) * 0.45; fx -= ex / gm * k; fy -= ey / gm * k; }
    if (S.press) { const dx = px - S.ptx, dy = py - S.pty, d = Math.hypot(dx, dy); if (d < 46 && d > 0.01) { const k = (46 - d) / 46 * 2.2 / d; fx += dx * k; fy += dy * k; } }
    const mm = Math.hypot(fx, fy); if (mm > 1.2) { fx *= 1.2 / mm; fy *= 1.2 / mm; }
    S.nx[i] = px + fx; S.ny[i] = py + fy;
  }

  function coralSplit(S, i) {
    if (S.n >= MAXC) return;
    const n = S.n, j = (i + 1) % n, mx = (S.x[i] + S.x[j]) / 2, my = (S.y[i] + S.y[j]) / 2;
    S.x.copyWithin(i + 2, i + 1, n); S.y.copyWithin(i + 2, i + 1, n); S.x[i + 1] = mx; S.y[i + 1] = my; S.n++;
  }

  function coralStep(S) {
    const n = S.n, R = S.L.p.rad; S.head.fill(-1);
    for (let i = 0; i < n; i++) { const c = clamp((S.y[i] / 8) | 0, 0, GHC - 1) * GWC + clamp((S.x[i] / 8) | 0, 0, GWC - 1); S.next[i] = S.head[c]; S.head[c] = i; }
    for (let i = 0; i < n; i++) coralForce(S, i, R);
    S.x.set(S.nx.subarray(0, n)); S.y.set(S.ny.subarray(0, n));
    const maxE = R * 0.62;
    for (let i = 0; i < S.n && S.n < MAXC; i++) { const j = (i + 1) % S.n; if ((S.x[j] - S.x[i]) ** 2 + (S.y[j] - S.y[i]) ** 2 > maxE * maxE) { coralSplit(S, i); i++; } }
    const cap = Math.min(MAXC, S.f.area / (0.2 * R * R));
    for (let k = 0; k < S.L.p.grow && S.n < cap; k++) coralSplit(S, (S.r() * S.n) | 0);
  }

  function coralReset(S, c) {
    const gl = EX.G.gl; S.f = LCACHE[c % 4]; S.r = rng(5 + c * 29); S.n = 36; S.ringT = 0; S.acc = 0;
    for (let i = 0; i < S.n; i++) { const a = i / S.n * TAU, rr = 7 + S.r() * 1.5; S.x[i] = S.f.sx + Math.cos(a) * rr; S.y[i] = S.f.sy + Math.sin(a) * rr; }
    S.rg.globalCompositeOperation = 'source-over'; S.rg.fillStyle = '#000'; S.rg.fillRect(0, 0, W, H);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.bindTexture(gl.TEXTURE_2D, S.ta); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, S.f.blur);
    gl.bindTexture(gl.TEXTURE_2D, S.tb); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, LCACHE[(c + 1) % 4].blur);
  }

  function coralPath(S, x) {
    x.beginPath(); x.moveTo(S.x[0], S.y[0]);
    for (let i = 1; i < S.n; i++) x.lineTo(S.x[i], S.y[i]);
    x.closePath();
  }

  function coralCompose(S) {
    const h = S.hg, R = S.L.p.rad, gl = EX.G.gl;
    h.globalCompositeOperation = 'source-over'; h.drawImage(S.rings, 0, 0);
    h.globalCompositeOperation = 'lighter'; coralPath(S, h);
    h.fillStyle = 'rgb(0,255,0)'; h.fill(); h.lineJoin = 'round';
    h.strokeStyle = 'rgb(90,0,0)'; h.lineWidth = R * 0.95; h.stroke();
    h.strokeStyle = 'rgb(80,0,0)'; h.lineWidth = R * 0.62; h.stroke();
    h.strokeStyle = 'rgb(85,0,0)'; h.lineWidth = R * 0.3; h.stroke();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.bindTexture(gl.TEXTURE_2D, S.th);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, S.hc);
  }

  function coralType(S, g, lt, c, fade) {
    const cur = c % 4, prev = (c + 3) % 4, k = ease.inOut(seg(lt, 0, 0.8)), x0 = 462, sp = 38;
    g.textAlign = 'center'; g.font = '700 40px Bahnschrift, Segoe UI';
    for (let i = 0; i < 4; i++) { g.globalAlpha = i === cur ? lerp(0.25, 1, k) * (0.4 + 0.6 * fade) : (i === prev ? lerp(1, 0.25, k) : 0.25); g.fillStyle = i === cur ? C.coral : C.cream; g.fillText(LETTERS[i], x0 + i * sp, 150); }
    const bx = x0 + lerp(prev, cur, k) * sp;
    g.globalAlpha = 1; g.fillStyle = C.coral; g.fillRect(bx - 12, 160, 24, 3);
    g.textAlign = 'left'; g.fillStyle = C.cream; g.globalAlpha = 0.6; g.font = '600 11px Bahnschrift, Segoe UI'; g.fillText('DIFFERENTIAL GROWTH', x0 - 18, 190);
    g.globalAlpha = 0.45; g.font = '500 11px Cascadia Mono, Consolas, monospace'; g.fillText(`${S.n} points  /  ${S.rcount} rings`, x0 - 18, 208);
    g.globalAlpha = 1;
  }

  const CORAL_FS = `uniform sampler2D uH; uniform sampler2D uMA; uniform sampler2D uMB; uniform float uMix; uniform float uFade; uniform float uRelief; uniform vec3 uL;
float letterAt(vec2 q){return mix(texture(uMA,q).r,texture(uMB,q).r,uMix);}
float hFine(vec2 q,vec2 px){vec4 a=texture(uH,q);float c=texture(uH,q+px*vec2(.7,.7)).r+texture(uH,q+px*vec2(-.7,.7)).r+texture(uH,q+px*vec2(.7,-.7)).r+texture(uH,q+px*vec2(-.7,-.7)).r;return (c*.25+a.g*.08)*uFade-letterAt(q)*.5;}
float hCheap(vec2 q){vec4 a=texture(uH,q);return (a.r+a.g*.08)*uFade-letterAt(q)*.5;}
void main(){
  vec2 px=1./uRes; vec2 uv=vec2(vUv.x,1.-vUv.y); vec2 p=uv*uRes;
  float h=hFine(uv,px);
  float dx=(hFine(uv+vec2(px.x*1.5,0.),px)-hFine(uv-vec2(px.x*1.5,0.),px))*uRelief/3.;
  float dy=(hFine(uv+vec2(0.,px.y*1.5),px)-hFine(uv-vec2(0.,px.y*1.5),px))*uRelief/3.;
  vec3 n=normalize(vec3(-dx,-dy,1.));
  vec3 P=vec3(p,h*uRelief); vec3 ld=normalize(uL-P); vec3 hv=normalize(ld+vec3(0.,0.,1.));
  vec2 dir=normalize(uL.xy-p+vec2(.001)); float dist=max(length(uL.xy-p),1.); float slope=(uL.z-P.z)/dist; float sh=1.;
  for(int i=1;i<=12;i++){float s=float(i)*2.2; if(s>dist)break; float hh=hCheap((p+dir*s)*px)*uRelief; sh=min(sh,clamp(1.-(hh-(P.z+slope*s))*.4,0.,1.));}
  vec4 a=texture(uH,uv); float lt=letterAt(uv); float cor=smoothstep(.04,.45,a.r)*uFade;
  vec3 plate=mix(vec3(.085,.08,.15),vec3(.13,.115,.23),fbm(p*.011));
  plate=mix(plate,vec3(.045,.04,.09),smoothstep(.15,.85,lt));
  vec3 flesh=mix(vec3(.17,.1,.36),vec3(.55,.42,1.),clamp(a.b*1.6,0.,1.));
  vec3 base=mix(plate,flesh,a.g*uFade);
  vec3 cc=mix(vec3(1.,.353,.212),vec3(1.,.69,.125),smoothstep(.5,1.,a.r));
  cc=mix(cc,vec3(1.,.36,.5),.4*smoothstep(.35,.75,fbm(p*.015+vec2(uT*.03,0.))));
  vec3 col=mix(base,cc,cor);
  float dif=max(dot(n,ld),0.); float spec=pow(max(dot(n,hv),0.),mix(16.,70.,cor));
  vec3 c=col*(.3+.95*dif*sh)+vec3(1.,.95,.86)*spec*sh*mix(.1,.75,cor);
  c+=vec3(1.,.85,.6)*.06*exp(-length(uL.xy-p)/110.);
  vec2 v=uv-.5; c*=1.-dot(v,v)*.8;
  c+=(hash21(p+fract(uT*7.)*100.)-.5)*.02;
  o=vec4(c,1.);
}`;

  function mkTex(gl) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  function coralState(L, stage, gl) {
    const hc = layer(), rings = layer();
    const S = {
      L, P: pointer(stage), hc, hg: hc.getContext('2d'), rings, rg: rings.getContext('2d'), th: mkTex(gl), ta: mkTex(gl), tb: mkTex(gl), f: null, r: rng(1),
      x: new Float32Array(MAXC + 2), y: new Float32Array(MAXC + 2), nx: new Float32Array(MAXC), ny: new Float32Array(MAXC), head: new Int32Array(GWC * GHC), next: new Int32Array(MAXC),
      n: 0, cyc: -1, acc: 0, ringT: 0, rcount: 0, press: false, ptx: 0, pty: 0, lx: 420, ly: 90, LOOP: 20,
      U: { uH: null, uMA: null, uMB: null, uMix: 0, uFade: 1, uRelief: 12, uL: new Float32Array(3), uT: 0 },
    };
    S.U.uH = S.th; S.U.uMA = S.ta; S.U.uMB = S.tb;
    return S;
  }

  function coralSetup(stage, L) {
    const g = stage.getContext('2d'), G = EX.G, gl = G.gl;
    if (!gl) { g.fillStyle = C.bg; g.fillRect(0, 0, W, H); g.fillStyle = C.cream; g.font = '500 14px Bahnschrift, Segoe UI'; g.fillText('This combo needs WebGL2, which this browser does not provide.', 24, H / 2); return () => {}; }
    if (!LCACHE) LCACHE = LETTERS.split('').map(letterData);
    if (!CPROG) CPROG = G.prog(CORAL_FS);
    const S = coralState(L, stage, gl);
    return (t, dt) => {
      const c = Math.floor(t / S.LOOP); if (c !== S.cyc) { S.cyc = c; S.rcount = 0; coralReset(S, c); }
      const lt = t - c * S.LOOP;
      S.press = S.P.down; S.ptx = S.P.x; S.pty = S.P.y;
      const tx = S.P.inside ? S.P.x : 300 + Math.cos(t * 0.42) * 250, ty = S.P.inside ? S.P.y : 175 + Math.sin(t * 0.55) * 130, e = 1 - Math.exp(-dt * 4);
      S.lx = lerp(S.lx, tx, e); S.ly = lerp(S.ly, ty, e);
      if (lt > 0.3 && lt < 17.4) { S.acc = Math.min(4, S.acc + dt * 150); for (let k = 0; k < 4 && S.acc >= 1; k++) { coralStep(S); S.acc--; } }
      if (lt - S.ringT > 1.5 && lt < 17) { S.ringT = lt; S.rcount++; S.rg.globalCompositeOperation = 'lighter'; coralPath(S, S.rg); S.rg.strokeStyle = 'rgb(0,0,70)'; S.rg.lineWidth = 1.2; S.rg.stroke(); }
      const fade = 1 - ease.inOut(seg(lt, 17.6, 19.2));
      coralCompose(S);
      const U = S.U; U.uMix = ease.inOut(seg(lt, 17.8, 19.6)); U.uFade = fade; U.uRelief = L.p.relief; U.uL[0] = S.lx; U.uL[1] = S.ly; U.uL[2] = L.p.light; U.uT = t;
      G.draw(CPROG, null, U, W, H); G.copy(g, W, H);
      coralType(S, g, lt, c, fade);
    };
  }

  EX.add({
    cat: 'combo', id: 'combo-growth-coral', title: 'Coral grown inside a letter', aka: 'differential growth type, brain coral lettering, organic letterform, relief type under a moving light',
    tool: 'Canvas 2D growth on a signed distance field + WebGL2 fragment shader (height field, normals, ray-marched shadow)', runs: 'GPU',
    notice: 'A closed loop grows by differential growth, and a signed distance field of the letter, built with a two-pass distance transform, pushes every point back inside the glyph, so the coral folds until it fills G, R, O and W in turn. Each frame the loop is drawn as stacked strokes into a height map with its inside and its past outlines in other channels, and a shader lights it like a relief: normals from the slopes, a short march toward the light for shadows, and growth rings in the violet flesh. Move the pointer to move the light; press and drag to dent the coral.',
    use: 'organic brand letters, biology and growth title cards, generative poster type',
    mix: ['s2-diffgrowth', 't2-sdfmorph', 't2-letterpress'],
    params: [
      { key: 'rad', label: 'Repulsion radius', min: 5, max: 12, step: 0.5, value: 7, unit: ' px' },
      { key: 'grow', label: 'Random splits per step', min: 0, max: 8, step: 1, value: 5 },
      { key: 'light', label: 'Light height', min: 30, max: 220, step: 5, value: 90, unit: ' px' },
      { key: 'relief', label: 'Relief depth', min: 4, max: 24, step: 1, value: 12, unit: ' px' },
    ],
    prompt: 'Differential growth inside a letter: a 36-point loop starts at the deepest point of a 330 px bold G and grows (neighbour springs, spatial-hash repulsion within {rad}, long edges split, {grow} random splits per step), while a signed distance field of the glyph from a two-pass chamfer distance transform pushes points back inside. Each frame draw the loop into a height map: inside filled in green, three stacked strokes in red for a rounded ribbon, and its outline every 1.5 s added in blue as growth rings. A WebGL2 shader reads it as relief {relief} deep in a debossed navy plate: normals from the slopes, a light at {light} height that follows the pointer, a 12-step march toward the light for shadows, coral-to-amber ribbon with wet highlights, violet flesh with the rings. Pressing dents the coral. After 17.6 s the coral sinks and the plate morphs to the next letter of GROW; a column of type on the right tracks the letter and the point count.',
    setup: coralSetup,
  });
})();
