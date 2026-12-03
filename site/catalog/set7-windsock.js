/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground airfield toy: a striped windsock and two flags that fill, droop and swing with a wind you set by dragging (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4sock-airfield', title: 'Airfield windsock you steer', aka: 'windsock, wind cone, wind sleeve, airfield flags, pennant in gusts, cloth strip in wind', tool: 'Canvas 2D + position based cloth strips', runs: 'CPU',
    notice: 'A striped windsock and two flags hang from poles on an airfield. Each cloth is a strip of linked points: the wind pushes on every link at right angles, gravity pulls it down, so the sock droops in a light breeze, fills and flutters in a gust, and swings round its pole when the wind turns. Drag anywhere on the stage: the direction from the pole top sets where the wind blows and the distance sets how hard.',
    use: 'weather widgets, game ambience, cloth and wind explainers, playful hero sections',
    params: [
      { key: 'wind', label: 'Wind speed', min: 0, max: 40, step: 1, value: 18, unit: ' kt' },
      { key: 'gust', label: 'Gustiness', min: 0, max: 1, step: 0.05, value: 0.5 },
      { key: 'len', label: 'Sock length', min: 90, max: 230, step: 5, value: 170, unit: ' px' },
      { key: 'weight', label: 'Cloth weight', min: 0.4, max: 2.5, step: 0.1, value: 1 },
    ],
    prompt: 'An airfield windsock with coral and cream stripes on a tall pole, {len} long, cloth weight {weight}, in a {wind} wind with gustiness {gust}. The sock fills and flutters in each gust, droops when the wind drops and swings round the pole when the wind turns. Two small flags and bending grass show the same wind, thin streaks of air fly past, flat vector style in cream, coral, amber and cyan on a near-black background.',
    controls: [
      { label: 'Reverse the wind', fn: L => { if (L.flip) L.flip(); } },
      { label: 'Dead calm, then a gust', fn: L => { if (L.lull) L.lull(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(41);
      const GY = 330, PX = 320, PY = 92, KT = 9, GR = 420;
      // cloth strips: 0 is the sock, 1 and 2 are flags
      const mk = (n, ax, ay, len, w0, w1, bands, ca, cb, ph) => ({
        n, ax, ay, len, w0, w1, bands, ca, cb, ph,
        x: new Float32Array(n), y: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n),
        qx: new Float32Array(n), qy: new Float32Array(n), fill: 0.5,
      });
      const strips = [
        mk(18, PX, PY, 170, 34, 13, 5, C.coral, C.cream, 0),
        mk(9, 78, 214, 62, 26, 2, 1, C.amber, C.amber, 1.7),
        mk(9, 566, 196, 66, 24, 24, 3, C.cyan, C.violet, 3.1),
      ];
      for (const s of strips) for (let i = 0; i < s.n; i++) { s.x[i] = s.ax + i * s.len / (s.n - 1) * 0.6; s.y[i] = s.ay + i * s.len / (s.n - 1) * 0.8; }
      // wind state: target direction and pull, eased wind vector
      let dx = 1, dy = -0.05, pull = 1, wx = 0, wy = 0, touched = false, down = false, mx = PX + 150, my = PY, lull = 0, autoFlip = 0;
      const NS = 90;
      const sx = new Float32Array(NS), sy = new Float32Array(NS), sk = new Float32Array(NS);
      for (let i = 0; i < NS; i++) { sx[i] = rnd() * W; sy[i] = rnd() * (GY - 16) + 6; sk[i] = 0.6 + rnd() * 0.8; }
      const NG = 46;
      const gx = new Float32Array(NG), gh = new Float32Array(NG);
      for (let i = 0; i < NG; i++) { gx[i] = (i + rnd()) * W / NG; gh[i] = 7 + rnd() * 9; }
      const aim = (x, y) => {
        const ex = x - PX, ey = y - PY, d = Math.hypot(ex, ey);
        if (d < 4) return;
        dx = ex / d; dy = ey / d; pull = Math.min(1.6, Math.max(0.12, d / 150));
      };
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); down = true; touched = true; mx = x; my = y; aim(x, y); stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { if (!down) return; const [x, y] = at(stage, e); mx = x; my = y; aim(x, y); });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      L.flip = () => { dx = -dx; touched = true; };
      L.lull = () => { lull = 2.6; };
      // gust factor at a place and time, about 1 on average
      const gustAt = (x, t) => 1 + L.p.gust * (1.7 * (EX.noise(x * 0.004 - t * 0.55, t * 0.23, 5.5) - 0.5) + 0.9 * (EX.noise(t * 1.9, x * 0.01, 9.5) - 0.5));
      const step = (s, h, t, wt) => {
        const n = s.n, seg = s.len / (n - 1), wsp = Math.hypot(wx, wy);
        s.x[0] = s.ax; s.y[0] = s.ay; s.vx[0] = 0; s.vy[0] = 0;
        const om = 5 + wsp * 0.03;
        let axial = 0;
        for (let i = 1; i < n; i++) {
          const j = i < n - 1 ? i + 1 : i;
          let tx = s.x[j] - s.x[i - 1], ty = s.y[j] - s.y[i - 1];
          const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
          const nx = -ty, ny = tx, u = i / (n - 1);
          const gf = gustAt(s.x[i], t), lx = wx * gf, ly = wy * gf;
          const rx = lx - s.vx[i], ry = ly - s.vy[i];
          const rn = rx * nx + ry * ny, rt = rx * tx + ry * ty;
          axial += lx * tx + ly * ty;
          // travelling flutter wave, stronger toward the free end and in gusty air
          const fl = wsp * 4.2 * (0.35 + L.p.gust) * u * Math.sin(i * 0.85 - t * om + s.ph) + wsp * 2.4 * L.p.gust * (EX.noise(i * 0.4 - t * 3.1, s.ph, t * 0.7) - 0.5);
          const an = (6 * rn + fl) / wt, atg = 1.3 * rt / wt;
          s.vx[i] += (an * nx + atg * tx) * h; s.vy[i] += (an * ny + atg * ty + GR) * h;
          s.qx[i] = s.x[i]; s.qy[i] = s.y[i];
          s.x[i] += s.vx[i] * h; s.y[i] += s.vy[i] * h;
        }
        for (let k = 0; k < 5; k++) for (let i = 1; i < n; i++) {
          const ex = s.x[i] - s.x[i - 1], ey = s.y[i] - s.y[i - 1], d = Math.hypot(ex, ey) || 1e-4, f = (d - seg) / d;
          if (i === 1 || k === 4) { s.x[i] -= ex * f; s.y[i] -= ey * f; }
          else { s.x[i] -= ex * f * 0.5; s.y[i] -= ey * f * 0.5; s.x[i - 1] += ex * f * 0.5; s.y[i - 1] += ey * f * 0.5; }
          // cloth does not fold flat on itself: keep every second point apart
          if (i > 1 && k < 4) {
            const bx = s.x[i] - s.x[i - 2], by = s.y[i] - s.y[i - 2], bd = Math.hypot(bx, by) || 1e-4;
            if (bd < seg * 1.6) { const bf = (bd - seg * 1.6) / bd * (i === 2 ? 1 : 0.5); s.x[i] -= bx * bf; s.y[i] -= by * bf; if (i > 2) { s.x[i - 2] += bx * bf; s.y[i - 2] += by * bf; } }
          }
        }
        for (let i = 1; i < n; i++) {
          if (s.y[i] > GY - 2) s.y[i] = GY - 2;
          s.vx[i] = (s.x[i] - s.qx[i]) / h * 0.998; s.vy[i] = (s.y[i] - s.qy[i]) / h * 0.998;
        }
        // the sock fills when air flows along it
        const want = EX.clamp01(axial / (n - 1) / 85);
        s.fill += (want - s.fill) * Math.min(1, h * 5);
      };
      const edge = new Float32Array(18 * 4);
      const drawStrip = (s, isSock) => {
        const n = s.n;
        for (let i = 0; i < n; i++) {
          const a = i > 0 ? i - 1 : 0, b = i < n - 1 ? i + 1 : i;
          let tx = s.x[b] - s.x[a], ty = s.y[b] - s.y[a];
          const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
          const u = i / (n - 1);
          let w = (s.w0 + (s.w1 - s.w0) * u) * 0.5;
          if (isSock && i > 0) w *= 0.3 + 0.7 * s.fill;
          edge[i * 4] = s.x[i] - ty * w; edge[i * 4 + 1] = s.y[i] + tx * w; edge[i * 4 + 2] = s.x[i] + ty * w; edge[i * 4 + 3] = s.y[i] - tx * w;
        }
        g.lineJoin = 'round'; g.lineWidth = 1;
        for (let i = 0; i < n - 1; i++) {
          const band = Math.min(s.bands - 1, Math.floor(i / (n - 1) * s.bands));
          g.fillStyle = g.strokeStyle = band % 2 ? s.cb : s.ca;
          g.beginPath(); g.moveTo(edge[i * 4], edge[i * 4 + 1]); g.lineTo(edge[i * 4 + 4], edge[i * 4 + 5]); g.lineTo(edge[i * 4 + 6], edge[i * 4 + 7]); g.lineTo(edge[i * 4 + 2], edge[i * 4 + 3]);
          g.closePath(); g.fill(); g.stroke();
        }
        // soft shade along one edge so the cloth reads as a tube or a fold
        g.strokeStyle = C.bg; g.globalAlpha = 0.28; g.lineWidth = isSock ? 5 : 2;
        g.beginPath();
        for (let i = 0; i < n; i++) { const x = edge[i * 4] * 0.8 + edge[i * 4 + 2] * 0.2, y = edge[i * 4 + 1] * 0.8 + edge[i * 4 + 3] * 0.2; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
        g.stroke(); g.globalAlpha = 1;
        if (isSock) {
          // hoop at the mouth and the open tail
          g.strokeStyle = C.cream; g.lineWidth = 3;
          g.beginPath(); g.moveTo(edge[0], edge[1]); g.lineTo(edge[2], edge[3]); g.stroke();
          const e = (n - 1) * 4;
          g.strokeStyle = C.bg; g.globalAlpha = 0.6; g.lineWidth = 3;
          g.beginPath(); g.moveTo(edge[e], edge[e + 1]); g.lineTo(edge[e + 2], edge[e + 3]); g.stroke(); g.globalAlpha = 1;
        }
      };
      const pole = (x, y0, wd) => {
        g.strokeStyle = C.cream; g.globalAlpha = 0.75; g.lineWidth = wd; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, GY); g.lineTo(x, y0); g.stroke(); g.globalAlpha = 1;
        g.fillStyle = C.cream; g.beginPath(); g.arc(x, y0, wd * 0.9, 0, 7); g.fill();
      };
      return (t, dt) => {
        const d = Math.max(1e-4, Math.min(dt, 0.05));
        // with no input the wind turns round by itself every few seconds
        if (!touched) { autoFlip += d; if (autoFlip > 7) { autoFlip = 0; dx = -dx; } dy = -0.12 + 0.2 * Math.sin(t * 0.4); }
        if (lull > 0) lull -= d;
        const calm = lull > 0.8 ? 0 : lull > 0 ? 1.9 : 1;
        const sp = L.p.wind * KT * pull * calm, dl = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d * (touched ? 3.2 : 1.4));
        wx += (dx / dl * sp - wx) * k; wy += (dy / dl * sp - wy) * k;
        strips[0].len = L.p.len;
        const wt = L.p.weight;
        for (let q = 0; q < 2; q++) for (const s of strips) step(s, d / 2, t, wt);
        const wsp = Math.hypot(wx, wy);

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // air streaks
        g.strokeStyle = C.cream; g.lineWidth = 1.5; g.lineCap = 'round';
        for (let i = 0; i < NS; i++) {
          const gf = gustAt(sx[i], t) * sk[i];
          const ux = wx * gf, uy = wy * gf;
          sx[i] += ux * d; sy[i] += uy * d + Math.sin(t * 2 + i) * 4 * d;
          if (sx[i] > W + 30) { sx[i] = -20; sy[i] = rnd() * (GY - 16) + 6; } else if (sx[i] < -30) { sx[i] = W + 20; sy[i] = rnd() * (GY - 16) + 6; }
          if (sy[i] > GY - 8) { sy[i] = 4; sx[i] = rnd() * W; } else if (sy[i] < 0) { sy[i] = GY - 12; sx[i] = rnd() * W; }
          g.globalAlpha = Math.min(0.42, 0.05 + Math.hypot(ux, uy) / 700);
          g.beginPath(); g.moveTo(sx[i], sy[i]); g.lineTo(sx[i] - ux * 0.07 - 1, sy[i] - uy * 0.07); g.stroke();
        }
        g.globalAlpha = 1;
        // ground, runway lights and grass that leans with the wind
        g.fillStyle = C.navy; g.fillRect(0, GY, W, H - GY);
        g.strokeStyle = C.green; g.lineWidth = 1.5;
        for (let i = 0; i < NG; i++) {
          const lean = EX.clamp01(Math.abs(wx) * gustAt(gx[i], t) / 300) * Math.sign(wx) * gh[i] * 0.95 + Math.sin(t * 6 + i * 1.3) * wsp * 0.006;
          g.globalAlpha = 0.75; g.beginPath(); g.moveTo(gx[i], GY); g.quadraticCurveTo(gx[i] + lean * 0.2, GY - gh[i] * 0.6, gx[i] + lean, GY - gh[i] * (1 - Math.abs(lean) / gh[i] * 0.45)); g.stroke();
        }
        g.globalAlpha = 1;
        for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? C.amber : C.cyan; g.globalAlpha = 0.5 + 0.4 * Math.sin(t * 3 - i * 0.8); g.beginPath(); g.arc(44 + i * 79, GY + 15, 2.5, 0, 7); g.fill(); }
        g.globalAlpha = 1;
        pole(strips[1].ax, strips[1].ay - 14, 2.5); pole(strips[2].ax, strips[2].ay - 13, 2.5); pole(PX, PY - 20, 4);
        drawStrip(strips[1], false); drawStrip(strips[2], false); drawStrip(strips[0], true);
        // drag arrow: where the wind blows and how hard
        if (down) {
          const ex = mx - PX, ey = my - PY, el = Math.hypot(ex, ey) || 1, ux = ex / el, uy = ey / el;
          g.strokeStyle = C.amber; g.fillStyle = C.amber; g.lineWidth = 2; g.globalAlpha = 0.9;
          g.setLineDash([6, 6]); g.beginPath(); g.moveTo(PX, PY); g.lineTo(mx - ux * 10, my - uy * 10); g.stroke(); g.setLineDash([]);
          g.beginPath(); g.moveTo(mx, my); g.lineTo(mx - ux * 14 - uy * 7, my - uy * 14 + ux * 7); g.lineTo(mx - ux * 14 + uy * 7, my - uy * 14 - ux * 7); g.closePath(); g.fill();
          g.globalAlpha = 1;
        }
        // readout
        g.fillStyle = C.cream; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
        g.globalAlpha = 0.9; g.font = '600 22px system-ui, sans-serif';
        g.fillText(Math.round(wsp / KT) + ' kt', 14, 30);
        g.globalAlpha = 0.5; g.font = '19px system-ui, sans-serif';
        g.fillText(wsp < 14 ? 'calm' : Math.abs(wy) > Math.abs(wx) ? (wy < 0 ? 'updraft' : 'downdraft') : wx > 0 ? 'blowing right' : 'blowing left', 14, 54);
        g.textAlign = 'right';
        g.fillText(down ? 'pull further for a stronger wind' : 'drag from the pole top to aim the wind', W - 14, 30);
        g.textAlign = 'left';
        g.globalAlpha = 1;
      };
    },
  });
})();
