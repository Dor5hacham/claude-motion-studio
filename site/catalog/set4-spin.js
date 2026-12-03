/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Pseudo-3D objects you drag to spin with inertia, drawn by a tiny Canvas 2D 3D renderer (rotation, painter's sort, lambert shading).
(function () {
  const { C } = EX;
  const W = 640, H = 360;

  /** Hex color to [r, g, b]. */
  const rgb = hex => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

  /**
   * Drag-to-spin state shared by every card: yaw and pitch with inertia, friction and a slow idle drift.
   * onTap(x, y, shift) runs when the pointer goes down and up without moving.
   */
  const spinner = (stage, onTap) => {
    const s = { yaw: 0.6, pitch: 0.45, vy: 0.5, vp: 0, down: false, idle: 0.35, rest: 0.45 };
    let lx = 0, ly = 0, sx = 0, sy = 0, lt = 0, moved = 0;
    const pos = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    stage.addEventListener('pointerdown', e => {
      const [x, y] = pos(e); lx = sx = x; ly = sy = y; lt = performance.now(); moved = 0; s.down = true; s.vy = 0; s.vp = 0;
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
    });
    stage.addEventListener('pointermove', e => {
      if (!s.down) return;
      const [x, y] = pos(e), now = performance.now(), dtm = Math.max(8, now - lt) / 1000;
      const dx = x - lx, dy = y - ly;
      s.yaw += dx * 0.01; s.pitch = Math.max(-1.4, Math.min(1.4, s.pitch + dy * 0.01));
      s.vy = s.vy * 0.3 + 0.7 * dx * 0.01 / dtm; s.vp = s.vp * 0.3 + 0.7 * dy * 0.01 / dtm;
      moved = Math.max(moved, Math.hypot(x - sx, y - sy)); lx = x; ly = y; lt = now;
    });
    const up = e => {
      if (!s.down) return; s.down = false;
      if (performance.now() - lt > 90) { s.vy *= 0.2; s.vp *= 0.2; }
      if (moved < 6 && onTap) { const [x, y] = pos(e); onTap(x, y, e.shiftKey); }
    };
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    s.step = (d, friction) => {
      if (s.down) return;
      s.yaw += s.vy * d; s.pitch = Math.max(-1.4, Math.min(1.4, s.pitch + s.vp * d));
      const k = Math.exp(-friction * d);
      s.vy *= k; s.vp *= k;
      if (Math.abs(s.vy) < s.idle) s.vy += (s.idle * (s.vy < 0 ? -1 : 1) - s.vy) * Math.min(1, d * 0.8);
      if (Math.abs(s.vp) < 0.2) s.pitch += (s.rest - s.pitch) * Math.min(1, d * 0.6);
    };
    return s;
  };

  /**
   * Tiny flat-shaded renderer. Push vertices with v(), close a face with face(); flush() rotates,
   * culls back faces, sorts far to near and fills each face with lambert plus specular light.
   */
  const renderer = cap => {
    const vx = new Float32Array(cap * 4), vy = new Float32Array(cap * 4), vz = new Float32Array(cap * 4);
    const fs = new Int32Array(cap + 1), fn = new Float32Array(cap * 3), fc = new Float32Array(cap * 3), ftag = new Int32Array(cap);
    const dep = new Float32Array(cap), shine = new Float32Array(cap), ord = new Int32Array(cap);
    const scx = new Float32Array(cap * 4), scy = new Float32Array(cap * 4), cnt = new Int32Array(cap), sx0 = new Float32Array(cap), sy0 = new Float32Array(cap);
    const R = { nv: 0, nf: 0, drawn: 0, cx: W / 2, cy: H / 2, f: 520, D: 9, amb: 0.28, dif: 0.8, spec: 0.6, pow: 24, lx: -0.5, ly: 0.7, lz: 0.5, stroke: true };
    const byDepth = (a, b) => dep[a] - dep[b];
    R.begin = () => { R.nv = 0; R.nf = 0; fs[0] = 0; };
    R.v = (x, y, z) => { vx[R.nv] = x; vy[R.nv] = y; vz[R.nv] = z; R.nv++; };
    /** Closes a face from the vertices pushed since the last face; (nx, ny, nz) is its outward normal. */
    R.face = (nx, ny, nz, r, g, b, tag) => {
      const i = R.nf; fn[i * 3] = nx; fn[i * 3 + 1] = ny; fn[i * 3 + 2] = nz; fc[i * 3] = r; fc[i * 3 + 1] = g; fc[i * 3 + 2] = b; ftag[i] = tag; R.nf++; fs[R.nf] = R.nv;
    };
    R.flush = (g, yaw, pitch) => {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      for (let i = 0; i < R.nv; i++) {
        const x = vx[i], y = vy[i], z = vz[i], x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
        vx[i] = x1; vy[i] = y * cp - z1 * sp; vz[i] = y * sp + z1 * cp;
      }
      const ll = Math.hypot(R.lx, R.ly, R.lz), Lx = R.lx / ll, Ly = R.ly / ll, Lz = R.lz / ll;
      const hl = Math.hypot(Lx, Ly, Lz + 1), Hx = Lx / hl, Hy = Ly / hl, Hz = (Lz + 1) / hl;
      let m = 0;
      for (let f = 0; f < R.nf; f++) {
        const a = fs[f], b = fs[f + 1];
        let nx = fn[f * 3], ny = fn[f * 3 + 1], nz = fn[f * 3 + 2];
        const nx1 = nx * cy + nz * sy, nz1 = -nx * sy + nz * cy;
        nx = nx1; ny = fn[f * 3 + 1] * cp - nz1 * sp; nz = fn[f * 3 + 1] * sp + nz1 * cp;
        let mx = 0, my = 0, mz = 0;
        for (let k = a; k < b; k++) { mx += vx[k]; my += vy[k]; mz += vz[k]; }
        const n = b - a; mx /= n; my /= n; mz /= n;
        if (nx * -mx + ny * -my + nz * (R.D - mz) <= 0) continue;
        const lam = Math.max(0, nx * Lx + ny * Ly + nz * Lz), sp2 = Math.pow(Math.max(0, nx * Hx + ny * Hy + nz * Hz), R.pow);
        const sh = R.amb + R.dif * lam, add = 255 * R.spec * sp2;
        fc[f * 3] = Math.min(255, fc[f * 3] * sh + add); fc[f * 3 + 1] = Math.min(255, fc[f * 3 + 1] * sh + add); fc[f * 3 + 2] = Math.min(255, fc[f * 3 + 2] * sh + add);
        shine[f] = sp2; dep[f] = mz; ord[m++] = f;
      }
      ord.subarray(0, m).sort(byDepth);
      g.lineJoin = 'round'; g.lineWidth = 0.8;
      for (let o = 0; o < m; o++) {
        const f = ord[o], a = fs[f], b = fs[f + 1];
        g.beginPath();
        cnt[o] = b - a; let ax = 0, ay = 0;
        for (let k = a; k < b; k++) {
          const s = R.f / (R.D - vz[k]), X = R.cx + vx[k] * s, Y = R.cy - vy[k] * s;
          scx[o * 4 + k - a] = X; scy[o * 4 + k - a] = Y; ax += X; ay += Y;
          if (k === a) g.moveTo(X, Y); else g.lineTo(X, Y);
        }
        sx0[o] = ax / (b - a); sy0[o] = ay / (b - a);
        g.closePath();
        const col = 'rgb(' + (fc[f * 3] | 0) + ',' + (fc[f * 3 + 1] | 0) + ',' + (fc[f * 3 + 2] | 0) + ')';
        g.fillStyle = col; g.fill();
        if (R.stroke) { g.strokeStyle = col; g.stroke(); }
      }
      R.drawn = m;
    };
    /** Face index (drawn order) under a screen point, or -1. */
    R.pick = (x, y) => {
      for (let o = R.drawn - 1; o >= 0; o--) {
        let inside = false;
        for (let i = 0, j = cnt[o] - 1; i < cnt[o]; j = i++) {
          const xi = scx[o * 4 + i], yi = scy[o * 4 + i], xj = scx[o * 4 + j], yj = scy[o * 4 + j];
          if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) return ftag[ord[o]];
      }
      return -1;
    };
    R.order = ord; R.shine = shine; R.sx = sx0; R.sy = sy0;
    return R;
  };

  const hint = (g, text) => {
    g.font = '13px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = C.cream; g.globalAlpha = 0.45; g.fillText(text, 14, H - 14); g.globalAlpha = 1;
  };

  // ---------------------------------------------------------------- 1. Voxel island
  EX.add({
    cat: 'play', id: 'spin-island', title: 'Pocket voxel island', aka: 'voxel terrain, floating island, turntable diorama, block world, height map',
    tool: 'Canvas 2D + own 3D projection', runs: 'CPU',
    notice: 'A small block island floats in a slab of sea that rolls in gentle waves. Every visible block side is a flat quad rotated in 3D, sorted back to front and shaded by its angle to the sun, so the island reads as solid while it turns. Drag to spin it, tap a block to stack another block on it, and slide the sea level to flood or drain the island.',
    use: 'game menus, map pickers, cozy world-building intros',
    params: [
      { key: 'sea', label: 'Sea level', min: 0, max: 5, step: 0.1, value: 1.6 },
      { key: 'relief', label: 'Relief', min: 0.4, max: 1.6, step: 0.05, value: 1 },
      { key: 'seed', label: 'Island seed', min: 1, max: 40, step: 1, value: 7 },
      { key: 'friction', label: 'Spin friction', min: 0.2, max: 4, step: 0.1, value: 1.2 },
    ],
    prompt: 'A pocket voxel island on a dark background, a 14 by 14 block height map from seed {seed} with relief {relief}, sea level {sea} blocks with rolling cyan waves, sand, grass, rock and snow layers, flat lambert shading and a painter\'s sort in a hand-written 3D projection, drag to spin with inertia and friction {friction}, tap a block to stack another.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const N = 14, R = renderer(5200);
      const hgt = new Int32Array(N * N), extra = new Int32Array(N * N), top = new Float32Array(N * N);
      let builtSeed = -1, builtRelief = -1;
      const build = (seed, relief) => {
        builtSeed = seed; builtRelief = relief;
        const r = EX.rng(seed * 977 + 13), ox = r() * 50, oz = r() * 50;
        for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
          const u = (x - N / 2 + 0.5) / (N / 2), w = (z - N / 2 + 0.5) / (N / 2);
          const fall = 1 - Math.min(1, Math.hypot(u, w) * 0.95);
          const n = 0.5 + 0.5 * EX.noise(x * 0.22 + ox, z * 0.22 + oz);
          hgt[z * N + x] = Math.max(0, Math.round((fall * 7 * (0.45 + n * 0.9)) * relief));
        }
        extra.fill(0);
      };
      const S = spinner(stage, (x, y) => {
        const tag = R.pick(x, y);
        if (tag >= 0) extra[tag] = Math.min(6, extra[tag] + 1);
      });
      S.pitch = 0.6; S.rest = 0.6; S.idle = 0.3;
      const U = 0.42, HH = 0.32; // block width and height in world units
      const cWater = rgb(C.cyan), cDeep = [24, 96, 140], cSand = [226, 196, 128], cGrass = rgb(C.green), cDirt = [120, 82, 56], cRock = [140, 134, 150], cSnow = rgb(C.cream);
      const colFor = (k, h) => (k >= 6 ? cSnow : k >= 4 ? cRock : k <= L.p.sea + 0.6 ? cSand : k === h - 1 ? cGrass : cDirt);
      // pushes a vertical side quad on cell (x, z), direction (dx, dz), from y0 to y1 (in blocks)
      const side = (x, z, dx, dz, y0, y1, c, tag) => {
        const cx = (x - N / 2 + 0.5) * U, cz = (z - N / 2 + 0.5) * U, h = U / 2, a = y0 * HH, b = y1 * HH;
        if (dx !== 0) { const px = cx + dx * h; R.v(px, a, cz - h); R.v(px, b, cz - h); R.v(px, b, cz + h); R.v(px, a, cz + h); }
        else { const pz = cz + dz * h; R.v(cx - h, a, pz); R.v(cx - h, b, pz); R.v(cx + h, b, pz); R.v(cx + h, a, pz); }
        R.face(dx, 0, dz, c[0], c[1], c[2], tag);
      };
      const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (L.p.seed !== builtSeed || L.p.relief !== builtRelief) build(L.p.seed, L.p.relief);
        S.step(d, L.p.friction);
        const sea = L.p.sea;
        for (let i = 0; i < N * N; i++) {
          const h = hgt[i] + extra[i];
          if (h > sea) top[i] = h;
          else { const x = i % N, z = (i / N) | 0; top[i] = sea + 0.12 * Math.sin(t * 2.2 + x * 0.9 + z * 0.6) * Math.min(1, sea); }
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, 'rgba(122,92,255,0.12)'); sky.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = sky; g.fillRect(0, 0, W, H);
        R.lx = -0.6; R.ly = 0.9; R.lz = 0.4; R.amb = 0.35; R.dif = 0.75; R.spec = 0.15; R.pow = 12; R.D = 10; R.f = 450; R.cy = H / 2 + 6;
        R.begin();
        const yc = -1.6 * HH; // drop the whole island a little so it sits in the frame
        for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
          const i = z * N + x, h = hgt[i] + extra[i], wet = h <= sea, tp = top[i];
          // top face
          const cx = (x - N / 2 + 0.5) * U, cz = (z - N / 2 + 0.5) * U, hu = U / 2, y = tp * HH + yc;
          R.v(cx - hu, y, cz - hu); R.v(cx + hu, y, cz - hu); R.v(cx + hu, y, cz + hu); R.v(cx - hu, y, cz + hu);
          const ct = wet ? (sea - h > 1.2 ? cDeep : cWater) : colFor(h - 1, h);
          R.face(0, 1, 0, ct[0], ct[1], ct[2], i);
          for (const [dx, dz] of DIRS) {
            const nx = x + dx, nz = z + dz;
            const nt = nx < 0 || nz < 0 || nx >= N || nz >= N ? -1.5 : top[nz * N + nx];
            if (nt >= tp) continue;
            if (wet) { side(x, z, dx, dz, nt + yc / HH, tp + yc / HH, cDeep, i); continue; }
            const lo = Math.max(nt, -1.5);
            if (lo < 0) side(x, z, dx, dz, lo + yc / HH, Math.min(0, tp) + yc / HH, [70, 52, 44], i);
            for (let k = Math.max(0, Math.floor(lo)); k < h; k++) side(x, z, dx, dz, Math.max(k, lo) + yc / HH, k + 1 + yc / HH, colFor(k, h), i);
          }
        }
        R.flush(g, S.yaw, S.pitch);
        hint(g, 'drag to spin, tap a block to stack one more');
      };
    },
  });

  // ---------------------------------------------------------------- 2. Twisty cube
  EX.add({
    cat: 'play', id: 'spin-twisty', title: 'Twisty cube toy', aka: 'cube puzzle, layer twist, 3x3 puzzle cube, scramble and solve, quarter turns',
    tool: 'Canvas 2D + own 3D projection', runs: 'CPU',
    notice: 'A 3 by 3 puzzle cube spins and twists its own layers now and then. Each of the 26 small blocks keeps a position and an orientation matrix, a twist animates one layer around its axis and then snaps it to a quarter turn, and all faces are sorted back to front each frame. Drag to spin it, tap any sticker to turn that face (shift-tap turns it back), and use Scramble and Solve.',
    use: 'puzzle game menus, toy-like product demos, explainers about rotation',
    params: [
      { key: 'speed', label: 'Twist speed', min: 1, max: 12, step: 0.5, value: 4, unit: ' turns/s' },
      { key: 'auto', label: 'Idle twists', min: 0, max: 2, step: 0.1, value: 0.5, unit: ' /s' },
      { key: 'gap', label: 'Block gap', min: 0, max: 0.2, step: 0.01, value: 0.06 },
      { key: 'friction', label: 'Spin friction', min: 0.2, max: 4, step: 0.1, value: 1.2 },
    ],
    prompt: 'A flat-shaded 3x3 twisty puzzle cube spinning on a dark background, drawn with a hand-written 3D projection and painter\'s sort, layers twisting at {speed} with {auto} idle twists, block gap {gap}, coral, amber, cream, green, cyan and violet stickers on dark blocks, drag to spin with inertia and friction {friction}, tap a sticker to turn its face.',
    controls: [
      { label: 'Scramble', fn: L => L.scramble && L.scramble() },
      { label: 'Solve', fn: L => L.solve && L.solve() },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const R = renderer(200);
      const FACE = [rgb(C.coral), rgb(C.amber), rgb(C.cream), rgb(C.green), rgb(C.cyan), rgb(C.violet)], INNER = [26, 24, 40];
      /** @type {{p: number[], m: number[], col: number[]}[]} */
      const cubies = [];
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
        if (!x && !y && !z) continue;
        const p = [x, y, z];
        // local face f = axis * 2 + (sign < 0 ? 1 : 0); sticker color if that face is outside
        const col = [0, 1, 2, 3, 4, 5].map(f => (p[f >> 1] === (f & 1 ? -1 : 1) ? f : -1));
        cubies.push({ p, m: [1, 0, 0, 0, 1, 0, 0, 0, 1], col });
      }
      /** Rotates vector v (3 numbers, in place) about axis a by angle th. */
      const rot = (v, a, th) => {
        const c = Math.cos(th), s = Math.sin(th);
        if (a === 0) { const y = v[1] * c - v[2] * s, z = v[1] * s + v[2] * c; v[1] = y; v[2] = z; }
        else if (a === 1) { const z = v[2] * c - v[0] * s, x = v[2] * s + v[0] * c; v[2] = z; v[0] = x; }
        else { const x = v[0] * c - v[1] * s, y = v[0] * s + v[1] * c; v[0] = x; v[1] = y; }
      };
      /** @type {{a: number, l: number, dir: number, rec: boolean}[]} */
      const queue = [];
      /** @type {{a: number, l: number, dir: number}[]} */
      const hist = [];
      let cur = null, prog = 0, idleT = 0, pause = 0;
      const rnd = EX.rng(5);
      const randMove = () => ({ a: (rnd() * 3) | 0, l: ((rnd() * 3) | 0) - 1, dir: rnd() < 0.5 ? 1 : -1, rec: true });
      L.scramble = () => { for (let i = 0; i < 18; i++) queue.push(randMove()); };
      L.solve = () => {
        queue.length = 0;
        // the twist in progress still finishes, so undo it first
        if (cur && cur.rec) { cur.rec = false; queue.push({ a: cur.a, l: cur.l, dir: -cur.dir, rec: false }); }
        for (let i = hist.length - 1; i >= 0; i--) queue.push({ a: hist[i].a, l: hist[i].l, dir: -hist[i].dir, rec: false });
        hist.length = 0; idleT = 0; pause = 3; // hold the solved cube for a moment before idle twists resume
      };
      const finish = mv => {
        const v = [0, 0, 0];
        for (const c of cubies) {
          if (c.p[mv.a] !== mv.l) continue;
          rot(c.p, mv.a, mv.dir * Math.PI / 2); for (let k = 0; k < 3; k++) c.p[k] = Math.round(c.p[k]);
          for (let col = 0; col < 3; col++) {
            v[0] = c.m[col]; v[1] = c.m[3 + col]; v[2] = c.m[6 + col];
            rot(v, mv.a, mv.dir * Math.PI / 2);
            c.m[col] = Math.round(v[0]); c.m[3 + col] = Math.round(v[1]); c.m[6 + col] = Math.round(v[2]);
          }
        }
        if (mv.rec) {
          // a move followed by its inverse cancels out of the history
          const last = hist[hist.length - 1];
          if (last && last.a === mv.a && last.l === mv.l && last.dir === -mv.dir) hist.pop(); else hist.push({ a: mv.a, l: mv.l, dir: mv.dir });
        }
      };
      const S = spinner(stage, (x, y, shift) => {
        const tag = R.pick(x, y);
        if (tag < 0) return;
        const c = cubies[(tag / 6) | 0], f = tag % 6, a = f >> 1, sg = f & 1 ? -1 : 1;
        // the face normal in cube space is column a of the orientation matrix times sg
        const n = [c.m[a] * sg, c.m[3 + a] * sg, c.m[6 + a] * sg];
        const wa = Math.abs(n[0]) > 0.5 ? 0 : Math.abs(n[1]) > 0.5 ? 1 : 2, ws = n[wa] > 0 ? 1 : -1;
        if (queue.length < 6) queue.push({ a: wa, l: c.p[wa], dir: -ws * (shift ? -1 : 1), rec: true });
      });
      S.pitch = 0.5; S.rest = 0.5;
      const L0 = [0, 0, 0], Pn = [0, 0, 0];
      const corner = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        S.step(d, L.p.friction);
        if (!cur) {
          if (!queue.length && (pause -= d) <= 0) { pause = 0; idleT += d * L.p.auto; if (idleT >= 1) { idleT = 0; queue.push(randMove()); } }
          if (queue.length) { cur = queue.shift(); prog = 0; }
        }
        let ang = 0;
        if (cur) {
          // a long solve speeds up so it never takes more than a few seconds
          prog += d * L.p.speed * (cur.rec ? 1 : Math.max(1, queue.length / 12));
          if (prog >= 1) { finish(cur); cur = null; } else ang = cur.dir * Math.PI / 2 * EX.ease.inOut(prog);
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(W / 2, 322, 130, 14, 0, 0, 7); g.fill();
        R.lx = -0.5; R.ly = 0.8; R.lz = 0.7; R.amb = 0.35; R.dif = 0.7; R.spec = 0.35; R.pow = 30; R.D = 9; R.f = 520; R.cy = H / 2 - 6;
        const h = 0.5 - L.p.gap / 2, sc = 0.82;
        R.begin();
        for (let ci = 0; ci < cubies.length; ci++) {
          const c = cubies[ci], moving = cur && c.p[cur.a] === cur.l, m = c.m;
          for (let f = 0; f < 6; f++) {
            const a = f >> 1, sg = f & 1 ? -1 : 1, b1 = (a + 1) % 3, b2 = (a + 2) % 3;
            for (let k = 0; k < 4; k++) {
              L0[a] = sg * h; L0[b1] = corner[k][0] * h; L0[b2] = corner[k][1] * h * sg;
              Pn[0] = c.p[0] + m[0] * L0[0] + m[1] * L0[1] + m[2] * L0[2];
              Pn[1] = c.p[1] + m[3] * L0[0] + m[4] * L0[1] + m[5] * L0[2];
              Pn[2] = c.p[2] + m[6] * L0[0] + m[7] * L0[1] + m[8] * L0[2];
              if (moving) rot(Pn, cur.a, ang);
              R.v(Pn[0] * sc, Pn[1] * sc, Pn[2] * sc);
            }
            Pn[0] = m[a] * sg; Pn[1] = m[3 + a] * sg; Pn[2] = m[6 + a] * sg;
            if (moving) rot(Pn, cur.a, ang);
            const col = c.col[f] >= 0 ? FACE[c.col[f]] : INNER;
            R.face(Pn[0], Pn[1], Pn[2], col[0], col[1], col[2], ci * 6 + f);
          }
        }
        R.flush(g, S.yaw, S.pitch);
        hint(g, 'drag to spin, tap a sticker to turn its face');
      };
    },
  });

  // ---------------------------------------------------------------- 3. Extruded block letters
  const FONT = {
    S: [' ####', '#    ', '#    ', ' ### ', '    #', '    #', '#### '],
    P: ['#### ', '#   #', '#   #', '#### ', '#    ', '#    ', '#    '],
    I: ['#####', '  #  ', '  #  ', '  #  ', '  #  ', '  #  ', '#####'],
    N: ['#   #', '##  #', '# # #', '#  ##', '#   #', '#   #', '#   #'],
    L: ['#    ', '#    ', '#    ', '#    ', '#    ', '#    ', '#####'],
    A: [' ### ', '#   #', '#   #', '#####', '#   #', '#   #', '#   #'],
    Y: ['#   #', '#   #', ' # # ', '  #  ', '  #  ', '  #  ', '  #  '],
    M: ['#   #', '## ##', '# # #', '#   #', '#   #', '#   #', '#   #'],
    O: [' ### ', '#   #', '#   #', '#   #', '#   #', '#   #', ' ### '],
    T: ['#####', '  #  ', '  #  ', '  #  ', '  #  ', '  #  ', '  #  '],
  };
  const WORDS = ['SPIN', 'PLAY', 'MOTION', 'TILT'];
  EX.add({
    cat: 'play', id: 'spin-letters', title: 'Tilt the block word', aka: '3D pixel letters, extruded type toy, flipping letters, voxel lettering',
    tool: 'Canvas 2D + own 3D projection', runs: 'CPU',
    notice: 'A word made of extruded pixel blocks sways in 3D and springs back to face you. Each letter is a set of boxes whose hidden sides are skipped, then every face is rotated, sorted back to front and lambert shaded. Drag to tilt and fling the word, tap a letter to make it hop and flip, or tap the empty space to send a wave through all of them.',
    use: 'title cards, playful logos, game start screens',
    params: [
      { key: 'depth', label: 'Extrude depth', min: 1, max: 8, step: 1, value: 3 },
      { key: 'sway', label: 'Idle sway', min: 0, max: 1.2, step: 0.05, value: 0.45 },
      { key: 'hop', label: 'Hop height', min: 0, max: 3, step: 0.1, value: 1.2 },
      { key: 'friction', label: 'Spin friction', min: 0.2, max: 4, step: 0.1, value: 1.5 },
    ],
    prompt: 'A word built from extruded 3D pixel blocks, {depth} blocks deep, coral, amber, cyan, violet and cream letters on a dark background, swaying {sway} and springing back to face the camera, drawn with a hand-written 3D projection, painter\'s sort and lambert shading, drag to tilt with inertia and friction {friction}, tap a letter to make it hop {hop} high and flip.',
    controls: [{ label: 'Next word', fn: L => L.next && L.next() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const R = renderer(1600);
      let wi = 0, autoT = 0;
      /** @type {{x0: number, px: number[][], col: number[], ph: number}[]} */
      let letters = [];
      let U = 0.3, cols = 1;
      const build = () => {
        const word = WORDS[wi];
        cols = word.length * 6 - 1; U = Math.min(0.34, 8.6 / cols);
        letters = word.split('').map((ch, i) => {
          const rows = FONT[ch], px = [];
          for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (rows[r][c] === '#') px.push([c, r]);
          return { x0: i * 6, px, col: rgb(EX.PAL[i % EX.PAL.length]), ph: -i * 0.09 };
        });
      };
      build();
      L.next = () => { wi = (wi + 1) % WORDS.length; build(); };
      const has = (l, c, r) => r >= 0 && r < 7 && c >= 0 && c < 5 && FONT[WORDS[wi][letters.indexOf(l)]][r][c] === '#';
      const S = spinner(stage, (x, y) => {
        const tag = R.pick(x, y);
        if (tag >= 0) { if (letters[tag].ph >= 1 || letters[tag].ph < 0) letters[tag].ph = 0; }
        else letters.forEach((l, i) => { l.ph = -i * 0.09; });
      });
      S.idle = 0; S.pitch = 0.2; S.rest = 0.2; S.yaw = 0;
      const E = [0, 0, 0], V = [0, 0, 0], NN = [0, 0, 0];
      const cr = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
      let fc = 1, fs = 0, jy = 0, lcx = 0;
      // letter transform: flip about the letter's own center on the x axis, then lift by the hop
      const put = (x, y, z) => { const yy = y * fc - z * fs, zz = y * fs + z * fc; R.v(x, yy + jy, zz); };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        S.step(d, L.p.friction);
        if (!S.down && Math.abs(S.vy) < 0.8) {
          const target = Math.round(S.yaw / (Math.PI * 2)) * Math.PI * 2 + L.p.sway * Math.sin(t * 0.7);
          S.yaw += (target - S.yaw) * Math.min(1, d * 2.5);
        }
        autoT += d; if (autoT > 4) { autoT = 0; letters.forEach((l, i) => { if (l.ph >= 1) l.ph = -i * 0.09; }); }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(W / 2, 316, 250, 16, 0, 0, 7); g.fill();
        R.lx = -0.5; R.ly = 0.7; R.lz = 0.8; R.amb = 0.3; R.dif = 0.8; R.spec = 0.4; R.pow = 20; R.D = 9; R.f = 500; R.cy = H / 2 + 18;
        const dz = L.p.depth * U / 2;
        R.begin();
        for (let li = 0; li < letters.length; li++) {
          const l = letters[li];
          if (l.ph < 1) l.ph = Math.min(1, l.ph + d * 1.25);
          const p = Math.max(0, Math.min(1, l.ph));
          const ang = Math.PI * 2 * EX.ease.inOut(p);
          fc = Math.cos(ang); fs = Math.sin(ang); jy = Math.sin(Math.PI * p) * L.p.hop * 7 * U * 0.45;
          lcx = (l.x0 - cols / 2) * U;
          for (const [c, r] of l.px) {
            const bx = lcx + (c + 0.5) * U, by = (3 - r) * U;
            for (let f = 0; f < 6; f++) {
              const a = f >> 1, sg = f & 1 ? -1 : 1;
              if (a === 0 && has(l, c + sg, r)) continue;
              if (a === 1 && has(l, c, r - sg)) continue;
              E[0] = U / 2; E[1] = U / 2; E[2] = dz;
              const b1 = (a + 1) % 3, b2 = (a + 2) % 3;
              for (let k = 0; k < 4; k++) { V[a] = sg * E[a]; V[b1] = cr[k][0] * E[b1]; V[b2] = cr[k][1] * E[b2]; put(bx + V[0], by + V[1], V[2]); }
              NN[0] = 0; NN[1] = 0; NN[2] = 0; NN[a] = sg;
              const col = a === 2 && sg > 0 ? l.col : a === 2 ? [l.col[0] * 0.5, l.col[1] * 0.5, l.col[2] * 0.5] : [l.col[0] * 0.75, l.col[1] * 0.75, l.col[2] * 0.75];
              R.face(NN[0], NN[1] * fc - NN[2] * fs, NN[1] * fs + NN[2] * fc, col[0], col[1], col[2], li);
            }
          }
        }
        R.flush(g, S.yaw, S.pitch);
        hint(g, 'drag to tilt the word, tap a letter to flip it');
      };
    },
  });
})();
