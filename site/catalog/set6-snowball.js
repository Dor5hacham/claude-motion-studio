/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground snow toy: a snowball that rolls down a hill you draw, grows as it clears the snow and bursts at the bottom (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4snowball-hill', title: 'Snowball hill you draw', aka: 'rolling snowball, growing snowball, draw the slope, snow pickup trail, downhill roll and burst', tool: 'Canvas 2D + circle on heightfield physics', runs: 'CPU',
    notice: 'A small snowball rolls down a snowy hill, grows as it picks up the snow under it, leaves a cleared track, hops over the bumps and bursts into a snow cloud at the bottom. The hill is a row of height columns: the ball collides with them, takes the snow depth of each column it touches and adds it to its own area. Drag on the stage to draw the hill: make ramps, bumps or a pit that traps the ball.',
    use: 'game feel prototypes, winter landing pages, physics explainers',
    params: [
      { key: 'slope', label: 'Slope', min: 5, max: 25, step: 1, value: 14 },
      { key: 'stick', label: 'Stickiness', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'snow', label: 'Snowfall', min: 0, max: 1, step: 0.05, value: 0.5 },
    ],
    prompt: 'A snowball rolling down a snowy hill with a {slope} degree slope, side view. The ball grows as it picks up snow with stickiness {stick}, leaves a dark cleared track behind it, hops over bumps and bursts into a cloud of snow at the bottom, then a new small ball starts at the top. Snowfall {snow} slowly covers the track again. Flat vector style in cream, cyan and navy on a near-black background.',
    controls: [
      { label: 'Smooth hill', fn: L => { if (L.smooth) L.smooth(); } },
      { label: 'New snowball', fn: L => { if (L.fresh) L.fresh(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const N = 129, DX = W / (N - 1), SMAX = 9, GR = 620, MP = 320, MF = 90;
      const off = new Float32Array(N), gy = new Float32Array(N), sn = new Float32Array(N);
      const px = new Float32Array(MP), py = new Float32Array(MP), pvx = new Float32Array(MP), pvy = new Float32Array(MP), pl = new Float32Array(MP), ps = new Float32Array(MP);
      const fx = new Float32Array(MF), fy = new Float32Array(MF), fs = new Float32Array(MF);
      const rnd = EX.rng(41);
      let pn = 0, bx = 0, by = 0, vx = 0, vy = 0, area = 0, r = 7, ang = 0, w = 0, sq = 0, live = false, wait = 0.2, stuck = 0, time = 0, best = 0;
      let down = false, lx = 0, ly = 0, touched = 0;
      for (let i = 0; i < N; i++) sn[i] = SMAX;
      for (let i = 0; i < MF; i++) { fx[i] = rnd() * W; fy[i] = rnd() * H; fs[i] = 0.6 + rnd() * 0.8; }
      // the built-in bumps scale with the slope, so the untouched hill never has a pit that traps the ball
      const ground = () => { const k = Math.tan(L.p.slope * Math.PI / 180); for (let i = 0; i < N; i++) gy[i] = Math.max(34, Math.min(350, 196 + (i * DX - 320) * k + (14 * Math.sin(i * 0.19) + 3.2 * Math.sin(i * 0.47 + 1)) * k + off[i])); };
      const gAt = x => { const u = Math.max(0, Math.min(N - 1.001, x / DX)), i = u | 0, f = u - i; return gy[i] + (gy[i + 1] - gy[i]) * f; };
      const puff = (x, y, n, sp, up) => {
        for (let k = 0; k < n; k++) {
          const i = pn; pn = (pn + 1) % MP;
          const a = rnd() * Math.PI * 2, s = sp * (0.2 + rnd());
          px[i] = x; py[i] = y; pvx[i] = Math.cos(a) * s; pvy[i] = Math.sin(a) * s - up; pl[i] = 0.6 + rnd() * 0.9; ps[i] = 1.5 + rnd() * 3;
        }
      };
      const burst = () => { if (!live) return; live = false; wait = 0.8; best = Math.max(best, r); puff(bx, by, Math.min(220, 50 + r * 4 | 0), 60 + r * 5, 90); };
      const fresh = () => { ground(); r = 7; area = Math.PI * r * r; bx = 16; by = gAt(16) - r - 24; vx = 50; vy = 0; w = 6; sq = 0; stuck = 0; live = true; };
      L.fresh = () => { burst(); wait = 0.25; };
      L.smooth = () => { for (let i = 0; i < N; i++) off[i] = 0; };
      const brush = (x, y) => {
        const c = x / DX;
        for (let i = Math.max(0, Math.ceil(c - 7)); i <= Math.min(N - 1, c + 7); i++) {
          const f = 0.5 + 0.5 * Math.cos((i - c) / 7 * Math.PI);
          off[i] += (Math.max(40, Math.min(346, y)) - gy[i]) * f * 0.6;
        }
      };
      const draw = (x, y) => {
        const n = Math.max(1, Math.ceil(Math.hypot(x - lx, y - ly) / 6));
        for (let s = 1; s <= n; s++) brush(lx + (x - lx) * s / n, ly + (y - ly) * s / n);
        lx = x; ly = y; touched = time;
      };
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); down = true; lx = x; ly = y; stage.setPointerCapture(e.pointerId); draw(x, y); });
      stage.addEventListener('pointermove', e => { if (!down) return; const [x, y] = at(stage, e); draw(x, y); });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      const step = h => {
        vy += GR * h; bx += vx * h; by += vy * h;
        let hit = false;
        for (let it = 0; it < 2; it++) {
          let bd = 0, nx = 0, ny = -1;
          const i0 = Math.max(0, Math.floor((bx - r) / DX)), i1 = Math.min(N - 2, Math.floor((bx + r) / DX));
          const under = by - gAt(bx);
          if (under > 0) bd = r + under;
          else for (let i = i0; i <= i1; i++) {
            const ax = i * DX, ey = gy[i + 1] - gy[i], u = Math.max(0, Math.min(1, ((bx - ax) * DX + (by - gy[i]) * ey) / (DX * DX + ey * ey)));
            const dx = bx - ax - DX * u, dy = by - gy[i] - ey * u, dd = Math.hypot(dx, dy) || 0.001;
            if (r - dd > bd) { bd = r - dd; nx = dx / dd; ny = dy / dd; }
          }
          if (bd <= 0) break;
          hit = true; bx += nx * bd; by += ny * bd;
          const vn = vx * nx + vy * ny;
          if (vn < 0) { if (vn < -150) sq = Math.max(sq, Math.min(0.32, -vn / 900)); vx -= 1.12 * vn * nx; vy -= 1.12 * vn * ny; }
        }
        if (bx < r) { bx = r; vx = Math.abs(vx) * 0.3; }
        if (hit) {
          const st = L.p.stick; let got = 0;
          const i0 = Math.max(0, Math.ceil((bx - r * 0.85) / DX)), i1 = Math.min(N - 1, Math.floor((bx + r * 0.85) / DX));
          for (let i = i0; i <= i1; i++) { got += sn[i]; sn[i] = 0; }
          if (got > 0) { area += got * DX * st * 1.15; r = Math.min(46, Math.sqrt(area / Math.PI)); if (rnd() < 0.5) puff(bx - Math.sign(vx) * r * 0.6, by + r * 0.8, 1, 40, 60); }
          vx *= 1 - 0.25 * h; w = vx / r;
        }
        ang += w * h;
        const sp = Math.hypot(vx, vy);
        if (sp > 560) { vx *= 560 / sp; vy *= 560 / sp; }
        stuck = sp < 14 ? stuck + h : 0;
        if (bx + r > W - 6 || by > H + 60 || stuck > 2.2) burst();
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        ground();
        if (live) { step(d * 0.5); if (live) step(d * 0.5); } else { wait -= d; if (wait <= 0) fresh(); }
        sq *= Math.exp(-9 * d);
        const fall = L.p.snow;
        for (let i = 0; i < N; i++) sn[i] = Math.min(SMAX, sn[i] + fall * 2.2 * d);

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // falling flakes
        const nf = Math.round(MF * fall);
        g.fillStyle = C.cream;
        for (let i = 0; i < nf; i++) {
          fy[i] += (34 + 30 * fs[i]) * d; fx[i] += Math.sin(time * 1.3 + i) * 12 * d + 8 * d;
          if (fx[i] > W) fx[i] -= W;
          if (fy[i] > gAt(fx[i]) - 4) { fy[i] = -4; fx[i] = rnd() * W; }
          g.globalAlpha = 0.25 + 0.3 * fs[i]; g.fillRect(fx[i], fy[i], 1.6 * fs[i], 1.6 * fs[i]);
        }
        g.globalAlpha = 1;
        // snow layer, then the ground on top so a cleared column shows the dark hill
        g.fillStyle = C.cream; g.beginPath(); g.moveTo(0, H);
        for (let i = 0; i < N; i++) g.lineTo(i * DX, gy[i] - sn[i]);
        g.lineTo(W, H); g.closePath(); g.fill();
        g.fillStyle = C.navy; g.beginPath(); g.moveTo(0, H);
        for (let i = 0; i < N; i++) g.lineTo(i * DX, gy[i]);
        g.lineTo(W, H); g.closePath(); g.fill();
        g.strokeStyle = C.cyan; g.globalAlpha = 0.35; g.lineWidth = 1.5; g.beginPath();
        for (let i = 0; i < N; i++) { if (i) g.lineTo(i * DX, gy[i]); else g.moveTo(0, gy[0]); }
        g.stroke(); g.globalAlpha = 1;
        // finish flag at the bottom
        const fgy = gAt(W - 10);
        g.strokeStyle = C.amber; g.lineWidth = 2; g.beginPath(); g.moveTo(W - 10, fgy); g.lineTo(W - 10, fgy - 34); g.stroke();
        g.fillStyle = C.coral; g.beginPath(); g.moveTo(W - 10, fgy - 34); g.lineTo(W - 28 + Math.sin(time * 5) * 2, fgy - 28); g.lineTo(W - 10, fgy - 22); g.closePath(); g.fill();
        // ball
        if (live) {
          g.save(); g.translate(bx, by); g.scale(1 + sq, 1 - sq); g.rotate(ang);
          g.fillStyle = C.cream; g.beginPath();
          for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI * 2, rr = r * (1 + 0.05 * Math.sin(a * 5) + 0.035 * Math.sin(a * 3 + 1)); if (k) g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else g.moveTo(rr, 0); }
          g.closePath(); g.fill();
          g.fillStyle = C.cyan; g.globalAlpha = 0.45;
          for (let k = 0; k < 5; k++) { const a = k * 2.4 + 0.5, q = r * (0.3 + 0.1 * (k % 3) + 0.2); g.beginPath(); g.arc(Math.cos(a) * q, Math.sin(a) * q, Math.max(1.2, r * 0.13), 0, Math.PI * 2); g.fill(); }
          g.globalAlpha = 1; g.restore();
        }
        // snow puffs
        g.fillStyle = C.cream;
        for (let i = 0; i < MP; i++) {
          if (pl[i] <= 0) continue;
          pl[i] -= d; pvy[i] += 260 * d; pvx[i] *= 1 - 1.5 * d; px[i] += pvx[i] * d; py[i] += pvy[i] * d;
          if (py[i] > gAt(px[i]) + 3) { pl[i] = 0; continue; }
          g.globalAlpha = Math.max(0, Math.min(1, pl[i] * 1.6));
          g.beginPath(); g.arc(px[i], py[i], ps[i], 0, Math.PI * 2); g.fill();
        }
        g.globalAlpha = 0.6; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
        g.fillText(time - touched < 3 && touched > 0 ? 'ramps, bumps, pits: all yours' : 'drag to draw the hill', W - 14, 28);
        g.globalAlpha = 0.5; g.font = '15px system-ui, sans-serif';
        g.fillText('size ' + (live ? r * 2 | 0 : 0) + '   best ' + (best * 2 | 0), W - 14, 50);
        g.globalAlpha = 1;
      };
    },
  });
})();
