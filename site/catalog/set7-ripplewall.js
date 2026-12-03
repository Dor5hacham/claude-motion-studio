/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground pin toy: a pin art board pressed from below (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  /** @param {string} s @returns {number[]} */
  const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  /** @param {number[]} a @param {number[]} b @param {number} t @returns {number[]} */
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  /** @param {number[]} c @param {number} [k] */
  const rgb = (c, k = 1) => 'rgb(' + Math.round(c[0] * k) + ',' + Math.round(c[1] * k) + ',' + Math.round(c[2] * k) + ')';

  EX.add({
    cat: 'play', id: 'w4pins-pin-art', title: 'Pin art board you press from below', aka: 'pin art, pin impression toy, needle board, 3D pin sculpture, pin press', tool: 'Canvas 2D + a damped spring per pin', runs: 'CPU',
    notice: 'A board of steel pins lies at an angle, and the pins rise wherever a hidden hand presses up from below, with shaded heads and long shadows. Each pin is a damped spring that holds its height for a moment and then sinks back slowly. Drag across the board to press your hand through it, or use the buttons to press a star or roll a wave through the pins.',
    use: 'tactile hero sections, depth and shading demos, idle toys',
    params: [
      { key: 'depth', label: 'Push depth', min: 15, max: 90, step: 1, value: 60 },
      { key: 'hand', label: 'Hand size', min: 25, max: 90, step: 1, value: 52 },
      { key: 'spring', label: 'Spring back', min: 0.05, max: 3, step: 0.05, value: 0.5 },
      { key: 'cols', label: 'Pins per row', min: 18, max: 44, step: 1, value: 34 },
    ],
    prompt: 'A pin art toy seen at an angle: a board with {cols} steel pins per row that push up {depth} pixels where a hand presses from below, hand size {hand}, pins spring back at rate {spring}, shaded round pin heads colored by height from slate blue to cyan, amber and cream, long soft shadows on the board, a star pressed into the pins, dark background, Canvas 2D.',
    controls: [
      { label: 'Press a star', fn: L => { if (L.stamp) L.stamp(1); } },
      { label: 'Roll a wave', fn: L => { if (L.stamp) L.stamp(2); } },
      { label: 'Flatten', fn: L => { if (L.stamp) L.stamp(0); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAXN = 44 * 25;
      const bx = new Float32Array(MAXN), by = new Float32Array(MAXN), sc = new Float32Array(MAXN), h = new Float32Array(MAXN), v = new Float32Array(MAXN);
      const YF = 96, YN = 330, WF = 430, WN = 600;
      let cols = 0, rows = 0, n = 0, rr = 5, time = 0, mx = W / 2, my = 210, down = false, hover = false, idle = 9;
      let stampKind = -1, stampT = 0, sx = W / 2, sy = 210, autoT = 5, autoK = 1;
      const NL = 24, SP = 40;
      const atlas = document.createElement('canvas'); atlas.width = SP * NL; atlas.height = SP;
      const ag = atlas.getContext('2d');
      const stops = [mix(hex(C.navy), hex(C.cream), 0.4), hex(C.cyan), hex(C.amber), hex(C.cream)];
      /** @param {number} t */
      const colAt = t => { const f = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(f)); return mix(stops[i], stops[i + 1], f - i); };
      for (let l = 0; l < NL; l++) {
        const c = colAt(l / (NL - 1)), cx = l * SP + SP / 2, R = SP / 2 - 1;
        const gr = ag.createRadialGradient(cx - R * 0.35, SP / 2 - R * 0.4, R * 0.05, cx, SP / 2, R);
        gr.addColorStop(0, rgb(mix(c, [255, 255, 255], 0.65)));
        gr.addColorStop(0.3, rgb(c));
        gr.addColorStop(1, rgb(c, 0.3));
        ag.fillStyle = gr; ag.beginPath(); ag.arc(cx, SP / 2, R, 0, Math.PI * 2); ag.fill();
      }
      const shaft = rgb(mix(hex(C.navy), hex(C.cream), 0.55));
      const build = () => {
        cols = L.p.cols | 0; rows = Math.round(cols * 0.56); n = cols * rows;
        for (let j = 0; j < rows; j++) {
          const q = j / (rows - 1), y = YF + (YN - YF) * (q * (0.75 + 0.25 * q)), wd = WF + (WN - WF) * q;
          for (let i = 0; i < cols; i++) {
            const k = j * cols + i;
            bx[k] = W / 2 + (i / (cols - 1) - 0.5) * wd; by[k] = y; sc[k] = 0.72 + 0.28 * q; h[k] = 0; v[k] = 0;
          }
        }
        rr = (WN / cols) * 0.4;
      };
      build();
      L.stamp = k => {
        stampKind = k; stampT = 0;
        if (k === 1) { sx = W / 2 + (Math.random() - 0.5) * 200; sy = 205 + (Math.random() - 0.5) * 50; }
      };
      stage.addEventListener('pointerdown', e => { [mx, my] = at(stage, e); down = true; hover = true; idle = 0; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { [mx, my] = at(stage, e); hover = true; idle = 0; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { if (!down) hover = false; });
      /** Raises pins under a soft round hand. */
      const press = (px, py, R, D, rate) => {
        const R2 = R * R;
        for (let k = 0; k < n; k++) {
          const dx = bx[k] - px, dy = (by[k] - py) * 1.4, q = (dx * dx + dy * dy) / R2;
          if (q >= 1) continue;
          const f = (1 - q) * Math.sqrt(1 - q), tg = D * sc[k] * f;
          if (tg > h[k]) { h[k] += (tg - h[k]) * rate; v[k] = 0; }
        }
      };
      const A5 = Math.PI / 5;
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; idle += d;
        if ((L.p.cols | 0) !== cols) build();
        const D = L.p.depth, HR = L.p.hand, ks = 3 * L.p.spring, kc = 2 * Math.sqrt(ks) * 0.7;
        for (let k = 0; k < n; k++) {
          v[k] += (-ks * h[k] - kc * v[k]) * d; h[k] += v[k] * d;
          if (h[k] < -2) { h[k] = -2; v[k] = 0; }
        }
        const rate = Math.min(1, d * 16);
        let gx = -999, gy = -999;
        if (stampKind >= 0) {
          stampT += d;
          if (stampKind === 0) {
            for (let k = 0; k < n; k++) { h[k] *= 1 - Math.min(1, d * 7); v[k] = 0; }
            if (stampT > 0.7) stampKind = -1;
          } else if (stampKind === 1) {
            const env = Math.min(1, stampT / 0.35), R = HR * 2.1, ri = R * 0.42, num = R * ri * Math.sin(A5);
            for (let k = 0; k < n; k++) {
              const dx = bx[k] - sx, dy = (by[k] - sy) * 1.4, r = Math.hypot(dx, dy);
              let a = (Math.atan2(dy, dx) + Math.PI / 2 + 4 * Math.PI) % (2 * A5);
              if (a > A5) a = 2 * A5 - a;
              const rs = num / (R * Math.sin(a) + ri * Math.sin(A5 - a));
              const f = Math.max(0, Math.min(1, (rs - r) / 9 + 0.5));
              if (f <= 0) continue;
              const tg = D * sc[k] * env * f * (0.8 + 0.2 * (1 - r / R));
              if (tg > h[k]) { h[k] += (tg - h[k]) * rate; v[k] = 0; }
            }
            if (stampT > 1.6) stampKind = -1;
          } else {
            const env = Math.min(1, stampT / 0.4, (3.4 - stampT) / 0.4);
            const wr = Math.min(1, d * 7);
            for (let k = 0; k < n; k++) {
              const tg = D * sc[k] * env * (0.5 + 0.5 * Math.sin(bx[k] * 0.034 + by[k] * 0.015 - stampT * 5.5)) * 0.85;
              h[k] += (tg - h[k]) * wr; v[k] = 0;
            }
            if (stampT > 3.4) stampKind = -1;
          }
        }
        if (down) press(mx, my, HR, D, rate);
        else if (hover && idle < 2.5) press(mx, my, HR, D * 0.3, rate);
        else if (idle > 2.5 && stampKind < 0) {
          gx = W / 2 + 210 * Math.sin(time * 0.37) * Math.cos(time * 0.11);
          gy = 212 + 72 * Math.sin(time * 0.53 + 1);
          press(gx, gy, HR, D * (0.65 + 0.35 * Math.sin(time * 1.3)), rate);
          autoT -= d;
          if (autoT <= 0) { L.stamp(autoK); autoK = autoK === 1 ? 2 : 1; autoT = 9; }
        }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // board top and front edge
        const m = 18, fl = W / 2 - WF / 2 - m, fr = W / 2 + WF / 2 + m, nl = W / 2 - WN / 2 - m * 1.2, nr = W / 2 + WN / 2 + m * 1.2;
        g.fillStyle = C.navy;
        g.beginPath(); g.moveTo(fl, YF - m * 0.7); g.lineTo(fr, YF - m * 0.7); g.lineTo(nr, YN + m); g.lineTo(nl, YN + m); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(nl, YN + m); g.lineTo(nr, YN + m); g.lineTo(nr, YN + m + 12); g.lineTo(nl, YN + m + 12); g.closePath(); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.fill();
        // glow of the hidden hand under the board
        const hx = down || (hover && idle < 2.5) ? mx : gx, hy = down || (hover && idle < 2.5) ? my : gy;
        if (hx > -100) {
          const gl = g.createRadialGradient(hx, hy, 0, hx, hy, HR * 1.3);
          gl.addColorStop(0, down ? 'rgba(255,90,54,0.35)' : 'rgba(255,90,54,0.16)'); gl.addColorStop(1, 'rgba(255,90,54,0)');
          g.fillStyle = gl; g.beginPath(); g.ellipse(hx, hy, HR * 1.3, HR * 1.3 / 1.4, 0, 0, Math.PI * 2); g.fill();
        }
        // holes
        g.fillStyle = 'rgba(0,0,0,0.6)'; g.beginPath();
        for (let k = 0; k < n; k++) { const s = sc[k]; g.moveTo(bx[k] + rr * 0.45 * s, by[k]); g.ellipse(bx[k], by[k], rr * 0.45 * s, rr * 0.3 * s, 0, 0, Math.PI * 2); }
        g.fill();
        // shadows fall to the lower right
        g.strokeStyle = 'rgba(0,0,0,0.38)'; g.lineCap = 'round'; g.lineWidth = rr * 0.35; g.beginPath();
        for (let k = 0; k < n; k++) { if (h[k] < 1) continue; g.moveTo(bx[k], by[k]); g.lineTo(bx[k] + h[k] * 0.62, by[k] + h[k] * 0.22); }
        g.stroke();
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath();
        for (let k = 0; k < n; k++) {
          if (h[k] < 1) continue;
          const s = sc[k], ex = bx[k] + h[k] * 0.62, ey = by[k] + h[k] * 0.22;
          g.moveTo(ex + rr * s, ey); g.ellipse(ex, ey, rr * s, rr * 0.6 * s, 0, 0, Math.PI * 2);
        }
        g.fill();
        // pins, far rows first so near pins cover them
        g.strokeStyle = shaft;
        for (let k = 0; k < n; k++) {
          const s = sc[k], hk = h[k], px = bx[k] - hk * 0.1, py = by[k] - hk;
          if (hk > 0.8) { g.lineWidth = rr * 0.3 * s; g.beginPath(); g.moveTo(bx[k], by[k]); g.lineTo(px, py); g.stroke(); }
          const lv = Math.max(0, Math.min(NL - 1, Math.round(hk / (D * s) * (NL - 1))));
          const rw = rr * s, rh = rw * 0.68;
          g.drawImage(atlas, lv * SP, 0, SP, SP, px - rw, py - rh, rw * 2, rh * 2);
        }
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('drag across the board to push the pins up', 14, 30); g.globalAlpha = 1;
      };
    },
  });

})();
