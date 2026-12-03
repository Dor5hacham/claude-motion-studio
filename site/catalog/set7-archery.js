/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground archery range: a bow you draw and release, arrows that flex in flight and thud into a target that shakes (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  EX.add({
    cat: 'play', id: 'w4arrow-bow-range', title: 'Bow and arrow range', aka: 'archery toy, draw and release bow, archer\'s paradox, flexing arrow, ballistic arc, target thud', tool: 'Canvas 2D + ballistic physics', runs: 'CPU',
    notice: 'A bow draws back, lets go, and the arrow snakes through the air before it thuds into a sliding target that shakes. The arrow is a point under gravity and wind, and its shaft is drawn with a decaying bending wave, which is the wobble archers call the paradox. Drag back anywhere on the stage to draw the bow and aim, then release to shoot; the dots show where the arrow will go.',
    use: 'game feel prototypes, physics explainers, playful hero sections',
    params: [
      { key: 'weight', label: 'Draw weight', min: 20, max: 70, step: 1, value: 46 },
      { key: 'wind', label: 'Wind', min: -1, max: 1, step: 0.05, value: 0.2 },
      { key: 'flex', label: 'Arrow flex', min: 0, max: 2, step: 0.05, value: 1 },
    ],
    prompt: 'A side view archery range: a recurve bow with draw weight {weight} pulls back, the string and limbs bend, and on release the arrow flexes with wobble {flex} (the archer\'s paradox), arcs under gravity through wind {wind} and thuds into a ringed target that shakes, flat vector style in cream, amber, coral and cyan on a near-black background.',
    controls: [{ label: 'Clear arrows', fn: L => { if (L.clear) L.clear(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const BX = 92, BY = 214, GY = 328, TX = 562, TR = 58, AL = 84, GR = 520, WA = 520, MA = 12, MP = 36, MS = 12;
      const ax = new Float32Array(MA), ay = new Float32Array(MA), avx = new Float32Array(MA), avy = new Float32Array(MA), aang = new Float32Array(MA);
      const aage = new Float32Array(MA), aoff = new Float32Array(MA), aamp = new Float32Array(MA), ast = new Uint8Array(MA);
      const qx = new Float32Array(MP), qy = new Float32Array(MP), qvx = new Float32Array(MP), qvy = new Float32Array(MP), ql = new Float32Array(MP);
      const wx = new Float32Array(MS), wy = new Float32Array(MS);
      for (let i = 0; i < MS; i++) { wx[i] = Math.random() * W; wy[i] = 30 + Math.random() * 270; }
      let pull = 0, ang = -0.2, down = false, sx0 = 0, sy0 = 0, time = 0, idle = 9, autoT = 0, autoPull = 0.92, autoErr = 0;
      let twang = 0, twT = 9, shake = 0, shakeV = 0, score = 0, shots = 0, popT = 9, popS = '', popY = 0, next = 0, qn = 0, ty = 176, ptx = 0, pty = 0;
      const speed = p => p * (260 + L.p.weight * 12);
      const tipDist = () => AL - 12 - pull * 34;
      L.clear = () => { ast.fill(0); score = 0; shots = 0; };
      const shoot = () => {
        const i = next; next = (next + 1) % MA;
        const v = speed(pull), c = Math.cos(ang), s = Math.sin(ang), td = tipDist();
        ax[i] = BX + c * td; ay[i] = BY + s * td; avx[i] = c * v; avy[i] = s * v; aang[i] = ang; aage[i] = 0; aamp[i] = pull; ast[i] = 1;
        twang = pull; twT = 0; pull = 0; shots++;
      };
      // Low ballistic angle that reaches the target for a given pull, or 45 degrees when it is out of range.
      const solve = p => {
        const v = speed(p), v2 = v * v, dx = TX - BX - 60, dy = BY - ty, disc = v2 * v2 - GR * (GR * dx * dx + 2 * dy * v2);
        return disc < 0 ? -0.78 : -Math.atan((v2 - Math.sqrt(disc)) / (GR * dx));
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); sx0 = x; sy0 = y; down = true; idle = 0; autoT = -0.6; pull = 0;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        if (!down) return;
        const [x, y] = at(stage, e), dx = sx0 - x, dy = sy0 - y, len = Math.hypot(dx, dy);
        idle = 0; pull = clamp(len / 110, 0, 1);
        if (len > 6) ang = clamp(Math.atan2(dy, Math.max(dx, 12)), -1.25, 0.5);
      });
      const up = () => { if (!down) return; down = false; idle = 0; if (pull > 0.1) shoot(); else pull = 0; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      // Point on a bent shaft: u = 0 at the tip, 1 at the tail, n = sideways offset.
      const pt = (x, y, c, s, bend, fixed, u, n) => {
        const off = bend * (fixed ? u * u : Math.sin(Math.PI * u) - 0.64) + n, al = -AL * u;
        ptx = x + c * al - s * off; pty = y + s * al + c * off;
      };
      const arrow = (x, y, a, bend, fixed, alpha) => {
        const c = Math.cos(a), s = Math.sin(a);
        g.globalAlpha = alpha; g.strokeStyle = C.cream; g.lineWidth = 2.5; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath();
        for (let k = 0; k <= 10; k++) { pt(x, y, c, s, bend, fixed, k / 10, 0); if (k) g.lineTo(ptx, pty); else g.moveTo(ptx, pty); }
        g.stroke();
        g.fillStyle = C.coral; g.beginPath();
        pt(x, y, c, s, bend, fixed, 0, 0); g.moveTo(ptx, pty);
        pt(x, y, c, s, bend, fixed, 0.13, 4.5); g.lineTo(ptx, pty);
        pt(x, y, c, s, bend, fixed, 0.13, -4.5); g.lineTo(ptx, pty);
        g.fill();
        g.fillStyle = C.cyan; g.beginPath();
        pt(x, y, c, s, bend, fixed, 0.8, 0); g.moveTo(ptx, pty);
        pt(x, y, c, s, bend, fixed, 0.88, 6); g.lineTo(ptx, pty);
        pt(x, y, c, s, bend, fixed, 1, 6); g.lineTo(ptx, pty);
        pt(x, y, c, s, bend, fixed, 0.96, 0); g.lineTo(ptx, pty);
        pt(x, y, c, s, bend, fixed, 1, -6); g.lineTo(ptx, pty);
        pt(x, y, c, s, bend, fixed, 0.88, -6); g.lineTo(ptx, pty);
        g.fill(); g.globalAlpha = 1;
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), wind = L.p.wind, flex = L.p.flex;
        time += d; twT += d; popT += d;
        ty = 176 + Math.sin(time * 0.45) * 46;
        // the bow shoots by itself when nobody plays
        if (!down) {
          idle += d;
          if (idle > 2.2) {
            autoT += d;
            if (autoT > 0) {
              ang += (solve(autoPull) + autoErr - ang) * Math.min(1, d * 5);
              const u = clamp((autoT - 0.4) / 1.0, 0, 1);
              pull = autoPull * u * u * (3 - 2 * u);
              if (autoT > 1.7) { shoot(); autoT = -0.9; autoPull = 0.8 + Math.random() * 0.2; autoErr = (Math.random() - 0.5) * 0.09; }
            }
          } else ang += Math.sin(time * 1.3) * 0.02 * d;
        }
        // target spring
        shakeV += (-700 * shake - 9 * shakeV) * d; shake += shakeV * d;
        const fx = TX + shake;
        // arrows
        for (let i = 0; i < MA; i++) {
          if (!ast[i]) continue;
          aage[i] += d;
          if (ast[i] === 1) {
            const x0 = ax[i], y0 = ay[i];
            avx[i] += wind * WA * d; avy[i] += GR * d;
            ax[i] += avx[i] * d; ay[i] += avy[i] * d; aang[i] = Math.atan2(avy[i], avx[i]);
            if (x0 < fx && ax[i] >= fx) {
              const f = (fx - x0) / (ax[i] - x0), yh = y0 + (ay[i] - y0) * f, rel = yh - ty;
              if (Math.abs(rel) < TR) {
                const v = Math.hypot(avx[i], avy[i]), pts = 10 - Math.min(9, Math.floor(Math.abs(rel) / TR * 10));
                ast[i] = 2; aoff[i] = rel; aage[i] = 0; aamp[i] = clamp(v / 800, 0.3, 1.3);
                shakeV += 240 * clamp(v / 800, 0.3, 1.4); score += pts; popT = 0; popY = yh; popS = pts === 10 ? 'bullseye +10' : '+' + pts;
                for (let k = 0; k < 10; k++) { const q = qn; qn = (qn + 1) % MP; qx[q] = fx - 4; qy[q] = yh; qvx[q] = -40 - Math.random() * 190; qvy[q] = (Math.random() - 0.6) * 260; ql[q] = 0.5 + Math.random() * 0.5; }
                continue;
              }
            }
            if (ay[i] >= GY + 6) { ast[i] = 3; ay[i] = GY + 6; aage[i] = 0; aamp[i] = 0.7; }
            else if (ax[i] > W + 120 || ax[i] < -120) ast[i] = 0;
          } else if (aage[i] > (ast[i] === 2 ? 14 : 5)) ast[i] = 0;
        }
        for (let q = 0; q < MP; q++) { if (ql[q] <= 0) continue; ql[q] -= d; qvy[q] += 600 * d; qx[q] += qvx[q] * d; qy[q] += qvy[q] * d; }

        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // wind streaks
        if (Math.abs(wind) > 0.02) {
          g.strokeStyle = C.cyan; g.lineWidth = 2; g.globalAlpha = 0.4; g.beginPath();
          for (let i = 0; i < MS; i++) {
            wx[i] += wind * (190 + i * 14) * d;
            if (wx[i] > W + 40) wx[i] = -40; else if (wx[i] < -40) wx[i] = W + 40;
            const y = wy[i] + Math.sin(time * 1.5 + i) * 5;
            g.moveTo(wx[i], y); g.lineTo(wx[i] - wind * 52 - Math.sign(wind) * 6, y);
          }
          g.stroke(); g.globalAlpha = 1;
        }
        // ground
        g.fillStyle = C.navy; g.fillRect(0, GY, W, H - GY);
        // wind pennant
        g.strokeStyle = C.cream; g.globalAlpha = 0.6; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(330, GY); g.lineTo(330, GY - 72); g.stroke(); g.globalAlpha = 1;
        g.strokeStyle = C.coral; g.lineWidth = 6; g.beginPath(); g.moveTo(330, GY - 68);
        for (let k = 1; k <= 6; k++) {
          const u = k / 6, m = Math.abs(wind);
          g.lineTo(330 + wind * 44 * u + Math.sin(time * 2 + k) * 1.5 * (1 - m), GY - 68 + (1 - m) * 30 * u + Math.sin(time * (5 + m * 6) - k * 1.1) * 5 * m * u);
        }
        g.stroke();
        // target rail and target
        g.strokeStyle = C.violet; g.globalAlpha = 0.35; g.lineWidth = 6; g.beginPath(); g.moveTo(TX + 14, GY); g.lineTo(TX + 14, 56); g.stroke(); g.globalAlpha = 1;
        const tilt = shake * 0.012;
        g.save(); g.translate(fx, ty); g.rotate(tilt);
        const ring = [C.cream, C.navy, C.cyan, C.coral, C.amber];
        g.fillStyle = C.violet; g.beginPath(); g.ellipse(8, 0, 15, TR, 0, 0, 6.2832); g.fill();
        for (let k = 0; k < 5; k++) { const u = 1 - k / 5; g.fillStyle = ring[k]; g.beginPath(); g.ellipse(0, 0, 15 * u, TR * u, 0, 0, 6.2832); g.fill(); }
        g.restore();
        // trajectory preview while the player aims
        const ca = Math.cos(ang), sa = Math.sin(ang), td = tipDist();
        if (down && pull > 0.1) {
          let x = BX + ca * td, y = BY + sa * td, vx = ca * speed(pull), vy = sa * speed(pull);
          g.fillStyle = C.cream;
          for (let k = 0; k < 30 && y < GY && x < W; k++) {
            vx += wind * WA * 0.03; vy += GR * 0.03; x += vx * 0.03; y += vy * 0.03;
            g.globalAlpha = 0.5 * (1 - k / 30); g.fillRect(x - 1.5, y - 1.5, 3, 3);
          }
          g.globalAlpha = 1;
        }
        // arrows in flight, in the target and in the ground
        for (let i = 0; i < MA; i++) {
          const st = ast[i]; if (!st) continue;
          const a = aage[i];
          if (st === 1) arrow(ax[i], ay[i], aang[i], flex * 11 * aamp[i] * Math.exp(-2.4 * a) * Math.sin(48 * a + 1.2), false, 1);
          else if (st === 2) arrow(fx + 7, ty + aoff[i], aang[i] + tilt, flex * 9 * aamp[i] * Math.exp(-4 * a) * Math.sin(55 * a), true, clamp(14 - a, 0, 1));
          else arrow(ax[i], ay[i], aang[i], flex * 8 * aamp[i] * Math.exp(-5 * a) * Math.sin(55 * a), true, clamp(5 - a, 0, 1));
        }
        // straw bits
        g.fillStyle = C.amber;
        for (let q = 0; q < MP; q++) { if (ql[q] <= 0) continue; g.globalAlpha = clamp(ql[q] * 2, 0, 1); g.fillRect(qx[q] - 2, qy[q] - 1, 5, 2); }
        g.globalAlpha = 1;
        // bow stand
        g.strokeStyle = C.violet; g.globalAlpha = 0.35; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(BX, BY + 12); g.lineTo(BX, GY); g.stroke(); g.globalAlpha = 1;
        // bow: limbs bend back with the draw, string runs tip to nock to tip
        const tw = pull > 0 ? 0 : twang * 10 * Math.exp(-9 * twT) * Math.sin(75 * twT);
        const tpx = -12 - pull * 14, tpy = 64 - pull * 10, nx = -12 - pull * 34 + tw;
        g.save(); g.translate(BX, BY); g.rotate(ang);
        g.strokeStyle = C.cream; g.globalAlpha = 0.85; g.lineWidth = 1.5; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(tpx, -tpy); g.lineTo(nx, 0); g.lineTo(tpx, tpy); g.stroke(); g.globalAlpha = 1;
        g.strokeStyle = C.amber; g.lineWidth = 5;
        g.beginPath(); g.moveTo(tpx, -tpy); g.quadraticCurveTo(20 - pull * 6, -36, 0, -9); g.lineTo(0, 9); g.quadraticCurveTo(20 - pull * 6, 36, tpx, tpy); g.stroke();
        g.strokeStyle = C.coral; g.lineWidth = 8; g.beginPath(); g.moveTo(0, -9); g.lineTo(0, 9); g.stroke();
        g.restore();
        // nocked arrow, shown while drawing and after the string settles
        if (pull > 0 || twT > 0.45) arrow(BX + ca * td, BY + sa * td, ang, 0, false, pull > 0 ? 1 : clamp((twT - 0.45) * 4, 0, 1));
        // score and popup
        g.font = '19px system-ui, sans-serif'; g.textBaseline = 'alphabetic'; g.fillStyle = C.cream;
        g.textAlign = 'right'; g.globalAlpha = 0.8; g.fillText('score ' + score + ' / ' + shots + ' shots', W - 14, 28);
        if (popT < 1.1) { g.globalAlpha = clamp(1.1 - popT, 0, 1); g.fillStyle = C.amber; g.fillText(popS, TX - 24, popY - 10 - popT * 26); }
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.textAlign = 'left'; g.fillText('drag back to draw the bow, release to shoot', 14, H - 10);
        g.globalAlpha = 1;
      };
    },
  });

})();
