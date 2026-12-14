/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground fishing toys: flick to cast a Verlet line, watch the bobber for nibbles and tap on the bite to reel a fish in, and a lure you jig under the ice for curious fish (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4fish-flick-cast', title: 'Flick to cast, tap on the bite', aka: 'Fishing toy, bobber and line, cast and reel, nibble and bite timing, Verlet fishing line, pond angler', tool: 'Canvas 2D + Verlet line', runs: 'CPU',
    notice: 'An angler on a dock casts a line that arcs out, lands with a plop and leaves a bobber floating on the waves. The line is a chain of Verlet points pinned to the rod tip and the bobber, and the bobber is a damped spring that a fish kicks with small nibbles before it pulls it under. Flick across the stage to cast, tap when the bobber dives to reel the fish in, and move the pointer under water to scare the fish.',
    use: 'casual game feel, timing mechanics, playful waiting screens',
    params: [
      { key: 'power', label: 'Cast power', min: 0.6, max: 1.4, step: 0.05, value: 1 },
      { key: 'bite', label: 'Bite window (seconds)', min: 0.3, max: 2, step: 0.1, value: 0.9 },
      { key: 'fish', label: 'Fish in the pond', min: 1, max: 8, step: 1, value: 5 },
      { key: 'wave', label: 'Wave height', min: 0, max: 10, step: 0.5, value: 3 },
    ],
    prompt: 'A small angler on a wooden dock at night casts a fishing line with power {power} across a pond with {fish} colorful fish and waves of height {wave}. The red and cream bobber lands with a plop and ripples, dips a little on each nibble, then dives under for {bite} seconds on the bite, and the angler reels a wriggling fish out of the water. Flat vector style in cream, coral, amber and cyan on a near-black background.',
    controls: [{ label: 'Cast again', fn: L => { if (L.cast) L.cast(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(41);
      const WY = 205, TX = 132, TY = 88, N = 16, GR = 700, MF = 8, MR = 16, MD = 48;
      const lx = new Float32Array(N), ly = new Float32Array(N), lox = new Float32Array(N), loy = new Float32Array(N);
      const fx = new Float32Array(MF), fy = new Float32Array(MF), fvx = new Float32Array(MF), fdir = new Float32Array(MF), fph = new Float32Array(MF), fsz = new Float32Array(MF), fcol = new Uint8Array(MF);
      const rx = new Float32Array(MR), ra = new Float32Array(MR).fill(9), rs = new Float32Array(MR);
      const px = new Float32Array(MD), py = new Float32Array(MD), pvx = new Float32Array(MD), pvy = new Float32Array(MD), pl = new Float32Array(MD);
      const COL = [C.coral, C.amber, C.cyan, C.violet, C.green];
      let state = 'idle', st = 0, ex = TX, ey = TY + 46, evx = 0, evy = 0, bx = 300, off = 0, ov = 0, wait = 0, nib = 0, nibT = 0;
      let caught = 0, hooked = false, lastIn = -99, time = 0, size = 0, msg = '', msgT = 0, down = false, sx = 0, sy = 0, cx = -99, cy = -99, sT = 0, hov = false, bend = 0, rsx = 0, rsy = 0, ri = 0, di = 0;
      const surf = x => WY + L.p.wave * (Math.sin(x * 0.03 + time * 1.6) * 0.6 + Math.sin(x * 0.071 - time * 1.1) * 0.4);
      const ripple = (x, s, delay) => { ri = (ri + 1) % MR; rx[ri] = x; ra[ri] = -delay; rs[ri] = s; };
      const splash = (x, n, sp) => {
        for (let k = 0; k < n; k++) { di = (di + 1) % MD; px[di] = x; py[di] = WY; pvx[di] = (rnd() - 0.5) * sp; pvy[di] = -(0.4 + rnd() * 0.6) * sp; pl[di] = 0.5 + rnd() * 0.4; }
      };
      const respawn = i => {
        const left = rnd() < 0.3;
        fx[i] = left ? 150 - rnd() * 40 : 660 + rnd() * 60; fy[i] = WY + 40 + rnd() * (H - WY - 90);
        fvx[i] = (left ? 1 : -1) * (22 + rnd() * 30); fdir[i] = left ? 1 : -1; fph[i] = rnd() * 6.28; fsz[i] = 0.75 + rnd() * 0.75; fcol[i] = Math.floor(rnd() * 5);
      };
      for (let i = 0; i < MF; i++) { respawn(i); fx[i] = 190 + rnd() * 420; }
      for (let i = 0; i < N; i++) { lx[i] = lox[i] = TX; ly[i] = loy[i] = TY + i * 3; }
      const cast = (vx, vy) => {
        if (hooked) { respawn(0); hooked = false; }
        state = 'fly'; st = 0; ex = TX; ey = TY; evx = vx; evy = vy;
      };
      const autoCast = () => { const sp = (330 + rnd() * 150) * L.p.power, a = 0.6 + rnd() * 0.35; cast(Math.cos(a) * sp, -Math.sin(a) * sp); };
      const reel = () => {
        hooked = state === 'bite'; size = Math.round(12 + fsz[0] * 22);
        rsx = ex; rsy = ey; state = 'reel'; st = 0;
        ripple(bx, hooked ? 1.2 : 0.6, 0); splash(bx, hooked ? 16 : 6, hooked ? 260 : 150);
      };
      L.cast = () => { if (state !== 'fly') autoCast(); };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); down = true; sx = cx = x; sy = cy = y; sT = performance.now(); lastIn = time; hov = true;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); cx = x; cy = y; hov = true; if (down) lastIn = time; });
      stage.addEventListener('pointerleave', () => { hov = false; });
      const up = e => {
        if (e && e.pointerType === 'touch') hov = false;
        if (!down) return;
        down = false; lastIn = time;
        const dx = cx - sx, dy = cy - sy, len = Math.hypot(dx, dy);
        if (len < 14) {
          if (state === 'bite' || state === 'float') reel(); else if (state === 'idle') autoCast();
          return;
        }
        if (state === 'fly' || state === 'reel') return;
        const T = Math.max(0.08, (performance.now() - sT) / 1000), sp = Math.max(260, Math.min(620, len / T * 0.5)) * L.p.power;
        let ux = dx / len, uy = dy / len - 0.6; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
        cast(Math.max(140 * L.p.power, ux * sp), Math.max(-340, uy * sp));
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const drawFish = (x, y, dir, s, col, rot, wag) => {
        g.save(); g.translate(x, y); g.rotate(rot); g.scale(dir * s, s);
        g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, 14, 6, 0, 0, 6.2832); g.fill();
        g.beginPath(); g.moveTo(-11, 0); g.lineTo(-22, -7 + wag); g.lineTo(-22, 7 + wag); g.fill();
        g.fillStyle = C.bg; g.beginPath(); g.arc(7, -1.5, 1.6, 0, 6.2832); g.fill();
        g.restore();
      };
      const drawBobber = (x, y) => {
        g.strokeStyle = C.cream; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x, y - 15); g.stroke();
        g.fillStyle = C.coral; g.beginPath(); g.arc(x, y, 7, Math.PI, 0); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.arc(x, y, 7, 0, Math.PI); g.fill();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; st += d; msgT -= d;
        const n = Math.max(1, Math.min(MF, L.p.fish | 0));
        const hx = bx + (fx[0] < bx ? -18 : 18), hy = WY + 36;
        // state machine
        if (state === 'idle') {
          ex = TX + 4 + Math.sin(time * 1.7) * 5; ey = TY + 46;
          if (st > 1.1 && !down) autoCast();
        } else if (state === 'fly') {
          evy += GR * d; ex += evx * d; ey += evy * d;
          if (ex > 622) { ex = 622; evx *= -0.3; }
          if (evy > 0 && ey >= surf(ex)) {
            bx = ex; state = 'float'; st = 0; off = 8; ov = 130; wait = 0.8 + rnd() * 1.8; nib = 2 + Math.floor(rnd() * 3); nibT = 0.3;
            ripple(bx, 1, 0); ripple(bx, 0.8, 0.18); ripple(bx, 0.6, 0.38); splash(bx, 14, 220);
          }
        } else if (state === 'float' || state === 'bite') {
          const target = state === 'bite' ? 15 : 0;
          ov += (-90 * (off - target) - 7 * ov) * d; off += ov * d;
          ex = bx + (state === 'bite' ? Math.sin(time * 40) * 1.5 : 0); ey = surf(bx) + off;
          if (state === 'float') {
            wait -= d;
            if (wait <= 0 && Math.abs(fx[0] - hx) < 6 && Math.abs(fy[0] - hy) < 6) {
              nibT -= d;
              if (nibT <= 0) {
                if (nib > 0) { nib--; ov += 75; ripple(bx, 0.45, 0); nibT = 0.4 + rnd() * 0.5; }
                else { state = 'bite'; st = 0; ov += 160; ripple(bx, 1, 0); ripple(bx, 0.7, 0.2); splash(bx, 6, 140); }
              }
            }
          } else if (st > L.p.bite) {
            state = 'float'; st = 0; wait = 1.5 + rnd() * 2; nib = 2 + Math.floor(rnd() * 3); nibT = 0.3;
            fvx[0] = (rnd() < 0.5 ? -1 : 1) * 190; fdir[0] = Math.sign(fvx[0]); msg = 'it got away'; msgT = 1.3; ripple(bx, 0.6, 0);
          } else if (time - lastIn > 6 && st > L.p.bite * 0.45) reel();
        } else if (state === 'reel') {
          const u = Math.min(1, st / 0.8), e = u * u * (3 - 2 * u);
          ex = rsx + (TX + 6 - rsx) * e; ey = rsy + (TY + 46 - rsy) * e - Math.sin(Math.PI * u) * 70;
          if (u >= 1) {
            st = 0;
            if (hooked) { caught++; msg = 'caught one, ' + size + ' cm'; msgT = 1.6; state = 'show'; } else state = 'idle';
          }
        } else {
          ex = TX + 6 + Math.sin(st * 6) * 9 * Math.exp(-st * 1.6); ey = TY + 46;
          if (st > 1.6) { respawn(0); hooked = false; state = 'idle'; st = 0; }
        }
        const bendTo = state === 'bite' ? 9 : (state === 'reel' || state === 'show') && hooked ? 14 : 0;
        bend += (bendTo - bend) * Math.min(1, 8 * d);
        const tipX = TX + bend * 0.5, tipY = TY + bend;
        // fish
        for (let i = 0; i < n; i++) {
          if (i === 0 && hooked) continue;
          if (i === 0 && state === 'bite') { fx[0] = hx + Math.sin(time * 30) * 2; fy[0] = hy + 8; fdir[0] = fx[0] < bx ? 1 : -1; continue; }
          if (i === 0 && state === 'float' && wait <= 0) {
            fx[0] += (hx - fx[0]) * Math.min(1, 2.2 * d); fy[0] += (hy - fy[0]) * Math.min(1, 2.2 * d); fdir[0] = fx[0] < bx ? 1 : -1;
          } else {
            if (Math.abs(fvx[i]) > 52) fvx[i] *= 1 - 1.5 * d;
            fx[i] += fvx[i] * d; fy[i] += Math.sin(time * 0.7 + fph[i]) * 7 * d; fdir[i] = fvx[i] < 0 ? -1 : 1;
            if (fx[i] > 690) fvx[i] = -Math.abs(fvx[i]); else if (fx[i] < 150) fvx[i] = Math.abs(fvx[i]);
          }
          if (hov && cy > WY) {
            const qx = fx[i] - cx, qy = fy[i] - cy, q = Math.hypot(qx, qy) || 1;
            if (q < 70) { fx[i] += qx / q * 170 * d; fy[i] += qy / q * 170 * d; if (i > 0 || state !== 'float') fvx[i] = (qx < 0 ? -1 : 1) * 120; }
          }
          fy[i] = Math.max(WY + 28, Math.min(H - 40, fy[i]));
        }
        // line
        const ldamp = Math.pow(0.97, d * 240), slack = state === 'fly' ? 1.05 : state === 'float' || state === 'bite' ? 1.1 : 1.03;
        const rest = Math.hypot(ex - tipX, ey - tipY) * slack / (N - 1), wet = state === 'fly' || state === 'float' || state === 'bite';
        for (let i = 1; i < N - 1; i++) {
          const vx = (lx[i] - lox[i]) * ldamp, vy = (ly[i] - loy[i]) * ldamp;
          lox[i] = lx[i]; loy[i] = ly[i]; lx[i] += vx; ly[i] += vy + 600 * d * d;
        }
        for (let it = 0; it < 6; it++) {
          lx[0] = tipX; ly[0] = tipY; lx[N - 1] = ex; ly[N - 1] = ey;
          for (let i = 0; i < N - 1; i++) {
            const qx = lx[i + 1] - lx[i], qy = ly[i + 1] - ly[i], q = Math.hypot(qx, qy) || 1e-6;
            if (q <= rest) continue;
            const k = (q - rest) / q * 0.5, a = i === 0 ? 0 : 1, b = i === N - 2 ? 0 : 1, w = a + b || 1;
            lx[i] += qx * k * 2 * a / w; ly[i] += qy * k * 2 * a / w; lx[i + 1] -= qx * k * 2 * b / w; ly[i + 1] -= qy * k * 2 * b / w;
          }
        }
        if (wet) for (let i = 1; i < N - 1; i++) { const s = surf(lx[i]); if (ly[i] > s) ly[i] = s; }

        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.16; g.fillStyle = C.cream; g.beginPath(); g.arc(548, 58, 26, 0, 6.2832); g.fill(); g.globalAlpha = 1;
        if (state === 'float' || state === 'bite') drawBobber(ex, ey);
        g.fillStyle = C.navy; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 16) g.lineTo(x, surf(x));
        g.lineTo(W, H); g.fill();
        g.globalAlpha = 0.6; g.strokeStyle = C.cyan; g.lineWidth = 2; g.beginPath();
        for (let x = 0; x <= W; x += 16) { if (x === 0) g.moveTo(x, surf(x)); else g.lineTo(x, surf(x)); }
        g.stroke(); g.globalAlpha = 1;
        for (let i = 0; i < n; i++) {
          if (i === 0 && hooked) continue;
          g.globalAlpha = 0.85; drawFish(fx[i], fy[i], fdir[i], fsz[i], COL[fcol[i]], 0, Math.sin(time * 9 + fph[i]) * 3);
        }
        g.globalAlpha = 1;
        if (state === 'float' || state === 'bite') {
          g.strokeStyle = C.cream; g.globalAlpha = 0.3; g.lineWidth = 1; g.beginPath(); g.moveTo(ex, ey + 6); g.lineTo(bx, hy); g.stroke(); g.globalAlpha = 1;
        }
        // ripples
        g.lineWidth = 1.5; g.strokeStyle = C.cream;
        for (let i = 0; i < MR; i++) {
          if (ra[i] > 1.6) continue;
          ra[i] += d; if (ra[i] < 0) continue;
          const u = ra[i] / 1.6, r = 5 + u * 62 * rs[i];
          g.globalAlpha = (1 - u) * 0.7; g.beginPath(); g.ellipse(rx[i], surf(rx[i]), r, r * 0.2, 0, 0, 6.2832); g.stroke();
        }
        g.globalAlpha = 1;
        // dock and angler
        g.fillStyle = C.amber; g.fillRect(0, 176, 150, 8);
        g.globalAlpha = 0.7; g.fillRect(28, 184, 7, 60); g.fillRect(128, 184, 7, 60); g.globalAlpha = 1;
        g.strokeStyle = C.violet; g.lineWidth = 9; g.lineCap = 'round';
        g.beginPath(); g.moveTo(88, 172); g.lineTo(108, 174); g.lineTo(110, 192 + Math.sin(time * 2) * 2); g.stroke();
        g.fillStyle = C.violet; g.fillRect(74, 140, 22, 36);
        g.fillStyle = C.cream; g.beginPath(); g.arc(85, 128, 10, 0, 6.2832); g.fill();
        g.fillStyle = C.coral; g.beginPath(); g.moveTo(70, 123); g.lineTo(102, 123); g.lineTo(92, 112); g.lineTo(78, 112); g.fill();
        g.strokeStyle = C.cream; g.lineWidth = 5; g.beginPath(); g.moveTo(90, 148); g.lineTo(100, 156); g.stroke();
        g.strokeStyle = C.amber; g.lineWidth = 3; g.beginPath(); g.moveTo(94, 162); g.quadraticCurveTo(118, 112 - bend, tipX, tipY); g.stroke();
        // line
        g.strokeStyle = C.cream; g.lineWidth = 1.2; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(lx[0], ly[0]);
        for (let i = 1; i < N; i++) g.lineTo(lx[i], ly[i]);
        g.stroke(); g.globalAlpha = 1;
        if (hooked && (state === 'reel' || state === 'show')) drawFish(ex, ey + 12 * fsz[0], 1, fsz[0] * 1.25, COL[fcol[0]], -Math.PI / 2 + Math.sin(time * 18) * 0.3, Math.sin(time * 22) * 4);
        else if (state !== 'float' && state !== 'bite') drawBobber(ex, ey);
        // droplets
        g.fillStyle = C.cyan;
        for (let i = 0; i < MD; i++) {
          if (pl[i] <= 0) continue;
          pl[i] -= d; pvy[i] += GR * d; px[i] += pvx[i] * d; py[i] += pvy[i] * d;
          g.globalAlpha = Math.max(0, Math.min(1, pl[i] * 2.5)); g.beginPath(); g.arc(px[i], py[i], 2, 0, 6.2832); g.fill();
        }
        g.globalAlpha = 1;
        g.textBaseline = 'alphabetic';
        if (state === 'bite') {
          g.fillStyle = C.coral; g.font = 'bold ' + (30 + Math.sin(time * 20) * 4) + 'px system-ui, sans-serif'; g.textAlign = 'center';
          g.fillText('!', bx, WY - 26);
        }
        if (msgT > 0) {
          g.globalAlpha = Math.min(1, msgT * 2); g.fillStyle = C.amber; g.font = '20px system-ui, sans-serif'; g.textAlign = 'left';
          g.fillText(msg, 150, 70 - (1.6 - msgT) * 8); g.globalAlpha = 1;
        }
        if (down && Math.hypot(cx - sx, cy - sy) >= 14) {
          g.strokeStyle = C.cream; g.globalAlpha = 0.45; g.lineWidth = 2; g.setLineDash([6, 6]);
          g.beginPath(); g.moveTo(sx, sy); g.lineTo(cx, cy); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        }
        g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif';
        g.globalAlpha = 0.8; g.textAlign = 'right'; g.fillText('caught: ' + caught, W - 14, 28);
        g.globalAlpha = state === 'bite' ? 0.9 : 0.5; g.textAlign = 'left';
        g.fillText(state === 'bite' ? 'tap now' : 'flick to cast, tap when the bobber dives', 14, H - 14);
        g.globalAlpha = 1;
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4fish-jig-lure', title: 'Jig a lure under the ice', aka: 'Ice fishing lure, jigging, curious fish crowd, tempt and scare steering, lure on a line', tool: 'Canvas 2D + Verlet line + steering', runs: 'CPU',
    notice: 'A lure hangs on a line below a hole in the ice and fish drift in to look at it. Each fish steers toward a lure that moves slowly, and all of them bolt when the lure moves faster than their nerve allows. Move the pointer to swim the lure around slowly and gather a crowd, then jerk it or click to scatter them.',
    use: 'creature behavior demos, attract and repel steering, idle game scenes',
    params: [
      { key: 'fish', label: 'Fish', min: 5, max: 40, step: 1, value: 22 },
      { key: 'reach', label: 'Curiosity reach', min: 60, max: 300, step: 10, value: 170 },
      { key: 'jerk', label: 'Lure speed that scares', min: 150, max: 900, step: 10, value: 420 },
    ],
    prompt: 'Under the ice of a dark pond, a glowing amber lure hangs on a thin line from a hole in the ice. {fish} small colorful fish within {reach} pixels drift in and crowd around the lure while it moves slowly, then scatter in a burst when it moves faster than {jerk} pixels per second. Flat vector style in cream, cyan, coral and amber on a near-black background.',
    controls: [{ label: 'Jerk the lure', fn: L => { if (L.jerk) L.jerk(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(77);
      const N = 12, E = N - 1, MF = 40, IY = 24;
      const lx = new Float32Array(N), ly = new Float32Array(N), lox = new Float32Array(N), loy = new Float32Array(N);
      const fx = new Float32Array(MF), fy = new Float32Array(MF), fvx = new Float32Array(MF), fvy = new Float32Array(MF), fdir = new Float32Array(MF), fsp = new Float32Array(MF), fsz = new Float32Array(MF), fcol = new Uint8Array(MF);
      const COL = [C.coral, C.cyan, C.violet, C.green, C.cream];
      let mx = 320, my = 190, lastIn = -99, time = 0, sps = 0, cool = 0, autoJ = 4, flash = 0, force = false, lastD = 1 / 60;
      for (let i = 0; i < MF; i++) { fx[i] = 20 + rnd() * 600; fy[i] = 60 + rnd() * 250; fdir[i] = rnd() < 0.5 ? -1 : 1; fsz[i] = 0.6 + rnd() * 0.6; fcol[i] = Math.floor(rnd() * 5); }
      for (let i = 0; i < N; i++) { lx[i] = lox[i] = mx; ly[i] = loy[i] = IY + (my - IY) * i / E; }
      const jerk = () => { loy[E] = ly[E] + 480 * lastD; lox[E] = lx[E] + (rnd() - 0.5) * 300 * lastD; force = true; };
      L.jerk = jerk;
      const move = e => { const [x, y] = at(stage, e); mx = Math.max(20, Math.min(620, x)); my = Math.max(60, Math.min(312, y)); lastIn = time; };
      stage.addEventListener('pointermove', move);
      stage.addEventListener('pointerdown', e => { move(e); jerk(); });
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; cool -= d; flash -= d; lastD = d || 1 / 60;
        if (time - lastIn > 3) {
          const k = Math.min(1, 1.5 * d);
          mx += (320 + Math.sin(time * 0.4) * 210 - mx) * k; my += (190 + Math.sin(time * 0.9) * 80 - my) * k;
          autoJ -= d; if (autoJ <= 0) { autoJ = 5 + rnd() * 3; jerk(); }
        }
        // line: Verlet points, pinned at the hole, lure at the free end
        const damp = Math.pow(0.92, d * 60);
        for (let i = 1; i < N; i++) {
          const vx = (lx[i] - lox[i]) * damp, vy = (ly[i] - loy[i]) * damp;
          lox[i] = lx[i]; loy[i] = ly[i]; lx[i] += vx; ly[i] += vy + (i === E ? 700 : 300) * d * d;
        }
        const rest = Math.max(2, my - IY) / E;
        for (let it = 0; it < 8; it++) {
          lx[0] = mx; ly[0] = IY;
          for (let i = 0; i < E; i++) {
            const qx = lx[i + 1] - lx[i], qy = ly[i + 1] - ly[i], q = Math.hypot(qx, qy) || 1e-6;
            if (q <= rest) continue;
            const k = (q - rest) / q, a = i === 0 ? 0 : 0.5, b = 1 - a;
            lx[i] += qx * k * a; ly[i] += qy * k * a; lx[i + 1] -= qx * k * b; ly[i + 1] -= qy * k * b;
          }
        }
        for (let i = 1; i < N; i++) { const top = i === E ? IY + 14 : IY + 3; if (ly[i] < top) ly[i] = top; }
        const ux = lx[E], uy = ly[E];
        sps += (Math.hypot(ux - lox[E], uy - loy[E]) / Math.max(d, 0.004) - sps) * Math.min(1, 12 * d);
        const scare = force || (sps > L.p.jerk && cool <= 0);
        if (scare) { cool = 0.5; flash = 0.35; force = false; }
        // fish
        const n = Math.max(1, Math.min(MF, L.p.fish | 0)), reach = L.p.reach;
        let near = 0;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.cyan; g.globalAlpha = 0.07; g.beginPath(); g.moveTo(mx - 14, IY); g.lineTo(mx + 14, IY); g.lineTo(mx + 90, H); g.lineTo(mx - 90, H); g.fill();
        g.fillStyle = C.cream; g.globalAlpha = 0.22; g.fillRect(0, 0, mx - 16, IY); g.fillRect(mx + 16, 0, W - mx - 16, IY);
        g.fillStyle = C.cyan; g.globalAlpha = 0.6; g.fillRect(0, IY - 2, mx - 16, 2); g.fillRect(mx + 16, IY - 2, W - mx - 16, 2);
        for (let i = 0; i < n; i++) {
          const dx = ux - fx[i], dy = uy - fy[i], q = Math.hypot(dx, dy) || 1;
          const a = EX.noise(i * 7.3, time * 0.25) * 12.566;
          let ax = Math.cos(a) * 40, ay = Math.sin(a) * 18;
          fsp[i] -= d;
          if (scare && q < 200) { const imp = 150 + 330 * (1 - q / 200); fvx[i] -= dx / q * imp; fvy[i] -= dy / q * imp * 0.7; fsp[i] = 1.2 + rnd(); }
          const calm = fsp[i] <= 0;
          if (calm && q < reach) { const pull = q > 30 + (i % 5) * 7 ? 130 : -160; ax += dx / q * pull; ay += dy / q * pull; if (q < 75) near++; }
          for (let j = 0; j < n; j++) {
            if (j === i) continue;
            const sx = fx[i] - fx[j], sy = fy[i] - fy[j];
            if (Math.abs(sx) < 26 && Math.abs(sy) < 12) { ax += sx >= 0 ? 60 : -60; ay += sy >= 0 ? 90 : -90; }
          }
          if (fx[i] < 24) ax += 160; else if (fx[i] > 616) ax -= 160;
          if (fy[i] < 56) ay += 160; else if (fy[i] > 308) ay -= 160;
          const fd = 1 - Math.min(1, 1.8 * d);
          fvx[i] = (fvx[i] + ax * d) * fd; fvy[i] = (fvy[i] + ay * d) * fd; fx[i] += fvx[i] * d; fy[i] += fvy[i] * d;
          fx[i] = Math.max(-10, Math.min(650, fx[i])); fy[i] = Math.max(40, Math.min(322, fy[i]));
          if (calm && q < 75) fdir[i] = dx > 0 ? 1 : -1; else if (Math.abs(fvx[i]) > 6) fdir[i] = fvx[i] > 0 ? 1 : -1;
          const s = fsz[i], wag = Math.sin(time * (7 + Math.min(14, Math.hypot(fvx[i], fvy[i]) * 0.08)) + i) * 3;
          g.save(); g.translate(fx[i], fy[i]); g.scale(fdir[i] * s, s); g.globalAlpha = 0.9;
          g.fillStyle = COL[fcol[i]]; g.beginPath(); g.ellipse(0, 0, 14, 6, 0, 0, 6.2832); g.fill();
          g.beginPath(); g.moveTo(-11, 0); g.lineTo(-22, -7 + wag); g.lineTo(-22, 7 + wag); g.fill();
          g.fillStyle = C.bg; g.beginPath(); g.arc(7, -1.5, 1.6, 0, 6.2832); g.fill();
          g.restore();
        }
        // line and lure
        g.globalAlpha = 0.9; g.strokeStyle = C.cream; g.lineWidth = 1.2; g.beginPath(); g.moveTo(lx[0], 0); g.lineTo(lx[0], ly[0]);
        for (let i = 1; i < N; i++) g.lineTo(lx[i], ly[i]);
        g.stroke();
        g.fillStyle = C.amber; g.globalAlpha = 0.18; g.beginPath(); g.arc(ux, uy, 15 + Math.sin(time * 5) * 3, 0, 6.2832); g.fill();
        g.globalAlpha = 1; g.beginPath(); g.moveTo(ux, uy - 9); g.lineTo(ux + 5, uy); g.lineTo(ux, uy + 9); g.lineTo(ux - 5, uy); g.fill();
        g.fillStyle = C.coral; g.beginPath(); g.arc(ux, uy - 11, 2.6, 0, 6.2832); g.fill();
        if (flash > 0) {
          const u = 1 - flash / 0.35;
          g.strokeStyle = C.cream; g.lineWidth = 2; g.globalAlpha = (1 - u) * 0.6; g.beginPath(); g.arc(ux, uy, 10 + u * 120, 0, 6.2832); g.stroke();
        }
        g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textBaseline = 'alphabetic';
        g.globalAlpha = 0.8; g.textAlign = 'right'; g.fillText('watching: ' + near, W - 14, 50);
        g.globalAlpha = 0.5; g.textAlign = 'left'; g.fillText('move the lure slowly to tempt the fish, jerk or click to scatter', 14, H - 14);
        g.globalAlpha = 1;
      };
    },
  });
})();
