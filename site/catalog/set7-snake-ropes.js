/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground rope toys: a thick knotted rope on a table that you pull tight by its ends (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4knot-pull-tight', title: 'Pull the knot tight', aka: 'knot toy, verlet rope knot, trefoil, figure eight knot, over and under rope, tangled rope, self colliding rope',
    tool: 'Canvas 2D + 3D Verlet rope', runs: 'CPU',
    notice: 'A thick striped rope lies tied in a loose knot on a table, and its two ends tug by themselves so the loops tighten and relax. Every bead of the rope is a 3D Verlet point that collides with the rest of the rope, so a strand that lies on top stays on top, and the drawing sorts the rope by height to show what goes over and under. Drag the ends apart to cinch the knot and watch it slide, grab any loop to pull it, or tie a new random knot.',
    use: 'physics explainers, knot and topology lessons, tactile hero toys',
    params: [
      { key: 'thick', label: 'Rope thickness', min: 8, max: 20, step: 1, value: 13, unit: ' px' },
      { key: 'stiff', label: 'Stiffness', min: 0, max: 1, step: 0.05, value: 0.5 },
      { key: 'fric', label: 'Table friction', min: 0, max: 1, step: 0.05, value: 0.35 },
      { key: 'tug', label: 'Auto tug', min: 0, max: 1, step: 0.05, value: 0.6 },
    ],
    prompt: 'A thick striped coral and amber rope, {thick} thick, tied in a loose knot on a dark table, stiffness {stiff}, table friction {fric}, both ends pulled apart with tug {tug} so the loops cinch tight and the knot slides, clear over and under crossings with soft drop shadows, top-down view, flat vector style on a near-black background.',
    controls: [{ label: 'Tie a new knot', fn: L => { if (L.tie) L.tie(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MN = 260, SP = 6;
      const px = new Float32Array(MN), py = new Float32Array(MN), pz = new Float32Array(MN);
      const ox = new Float32Array(MN), oy = new Float32Array(MN), oz = new Float32Array(MN);
      const KN = [
        { name: 'overhand (trefoil)', p: 2, q: 3, s: 30 },
        { name: 'cinquefoil', p: 2, q: 5, s: 28 },
        { name: 'figure eight', p: 0, q: 0, s: 30 },
        { name: 'three twist torus knot', p: 3, q: 4, s: 26 },
      ];
      let n = 0, kn = 0, grab = -1, mx = 0, my = 0, time = 0;
      const base = [[0, 0], [0, 0]], endIdx = [0, 0], dirX = [-1, 1];
      // build a polyline, then resample it at equal spacing SP
      /** @type {number[][]} */
      const path = [];
      const tie = (k) => {
        kn = k === undefined ? (kn + 1 + Math.floor(Math.random() * (KN.length - 1))) % KN.length : k;
        const K = KN[kn], rot = Math.random() * Math.PI * 2, mir = Math.random() < 0.5 ? 1 : -1, zs = 16;
        const cr = Math.cos(rot), sr = Math.sin(rot);
        path.length = 0;
        const M = 600;
        /** @type {number[][]} */
        const loop = [];
        let bi = 0;
        for (let i = 0; i < M; i++) {
          const t = i / M * Math.PI * 2;
          let x, y, z;
          if (K.p === 0) { const r = 2 + Math.cos(2 * t); x = r * Math.cos(3 * t); y = r * Math.sin(3 * t); z = Math.sin(4 * t); }
          else { const r = 2 + Math.cos(K.q * t); x = r * Math.cos(K.p * t); y = r * Math.sin(K.p * t); z = -Math.sin(K.q * t); }
          const X = (x * cr - y * sr) * K.s * mir, Y = (x * sr + y * cr) * K.s;
          loop.push([320 + X, 165 + Y * 0.9, zs * (1 + z * mir) + 2]);
          if (loop[i][1] > loop[bi][1]) bi = i;
        }
        const gap = 14;
        const a = loop[(bi + gap) % M], b = loop[(bi - gap + M) % M];
        const leftFirst = a[0] < b[0];
        const ancA = leftFirst ? [100, 300] : [540, 300], ancB = leftFirst ? [540, 300] : [100, 300];
        for (let i = 0; i < 20; i++) { const u = i / 20; path.push([ancA[0] + (a[0] - ancA[0]) * u, ancA[1] + (a[1] - ancA[1]) * u, a[2] * u]); }
        for (let i = gap; i <= M - gap; i++) path.push(loop[(bi + i) % M]);
        for (let i = 1; i <= 20; i++) { const u = i / 20; path.push([b[0] + (ancB[0] - b[0]) * u, b[1] + (ancB[1] - b[1]) * u, b[2] * (1 - u)]); }
        // resample
        n = 0;
        px[0] = path[0][0]; py[0] = path[0][1]; pz[0] = path[0][2]; n = 1;
        let carry = 0;
        for (let i = 1; i < path.length && n < MN; i++) {
          const p0 = path[i - 1], p1 = path[i];
          const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2], l = Math.hypot(dx, dy) || 1e-6;
          let s = SP - carry;
          while (s <= l && n < MN) { const u = s / l; px[n] = p0[0] + dx * u; py[n] = p0[1] + dy * u; pz[n] = p0[2] + dz * u; n++; s += SP; }
          carry = l - (s - SP);
        }
        for (let i = 0; i < n; i++) { ox[i] = px[i]; oy[i] = py[i]; oz[i] = pz[i]; }
        endIdx[0] = leftFirst ? 0 : n - 1; endIdx[1] = leftFirst ? n - 1 : 0;
        base[0][0] = 100; base[0][1] = 300; base[1][0] = 540; base[1][1] = 300;
        grab = -1;
      };
      L.tie = () => tie();
      tie(0);
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y;
        let best = 34 * 34; grab = -1;
        for (let k = 0; k < 2; k++) { const i = endIdx[k], d2 = (px[i] - x) ** 2 + (py[i] - y) ** 2; if (d2 < best) { best = d2; grab = i; } }
        if (grab < 0) { best = 24 * 24; for (let i = 0; i < n; i++) { const d2 = (px[i] - x) ** 2 + (py[i] - y) ** 2; if (d2 < best) { best = d2; grab = i; } } }
        if (grab >= 0) stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); mx = Math.max(8, Math.min(W - 8, x)); my = Math.max(8, Math.min(H - 8, y)); });
      const up = () => {
        for (let k = 0; k < 2; k++) if (grab === endIdx[k]) { base[k][0] = mx - dirX[k] * L.p.tug * 35; base[k][1] = my; }
        grab = -1;
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      const step = (h) => {
        const damp = 0.99 - L.p.fric * 0.14, D = L.p.thick, D2 = D * D, skip = Math.ceil(D / SP) + 1;
        const bend = SP * (1.1 + 0.85 * L.p.stiff);
        for (let i = 0; i < n; i++) {
          const vx = (px[i] - ox[i]) * damp, vy = (py[i] - oy[i]) * damp, vz = (pz[i] - oz[i]) * 0.9;
          ox[i] = px[i]; oy[i] = py[i]; oz[i] = pz[i];
          px[i] += vx; py[i] += vy; pz[i] += vz - 900 * h * h;
        }
        const pull = L.p.tug * 35 * (1 - Math.cos(time * 1.1));
        for (let it = 0; it < 10; it++) {
          // pinned ends
          for (let k = 0; k < 2; k++) {
            const i = endIdx[k];
            if (grab === i) { px[i] = mx; py[i] = my; } else { px[i] = base[k][0] + dirX[k] * pull; py[i] = base[k][1]; }
          }
          if (grab >= 0 && grab !== endIdx[0] && grab !== endIdx[1]) { px[grab] = mx; py[grab] = my; }
          for (let i = 0; i < n - 1; i++) {
            const j = i + 1, dx = px[j] - px[i], dy = py[j] - py[i], dz = pz[j] - pz[i], l = Math.hypot(dx, dy, dz) || 1e-6, c = (l - SP) / l * 0.5;
            px[i] += dx * c; py[i] += dy * c; pz[i] += dz * c; px[j] -= dx * c; py[j] -= dy * c; pz[j] -= dz * c;
          }
          if (it % 2 === 0) {
            for (let i = 0; i < n - 2; i++) {
              const j = i + 2, dx = px[j] - px[i], dy = py[j] - py[i], dz = pz[j] - pz[i], l = Math.hypot(dx, dy, dz) || 1e-6;
              if (l < bend) { const c = (l - bend) / l * 0.25; px[i] += dx * c; py[i] += dy * c; pz[i] += dz * c; px[j] -= dx * c; py[j] -= dy * c; pz[j] -= dz * c; }
            }
            for (let i = 0; i < n; i++) {
              const xi = px[i], yi = py[i];
              for (let j = i + skip; j < n; j++) {
                const dx = px[j] - xi; if (dx > D || dx < -D) continue;
                const dy = py[j] - yi; if (dy > D || dy < -D) continue;
                const dz = pz[j] - pz[i], d2 = dx * dx + dy * dy + dz * dz;
                if (d2 < D2 && d2 > 1e-6) {
                  const l = Math.sqrt(d2), c = (l - D) / l * 0.5;
                  px[i] += dx * c; py[i] += dy * c; pz[i] += dz * c; px[j] -= dx * c; py[j] -= dy * c; pz[j] -= dz * c;
                }
              }
            }
          }
          for (let i = 0; i < n; i++) {
            if (pz[i] < 0) pz[i] = 0;
            if (px[i] < 6) px[i] = 6; else if (px[i] > W - 6) px[i] = W - 6;
            if (py[i] < 6) py[i] = 6; else if (py[i] > H - 6) py[i] = H - 6;
          }
        }
      };
      // one continuous strand: dark rim from ra to rb, then amber body, coral twist stripes and a soft highlight from a to b
      const line = (a, b, o) => { g.beginPath(); g.moveTo(px[a] + o, py[a] + o); for (let i = a + 1; i <= b; i++) g.lineTo(px[i] + o, py[i] + o); };
      const strand = (ra, rb, a, b, th) => {
        g.setLineDash([]); g.lineCap = ra === 0 && rb === n - 1 ? 'round' : 'butt';
        line(ra, rb, 0); g.strokeStyle = C.bg; g.lineWidth = th + 5; g.stroke();
        g.lineCap = 'round'; line(a, b, 0); g.strokeStyle = C.amber; g.lineWidth = th; g.stroke();
        g.lineCap = 'butt'; g.setLineDash([SP * 1.5, SP * 1.5]); g.lineDashOffset = -a * SP; g.strokeStyle = C.coral; g.stroke();
        g.setLineDash([]); g.lineCap = 'round'; g.globalAlpha = 0.3; g.strokeStyle = C.cream; g.lineWidth = th * 0.25;
        line(a, b, -th * 0.18); g.stroke(); g.globalAlpha = 1;
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (d > 0) { time += d; step(d * 0.5); step(d * 0.5); }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // table grain
        g.strokeStyle = C.navy; g.lineWidth = 1; g.globalAlpha = 0.5;
        g.beginPath(); for (let y = 20; y < H; y += 40) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); g.globalAlpha = 1;
        const th = L.p.thick;
        g.lineJoin = 'round';
        // shadow
        g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = th + 2; g.lineCap = 'round';
        g.beginPath(); g.moveTo(px[0] + 3, py[0] + 5);
        for (let i = 1; i < n; i++) g.lineTo(px[i] + 3 + pz[i] * 0.25, py[i] + 5 + pz[i] * 0.35);
        g.stroke();
        strand(0, n - 1, 0, n - 1, th);
        // strands lifted off the table cross over the rest: redraw each raised run on top
        const thr = th * 0.55;
        let run = -1;
        for (let i = 0; i <= n; i++) {
          const hi = i < n && pz[i] > thr;
          if (hi && run < 0) run = i;
          else if (!hi && run >= 0) { strand(Math.max(0, run - 1), Math.min(n - 1, i), Math.max(0, run - 3), Math.min(n - 1, i + 2), th); run = -1; }
        }
        // end handles
        for (let k = 0; k < 2; k++) {
          const i = endIdx[k], held = grab === i;
          g.strokeStyle = k ? C.cyan : C.violet; g.lineWidth = 3;
          g.globalAlpha = held ? 1 : 0.75 + 0.25 * Math.sin(time * 4 + k * 2);
          g.beginPath(); g.arc(px[i], py[i], th * 0.5 + 9 + (held ? 3 : 0), 0, Math.PI * 2); g.stroke();
          g.globalAlpha = 1;
        }
        // tightness gauge: end to end distance over rope length
        const e0 = endIdx[0], e1 = endIdx[1];
        const tight = Math.min(1, Math.hypot(px[e1] - px[e0], py[e1] - py[e0]) / ((n - 1) * SP));
        g.font = '17px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top';
        g.fillStyle = C.cream; g.globalAlpha = 0.75; g.fillText(KN[kn].name, 14, 12);
        g.globalAlpha = 0.25; g.fillRect(14, 36, 140, 6);
        g.globalAlpha = 0.9; g.fillStyle = tight > 0.8 ? C.coral : C.amber; g.fillRect(14, 36, 140 * tight, 6);
        g.globalAlpha = 1;
        hint(g, 'drag the ringed ends apart, or grab a loop');
      };
    },
  });
})();
