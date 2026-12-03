/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground umbrella toys: an umbrella you hold in a downpour that gusts flip inside out, and a parade of walkers who pop umbrellas open under a cloud you steer (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;

  EX.add({
    cat: 'play', id: 'w4umbrella-downpour', title: 'Umbrella in a downpour', aka: 'rain shelter toy, umbrella runoff, inside-out umbrella, gust flip, puddle ripples, keep the little guy dry', tool: 'Canvas 2D particles + a spring', runs: 'CPU',
    notice: 'Heavy rain falls on a coral umbrella: drops splash on the canopy, run to the rib tips and pour off in streams, and every drop that lands rings a puddle. Each drop is tested against the canopy curve, and one wobbly spring value bends that curve from dome to bowl when a strong gust hits. Move the pointer to hold the umbrella over the little guy and keep him dry, and tap when it flips to pop it back and dump the water it caught.',
    use: 'weather app heroes, playful loading scenes, particle collision explainers',
    params: [
      { key: 'rain', label: 'Rain (drops per second)', min: 100, max: 900, step: 10, value: 480 },
      { key: 'gust', label: 'Gust strength', min: 0, max: 1, step: 0.05, value: 0.65 },
      { key: 'size', label: 'Umbrella size', min: 60, max: 140, step: 1, value: 96 },
    ],
    prompt: 'A coral umbrella held in heavy rain at {rain} drops per second, umbrella radius {size} px: drops splash on the canopy, run off the rib tips in cyan streams and ring the puddles below, a small amber character under it turns blue when it gets wet, and gusts of strength {gust} slant the rain and flip the umbrella inside out so it fills with water like a bowl, flat vector style on a near-black background.',
    controls: [{ label: 'Send a gust', fn: L => { if (L.gustNow) L.gustNow(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 2600, MR = 160, GROUND = 316, CX = 320, HL = 84;
      const X = new Float32Array(MAX), Y = new Float32Array(MAX), VX = new Float32Array(MAX), VY = new Float32Array(MAX), GY = new Float32Array(MAX), TP = new Uint8Array(MAX);
      const rx = new Float32Array(MR), ry = new Float32Array(MR), ra = new Float32Array(MR), rs = new Float32Array(MR);
      const bucket = new Float32Array(5);
      let n = 0, rn = 0, time = 0, acc = 0, R = 96;
      let ux = 320, uy = 190, pvx = 0, ang = 0, f = 1, fv = 0, ft = 1, fill = 0, flipAt = 0;
      let tx = 320, ty = 190, lastPtr = -10;
      let gT = 2.5, gAge = -1, gStr = 0, gDir = 1, wind = 0.1, wet = 0;
      const GDUR = 1.5;
      const add = (x, y, vx, vy, tp, gy) => { if (n >= MAX) return; X[n] = x; Y[n] = y; VX[n] = vx; VY[n] = vy; TP[n] = tp; GY[n] = gy; n++; };
      const ripple = (x, y, s) => { rx[rn] = x; ry[rn] = y; ra[rn] = 0.001; rs[rn] = s; rn = (rn + 1) % MR; };
      const startGust = s => { gAge = 0; gStr = s; gDir = Math.random() < 0.5 ? -1 : 1; };
      L.gustNow = () => { gT = 5; startGust(1.2); };
      const popBack = () => {
        ft = 1; fv += 6;
        const k = Math.round(fill * 90) + 12;
        for (let i = 0; i < k; i++) add(ux + (Math.random() - 0.5) * R * 1.4, uy - R * 0.3, (Math.random() - 0.5) * 460, -120 - Math.random() * 260, 1, GROUND + 6 + Math.random() * 34);
        fill = 0;
      };
      const point = e => { const r = stage.getBoundingClientRect(); tx = (e.clientX - r.left) * W / r.width; ty = (e.clientY - r.top) * H / r.height - HL * 0.8; lastPtr = time; };
      stage.addEventListener('pointermove', point);
      stage.addEventListener('pointerdown', e => { point(e); if (ft < 0) popBack(); });

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        R = L.p.size;
        const hh = R * 0.5, idle = time - lastPtr > 3;
        if (idle) { tx = CX + 150 * Math.sin(time * 0.45); ty = 186 + 14 * Math.sin(time * 1.1); }
        const txc = Math.max(20, Math.min(620, tx)), tyc = Math.max(hh + 14, Math.min(232, ty));
        const k = Math.min(1, d * 10), nx = ux + (txc - ux) * k;
        if (d > 0) pvx += ((nx - ux) / d - pvx) * Math.min(1, d * 8);
        ux = nx; uy += (tyc - uy) * k;

        gT -= d;
        if (gT <= 0) { gT = 4 + Math.random() * 3; startGust(L.p.gust * (0.7 + 0.5 * Math.random())); }
        let pulse = 0;
        if (gAge >= 0) { gAge += d; if (gAge > GDUR) gAge = -1; else pulse = Math.sin(Math.PI * gAge / GDUR) * gStr; }
        wind += (0.1 + pulse * gDir * 0.8 - wind) * Math.min(1, d * 6);
        if (pulse > 0.62 && ft > 0) { ft = -1; flipAt = time; fv -= 4; }
        if (ft < 0 && idle && time - flipAt > 3.5) popBack();
        fv += ((ft - f) * 140 - fv * 7) * d; f += fv * d;
        f = Math.max(-1.35, Math.min(1.35, f));
        const aT = Math.max(-0.6, Math.min(0.6, pvx * 0.0009 + wind * 0.5));
        ang += (aT - ang) * Math.min(1, d * 7);
        const ca = Math.cos(ang), sa = Math.sin(ang), Rx = R * (0.78 + 0.22 * Math.min(1, f * f)), rimY = hh * f;

        acc += L.p.rain * d;
        while (acc >= 1) { acc--; add(-60 + Math.random() * 760 - wind * 330, -12, 0, 560 + Math.random() * 200, 0, GROUND + 4 + Math.random() * 38); }

        for (let i = n - 1; i >= 0; i--) {
          const tp = TP[i];
          if (tp === 0) VX[i] = wind * VY[i]; else { VY[i] += 900 * d; VX[i] += (wind * 200 - VX[i]) * d * 1.5; }
          X[i] += VX[i] * d; Y[i] += VY[i] * d;
          let dead = false;
          if (tp === 0) {
            const dx = X[i] - ux, dy = Y[i] - uy, u = (dx * ca + dy * sa) / Rx;
            if (u > -1 && u < 1) {
              const ly = -dx * sa + dy * ca, s = rimY * (1 - Math.sqrt(1 - u * u));
              if (ly > s - 3 && ly < s + 16) {
                dead = true;
                if (f > 0) { bucket[Math.max(0, Math.min(4, Math.round((u + ang * 0.9 + 1) * 2)))] += 1; }
                else { fill += 0.0016; if (fill > 1) { fill = 1; bucket[0] += 0.5; bucket[4] += 0.5; } }
                if (Math.random() < 0.5) add(X[i], Y[i] - 3, u * 90 + (Math.random() - 0.5) * 90, -60 - Math.random() * 120, 2, GY[i]);
              }
            }
          }
          if (!dead && tp < 2 && Math.abs(X[i] - CX) < 15 && Y[i] > 298 && Y[i] < 324) { dead = true; wet = Math.min(1, wet + (tp ? 0.03 : 0.02)); }
          if (!dead && Y[i] > GY[i]) { dead = true; if (tp === 1 || (tp === 0 && Math.random() < 0.4)) ripple(X[i], GY[i], tp ? 1.5 : 1); }
          if (dead) { n--; X[i] = X[n]; Y[i] = Y[n]; VX[i] = VX[n]; VY[i] = VY[n]; TP[i] = TP[n]; GY[i] = GY[n]; }
        }
        for (let i = 0; i < 5; i++) {
          if (bucket[i] < 0.01) continue;
          const e = bucket[i] * Math.min(1, d * 7);
          let m = Math.floor(e + Math.random());
          bucket[i] -= e;
          const lx = (i - 2) * 0.5 * Rx, wx = ux + lx * ca - rimY * sa, wy = uy + lx * sa + rimY * ca;
          while (m-- > 0) add(wx + (Math.random() - 0.5) * 3, wy + Math.random() * 6, (i - 2) * 14 + pvx * 0.3, 30 + Math.random() * 60, 1, GROUND + 6 + Math.random() * 34);
        }
        wet = Math.max(0, wet - d * 0.15);

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.55; g.fillStyle = C.navy; g.fillRect(0, GROUND, W, H - GROUND);
        g.strokeStyle = C.cyan; g.lineWidth = 1.2;
        for (let i = 0; i < MR; i++) {
          if (ra[i] <= 0) continue;
          ra[i] += d;
          const a = ra[i] / 0.8;
          if (a >= 1) { ra[i] = 0; continue; }
          g.globalAlpha = (1 - a) * 0.7;
          g.beginPath(); g.ellipse(rx[i], ry[i], (4 + a * 22) * rs[i], (1.5 + a * 7) * rs[i], 0, 0, 6.2832); g.stroke();
        }
        g.globalAlpha = 1;

        const bx = CX + (wet > 0.5 ? Math.sin(time * 40) * 3 * (wet - 0.5) : 0), by = GROUND + 8;
        g.beginPath(); g.arc(bx, by - 12, 14, Math.PI, 0); g.lineTo(bx + 14, by); g.lineTo(bx - 14, by); g.closePath();
        g.fillStyle = C.amber; g.fill();
        if (wet > 0.01) { g.globalAlpha = wet * 0.85; g.fillStyle = C.cyan; g.fill(); g.globalAlpha = 1; }
        g.fillStyle = C.bg;
        g.beginPath(); g.arc(bx - 5, by - 14, 2, 0, 6.2832); g.arc(bx + 5, by - 14, 2, 0, 6.2832); g.fill();
        g.strokeStyle = C.bg; g.lineWidth = 1.6; g.lineCap = 'round';
        g.beginPath(); g.moveTo(bx - 5, by - 6); g.quadraticCurveTo(bx, by - 6 + (0.5 - wet) * 9, bx + 5, by - 6); g.stroke();

        g.globalAlpha = 0.45; g.strokeStyle = C.cream; g.lineWidth = 1.2;
        g.beginPath();
        for (let i = 0; i < n; i++) if (TP[i] === 0) { g.moveTo(X[i], Y[i]); g.lineTo(X[i] - VX[i] * 0.028, Y[i] - VY[i] * 0.028); }
        g.stroke();
        g.globalAlpha = 1;

        g.save(); g.translate(ux, uy); g.rotate(ang);
        g.strokeStyle = C.cream; g.lineWidth = 3.5;
        g.beginPath(); g.moveTo(0, -9); g.lineTo(0, HL); g.arc(-8, HL, 8, 0, Math.PI); g.stroke();
        g.beginPath(); g.moveTo(-Rx, rimY);
        for (let i = 1; i <= 24; i++) { const u = -1 + i / 12; g.lineTo(u * Rx, rimY * (1 - Math.sqrt(Math.max(0, 1 - u * u)))); }
        for (let i = 4; i > 0; i--) { const x1 = (i - 3) * 0.5 * Rx; g.quadraticCurveTo(x1 + 0.25 * Rx, rimY * 0.62, x1, rimY); }
        g.closePath(); g.fillStyle = C.coral; g.fill();
        g.globalAlpha = 0.3; g.strokeStyle = C.bg; g.lineWidth = 1.5;
        g.beginPath();
        for (let i = 1; i < 4; i++) { const x1 = (i - 2) * 0.5 * Rx; g.moveTo(0, 0); g.quadraticCurveTo(x1 * 0.55, rimY * 0.1, x1, rimY); }
        g.stroke();
        if (f < -0.2 && fill > 0.02) {
          const uL = Math.sqrt(1 - (1 - 0.8 * fill) ** 2);
          g.globalAlpha = 0.8; g.fillStyle = C.cyan;
          g.beginPath();
          for (let i = 0; i <= 16; i++) { const u = -uL + 2 * uL * i / 16, yy = rimY * (1 - Math.sqrt(1 - u * u)); if (i) g.lineTo(u * Rx, yy); else g.moveTo(u * Rx, yy); }
          g.closePath(); g.fill();
        }
        g.globalAlpha = 1;
        g.restore();

        g.globalAlpha = 0.9; g.strokeStyle = C.cyan; g.lineWidth = 2.2;
        g.beginPath();
        for (let i = 0; i < n; i++) if (TP[i] === 1) { g.moveTo(X[i], Y[i]); g.lineTo(X[i] - VX[i] * 0.03, Y[i] - Math.max(4, VY[i] * 0.03)); }
        g.stroke();
        g.globalAlpha = 0.8; g.fillStyle = C.cream;
        for (let i = 0; i < n; i++) if (TP[i] === 2) g.fillRect(X[i] - 1, Y[i] - 1, 2, 2);

        if (pulse > 0.05) {
          g.globalAlpha = Math.min(0.5, pulse * 0.5); g.strokeStyle = C.cream; g.lineWidth = 1.5;
          g.beginPath();
          for (let i = 0; i < 7; i++) {
            const sx = (((time * 900 * gDir + i * 173) % 800) + 800) % 800 - 80, sy = 30 + i * 40;
            g.moveTo(sx, sy); g.lineTo(sx - gDir * 70 * pulse, sy);
          }
          g.stroke();
        }

        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText(ft < 0 ? 'tap to pop the umbrella back' : 'hold the umbrella over the little guy', 14, H - 14);
        g.globalAlpha = 1;
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4umbrella-parade', title: 'Umbrella parade under your cloud', aka: 'umbrellas pop open, walkers in the rain, rain shadow, crowd reacts to a cloud, thunderclap jump', tool: 'Canvas 2D + springs', runs: 'CPU',
    notice: 'Little walkers cross the stage while one rain cloud drifts above them. Each walker checks if the cloud is overhead: if it is, a springy value pops the umbrella open, and the drops bounce off the open canopies. Move the pointer to steer the cloud, and click for a thunderclap that makes everybody jump.',
    use: 'weather app empty states, crowd reaction demos, playful footers',
    params: [
      { key: 'walkers', label: 'Walkers', min: 4, max: 24, step: 1, value: 14 },
      { key: 'rain', label: 'Rain (drops per second)', min: 40, max: 500, step: 10, value: 260 },
      { key: 'width', label: 'Cloud width', min: 80, max: 300, step: 5, value: 180 },
    ],
    prompt: 'A parade of {walkers} tiny cream walkers crossing a dark stage under one drifting rain cloud {width} px wide that drops {rain} drops per second: each walker pops a colored umbrella open with a springy bounce when the cloud is overhead and folds it when the cloud has passed, drops bounce off the canopies, and a thunderclap flash makes everybody jump, flat vector style in coral, amber, cyan, violet and green on a near-black background.',
    controls: [{ label: 'Thunderclap', fn: L => { if (L.clap) L.clap(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MW = 24, MD = 1200, GROUND = 312;
      const wx = new Float32Array(MW), wv = new Float32Array(MW), wo = new Float32Array(MW), wov = new Float32Array(MW), wj = new Float32Array(MW), wjv = new Float32Array(MW), wph = new Float32Array(MW);
      const X = new Float32Array(MD), Y = new Float32Array(MD), VX = new Float32Array(MD), VY = new Float32Array(MD), TP = new Uint8Array(MD);
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.green];
      const r = EX.rng(11);
      for (let i = 0; i < MW; i++) { wx[i] = r() * W; wv[i] = (r() < 0.5 ? -1 : 1) * (22 + r() * 26); wph[i] = r() * 6; }
      let n = 0, acc = 0, time = 0, cx = 320, cy = 70, tx = 320, ty = 70, lastPtr = -10, flash = 0;
      L.clap = () => { flash = 1; for (let i = 0; i < MW; i++) if (wj[i] === 0) wjv[i] = -170 - Math.random() * 90; };
      const point = e => { const b = stage.getBoundingClientRect(); tx = (e.clientX - b.left) * W / b.width; ty = (e.clientY - b.top) * H / b.height; lastPtr = time; };
      stage.addEventListener('pointermove', point);
      stage.addEventListener('pointerdown', e => { point(e); L.clap(); });

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const N = L.p.walkers | 0, cw = L.p.width, idle = time - lastPtr > 3;
        if (idle) { tx = 320 + 230 * Math.sin(time * 0.35); ty = 66 + 10 * Math.sin(time * 0.9); }
        const kf = Math.min(1, d * 8);
        cx += (Math.max(40, Math.min(600, tx)) - cx) * kf; cy += (Math.max(40, Math.min(130, ty)) - cy) * kf;
        flash = Math.max(0, flash - d * 3);
        acc += L.p.rain * d;
        while (acc >= 1) { acc--; if (n < MD) { X[n] = cx + (Math.random() - 0.5) * cw * 0.9; Y[n] = cy + 10; VX[n] = 0; VY[n] = 300 + Math.random() * 120; TP[n] = 0; n++; } }

        for (let i = 0; i < N; i++) {
          const under = Math.abs(wx[i] - cx) < cw * 0.5 + 22;
          wx[i] += wv[i] * d;
          if (wx[i] < -20) wx[i] += W + 40; else if (wx[i] > W + 20) wx[i] -= W + 40;
          wov[i] += (((under ? 1 : 0) - wo[i]) * 180 - wov[i] * 9) * d; wo[i] += wov[i] * d;
          if (wj[i] < 0 || wjv[i] < 0) { wjv[i] += 700 * d; wj[i] += wjv[i] * d; if (wj[i] >= 0) { wj[i] = 0; wjv[i] = 0; } }
          wph[i] += Math.abs(wv[i]) * d * 0.22;
        }
        for (let i = n - 1; i >= 0; i--) {
          if (TP[i]) VY[i] += 700 * d;
          X[i] += VX[i] * d; Y[i] += VY[i] * d;
          if (!TP[i] && Y[i] > GROUND - 64 && Y[i] < GROUND - 40) {
            for (let j = 0; j < N; j++) {
              if (wo[j] < 0.5) continue;
              const dx = X[i] - wx[j], rr = 19 * wo[j];
              if (dx > -rr && dx < rr && Y[i] > GROUND - 58 + wj[j] + dx * dx / (rr * rr) * 9) { TP[i] = 1; VX[i] = dx * 5 + (Math.random() - 0.5) * 40; VY[i] = -70 - Math.random() * 70; break; }
            }
          }
          if (Y[i] > GROUND + 3) { n--; X[i] = X[n]; Y[i] = Y[n]; VX[i] = VX[n]; VY[i] = VY[n]; TP[i] = TP[n]; }
        }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.55; g.fillStyle = C.navy; g.fillRect(0, GROUND, W, H - GROUND);
        g.globalAlpha = 0.75; g.strokeStyle = C.cyan; g.lineWidth = 1.4; g.lineCap = 'round';
        g.beginPath();
        for (let i = 0; i < n; i++) if (!TP[i]) { g.moveTo(X[i], Y[i]); g.lineTo(X[i], Y[i] - 9); }
        g.stroke();
        g.fillStyle = C.cream;
        for (let i = 0; i < n; i++) if (TP[i]) g.fillRect(X[i] - 1, Y[i] - 1, 2, 2);
        g.globalAlpha = 1;

        for (let i = 0; i < N; i++) {
          const x = wx[i], y = GROUND + wj[i], dir = wv[i] < 0 ? -1 : 1, o = Math.max(0, Math.min(1.25, wo[i])), sw = Math.sin(wph[i]) * 5;
          g.strokeStyle = C.cream; g.lineWidth = 2;
          g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x + sw, y); g.moveTo(x, y - 11); g.lineTo(x - sw, y);
          g.moveTo(x + dir * 5, y - 18); g.lineTo(x, y - 49); g.stroke();
          g.lineWidth = 8; g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x, y - 13); g.stroke();
          g.fillStyle = C.cream; g.beginPath(); g.arc(x, y - 31, 5, 0, 6.2832); g.fill();
          g.fillStyle = cols[i % 5];
          g.beginPath(); g.ellipse(x, y - 49, Math.max(2.5, 19 * o), 9 + (1 - Math.min(1, o)) * 5, 0, Math.PI, 0); g.closePath(); g.fill();
        }

        g.fillStyle = C.cream; g.globalAlpha = 0.92;
        g.beginPath();
        for (let k = 0; k < 6; k++) { const px = cx + (k / 5 - 0.5) * cw * 0.8, py = cy - (k % 2) * 10 - 3 * Math.sin(time * 1.2 + k), pr = cw * 0.1 + 12; g.moveTo(px + pr, py); g.arc(px, py, pr, 0, 6.2832); }
        g.fill();
        if (flash > 0) { g.globalAlpha = flash * 0.3; g.fillRect(0, 0, W, H); }

        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('move the cloud, click for thunder', 14, H - 14);
        g.globalAlpha = 1;
      };
    },
  });
})();
