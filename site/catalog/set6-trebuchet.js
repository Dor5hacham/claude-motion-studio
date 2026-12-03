/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground siege toy: a counterweight trebuchet with a real swinging arm and sling that throws a ball at a wall of blocks (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;

  EX.add({
    cat: 'play', id: 'w4treb-siege', title: 'Trebuchet and a wall of blocks', aka: 'counterweight trebuchet, siege engine, sling throw, arm and pendulum, knock down the wall', tool: 'Canvas 2D + position based dynamics', runs: 'CPU',
    notice: 'A heavy counterweight drops, the long arm whips round and the sling throws a ball at a wall of blocks, again and again. The arm and sling are three points held by rigid distance constraints, and the sling lets go when the ball direction falls to the release angle. Tap or click the stage to fire at once, and tune the weight, angle and sling to hit the wall.',
    use: 'physics explainers, game feel prototypes, playful hero sections',
    params: [
      { key: 'weight', label: 'Counterweight', min: 8, max: 15, step: 0.25, value: 12 },
      { key: 'release', label: 'Release angle', min: 15, max: 75, step: 1, value: 45 },
      { key: 'sling', label: 'Sling length', min: 40, max: 80, step: 1, value: 64 },
    ],
    prompt: 'A side view of a counterweight trebuchet throwing a ball at a wall of stacked blocks, counterweight {weight} times the ball mass, sling release angle {release} degrees, sling length {sling} pixels, the arm whipping round, a dotted flight trail, blocks flying off the wall, flat vector style in cream, amber, coral and cyan on a near-black background.',
    controls: [{ label: 'Rebuild wall', fn: L => { if (L.rebuild) L.rebuild(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(41);
      const PX = 150, PY = 200, GY = 305, LA = 95, LC = 34, G = 900, BR = 6, A0 = 2.45;
      // Points: 0 arm tip, 1 counterweight, 2 ball.
      const x = new Float32Array(3), y = new Float32Array(3), vx = new Float32Array(3), vy = new Float32Array(3), qx = new Float32Array(3), qy = new Float32Array(3);
      const im = new Float32Array([1.6, 0.1, 1]);
      const COLS = 4, ROWS = 7, NB = COLS * ROWS, BW = 24, BH = 18, WX = 500;
      const kx = new Float32Array(NB), ky = new Float32Array(NB), kvx = new Float32Array(NB), kvy = new Float32Array(NB), kr = new Float32Array(NB), kw = new Float32Array(NB), kl = new Float32Array(NB), ks = new Uint8Array(NB);
      const TN = 48, tx = new Float32Array(TN), ty = new Float32Array(TN);
      let tn = 0, th = 0, tacc = 0, loadT = 0.8;
      let state = 'load', timer = 0, SL = 64, ang = A0, angFrom = A0, attached = true, range = 0, landed = true, downed = 0, fireNow = false, shake = 0;
      const rebuild = () => {
        for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
          const i = c * ROWS + r;
          kx[i] = WX + c * (BW + 1) + BW / 2; ky[i] = GY - BH / 2 - r * BH; kvx[i] = 0; kvy[i] = 0; kr[i] = 0; kw[i] = 0; kl[i] = 0; ks[i] = 1;
        }
      };
      L.rebuild = rebuild;
      rebuild();
      const pose = a => {
        x[0] = PX + Math.cos(a) * LA; y[0] = PY + Math.sin(a) * LA;
        x[1] = PX - Math.cos(a) * LC; y[1] = PY - Math.sin(a) * LC;
        const by = GY - BR, dy = by - y[0];
        if (dy < SL) { x[2] = x[0] + Math.sqrt(SL * SL - dy * dy); y[2] = by; } else { x[2] = x[0]; y[2] = y[0] + SL; }
        for (let i = 0; i < 3; i++) { vx[i] = 0; vy[i] = 0; }
      };
      const startLoad = quick => {
        let resting = 0;
        for (let i = 0; i < NB; i++) if (ks[i] === 1) resting++;
        if (resting < 10) rebuild();
        angFrom = Math.atan2(y[0] - PY, x[0] - PX); if (angFrom < -Math.PI / 2) angFrom += Math.PI * 2;
        state = 'load'; timer = quick ? 0.25 : 0.8; loadT = timer; attached = true; tn = 0;
      };
      const fire = () => { state = 'swing'; timer = 0; landed = false; im[1] = 1 / (L.p.weight * (0.95 + 0.1 * rnd())); };
      const pin = (i, len) => { const dx = x[i] - PX, dy = y[i] - PY, d = Math.hypot(dx, dy) || 1, s = len / d; x[i] = PX + dx * s; y[i] = PY + dy * s; };
      const link = (a, b, len, rope) => {
        const dx = x[b] - x[a], dy = y[b] - y[a], d = Math.hypot(dx, dy) || 1;
        if (rope && d < len) return;
        const k = (d - len) / d / (im[a] + im[b]);
        x[a] += dx * k * im[a]; y[a] += dy * k * im[a]; x[b] -= dx * k * im[b]; y[b] -= dy * k * im[b];
      };
      const stepArm = h => {
        const n = attached ? 3 : 2, damp = attached ? 0.9997 : 0.996;
        for (let i = 0; i < n; i++) { vy[i] += G * h; vx[i] *= damp; vy[i] *= damp; qx[i] = x[i]; qy[i] = y[i]; x[i] += vx[i] * h; y[i] += vy[i] * h; }
        for (let it = 0; it < 10; it++) {
          pin(0, LA); pin(1, LC); link(0, 1, LA + LC, false);
          if (attached) { link(0, 2, SL, true); if (y[2] > GY - BR) y[2] = GY - BR; }
        }
        for (let i = 0; i < n; i++) { vx[i] = (x[i] - qx[i]) / h; vy[i] = (y[i] - qy[i]) / h; }
      };
      const stepBall = h => {
        vy[2] += G * h; x[2] += vx[2] * h; y[2] += vy[2] * h;
        if (y[2] > GY - BR) {
          if (!landed) { landed = true; range = x[2] - PX; }
          y[2] = GY - BR; vy[2] = -vy[2] * 0.35; vx[2] *= 0.8; if (Math.abs(vy[2]) < 40) vy[2] = 0;
        }
        for (let i = 0; i < NB; i++) {
          if (ks[i] !== 1) continue;
          const dx = x[2] - kx[i], dy = y[2] - ky[i], ox = BW / 2 + BR - Math.abs(dx), oy = BH / 2 + BR - Math.abs(dy);
          if (ox <= 0 || oy <= 0) continue;
          const sp = Math.hypot(vx[2], vy[2]);
          if (!landed) { landed = true; range = x[2] - PX; }
          if (sp > 110) {
            ks[i] = 2; kl[i] = 3; kvx[i] = vx[2] * 0.55 + (rnd() - 0.5) * 80; kvy[i] = vy[2] * 0.3 - 120 - rnd() * 140; kw[i] = (rnd() - 0.5) * 14;
            vx[2] *= 0.6; vy[2] *= 0.6; downed++; shake = 0.25;
          } else if (ox < oy) { x[2] += Math.sign(dx) * ox; vx[2] = -vx[2] * 0.4; } else { y[2] += Math.sign(dy) * oy; vy[2] = -vy[2] * 0.4; vx[2] *= 0.8; }
        }
      };
      const stepBlocks = d => {
        for (let c = 0; c < COLS; c++) {
          let floor = GY;
          for (let r = 0; r < ROWS; r++) {
            const i = c * ROWS + r;
            if (ks[i] !== 1) continue;
            kvy[i] += G * d; ky[i] += kvy[i] * d;
            if (ky[i] + BH / 2 > floor) { ky[i] = floor - BH / 2; kvy[i] = 0; }
            floor = ky[i] - BH / 2;
          }
        }
        for (let i = 0; i < NB; i++) {
          if (ks[i] !== 2) continue;
          kvy[i] += G * d; kx[i] += kvx[i] * d; ky[i] += kvy[i] * d; kr[i] += kw[i] * d; kl[i] -= d;
          if (ky[i] > GY - BH / 2) { ky[i] = GY - BH / 2; kvy[i] = -kvy[i] * 0.4; kvx[i] *= 0.7; kw[i] *= 0.6; }
          if (kl[i] <= 0) ks[i] = 0;
        }
      };
      pose(A0);
      stage.addEventListener('pointerdown', () => {
        // A tap never cancels a shot that is still in the air: it queues the next one.
        if (state === 'ready') fire();
        else if (state === 'load') { fireNow = true; if (loadT > 0.3) { timer *= 0.3 / loadT; loadT = 0.3; } }
        else if (state === 'fly' && landed) { fireNow = true; startLoad(true); }
        else fireNow = true;
      });
      const rowCol = [C.violet, C.cyan, C.green, C.violet, C.cyan, C.green, C.amber];
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (!attached || state !== 'swing') SL = L.p.sling;
        timer += d;
        if (state === 'load') {
          const u = Math.max(0, 1 - (loadT - timer) / loadT), e = u * u * (3 - 2 * u);
          timer = Math.min(timer, loadT);
          ang = angFrom + (A0 - angFrom) * e; pose(ang);
          if (u >= 1) { state = 'ready'; timer = 0; }
        } else if (state === 'ready') {
          pose(A0);
          if (fireNow || timer > 0.9) { fireNow = false; fire(); }
        } else {
          const NS = 10, h = d / NS, rel = L.p.release * Math.PI / 180;
          for (let s = 0; s < NS; s++) {
            stepArm(h);
            if (attached) {
              if ((y[2] < PY - 20 && vx[2] > 0 && Math.atan2(-vy[2], vx[2]) <= rel) || timer > 3) { attached = false; state = 'fly'; timer = 0; }
            } else stepBall(h);
          }
          tacc += d;
          if (tacc > 0.03) { tacc = 0; tx[th] = x[2]; ty[th] = y[2]; th = (th + 1) % TN; if (tn < TN) tn++; }
          if (state === 'fly' && (timer > 3.6 || (x[2] > W + 80 && ((range = landed ? range : x[2] - PX), true)) || (landed && Math.abs(vx[2]) < 12 && timer > 1.2))) startLoad(false);
        }
        stepBlocks(d);
        shake = Math.max(0, shake - d);

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.save();
        if (shake > 0) g.translate((rnd() - 0.5) * shake * 16, (rnd() - 0.5) * shake * 16);
        g.fillStyle = C.navy; g.fillRect(-20, GY, W + 40, H - GY + 20);
        g.strokeStyle = C.cream; g.globalAlpha = 0.35; g.lineWidth = 2; g.beginPath(); g.moveTo(-20, GY); g.lineTo(W + 20, GY); g.stroke(); g.globalAlpha = 1;
        // Flight trail.
        g.fillStyle = C.coral;
        for (let i = 0; i < tn; i++) { const j = (th - 1 - i + TN * 2) % TN; g.globalAlpha = 0.6 * (1 - i / TN); g.beginPath(); g.arc(tx[j], ty[j], 2.2, 0, 6.2832); g.fill(); }
        g.globalAlpha = 1;
        // Blocks.
        for (let i = 0; i < NB; i++) {
          if (!ks[i]) continue;
          g.save(); g.translate(kx[i], ky[i]); g.rotate(kr[i]);
          g.globalAlpha = ks[i] === 2 ? Math.min(1, kl[i]) : 1;
          g.fillStyle = rowCol[i % ROWS]; g.fillRect(-BW / 2 + 1, -BH / 2 + 1, BW - 2, BH - 2);
          g.restore();
        }
        g.globalAlpha = 1;
        // Frame.
        g.strokeStyle = C.cream; g.lineCap = 'round'; g.lineWidth = 5; g.globalAlpha = 0.55;
        g.beginPath(); g.moveTo(PX - 46, GY); g.lineTo(PX, PY); g.lineTo(PX + 46, GY); g.moveTo(PX - 26, GY - 45); g.lineTo(PX + 26, GY - 45); g.stroke();
        g.globalAlpha = 1;
        // Sling.
        if (attached) { g.strokeStyle = C.cyan; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x[0], y[0]); g.lineTo(x[2], y[2]); g.stroke(); }
        else { g.strokeStyle = C.cyan; g.lineWidth = 1.6; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(x[0], y[0]); g.lineTo(x[0] + vx[0] * 0.02, y[0] + SL * 0.8); g.stroke(); g.globalAlpha = 1; }
        // Arm and counterweight.
        g.strokeStyle = C.cream; g.lineWidth = 6; g.beginPath(); g.moveTo(x[1], y[1]); g.lineTo(x[0], y[0]); g.stroke();
        const cs = 14 + Math.sqrt(L.p.weight) * 4;
        g.fillStyle = C.amber; g.fillRect(x[1] - cs / 2, y[1] - 2, cs, cs);
        g.fillStyle = C.cream; g.beginPath(); g.arc(PX, PY, 5, 0, 6.2832); g.fill();
        // Ball.
        g.fillStyle = C.coral; g.beginPath(); g.arc(x[2], y[2], BR, 0, 6.2832); g.fill();
        g.restore();
        g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textBaseline = 'alphabetic';
        g.globalAlpha = 0.5; g.textAlign = 'left'; g.fillText('tap to fire', 14, H - 14);
        g.globalAlpha = 0.8; g.textAlign = 'right'; g.fillText('range ' + Math.round(range) + ' px   blocks down ' + downed, W - 14, 28);
        g.globalAlpha = 1; g.textAlign = 'left';
      };
    },
  });
})();
