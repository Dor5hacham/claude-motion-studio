/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground tilt toys: a marble labyrinth you tilt with the pointer, a room you spin so everything falls to the new floor, and an arcade coin pusher shelf (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 12); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4marble-labyrinth', title: 'Tilt marble labyrinth', aka: 'wooden labyrinth game, ball in a maze, tilt maze, marble holes, rolling ball physics', tool: 'Canvas 2D + own rolling physics', runs: 'CPU',
    notice: 'Marbles roll through a small maze full of holes while the board tilts slowly by itself. The tilt becomes a slope force, friction slows the marbles, and the walls push them back out. Move or drag the pointer toward any side to tip the board that way and steer the marbles into the green goal before they drop into a hole.',
    use: 'game feel prototypes, physics explainers, playful hero sections',
    params: [
      { key: 'marbles', label: 'Marbles', min: 1, max: 6, step: 1, value: 3 },
      { key: 'holes', label: 'Holes', min: 0, max: 10, step: 1, value: 6 },
      { key: 'tilt', label: 'Tilt strength', min: 0.3, max: 2, step: 0.05, value: 1 },
      { key: 'friction', label: 'Friction', min: 0, max: 3, step: 0.1, value: 0.8 },
    ],
    prompt: 'A top-down wooden labyrinth game with {marbles} steel marbles, {holes} holes and a green goal, the board tilting with strength {tilt} toward the cursor and friction {friction}, marbles rolling with soft shadows and dropping into holes, flat vector style in cream, amber and cyan on a near-black background.',
    controls: [{ label: 'Reset marbles', fn: L => { if (L.reset) L.reset(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const BX = 120, BY = 22, BW = 400, BH = 300, R = 9, MAXM = 6;
      // walls as x, y, w, h in board space
      const walls = [
        [0, 0, BW, 10], [0, BH - 10, BW, 10], [0, 0, 10, BH], [BW - 10, 0, 10, BH],
        [80, 10, 10, 190], [160, 100, 10, 190], [240, 10, 10, 120], [240, 190, 90, 10], [320, 80, 10, 120],
      ];
      const holeSpots = [[45, 150], [125, 60], [125, 260], [205, 150], [200, 40], [285, 90], [285, 250], [365, 40], [365, 150], [200, 265]];
      const GX = 365, GY = 255, SX = 45, SY = 40;
      const x = new Float32Array(MAXM), y = new Float32Array(MAXM), vx = new Float32Array(MAXM), vy = new Float32Array(MAXM), fall = new Float32Array(MAXM);
      let tx = 0, ty = 0, aimX = 0, aimY = 0, hover = 0, time = 0, score = 0, lost = 0, flash = 0;
      const spawn = i => { x[i] = SX + (i % 3) * 3; y[i] = SY + ((i / 3) | 0) * 3 + i * 0.5; vx[i] = 0; vy[i] = 0; fall[i] = 0; };
      const reset = () => { for (let i = 0; i < MAXM; i++) spawn(i); score = 0; lost = 0; };
      L.reset = reset;
      reset();
      const aim = e => { const [px, py] = at(stage, e); aimX = Math.max(-1, Math.min(1, (px - (BX + BW / 2)) / (BW / 2))); aimY = Math.max(-1, Math.min(1, (py - (BY + BH / 2)) / (BH / 2))); hover = 3; };
      stage.addEventListener('pointermove', aim);
      stage.addEventListener('pointerdown', e => { aim(e); stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointerleave', () => { hover = 0; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; hover -= d; flash = Math.max(0, flash - d);
        const n = L.p.marbles | 0, nh = L.p.holes | 0;
        let ax = aimX, ay = aimY;
        if (hover <= 0) { ax = Math.sin(time * 0.7) * 0.8 + Math.sin(time * 1.9) * 0.2; ay = Math.cos(time * 0.53) * 0.8; }
        const k = 1 - Math.exp(-d * 6); tx += (ax - tx) * k; ty += (ay - ty) * k;
        const acc = 420 * L.p.tilt, fr = Math.exp(-d * L.p.friction);
        for (let i = 0; i < n; i++) {
          if (fall[i] > 0) { fall[i] += d; if (fall[i] > 0.6) { spawn(i); } continue; }
          const sub = 3, h = d / sub;
          for (let s = 0; s < sub; s++) {
            vx[i] = (vx[i] + tx * acc * h) * Math.pow(fr, 1 / sub); vy[i] = (vy[i] + ty * acc * h) * Math.pow(fr, 1 / sub);
            const sp = Math.hypot(vx[i], vy[i]); if (sp > 600) { vx[i] *= 600 / sp; vy[i] *= 600 / sp; }
            x[i] += vx[i] * h; y[i] += vy[i] * h;
            for (let w = 0; w < walls.length; w++) {
              const [wx, wy, ww, wh] = walls[w];
              const cx = Math.max(wx, Math.min(wx + ww, x[i])), cy = Math.max(wy, Math.min(wy + wh, y[i]));
              const dx = x[i] - cx, dy = y[i] - cy, dd = dx * dx + dy * dy;
              if (dd < R * R && dd > 1e-6) {
                const l = Math.sqrt(dd), nx = dx / l, ny = dy / l; x[i] += nx * (R - l); y[i] += ny * (R - l);
                const vn = vx[i] * nx + vy[i] * ny; if (vn < 0) { vx[i] -= 1.5 * vn * nx; vy[i] -= 1.5 * vn * ny; }
              }
            }
            for (let j = 0; j < n; j++) {
              if (j === i || fall[j] > 0) continue;
              const dx = x[i] - x[j], dy = y[i] - y[j], dd = dx * dx + dy * dy;
              if (dd < 4 * R * R && dd > 1e-6) {
                const l = Math.sqrt(dd), nx = dx / l, ny = dy / l, p = (2 * R - l) / 2;
                x[i] += nx * p; y[i] += ny * p; x[j] -= nx * p; y[j] -= ny * p;
                const rv = (vx[i] - vx[j]) * nx + (vy[i] - vy[j]) * ny;
                if (rv < 0) { vx[i] -= rv * nx; vy[i] -= rv * ny; vx[j] += rv * nx; vy[j] += rv * ny; }
              }
            }
          }
          for (let hI = 0; hI < nh; hI++) { const [hx, hy] = holeSpots[hI]; if ((x[i] - hx) ** 2 + (y[i] - hy) ** 2 < 100) { fall[i] = 0.001; x[i] = hx; y[i] = hy; lost++; break; } }
          if (fall[i] === 0 && (x[i] - GX) ** 2 + (y[i] - GY) ** 2 < 200) { score++; flash = 0.6; spawn(i); }
        }
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.save();
        g.translate(BX, BY);
        // board side faces show tilt
        g.fillStyle = C.navy; g.fillRect(-tx * 8 + 4, -ty * 8 + 6, BW, BH);
        g.fillStyle = '#3a2b1c'; g.fillRect(0, 0, BW, BH);
        g.globalAlpha = 0.12; g.fillStyle = C.amber;
        for (let s = 0; s < 14; s++) g.fillRect(0, s * 22 + 3, BW, 2);
        g.globalAlpha = 1;
        // tilt shading
        const grd = g.createLinearGradient(BW / 2 - tx * 200, BH / 2 - ty * 150, BW / 2 + tx * 200, BH / 2 + ty * 150);
        grd.addColorStop(0, 'rgba(255,240,220,0.10)'); grd.addColorStop(1, 'rgba(0,0,0,0.25)');
        g.fillStyle = grd; g.fillRect(0, 0, BW, BH);
        // start and goal
        g.strokeStyle = C.cyan; g.globalAlpha = 0.5; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.arc(SX, SY, 18, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        g.fillStyle = C.green; g.globalAlpha = 0.35 + flash; g.beginPath(); g.arc(GX, GY, 22, 0, 7); g.fill(); g.globalAlpha = 1;
        g.strokeStyle = C.green; g.lineWidth = 3; g.beginPath(); g.arc(GX, GY, 22 + flash * 30, 0, 7); g.stroke();
        // holes
        for (let hI = 0; hI < nh; hI++) {
          const [hx, hy] = holeSpots[hI];
          g.fillStyle = '#050608'; g.beginPath(); g.arc(hx, hy, 13, 0, 7); g.fill();
          g.strokeStyle = C.coral; g.globalAlpha = 0.6; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 13, 0, 7); g.stroke(); g.globalAlpha = 1;
        }
        // walls
        for (let w = 0; w < walls.length; w++) {
          const [wx, wy, ww, wh] = walls[w];
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(wx + 3 - tx * 2, wy + 4 - ty * 2, ww, wh);
          g.fillStyle = C.amber; g.fillRect(wx, wy, ww, wh);
        }
        // marbles
        for (let i = 0; i < n; i++) {
          const s = fall[i] > 0 ? Math.max(0, 1 - fall[i] / 0.5) : 1;
          if (s <= 0) continue;
          const rr = R * s;
          g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.arc(x[i] + 3 - tx * 3, y[i] + 4 - ty * 3, rr, 0, 7); g.fill();
          const mg = g.createRadialGradient(x[i] - rr * 0.4, y[i] - rr * 0.4, 1, x[i], y[i], rr);
          mg.addColorStop(0, '#ffffff'); mg.addColorStop(0.35, i % 2 ? C.cyan : C.cream); mg.addColorStop(1, C.navy);
          g.fillStyle = mg; g.beginPath(); g.arc(x[i], y[i], rr, 0, 7); g.fill();
        }
        g.restore();
        // tilt gauge
        g.strokeStyle = C.cream; g.globalAlpha = 0.4; g.lineWidth = 2; g.beginPath(); g.arc(575, 70, 34, 0, 7); g.stroke();
        g.globalAlpha = 1; g.fillStyle = C.coral; g.beginPath(); g.arc(575 + tx * 30, 70 + ty * 30, 7, 0, 7); g.fill();
        g.fillStyle = C.cream; g.font = '15px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.fillText('tilt', 575, 124);
        g.font = '22px system-ui, sans-serif'; g.fillStyle = C.green; g.fillText(String(score), 575, 180);
        g.font = '16px system-ui, sans-serif'; g.fillStyle = C.cream; g.fillText('home', 575, 198);
        g.font = '22px system-ui, sans-serif'; g.fillStyle = C.coral; g.fillText(String(lost), 575, 240);
        g.font = '16px system-ui, sans-serif'; g.fillStyle = C.cream; g.fillText('dropped', 575, 258);
        hint(g, 'move to tilt');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4marble-spin-room', title: 'Spin the room', aka: 'rotating room, gravity flip box, tumble box, falling furniture, rotate gravity', tool: 'Canvas 2D + own circle physics', runs: 'CPU',
    notice: 'A small room with a window, full of balls and crates, rocks back and forth on its own, and everything inside tumbles toward whichever wall is the floor right now. Gravity is fixed on screen, so the simulation turns it into the room frame each step and solves the pile there. Drag anywhere around the room to spin it like a wheel; fling it and let go to keep it turning.',
    use: 'game feel prototypes, physics explainers, playful hero sections',
    params: [
      { key: 'items', label: 'Items', min: 5, max: 60, step: 1, value: 28 },
      { key: 'gravity', label: 'Gravity', min: 100, max: 1600, step: 50, value: 800 },
      { key: 'bounce', label: 'Bounce', min: 0, max: 0.9, step: 0.05, value: 0.35 },
      { key: 'rock', label: 'Idle rocking', min: 0, max: 1, step: 0.05, value: 0.6 },
    ],
    prompt: 'A square room seen from the side holding {items} balls and crates, the room spinning so the contents tumble to the new floor, gravity {gravity} pixels per second squared, bounce {bounce}, idle rocking {rock}, flat vector style in coral, amber, cyan and violet on a near-black background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const CX = 320, CY = 180, HS = 120, MAX = 60;
      const x = new Float32Array(MAX), y = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX), r = new Float32Array(MAX), sh = new Uint8Array(MAX);
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream];
      const rnd = EX.rng(7);
      for (let i = 0; i < MAX; i++) { r[i] = 8 + rnd() * 14; x[i] = (rnd() - 0.5) * 200; y[i] = (rnd() - 0.5) * 200; sh[i] = rnd() < 0.35 ? 1 : 0; }
      let ang = 0, av = 0, drag = false, lastA = 0, lastT = 0, time = 0, idle = 0;
      const angAt = e => { const [px, py] = at(stage, e); return Math.atan2(py - CY, px - CX); };
      stage.addEventListener('pointerdown', e => { drag = true; lastA = angAt(e); lastT = performance.now(); av = 0; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => {
        if (!drag) return;
        const a = angAt(e); let da = a - lastA; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
        const now = performance.now(), dtm = Math.max(1, now - lastT) / 1000;
        ang += da; av = av * 0.5 + (da / dtm) * 0.5; lastA = a; lastT = now;
      });
      const up = () => { drag = false; idle = 0; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; idle += d;
        const n = L.p.items | 0, G = L.p.gravity, b = L.p.bounce;
        if (!drag) {
          av = Math.max(-12, Math.min(12, av));
          const ramp = Math.min(1, idle / 2);
          const target = Math.sin(time * 0.6) * 1.9 * L.p.rock;
          av += (target - ang) * 2.2 * ramp * d * (L.p.rock > 0 ? 1 : 0);
          av *= Math.exp(-d * (0.6 + ramp * 1.2));
          ang += av * d;
          if (Math.abs(ang) > Math.PI * 4) ang = ang % (Math.PI * 2);
        }
        const ca = Math.cos(ang), sa = Math.sin(ang);
        // gravity in room frame: rotate screen (0, G) by -ang
        const gx = G * sa, gy = G * ca;
        const sub = 4, h = d / sub;
        for (let s = 0; s < sub; s++) {
          for (let i = 0; i < n; i++) {
            vx[i] += gx * h; vy[i] += gy * h; x[i] += vx[i] * h; y[i] += vy[i] * h;
            // room wall motion adds a fling when spinning fast
            const lim = HS - r[i];
            if (x[i] < -lim) { x[i] = -lim; if (vx[i] < 0) { vx[i] = -vx[i] * b; vy[i] *= 0.96; } }
            if (x[i] > lim) { x[i] = lim; if (vx[i] > 0) { vx[i] = -vx[i] * b; vy[i] *= 0.96; } }
            if (y[i] < -lim) { y[i] = -lim; if (vy[i] < 0) { vy[i] = -vy[i] * b; vx[i] *= 0.96; } }
            if (y[i] > lim) { y[i] = lim; if (vy[i] > 0) { vy[i] = -vy[i] * b; vx[i] *= 0.96; } }
          }
          for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
            const dx = x[j] - x[i], dy = y[j] - y[i], rr = r[i] + r[j], dd = dx * dx + dy * dy;
            if (dd >= rr * rr || dd < 1e-6) continue;
            const l = Math.sqrt(dd), nx = dx / l, ny = dy / l, mi = r[i] * r[i], mj = r[j] * r[j], wi = mj / (mi + mj), wj = mi / (mi + mj), p = rr - l;
            x[i] -= nx * p * wi; y[i] -= ny * p * wi; x[j] += nx * p * wj; y[j] += ny * p * wj;
            const rv = (vx[j] - vx[i]) * nx + (vy[j] - vy[i]) * ny;
            if (rv < 0) { const jimp = -(1 + b) * rv; vx[i] -= nx * jimp * wi; vy[i] -= ny * jimp * wi; vx[j] += nx * jimp * wj; vy[j] += ny * jimp * wj; }
          }
        }
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // screen down arrow
        g.globalAlpha = 0.35; g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.moveTo(560, 90); g.lineTo(560, 150); g.moveTo(550, 138); g.lineTo(560, 150); g.lineTo(570, 138); g.stroke();
        g.fillStyle = C.cream; g.font = '14px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('gravity', 560, 172); g.globalAlpha = 1;
        g.save(); g.translate(CX, CY); g.rotate(ang);
        g.fillStyle = '#1a1f2e'; g.fillRect(-HS, -HS, HS * 2, HS * 2);
        // wallpaper stripes and a window so orientation reads
        g.globalAlpha = 0.08; g.fillStyle = C.violet; for (let s = -HS; s < HS; s += 26) g.fillRect(s, -HS, 10, HS * 2); g.globalAlpha = 1;
        g.fillStyle = C.navy; g.fillRect(-50, -HS + 24, 100, 60); g.strokeStyle = C.cyan; g.globalAlpha = 0.5; g.lineWidth = 3; g.strokeRect(-50, -HS + 24, 100, 60);
        g.beginPath(); g.moveTo(0, -HS + 24); g.lineTo(0, -HS + 84); g.stroke(); g.globalAlpha = 1;
        g.fillStyle = C.amber; g.globalAlpha = 0.7; g.fillRect(-HS, HS - 8, HS * 2, 8); g.globalAlpha = 1;
        g.strokeStyle = C.cream; g.lineWidth = 6; g.strokeRect(-HS - 3, -HS - 3, HS * 2 + 6, HS * 2 + 6);
        for (let i = 0; i < n; i++) {
          g.fillStyle = cols[i % cols.length];
          if (sh[i]) {
            g.save(); g.translate(x[i], y[i]); g.rotate(-ang + Math.round(ang / (Math.PI / 2)) * (Math.PI / 2));
            const s2 = r[i] * 0.9; g.fillRect(-s2, -s2, s2 * 2, s2 * 2); g.strokeStyle = C.bg; g.lineWidth = 2; g.beginPath(); g.moveTo(-s2, -s2); g.lineTo(s2, s2); g.moveTo(s2, -s2); g.lineTo(-s2, s2); g.stroke();
            g.restore();
          } else {
            g.beginPath(); g.arc(x[i], y[i], r[i], 0, 7); g.fill();
            g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x[i] - r[i] * 0.35, y[i] - r[i] * 0.35, r[i] * 0.3, 0, 7); g.fill();
          }
        }
        g.restore();
        hint(g, drag ? 'let go to fling' : 'drag to spin the room');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4marble-coin-pusher', title: 'Coin pusher shelf', aka: 'arcade coin pusher, penny falls, coin dozer, pushing pile, tipping point', tool: 'Canvas 2D + own circle physics', runs: 'CPU',
    notice: 'Seen from above, a sliding pusher shoves a crowd of coins toward the front lip of an arcade shelf, and coins near the edge tip over and fall. Each coin is a circle that pushes its neighbors apart and loses speed to friction, so one new coin can nudge a whole row over the edge. Click or tap the shelf to drop a coin where you aim.',
    use: 'game feel prototypes, arcade and reward animations, playful hero sections',
    params: [
      { key: 'rate', label: 'Auto drops per second', min: 0, max: 4, step: 0.1, value: 1 },
      { key: 'speed', label: 'Pusher speed', min: 0.2, max: 2.5, step: 0.05, value: 1 },
      { key: 'size', label: 'Coin size', min: 8, max: 20, step: 1, value: 13 },
    ],
    prompt: 'A top-down arcade coin pusher shelf, a sliding pusher at speed {speed} shoving a pile of gold coins of radius {size} toward the front lip, {rate} new coins dropped per second, coins tipping off the edge one row at a time, flat vector style in amber, cream and coral on a near-black background.',
    controls: [{ label: 'Drop ten coins', fn: L => { if (L.drop10) L.drop10(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const X0 = 150, X1 = 490, TOP = 20, LIP = 300, MAX = 160;
      const x = new Float32Array(MAX), y = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX), st = new Uint8Array(MAX), ft = new Float32Array(MAX), rot = new Float32Array(MAX);
      // st: 0 free slot, 1 on shelf, 2 falling off
      let push = 80, time = 0, acc = 0, won = 0, aimX = -1, aimT = 0;
      const rnd = EX.rng(11);
      const drop = (px) => {
        let k = -1; for (let i = 0; i < MAX; i++) if (!st[i]) { k = i; break; }
        if (k < 0) return;
        const r = L.p.size;
        x[k] = Math.max(X0 + r, Math.min(X1 - r, px)); y[k] = push + r + 4 + rnd() * 20; vx[k] = (rnd() - 0.5) * 20; vy[k] = 60; st[k] = 1; ft[k] = 0; rot[k] = rnd() * 6;
      };
      L.drop10 = () => { for (let i = 0; i < 10; i++) drop(X0 + 20 + rnd() * (X1 - X0 - 40)); };
      for (let i = 0; i < 70; i++) { drop(X0 + 20 + rnd() * (X1 - X0 - 40)); const k = i; y[k] = 140 + rnd() * 150; }
      stage.addEventListener('pointerdown', e => { const [px] = at(stage, e); drop(px); aimX = px; aimT = 0.4; });
      stage.addEventListener('pointermove', e => { const [px] = at(stage, e); aimX = px; aimT = Math.max(aimT, 0.2); });
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; aimT -= d;
        const r = L.p.size, r2 = 4 * r * r;
        const ph = time * L.p.speed * 1.6, prev = push;
        push = 70 + (1 - Math.cos(ph)) * 45;
        const pv = (push - prev) / Math.max(d, 1e-4);
        acc += d * L.p.rate; while (acc >= 1) { acc -= 1; drop(X0 + 20 + rnd() * (X1 - X0 - 40)); }
        const sub = 3, h = d / sub, fr = Math.exp(-h * 5);
        for (let s = 0; s < sub; s++) {
          for (let i = 0; i < MAX; i++) {
            if (st[i] !== 1) continue;
            vx[i] *= fr; vy[i] *= fr; x[i] += vx[i] * h; y[i] += vy[i] * h;
            if (x[i] < X0 + r) { x[i] = X0 + r; vx[i] = Math.abs(vx[i]) * 0.3; }
            if (x[i] > X1 - r) { x[i] = X1 - r; vx[i] = -Math.abs(vx[i]) * 0.3; }
            if (y[i] < push + r) { y[i] = push + r; if (vy[i] < pv) vy[i] = Math.max(pv, 0); }
            if (y[i] > LIP + r * 0.2) { st[i] = 2; ft[i] = 0; vy[i] = Math.max(vy[i], 40); won++; }
          }
          for (let i = 0; i < MAX; i++) {
            if (st[i] !== 1) continue;
            for (let j = i + 1; j < MAX; j++) {
              if (st[j] !== 1) continue;
              const dx = x[j] - x[i], dy = y[j] - y[i], dd = dx * dx + dy * dy;
              if (dd >= r2 || dd < 1e-6) continue;
              const l = Math.sqrt(dd), nx = dx / l, ny = dy / l, p = (2 * r - l) * 0.5;
              x[i] -= nx * p; y[i] -= ny * p; x[j] += nx * p; y[j] += ny * p;
              const rv = (vx[j] - vx[i]) * nx + (vy[j] - vy[i]) * ny;
              if (rv < 0) { const q = -rv * 0.6; vx[i] -= nx * q; vy[i] -= ny * q; vx[j] += nx * q; vy[j] += ny * q; }
            }
          }
        }
        for (let i = 0; i < MAX; i++) if (st[i] === 2) { ft[i] += d; vy[i] += 900 * d; y[i] += vy[i] * d; rot[i] += d * 8; if (y[i] > H + 40) st[i] = 0; }
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = '#161b2a'; g.fillRect(X0 - 14, TOP, X1 - X0 + 28, LIP - TOP);
        g.fillStyle = C.navy; g.fillRect(X0, TOP, X1 - X0, LIP - TOP);
        g.globalAlpha = 0.08; g.fillStyle = C.cyan; for (let yy = TOP + 10; yy < LIP; yy += 18) g.fillRect(X0, yy, X1 - X0, 1); g.globalAlpha = 1;
        g.fillStyle = C.coral; g.fillRect(X0 - 14, LIP, X1 - X0 + 28, 6);
        // coins on shelf
        for (let i = 0; i < MAX; i++) {
          if (st[i] !== 1) continue;
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(x[i] + 2, y[i] + 3, r, 0, 7); g.fill();
          g.fillStyle = C.amber; g.beginPath(); g.arc(x[i], y[i], r, 0, 7); g.fill();
          g.strokeStyle = '#a8690f'; g.lineWidth = 2; g.beginPath(); g.arc(x[i], y[i], r * 0.68, 0, 7); g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x[i] - r * 0.3, y[i] - r * 0.35, r * 0.25, 0, 7); g.fill();
        }
        // pusher
        g.fillStyle = '#2a3350'; g.fillRect(X0, TOP, X1 - X0, push - TOP);
        g.fillStyle = C.cream; g.fillRect(X0, push - 6, X1 - X0, 6);
        g.globalAlpha = 0.15; g.fillStyle = C.cream; for (let xx = X0 + 20; xx < X1; xx += 40) g.fillRect(xx, TOP, 4, push - TOP - 6); g.globalAlpha = 1;
        // falling coins seen edge-on as they tip
        for (let i = 0; i < MAX; i++) {
          if (st[i] !== 2) continue;
          g.save(); g.translate(x[i], y[i]); g.scale(1, Math.abs(Math.cos(rot[i])) * 0.8 + 0.2);
          g.fillStyle = C.amber; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = '#a8690f'; g.lineWidth = 2; g.stroke();
          g.restore();
        }
        if (aimT > 0 && aimX >= X0 && aimX <= X1) {
          g.globalAlpha = Math.min(1, aimT * 3) * 0.6; g.strokeStyle = C.cream; g.setLineDash([4, 5]); g.lineWidth = 2;
          g.beginPath(); g.moveTo(aimX, TOP); g.lineTo(aimX, LIP); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        }
        g.fillStyle = C.amber; g.font = '28px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.fillText(String(won), 568, 90);
        g.fillStyle = C.cream; g.font = '15px system-ui, sans-serif'; g.fillText('coins won', 568, 112);
        hint(g, 'click the shelf to drop a coin');
      };
    },
  });
})();
