/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground skater on a halfpipe: hold to crouch, release on the walls to pump, spin above the rim and squash on landing (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4skate-halfpipe-pump', title: 'Halfpipe pump skater', aka: 'vert ramp skater, pump the transition, skateboard halfpipe toy, air and spin, squash on landing', tool: 'Canvas 2D + arc length physics', runs: 'CPU',
    notice: 'A stick skater rolls back and forth in a halfpipe, flies above the rim, spins and squashes when the board lands. The skater is one point that slides along the arc length of the ramp, and each release from a crouch adds speed, the same way a real skater pumps the curved wall. Hold the pointer down to crouch and release on a wall to pump higher; leave it alone and the skater rides by itself.',
    use: 'game feel prototypes, physics explainers, playful hero sections',
    params: [
      { key: 'pump', label: 'Pump power', min: 0.3, max: 2, step: 0.05, value: 1 },
      { key: 'gravity', label: 'Gravity', min: 400, max: 1600, step: 20, value: 900 },
      { key: 'spin', label: 'Spins per second', min: 0, max: 3, step: 0.1, value: 1.4 },
      { key: 'grip', label: 'Rolling drag', min: 0, max: 0.6, step: 0.02, value: 0.16 },
    ],
    prompt: 'A simple stick figure skater riding a halfpipe seen from the side, pump power {pump}, gravity {gravity}, {spin} spins per second in the air above the rim, rolling drag {grip}, crouch at the bottom and stand up on the curved wall, squash and dust on landing, a fading trail, flat vector style in cream, coral and cyan on a near-black background.',
    controls: [{ label: 'Big air', fn: L => { if (L.boost) L.boost(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const CX = 320, F = 180, R = 130, FY = 300, RY = FY - R, SMAX = F / 2 + R * Math.PI / 2, AIRMAX = 122;
      let s = -SMAX * 0.8, v = 0, air = false, side = 1, hgt = 0, vy = 0, ta = 0, T = 1, turns = 0;
      let down = false, wasHeld = false, crouch = 0, squash = 0, lastInput = -9, time = 0, mx = CX, bestH = 0, popT = 0, popS = '', aiTarget = 60;
      const TN = 40, tx = new Float32Array(TN), ty = new Float32Array(TN); let th0 = 0, tc = 0;
      const DN = 36, dx = new Float32Array(DN), dy = new Float32Array(DN), dvx = new Float32Array(DN), dvy = new Float32Array(DN), dl = new Float32Array(DN); let di = 0;
      const rnd = EX.rng ? EX.rng(7) : Math.random;
      L.boost = () => { if (!air) { const dir = v ? Math.sign(v) : 1; v = dir * Math.sqrt(2 * L.p.gravity * (R + AIRMAX)); } lastInput = time; };
      stage.addEventListener('pointerdown', e => { const [x] = at(stage, e); mx = x; down = true; lastInput = time; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { const [x] = at(stage, e); mx = x; if (down) lastInput = time; });
      const up = () => { down = false; lastInput = time; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const theta = () => { const a = Math.abs(s); return a > F / 2 ? (a - F / 2) / R : 0; };
      const dust = (x, y, n, sp) => {
        for (let i = 0; i < n; i++) { dx[di] = x; dy[di] = y; dvx[di] = (rnd() - 0.5) * sp; dvy[di] = -rnd() * sp * 0.6; dl[di] = 0.5 + rnd() * 0.3; di = (di + 1) % DN; }
      };
      const feetX = () => air ? CX + side * (F / 2 + R) : CX + Math.sign(s) * (Math.min(Math.abs(s), F / 2) + R * Math.sin(theta()));
      const feetY = () => air ? RY - hgt : FY - R + R * Math.cos(theta());
      const step = d => {
        const G = L.p.gravity;
        if (air) {
          vy -= G * d; hgt += vy * d; ta += d;
          if (hgt > bestH) bestH = hgt;
          if (hgt <= 0 && vy < 0) {
            air = false; hgt = 0; s = side * SMAX; v = -side * Math.abs(vy) * 0.97; squash = 1;
            if (turns > 0) { popS = String(turns * 360); popT = 1.2; }
            dust(feetX() - side * 4, RY + 6, 10, 160);
          }
        } else {
          const sg = Math.sign(s);
          v -= sg * G * Math.sin(theta()) * d;
          v -= v * L.p.grip * d;
          s += v * d;
          if (Math.abs(s) >= SMAX) {
            side = Math.sign(s); s = side * SMAX;
            if (Math.abs(v) > 40) {
              air = true; vy = Math.min(Math.abs(v), Math.sqrt(2 * G * AIRMAX)); hgt = 0; ta = 0; T = 2 * vy / G; turns = Math.round(T * L.p.spin); v = 0;
            } else v = 0;
          }
        }
      };
      const limb = (x0, y0, x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        const G = L.p.gravity, idle = time - lastInput > 2.5, th = theta(), up2 = v * Math.sign(s) > 0;
        let held = down;
        if (idle) {
          const E = air ? G * (R + hgt) + vy * vy / 2 : v * v / 2 + G * R * (1 - Math.cos(th));
          held = !air && E < G * (R + aiTarget) && !(th > 0.55 && up2);
        }
        if (held) crouch = Math.min(1, crouch + d * 3.5);
        else {
          if (wasHeld && !air && crouch > 0.15) {
            const dir = Math.abs(v) > 15 ? Math.sign(v) : (idle ? 1 : (mx > feetX() ? 1 : -1));
            v += dir * (th > 0.15 ? 150 : 95) * L.p.pump * crouch;
            dust(feetX(), feetY(), 5, 90);
            if (idle) aiTarget = 25 + rnd() * 90;
          }
          crouch = Math.max(0, crouch - d * 8);
        }
        wasHeld = held;
        step(d / 2); step(d / 2);
        squash = Math.max(0, squash - d * 4); popT = Math.max(0, popT - d); bestH = Math.max(0, bestH - d * 6);

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // ramp body
        g.fillStyle = C.navy; g.beginPath();
        g.moveTo(0, RY); g.lineTo(CX - F / 2 - R, RY);
        g.arc(CX - F / 2, RY, R, Math.PI, Math.PI / 2, true);
        g.lineTo(CX + F / 2, FY);
        g.arc(CX + F / 2, RY, R, Math.PI / 2, 0, true);
        g.lineTo(W, RY); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
        g.strokeStyle = C.cyan; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = 0.9;
        g.beginPath(); g.moveTo(0, RY); g.lineTo(CX - F / 2 - R, RY);
        g.arc(CX - F / 2, RY, R, Math.PI, Math.PI / 2, true);
        g.lineTo(CX + F / 2, FY);
        g.arc(CX + F / 2, RY, R, Math.PI / 2, 0, true);
        g.lineTo(W, RY); g.stroke(); g.globalAlpha = 1;
        g.fillStyle = C.amber;
        g.beginPath(); g.arc(CX - F / 2 - R, RY, 4.5, 0, 6.3); g.arc(CX + F / 2 + R, RY, 4.5, 0, 6.3); g.fill();
        // best air line
        if (bestH > 8) {
          g.globalAlpha = Math.min(0.7, bestH / 60); g.strokeStyle = C.amber; g.lineWidth = 1.5; g.setLineDash([6, 7]);
          g.beginPath(); g.moveTo(0, RY - bestH - 36); g.lineTo(W, RY - bestH - 36); g.stroke(); g.setLineDash([]);
          g.fillStyle = C.amber; g.font = '15px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
          g.fillText('best air', CX, RY - bestH - 42); g.globalAlpha = 1;
        }
        // skater pose
        const fx = feetX(), fy = feetY(), rot = air ? -side * Math.PI / 2 : -Math.sign(s) * th;
        const k = air ? Math.min(1, ta / T) : 0, sp = air ? side * turns * Math.PI * 2 * (k * k * (3 - 2 * k)) : 0;
        const cxs = fx + Math.sin(rot) * 20, cys = fy - Math.cos(rot) * 20;
        tx[th0] = cxs; ty[th0] = cys; th0 = (th0 + 1) % TN; if (tc < TN) tc++;
        g.fillStyle = C.cyan;
        for (let i = 0; i < tc; i++) { const j = (th0 - 1 - i + TN * 2) % TN; g.globalAlpha = 0.35 * (1 - i / tc); g.beginPath(); g.arc(tx[j], ty[j], 3.2 * (1 - i / tc) + 0.6, 0, 6.3); g.fill(); }
        g.globalAlpha = 1;
        // dust
        g.fillStyle = C.cream;
        for (let i = 0; i < DN; i++) {
          if (dl[i] <= 0) continue;
          dl[i] -= d; dvy[i] += 300 * d; dx[i] += dvx[i] * d; dy[i] += dvy[i] * d;
          g.globalAlpha = Math.max(0, dl[i]) * 0.9; g.beginPath(); g.arc(dx[i], dy[i], 2.2, 0, 6.3); g.fill();
        }
        g.globalAlpha = 1;
        const c = air ? 0.55 * Math.sin(Math.PI * k) : crouch, tuck = Math.min(1, c + squash * 0.6);
        g.save();
        g.translate(fx, fy); g.rotate(rot);
        g.translate(0, -20); g.rotate(sp); g.translate(0, 20);
        g.scale(1 + 0.3 * squash, 1 - 0.3 * squash);
        // board and wheels
        g.strokeStyle = C.coral; g.lineWidth = 4.5;
        g.beginPath(); g.moveTo(-21, -8); g.lineTo(-16, -5); g.lineTo(16, -5); g.lineTo(21, -8); g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.arc(-11, -1.5, 3, 0, 6.3); g.arc(11, -1.5, 3, 0, 6.3); g.fill();
        // body
        const hy = -8 - (24 - 12 * tuck), shy = hy - 17 + 3 * tuck, lean = 4 * tuck;
        g.strokeStyle = C.cream; g.lineWidth = 4;
        limb(-9, -8, -6 - 6 * tuck, (hy - 8) / 2, 0, hy);
        limb(9, -8, 6 + 6 * tuck, (hy - 8) / 2, 0, hy);
        g.beginPath(); g.moveTo(0, hy); g.lineTo(lean, shy); g.stroke();
        const armY = air ? shy - 9 : shy + 9 - 5 * tuck, wob = Math.sin(time * 9) * 1.5;
        limb(lean, shy + 2, lean - 9, (shy + armY) / 2 + 3, lean - 17, armY + wob);
        limb(lean, shy + 2, lean + 9, (shy + armY) / 2 + 3, lean + 17, armY - wob);
        g.fillStyle = C.cream; g.beginPath(); g.arc(lean * 1.4, shy - 8, 6.5, 0, 6.3); g.fill();
        g.restore();
        // crouch charge ring
        if (crouch > 0.05 && !air) {
          g.strokeStyle = C.amber; g.lineWidth = 3; g.globalAlpha = 0.85;
          g.beginPath(); g.arc(cxs, cys, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * crouch); g.stroke(); g.globalAlpha = 1;
        }
        if (popT > 0) {
          const a = Math.min(1, popT * 2), yy = RY - 30 - (1.2 - popT) * 30;
          g.globalAlpha = a; g.fillStyle = C.coral; g.font = '700 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
          g.fillText(popS, CX + side * 150, yy); g.globalAlpha = 1;
        }
        g.globalAlpha = 0.55; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.fillText('hold to crouch, release on a wall to pump', CX, H - 16); g.globalAlpha = 1;
      };
    },
  });
})();
