/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Desk toys with real physics you play with: a yo-yo you jerk on its string and a spinning top you flick that precesses and wobbles down (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4desk-yoyo', title: 'Yo-yo on a string', aka: 'yo-yo physics, string tension, rolling unwind, sleeper trick, jerk to return',
    tool: 'Canvas 2D + rolling string dynamics', runs: 'CPU',
    notice: 'A yo-yo drops from a hand, spins up as the string unwinds, sleeps at the bottom and climbs back when the hand tugs. The drop speed comes from string tension and the yo-yo inertia, and a sharp upward pull on a sleeping yo-yo sends its spin back into the string. Drag to move the hand and flick it up to bring the yo-yo home.',
    use: 'physics explainers, playful loaders, game feel prototypes',
    params: [
      { key: 'len', label: 'String length', min: 120, max: 290, step: 5, value: 230, unit: 'px' },
      { key: 'axle', label: 'Drop speed', min: 0.1, max: 0.6, step: 0.01, value: 0.28 },
      { key: 'grip', label: 'Return grip', min: 0.5, max: 1, step: 0.01, value: 0.9 },
    ],
    prompt: 'A yo-yo on a {len} string dropping from a hand, drop speed {axle} of gravity, return grip {grip}, the yo-yo spins up, sleeps at the bottom and climbs back on a tug, motion streaks on the spinning body, flat vector style in coral and cream on a near-black background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const G = 900, R = 24;
      let hx = 320, hy = 40, hvy = 0, pvy = 0, ah = 0;
      let s = 0, sv = 0, ang = 0, yx = 320, yvx = 0, sleep = 0, sleepW = 0, down = false, tx = 320, ty = 40, time = 0, wait = 0.4;
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); tx = x; ty = y; down = true; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { if (!down) return; const [x, y] = at(stage, e); tx = x; ty = y; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (d <= 0) return;
        time += d;
        const Lmax = L.p.len, f = L.p.axle;
        if (!down) {
          // Auto player: hold still, give a little tug while the yo-yo sleeps, then drift back.
          tx = 320 + Math.sin(time * 0.6) * 90;
          ty = 40;
          if (sleep > 0.7) ty = 10;
        }
        ty = Math.max(8, Math.min(H - 40, ty));
        const nx = hx + (tx - hx) * Math.min(1, d * 25), ny = hy + (ty - hy) * Math.min(1, d * 25);
        hvy = (ny - hy) / d;
        ah = Math.max(-6000, Math.min(6000, (hvy - pvy) / d));
        pvy = hvy; hx = nx; hy = ny;
        if (s <= 0 && sv <= 0 && !sleep) {
          s = 0; sv = 0; wait -= d;
          if (wait <= 0 || (down && hvy > 250)) { sv = 140 + Math.max(0, hvy) * 0.4; wait = 0.5; }
        }
        if (sleep) {
          sleep += d;
          sleepW *= Math.exp(-d * 0.35);
          ang += sleepW * d;
          s = Lmax;
          if (hvy < -220 && sleep > 0.12) {
            // A tug feeds the stored spin back into the string; a dead yo-yo gets rewound by the tug.
            const boost = Math.min(1.4, 0.8 + Math.max(0, -hvy) / 900);
            sv = -Math.max(sleepW * 6, Math.sqrt(2 * f * G * Lmax)) * L.p.grip * boost;
            sleep = 0;
          }
        } else if (s > 0 || sv > 0) {
          const a = G - ah;
          const acc = a > 0 ? f * a : a;
          sv += acc * d;
          s += sv * d;
          ang += sv / 6 * d;
          if (s >= Lmax) { s = Lmax; if (sv > 0) { sleep = 1e-3; sleepW = sv / 6; sv = 0; } }
          if (s < 0) { s = 0; sv = 0; wait = 0.6; }
        }
        // Sideways the yo-yo hangs like a pendulum under the hand.
        yvx += (-(yx - hx) * G / (s + 40) - yvx * 1.2) * d;
        yx += yvx * d;
        const yy = hy + s + R + 6;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // String.
        g.strokeStyle = C.cream; g.globalAlpha = 0.8; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(hx, hy); g.lineTo(yx + 4, yy); g.stroke(); g.globalAlpha = 1;
        // Hand ring.
        g.strokeStyle = C.amber; g.lineWidth = 4; g.beginPath(); g.arc(hx, hy - 4, 9, 0, Math.PI * 2); g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.ellipse(hx, hy - 20, 16, 12, 0, 0, Math.PI * 2); g.fill();
        // Yo-yo body with spin marks.
        const spin = Math.abs(sleep ? sleepW : sv / 6);
        g.save(); g.translate(yx, yy);
        g.fillStyle = C.coral; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
        g.strokeStyle = C.cream; g.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
          const a0 = ang + i * Math.PI * 2 / 3;
          g.globalAlpha = Math.max(0.25, 1 - spin / 60);
          g.beginPath(); g.arc(0, 0, R - 7, a0, a0 + 0.5 + Math.min(1.4, spin / 30)); g.stroke();
        }
        g.globalAlpha = 1;
        g.fillStyle = C.bg; g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.arc(0, 0, 3, 0, Math.PI * 2); g.fill();
        g.restore();
        // Readout.
        g.fillStyle = C.cyan; g.globalAlpha = 0.7; g.font = '16px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'top';
        g.fillText(sleep ? 'sleeping, ' + (sleepW * 9.55).toFixed(0) + ' rpm' : Math.abs(sv * 9.55 / 6).toFixed(0) + ' rpm', W - 14, 14);
        g.globalAlpha = 1;
        hint(g, 'drag the hand, flick up to recall');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4desk-top', title: 'Spinning top you flick', aka: 'gyroscope top, precession, nutation wobble, spin decay, toppling top',
    tool: 'Canvas 2D + gyroscopic precession', runs: 'CPU',
    notice: 'A striped top spins on a table, leans, traces circles with its tip and wobbles more and more as friction eats its spin until it topples. Gravity on the tilted body makes the axis precess at a rate that grows as the spin slows, so a slow top sweeps around fast and falls. Swipe across the top to flick more spin into it, or click the table to launch a fresh one there.',
    use: 'physics explainers, playful hero sections, loading toys',
    params: [
      { key: 'spin', label: 'Launch spin', min: 30, max: 120, step: 1, value: 70 },
      { key: 'fric', label: 'Spin friction', min: 0.5, max: 8, step: 0.1, value: 3 },
      { key: 'height', label: 'Body height', min: 40, max: 100, step: 1, value: 72, unit: 'px' },
    ],
    prompt: 'A striped spinning top on a dark table, launch spin {spin}, spin friction {fric}, body height {height}, the axis precesses in widening circles and wobbles before it topples, side view with an elliptical table, flat vector style in amber, cyan and coral on a near-black background.',
    controls: [{ label: 'Spin again', fn: L => { if (L.launch) L.launch(320, 0); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const CX = 320, CY = 250, TRX = 270, TRY = 210, SQ = 0.4, EL = 0.92;
      const NS = 16;
      const rx = new Float32Array(NS + 1), ry = new Float32Array(NS + 1);
      let x = 0, y = 0, vx = 0, vy = 0, w = 0, theta = 0.1, phi = 0, spinA = 0, fallen = 0, rest = 0, time = 0, nut = 0;
      let down = false, px = 0, py = 0, pvx = 0, pvy = 0, lt = 0, hitTop = false, ls = L.p.spin;
      const launch = (lx, ly) => { x = lx; y = ly; vx = 0; vy = 0; w = L.p.spin; theta = 0.12; phi = Math.random() * 6.28; fallen = 0; rest = 0; };
      L.launch = (sx) => launch(sx - CX, 0);
      launch(0, 0);
      const toScreen = (X, Y, Z) => [CX + X, CY + Y * SQ - Z * EL];
      const topScreen = () => {
        const h = L.p.height, ax = Math.sin(theta) * Math.cos(phi), ay = Math.sin(theta) * Math.sin(phi), az = Math.cos(theta);
        return toScreen(x + ax * h, y + ay * h, az * h);
      };
      stage.addEventListener('pointerdown', e => {
        const [sx, sy] = at(stage, e); down = true; px = sx; py = sy; pvx = 0; pvy = 0; lt = performance.now();
        stage.setPointerCapture(e.pointerId);
        const [qx, qy] = topScreen();
        hitTop = Math.hypot(sx - qx, sy - qy) < 60;
      });
      stage.addEventListener('pointermove', e => {
        const [sx, sy] = at(stage, e);
        const now = performance.now(), el = Math.max(1, now - lt) / 1000;
        pvx = (sx - px) / el; pvy = (sy - py) / el;
        if (down && !fallen) {
          const [qx, qy] = topScreen();
          if (Math.hypot(sx - qx, sy - qy) < 55) {
            // Swipe across the top: tangential speed becomes spin, and the push shoves the tip.
            w = Math.min(160, w + Math.abs(pvx) * 0.004);
            vx += pvx * 0.01; vy += pvy * 0.02;
            theta = Math.min(0.9, theta + 0.004);
            hitTop = true;
          }
        }
        px = sx; py = sy; lt = now;
      });
      const up = () => {
        if (down && !hitTop) {
          const X = px - CX, Y = (py - CY) / SQ;
          if ((X / TRX) ** 2 + (Y / TRY) ** 2 < 1) launch(X, Y);
        } else if (down && fallen) launch(x, y);
        down = false;
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', () => { down = false; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const h = L.p.height;
        // Moving the launch spin slider sets the spin of the top that is running now.
        if (L.p.spin !== ls) { ls = L.p.spin; if (!fallen) w = ls; }
        if (!fallen) {
          w = Math.max(0, w - L.p.fric * d * (1 + theta * 2));
          const prec = 2.2 * h / Math.max(4, w);
          phi += prec * d;
          nut += (w * 0.35 + 6) * d;
          spinA += w * d;
          // Slow spin cannot hold the axis up: the lean grows, faster as the spin fades.
          const crit = 26;
          theta += d * (w < crit ? (crit - w) * 0.03 + theta * 0.4 : -0.01 * theta + 0.002);
          theta = Math.max(0.05, theta);
          const lean = theta + Math.sin(nut) * Math.min(0.25, 2.4 / Math.max(6, w)) * theta;
          theta = Math.max(0.05, theta);
          // Tip rolls sideways along the lean, tracing loops on the table.
          vx += (-Math.sin(phi) * lean * w * 0.9 - vx * 1.2) * d;
          vy += (Math.cos(phi) * lean * w * 0.9 - vy * 1.2) * d;
          if (lean > 1.35) { fallen = 1; theta = 1.45; }
          drawTop(lean);
        } else {
          rest += d;
          spinA += w * d; w *= Math.exp(-d * 3);
          phi += w * 0.03 * d;
          vx *= Math.exp(-d * 3); vy *= Math.exp(-d * 3);
          drawTop(theta);
          if (rest > 2.6 && !down) launch((Math.random() - 0.5) * 200, (Math.random() - 0.5) * 120);
        }
        x += vx * d; y += vy * d;
        if ((x / (TRX - 30)) ** 2 + (y / (TRY - 30)) ** 2 > 1) { const k = Math.hypot(x / (TRX - 30), y / (TRY - 30)); x /= k; y /= k; vx *= -0.5; vy *= -0.5; }
      };
      function drawTop(lean) {
        const h = L.p.height, rr = h * 0.78;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.beginPath(); g.ellipse(CX, CY, TRX, TRY * SQ, 0, 0, Math.PI * 2); g.fill();
        // Axis frame.
        const ax = Math.sin(lean) * Math.cos(phi), ay = Math.sin(lean) * Math.sin(phi), az = Math.cos(lean);
        const ux = -Math.sin(phi), uy = Math.cos(phi), uz = 0;
        const vxx = ay * uz - az * uy, vyy = az * ux - ax * uz, vzz = ax * uy - ay * ux;
        const dh = h * 0.6;
        const [sx0, sy0] = toScreen(x, y, 0);
        // Shadow.
        g.fillStyle = '#000'; g.globalAlpha = 0.35; g.beginPath(); g.ellipse(sx0 + ax * dh, sy0 + ay * dh * SQ, rr, rr * SQ, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
        for (let i = 0; i <= NS; i++) {
          const a = spinA + i * Math.PI * 2 / NS, c = Math.cos(a), s = Math.sin(a);
          const X = x + ax * dh + (ux * c + vxx * s) * rr, Y = y + ay * dh + (uy * c + vyy * s) * rr, Z = az * dh + (uz * c + vzz * s) * rr;
          const p = toScreen(X, Y, Z); rx[i] = p[0]; ry[i] = p[1];
        }
        const [cx2, cy2] = toScreen(x + ax * dh, y + ay * dh, az * dh);
        // Cone from the tip to the rim, then the striped disk.
        g.fillStyle = C.amber;
        for (let i = 0; i < NS; i++) { g.beginPath(); g.moveTo(sx0, sy0); g.lineTo(rx[i], ry[i]); g.lineTo(rx[i + 1], ry[i + 1]); g.fill(); }
        for (let i = 0; i < NS; i++) {
          g.fillStyle = i % 4 === 0 ? C.coral : i % 2 ? C.cyan : C.violet;
          g.beginPath(); g.moveTo(cx2, cy2); g.lineTo(rx[i], ry[i]); g.lineTo(rx[i + 1], ry[i + 1]); g.closePath(); g.fill();
        }
        // Stem.
        const [sx1, sy1] = toScreen(x + ax * h * 1.05, y + ay * h * 1.05, az * h * 1.05);
        g.strokeStyle = C.cream; g.lineWidth = 6; g.lineCap = 'round';
        g.beginPath(); g.moveTo(cx2, cy2); g.lineTo(sx1, sy1); g.stroke();
        g.fillStyle = C.cyan; g.globalAlpha = 0.7; g.font = '16px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'top';
        g.fillText(fallen ? 'toppled' : 'spin ' + (w * 9.55).toFixed(0) + ' rpm, lean ' + (lean * 57.3).toFixed(0) + ' deg', W - 14, 14);
        g.globalAlpha = 1;
        hint(g, fallen ? 'click to spin it again' : 'swipe across the top to flick it');
      }
    },
  });
})();
