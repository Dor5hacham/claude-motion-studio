/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground paper plane you throw with a flick: a small lift and drag flight model with stall, loops, a dotted flight path and a distance readout (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, FY = 318, M = 100, G = 400, KL = 0.0165, STALL = 0.3;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4plane-flick-glider', title: 'Paper plane you flick', aka: 'paper airplane throw, dart glider flight model, phugoid, stall and loop, flick to launch, distance record', tool: 'Canvas 2D + lift and drag model', runs: 'CPU',
    notice: 'A paper plane glides down a long hall, drops a dotted flight path behind it and shows how far it went. Lift and drag grow with the square of the speed and depend on the angle between the nose and the flight path, so a slow plane stalls and a fast one pulls up into a loop. Press anywhere, flick and let go to throw the plane yourself: a hard flat throw loops, a soft one glides.',
    use: 'game feel prototypes, physics explainers, playful empty states',
    params: [
      { key: 'nose', label: 'Nose weight', min: 0.5, max: 2, step: 0.05, value: 1 },
      { key: 'lift', label: 'Wing lift', min: 0.4, max: 2, step: 0.05, value: 1 },
      { key: 'power', label: 'Throw power', min: 0.5, max: 2, step: 0.05, value: 1 },
    ],
    prompt: 'A cream paper plane thrown down a long dark hall in side view, nose weight {nose}, wing lift {lift}, throw power {power}, it glides with a gentle pitch wave, stalls and loops once, leaves a dotted amber flight path, floor marks count the meters, flat vector style in cream, amber and coral on a near-black background.',
    controls: [{ label: 'Throw again', fn: L => { if (L.again) L.again(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MT = 600, tx = new Float32Array(MT), ty = new Float32Array(MT);
      const sx = new Float32Array(8), sy = new Float32Array(8), stt = new Float64Array(8);
      let tn = 0, sn = 0;
      // st: 0 ready, 1 held, 2 flying, 3 landed
      let st = 0, x = 130, y = 150, vx = 0, vy = 0, th = 0.1, om = 0, x0 = 130, camX = 0, camY = 0;
      let idle = 0, best = 0, dist = 0, loops = 0, spin = 0, user = false, stalled = false, pop = 0, time = 0, mx = 0, my = 0, air = 0, seed = 7;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const ready = () => { st = 0; x = 130; y = 150; x0 = 130; vx = vy = om = 0; th = 0.1; idle = 0; tn = 0; dist = 0; loops = 0; spin = 0; stalled = false; };
      const launch = (lx, ly) => {
        const p = L.p.power * 0.45; lx *= p; ly *= p;
        if (lx < 60) lx = 60;
        const s = Math.hypot(lx, ly), k = s > 1100 ? 1100 / s : 1;
        vx = lx * k; vy = ly * k; th = Math.atan2(vy, vx) + 0.1; om = 0; x0 = x; st = 2; tn = 0; dist = 0; loops = 0; spin = 0; air = 0;
      };
      const auto = () => { const s = (260 + rnd() * 400) / 0.45, a = 0.05 + rnd() * 0.35; user = false; launch(Math.cos(a) * s, Math.sin(a) * s); };
      L.again = () => { ready(); camX = 0; camY = 0; auto(); };
      stage.addEventListener('pointerdown', e => {
        const [px, py] = at(stage, e); mx = px; my = py; sn = 0;
        stage.setPointerCapture(e.pointerId);
        ready(); st = 1; user = true; camX = 0; camY = 0;
        sx[0] = px; sy[0] = py; stt[0] = performance.now(); sn = 1;
      });
      stage.addEventListener('pointermove', e => {
        const [px, py] = at(stage, e); mx = px; my = py;
        if (st !== 1) return;
        const i = sn % 8; sx[i] = px; sy[i] = py; stt[i] = performance.now(); sn++;
      });
      const up = () => {
        if (st !== 1) return;
        const now = performance.now(), n = Math.min(sn, 8);
        let lx = 0, ly = 0, oldest = -1, ot = now;
        // The oldest sample inside the last 110 ms gives the flick speed.
        for (let i = 0; i < n; i++) if (now - stt[i] < 110 && stt[i] <= ot) { ot = stt[i]; oldest = i; }
        if (oldest >= 0) {
          const dtm = Math.max(16, now - ot) / 1000;
          lx = (mx - sx[oldest]) / dtm; ly = -(my - sy[oldest]) / dtm;
        }
        launch(lx, ly);
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      const step = d => {
        const nose = L.p.nose, v = Math.hypot(vx, vy) || 1e-3;
        let a = th - Math.atan2(vy, vx); a = Math.atan2(Math.sin(a), Math.cos(a));
        const aa = Math.abs(a), sa = Math.sin(a);
        stalled = aa > STALL && v > 40;
        const cl = (aa < STALL ? 5 * a : Math.sin(2 * a)) * L.p.lift, cd = 0.04 + 1.6 * sa * sa, q = KL * v;
        vx += q * (-cl * vy - cd * vx) * d;
        vy += (q * (cl * vx - cd * vy) - G) * d;
        const qs = Math.max(0.3, Math.min(8, v * v / 48400)), wn = 60 * nose * qs;
        om += (-wn * (a - 0.15 / nose) - (Math.sqrt(wn) + 0.5) * om) * d;
        th += om * d; spin += om * d;
        x += vx * d; y += vy * d;
      };

      const wall = () => {
        const i0 = Math.floor(camX / 200) - 1;
        g.lineWidth = 2;
        for (let i = i0; i < i0 + 6; i++) {
          const bx = i * 200 + 70 - camX, kind = ((i * 7 + 3) % 5 + 5) % 5;
          for (let r = 0; r < 4; r++) {
            const by = FY - (110 + r * 290 - camY);
            if (by < -140 || by > H + 140) continue;
            if (kind === 3 && r === 0) {
              g.globalAlpha = 0.22; g.strokeStyle = C.cream; g.strokeRect(bx + 10, FY + camY - 150, 64, 150);
              g.fillStyle = C.amber; g.beginPath(); g.arc(bx + 62, FY + camY - 72, 3, 0, 6.3); g.fill();
            } else if (kind === 4 && r === 0) {
              g.globalAlpha = 0.45; g.strokeStyle = C.violet; g.strokeRect(bx + 6, by - 100, 70, 52);
              g.fillStyle = C.green; g.beginPath(); g.ellipse(bx + 120, FY + camY - 52, 16, 30, 0, 0, 6.3); g.fill();
              g.fillStyle = C.coral; g.fillRect(bx + 108, FY + camY - 24, 24, 24);
            } else {
              g.globalAlpha = 0.12; g.fillStyle = C.cyan; g.fillRect(bx, by - 120, 90, 120);
              g.globalAlpha = 0.22; g.strokeStyle = C.cream; g.strokeRect(bx, by - 120, 90, 120);
              g.beginPath(); g.moveTo(bx + 45, by - 120); g.lineTo(bx + 45, by); g.moveTo(bx, by - 60); g.lineTo(bx + 90, by - 60); g.stroke();
            }
          }
        }
        g.globalAlpha = 1;
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; idle += d;
        if (st === 0) {
          y = 150 + Math.sin(time * 2.2) * 5; th = 0.1 + Math.sin(time * 1.6) * 0.06;
          if (idle > 0.9 && camX < 4) auto();
        } else if (st === 1) {
          const tgx = mx, tgy = FY - my;
          const dx = tgx - x, dy = tgy - y;
          if (Math.hypot(dx, dy) > 3) { const want = Math.atan2(dy, Math.abs(dx) + 20); th += (want - th) * Math.min(1, d * 10); }
          x = tgx; y = Math.max(6, tgy);
          if (performance.now() - stt[(sn + 7) % 8] > 6000) launch(0, 0);
        } else if (st === 2) {
          const sub = d / 4;
          for (let i = 0; i < 4 && st === 2; i++) {
            step(sub);
            if (y <= 5 && vy < 0) { y = 5; st = 3; idle = 0; vy = 0; om = 0; if (th < -0.8 && th > -2.4) vx = 0; }
          }
          air += d;
          const nl = Math.floor(Math.abs(spin) / 6.2832 + 0.25);
          if (nl > loops) { loops = nl; pop = 1.2; }
          if (tn < MT && (tn === 0 || Math.hypot(x - tx[tn - 1], y - ty[tn - 1]) > 13)) { tx[tn] = x; ty[tn] = y; tn++; }
          dist = Math.abs(x - x0) / M;
          if (air > 25) { st = 3; idle = 0; }
        } else {
          if (vx !== 0) {
            vx *= Math.exp(-5 * d); x += vx * d; th += (0 - th) * Math.min(1, d * 9);
            if (Math.abs(vx) < 4) vx = 0;
            dist = Math.abs(x - x0) / M;
          }
          if (dist > best) best = dist;
          if (idle > (user ? 4 : 2.2)) ready();
        }
        if (pop > 0) pop -= d;
        const cxT = st === 2 || st === 3 ? x - 210 : 0, cyT = st === 2 || st === 3 ? Math.max(0, y - 235) : 0;
        const ck = Math.min(1, d * (st === 0 ? 5 : 7));
        camX += (cxT - camX) * ck; camY += (cyT - camY) * ck;

        g.globalAlpha = 1; g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        wall();
        const fy = FY + camY;
        if (fy < H) {
          g.fillStyle = C.navy; g.fillRect(0, fy, W, H - fy);
          g.fillStyle = C.cream; g.font = '15px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
          const k0 = Math.ceil((camX - 30 - x0) / M);
          for (let k = k0; k < k0 + 8; k++) {
            const px = x0 + k * M - camX;
            g.globalAlpha = 0.5; g.fillRect(px - 1, fy, 2, k % 5 === 0 ? 14 : 8);
            if (k >= 0 && fy + 34 < H + 2) { g.globalAlpha = 0.6; g.fillText(k + ' m', px, fy + 32); }
          }
          if (best > 0.5) {
            const bx = x0 + best * M - camX;
            g.globalAlpha = 0.9; g.fillStyle = C.cream; g.fillRect(bx - 1, fy - 34, 2, 34);
            g.fillStyle = C.coral; g.beginPath(); g.moveTo(bx + 1, fy - 34); g.lineTo(bx + 19, fy - 27); g.lineTo(bx + 1, fy - 20); g.fill();
          }
          g.globalAlpha = 0.5; g.strokeStyle = C.cream; g.lineWidth = 1.5; g.setLineDash([5, 6]);
          g.beginPath(); g.moveTo(x0 - camX, fy); g.lineTo(x0 - camX, fy - 60); g.stroke(); g.setLineDash([]);
        }
        g.fillStyle = C.amber;
        for (let i = 0; i < tn; i++) {
          const px = tx[i] - camX, py = FY - (ty[i] - camY);
          if (px < -4 || px > W + 4) continue;
          g.globalAlpha = 0.35 + 0.5 * (i / tn);
          g.beginPath(); g.arc(px, py, 2.4, 0, 6.3); g.fill();
        }
        const px = x - camX, py = FY - (y - camY);
        if (fy < H + 20) {
          const sh = Math.max(0.05, 0.4 - y / 700);
          g.globalAlpha = sh; g.fillStyle = '#000'; g.beginPath(); g.ellipse(px, fy + 3, 22 - Math.min(12, y / 30), 4, 0, 0, 6.3); g.fill();
        }
        g.save(); g.translate(px, py); g.rotate(-th); g.scale(1.35, 1.35);
        g.globalAlpha = 1; g.fillStyle = C.amber; g.beginPath(); g.moveTo(20, 0); g.lineTo(-15, 0); g.lineTo(-11, 7); g.closePath(); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.moveTo(20, 0); g.lineTo(-17, -1); g.lineTo(-20, -9); g.closePath(); g.fill();
        g.strokeStyle = C.bg; g.lineWidth = 0.8; g.beginPath(); g.moveTo(20, 0); g.lineTo(-17, -1); g.stroke();
        g.restore();
        g.textBaseline = 'alphabetic';
        if (st === 2 && stalled) { g.globalAlpha = 0.9; g.fillStyle = C.coral; g.font = '17px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('stall', px, py - 22); }
        if (pop > 0) { g.globalAlpha = Math.min(1, pop * 2); g.fillStyle = C.cyan; g.font = '600 22px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(loops > 1 ? loops + ' loops' : 'loop', px, py - 40 - (1.2 - pop) * 20); }
        if (st === 1) {
          g.globalAlpha = 0.5; g.strokeStyle = C.cyan; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 30 + Math.sin(time * 6) * 3, 0, 6.3); g.stroke();
        }
        g.textAlign = 'left'; g.fillStyle = C.cream;
        g.globalAlpha = 0.95; g.font = '600 22px system-ui, sans-serif'; g.fillText(dist.toFixed(1) + ' m', 14, 30);
        g.globalAlpha = 0.6; g.font = '17px system-ui, sans-serif'; g.fillText('best ' + best.toFixed(1) + ' m', 14, 53);
        g.globalAlpha = 0.5; g.font = '19px system-ui, sans-serif'; g.textAlign = 'right';
        g.fillText(st === 1 ? 'flick and let go' : 'press, flick and let go to throw', W - 14, 28);
        g.globalAlpha = 1; g.textAlign = 'left';
      };
    },
  });
})();
