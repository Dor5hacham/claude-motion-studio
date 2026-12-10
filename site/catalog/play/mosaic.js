/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground mosaic: hundreds of tiles fly in with a staggered overshoot, snap into a procedural picture, scatter under the pointer and fly home (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const PAL = [C.navy, C.cream, C.coral, C.amber, C.cyan, C.violet, C.green];
  // Each picture maps a point (x from -1.78 to 1.78, y from -1 to 1) and a tile cell to a palette index.
  const PICS = [
    // Sunset over water.
    (x, y) => {
      if (y < 0.12) {
        if (x * x + (y - 0.12) * (y - 0.12) < 0.3) return 3;
        return y < -0.55 ? 0 : y < -0.2 ? 5 : 2;
      }
      const band = Math.floor(y * 14) % 2;
      if (Math.abs(x) < 0.6 - (y - 0.12) * 0.45 && band) return 3;
      return Math.sin(y * 34 + x * 3) > 0.2 ? 4 : 0;
    },
    // Heart inside rings.
    (x, y) => {
      const u = x / 0.72, v = -(y - 0.1) / 0.72, q = u * u + v * v - 1;
      if (q * q * q - u * u * v * v * v <= 0) return (u + 0.42) * (u + 0.42) + (v - 0.5) * (v - 0.5) < 0.035 ? 1 : 2;
      return Math.floor(Math.hypot(x, y) * 5) % 2 ? 5 : 0;
    },
    // Smiling face on stripes.
    (x, y) => {
      const r2 = x * x + y * y;
      if (r2 < 0.66) {
        const ex = Math.abs(x) - 0.3, ey = y + 0.22;
        if (ex * ex + ey * ey < 0.016) return 0;
        if (y > 0.12 && r2 > 0.2 && r2 < 0.32) return 0;
        return 3;
      }
      return Math.floor((x + y + 4) * 3.5) % 2 ? 4 : 6;
    },
    // Ringed planet with stars.
    (x, y, c, r) => {
      const xr = x * 0.95 + y * 0.31, yr = y * 0.95 - x * 0.31, e = (xr / 1.35) * (xr / 1.35) + (yr / 0.26) * (yr / 0.26), p2 = x * x + y * y;
      if (e > 0.55 && e < 1 && (yr > 0 || p2 > 0.36)) return 3;
      if (p2 < 0.36) return Math.sin(yr * 16) > 0.35 ? 2 : 5;
      return ((Math.imul(c, 73856093) ^ Math.imul(r, 19349663)) >>> 0) % 19 === 0 ? 1 : 0;
    },
  ];

  EX.add({
    cat: 'play', id: 'w4mosaic-fly-in', title: 'Mosaic that flies together', aka: 'tile assemble, staggered ease-out-back, scatter and return, pixel tile reveal, springy tile wall', tool: 'Canvas 2D + ease-out-back tweens + springs', runs: 'CPU',
    notice: 'Hundreds of small tiles fly in from all sides, overshoot a little and snap into a picture, then the picture changes with a wave of card flips or a new flight. Each tile has its own delay and an ease-out-back tween, and after it lands a spring holds it at its home cell. Drag across the mosaic to scatter the tiles near the pointer and watch them fly home, or click for a burst.',
    use: 'logo and hero reveals, loading screens, image transitions, playful backgrounds',
    params: [
      { key: 'tile', label: 'Tile size', min: 8, max: 24, step: 1, value: 14 },
      { key: 'fly', label: 'Fly time', min: 0.3, max: 2, step: 0.05, value: 0.9 },
      { key: 'stagger', label: 'Stagger', min: 0, max: 3, step: 0.05, value: 1.4 },
      { key: 'reach', label: 'Scatter reach', min: 30, max: 150, step: 5, value: 75 },
    ],
    prompt: 'A mosaic that assembles itself: square tiles {tile} px wide fly in from outside the frame, each with its own delay spread over {stagger} s and a {fly} s ease-out-back flight with a small spin, then snap into a flat picture of a sunset over water. A pointer sweeps across and scatters the tiles within {reach} px, and springs pull them home. Flat tiles in navy, coral, amber, cyan, violet and cream on a near-black background.',
    controls: [
      { label: 'Next picture', fn: L => { if (L.next) L.next(); } },
      { label: 'Fly in again', fn: L => { if (L.rebuild) L.rebuild(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 3700;
      const hx = new Float32Array(MAX), hy = new Float32Array(MAX), sx = new Float32Array(MAX), sy = new Float32Array(MAX);
      const ox = new Float32Array(MAX), oy = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX);
      const tw = new Float32Array(MAX), rot = new Float32Array(MAX), fp = new Float32Array(MAX), shade = new Float32Array(MAX);
      const col = new Uint8Array(MAX), nxt = new Uint8Array(MAX), flip = new Uint8Array(MAX);
      const rnd = EX.rng(11);
      let n = 0, cols = 0, rows = 0, ts = 0, x0 = 0, y0 = 0, pic = 0, hold = 0, cycle = 0, pFly = L.p.fly, pStag = L.p.stagger;
      let mx = W / 2, my = H / 2, pmx = mx, pmy = my, inside = false, gx = mx, gy = my;
      const colorAt = (c, r, k) => PICS[k](((c + 0.5) / cols - 0.5) * 2 * W / H, ((r + 0.5) / rows - 0.5) * 2, c, r);
      const launch = () => {
        for (let i = 0; i < n; i++) {
          const a = rnd() * 6.2832, rad = 420 + rnd() * 140;
          sx[i] = W / 2 + Math.cos(a) * rad; sy[i] = H / 2 + Math.sin(a) * rad * 0.75;
          tw[i] = -L.p.stagger * (0.75 * Math.hypot(hx[i] - mx, hy[i] - my) / 734 + 0.25 * rnd());
          rot[i] = (rnd() - 0.5) * 9; ox[i] = 0; oy[i] = 0; vx[i] = 0; vy[i] = 0;
          if (flip[i]) { col[i] = nxt[i]; flip[i] = 0; }
        }
        hold = 0;
      };
      const build = () => {
        ts = L.p.tile | 0; cols = Math.floor(W / ts); rows = Math.floor(H / ts); n = cols * rows;
        x0 = (W - cols * ts) / 2; y0 = (H - rows * ts) / 2;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          hx[i] = x0 + (c + 0.5) * ts; hy[i] = y0 + (r + 0.5) * ts; shade[i] = 0.7 + rnd() * 0.3; col[i] = colorAt(c, r, pic); flip[i] = 0;
        }
        launch();
      };
      const next = full => {
        pic = (pic + 1) % PICS.length;
        for (let i = 0; i < n; i++) {
          const k = colorAt(i % cols, (i / cols) | 0, pic);
          if (full) { col[i] = k; flip[i] = 0; } else { nxt[i] = k; flip[i] = 1; fp[i] = -(Math.hypot(hx[i] - mx, hy[i] - my) / 650 + rnd() * 0.08); }
        }
        if (full) launch();
        hold = 0;
      };
      L.next = () => next(false);
      L.rebuild = launch;
      // Pushes the landed tiles near (x, y): out from the point by "out" and along (dx, dy).
      const push = (x, y, dx, dy, R, out) => {
        const c0 = Math.max(0, Math.floor((x - R - x0) / ts)), c1 = Math.min(cols - 1, Math.floor((x + R - x0) / ts));
        const r0 = Math.max(0, Math.floor((y - R - y0) / ts)), r1 = Math.min(rows - 1, Math.floor((y + R - y0) / ts));
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
          const i = r * cols + c;
          if (tw[i] < L.p.fly) continue;
          const ex = hx[i] + ox[i] - x, ey = hy[i] + oy[i] - y, dd = Math.hypot(ex, ey);
          if (dd >= R) continue;
          const f = 1 - dd / R, inv = 1 / (dd + 4);
          vx[i] += (ex * inv * out + dx) * f; vy[i] += (ey * inv * out + dy) * f;
        }
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y; pmx = x; pmy = y; inside = true;
        push(x, y, 0, 0, L.p.reach * 1.5, 520);
      });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); if (!inside) { pmx = x; pmy = y; } mx = x; my = y; inside = true; });
      stage.addEventListener('pointerleave', () => { inside = false; });
      stage.addEventListener('pointercancel', () => { inside = false; });
      const quad = (x, y, a, h) => {
        const cs = Math.cos(a) * h, sn = Math.sin(a) * h;
        g.beginPath(); g.moveTo(x - cs + sn, y - sn - cs); g.lineTo(x + cs + sn, y + sn - cs); g.lineTo(x + cs - sn, y + sn + cs); g.lineTo(x - cs - sn, y - sn + cs); g.fill();
      };
      build();
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if ((L.p.tile | 0) !== ts) build();
        else if (L.p.fly !== pFly || L.p.stagger !== pStag) launch();
        pFly = L.p.fly; pStag = L.p.stagger;
        const fly = L.p.fly, R = L.p.reach;
        // The pointer scatters tiles; with no pointer on the stage a slow ghost pointer does it.
        let px = mx, py = my;
        const nx = W / 2 + 235 * Math.sin(t * 0.55), ny = H / 2 + 115 * Math.sin(t * 0.83 + 1);
        if (inside) {
          const ddx = mx - pmx, ddy = my - pmy;
          if (Math.abs(ddx) + Math.abs(ddy) > 0.3) push(mx, my, ddx * 9, ddy * 9, R, 2600 * d);
          pmx = mx; pmy = my;
        } else {
          push(nx, ny, (nx - gx) * 4, (ny - gy) * 4, R, 1500 * d);
          px = nx; py = ny;
        }
        gx = nx; gy = ny;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const s = ts - (ts > 11 ? 2 : 1), h = s / 2;
        let busy = false;
        for (let i = 0; i < n; i++) {
          if (tw[i] < fly) {
            tw[i] += d; busy = true;
            const q = tw[i] / fly;
            if (q < 0) continue;
            const e = EX.ease.back(Math.min(q, 1));
            g.globalAlpha = shade[i]; g.fillStyle = PAL[col[i]];
            quad(sx[i] + (hx[i] - sx[i]) * e, sy[i] + (hy[i] - sy[i]) * e, rot[i] * (1 - e), h * (0.45 + 0.55 * Math.min(q, 1)));
            continue;
          }
          vx[i] += (-70 * ox[i] - 6 * vx[i]) * d; vy[i] += (-70 * oy[i] - 6 * vy[i]) * d;
          ox[i] += vx[i] * d; oy[i] += vy[i] * d;
          let wk = 1;
          if (flip[i]) {
            busy = true; fp[i] += d;
            const p = fp[i] / 0.45;
            if (p >= 1) { col[i] = nxt[i]; flip[i] = 0; } else if (p > 0) { if (p >= 0.5) col[i] = nxt[i]; wk = Math.abs(Math.cos(p * Math.PI)); }
          }
          g.globalAlpha = shade[i]; g.fillStyle = PAL[col[i]];
          const off = Math.abs(ox[i]) + Math.abs(oy[i]);
          if (off > 0.6) quad(hx[i] + ox[i], hy[i] + oy[i], (ox[i] - oy[i]) * 0.03, h);
          else {
            const w = Math.sin(hx[i] * 0.022 + hy[i] * 0.03 - t * 2.4), k = w > 0.86 ? 1 - (w - 0.86) * 3.2 : 1;
            g.fillRect(hx[i] - h * k * wk, hy[i] - h * k, s * k * wk, s * k);
          }
        }
        g.globalAlpha = 1;
        if (busy) hold = 0; else hold += d;
        if (hold > 4.5) { cycle++; next(cycle % 3 === 0); }
        g.strokeStyle = C.cream; g.lineWidth = 1.5; g.globalAlpha = inside ? 0.5 : 0.28;
        g.beginPath(); g.arc(px, py, R, 0, 6.2832); g.stroke();
        g.globalAlpha = 0.7; g.fillStyle = C.bg; g.fillRect(8, H - 38, 232, 30);
        g.globalAlpha = 0.6; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('drag to scatter the tiles', 16, H - 17);
        g.globalAlpha = 1;
      };
    },
  });
})();
