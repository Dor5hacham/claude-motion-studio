/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground wind-up toys: a clockwork robot you wind with the key on its back and a pull-back car you drag backward and release (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4windup-robot', title: 'Wind-up toy robot', aka: 'clockwork toy, tin robot, wind the key, spring motor walker, mainspring run-down', tool: 'Canvas 2D + spring energy model', runs: 'CPU',
    notice: 'A tin robot waddles across a table with a jerky clockwork gait, slows down as its spring runs out, and tips off the edge if it gets that far. The spring holds a charge from 0 to 1; the charge sets the walking speed and the step rate, and the pose snaps between a few fixed ticks like a real escapement. Drag in circles around the amber key on its back to wind it, then let go.',
    use: 'playful loading states, toy and game prototypes, explainers about stored energy',
    params: [
      { key: 'turns', label: 'Turns to full wind', min: 1, max: 8, step: 0.5, value: 3 },
      { key: 'speed', label: 'Walk speed', min: 40, max: 220, step: 5, value: 115 },
      { key: 'wobble', label: 'Waddle angle', min: 0, max: 18, step: 1, value: 8 },
      { key: 'run', label: 'Spring run time', min: 2, max: 12, step: 0.5, value: 6 },
    ],
    prompt: 'A wind-up tin toy robot in coral and cream with an amber key on its back, wound {turns} turns, waddling across a table top at {speed} pixels per second with a jerky clockwork gait that rocks {wobble} degrees on each step, slowing down as the spring runs out over {run} seconds, then tipping off the table edge, flat vector style on a near-black background.',
    controls: [
      { label: 'Wind it fully', fn: L => { if (L.wind) L.wind(); } },
      { label: 'Back to start', fn: L => { if (L.reset) L.reset(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const TY = 264, X0 = 36, EDGE = 574, START = 118, KX = -52, KY = -64, NS = 32;
      const sx = new Float32Array(NS), sy = new Float32Array(NS), svx = new Float32Array(NS), svy = new Float32Array(NS), sl = new Float32Array(NS);
      const rnd = EX.rng(41);
      let x = START, y = TY, vx = 0, vy = 0, ang = 0, angV = 0, state = 0, spring = 0, keyAng = 0.4, phase = 0;
      let held = false, lastA = 0, idle = 0.7, auto = false, autoTarget = 0.7, mx = 430, my = 110, settle = 0, time = 0, clickAcc = 0, waitT = 0, sp = 0;
      const spark = () => {
        const a = rnd() * TAU, k = sp++ % NS;
        sx[k] = x + KX; sy[k] = y + KY; svx[k] = Math.cos(a) * 90; svy[k] = Math.sin(a) * 90 - 30; sl[k] = 0.35;
      };
      const turnKey = (da, turns) => {
        keyAng += da;
        clickAcc += Math.abs(da);
        if (clickAcc > 0.8) { clickAcc = 0; spark(); }
        spring = Math.min(1, spring + Math.abs(da) / (TAU * turns));
      };
      L.wind = () => { if (state === 0) { spring = 1; auto = false; idle = 0; for (let i = 0; i < 8; i++) spark(); } };
      L.reset = () => { state = 3; x = START; y = -70; vy = 0; vx = 0; ang = 0; angV = 0; spring = 0; auto = false; held = false; };
      stage.addEventListener('pointerdown', e => {
        const [px, py] = at(stage, e); mx = px; my = py;
        if (state !== 0) return;
        stage.setPointerCapture(e.pointerId);
        held = true; auto = false; lastA = Math.atan2(py - (y + KY), px - (x + KX));
      });
      stage.addEventListener('pointermove', e => {
        const [px, py] = at(stage, e); mx = px; my = py;
        if (!held || state !== 0) return;
        const a = Math.atan2(py - (y + KY), px - (x + KX));
        let da = a - lastA;
        if (da > Math.PI) da -= TAU; else if (da < -Math.PI) da += TAU;
        lastA = a;
        turnKey(da, L.p.turns);
      });
      const up = () => { held = false; idle = 0; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      const rr = (rx, ry, rw, rh, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(rx, ry, rw, rh, r); g.fill(); };
      const limb = (ax, ay, bx, by, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); };
      const leg = (s, pq, col, footCol) => {
        const fx = -4 + s * Math.cos(pq) * 10, lift = Math.max(0, s * Math.sin(pq)) * 9;
        limb(fx * 0.3, -34, fx, -12 - lift, 9, col);
        rr(fx - 15, -12 - lift, 36, 12, 5, footCol);
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const turns = L.p.turns, run = L.p.run, speed = L.p.speed, wob = L.p.wobble * Math.PI / 180;
        let v = 0;
        if (state === 0) {
          if (held) idle = 0;
          else if (auto) {
            const ds = d / 1.1;
            turnKey(ds * TAU * turns, turns);
            if (spring >= autoTarget) auto = false;
          } else if (spring > 0) {
            const ds = Math.min(spring, d / run);
            spring -= ds; keyAng -= ds * TAU * turns;
            v = speed * Math.sqrt(spring);
            phase += v * d * Math.PI / 20;
            x += v * (1 - Math.cos(2 * phase)) * d;
            if (spring <= 0) { settle = 1; idle = 0; }
            if (x > EDGE - 2) { state = 1; vx = Math.max(v, 50); vy = 0; angV = 1.6; }
          } else {
            idle += d;
            if (idle > 1.3) { auto = true; autoTarget = 0.6 + 0.4 * rnd(); }
          }
        } else if (state === 1) {
          if (ang < 1.2) { angV += (3 + 14 * Math.sin(ang + 0.15)) * d; ang += angV * d; x += 14 * d; }
          else { vy += 1100 * d; x += vx * d; y += vy * d; angV += 3 * d; ang += angV * d; }
          phase += d * 26; keyAng -= d * 14;
          if (y > 560) { state = 2; waitT = 0.5; }
        } else if (state === 2) {
          waitT -= d;
          if (waitT <= 0) { state = 3; x = START; y = -70; vy = 0; ang = 0; angV = 0; spring = 0; }
        } else {
          vy += 1100 * d; y += vy * d;
          if (y >= TY) { y = TY; if (vy > 160) vy = -vy * 0.35; else { vy = 0; state = 0; idle = 0.5; settle = 1; } }
        }
        settle *= Math.exp(-d * 5);

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // table
        rr(X0 + 34, TY + 8, 14, H - TY, 0, C.navy);
        rr(EDGE - 70, TY + 8, 14, H - TY, 0, C.navy);
        rr(X0, TY, EDGE - X0, 11, 4, C.cream);
        g.globalAlpha = 0.25; rr(X0, TY + 7, EDGE - X0, 4, 2, C.navy); g.globalAlpha = 1;
        // mainspring gauge: a spiral that tightens with the charge
        const gx = 588, gy = 50, coils = 2.2 + spring * 4.5;
        g.strokeStyle = C.amber; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath();
        for (let i = 0; i <= 90; i++) {
          const u = i / 90, a = u * coils * TAU + keyAng, r = 3 + u * (30 - spring * 12);
          const qx = gx + Math.cos(a) * r, qy = gy + Math.sin(a) * r;
          if (i) g.lineTo(qx, qy); else g.moveTo(qx, qy);
        }
        g.stroke();
        g.fillStyle = C.cream; g.globalAlpha = 0.7; g.font = '15px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
        g.fillText('spring ' + Math.round(spring * 100) + '%', gx - 42, gy + 5);
        g.globalAlpha = 1;

        // robot
        const pq = Math.round(phase / (Math.PI / 6)) * (Math.PI / 6);
        let rock = 0;
        if (state === 0) rock = wob * Math.sin(pq) * Math.min(1, v / 25) + Math.sin(time * 26) * settle * 0.06 + (held || auto ? Math.sin(time * 55) * 0.02 * spring : 0);
        if (state === 0 || state === 3) {
          g.globalAlpha = 0.3 * Math.max(0, 1 - (TY - y) / 300); g.fillStyle = C.navy;
          g.beginPath(); g.ellipse(x, TY + 3, 44, 5, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
        }
        g.save();
        g.translate(x, y); g.rotate(ang + rock);
        leg(-1, pq, C.navy, C.violet);
        // key on the back
        limb(-32, KY, KX, KY, 6, C.amber);
        g.save(); g.translate(KX, KY); g.rotate(keyAng);
        g.strokeStyle = C.amber; g.lineWidth = 5;
        g.beginPath(); g.ellipse(0, -15, 9, 12, 0, 0, TAU); g.stroke();
        g.beginPath(); g.ellipse(0, 15, 9, 12, 0, 0, TAU); g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill();
        g.restore();
        // body and head
        rr(-32, -102, 64, 72, 11, C.coral);
        rr(-20, -84, 40, 12, 4, C.navy);
        rr(-18, -82, 36 * spring, 8, 3, C.amber);
        g.fillStyle = C.cream;
        for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-18 + i * 18, -44, 3, 0, TAU); g.fill(); }
        const sway = Math.sin(pq) * 5 * Math.min(1, v / 25) + Math.sin(time * 26) * settle * 4;
        limb(2, -140, 2 + sway, -160, 3, C.cream);
        g.fillStyle = C.amber; g.beginPath(); g.arc(2 + sway, -163, 5, 0, TAU); g.fill();
        rr(-24, -142, 54, 38, 9, C.cream);
        const ex = 12, ey = -125, ddx = mx - (x + ex), ddy = my - (y + ey), dl = Math.hypot(ddx, ddy) || 1;
        g.fillStyle = C.navy; g.beginPath(); g.arc(ex, ey, 10, 0, TAU); g.fill();
        g.fillStyle = C.cyan; g.beginPath(); g.arc(ex + ddx / dl * 4, ey + ddy / dl * 4, 4.5, 0, TAU); g.fill();
        g.strokeStyle = C.navy; g.lineWidth = 2; g.beginPath();
        for (let i = 0; i < 3; i++) { g.moveTo(8 + i * 6, -112); g.lineTo(8 + i * 6, -107); }
        g.stroke();
        leg(1, pq, C.violet, C.cream);
        // arm
        const aa = Math.PI / 2 + Math.sin(pq) * 0.7 * Math.min(1, v / 25 + (state === 1 ? 1 : 0)) - (held ? 1.2 : 0);
        const hx = 2 + Math.cos(aa) * 34, hy = -88 + Math.sin(aa) * 34;
        limb(2, -88, hx, hy, 9, C.violet);
        g.fillStyle = C.cyan; g.beginPath(); g.arc(hx, hy, 6.5, 0, TAU); g.fill();
        g.restore();

        // wind gauge ring around the key, and a turn-me cue when the spring is empty
        if (state === 0) {
          const kx = x + KX, ky = y + KY;
          if (held || auto) {
            g.strokeStyle = C.amber; g.lineWidth = 4; g.globalAlpha = 0.85;
            g.beginPath(); g.arc(kx, ky, 38, -Math.PI / 2, -Math.PI / 2 + TAU * spring + 0.001); g.stroke();
          } else if (spring <= 0) {
            const a0 = time * 2.4;
            g.strokeStyle = C.cream; g.lineWidth = 2.5; g.globalAlpha = 0.45;
            g.beginPath(); g.arc(kx, ky, 38, a0, a0 + 4.2); g.stroke();
            const hx2 = kx + Math.cos(a0 + 4.2) * 38, hy2 = ky + Math.sin(a0 + 4.2) * 38;
            g.fillStyle = C.cream; g.beginPath(); g.arc(hx2, hy2, 5, 0, TAU); g.fill();
          }
          g.globalAlpha = 1;
        }
        // ratchet sparks
        g.fillStyle = C.amber;
        for (let i = 0; i < NS; i++) {
          if (sl[i] <= 0) continue;
          sl[i] -= d; sx[i] += svx[i] * d; sy[i] += svy[i] * d; svy[i] += 300 * d;
          g.globalAlpha = Math.max(0, sl[i] / 0.35); g.fillRect(sx[i] - 2, sy[i] - 2, 4, 4);
        }
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left';
        g.fillText('drag in circles around the key to wind it', 14, 30);
        g.globalAlpha = 1;
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4windup-pullback-car', title: 'Pull-back toy car', aka: 'pull-back motor, friction car, drag back and release, spring launch, toy racer', tool: 'Canvas 2D + spring charge and drag', runs: 'CPU',
    notice: 'A toy car rolls backward by itself, then shoots forward and coasts to a stop, leaving dust behind. Rolling the wheels backward fills a spring charge; on release the charge becomes launch speed and rolling drag slows the car down. Drag the car to the left to charge it, then let go and see how far it runs.',
    use: 'game feel prototypes, launch and release interactions, charge meters',
    params: [
      { key: 'power', label: 'Launch power', min: 300, max: 1600, step: 50, value: 900 },
      { key: 'pull', label: 'Pull for full charge', min: 40, max: 240, step: 10, value: 130 },
      { key: 'drag', label: 'Rolling drag', min: 0.3, max: 3, step: 0.1, value: 1.1 },
    ],
    prompt: 'A pull-back toy car in coral and cream on a flat track, pulled back {pull} pixels to charge its spring, then launched at {power} pixels per second and coasting to a stop with rolling drag {drag}, wheels spinning, dust puffs and speed lines behind it, flat vector style on a near-black background.',
    controls: [{ label: 'Launch at full charge', fn: L => { if (L.launch) L.launch(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const GY = 268, NP = 48;
      const qx = new Float32Array(NP), qy = new Float32Array(NP), qv = new Float32Array(NP), ql = new Float32Array(NP);
      const rnd = EX.rng(9);
      let x = 300, v = 0, charge = 0, wheel = 0, held = false, off = 0, idle = 0.4, auto = false, target = 0.8, pitch = 0, run = 0, last = 0, qp = 0, puffT = 0;
      const go = () => { v = L.p.power * charge; pitch = -0.16 * charge; charge = 0; run = 0; idle = 0; auto = false; };
      const back = (dx, pull) => { charge = Math.min(1, charge + dx / pull); };
      L.launch = () => { held = false; charge = 1; go(); };
      stage.addEventListener('pointerdown', e => {
        const [px] = at(stage, e);
        stage.setPointerCapture(e.pointerId);
        held = true; auto = false; v = 0; off = px - x;
        if (Math.abs(off) > 70) off = 0;
      });
      stage.addEventListener('pointermove', e => {
        if (!held) return;
        const [px] = at(stage, e);
        const nx = Math.max(40, Math.min(600, px - off)), dx = nx - x;
        if (dx < 0) back(-dx, L.p.pull);
        wheel += dx / 13; x = nx;
      });
      const up = () => { if (held) { held = false; if (charge > 0.02) go(); else idle = 0; } };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const wheelAt = (wx) => {
        g.fillStyle = C.navy; g.beginPath(); g.arc(wx, -13, 13, 0, TAU); g.fill();
        g.strokeStyle = C.cream; g.lineWidth = 2.5; g.beginPath();
        for (let i = 0; i < 3; i++) { const a = wheel + i * Math.PI / 3; g.moveTo(wx - Math.cos(a) * 9, -13 - Math.sin(a) * 9); g.lineTo(wx + Math.cos(a) * 9, -13 + Math.sin(a) * 9); }
        g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.arc(wx, -13, 3.5, 0, TAU); g.fill();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), pull = L.p.pull;
        if (!held) {
          if (auto) {
            const dx = 150 * d;
            x = Math.max(50, x - dx); wheel -= dx / 13; back(dx, pull);
            if (charge >= target) go();
          } else if (v > 0) {
            const dx = v * d;
            x += dx; wheel += dx / 13; run += dx;
            v = Math.max(0, v - (L.p.drag * v + 40) * d);
            if (x > 700) x = -60;
            if (v <= 0) { last = run; idle = 0; }
            puffT -= d;
            if (v > 160 && puffT <= 0) { const k = qp++ % NP; qx[k] = x - 34; qy[k] = GY - 4 - rnd() * 6; qv[k] = -30 - rnd() * 40; ql[k] = 0.6; puffT = 0.03; }
          } else {
            idle += d;
            if (idle > 1.2) { auto = true; target = 0.55 + 0.45 * rnd(); }
          }
        }
        pitch *= Math.exp(-d * 6);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, GY, W, H - GY);
        g.strokeStyle = C.cream; g.globalAlpha = 0.35; g.lineWidth = 2; g.beginPath();
        for (let i = 0; i < 9; i++) { g.moveTo(20 + i * 72, GY + 40); g.lineTo(56 + i * 72, GY + 40); }
        g.stroke(); g.globalAlpha = 1;
        g.fillStyle = C.cream;
        for (let i = 0; i < NP; i++) {
          if (ql[i] <= 0) continue;
          ql[i] -= d; qx[i] += qv[i] * d; qy[i] -= 22 * d;
          g.globalAlpha = Math.max(0, ql[i]) * 0.6; g.beginPath(); g.arc(qx[i], qy[i], 3 + (0.6 - ql[i]) * 14, 0, TAU); g.fill();
        }
        g.globalAlpha = Math.min(0.6, v / 1200); g.strokeStyle = C.cyan; g.lineWidth = 2; g.beginPath();
        for (let i = 0; i < 4; i++) { const ly = GY - 16 - i * 11; g.moveTo(x - 52, ly); g.lineTo(x - 52 - v * 0.09 * (1 + (i % 2) * 0.5), ly); }
        g.stroke(); g.globalAlpha = 1;
        g.save();
        g.translate(x, GY); g.translate(-30, -13); g.rotate(pitch + (held || auto ? Math.sin(t * 60) * 0.012 * charge : 0)); g.translate(30, 13);
        g.fillStyle = C.coral; g.beginPath(); g.roundRect(-48, -36, 96, 24, 9); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.roundRect(-24, -54, 44, 22, 8); g.fill();
        g.fillStyle = C.cyan; g.beginPath(); g.roundRect(-2, -50, 18, 14, 4); g.fill();
        g.fillStyle = C.amber; g.beginPath(); g.arc(44, -25, 4, 0, TAU); g.fill();
        wheelAt(-28); wheelAt(28);
        g.restore();
        g.fillStyle = C.navy; g.beginPath(); g.roundRect(x - 40, GY - 82, 80, 9, 4); g.fill();
        g.fillStyle = C.amber; g.beginPath(); g.roundRect(x - 38, GY - 80, 76 * charge, 5, 2.5); g.fill();
        g.fillStyle = C.cream; g.globalAlpha = 0.7; g.font = '15px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
        g.fillText('run ' + Math.round(v > 0 ? run : last) + ' px', W - 14, 30);
        g.globalAlpha = 0.5; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left';
        g.fillText('drag the car backward, then let go', 14, 30);
        g.globalAlpha = 1;
      };
    },
  });
})();
