/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground jump rope: two figures turn a sagging chain rope and a third one jumps in time, or trips when you mistime the tap (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, GY = 296, TAU = Math.PI * 2;

  EX.add({
    cat: 'play', id: 'w4rope-jump-rope', title: 'Jump rope you can trip on', aka: 'skipping rope game, double turners, rhythm tap toy, timing game, rope turning loop', tool: 'Canvas 2D + phase lagged chain', runs: 'CPU',
    notice: 'Two figures turn a bead rope and a third one hops over it each time it sweeps the ground. Each bead rides a circle around the line between the hands, and the middle beads lag behind the hands and hang lower, so the rope bows like a real one. Tap or click the stage to take over the jumps: mistime one and the rope catches the feet, everyone stumbles, and the game starts again.',
    use: 'rhythm game prototypes, timing explainers, playful loading screens',
    params: [
      { key: 'speed', label: 'Turns per second', min: 0.5, max: 1.6, step: 0.05, value: 1 },
      { key: 'jump', label: 'Jump height', min: 26, max: 70, step: 1, value: 46, unit: ' px' },
      { key: 'sag', label: 'Rope sag', min: 0, max: 30, step: 1, value: 12, unit: ' px' },
    ],
    prompt: 'Three simple round figures play jump rope on a near-black background: two turn a bead rope at {speed} turns per second, the rope sags {sag} in the middle and lags behind the hands, the third figure jumps {jump} high over it in time with squash and stretch, then mistimes one jump, the rope catches the feet and all three stumble with little stars, flat vector style in cream, coral, cyan and amber.',
    controls: [{ label: 'Trip them', fn: L => { if (L.trip) L.trip(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const N = 30, G = 1800, LX = 118, RX = 522, JX = 320, HY = 198, R = 92;
      const rx = new Float32Array(N), ry = new Float32Array(N), rz = new Float32Array(N);
      const DN = 24, dx = new Float32Array(DN), dy = new Float32Array(DN), dvx = new Float32Array(DN), dvy = new Float32Array(DN), dl = new Float32Array(DN);
      let di = 0;
      let a = -Math.PI / 2, om = 0, hgt = 0, vy = 0, sq = 1, manual = false, trip = false, tripT = 0, limp = 0, tilt = 0;
      let score = 0, best = 0, pop = 0, shake = 0, time = 0, lastK = Math.floor((a - Math.PI / 2) / TAU);
      const doTrip = () => { if (trip) return; trip = true; tripT = 0; shake = 1; if (score > best) best = score; };
      L.trip = doTrip;
      const hop = () => { if (!trip && hgt <= 0) { vy = -Math.sqrt(2 * G * L.p.jump); hgt = 0.01; sq = 1.2; } };
      stage.addEventListener('pointerdown', () => { if (trip) return; manual = true; hop(); });
      const dust = (x, n) => {
        for (let i = 0; i < n; i++) { dx[di] = x + (Math.random() - 0.5) * 70; dy[di] = GY - 2; dvx[di] = (Math.random() - 0.5) * 90; dvy[di] = -20 - Math.random() * 50; dl[di] = 1; di = (di + 1) % DN; }
      };
      /** Draws one round figure with its feet at (x, y). */
      const fig = (x, y, col, sx, sy, rot, dir, tuck, hlx, hly, hrx, hry, dizzy) => {
        g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, sy);
        g.strokeStyle = col; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(-6, -26); g.lineTo(-9 - tuck * 5, -13 - tuck * 4); g.lineTo(-8, -tuck * 12);
        g.moveTo(6, -26); g.lineTo(9 + tuck * 5, -13 - tuck * 4); g.lineTo(8, -tuck * 12);
        g.moveTo(-12, -52); g.quadraticCurveTo((hlx - 12) / 2 - 6, (hly - 52) / 2 + 6, hlx, hly);
        g.moveTo(12, -52); g.quadraticCurveTo((hrx + 12) / 2 + 6, (hry - 52) / 2 + 6, hrx, hry);
        g.stroke();
        g.fillStyle = col;
        g.beginPath(); g.ellipse(0, -42, 15, 20, 0, 0, TAU); g.fill();
        g.beginPath(); g.arc(0, -74, 13, 0, TAU); g.fill();
        g.fillStyle = C.bg; g.strokeStyle = C.bg; g.lineWidth = 2;
        const ex = dir * 4;
        if (dizzy) {
          g.beginPath();
          for (let s = -1; s <= 1; s += 2) { const cx = ex + s * 5; g.moveTo(cx - 2.5, -78.5); g.lineTo(cx + 2.5, -73.5); g.moveTo(cx + 2.5, -78.5); g.lineTo(cx - 2.5, -73.5); }
          g.stroke();
          g.beginPath(); g.arc(ex, -67, 2.6, 0, TAU); g.fill();
        } else {
          g.beginPath(); g.arc(ex - 5, -76, 2.2, 0, TAU); g.arc(ex + 5, -76, 2.2, 0, TAU); g.fill();
          g.beginPath(); g.arc(ex, -70, 4, 0.2, Math.PI - 0.2); g.stroke();
        }
        g.restore();
      };
      const ropePass = front => {
        g.lineCap = 'round';
        g.strokeStyle = C.cream; g.globalAlpha = front ? 0.95 : 0.4; g.lineWidth = front ? 3 : 2;
        g.beginPath();
        for (let i = 0; i < N - 1; i++) { if ((rz[i] + rz[i + 1] >= 0) === front) { g.moveTo(rx[i], ry[i]); g.lineTo(rx[i + 1], ry[i + 1]); } }
        g.stroke();
        g.fillStyle = C.amber;
        g.beginPath();
        for (let i = 2; i < N - 2; i += 2) { if ((rz[i] >= 0) === front) { const r = front ? 4.2 : 3; g.moveTo(rx[i] + r, ry[i]); g.arc(rx[i], ry[i], r, 0, TAU); } }
        g.fill(); g.globalAlpha = 1;
      };
      return (t, dt) => {
        // small fixed steps keep the jump arc and the trip test the same at any frame rate
        const dd = Math.min(dt, 0.05), ns = Math.ceil(dd / 0.009), lag = 0.45;
        for (let si = 0; si < ns; si++) {
          const d = dd / ns;
          time += d;
          const target = L.p.speed * TAU;
          if (trip) {
            tripT += d; om *= Math.exp(-d * 10); limp = Math.min(1, limp + d * 3.5); tilt += (1.45 - tilt) * Math.min(1, d * 9);
            if (tripT > 2.3) { trip = false; manual = false; score = 0; a = Math.PI / 2 + lag + 0.25; lastK = Math.floor((a - lag - Math.PI / 2) / TAU); }
          } else {
            om += (target - om) * Math.min(1, d * 2.2); limp = Math.max(0, limp - d * 2.2); tilt += (0 - tilt) * Math.min(1, d * 10);
          }
          a += om * d;
          // jumper
          const air = 2 * Math.sqrt(2 * L.p.jump / G);
          const am = a - lag;
          if (!trip && !manual && hgt <= 0 && om > 0.5) {
            const dist = (((Math.PI / 2 - am) % TAU) + TAU) % TAU;
            if (dist / om <= air / 2) hop();
          }
          if (hgt > 0) { vy += G * d; hgt -= vy * d; if (hgt <= 0) { hgt = 0; vy = 0; sq = 0.72; } }
          sq += (1 - sq) * Math.min(1, d * 12);
          const k = Math.floor((am - Math.PI / 2) / TAU);
          if (k !== lastK) {
            lastK = k;
            if (!trip) {
              dust(JX, 4);
              if (hgt < 9) doTrip(); else { score++; pop = 1; }
            }
          }
          pop = Math.max(0, pop - d * 4); shake = Math.max(0, shake - d * 3);
        }
        // hands and rope
        const wob = trip ? Math.sin(tripT * 26) * 5 * Math.exp(-tripT * 3) : 0;
        const droop = limp * 26;
        const hlx = LX + 26 + Math.cos(a) * 5, hly = HY + Math.sin(a) * 11 * (1 - limp) + droop;
        const hrx = RX - 26 - Math.cos(a) * 5, hry = HY + Math.sin(a) * 11 * (1 - limp) + droop;
        const sag = L.p.sag;
        for (let i = 0; i < N; i++) {
          const u = i / (N - 1), s = Math.sin(Math.PI * u), au = a - lag * s;
          const bx = hlx + (hrx - hlx) * u + wob * (1 - s), by = hly + (hry - hly) * u;
          const cy = Math.min(GY - 2, by + sag * s + R * Math.pow(s, 0.75) * Math.sin(au));
          const ly = Math.min(GY - 2, by + 130 * s) + Math.sin(u * 15 + time * 11) * 7 * s * Math.exp(-tripT * 2.5);
          rx[i] = bx + Math.cos(au) * 6 * s * (1 - limp); ry[i] = cy + (ly - cy) * limp; rz[i] = limp > 0.5 ? 1 : Math.cos(au);
        }
        // draw
        g.setTransform(1, 0, 0, 1, 0, 0);
        const kx = stage.width / W, ky = stage.height / H;
        g.setTransform(kx, 0, 0, ky, 0, 0);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.translate((Math.random() - 0.5) * 8 * shake, (Math.random() - 0.5) * 8 * shake);
        g.fillStyle = C.navy; g.globalAlpha = 0.55; g.fillRect(-10, GY, W + 20, H - GY + 10); g.globalAlpha = 1;
        g.strokeStyle = C.cream; g.globalAlpha = 0.25; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, GY); g.lineTo(W + 10, GY); g.stroke(); g.globalAlpha = 1;
        g.fillStyle = '#000'; g.globalAlpha = 0.35;
        const shr = 1 - Math.min(0.5, hgt / 140);
        g.beginPath(); g.ellipse(LX, GY + 6, 24, 5, 0, 0, TAU); g.ellipse(RX, GY + 6, 24, 5, 0, 0, TAU); g.fill();
        g.beginPath(); g.ellipse(JX + tilt * 22, GY + 6, 24 * shr + tilt * 14, 5 * shr, 0, 0, TAU); g.fill();
        g.globalAlpha = 1;
        ropePass(false);
        const bob = Math.sin(a) * 2.5 * (1 - limp);
        fig(LX + wob, GY, C.coral, 1, 1 + bob / 80, -limp * 0.1, 1, 0, -17, -30, hlx - LX - wob, hly - GY, trip);
        fig(RX - wob, GY, C.cyan, 1, 1 + bob / 80, limp * 0.1, -1, 0, hrx - RX + wob, hry - GY, 17, -30, trip);
        const up = hgt > 0 ? 1 : 0, armY = trip ? -70 : -32 - up * 34;
        fig(JX + tilt * 14, GY - hgt - tilt * 6, C.green, 2 - sq, sq, tilt, 0, trip ? 0.6 : Math.min(1, hgt / 18), -20 - up * 4, armY, 20 + up * 4, armY, trip);
        ropePass(true);
        // dust
        g.fillStyle = C.cream;
        for (let i = 0; i < DN; i++) {
          if (dl[i] <= 0) continue;
          dl[i] -= dd * 2.4; dx[i] += dvx[i] * dd; dy[i] += dvy[i] * dd; dvy[i] += 90 * dd;
          g.globalAlpha = Math.max(0, dl[i]) * 0.45; g.beginPath(); g.arc(dx[i], dy[i], 2 + (1 - dl[i]) * 3, 0, TAU); g.fill();
        }
        g.globalAlpha = 1;
        // stars over the fallen jumper
        if (trip && tripT > 0.25) {
          g.fillStyle = C.amber;
          for (let i = 0; i < 3; i++) {
            const sa = tripT * 5 + i * TAU / 3, sx = JX + 92 + Math.cos(sa) * 20, sy = GY - 44 + Math.sin(sa) * 7;
            g.beginPath();
            for (let j = 0; j < 10; j++) { const rr = j % 2 ? 2.4 : 6, pa = j * Math.PI / 5 + tripT * 3; g.lineTo(sx + Math.cos(pa) * rr, sy + Math.sin(pa) * rr); }
            g.fill();
          }
        }
        // score and hint
        g.setTransform(kx, 0, 0, ky, 0, 0);
        g.textBaseline = 'alphabetic'; g.textAlign = 'center';
        g.fillStyle = trip ? C.coral : C.cream; g.globalAlpha = 0.9;
        g.font = '600 ' + (30 + pop * 10).toFixed(1) + 'px system-ui, sans-serif';
        g.fillText(trip ? 'tripped' : String(score), JX, 58);
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '15px system-ui, sans-serif';
        g.fillText(manual ? 'you are jumping' : 'jumping alone', JX, 82);
        g.textAlign = 'right'; g.fillText('best ' + best, W - 14, H - 14);
        g.textAlign = 'left'; g.font = '19px system-ui, sans-serif';
        g.fillText(manual ? 'tap as the rope comes down' : 'tap to take over the jumps', 14, H - 14);
        g.globalAlpha = 1;
      };
    },
  });
})();
