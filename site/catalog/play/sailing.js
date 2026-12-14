/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground sailing toys: a top-down fleet of sailboats that trim their sails and tack round three buoys while you drag the wind, and a paper boat race down a gutter stream (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, PI = Math.PI, TAU = PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const wrap = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
  const sm = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

  EX.add({
    cat: 'play', id: 'w4sail-tack-fleet', title: 'Sailboats that tack to your wind', aka: 'top-down sailing toy, tacking upwind, sail trim, points of sail, regatta round the buoys, wake trail', tool: 'Canvas 2D + polar speed model', runs: 'CPU',
    notice: 'A small fleet races round three buoys, seen from above, and each boat leaves a wake. A boat cannot sail straight into the wind, so when its buoy is upwind it zig-zags, and its speed comes from a simple polar curve of the angle between its heading and the wind while the sail swings out to match. Drag anywhere to turn the wind (it blows from the center toward your pointer) and watch every boat trim, tack or gybe.',
    use: 'explainers for points of sail, game feel prototypes, calm hero backgrounds',
    params: [
      { key: 'boats', label: 'Boats', min: 1, max: 6, step: 1, value: 4 },
      { key: 'wind', label: 'Wind strength', min: 0.1, max: 1, step: 0.05, value: 0.55 },
      { key: 'point', label: 'Closest angle to wind', min: 28, max: 65, step: 1, value: 44 },
      { key: 'wake', label: 'Wake length', min: 10, max: 120, step: 1, value: 70 },
    ],
    prompt: 'Top-down view of {boats} small sailboats racing round three coral buoys on a near-black sea, wind strength {wind}, the boats zig-zag upwind no closer than {point} degrees to the wind and swing their sails out downwind, each leaving a fading wake {wake} points long, thin cyan wind streaks, flat vector style in cream, amber, cyan and violet.',
    controls: [
      { label: 'Flip the wind', fn: L => { if (L.flip) L.flip(); } },
      { label: 'Restart race', fn: L => { if (L.reset) L.reset(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MB = 6, WK = 120, NS = 90;
      const cols = [C.cream, C.amber, C.cyan, C.violet, C.green, C.coral];
      const marks = [[118, 86], [530, 104], [320, 296]];
      const bx = new Float32Array(MB), by = new Float32Array(MB), bh = new Float32Array(MB), bv = new Float32Array(MB), boom = new Float32Array(MB), tt = new Float32Array(MB);
      const tack = new Int8Array(MB), tgt = new Uint8Array(MB), laps = new Uint16Array(MB);
      const wk = new Float32Array(MB * WK * 2);
      const sx = new Float32Array(NS), sy = new Float32Array(NS), sl = new Float32Array(NS);
      const rnd = EX.rng(41);
      let wind = -0.5, wantWind = -0.5, down = false, idle = 9, time = 0, wkT = 0, wkHead = 0, wkN = 0, px = 0, py = 0;
      for (let i = 0; i < NS; i++) { sx[i] = rnd() * W; sy[i] = rnd() * H; sl[i] = 8 + rnd() * 16; }
      const reset = () => {
        for (let i = 0; i < MB; i++) {
          bx[i] = 250 + i * 28; by[i] = 190 + (i % 2) * 26; bh[i] = wind + PI * 0.5; bv[i] = 0; boom[i] = 0; tt[i] = 0; tack[i] = 0; tgt[i] = i % 3; laps[i] = 0;
        }
        wkN = 0; wkHead = 0;
      };
      reset();
      L.reset = reset;
      L.flip = () => { wantWind = wrap(wantWind + PI); idle = 0; };
      const aim = e => {
        const [x, y] = at(stage, e); px = x; py = y;
        const dx = x - W / 2, dy = y - H / 2;
        if (dx * dx + dy * dy > 64) wantWind = Math.atan2(dy, dx);
        idle = 0;
      };
      stage.addEventListener('pointerdown', e => { down = true; stage.setPointerCapture(e.pointerId); aim(e); });
      stage.addEventListener('pointermove', e => { if (down) aim(e); });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; idle += d;
        // With no input the wind veers slowly by itself, so the fleet keeps changing tack.
        if (idle > 5) wantWind = wrap(wantWind + (0.06 + (EX.noise(time * 0.09, 3.1) - 0.5) * 0.9) * d);
        wind = wrap(wind + wrap(wantWind - wind) * Math.min(1, 3 * d));
        const ws = L.p.wind, nogo = L.p.point * PI / 180, nb = L.p.boats | 0, wkLen = L.p.wake | 0;
        const wf = wind + PI, wx = Math.cos(wind), wy = Math.sin(wind);

        for (let i = 0; i < nb; i++) {
          let m = marks[tgt[i]];
          let dx = m[0] - bx[i], dy = m[1] - by[i];
          if (dx * dx + dy * dy < 26 * 26) {
            tgt[i] = (tgt[i] + 1) % 3; laps[i]++;
            m = marks[tgt[i]]; dx = m[0] - bx[i]; dy = m[1] - by[i];
          }
          const b = Math.atan2(dy, dx), a = wrap(b - wf);
          tt[i] += d;
          let want = b;
          if (Math.abs(a) < nogo) {
            if (tack[i] === 0) { tack[i] = a >= 0 ? 1 : -1; tt[i] = 0; }
            const out = (bx[i] < 26 && Math.cos(bh[i]) < 0) || (bx[i] > W - 26 && Math.cos(bh[i]) > 0) || (by[i] < 26 && Math.sin(bh[i]) < 0) || (by[i] > H - 26 && Math.sin(bh[i]) > 0);
            if (tt[i] > 1.3 && (a * tack[i] < -nogo * (0.3 + 0.09 * i) || out)) { tack[i] = -tack[i]; tt[i] = 0; }
            want = wf + tack[i] * nogo;
          } else tack[i] = 0;
          bh[i] = wrap(bh[i] + wrap(want - bh[i]) * Math.min(1, 2.6 * d));
          const off = Math.abs(wrap(bh[i] - wf));
          const pol = sm(0.3, 0.8, off) * (1 - 0.28 * sm(1.9, PI, off));
          const vt = (26 + 86 * ws) * pol * (1 - 0.035 * i);
          bv[i] += (vt - bv[i]) * Math.min(1, 1.5 * d);
          bx[i] = Math.min(W - 8, Math.max(8, bx[i] + Math.cos(bh[i]) * bv[i] * d));
          by[i] = Math.min(H - 8, Math.max(8, by[i] + Math.sin(bh[i]) * bv[i] * d));
          // The boom swings halfway between the stern line and the wind; it flutters when the sail luffs.
          let bt = Math.max(-1.45, Math.min(1.45, wrap(wind - bh[i] - PI) * 0.5));
          bt += Math.sin(time * 19 + i * 2) * 0.3 * (1 - sm(0.2, 0.7, off));
          boom[i] += (bt - boom[i]) * Math.min(1, 6 * d);
        }
        wkT += d;
        if (wkT > 0.06) {
          wkT = 0; wkHead = (wkHead + 1) % WK; if (wkN < WK) wkN++;
          for (let i = 0; i < MB; i++) { const o = (i * WK + wkHead) * 2; wk[o] = bx[i]; wk[o + 1] = by[i]; }
        }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // Wind streaks drift downwind and wrap round the stage.
        const sp = (50 + 170 * ws) * d;
        g.strokeStyle = C.cyan; g.globalAlpha = 0.2; g.lineWidth = 1.2; g.beginPath();
        for (let i = 0; i < NS; i++) {
          sx[i] = (sx[i] + wx * sp * (0.7 + (i % 5) * 0.12) + W) % W; sy[i] = (sy[i] + wy * sp * (0.7 + (i % 5) * 0.12) + H) % H;
          g.moveTo(sx[i], sy[i]); g.lineTo(sx[i] - wx * sl[i] * (0.5 + ws), sy[i] - wy * sl[i] * (0.5 + ws));
        }
        g.stroke();
        // Course triangle and the wind arrow at the centre.
        g.globalAlpha = 0.1; g.strokeStyle = C.cream; g.lineWidth = 1; g.setLineDash([3, 7]); g.beginPath();
        g.moveTo(marks[0][0], marks[0][1]); g.lineTo(marks[1][0], marks[1][1]); g.lineTo(marks[2][0], marks[2][1]); g.closePath(); g.stroke(); g.setLineDash([]);
        if (down) { g.globalAlpha = 0.3; g.strokeStyle = C.cyan; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(px, py); g.stroke(); }
        g.save(); g.translate(W / 2, H / 2); g.rotate(wind);
        g.globalAlpha = down ? 0.7 : 0.3; g.strokeStyle = C.cyan; g.fillStyle = C.cyan; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(-34, 0); g.lineTo(24, 0); g.stroke();
        g.beginPath(); g.moveTo(40, 0); g.lineTo(22, -9); g.lineTo(22, 9); g.closePath(); g.fill();
        g.restore();
        g.globalAlpha = 0.45; g.fillStyle = C.cyan; g.font = '15px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('wind', W / 2 - wy * 20, H / 2 + wx * 20);

        // Wakes: older points are wider and fainter.
        g.lineCap = 'round';
        const n = Math.min(wkN, wkLen);
        for (let i = 0; i < nb; i++) {
          g.strokeStyle = cols[i];
          let lx = bx[i], ly = by[i];
          for (let j = 0; j < n; j++) {
            const o = (i * WK + (wkHead - j + WK) % WK) * 2, u = j / n;
            g.globalAlpha = 0.34 * (1 - u) * (1 - u); g.lineWidth = 1.5 + u * 9;
            g.beginPath(); g.moveTo(lx, ly); g.lineTo(wk[o], wk[o + 1]); g.stroke();
            lx = wk[o]; ly = wk[o + 1];
          }
        }
        // Buoys with a slow ripple ring.
        for (let k = 0; k < 3; k++) {
          const u = (time * 0.5 + k * 0.33) % 1;
          g.globalAlpha = 0.35 * (1 - u); g.strokeStyle = C.coral; g.lineWidth = 1.5; g.beginPath(); g.arc(marks[k][0], marks[k][1], 8 + u * 16, 0, TAU); g.stroke();
          g.globalAlpha = 1; g.fillStyle = C.coral; g.beginPath(); g.arc(marks[k][0], marks[k][1], 7, 0, TAU); g.fill();
          g.fillStyle = C.bg; g.font = 'bold 10px system-ui, sans-serif'; g.fillText(String(k + 1), marks[k][0], marks[k][1] + 0.5);
        }
        // Boats: hull, boom and a sail that bellies downwind.
        for (let i = 0; i < nb; i++) {
          const m = marks[tgt[i]];
          g.globalAlpha = 0.12; g.strokeStyle = cols[i]; g.lineWidth = 1; g.beginPath(); g.moveTo(bx[i], by[i]); g.lineTo(m[0], m[1]); g.stroke();
          g.globalAlpha = 1;
          g.save(); g.translate(bx[i], by[i]); g.rotate(bh[i]);
          g.fillStyle = cols[i]; g.beginPath(); g.moveTo(16, 0); g.quadraticCurveTo(4, -8, -12, -5.5); g.lineTo(-12, 5.5); g.quadraticCurveTo(4, 8, 16, 0); g.fill();
          g.fillStyle = C.bg; g.globalAlpha = 0.35; g.beginPath(); g.ellipse(-3, 0, 6, 3, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
          const ex = 4 + Math.cos(PI + boom[i]) * 19, ey = Math.sin(PI + boom[i]) * 19;
          const lwx = Math.cos(wind - bh[i]), lwy = Math.sin(wind - bh[i]), belly = 2 + 7 * Math.min(1, bv[i] / 60);
          g.strokeStyle = C.bg; g.lineWidth = 5.5; g.beginPath(); g.moveTo(4, 0); g.quadraticCurveTo((4 + ex) / 2 + lwx * belly, ey / 2 + lwy * belly, ex, ey); g.stroke();
          g.strokeStyle = i === 0 ? C.coral : C.cream; g.lineWidth = 3; g.beginPath(); g.moveTo(4, 0); g.quadraticCurveTo((4 + ex) / 2 + lwx * belly, ey / 2 + lwy * belly, ex, ey); g.stroke();
          g.fillStyle = C.bg; g.beginPath(); g.arc(4, 0, 1.8, 0, TAU); g.fill();
          g.restore();
          const lp = Math.floor(laps[i] / 3);
          if (lp > 0) { g.globalAlpha = 0.7; g.fillStyle = cols[i]; g.font = '12px system-ui, sans-serif'; g.fillText(lp + (lp === 1 ? ' lap' : ' laps'), bx[i], by[i] - 20); g.globalAlpha = 1; }
        }
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('drag to turn the wind', 14, H - 14);
        g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle';
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4sail-gutter-race', title: 'Paper boat race in a gutter stream', aka: 'paper boats, gutter stream race, pooh sticks, raindrop ripples push boats, meandering current', tool: 'Canvas 2D + channel flow', runs: 'CPU',
    notice: 'Folded paper boats ride a winding stream from left to right, and the scoreboard counts each finish. The current is fastest in the middle and slow at the banks, each boat follows the local flow, and raindrops make ripple rings that shove any boat they touch. Click or drag on the water to drop your own splashes and push your favorite boat ahead.',
    use: 'playful loading screens, flow explainers, rainy day hero sections',
    params: [
      { key: 'boats', label: 'Boats', min: 2, max: 8, step: 1, value: 5 },
      { key: 'flow', label: 'Current speed', min: 20, max: 160, step: 5, value: 70 },
      { key: 'width', label: 'Stream width', min: 40, max: 110, step: 2, value: 78 },
      { key: 'bend', label: 'Meander', min: 0, max: 70, step: 1, value: 42 },
    ],
    prompt: '{boats} folded paper boats racing down a winding gutter stream seen from above, current speed {flow}, stream width {width}, meander {bend}, raindrop ripple rings pushing the boats sideways, thin flow streaks in the water, a dashed finish line, flat vector style in cream, coral, amber and cyan on a near-black background.',
    controls: [
      { label: 'Big splash', fn: L => { if (L.splash) L.splash(); } },
      { label: 'Restart race', fn: L => { if (L.reset) L.reset(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MB = 8, NS = 70, MR = 14;
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream, C.coral, C.amber];
      const bx = new Float32Array(MB), by = new Float32Array(MB), bvx = new Float32Array(MB), bvy = new Float32Array(MB), ba = new Float32Array(MB);
      const wins = new Uint16Array(MB);
      const sx = new Float32Array(NS), sq = new Float32Array(NS);
      const rx = new Float32Array(MR), ry = new Float32Array(MR), ra = new Float32Array(MR).fill(9), rs = new Float32Array(MR);
      const rnd = EX.rng(77);
      let rn = 0, time = 0, rain = 0.4, down = false, lastDrop = 0, amp = 42, hw = 39;
      const yc = x => 180 + amp * (Math.sin(x * 0.011 + 0.5 + time * 0.12) + 0.45 * Math.sin(x * 0.029 + 2));
      const ripple = (x, y, s) => { rx[rn] = x; ry[rn] = y; ra[rn] = 0; rs[rn] = s; rn = (rn + 1) % MR; };
      for (let i = 0; i < NS; i++) { sx[i] = rnd() * W; sq[i] = rnd() * 1.8 - 0.9; }
      const reset = () => {
        for (let i = 0; i < MB; i++) { bx[i] = 16 + rnd() * 70; by[i] = yc(bx[i]) + (i / (MB - 1) - 0.5) * hw * 1.3; bvx[i] = 0; bvy[i] = 0; ba[i] = 0; wins[i] = 0; }
      };
      reset();
      L.reset = reset;
      L.splash = () => { for (let k = 0; k < 4; k++) { const x = 70 + k * 165; ripple(x, yc(x) + (rnd() - 0.5) * hw, 1); } };
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); down = true; stage.setPointerCapture(e.pointerId); ripple(x, y, 1); lastDrop = time; });
      stage.addEventListener('pointermove', e => { if (down && time - lastDrop > 0.1) { const [x, y] = at(stage, e); ripple(x, y, 0.75); lastDrop = time; } });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const nb = L.p.boats | 0, flow = L.p.flow;
        amp = L.p.bend; hw = L.p.width / 2;
        rain -= d;
        if (rain <= 0) { rain = 0.45 + rnd() * 0.9; const x = rnd() * W; ripple(x, yc(x) + (rnd() - 0.5) * 1.6 * hw, 0.4); }
        for (let k = 0; k < MR; k++) ra[k] += d;

        for (let i = 0; i < nb; i++) {
          const c = yc(bx[i]), sl = (yc(bx[i] + 3) - yc(bx[i] - 3)) / 6, il = 1 / Math.hypot(1, sl);
          const q = (by[i] - c) / hw, sp = flow * (1 - 0.7 * Math.min(1, q * q)) * (0.9 + 0.2 * EX.noise(i * 7.3, time * 0.3));
          let fy = sl * il * sp + (EX.noise(i * 3.1 + 10, time * 0.5) - 0.5) * 34;
          if (Math.abs(q) > 0.75) fy -= Math.sign(q) * (Math.abs(q) - 0.75) * 500;
          bvx[i] += (il * sp - bvx[i]) * Math.min(1, 2.2 * d); bvy[i] += (fy - bvy[i]) * Math.min(1, 2.2 * d);
          for (let k = 0; k < MR; k++) {
            if (ra[k] > 1.1) continue;
            const dx = bx[i] - rx[k], dy = by[i] - ry[k], dist = Math.hypot(dx, dy) + 0.01, band = 1 - Math.abs(dist - (10 + ra[k] * 110)) / 26;
            if (band > 0) { const f = band * rs[k] * (1.1 - ra[k]) * 430 * d / dist; bvx[i] += dx * f; bvy[i] += dy * f; }
          }
          for (let j = i + 1; j < nb; j++) {
            const dx = bx[j] - bx[i], dy = by[j] - by[i], dist = Math.hypot(dx, dy) + 0.01;
            if (dist < 22) { const p = (22 - dist) * 0.5 / dist; bx[i] -= dx * p; by[i] -= dy * p; bx[j] += dx * p; by[j] += dy * p; }
          }
          bx[i] = Math.max(-24, bx[i] + bvx[i] * d); by[i] += bvy[i] * d;
          const c2 = yc(bx[i]);
          by[i] = Math.min(c2 + hw * 0.92, Math.max(c2 - hw * 0.92, by[i]));
          ba[i] += wrap(Math.atan2(bvy[i], Math.max(8, bvx[i])) + Math.sin(time * 2.3 + i * 1.7) * 0.12 - ba[i]) * Math.min(1, 4 * d);
          if (bx[i] > W + 18) { bx[i] = -18; by[i] = yc(-18) + (rnd() - 0.5) * hw; wins[i]++; }
        }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.lineJoin = 'round'; g.lineCap = 'butt';
        g.beginPath(); for (let x = -20; x <= W + 20; x += 10) g.lineTo(x, yc(x));
        g.globalAlpha = 0.3; g.strokeStyle = C.cyan; g.lineWidth = hw * 2 + 6; g.stroke();
        g.globalAlpha = 1; g.strokeStyle = C.navy; g.lineWidth = hw * 2; g.stroke();
        // Flow streaks: fast in the middle, slow at the banks.
        g.strokeStyle = C.cyan; g.globalAlpha = 0.35; g.lineWidth = 1.3; g.beginPath();
        for (let i = 0; i < NS; i++) {
          const v = flow * (1 - 0.7 * sq[i] * sq[i]);
          sx[i] += v * d; if (sx[i] > W + 10) sx[i] -= W + 20;
          const len = 5 + v * 0.12;
          g.moveTo(sx[i], yc(sx[i]) + sq[i] * hw); g.lineTo(sx[i] - len, yc(sx[i] - len) + sq[i] * hw);
        }
        g.stroke();
        // Finish line.
        const fyc = yc(606);
        g.globalAlpha = 0.5; g.strokeStyle = C.cream; g.lineWidth = 3; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(606, fyc - hw); g.lineTo(606, fyc + hw); g.stroke(); g.setLineDash([]);
        // Ripple rings.
        g.strokeStyle = C.cream; g.lineWidth = 1.6;
        for (let k = 0; k < MR; k++) {
          if (ra[k] > 1.1) continue;
          g.globalAlpha = (1.1 - ra[k]) * 0.55 * (0.4 + 0.6 * rs[k]); g.beginPath(); g.arc(rx[k], ry[k], 10 + ra[k] * 110, 0, TAU); g.stroke();
          g.globalAlpha *= 0.5; g.beginPath(); g.arc(rx[k], ry[k], Math.max(1, ra[k] * 110 - 6), 0, TAU); g.stroke();
        }
        // Paper boats, seen from above.
        for (let i = 0; i < nb; i++) {
          g.save(); g.translate(bx[i], by[i]); g.rotate(ba[i]);
          g.globalAlpha = 0.3; g.strokeStyle = C.cream; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-28, -8); g.lineTo(-15, 0); g.lineTo(-28, 8); g.stroke();
          g.globalAlpha = 1; g.fillStyle = C.cream; g.beginPath(); g.moveTo(16, 0); g.lineTo(5, -7.5); g.lineTo(-5, -7.5); g.lineTo(-16, 0); g.lineTo(-5, 7.5); g.lineTo(5, 7.5); g.closePath(); g.fill();
          g.fillStyle = cols[i]; g.beginPath(); g.moveTo(7, 0); g.lineTo(0, -5); g.lineTo(-7, 0); g.lineTo(0, 5); g.closePath(); g.fill();
          g.globalAlpha = 0.4; g.strokeStyle = C.bg; g.lineWidth = 1; g.beginPath(); g.moveTo(-16, 0); g.lineTo(16, 0); g.stroke();
          g.restore();
        }
        // Scoreboard and hint.
        g.globalAlpha = 0.9; g.font = '17px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
        for (let i = 0; i < nb; i++) {
          g.fillStyle = cols[i]; g.beginPath(); g.moveTo(22 + i * 60, 20); g.lineTo(15 + i * 60, 15); g.lineTo(8 + i * 60, 20); g.lineTo(15 + i * 60, 25); g.closePath(); g.fill();
          g.fillStyle = C.cream; g.fillText(String(wins[i]), 27 + i * 60, 21);
        }
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textBaseline = 'alphabetic';
        g.fillText('click the water to splash the boats', 14, H - 14);
        g.globalAlpha = 1;
      };
    },
  });
})();
