/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// String toy for the Playground: two glow poi that you whirl into light trails (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;


  EX.add({
    cat: 'play', id: 'w4yoyo-glow-poi', title: 'Glow poi on two strings', aka: 'poi spinning, flow arts, weights whirled on tethers, light trails, flower patterns',
    tool: 'Canvas 2D + Verlet tether', runs: 'CPU',
    notice: 'Two glowing weights whirl on strings around a pair of hands and leave light trails that draw loops and flowers. Each weight is a Verlet point held by a string that can pull but not push, so it goes slack and drops when the hands slow down. Move the pointer in circles to whirl both poi yourself, and click to kick them faster.',
    use: 'flow art visuals, logo reveals, playful hero sections',
    params: [
      { key: 'len', label: 'String length', min: 50, max: 140, step: 2, value: 96, unit: ' px' },
      { key: 'trail', label: 'Trail length', min: 8, max: 90, step: 1, value: 54 },
      { key: 'grav', label: 'Gravity', min: 0, max: 1600, step: 20, value: 700 },
    ],
    prompt: 'Two glowing poi weights whirled on strings of length {len} around two hands, light trails {trail} samples long that draw loops and flower shapes, gravity {grav}, the strings go slack when the hands slow down, flat vector style in coral and cyan on a near-black background.',
    controls: [{ label: 'Kick the spin', fn: L => { if (L.kick) L.kick(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const TM = 90, COL = [C.coral, C.cyan];
      const x = [220, 420], y = [180 + L.p.len, 180 + L.p.len], ox = [220, 420], oy = [180 + L.p.len, 180 + L.p.len], hx = [220, 420], hy = [180, 180];
      const tr = [new Float32Array(TM * 2), new Float32Array(TM * 2)];
      let ti = 0, filled = 0, acc = 0, mx = 320, my = 180, idle = 9, time = 0, ph = 0, sd = 1 / 120;
      const kick = () => {
        for (let k = 0; k < 2; k++) {
          const dx = x[k] - hx[k], dy = y[k] - hy[k], dl = Math.hypot(dx, dy) || 1, s = (k ? -1100 : 1100) * sd;
          ox[k] = x[k] + dy / dl * s; oy[k] = y[k] - dx / dl * s;
        }
      };
      L.kick = kick;
      const move = e => {
        const r = stage.getBoundingClientRect();
        mx = (e.clientX - r.left) * W / r.width; my = (e.clientY - r.top) * H / r.height; idle = 0;
      };
      stage.addEventListener('pointermove', move);
      stage.addEventListener('pointerdown', e => { move(e); kick(); });
      const step = d => {
        const auto = idle > 2.5;
        sd = d;
        if (auto) ph += d * (6.2 + 1.2 * Math.sin(time * 0.31));
        for (let k = 0; k < 2; k++) {
          const s = k ? -1 : 1;
          const gx = auto ? 320 - s * (104 + 30 * Math.sin(time * 0.23)) + Math.cos(ph * s) * 24 : mx - s * 46;
          const gy = auto ? 176 + Math.sin(ph * s + k * 1.3) * 24 : my;
          const f = Math.min(1, d * (auto ? 40 : 22));
          hx[k] += (gx - hx[k]) * f; hy[k] += (gy - hy[k]) * f;
          const vx = (x[k] - ox[k]) * (1 - 0.35 * d), vy = (y[k] - oy[k]) * (1 - 0.35 * d);
          ox[k] = x[k]; oy[k] = y[k];
          x[k] += vx; y[k] += vy + L.p.grav * d * d;
          const dx = x[k] - hx[k], dy = y[k] - hy[k], dl = Math.hypot(dx, dy), len = L.p.len;
          // The auto player keeps the whirl going with a push along the circle when the weight is slow.
          if (auto && dl > 1) {
            const ux = -dy / dl * s, uy = dx / dl * s;
            if ((vx * ux + vy * uy) / d < len * 5.5) { x[k] += ux * 2400 * d * d; y[k] += uy * 2400 * d * d; }
          }
          if (dl > len) { x[k] = hx[k] + dx / dl * len; y[k] = hy[k] + dy / dl * len; }
        }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; idle += d;
        step(d * 0.5); step(d * 0.5);
        acc += d;
        if (acc >= 1 / 61) {
          acc = 0;
          for (let k = 0; k < 2; k++) { tr[k][ti * 2] = x[k]; tr[k][ti * 2 + 1] = y[k]; }
          ti = (ti + 1) % TM; if (filled < TM) filled++;
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('circle the pointer to whirl the poi', 14, H - 14);
        const n = Math.min(filled, L.p.trail | 0);
        g.lineCap = 'round';
        for (let k = 0; k < 2; k++) {
          g.strokeStyle = COL[k];
          for (let i = 1; i < n; i++) {
            const a = (ti - n + i - 1 + TM * 2) % TM, b = (a + 1) % TM, u = i / n;
            g.globalAlpha = u * u * 0.85; g.lineWidth = 1 + 7 * u;
            g.beginPath(); g.moveTo(tr[k][a * 2], tr[k][a * 2 + 1]); g.lineTo(tr[k][b * 2], tr[k][b * 2 + 1]); g.stroke();
          }
          if (n > 1) { const e = (ti - 1 + TM) % TM; g.globalAlpha = 0.85; g.lineWidth = 8; g.beginPath(); g.moveTo(tr[k][e * 2], tr[k][e * 2 + 1]); g.lineTo(x[k], y[k]); g.stroke(); }
        }
        for (let k = 0; k < 2; k++) {
          g.globalAlpha = 0.55; g.strokeStyle = C.cream; g.lineWidth = 1.4;
          const dl = Math.hypot(x[k] - hx[k], y[k] - hy[k]), sag = Math.max(0, L.p.len - dl) * 0.5;
          g.beginPath(); g.moveTo(hx[k], hy[k]); g.quadraticCurveTo((hx[k] + x[k]) / 2, (hy[k] + y[k]) / 2 + sag, x[k], y[k]); g.stroke();
          g.globalAlpha = 1; g.fillStyle = C.cream; g.beginPath(); g.arc(hx[k], hy[k], 5, 0, 6.283); g.fill();
          g.globalAlpha = 0.25; g.fillStyle = COL[k]; g.beginPath(); g.arc(x[k], y[k], 17, 0, 6.283); g.fill();
          g.globalAlpha = 1; g.beginPath(); g.arc(x[k], y[k], 9, 0, 6.283); g.fill();
          g.fillStyle = C.cream; g.beginPath(); g.arc(x[k], y[k], 4, 0, 6.283); g.fill();
        }
      };
    },
  });
})();
