/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground beach toy: tap to stack sand towers into a castle, then watch the tide wash it away grain by grain (Canvas 2D height map, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4castle-tide', title: 'Sandcastle against the tide', aka: 'sand castle builder, beach height map, tide erosion, wave washes castle away, stack sand towers', tool: 'Canvas 2D + 1D height map', runs: 'CPU',
    notice: 'A side view of a beach where the sea rises and falls, and foamy waves eat any sand they touch. The sand is a height map of 320 thin columns: wet columns slump toward the water and sunk sand washes away as loose grains. Tap the beach to stack a tower (tap a tower again to add a thinner tier), or drag to pour sand, then see how long your castle lasts.',
    use: 'playful hero sections, erosion explainers, idle toys, game feel prototypes',
    params: [
      { key: 'tide', label: 'Tide strength', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'period', label: 'Tide cycle seconds', min: 6, max: 30, step: 1, value: 14 },
      { key: 'wave', label: 'Wave height', min: 0, max: 14, step: 0.5, value: 6 },
      { key: 'tower', label: 'Tower height', min: 20, max: 80, step: 1, value: 44 },
    ],
    prompt: 'A side view of a beach at dusk with a sandcastle of stacked towers {tower} pixels tall, the tide coming in at strength {tide} on a {period} second cycle with foamy waves {wave} pixels high, the water eroding the castle grain by grain as wet sand slumps into the sea, flat vector style in amber, cyan, cream and coral on a near-black background.',
    controls: [
      { label: 'Build a castle', fn: L => { if (L.castle) L.castle(); } },
      { label: 'Flatten beach', fn: L => { if (L.flat) L.flat(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const N = 320, CW = 2, TOP = 34, MG = 500;
      const g0 = new Float32Array(N), h = new Float32Array(N), wet = new Float32Array(N), wy = new Float32Array(N);
      const gx = new Float32Array(MG), gy = new Float32Array(MG), gvx = new Float32Array(MG), gvy = new Float32Array(MG), gl = new Float32Array(MG);
      const rnd = EX.rng(11);
      let gi = 0, time = 0, idle = 99, autoT = 0, down = false, lx = 0;
      for (let i = 0; i < N; i++) g0[i] = 318 - i / N * 86;
      const grain = (x, y, vx, vy) => { gx[gi] = x; gy[gi] = y; gvx[gi] = vx; gvy[gi] = vy; gl[gi] = 0.6 + rnd() * 0.6; gi = (gi + 1) % MG; };
      const stamp = (x, hgt) => {
        const c = Math.max(4, Math.min(N - 5, Math.round(x / CW)));
        const tier = Math.min(2, Math.floor(h[c] / Math.max(12, hgt * 0.7)));
        const hw = 9 - tier * 3, lo = Math.max(0, c - hw), hi = Math.min(N - 1, c + hw);
        let minY = H;
        for (let i = lo; i <= hi; i++) minY = Math.min(minY, g0[i] - h[i]);
        const top = Math.max(TOP, minY - hgt);
        for (let i = lo; i <= hi; i++) {
          const dip = (i - lo) % 4 < 2 ? 0 : 5;
          h[i] = Math.max(h[i], g0[i] - top - dip);
        }
        for (let k = 0; k < 26; k++) grain(lo * CW + rnd() * (hi - lo) * CW, top + rnd() * 8, (rnd() - 0.5) * 120, -40 - rnd() * 90);
      };
      const pour = x => {
        const c = Math.round(x / CW);
        for (let k = -6; k <= 6; k++) {
          const i = c + k; if (i < 0 || i >= N) continue;
          h[i] = Math.min(g0[i] - TOP, h[i] + 2.2 * Math.exp(-k * k / 10));
        }
        grain(x + (rnd() - 0.5) * 16, g0[Math.max(0, Math.min(N - 1, c))] - h[Math.max(0, Math.min(N - 1, c))] - 30 * rnd(), (rnd() - 0.5) * 30, 40);
      };
      L.castle = () => { const t = L.p.tower; stamp(330, t); stamp(372, t); stamp(414, t); stamp(456, t); stamp(372, t * 0.8); stamp(414, t * 0.8); stamp(393, t * 0.6); };
      L.flat = () => { h.fill(0); };
      L.castle();
      stage.addEventListener('pointerdown', e => {
        const [x] = at(stage, e); down = true; lx = x; idle = 0;
        stage.setPointerCapture(e.pointerId);
        stamp(x, L.p.tower);
      });
      stage.addEventListener('pointermove', e => {
        if (!down) return;
        const [x] = at(stage, e); idle = 0;
        if (Math.abs(x - lx) > 3) { pour(x); lx = x; }
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        const d = Math.min(dt, 0.05), P = L.p;
        time += d; idle += d;
        const ph = (time / P.period + 0.12) % 1, frac = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2);
        const level = 306 - P.tide * 88 * frac - P.wave * 0.8 * Math.max(0, Math.sin(time * 1.7));
        for (let i = 0; i < N; i++) { const x = i * CW; wy[i] = level + P.wave * (0.6 * Math.sin(x * 0.035 - time * 2.4) + 0.4 * Math.sin(x * 0.013 + time * 1.1)); }

        // erosion: sunk sand washes away, sand next to water slumps into it
        let vol = 0;
        const wash = (6 + 34 * P.tide) * d, slide = (20 + 60 * P.tide) * d;
        for (let i = 0; i < N; i++) {
          const sy = g0[i] - h[i];
          const dp = g0[i] - wy[i];
          if (dp > 0) wet[i] = Math.max(wet[i], Math.min(1, dp / 9));
          else if (wet[i] > 0) wet[i] = Math.max(0, wet[i] - d * 0.12);
          if (wy[i] < sy && h[i] > 0) {
            h[i] = Math.max(0, h[i] - wash * (0.4 + rnd()));
            if (rnd() < 0.05) grain(i * CW, sy, -20 - rnd() * 40, -10 - rnd() * 20);
          }
          vol += h[i];
        }
        for (let pass = 0; pass < 2; pass++) for (let k = 0; k < N - 1; k++) {
          const i = pass ? N - 2 - k : k, a = g0[i] - h[i], b = g0[i + 1] - h[i + 1];
          const hiC = a < b ? i : i + 1, loC = a < b ? i + 1 : i, diff = Math.abs(a - b);
          const soak = wy[loC] < Math.max(a, b) + 1;
          if (soak && diff > 1.5 && h[hiC] > 0) {
            const m = Math.min(h[hiC], (diff - 1.5) * 0.5, slide * (0.3 + rnd()));
            h[hiC] -= m; h[loC] += m;
            if (rnd() < 0.08) grain(hiC * CW, Math.min(a, b) + rnd() * diff, (loC - hiC) * (20 + rnd() * 30), 10);
          }
        }
        // when nobody plays and the beach is empty at low tide, a new castle grows
        if (idle > 7 && vol < 2200 && frac < 0.25) {
          autoT -= d;
          if (autoT <= 0) { autoT = 0.45; stamp(300 + rnd() * 250, P.tower * (0.7 + rnd() * 0.4)); }
        }

        // draw
        g.globalAlpha = 1; g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.globalAlpha = 0.5; g.fillRect(0, 0, W, 232); g.globalAlpha = 1;
        g.fillStyle = C.amber; g.globalAlpha = 0.9; g.beginPath(); g.arc(548, 74, 24, 0, 7); g.fill();
        g.globalAlpha = 0.12; g.beginPath(); g.arc(548, 74, 40, 0, 7); g.fill(); g.globalAlpha = 1;
        // water behind the sand, with a foam crest
        g.beginPath(); g.moveTo(0, H);
        for (let i = 0; i < N; i += 2) g.lineTo(i * CW, wy[i]);
        g.lineTo(W, wy[N - 1]); g.lineTo(W, H); g.closePath();
        g.fillStyle = C.cyan; g.globalAlpha = 0.6; g.fill();
        g.beginPath();
        for (let i = 0; i < N; i += 2) { if (i) g.lineTo(i * CW, wy[i]); else g.moveTo(0, wy[0]); }
        g.strokeStyle = C.cream; g.globalAlpha = 0.85; g.lineWidth = 2.5; g.stroke(); g.globalAlpha = 1;
        // sand
        g.beginPath(); g.moveTo(0, H);
        for (let i = 0; i < N; i++) { const y = g0[i] - h[i]; g.lineTo(i * CW, y); g.lineTo(i * CW + CW, y); }
        g.lineTo(W, H); g.closePath();
        g.fillStyle = C.amber; g.fill();
        g.fillStyle = C.bg; g.globalAlpha = 0.22; g.fill();
        g.beginPath(); g.moveTo(0, H); g.lineTo(0, g0[0]); g.lineTo(W, g0[N - 1] - 0.27); g.lineTo(W, H); g.closePath();
        g.globalAlpha = 0.28; g.fill();
        g.fillStyle = C.navy;
        for (let i = 0; i < N; i++) if (wet[i] > 0.03) { const y = g0[i] - Math.min(h[i], 2); g.globalAlpha = wet[i] * 0.42; g.fillRect(i * CW, y, CW, H - y); }
        // foam where the water meets the sand
        g.fillStyle = C.cream;
        for (let i = 1; i < N; i++) {
          const a = wy[i - 1] < g0[i - 1] - h[i - 1], b = wy[i] < g0[i] - h[i];
          if (a !== b) {
            const y = Math.max(wy[i], Math.min(g0[i] - h[i], g0[i - 1] - h[i - 1]));
            for (let k = 0; k < 5; k++) {
              g.globalAlpha = 0.55 + 0.3 * Math.sin(time * 5 + k * 2 + i);
              g.beginPath(); g.arc(i * CW + Math.sin(time * 3 + k * 1.9 + i) * 7, y - 1 + Math.cos(time * 4 + k * 2.3) * 2.5, 2 + (k % 3), 0, 7); g.fill();
            }
          }
        }
        // flag on the tallest tower
        let best = 0, bi = -1;
        for (let i = 0; i < N; i++) if (h[i] > best) { best = h[i]; bi = i; }
        if (best > 14) {
          const fx = bi * CW + 1, fy = g0[bi] - h[bi];
          g.globalAlpha = 1; g.strokeStyle = C.cream; g.lineWidth = 1.5; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy - 20); g.stroke();
          const wv = Math.sin(time * 6) * 2.5;
          g.fillStyle = C.coral; g.beginPath(); g.moveTo(fx, fy - 20); g.lineTo(fx + 15, fy - 16 + wv); g.lineTo(fx, fy - 11); g.closePath(); g.fill();
        }
        // loose grains
        g.fillStyle = C.amber;
        for (let k = 0; k < MG; k++) if (gl[k] > 0) {
          gl[k] -= d; gvy[k] += 320 * d; gx[k] += gvx[k] * d; gy[k] += gvy[k] * d;
          g.globalAlpha = Math.min(1, gl[k] * 2); g.fillRect(gx[k], gy[k], 2, 2);
        }
        g.globalAlpha = 0.55; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('tap the beach to stack towers, drag to pour sand', 14, 24);
        g.textAlign = 'right'; g.font = '16px system-ui, sans-serif';
        g.fillText(ph < 0.5 ? 'tide coming in' : 'tide going out', W - 14, H - 12);
        g.globalAlpha = 1;
      };
    },
  });
})();
