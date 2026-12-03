/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground claymation toy: a clay blob character that keeps every dent you press into it, shown with a stepped stop-motion frame rate (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  EX.add({
    cat: 'play', id: 'w4clay-thumb-blob', title: 'Clay blob that keeps your thumbprints', aka: 'claymation, stop motion, plasticine, plastic deformation, shooting on twos, outline boil, thumbprint texture', tool: 'Canvas 2D + polygon push tool', runs: 'CPU',
    notice: 'A clay character sits on a table and a ghost thumb pokes it now and then; each dent stays, because the outline is a polygon that a round tool pushes and nothing springs back. The picture updates only at the chosen frame rate and the outline wobbles a little on each new frame, which is the stop-motion look. Press from outside to dent the clay, drag from inside to pull a lobe out, and move the frame rate slider from 12 to 60 to see the difference.',
    use: 'stop-motion style explainers, tactile character toys, frame rate comparisons',
    params: [
      { key: 'fps', label: 'Frame rate', min: 12, max: 60, step: 1, value: 12 },
      { key: 'thumb', label: 'Thumb size', min: 12, max: 44, step: 1, value: 24 },
      { key: 'boil', label: 'Outline boil', min: 0, max: 3, step: 0.1, value: 1.2 },
    ],
    prompt: 'A claymation character, a round coral clay blob with two stuck-on eyes, sitting on a dark table with a soft shadow. A thumb of radius {thumb} pixels presses dents into it and pulls lobes out, and the clay keeps every dent and thumbprint. Stop-motion look at {fps} frames per second with an outline boil of {boil} pixels, flat colors in coral, cream and navy on a near-black background.',
    controls: [{ label: 'Roll back into a ball', fn: L => { if (L.reroll) L.reroll(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const N = 150, FL = 300, CX = 320, CY = 212, R0 = 92, MP = 16;
      const vx = new Float32Array(N), vy = new Float32Array(N), sx = new Float32Array(N), sy = new Float32Array(N);
      const px = new Float32Array(MP), py = new Float32Array(MP), prot = new Float32Array(MP), prr = new Float32Array(MP);
      const rnd = EX.rng(41);
      let np = 0, pi = 0, down = false, mx = 320, my = 110, lx = 0, ly = 0, tx = 0, ty = 0, was = false, acc = 0;
      let idle = 1.2, auto = false, au = 0, ax = 0, ay = -1, sup = 0, c0x = CX, c0y = CY, printed = false, pokes = 0, morph = 0;
      let time = 0, lastFr = -1, cenX = CX, cenY = CY, A0 = 1, press = 0;
      const homeX = i => CX + Math.cos(i / N * TAU) * R0, homeY = i => Math.min(FL, CY + Math.sin(i / N * TAU) * R0);
      const area = () => { let a = 0; for (let i = 0; i < N; i++) { const j = (i + 1) % N; a += vx[i] * vy[j] - vx[j] * vy[i]; } return Math.abs(a) / 2; };
      for (let i = 0; i < N; i++) { vx[i] = homeX(i); vy[i] = homeY(i); }
      A0 = area();
      const addPrint = (x, y, r) => { px[pi] = x; py[pi] = y; prot[pi] = rnd() * TAU; prr[pi] = r; pi = (pi + 1) % MP; if (np < MP) np++; };
      L.reroll = () => { morph = 1.1; np = 0; pi = 0; pokes = 0; auto = false; idle = 0.6; };
      const push = (x, y, R) => {
        const R2 = R * R, RR = R * 2.3;
        for (let i = 0; i < N; i++) {
          const dx = vx[i] - x, dy = vy[i] - y, d2 = dx * dx + dy * dy;
          if (d2 < R2) { const dd = Math.sqrt(d2) || 0.01, k = R / dd; vx[i] = x + dx * k; vy[i] = y + dy * k; }
        }
        // Soften and re-space the outline near the tool only, so far dents stay as they are.
        for (let i = 0; i < N; i++) {
          const dd = Math.hypot(vx[i] - x, vy[i] - y);
          if (dd > RR) continue;
          const a = (i + N - 1) % N, b = (i + 1) % N, w = 0.3 * (1 - dd / RR);
          vx[i] += ((vx[a] + vx[b]) / 2 - vx[i]) * w; vy[i] += ((vy[a] + vy[b]) / 2 - vy[i]) * w;
        }
      };
      const conserve = d => {
        let cx = 0, cy = 0, maxY = 0;
        // Relax needle-sharp tips (under about 80 degrees, measured three points to each side) that a fast drag can leave; round dents are not touched.
        for (let i = 0; i < N; i++) {
          const a = (i + N - 3) % N, b = (i + 3) % N, ux = vx[a] - vx[i], uy = vy[a] - vy[i], wx = vx[b] - vx[i], wy = vy[b] - vy[i];
          if (ux * wx + uy * wy > 0.17 * Math.hypot(ux, uy) * Math.hypot(wx, wy)) {
            const p = (i + N - 1) % N, q = (i + 1) % N;
            vx[i] += ((vx[p] + vx[q]) / 2 - vx[i]) * 0.5; vy[i] += ((vy[p] + vy[q]) / 2 - vy[i]) * 0.5;
          }
        }
        for (let i = 0; i < N; i++) { cx += vx[i]; cy += vy[i]; if (vy[i] > maxY) maxY = vy[i]; }
        cx /= N; cy /= N;
        const drop = maxY < FL ? (FL - maxY) * Math.min(1, d * 8) : 0;
        const s = clamp(Math.sqrt(A0 / Math.max(area(), 1)), 0.985, 1.015);
        for (let i = 0; i < N; i++) {
          vx[i] = clamp(cx + (vx[i] - cx) * s, 14, W - 14);
          vy[i] = clamp(FL + (vy[i] + drop - FL) * s, 14, FL);
        }
        cenX = cx; cenY = cy;
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y; down = true; was = false; auto = false; idle = 0; acc = 0; morph = 0;
        stage.setPointerCapture(e.pointerId);
        addPrint(x, y, L.p.thumb);
      });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); mx = x; my = y; });
      const up = () => { down = false; idle = 0; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const outline = () => {
        g.beginPath();
        g.moveTo((sx[N - 1] + sx[0]) / 2, (sy[N - 1] + sy[0]) / 2);
        for (let i = 0; i < N; i++) { const j = (i + 1) % N; g.quadraticCurveTo(sx[i], sy[i], (sx[i] + sx[j]) / 2, (sy[i] + sy[j]) / 2); }
        g.closePath();
      };
      const draw = (fr, R, active) => {
        const boil = L.p.boil;
        let minX = W, maxX = 0;
        for (let i = 0; i < N; i++) {
          sx[i] = vx[i] + (EX.noise(i * 0.22, fr * 5.7, 1) - 0.5) * 2.4 * boil;
          sy[i] = Math.min(FL + 1, vy[i] + (EX.noise(i * 0.22, fr * 5.7, 9) - 0.5) * 2.4 * boil);
          if (sx[i] < minX) minX = sx[i]; if (sx[i] > maxX) maxX = sx[i];
        }
        const jr = EX.rng(fr + 3), jx = (jr() - 0.5) * boil, jy = (jr() - 0.5) * boil;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.6; g.fillStyle = C.navy; g.fillRect(0, 258, W, H - 258);
        g.fillStyle = C.bg;
        for (let k = 0; k < 4; k++) { g.globalAlpha = 0.2; g.beginPath(); g.ellipse((minX + maxX) / 2 + 10, FL + 4, (maxX - minX) / 2 + 4 + k * 7, 8 + k * 3.5, 0, 0, TAU); g.fill(); }
        g.globalAlpha = 1;
        // Clay body, then shading, dimples, thumbprints and grain clipped to the body.
        outline(); g.fillStyle = C.coral; g.fill();
        g.save(); g.clip();
        const sh = g.createRadialGradient(cenX - 36, cenY - 52, 16, cenX - 10, cenY - 10, 200);
        sh.addColorStop(0, C.cream); sh.addColorStop(0.4, C.coral); sh.addColorStop(1, C.bg);
        g.globalAlpha = 0.42; g.fillStyle = sh; g.fillRect(0, 0, W, H);
        for (let k = 0; k < np; k++) {
          const x = px[k] + jx * 0.5, y = py[k] + jy * 0.5, r = prr[k];
          g.globalAlpha = 0.3; g.fillStyle = C.bg; g.beginPath(); g.arc(x + 2, y + 3, r * 0.95, 0, TAU); g.fill();
          g.globalAlpha = 0.5; g.fillStyle = C.coral; g.beginPath(); g.arc(x - 1, y - 1, r * 0.86, 0, TAU); g.fill();
          g.globalAlpha = 0.3; g.strokeStyle = C.bg; g.lineWidth = 1.3;
          for (let q = 1; q <= 4; q++) { g.beginPath(); g.ellipse(x, y, r * q * 0.17, r * q * 0.2, prot[k], 0.5, TAU - 0.5); g.stroke(); }
        }
        g.fillStyle = C.bg; g.globalAlpha = 0.13;
        for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(minX + jr() * (maxX - minX), cenY - 130 + jr() * 230, 1 + jr() * 1.6, 0, TAU); g.fill(); }
        g.globalAlpha = 0.3; g.strokeStyle = C.bg; g.lineWidth = 12; outline(); g.stroke();
        g.restore();
        g.globalAlpha = 0.9; g.strokeStyle = C.cream; g.lineWidth = 2.2; g.lineJoin = 'round'; outline(); g.stroke();
        g.globalAlpha = 1;
        // Face: two stuck-on clay eyes that follow the thumb, and a mouth that opens when pressed.
        const fx = cenX + jx, fy = cenY - 24 + jy, wide = press > 0.3;
        const lookX = active ? tx : mx, lookY = active ? ty : my;
        const blink = !wide && (fr / L.p.fps) % 3.4 < 0.16;
        for (let s = -1; s <= 1; s += 2) {
          const ex = fx + s * 24, ey = fy, er = wide ? 15 : 13;
          if (blink) { g.strokeStyle = C.bg; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(ex - 10, ey); g.lineTo(ex + 10, ey); g.stroke(); continue; }
          g.fillStyle = C.cream; g.strokeStyle = C.bg; g.lineWidth = 2; g.beginPath(); g.arc(ex, ey, er, 0, TAU); g.fill(); g.stroke();
          const dx = lookX - ex, dy = lookY - ey, dd = Math.hypot(dx, dy) || 1, k = Math.min(6, dd * 0.1) / dd;
          g.fillStyle = C.bg; g.beginPath(); g.arc(ex + dx * k, ey + dy * k, wide ? 4.5 : 5.8, 0, TAU); g.fill();
        }
        g.strokeStyle = C.bg; g.fillStyle = C.bg; g.lineWidth = 3.5; g.lineCap = 'round';
        g.beginPath();
        if (wide) { g.ellipse(fx, fy + 36, 7, 9, 0, 0, TAU); g.fill(); } else { g.arc(fx, fy + 22, 17, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
        if (active) {
          g.globalAlpha = 0.16; g.fillStyle = C.cream; g.beginPath(); g.arc(tx, ty, R, 0, TAU); g.fill();
          g.globalAlpha = 0.55; g.strokeStyle = C.cream; g.lineWidth = 1.5; g.stroke();
        }
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textBaseline = 'alphabetic';
        g.textAlign = 'left'; g.fillText('press to dent, drag from inside to pull', 14, H - 14);
        g.textAlign = 'right'; g.fillText(Math.round(L.p.fps) + ' fps', W - 14, 28);
        g.globalAlpha = 1;
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), R = L.p.thumb;
        time += d;
        let active = false;
        if (morph > 0) {
          const k = Math.min(1, d * 5);
          for (let i = 0; i < N; i++) { vx[i] += (homeX(i) - vx[i]) * k; vy[i] += (homeY(i) - vy[i]) * k; }
          morph -= d;
        } else if (down) {
          tx = mx; ty = my; active = true;
        } else {
          idle += d;
          if (!auto && idle > 2.2) {
            if (pokes >= 7) L.reroll();
            else {
              const a = -Math.PI / 2 + (rnd() - 0.5) * 2.5;
              auto = true; au = 0; printed = false; pokes++; ax = Math.cos(a); ay = Math.sin(a); c0x = cenX; c0y = cenY; sup = 0;
              for (let i = 0; i < N; i++) sup = Math.max(sup, (vx[i] - c0x) * ax + (vy[i] - c0y) * ay);
            }
          }
          if (auto) {
            au += d / 1.8;
            let p = Math.sin(Math.PI * Math.min(au, 1)); p = p * p * (3 - 2 * p);
            const dist = sup + R + 46 - 76 * p;
            tx = c0x + ax * dist; ty = c0y + ay * dist; active = true;
            if (!printed && au > 0.5) { printed = true; addPrint(tx - ax * (R + 12), ty - ay * (R + 12), R * 0.8); }
            if (au >= 1) { auto = false; idle = 1; }
          }
        }
        if (active) {
          if (!was) { lx = tx; ly = ty; }
          const dd = Math.hypot(tx - lx, ty - ly), n = clamp(Math.ceil(dd / (R * 0.35)), 1, 12);
          for (let s = 1; s <= n; s++) push(lx + (tx - lx) * s / n, ly + (ty - ly) * s / n, R);
          if (down) { acc += dd; if (acc > R * 1.6) { acc = 0; addPrint(tx, ty, R); } }
          lx = tx; ly = ty;
        }
        was = active;
        press += ((down || (auto && au > 0.25 && au < 0.8) ? 1 : 0) - press) * Math.min(1, d * 10);
        conserve(d);
        const fr = Math.floor(time * L.p.fps);
        if (fr !== lastFr) { lastFr = fr; draw(fr, R, active); }
      };
    },
  });
})();
