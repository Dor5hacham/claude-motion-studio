/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground string art toys: a times table thread that winds around elastic pegs, a cat's cradle web between two hands you move, and curve stitching on pegs you drag (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  const COL = [C.coral, C.amber, C.cyan, C.violet];

  EX.add({
    cat: 'play', id: 'w4string-winding-table', title: 'Thread that winds a times table', aka: 'string art, peg board thread, modular multiplication circle, winding thread, elastic pegs', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'One thread winds around a ring of pegs: from peg n it goes to peg n times the multiplier, and the crossing threads draw heart and kidney shaped curves. When the ring is full the multiplier glides up one step at a time, so the whole web morphs into the next shapes before the thread winds again. Drag anywhere to pull the nearest pegs off the ring and stretch the threads, then let go and they spring back.',
    use: 'math explainers, loading screens, generative logo marks',
    params: [
      { key: 'pegs', label: 'Pegs', min: 30, max: 240, step: 1, value: 150 },
      { key: 'mult', label: 'Multiplier', min: 2, max: 12, step: 1, value: 2 },
      { key: 'speed', label: 'Winding speed', min: 0.2, max: 3, step: 0.1, value: 1 },
      { key: 'bounce', label: 'Peg bounce', min: 0, max: 1, step: 0.05, value: 0.6 },
    ],
    prompt: 'String art on a dark board: a ring of {pegs} pegs and one thread that winds from peg n to peg n times {mult}, drawn in thread by thread at speed {speed}, the crossing lines forming a cardioid envelope, then the multiplier glides up and the web morphs, pegs are elastic with bounce {bounce} when pulled, thin coral, amber, cyan and violet threads on a near-black background.',
    controls: [{ label: 'Rewind thread', fn: L => { if (L.rewind) L.rewind(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAXN = 240, CX = 320, CY = 168, R = 150;
      const px = new Float32Array(MAXN), py = new Float32Array(MAXN), vx = new Float32Array(MAXN), vy = new Float32Array(MAXN), rx = new Float32Array(MAXN), ry = new Float32Array(MAXN);
      let N = 0, mult = -1, wound = 0, extra = 0, hold = 0, grab = -1, mx = 0, my = 0;
      const build = () => {
        N = L.p.pegs | 0;
        for (let i = 0; i < N; i++) { const a = i / N * TAU + Math.PI; rx[i] = CX + Math.cos(a) * R; ry[i] = CY + Math.sin(a) * R; px[i] = rx[i]; py[i] = ry[i]; vx[i] = 0; vy[i] = 0; }
        wound = 0; extra = 0; hold = 0; grab = -1;
      };
      L.rewind = () => { wound = 0; extra = 0; hold = 0; };
      build();
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y;
        stage.setPointerCapture(e.pointerId);
        let best = 1e9;
        for (let i = 0; i < N; i++) { const d2 = (px[i] - x) ** 2 + (py[i] - y) ** 2; if (d2 < best) { best = d2; grab = i; } }
      });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); mx = x; my = y; });
      const up = () => { grab = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const end = [0, 0];
      const target = (i, k) => {
        const q = (i * k) % N, j = Math.floor(q), f = q - j, j2 = (j + 1) % N;
        end[0] = px[j] + (px[j2] - px[j]) * f; end[1] = py[j] + (py[j2] - py[j]) * f;
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if ((L.p.pegs | 0) !== N) build();
        if (L.p.mult !== mult) { mult = L.p.mult; wound = 0; extra = 0; hold = 0; }
        if (wound < N) wound = Math.min(N, wound + N * d * L.p.speed / 5);
        else {
          hold += d;
          if (hold > 0.7) extra += d * 0.3 * L.p.speed;
          if (extra >= 3) { extra = 0; wound = 0; hold = 0; }
        }
        const fe = extra - Math.floor(extra), k = mult + Math.floor(extra) + fe * fe * (3 - 2 * fe);
        const K = 60 + 240 * L.p.bounce, damp = Math.exp(-(11 - 9 * L.p.bounce) * d), spread = Math.max(2, N * 0.07);
        for (let i = 0; i < N; i++) {
          let tx = rx[i], ty = ry[i];
          if (grab >= 0) {
            let di = Math.abs(i - grab); if (di > N / 2) di = N - di;
            const w = Math.exp(-((di / spread) ** 2));
            tx += (mx - rx[grab]) * w; ty += (my - ry[grab]) * w;
          }
          vx[i] = (vx[i] + (tx - px[i]) * K * d) * damp; vy[i] = (vy[i] + (ty - py[i]) * K * d) * damp;
          px[i] += vx[i] * d; py[i] += vy[i] * d;
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const full = Math.floor(wound);
        g.lineWidth = 1; g.globalAlpha = N > 120 ? 0.55 : 0.75;
        for (let c = 0; c < 4; c++) {
          const a = Math.floor(c * N / 4), b = Math.min(full, Math.floor((c + 1) * N / 4));
          if (b <= a) continue;
          g.strokeStyle = COL[c]; g.beginPath();
          for (let i = a; i < b; i++) { target(i, k); g.moveTo(px[i], py[i]); g.lineTo(end[0], end[1]); }
          g.stroke();
        }
        g.globalAlpha = 1;
        if (full < N) {
          const f = wound - full; target(full, k);
          const ex = px[full] + (end[0] - px[full]) * f, ey = py[full] + (end[1] - py[full]) * f;
          g.strokeStyle = C.cream; g.lineWidth = 1.6; g.beginPath(); g.moveTo(px[full], py[full]); g.lineTo(ex, ey); g.stroke();
          g.fillStyle = C.cream; g.beginPath(); g.arc(ex, ey, 3.5, 0, TAU); g.fill();
        }
        g.fillStyle = C.cream; g.globalAlpha = 0.8; g.beginPath();
        const pr = N > 120 ? 1.5 : 2.4;
        for (let i = 0; i < N; i++) { g.moveTo(px[i] + pr, py[i]); g.arc(px[i], py[i], pr, 0, TAU); }
        g.fill(); g.globalAlpha = 1;
        if (grab >= 0) { g.strokeStyle = C.cream; g.lineWidth = 1.5; g.beginPath(); g.arc(px[grab], py[grab], 8, 0, TAU); g.stroke(); }
        g.fillStyle = C.cream; g.globalAlpha = 0.85; g.font = '600 22px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('n × ' + k.toFixed(2), 14, 32); g.globalAlpha = 1;
        hint(g, 'drag to pull the pegs');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4string-cats-cradle', title: 'Cat\'s cradle between two hands', aka: 'cat\'s cradle, string figure, string game, finger web, yarn between hands', tool: 'Canvas 2D + spring strings', runs: 'CPU',
    notice: 'Two hands hold a web of coloured strings looped between their fingers and sway by themselves. Each string has a weighted middle on a spring, so it droops when the hands come together, pulls tight when they move apart, and swings after every move. Drag a hand to stretch, squeeze or turn the web, or sweep or drag the pointer across the strings between the hands to strum them.',
    use: 'playful hero sections, connection metaphors, physics toys',
    params: [
      { key: 'fingers', label: 'Fingers', min: 3, max: 8, step: 1, value: 5 },
      { key: 'cross', label: 'Crossing', min: 0, max: 7, step: 1, value: 2 },
      { key: 'slack', label: 'Slack', min: 0, max: 1, step: 0.05, value: 0.5 },
      { key: 'spring', label: 'Springiness', min: 0, max: 1, step: 0.05, value: 0.6 },
    ],
    prompt: 'A cat\'s cradle string figure held between two simple hands with {fingers} fingers each, strings crossing over by {cross} fingers and mirrored, slack {slack}, springiness {spring}, the strings droop and swing as the hands move apart and together, coral, amber, cyan and violet yarn with cream finger pegs on a near-black background.',
    controls: [{ label: 'Clap hands', fn: L => { if (L.clap) L.clap(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MS = 24, MF = 8;
      const sx = new Float32Array(MS), sy = new Float32Array(MS), svx = new Float32Array(MS), svy = new Float32Array(MS), sk = new Float32Array(MS);
      const fx = new Float32Array(MF * 2), fy = new Float32Array(MF * 2);
      const hx = [170, 470], hy = [180, 180], hold = [0, 0];
      const rnd = EX.rng(7);
      for (let i = 0; i < MS; i++) { sx[i] = 320; sy[i] = 180; sk[i] = 0.7 + rnd() * 0.6; }
      let grab = -1, mx = -99, my = -99, pmx = -99, pmy = -99, clap = 0, inside = false;
      L.clap = () => { clap = 1; hold[0] = 0; hold[1] = 0; };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = pmx = x; my = pmy = y; inside = true;
        stage.setPointerCapture(e.pointerId);
        const dx = hx[1] - hx[0], dy = hy[1] - hy[0], len = Math.hypot(dx, dy) || 1;
        const along = ((x - hx[0]) * dx + (y - hy[0]) * dy) / (len * len), off = Math.abs((x - hx[0]) * dy - (y - hy[0]) * dx) / len;
        if (along > 0.25 && along < 0.75 && off < 120) grab = -1;
        else grab = Math.hypot(x - hx[0], y - hy[0]) < Math.hypot(x - hx[1], y - hy[1]) ? 0 : 1;
      });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); if (!inside) { pmx = x; pmy = y; } mx = x; my = y; inside = true; });
      const up = () => { if (grab >= 0) hold[grab] = 2.5; grab = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { inside = false; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        const F = L.p.fingers | 0, cross = (L.p.cross | 0) % F;
        clap = Math.max(0, clap - d * 1.4);
        const cl = Math.sin(Math.min(1, clap) * Math.PI) * 110;
        for (let h = 0; h < 2; h++) {
          const sgn = h ? 1 : -1;
          let tx = 320 + sgn * (150 + 45 * Math.sin(t * 0.7 + h) - cl), ty = 172 + 45 * Math.sin(t * 0.47 + h * 2.1), rate = 2.5;
          if (h === grab) { tx = Math.max(20, Math.min(W - 20, mx)); ty = Math.max(20, Math.min(H - 20, my)); rate = 22; }
          else if (hold[h] > 0) { hold[h] -= d; tx = hx[h]; ty = hy[h]; }
          const a = 1 - Math.exp(-rate * d);
          hx[h] += (tx - hx[h]) * a; hy[h] += (ty - hy[h]) * a;
        }
        let ax = hx[1] - hx[0], ay = hy[1] - hy[0];
        const dist = Math.hypot(ax, ay) || 1; ax /= dist; ay /= dist;
        const nx = -ay, ny = ax, span = 150, tilt = 0.25 * Math.sin(t * 0.9);
        for (let h = 0; h < 2; h++) {
          const sgn = h ? 1 : -1;
          for (let i = 0; i < F; i++) {
            const u = (i / (F - 1) - 0.5) * span;
            fx[h * MF + i] = hx[h] + nx * u - ax * sgn * Math.abs(u) * 0.12 + ax * u * tilt * sgn * 0.4;
            fy[h * MF + i] = hy[h] + ny * u - ay * sgn * Math.abs(u) * 0.12 + ay * u * tilt * sgn * 0.4;
          }
        }
        const sag = L.p.slack * (12 + Math.max(0, 400 - dist) * 0.42), K = 40 + 260 * L.p.spring, damp = Math.exp(-(6 - 4.2 * L.p.spring) * d);
        const strum = inside && grab < 0, dmx = mx - pmx, dmy = my - pmy, ns = F * 3;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.lineCap = 'round'; g.lineWidth = 2;
        for (let s = 0; s < ns; s++) {
          const i = s % F, kind = (s / F) | 0;
          const j = kind === 0 ? (i + cross) % F : kind === 1 ? F - 1 - i : (i + cross + 1) % F;
          const x0 = fx[i], y0 = fy[i], x1 = fx[MF + j], y1 = fy[MF + j];
          const droop = sag * (kind === 2 ? 1.7 : kind === 1 ? 0.55 : 1);
          const tx = (x0 + x1) / 2, ty = (y0 + y1) / 2 + droop;
          if (strum && (dmx || dmy)) {
            const cdx = x1 - x0, cdy = y1 - y0, u = Math.max(0, Math.min(1, ((mx - x0) * cdx + (my - y0) * cdy) / (cdx * cdx + cdy * cdy || 1))), v = 1 - u;
            const qx = 2 * sx[s] - (x0 + x1) / 2, qy = 2 * sy[s] - (y0 + y1) / 2;
            const pd = Math.hypot(mx - (v * v * x0 + 2 * u * v * qx + u * u * x1), my - (v * v * y0 + 2 * u * v * qy + u * u * y1));
            if (pd < 40) { const w = (1 - pd / 40) * 36 * u * v; svx[s] += dmx * w; svy[s] += dmy * w; }
          }
          const kk = K * sk[s];
          svx[s] = (svx[s] + (tx - sx[s]) * kk * d) * damp; svy[s] = (svy[s] + (ty - sy[s]) * kk * d + 300 * L.p.slack * d) * damp;
          sx[s] += svx[s] * d; sy[s] += svy[s] * d;
          g.strokeStyle = COL[(i + kind) % 4]; g.globalAlpha = kind === 2 ? 0.6 : 0.9;
          g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(2 * sx[s] - (x0 + x1) / 2, 2 * sy[s] - (y0 + y1) / 2, x1, y1); g.stroke();
        }
        g.globalAlpha = 1;
        pmx = mx; pmy = my;
        for (let h = 0; h < 2; h++) {
          const o = h * MF;
          g.strokeStyle = C.cream; g.globalAlpha = h === grab ? 0.5 : 0.28; g.lineWidth = 16;
          g.beginPath(); g.moveTo(fx[o], fy[o]);
          for (let i = 1; i < F; i++) g.lineTo(fx[o + i], fy[o + i]);
          g.stroke();
          g.globalAlpha = 1; g.fillStyle = C.cream; g.beginPath();
          for (let i = 0; i < F; i++) { g.moveTo(fx[o + i] + 5, fy[o + i]); g.arc(fx[o + i], fy[o + i], 5, 0, TAU); }
          g.fill();
        }
        g.lineWidth = 1;
        hint(g, 'drag a hand, or strum the strings');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4string-curve-stitch', title: 'Curve stitching on pegs you drag', aka: 'curve stitching, straight lines make a curve, parabola envelope, nail and thread star, string art corners', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'A few big pegs float around the board with thread stitched between each pair of arms that meet at the centre. Every thread is a straight line, but together they draw smooth curved sails, and a bright stitch runs along them all the time. Drag any peg, or the centre knot, and the whole web tightens again at once.',
    use: 'logo marks, geometry explainers, section backgrounds',
    params: [
      { key: 'arms', label: 'Pegs', min: 3, max: 8, step: 1, value: 5 },
      { key: 'threads', label: 'Threads per corner', min: 6, max: 40, step: 1, value: 22 },
      { key: 'drift', label: 'Drift', min: 0, max: 1, step: 0.05, value: 0.5 },
    ],
    prompt: 'Curve stitching string art: {arms} pegs around a centre knot, {threads} straight threads stitched across each corner so they form smooth curved sails, the pegs drift slowly with amount {drift} and the threads stay tight, a bright stitch travels along the web, thin coral, amber, cyan and violet threads with cream pegs on a near-black background.',
    controls: [{ label: 'Scatter pegs', fn: L => { if (L.scatter) L.scatter(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MP = 9;
      const bx = new Float32Array(MP), by = new Float32Array(MP), ox = new Float32Array(MP), oy = new Float32Array(MP), px = new Float32Array(MP), py = new Float32Array(MP);
      let A = 0, grab = -1, mx = 0, my = 0, seed = 3;
      const place = () => {
        A = L.p.arms | 0;
        const rnd = EX.rng(seed);
        bx[0] = 320 + (rnd() - 0.5) * 60; by[0] = 172 + (rnd() - 0.5) * 40;
        for (let i = 1; i <= A; i++) { const a = (i + rnd() * 0.5) / A * TAU, r = 110 + rnd() * 50; bx[i] = 320 + Math.cos(a) * r * 1.6; by[i] = 172 + Math.sin(a) * r; }
        for (let i = 0; i <= A; i++) { ox[i] = 0; oy[i] = 0; px[i] = bx[i]; py[i] = by[i]; }
        grab = -1;
      };
      L.scatter = () => { seed++; place(); };
      place();
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y;
        stage.setPointerCapture(e.pointerId);
        let best = 1e9;
        for (let i = 0; i <= A; i++) { const d2 = (px[i] - x) ** 2 + (py[i] - y) ** 2; if (d2 < best) { best = d2; grab = i; } }
      });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); mx = x; my = y; });
      const up = () => { grab = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if ((L.p.arms | 0) !== A) place();
        const n = L.p.threads | 0, dr = L.p.drift;
        for (let i = 0; i <= A; i++) {
          if (i === grab) { bx[i] = Math.max(12, Math.min(W - 12, mx)) - ox[i]; by[i] = Math.max(12, Math.min(H - 12, my)) - oy[i]; }
          const amp = (i ? 34 : 22) * dr;
          ox[i] = amp * Math.sin(t * (0.5 + i * 0.07) + i * 1.9); oy[i] = amp * Math.cos(t * (0.41 + i * 0.05) + i * 2.7);
          const tx = Math.max(10, Math.min(W - 10, bx[i] + ox[i])), ty = Math.max(10, Math.min(H - 10, by[i] + oy[i])), a = 1 - Math.exp(-18 * d);
          px[i] += (tx - px[i]) * a; py[i] += (ty - py[i]) * a;
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.lineWidth = 1;
        const run = (t * 0.35) % 1;
        for (let i = 1; i <= A; i++) {
          const j = i % A + 1, cx = px[0], cy = py[0];
          g.strokeStyle = COL[(i - 1) % 4]; g.globalAlpha = 0.6; g.beginPath();
          for (let s = 0; s <= n; s++) {
            const u = s / n;
            g.moveTo(px[i] + (cx - px[i]) * u, py[i] + (cy - py[i]) * u);
            g.lineTo(cx + (px[j] - cx) * u, cy + (py[j] - cy) * u);
          }
          g.stroke();
          const s = Math.floor(((run + i / A) % 1) * (n + 1)), u = s / n;
          g.strokeStyle = C.cream; g.globalAlpha = 0.9; g.lineWidth = 1.6; g.beginPath();
          g.moveTo(px[i] + (cx - px[i]) * u, py[i] + (cy - py[i]) * u);
          g.lineTo(cx + (px[j] - cx) * u, cy + (py[j] - cy) * u);
          g.stroke(); g.lineWidth = 1;
        }
        g.globalAlpha = 1; g.fillStyle = C.cream;
        for (let i = 0; i <= A; i++) { g.beginPath(); g.arc(px[i], py[i], i === grab ? 8 : i ? 5.5 : 4, 0, TAU); g.fill(); }
        hint(g, 'drag a peg or the centre knot');
      };
    },
  });
})();
