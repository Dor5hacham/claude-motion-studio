/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Combo cards on time and timing: a pencil test on ones, twos and threes, a pool break with an automatic speed ramp, and a ring sculpture with echo and frame blending.
(function () {
  const { C, lerp, clamp01, ease } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  const clampN = (x, a, b) => Math.min(b, Math.max(a, x));
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const stageXY = (cv, e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  const FPS = 24, HOP = 0.75, CONTACT = 0.3, GROUND = 290, STICK = 44, RB = 25, XMIN = 72, XMAX = 452, RING = 16;
  const RED = '#e0442c', BLUE = '#2f6fd6', STEPS = ['ON ONES', 'ON TWOS', 'ON THREES', 'ON FOURS'];

  function pencilPaper() {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const bg = g.createRadialGradient(260, 160, 30, 260, 160, 480); bg.addColorStop(0, '#fbf7ee'); bg.addColorStop(1, '#dcd0ba');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const r = EX.rng(5);
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(90,70,40,${0.03 + r() * 0.05})`; g.fillRect(r() * W, r() * H, 1, 1); }
    g.strokeStyle = 'rgba(60,110,200,0.22)'; g.lineWidth = 1; g.setLineDash([4, 5]); g.strokeRect(24.5, 18.5, 476, 320); g.setLineDash([]);
    g.beginPath(); g.moveTo(252, 178); g.lineTo(272, 178); g.moveTo(262, 168); g.lineTo(262, 188); g.stroke();
    g.strokeStyle = 'rgba(38,36,50,0.72)'; g.lineWidth = 1.5; g.beginPath();
    for (let x = 24; x <= 500; x += 6) { const y = GROUND + 1 + (EX.noise(x * 0.03, 1.7) - 0.5) * 2.4; if (x === 24) g.moveTo(x, y); else g.lineTo(x, y); }
    g.stroke();
    g.strokeStyle = 'rgba(38,36,50,0.14)'; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i < 59; i++) { const x = 34 + i * 8; g.moveTo(x, GROUND + 7); g.lineTo(x - 7, GROUND + 15); }
    g.stroke();
    g.fillStyle = 'rgba(52,44,36,0.85)'; g.beginPath(); g.arc(262, 349, 6.5, 0, TAU); g.fill();
    for (let s = -1; s <= 1; s += 2) { g.beginPath(); g.roundRect(262 + s * 74 - 15, 345, 30, 8, 4); g.fill(); }
    return cv;
  }

  function nextHopX(S, from) {
    if (S.target >= 0) {
      const d = S.target - from;
      if (Math.abs(d) < 14) { S.still++; if (S.still > 1) S.target = -1; return from; }
      return from + Math.sign(d) * Math.min(Math.abs(d), 170);
    }
    if (S.rnd() < 0.14) return from;
    let to = from + S.dir * (70 + S.rnd() * 100);
    if (to < XMIN || to > XMAX) { S.dir = -S.dir; to = from + S.dir * (70 + S.rnd() * 100); }
    return clampN(to, XMIN, XMAX);
  }

  function planHops(S, upTo) {
    for (let k = 0; k < RING && S.n <= upTo; k++) {
      const from = S.n ? S.x1[(S.n - 1) % RING] : 160;
      S.x0[S.n % RING] = from; S.x1[S.n % RING] = nextHopX(S, from); S.n++;
    }
  }

  const hopLean = (S, j) => j < 0 ? 0 : (S.x1[j % RING] - S.x0[j % RING]) / 170 * 0.26;

  function poseInto(S, tau, o) {
    const j = Math.max(0, Math.floor(tau / HOP)), u = Math.max(0, tau / HOP - j), a = S.x0[j % RING], b = S.x1[j % RING];
    const sq = S.L.p.squash, lj = hopLean(S, j);
    let comp = 0;
    o.w = -1;
    if (u < CONTACT) {
      const w = u / CONTACT, sm = w * w * (3 - 2 * w);
      comp = Math.sin(Math.PI * w); o.w = w;
      o.fx = a; o.fy = GROUND; o.rot = lerp(hopLean(S, j - 1), lj, sm); o.sy = 1 - 0.36 * sq * comp; o.sx = 1 + 0.3 * sq * comp;
    } else {
      const v = (u - CONTACT) / (1 - CONTACT), e = Math.abs(1 - 2 * v);
      o.fx = lerp(a, b, v); o.fy = GROUND - S.L.p.hop * 4 * v * (1 - v); o.rot = lj; o.sy = 1 + 0.3 * sq * e * e; o.sx = 1 - 0.16 * sq * e * e;
    }
    o.len = STICK * (1 - 0.5 * comp * (0.4 + 0.6 * sq));
    const pa = j ? S.x1[(j - 1) % RING] - S.x0[(j - 1) % RING] : 1, dv = Math.abs(b - a) > 1 ? b - a : pa;
    o.face = dv < 0 ? -1 : 1;
    const d = o.len + RB * o.sy;
    o.bx = o.fx + Math.sin(o.rot) * d; o.by = o.fy - Math.cos(o.rot) * d;
  }

  function withLag(S, tau, o) {
    poseInto(S, tau - 0.06, S.q); poseInto(S, tau, o);
    o.bend = clampN((S.q.by - o.by) * 0.045, -0.4, 1.1); o.sway = clampN((S.q.bx - o.bx) * 0.03, -0.6, 0.6);
  }

  function drawStick(g, o, pencil, col) {
    const len = o.len, top = -len * 0.55, n = 7;
    g.strokeStyle = col; g.lineWidth = pencil ? 1.3 : 2.6;
    g.beginPath(); g.moveTo(0, -4); g.lineTo(0, -len); g.moveTo(-15, -len + 3); g.lineTo(15, -len + 3); g.stroke();
    g.lineWidth = pencil ? 1 : 1.8; if (!pencil) g.strokeStyle = '#4a5578';
    g.beginPath(); g.moveTo(0, -4);
    for (let i = 1; i <= n * 2; i++) g.lineTo(i % 2 ? 6.5 : -6.5, -4 + (top + 4) * i / (n * 2));
    g.lineTo(0, top); g.stroke();
    if (pencil) { g.beginPath(); g.ellipse(0, -1, 10, 4, 0, 0, TAU); g.stroke(); return; }
    g.fillStyle = C.navy; g.beginPath(); g.roundRect(-11, -5, 22, 8, 4); g.fill();
    g.fillStyle = C.coral; g.beginPath(); g.roundRect(-17, -len + 1, 6, 5, 2); g.roundRect(11, -len + 1, 6, 5, 2); g.fill();
  }

  function drawAntennae(g, o, pencil, col) {
    const ry = RB * o.sy;
    for (let s = -1; s <= 1; s += 2) {
      const bx = s * 8, by = -ry * 0.88, a = s * (0.32 + o.bend * 0.6) + o.sway - o.rot * 0.5, len = 21;
      const tx = bx + Math.sin(a) * len, ty = by - Math.cos(a) * len, cx = bx + Math.sin(a * 0.35) * len * 0.5, cy = by - len * 0.7;
      g.strokeStyle = col; g.lineWidth = pencil ? 1.2 : 2.2;
      g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(cx, cy, tx, ty); g.stroke();
      g.beginPath(); g.arc(tx, ty, 3.8, 0, TAU);
      if (pencil) g.stroke(); else { g.fillStyle = C.amber; g.fill(); g.lineWidth = 1.6; g.stroke(); }
    }
  }

  function drawFace(g, o, ex, ey, rx, ry, tau, look) {
    const f = o.face;
    g.strokeStyle = C.navy;
    if (tau % 3.3 < 0.09) { g.lineWidth = 2.2; g.beginPath(); g.moveTo(ex - 7, ey); g.lineTo(ex + 7, ey); g.stroke(); }
    else {
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey, 8.5, 0, TAU); g.fill(); g.lineWidth = 2; g.stroke();
      let lx = f, ly = 0.25;
      if (look) { lx = look[0] - o.bx; ly = look[1] - o.by; }
      const ll = Math.hypot(lx, ly) || 1, c = Math.cos(-o.rot), s = Math.sin(-o.rot), qx = (lx * c - ly * s) / ll * 3.4, qy = (lx * s + ly * c) / ll * 3.4;
      g.fillStyle = C.navy; g.beginPath(); g.arc(ex + qx, ey + qy, 3.8, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + qx + 1.3, ey + qy - 1.4, 1.2, 0, TAU); g.fill();
    }
    const mx = f * rx * 0.5, my = ry * 0.3;
    g.lineWidth = 2;
    if (o.w >= 0 && o.w < 0.7) { g.fillStyle = '#7a1f2b'; g.beginPath(); g.ellipse(mx, my, 3.4, 1.5 + 2.8 * Math.sin(Math.PI * o.w / 0.7), 0, 0, TAU); g.fill(); g.stroke(); }
    else { g.beginPath(); g.arc(mx, my - 3, 5, 0.35, Math.PI - 0.35); g.stroke(); }
    g.fillStyle = 'rgba(200,40,50,0.28)'; g.beginPath(); g.ellipse(f * rx * 0.68, ry * 0.08, 4, 2.5, 0, 0, TAU); g.fill();
  }

  function drawBody(g, o, pencil, col, tau, look) {
    const rx = RB * o.sx, ry = RB * o.sy, f = o.face, ex = f * rx * 0.3, ey = -ry * 0.16;
    g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU);
    if (pencil) {
      g.strokeStyle = col; g.lineWidth = 1.3; g.stroke();
      const j = hash(Math.round(tau * FPS)) - 0.5;
      g.lineWidth = 0.8; g.beginPath(); g.ellipse(j * 1.8, -j * 1.2, rx + 0.8, ry - 0.6, j * 0.08, 0.3, TAU - 0.4); g.stroke();
      g.beginPath(); g.arc(ex, ey, 8, 0, TAU); g.stroke();
      return;
    }
    g.fillStyle = C.coral; g.fill();
    g.save(); g.clip();
    g.fillStyle = '#ffb08f'; g.beginPath(); g.ellipse(-f * 3, ry * 0.62, rx * 0.72, ry * 0.5, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(120,20,40,0.16)'; g.beginPath(); g.ellipse(-f * rx * 0.95, ry * 0.1, rx * 0.55, ry * 1.1, 0, 0, TAU); g.fill();
    g.restore();
    g.strokeStyle = C.navy; g.lineWidth = 2.4; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.stroke();
    drawFace(g, o, ex, ey, rx, ry, tau, look);
  }

  function drawPogo(g, o, pencil, col, al, tau, look) {
    g.save(); g.globalAlpha = al; g.lineJoin = 'round'; g.lineCap = 'round';
    g.translate(o.fx, o.fy); g.rotate(o.rot);
    drawStick(g, o, pencil, col);
    g.translate(0, -o.len - RB * o.sy);
    drawAntennae(g, o, pencil, col);
    drawBody(g, o, pencil, col, tau, look);
    g.restore();
  }

  function drawSmear(g, px, py, o) {
    const d0 = Math.hypot(o.bx - px, o.by - py);
    if (d0 < 22) return;
    const d = Math.min(d0, RB * 2.6), dx = (o.bx - px) * d / d0, dy = (o.by - py) * d / d0;
    px = o.bx - dx; py = o.by - dy;
    const nx = -dy / d, ny = dx / d, w1 = RB * 0.82, mx = (o.bx + px) / 2, my = (o.by + py) / 2;
    g.fillStyle = C.coral; g.beginPath();
    g.moveTo(o.bx + nx * w1, o.by + ny * w1);
    g.quadraticCurveTo(mx + nx * w1 * 0.45, my + ny * w1 * 0.45, px + nx * 2.5, py + ny * 2.5);
    g.lineTo(px - nx * 2.5, py - ny * 2.5);
    g.quadraticCurveTo(mx - nx * w1 * 0.45, my - ny * w1 * 0.45, o.bx - nx * w1, o.by - ny * w1);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(29,27,58,0.55)'; g.lineWidth = 1.4; g.lineCap = 'round'; g.beginPath();
    for (let k = -1; k <= 1; k++) { const ox = nx * w1 * 0.5 * k, oy = ny * w1 * 0.5 * k; g.moveTo(px + dx * 0.2 + ox * 0.5, py + dy * 0.2 + oy * 0.5); g.lineTo(px + dx * 0.55 + ox, py + dy * 0.55 + oy); }
    g.stroke();
  }

  function drawShadow(g, o) {
    const k = clamp01(1 - (GROUND - o.fy) / 220);
    g.fillStyle = `rgba(40,30,20,${0.08 + 0.12 * k})`; g.beginPath(); g.ellipse(o.fx + 3, GROUND + 4, 10 + 14 * k, 3 + 2 * k, 0, 0, TAU); g.fill();
  }

  function drawImpact(g, o) {
    if (o.w < 0 || o.w > 0.4) return;
    const k = 1 - o.w / 0.4;
    g.strokeStyle = `rgba(29,27,58,${0.8 * k})`; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath();
    for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 3; i++) {
      const a = -0.35 - i * 0.45, x = o.fx + s * (15 + i * 2), y = GROUND - 3 - i * 4, l = 6 + 9 * k;
      g.moveTo(x, y); g.lineTo(x + s * Math.cos(a) * l, y + Math.sin(a) * l);
    }
    g.stroke();
  }

  function drawArc(g, S, td, step, F) {
    const j = Math.floor(td / HOP), a = S.x0[j % RING], b = S.x1[j % RING], lj = hopLean(S, j), d = STICK + RB, h = S.L.p.hop;
    g.save(); g.strokeStyle = 'rgba(47,111,214,0.4)'; g.lineWidth = 1.2; g.setLineDash([2, 5]); g.beginPath();
    for (let i = 0; i <= 24; i++) { const v = i / 24, x = lerp(a, b, v) + Math.sin(lj) * d, y = GROUND - h * 4 * v * (1 - v) - Math.cos(lj) * d; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke(); g.setLineDash([]);
    const f0 = Math.round(j * HOP * FPS), f1 = Math.round((j + 1) * HOP * FPS), cur = Math.floor(F / step) * step;
    for (let f = Math.ceil(f0 / step) * step, k = 0; f < f1 && k < 32; f += step, k++) {
      poseInto(S, f / FPS, S.q);
      g.strokeStyle = f === cur ? C.amber : 'rgba(29,27,58,0.4)'; g.lineWidth = f === cur ? 2.6 : 1.2;
      g.beginPath(); g.moveTo(S.q.bx - 5, S.q.by); g.lineTo(S.q.bx + 5, S.q.by); g.stroke();
    }
    g.restore();
  }

  function drawXsheet(g, F, step) {
    const X0 = 522, XW = 100, TOP = 58, ROW = 16, CX = X0 + 74;
    g.fillStyle = '#f8f3e8'; g.fillRect(X0, 14, XW, 332);
    g.strokeStyle = 'rgba(80,60,40,0.4)'; g.lineWidth = 1; g.strokeRect(X0 + 0.5, 14.5, XW - 1, 331);
    g.beginPath(); g.moveTo(X0 + 54.5, 38); g.lineTo(X0 + 54.5, 346); g.stroke();
    g.textAlign = 'left'; g.fillStyle = C.navy; g.font = '700 10px Bahnschrift'; g.fillText('EXPOSURE SHEET', X0 + 9, 30);
    g.font = '9px Bahnschrift'; g.fillStyle = 'rgba(29,27,58,0.55)'; g.fillText('FRAME', X0 + 10, 49); g.fillText('DWG', CX - 10, 49);
    for (let r = 0; r < 18; r++) {
      const f = F - 11 + r, y = TOP + r * ROW;
      if (f < 0) continue;
      if (f === F) { g.fillStyle = 'rgba(255,176,32,0.5)'; g.fillRect(X0 + 1, y - 2, XW - 2, ROW); }
      g.strokeStyle = f % FPS === 0 ? 'rgba(224,68,44,0.7)' : 'rgba(80,60,40,0.16)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(X0 + 1, y - 2.5); g.lineTo(X0 + XW - 1, y - 2.5); g.stroke();
      const al = f > F ? 0.38 : 0.9;
      g.fillStyle = `rgba(29,27,58,${al})`; g.font = '10px Cascadia Mono, Consolas, monospace';
      g.fillText(String(f % 1000 + 1).padStart(3, '0'), X0 + 12, y + 10);
      if (f % step === 0) { g.font = '700 11px Bahnschrift'; g.textAlign = 'center'; g.fillText(String(Math.floor(f / step) % 100 + 1), CX, y + 10); g.textAlign = 'left'; }
      else { g.strokeStyle = `rgba(29,27,58,${al})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(CX, y - 4); g.lineTo(CX, y + 12); g.stroke(); }
    }
  }

  function drawPencilLabels(g, step) {
    g.textAlign = 'left'; g.fillStyle = C.navy; g.font = '700 26px Bahnschrift'; g.fillText(STEPS[step - 1], 38, 56);
    g.font = '12px Segoe UI'; g.fillStyle = 'rgba(29,27,58,0.62)';
    g.fillText(`${24 / step} drawings a second, each held ${step} frame${step > 1 ? 's' : ''}`, 38, 76);
    const items = [[RED, 'drawings before'], [BLUE, 'drawings after'], [C.amber, 'one tick per drawing']];
    g.font = '10px Segoe UI'; g.lineWidth = 2; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const x = 38 + i * 112;
      g.strokeStyle = items[i][0]; g.beginPath(); g.moveTo(x, 320); g.lineTo(x + 14, 320); g.stroke();
      g.fillStyle = 'rgba(29,27,58,0.6)'; g.fillText(items[i][1], x + 20, 324);
    }
  }

  EX.add({
    cat: 'combo', id: 'combo-time-pencil', title: 'Pencil test on ones, twos and threes', aka: 'onion skin, exposure sheet, x-sheet, animating on twos, squash and stretch, smear frames, timing and spacing', tool: 'Canvas 2D (stepped time, ghost poses, smear shapes, exposure sheet)', runs: 'CPU',
    notice: 'A pogo creature bounces across animation paper, and the number of drawings is yours: on ones it gets a new drawing every frame, on twos every second frame, on threes every third. One pose function drives the squash on each contact, the stretch in the air and the antennae that follow through; stepped time samples it, the onion skin draws the samples before in red pencil and after in blue, and any drawing that jumps far from the last one gets a smear to bridge the gap. The exposure sheet on the right logs each drawing number and the frames it is held.',
    use: 'teaching timing and spacing, choosing a frame rate for character animation, pitching a hand-drawn look, animation school material',
    mix: ['mg2-onion', 'mg2-smear', 'p2-exaggeration'],
    params: [
      { key: 'step', label: 'Frames per drawing', min: 1, max: 4, step: 1, value: 2 },
      { key: 'ghosts', label: 'Onion skins each way', min: 0, max: 4, step: 1, value: 2 },
      { key: 'squash', label: 'Squash and stretch', min: 0, max: 1, step: 0.05, value: 0.75 },
      { key: 'hop', label: 'Hop height', min: 50, max: 130, step: 5, value: 105, unit: ' px' },
    ],
    prompt: 'Pencil test at 24 fps on cream animation paper with peg holes and a blue field guide: a coral one-eyed pogo creature bounces 0.75 s per hop, {hop} high, squash and stretch {squash} (the spring compresses on each contact, the body stretches along the stick in the air, the mouth opens on impact, the antennae follow through); every drawing is held for {step} frames, so 1 is on ones, 2 on twos, 3 on threes; {ghosts} onion-skin drawings each way in red pencil before and blue pencil after; a tapered smear, at most 65 px long, on any drawing that moves more than 22 px from the last; a dotted blue arc with one tick per drawing; a scrolling exposure sheet on the right with frame numbers, drawing numbers and hold lines; the eye follows the pointer and a click sends it hopping to that spot.',
    setup(cv, L) {
      const g = cv.getContext('2d'), paper = pencilPaper();
      const P = { fx: 0, fy: 0, rot: 0, len: STICK, sx: 1, sy: 1, bx: 0, by: 0, face: 1, w: -1, bend: 0, sway: 0 };
      const S = { L, x0: new Float32Array(RING), x1: new Float32Array(RING), n: 0, dir: 1, target: -1, still: 0, rnd: EX.rng(23), q: { ...P }, look: null, now: 0 };
      cv.addEventListener('pointerdown', e => { S.target = clampN(stageXY(cv, e)[0], XMIN, XMAX); S.still = 0; S.n = Math.min(S.n, Math.floor(S.now / HOP) + 1); });
      cv.addEventListener('pointermove', e => { S.look = stageXY(cv, e); });
      cv.addEventListener('pointerleave', () => { S.look = null; });
      return t => {
        S.now = t;
        const step = Math.round(L.p.step), ng = Math.round(L.p.ghosts), F = Math.floor(t * FPS), dd = step / FPS, td = Math.floor(F / step) * dd;
        planHops(S, Math.floor((td + ng * dd + 0.1) / HOP) + 1);
        g.drawImage(paper, 0, 0);
        drawArc(g, S, td, step, F);
        for (let k = ng; k >= 1; k--) for (let s = -1; s <= 1; s += 2) {
          const tk = td + s * k * dd;
          if (tk < 0) continue;
          withLag(S, tk, P); drawPogo(g, P, true, s < 0 ? RED : BLUE, 0.62 * (1 - (k - 1) / (ng + 1)), tk, null);
        }
        withLag(S, Math.max(0, td - dd), P);
        const px = P.bx, py = P.by;
        withLag(S, td, P);
        drawShadow(g, P);
        if (step > 1) drawSmear(g, px, py, P);
        drawPogo(g, P, false, C.navy, 1, td, S.look);
        drawImpact(g, P);
        drawXsheet(g, F, step);
        drawPencilLabels(g, step);
      };
    },
  });

  const NB = 16, BR = 9.5, SIMDT = 1 / 240, RATE = 120, MAXF = 1500, MAXE = 48, GN = 160;
  const FX0 = 62, FX1 = 578, FY0 = 38, FY1 = 270, TCX = 320, TCY = 154, PR = 15, VIEW = 296;
  const POCK = [[FX0 + 2, FY0 + 2], [TCX, FY0 - 4], [FX1 - 2, FY0 + 2], [FX0 + 2, FY1 - 2], [TCX, FY1 + 4], [FX1 - 2, FY1 - 2]];
  const BALLC = ['#f4efe6', C.amber, C.cyan, C.coral, C.violet, '#ff8a3d', C.green, '#a8324a', '#16161f'];
  const RACK = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
  const AIM = 1.6, THR = 0.3, HOLD = 1.1, FADE = 0.45;

  function poolTable() {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = VIEW; const g = cv.getContext('2d');
    g.fillStyle = '#0b0b10'; g.fillRect(0, 0, W, VIEW);
    const wood = g.createLinearGradient(0, 16, 0, 292); wood.addColorStop(0, '#53321f'); wood.addColorStop(0.5, '#2e1a11'); wood.addColorStop(1, '#46291b');
    g.fillStyle = wood; g.beginPath(); g.roundRect(FX0 - 22, FY0 - 22, FX1 - FX0 + 44, FY1 - FY0 + 44, 16); g.fill();
    g.strokeStyle = 'rgba(255,220,170,0.2)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#0b2a33'; g.fillRect(FX0 - 7, FY0 - 7, FX1 - FX0 + 14, FY1 - FY0 + 14);
    const felt = g.createRadialGradient(TCX, TCY - 10, 20, TCX, TCY, 330); felt.addColorStop(0, '#217282'); felt.addColorStop(0.6, '#16505d'); felt.addColorStop(1, '#0d313b');
    g.fillStyle = felt; g.fillRect(FX0, FY0, FX1 - FX0, FY1 - FY0);
    const r = EX.rng(9);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.03})`; g.fillRect(FX0 + r() * (FX1 - FX0), FY0 + r() * (FY1 - FY0), 1, 1); }
    const hx = FX0 + (FX1 - FX0) * 0.25;
    g.strokeStyle = 'rgba(244,239,230,0.12)'; g.beginPath(); g.moveTo(hx, FY0); g.lineTo(hx, FY1); g.stroke();
    g.fillStyle = 'rgba(244,239,230,0.3)'; g.beginPath(); g.arc(FX0 + (FX1 - FX0) * 0.72, TCY, 2, 0, TAU); g.fill();
    g.fillStyle = '#e8c27a';
    for (let k = 1; k < 8; k++) if (k !== 4) { const x = FX0 + (FX1 - FX0) * k / 8; for (const y of [FY0 - 14, FY1 + 14]) { g.beginPath(); g.moveTo(x, y - 3); g.lineTo(x + 2, y); g.lineTo(x, y + 3); g.lineTo(x - 2, y); g.fill(); } }
    for (let k = 1; k < 4; k++) { const y = FY0 + (FY1 - FY0) * k / 4; for (const x of [FX0 - 14, FX1 + 14]) { g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x, y + 2); g.lineTo(x + 3, y); g.lineTo(x, y - 2); g.fill(); } }
    for (const p of POCK) {
      const pg = g.createRadialGradient(p[0], p[1], 2, p[0], p[1], PR + 3); pg.addColorStop(0, '#000'); pg.addColorStop(0.75, '#05080a'); pg.addColorStop(1, '#2a1a12');
      g.fillStyle = pg; g.beginPath(); g.arc(p[0], p[1], PR + 3, 0, TAU); g.fill();
    }
    return cv;
  }

  function ballSprites() {
    const s = BR * 2 + 2, shade = document.createElement('canvas'); shade.width = shade.height = s;
    const g = shade.getContext('2d'); g.translate(BR + 1, BR + 1);
    const rim = g.createRadialGradient(0, 0, BR * 0.4, 0, 0, BR); rim.addColorStop(0, 'rgba(0,0,10,0)'); rim.addColorStop(1, 'rgba(0,0,10,0.55)');
    g.fillStyle = rim; g.beginPath(); g.arc(0, 0, BR, 0, TAU); g.fill();
    const hi = g.createRadialGradient(-BR * 0.38, -BR * 0.42, 0, -BR * 0.38, -BR * 0.42, BR * 0.6); hi.addColorStop(0, 'rgba(255,255,255,0.9)'); hi.addColorStop(0.35, 'rgba(255,255,255,0.25)'); hi.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hi; g.beginPath(); g.arc(0, 0, BR, 0, TAU); g.fill();
    const shadow = document.createElement('canvas'); shadow.width = shadow.height = s + 8;
    const h = shadow.getContext('2d'), sg = h.createRadialGradient(s / 2 + 4, s / 2 + 4, 0, s / 2 + 4, s / 2 + 4, BR * 1.25);
    sg.addColorStop(0, 'rgba(0,0,0,0.5)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); h.fillStyle = sg; h.fillRect(0, 0, s + 8, s + 8);
    return { shade, shadow };
  }

  function poolState(L) {
    const f64 = () => new Float64Array(NB), f32 = n => new Float32Array(n);
    return {
      L, px: f64(), py: f64(), vx: f64(), vy: f64(), sx: f64(), sy: f64(), sz: f64(), alive: new Uint8Array(NB), sunkT: f32(NB), sunkP: new Uint8Array(NB),
      rec: f32(MAXF * NB * 5), recA: new Uint8Array(MAXF * NB), nF: 1, evT: f32(MAXE), evX: f32(MAXE), evY: f32(MAXE), evF: f32(MAXE), nEv: 0,
      realAt: f32(MAXF), spd: f32(MAXF), gw: f32(MAXF), camX: f32(MAXF), camY: f32(MAXF), graphY: f32(GN), total: 0, ks: 0, kf: 0, kw: 0,
      rr: EX.rng(41), shot: 0, shotStart: 0, struck: false, playStart: 0, angle: 0, power: 1600, off: 0, pullFrom: -1, aimP: null, now: 0,
    };
  }

  function poolRecord(B, f) {
    for (let i = 0; i < NB; i++) {
      const k = (f * NB + i) * 5;
      B.rec[k] = B.px[i]; B.rec[k + 1] = B.py[i]; B.rec[k + 2] = B.sx[i]; B.rec[k + 3] = B.sy[i]; B.rec[k + 4] = B.sz[i]; B.recA[f * NB + i] = B.alive[i];
    }
  }

  function poolRack(B) {
    const rr = B.rr, ax = FX0 + (FX1 - FX0) * 0.72;
    B.px[0] = FX0 + (FX1 - FX0) * 0.2; B.py[0] = TCY + (rr() - 0.5) * 70;
    let k = 1;
    for (let row = 0; row < 5; row++) for (let j = 0; j <= row; j++) { B.px[k] = ax + row * BR * 2 * 0.866 + 0.03 * row; B.py[k] = TCY + (j - row / 2) * (BR * 2 + 0.06) + (rr() - 0.5) * 0.2; k++; }
    for (let i = 0; i < NB; i++) {
      const a = rr() * TAU, z = 0.35 + rr() * 0.65, q = Math.sqrt(1 - z * z);
      B.vx[i] = 0; B.vy[i] = 0; B.alive[i] = 1; B.sunkT[i] = -1; B.sx[i] = q * Math.cos(a); B.sy[i] = q * Math.sin(a); B.sz[i] = z;
    }
    B.nF = 1; B.nEv = 0; poolRecord(B, 0);
  }

  function poolEvent(B, time, x, y, f) {
    const n = B.nEv;
    if (n && time - B.evT[n - 1] < 0.09) { if (f > B.evF[n - 1]) { B.evX[n - 1] = x; B.evY[n - 1] = y; B.evF[n - 1] = f; } return; }
    if (n >= MAXE) return;
    B.evT[n] = time; B.evX[n] = x; B.evY[n] = y; B.evF[n] = f; B.nEv++;
  }

  function poolRoll(B, i, th, kx, ky) {
    const c = Math.cos(th), sn = Math.sin(th), x = B.sx[i], y = B.sy[i], z = B.sz[i], kd = kx * x + ky * y;
    B.sx[i] = x * c + ky * z * sn + kx * kd * (1 - c);
    B.sy[i] = y * c - kx * z * sn + ky * kd * (1 - c);
    B.sz[i] = z * c + (kx * y - ky * x) * sn;
  }

  function poolMove(B, i) {
    const s = Math.hypot(B.vx[i], B.vy[i]);
    if (s < 1e-3) { B.vx[i] = 0; B.vy[i] = 0; return; }
    const ns = Math.max(0, s - (70 + 0.35 * s) * SIMDT), k = ns / s, ux = B.vx[i] / s, uy = B.vy[i] / s;
    B.vx[i] *= k; B.vy[i] *= k; B.px[i] += B.vx[i] * SIMDT; B.py[i] += B.vy[i] * SIMDT;
    poolRoll(B, i, ns * SIMDT / BR, -uy, ux);
  }

  function poolCushion(B, i, time) {
    const x = B.px[i], y = B.py[i];
    let near = false;
    for (let p = 0; p < 6; p++) {
      const dx = x - POCK[p][0], dy = y - POCK[p][1], d2 = dx * dx + dy * dy;
      if (d2 < PR * PR || (d2 < 900 && (x < FX0 - BR || x > FX1 + BR || y < FY0 - BR || y > FY1 + BR))) { B.alive[i] = 0; B.sunkT[i] = time; B.sunkP[i] = p; poolEvent(B, time, POCK[p][0], POCK[p][1], 0.75); return; }
      if (d2 < (PR + BR * 1.4) * (PR + BR * 1.4)) near = true;
    }
    if (near) return;
    if (x < FX0 + BR) { B.px[i] = FX0 + BR; B.vx[i] = Math.abs(B.vx[i]) * 0.78; } else if (x > FX1 - BR) { B.px[i] = FX1 - BR; B.vx[i] = -Math.abs(B.vx[i]) * 0.78; }
    if (y < FY0 + BR) { B.py[i] = FY0 + BR; B.vy[i] = Math.abs(B.vy[i]) * 0.78; } else if (y > FY1 - BR) { B.py[i] = FY1 - BR; B.vy[i] = -Math.abs(B.vy[i]) * 0.78; }
  }

  function poolCollide(B, i, j, time) {
    const dx = B.px[j] - B.px[i], dy = B.py[j] - B.py[i], d2 = dx * dx + dy * dy, m = 2 * BR;
    if (d2 >= m * m || d2 < 1e-9) return;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ov = (m - d) / 2;
    B.px[i] -= nx * ov; B.py[i] -= ny * ov; B.px[j] += nx * ov; B.py[j] += ny * ov;
    const vn = (B.vx[i] - B.vx[j]) * nx + (B.vy[i] - B.vy[j]) * ny;
    if (vn <= 0) return;
    const J = vn * 0.97;
    B.vx[i] -= J * nx; B.vy[i] -= J * ny; B.vx[j] += J * nx; B.vy[j] += J * ny;
    if (vn > 160) poolEvent(B, time, (B.px[i] + B.px[j]) / 2, (B.py[i] + B.py[j]) / 2, Math.min(1, 0.3 + vn / 1400));
  }

  function poolRun(B) {
    B.vx[0] = Math.cos(B.angle) * B.power; B.vy[0] = Math.sin(B.angle) * B.power; B.nEv = 0;
    poolEvent(B, 0, B.px[0], B.py[0], 0.85);
    let f = 1;
    for (let s = 1; s < MAXF * 2 && f < MAXF; s++) {
      const time = s * SIMDT;
      for (let i = 0; i < NB; i++) if (B.alive[i]) { poolMove(B, i); if (B.alive[i]) poolCushion(B, i, time); }
      for (let i = 0; i < NB; i++) for (let j = i + 1; j < NB; j++) if (B.alive[i] && B.alive[j]) poolCollide(B, i, j, time);
      if (s % 2) continue;
      poolRecord(B, f++);
      let moving = false;
      for (let i = 0; i < NB; i++) if (B.alive[i] && Math.abs(B.vx[i]) + Math.abs(B.vy[i]) > 4) moving = true;
      if (!moving && s > 120) break;
    }
    B.nF = f; poolRemap(B);
  }

  function poolRemap(B) {
    const p = B.L.p, slow = p.slow, fast = p.fast, win = p.win;
    let acc = 0;
    for (let f = 0; f < B.nF; f++) {
      const tau = f / RATE;
      let gm = 0, wx = 0, wy = 0, ws = 0;
      for (let e = 0; e < B.nEv; e++) { const u = (tau - B.evT[e]) / win, w = B.evF[e] * Math.exp(-u * u); if (w > gm) gm = w; wx += w * B.evX[e]; wy += w * B.evY[e]; ws += w; }
      B.gw[f] = gm; B.spd[f] = fast - (fast - slow) * gm; B.camX[f] = ws > 1e-6 ? wx / ws : TCX; B.camY[f] = ws > 1e-6 ? wy / ws : TCY;
      B.realAt[f] = acc; acc += 1 / RATE / B.spd[f];
    }
    B.total = B.realAt[B.nF - 1]; B.ks = slow; B.kf = fast; B.kw = win;
    for (let k = 0; k < GN; k++) B.graphY[k] = poolInterp(B, B.spd, poolFrameAt(B, k / (GN - 1) * B.total));
  }

  function poolFrameAt(B, r) {
    const n = B.nF;
    if (r <= 0 || n < 2) return 0;
    if (r >= B.realAt[n - 1]) return n - 1;
    let lo = 0, hi = n - 1;
    for (let k = 0; k < 20 && hi - lo > 1; k++) { const mid = (lo + hi) >> 1; if (B.realAt[mid] <= r) lo = mid; else hi = mid; }
    return lo + (r - B.realAt[lo]) / (B.realAt[hi] - B.realAt[lo]);
  }

  const poolInterp = (B, arr, ff) => { const i = Math.min(B.nF - 1, Math.floor(ff)), j = Math.min(B.nF - 1, i + 1); return lerp(arr[i], arr[j], ff - i); };

  function poolRetime(B, t) {
    const p = B.L.p;
    if (p.slow === B.ks && p.fast === B.kf && p.win === B.kw) return;
    const ff = poolFrameAt(B, t - B.playStart);
    poolRemap(B);
    B.playStart = t - poolInterp(B, B.realAt, ff);
  }

  const pullBack = a => 8 + 48 * ease.out(Math.min(1, a / 0.9));

  function aimAngle(B, a) {
    if (B.aimP) return Math.atan2(B.aimP[1] - B.rec[1], B.aimP[0] - B.rec[0]);
    const base = Math.atan2(B.rec[6] - B.rec[1], B.rec[5] - B.rec[0]) + B.off;
    return base + 0.05 * Math.sin(a * 3.1) * Math.max(0, 1 - a / (AIM - THR));
  }

  function ballCap(g, a, b, c, rad, col) {
    if (c < -0.25) return;
    g.fillStyle = col; g.beginPath(); g.ellipse(a * BR * 0.95, b * BR * 0.95, rad * BR * Math.max(0.14, c), rad * BR, Math.atan2(b, a), 0, TAU); g.fill();
  }

  function drawBall(g, spr, n, x, y, s0, s1, s2, al) {
    g.save(); g.globalAlpha = al; g.translate(x, y); g.beginPath(); g.arc(0, 0, BR, 0, TAU); g.clip();
    const stripe = n > 8;
    g.fillStyle = BALLC[stripe ? n - 8 : n]; g.fillRect(-BR, -BR, BR * 2, BR * 2);
    if (stripe) { ballCap(g, s0, s1, s2, 0.72, BALLC[0]); ballCap(g, -s0, -s1, -s2, 0.72, BALLC[0]); }
    else if (n === 0) { ballCap(g, s0, s1, s2, 0.2, C.coral); ballCap(g, -s0, -s1, -s2, 0.2, C.coral); }
    else {
      ballCap(g, s0, s1, s2, 0.46, BALLC[0]);
      if (s2 > 0.5) { g.fillStyle = C.navy; g.font = '700 7px Segoe UI'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), s0 * BR * 0.95, s1 * BR * 0.95 + 0.4); }
    }
    g.drawImage(spr.shade, -BR - 1, -BR - 1);
    g.restore();
  }

  function drawBalls(g, B, spr, ff, tau) {
    const fi = Math.min(B.nF - 1, Math.floor(ff)), f2 = Math.min(B.nF - 1, fi + 1), fr = ff - fi, R = B.rec;
    const sh = Math.max(0, ff - (B.struck ? poolInterp(B, B.spd, ff) : 0)), hi = Math.min(B.nF - 1, Math.floor(sh)), h2 = Math.min(B.nF - 1, hi + 1), hr = sh - hi;
    for (let i = 0; i < NB; i++) if (B.recA[fi * NB + i]) { const a = (fi * NB + i) * 5, b = (f2 * NB + i) * 5; g.drawImage(spr.shadow, lerp(R[a], R[b], fr) - BR - 2, lerp(R[a + 1], R[b + 1], fr) - BR + 1); }
    for (let i = 0; i < NB; i++) {
      const n = i ? RACK[i - 1] : 0;
      if (!B.recA[fi * NB + i]) {
        const u = (tau - B.sunkT[i]) / 0.18, p = POCK[B.sunkP[i]];
        if (B.sunkT[i] >= 0 && u >= 0 && u < 1) { g.save(); g.translate(p[0], p[1]); g.scale(1 - u, 1 - u); drawBall(g, spr, n, 0, 0, 0, 0, 1, 1 - u * 0.5); g.restore(); }
        continue;
      }
      const a = (fi * NB + i) * 5, b = (f2 * NB + i) * 5, c = (hi * NB + i) * 5, d = (h2 * NB + i) * 5;
      const x = lerp(R[a], R[b], fr), y = lerp(R[a + 1], R[b + 1], fr), ox = lerp(R[c], R[d], hr), oy = lerp(R[c + 1], R[d + 1], hr), len = Math.hypot(x - ox, y - oy);
      if (len > 1.5) { g.globalAlpha = Math.min(0.5, len / 40); g.strokeStyle = BALLC[n > 8 ? n - 8 : n]; g.lineWidth = BR * 1.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(ox, oy); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1; }
      drawBall(g, spr, n, x, y, R[a + 2], R[a + 3], R[a + 4], len > 1.5 ? Math.max(0.5, 1 - len / (len + 5 * BR)) : 1);
    }
  }

  function drawRipples(g, B, tau, z) {
    g.lineWidth = 1.6 / z;
    for (let e = 0; e < B.nEv; e++) {
      const u = (tau - B.evT[e]) / 0.35;
      if (u < 0 || u >= 1) continue;
      g.strokeStyle = `rgba(244,239,230,${(1 - u) * B.evF[e] * 0.8})`; g.beginPath(); g.arc(B.evX[e], B.evY[e], BR + u * 52, 0, TAU); g.stroke();
    }
  }

  function drawCue(g, B, aimT, playR) {
    let pull, al = 1;
    if (!B.struck) pull = aimT < AIM - THR ? pullBack(aimT) : lerp(B.pullFrom >= 0 ? B.pullFrom : pullBack(AIM - THR), -3, ease.inExpo((aimT - AIM + THR) / THR));
    else { pull = -3 - Math.min(1, playR / 0.12) * 6; al = 1 - clamp01((playR - 0.15) / 0.35); }
    if (al <= 0) return;
    const a = B.struck ? B.angle : aimAngle(B, aimT), x = B.rec[0], y = B.rec[1], dx = Math.cos(a), dy = Math.sin(a), tip = BR + 3 + pull;
    if (!B.struck) { g.strokeStyle = 'rgba(244,239,230,0.28)'; g.lineWidth = 1; g.setLineDash([3, 6]); g.beginPath(); g.moveTo(x + dx * (BR + 4), y + dy * (BR + 4)); g.lineTo(x + dx * 170, y + dy * 170); g.stroke(); g.setLineDash([]); }
    g.save(); g.globalAlpha = al; g.translate(x - dx * tip, y - dy * tip); g.rotate(a + Math.PI);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.moveTo(4, 4); g.lineTo(334, 2); g.lineTo(334, 13); g.lineTo(4, 8); g.fill();
    const sg = g.createLinearGradient(0, 0, 330, 0); sg.addColorStop(0, '#f1e4c8'); sg.addColorStop(0.55, '#d6b07c'); sg.addColorStop(0.58, '#2a1a12'); sg.addColorStop(1, '#140c08');
    g.fillStyle = sg; g.beginPath(); g.moveTo(0, -2.2); g.lineTo(330, -5); g.lineTo(330, 5); g.lineTo(0, 2.2); g.fill();
    g.fillStyle = '#fbf8f0'; g.fillRect(0, -2.3, 7, 4.6); g.fillStyle = '#3f7fd0'; g.fillRect(-1.5, -2.2, 2, 4.4);
    g.restore();
  }

  function drawRampPanel(g, B, r, sp, gwv) {
    const GX0 = 128, GX1 = 618, GY0 = 308, GY1 = 350, top = Math.max(1, B.L.p.fast), yOf = s => GY1 - s / top * (GY1 - GY0);
    g.fillStyle = '#0b0b10'; g.fillRect(0, VIEW, W, H - VIEW);
    g.textAlign = 'left'; g.font = '600 10px Bahnschrift'; g.fillStyle = 'rgba(244,239,230,0.5)'; g.fillText('PLAYBACK SPEED', 22, 318);
    g.font = '600 26px Bahnschrift'; g.fillStyle = gwv > 0.4 ? C.coral : C.cream; g.fillText(sp.toFixed(2) + 'x', 22, 348);
    if (!B.struck) { g.font = '12px Segoe UI'; g.fillStyle = 'rgba(244,239,230,0.55)'; g.fillText('Point to aim, click to shoot. The speed ramp is built after the shot.', GX0, 334); return; }
    g.strokeStyle = 'rgba(244,239,230,0.22)'; g.lineWidth = 1; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(GX0, yOf(1)); g.lineTo(GX1, yOf(1)); g.stroke(); g.setLineDash([]);
    g.font = '9px Bahnschrift'; g.fillStyle = 'rgba(244,239,230,0.4)'; g.fillText('1x', GX0 - 16, yOf(1) + 3);
    const fill = g.createLinearGradient(0, GY0, 0, GY1); fill.addColorStop(0, 'rgba(255,176,32,0.32)'); fill.addColorStop(1, 'rgba(255,90,54,0.04)');
    g.fillStyle = fill; g.beginPath(); g.moveTo(GX0, GY1);
    for (let k = 0; k < GN; k++) g.lineTo(GX0 + k / (GN - 1) * (GX1 - GX0), yOf(B.graphY[k]));
    g.lineTo(GX1, GY1); g.fill();
    g.strokeStyle = 'rgba(244,239,230,0.85)'; g.lineWidth = 1.5; g.beginPath();
    for (let k = 0; k < GN; k++) { const x = GX0 + k / (GN - 1) * (GX1 - GX0), y = yOf(B.graphY[k]); if (k) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
    g.fillStyle = C.amber;
    for (let e = 0; e < B.nEv; e++) { const x = GX0 + poolInterp(B, B.realAt, B.evT[e] * RATE) / B.total * (GX1 - GX0); g.beginPath(); g.moveTo(x, GY1 + 1); g.lineTo(x + 3.5, GY1 + 6); g.lineTo(x - 3.5, GY1 + 6); g.fill(); }
    const px = GX0 + clamp01(r / B.total) * (GX1 - GX0);
    g.strokeStyle = C.cream; g.lineWidth = 1.2; g.beginPath(); g.moveTo(px, GY0 - 4); g.lineTo(px, GY1 + 2); g.stroke();
    g.fillStyle = C.cream; g.beginPath(); g.arc(px, yOf(sp), 3.5, 0, TAU); g.fill();
  }

  function drawRampHud(g, B, gwv, fade) {
    g.textAlign = 'left'; g.font = '600 10px Bahnschrift';
    g.fillStyle = 'rgba(11,11,16,0.7)'; g.beginPath(); g.roundRect(10, 6, 74, 18, 9); g.fill();
    g.fillStyle = 'rgba(244,239,230,0.8)'; g.fillText('BREAK ' + String(B.shot).padStart(2, '0'), 20, 19);
    const k = clamp01((gwv - 0.25) / 0.3) * (1 - fade);
    if (k <= 0) return;
    g.globalAlpha = k; g.fillStyle = 'rgba(11,11,16,0.75)'; g.beginPath(); g.roundRect(530, 6, 100, 18, 9); g.fill();
    g.fillStyle = C.coral; g.beginPath(); g.arc(542, 15, 3.5, 0, TAU); g.fill();
    g.fillStyle = C.cream; g.fillText('SLOW MOTION', 551, 19); g.globalAlpha = 1;
  }

  function drawPoolFrame(g, B, table, spr, t) {
    const r = B.struck ? t - B.playStart : 0, ff = B.struck ? poolFrameAt(B, r) : 0, tau = ff / RATE;
    const gwv = B.struck ? poolInterp(B, B.gw, ff) : 0, sp = B.struck ? poolInterp(B, B.spd, ff) : 1, k = gwv * gwv * (3 - 2 * gwv);
    const z = 1 + (B.L.p.zoom - 1) * k, hw = TCX / z, hh = TCY / z;
    const cx = clampN(lerp(TCX, B.struck ? poolInterp(B, B.camX, ff) : TCX, k), FX0 - 26 + hw, FX1 + 26 - hw), cy = clampN(lerp(TCY, B.struck ? poolInterp(B, B.camY, ff) : TCY, k), FY0 - 26 + hh, FY1 + 26 - hh);
    g.save(); g.beginPath(); g.rect(0, 0, W, VIEW); g.clip();
    g.fillStyle = '#0b0b10'; g.fillRect(0, 0, W, VIEW);
    g.translate(TCX, TCY); g.scale(z, z); g.translate(-cx, -cy);
    g.drawImage(table, 0, 0);
    if (B.struck) drawRipples(g, B, tau, z);
    drawBalls(g, B, spr, ff, tau);
    drawCue(g, B, t - B.shotStart, r);
    g.restore();
    const out = B.struck ? clamp01((r - B.total - HOLD) / FADE) : 0, inn = B.shot > 1 ? clamp01(1 - (t - B.shotStart) / 0.35) : 0, fade = Math.max(out, inn);
    if (fade > 0) { g.fillStyle = `rgba(11,11,16,${fade})`; g.fillRect(0, 0, W, VIEW); }
    drawRampHud(g, B, gwv, fade);
    drawRampPanel(g, B, r, sp, gwv);
  }

  EX.add({
    cat: 'combo', id: 'combo-time-ramp', title: 'Pool break with an automatic speed ramp', aka: 'speed ramp, time remapping, slow-motion replay, bullet time, shutter angle, event-driven slow motion', tool: 'Canvas 2D (recorded circle physics, event-driven time remap, shutter streaks)', runs: 'CPU',
    notice: 'The break is simulated first, at 240 steps a second, and recorded; every hard hit and every pot becomes a time marker. Then the clock is remapped: playback runs fast between hits and eases down into slow motion around each marker, the camera punches in on the hit, and a 180-degree shutter turns fast balls into streaks while slow ones stay crisp. The graph under the table is that remap curve, with the playhead and the hit markers.',
    use: 'sports and product replays, physics hero shots, highlight reels, making a simulation read at the moment that matters',
    mix: ['hexballs', 'clip-speed-ramp', 'mg2-graph'],
    params: [
      { key: 'slow', label: 'Slow-motion speed', min: 0.05, max: 0.5, step: 0.01, value: 0.12, unit: 'x' },
      { key: 'fast', label: 'Speed between hits', min: 1, max: 4, step: 0.1, value: 2, unit: 'x' },
      { key: 'win', label: 'Ramp width', min: 0.04, max: 0.3, step: 0.01, value: 0.12, unit: ' s' },
      { key: 'zoom', label: 'Camera punch-in', min: 1, max: 1.8, step: 0.05, value: 1.35, unit: 'x' },
    ],
    prompt: 'Top-down pool break as a sports replay: 15 balls in coral, amber, cyan, violet, green and maroon, solids and stripes that roll with visible spots, on deep teal felt with a walnut rail; simulate the break first at 240 steps a second and record it, mark every hit above 160 px/s and every pot, then remap time so playback runs at {fast} between hits and eases down to {slow} within a Gaussian {win} wide around each marker; the camera punches in to {zoom} on the hit, ripples ring out from each impact, a 180-degree shutter gives fast balls streaks and keeps slow ones crisp; a speed graph under the table shows the remap curve, hit markers and a playhead; point to aim the cue, click to shoot.',
    setup(cv, L) {
      const g = cv.getContext('2d'), table = poolTable(), spr = ballSprites(), B = poolState(L);
      const newShot = at => { B.shot++; B.shotStart = at; B.struck = false; poolRack(B); B.power = 1500 + B.rr() * 450; B.off = (B.rr() - 0.5) * 0.06; B.pullFrom = -1; };
      newShot(0);
      cv.addEventListener('pointermove', e => { B.aimP = stageXY(cv, e); });
      cv.addEventListener('pointerleave', () => { B.aimP = null; });
      cv.addEventListener('pointerdown', e => {
        B.aimP = stageXY(cv, e);
        if (B.struck) { newShot(B.now); return; }
        const a = B.now - B.shotStart;
        if (a < AIM - THR) { B.pullFrom = pullBack(a); B.shotStart = B.now - (AIM - THR); }
      });
      return t => {
        B.now = t;
        if (!B.struck && t - B.shotStart >= AIM) { B.angle = aimAngle(B, AIM); B.struck = true; B.playStart = B.shotStart + AIM; poolRun(B); }
        if (B.struck && t > B.playStart + B.total + HOLD + FADE) newShot(B.playStart + B.total + HOLD + FADE);
        if (B.struck) poolRetime(B, t);
        drawPoolFrame(g, B, table, spr, t);
      };
    },
  });

  const ECHO_RING = `uniform float uTau,uShut,uS,uN,uFrame,uCam,uGlow;
const float R0=.3,DR=.088,RT=.026,FOC=1.48,PER=16.;
vec2 CS[12];
float rr(float k){return R0+DR*k;}
void angles(float tau){for(int i=0;i<12;i++){if(float(i)>=uN) break; float a=6.2831853*(5.+float(i))*tau/PER; CS[i]=vec2(cos(a),sin(a));}}
float ring(vec3 p,float k){vec2 c=CS[int(k)]; float u=dot(p.yz,c),w=dot(p.yz,vec2(-c.y,c.x)); return length(vec2(length(vec2(p.x,u))-rr(k),w))-RT;}
float axle(vec3 p){float e=rr(uN-1.)+.16; vec2 d=vec2(length(p.yz)-.012,abs(p.x)-e); float c=min(max(d.x,d.y),0.)+length(max(d,0.)); float hub=length(p)-.085; float cap=length(vec3(abs(p.x)-e,p.yz))-.04; return min(c,min(hub,cap));}
vec2 map(vec3 p){float r=length(p),k=clamp(floor((r-R0)/DR+.5),0.,uN-1.),d=1e5,id=-1.;
  for(int i=-1;i<=1;i++){float j=k+float(i); if(j<0.||j>uN-1.) continue; float e=ring(p,j); if(e<d){d=e;id=j;}}
  float cp=1e5; if(k>=2.) cp=r-rr(k-2.); if(k+2.<=uN-1.) cp=min(cp,rr(k+2.)-r); d=min(d,cp-RT);
  float a=axle(p); if(a<d){d=a;id=-2.;} return vec2(d,id);}
vec3 nrm(vec3 p){vec2 e=vec2(.0015,-.0015); return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
vec3 env(vec3 d){vec3 c=mix(vec3(.02,.02,.04),vec3(.08,.07,.13),smoothstep(-.3,.6,d.y));
  c+=vec3(1.,.9,.76)*2.4*smoothstep(.5,.85,d.y)*smoothstep(.65,.1,abs(d.x+.35))*smoothstep(.9,.2,abs(d.z-.2));
  c+=vec3(.17,.77,.9)*1.9*smoothstep(.72,.92,d.x)*smoothstep(.6,.15,abs(d.y-.1));
  c+=vec3(1.,.35,.21)*.4*smoothstep(-.2,-.75,d.y);
  c+=vec3(.48,.36,1.)*1.3*smoothstep(.78,.95,-d.z)*smoothstep(.5,.1,abs(d.y)); return c;}
vec3 shade(vec3 p,vec3 rd,float id){vec3 n=nrm(p),r=reflect(rd,n); float fr=pow(1.-max(dot(n,-rd),0.),4.);
  vec3 tint=id<-1.5?vec3(.62,.66,.75):(mod(id,2.)<.5?vec3(1.,.76,.44):vec3(1.,.45,.32));
  vec3 e=env(r),c=tint*e*(.75+.45*fr)+e*fr*.35;
  c+=tint*.12*max(dot(n,normalize(vec3(-.4,.8,.5))),0.);
  c+=tint*uGlow*(.2+1.1*pow(1.-abs(dot(n,rd)),2.)); return c;}
vec4 render(vec3 ro,vec3 rd,float rb){float b=dot(ro,rd),c=dot(ro,ro)-rb*rb,h=b*b-c; if(h<0.) return vec4(0); h=sqrt(h);
  float t=max(-b-h,.01),te=-b+h,bd=1e5,bt=t,bi=-1.,px=1.4/(uRes.y*FOC);
  for(int i=0;i<90;i++){vec3 p=ro+rd*t; vec2 m=map(p); float q=m.x/t; if(q<bd){bd=q;bt=t;bi=m.y;} if(m.x<.0004*t||t>te) break; t+=max(m.x,.002);}
  float cov=1.-smoothstep(0.,px,bd); if(cov<=0.) return vec4(0);
  return vec4(shade(ro+rd*bt,rd,bi)*cov,cov);}
void main(){vec2 fc=gl_FragCoord.xy,uv=(fc-.5*uRes)/uRes.y;
  vec3 ro=vec3(sin(uCam)*3.4,.8,cos(uCam)*3.4),ww=normalize(-ro),uu=normalize(cross(ww,vec3(0,1,0))),vv=cross(uu,ww),rd=normalize(uv.x*uu+uv.y*vv+FOC*ww);
  float j=uS>1.?fract(uFrame*.618034):0.,rb=rr(uN-1.)+RT+.22;
  vec4 acc=vec4(0);
  for(int s=0;s<6;s++){if(float(s)>=uS) break; angles(uTau-uShut*(float(s)+j)/uS); acc+=render(ro,rd,rb);}
  o=acc/uS;}`;

  const ECHO_COMP = `uniform sampler2D uCur,uPrev,uH0,uH1,uH2,uH3,uH4,uH5,uH6,uH7; uniform float uHead,uEN,uDecay,uBlend,uSoft,uGlow;
vec3 tnt(float a){return mix(vec3(1.,.6,.42),vec3(.42,.52,1.),clamp((a-1.)/6.,0.,1.));}
vec3 ech(vec3 acc,sampler2D s,float j){float a=mod(uHead-j+8.,8.)+1.; if(a>uEN) return acc; vec3 h=texture(s,vUv).rgb*tnt(a)*pow(uDecay,a); return acc+h*(1.-acc);}
void main(){vec4 c=texture(uCur,vUv); vec2 q=vUv-.5;
  vec3 bg=mix(vec3(.05,.045,.08),vec3(.012,.012,.02),smoothstep(0.,.8,length(q*vec2(1.7,1.))));
  bg+=vec3(.48,.36,1.)*.06*exp(-dot(q,q)*7.)*(1.+2.5*uGlow);
  vec3 e=vec3(0); e=ech(e,uH0,0.); e=ech(e,uH1,1.); e=ech(e,uH2,2.); e=ech(e,uH3,3.); e=ech(e,uH4,4.); e=ech(e,uH5,5.); e=ech(e,uH6,6.); e=ech(e,uH7,7.);
  vec3 col=c.rgb+(1.-(1.-bg)*(1.-e))*(1.-c.a);
  vec3 pv=texture(uPrev,vUv).rgb; col=max(col,mix(bg,pv,uBlend)); o=vec4(mix(col,pv,uSoft),1);}`;

  const ECHO_SHOW = `uniform sampler2D uP; uniform float uFrame;
void main(){vec2 d=1./uRes; vec3 c=texture(uP,vUv).rgb,b=vec3(0);
  for(int i=0;i<8;i++){float a=float(i)*.785+.4; b+=texture(uP,vUv+vec2(cos(a),sin(a))*d*6.).rgb;}
  c+=max(b/8.-.3,0.)*.55; vec2 q=vUv-.5; c*=1.-.55*dot(q,q); c=c/(1.+c*.2);
  c+=(hash21(gl_FragCoord.xy+fract(uFrame*.13)*100.)-.5)*.02; o=vec4(pow(c,vec3(.95)),1);}`;

  function echoGL(G) {
    const R = {
      scene: G.target(W, H, false), slots: [], pp: G.pingpong(W, H, true, true),
      ring: G.prog(ECHO_RING), comp: G.prog(ECHO_COMP), show: G.prog(ECHO_SHOW),
      copy: G.prog('uniform sampler2D uS; void main(){o=texture(uS,vUv);}'), clear: G.prog('void main(){o=vec4(0);}'),
      uRing: { uTau: 0, uShut: 0, uS: 1, uN: 9, uFrame: 0, uCam: 0, uGlow: 0 }, uComp: /** @type {Record<string, any>} */ ({}), uShow: { uP: null, uFrame: 0 },
    };
    for (let i = 0; i < 8; i++) { R.slots.push(G.target(W, H, false)); G.draw(R.clear, R.slots[i]); R.uComp['uH' + i] = R.slots[i]; }
    G.draw(R.clear, R.pp.read); G.draw(R.clear, R.pp.write);
    Object.assign(R.uComp, { uCur: R.scene, uPrev: R.pp.read, uHead: 0, uEN: 0, uDecay: 0.5, uBlend: 0, uGlow: 0 });
    return R;
  }

  function echoInput(cv, st) {
    cv.addEventListener('pointerdown', e => { st.drag = true; st.lastX = stageXY(cv, e)[0]; st.lastTs = e.timeStamp; st.dragVel = 0; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
      const x = stageXY(cv, e)[0];
      st.hover = true; st.camT = (x / W - 0.5) * 0.9;
      if (!st.drag) return;
      const dtau = (x - st.lastX) / W * 3, dts = Math.max(0.008, (e.timeStamp - st.lastTs) / 1000);
      st.off += dtau; st.dragVel = lerp(st.dragVel, dtau / dts, 0.5); st.lastX = x; st.lastTs = e.timeStamp;
    });
    const up = () => { if (!st.drag) return; st.drag = false; st.vel = st.dragVel; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', () => { st.hover = false; up(); });
  }

  function echoHud(g, shutF, en, gap, bl, rate, prog) {
    const rows = [['SHUTTER', Math.round(shutF * 360) + '°'], ['ECHOES', en + ' x ' + gap + ' f'], ['BLEND', bl.toFixed(2)]];
    g.textAlign = 'left'; g.font = '600 11px Bahnschrift';
    for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(244,239,230,0.45)'; g.fillText(rows[i][0], 24, 30 + i * 16); g.fillStyle = 'rgba(244,239,230,0.92)'; g.fillText(rows[i][1], 88, 30 + i * 16); }
    g.textAlign = 'right'; g.fillStyle = 'rgba(244,239,230,0.45)'; g.fillText('TIME', 572, 30);
    g.fillStyle = rate < 0 ? C.coral : C.cream; g.fillText(rate.toFixed(2) + 'x', 616, 30);
    g.fillStyle = 'rgba(244,239,230,0.45)'; g.font = '600 9px Bahnschrift'; g.fillText('FLAT TARGET', 616, 328);
    g.textAlign = 'left'; g.fillText('ALIGNMENT', 24, 328);
    g.fillStyle = 'rgba(244,239,230,0.14)'; g.fillRect(24, 336, 592, 2);
    g.fillStyle = C.amber; g.fillRect(24, 336, 592 * prog, 2); g.beginPath(); g.arc(24 + 592 * prog, 337, 3.5, 0, TAU); g.fill();
  }

  EX.add({
    cat: 'combo', id: 'combo-time-echo', title: 'Ring sculpture with echo and frame blending', aka: 'echo effect, frame blending, shutter angle, long exposure, time trails, pendulum wave sculpture', tool: 'WebGL2 fragment shaders (ray-marched rings with sub-frame shutter samples, 8-frame history, float feedback)', runs: 'GPU',
    notice: 'Brass and copper rings turn on one axle at 5, 6, 7 and more turns per cycle, so like a pendulum wave they drift through patterns and fall back into one flat target every 8 seconds. Each frame is ray-marched several times across the shutter for real motion blur, every few frames it is stored in a ring of 8 past frames that come back as echoes tinted from coral to blue behind the sculpture, and the result is blended with the last output into long-exposure trails. One Dream slider moves all three from sharp to dreamy; drag sideways to scrub time by hand.',
    use: 'music visuals and VJ loops, luxury product and jewelry spots, title backgrounds, explaining shutter angle and echo effects',
    mix: ['chrome', 'pendulumwave', 'h2-feedback'],
    params: [
      { key: 'dream', label: 'Sharp to dreamy', min: 0, max: 1, step: 0.01, value: 0.55 },
      { key: 'gap', label: 'Frames between echoes', min: 2, max: 12, step: 1, value: 5, unit: ' frames' },
      { key: 'spin', label: 'Spin speed', min: 0.2, max: 2, step: 0.05, value: 1, unit: 'x' },
      { key: 'rings', label: 'Rings', min: 5, max: 11, step: 1, value: 9 },
    ],
    prompt: 'Ray-marched kinetic sculpture: {rings} thin brass and copper rings on one horizontal steel axle, ring k turns 5 + k times every 16 s so they drift apart and realign into a flat target every 8 s like a pendulum wave, studio reflections from a warm softbox, a cyan rim strip and a coral floor bounce, a violet glow at each alignment; time effects stacked on top: up to 5 shutter samples ray-marched across a shutter of up to 4 frames for motion blur, 8 echoes {gap} apart tinted from coral to blue and composited behind, and frame blending into max trails, all set by one sharp-to-dreamy control at {dream}; spin speed {spin} with a slow 16 s speed ramp; drag sideways to scrub time with inertia.',
    setup(cv, L) {
      const ctx = cv.getContext('2d'), G = EX.G;
      if (!G.gl) { ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H); ctx.fillStyle = C.cream; ctx.font = '14px Segoe UI'; ctx.textAlign = 'center'; ctx.fillText('This demo needs WebGL2.', W / 2, H / 2); return () => {}; }
      const R = echoGL(G), st = { drag: false, lastX: 0, lastTs: 0, off: 0, vel: 0, dragVel: 0, camT: 0, hover: false, cam: 0, head: 0, ticks: 0, frame: 0 };
      echoInput(cv, st);
      return (t, dt) => {
        const d = L.p.dream, gap = Math.round(L.p.gap), spin = L.p.spin, ph = TAU * t / 16, step = Math.max(dt, 1e-3);
        if (st.drag) st.dragVel *= Math.exp(-8 * step); else { st.off += st.vel * step; st.vel *= Math.exp(-2.2 * step); }
        const rate = spin * (1 + 0.75 * Math.sin(ph)) + (st.drag ? st.dragVel : st.vel);
        const tau = spin * (t + 16 / TAU * 0.75 * (1 - Math.cos(ph))) + st.off, pr = ((tau % 8) + 8) % 8;
        st.cam += ((st.hover ? st.camT : 0.42 * Math.sin(t * 0.13)) - st.cam) * Math.min(1, step * 3);
        const shutF = 0.05 + 3.45 * d, en = Math.round(8 * d), bl = 0.9 * Math.pow(d, 1.3), glow = Math.exp(-Math.pow(Math.min(pr, 8 - pr) / 0.3, 2));
        Object.assign(R.uRing, { uTau: tau, uShut: shutF / 60 * rate, uS: 1 + Math.round(4 * Math.min(1, d * 1.6)), uN: Math.round(L.p.rings), uFrame: st.frame % 1024, uCam: st.cam, uGlow: glow });
        G.draw(R.ring, R.scene, R.uRing);
        st.ticks += step * 60;
        if (st.ticks >= gap) { st.ticks %= gap; st.head = (st.head + 1) % 8; G.draw(R.copy, R.slots[st.head], { uS: R.scene }); }
        Object.assign(R.uComp, { uPrev: R.pp.read, uHead: st.head, uEN: en, uDecay: 0.5 + 0.38 * d, uBlend: Math.pow(bl, step * 60), uSoft: Math.pow(0.45 * Math.min(1, d * 2), step * 60), uGlow: glow });
        G.draw(R.comp, R.pp.write, R.uComp); R.pp.swap();
        R.uShow.uP = R.pp.read; R.uShow.uFrame = st.frame++;
        G.draw(R.show, null, R.uShow, W, H); G.copy(ctx, W, H);
        echoHud(ctx, shutF, en, gap, bl, rate, pr / 8);
      };
    },
  });
})();
