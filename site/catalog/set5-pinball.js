/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground pinball: a small original table with two flippers, kicking bumpers, a spinner and a spring plunger that plays by itself when idle (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4pinball-pocket-table', title: 'Pocket pinball table', aka: 'pinball, flippers, pop bumpers, plunger, arcade table, circle versus segment collision', tool: 'Canvas 2D + circle and segment collisions', runs: 'CPU',
    notice: 'Steel balls shoot out of a spring plunger, bounce off bumpers that kick and flash, and roll down to two flippers. Each ball is a circle tested against wall segments and against the moving flipper segments, which pass their swing speed to the ball. Tap or hold the left or right half of the stage to flip that flipper; leave it alone and the table plays by itself.',
    use: 'game feel prototypes, arcade hero sections, collision explainers',
    params: [
      { key: 'balls', label: 'Balls', min: 1, max: 3, step: 1, value: 2 },
      { key: 'tilt', label: 'Table tilt', min: 300, max: 1200, step: 10, value: 650 },
      { key: 'kick', label: 'Bumper kick', min: 100, max: 800, step: 10, value: 460 },
      { key: 'power', label: 'Plunger power', min: 0, max: 1, step: 0.05, value: 0.5 },
    ],
    prompt: 'A small top-down pinball table with {balls} steel balls, table tilt {tilt}, round bumpers that flash and kick the ball at strength {kick}, a spring plunger lane on the right at power {power}, two amber flippers at the bottom mid swing, short motion trails behind the balls, flat vector style in cream, coral, amber and cyan on a near-black background.',
    controls: [{ label: 'Nudge table', fn: L => { if (L.nudge) L.nudge(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const R = 8, FL = 70, FR = 6, TN = 10;
      // static walls: x1, y1, x2, y2
      const walls = [
        20, 14, 620, 14, 20, 14, 20, 250, 620, 14, 620, 360, 592, 92, 592, 360,
        560, 14, 620, 74, 20, 74, 80, 14, 20, 250, 230, 320, 592, 250, 410, 320,
      ];
      const bump = [190, 112, 22, 320, 76, 22, 450, 112, 22, 300, 178, 16, 110, 190, 14, 500, 200, 14];
      const NB = bump.length / 3, flash = new Float32Array(NB);
      // each pivot sits 6 px under its wall line, so the flipper top is flush with the wall and a slow ball rolls on
      const fl = [
        { px: 228.1, py: 325.7, rest: 0.45, up: -0.52, a: 0.45, om: 0, on: false, hold: 0, cool: 0 },
        { px: 412.2, py: 325.6, rest: Math.PI - 0.45, up: Math.PI + 0.52, a: Math.PI - 0.45, om: 0, on: false, hold: 0, cool: 0 },
      ];
      const balls = [];
      for (let i = 0; i < 3; i++) balls.push({ x: 606, y: 326, vx: 0, vy: 0, lane: true, charge: -i * 0.6, still: 0, tx: new Float32Array(TN).fill(606), ty: new Float32Array(TN).fill(326) });
      const rnd = EX.rng(7);
      /** @type {Record<number, number>} */
      const held = {};
      let time = 0, lastInput = -99, score = 0, spin = 0, spinV = 0, shake = 0, ti = 0, tacc = 0, userL = false, userR = false;
      const refresh = () => { userL = false; userR = false; for (const k in held) { if (held[k] < 0) userL = true; else userR = true; } };
      stage.addEventListener('pointerdown', e => { const [x] = at(stage, e); held[e.pointerId] = x < W / 2 ? -1 : 1; lastInput = time; refresh(); try { stage.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ } });
      stage.addEventListener('pointermove', e => { if (held[e.pointerId] === undefined) return; const [x] = at(stage, e); held[e.pointerId] = x < W / 2 ? -1 : 1; lastInput = time; refresh(); });
      const up = e => { delete held[e.pointerId]; refresh(); };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      L.nudge = () => { shake = 1; for (const b of balls) if (!b.lane) { b.vx += (rnd() - 0.5) * 360; b.vy -= 220 + rnd() * 160; } };
      const seg = (b, x1, y1, x2, y2, rad, rest, pvx, pvy, om) => {
        const ex = x2 - x1, ey = y2 - y1, l2 = ex * ex + ey * ey || 1;
        const s = Math.max(0, Math.min(1, ((b.x - x1) * ex + (b.y - y1) * ey) / l2));
        const cx = x1 + ex * s, cy = y1 + ey * s, dx = b.x - cx, dy = b.y - cy, dd = Math.hypot(dx, dy);
        if (dd >= rad || dd < 1e-6) return;
        const nx = dx / dd, ny = dy / dd;
        b.x = cx + nx * rad; b.y = cy + ny * rad;
        const vn = (b.vx + om * (cy - pvy)) * nx + (b.vy - om * (cx - pvx)) * ny;
        if (vn < 0) { b.vx -= (1 + rest) * vn * nx; b.vy -= (1 + rest) * vn * ny; }
      };
      const step = (h, n, auto) => {
        const grav = L.p.tilt;
        for (let k = 0; k < 2; k++) {
          const f = fl[k];
          if (auto) {
            f.hold -= h; f.cool -= h;
            if (f.cool <= 0) for (let i = 0; i < n; i++) {
              const b = balls[i];
              if (!b.lane && b.y > 298 && b.y < 350 && (k === 0 ? b.x > 236 && b.x < 316 : b.x > 324 && b.x < 404)) { f.hold = 0.16; f.cool = 0.5; break; }
            }
            f.on = f.hold > 0;
          } else f.on = k === 0 ? userL : userR;
          const target = f.on ? f.up : f.rest, prev = f.a, m = 17 * h;
          f.a += Math.max(-m, Math.min(m, target - f.a));
          f.om = (f.a - prev) / h;
        }
        for (let i = 0; i < n; i++) {
          const b = balls[i];
          if (b.lane) {
            b.charge += h; b.vx = 0; b.vy = 0; b.x = 606; b.y = 326 + Math.max(0, Math.min(1, b.charge / 0.8)) * 14;
            if (b.charge > 0.9) { b.lane = false; b.y = 326; b.vy = -Math.sqrt(2 * grav * 300) * (1.04 + 0.3 * L.p.power + rnd() * 0.08); b.still = 0; }
            continue;
          }
          b.vy += grav * h;
          const sp = Math.hypot(b.vx, b.vy);
          if (sp > 1150) { b.vx *= 1150 / sp; b.vy *= 1150 / sp; }
          b.x += b.vx * h; b.y += b.vy * h;
          for (let w = 0; w < walls.length; w += 4) seg(b, walls[w], walls[w + 1], walls[w + 2], walls[w + 3], R, 0.45, 0, 0, 0);
          for (let k = 0; k < 2; k++) { const f = fl[k]; seg(b, f.px, f.py, f.px + Math.cos(f.a) * FL, f.py + Math.sin(f.a) * FL, R + FR, 0.3, f.px, f.py, f.om); }
          for (let q = 0; q < NB; q++) {
            const dx = b.x - bump[q * 3], dy = b.y - bump[q * 3 + 1], rr = bump[q * 3 + 2] + R, dd = Math.hypot(dx, dy);
            if (dd >= rr || dd < 1e-6) continue;
            const nx = dx / dd, ny = dy / dd, vn = b.vx * nx + b.vy * ny;
            b.x = bump[q * 3] + nx * rr; b.y = bump[q * 3 + 1] + ny * rr;
            if (vn < 0) { b.vx -= 1.5 * vn * nx; b.vy -= 1.5 * vn * ny; }
            b.vx += nx * L.p.kick; b.vy += ny * L.p.kick;
            flash[q] = 1; score += q < 3 ? 100 : 50;
          }
          for (let j = i + 1; j < n; j++) {
            const o = balls[j]; if (o.lane) continue;
            const dx = o.x - b.x, dy = o.y - b.y, dd = Math.hypot(dx, dy);
            if (dd >= R * 2 || dd < 1e-6) continue;
            const nx = dx / dd, ny = dy / dd, pen = (R * 2 - dd) / 2, rv = (o.vx - b.vx) * nx + (o.vy - b.vy) * ny;
            b.x -= nx * pen; b.y -= ny * pen; o.x += nx * pen; o.y += ny * pen;
            if (rv < 0) { b.vx += rv * nx; b.vy += rv * ny; o.vx -= rv * nx; o.vy -= rv * ny; }
          }
          if (Math.hypot(b.x - 320, b.y - 236) < 20) spinV += Math.hypot(b.vx, b.vy) * 0.25 * h * (b.vx >= 0 ? 1 : -1);
          if (b.x < 20 + R) { b.x = 20 + R; b.vx = Math.abs(b.vx) * 0.45; }
          if (b.x > 620 - R) { b.x = 620 - R; b.vx = -Math.abs(b.vx) * 0.45; }
          if (b.y < 14 + R) { b.y = 14 + R; b.vy = Math.abs(b.vy) * 0.45; }
          b.still = Math.hypot(b.vx, b.vy) < 14 ? b.still + h : 0;
          if (b.still > 1.5 && auto) { b.still = 0; b.vx += (rnd() - 0.5) * 300; b.vy -= 260; }
          if (b.y > H + 30 || (b.x > 594 && b.y > 322 && b.vy > 0)) { b.lane = true; b.charge = b.y > H ? -0.3 : 0; b.x = 606; b.y = 326; }
        }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), n = Math.max(1, Math.min(3, L.p.balls | 0)), auto = time - lastInput > 4;
        time += d;
        const SUB = 12, h = d / SUB;
        for (let s = 0; s < SUB; s++) step(h, n, auto);
        for (let i = n; i < 3; i++) { const b = balls[i]; b.lane = true; b.charge = -0.4 * i; b.x = 606; b.y = 326; }
        spin += spinV * d; spinV *= Math.exp(-1.6 * d); shake *= Math.exp(-7 * d);
        for (let q = 0; q < NB; q++) flash[q] *= Math.exp(-6 * d);
        tacc += d; if (tacc > 0.016) { tacc = 0; ti = (ti + 1) % TN; for (let i = 0; i < n; i++) { balls[i].tx[ti] = balls[i].x; balls[i].ty[ti] = balls[i].y; } }

        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.save();
        g.translate(Math.sin(time * 70) * shake * 5, Math.cos(time * 83) * shake * 3);
        g.lineCap = 'round'; g.lineJoin = 'round';
        // playfield tint
        g.fillStyle = C.navy; g.globalAlpha = 0.35;
        g.beginPath(); g.moveTo(20, 74); g.lineTo(80, 14); g.lineTo(560, 14); g.lineTo(620, 74); g.lineTo(620, 360); g.lineTo(592, 360); g.lineTo(592, 250); g.lineTo(410, 320); g.lineTo(410, 360); g.lineTo(230, 360); g.lineTo(230, 320); g.lineTo(20, 250); g.closePath(); g.fill();
        g.globalAlpha = 1;
        // guide dots toward the bumpers
        g.fillStyle = C.cyan; g.globalAlpha = 0.25;
        for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(140 + i * 60, 150 + Math.sin(i * 1.3 + time * 2) * 3, 2, 0, 6.2832); g.fill(); }
        g.globalAlpha = 1;
        // walls
        g.strokeStyle = C.cream; g.globalAlpha = 0.8; g.lineWidth = 3; g.beginPath();
        for (let w = 0; w < walls.length; w += 4) { g.moveTo(walls[w], walls[w + 1]); g.lineTo(walls[w + 2], walls[w + 3]); }
        g.stroke(); g.globalAlpha = 1;
        // spinner
        g.strokeStyle = C.cyan; g.lineWidth = 4; g.beginPath();
        g.moveTo(320 - Math.cos(spin) * 16, 236 - Math.sin(spin) * 5); g.lineTo(320 + Math.cos(spin) * 16, 236 + Math.sin(spin) * 5); g.stroke();
        g.fillStyle = C.cyan; g.beginPath(); g.arc(320, 236, 3, 0, 6.2832); g.fill();
        // bumpers
        for (let q = 0; q < NB; q++) {
          const x = bump[q * 3], y = bump[q * 3 + 1], r = bump[q * 3 + 2], f = flash[q], col = q < 3 ? C.coral : C.violet;
          if (f > 0.02) { g.strokeStyle = C.amber; g.globalAlpha = f; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 6 + (1 - f) * 22, 0, 6.2832); g.stroke(); g.globalAlpha = 1; }
          g.fillStyle = col; g.beginPath(); g.arc(x, y, r + f * 4, 0, 6.2832); g.fill();
          g.fillStyle = C.cream; g.globalAlpha = 0.25 + f * 0.75; g.beginPath(); g.arc(x, y, r * 0.55, 0, 6.2832); g.fill(); g.globalAlpha = 1;
          g.strokeStyle = C.bg; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r * 0.55, 0, 6.2832); g.stroke();
        }
        // flippers
        for (let k = 0; k < 2; k++) {
          const f = fl[k];
          g.strokeStyle = f.on ? C.cream : C.amber; g.lineWidth = FR * 2; g.beginPath();
          g.moveTo(f.px, f.py); g.lineTo(f.px + Math.cos(f.a) * FL, f.py + Math.sin(f.a) * FL); g.stroke();
          g.fillStyle = C.bg; g.beginPath(); g.arc(f.px, f.py, 3, 0, 6.2832); g.fill();
        }
        // plunger spring
        let head = 334;
        for (let i = 0; i < n; i++) if (balls[i].lane && balls[i].charge > 0) head = Math.max(head, balls[i].y + R);
        g.strokeStyle = C.green; g.lineWidth = 2; g.beginPath(); g.moveTo(598, head + 2);
        for (let i = 1; i <= 6; i++) g.lineTo(i % 2 ? 614 : 598, head + 2 + (358 - head) * i / 6);
        g.stroke();
        g.strokeStyle = C.cream; g.lineWidth = 4; g.beginPath(); g.moveTo(597, head); g.lineTo(615, head); g.stroke();
        // balls with trails
        for (let i = 0; i < n; i++) {
          const b = balls[i];
          if (b.lane && b.charge < 0) continue;
          if (!b.lane) for (let j = 1; j < TN; j++) { const q = (ti + 1 + j) % TN; g.globalAlpha = j / TN * 0.22; g.fillStyle = C.cyan; g.beginPath(); g.arc(b.tx[q], b.ty[q], R * (0.4 + 0.6 * j / TN), 0, 6.2832); g.fill(); }
          g.globalAlpha = 1; g.fillStyle = C.cream; g.beginPath(); g.arc(b.x, b.y, R, 0, 6.2832); g.fill();
          g.fillStyle = C.bg; g.globalAlpha = 0.25; g.beginPath(); g.arc(b.x + 2, b.y + 2, R * 0.5, 0, 6.2832); g.fill(); g.globalAlpha = 1;
        }
        g.restore();
        // labels
        g.font = '19px system-ui, sans-serif'; g.textBaseline = 'alphabetic'; g.fillStyle = C.cream;
        g.globalAlpha = 0.5; g.textAlign = 'left'; g.fillText(auto ? 'tap left or right to flip' : 'hold to keep a flipper up', 14, H - 12);
        g.globalAlpha = 0.85; g.textAlign = 'right'; g.fillText('score ' + score, 584, H - 12);
        g.globalAlpha = 1; g.textAlign = 'left';
      };
    },
  });
})();
