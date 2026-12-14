/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground bead toys: a bead curtain of Verlet strands you push through, with beads that part, swing and clack, and a springy abacus whose beads you flick along their wires (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 12); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4bead-curtain', title: 'Bead curtain you push through', aka: 'Bead curtain, doorway beads, hanging bead strands, Verlet chains, parting curtain toy', tool: 'Canvas 2D + Verlet chains', runs: 'CPU',
    notice: 'Strands of glossy beads hang from a rod like a doorway curtain, and a ghost hand walks through them when you leave it alone. Each strand is a Verlet chain of rope constraints, the pointer is a round pusher, and beads on neighbor strands bump apart and flash when they clack. Move or drag through the curtain to part it, and press Gust to make every strand swing.',
    use: 'playful hero sections, hover effects, physics explainers, game feel prototypes',
    params: [
      { key: 'strands', label: 'Strands', min: 8, max: 40, step: 1, value: 26 },
      { key: 'weight', label: 'Bead weight', min: 0.3, max: 3, step: 0.1, value: 1 },
      { key: 'reach', label: 'Hand size', min: 20, max: 90, step: 1, value: 44, unit: ' px' },
    ],
    prompt: 'A doorway bead curtain with {strands} strands of glossy beads hanging from a rod, bead weight {weight}, a round hand {reach} wide pushing through so the strands part, swing and clack together, Verlet chain physics, sunset color bands in amber, coral, violet and cyan on a near-black background.',
    controls: [{ label: 'Gust', fn: L => { if (L.gust) L.gust(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MS = 40, M = 21, SEG = 14, ROD = 26, N = MS * M;
      const x = new Float32Array(N), y = new Float32Array(N), ox = new Float32Array(N), oy = new Float32Array(N), fl = new Float32Array(N);
      const pal = [C.amber, C.coral, C.violet, C.cyan, C.green];
      let S = 0, time = 0, lastMove = -9, down = false, mx = -99, my = -99, hx = -99, hy = -99, clacks = 0, acc = 0, gust = false;
      const ax = s => 30 + (W - 60) * (s + 0.5) / S;
      const build = () => {
        S = L.p.strands | 0;
        for (let s = 0; s < S; s++) for (let i = 0; i < M; i++) {
          const k = s * M + i; x[k] = ox[k] = ax(s); y[k] = oy[k] = ROD + i * SEG; fl[k] = 0;
        }
      };
      build();
      L.gust = () => { gust = true; };
      stage.addEventListener('pointerdown', e => { [mx, my] = at(stage, e); down = true; lastMove = time; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { [mx, my] = at(stage, e); lastMove = time; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { if (!down) lastMove = -9; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if ((L.p.strands | 0) !== S) build();
        const wt = L.p.weight, R = L.p.reach;
        const live = down || time - lastMove < 1.5;
        let px, py;
        if (live) { px = mx; py = my; } else {
          px = W / 2 + Math.sin(time * 0.45) * 300; py = 175 + Math.sin(time * 1.3) * 70;
        }
        const ease = live ? 1 : 1 - Math.pow(0.8, d * 60);
        hx += (px - hx) * ease; hy += (py - hy) * ease;
        acc += d;
        const h = 1 / 120, G = 700 * (0.6 + wt * 0.4), damp = Math.pow(0.996 - 0.004 / wt, 4);
        const r = Math.min(7, (W - 60) / S * 0.46), r2 = (2 * r) * (2 * r);
        if (gust) {
          gust = false;
          for (let s = 0; s < S; s++) { const sv = (280 + Math.random() * 200) * h; for (let i = 1; i < M; i++) ox[s * M + i] = x[s * M + i] - sv * i / M; }
        }
        while (acc >= h) {
          acc -= h;
          for (let s = 0; s < S; s++) for (let i = 1; i < M; i++) {
            const k = s * M + i, sp = Math.hypot(x[k] - ox[k], y[k] - oy[k]), cap = sp > 10 ? 10 / sp : 1;
            const vx = (x[k] - ox[k]) * damp * cap, vy = (y[k] - oy[k]) * damp * cap;
            ox[k] = x[k]; oy[k] = y[k]; x[k] += vx; y[k] += vy + G * h * h;
          }
          for (let it = 0; it < 5; it++) {
            for (let s = 0; s < S; s++) {
              const b = s * M; x[b] = ax(s); y[b] = ROD;
              for (let i = 1; i < M; i++) {
                const a = b + i - 1, k = b + i, dx = x[k] - x[a], dy = y[k] - y[a], dd = Math.hypot(dx, dy);
                if (dd <= SEG) continue;
                const f = (dd - SEG) / dd;
                if (i === 1) { x[k] -= dx * f; y[k] -= dy * f; } else { x[k] -= dx * f * 0.5; y[k] -= dy * f * 0.5; x[a] += dx * f * 0.5; y[a] += dy * f * 0.5; }
              }
            }
            const push = 1 / (0.5 + wt * 0.5);
            for (let k = 0; k < S * M; k++) {
              if (k % M === 0) continue;
              const dx = x[k] - hx, dy = y[k] - hy, dd = Math.hypot(dx, dy), lim = R + r;
              if (dd < lim && dd > 1e-4) { const f = (lim - dd) / dd * Math.min(1, push); x[k] += dx * f; y[k] += dy * f; }
              if (y[k] < ROD + 6) y[k] = ROD + 6;
            }
            for (let s = 0; s < S - 1; s++) for (let i = 1; i < M; i++) {
              const k = s * M + i;
              for (let j = Math.max(1, i - 1); j <= Math.min(M - 1, i + 1); j++) {
                const q = (s + 1) * M + j, dx = x[q] - x[k], dy = y[q] - y[k], dd2 = dx * dx + dy * dy;
                if (dd2 >= r2 || dd2 < 1e-6) continue;
                const dd = Math.sqrt(dd2), f = (2 * r - dd) / dd * 0.5;
                const rv = Math.hypot((x[q] - ox[q]) - (x[k] - ox[k]), (y[q] - oy[q]) - (y[k] - oy[k]));
                if (rv > 1.6 && it === 0) { if (fl[k] < 0.3) clacks++; fl[k] = Math.max(fl[k], Math.min(1, rv / 5)); fl[q] = Math.max(fl[q], Math.min(1, rv / 5)); }
                x[k] -= dx * f; y[k] -= dy * f; x[q] += dx * f; y[q] += dy * f;
              }
            }
          }
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, H - 22, W, 22);
        g.strokeStyle = C.cream; g.globalAlpha = 0.25; g.lineWidth = 1;
        g.beginPath();
        for (let s = 0; s < S; s++) { const b = s * M; g.moveTo(x[b], y[b]); for (let i = 1; i < M; i++) g.lineTo(x[b + i], y[b + i]); }
        g.stroke(); g.globalAlpha = 1;
        for (let s = 0; s < S; s++) for (let i = 1; i < M; i++) {
          const k = s * M + i, band = Math.max(0, Math.min(4, ((i + 3 * Math.sin(s * 0.45 + 1)) / M * 5) | 0));
          g.fillStyle = pal[band]; g.beginPath(); g.arc(x[k], y[k], r, 0, Math.PI * 2); g.fill();
          g.fillStyle = C.cream; g.globalAlpha = 0.45; g.beginPath(); g.arc(x[k] - r * 0.35, y[k] - r * 0.35, r * 0.35, 0, Math.PI * 2); g.fill();
          if (fl[k] > 0.02) { g.globalAlpha = fl[k]; g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.arc(x[k], y[k], r + 3, 0, Math.PI * 2); g.stroke(); fl[k] *= Math.pow(0.02, d); }
          g.globalAlpha = 1;
        }
        g.fillStyle = C.amber; g.fillRect(14, ROD - 6, W - 28, 7);
        g.globalAlpha = live ? 0.35 : 0.15; g.strokeStyle = C.cream; g.lineWidth = 1.5;
        g.beginPath(); g.arc(hx, hy, R, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '15px system-ui, sans-serif'; g.textAlign = 'right'; g.fillText('clacks ' + clacks, W - 14, H - 6); g.globalAlpha = 1;
        hint(g, 'move or drag through the curtain');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4bead-abacus', title: 'Springy abacus you flick', aka: 'Abacus toy, sliding beads on wires, 1D elastic collisions, Newton cradle on rails, counting frame', tool: 'Canvas 2D + 1D collisions', runs: 'CPU',
    notice: 'Rows of round beads slide on wires and knock into each other, and an idle hand flicks a row now and then. Each bead moves in one dimension, hits pass momentum down the row with a bounce factor, and every hit makes the beads wobble and squash. Drag a bead sideways and let go to fling it into its neighbors, and the right edge shows how many beads sit on the right side of each wire.',
    use: 'momentum explainers, counting toys, playful loaders, game feel prototypes',
    params: [
      { key: 'beads', label: 'Beads per wire', min: 4, max: 12, step: 1, value: 9 },
      { key: 'bounce', label: 'Bounce', min: 0, max: 1, step: 0.05, value: 0.8 },
      { key: 'friction', label: 'Friction', min: 0, max: 3, step: 0.1, value: 0.6 },
    ],
    prompt: 'A wooden counting abacus with {beads} glossy beads per wire, bounce {bounce}, friction {friction}, beads flicked so they slide, clack into neighbors and pass momentum down the wire, squash and wobble on every hit, flat vector style in amber, coral, violet, cyan and green on a near-black background.',
    controls: [{ label: 'Flick all', fn: L => { if (L.flickAll) L.flickAll(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const ROWS = 7, MAXB = 12, BR = 15, X0 = 60, X1 = 540, TOP = 52, GAP = 40;
      const p = new Float32Array(ROWS * MAXB), v = new Float32Array(ROWS * MAXB), sq = new Float32Array(ROWS * MAXB), wy = new Float32Array(ROWS * MAXB), wv = new Float32Array(ROWS * MAXB);
      const pal = [C.coral, C.amber, C.green, C.cyan, C.violet, C.coral, C.amber];
      let n = 0, time = 0, idle = 3, grab = -1, gx = 0, lastX = 0, gvel = 0;
      const build = () => {
        n = L.p.beads | 0; grab = -1;
        for (let r = 0; r < ROWS; r++) for (let i = 0; i < n; i++) { const k = r * MAXB + i; p[k] = X0 + BR + i * BR * 2.05; v[k] = 0; sq[k] = 0; wy[k] = 0; wv[k] = 0; }
      };
      build();
      L.flickAll = () => { for (let r = 0; r < ROWS; r++) { const k = r * MAXB + (Math.random() < 0.5 ? 0 : n - 1); v[k] += (k % MAXB === 0 ? 1 : -1) * (500 + Math.random() * 500); } };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e), r = Math.round((y - TOP) / GAP);
        if (r < 0 || r >= ROWS) return;
        let best = 40;
        for (let i = 0; i < n; i++) { const dd = Math.abs(p[r * MAXB + i] - x); if (dd < best) { best = dd; grab = r * MAXB + i; } }
        if (grab >= 0) { gx = x; lastX = x; gvel = 0; idle = 0; stage.setPointerCapture(e.pointerId); }
      });
      stage.addEventListener('pointermove', e => { if (grab >= 0) gx = at(stage, e)[0]; });
      const up = () => { if (grab >= 0) v[grab] = Math.max(-1800, Math.min(1800, gvel)); grab = -1; idle = 0; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const hit = (k, s) => { sq[k] = Math.min(1, sq[k] + s); wv[k] += (Math.random() - 0.5) * s * 220; };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; idle = grab >= 0 ? 0 : idle + d;
        if ((L.p.beads | 0) !== n) build();
        const e = L.p.bounce, fr = L.p.friction;
        let vmax = 0;
        for (let r = 0; r < ROWS; r++) for (let i = 0; i < n; i++) vmax = Math.max(vmax, Math.abs(v[r * MAXB + i]));
        if (idle > 2.5 && (vmax < 60 || Math.random() < d * 0.9)) {
          const r = (Math.random() * ROWS) | 0, left = Math.random() < 0.5, k = r * MAXB + (left ? 0 : n - 1);
          v[k] += (left ? 1 : -1) * (450 + Math.random() * 600);
        }
        if (grab >= 0) { gvel = gvel * 0.6 + (gx - lastX) / Math.max(d, 1e-3) * 0.4; lastX = gx; }
        const sub = 4, h = d / sub;
        for (let st = 0; st < sub; st++) for (let r = 0; r < ROWS; r++) {
          const b = r * MAXB;
          for (let i = 0; i < n; i++) {
            const k = b + i;
            if (k === grab) { v[k] = gvel; p[k] += (gx - p[k]) * 0.5; } else { v[k] *= Math.exp(-fr * h); p[k] += v[k] * h; }
          }
          for (let pass = 0; pass < 3; pass++) {
            for (let i = 0; i < n - 1; i++) {
              const a = b + i, c = a + 1, ov = 2 * BR - (p[c] - p[a]);
              if (ov <= 0) continue;
              const rel = v[a] - v[c];
              if (a === grab) { p[c] += ov; if (rel > 0) { v[c] = v[a] + rel * e * 0.2; hit(c, rel / 1500); } }
              else if (c === grab) { p[a] -= ov; if (rel > 0) { v[a] = v[c] - rel * e * 0.2; hit(a, rel / 1500); } }
              else {
                p[a] -= ov / 2; p[c] += ov / 2;
                if (rel > 0) { const m = (v[a] + v[c]) / 2; v[a] = m - rel * e / 2; v[c] = m + rel * e / 2; hit(a, rel / 1500); hit(c, rel / 1500); }
              }
            }
            if (p[b] < X0 + BR) { p[b] = X0 + BR; if (v[b] < 0) { hit(b, -v[b] / 1500); v[b] = -v[b] * e; } }
            const l = b + n - 1;
            if (p[l] > X1 - BR) { p[l] = X1 - BR; if (v[l] > 0) { hit(l, v[l] / 1500); v[l] = -v[l] * e; } }
            for (let i = n - 2; i >= 0; i--) { const a = b + i; if (p[a + 1] - p[a] < 2 * BR) p[a] = p[a + 1] - 2 * BR; }
            for (let i = 1; i < n; i++) { const a = b + i; if (p[a] - p[a - 1] < 2 * BR) p[a] = p[a - 1] + 2 * BR; }
          }
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.amber; g.globalAlpha = 0.85;
        g.fillRect(X0 - 18, TOP - 30, 12, GAP * (ROWS - 1) + 60); g.fillRect(X1 + 6, TOP - 30, 12, GAP * (ROWS - 1) + 60);
        g.globalAlpha = 1;
        g.font = 'bold 20px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (let r = 0; r < ROWS; r++) {
          const y = TOP + r * GAP, b = r * MAXB;
          g.strokeStyle = C.cream; g.globalAlpha = 0.4; g.lineWidth = 2; g.beginPath(); g.moveTo(X0 - 6, y); g.lineTo(X1 + 6, y); g.stroke(); g.globalAlpha = 1;
          let right = 0;
          for (let i = 0; i < n; i++) {
            const k = b + i;
            wv[k] += (-300 * wy[k] - 8 * wv[k]) * d; wy[k] += wv[k] * d;
            sq[k] *= Math.pow(0.002, d);
            if (p[k] > X0 + BR + i * 2 * BR + (X1 - X0 - 2 * BR * n) / 2) right++;
            const sx = BR * (1 - sq[k] * 0.35), sy = BR * (1 + sq[k] * 0.3);
            g.fillStyle = pal[r]; g.beginPath(); g.ellipse(p[k], y + wy[k], sx, sy, 0, 0, Math.PI * 2); g.fill();
            g.fillStyle = C.cream; g.globalAlpha = 0.4; g.beginPath(); g.ellipse(p[k] - sx * 0.35, y + wy[k] - sy * 0.4, sx * 0.35, sy * 0.25, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
            if (k === grab) { g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.ellipse(p[k], y + wy[k], sx + 4, sy + 4, 0, 0, Math.PI * 2); g.stroke(); }
          }
          g.fillStyle = C.cream; g.globalAlpha = 0.8; g.fillText(String(right), X1 + 50, y); g.globalAlpha = 1;
        }
        g.textBaseline = 'alphabetic';
        hint(g, 'drag a bead sideways and let go');
      };
    },
  });
})();
