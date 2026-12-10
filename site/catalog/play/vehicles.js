/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground vehicle toys: a buggy with spring suspension on a road you draw, and a rocket you land by holding the pointer for thrust (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  EX.add({
    cat: 'play', id: 'w4car-hill-buggy', title: 'Buggy on a road you draw', aka: 'spring suspension car, hill climb toy, draw the terrain, quarter car model, bouncy buggy', tool: 'Canvas 2D + spring damper physics', runs: 'CPU',
    notice: 'A little buggy drives over rolling hills and its body bobs on two springs. Each wheel follows the ground and pushes the body through a spring and a damper, so bumps make it rock and steep crests throw it into the air. Drag across the stage to draw a new road: ramps, pits and walls all work.',
    use: 'game feel prototypes, physics explainers, playful hero sections',
    params: [
      { key: 'speed', label: 'Speed', min: 60, max: 360, step: 10, value: 170 },
      { key: 'stiff', label: 'Spring stiffness', min: 80, max: 500, step: 10, value: 160 },
      { key: 'damp', label: 'Damping', min: 1, max: 30, step: 1, value: 5 },
      { key: 'wheel', label: 'Wheel size', min: 8, max: 20, step: 1, value: 12 },
    ],
    prompt: 'A small coral buggy with a cyan cabin driving at speed {speed} over hand-drawn rolling hills, soft spring suspension with stiffness {stiff} and damping {damp}, wheels of radius {wheel} hugging the ground, the body rocking and jumping off crests, dust behind the rear wheel, flat vector style on a near-black background.',
    controls: [{ label: 'New hills', fn: L => { if (L.hills) L.hills(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const N = 161, hg = new Float32Array(N), BASE = 58, REST = 24, GR = 900, MD = 70;
      const dx = new Float32Array(MD), dy = new Float32Array(MD), dvx = new Float32Array(MD), dvy = new Float32Array(MD), dl = new Float32Array(MD);
      const wy = [0, 0], wv = [0, 0], by = [0, 0], bv = [0, 0], on = [false, false];
      const rnd = EX.rng(5);
      let seed = 3, x = 60, vx = 0, spin = 0, air = 0, airShow = 0, airT = 0, down = false, lx = 0, ly = 0, di = 0, dustAcc = 0;
      const hills = () => {
        const r = EX.rng(seed++), a = r() * 6, b = r() * 6, c = r() * 6;
        for (let i = 0; i < N; i++) { const u = i / (N - 1) * 6.283; hg[i] = 250 + Math.sin(u * 1.5 + a) * 36 + Math.sin(u * 3 + b) * 18 + Math.sin(u * 7 + c) * 6; }
      };
      L.hills = hills;
      hills();
      const gy = px => { const f = clamp(px / 4, 0, N - 1.001), i = f | 0; return hg[i] + (hg[i + 1] - hg[i]) * (f - i); };
      const place = () => { for (let k = 0; k < 2; k++) { wy[k] = gy(x + (k ? BASE : -BASE) / 2) - L.p.wheel; by[k] = wy[k] - REST + 6; wv[k] = 0; bv[k] = 0; } };
      place();
      const paint = (x0, y0, x1, y1) => {
        const i0 = Math.round(Math.min(x0, x1) / 4), i1 = Math.round(Math.max(x0, x1) / 4);
        for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) {
          const u = x1 === x0 ? 1 : (i * 4 - x0) / (x1 - x0);
          hg[i] = clamp(y0 + (y1 - y0) * clamp(u, 0, 1), 80, 340);
        }
      };
      stage.addEventListener('pointerdown', e => { const [px, py] = at(stage, e); down = true; lx = px; ly = py; paint(px, py, px, py); stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { if (!down) return; const [px, py] = at(stage, e); paint(lx, ly, px, py); lx = px; ly = py; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05), R = L.p.wheel, K = L.p.stiff, CD = L.p.damp, SUB = 4, h = d / SUB;
        for (let s = 0; s < SUB; s++) {
          const slope = (gy(x + 10) - gy(x - 10)) / 20;
          vx += (L.p.speed * (1 + clamp(slope * 0.5, -0.55, 0.5)) - vx) * 3 * h;
          x += vx * h;
          if (x > W + 60) { x = -60; place(); }
          for (let k = 0; k < 2; k++) {
            const wx = x + (k ? BASE : -BASE) / 2;
            const f = K * (wy[k] - by[k] - REST) + CD * (wv[k] - bv[k]);
            bv[k] += (GR + f) * h; wv[k] += (GR - f * 2) * h;
            by[k] += bv[k] * h; wy[k] += wv[k] * h;
            const fl = gy(wx) - R;
            on[k] = wy[k] >= fl - 0.5;
            // A wall (a step taller than the wheel can roll over) is climbed at a fixed rate while the buggy almost stops.
            if (wy[k] - fl > 10) { wv[k] = -300; vx -= vx * Math.min(1, 20 * h); }
            else if (wy[k] > fl) { wy[k] = fl; wv[k] = Math.min(wv[k], clamp(clamp((gy(wx + 3) - gy(wx - 3)) / 6, -3, 3) * vx, -480, 620)); }
            if (wy[k] - by[k] < 8) { by[k] = wy[k] - 8; if (bv[k] > wv[k]) bv[k] = wv[k]; }
            if (wy[k] - by[k] > REST * 1.7) { wy[k] = by[k] + REST * 1.7; if (wv[k] > bv[k]) wv[k] = bv[k]; }
          }
          // Rigid chassis: the lower end of the body is carried by the higher end past a 48 degree tilt.
          const low = by[1] > by[0] ? 1 : 0, hi = 1 - low;
          if (by[low] - by[hi] > 64) { by[low] = by[hi] + 64; if (bv[low] > bv[hi]) bv[low] = bv[hi]; }
        }
        spin += vx * d / R;
        if (!on[0] && !on[1]) air += d; else { if (air > 0.18) { airShow = air; airT = 1.6; } air = 0; }
        airT -= d;
        dustAcc += on[0] ? d * vx * 0.12 : 0;
        while (dustAcc > 1) {
          dustAcc -= 1;
          dx[di] = x - BASE / 2 - 4; dy[di] = wy[0] + R - 2; dvx[di] = -vx * (0.15 + rnd() * 0.25); dvy[di] = -20 - rnd() * 50; dl[di] = 1; di = (di + 1) % MD;
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.5; g.fillStyle = C.amber; g.beginPath(); g.arc(520, 70, 26, 0, 6.2832); g.fill(); g.globalAlpha = 1;
        g.beginPath(); g.moveTo(0, H);
        for (let i = 0; i < N; i++) g.lineTo(i * 4, hg[i]);
        g.lineTo(W, H); g.closePath(); g.fillStyle = C.navy; g.fill();
        g.beginPath();
        for (let i = 0; i < N; i++) g.lineTo(i * 4, hg[i]);
        g.strokeStyle = C.cream; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke();
        g.fillStyle = C.cream;
        for (let i = 0; i < MD; i++) {
          if (dl[i] <= 0) continue;
          dl[i] -= d * 1.6; dx[i] += dvx[i] * d; dy[i] += dvy[i] * d; dvy[i] += 60 * d;
          g.globalAlpha = Math.max(0, dl[i]) * 0.45; g.beginPath(); g.arc(dx[i], dy[i], 2 + (1 - dl[i]) * 5, 0, 6.2832); g.fill();
        }
        g.globalAlpha = 1;
        const cx = x, cy = (by[0] + by[1]) / 2, ang = Math.atan2(by[1] - by[0], BASE);
        for (let k = 0; k < 2; k++) {
          const wx = x + (k ? BASE : -BASE) / 2, top = by[k] + 2, len = wy[k] - top;
          g.strokeStyle = C.amber; g.lineWidth = 2; g.beginPath(); g.moveTo(wx, top);
          for (let j = 1; j < 6; j++) g.lineTo(wx + (j % 2 ? 5 : -5), top + len * j / 6);
          g.lineTo(wx, wy[k]); g.stroke();
          g.fillStyle = C.bg; g.strokeStyle = C.cream; g.lineWidth = 4; g.beginPath(); g.arc(wx, wy[k], R - 2, 0, 6.2832); g.fill(); g.stroke();
          g.lineWidth = 2; g.beginPath();
          for (let j = 0; j < 3; j++) { const a = spin + j * 2.094; g.moveTo(wx, wy[k]); g.lineTo(wx + Math.cos(a) * (R - 3), wy[k] + Math.sin(a) * (R - 3)); }
          g.stroke();
          g.fillStyle = C.coral; g.beginPath(); g.arc(wx, wy[k], 3, 0, 6.2832); g.fill();
        }
        g.save(); g.translate(cx, cy); g.rotate(ang);
        g.fillStyle = C.cyan; g.beginPath(); g.roundRect(-16, -30, 30, 18, 7); g.fill();
        g.fillStyle = C.coral; g.beginPath(); g.roundRect(-42, -16, 84, 18, 7); g.fill();
        g.fillStyle = C.amber; g.beginPath(); g.arc(38, -8, 3.5, 0, 6.2832); g.fill();
        g.fillStyle = C.bg; g.beginPath(); g.arc(-2, -22, 4.5, 0, 6.2832); g.fill();
        g.restore();
        if (airT > 0) { g.globalAlpha = Math.min(1, airT); g.fillStyle = C.green; g.font = '600 20px system-ui, sans-serif'; g.textAlign = 'left'; g.fillText('air time ' + airShow.toFixed(2) + ' s', 14, 30); g.globalAlpha = 1; }
        hint(g, 'drag to draw the road');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4car-rocket-lander', title: 'Rocket you land by hand', aka: 'lunar lander toy, hold to thrust, rocket landing game, suicide burn, retro thruster flame and dust', tool: 'Canvas 2D + particles', runs: 'CPU',
    notice: 'A rocket falls toward a green pad, fires its engine at the last moment and settles in a cloud of dust. Gravity pulls it down, the engine pushes along its nose, and an autopilot flies it until you take over. Press and hold to fire the engine; the rocket leans toward your pointer, so aim for the pad and touch down slowly.',
    use: 'game feel prototypes, loading screens, playful hero sections',
    params: [
      { key: 'gravity', label: 'Gravity', min: 60, max: 240, step: 10, value: 130 },
      { key: 'thrust', label: 'Engine thrust', min: 300, max: 700, step: 10, value: 380 },
      { key: 'wind', label: 'Wind', min: 0, max: 1, step: 0.05, value: 0.2 },
    ],
    prompt: 'A small cream rocket with coral fins descending onto a green landing pad at night, gravity {gravity}, engine thrust {thrust}, side wind {wind}, an amber and coral flame under the nozzle and dust blowing sideways along the ground as it touches down, flat vector style on a near-black background.',
    controls: [{ label: 'Relaunch', fn: L => { if (L.launch) L.launch(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const GY = 318, MP = 360, FOOT = 22;
      const px = new Float32Array(MP), py = new Float32Array(MP), pvx = new Float32Array(MP), pvy = new Float32Array(MP), pl = new Float32Array(MP), pk = new Uint8Array(MP);
      const rnd = EX.rng(11), sx = new Float32Array(46), sy = new Float32Array(46);
      for (let i = 0; i < 46; i++) { sx[i] = rnd() * W; sy[i] = rnd() * 280; }
      let pi = 0, x = 320, y = 30, vx = 0, vy = 0, ang = 0, state = 0, stT = 0, padX = 320, hold = false, mx = 320, auto = true, idle = 0, wins = 0, burn = false, time = 0, msg = '', lastV = 0;
      const emit = (ex, ey, evx, evy, life, kind) => { px[pi] = ex; py[pi] = ey; pvx[pi] = evx; pvy[pi] = evy; pl[pi] = life; pk[pi] = kind; pi = (pi + 1) % MP; };
      const launch = () => { x = 90 + rnd() * 460; y = 24; vx = (rnd() - 0.5) * 90; vy = 20; ang = 0; state = 0; stT = 0; burn = false; padX = 120 + rnd() * 400; };
      L.launch = launch;
      launch();
      stage.addEventListener('pointerdown', e => { mx = at(stage, e)[0]; hold = true; auto = false; idle = 0; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { mx = at(stage, e)[0]; });
      const up = () => { hold = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05), G = L.p.gravity, T = L.p.thrust;
        time += d;
        if (!hold) { idle += d; if (idle > 7 && state !== 0) auto = true; }
        const wind = L.p.wind * 70 * (EX.noise(time * 0.3, 5.2) * 2 - 1);
        if (state === 0) {
          const alt = GY - FOOT - y;
          let tAng;
          if (auto) {
            tAng = clamp(((padX - x) * 0.9 - vx * 1.5) / 170, -0.45, 0.45) * clamp(alt / 50, 0, 1);
            const a = Math.max(20, T * Math.cos(ang) - G);
            const need = vy > 8 && vy * vy / (2 * a) > alt - 5;
            burn = need || (burn && vy > 16) || (Math.abs(tAng) > 0.14 && vy > 35 && alt > 80);
          } else { burn = hold; tAng = clamp((mx - x) / 170, -0.6, 0.6); }
          ang += (tAng - ang) * Math.min(1, 6 * d);
          const s = Math.sin(ang), c = Math.cos(ang);
          vx += ((burn ? s * T : 0) + wind) * d; vy += ((burn ? -c * T : 0) + G) * d;
          x += vx * d; y += vy * d;
          if (x < -20) x = W + 20; else if (x > W + 20) x = -20;
          if (y < -50) { y = -50; if (vy < 0) vy = 0; }
          if (burn) {
            for (let i = 0; i < 3; i++) emit(x - s * 16, y + c * 16, vx - s * 240 + (rnd() - 0.5) * 70, vy + c * 240 + (rnd() - 0.5) * 70, 0.3 + rnd() * 0.25, 0);
            if (alt < 110) for (let i = 0; i < 2; i++) { const dir = rnd() < 0.5 ? -1 : 1; emit(x + dir * rnd() * 14, GY - 2, dir * (70 + rnd() * 190) * (1.2 - alt / 110), -8 - rnd() * 40, 0.6 + rnd() * 0.6, 1); }
          }
          if (y + FOOT >= GY) {
            y = GY - FOOT; lastV = Math.hypot(vx, vy);
            if (vy < 75 && Math.abs(vx) < 50 && Math.abs(ang) < 0.4) {
              const onPad = Math.abs(x - padX) < 48;
              state = 1; wins = onPad ? wins + 1 : 0; msg = onPad ? 'soft landing on the pad' : 'soft landing, off the pad';
              for (let i = 0; i < 16; i++) { const dir = i % 2 ? 1 : -1; emit(x, GY - 2, dir * (40 + rnd() * 120), -rnd() * 30, 0.5 + rnd() * 0.5, 1); }
            } else {
              state = 2; wins = 0; msg = 'too fast: ' + Math.round(lastV);
              for (let i = 0; i < 80; i++) { const a = rnd() * 6.283, sp = 60 + rnd() * 260; emit(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 120, 0.7 + rnd() * 0.9, 2 + (i % 2)); }
            }
            vx = 0; vy = 0; burn = false;
          }
        } else {
          stT += d; ang += (0 - ang) * Math.min(1, 8 * d);
          if (stT > 1.9) launch();
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.cream;
        for (let i = 0; i < 46; i++) { g.globalAlpha = 0.25 + 0.3 * Math.sin(time * 1.5 + i * 2.1) ** 2; g.fillRect(sx[i], sy[i], 2, 2); }
        g.globalAlpha = 1;
        g.fillStyle = C.navy; g.fillRect(0, GY, W, H - GY);
        g.globalAlpha = 0.4; g.fillStyle = C.cream; g.fillRect(0, GY, W, 2); g.globalAlpha = 1;
        g.fillStyle = C.green; g.fillRect(padX - 48, GY - 2, 96, 6);
        g.fillStyle = Math.sin(time * 6) > 0 ? C.amber : C.navy; g.fillRect(padX - 52, GY - 8, 5, 6); g.fillRect(padX + 47, GY - 8, 5, 6);
        for (let i = 0; i < MP; i++) {
          if (pl[i] <= 0) continue;
          const k = pk[i];
          pl[i] -= d; px[i] += pvx[i] * d; py[i] += pvy[i] * d;
          if (k === 1) { pvx[i] *= 1 - 2.2 * d; pvy[i] -= 20 * d; } else if (k >= 2) pvy[i] += G * 2 * d;
          if (py[i] > GY - 1) { py[i] = GY - 1; pvy[i] *= -0.35; if (k === 0) pvx[i] += (rnd() - 0.5) * 500; }
          const a = Math.min(1, Math.max(0, pl[i]) * 2.5);
          if (k === 0) { g.globalAlpha = a; g.fillStyle = pl[i] > 0.25 ? C.amber : C.coral; g.beginPath(); g.arc(px[i], py[i], 1.5 + pl[i] * 9, 0, 6.2832); g.fill(); }
          else if (k === 1) { g.globalAlpha = a * 0.35; g.fillStyle = C.cream; g.beginPath(); g.arc(px[i], py[i], 3 + (1.2 - pl[i]) * 5, 0, 6.2832); g.fill(); }
          else { g.globalAlpha = a; g.fillStyle = k === 2 ? C.coral : C.amber; g.fillRect(px[i] - 2, py[i] - 2, 4, 4); }
        }
        g.globalAlpha = 1;
        if (state !== 2) {
          g.save(); g.translate(x, y); g.rotate(ang);
          g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, 8); g.lineTo(-13, FOOT); g.moveTo(6, 8); g.lineTo(13, FOOT); g.moveTo(-16, FOOT); g.lineTo(-10, FOOT); g.moveTo(10, FOOT); g.lineTo(16, FOOT); g.stroke();
          g.fillStyle = C.coral; g.beginPath(); g.moveTo(-8, 0); g.lineTo(-17, 16); g.lineTo(-8, 11); g.closePath(); g.moveTo(8, 0); g.lineTo(17, 16); g.lineTo(8, 11); g.closePath(); g.fill();
          g.fillStyle = C.amber; g.fillRect(-4, 10, 8, 5);
          g.fillStyle = C.cream; g.beginPath(); g.moveTo(0, -26); g.quadraticCurveTo(11, -10, 8, 11); g.lineTo(-8, 11); g.quadraticCurveTo(-11, -10, 0, -26); g.fill();
          g.fillStyle = C.cyan; g.beginPath(); g.arc(0, -7, 4, 0, 6.2832); g.fill();
          g.restore();
        }
        const sp = state === 0 ? Math.hypot(vx, vy) : lastV;
        g.font = '600 18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillStyle = sp < 75 ? C.green : C.coral; g.fillText('speed ' + Math.round(sp), 14, 28);
        g.fillStyle = C.cream; g.globalAlpha = 0.7; g.fillText('pad streak ' + wins, 14, 50); g.globalAlpha = 1;
        if (auto) { g.textAlign = 'right'; g.fillStyle = C.violet; g.fillText('autopilot', W - 14, 28); }
        if (state !== 0) { g.textAlign = 'center'; g.font = '600 24px system-ui, sans-serif'; g.fillStyle = state === 1 ? C.green : C.coral; g.fillText(msg, W / 2, 120); }
        hint(g, 'hold to fire the engine, it leans toward the pointer');
      };
    },
  });
})();
