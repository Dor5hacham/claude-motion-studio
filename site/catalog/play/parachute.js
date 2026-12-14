/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground parachute toys: tap the sky to drop small jumpers that free fall, snap a canopy open, swing under it in the wind and roll onto a target, and toy parachutes that ride air vents (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, GY = 318, MJ = 40, MP = 90, G0 = 420, LN = 34, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  EX.add({
    cat: 'play', id: 'w4chute-drop-zone', title: 'Parachute drop zone', aka: 'skydiver toy, parachute opening shock, canopy inflation, pendulum under a canopy, spot landing', tool: 'Canvas 2D + spring and pendulum physics', runs: 'CPU',
    notice: 'Little jumpers leave the plane, free fall with arms spread, then the canopy snaps open, overshoots and wobbles while the jumper swings under it like a pendulum. The inflation is a damped spring, air drag grows with the open canopy area, and wind plus a little steering carries each jumper to a roll landing near the bullseye. Tap the sky to drop a jumper at that spot, drag across the sky for a line of them, and drag the target along the ground.',
    use: 'game feel prototypes, physics explainers, playful hero sections',
    params: [
      { key: 'wind', label: 'Wind', min: -1, max: 1, step: 0.05, value: 0.35 },
      { key: 'open', label: 'Opening height', min: 60, max: 240, step: 5, value: 150, unit: ' px' },
      { key: 'size', label: 'Canopy size', min: 0.6, max: 1.6, step: 0.05, value: 1 },
      { key: 'rate', label: 'Jumpers per minute', min: 0, max: 40, step: 1, value: 16 },
    ],
    prompt: 'Small flat figures jump from a little plane, free fall with arms spread, then open round parachutes {open} above the ground with a snap, an overshoot and a wobble, canopy size {size}, wind {wind}, {rate} jumpers per minute, each one swings like a pendulum under the canopy, drifts with a windsock and lands with a roll on a bullseye target, flat vector style in cream, coral, amber and cyan on a near-black background.',
    controls: [{ label: 'Mass drop', fn: L => { if (L.mass) L.mass(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(41);
      const COLS = [C.coral, C.amber, C.cyan, C.violet, C.green];
      const J = [];
      for (let i = 0; i < MJ; i++) J.push({ on: 0, st: 0, x: 0, y: 0, vx: 0, vy: 0, cx: 0, cy: 0, cvx: 0, cvy: 0, th: 0, thv: 0, s: 0, sv: 0, stz: 0, stv: 0, col: C.coral, ph: 0, tm: 0, rot: 0, vr: 0, cs: 0, dist: 0, a: 1, tilt: 0 });
      const qx = new Float32Array(MP), qy = new Float32Array(MP), qvx = new Float32Array(MP), qvy = new Float32Array(MP), ql = new Float32Array(MP);
      const stars = []; for (let i = 0; i < 46; i++) stars.push([rnd() * W, rnd() * (GY - 40), 0.5 + rnd() * 1.1, rnd() * TAU]);
      const clouds = []; for (let i = 0; i < 5; i++) clouds.push([rnd() * W, 70 + rnd() * 150, 26 + rnd() * 26]);
      let time = 0, tx = 430, planeX = 120, planeDir = 1, acc = 0.6, nj = 0, rr = 0, qi = 0, landed = 0, best = -1, wv = 0;
      let down = false, dragT = false, lx = 0, ly = 0, hx = -1, hy = -1, pulse = 9;
      const sky = g.createLinearGradient(0, 0, 0, GY); sky.addColorStop(0, C.bg); sky.addColorStop(1, C.navy);

      const spawn = (x, y, vx) => {
        let k = -1, old = -1;
        for (let i = 0; i < MJ; i++) { if (!J[i].on) { k = i; break; } if (J[i].st === 3 && J[i].tm > old) { old = J[i].tm; k = i; } }
        if (k < 0) { rr = (rr + 1) % MJ; k = rr; }
        const j = J[k];
        j.on = 1; j.st = 0; j.x = x; j.y = y; j.vx = vx; j.vy = 30; j.th = 0; j.thv = 0; j.s = 0; j.sv = 0; j.stz = 0; j.stv = 0;
        j.col = COLS[nj++ % COLS.length]; j.ph = rnd() * TAU; j.tm = 0; j.rot = 0; j.vr = 0; j.cs = 0; j.dist = 0; j.a = 1; j.tilt = 0;
      };
      const puff = (x, n) => { for (let i = 0; i < n; i++) { qx[qi] = x; qy[qi] = GY - 1; qvx[qi] = (rnd() - 0.5) * 90; qvy[qi] = -20 - rnd() * 50; ql[qi] = 0.5 + rnd() * 0.4; qi = (qi + 1) % MP; } };
      L.mass = () => { for (let i = 0; i < 9; i++) spawn(60 + i * 65 + (rnd() - 0.5) * 20, 22 + rnd() * 46, (rnd() - 0.5) * 60); };
      spawn(190, 40, 30); spawn(330, 96, -20); spawn(500, 132, 10);

      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); down = true; stage.setPointerCapture(e.pointerId);
        if (y > GY - 22) { dragT = true; tx = clamp(x, 40, 600); } else { dragT = false; spawn(x, y, 0); lx = x; ly = y; }
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e); hx = x; hy = y;
        if (!down) return;
        if (dragT) tx = clamp(x, 40, 600);
        else if (Math.hypot(x - lx, y - ly) > 46 && y < GY - 30) { spawn(x, y, clamp((x - lx) * 0.8, -90, 90)); lx = x; ly = y; }
      });
      const up = () => { down = false; dragT = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { hx = -1; });

      const step = d => {
        const size = L.p.size, sz2 = size * size;
        wv = L.p.wind * 70 + (Math.sin(time * 0.7) + Math.sin(time * 1.9 + 1.3)) * 10 * (0.3 + Math.abs(L.p.wind));
        pulse += d;
        planeX += planeDir * 82 * d;
        if (planeX > W + 60) planeDir = -1; else if (planeX < -60) planeDir = 1;
        acc += L.p.rate / 60 * d;
        if (acc >= 1 && planeX > 60 && planeX < W - 60) { acc = 0; spawn(planeX - planeDir * 6, 52, planeDir * 70); }
        for (let i = 0; i < 5; i++) { const c = clouds[i]; c[0] += (wv * 0.25 + 3) * d; if (c[0] > W + 90) c[0] = -90; else if (c[0] < -90) c[0] = W + 90; }
        for (let i = 0; i < MP; i++) if (ql[i] > 0) { ql[i] -= d; qx[i] += qvx[i] * d; qy[i] += qvy[i] * d; qvy[i] += 90 * d; qvx[i] *= 1 - 2 * d; }
        for (let i = 0; i < MJ; i++) {
          const j = J[i]; if (!j.on) continue;
          if (j.st === 0) {
            j.vy += G0 * d; j.vy /= 1 + 0.0047 * Math.abs(j.vy) * d;
            j.vx += (wv * 0.3 - j.vx) * 0.8 * d;
            j.x += j.vx * d; j.y += j.vy * d;
            if (j.y >= GY - L.p.open) {
              j.st = 1; j.cx = j.x; j.cy = j.y - LN; j.cvx = j.vx; j.cvy = j.vy; j.s = 0.02; j.sv = 0;
              j.stv = j.vy * 0.009; j.thv = (rnd() - 0.5) * 3 + j.vx * 0.02;
            }
          } else if (j.st === 1) {
            j.sv += ((1 - j.s) * 110 - j.sv * 6.5) * d; j.s += j.sv * d;
            const s2 = Math.max(0.03, j.s) ** 2 * sz2, pvx = j.cvx;
            j.cvx += (wv + clamp((tx - j.x) * 0.6, -40, 40) - j.cvx) * 1.6 * Math.min(1, s2) * d;
            j.cvy += G0 * d; j.cvy /= 1 + (0.0047 + 0.26 * s2) * Math.abs(j.cvy) * d;
            j.cx += j.cvx * d; j.cy += j.cvy * d;
            const ax = (j.cvx - pvx) / d;
            j.thv += (-(G0 / LN) * Math.sin(j.th) - ax / LN * Math.cos(j.th) - 0.9 * j.thv) * d; j.th += j.thv * d;
            j.stv += (-220 * j.stz - 9 * j.stv) * d; j.stz += j.stv * d;
            const ln = LN * (1 + j.stz);
            j.x = j.cx + Math.sin(j.th) * ln; j.y = j.cy + Math.cos(j.th) * ln; j.tilt = -j.th * 0.5;
            if (j.y + 16 >= GY) {
              j.st = 2; j.tm = 0; j.y = GY - 16;
              j.vr = clamp(j.cvx + LN * j.thv * Math.cos(j.th), -95, 95);
              if (Math.abs(j.vr) < 28) j.vr = j.vr < 0 ? -28 : 28;
              puff(j.x, 7);
            }
          } else {
            j.tm += d;
            j.cs = Math.min(1, j.cs + d / 1.2);
            j.cx += (wv * 0.5 + (wv < 0 ? -22 : 22)) * (1 - j.cs) * d; j.cy += (GY - 1 - j.cy) * 3 * d;
            j.tilt += ((wv < 0 ? -0.12 : 0.12) - j.tilt) * 3 * d;
            if (j.st === 2) {
              j.x += j.vr * d; j.rot += j.vr / 7 * d; j.vr *= Math.exp(-2.2 * d);
              if (j.tm > 0.75) { j.st = 3; j.tm = 0; j.dist = Math.abs(j.x - tx); landed++; if (best < 0 || j.dist < best) best = j.dist; if (j.dist < 12) pulse = 0; }
            } else if (j.tm > 3) { j.a = 1 - (j.tm - 3) / 0.8; if (j.a <= 0) j.on = 0; }
          }
          if (j.x < -50 || j.x > W + 50) j.on = 0;
        }
      };

      const canopy = (j, size) => {
        const R = 26 * size, s = Math.max(0.02, j.s), flat = 1 - 0.72 * j.cs;
        const w = R * (0.15 + 0.85 * s), h = R * (0.72 + (s < 1 ? 0.8 * (1 - s) : -0.35 * (s - 1))) * flat;
        const ct = Math.cos(j.tilt), sn = Math.sin(j.tilt);
        if (j.st === 1) {
          const a = -j.th, ca = Math.cos(a), sa = Math.sin(a);
          g.strokeStyle = C.cream; g.globalAlpha = 0.55 * j.a; g.lineWidth = 0.9; g.beginPath();
          for (let i = 0; i < 5; i++) {
            const p = -w + w * i / 2, hx = i < 2 ? -4 : i > 2 ? 4 : 0, hy = i === 2 ? -1 : -8;
            g.moveTo(j.cx + p * ct, j.cy + p * sn); g.lineTo(j.x + hx * ca - hy * sa, j.y + hx * sa + hy * ca);
          }
          g.stroke();
        }
        g.save(); g.translate(j.cx, j.cy); g.rotate(j.tilt);
        g.globalAlpha = j.a * (1 - 0.5 * j.cs); g.fillStyle = j.col;
        g.beginPath(); g.moveTo(-w, 0); g.bezierCurveTo(-w * 1.05, -h * 1.35, w * 1.05, -h * 1.35, w, 0);
        for (let i = 3; i >= 0; i--) { const p = -w + w * i / 2; g.quadraticCurveTo(p + w / 4, -h * 0.2, p, 0); }
        g.closePath(); g.fill();
        g.globalAlpha *= 0.3; g.fillStyle = C.cream;
        g.beginPath(); g.moveTo(-w * 0.5, -h * 0.1); g.bezierCurveTo(-w * 0.5, -h * 1.3, w * 0.5, -h * 1.3, w * 0.5, -h * 0.1); g.closePath(); g.fill();
        g.restore();
      };
      const figure = (j, t) => {
        g.strokeStyle = C.cream; g.fillStyle = C.cream; g.lineWidth = 2.2; g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = j.a;
        g.save();
        if (j.st === 2) {
          const u = j.tm / 0.75;
          g.translate(j.x, j.y + 9 - Math.abs(Math.sin(u * Math.PI * 2)) * 7 * (1 - u)); g.rotate(j.rot);
          g.beginPath(); g.arc(0, 0, 5.5, -1.1, 3.7); g.stroke();
          g.beginPath(); g.arc(1.5, -4.6, 3.4, 0, TAU); g.fill();
          g.restore(); return;
        }
        const cheer = j.st === 3 && j.dist < 30;
        const hop = cheer ? Math.abs(Math.sin(j.tm * 9)) * 6 * Math.max(0, 1 - j.tm / 2) : 0;
        g.translate(j.x, j.y - hop);
        g.rotate(j.st === 0 ? Math.sin(t * 7 + j.ph) * 0.3 : j.st === 1 ? -j.th : 0);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 9);
        if (j.st === 0) {
          const k = Math.sin(t * 13 + j.ph) * 1.5;
          g.moveTo(-8, -5 + k); g.lineTo(0, 1); g.lineTo(8, -5 - k); g.moveTo(-6, 15 - k); g.lineTo(0, 9); g.lineTo(6, 15 + k);
        } else if (j.st === 1) {
          const k = clamp(j.thv * 2.2, -4, 4);
          g.moveTo(-4, -8); g.lineTo(0, 1); g.lineTo(4, -8); g.moveTo(-2 - k, 16); g.lineTo(0, 9); g.lineTo(2 - k, 16);
        } else {
          if (cheer) { g.moveTo(-6, -7); g.lineTo(0, 1); g.lineTo(6, -7); } else { g.moveTo(-4, 9); g.lineTo(0, 1); g.lineTo(4, 9); }
          g.moveTo(-3, 16); g.lineTo(0, 9); g.lineTo(3, 16);
        }
        g.stroke();
        g.beginPath(); g.arc(0, -4.8, 3.5, 0, TAU); g.fill();
        g.restore();
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (d > 0) { time += d; step(d); }
        const size = L.p.size;
        g.globalAlpha = 1; g.fillStyle = sky; g.fillRect(0, 0, W, H);
        g.fillStyle = C.cream;
        for (let i = 0; i < stars.length; i++) { const s = stars[i]; g.globalAlpha = 0.18 + 0.14 * Math.sin(time * 1.3 + s[3]); g.fillRect(s[0], s[1], s[2], s[2]); }
        g.globalAlpha = 0.06;
        for (let i = 0; i < 5; i++) {
          const c = clouds[i];
          g.beginPath(); g.ellipse(c[0], c[1], c[2] * 1.5, c[2] * 0.42, 0, 0, TAU); g.ellipse(c[0] - c[2] * 0.5, c[1] - c[2] * 0.25, c[2] * 0.7, c[2] * 0.4, 0, 0, TAU); g.ellipse(c[0] + c[2] * 0.45, c[1] - c[2] * 0.32, c[2] * 0.6, c[2] * 0.42, 0, 0, TAU); g.fill();
        }
        // opening height line
        const oy = GY - L.p.open;
        g.globalAlpha = 0.16; g.strokeStyle = C.cream; g.lineWidth = 1; g.setLineDash([4, 9]);
        g.beginPath(); g.moveTo(0, oy); g.lineTo(W, oy); g.stroke(); g.setLineDash([]);
        g.globalAlpha = 0.34; g.font = '14px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillText('canopy opens here', W - 12, oy - 6);
        // ground, target and windsock
        g.globalAlpha = 1; g.fillStyle = C.navy; g.fillRect(0, GY, W, H - GY);
        g.globalAlpha = 0.3; g.fillStyle = C.cream; g.fillRect(0, GY, W, 1.5);
        g.globalAlpha = 1;
        g.fillStyle = C.coral; g.beginPath(); g.ellipse(tx, GY + 9, 38, 7, 0, 0, TAU); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.ellipse(tx, GY + 9, 25, 4.6, 0, 0, TAU); g.fill();
        g.fillStyle = C.coral; g.beginPath(); g.ellipse(tx, GY + 9, 11, 2.2, 0, 0, TAU); g.fill();
        if (pulse < 0.8) { g.globalAlpha = 1 - pulse / 0.8; g.strokeStyle = C.amber; g.lineWidth = 2.5; g.beginPath(); g.ellipse(tx, GY + 9, 38 + pulse * 70, 7 + pulse * 13, 0, 0, TAU); g.stroke(); }
        if (hx >= 0 && hy < GY - 22 && !down) {
          g.globalAlpha = 0.4; g.strokeStyle = C.cream; g.lineWidth = 1.2; g.setLineDash([3, 4]);
          g.beginPath(); g.arc(hx, hy, 10, 0, TAU); g.moveTo(hx, hy + 14); g.lineTo(hx, Math.max(hy + 14, oy)); g.stroke(); g.setLineDash([]);
        }
        const sdir = wv < 0 ? -1 : 1, sstr = Math.min(1, Math.abs(wv) / 60), sang = (1 - sstr) * 1.25 + Math.sin(time * 6) * 0.08 * (0.3 + sstr);
        g.strokeStyle = C.cream; g.lineWidth = 2; g.globalAlpha = 0.8; g.beginPath(); g.moveTo(34, GY); g.lineTo(34, GY - 40); g.stroke();
        g.save(); g.translate(34, GY - 37); g.scale(sdir, 1); g.rotate(sang); g.globalAlpha = 0.95;
        for (let i = 0; i < 4; i++) {
          const x0 = i * 7, x1 = x0 + 7, h0 = 5.5 - i * 0.9, h1 = 5.5 - (i + 1) * 0.9;
          g.fillStyle = i % 2 ? C.cream : C.amber; g.beginPath(); g.moveTo(x0, -h0); g.lineTo(x1, -h1); g.lineTo(x1, h1); g.lineTo(x0, h0); g.closePath(); g.fill();
        }
        g.restore();
        // plane
        g.save(); g.translate(planeX, 44 + Math.sin(time * 1.7) * 2); g.scale(planeDir, 1); g.globalAlpha = 0.92;
        g.fillStyle = C.cream; g.beginPath(); g.ellipse(0, 0, 21, 5.5, 0, 0, TAU); g.fill();
        g.beginPath(); g.moveTo(-19, -1); g.lineTo(-27, -11); g.lineTo(-20, -11); g.lineTo(-12, -2); g.closePath(); g.fill();
        g.fillStyle = C.cyan; g.beginPath(); g.ellipse(-1, 3, 10, 2.6, -0.12, 0, TAU); g.fill();
        g.fillStyle = C.navy; g.fillRect(7, -3.4, 6, 3);
        g.strokeStyle = C.amber; g.lineWidth = 1.6; const ph = Math.sin(time * 46) * 8;
        g.beginPath(); g.moveTo(22, -ph); g.lineTo(22, ph); g.stroke();
        g.restore();
        // dust
        g.fillStyle = C.cream;
        for (let i = 0; i < MP; i++) if (ql[i] > 0) { g.globalAlpha = Math.min(0.5, ql[i]); g.beginPath(); g.arc(qx[i], qy[i], 1.5 + (0.9 - ql[i]) * 3, 0, TAU); g.fill(); }
        // jumpers
        for (let i = 0; i < MJ; i++) { const j = J[i]; if (j.on && j.st > 0) canopy(j, size); }
        for (let i = 0; i < MJ; i++) {
          const j = J[i]; if (!j.on) continue;
          if (j.st === 0) {
            g.globalAlpha = 0.3; g.strokeStyle = C.cream; g.lineWidth = 1; g.beginPath();
            const n = Math.min(26, j.vy * 0.09);
            g.moveTo(j.x - 5, j.y - 10); g.lineTo(j.x - 5, j.y - 10 - n); g.moveTo(j.x + 5, j.y - 12); g.lineTo(j.x + 5, j.y - 12 - n * 0.7); g.stroke();
          }
          figure(j, time);
          if (j.st === 3 && j.tm < 2.4) {
            const hit = j.dist < 12;
            g.globalAlpha = j.a * Math.min(1, (2.4 - j.tm) * 2); g.fillStyle = hit ? C.amber : C.cream;
            g.font = (hit ? '600 16px' : '14px') + ' system-ui, sans-serif'; g.textAlign = 'center';
            g.fillText(hit ? 'bullseye' : Math.round(j.dist) + ' px', clamp(j.x, 40, W - 40), j.y - 20 - Math.min(1, j.tm * 2) * 14);
          }
        }
        // readout and hint
        g.globalAlpha = 0.62; g.fillStyle = C.cream; g.font = '15px system-ui, sans-serif'; g.textAlign = 'left';
        g.fillText('landed ' + landed + (best >= 0 ? '   closest ' + Math.round(best) + ' px' : ''), 14, 22);
        g.globalAlpha = 0.5; g.textAlign = 'right'; g.font = '18px system-ui, sans-serif'; g.fillText('tap the sky to drop a jumper, drag the target', W - 12, 22);
        g.globalAlpha = 1;
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4chute-vent-toys', title: 'Toy parachutes over air vents', aka: 'toy parachute toss, updraft hover, air column float, streamer then canopy, quadratic drag', tool: 'Canvas 2D + quadratic air drag', runs: 'CPU',
    notice: 'Smiling toy weights hang under parachutes and bob on three columns of air that rise from floor vents. Each canopy fills only when air meets it from below, so drag follows the square of the speed through the air: a toy thrown up trails a limp streamer, flips at the top and snaps open again. Drag a toy and throw it, or tap empty air for a puff that scatters them.',
    use: 'game feel prototypes, drag physics explainers, playful loading scenes',
    params: [
      { key: 'lift', label: 'Vent lift', min: 0.2, max: 1.5, step: 0.05, value: 1 },
      { key: 'size', label: 'Canopy size', min: 0.6, max: 1.5, step: 0.05, value: 1 },
      { key: 'wind', label: 'Side wind', min: -1, max: 1, step: 0.05, value: 0 },
      { key: 'count', label: 'Toys', min: 1, max: 8, step: 1, value: 5 },
    ],
    prompt: 'A set of {count} toy parachutes with round smiling weights that hover and bob over three floor air vents, vent lift {lift}, canopy size {size}, side wind {wind}, one toy thrown upward so its canopy collapses into a streamer, flips at the top and snaps open again, thin cyan air streaks rising from the vents, flat vector style in cream, coral, amber and cyan on a near-black background.',
    controls: [{ label: 'Toss them all', fn: L => { if (L.toss) L.toss(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(77), FY = 330, MT = 8, R0 = 8, VX = [130, 320, 510], UP = -Math.PI / 2;
      const COLS = [C.coral, C.amber, C.cyan, C.violet, C.green];
      const T = [];
      for (let i = 0; i < MT; i++) T.push({ x: VX[i % 3] + (i > 2 ? (i % 2 ? 34 : -34) : 0) + (rnd() - 0.5) * 8, y: 110 + rnd() * 100, vx: 0, vy: 0, a: UP, av: 0, s: 0.6, sv: 0, col: COLS[i % 5] });
      let time = 0, grab = -1, mx = 0, my = 0, puffT = 9, puffX = 0, puffY = 0, n = 5;
      const vs = v => L.p.lift * (0.75 + 0.35 * Math.sin(time * 0.9 + v * 2.1));
      L.toss = () => { for (let i = 0; i < MT; i++) { T[i].vy = -430 - rnd() * 260; T[i].vx = (rnd() - 0.5) * 320; } };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y; stage.setPointerCapture(e.pointerId);
        let bd = 36 * 36; grab = -1;
        for (let i = 0; i < n; i++) { const d2 = (T[i].x - x) ** 2 + (T[i].y - y) ** 2; if (d2 < bd) { bd = d2; grab = i; } }
        if (grab < 0) {
          puffT = 0; puffX = x; puffY = y;
          for (let i = 0; i < n; i++) { const t = T[i], dx = t.x - x, dy = t.y - y, q = Math.hypot(dx, dy) + 0.01; if (q < 170) { const f = 460 * (1 - q / 170) / q; t.vx += dx * f; t.vy += dy * f; } }
        }
      });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); mx = x; my = y; });
      const up = () => { grab = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      const step = d => {
        const sz2 = L.p.size * L.p.size;
        puffT += d;
        for (let i = 0; i < n; i++) {
          const t = T[i];
          let u = L.p.wind * 40, w = 0;
          const hg = clamp(1 - (FY - t.y) / 250, 0, 1);
          for (let v = 0; v < 3; v++) { const dx = VX[v] - t.x, st = vs(v); w -= st * 150 * Math.exp(-dx * dx / 2500) * hg; u += dx * 0.9 * Math.exp(-dx * dx / 8100) * Math.min(1, st); }
          if (i === grab) {
            const k = Math.min(1, 22 * d);
            t.vx += (clamp((mx - t.x) * 14, -1000, 1000) - t.vx) * k; t.vy += (clamp((my - t.y) * 14, -1000, 1000) - t.vy) * k;
          } else {
            t.vy += G0 * d;
            let rx = t.vx - u, ry = t.vy - w;
            const k = (0.002 + 0.207 * t.s * t.s * sz2) * Math.hypot(rx, ry) * d;
            rx /= 1 + k; ry /= 1 + k; t.vx = u + rx; t.vy = w + ry;
            for (let j = 0; j < n; j++) if (j !== i) { const o = T[j], dx = t.x - o.x, dy = t.y - o.y, q = Math.hypot(dx, dy) + 0.01; if (q < 62) { const f = (62 - q) * 9 * d / q; t.vx += dx * f; t.vy += dy * f; } }
          }
          t.x += t.vx * d; t.y += t.vy * d;
          if (t.y > FY - R0) { t.y = FY - R0; t.vy = t.vy > 90 ? -t.vy * 0.3 : Math.min(t.vy, 0); t.vx += (u - t.vx) * 2 * d; }
          if (t.y < 14) { t.y = 14; t.vy = Math.abs(t.vy) * 0.4; }
          if (t.x < 14) { t.x = 14; t.vx = Math.abs(t.vx) * 0.5; } else if (t.x > W - 14) { t.x = W - 14; t.vx = -Math.abs(t.vx) * 0.5; }
          const rx = t.vx - u, ry = t.vy - w, rs = Math.hypot(rx, ry), tg = rs > 14 ? Math.atan2(-ry, -rx) : UP;
          const st = rs > 14 ? clamp(Math.cos(t.a - tg) * rs / 40, 0.1, 1) : 0.16;
          t.sv += ((st - t.s) * 110 - t.sv * 7) * d; t.s = Math.max(0.03, t.s + t.sv * d);
          t.av += (Math.atan2(Math.sin(tg - t.a), Math.cos(tg - t.a)) * 45 - t.av * 5) * d; t.a += t.av * d;
        }
      };

      return (_t, dt) => {
        const d = Math.min(dt, 0.05);
        n = L.p.count | 0;
        if (grab >= n) grab = -1;
        if (d > 0) { time += d; step(d); }
        g.globalAlpha = 1; g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, FY, W, H - FY);
        g.lineCap = 'round';
        for (let v = 0; v < 3; v++) {
          const st = vs(v);
          g.strokeStyle = C.cyan; g.lineWidth = 2;
          for (let i = 0; i < 9; i++) {
            const q = (time * (0.35 + 0.3 * st) + i * 0.137 + v * 0.31) % 1, x = VX[v] + ((i * 37) % 60 - 30) * (1 + q * 0.5), y = FY - 4 - q * 190 * (0.4 + 0.6 * st);
            g.globalAlpha = Math.min(1, st) * 0.6 * Math.sin(q * Math.PI); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 12 - 10 * st); g.stroke();
          }
          g.globalAlpha = 1; g.fillStyle = C.amber; g.fillRect(VX[v] - 34, FY - 1, 68, 6);
          g.fillStyle = C.bg; for (let i = 0; i < 6; i++) g.fillRect(VX[v] - 28 + i * 10, FY + 1, 6, 2);
        }
        if (puffT < 0.5) { g.globalAlpha = (1 - puffT * 2) * 0.5; g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.arc(puffX, puffY, 8 + puffT * 320, 0, TAU); g.stroke(); }
        const R = 24 * L.p.size, ln = 30 * (0.7 + 0.3 * L.p.size);
        for (let i = 0; i < n; i++) {
          const t = T[i], s = t.s, cx = t.x + Math.cos(t.a) * ln, cy = t.y + Math.sin(t.a) * ln, rot = t.a + Math.PI / 2, cr = Math.cos(rot), sr = Math.sin(rot);
          const w = R * (0.15 + 0.85 * s), h = R * (0.72 + 0.8 * Math.max(0, 1 - s));
          g.globalAlpha = 0.55; g.strokeStyle = C.cream; g.lineWidth = 0.9; g.beginPath();
          for (let k = 0; k < 5; k++) { const p = -w + w * k / 2; g.moveTo(cx + p * cr, cy + p * sr); g.lineTo(t.x, t.y); }
          g.stroke();
          g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha = 1; g.fillStyle = t.col;
          g.beginPath(); g.moveTo(-w, 0); g.bezierCurveTo(-w * 1.05, -h * 1.35, w * 1.05, -h * 1.35, w, 0);
          for (let k = 3; k >= 0; k--) { const p = -w + w * k / 2; g.quadraticCurveTo(p + w / 4, -h * 0.2, p, 0); }
          g.closePath(); g.fill();
          g.globalAlpha = 0.3; g.fillStyle = C.cream;
          g.beginPath(); g.moveTo(-w * 0.5, -h * 0.1); g.bezierCurveTo(-w * 0.5, -h * 1.3, w * 0.5, -h * 1.3, w * 0.5, -h * 0.1); g.closePath(); g.fill();
          g.restore();
          g.globalAlpha = 1; g.fillStyle = C.cream; g.beginPath(); g.arc(t.x, t.y, i === grab ? R0 + 1.5 : R0, 0, TAU); g.fill();
          g.fillStyle = C.bg; g.beginPath(); g.arc(t.x - 2.8, t.y - 1.6, 1.3, 0, TAU); g.arc(t.x + 2.8, t.y - 1.6, 1.3, 0, TAU); g.fill();
          g.strokeStyle = C.bg; g.lineWidth = 1.2; g.beginPath();
          if (Math.abs(t.vy) > 160 || i === grab) g.arc(t.x, t.y + 3, 1.6, 0, TAU); else g.arc(t.x, t.y + 1, 3.6, 0.3, Math.PI - 0.3);
          g.stroke();
        }
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('throw a toy, or tap the air for a puff', 14, 26);
        g.globalAlpha = 1;
      };
    },
  });
})();
