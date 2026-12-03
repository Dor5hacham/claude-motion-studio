/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground toy: a rubber band stretched between two pegs that you pull back and fire at paper targets (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4rubber-band-range', title: 'Rubber band shooting range', aka: 'Elastic band between two pegs, pluck and fire, traveling wave on a string, paper targets, desk toy', tool: 'Canvas 2D + spring chain', runs: 'CPU',
    notice: 'A rubber band sits between two pegs, gets pulled back and fires across the stage, where it knocks paper targets flat. The band is a chain of 21 points joined by springs, so a release sends a wave along it, and it leaves the pegs when it swings past them. Drag the band back and let go to shoot, or drag it a little to pluck it and watch the wave run.',
    use: 'game feel prototypes, physics explainers, playful hero sections',
    params: [
      { key: 'tension', label: 'Tension', min: 0.4, max: 2.5, step: 0.05, value: 1 },
      { key: 'damping', label: 'Damping', min: 0, max: 6, step: 0.1, value: 1 },
      { key: 'targets', label: 'Targets', min: 3, max: 9, step: 1, value: 6 },
    ],
    prompt: 'A coral rubber band stretched between two amber pegs, pulled back and released so it snaps forward with a traveling wave, flies off the pegs and knocks over {targets} cream paper targets on small shelves, band tension {tension}, damping {damping}, spring chain physics, flat vector style on a near-black background.',
    controls: [{ label: 'Stand targets up', fn: L => { if (L.standUp) L.standUp(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const N = 21, PX = 150, PY0 = 105, PY1 = 255, R0 = 4, TW = 22, TH = 40, SUB = 16;
      const x = new Float32Array(N), y = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
      const MT = 9;
      const tx = new Float32Array(MT), ty = new Float32Array(MT), ang = new Float32Array(MT), av = new Float32Array(MT), dir = new Float32Array(MT), flash = new Float32Array(MT);
      const st = new Uint8Array(MT); // 0 standing, 1 falling, 2 down, 3 rising
      const rnd = EX.rng(41);
      let nT = 0, fly = false, flyT = 0, pin = -1, pinX = 0, pinY = 0, down = false, fired = false, firedT = 0, side = -1;
      let idle = 0, autoT = -1, aX = 0, aY = 0, aI = 10, score = 0, allDownT = 0, time = 0, used = false;
      const restY = i => PY0 + (PY1 - PY0) * i / (N - 1);
      const spawn = () => {
        fly = false; fired = false; pin = -1; autoT = -1; idle = 0;
        for (let i = 0; i < N; i++) { x[i] = PX; y[i] = restY(i); vx[i] = 220 * Math.sin(Math.PI * 2 * i / (N - 1)); vy[i] = 0; }
      };
      const build = () => {
        nT = L.p.targets | 0;
        for (let i = 0; i < nT; i++) {
          const s = i % 3;
          tx[i] = 390 + ((i / 3) | 0) * 66 + s * 26; ty[i] = 118 + s * 96; ang[i] = 0; av[i] = 0; dir[i] = 1; st[i] = 0; flash[i] = 0;
        }
        allDownT = 0;
      };
      L.standUp = () => { for (let i = 0; i < nT; i++) if (st[i]) st[i] = 3; allDownT = 0; };
      build(); spawn();
      const release = () => {
        if (pin < 0) return;
        const far = Math.abs(pinX - PX);
        fired = far > 25; firedT = 0; side = pinX < PX ? -1 : 1; pin = -1;
      };
      stage.addEventListener('pointerdown', e => {
        const [mx, my] = at(stage, e);
        stage.setPointerCapture(e.pointerId);
        if (fly) spawn();
        down = true; used = true; autoT = -1; idle = 0; fired = false;
        let best = 1e9; pin = 10;
        for (let i = 2; i < N - 2; i++) { const d2 = (x[i] - mx) ** 2 + (y[i] - my) ** 2; if (d2 < best) { best = d2; pin = i; } }
        pinX = mx; pinY = my;
      });
      stage.addEventListener('pointermove', e => {
        if (!down) return;
        const [mx, my] = at(stage, e);
        pinX = Math.max(8, Math.min(W - 8, mx)); pinY = Math.max(8, Math.min(H - 8, my));
      });
      const up = () => { if (down) { down = false; release(); idle = 0; } };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const step = h => {
        const k = 12000 * L.p.tension, mul = Math.exp(-L.p.damping * (fly ? 0.08 : fired ? 0.15 : 1) * h), cd = (fly ? 70 : 4 + L.p.damping * (fired ? 0.5 : 3)) * h;
        for (let i = 0; i < N - 1; i++) {
          const dx = x[i + 1] - x[i], dy = y[i + 1] - y[i], d = Math.hypot(dx, dy) || 1e-6, f = k * (d - R0) / d * h;
          const rx = (vx[i + 1] - vx[i]) * cd, ry = (vy[i + 1] - vy[i]) * cd;
          vx[i] += f * dx + rx; vy[i] += f * dy + ry; vx[i + 1] -= f * dx + rx; vy[i + 1] -= f * dy + ry;
        }
        if (fly) for (let i = 0; i < N - 2; i++) {
          const dx = x[i + 2] - x[i], dy = y[i + 2] - y[i], d = Math.hypot(dx, dy) || 1e-6, f = k * 0.3 * (d - R0 * 2) / d * h;
          vx[i] += f * dx; vy[i] += f * dy; vx[i + 2] -= f * dx; vy[i + 2] -= f * dy;
        }
        let hitV = 0, sp = 0;
        for (let i = 0; i < N; i++) {
          if (!fly && (i === 0 || i === N - 1)) { x[i] = PX; y[i] = i ? PY1 : PY0; vx[i] = 0; vy[i] = 0; continue; }
          if (i === pin) { x[i] = pinX; y[i] = pinY; vx[i] = 0; vy[i] = 0; continue; }
          if (fly) vy[i] += 420 * h;
          vx[i] *= mul; vy[i] *= mul;
          x[i] += vx[i] * h; y[i] += vy[i] * h;
          if (!fly) continue;
          if (y[i] > 348) { y[i] = 348; vy[i] *= -0.45; vx[i] *= 0.9; }
          if (y[i] < 6) { y[i] = 6; vy[i] *= -0.45; }
          if (x[i] > W - 6) { x[i] = W - 6; vx[i] *= -0.5; }
          if (x[i] < 6) { x[i] = 6; vx[i] *= -0.5; }
          sp = Math.abs(vx[i]) + Math.abs(vy[i]);
          if (sp < 90) continue;
          for (let t = 0; t < nT; t++) {
            if (st[t] || Math.abs(x[i] - tx[t]) > TW / 2 + 2 || y[i] > ty[t] || y[i] < ty[t] - TH) continue;
            st[t] = 1; dir[t] = vx[i] < 0 ? -1 : 1; av[t] = dir[t] * Math.min(9, 2 + sp / 250); flash[t] = 1; score++; hitV = 1;
          }
        }
        if (hitV) for (let i = 0; i < N; i++) { vx[i] *= 0.8; vy[i] *= 0.9; }
      };
      const drawTarget = t => {
        const px = tx[t] + dir[t] * TW / 2;
        g.save(); g.translate(px, ty[t]); g.rotate(ang[t]);
        const ox = dir[t] > 0 ? -TW : 0;
        g.fillStyle = C.cream; g.fillRect(ox, -TH, TW, TH);
        g.strokeStyle = C.coral; g.lineWidth = 2.5; g.beginPath(); g.arc(ox + TW / 2, -TH / 2 - 4, 7, 0, 7); g.stroke();
        g.fillStyle = C.coral; g.beginPath(); g.arc(ox + TW / 2, -TH / 2 - 4, 2.5, 0, 7); g.fill();
        g.restore();
        if (flash[t] > 0) { g.globalAlpha = flash[t]; g.strokeStyle = C.amber; g.lineWidth = 2; g.beginPath(); g.arc(tx[t], ty[t] - TH / 2, 16 + (1 - flash[t]) * 30, 0, 7); g.stroke(); g.globalAlpha = 1; }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        if ((L.p.targets | 0) !== nT) build();
        // self play: pull back toward a standing target and let go
        if (!fly && !down && !fired) {
          idle += d;
          if (autoT < 0 && idle > (used ? 2.6 : 1.1)) {
            let pick = -1;
            for (let i = 0; i < 12 && pick < 0; i++) { const c = (rnd() * nT) | 0; if (!st[c]) pick = c; }
            const gx = pick < 0 ? 520 : tx[pick], gy = (pick < 0 ? 180 : ty[pick] - TH / 2) - 26 + (rnd() - 0.5) * 30;
            const cy = (PY0 + PY1) / 2, l = Math.hypot(gx - PX, gy - cy) || 1, pull = 95 + rnd() * 35;
            aI = 8 + ((rnd() * 5) | 0); aX = PX - (gx - PX) / l * pull; aY = cy - (gy - cy) / l * pull; autoT = 0;
          }
          if (autoT >= 0) {
            autoT += d;
            const u = Math.min(1, autoT / 0.7), e = 1 - (1 - u) * (1 - u) * (1 - u);
            pin = aI; pinX = PX + (aX - PX) * e; pinY = restY(aI) + (aY - restY(aI)) * e;
            if (autoT > 0.95) { autoT = -1; release(); idle = 0; }
          }
        }
        const h = d / SUB;
        for (let s = 0; s < SUB; s++) step(h);
        if (fired && !fly) {
          firedT += d;
          let cx = 0; for (let i = 0; i < N; i++) cx += x[i];
          cx /= N;
          if ((cx - PX) * side < -2) { fly = true; flyT = 0; fired = false; }
          else if (firedT > 1.5) fired = false;
        }
        if (fly) { flyT += d; if (flyT > 2.4) spawn(); }
        // targets
        let standing = 0;
        for (let i = 0; i < nT; i++) {
          if (flash[i] > 0) flash[i] = Math.max(0, flash[i] - d * 3);
          if (st[i] === 0) standing++;
          else if (st[i] === 1) {
            av[i] += dir[i] * 20 * d * (0.25 + Math.abs(Math.sin(ang[i]))); ang[i] += av[i] * d;
            if (Math.abs(ang[i]) >= Math.PI / 2) { ang[i] = dir[i] * Math.PI / 2; if (Math.abs(av[i]) < 1.2) { st[i] = 2; av[i] = 0; } else av[i] *= -0.3; }
          } else if (st[i] === 3) { ang[i] *= Math.exp(-7 * d); if (Math.abs(ang[i]) < 0.01) { ang[i] = 0; av[i] = 0; st[i] = 0; } }
        }
        if (standing === 0) { allDownT += d; if (allDownT > 1.6) L.standUp(); } else allDownT = 0;
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.strokeStyle = C.cream; g.globalAlpha = 0.35; g.lineWidth = 2;
        g.beginPath();
        for (let i = 0; i < nT; i++) { g.moveTo(tx[i] - 20, ty[i] + 1); g.lineTo(tx[i] + 20, ty[i] + 1); }
        g.stroke();
        g.globalAlpha = 0.18; g.lineWidth = 6; g.lineCap = 'round';
        g.beginPath(); g.moveTo(PX, PY0 - 14); g.lineTo(PX, PY1 + 14); g.stroke(); g.globalAlpha = 1;
        for (let i = 0; i < nT; i++) drawTarget(i);
        if (pin >= 0) {
          const cy = (PY0 + PY1) / 2, ax = PX - pinX, ay = cy - pinY, l = Math.hypot(ax, ay) || 1;
          g.globalAlpha = 0.35; g.strokeStyle = C.cyan; g.lineWidth = 2; g.setLineDash([4, 8]);
          g.beginPath(); g.moveTo(PX, cy); g.lineTo(PX + ax / l * 420, cy + ay / l * 420); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        }
        g.lineJoin = 'round'; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x[0], y[0]);
        for (let i = 1; i < N; i++) g.lineTo(x[i], y[i]);
        g.globalAlpha = fly ? Math.min(1, (2.4 - flyT) * 3) : 1;
        g.strokeStyle = C.coral; g.lineWidth = 6; g.stroke();
        g.strokeStyle = C.bg; g.lineWidth = 1.6; g.stroke();
        g.globalAlpha = 1;
        g.fillStyle = C.amber;
        g.beginPath(); g.arc(PX, PY0, 7, 0, 7); g.fill();
        g.beginPath(); g.arc(PX, PY1, 7, 0, 7); g.fill();
        if (pin >= 0) { g.strokeStyle = down ? C.cream : C.cyan; g.lineWidth = 2; g.beginPath(); g.arc(pinX, pinY, 10, 0, 7); g.stroke(); }
        g.fillStyle = C.cream; g.textBaseline = 'alphabetic';
        g.globalAlpha = 0.8; g.font = '600 19px system-ui, sans-serif'; g.textAlign = 'left'; g.fillText('knocked over: ' + score, 14, 28);
        g.globalAlpha = 0.5; g.font = '19px system-ui, sans-serif'; g.fillText('pull the band back and let go', 14, H - 14);
        g.globalAlpha = 1;
      };
    },
  });
})();
