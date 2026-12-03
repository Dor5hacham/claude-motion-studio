/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Tabletop toys you throw and flick: tumbling dice you scoop up and roll, and a coin you flick that spins and lands heads or tails (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  const felt = g => {
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
    const gr = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 420);
    gr.addColorStop(0, '#16203a'); gr.addColorStop(1, C.bg);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  };

  // pip layouts in face coordinates (-1..1)
  const PIPS = [[], [[0, 0]], [[-0.5, -0.5], [0.5, 0.5]], [[-0.5, -0.5], [0, 0], [0.5, 0.5]],
    [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]], [[-0.5, -0.5], [0.5, -0.5], [0, 0], [-0.5, 0.5], [0.5, 0.5]],
    [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0], [0.5, 0], [-0.5, 0.5], [0.5, 0.5]]];
  const FACE = [1, 6, 2, 5, 3, 4]; // +x,-x,+y,-y,+z,-z

  EX.add({
    cat: 'play', id: 'w4table-dice-tumble', title: 'Dice you scoop, shake and throw', aka: 'dice roll, tumbling cube, pseudo 3D dice, rotation matrix, settle on a face, craps table toy', tool: 'Canvas 2D + rotation matrices', runs: 'CPU',
    notice: 'A handful of dice tumble across a felt table, bounce off each other and the rails, then rock to rest on a face and show the total. Each die is a real 3D rotation matrix drawn with a tilted camera, and once it touches the table a small torque tips the face nearest to up until it lies flat. Press anywhere to scoop the dice into your hand, shake them, and let go while moving to throw.',
    use: 'game feel prototypes, board game apps, loading toys, physics explainers',
    params: [
      { key: 'count', label: 'Dice', min: 1, max: 6, step: 1, value: 3 },
      { key: 'size', label: 'Die size', min: 14, max: 32, step: 1, value: 22, unit: 'px' },
      { key: 'bounce', label: 'Bounciness', min: 0.1, max: 0.8, step: 0.05, value: 0.45 },
      { key: 'spin', label: 'Spin', min: 2, max: 30, step: 1, value: 14 },
    ],
    prompt: 'A felt dice table seen from slightly above with {count} cream dice of {size} half width, bounciness {bounce}, spin {spin}, the dice tumble in pseudo 3D with visible pips, collide, rock and settle on a face, a big total appears, the user scoops them with the pointer and throws, flat vector style with coral and amber accents on a near-black background.',
    controls: [{ label: 'Roll', fn: L => { if (L.roll) L.roll(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 6, E = 0.5, CE = Math.cos(E), SE = Math.sin(E);
      const x = new Float32Array(MAX), y = new Float32Array(MAX), h = new Float32Array(MAX);
      const vx = new Float32Array(MAX), vy = new Float32Array(MAX), vh = new Float32Array(MAX);
      const wx = new Float32Array(MAX), wy = new Float32Array(MAX), wz = new Float32Array(MAX);
      const R = new Float32Array(MAX * 9), Q = new Float32Array(9), T = new Float32Array(9);
      const order = [0, 1, 2, 3, 4, 5];
      let held = false, mx = W / 2, my = 200, lmx = mx, lmy = my, pvx = 0, pvy = 0, idle = 0, total = 0, flash = 0, n = 0;
      const rnd = EX.rng ? EX.rng(7) : Math.random;
      let Y0 = 40, Y1 = 352;
      for (let i = 0; i < MAX; i++) {
        R[i * 9] = 1; R[i * 9 + 4] = 1; R[i * 9 + 8] = 1;
        x[i] = 140 + i * 70; y[i] = 260; h[i] = 0;
      }
      const throwAll = (fx, fy, dvx, dvy) => {
        n = L.p.count | 0;
        const sp = L.p.spin;
        for (let i = 0; i < n; i++) {
          x[i] = fx + (rnd() - 0.5) * 40; y[i] = fy + (rnd() - 0.5) * 40; h[i] = 70 + rnd() * 30;
          vx[i] = dvx * (0.8 + rnd() * 0.4) + (rnd() - 0.5) * 80; vy[i] = dvy * (0.8 + rnd() * 0.4) + (rnd() - 0.5) * 80; vh[i] = 250 + rnd() * 250;
          wx[i] = (rnd() - 0.5) * sp * 2; wy[i] = (rnd() - 0.5) * sp * 2; wz[i] = (rnd() - 0.5) * sp;
        }
        idle = 0; total = 0;
      };
      L.roll = () => throwAll(60, 120 + rnd() * 150, 330 + rnd() * 160, (rnd() - 0.5) * 240);
      L.roll();
      stage.addEventListener('pointerdown', e => {
        [mx, my] = at(stage, e); lmx = mx; lmy = my; pvx = 0; pvy = 0; held = true; n = L.p.count | 0; total = 0;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => { [mx, my] = at(stage, e); });
      const up = () => {
        if (!held) return; held = false;
        let sx = pvx, sy = pvy; const s = Math.hypot(sx, sy);
        if (s < 250) { const a = rnd() * 6.28; sx = Math.cos(a) * 350; sy = Math.sin(a) * 250; }
        const k = Math.min(1, 1400 / Math.max(1, Math.hypot(sx, sy)));
        for (let i = 0; i < n; i++) {
          vx[i] = sx * k * (0.85 + rnd() * 0.3) + (rnd() - 0.5) * 60; vy[i] = sy / CE * k * (0.85 + rnd() * 0.3) + (rnd() - 0.5) * 60;
          vh[i] = 200 + rnd() * 200; wx[i] += (rnd() - 0.5) * L.p.spin; wy[i] += (rnd() - 0.5) * L.p.spin;
        }
        idle = 0;
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      const rotate = (i, d) => {
        const a = Math.hypot(wx[i], wy[i], wz[i]) * d; if (a < 1e-6) return;
        const il = d / a, kx = wx[i] * il, ky = wy[i] * il, kz = wz[i] * il, c = Math.cos(a), s = Math.sin(a), t = 1 - c;
        Q[0] = c + kx * kx * t; Q[1] = kx * ky * t - kz * s; Q[2] = kx * kz * t + ky * s;
        Q[3] = ky * kx * t + kz * s; Q[4] = c + ky * ky * t; Q[5] = ky * kz * t - kx * s;
        Q[6] = kz * kx * t - ky * s; Q[7] = kz * ky * t + kx * s; Q[8] = c + kz * kz * t;
        const o = i * 9;
        for (let r = 0; r < 3; r++) for (let cc = 0; cc < 3; cc++) T[r * 3 + cc] = Q[r * 3] * R[o + cc] + Q[r * 3 + 1] * R[o + 3 + cc] + Q[r * 3 + 2] * R[o + 6 + cc];
        // Gram-Schmidt on columns
        let ax = T[0], ay = T[3], az = T[6], l = Math.hypot(ax, ay, az); ax /= l; ay /= l; az /= l;
        let bx = T[1], by = T[4], bz = T[7]; const dp = ax * bx + ay * by + az * bz; bx -= dp * ax; by -= dp * ay; bz -= dp * az;
        l = Math.hypot(bx, by, bz); bx /= l; by /= l; bz /= l;
        R[o] = ax; R[o + 3] = ay; R[o + 6] = az; R[o + 1] = bx; R[o + 4] = by; R[o + 7] = bz;
        R[o + 2] = ay * bz - az * by; R[o + 5] = az * bx - ax * bz; R[o + 8] = ax * by - ay * bx;
      };
      const upFace = i => {
        const o = i * 9; let best = 0, bi = 0;
        for (let c = 0; c < 3; c++) { const z = R[o + 6 + c]; if (Math.abs(z) > Math.abs(best)) { best = z; bi = c; } }
        return bi * 2 + (best < 0 ? 1 : 0);
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05), s = L.p.size, bo = L.p.bounce;
        Y0 = (12 + s * 1.7) / CE; Y1 = (H - 8 - s * 1.7) / CE;
        if (held) { pvx += ((mx - lmx) / Math.max(d, 1e-3) - pvx) * 0.35; pvy += ((my - lmy) / Math.max(d, 1e-3) - pvy) * 0.35; lmx = mx; lmy = my; }
        let moving = false;
        for (let i = 0; i < n; i++) {
          if (held) {
            const a = t * 9 + i * 6.283 / n, rr = 10 + n * 4;
            const tx = mx + Math.cos(a) * rr, ty = (my + 40) / CE + Math.sin(a) * rr * 0.6;
            x[i] += (tx - x[i]) * Math.min(1, d * 14); y[i] += (ty - y[i]) * Math.min(1, d * 14); h[i] += (60 - h[i]) * Math.min(1, d * 10);
            wx[i] += (Math.sin(t * 7 + i) * L.p.spin - wx[i]) * d * 4; wy[i] += (Math.cos(t * 6 + i * 2) * L.p.spin - wy[i]) * d * 4;
            vx[i] = 0; vy[i] = 0; vh[i] = 0; rotate(i, d); moving = true; continue;
          }
          vh[i] -= 1800 * d; x[i] += vx[i] * d; y[i] += vy[i] * d; h[i] += vh[i] * d;
          if (x[i] < s * 1.75) { x[i] = s * 1.75; vx[i] = Math.abs(vx[i]) * bo; wz[i] += vy[i] * 0.01; }
          if (x[i] > W - s * 1.75) { x[i] = W - s * 1.75; vx[i] = -Math.abs(vx[i]) * bo; wz[i] -= vy[i] * 0.01; }
          if (y[i] < Y0) { y[i] = Y0; vy[i] = Math.abs(vy[i]) * bo; }
          if (y[i] > Y1) { y[i] = Y1; vy[i] = -Math.abs(vy[i]) * bo; }
          if (h[i] <= 0) {
            h[i] = 0;
            if (vh[i] < -60) { vh[i] = -vh[i] * bo; wx[i] += -vy[i] / s * 0.25 + (rnd() - 0.5) * 3; wy[i] += vx[i] / s * 0.25 + (rnd() - 0.5) * 3; } else vh[i] = 0;
            const f = Math.exp(-d * 2.2); vx[i] *= f; vy[i] *= f;
            const o = i * 9, fi = upFace(i), c = fi >> 1, sg = fi & 1 ? -1 : 1;
            const nx = R[o + c] * sg, ny = R[o + 3 + c] * sg;
            const wf = Math.exp(-d * 3.5);
            wx[i] = wx[i] * wf + ny * 60 * d; wy[i] = wy[i] * wf - nx * 60 * d; wz[i] *= Math.exp(-d * 2);
          } else { vx[i] *= Math.exp(-d * 0.3); vy[i] *= Math.exp(-d * 0.3); }
          rotate(i, d);
          if (h[i] > 0 || Math.hypot(vx[i], vy[i]) > 8 || Math.hypot(wx[i], wy[i], wz[i]) > 0.4) moving = true;
        }
        // die vs die
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          if (Math.abs(h[i] - h[j]) > s * 2) continue;
          const dx = x[j] - x[i], dy = y[j] - y[i], dd = Math.hypot(dx, dy) || 1, m = s * 2.3;
          if (dd < m) {
            const ux = dx / dd, uy = dy / dd, push = (m - dd) / 2;
            x[i] -= ux * push; y[i] -= uy * push; x[j] += ux * push; y[j] += uy * push;
            const rv = (vx[j] - vx[i]) * ux + (vy[j] - vy[i]) * uy;
            if (rv < 0) { const im = -rv * (0.5 + bo * 0.5); vx[i] -= ux * im; vy[i] -= uy * im; vx[j] += ux * im; vy[j] += uy * im; wz[i] += im * 0.02; wz[j] -= im * 0.02; }
          }
        }
        if (!moving && !held) {
          if (idle === 0) { total = 0; for (let i = 0; i < n; i++) total += FACE[upFace(i)]; flash = 1; }
          idle += d;
          if (idle > 3.2) L.roll();
        } else idle = 0;
        if ((L.p.count | 0) !== n && !held && !moving) L.roll();
        flash = Math.max(0, flash - d * 1.5);

        felt(g);
        g.strokeStyle = C.navy; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, H - 12);
        if (total && !held) {
          g.globalAlpha = Math.min(1, idle * 3) * 0.9; g.fillStyle = C.amber; g.textAlign = 'right'; g.textBaseline = 'top';
          g.font = `bold ${54 + flash * 20}px system-ui, sans-serif`; g.fillText(String(total), W - 22, 16);
          g.globalAlpha = 0.6; g.font = '16px system-ui, sans-serif'; g.fillStyle = C.cream; g.fillText('total', W - 22, 78 + flash * 20); g.globalAlpha = 1;
        }
        for (let i = 0; i < n; i++) order[i] = i;
        const ord = order.slice(0, n).sort((a, b) => y[a] - y[b]);
        // shadows
        for (let k = 0; k < n; k++) {
          const i = ord[k]; g.globalAlpha = Math.max(0.08, 0.4 - h[i] * 0.003); g.fillStyle = '#000';
          g.beginPath(); g.ellipse(x[i] + h[i] * 0.25, y[i] * CE + s * 0.5, s * 1.5, s * 1.1, 0, 0, 6.283); g.fill();
        }
        g.globalAlpha = 1;
        for (let k = 0; k < n; k++) {
          const i = ord[k], o = i * 9, sc = s * (1 + h[i] * 0.004), cx = x[i], cy = y[i] * CE - h[i] * SE - h[i] * 0.3;
          for (let c = 0; c < 3; c++) for (let sg = 1; sg >= -1; sg -= 2) {
            const nX = R[o + c] * sg, nY = R[o + 3 + c] * sg, nZ = R[o + 6 + c] * sg;
            const vz = nY * SE + nZ * CE; if (vz <= 0.01) continue;
            const u = (c + 1) % 3, v = (c + 2) % 3;
            const fx = cx + sc * nX, fy = cy + sc * (nY * CE - nZ * SE);
            g.setTransform(1, 0, 0, 1, 0, 0);
            const ux = sc * R[o + u], uy = sc * (R[o + 3 + u] * CE - R[o + 6 + u] * SE), qx = sc * R[o + v], qy = sc * (R[o + 3 + v] * CE - R[o + 6 + v] * SE);
            const sx = stage.width / W, sy = stage.height / H;
            g.setTransform(ux * sx, uy * sy, qx * sx, qy * sy, fx * sx, fy * sy);
            const lit = 0.55 + 0.45 * Math.max(0, nZ * 0.8 - nX * 0.3 - nY * 0.3);
            g.fillStyle = C.cream; g.globalAlpha = 1;
            g.beginPath(); g.rect(-1, -1, 2, 2); g.fill();
            g.fillStyle = '#000'; g.globalAlpha = 1 - lit; g.fill(); g.globalAlpha = 1;
            const val = FACE[c * 2 + (sg < 0 ? 1 : 0)], pips = PIPS[val];
            g.fillStyle = val === 1 ? C.coral : C.navy;
            for (let p = 0; p < pips.length; p++) { g.beginPath(); g.arc(pips[p][0], pips[p][1], val === 1 ? 0.32 : 0.19, 0, 6.283); g.fill(); }
          }
          g.setTransform(stage.width / W, 0, 0, stage.height / H, 0, 0);
        }
        g.setTransform(stage.width / W, 0, 0, stage.height / H, 0, 0);
        hint(g, held ? 'shake, then let go while moving to throw' : 'press to scoop the dice, drag and release to throw');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4table-coin-flick', title: 'Coin you flick that lands heads or tails', aka: 'coin flip, coin toss, spinning coin, Euler disk wobble, heads or tails, flip a coin toy', tool: 'Canvas 2D + projected disc', runs: 'CPU',
    notice: 'A coin leaps off the table, spins end over end in 3D, bounces, rattles on its edge and settles on heads or tails while a tally counts the results. The coin is a disc whose flip angle sets how squashed the ellipse looks and which face the camera sees, and after landing the wobble speeds up and shrinks like a real spinning coin. Flick upward on the stage to toss it; a faster flick throws it higher with more spin.',
    use: 'decision widgets, game feel prototypes, probability explainers, loading toys',
    params: [
      { key: 'power', label: 'Toss power', min: 0.4, max: 1.6, step: 0.05, value: 1 },
      { key: 'spin', label: 'Spin', min: 4, max: 40, step: 1, value: 18 },
      { key: 'bounce', label: 'Bounciness', min: 0, max: 0.7, step: 0.05, value: 0.35 },
      { key: 'size', label: 'Coin size', min: 30, max: 80, step: 1, value: 52, unit: 'px' },
    ],
    prompt: 'A single amber coin of radius {size} flicked off a dark table with toss power {power} and spin {spin}, bounciness {bounce}, it spins end over end in pseudo 3D with a visible rim, bounces, rattles in a speeding Euler disk wobble and lands heads or tails, a running tally and a row of result dots, flat vector style in amber, cream and cyan on a near-black background.',
    controls: [{ label: 'Flip', fn: L => { if (L.flip) L.flip(1); } }, { label: 'Reset tally', fn: L => { if (L.resetTally) L.resetTally(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const E = 0.45, FLOOR = 290;
      let cx = W / 2, cy = FLOOR, vx = 0, vy = 0, phi = 0, w = 0, state = 0, wob = 0, wobA = 0, wobT = 0, idle = 0, heads = 0, tails = 0, flash = 0, lastSide = 0;
      let downX = 0, downY = 0, downT = 0, mx = 0, my = 0, down = false;
      const hist = new Int8Array(24); let hn = 0;
      const rnd = EX.rng ? EX.rng(11) : Math.random;
      L.flip = (k, dx) => {
        const p = L.p.power * k;
        vy = -(520 + 260 * p) * Math.min(1.25, p); vx = dx || (rnd() - 0.5) * 120;
        w = L.p.spin * (0.7 + rnd() * 0.6) * Math.min(1.5, k) * (rnd() < 0.5 ? -1 : 1);
        state = 1; idle = 0; wobA = 0;
      };
      L.resetTally = () => { heads = 0; tails = 0; hn = 0; };
      stage.addEventListener('pointerdown', e => { [mx, my] = at(stage, e); downX = mx; downY = my; downT = performance.now(); down = true; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { [mx, my] = at(stage, e); });
      const up = () => {
        if (!down) return; down = false;
        const ms = Math.max(30, performance.now() - downT), dy = downY - my, dx = mx - downX;
        const sp = dy / ms * 1000;
        const k = Math.max(0.6, Math.min(1.8, sp / 900));
        L.flip(k, Math.max(-300, Math.min(300, dx / ms * 300)));
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      L.flip(1);

      const drawCoin = (x, y, r, ph, tilt) => {
        const f = Math.sin(ph + E), uz = Math.cos(ph + E), th = r * 0.16;
        const ry = Math.max(0.6, Math.abs(f) * r);
        g.save(); g.translate(x, y); g.rotate(tilt);
        // rim band
        const off = uz * th * 0.5 * (f >= 0 ? 1 : -1);
        g.fillStyle = '#8a5a10';
        g.beginPath(); g.ellipse(0, off, r, ry, 0, 0, 6.283); g.fill();
        g.fillRect(-r, -off < off ? -off : off, 2 * r, Math.abs(2 * off));
        g.beginPath(); g.ellipse(0, -off, r, ry, 0, 0, 6.283); g.fill();
        // face
        const isH = f >= 0;
        g.translate(0, -off);
        g.fillStyle = isH ? C.amber : '#e09a18';
        g.beginPath(); g.ellipse(0, 0, r, ry, 0, 0, 6.283); g.fill();
        g.strokeStyle = '#8a5a10'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, r * 0.82, ry * 0.82, 0, 0, 6.283); g.stroke();
        if (ry > 2) {
          g.scale(1, ry / r);
          g.fillStyle = '#7a4c0c';
          if (isH) {
            g.beginPath();
            for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i & 1 ? r * 0.25 : r * 0.55; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
            g.closePath(); g.fill();
          } else {
            g.lineWidth = r * 0.1; g.strokeStyle = '#7a4c0c';
            g.beginPath(); g.arc(0, 0, r * 0.42, 0, 6.283); g.stroke();
            g.beginPath(); g.arc(0, 0, r * 0.14, 0, 6.283); g.fill();
          }
        }
        g.restore();
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05), r = L.p.size;
        if (state === 1) {
          vy += 1500 * d; cx += vx * d; cy += vy * d; phi += w * d;
          if (cx < r + 10) { cx = r + 10; vx = Math.abs(vx) * 0.6; }
          if (cx > W - r - 10) { cx = W - r - 10; vx = -Math.abs(vx) * 0.6; }
          const lowest = FLOOR;
          if (cy >= lowest && vy > 0) {
            cy = lowest;
            if (vy > 220 && L.p.bounce > 0.01) { vy = -vy * L.p.bounce; w *= 0.6 + rnd() * 0.3; if (rnd() < 0.5) w = -w; vx *= 0.6; }
            else {
              state = 2; vy = 0; vx = 0;
              const k = Math.round(phi / Math.PI); lastSide = (k % 2 + 2) % 2;
              wob = phi - k * Math.PI; phi = k * Math.PI; wobA = Math.max(0.35, Math.min(1.1, Math.abs(wob) + 0.4)); wobT = 0;
            }
          }
        } else if (state === 2) {
          wobT += d; wobA *= Math.exp(-d * 1.4);
          if (wobA < 0.01) {
            state = 0; wobA = 0; idle = 0; flash = 1;
            if (lastSide === 0) heads++; else tails++;
            hist[hn % 24] = lastSide ? 2 : 1; hn++;
          }
        } else {
          idle += d; if (idle > 1.3 && !down) L.flip(0.8 + rnd() * 0.5);
        }
        flash = Math.max(0, flash - d * 1.2);

        felt(g);
        g.fillStyle = C.navy; g.fillRect(0, FLOOR + 16, W, H - FLOOR - 16);
        // shadow
        const hgt = FLOOR - cy;
        g.globalAlpha = Math.max(0.1, 0.45 - hgt * 0.0015); g.fillStyle = '#000';
        g.beginPath(); g.ellipse(cx, FLOOR + r * Math.sin(E) * 0.6, r * (1 - Math.min(0.5, hgt * 0.001)), r * Math.sin(E) * 0.7, 0, 0, 6.283); g.fill();
        g.globalAlpha = 1;
        let ph = phi, tilt = 0;
        if (state === 2) {
          const fr = 10 + 50 * (1 - wobA);
          ph = phi + wobA * Math.cos(wobT * fr) * 0.6; tilt = wobA * Math.sin(wobT * fr) * 0.15;
        }
        drawCoin(cx, cy - r * 0.15, r, ph, tilt);
        if (state === 0) { const gx = cx + Math.sin(t * 2.2) * r * 0.7, gs = 3 + 3 * Math.abs(Math.sin(t * 4.4)); g.fillStyle = C.cream; g.globalAlpha = 0.8; g.beginPath(); g.moveTo(gx - gs * 2, cy - r * 0.35); g.lineTo(gx, cy - r * 0.35 - gs * 0.6); g.lineTo(gx + gs * 2, cy - r * 0.35); g.lineTo(gx, cy - r * 0.35 + gs * 0.6); g.fill(); g.globalAlpha = 1; }
        // tally
        g.textBaseline = 'top'; g.textAlign = 'left'; g.font = 'bold 22px system-ui, sans-serif';
        g.fillStyle = C.amber; g.fillText('heads ' + heads, 16, 14);
        g.fillStyle = C.cyan; g.fillText('tails ' + tails, 16, 42);
        const tot = heads + tails;
        if (tot) { g.fillStyle = C.cream; g.globalAlpha = 0.6; g.font = '15px system-ui, sans-serif'; g.fillText((100 * heads / tot).toFixed(0) + '% heads', 16, 70); g.globalAlpha = 1; }
        const m = Math.min(hn, 24);
        for (let i = 0; i < m; i++) {
          const v = hist[(hn - m + i) % 24];
          g.fillStyle = v === 1 ? C.amber : C.cyan; g.globalAlpha = 0.35 + 0.65 * (i + 1) / m;
          g.beginPath(); g.arc(W - 20 - (m - 1 - i) * 16, 24, 5.5, 0, 6.283); g.fill();
        }
        g.globalAlpha = 1;
        if (state === 0 && hn) {
          g.globalAlpha = Math.min(1, idle * 4); g.fillStyle = lastSide ? C.cyan : C.amber;
          g.textAlign = 'center'; g.font = `bold ${40 + flash * 16}px system-ui, sans-serif`;
          g.fillText(lastSide ? 'Tails' : 'Heads', W / 2, 70 - flash * 8); g.globalAlpha = 1;
        }
        if (down) { g.strokeStyle = C.coral; g.lineWidth = 3; g.globalAlpha = 0.7; g.beginPath(); g.moveTo(downX, downY); g.lineTo(mx, my); g.stroke(); g.globalAlpha = 1; }
        hint(g, 'flick upward to toss the coin');
      };
    },
  });
})();
