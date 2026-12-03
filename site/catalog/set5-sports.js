/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground sports toys: a basketball you flick at a hoop with a Verlet net, and a mini golf putt on a sloped green (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 10); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4sport-hoop-flick', title: 'Flick a basketball', aka: 'basketball hoop toy, free throw, backspin shot, rim bounce, swish net, Verlet net', tool: 'Canvas 2D + Verlet net', runs: 'CPU',
    notice: 'A ball arcs at a hoop, rattles off the rim or the backboard, and whips the net when it drops through. The ball is one circle with spin: each contact turns part of the spin into sideways speed, so backspin makes it check up and die on the rim. Grab the ball anywhere, then flick and let go to shoot it yourself.',
    use: 'game feel prototypes, sports app hero sections, physics explainers about spin and bounce',
    params: [
      { key: 'gravity', label: 'Gravity', min: 400, max: 1600, step: 50, value: 900 },
      { key: 'bounce', label: 'Bounce', min: 0.3, max: 0.9, step: 0.05, value: 0.7 },
      { key: 'spin', label: 'Backspin', min: 0, max: 24, step: 1, value: 9 },
    ],
    prompt: 'Side view of a basketball flicked in a high arc at a hoop: gravity {gravity}, bounce {bounce}, backspin {spin} so the ball checks up when it lands, bounces off a coral rim and a cream backboard, and a rope net that whips and settles when the ball drops through, flat vector style in amber, coral and cream on a near-black background.',
    controls: [{ label: 'Auto shot', fn: L => { if (L.shoot) L.shoot(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const R = 16, RX0 = 456, RX1 = 524, RY = 150, BX = 532, FLOOR = 326;
      const NC = 7, NR = 5, NN = NC * NR, MC = 64, TR = 16;
      const nx = new Float32Array(NN), ny = new Float32Array(NN), nox = new Float32Array(NN), noy = new Float32Array(NN), nrx = new Float32Array(NN), nry = new Float32Array(NN);
      const ca = new Int16Array(MC), cb = new Int16Array(MC), cl = new Float32Array(MC);
      const tx = new Float32Array(TR), ty = new Float32Array(TR);
      const rnd = EX.rng(41);
      let nc = 0, ti = 0, x = 120, y = 250, vx = 0, vy = 0, ang = 0, w = 0;
      let held = false, mx = 0, my = 0, lastTouch = -99, time = 0, shotAt = -9, made = 0, shots = 0, flash = 0, scored = false;
      for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
        const i = r * NC + c, taper = 1 - 0.42 * r / (NR - 1);
        nx[i] = (RX0 + RX1) / 2 + (c / (NC - 1) - 0.5) * (RX1 - RX0) * taper; ny[i] = RY + r * 12;
        nox[i] = nx[i]; noy[i] = ny[i]; nrx[i] = nx[i]; nry[i] = ny[i];
      }
      const con = (a, b) => { ca[nc] = a; cb[nc] = b; cl[nc] = Math.hypot(nx[b] - nx[a], ny[b] - ny[a]); nc++; };
      for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
        const i = r * NC + c;
        if (r > 0 && c < NC - 1) con(i, i + 1);
        if (r < NR - 1) con(i, i + NC);
      }
      for (let i = 0; i < TR; i++) { tx[i] = x; ty[i] = y; }
      const launch = () => {
        x = 70 + rnd() * 250; y = 190 + rnd() * 100;
        const G = L.p.gravity, T = (1 + rnd() * 0.2) * Math.sqrt(900 / G);
        const ax = (RX0 + RX1) / 2 + (rnd() - 0.5) * 72;
        vx = (ax - x) / T; vy = (RY - y) / T - 0.5 * G * T;
        w = -L.p.spin; shotAt = time; shots++; scored = false;
        for (let i = 0; i < TR; i++) { tx[i] = x; ty[i] = y; }
      };
      L.shoot = () => { held = false; lastTouch = -99; launch(); };
      /** Ball against a round obstacle at (cx, cy) with radius rad. */
      const hit = (cx, cy, rad, e) => {
        const dx = x - cx, dy = y - cy, dd = Math.hypot(dx, dy), m = R + rad;
        if (dd >= m || dd < 1e-6) return;
        const ux = dx / dd, uy = dy / dd;
        x = cx + ux * m; y = cy + uy * m;
        const vn = vx * ux + vy * uy;
        if (vn >= 0) return;
        vx -= (1 + e) * vn * ux; vy -= (1 + e) * vn * uy;
        const sx = -uy, sy = ux, j = -0.35 * (vx * sx + vy * sy - w * R);
        vx += j * sx; vy += j * sy; w -= j * 1.5 / R;
      };
      stage.addEventListener('pointerdown', e => {
        const p = at(stage, e); mx = p[0]; my = p[1]; held = true; lastTouch = time; vx = 0; vy = 0;
        x = mx; y = Math.min(my, FLOOR - R);
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => { if (!held) return; const p = at(stage, e); mx = p[0]; my = p[1]; lastTouch = time; });
      const up = () => {
        if (!held) return;
        held = false; lastTouch = time; shotAt = time; shots++; scored = false;
        const sp = Math.hypot(vx, vy); if (sp > 1500) { vx *= 1500 / sp; vy *= 1500 / sp; }
        w = -L.p.spin * (vx < 0 ? -1 : 1);
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const G = L.p.gravity, e = L.p.bounce;
        if (!held && time - lastTouch > 5 && time - shotAt > 3.4) launch();
        if (held) {
          const gx = Math.max(R, Math.min(W - R, mx)), gy = Math.max(-40, Math.min(FLOOR - R, my));
          if (d > 0) { vx += ((gx - x) / d - vx) * 0.4; vy += ((gy - y) / d - vy) * 0.4; }
          x = gx; y = gy; ang += vx * d / R * 0.3;
        } else {
          const SUB = 4, h = d / SUB;
          for (let s = 0; s < SUB; s++) {
            const y0 = y;
            vy += G * h; x += vx * h; y += vy * h; ang += w * h;
            if (!scored && y0 < RY && y >= RY && vy > 0 && x > RX0 + 5 && x < RX1 - 5) { scored = true; made++; flash = 1; }
            hit(RX0, RY, 3, e * 0.75);
            hit(RX1, RY, 3, e * 0.75);
            hit(BX + 3, Math.max(68, Math.min(174, y)), 3, e * 0.85);
            if (y > FLOOR - R) {
              hit(x, FLOOR + 4000, 4000, e);
              if (Math.abs(vy) < 40) { vy = 0; vx *= 1 - 1.2 * h; w += (vx / R - w) * Math.min(1, 6 * h); }
            }
            if (x < R) { x = R; vx = Math.abs(vx) * e; }
            if (x > W - R) { x = W - R; vx = -Math.abs(vx) * e; }
          }
        }
        // net: Verlet points, the top row is tied to the rim, the ball drags the rest along, and a weak pull to the rest shape undoes folds
        for (let i = NC; i < NN; i++) {
          const ax = (nx[i] - nox[i]) * 0.95, ay = (ny[i] - noy[i]) * 0.95;
          nox[i] = nx[i]; noy[i] = ny[i];
          nx[i] += ax + (nrx[i] - nx[i]) * 2.5 * d; ny[i] += ay + 500 * d * d + (nry[i] - ny[i]) * 2.5 * d;
          const dx = nx[i] - x, dy = ny[i] - y;
          if (dx * dx + dy * dy < R * R) { nx[i] += vx * d * 0.7; ny[i] += vy * d * 0.7; if (!held) { vx *= 1 - 0.25 * d; vy *= 1 - 0.2 * d; } }
        }
        for (let it = 0; it < 6; it++) for (let c = 0; c < nc; c++) {
          const a = ca[c], b = cb[c], dx = nx[b] - nx[a], dy = ny[b] - ny[a], dd = Math.hypot(dx, dy) || 1e-6, k = (dd - cl[c]) / dd * 0.5;
          if (a >= NC) { nx[a] += dx * k; ny[a] += dy * k; }
          if (b >= NC) { nx[b] -= dx * k; ny[b] -= dy * k; }
        }
        ti = (ti + 1) % TR; tx[ti] = x; ty[ti] = y;
        flash = Math.max(0, flash - d * 0.9);

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.strokeStyle = C.navy; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(0, FLOOR + 1); g.lineTo(W, FLOOR + 1); g.stroke();
        g.beginPath(); g.arc(170, FLOOR + 1, 60, Math.PI, 0); g.stroke();
        g.fillStyle = C.navy; g.fillRect(BX + 12, 120, 9, FLOOR - 120); g.fillRect(BX + 6, 128, 8, 6);
        g.fillStyle = C.cream; g.fillRect(BX, 64, 6, 114);
        // trail
        g.fillStyle = C.amber;
        for (let i = 1; i < TR; i++) { const k = (ti + 1 + i) % TR, a = i / TR; g.globalAlpha = a * 0.22; g.beginPath(); g.arc(tx[k], ty[k], R * (0.3 + a * 0.6), 0, 6.283); g.fill(); }
        g.globalAlpha = 1;
        // back half of the rim, then the ball, then the net and the front of the rim
        g.strokeStyle = C.coral; g.lineWidth = 5; g.beginPath(); g.moveTo(RX0, RY); g.lineTo(BX, RY); g.stroke();
        g.save(); g.translate(x, y); g.rotate(ang);
        g.fillStyle = C.amber; g.beginPath(); g.arc(0, 0, R, 0, 6.283); g.fill();
        g.strokeStyle = C.bg; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(-R, 0); g.lineTo(R, 0); g.moveTo(0, -R); g.lineTo(0, R); g.stroke();
        g.beginPath(); g.arc(-R * 1.25, 0, R * 0.95, -0.9, 0.9); g.stroke();
        g.beginPath(); g.arc(R * 1.25, 0, R * 0.95, Math.PI - 0.9, Math.PI + 0.9); g.stroke();
        g.restore();
        g.strokeStyle = C.cream; g.lineWidth = 1.5; g.globalAlpha = 0.8; g.beginPath();
        for (let c = 0; c < nc; c++) { g.moveTo(nx[ca[c]], ny[ca[c]]); g.lineTo(nx[cb[c]], ny[cb[c]]); }
        g.stroke(); g.globalAlpha = 1;
        g.fillStyle = C.coral; g.beginPath(); g.arc(RX0, RY, 3.5, 0, 6.283); g.fill();
        // score
        g.fillStyle = C.cream; g.globalAlpha = 0.85; g.font = '600 20px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('made ' + made + ' of ' + shots, 16, 32); g.globalAlpha = 1;
        if (flash > 0) {
          g.globalAlpha = Math.min(1, flash * 2); g.fillStyle = C.green; g.font = '700 30px system-ui, sans-serif'; g.textAlign = 'center';
          g.fillText('swish', (RX0 + RX1) / 2, RY - 30 - (1 - flash) * 30); g.globalAlpha = 1;
        }
        hint(g, 'grab the ball, flick it at the hoop');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4sport-mini-putt', title: 'Mini golf on a sloped green', aka: 'putting green, mini golf putt, breaking putt, slingshot aim, slope field, reading the green', tool: 'Canvas 2D + height field', runs: 'CPU',
    notice: 'A golf ball rolls over a green with hills and hollows: brighter grass is higher, and the small moving dashes show which way is downhill. The green is a height function, the ball speeds up along its downhill gradient and loses speed to rolling friction, so every putt curves. Drag back anywhere to aim (the dots show the predicted path), then let go to putt.',
    use: 'casual game prototypes, explainers about gradients and friction, playful landing pages',
    params: [
      { key: 'slope', label: 'Slope', min: 0, max: 2.5, step: 0.1, value: 1 },
      { key: 'friction', label: 'Friction', min: 40, max: 260, step: 10, value: 100 },
      { key: 'power', label: 'Max power', min: 300, max: 900, step: 20, value: 560 },
      { key: 'hole', label: 'Hole size', min: 8, max: 22, step: 1, value: 12 },
    ],
    prompt: 'Top-down mini golf on a rolling green: slope strength {slope}, rolling friction {friction}, top putt speed {power}, hole radius {hole}. A cream ball is pulled back like a slingshot, a dotted line shows its curving path, it bends across the hills, bounces off round coral bumpers and drops into a hole with a waving coral flag. Flat vector style, green shades on a near-black background.',
    controls: [{ label: 'Next hole', fn: L => { if (L.next) L.next(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const X0 = 22, Y0 = 20, X1 = 618, Y1 = 320, BR = 7, K = 7000, FS = 1 / 120, NM = 70;
      const hAt = (x, y) => 0.9 * Math.sin(x * 0.012 + 0.6) * Math.cos(y * 0.017 - 0.4) + 0.7 * Math.exp(-((x - 430) ** 2 + (y - 110) ** 2) / 9000) - 0.6 * Math.exp(-((x - 200) ** 2 + (y - 250) ** 2) / 12000);
      const bump = [[330, 185, 16], [505, 245, 13], [175, 105, 13]];
      const spots = [[540, 150], [110, 80], [560, 275], [300, 62], [84, 270], [420, 285]];
      const ball = { x: 110, y: 190, vx: 0, vy: 0 }, ghost = { x: 0, y: 0, vx: 0, vy: 0 };
      const fx = new Float32Array(NM), fy = new Float32Array(NM), fl = new Float32Array(NM);
      const rnd = EX.rng(77);
      let hi = 0, hx = spots[0][0], hy = spots[0][1], holes = 0, strokes = 0, sunk = 0, time = 0, acc = 0;
      let aim = false, sx = 0, sy = 0, cx = 0, cy = 0, lastTouch = -99, restT = 0, moveT = 0, autoT = -1, aa = 0, ap = 0.6;
      for (let i = 0; i < NM; i++) { fx[i] = X0 + rnd() * (X1 - X0); fy[i] = Y0 + rnd() * (Y1 - Y0); fl[i] = rnd(); }
      // the green is painted once: brighter cells are higher
      const bgc = document.createElement('canvas'); bgc.width = W; bgc.height = H;
      const bg = bgc.getContext('2d');
      bg.fillStyle = C.bg; bg.fillRect(0, 0, W, H);
      bg.fillStyle = C.navy; bg.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      bg.fillStyle = C.green;
      for (let yy = Y0; yy < Y1; yy += 4) for (let xx = X0; xx < X1; xx += 4) {
        const hh = hAt(xx + 2, yy + 2), band = Math.abs(((hh * 4) % 1 + 1) % 1 - 0.5) < 0.06 ? 0.08 : 0;
        bg.globalAlpha = Math.max(0.1, Math.min(0.85, 0.42 + hh * 0.26 + band)); bg.fillRect(xx, yy, 4, 4);
      }
      bg.globalAlpha = 0.6; bg.strokeStyle = C.cream; bg.lineWidth = 3; bg.strokeRect(X0, Y0, X1 - X0, Y1 - Y0); bg.globalAlpha = 1;
      /** Advances a ball by h seconds. Returns 1 when it drops into the hole. */
      const step = (o, h) => {
        const gx = (hAt(o.x + 1, o.y) - hAt(o.x - 1, o.y)) * 0.5, gy = (hAt(o.x, o.y + 1) - hAt(o.x, o.y - 1)) * 0.5;
        const ax = -gx * K * L.p.slope, ay = -gy * K * L.p.slope, fr = L.p.friction;
        let sp = Math.hypot(o.vx, o.vy);
        if (sp < 5 && Math.hypot(ax, ay) < fr) { o.vx = 0; o.vy = 0; return Math.hypot(o.x - hx, o.y - hy) < L.p.hole ? 1 : 0; }
        o.vx += ax * h; o.vy += ay * h;
        sp = Math.hypot(o.vx, o.vy);
        if (sp > 0) { const k = Math.max(0, sp - fr * h) / sp; o.vx *= k; o.vy *= k; }
        o.x += o.vx * h; o.y += o.vy * h;
        if (o.x < X0 + BR) { o.x = X0 + BR; o.vx = Math.abs(o.vx) * 0.7; }
        if (o.x > X1 - BR) { o.x = X1 - BR; o.vx = -Math.abs(o.vx) * 0.7; }
        if (o.y < Y0 + BR) { o.y = Y0 + BR; o.vy = Math.abs(o.vy) * 0.7; }
        if (o.y > Y1 - BR) { o.y = Y1 - BR; o.vy = -Math.abs(o.vy) * 0.7; }
        for (let i = 0; i < bump.length; i++) {
          const b = bump[i], dx = o.x - b[0], dy = o.y - b[1], dd = Math.hypot(dx, dy), m = b[2] + BR;
          if (dd >= m || dd < 1e-6) continue;
          const ux = dx / dd, uy = dy / dd, vn = o.vx * ux + o.vy * uy;
          o.x = b[0] + ux * m; o.y = b[1] + uy * m;
          if (vn < 0) { o.vx -= 1.9 * vn * ux; o.vy -= 1.9 * vn * uy; }
        }
        const hr = L.p.hole, hdx = hx - o.x, hdy = hy - o.y, dh = Math.hypot(hdx, hdy);
        if (dh < hr) {
          if (sp < 110 + hr * 16) return 1;
          o.vx += hdx / (dh || 1) * 900 * h; o.vy += hdy / (dh || 1) * 900 * h;
        }
        return 0;
      };
      /** Tries a fan of putts on the ghost ball and keeps the best one for the auto player. */
      const plan = () => {
        const base = Math.atan2(hy - ball.y, hx - ball.x), pw = L.p.power;
        let best = 1e9;
        for (let i = -5; i <= 5; i++) for (let j = 0; j < 5; j++) {
          const a = base + i * 0.1, p = 0.32 + j * 0.17;
          ghost.x = ball.x; ghost.y = ball.y; ghost.vx = Math.cos(a) * pw * p; ghost.vy = Math.sin(a) * pw * p;
          let sc = 0;
          for (let s = 0; s < 600; s++) { if (step(ghost, FS)) { sc = -1 + p * 0.1; break; } if (ghost.vx === 0 && ghost.vy === 0) break; }
          if (sc === 0) sc = Math.hypot(ghost.x - hx, ghost.y - hy);
          if (sc < best) { best = sc; aa = a; ap = p; }
        }
        aa += (rnd() - 0.5) * 0.04;
      };
      const shoot = (vx, vy) => { ball.vx = vx; ball.vy = vy; strokes++; moveT = 0; restT = 0; };
      const nextHole = () => {
        const ox = hx, oy = hy;
        hi = (hi + 1) % spots.length; hx = spots[hi][0]; hy = spots[hi][1];
        ball.x = ox; ball.y = oy; ball.vx = 0; ball.vy = 0; sunk = 0; strokes = 0; autoT = -1; restT = 0;
      };
      L.next = nextHole;
      stage.addEventListener('pointerdown', e => {
        const p = at(stage, e); sx = cx = p[0]; sy = cy = p[1]; aim = true; lastTouch = time; autoT = -1;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => { if (!aim) return; const p = at(stage, e); cx = p[0]; cy = p[1]; lastTouch = time; });
      const up = () => {
        if (!aim) return;
        aim = false; lastTouch = time;
        const dx = sx - cx, dy = sy - cy, len = Math.hypot(dx, dy);
        if (len > 6 && sunk <= 0) { const v = L.p.power * Math.min(1, len / 130) / len; shoot(dx * v, dy * v); }
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      /** Draws the pull-back band and the predicted path for a putt with velocity (vx, vy). */
      const preview = (vx, vy, pull) => {
        const sp = Math.hypot(vx, vy) || 1;
        g.strokeStyle = C.cream; g.lineWidth = 3; g.lineCap = 'round'; g.globalAlpha = 0.8;
        g.beginPath(); g.moveTo(ball.x, ball.y); g.lineTo(ball.x - vx / sp * pull, ball.y - vy / sp * pull); g.stroke();
        g.beginPath(); g.arc(ball.x - vx / sp * pull, ball.y - vy / sp * pull, 5, 0, 6.283); g.stroke();
        ghost.x = ball.x; ghost.y = ball.y; ghost.vx = vx; ghost.vy = vy;
        g.fillStyle = C.amber;
        for (let s = 1; s <= 300; s++) {
          if (step(ghost, FS)) break;
          if (ghost.vx === 0 && ghost.vy === 0) break;
          if (s % 10 === 0) { g.globalAlpha = 0.9 - s / 300 * 0.7; g.beginPath(); g.arc(ghost.x, ghost.y, 2.6, 0, 6.283); g.fill(); }
        }
        g.globalAlpha = 1;
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if (sunk > 0) { sunk -= d; if (sunk <= 0) { holes++; nextHole(); } }
        else {
          acc = Math.min(acc + d, 0.1);
          while (acc >= FS) { acc -= FS; if (step(ball, FS)) { sunk = 1.1; ball.vx = 0; ball.vy = 0; break; } }
        }
        const moving = ball.vx !== 0 || ball.vy !== 0;
        if (moving) { moveT += d; restT = 0; } else { restT += d; moveT = 0; }
        const idle = time - lastTouch > 5;
        if (idle && !aim && sunk <= 0 && autoT < 0 && (restT > 0.6 || moveT > 7)) { plan(); autoT = 0; }
        if (autoT >= 0) {
          autoT += d;
          if (!idle || aim || sunk > 0) autoT = -1;
          else if (autoT > 1) { shoot(Math.cos(aa) * L.p.power * ap, Math.sin(aa) * L.p.power * ap); autoT = -1; }
        }

        g.drawImage(bgc, 0, 0);
        // downhill flow marks
        g.strokeStyle = C.cream; g.lineWidth = 1.5; g.lineCap = 'round';
        for (let i = 0; i < NM; i++) {
          const gx = (hAt(fx[i] + 2, fy[i]) - hAt(fx[i] - 2, fy[i])) * 0.25, gy = (hAt(fx[i], fy[i] + 2) - hAt(fx[i], fy[i] - 2)) * 0.25;
          const ux = -gx * 2600 * L.p.slope, uy = -gy * 2600 * L.p.slope;
          fx[i] += ux * d; fy[i] += uy * d; fl[i] -= d * 0.4;
          if (fl[i] <= 0 || fx[i] < X0 + 4 || fx[i] > X1 - 4 || fy[i] < Y0 + 4 || fy[i] > Y1 - 4) { fx[i] = X0 + 6 + rnd() * (X1 - X0 - 12); fy[i] = Y0 + 6 + rnd() * (Y1 - Y0 - 12); fl[i] = 1; continue; }
          g.globalAlpha = 0.4 * Math.sin(Math.PI * fl[i]);
          g.beginPath(); g.moveTo(fx[i], fy[i]); g.lineTo(fx[i] - ux * 0.3 - 0.5, fy[i] - uy * 0.3); g.stroke();
        }
        g.globalAlpha = 1;
        for (let i = 0; i < bump.length; i++) {
          const b = bump[i];
          g.fillStyle = C.coral; g.beginPath(); g.arc(b[0], b[1], b[2], 0, 6.283); g.fill();
          g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.arc(b[0], b[1], b[2] - 4, 0, 6.283); g.stroke();
        }
        // hole and flag
        const hr = L.p.hole;
        g.fillStyle = C.bg; g.beginPath(); g.arc(hx, hy, hr, 0, 6.283); g.fill();
        g.strokeStyle = C.cream; g.globalAlpha = 0.5; g.lineWidth = 1.5; g.beginPath(); g.arc(hx, hy, hr, 0, 6.283); g.stroke(); g.globalAlpha = 1;
        // ball
        const bs = sunk > 0 ? Math.max(0, (sunk - 0.6) * 2) : 1;
        if (sunk > 0) { ball.x += (hx - ball.x) * Math.min(1, d * 12); ball.y += (hy - ball.y) * Math.min(1, d * 12); }
        if (bs > 0) {
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(ball.x + 2, ball.y + 3, BR * bs, 0, 6.283); g.fill();
          g.fillStyle = C.cream; g.beginPath(); g.arc(ball.x, ball.y, BR * bs, 0, 6.283); g.fill();
        }
        const wave = Math.sin(time * 5) * 4 + (sunk > 0 ? Math.sin(time * 30) * 4 : 0);
        g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx, hy - 40); g.stroke();
        g.fillStyle = C.coral; g.beginPath(); g.moveTo(hx, hy - 40); g.quadraticCurveTo(hx + 12, hy - 38 + wave, hx + 24, hy - 32 + wave * 0.5); g.lineTo(hx, hy - 24); g.fill();
        // aim preview: the player's drag, or the auto player pulling back
        if (aim && sunk <= 0) {
          const dx = sx - cx, dy = sy - cy, len = Math.hypot(dx, dy);
          if (len > 6) { const p = Math.min(1, len / 130), v = L.p.power * p / len; preview(dx * v, dy * v, p * 80); }
        } else if (autoT >= 0) {
          const p = ap * Math.min(1, autoT / 0.7);
          preview(Math.cos(aa) * L.p.power * p, Math.sin(aa) * L.p.power * p, p * 80);
        }
        g.fillStyle = C.cream; g.globalAlpha = 0.9; g.font = '600 18px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
        g.fillText('holes ' + holes + '   strokes ' + strokes, W - 14, H - 10); g.globalAlpha = 1;
        hint(g, 'drag back anywhere to aim, let go to putt');
      };
    },
  });
})();
