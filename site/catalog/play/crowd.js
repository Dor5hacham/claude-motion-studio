/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Crowds and agents you can play with: a sheepdog trial, a stadium wave and lanes that form in a two-way corridor (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;

  /** Pointer state in stage pixels (pointer events, so touch works). */
  const track = stage => {
    const P = { x: W / 2, y: H / 2, down: false, in: false, last: -1e9, sx: 0, sy: 0 };
    const at = e => { const r = stage.getBoundingClientRect(); P.x = (e.clientX - r.left) * W / r.width; P.y = (e.clientY - r.top) * H / r.height; P.last = performance.now(); };
    stage.style.touchAction = 'none';
    stage.addEventListener('pointerdown', e => { at(e); P.down = true; P.in = true; P.sx = P.x; P.sy = P.y; });
    stage.addEventListener('pointermove', e => { at(e); P.in = true; });
    stage.addEventListener('pointerup', () => { P.down = false; });
    stage.addEventListener('pointercancel', () => { P.down = false; P.in = false; });
    stage.addEventListener('pointerleave', () => { P.down = false; P.in = false; });
    return P;
  };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '17px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 12, 350); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'crowd-sheepdog', title: 'Sheepdog trial', aka: 'herding, flight zone, shepherding, pen the sheep, predator and prey steering', tool: 'Canvas 2D + flight-zone steering', runs: 'CPU',
    notice: 'A flock of sheep grazes, bunches up when the dog comes close and bolts away from it, while the dog works to drive them through the gate of the pen. Each sheep follows three rules only: run from the dog inside its flight zone, stay near its neighbors, and keep a little space. Move the pointer to become the dog and herd the flock in yourself.',
    use: 'game AI, emergent behavior explainers, playful loading and waiting screens',
    params: [
      { key: 'count', label: 'Sheep', min: 8, max: 60, step: 1, value: 28 },
      { key: 'zone', label: 'Flight zone', min: 30, max: 140, step: 5, value: 80, unit: ' px' },
      { key: 'herd', label: 'Herd instinct', min: 0, max: 2, step: 0.05, value: 1 },
    ],
    prompt: 'A top-down sheepdog trial: {count} fluffy cream sheep that graze, bunch together with herd instinct {herd} and bolt from the dog inside a flight zone of {zone}, a dog that drives them through the gate of a pen, a counter of penned sheep, flat illustration on a dark field.',
    controls: [{ label: 'Open the pen', fn: L => { if (L.rebuild) L.rebuild(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const P = track(stage);
      const MAX = 60, rnd = EX.rng(11);
      const sx = new Float32Array(MAX), sy = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX), hd = new Float32Array(MAX), ph = new Float32Array(MAX);
      const PX0 = 494, PX1 = 626, PY0 = 96, PY1 = 264, GY0 = 148, GY1 = 212;
      const walls = [[PX0, PY0, PX1, PY0], [PX1, PY0, PX1, PY1], [PX1, PY1, PX0, PY1], [PX0, PY0, PX0, GY0], [PX0, GY1, PX0, PY1]];
      const tufts = []; for (let i = 0; i < 160; i++) tufts.push([rnd() * W, rnd() * H]);
      const scatter = () => { for (let i = 0; i < MAX; i++) { sx[i] = 30 + rnd() * 330; sy[i] = 30 + rnd() * 290; vx[i] = vy[i] = 0; hd[i] = rnd() * 6.28; ph[i] = rnd() * 6.28; } };
      scatter();
      let dgx = 120, dgy = 330, dvx = 0, dvy = 0, dh = 0, done = 0, wag = 0, timer = 0;
      let lastPen = -1, stall = 0;
      L.rebuild = () => { scatter(); done = 0; timer = 0; stall = 0; };
      const inPen = i => sx[i] > PX0 && sx[i] < PX1 && sy[i] > PY0 && sy[i] < PY1;
      const drawSheep = (x, y, a, bob) => {
        g.save(); g.translate(x, y); g.rotate(a);
        g.fillStyle = C.cream;
        g.beginPath(); g.ellipse(0, 0, 8, 5.5, 0, 0, 7); g.fill();
        g.beginPath(); g.arc(-4, -3, 3.4, 0, 7); g.arc(-4, 3, 3.4, 0, 7); g.arc(2, -3.4, 3.2, 0, 7); g.arc(2, 3.4, 3.2, 0, 7); g.fill();
        g.fillStyle = C.navy; g.strokeStyle = C.cream; g.lineWidth = 1;
        g.beginPath(); g.ellipse(9 + bob, 0, 3.6, 2.6, 0, 0, 7); g.fill(); g.stroke();
        g.restore();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), n = L.p.count | 0, Z = L.p.zone, herd = L.p.herd;
        timer += d;
        // dog: follows the pointer, or herds by itself (collect the farthest straggler, else drive the flock to the gate)
        const live = P.in && performance.now() - P.last < 2500;
        let tx, ty;
        if (live) { tx = P.x; ty = P.y; } else {
          let mx = 0, my = 0, m = 0;
          for (let i = 0; i < n; i++) if (!inPen(i)) { mx += sx[i]; my += sy[i]; m++; }
          if (m) {
            mx /= m; my /= m;
            let far = -1, fd = 0;
            for (let i = 0; i < n; i++) if (!inPen(i)) { const q = Math.hypot(sx[i] - mx, sy[i] - my); if (q > fd) { fd = q; far = i; } }
            const rad = 7 * Math.sqrt(m), gx = PX0 + 30, gy = (GY0 + GY1) / 2;
            if (fd > rad * 2.2 + 20) { tx = sx[far] + (sx[far] - mx) / fd * Z * 0.5; ty = sy[far] + (sy[far] - my) / fd * Z * 0.5; }
            else { const q = Math.hypot(mx - gx, my - gy) || 1, back = rad * 0.8 + Z * 0.25; tx = mx + (mx - gx) / q * back; ty = my + (my - gy) / q * back; }
          } else { tx = 300 + Math.cos(t * 0.7) * 120; ty = 180 + Math.sin(t * 1.1) * 100; }
          tx = Math.min(Math.max(tx, 12), W - 12); ty = Math.min(Math.max(ty, 12), H - 12);
          if (tx > PX0 - 14 && ty > PY0 - 16 && ty < PY1 + 16) tx = PX0 - 14;
        }
        const ex = tx - dgx, ey = ty - dgy, ed = Math.hypot(ex, ey);
        const top = live ? 520 : 170, want = Math.min(top, ed * (live ? 9 : 3));
        dvx += ((ed ? ex / ed * want : 0) - dvx) * Math.min(1, d * 8); dvy += ((ed ? ey / ed * want : 0) - dvy) * Math.min(1, d * 8);
        dgx += dvx * d; dgy += dvy * d;
        const dsp = Math.hypot(dvx, dvy);
        if (dsp > 8) dh = Math.atan2(dvy, dvx);
        wag += d * (8 + dsp * 0.1);
        // sheep
        for (let i = 0; i < n; i++) {
          let ax = (rnd() - 0.5) * 60, ay = (rnd() - 0.5) * 60;
          const ddx = sx[i] - dgx, ddy = sy[i] - dgy, dd = Math.hypot(ddx, ddy) || 1;
          let fear = 0;
          if (dd < Z) { fear = 1 - dd / Z; ax += ddx / dd * fear * 1100; ay += ddy / dd * fear * 1100; }
          let cx = 0, cy = 0, avx = 0, avy = 0, cn = 0;
          for (let j = 0; j < n; j++) {
            if (j === i) continue;
            const ox = sx[j] - sx[i], oy = sy[j] - sy[i], q2 = ox * ox + oy * oy;
            if (q2 < 10000) {
              cx += ox; cy += oy; avx += vx[j]; avy += vy[j]; cn++;
              if (q2 < 361) { const q = Math.sqrt(q2) || 0.1; ax -= ox / q * (19 - q) * 70; ay -= oy / q * (19 - q) * 70; }
            }
          }
          if (cn) { const k = herd * (0.3 + 2.5 * fear); ax += cx / cn * k * 3; ay += cy / cn * k * 3; ax += (avx / cn - vx[i]) * 2.5 * fear * herd; ay += (avy / cn - vy[i]) * 2.5 * fear * herd; }
          if (sx[i] < 40) ax += (40 - sx[i]) * 25; if (sy[i] < 40) ay += (40 - sy[i]) * 25; if (sy[i] > H - 40) ay -= (sy[i] - H + 40) * 25; if (sx[i] > W - 40 && !inPen(i)) ax -= (sx[i] - W + 40) * 25;
          if (inPen(i)) { ax += (PX1 - 40 - sx[i]) * 1.5; ay += ((PY0 + PY1) / 2 - sy[i]) * 0.8; }
          vx[i] += ax * d; vy[i] += ay * d;
          const damp = Math.exp(-d * (fear > 0 ? 1.8 : 3.5)); vx[i] *= damp; vy[i] *= damp;
          const sp = Math.hypot(vx[i], vy[i]), cap = 140; if (sp > cap) { vx[i] *= cap / sp; vy[i] *= cap / sp; }
          sx[i] += vx[i] * d; sy[i] += vy[i] * d;
          if (sx[i] < 8) { sx[i] = 8; vx[i] = Math.abs(vx[i]); } if (sx[i] > W - 8) { sx[i] = W - 8; vx[i] = -Math.abs(vx[i]); }
          if (sy[i] < 8) { sy[i] = 8; vy[i] = Math.abs(vy[i]); } if (sy[i] > H - 8) { sy[i] = H - 8; vy[i] = -Math.abs(vy[i]); }
          for (const w of walls) {
            const wx = w[2] - w[0], wy = w[3] - w[1], l2 = wx * wx + wy * wy;
            const u = Math.max(0, Math.min(1, ((sx[i] - w[0]) * wx + (sy[i] - w[1]) * wy) / l2));
            const px = sx[i] - (w[0] + u * wx), py = sy[i] - (w[1] + u * wy), q = Math.hypot(px, py);
            if (q < 7 && q > 0) { const nx = px / q, ny = py / q; sx[i] += nx * (7 - q); sy[i] += ny * (7 - q); const vn = vx[i] * nx + vy[i] * ny; if (vn < 0) { vx[i] -= vn * nx; vy[i] -= vn * ny; } }
          }
          if (sp > 6) { let da = Math.atan2(vy[i], vx[i]) - hd[i]; da = Math.atan2(Math.sin(da), Math.cos(da)); hd[i] += da * Math.min(1, d * 6); }
        }
        let pen = 0; for (let i = 0; i < n; i++) if (inPen(i)) pen++;
        if (pen !== lastPen) { lastPen = pen; stall = 0; } else stall += d;
        if (pen === n) { done += d; if (done > 3) L.rebuild(); } else { done = 0; if (stall > 12 && pen * 2 >= n) L.rebuild(); }
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.green; g.globalAlpha = 0.18;
        for (const [x, y] of tufts) { g.fillRect(x, y, 2, 4); g.fillRect(x + 3, y + 1, 2, 3); }
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(255,176,32,0.07)'; g.fillRect(PX0, PY0, PX1 - PX0, PY1 - PY0);
        g.strokeStyle = C.amber; g.lineWidth = 4; g.lineCap = 'round';
        g.beginPath(); for (const w of walls) { g.moveTo(w[0], w[1]); g.lineTo(w[2], w[3]); } g.stroke();
        g.fillStyle = C.amber; for (const y of [GY0, GY1]) { g.beginPath(); g.arc(PX0, y, 5, 0, 7); g.fill(); }
        g.globalAlpha = 0.25; g.strokeStyle = C.coral; g.lineWidth = 1.5; g.setLineDash([5, 6]);
        g.beginPath(); g.arc(dgx, dgy, Z, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        for (let i = 0; i < n; i++) drawSheep(sx[i], sy[i], hd[i], Math.sin(t * 3 + ph[i]) * 0.8);
        // dog
        g.save(); g.translate(dgx, dgy); g.rotate(dh);
        g.strokeStyle = C.amber; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(-9, 0); g.lineTo(-16, Math.sin(wag) * 5); g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.ellipse(0, 0, 10, 4.5, 0, 0, 7); g.fill();
        g.fillStyle = C.coral; g.beginPath(); g.arc(10, 0, 4.5, 0, 7); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.arc(-2, 0, 2.5, 0, 7); g.fill();
        g.restore();
        // score
        g.fillStyle = C.cream; g.font = '600 19px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
        g.fillText(pen + ' / ' + n + ' penned', PX1, PY0 - 12);
        if (done > 0) { g.fillStyle = C.green; g.globalAlpha = Math.min(1, done * 2); g.font = '600 26px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('All in, ' + timer.toFixed(1) + ' s', 250, 46); g.globalAlpha = 1; }
        hint(g, live ? 'you are the dog: push them through the gate' : 'move the pointer to become the dog');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'crowd-stadium-wave', title: 'Stadium wave', aka: 'Mexican wave, la ola, excitable medium, crowd wave, Farkas wave model', tool: 'Canvas 2D + excitable-medium automaton', runs: 'CPU',
    notice: 'Five hundred fans sit around an oval stadium and a wave of people standing up runs around the stands. Each fan stands when enough of the neighbors on one side are already up, stays up for a moment and then needs a rest, which is the same rule as a nerve pulse or a forest fire. Click or drag across the crowd to start new waves, and send two into each other to watch them cancel out.',
    use: 'sports and event graphics, crowd scenes, explainers about excitable media',
    params: [
      { key: 'thr', label: 'Peer pressure needed', min: 0.05, max: 0.6, step: 0.01, value: 0.25 },
      { key: 'up', label: 'Time standing', min: 0.3, max: 1.6, step: 0.05, value: 0.7, unit: ' s' },
      { key: 'bias', label: 'One-way bias', min: 0, max: 1, step: 0.05, value: 0.65 },
    ],
    prompt: 'An oval stadium seen from above at an angle, about five hundred tiny fans in colored shirts, a Mexican wave running around the stands as an excitable medium: each fan stands when a {thr} share of the neighbors on one side are up, stays up for {up}, then rests, one-way bias {bias}, a green pitch in the middle, dark background, crisp flat illustration.',
    controls: [{ label: 'Start a wave', fn: L => { if (L.rebuild) L.rebuild(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const P = track(stage);
      const ROWS = 7, COLS = 72, N = ROWS * COLS, CX = 320, CY = 186, rnd = EX.rng(5);
      const bx = new Float32Array(N), by = new Float32Array(N), sc = new Float32Array(N), age = new Float32Array(N), st = new Uint8Array(N), col = [];
      const shirts = [C.coral, C.amber, C.cyan, C.violet, C.cream, C.green];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const k = r * COLS + c, a = c / COLS * Math.PI * 2;
        bx[k] = CX + (150 + r * 17) * Math.cos(a); by[k] = CY + (62 + r * 12.5) * Math.sin(a);
        sc[k] = 0.72 + 0.5 * (by[k] - 50) / 270;
        col.push(shirts[(rnd() * shirts.length) | 0]);
      }
      const order = [...Array(N).keys()].sort((a, b) => by[a] - by[b]);
      let quiet = 0, waves = 0, wasDown = false;
      const kick = (c0, w) => { for (let r = 0; r < ROWS; r++) for (let dc = -w; dc <= w; dc++) { const k = r * COLS + ((c0 + dc + COLS) % COLS); if (st[k] === 0) { st[k] = 1; age[k] = 0; } } waves++; };
      L.rebuild = () => kick((rnd() * COLS) | 0, 1);
      kick(18, 1);
      const R = 3;
      return (t, dt) => {
        const d = Math.min(dt, 0.05), thr = L.p.thr, T = L.p.up, bias = L.p.bias, pAct = 1 - Math.exp(-d * 7);
        if (P.down && !wasDown) waves++;
        wasDown = P.down;
        if (P.down) {
          for (let k = 0; k < N; k++) if (st[k] === 0) { const ox = bx[k] - P.x, oy = by[k] - 10 * sc[k] - P.y; if (ox * ox + oy * oy < 500) { st[k] = 1; age[k] = 0; } }
        }
        let upN = 0;
        for (let k = 0; k < N; k++) { age[k] += d; if (st[k] === 1) { upN++; if (age[k] > T) { st[k] = 2; age[k] = 0; } } else if (st[k] === 2 && age[k] > T * 1.8) st[k] = 0; }
        for (let r = 0; r < ROWS; r++) {
          const r0 = Math.max(0, r - 1), r1 = Math.min(ROWS - 1, r + 1), norm = (r1 - r0 + 1) * R;
          for (let c = 0; c < COLS; c++) {
            const k = r * COLS + c;
            if (st[k] !== 0) continue;
            let s = 0;
            for (let rr = r0; rr <= r1; rr++) for (let dc = 1; dc <= R; dc++) {
              const b = rr * COLS + ((c - dc + COLS) % COLS), f = rr * COLS + ((c + dc) % COLS);
              if (st[b] === 1 && age[b] > 0.06) s += 1;
              if (st[f] === 1 && age[f] > 0.06) s += 1 - bias;
            }
            if (s / norm > thr && rnd() < pAct) st[k] = 3;
          }
        }
        for (let k = 0; k < N; k++) if (st[k] === 3) { st[k] = 1; age[k] = 0; }
        quiet = upN ? 0 : quiet + d;
        if (quiet > 1.5) { quiet = 0; L.rebuild(); }
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy;
        g.beginPath(); g.ellipse(CX, CY, 270, 150, 0, 0, 7); g.ellipse(CX, CY, 140, 54, 0, 0, 7); g.fill('evenodd');
        g.fillStyle = 'rgba(95,211,141,0.22)'; g.beginPath(); g.ellipse(CX, CY, 132, 50, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(244,239,230,0.3)'; g.lineWidth = 1.5;
        g.beginPath(); g.rect(CX - 92, CY - 32, 184, 64); g.moveTo(CX, CY - 32); g.lineTo(CX, CY + 32); g.moveTo(CX + 14, CY); g.ellipse(CX, CY, 14, 8, 0, 0, 7); g.stroke();
        for (const k of order) {
          const s = sc[k], x = bx[k], y = by[k];
          let h = 0;
          if (st[k] === 1) { const u = Math.min(1, age[k] / T); h = Math.pow(Math.sin(Math.PI * u), 0.6); }
          const lift = 9 * h * s, sway = Math.sin(t * 2 + k) * 0.6 * (1 - h);
          g.fillStyle = col[k];
          g.fillRect(x - 3 * s + sway, y - 8 * s - lift, 6 * s, 8 * s + lift * 0.6);
          if (h > 0.25) {
            g.strokeStyle = col[k]; g.lineWidth = 1.6 * s;
            g.beginPath(); g.moveTo(x - 3 * s, y - 7 * s - lift); g.lineTo(x - 6 * s, y - 7 * s - lift - 9 * h * s); g.moveTo(x + 3 * s, y - 7 * s - lift); g.lineTo(x + 6 * s, y - 7 * s - lift - 9 * h * s); g.stroke();
          }
          g.fillStyle = h > 0.25 ? C.cream : '#c9b8a6';
          g.beginPath(); g.arc(x + sway, y - 11 * s - lift, 3 * s, 0, 7); g.fill();
        }
        g.fillStyle = C.cream; g.font = '600 18px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
        g.fillText(upN + ' standing', W - 12, 350);
        g.globalAlpha = 0.6; g.font = '16px system-ui, sans-serif'; g.fillText('waves started: ' + waves, W - 12, 24); g.globalAlpha = 1;
        hint(g, 'click or drag across the crowd');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'crowd-lanes', title: 'Lanes in a two-way corridor', aka: 'counterflow, lane formation, social force model, pedestrian dynamics, Helbing', tool: 'Canvas 2D + social force model', runs: 'CPU',
    notice: 'Two crowds walk through each other in a long corridor, coral to the right and cyan to the left, and within seconds they sort themselves into lanes that nobody planned. Each walker only wants its own speed and side-steps the people in front of it more than the people behind, and that small bias is enough. Hover or drag to push through the crowd as a big body, and click to drop pillars that split the lanes.',
    use: 'urban planning and architecture visuals, emergence explainers, crowd scenes in games',
    params: [
      { key: 'count', label: 'Walkers', min: 40, max: 360, step: 10, value: 220 },
      { key: 'speed', label: 'Walking speed', min: 20, max: 100, step: 5, value: 55, unit: ' px/s' },
      { key: 'space', label: 'Personal space', min: 2, max: 10, step: 0.5, value: 5 },
    ],
    prompt: 'A top-down two-way corridor with {count} walkers, half coral heading right and half cyan heading left at {speed}, a social force model where each person keeps personal space {space} and dodges the people ahead, so clear lanes emerge on their own, a side strip showing which way each lane flows, dark minimal background.',
    controls: [{ label: 'Shuffle the crowd', fn: L => { if (L.rebuild) L.rebuild(); } }, { label: 'Clear pillars', fn: L => { if (L.clear) L.clear(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const P = track(stage);
      const MAX = 360, Y0 = 56, Y1 = 304, BINS = 31, rnd = EX.rng(3);
      const x = new Float32Array(MAX), y = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX), dir = new Float32Array(MAX), fx = new Float32Array(MAX), fy = new Float32Array(MAX);
      const bins = new Float32Array(BINS);
      /** @type {number[][]} */
      const pillars = [];
      L.rebuild = () => { for (let i = 0; i < MAX; i++) { x[i] = rnd() * W; y[i] = Y0 + 8 + rnd() * (Y1 - Y0 - 16); dir[i] = i % 2 ? -1 : 1; vx[i] = dir[i] * 30; vy[i] = 0; } };
      L.clear = () => { pillars.length = 0; };
      L.rebuild();
      stage.addEventListener('pointerup', e => {
        const r = stage.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width, py = (e.clientY - r.top) * H / r.height;
        if (Math.hypot(px - P.sx, py - P.sy) > 8 || py < Y0 || py > Y1) return;
        const hit = pillars.findIndex(p => Math.hypot(p[0] - px, p[1] - py) < 20);
        if (hit >= 0) pillars.splice(hit, 1); else { pillars.push([px, py]); if (pillars.length > 8) pillars.shift(); }
      });
      const PR = 14, BODY = 24;
      return (t, dt) => {
        const d = Math.min(dt, 0.05), n = L.p.count | 0, v0 = L.p.speed, rad = L.p.space, h = d / 2;
        const body = P.in && performance.now() - P.last < 3000 && (!P.down || Math.hypot(P.x - P.sx, P.y - P.sy) > 8);
        for (let sub = 0; sub < 2; sub++) {
          for (let i = 0; i < n; i++) { fx[i] = (dir[i] * v0 - vx[i]) / 0.5 + (rnd() - 0.5) * 40; fy[i] = -vy[i] / 0.5 + (rnd() - 0.5) * 40; }
          const cut = rad * 2 + 30, cut2 = cut * cut;
          for (let i = 0; i < n; i++) {
            const sp = Math.hypot(vx[i], vy[i]) || 1, ex = vx[i] / sp, ey = vy[i] / sp;
            for (let j = i + 1; j < n; j++) {
              let ox = x[j] - x[i]; if (ox > W / 2) ox -= W; else if (ox < -W / 2) ox += W;
              const oy = y[j] - y[i], q2 = ox * ox + oy * oy;
              if (q2 > cut2) continue;
              const q = Math.sqrt(q2) || 0.01, nx = ox / q, ny = oy / q, f = 520 * Math.exp((rad * 2 - q) / 4);
              const spj = Math.hypot(vx[j], vy[j]) || 1;
              const wi = 0.25 + 0.75 * (1 + ex * nx + ey * ny) / 2, wj = 0.25 + 0.75 * (1 - (vx[j] * nx + vy[j] * ny) / spj) / 2;
              fx[i] -= nx * f * wi; fy[i] -= ny * f * wi; fx[j] += nx * f * wj; fy[j] += ny * f * wj;
              // walkers that meet head-on both step sideways, away from each other
              if (dir[i] !== dir[j] && ox * dir[i] > 0 && Math.abs(oy) < rad * 2 + 8) {
                const e = 160 * (1 - Math.abs(ox) / cut), s = oy >= 0 ? 1 : -1;
                fy[i] -= s * e; fy[j] += s * e;
              }
            }
          }
          for (let i = 0; i < n; i++) {
            const a = y[i] - Y0, b = Y1 - y[i];
            fy[i] += 600 * Math.exp((rad - a) / 4) - 600 * Math.exp((rad - b) / 4);
            const push = (cx, cy, R0) => {
              let ox = x[i] - cx; if (ox > W / 2) ox -= W; else if (ox < -W / 2) ox += W;
              const oy = y[i] - cy, q = Math.hypot(ox, oy) || 0.01;
              if (q < R0 + rad + 30) {
                const f = 900 * Math.exp((R0 + rad - q) / 6), nx = ox / q, ny = oy / q;
                fx[i] += nx * f; fy[i] += ny * f;
                fy[i] += (ny >= 0 ? 1 : -1) * f * 0.5 * Math.abs(nx) * (nx * dir[i] < 0 ? 1 : 0);
              }
            };
            for (const p of pillars) push(p[0], p[1], PR);
            if (body) push(P.x, P.y, BODY);
            vx[i] += fx[i] * h; vy[i] += fy[i] * h;
            const sp = Math.hypot(vx[i], vy[i]), cap = v0 * 1.7 + 20; if (sp > cap) { vx[i] *= cap / sp; vy[i] *= cap / sp; }
            x[i] += vx[i] * h; y[i] += vy[i] * h;
            if (x[i] < 0) x[i] += W; else if (x[i] >= W) x[i] -= W;
            y[i] = Math.min(Math.max(y[i], Y0 + rad * 0.6), Y1 - rad * 0.6);
          }
        }
        // lane strip: which way each horizontal band flows
        bins.fill(0);
        for (let i = 0; i < n; i++) { const b = Math.min(BINS - 1, Math.max(0, ((y[i] - Y0) / (Y1 - Y0) * BINS) | 0)); bins[b] += vx[i] > 0 ? 1 : -1; }
        let lanes = 0, last = 0;
        for (let b = 0; b < BINS; b++) { const s = Math.abs(bins[b]) >= 3 ? Math.sign(bins[b]) : 0; if (s && s !== last) { lanes++; last = s; } }
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, Y0 - 14, W, 14); g.fillRect(0, Y1, W, 14);
        g.strokeStyle = 'rgba(244,239,230,0.05)'; g.lineWidth = 1; g.beginPath();
        for (let gx = 0; gx <= W; gx += 32) { g.moveTo(gx, Y0); g.lineTo(gx, Y1); } g.stroke();
        for (let b = 0; b < BINS; b++) {
          const s = bins[b]; if (!s) continue;
          g.fillStyle = s > 0 ? C.coral : C.cyan; g.globalAlpha = Math.min(1, Math.abs(s) / 6) * 0.8;
          g.fillRect(W - 6, Y0 + b * (Y1 - Y0) / BINS, 6, (Y1 - Y0) / BINS - 1);
        }
        g.globalAlpha = 1;
        for (const p of pillars) { g.fillStyle = C.navy; g.strokeStyle = C.amber; g.lineWidth = 2.5; g.beginPath(); g.arc(p[0], p[1], PR, 0, 7); g.fill(); g.stroke(); }
        if (body) { g.strokeStyle = C.amber; g.globalAlpha = 0.8; g.lineWidth = 2; g.beginPath(); g.arc(P.x, P.y, BODY, 0, 7); g.stroke(); g.globalAlpha = 0.12; g.fillStyle = C.amber; g.fill(); g.globalAlpha = 1; }
        const rr = rad * 0.75 + 1.2;
        for (const side of [1, -1]) {
          g.fillStyle = side > 0 ? C.coral : C.cyan; g.beginPath();
          for (let i = 0; i < n; i++) if (dir[i] === side) { g.moveTo(x[i] + rr, y[i]); g.arc(x[i], y[i], rr, 0, 7); }
          g.fill();
        }
        g.fillStyle = C.bg; g.beginPath();
        for (let i = 0; i < n; i++) { const sp = Math.hypot(vx[i], vy[i]) || 1, nx = x[i] + vx[i] / sp * rr * 0.55, ny = y[i] + vy[i] / sp * rr * 0.55; g.moveTo(nx + 1.4, ny); g.arc(nx, ny, 1.4, 0, 7); }
        g.fill();
        g.fillStyle = C.cream; g.font = '600 18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText(lanes + ' lanes', 12, 32);
        hint(g, 'hover or drag to push through, tap to drop a pillar');
      };
    },
  });
})();
