/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground physics toys you poke: a rope bridge you can cut, a hanging mobile, hopping jelly critters and a spider web you can pluck and tear (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'poke-rope-bridge', title: 'Rope bridge you can cut', aka: 'Verlet rope bridge, plank bridge, cut the rope, swing bridge toy, tearing constraints', tool: 'Canvas 2D + Verlet integration', runs: 'CPU',
    notice: 'A plank bridge hangs across a chasm while little wheels drive over it and bend the deck with their weight. Every knot is a Verlet point and every rope a distance constraint that pulls but never pushes, so ropes go slack and swing. Drag a plank to yank it (pull hard and it snaps), or press on open sky and swipe across a rope to cut it; the bridge rebuilds a few seconds later.',
    use: 'game feel prototypes, physics explainers, playful hero sections',
    params: [
      { key: 'planks', label: 'Planks', min: 8, max: 28, step: 1, value: 16 },
      { key: 'slack', label: 'Rope slack', min: 1, max: 1.3, step: 0.01, value: 1.06 },
      { key: 'wind', label: 'Wind', min: 0, max: 1, step: 0.05, value: 0.3 },
      { key: 'rate', label: 'Wheels per minute', min: 0, max: 60, step: 1, value: 20 },
    ],
    prompt: 'A rope and plank bridge with {planks} planks hanging across a dark chasm, rope slack {slack}, wind {wind}, little wheels driving across at {rate} per minute and bending the deck, Verlet rope physics, one rope cut and the bridge swinging apart, flat vector style in cream, amber and coral on a near-black background.',
    controls: [{ label: 'Rebuild bridge', fn: L => { if (L.rebuild) L.rebuild(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MN = 64, MC = 200, MB = 8;
      const px = new Float32Array(MN), py = new Float32Array(MN), ox = new Float32Array(MN), oy = new Float32Array(MN), inv = new Float32Array(MN);
      const ca = new Int16Array(MC), cb = new Int16Array(MC), cl = new Float32Array(MC), ct = new Uint8Array(MC), alive = new Uint8Array(MC);
      const bx = new Float32Array(MB), by = new Float32Array(MB), box = new Float32Array(MB), boy = new Float32Array(MB), bang = new Float32Array(MB), bon = new Uint8Array(MB);
      const X0 = 90, X1 = 550, DY = 160, RAIL = 38, BR = 11, GR = 900;
      let nn = 0, nc = 0, N = 0, bP = 0, bS = 0, lastCut = -1, grab = -1, grabInv = 1, down = false, mx = 0, my = 0, time = 0, spawn = 0.7;
      /** @type {number[][]} */
      const trail = [];
      const con = (a, b, len, type) => { ca[nc] = a; cb[nc] = b; cl[nc] = len; ct[nc] = type; alive[nc] = 1; nc++; };
      const build = () => {
        N = L.p.planks | 0; bP = N; bS = L.p.slack; nn = 0; nc = 0; lastCut = -1; grab = -1;
        const seg = (X1 - X0) / N, rest = seg * bS, sag = (X1 - X0) * Math.sqrt(3 * (bS - 1) / 8);
        for (let r = 0; r < 2; r++) for (let i = 0; i <= N; i++) {
          const u = i / N;
          px[nn] = X0 + seg * i; py[nn] = DY - r * RAIL + 4 * sag * u * (1 - u); ox[nn] = px[nn]; oy[nn] = py[nn];
          inv[nn] = i === 0 || i === N ? 0 : 1; nn++;
        }
        for (let i = 0; i < N; i++) { con(i, i + 1, rest, 0); con(N + 1 + i, N + 2 + i, rest, 1); }
        for (let i = 1; i < N; i++) con(i, N + 1 + i, RAIL, 2);
      };
      L.rebuild = build;
      build();
      const cross = (ax, ay, bx2, by2, cx, cy, dx, dy) => {
        const d = (bx2 - ax) * (dy - cy) - (by2 - ay) * (dx - cx); if (!d) return false;
        const u = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, v = ((cx - ax) * (by2 - ay) - (cy - ay) * (bx2 - ax)) / d;
        return u >= 0 && u <= 1 && v >= 0 && v <= 1;
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y; down = true; trail.length = 0;
        stage.setPointerCapture(e.pointerId);
        let best = 22 * 22;
        for (let i = 0; i < nn; i++) { const d2 = (px[i] - x) ** 2 + (py[i] - y) ** 2; if (inv[i] > 0 && d2 < best) { best = d2; grab = i; } }
        if (grab >= 0) { grabInv = inv[grab]; inv[grab] = 0; }
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e);
        if (down && grab < 0) {
          for (let c = 0; c < nc; c++) if (alive[c] && cross(mx, my, x, y, px[ca[c]], py[ca[c]], px[cb[c]], py[cb[c]])) { alive[c] = 0; lastCut = time; }
          trail.push([x, y, time]); if (trail.length > 14) trail.shift();
        }
        mx = x; my = y;
      });
      const up = () => { down = false; if (grab >= 0) inv[grab] = grabInv; grab = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const collide = () => {
        for (let k = 0; k < MB; k++) {
          if (!bon[k]) continue;
          for (let c = 0; c < nc; c++) {
            if (!alive[c] || ct[c]) continue;
            const a = ca[c], b = cb[c], ex = px[b] - px[a], ey = py[b] - py[a], l2 = ex * ex + ey * ey || 1;
            const s = Math.max(0, Math.min(1, ((bx[k] - px[a]) * ex + (by[k] - py[a]) * ey) / l2));
            const dx = bx[k] - (px[a] + ex * s), dy = by[k] - (py[a] + ey * s), dd = Math.hypot(dx, dy);
            if (dd >= BR || dd < 1e-6) continue;
            const pen = BR - dd, nx = dx / dd, ny = dy / dd;
            bx[k] += nx * pen * 0.45; by[k] += ny * pen * 0.45;
            px[a] -= nx * pen * 0.55 * (1 - s) * inv[a]; py[a] -= ny * pen * 0.55 * (1 - s) * inv[a];
            px[b] -= nx * pen * 0.55 * s * inv[b]; py[b] -= ny * pen * 0.55 * s * inv[b];
          }
        }
      };
      const solve = () => {
        for (let c = 0; c < nc; c++) {
          if (!alive[c]) continue;
          const a = ca[c], b = cb[c], dx = px[b] - px[a], dy = py[b] - py[a], dd = Math.hypot(dx, dy) || 1e-6;
          if (dd <= cl[c]) continue;
          const w = inv[a] + inv[b]; if (!w) continue;
          const k = (dd - cl[c]) / dd / w;
          px[a] += dx * k * inv[a]; py[a] += dy * k * inv[a]; px[b] -= dx * k * inv[b]; py[b] -= dy * k * inv[b];
        }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if ((L.p.planks | 0) !== bP || L.p.slack !== bS || (lastCut >= 0 && time - lastCut > 6 && !down)) build();
        spawn -= d * L.p.rate / 60;
        if (spawn <= 0) { spawn += 1; for (let k = 0; k < MB; k++) if (!bon[k]) { bon[k] = 1; bx[k] = 14; by[k] = DY - BR; box[k] = bx[k] - 1.2; boy[k] = by[k]; bang[k] = 0; break; } }
        const SUB = 3, h = d / SUB, wind = L.p.wind * 260 * (EX.noise(time * 0.4, 3.1) * 2 - 0.3);
        for (let s = 0; s < SUB; s++) {
          for (let i = 0; i < nn; i++) {
            if (inv[i] === 0) continue;
            const vx = (px[i] - ox[i]) * 0.996, vy = (py[i] - oy[i]) * 0.996;
            ox[i] = px[i]; oy[i] = py[i];
            px[i] += vx + wind * h * h; py[i] += vy + GR * h * h;
          }
          if (grab >= 0) { ox[grab] = px[grab]; oy[grab] = py[grab]; px[grab] += (mx - px[grab]) * 0.5; py[grab] += (my - py[grab]) * 0.5; }
          for (let k = 0; k < MB; k++) {
            if (!bon[k]) continue;
            const vx = bx[k] - box[k], vy = by[k] - boy[k], px0 = bx[k];
            box[k] = bx[k]; boy[k] = by[k];
            bx[k] += vx + 140 * h * h; by[k] += vy + GR * h * h;
            if ((bx[k] < X0 + 2 || bx[k] > X1 - 2) && by[k] > DY - BR && by[k] < DY + 30) { by[k] = DY - BR; if (boy[k] < by[k]) boy[k] = by[k]; }
            bang[k] += (bx[k] - px0) / BR;
            if (bx[k] > W + 30 || by[k] > H + 40 || bx[k] < -40) bon[k] = 0;
          }
          for (let it = 0; it < 12; it++) { solve(); if (it % 3 === 2) collide(); }
          collide();
        }
        for (let c = 0; c < nc; c++) if (alive[c] && Math.hypot(px[cb[c]] - px[ca[c]], py[cb[c]] - py[ca[c]]) > cl[c] * 2.4) { alive[c] = 0; lastCut = time; }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // river far below
        g.strokeStyle = C.cyan; g.globalAlpha = 0.35; g.lineWidth = 2; g.beginPath();
        for (let x = X0 - 20; x <= X1 + 20; x += 10) { const y = 330 + Math.sin(x * 0.05 + time * 2) * 3; if (x === X0 - 20) g.moveTo(x, y); else g.lineTo(x, y); }
        g.stroke(); g.globalAlpha = 1;
        // cliffs
        g.fillStyle = C.navy;
        g.beginPath(); g.moveTo(0, DY); g.lineTo(X0, DY); g.lineTo(X0 + 14, DY + 70); g.lineTo(X0 - 4, H); g.lineTo(0, H); g.fill();
        g.beginPath(); g.moveTo(W, DY); g.lineTo(X1, DY); g.lineTo(X1 - 14, DY + 80); g.lineTo(X1 + 6, H); g.lineTo(W, H); g.fill();
        // posts
        g.strokeStyle = C.amber; g.lineWidth = 5; g.lineCap = 'round';
        for (const x of [X0, X1]) { g.beginPath(); g.moveTo(x, DY + 4); g.lineTo(x, DY - RAIL - 10); g.stroke(); }
        // ropes and planks
        for (let c = 0; c < nc; c++) {
          if (!alive[c]) continue;
          const a = ca[c], b = cb[c];
          if (ct[c] === 0) {
            const ang = Math.atan2(py[b] - py[a], px[b] - px[a]), len = Math.hypot(px[b] - px[a], py[b] - py[a]);
            g.save(); g.translate((px[a] + px[b]) / 2, (py[a] + py[b]) / 2); g.rotate(ang);
            g.fillStyle = C.amber; g.fillRect(-len * 0.42, -3, len * 0.84, 7); g.restore();
          }
          g.strokeStyle = C.cream; g.globalAlpha = ct[c] === 2 ? 0.45 : 0.85; g.lineWidth = ct[c] === 2 ? 1 : 2;
          g.beginPath(); g.moveTo(px[a], py[a]); g.lineTo(px[b], py[b]); g.stroke(); g.globalAlpha = 1;
        }
        // wheels
        for (let k = 0; k < MB; k++) {
          if (!bon[k]) continue;
          g.save(); g.translate(bx[k], by[k]); g.rotate(bang[k]);
          g.fillStyle = C.bg; g.strokeStyle = C.coral; g.lineWidth = 3;
          g.beginPath(); g.arc(0, 0, BR - 1.5, 0, 7); g.fill(); g.stroke();
          g.lineWidth = 2; g.beginPath(); g.moveTo(-BR + 2, 0); g.lineTo(BR - 2, 0); g.moveTo(0, -BR + 2); g.lineTo(0, BR - 2); g.stroke();
          g.restore();
        }
        if (grab >= 0) { g.strokeStyle = C.coral; g.lineWidth = 2; g.beginPath(); g.arc(px[grab], py[grab], 9, 0, 7); g.stroke(); }
        // swipe trail
        if (trail.length > 1) {
          g.strokeStyle = C.coral; g.lineWidth = 3;
          for (let i = 1; i < trail.length; i++) {
            const age = time - trail[i][2]; if (age > 0.35) continue;
            g.globalAlpha = 1 - age / 0.35; g.beginPath(); g.moveTo(trail[i - 1][0], trail[i - 1][1]); g.lineTo(trail[i][0], trail[i][1]); g.stroke();
          }
          g.globalAlpha = 1;
        }
        hint(g, lastCut >= 0 ? 'cut! it rebuilds in a moment' : 'drag a plank, or swipe across a rope to cut it');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'poke-mobile', title: 'Hanging mobile that balances', aka: 'Calder mobile, kinetic sculpture, balance tree, torque, lever law', tool: 'Canvas 2D + Verlet integration', runs: 'CPU',
    notice: 'A Calder style mobile of five weights on three levels of bars sways in a soft breeze. Each bar hangs at the point where the weights on both sides balance (mass times arm length is equal), and strings only pull, so a thrown weight goes slack and swings back. Grab any weight and throw it; then move the coral weight slider and watch the whole tree tip until you press Rebalance.',
    use: 'physics lessons, kinetic art, calm ambient loops',
    params: [
      { key: 'coral', label: 'Coral weight', min: 0.5, max: 5, step: 0.1, value: 2 },
      { key: 'wind', label: 'Breeze', min: 0, max: 1, step: 0.05, value: 0.35 },
      { key: 'drag', label: 'Air drag', min: 0, max: 1, step: 0.05, value: 0.2 },
    ],
    prompt: 'A Calder style hanging mobile with five colored weights on three balanced bars, the coral weight at {coral} units, breeze {wind}, air drag {drag}, the bars tipping and settling as the weights swing on their strings, Verlet physics, minimal flat shapes in coral, amber, cyan, violet and green on a near-black background.',
    controls: [{ label: 'Rebalance', fn: L => { if (L.rebuild) L.rebuild(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MN = 40, MC = 80;
      const px = new Float32Array(MN), py = new Float32Array(MN), ox = new Float32Array(MN), oy = new Float32Array(MN), inv = new Float32Array(MN);
      const ca = new Int16Array(MC), cb = new Int16Array(MC), cl = new Float32Array(MC), rope = new Uint8Array(MC);
      /** @type {{i: number, par: number, col: string, shape: number, m: number}[]} */
      const leaves = [];
      /** @type {number[][]} */
      const bars = [];
      let nn = 0, nc = 0, coralI = 0, grab = -1, grabInv = 1, mx = 0, my = 0, time = 0;
      const add = (x, y, m) => { px[nn] = ox[nn] = x; py[nn] = oy[nn] = y; inv[nn] = m ? 1 / m : 0; return nn++; };
      const con = (a, b, r) => { ca[nc] = a; cb[nc] = b; cl[nc] = Math.hypot(px[b] - px[a], py[b] - py[a]); rope[nc] = r; nc++; };
      const lf = (m, col, shape, drop) => ({ m, col, shape, drop });
      const mass = d => (d.L ? mass(d.L) + mass(d.R) + 1.1 : d.m);
      const place = (d, x, y, par) => {
        if (!d.L) { const i = add(x, y, d.m); con(par, i, 1); leaves.push({ i, par, col: d.col, shape: d.shape, m: d.m }); if (d.col === C.coral) coralI = i; return; }
        const piv = add(x, y, 0.2); con(par, piv, 1);
        const mL = mass(d.L) + 0.15, mR = mass(d.R) + 0.15, a = d.len * mR / (mL + mR);
        const ea = add(x - a, y, 0.15), eb = add(x - a + d.len, y, 0.15), k = add(x, y + 20, 0.6);
        con(piv, ea, 0); con(piv, eb, 0); con(ea, eb, 0); con(k, ea, 0); con(k, eb, 0); con(k, piv, 0);
        bars.push([ea, piv, eb]);
        place(d.L, x - a, y + d.L.drop, ea); place(d.R, x - a + d.len, y + d.R.drop, eb);
      };
      const build = () => {
        nn = 0; nc = 0; leaves.length = 0; bars.length = 0; grab = -1;
        const hook = add(320, 14, 0);
        const tree = { len: 290, drop: 44, L: { len: 150, drop: 66, L: lf(L.p.coral, C.coral, 0, 84), R: lf(1, C.amber, 1, 58) }, R: { len: 200, drop: 58, L: lf(1.5, C.cyan, 2, 92), R: { len: 120, drop: 58, L: lf(0.6, C.violet, 3, 52), R: lf(0.9, C.green, 0, 62) } } };
        place(tree, 320, 14 + tree.drop, hook);
      };
      L.rebuild = build;
      build();
      const rad = m => 8 + 7.5 * Math.sqrt(m);
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y;
        stage.setPointerCapture(e.pointerId);
        let best = 1e9;
        for (const f of leaves) { const r = rad(f.i === coralI ? L.p.coral : f.m) + 14, d2 = (px[f.i] - x) ** 2 + (py[f.i] - y) ** 2; if (d2 < r * r && d2 < best) { best = d2; grab = f.i; } }
        if (grab < 0) for (const b of bars) for (const i of b) { const d2 = (px[i] - x) ** 2 + (py[i] - y) ** 2; if (d2 < 18 * 18 && d2 < best) { best = d2; grab = i; } }
        if (grab >= 0) { grabInv = inv[grab]; inv[grab] = 0; }
      });
      stage.addEventListener('pointermove', e => { const p = at(stage, e); mx = p[0]; my = p[1]; });
      const up = () => { if (grab >= 0) inv[grab] = grabInv; grab = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if (grab !== coralI) inv[coralI] = 1 / L.p.coral;
        const SUB = 3, h = d / SUB, damp = 1 - (0.002 + L.p.drag * 0.02);
        for (let s = 0; s < SUB; s++) {
          for (let i = 0; i < nn; i++) {
            if (inv[i] === 0) continue;
            const vx = (px[i] - ox[i]) * damp, vy = (py[i] - oy[i]) * damp;
            ox[i] = px[i]; oy[i] = py[i];
            px[i] += vx; py[i] += vy + 900 * h * h;
          }
          for (const f of leaves) {
            if (inv[f.i] === 0) continue;
            const gust = (EX.noise(time * 0.35, f.i * 0.7) * 2 - 1) * L.p.wind * 900 * inv[f.i];
            px[f.i] += gust * h * h;
          }
          if (grab >= 0) { ox[grab] = px[grab]; oy[grab] = py[grab]; px[grab] += (mx - px[grab]) * 0.6; py[grab] += (my - py[grab]) * 0.6; }
          for (let it = 0; it < 18; it++) {
            for (let c = 0; c < nc; c++) {
              const a = ca[c], b = cb[c], dx = px[b] - px[a], dy = py[b] - py[a], dd = Math.hypot(dx, dy) || 1e-6;
              if (rope[c] && dd <= cl[c]) continue;
              const w = inv[a] + inv[b]; if (!w) continue;
              const k = (dd - cl[c]) / dd / w;
              px[a] += dx * k * inv[a]; py[a] += dy * k * inv[a]; px[b] -= dx * k * inv[b]; py[b] -= dy * k * inv[b];
            }
          }
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.amber; g.beginPath(); g.moveTo(306, 0); g.lineTo(334, 0); g.lineTo(320, 14); g.fill();
        g.lineCap = 'round';
        for (let c = 0; c < nc; c++) {
          if (!rope[c]) continue;
          g.strokeStyle = C.cream; g.globalAlpha = 0.5; g.lineWidth = 1.2;
          g.beginPath(); g.moveTo(px[ca[c]], py[ca[c]]); g.lineTo(px[cb[c]], py[cb[c]]); g.stroke();
        }
        g.globalAlpha = 1;
        for (const [a, p, b] of bars) {
          g.strokeStyle = C.cream; g.lineWidth = 3.5;
          g.beginPath(); g.moveTo(px[a], py[a]); g.lineTo(px[b], py[b]); g.stroke();
          g.fillStyle = C.bg; g.lineWidth = 2; g.beginPath(); g.arc(px[p], py[p], 4, 0, 7); g.fill(); g.stroke();
        }
        for (const f of leaves) {
          const m = f.i === coralI ? L.p.coral : f.m, r = rad(m), ang = Math.atan2(px[f.i] - px[f.par], py[f.i] - py[f.par]);
          g.save(); g.translate(px[f.i], py[f.i]); g.rotate(-ang);
          g.fillStyle = f.col; g.strokeStyle = f.col; g.lineWidth = 4;
          g.beginPath();
          if (f.shape === 0) g.arc(0, r * 0.6, r, 0, 7);
          else if (f.shape === 1) { g.arc(0, 0, r * 1.15, 0, Math.PI); g.closePath(); }
          else if (f.shape === 2) { g.moveTo(0, 0); g.lineTo(r * 1.1, r * 1.7); g.lineTo(-r * 1.1, r * 1.7); g.closePath(); }
          else { g.arc(0, r * 0.7, r * 0.8, 0, 7); }
          if (f.shape === 3) g.stroke(); else g.fill();
          if (f.i === coralI) { g.fillStyle = C.bg; g.font = 'bold 14px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.toFixed(1), 0, r * 0.6); }
          g.restore();
          if (f.i === grab) { g.strokeStyle = C.cream; g.lineWidth = 1.5; g.globalAlpha = 0.6; g.beginPath(); g.arc(px[f.i], py[f.i], r + 10, 0, 7); g.stroke(); g.globalAlpha = 1; }
        }
        hint(g, 'grab a weight and throw it');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'poke-jelly-critters', title: 'Jelly critters', aka: 'shape matching soft bodies, squash and stretch creatures, wobbly blobs with eyes, Muller shape matching', tool: 'Canvas 2D + shape-matching soft bodies', runs: 'CPU',
    notice: 'A few jelly creatures hop around the room, squash down before each jump, stretch in the air and wobble when they land, and their eyes follow your pointer. Each body is a ring of points pulled toward a best-fit rotated copy of its rest shape, so it always jiggles back to round. Grab one by its skin, stretch it and fling it, or click the floor to call them all over.',
    use: 'mascots, loading screens, game characters, squash and stretch lessons',
    params: [
      { key: 'count', label: 'Critters', min: 1, max: 5, step: 1, value: 3 },
      { key: 'stiff', label: 'Jelly firmness', min: 0.04, max: 0.6, step: 0.01, value: 0.14 },
      { key: 'hop', label: 'Hop speed', min: 200, max: 900, step: 10, value: 560, unit: ' px/s' },
      { key: 'grav', label: 'Gravity', min: 300, max: 1600, step: 50, value: 1000 },
    ],
    prompt: 'A family of {count} jelly creatures with big cartoon eyes hopping around a dark room, soft bodies by shape matching with firmness {stiff}, hop speed {hop}, gravity {grav}, they squash before each jump, stretch in the air and wobble when they land, eyes follow the cursor, bright flat colors on a near-black background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const NP = 18, FLOOR = 322, COLS = [C.coral, C.cyan, C.amber, C.violet, C.green], rnd = EX.rng(11);
      const mk = k => {
        const R = 34 + (k % 3) * 7, qx = new Float32Array(NP), qy = new Float32Array(NP), x = new Float32Array(NP), y = new Float32Array(NP);
        const cx = 90 + k * 115, cy = FLOOR - R - 40 - k * 20;
        for (let i = 0; i < NP; i++) { const a = i / NP * Math.PI * 2; qx[i] = Math.cos(a) * R; qy[i] = Math.sin(a) * R * 0.9; x[i] = cx + qx[i]; y[i] = cy + qy[i]; }
        return { R, qx, qy, x, y, vx: new Float32Array(NP), vy: new Float32Array(NP), col: COLS[k], th: 0, cx, cy, sx: 1, sy: 1, timer: 0.4 + k * 0.5, crouch: -1, stretch: 0, dir: 1, blink: 2 + k, ground: false, target: -1 };
      };
      const all = [0, 1, 2, 3, 4].map(mk);
      let n = L.p.count | 0, gk = -1, gi = 0, mx = 320, my = 180, hover = false, time = 0;
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y; hover = true;
        stage.setPointerCapture(e.pointerId);
        let best = 1e9;
        for (let k = 0; k < n; k++) {
          const c = all[k];
          for (let i = 0; i < NP; i++) { const d2 = (c.x[i] - x) ** 2 + (c.y[i] - y) ** 2; if (d2 < best && d2 < 40 * 40) { best = d2; gk = k; gi = i; } }
          if ((c.cx - x) ** 2 + (c.cy - y) ** 2 < c.R * c.R && gk !== k) { gk = k; let b2 = 1e9; for (let i = 0; i < NP; i++) { const d2 = (c.x[i] - x) ** 2 + (c.y[i] - y) ** 2; if (d2 < b2) { b2 = d2; gi = i; } } best = 0; }
        }
        if (gk < 0) for (let k = 0; k < n; k++) { all[k].target = x; all[k].timer = Math.min(all[k].timer, 0.05 + k * 0.12); }
      });
      stage.addEventListener('pointermove', e => { const p = at(stage, e); mx = p[0]; my = p[1]; hover = true; });
      const up = () => { gk = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { hover = false; });
      const path = c => {
        g.beginPath();
        g.moveTo((c.x[NP - 1] + c.x[0]) / 2, (c.y[NP - 1] + c.y[0]) / 2);
        for (let i = 0; i < NP; i++) { const j = (i + 1) % NP; g.quadraticCurveTo(c.x[i], c.y[i], (c.x[i] + c.x[j]) / 2, (c.y[i] + c.y[j]) / 2); }
        g.closePath();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if ((L.p.count | 0) !== n) { n = L.p.count | 0; gk = -1; }
        // behaviour: crouch, hop, blink
        for (let k = 0; k < n; k++) {
          const c = all[k];
          c.timer -= d; c.blink -= d; if (c.blink < -0.12) c.blink = 2 + rnd() * 3;
          c.stretch = Math.max(0, c.stretch - d * 3);
          if (c.crouch >= 0) {
            c.crouch += d;
            if (c.crouch > 0.2) {
              c.crouch = -1; c.stretch = 1;
              const tx = c.target >= 0 ? c.target : (hover ? mx : c.cx + (rnd() - 0.5) * 300);
              c.dir = Math.max(-1, Math.min(1, (tx - c.cx) / 160));
              if (c.cx < 80) c.dir = Math.abs(c.dir) + 0.3; if (c.cx > W - 80) c.dir = -Math.abs(c.dir) - 0.3;
              c.target = -1;
              const v = L.p.hop * (0.8 + rnd() * 0.35);
              for (let i = 0; i < NP; i++) { c.vy[i] -= v; c.vx[i] += c.dir * v * 0.45; }
              c.timer = 0.9 + rnd() * 1.6;
            }
          } else if (c.timer <= 0 && c.ground && gk !== k) c.crouch = 0;
          const p = c.crouch >= 0 ? Math.min(1, c.crouch / 0.2) : 0;
          c.sx = 1 + 0.22 * p - 0.12 * c.stretch; c.sy = 1 - 0.3 * p + 0.25 * c.stretch;
        }
        const SUB = 4, h = d / SUB, alpha = L.p.stiff, G = L.p.grav;
        for (let s = 0; s < SUB; s++) {
          for (let k = 0; k < n; k++) {
            const c = all[k];
            let cx = 0, cy = 0;
            for (let i = 0; i < NP; i++) { c.vy[i] += G * h; c.x[i] += c.vx[i] * h; c.y[i] += c.vy[i] * h; cx += c.x[i]; cy += c.y[i]; }
            cx /= NP; cy /= NP;
            let A = 0, B = 0;
            for (let i = 0; i < NP; i++) { const rx = c.x[i] - cx, ry = c.y[i] - cy; A += c.qx[i] * ry - c.qy[i] * rx; B += c.qx[i] * rx + c.qy[i] * ry; }
            const th = Math.atan2(A, B) * (gk === k ? 1 : 0.9), co = Math.cos(th), si = Math.sin(th);
            c.th = th; c.cx = cx; c.cy = cy;
            for (let i = 0; i < NP; i++) {
              const qx = c.qx[i] * c.sx, qy = c.qy[i] * c.sy, gx = cx + co * qx - si * qy, gy = cy + si * qx + co * qy;
              const dx = (gx - c.x[i]) * alpha, dy = (gy - c.y[i]) * alpha;
              c.x[i] += dx; c.y[i] += dy; c.vx[i] += dx / h; c.vy[i] += dy / h;
            }
          }
          if (gk >= 0 && gk < n) {
            const c = all[gk], nx = c.x[gi] + (mx - c.x[gi]) * 0.5, ny = c.y[gi] + (my - c.y[gi]) * 0.5;
            c.vx[gi] = Math.max(-1800, Math.min(1800, (nx - c.x[gi]) / h)); c.vy[gi] = Math.max(-1800, Math.min(1800, (ny - c.y[gi]) / h));
            c.x[gi] = nx; c.y[gi] = ny;
          }
          // other bodies push points out, then walls and floor
          for (let k = 0; k < n; k++) {
            const c = all[k];
            c.ground = false;
            for (let i = 0; i < NP; i++) {
              for (let j = 0; j < n; j++) {
                if (j === k) continue;
                const o = all[j], dx = c.x[i] - o.cx, dy = c.y[i] - o.cy, dd = Math.hypot(dx, dy), rr = o.R * 0.92;
                if (dd < rr && dd > 1e-3) { const push = (rr - dd) * 0.5; c.x[i] += dx / dd * push; c.y[i] += dy / dd * push; c.vx[i] += dx / dd * push / h * 0.5; c.vy[i] += dy / dd * push / h * 0.5; }
              }
              if (c.y[i] > FLOOR) { c.y[i] = FLOOR; if (c.vy[i] > 0) c.vy[i] *= -0.15; c.vx[i] *= 0.9; c.ground = true; }
              if (c.y[i] < 4) { c.y[i] = 4; if (c.vy[i] < 0) c.vy[i] *= -0.3; }
              if (c.x[i] < 4) { c.x[i] = 4; if (c.vx[i] < 0) c.vx[i] *= -0.4; }
              if (c.x[i] > W - 4) { c.x[i] = W - 4; if (c.vx[i] > 0) c.vx[i] *= -0.4; }
            }
          }
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.strokeStyle = C.cream; g.globalAlpha = 0.25; g.lineWidth = 2; g.beginPath(); g.moveTo(0, FLOOR + 1); g.lineTo(W, FLOOR + 1); g.stroke();
        for (let k = 0; k < n; k++) {
          const c = all[k], hgt = Math.max(0, FLOOR - c.cy - c.R), sw = c.R * (1.1 - Math.min(0.6, hgt / 300));
          g.globalAlpha = 0.25 * (1 - Math.min(0.8, hgt / 250)); g.fillStyle = c.col;
          g.beginPath(); g.ellipse(c.cx, FLOOR + 6, sw, 5, 0, 0, 7); g.fill();
        }
        g.globalAlpha = 1;
        for (let k = 0; k < n; k++) {
          const c = all[k], co = Math.cos(c.th), si = Math.sin(c.th), R = c.R;
          path(c); g.fillStyle = c.col; g.globalAlpha = 0.9; g.fill(); g.globalAlpha = 1;
          g.strokeStyle = C.cream; g.globalAlpha = 0.35; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1;
          const tf = (u, v) => [c.cx + co * u * c.sx - si * v * c.sy, c.cy + si * u * c.sx + co * v * c.sy];
          const [hx, hy] = tf(-R * 0.45, -R * 0.5);
          g.fillStyle = C.cream; g.globalAlpha = 0.35; g.beginPath(); g.ellipse(hx, hy, R * 0.16, R * 0.08, c.th - 0.6, 0, 7); g.fill(); g.globalAlpha = 1;
          const lx = hover ? mx : c.cx + c.dir * 100, ly = hover ? my : c.cy;
          for (const side of [-1, 1]) {
            const [ex, ey] = tf(side * R * 0.36, -R * 0.12), er = R * 0.22;
            const ax = lx - ex, ay = ly - ey, al = Math.hypot(ax, ay) || 1, off = Math.min(er * 0.5, al * 0.1);
            g.fillStyle = C.cream; g.beginPath(); g.ellipse(ex, ey, er, c.blink < 0 ? er * 0.12 : er, c.th, 0, 7); g.fill();
            if (c.blink >= 0) { g.fillStyle = C.bg; g.beginPath(); g.arc(ex + ax / al * off, ey + ay / al * off, er * 0.5, 0, 7); g.fill(); }
          }
          const [mxx, myy] = tf(0, R * 0.32);
          g.strokeStyle = C.bg; g.fillStyle = C.bg; g.lineWidth = 3; g.lineCap = 'round';
          if (gk === k) { g.beginPath(); g.ellipse(mxx, myy, R * 0.12, R * 0.16, c.th, 0, 7); g.fill(); }
          else { g.beginPath(); g.arc(mxx, myy - R * 0.1, R * 0.16, c.th + 0.5, c.th + Math.PI - 0.5); g.stroke(); }
        }
        hint(g, 'grab and fling a critter, or click the floor');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'poke-spider-web', title: 'Pluck and tear a spider web', aka: 'orb web, Verlet web, tearable threads, pluckable strings, spider and flies', tool: 'Canvas 2D + Verlet integration', runs: 'CPU',
    notice: 'An orb web of spokes and spiral threads trembles in the wind while flies hit it and a spider runs out to fetch them. Every crossing is a Verlet point and every thread a pre-tensioned constraint that turns coral as it stretches and snaps past its strength. Grab the web to pluck it or pull until threads tear, and click open space to toss in a fly; a torn web is spun again a few seconds later.',
    use: 'nature explainers, Halloween motion, tension and strain visuals, game props',
    params: [
      { key: 'taut', label: 'Tautness', min: 0, max: 0.2, step: 0.01, value: 0.08 },
      { key: 'strength', label: 'Thread strength', min: 1.3, max: 3, step: 0.05, value: 1.8 },
      { key: 'flies', label: 'Flies per minute', min: 0, max: 40, step: 1, value: 12 },
      { key: 'wind', label: 'Wind', min: 0, max: 1, step: 0.05, value: 0.3 },
    ],
    prompt: 'An orb spider web of radial spokes and spiral threads, tautness {taut}, threads that snap past {strength} times their length, flies hitting it at {flies} per minute and a spider running out to fetch them, wind {wind}, stretched threads glowing coral, Verlet physics, fine cream lines on a near-black background.',
    controls: [{ label: 'Spin a new web', fn: L => { if (L.rebuild) L.rebuild(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const S = 14, RN = 8, MN = 1 + S * RN + S + 2, MC = S * (RN * 2 + 2) + 4, MF = 4, CX = 320, CY = 172, rnd = EX.rng(5);
      const px = new Float32Array(MN), py = new Float32Array(MN), ox = new Float32Array(MN), oy = new Float32Array(MN), inv = new Float32Array(MN);
      const ca = new Int16Array(MC), cb = new Int16Array(MC), cl = new Float32Array(MC), c0 = new Float32Array(MC), radial = new Uint8Array(MC), alive = new Uint8Array(MC);
      const fn = new Int16Array(MF), fp = new Float32Array(MF), fx = new Float32Array(MF), fy = new Float32Array(MF), fon = new Uint8Array(MF);
      let nn = 0, nc = 0, bT = 0, lastTear = -1, grab = -1, grabInv = 1, mx = 0, my = 0, time = 0, spawn = 1, sx = CX, sy = CY, target = -1, eat = 0;
      const id = (r, s) => 1 + (r - 1) * S + ((s + S) % S);
      const con = (a, b, rad) => { ca[nc] = a; cb[nc] = b; c0[nc] = Math.hypot(px[b] - px[a], py[b] - py[a]); cl[nc] = c0[nc] * (1 - bT); radial[nc] = rad; alive[nc] = 1; nc++; };
      const step = (h, wind) => {
        for (let i = 0; i < nn; i++) {
          if (inv[i] === 0) continue;
          const vx = (px[i] - ox[i]) * 0.994, vy = (py[i] - oy[i]) * 0.994;
          ox[i] = px[i]; oy[i] = py[i];
          px[i] += vx + wind * h * h; py[i] += vy + 160 * h * h;
        }
        if (grab >= 0) { ox[grab] = px[grab]; oy[grab] = py[grab]; px[grab] += (mx - px[grab]) * 0.5; py[grab] += (my - py[grab]) * 0.5; }
        for (let it = 0; it < 10; it++) {
          for (let c = 0; c < nc; c++) {
            if (!alive[c]) continue;
            const a = ca[c], b = cb[c], dx = px[b] - px[a], dy = py[b] - py[a], dd = Math.hypot(dx, dy) || 1e-6;
            if (dd <= cl[c]) continue;
            const w = inv[a] + inv[b]; if (!w) continue;
            const k = (dd - cl[c]) / dd / w * 0.9;
            px[a] += dx * k * inv[a]; py[a] += dy * k * inv[a]; px[b] -= dx * k * inv[b]; py[b] -= dy * k * inv[b];
          }
        }
      };
      const build = () => {
        bT = L.p.taut; nn = 0; nc = 0; lastTear = -1; grab = -1; target = -1; fon.fill(0);
        px[0] = CX; py[0] = CY; inv[0] = 1; nn = 1;
        for (let r = 1; r <= RN; r++) for (let s = 0; s < S; s++) {
          const a = s / S * Math.PI * 2 + 0.1, rad = r * 19 * (1 + 0.07 * Math.sin(s * 1.7 + r * 0.9));
          px[nn] = CX + Math.cos(a) * rad * 1.5; py[nn] = CY + Math.sin(a) * rad; inv[nn] = 1; nn++;
        }
        for (let s = 0; s < S; s++) {
          const a = s / S * Math.PI * 2 + 0.1, dx = Math.cos(a), dy = Math.sin(a);
          const tt = Math.min(dx ? ((dx > 0 ? W - 6 : 6) - CX) / dx : 1e9, dy ? ((dy > 0 ? H - 6 : 6) - CY) / dy : 1e9);
          px[nn] = CX + dx * tt; py[nn] = CY + dy * tt; inv[nn] = 0; nn++;
        }
        for (let i = 0; i < nn; i++) { ox[i] = px[i]; oy[i] = py[i]; }
        for (let s = 0; s < S; s++) {
          con(0, id(1, s), 1);
          for (let r = 1; r < RN; r++) con(id(r, s), id(r + 1, s), 1);
          con(id(RN, s), 1 + RN * S + s, 1);
          for (let r = 1; r <= RN; r++) con(id(r, s), id(r, s + 1), 0);
        }
        // let the new web sag under gravity, then measure strain from that rest shape
        for (let k = 0; k < 240; k++) step(1 / 180, 0);
        for (let i = 0; i < nn; i++) { ox[i] = px[i]; oy[i] = py[i]; }
        for (let c = 0; c < nc; c++) c0[c] = Math.max(cl[c], Math.hypot(px[cb[c]] - px[ca[c]], py[cb[c]] - py[ca[c]]));
      };
      L.rebuild = build;
      build();
      const toss = (x0, y0, node) => { for (let f = 0; f < MF; f++) if (!fon[f]) { fon[f] = 1; fp[f] = 0; fx[f] = x0; fy[f] = y0; fn[f] = node; return; } };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y;
        stage.setPointerCapture(e.pointerId);
        let best = 24 * 24, near = 1, nb = 1e9;
        for (let i = 0; i < nn; i++) {
          const d2 = (px[i] - x) ** 2 + (py[i] - y) ** 2;
          if (inv[i] > 0 && d2 < best) { best = d2; grab = i; }
          if (inv[i] > 0 && d2 < nb) { nb = d2; near = i; }
        }
        if (grab >= 0) { grabInv = inv[grab]; inv[grab] = 0; } else toss(x, y, near);
      });
      stage.addEventListener('pointermove', e => { const p = at(stage, e); mx = p[0]; my = p[1]; });
      const up = () => { if (grab >= 0) inv[grab] = grabInv; grab = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if (L.p.taut !== bT || (lastTear >= 0 && time - lastTear > 7 && grab < 0)) build();
        spawn -= d * L.p.flies / 60;
        if (spawn <= 0) { spawn += 1; const a = rnd() * Math.PI * 2; toss(CX + Math.cos(a) * 420, CY + Math.sin(a) * 260, 1 + Math.floor(rnd() * S * RN)); }
        // flies fly in, stick and buzz
        for (let f = 0; f < MF; f++) {
          if (!fon[f]) continue;
          const n = fn[f];
          if (fp[f] < 1) {
            fp[f] += d / 0.6;
            if (fp[f] >= 1) { ox[n] -= (px[n] - fx[f]) * 0.02; oy[n] -= (py[n] - fy[f]) * 0.02; }
          } else { px[n] += (rnd() - 0.5) * 1.6; py[n] += (rnd() - 0.5) * 1.6; }
        }
        const SUB = 3, h = d / SUB, wind = L.p.wind * 220 * (EX.noise(time * 0.5, 8.3) * 2 - 0.6), strong = L.p.strength;
        for (let s = 0; s < SUB; s++) step(h, wind);
        // spider: fetch the first stuck fly, eat it, then go home to the hub
        if (target < 0) for (let f = 0; f < MF; f++) if (fon[f] && fp[f] >= 1) { target = f; break; }
        const tx = target >= 0 ? px[fn[target]] : px[0], ty = target >= 0 ? py[fn[target]] : py[0];
        const ddx = tx - sx, ddy = ty - sy, dl = Math.hypot(ddx, ddy), sp = 190 * d;
        if (dl > sp) { sx += ddx / dl * sp; sy += ddy / dl * sp; } else { sx = tx; sy = ty; }
        if (target >= 0 && dl < 4) { eat += d; if (eat > 0.5) { fon[target] = 0; target = -1; eat = 0; } }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.lineCap = 'round';
        for (let c = 0; c < nc; c++) {
          if (!alive[c]) continue;
          const a = ca[c], b = cb[c], dd = Math.hypot(px[b] - px[a], py[b] - py[a]), str = dd / c0[c];
          if (str > strong) { alive[c] = 0; lastTear = time; continue; }
          const hot = Math.max(0, Math.min(1, (str - 1.05) / (strong - 1.05)));
          g.strokeStyle = hot > 0.25 ? C.coral : C.cream; g.globalAlpha = 0.4 + 0.5 * hot; g.lineWidth = radial[c] ? 1.4 : 1;
          g.beginPath(); g.moveTo(px[a], py[a]); g.lineTo(px[b], py[b]); g.stroke();
        }
        g.globalAlpha = 0.7; g.fillStyle = C.cyan;
        for (let i = 3; i < 1 + S * RN; i += 5) { g.beginPath(); g.arc(px[i], py[i], 1.8, 0, 7); g.fill(); }
        g.globalAlpha = 1;
        for (let f = 0; f < MF; f++) {
          if (!fon[f]) continue;
          const n = fn[f], p = Math.min(1, fp[f]), x = fx[f] + (px[n] - fx[f]) * p + (p < 1 ? Math.sin(time * 30 + f) * 6 : 0), y = fy[f] + (py[n] - fy[f]) * p;
          const flap = Math.sin(time * 60 + f) * 3;
          g.fillStyle = C.cream; g.globalAlpha = 0.6;
          g.beginPath(); g.ellipse(x - 4, y - 4 - flap, 5, 2.5, -0.5, 0, 7); g.ellipse(x + 4, y - 4 - flap, 5, 2.5, 0.5, 0, 7); g.fill();
          g.globalAlpha = 1; g.fillStyle = C.amber; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
        }
        g.strokeStyle = C.violet; g.lineWidth = 2;
        for (let l = 0; l < 8; l++) {
          const side = l < 4 ? -1 : 1, a = (l % 4 - 1.5) * 0.5 + Math.sin(time * 14 + l) * (dl > 1 ? 0.25 : 0.05);
          const kx = sx + side * Math.cos(a) * 9, ky = sy + Math.sin(a) * 9 - 4;
          g.beginPath(); g.moveTo(sx, sy); g.lineTo(kx, ky); g.lineTo(sx + side * Math.cos(a) * 15, sy + Math.sin(a) * 15 + 3); g.stroke();
        }
        g.fillStyle = C.violet; g.beginPath(); g.arc(sx, sy, 6, 0, 7); g.fill(); g.beginPath(); g.arc(sx, sy - 7, 3.5, 0, 7); g.fill();
        if (grab >= 0) { g.strokeStyle = C.coral; g.lineWidth = 2; g.beginPath(); g.arc(px[grab], py[grab], 8, 0, 7); g.stroke(); }
        hint(g, lastTear >= 0 ? 'torn! a new web is spun soon' : 'pull the web, or click to toss in a fly');
      };
    },
  });
})();
