/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground flip-disc walls: a magnetic brush flips two-colored discs as you sweep it, over a live clock and a scrolling message, and a wall of freely spinning discs you brush like sequins (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, GH = 318, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  // 3 x 5 pixel digits for the clock, one 15-bit string per glyph, row by row.
  const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];

  EX.add({
    cat: 'play', id: 'w4flip-magnet-wall', title: 'Flip-disc wall you sweep with a magnet', aka: 'flip-disc wall, magnetic brush, flip-dot mural, electromechanical pixel wall, disc trail toy',
    tool: 'Canvas 2D (discs squashed by the cosine of their flip angle)', runs: 'CPU',
    notice: 'A wall of round discs, amber on one face and dark on the other, shows a live clock and a scrolling message. Each disc turns toward its target face, squashed sideways by the cosine of its angle so it looks like it spins on an axle, and your pointer is a magnet that flips every disc it passes for a moment. Hover or drag to draw a fading trail, and click to send a ring of flips across the wall.',
    use: 'retro signage, hero sections with a tactile feel, clocks and counters, interactive installations',
    params: [
      { key: 'pitch', label: 'Disc size', min: 9, max: 22, step: 1, value: 11, unit: ' px' },
      { key: 'brush', label: 'Magnet radius', min: 8, max: 80, step: 1, value: 28, unit: ' px' },
      { key: 'linger', label: 'Trail time', min: 0.2, max: 4, step: 0.1, value: 1.2, unit: ' s', dec: 1 },
      { key: 'flip', label: 'Flip speed', min: 2, max: 16, step: 0.5, value: 7, dec: 1 },
    ],
    prompt: 'A wall of round flip discs {pitch} wide, amber on one face and near-black on the other, showing a live HH:MM:SS clock and a scrolling message; a magnet under the pointer with a {brush} radius flips every disc it passes and the trail flips back after {linger}; each disc spins on a vertical axle at flip speed {flip}, squashed by the cosine of its angle and darker when edge-on; a click sends a ring of flips across the wall, flat style in amber and coral on a dark background.',
    controls: [{ label: 'Send a wave', fn: L => { if (L.wave) L.wave(W / 2, GH / 2); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAXN = 80 * 40;
      const ang = new Float32Array(MAXN), heat = new Float32Array(MAXN), base = new Uint8Array(MAXN);
      const tc = document.createElement('canvas'), tg = tc.getContext('2d', { willReadFrequently: true });
      const MSG = 'FLIP DISC WALL  -  SWEEP THE MAGNET  -  CLICK FOR A WAVE  -  ';
      const RN = 6, rx0 = new Float32Array(RN), ry0 = new Float32Array(RN), rt0 = new Float32Array(RN).fill(-99);
      let cols = 0, rows = 0, P = 0, X0 = 0, Y0 = 0, k = 1, useSec = true, clockTop = 0, msgTop = 0, msgH = 0, msgW = 1;
      let msk = new Uint8Array(1), time = 0, lastMove = -9, mx = -99, my = -99, hover = false, gx = -1, gy = -1, ghostRing = 0, clockStr = '', clockT = 1;
      const grad = g.createLinearGradient(0, 0, W, GH);
      grad.addColorStop(0, C.coral); grad.addColorStop(0.5, C.amber); grad.addColorStop(1, C.coral);

      const layout = () => {
        P = L.p.pitch | 0; cols = Math.min(80, Math.floor(632 / P)); rows = Math.min(40, Math.floor((GH - 4) / P));
        X0 = (W - cols * P) / 2 + P / 2; Y0 = 4 + (GH - 4 - rows * P) / 2 + P / 2;
        const band = Math.floor(rows * 0.5) - 1;
        k = Math.min(Math.floor(band / 5), Math.floor(cols / 27)); useSec = k >= 2;
        if (!useSec) k = Math.max(1, Math.min(Math.floor(band / 5), Math.floor(cols / 17)));
        clockTop = 1 + Math.max(0, Math.floor((band - 5 * k) / 2));
        msgTop = Math.floor(rows * 0.5) + 1; msgH = Math.max(5, rows - 1 - msgTop);
        const fs = Math.round(msgH * 1.25), font = '700 ' + fs + 'px system-ui, sans-serif';
        tg.font = font; msgW = Math.ceil(tg.measureText(MSG).width) + 2;
        tc.width = msgW; tc.height = msgH;
        tg.font = font; tg.fillStyle = '#fff'; tg.textBaseline = 'middle'; tg.fillText(MSG, 0, msgH / 2 + 1);
        const id = tg.getImageData(0, 0, msgW, msgH).data;
        msk = new Uint8Array(msgW * msgH);
        for (let i = 0; i < msgW * msgH; i++) msk[i] = id[i * 4 + 3] > 120 ? 1 : 0;
        heat.fill(0); clockStr = '';
      };
      // Draws the clock digits into the base layer.
      const drawClock = s => {
        for (let r = 0; r < Math.floor(rows * 0.5); r++) for (let c = 0; c < cols; c++) base[r * cols + c] = 0;
        const glyphW = ch => (ch === ':' ? 1 : 3);
        let wU = 0;
        for (let i = 0; i < s.length; i++) wU += glyphW(s[i]) + (i ? 1 : 0);
        let cx = Math.floor((cols - wU * k) / 2);
        for (let i = 0; i < s.length; i++) {
          const ch = s[i];
          if (ch === ':') {
            for (const yy of [1, 3]) for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) base[(clockTop + yy * k + a) * cols + cx + b] = 1;
          } else {
            const bits = DIG[+ch];
            for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 3; xx++) if (bits[yy * 3 + xx] === '1')
              for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) base[(clockTop + yy * k + a) * cols + cx + xx * k + b] = 1;
          }
          cx += (glyphW(ch) + 1) * k;
        }
      };
      // Sets trail heat on every disc within the magnet radius of a segment.
      const stamp = (x0, y0, x1, y1) => {
        const R = L.p.brush, n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (P * 0.5))), lin = L.p.linger;
        for (let s = 0; s <= n; s++) {
          const x = x0 + (x1 - x0) * s / n, y = y0 + (y1 - y0) * s / n;
          const c0 = Math.max(0, Math.floor((x - R - X0) / P)), c1 = Math.min(cols - 1, Math.ceil((x + R - X0) / P));
          const r0 = Math.max(0, Math.floor((y - R - Y0) / P)), r1 = Math.min(rows - 1, Math.ceil((y + R - Y0) / P));
          for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
            const dx = X0 + c * P - x, dy = Y0 + r * P - y;
            if (dx * dx + dy * dy <= R * R) heat[r * cols + c] = lin;
          }
        }
      };
      let ri = 0;
      L.wave = (x, y) => { rx0[ri] = x; ry0[ri] = y; rt0[ri] = time; ri = (ri + 1) % RN; };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); stage.setPointerCapture(e.pointerId);
        L.wave(x, y); stamp(x, y, x, y); mx = x; my = y; hover = true; lastMove = time;
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e);
        if (hover && mx > -50) stamp(mx, my, x, y); else stamp(x, y, x, y);
        mx = x; my = y; hover = true; lastMove = time;
      });
      stage.addEventListener('pointerleave', () => { hover = false; mx = -99; });
      stage.addEventListener('pointercancel', () => { hover = false; mx = -99; });
      layout();

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if ((L.p.pitch | 0) !== P) layout();
        // Clock, refreshed a few times per second.
        clockT += d;
        if (clockT > 0.25) {
          clockT = 0;
          const now = new Date(), p2 = v => (v < 10 ? '0' : '') + v;
          const s = p2(now.getHours()) + ':' + p2(now.getMinutes()) + (useSec ? ':' + p2(now.getSeconds()) : '');
          if (s !== clockStr) { clockStr = s; drawClock(s); }
        }
        // Scrolling message.
        const off = Math.floor(time * 9);
        for (let r = 0; r < msgH && msgTop + r < rows; r++) {
          const row = (msgTop + r) * cols, mrow = r * msgW;
          for (let c = 0; c < cols; c++) base[row + c] = msk[mrow + (c + off) % msgW];
        }
        // An idle ghost magnet wanders so the wall never sleeps.
        if (time - lastMove > 2.5) {
          const x = W / 2 + 250 * Math.sin(time * 0.83), y = GH / 2 + 120 * Math.sin(time * 1.31 + 1);
          if (gx >= 0) stamp(gx, gy, x, y);
          gx = x; gy = y; ghostRing += d;
          if (ghostRing > 4.5) { ghostRing = 0; L.wave(x, y); }
        } else gx = -1;
        // Targets and flips.
        const n = cols * rows, rate = L.p.flip * d, band = P * 0.8, rs = 300;
        for (let i = 0; i < n; i++) {
          let tgt = base[i];
          if (heat[i] > 0) { heat[i] -= d; tgt ^= 1; }
          const c = i % cols, r = (i / cols) | 0, x = X0 + c * P, y = Y0 + r * P;
          for (let q = 0; q < RN; q++) {
            const rr = (time - rt0[q]) * rs;
            if (rr > 0 && rr < 800 && Math.abs(Math.hypot(x - rx0[q], y - ry0[q]) - rr) < band) tgt ^= 1;
          }
          const a = ang[i];
          if (tgt && a < 1) ang[i] = Math.min(1, a + rate); else if (!tgt && a > 0) ang[i] = Math.max(0, a - rate);
        }
        // Draw: discs bucketed by face and how edge-on they are.
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = '#141327'; g.beginPath(); g.roundRect(X0 - P * 0.75, Y0 - P * 0.75, cols * P + P * 0.5, rows * P + P * 0.5, 8); g.fill();
        const fr = [new Path2D(), new Path2D(), new Path2D()], bk = [new Path2D(), new Path2D(), new Path2D()], edge = new Path2D();
        const R = P * 0.43;
        for (let i = 0; i < n; i++) {
          const a = ang[i], sx = Math.abs(Math.cos(Math.PI * a)), x = X0 + (i % cols) * P, y = Y0 + ((i / cols) | 0) * P;
          if (sx < 0.18) { edge.rect(x - 0.8, y - R, 1.6, 2 * R); continue; }
          const lv = sx > 0.75 ? 0 : sx > 0.45 ? 1 : 2, pth = a > 0.5 ? fr[lv] : bk[lv], rx = R * sx;
          pth.moveTo(x + rx, y); pth.ellipse(x, y, rx, R, 0, 0, TAU);
        }
        const al = [1, 0.72, 0.45];
        for (let lv = 0; lv < 3; lv++) {
          g.globalAlpha = al[lv]; g.fillStyle = '#2a2748'; g.fill(bk[lv]);
          g.fillStyle = grad; g.fill(fr[lv]);
        }
        g.globalAlpha = 0.55; g.fillStyle = C.cream; g.fill(edge);
        // Magnet ring and hint.
        if (hover && mx > -50) { g.globalAlpha = 0.35; g.strokeStyle = C.cyan; g.lineWidth = 2; g.beginPath(); g.arc(mx, my, L.p.brush, 0, TAU); g.stroke(); }
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('hover or drag the magnet, click for a wave', 14, H - 14);
        g.globalAlpha = 1;
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4flip-sequin-spin', title: 'Spinning disc wall you brush like sequins', aka: 'reversible sequin wall, spinning flip discs, kinetic facade, brush to paint, momentum discs with detents',
    tool: 'Canvas 2D (angle, spin and a two-face detent per disc)', runs: 'CPU',
    notice: 'Every disc spins freely on a vertical axle with real momentum, and a weak detent pulls it to rest on its amber face or its dark face. Your stroke gives each disc spin in the direction you move, so fast swipes set whole patches whirling and they settle into whatever face they land on, which keeps your drawing. Brush across to paint, click for a burst, and wait to see a gust roll across the wall.',
    use: 'kinetic facades, tactile hero sections, playful loading states, interactive installations',
    params: [
      { key: 'pitch', label: 'Disc size', min: 9, max: 22, step: 1, value: 12, unit: ' px' },
      { key: 'kick', label: 'Brush strength', min: 0.2, max: 3, step: 0.1, value: 1, dec: 1 },
      { key: 'fric', label: 'Axle friction', min: 0.2, max: 4, step: 0.1, value: 1.2, dec: 1 },
      { key: 'gust', label: 'Gusts per minute', min: 0, max: 30, step: 1, value: 10 },
    ],
    prompt: 'A wall of round sequin discs {pitch} wide, amber on one face and near-black on the other, each spinning freely on a vertical axle with momentum and a soft detent that settles it on one face; a brush stroke spins discs in the stroke direction with strength {kick}, axle friction {fric}, and {gust} gusts per minute roll across the wall and leave whirling bands; discs are squashed by the cosine of their angle and darker when edge-on, flat style in amber and coral on a dark background.',
    controls: [{ label: 'Reset wall', fn: L => { if (L.reset) L.reset(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAXN = 80 * 40;
      const th = new Float32Array(MAXN), w = new Float32Array(MAXN);
      let cols = 0, rows = 0, P = 0, X0 = 0, Y0 = 0, mx = -99, my = -99, hover = false, time = 0, gustT = 0, gustX = -999, gustDir = 1, lastMove = -9;
      const grad = g.createLinearGradient(0, 0, W, GH);
      grad.addColorStop(0, C.amber); grad.addColorStop(0.5, C.coral); grad.addColorStop(1, C.amber);
      const layout = () => {
        P = L.p.pitch | 0; cols = Math.min(80, Math.floor(632 / P)); rows = Math.min(40, Math.floor((GH - 4) / P));
        X0 = (W - cols * P) / 2 + P / 2; Y0 = 4 + (GH - 4 - rows * P) / 2 + P / 2;
        for (let i = 0; i < cols * rows; i++) {
          const c = i % cols, r = (i / cols) | 0;
          th[i] = Math.hypot(c - cols / 2, (r - rows / 2) * 1.6) < rows * 0.42 ? Math.PI : 0; w[i] = 0;
        }
      };
      L.reset = layout;
      // Adds spin to every disc near a point, signed by the stroke direction.
      const push = (x, y, rad, amt) => {
        const c0 = Math.max(0, Math.floor((x - rad - X0) / P)), c1 = Math.min(cols - 1, Math.ceil((x + rad - X0) / P));
        const r0 = Math.max(0, Math.floor((y - rad - Y0) / P)), r1 = Math.min(rows - 1, Math.ceil((y + rad - Y0) / P));
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
          const dx = X0 + c * P - x, dy = Y0 + r * P - y, q = 1 - Math.hypot(dx, dy) / rad;
          if (q > 0) { const i = r * cols + c; w[i] = Math.max(-60, Math.min(60, w[i] + amt * q)); }
        }
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); stage.setPointerCapture(e.pointerId);
        push(x, y, 70, 40 * L.p.kick * (Math.random() < 0.5 ? -1 : 1)); mx = x; my = y; hover = true; lastMove = time;
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e);
        if (hover && mx > -50) {
          const dx = x - mx, dy = y - my, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (P * 0.5)));
          const amt = Math.max(-30, Math.min(30, (dx + dy * 0.3) * 0.6)) * L.p.kick;
          for (let s = 1; s <= n; s++) push(mx + dx * s / n, my + dy * s / n, 26, amt / Math.sqrt(n));
        }
        mx = x; my = y; hover = true; lastMove = time;
      });
      stage.addEventListener('pointerleave', () => { hover = false; mx = -99; });
      stage.addEventListener('pointercancel', () => { hover = false; mx = -99; });
      layout();

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if ((L.p.pitch | 0) !== P) layout();
        // Gusts: a soft vertical band that sweeps across and spins what it touches.
        gustT -= d * Math.max(L.p.gust, time - lastMove > 6 ? 8 : 0) / 60;
        if (gustT <= 0 && gustX < -500) { gustT = 1; gustDir = Math.random() < 0.5 ? -1 : 1; gustX = gustDir > 0 ? -40 : W + 40; }
        if (gustX > -500) {
          gustX += gustDir * 420 * d;
          const yy = GH / 2 + Math.sin(time * 2) * 60;
          for (let k = 0; k < 6; k++) push(gustX, yy + (k - 2.5) * 52, 40, gustDir * 26 * d * 6);
          if (gustX < -60 || gustX > W + 60) gustX = -999;
        }
        // An idle eddy wanders so the wall never sleeps.
        if (time - lastMove > 6) push(W / 2 + 240 * Math.sin(time * 0.7), GH / 2 + 110 * Math.sin(time * 1.13), 34, 140 * d * Math.sign(Math.cos(time * 0.7) || 1));
        // Spin with friction and a two-face detent (stable at 0 and pi).
        const n = cols * rows, fr = Math.exp(-L.p.fric * d), K = 38;
        for (let i = 0; i < n; i++) {
          let a = th[i], v = w[i];
          v = (v - K * Math.sin(2 * a) * d) * fr;
          a += v * d;
          if (a > TAU) a -= TAU; else if (a < 0) a += TAU;
          th[i] = a; w[i] = v;
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = '#141327'; g.beginPath(); g.roundRect(X0 - P * 0.75, Y0 - P * 0.75, cols * P + P * 0.5, rows * P + P * 0.5, 8); g.fill();
        const fr3 = [new Path2D(), new Path2D(), new Path2D()], bk = [new Path2D(), new Path2D(), new Path2D()], edge = new Path2D();
        const R = P * 0.43;
        for (let i = 0; i < n; i++) {
          const ca = Math.cos(th[i]), sx = Math.abs(ca), x = X0 + (i % cols) * P, y = Y0 + ((i / cols) | 0) * P;
          if (sx < 0.18) { edge.rect(x - 0.8, y - R, 1.6, 2 * R); continue; }
          const lv = sx > 0.75 ? 0 : sx > 0.45 ? 1 : 2, pth = ca < 0 ? fr3[lv] : bk[lv], rx = R * sx;
          pth.moveTo(x + rx, y); pth.ellipse(x, y, rx, R, 0, 0, TAU);
        }
        const al = [1, 0.72, 0.45];
        for (let lv = 0; lv < 3; lv++) {
          g.globalAlpha = al[lv]; g.fillStyle = '#2a2748'; g.fill(bk[lv]);
          g.fillStyle = grad; g.fill(fr3[lv]);
        }
        g.globalAlpha = 0.55; g.fillStyle = C.cream; g.fill(edge);
        if (hover && mx > -50) { g.globalAlpha = 0.35; g.strokeStyle = C.cyan; g.lineWidth = 2; g.beginPath(); g.arc(mx, my, 26, 0, TAU); g.stroke(); }
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('brush across the discs to paint, click for a burst', 14, H - 14);
        g.globalAlpha = 1;
      };
    },
  });
})();
