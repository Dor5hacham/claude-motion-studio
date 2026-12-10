/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground train toys: draw a rail loop for a little steam train, and shape a roller coaster whose car runs on energy (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4train-draw-loop', title: 'Draw a rail loop for a toy train', aka: 'draw your own track, path following train, toy railway, cars on a curve, steam train doodle', tool: 'Canvas 2D + arc length sampling', runs: 'CPU',
    notice: 'A little steam engine pulls its cars around a rail loop, puffing smoke and leaning out in the bends. The track is resampled to even steps, so each car sits a fixed arc length behind the one in front and the train keeps its spacing on any curve. Draw a new loop with the pointer (an open stroke becomes a long oval around it) and the train moves onto it; tap without drawing to blow the whistle and boost the speed.',
    use: 'onboarding doodles, kids apps, path following demos, playful loaders',
    params: [
      { key: 'speed', label: 'Speed', min: 20, max: 260, step: 5, value: 110, unit: 'px/s' },
      { key: 'cars', label: 'Cars', min: 1, max: 12, step: 1, value: 5 },
      { key: 'lean', label: 'Lean in bends', min: 0, max: 2, step: 0.05, value: 1 },
    ],
    prompt: 'A toy steam train with {cars} cars running at {speed} px/s around a hand drawn rail loop with sleepers, cars keeping equal spacing along the curve and leaning out by {lean} in the bends, smoke puffs from the engine, flat vector style in cream, coral, amber and cyan on a near-black background.',
    controls: [{ label: 'Reset loop', fn: L => { if (L.reset) L.reset(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAXP = 1200, STEP = 4;
      const tx = new Float32Array(MAXP), ty = new Float32Array(MAXP);
      let n = 0, len = 0, s = 0, boost = 0, time = 0, down = false, drawn = 0;
      const ix = new Float32Array(MAXP), iy = new Float32Array(MAXP);
      let ni = 0;
      const ox = new Float32Array(MAXP), oy = new Float32Array(MAXP);
      const PS = 60;
      const sx = new Float32Array(PS), sy = new Float32Array(PS), sa = new Float32Array(PS), sr = new Float32Array(PS);
      let sp = 0, puff = 0;
      /** Resamples raw points (closed) into the track at even spacing. */
      const setTrack = (ax, ay, m) => {
        let total = 0;
        for (let i = 0; i < m; i++) { const j = (i + 1) % m; total += Math.hypot(ax[j] - ax[i], ay[j] - ay[i]); }
        const cnt = Math.min(MAXP, Math.max(8, Math.floor(total / STEP)));
        const step = total / cnt;
        let seg = 0, acc = 0, segLen = Math.hypot(ax[1 % m] - ax[0], ay[1 % m] - ay[0]);
        for (let k = 0; k < cnt; k++) {
          const want = k * step;
          while (acc + segLen < want && seg < m - 1) { acc += segLen; seg++; const j = (seg + 1) % m; segLen = Math.hypot(ax[j] - ax[seg], ay[j] - ay[seg]); }
          const j = (seg + 1) % m, u = segLen > 0 ? (want - acc) / segLen : 0;
          tx[k] = ax[seg] + (ax[j] - ax[seg]) * u; ty[k] = ay[seg] + (ay[j] - ay[seg]) * u;
        }
        n = cnt; len = cnt * step; s = 0;
        // light smoothing so a shaky hand still gives a clean rail
        for (let pass = 0; pass < 3; pass++) for (let k = 0; k < n; k++) {
          const a = (k + n - 1) % n, b = (k + 1) % n;
          tx[k] = tx[k] * 0.5 + (tx[a] + tx[b]) * 0.25; ty[k] = ty[k] * 0.5 + (ty[a] + ty[b]) * 0.25;
        }
      };
      const reset = () => {
        const m = 240;
        for (let i = 0; i < m; i++) {
          const a = i / m * Math.PI * 2;
          ix[i] = 320 + Math.sin(a) * 250; iy[i] = 170 + Math.sin(a * 2) * 95 + Math.cos(a) * 20;
        }
        setTrack(ix, iy, m);
      };
      L.reset = reset;
      reset();
      const posAt = (d, out) => {
        let f = (((d % len) + len) % len) / len * n;
        const i = Math.floor(f) % n, j = (i + 1) % n; f -= Math.floor(f);
        out[0] = tx[i] + (tx[j] - tx[i]) * f; out[1] = ty[i] + (ty[j] - ty[i]) * f;
        out[2] = i;
      };
      const P = [0, 0, 0], Q = [0, 0, 0], R = [0, 0, 0];
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); down = true; ni = 0; drawn = 0;
        ix[ni] = x; iy[ni] = y; ni++;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        if (!down) return;
        const [x, y] = at(stage, e);
        const dx = x - ix[ni - 1], dy = y - iy[ni - 1], dd = Math.hypot(dx, dy);
        if (dd > 3 && ni < MAXP) { ix[ni] = x; iy[ni] = y; ni++; drawn += dd; }
      });
      const up = () => {
        if (!down) return;
        down = false;
        if (drawn > 160 && ni > 8) {
          // an open stroke becomes a long oval loop around it: out on one side, back on the other
          if (Math.hypot(ix[ni - 1] - ix[0], iy[ni - 1] - iy[0]) > 70 && ni * 2 <= MAXP) {
            const m = ni, R2 = 22;
            for (let i = 0; i < m; i++) {
              const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1);
              let nx = -(iy[b] - iy[a]), ny = ix[b] - ix[a]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
              ox[i] = ix[i] + nx * R2; oy[i] = iy[i] + ny * R2;
              ox[2 * m - 1 - i] = ix[i] - nx * R2; oy[2 * m - 1 - i] = iy[i] - ny * R2;
            }
            setTrack(ox, oy, 2 * m);
          } else setTrack(ix, iy, ni);
        } else boost = 1.2;
        ni = 0;
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; boost = Math.max(0, boost - d * 0.6);
        const v = L.p.speed * (1 + boost * 1.5);
        s += v * d;
        const gap = 30, cars = Math.min(L.p.cars | 0, Math.max(1, Math.floor(len / gap) - 1));
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // track: sleepers then two rails
        g.strokeStyle = C.navy; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath();
        for (let k = 0; k < n; k += 2) {
          const a = (k + n - 1) % n, b = (k + 1) % n;
          let nx = -(ty[b] - ty[a]), ny = tx[b] - tx[a]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
          g.moveTo(tx[k] + nx * 9, ty[k] + ny * 9); g.lineTo(tx[k] - nx * 9, ty[k] - ny * 9);
        }
        g.stroke();
        g.strokeStyle = C.cream; g.globalAlpha = 0.55; g.lineWidth = 1.6;
        for (const off of [-5, 5]) {
          g.beginPath();
          for (let k = 0; k <= n; k++) {
            const i = k % n, a = (i + n - 1) % n, b = (i + 1) % n;
            let nx = -(ty[b] - ty[a]), ny = tx[b] - tx[a]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
            if (k === 0) g.moveTo(tx[i] + nx * off, ty[i] + ny * off); else g.lineTo(tx[i] + nx * off, ty[i] + ny * off);
          }
          g.stroke();
        }
        g.globalAlpha = 1;
        // ink of the loop being drawn
        if (down && ni > 1) {
          g.strokeStyle = C.amber; g.lineWidth = 3; g.setLineDash([8, 6]);
          g.beginPath(); g.moveTo(ix[0], iy[0]);
          for (let i = 1; i < ni; i++) g.lineTo(ix[i], iy[i]);
          g.stroke(); g.setLineDash([]);
        }
        // smoke
        puff -= d * v / 18;
        if (puff <= 0) { puff = 1; posAt(s + 10, P); sx[sp] = P[0]; sy[sp] = P[1]; sa[sp] = 1; sr[sp] = 4; sp = (sp + 1) % PS; }
        for (let i = 0; i < PS; i++) {
          if (sa[i] <= 0) continue;
          sa[i] -= d * 0.7; sr[i] += d * 14; sy[i] -= d * 18; sx[i] += Math.sin(time * 2 + i) * d * 6;
          g.globalAlpha = Math.max(0, sa[i]) * 0.35; g.fillStyle = C.cream;
          g.beginPath(); g.arc(sx[i], sy[i], sr[i], 0, Math.PI * 2); g.fill();
        }
        g.globalAlpha = 1;
        // cars from last to engine
        const lean = L.p.lean;
        for (let c = cars; c >= 0; c--) {
          const ds = s - c * gap;
          posAt(ds + 8, P); posAt(ds - 8, Q); posAt(ds - 20, R);
          const ang = Math.atan2(P[1] - Q[1], P[0] - Q[0]);
          const ang2 = Math.atan2(Q[1] - R[1], Q[0] - R[0]);
          let turn = ang - ang2; if (turn > Math.PI) turn -= Math.PI * 2; if (turn < -Math.PI) turn += Math.PI * 2;
          const tilt = Math.max(-1, Math.min(1, -turn * v / 60 * lean));
          const cx = (P[0] + Q[0]) / 2, cy = (P[1] + Q[1]) / 2;
          g.save(); g.translate(cx, cy); g.rotate(ang);
          // shadow on the rail, body shifted outward by the lean
          g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(-12, -8, 24, 16);
          g.translate(0, tilt * 6);
          g.scale(1, 1 - Math.abs(tilt) * 0.18);
          if (c === 0) {
            g.fillStyle = C.coral; g.fillRect(-13, -8, 26, 16);
            g.fillStyle = C.navy; g.fillRect(-13, -8, 9, 16);
            g.fillStyle = C.amber; g.beginPath(); g.arc(9, 0, 4, 0, Math.PI * 2); g.fill();
            g.fillStyle = C.cream; g.fillRect(12, -6, 3, 12);
          } else {
            g.fillStyle = c % 2 ? C.cyan : C.amber; g.fillRect(-12, -7, 24, 14);
            g.fillStyle = C.bg; g.globalAlpha = 0.35; g.fillRect(-8, -4, 16, 8); g.globalAlpha = 1;
          }
          g.restore();
          if (c > 0) { posAt(ds + 13, P); posAt(ds + gap - 13, Q); g.strokeStyle = C.cream; g.lineWidth = 1.5; g.beginPath(); g.moveTo(P[0], P[1]); g.lineTo(Q[0], Q[1]); g.stroke(); }
        }
        if (boost > 0.2) {
          g.globalAlpha = Math.min(1, boost); g.fillStyle = C.amber; g.font = 'bold 22px system-ui, sans-serif'; g.textAlign = 'center';
          posAt(s, P); g.fillText('toot toot', P[0], P[1] - 26); g.globalAlpha = 1;
        }
        hint(g, 'draw a loop for a new track, tap to whistle');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4train-coaster-energy', title: 'Shape a roller coaster, ride on energy', aka: 'roller coaster builder, energy conservation, potential and kinetic energy, spline track, coaster physics', tool: 'Canvas 2D + Catmull-Rom spline', runs: 'CPU',
    notice: 'A coaster car with two riders climbs a chain lift, drops and races over hills you shape, then rolls back if a hill is too tall for the energy it has left. Along the track gravity pulls the car by the slope, and friction drains a little energy, so speed comes from height. Drag the round handles to reshape the hills and watch the speed bar and the track colors change.',
    use: 'physics lessons, energy explainers, interactive editors, game prototypes',
    params: [
      { key: 'grav', label: 'Gravity', min: 200, max: 1200, step: 10, value: 600 },
      { key: 'fric', label: 'Friction', min: 0, max: 0.3, step: 0.01, value: 0.05 },
      { key: 'lift', label: 'Lift speed', min: 20, max: 160, step: 5, value: 70, unit: 'px/s' },
    ],
    prompt: 'A side view roller coaster on a smooth spline track with draggable hill handles, a little car with two riders pulled up a chain lift at {lift} px/s, then running down with gravity {grav} and friction {fric}, rolling back when a hill is too tall, track colored by speed, flat vector style in cream, coral, cyan and amber on a near-black background.',
    controls: [{ label: 'Reset hills', fn: L => { if (L.reset) L.reset(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const K = 8;
      const cx = new Float32Array(K), cy = new Float32Array(K);
      const base = [[30, 300], [130, 60], [230, 250], [310, 140], [390, 270], [470, 110], [550, 230], [615, 190]];
      const reset = () => { for (let i = 0; i < K; i++) { cx[i] = base[i][0]; cy[i] = base[i][1]; } };
      reset();
      const SEG = 30, N = (K - 1) * SEG + 1;
      const px = new Float32Array(N), py = new Float32Array(N), cum = new Float32Array(N), spd = new Float32Array(N);
      let s = 0, v = 0, time = 0, grab = -1, hover = -1, wait = 0, cheer = 0, stall = 0, flips = 0, lastSign = 0, lastI = 0, msg = 'again!';
      /** Sends the car back to the lift with a short cheer. */
      const restart = (w, m) => { s = 0; v = 0; wait = w; stall = 0; flips = 0; lastSign = 0; lastI = 0; cheer = 1.2; msg = m; };
      const build = () => {
        let k = 0;
        for (let i = 0; i < K - 1; i++) {
          const i0 = Math.max(0, i - 1), i3 = Math.min(K - 1, i + 2);
          for (let j = 0; j < SEG; j++) {
            const u = j / SEG, u2 = u * u, u3 = u2 * u;
            const f = (a, b, c2, dd) => 0.5 * (2 * b + (-a + c2) * u + (2 * a - 5 * b + 4 * c2 - dd) * u2 + (-a + 3 * b - 3 * c2 + dd) * u3);
            px[k] = f(cx[i0], cx[i], cx[i + 1], cx[i3]); py[k] = f(cy[i0], cy[i], cy[i + 1], cy[i3]); k++;
          }
        }
        px[k] = cx[K - 1]; py[k] = cy[K - 1];
        cum[0] = 0;
        for (let i = 1; i < N; i++) cum[i] = cum[i - 1] + Math.hypot(px[i] - px[i - 1], py[i] - py[i - 1]);
      };
      const idx = d => {
        let lo = 0, hi = N - 1;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; }
        return lo;
      };
      const out = [0, 0, 0, 0];
      const sample = d => {
        const i = idx(d), j = Math.min(N - 1, i + 1), sl = cum[j] - cum[i] || 1, u = Math.max(0, Math.min(1, (d - cum[i]) / sl));
        out[0] = px[i] + (px[j] - px[i]) * u; out[1] = py[i] + (py[j] - py[i]) * u;
        out[2] = (px[j] - px[i]) / sl; out[3] = (py[j] - py[i]) / sl;
      };
      build();
      L.reset = () => { reset(); build(); };
      const liftEnd = () => cum[SEG];
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e);
        let best = 30 * 30; grab = -1;
        for (let i = 0; i < K; i++) { const d2 = (cx[i] - x) ** 2 + (cy[i] - y) ** 2; if (d2 < best) { best = d2; grab = i; } }
        if (grab >= 0) stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e);
        if (grab >= 0) {
          const lo = grab === 0 ? 10 : cx[grab - 1] + 25, hi = grab === K - 1 ? 630 : cx[grab + 1] - 25;
          cx[grab] = Math.max(lo, Math.min(hi, x)); cy[grab] = Math.max(40, Math.min(320, y));
          build();
        } else {
          hover = -1;
          for (let i = 0; i < K; i++) if ((cx[i] - x) ** 2 + (cy[i] - y) ** 2 < 900) hover = i;
        }
      });
      const up = () => { grab = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; cheer = Math.max(0, cheer - d);
        const total = cum[N - 1];
        // physics in substeps
        const sub = 4, h = d / sub;
        for (let k = 0; k < sub; k++) {
          if (wait > 0) { wait -= h; continue; }
          if (s < liftEnd() && v < L.p.lift) { v = L.p.lift; s += v * h; continue; }
          sample(s);
          v += (L.p.grav * out[3] - L.p.fric * L.p.grav * Math.sign(v) * 0.5) * h;
          s += v * h;
          const sg = Math.sign(v); if (sg && lastSign && sg !== lastSign) flips++; if (sg) lastSign = sg;
          if (s < 0) { s = 0; v = 0; }
          if (s >= total) restart(0.6, 'again!');
        }
        // a car stuck in a valley goes back to the lift
        if (wait <= 0 && s > liftEnd() && Math.abs(v) < 20) stall += d; else stall = 0;
        // a car that rolls back and forth (hill too tall for its energy) also goes back to the lift
        if (stall > 1.2 || flips >= 4) restart(0.4, 'too tall, back to the lift');
        const ii = idx(s); if (Math.abs(ii - lastI) > 60) lastI = ii;
        for (let i = Math.min(lastI, ii); i <= Math.max(lastI, ii); i++) spd[i] = Math.max(spd[i] * 0.5, Math.abs(v));
        lastI = ii;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // supports
        g.strokeStyle = C.navy; g.lineWidth = 2;
        g.beginPath();
        for (let i = 0; i < N; i += 6) { g.moveTo(px[i], py[i] + 4); g.lineTo(px[i], H); }
        g.stroke();
        // track colored by speed memory
        g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = C.cream; g.globalAlpha = 0.4;
        g.beginPath(); g.moveTo(px[0], py[0]); for (let i = 1; i < N; i++) g.lineTo(px[i], py[i]); g.stroke();
        g.lineCap = 'butt';
        const fade = Math.pow(0.985, d * 60);
        for (let i = 0; i < N - 1; i++) {
          spd[i] *= fade;
          const q = Math.min(1, spd[i] / 600);
          if (q < 0.05) continue;
          g.strokeStyle = q > 0.6 ? C.coral : q > 0.3 ? C.amber : C.cyan;
          g.globalAlpha = 0.6 + q * 0.4;
          g.beginPath(); g.moveTo(px[i], py[i]); g.lineTo(px[i + 1], py[i + 1]); g.stroke();
        }
        g.globalAlpha = 1;
        // chain lift dashes
        g.strokeStyle = C.bg; g.lineWidth = 2; g.setLineDash([3, 5]); g.lineDashOffset = -time * L.p.lift / 4;
        g.beginPath(); g.moveTo(px[0], py[0]); for (let i = 1; i <= SEG; i++) g.lineTo(px[i], py[i]); g.stroke();
        g.setLineDash([]); g.lineDashOffset = 0;
        // handles
        for (let i = 0; i < K; i++) {
          g.fillStyle = i === grab ? C.amber : i === hover ? C.cyan : C.violet;
          g.globalAlpha = 0.85; g.beginPath(); g.arc(cx[i], cy[i], i === grab ? 11 : 8, 0, Math.PI * 2); g.fill();
        }
        g.globalAlpha = 1;
        // car
        sample(s);
        const ang = Math.atan2(out[3], out[2]), nx = out[3], ny = -out[2];
        g.save(); g.translate(out[0] + nx * 9, out[1] + ny * 9); g.rotate(ang);
        g.fillStyle = C.coral; g.fillRect(-16, -6, 32, 12);
        g.fillStyle = C.cream;
        const hands = Math.min(1, Math.abs(v) / 300);
        for (const hx of [-7, 7]) {
          g.beginPath(); g.arc(hx, -11, 4, 0, Math.PI * 2); g.fill();
          g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.moveTo(hx, -9); g.lineTo(hx - 4 - hands * 2, -14 - hands * 8); g.moveTo(hx, -9); g.lineTo(hx + 4 + hands * 2, -14 - hands * 8); g.stroke();
        }
        g.fillStyle = C.navy; g.beginPath(); g.arc(-10, 7, 3.5, 0, Math.PI * 2); g.arc(10, 7, 3.5, 0, Math.PI * 2); g.fill();
        g.restore();
        // speed bar
        const q = Math.min(1, Math.abs(v) / 700);
        g.fillStyle = C.navy; g.fillRect(470, 14, 156, 12);
        g.fillStyle = q > 0.6 ? C.coral : q > 0.3 ? C.amber : C.cyan; g.fillRect(470, 14, 156 * q, 12);
        g.fillStyle = C.cream; g.globalAlpha = 0.7; g.font = '15px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle';
        g.fillText('speed ' + Math.round(Math.abs(v)), 462, 20);
        g.globalAlpha = 1; g.textBaseline = 'alphabetic';
        if (cheer > 0) { g.globalAlpha = Math.min(1, cheer); g.fillStyle = C.amber; g.font = 'bold 22px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(msg, 280, 44); g.globalAlpha = 1; }
        hint(g, 'drag the round handles to shape the hills');
      };
    },
  });
})();
