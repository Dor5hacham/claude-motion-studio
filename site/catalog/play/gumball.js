/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground gumball machine: turn the knob, a gumball drops from the glass globe, rolls down a zigzag spiral track and lands in the tray (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, GX0 = 135;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4gum-gumball-machine', title: 'Gumball machine', aka: 'Candy dispenser, bubble gum machine, turn the knob, ball run, vending toy', tool: 'Canvas 2D + circle physics', runs: 'CPU',
    notice: 'A glass globe full of gumballs sits on a machine, and each turn of the knob drops one ball onto a zigzag track where it rolls, bounces off the bumpers and lands in the tray. Every ball is a circle that collides with the other balls, the globe wall and the track segments, so the pile settles and shifts when a ball leaves. Drag around the knob to turn it yourself, or click the globe to shake the pile; a full tray sends the oldest ball back into the globe.',
    use: 'reward moments, loading toys, playful shop or loyalty pages',
    params: [
      { key: 'balls', label: 'Gumballs', min: 20, max: 40, step: 1, value: 28 },
      { key: 'size', label: 'Ball size', min: 6, max: 11, step: 0.5, value: 9 },
      { key: 'bounce', label: 'Bounce', min: 0.1, max: 0.8, step: 0.05, value: 0.45 },
      { key: 'turn', label: 'Knob degrees per ball', min: 90, max: 360, step: 30, value: 180 },
    ],
    prompt: 'A toy gumball machine with {balls} gumballs of radius {size} px in a glass globe, a knob that releases one ball every {turn} degrees of turn, each ball rolling down a three ramp zigzag track with bounce {bounce} and landing in a tray, simple circle physics, flat vector style in coral, amber, cyan, violet and green on a near-black background.',
    controls: [
      { label: 'Shake the globe', fn: L => { if (L.shake) L.shake(GX0, 190, 520); } },
      { label: 'Empty the tray', fn: L => { if (L.empty) L.empty(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 40, GX = GX0, GY = 105, GR = 85, KX = 135, KY = 262, GRAV = 900;
      const x = new Float32Array(MAX), y = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX), age = new Float32Array(MAX);
      const st = new Uint8Array(MAX), col = new Uint8Array(MAX);
      const COL = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream];
      // Track segments: ramp, ramp, bumper, ramp, bumper, tray wall, tray floor, tray wall.
      const SEG = [[198, 222, 390, 245], [490, 255, 300, 285], [492, 212, 492, 255], [235, 312, 425, 334], [233, 272, 233, 312], [425, 334, 425, 350], [425, 350, 628, 350], [628, 296, 628, 350]];
      const rnd = EX.rng(11);
      let n = 0, ka = 0, acc = 0, idle = 9, drag = false, pa = 0, served = 0, pop = 0;
      const toGlobe = i => { st[i] = 0; x[i] = GX + (rnd() - 0.5) * 50; y[i] = GY - 45 - rnd() * 20; vx[i] = 0; vy[i] = 0; age[i] = 0; };
      const build = () => {
        n = L.p.balls | 0;
        for (let i = 0; i < n; i++) {
          const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (GR - 16);
          st[i] = 0; x[i] = GX + Math.cos(a) * d; y[i] = GY + Math.sin(a) * d; vx[i] = 0; vy[i] = 0; age[i] = 0; col[i] = i % COL.length;
        }
      };
      build();
      L.shake = (sx, sy, pow) => {
        for (let i = 0; i < n; i++) if (st[i] === 0) {
          const dx = x[i] - sx, dy = y[i] - sy, dd = Math.hypot(dx, dy) + 20;
          vx[i] += dx / dd * pow * (0.5 + rnd()); vy[i] += dy / dd * pow * (0.5 + rnd());
        }
      };
      L.empty = () => { for (let i = 0; i < n; i++) if (st[i] === 1 && x[i] > 425 && y[i] > 296) toGlobe(i); };
      const dispense = () => {
        let best = -1;
        for (let i = 0; i < n; i++) if (st[i] === 0 && (best < 0 || y[i] > y[best])) best = i;
        if (best < 0) return;
        st[best] = 1; x[best] = 210; y[best] = 205; vx[best] = 90; vy[best] = 0; age[best] = 0; served++; pop = 1;
        L.shake(GX, 200, 60);
      };
      stage.addEventListener('pointerdown', e => {
        const [px, py] = at(stage, e);
        stage.setPointerCapture(e.pointerId);
        if (Math.hypot(px - GX, py - GY) < GR) { L.shake(px, py, 420); return; }
        drag = true; idle = 0; pa = Math.atan2(py - KY, px - KX);
      });
      stage.addEventListener('pointermove', e => {
        if (!drag) return;
        const [px, py] = at(stage, e);
        const a = Math.atan2(py - KY, px - KX);
        let da = a - pa; pa = a;
        if (da > Math.PI) da -= 6.2832; else if (da < -Math.PI) da += 6.2832;
        ka += da; acc += Math.abs(da); idle = 0;
      });
      const up = () => { drag = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const step = (h, r, e) => {
        // Drag as a rate per second, so the balls roll the same at 60 Hz and at 240 Hz.
        const fw = Math.exp(-2.4 * h), fa = Math.exp(-0.48 * h), ft = Math.exp(-0.72 * h);
        for (let i = 0; i < n; i++) {
          vy[i] += GRAV * h; x[i] += vx[i] * h; y[i] += vy[i] * h;
          if (st[i] === 0) {
            const dx = x[i] - GX, dy = y[i] - GY, dd = Math.hypot(dx, dy), lim = GR - r - 2;
            if (dd > lim) {
              const nx = dx / dd, ny = dy / dd, vn = vx[i] * nx + vy[i] * ny;
              x[i] = GX + nx * lim; y[i] = GY + ny * lim;
              if (vn > 0) { vx[i] -= 1.25 * vn * nx; vy[i] -= 1.25 * vn * ny; }
              vx[i] *= fw; vy[i] *= fw;
            }
            vx[i] *= fa; vy[i] *= fa;
          } else {
            for (let s = 0; s < SEG.length; s++) {
              const q = SEG[s], ex = q[2] - q[0], ey = q[3] - q[1];
              let u = ((x[i] - q[0]) * ex + (y[i] - q[1]) * ey) / (ex * ex + ey * ey);
              u = u < 0 ? 0 : u > 1 ? 1 : u;
              const dx = x[i] - (q[0] + ex * u), dy = y[i] - (q[1] + ey * u), d2 = dx * dx + dy * dy;
              if (d2 < r * r && d2 > 1e-6) {
                const dd = Math.sqrt(d2), nx = dx / dd, ny = dy / dd, vn = vx[i] * nx + vy[i] * ny;
                x[i] += nx * (r - dd); y[i] += ny * (r - dd);
                if (vn < 0) { const k = vn < -40 ? 1 + e : 1; vx[i] -= k * vn * nx; vy[i] -= k * vn * ny; }
                vx[i] *= ft; vy[i] *= ft;
              }
            }
          }
        }
        const rr = 4 * r * r;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          if (st[i] !== st[j]) continue;
          const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy;
          if (d2 >= rr || d2 < 1e-6) continue;
          const dd = Math.sqrt(d2), nx = dx / dd, ny = dy / dd, ov = (2 * r - dd) * 0.5, rv = (vx[j] - vx[i]) * nx + (vy[j] - vy[i]) * ny;
          x[i] -= nx * ov; y[i] -= ny * ov; x[j] += nx * ov; y[j] += ny * ov;
          if (rv < 0) { const im = -0.6 * rv; vx[i] -= im * nx; vy[i] -= im * ny; vx[j] += im * nx; vy[j] += im * ny; }
        }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), r = L.p.size, need = L.p.turn * Math.PI / 180;
        if ((L.p.balls | 0) !== n) build();
        idle += d; pop = Math.max(0, pop - d * 3);
        if (!drag && idle > 1.2) { ka += 2.4 * d; acc += 2.4 * d; }
        if (acc >= need) { acc = acc % need; dispense(); }
        for (let k = 0; k < 4; k++) step(d / 4, r, L.p.bounce);
        let tray = 0, old = -1, inGlobe = 0;
        for (let i = 0; i < n; i++) if (st[i] === 0) inGlobe++; else {
          age[i] += d;
          if (y[i] > H + 30 || x[i] < -30 || x[i] > W + 30) { toGlobe(i); continue; }
          if (x[i] > 425 && y[i] > 296) { tray++; if (old < 0 || age[i] > age[old]) old = i; }
        }
        // A full tray, or a nearly empty globe, sends the oldest tray ball back to the globe.
        if ((tray > 7 || (inGlobe < 5 && tray > 1)) && old >= 0) toGlobe(old);

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // Track and tray.
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = C.navy; g.lineWidth = 2; g.beginPath();
        g.moveTo(390, 247); g.lineTo(390, 350); g.moveTo(300, 287); g.lineTo(300, 350); g.moveTo(492, 255); g.lineTo(492, 350); g.moveTo(235, 314); g.lineTo(235, 350);
        g.stroke();
        g.strokeStyle = C.cream; g.globalAlpha = 0.85; g.lineWidth = 4; g.beginPath();
        for (let s = 0; s < 5; s++) { const q = SEG[s]; g.moveTo(q[0], q[1] + 2); g.lineTo(q[2], q[3] + 2); }
        g.stroke(); g.globalAlpha = 1;
        g.strokeStyle = C.amber; g.lineWidth = 5; g.beginPath(); g.moveTo(425, 336); g.lineTo(425, 353); g.lineTo(631, 353); g.lineTo(631, 296); g.stroke();
        // Machine base, chute and lid.
        g.fillStyle = C.coral; g.beginPath(); g.roundRect(72, 182, 126, 160, 12); g.fill();
        g.beginPath(); g.roundRect(GX - 26, 8, 52, 16, 6); g.fill();
        g.fillStyle = C.navy; g.beginPath(); g.roundRect(58, 338, 154, 14, 5); g.fill();
        g.fillStyle = C.bg; g.beginPath(); g.roundRect(178, 192 - pop * 3, 26, 30 + pop * 3, 6); g.fill();
        // Globe and gumballs.
        g.fillStyle = 'rgba(255,255,255,0.05)'; g.beginPath(); g.arc(GX, GY, GR, 0, 6.2832); g.fill();
        for (let i = 0; i < n; i++) {
          g.fillStyle = COL[col[i]]; g.beginPath(); g.arc(x[i], y[i], r, 0, 6.2832); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(x[i] - r * 0.3, y[i] - r * 0.35, r * 0.25, 0, 6.2832); g.fill();
        }
        g.strokeStyle = C.cream; g.globalAlpha = 0.7; g.lineWidth = 3; g.beginPath(); g.arc(GX, GY, GR, 0, 6.2832); g.stroke();
        g.globalAlpha = 0.35; g.lineWidth = 5; g.beginPath(); g.arc(GX, GY, GR - 12, 3.5, 4.4); g.stroke(); g.globalAlpha = 1;
        // Knob.
        g.fillStyle = C.navy; g.beginPath(); g.arc(KX, KY, 34, 0, 6.2832); g.fill();
        g.strokeStyle = C.amber; g.lineWidth = 4; g.beginPath(); g.arc(KX, KY, 34, -1.5708, -1.5708 + 6.2832 * Math.min(1, acc / need)); g.stroke();
        g.save(); g.translate(KX, KY); g.rotate(ka);
        g.fillStyle = C.cream; g.beginPath(); g.roundRect(-27, -8, 54, 16, 8); g.fill();
        g.fillStyle = C.coral; g.beginPath(); g.arc(18, 0, 4, 0, 6.2832); g.fill();
        g.restore();
        // Text.
        g.fillStyle = C.cream; g.textBaseline = 'alphabetic'; g.textAlign = 'right';
        g.globalAlpha = 0.5; g.font = '19px system-ui, sans-serif'; g.fillText('drag around the knob, click the globe', 626, 28);
        g.globalAlpha = 0.85; g.font = '16px system-ui, sans-serif'; g.fillText('served ' + served, 626, 52);
        g.globalAlpha = 1; g.textAlign = 'left';
      };
    },
  });
})();
