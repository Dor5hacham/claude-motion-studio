/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground confetti toys: an aimable confetti cannon whose paper pieces tumble with two-sided shading, curling ticker tape and a floor pile you sweep (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, FL = 346;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, 30); g.globalAlpha = 1; };
  /** Builds n rgb strings from dark to light for one hex color. @returns {string[]} */
  const shades = (hex, n, lo, hi) => {
    const v = parseInt(hex.slice(1), 16), r = v >> 16, gg = (v >> 8) & 255, b = v & 255, out = [];
    for (let i = 0; i < n; i++) { const f = lo + (hi - lo) * i / (n - 1); out.push('rgb(' + (r * f | 0) + ',' + (gg * f | 0) + ',' + (b * f | 0) + ')'); }
    return out;
  };

  EX.add({
    cat: 'play', id: 'w4confetti-cannon', title: 'Confetti cannon with a floor to sweep', aka: 'confetti cannon, party popper, tumbling paper flutter, ticker tape ribbons, celebration burst, confetti pile',
    tool: 'Canvas 2D + tumbling paper physics', runs: 'CPU',
    notice: 'A cannon at the bottom fires bursts of paper confetti and curling ticker tape that flutter down and pile up on the floor. Each piece tumbles about its own axis: its width follows the cosine of the tumble angle, the back side is drawn darker, and a piece that is broadside to the air brakes hard and glides sideways, so it rocks down like real paper. Move the pointer to aim, tap to fire, hold to stream, and press Sweep the floor to push the pile away with a broom.',
    use: 'success screens, launch day pages, game win moments, playful onboarding',
    params: [
      { key: 'count', label: 'Pieces per shot', min: 10, max: 200, step: 5, value: 70 },
      { key: 'power', label: 'Cannon power', min: 300, max: 1300, step: 10, value: 860 },
      { key: 'flutter', label: 'Flutter', min: 0, max: 1, step: 0.05, value: 0.7 },
      { key: 'tape', label: 'Ribbon share', min: 0, max: 0.6, step: 0.05, value: 0.2 },
    ],
    prompt: 'A confetti cannon at the bottom center of a near-black stage that aims at the pointer and fires {count} pieces per tap at launch speed {power} px per second. Each paper rectangle tumbles about its own axis: draw its width scaled by the cosine of the tumble angle, a darker back side, and couple the tumble to the air so broadside pieces brake and glide sideways with flutter {flutter}. A share of {tape} of the pieces are ticker tape ribbons that curl as they fall. Pieces pile up on the floor and a broom sweeps them off. Colors coral, amber, cyan, violet, green and cream.',
    controls: [
      { label: 'Sweep the floor', fn: L => { if (L.sweep) L.sweep(); } },
      { label: 'Big burst', fn: L => { if (L.burst) L.burst(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MP = 1400, MR = 140, N = MP + MR, T = 10, SEG = 6, G = 520, NS = 8;
      const x = new Float32Array(N), y = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
      const th = new Float32Array(N), om = new Float32Array(N), ro = new Float32Array(N), rw = new Float32Array(N);
      const pw = new Float32Array(N), ph = new Float32Array(N), col = new Uint8Array(N), st = new Uint8Array(N);
      const tx = new Float32Array(MR * T), ty = new Float32Array(MR * T);
      const NC = 161, hm = new Float32Array(NC);
      const COLS = [C.coral, C.amber, C.cyan, C.violet, C.cream, C.green];
      const front = COLS.map(c => shades(c, NS, 0.5, 1)), back = COLS.map(c => shades(c, NS, 0.22, 0.5));
      const CX = 320, CY = FL - 8;
      let pc = 0, rc = 0, time = 0, aim = -Math.PI / 2, down = false, mx = 320, my = 120, hover = 0;
      let streamT = 0, autoT = 0.3, sweep = -1, flash = 0, rest = 0, kick = 0;
      const colOf = px => Math.max(0, Math.min(NC - 1, px / 4 | 0));
      // Adds (s = 1) or removes (s = -1) one resting piece from the pile height map.
      const pile = (c, s) => {
        hm[c] = Math.max(0, Math.min(70, hm[c] + 0.8 * s));
        if (c > 0) hm[c - 1] = Math.max(0, Math.min(70, hm[c - 1] + 0.35 * s));
        if (c < NC - 1) hm[c + 1] = Math.max(0, Math.min(70, hm[c + 1] + 0.35 * s));
      };
      const fire = n => {
        const p0 = L.p.power, tape = L.p.tape, ca = Math.cos(aim), sa = Math.sin(aim);
        for (let k = 0; k < n; k++) {
          let i;
          if (Math.random() < tape) { i = MP + rc; rc = (rc + 1) % MR; } else { i = pc; pc = (pc + 1) % MP; }
          if (st[i] === 2) { rest--; pile(colOf(x[i]), -1); }
          const a = aim + (Math.random() - 0.5) * 0.55, s = p0 * (0.5 + Math.random() * 0.6);
          x[i] = CX + ca * 36 + (Math.random() - 0.5) * 8; y[i] = CY + sa * 36 + (Math.random() - 0.5) * 8;
          vx[i] = Math.cos(a) * s; vy[i] = Math.sin(a) * s;
          th[i] = Math.random() * 6.283; om[i] = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 9);
          ro[i] = Math.random() * 6.283; rw[i] = (Math.random() - 0.5) * 6;
          pw[i] = 6 + Math.random() * 5; ph[i] = 4 + Math.random() * 4;
          col[i] = Math.random() * COLS.length | 0; st[i] = 1;
          if (i >= MP) { const b = (i - MP) * T; for (let j = 0; j < T; j++) { tx[b + j] = x[i] - ca * j * 2; ty[b + j] = y[i] - sa * j * 2; } }
        }
        flash = 1; kick = 1;
      };
      L.sweep = () => { if (sweep < 0) sweep = 0; };
      L.burst = () => { fire(Math.min(700, L.p.count * 5)); };
      const aimAt = (px, py) => { const a = Math.atan2(py - CY, px - CX); return a > 0 ? (px < CX ? -Math.PI + 0.15 : -0.15) : Math.max(-Math.PI + 0.15, Math.min(-0.15, a)); };
      stage.addEventListener('pointerdown', e => {
        const [px, py] = at(stage, e); mx = px; my = py; down = true; hover = 3; streamT = 0;
        stage.setPointerCapture(e.pointerId);
        aim = aimAt(px, py); fire(L.p.count | 0);
      });
      stage.addEventListener('pointermove', e => { const [px, py] = at(stage, e); mx = px; my = py; hover = 3; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; hover -= d; flash = Math.max(0, flash - d * 5); kick = Math.max(0, kick - d * 4);
        const fl = L.p.flutter;
        // Aim: follow the pointer, or sweep slowly and fire on a timer when idle.
        const target = hover > 0 ? aimAt(mx, my) : -Math.PI / 2 + Math.sin(time * 0.8) * 0.85;
        aim += (target - aim) * Math.min(1, d * (hover > 0 ? 18 : 3));
        if (down) { streamT += d; while (streamT > 0.08) { streamT -= 0.08; fire(Math.max(3, L.p.count / 6 | 0)); } }
        if (hover <= 0) { autoT -= d; if (autoT <= 0) { autoT = 1.6; fire(L.p.count | 0); } }
        if (rest > 1150 && sweep < 0) sweep = 0;
        // Broom sweep: kicks resting pieces up and to the right, clears the pile height.
        let bx = -100;
        if (sweep >= 0) {
          sweep += d * 0.9; bx = sweep * 760 - 60;
          for (let c = 0; c < NC; c++) if (c * 4 < bx) hm[c] = 0;
          for (let i = 0; i < N; i++) if (st[i] === 2 && x[i] < bx + 8) {
            st[i] = 1; rest--; vx[i] = 260 + Math.random() * 380; vy[i] = -120 - Math.random() * 300; om[i] = (Math.random() - 0.5) * 24;
          }
          if (sweep > 1) sweep = -1;
        }
        for (let i = 0; i < N; i++) {
          if (st[i] === 0) continue;
          const rib = i >= MP;
          if (st[i] === 1) {
            th[i] += om[i] * d; ro[i] += rw[i] * d;
            let drag;
            if (rib) { drag = 2.4; vx[i] += Math.cos(th[i]) * 700 * fl * d; }
            else { const k = Math.cos(th[i]); drag = 1.1 + 4.6 * fl * Math.abs(k); vx[i] += Math.sin(2 * th[i]) * 480 * fl * d; }
            const f = Math.exp(-drag * d);
            vx[i] *= f; vy[i] = vy[i] * f + G * d;
            x[i] += vx[i] * d; y[i] += vy[i] * d;
            if (x[i] < -40 || x[i] > W + 40) { st[i] = 0; continue; }
            const c = colOf(x[i]), gy = FL - hm[c];
            if (y[i] >= gy && vy[i] > 0) {
              y[i] = gy; st[i] = 2; rest++;
              pile(c, 1);
            }
          }
          if (rib) {
            const b = (i - MP) * T, lay = st[i] === 2, te = tx[b + T - 1];
            const dir = te > x[i] ? 1 : te < x[i] ? -1 : (i & 1 ? 1 : -1);
            tx[b] = x[i]; ty[b] = y[i];
            for (let j = 1; j < T; j++) {
              const q = b + j;
              // A landed ribbon falls over and lies flat on the pile.
              if (lay) { tx[q] += (tx[q - 1] + dir * SEG * 0.9 - tx[q]) * Math.min(1, d * 5); ty[q] += 240 * d; }
              else ty[q] += 30 * d;
              const ddx = tx[q] - tx[q - 1], ddy = ty[q] - ty[q - 1], len = Math.hypot(ddx, ddy);
              if (len > SEG) { const s = SEG / len; tx[q] = tx[q - 1] + ddx * s; ty[q] = ty[q - 1] + ddy * s; }
              const gy = FL - hm[colOf(tx[q])];
              if (ty[q] > gy) ty[q] = gy;
            }
          }
        }

        // Draw.
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, FL, W, H - FL);
        for (let i = 0; i < MP; i++) {
          if (st[i] === 0) continue;
          const k = Math.cos(th[i]), kk = Math.abs(k), lv = Math.min(NS - 1, kk * NS | 0);
          g.fillStyle = k >= 0 ? front[col[i]][lv] : back[col[i]][lv];
          const sx = Math.max(0.1, kk), cr = Math.cos(ro[i]), sr = Math.sin(ro[i]);
          g.setTransform(cr * sx, sr * sx, -sr, cr, x[i], y[i]);
          g.fillRect(-pw[i] * 0.5, -ph[i] * 0.5, pw[i], ph[i]);
        }
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.lineWidth = 2.6; g.lineCap = 'round';
        for (let r = 0; r < MR; r++) {
          const i = MP + r;
          if (st[i] === 0) continue;
          const b = r * T;
          for (let j = 1; j < T; j++) {
            const k = Math.cos(th[i] * 1.7 + j * 0.9), lv = Math.min(NS - 1, Math.abs(k) * NS | 0);
            g.strokeStyle = k >= 0 ? front[col[i]][lv] : back[col[i]][lv];
            g.beginPath(); g.moveTo(tx[b + j - 1], ty[b + j - 1]); g.lineTo(tx[b + j], ty[b + j]); g.stroke();
          }
        }
        // Broom.
        if (sweep >= 0) {
          g.strokeStyle = C.amber; g.lineWidth = 4;
          g.beginPath(); g.moveTo(bx - 40, FL - 120); g.lineTo(bx, FL - 16); g.stroke();
          g.fillStyle = C.cream;
          g.beginPath(); g.moveTo(bx - 8, FL - 20); g.lineTo(bx + 10, FL - 20); g.lineTo(bx + 22, FL); g.lineTo(bx - 4, FL); g.closePath(); g.fill();
        }
        // Cannon.
        const ca = Math.cos(aim), sa = Math.sin(aim), back0 = -kick * 6;
        g.setTransform(ca, sa, -sa, ca, CX + ca * back0, CY + sa * back0);
        g.fillStyle = C.coral; g.fillRect(0, -11, 40, 22);
        g.fillStyle = C.amber; g.fillRect(26, -12, 6, 24);
        g.fillStyle = C.cream; g.fillRect(38, -13, 5, 26);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = C.violet; g.beginPath(); g.arc(CX, CY + 2, 17, Math.PI, 0); g.fill();
        g.fillRect(CX - 24, CY + 2, 48, 8);
        if (flash > 0) {
          g.globalAlpha = flash; g.strokeStyle = C.cream; g.lineWidth = 3;
          g.beginPath(); g.arc(CX + ca * 46, CY + sa * 46, 10 + (1 - flash) * 26, 0, 6.283); g.stroke();
          g.globalAlpha = 1;
        }
        hint(g, 'aim with the pointer, tap to fire, hold to stream');
      };
    },
  });
})();
