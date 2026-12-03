/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground microscope toys: cells that divide when you tap them and bacteria that run and tumble toward food you drop (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  const dish = g => {
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.07; g.strokeStyle = C.cyan; g.lineWidth = 1;
    for (let x = 20; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 20; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.globalAlpha = 1;
  };

  EX.add({
    cat: 'play', id: 'w4microbe-mitosis', title: 'Tap a cell to divide it', aka: 'Mitosis toy, cell division, dividing cells, chromosomes split, petri dish cells',
    tool: 'Canvas 2D', runs: 'CPU',
    notice: 'Round cells drift in a petri dish and now and then one divides: its chromosomes line up across the middle, pull apart to the poles and the cell pinches into two daughters. Each cell is a soft circle that pushes its neighbours away, and a division is a timed animation that ends by swapping one cell for two smaller ones that then grow. Tap a cell to make it divide, or drag through the dish to stir the cells.',
    use: 'science explainers, biology lessons, playful loading screens',
    params: [
      { key: 'speed', label: 'Division speed', min: 0.2, max: 2, step: 0.05, value: 1.2 },
      { key: 'size', label: 'Adult cell size', unit: 'px', min: 20, max: 50, step: 1, value: 34 },
      { key: 'cap', label: 'Max cells', min: 6, max: 60, step: 1, value: 30 },
      { key: 'auto', label: 'Divisions per minute', min: 0, max: 60, step: 1, value: 24 },
    ],
    prompt: 'A petri dish seen through a microscope where round translucent cells drift and divide by mitosis, chromosomes lining up then pulling apart and the cell pinching in two, division speed {speed}, adult cell size {size}, at most {cap} cells, about {auto} divisions per minute, flat vector style in cyan, coral and cream on a near-black background.',
    controls: [{ label: 'Clear dish', fn: L => { if (L.reset) L.reset(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const M = 64;
      const x = new Float32Array(M), y = new Float32Array(M), vx = new Float32Array(M), vy = new Float32Array(M), r = new Float32Array(M), ph = new Float32Array(M), ang = new Float32Array(M), col = new Uint8Array(M), seed = new Float32Array(M);
      const COLS = [C.cyan, C.coral, C.green, C.violet, C.amber];
      let n = 0, mx = -999, my = -999, pmx = 0, pmy = 0, down = false, autoT = 0, time = 0;
      const addCell = (px, py, pr, c) => { if (n >= M) return -1; x[n] = px; y[n] = py; vx[n] = 0; vy[n] = 0; r[n] = pr; ph[n] = 0; ang[n] = 0; col[n] = c; seed[n] = Math.random() * 6.28; return n++; };
      const reset = () => { n = 0; for (let i = 0; i < 3; i++) addCell(200 + i * 120, 150 + (i % 2) * 60, L.p.size, i); };
      L.reset = reset; reset(); ph[0] = 0.001; ang[0] = 0.6;
      const startDiv = i => { if (ph[i] > 0 || n >= Math.min(M, L.p.cap)) return; ph[i] = 0.001; ang[i] = Math.random() * Math.PI; };
      stage.addEventListener('pointerdown', e => {
        const [px, py] = at(stage, e); mx = pmx = px; my = pmy = py; down = true; stage.setPointerCapture(e.pointerId);
        for (let i = 0; i < n; i++) if ((x[i] - px) ** 2 + (y[i] - py) ** 2 < r[i] * r[i] * 1.2) { startDiv(i); break; }
      });
      stage.addEventListener('pointermove', e => { const [px, py] = at(stage, e); mx = px; my = py; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        const cap = Math.min(M, L.p.cap | 0), adult = L.p.size;
        autoT += d * L.p.auto / 60;
        if (autoT >= 1) { autoT -= 1; const i = Math.floor(Math.random() * n); if (n > 0 && r[i] > adult * 0.75) startDiv(i); }
        if (n < 2) startDiv(0);
        const sx = (mx - pmx) / Math.max(d, 1e-3), sy = (my - pmy) / Math.max(d, 1e-3); pmx = mx; pmy = my;
        for (let i = 0; i < n; i++) {
          if (ph[i] > 0) {
            ph[i] += d * L.p.speed * 0.5;
            if (ph[i] >= 1) {
              if (n < cap) {
                const ca = Math.cos(ang[i]), sa = Math.sin(ang[i]), nr = r[i] * 0.72, s = r[i] * 0.55;
                const j = addCell(x[i] - ca * s, y[i] - sa * s, nr, col[i]);
                if (j >= 0) { vx[j] = -ca * 40; vy[j] = -sa * 40; }
                x[i] += ca * s; y[i] += sa * s; r[i] = nr; vx[i] = ca * 40; vy[i] = sa * 40;
              }
              ph[i] = 0;
            }
          } else if (r[i] < adult) r[i] += d * 4;
          else r[i] += (adult - r[i]) * Math.min(1, d * 2);
          vx[i] += Math.cos(time * 0.7 + seed[i]) * 6 * d; vy[i] += Math.sin(time * 0.9 + seed[i] * 1.7) * 6 * d;
          if (down) {
            const dx = x[i] - mx, dy = y[i] - my, dd = dx * dx + dy * dy, rr = r[i] + 40;
            if (dd < rr * rr) { vx[i] += sx * d * 3; vy[i] += sy * d * 3; }
          }
        }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const dx = x[j] - x[i], dy = y[j] - y[i], dd = Math.sqrt(dx * dx + dy * dy) + 1e-3, m = (r[i] + r[j]) * 0.95;
          if (dd < m) { const f = (m - dd) * 6 * d / dd; vx[i] -= dx * f * 8; vy[i] -= dy * f * 8; vx[j] += dx * f * 8; vy[j] += dy * f * 8; }
        }
        for (let i = 0; i < n; i++) {
          vx[i] *= Math.exp(-d * 2.5); vy[i] *= Math.exp(-d * 2.5);
          const sp = Math.hypot(vx[i], vy[i]); if (sp > 400) { vx[i] *= 400 / sp; vy[i] *= 400 / sp; }
          x[i] += vx[i] * d; y[i] += vy[i] * d;
          if (x[i] < r[i]) { x[i] = r[i]; vx[i] = Math.abs(vx[i]); } if (x[i] > W - r[i]) { x[i] = W - r[i]; vx[i] = -Math.abs(vx[i]); }
          if (y[i] < r[i]) { y[i] = r[i]; vy[i] = Math.abs(vy[i]); } if (y[i] > H - r[i]) { y[i] = H - r[i]; vy[i] = -Math.abs(vy[i]); }
        }
        dish(g);
        for (let i = 0; i < n; i++) {
          const p = ph[i], c = COLS[col[i] % COLS.length];
          const pinch = p > 0.45 ? Math.min(1, (p - 0.45) / 0.55) : 0;
          const ca = Math.cos(ang[i]), sa = Math.sin(ang[i]);
          const s = r[i] * 0.55 * pinch, lr = r[i] * (1 - 0.2 * pinch);
          const wob = 1 + 0.04 * Math.sin(time * 3 + seed[i]);
          g.globalAlpha = 0.22; g.fillStyle = c;
          g.beginPath(); g.arc(x[i] + ca * s, y[i] + sa * s, lr * wob, 0, 6.29); g.arc(x[i] - ca * s, y[i] - sa * s, lr * wob, 0, 6.29); g.fill();
          g.globalAlpha = 0.9; g.strokeStyle = c; g.lineWidth = 2.5;
          g.beginPath(); g.arc(x[i] + ca * s, y[i] + sa * s, lr * wob, 0, 6.29); g.stroke();
          if (s > 0) { g.beginPath(); g.arc(x[i] - ca * s, y[i] - sa * s, lr * wob, 0, 6.29); g.stroke(); }
          if (p <= 0) {
            g.globalAlpha = 0.35; g.fillStyle = C.cream;
            g.beginPath(); g.arc(x[i], y[i], r[i] * 0.38, 0, 6.29); g.fill();
            g.globalAlpha = 0.7; g.fillStyle = c; g.beginPath(); g.arc(x[i] + r[i] * 0.1, y[i] - r[i] * 0.08, r[i] * 0.12, 0, 6.29); g.fill();
          } else {
            const sep = p < 0.4 ? 0 : Math.min(1, (p - 0.4) / 0.4) * r[i] * 0.75;
            const gather = Math.min(1, p / 0.3);
            g.strokeStyle = C.cream; g.lineWidth = 3; g.lineCap = 'round';
            for (let k = 0; k < 4; k++) {
              const off = (k - 1.5) * r[i] * 0.2, jitter = (1 - gather) * Math.sin(seed[i] * 7 + k * 2.3) * r[i] * 0.3;
              for (let side = -1; side <= 1; side += 2) {
                const along = side * (sep + 2) + jitter, bx = x[i] + ca * along - sa * off, by = y[i] + sa * along + ca * off;
                g.globalAlpha = 0.9; g.beginPath(); g.moveTo(bx - ca * 4, by - sa * 4); g.lineTo(bx + ca * 4, by + sa * 4); g.stroke();
                if (sep > 0) { g.globalAlpha = 0.25; g.lineWidth = 1; g.beginPath(); g.moveTo(bx, by); g.lineTo(x[i] + ca * side * (r[i] * 0.95), y[i] + sa * side * (r[i] * 0.95)); g.stroke(); g.lineWidth = 3; }
              }
            }
          }
        }
        g.globalAlpha = 1;
        g.fillStyle = C.cream; g.globalAlpha = 0.6; g.font = '17px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'top';
        g.fillText(n + ' cells', W - 14, 12); g.globalAlpha = 1;
        hint(g, 'tap a cell to divide it, drag to stir');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4microbe-run-tumble', title: 'Bacteria that run and tumble to food', aka: 'Run and tumble, bacterial chemotaxis, E. coli swimming, flagella, biased random walk',
    tool: 'Canvas 2D', runs: 'CPU',
    notice: 'Rod shaped bacteria swim on wiggling tails and slowly crowd around drops of sugar, even though none of them can see where the sugar is. Each one only remembers whether the taste got stronger in the last moment: if it did, it keeps running straight, and if not, it tumbles to a random new heading. Click or drag to drop sugar and watch the swarm find it and eat it up.',
    use: 'science explainers, emergent behaviour demos, playful backgrounds',
    params: [
      { key: 'count', label: 'Bacteria', min: 10, max: 200, step: 1, value: 90 },
      { key: 'speed', label: 'Swim speed', unit: 'px/s', min: 20, max: 140, step: 1, value: 70 },
      { key: 'sense', label: 'Smell memory', min: 0, max: 1, step: 0.05, value: 0.8 },
      { key: 'tumble', label: 'Tumbles per second', min: 0.2, max: 4, step: 0.1, value: 1.2 },
    ],
    prompt: 'Rod shaped bacteria with wiggling flagella swimming by run and tumble chemotaxis toward glowing drops of sugar on a microscope slide, {count} bacteria, swim speed {speed}, smell memory {sense}, {tumble} tumbles per second when the taste gets weaker, flat vector style in cream, cyan and amber on a near-black background.',
    controls: [{ label: 'Drop sugar at random', fn: L => { if (L.drop) L.drop(40 + Math.random() * 560, 40 + Math.random() * 260); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const M = 200, F = 8;
      const x = new Float32Array(M), y = new Float32Array(M), a = new Float32Array(M), mem = new Float32Array(M), tum = new Float32Array(M), ph = new Float32Array(M), spin = new Float32Array(M);
      const fx = new Float32Array(F), fy = new Float32Array(F), fa = new Float32Array(F);
      for (let i = 0; i < M; i++) { x[i] = Math.random() * W; y[i] = Math.random() * H; a[i] = Math.random() * 6.28; ph[i] = Math.random() * 6.28; }
      let nf = 0, down = false, lx = 0, ly = 0, autoT = 2;
      const drop = (px, py) => {
        let k = nf;
        if (nf >= F) { k = 0; for (let i = 1; i < F; i++) if (fa[i] < fa[k]) k = i; } else nf++;
        fx[k] = px; fy[k] = py; fa[k] = 1;
      };
      L.drop = drop;
      drop(470, 120);
      const conc = (px, py) => {
        let c = 0;
        for (let k = 0; k < nf; k++) { const dx = px - fx[k], dy = py - fy[k]; c += fa[k] * Math.exp(-(dx * dx + dy * dy) / 18000); }
        return c;
      };
      stage.addEventListener('pointerdown', e => { const [px, py] = at(stage, e); drop(px, py); lx = px; ly = py; down = true; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => {
        if (!down) return; const [px, py] = at(stage, e);
        if ((px - lx) ** 2 + (py - ly) ** 2 > 70 * 70) { drop(px, py); lx = px; ly = py; }
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        const n = Math.min(M, L.p.count | 0), sp = L.p.speed, keep = Math.exp(-d * (1 - L.p.sense * 0.9) * 8);
        autoT -= d;
        if (autoT <= 0) { autoT = 5; let live = 0; for (let k = 0; k < nf; k++) if (fa[k] > 0.05) live++; if (live < 2) drop(60 + Math.random() * 520, 50 + Math.random() * 240); }
        for (let i = 0; i < n; i++) {
          const c = conc(x[i], y[i]);
          const grad = c - mem[i];
          mem[i] = mem[i] * keep + c * (1 - keep);
          if (tum[i] > 0) { tum[i] -= d; a[i] += spin[i] * d; ph[i] += d * 8; continue; }
          const rate = L.p.tumble * (grad > 0.0005 ? 0.15 : 1);
          if (Math.random() < rate * d) { tum[i] = 0.15 + Math.random() * 0.2; spin[i] = (Math.random() - 0.5) * 30; continue; }
          a[i] += (Math.random() - 0.5) * 1.2 * d;
          x[i] += Math.cos(a[i]) * sp * d; y[i] += Math.sin(a[i]) * sp * d; ph[i] += d * (10 + sp * 0.15);
          if (x[i] < 4) { x[i] = 4; a[i] = Math.PI - a[i]; } if (x[i] > W - 4) { x[i] = W - 4; a[i] = Math.PI - a[i]; }
          if (y[i] < 4) { y[i] = 4; a[i] = -a[i]; } if (y[i] > H - 4) { y[i] = H - 4; a[i] = -a[i]; }
          for (let k = 0; k < nf; k++) {
            if (fa[k] <= 0) continue;
            const dx = x[i] - fx[k], dy = y[i] - fy[k];
            if (dx * dx + dy * dy < 900 * fa[k] + 100) fa[k] = Math.max(0, fa[k] - d * 0.012);
          }
        }
        dish(g);
        for (let k = 0; k < nf; k++) {
          if (fa[k] <= 0.01) continue;
          const rad = 14 + 40 * fa[k];
          for (let ring = 3; ring >= 1; ring--) { g.globalAlpha = 0.07 * fa[k] * (4 - ring); g.fillStyle = C.amber; g.beginPath(); g.arc(fx[k], fy[k], rad * ring * 0.8, 0, 6.29); g.fill(); }
          g.globalAlpha = 0.8 * fa[k] + 0.2; g.fillStyle = C.amber; g.beginPath(); g.arc(fx[k], fy[k], 4 + 8 * fa[k], 0, 6.29); g.fill();
        }
        g.lineCap = 'round';
        for (let i = 0; i < n; i++) {
          const ca = Math.cos(a[i]), sa = Math.sin(a[i]), tumbling = tum[i] > 0;
          const tx = x[i] - ca * 7, ty = y[i] - sa * 7;
          g.globalAlpha = 0.55; g.strokeStyle = C.cyan; g.lineWidth = 1.2; g.beginPath(); g.moveTo(tx, ty);
          for (let s = 1; s <= 6; s++) {
            const w = Math.sin(ph[i] - s * 1.1) * (tumbling ? 4 : 2.5) * (s / 6 + 0.3);
            g.lineTo(tx - ca * s * 3 - sa * w, ty - sa * s * 3 + ca * w);
          }
          g.stroke();
          g.globalAlpha = 0.95; g.strokeStyle = tumbling ? C.coral : C.cream; g.lineWidth = 5.5;
          g.beginPath(); g.moveTo(x[i] - ca * 6, y[i] - sa * 6); g.lineTo(x[i] + ca * 6, y[i] + sa * 6); g.stroke();
        }
        g.globalAlpha = 1;
        hint(g, 'click or drag to drop sugar');
      };
    },
  });

})();
