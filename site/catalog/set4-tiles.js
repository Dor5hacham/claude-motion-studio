/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Tiling and pattern toys for the Playground: spring Truchet pipes, a hex grid of flipping tiles and an Escher edge bender (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Stage pixel position of a pointer event. */
  const pos = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.font = '600 16px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = C.cream; g.globalAlpha = 0.55; g.fillText(s, 12, H - 12); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'tile-truchet-pipes', title: 'Truchet pipe rerouter', aka: 'Truchet tiles, connected paths, union-find, spring rotation, maze pipes',
    tool: 'Canvas 2D + union-find over tile edges', runs: 'CPU',
    notice: 'Each square holds two quarter-circle pipes, and every closed loop or open path gets its own color, so you can see which pipes connect. A tile you touch turns a quarter turn on a spring, the paths reroute, and the colors merge or split at once. Drag across the grid to rewire it; tiles also turn by themselves.',
    use: 'puzzle game feedback, generative backgrounds, explainers on connectivity',
    params: [{ key: 'size', label: 'Tile size', min: 30, max: 80, step: 2, value: 44, unit: ' px' }, { key: 'stiff', label: 'Spring stiffness', min: 40, max: 600, step: 10, value: 220 }, { key: 'auto', label: 'Auto turns', min: 0, max: 10, step: 0.5, value: 3, unit: ' /s' }],
    prompt: 'A grid of Truchet tiles at {size} tile size, each with two quarter-circle pipes; touched tiles turn a quarter turn on a spring of stiffness {stiff}, connected paths share a color and recolor live as they merge and split, random turns at {auto}, flowing dashes along the pipes, dark background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const pal = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream];
      let size = 0, cols = 0, rows = 0, ox = 0, oy = 0;
      let ang = new Float32Array(0), vel = new Float32Array(0), tgt = new Float32Array(0), typ = new Uint8Array(0), par = new Int32Array(0), cnt = new Int32Array(0);
      const rnd = EX.rng(11);
      const build = () => {
        size = L.p.size; cols = Math.ceil(W / size); rows = Math.ceil(H / size);
        ox = (W - cols * size) / 2; oy = (H - rows * size) / 2;
        const n = cols * rows;
        ang = new Float32Array(n); vel = new Float32Array(n); tgt = new Float32Array(n); typ = new Uint8Array(n);
        for (let i = 0; i < n; i++) { typ[i] = rnd() < 0.5 ? 1 : 0; tgt[i] = ang[i] = typ[i] * Math.PI / 2; }
        const m = cols * (rows + 1) + (cols + 1) * rows;
        par = new Int32Array(m); cnt = new Int32Array(m);
      };
      const find = a => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
      const uni = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
      const hE = (i, j) => j * cols + i, vE = (i, j) => cols * (rows + 1) + j * (cols + 1) + i;
      const solve = () => {
        for (let k = 0; k < par.length; k++) { par[k] = k; cnt[k] = 0; }
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          const top = hE(i, j), bot = hE(i, j + 1), lef = vE(i, j), rig = vE(i + 1, j);
          if (typ[j * cols + i] === 0) { uni(top, lef); uni(bot, rig); } else { uni(top, rig); uni(bot, lef); }
        }
        for (let k = 0; k < par.length; k++) cnt[find(k)]++;
      };
      const flip = (i, dir) => { tgt[i] += dir * Math.PI / 2; typ[i] ^= 1; vel[i] += dir * 4; dirty = true; };
      let dirty = true, last = -1, down = false, autoT = 0, mx = -99, my = -99;
      const cellAt = (x, y) => { const i = Math.floor((x - ox) / size), j = Math.floor((y - oy) / size); return i >= 0 && j >= 0 && i < cols && j < rows ? j * cols + i : -1; };
      stage.addEventListener('pointerdown', e => { down = true; stage.setPointerCapture(e.pointerId); const [x, y] = pos(stage, e); mx = x; my = y; last = cellAt(x, y); if (last >= 0) flip(last, 1); });
      stage.addEventListener('pointermove', e => { const [x, y] = pos(stage, e); mx = x; my = y; if (!down) return; const c = cellAt(x, y); if (c >= 0 && c !== last) { last = c; flip(c, rnd() < 0.5 ? 1 : -1); } });
      const up = () => { down = false; last = -1; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { mx = my = -99; });
      build();
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (L.p.size !== size) { build(); dirty = true; }
        autoT += d * L.p.auto;
        while (autoT >= 1) { autoT -= 1; flip(Math.floor(rnd() * cols * rows), rnd() < 0.5 ? 1 : -1); }
        if (dirty) { solve(); dirty = false; }
        const k = L.p.stiff, damp = 2 * Math.sqrt(k) * 0.35;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const r = size / 2, lw = Math.max(3, size * 0.16);
        g.lineCap = 'butt';
        const dash = size * 0.22;
        g.setLineDash([dash, dash * 0.7]);
        g.lineDashOffset = -t * 30;
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          const n = j * cols + i;
          vel[n] += ((tgt[n] - ang[n]) * k - vel[n] * damp) * d; ang[n] += vel[n] * d;
          const cx = ox + i * size + r, cy = oy + j * size + r;
          const top = hE(i, j), bot = hE(i, j + 1);
          const q = ((Math.round(tgt[n] / (Math.PI / 2)) % 4) + 4) % 4, flipTop = q >= 2;
          const ca = find(flipTop ? bot : top), cb = find(flipTop ? top : bot);
          const near = Math.hypot(mx - cx, my - cy) < size * 0.8;
          g.save(); g.translate(cx, cy); g.rotate(ang[n]);
          g.fillStyle = near ? 'rgba(255,255,255,0.07)' : 'rgba(29,27,58,0.35)';
          g.fillRect(-r + 1, -r + 1, size - 2, size - 2);
          for (let s = 0; s < 2; s++) {
            const root = s ? cb : ca, big = cnt[root] > 6;
            g.strokeStyle = pal[root % pal.length];
            g.globalAlpha = big ? 1 : 0.55;
            g.lineWidth = big ? lw : lw * 0.7;
            g.beginPath();
            if (s === 0) g.arc(-r, -r, r, 0, Math.PI / 2); else g.arc(r, r, r, Math.PI, Math.PI * 1.5);
            g.stroke();
          }
          g.restore();
        }
        g.setLineDash([]); g.globalAlpha = 1;
        g.fillStyle = 'rgba(11,11,16,0.7)'; g.fillRect(0, H - 34, 370, 34);
        hint(g, 'drag across the tiles to reroute the pipes');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'tile-hex-ripple', title: 'Hex ripple flip', aka: 'hexagon grid, flip tiles, ripple wave, two-sided tiles, card flip',
    tool: 'Canvas 2D + axial hex grid + spring flips', runs: 'CPU',
    notice: 'A honeycomb of two-sided tiles, warm on one side and cool on the other. A ring spreads out from each click until it fades at its reach, and every tile it passes flips over on a spring, so overlapping rings paint moire bands of color. Click or drag anywhere to send ripples; rings also start by themselves.',
    use: 'loading states, hero backgrounds, tactile game boards, transitions',
    params: [{ key: 'speed', label: 'Ripple speed', min: 60, max: 500, step: 10, value: 220, unit: ' px/s' }, { key: 'size', label: 'Hex size', min: 10, max: 34, step: 1, value: 18, unit: ' px' }, { key: 'flip', label: 'Flip speed', min: 2, max: 20, step: 0.5, value: 9 }, { key: 'reach', label: 'Ripple reach', min: 60, max: 740, step: 10, value: 200, unit: ' px' }],
    prompt: 'A honeycomb grid of two-sided hexagon tiles of size {size}; clicks send rings out at {speed} that travel {reach} before they fade, and each tile flips over in 3D as a ring passes, flip speed {flip}, warm coral and amber on one side, cyan and violet on the other, overlapping rings make color bands, dark background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      let size = 0, n = 0;
      let xs = new Float32Array(0), ys = new Float32Array(0), ang = new Float32Array(0), tgt = new Float32Array(0), vel = new Float32Array(0);
      const build = () => {
        size = L.p.size;
        const dx = Math.sqrt(3) * size, dy = 1.5 * size;
        const cols = Math.ceil(W / dx) + 2, rows = Math.ceil(H / dy) + 2;
        n = cols * rows;
        xs = new Float32Array(n); ys = new Float32Array(n); ang = new Float32Array(n); tgt = new Float32Array(n); vel = new Float32Array(n);
        let k = 0;
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++, k++) { xs[k] = (i - 0.5) * dx + (j % 2 ? dx / 2 : 0); ys[k] = (j - 0.5) * dy; }
      };
      /** @type {{x:number,y:number,r:number,col:number}[]} */
      const rings = [];
      const rnd = EX.rng(5);
      const send = (x, y) => { if (rings.length < 24) rings.push({ x, y, r: 0, col: rings.length }); };
      let down = false, lastSend = 0, clock = 0, autoT = 0.3;
      stage.addEventListener('pointerdown', e => { down = true; stage.setPointerCapture(e.pointerId); const [x, y] = pos(stage, e); send(x, y); lastSend = clock; });
      stage.addEventListener('pointermove', e => { if (!down || clock - lastSend < 0.12) return; const [x, y] = pos(stage, e); send(x, y); lastSend = clock; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      build();
      const hex = (rx) => {
        g.beginPath();
        for (let s = 0; s < 6; s++) { const a = Math.PI / 6 + s * Math.PI / 3; const px = Math.cos(a) * rx, py = Math.sin(a) * size * 0.92; if (s) g.lineTo(px, py); else g.moveTo(px, py); }
        g.closePath();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        clock += d;
        if (L.p.size !== size) build();
        autoT -= d;
        if (autoT <= 0) { autoT = 0.7 + rnd() * 0.9; send(60 + rnd() * (W - 120), 50 + rnd() * (H - 100)); }
        const sp = L.p.speed * d;
        for (let q = rings.length - 1; q >= 0; q--) {
          const R = rings[q], r0 = R.r, r1 = Math.min(r0 + sp, L.p.reach + 0.01);
          for (let k = 0; k < n; k++) { const dd = Math.hypot(xs[k] - R.x, ys[k] - R.y); if (dd >= r0 && dd < r1) { tgt[k] += Math.PI; vel[k] += 2; } }
          R.r = r1;
          if (R.r > L.p.reach) rings.splice(q, 1);
        }
        const kk = L.p.flip * L.p.flip, damp = 2 * L.p.flip * 0.45;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        for (let k = 0; k < n; k++) {
          vel[k] += ((tgt[k] - ang[k]) * kk - vel[k] * damp) * d; ang[k] += vel[k] * d;
          const c = Math.cos(ang[k]);
          const face = (Math.floor(ang[k] / Math.PI + 0.5) % 2 + 2) % 2;
          const shade = 0.55 + 0.45 * Math.abs(c);
          g.save(); g.translate(xs[k], ys[k]);
          hex(size * 0.92 * Math.max(0.04, Math.abs(c)));
          const yy = ys[k] / H;
          g.fillStyle = face ? (yy < 0.5 ? C.cyan : C.violet) : (yy < 0.5 ? C.amber : C.coral);
          g.globalAlpha = shade;
          g.fill();
          g.restore();
        }
        g.globalAlpha = 1;
        g.strokeStyle = C.cream; g.lineWidth = 1.5;
        for (const R of rings) { g.globalAlpha = Math.max(0, 0.5 * (1 - R.r / L.p.reach)); g.beginPath(); g.arc(R.x, R.y, R.r, 0, Math.PI * 2); g.stroke(); }
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(11,11,16,0.6)'; g.fillRect(0, H - 34, 390, 34);
        hint(g, 'click or drag anywhere to send flip ripples');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'tile-escher-edge', title: 'Escher edge bender', aka: 'Escher tiles, translation tessellation, tile morph, square to hex lattice, wallpaper group p1',
    tool: 'Canvas 2D + cubic Bezier edges on a lattice', runs: 'CPU',
    notice: 'One tile shape fills the whole plane with no gaps, like an Escher print. Each pair of opposite edges is the same S curve moved across, so any bend you give one edge fits its partner exactly. Drag the two amber handles to bend the edges, drag anywhere else to slide the pattern, and move the shear slider to morph the grid from squares to a hex-like brick lattice.',
    use: 'pattern design, brand wallpapers, math and art explainers, game floor tiles',
    params: [{ key: 'size', label: 'Tile size', min: 50, max: 120, step: 2, value: 78, unit: ' px' }, { key: 'shear', label: 'Lattice shear', min: 0, max: 0.5, step: 0.01, value: 0.5 }, { key: 'wobble', label: 'Idle wobble', min: 0, max: 0.3, step: 0.01, value: 0.12 }],
    prompt: 'An Escher-style translation tessellation of interlocking tiles at {size} tile size, each pair of opposite edges the same S-shaped Bezier curve, lattice shear {shear} from square grid to hex-like bricks, edges gently breathing with wobble {wobble}, three alternating colors with a light wave across them, dark background, draggable edge handles.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const hA = [0.3, -0.28], hB = [0.3, 0.26];
      const pan = [0, 0];
      const cols = [C.coral, C.cyan, C.amber];
      let drag = -1, lx = 0, ly = 0, s = 0, ax = 0, bx = 0, by = 0, ocx = 0, ocy = 0, mx = -999, my = -999;
      let cA = [0, 0], cB = [0, 0];
      const lattice = () => {
        s = L.p.size; ax = s; bx = L.p.shear * s; by = s * (1 - L.p.shear * 2 * (1 - Math.sqrt(3) / 2));
        const j0 = Math.round((H / 2 - by / 2 - pan[1]) / by), i0 = Math.round((W / 2 - s / 2 - pan[0] - j0 * bx) / s);
        ocx = pan[0] + i0 * ax + j0 * bx; ocy = pan[1] + j0 * by;
      };
      stage.addEventListener('pointerdown', e => {
        stage.setPointerCapture(e.pointerId);
        const [x, y] = pos(stage, e); lx = x; ly = y; lattice();
        const dA = Math.hypot(x - ocx - cA[0], y - ocy - cA[1]), dB = Math.hypot(x - ocx - ax - cB[0], y - ocy - cB[1]);
        drag = dA < 22 && dA <= dB ? 0 : dB < 22 ? 1 : 2;
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = pos(stage, e); mx = x; my = y;
        if (drag < 0) return;
        const lim = v => Math.max(-0.7, Math.min(1.2, v));
        if (drag === 0) { hA[0] = lim((x - ocx) / s); hA[1] = lim((y - ocy) / s); }
        else if (drag === 1) { hB[0] = lim((x - ocx - ax) / s); hB[1] = lim((y - ocy) / s); }
        else { pan[0] += x - lx; pan[1] += y - ly; lx = x; ly = y; }
      });
      const up = () => { drag = -1; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      const tile = (ox, oy) => {
        // edge A: O -> O+a, edge B: O+a -> O+a+b, then A and B again, moved across and reversed
        g.beginPath(); g.moveTo(ox, oy);
        g.bezierCurveTo(ox + cA[0], oy + cA[1], ox + ax - cA[0], oy - cA[1], ox + ax, oy);
        g.bezierCurveTo(ox + ax + cB[0], oy + cB[1], ox + ax + bx - cB[0], oy + by - cB[1], ox + ax + bx, oy + by);
        g.bezierCurveTo(ox + bx + ax - cA[0], oy + by - cA[1], ox + bx + cA[0], oy + by + cA[1], ox + bx, oy + by);
        g.bezierCurveTo(ox + bx - cB[0], oy + by - cB[1], ox + cB[0], oy + cB[1], ox, oy);
        g.closePath();
      };
      return (t, dt) => {
        if (drag < 0) { pan[0] += Math.min(dt, 0.05) * 10; pan[1] += Math.min(dt, 0.05) * 4; }
        lattice();
        const w = L.p.wobble;
        cA = [(hA[0] + w * Math.sin(t * 1.3)) * s, (hA[1] + w * Math.sin(t * 0.9 + 1)) * s];
        cB = [(hB[0] + w * Math.cos(t * 1.1 + 2)) * s, (hB[1] + w * Math.sin(t * 0.7 + 3)) * s];
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const jA = Math.floor((-2 * by - pan[1]) / by) - 1, jB = Math.ceil((H + 2 * by - pan[1]) / by) + 1;
        g.lineJoin = 'round';
        for (let j = jA; j <= jB; j++) {
          const iA = Math.floor((-2 * s - pan[0] - j * bx) / s) - 1, iB = Math.ceil((W + 2 * s - pan[0] - j * bx) / s) + 1;
          for (let i = iA; i <= iB; i++) {
            const ox = pan[0] + i * ax + j * bx, oy = pan[1] + j * by;
            const ci = (((i + 2 * j) % 3) + 3) % 3;
            const cx = ox + (ax + bx) / 2, cy = oy + by / 2;
            const wave = 0.5 + 0.5 * Math.sin(t * 2 - (cx + cy) * 0.012);
            const near = Math.max(0, 1 - Math.hypot(mx - cx, my - cy) / (s * 1.2));
            tile(ox, oy);
            g.fillStyle = cols[ci]; g.globalAlpha = 0.35 + 0.4 * wave + 0.25 * near; g.fill();
            g.globalAlpha = 1; g.strokeStyle = C.bg; g.lineWidth = 2.5; g.stroke();
          }
        }
        // the edited tile and its handles
        tile(ocx, ocy); g.strokeStyle = C.cream; g.lineWidth = 2; g.stroke();
        g.strokeStyle = 'rgba(255,176,32,0.6)'; g.lineWidth = 1; g.setLineDash([4, 4]);
        g.beginPath(); g.moveTo(ocx, ocy); g.lineTo(ocx + cA[0], ocy + cA[1]); g.moveTo(ocx + ax, ocy); g.lineTo(ocx + ax + cB[0], ocy + cB[1]); g.stroke(); g.setLineDash([]);
        for (const [hx, hy, k] of [[ocx + cA[0], ocy + cA[1], 0], [ocx + ax + cB[0], ocy + cB[1], 1]]) {
          g.fillStyle = drag === k ? C.cream : C.amber; g.strokeStyle = C.bg; g.lineWidth = 2;
          g.beginPath(); g.arc(hx, hy, 8, 0, Math.PI * 2); g.fill(); g.stroke();
        }
        g.fillStyle = 'rgba(11,11,16,0.6)'; g.fillRect(0, H - 34, 470, 34);
        hint(g, 'drag the amber handles to bend edges, drag elsewhere to slide');
      };
    },
  });
})();
