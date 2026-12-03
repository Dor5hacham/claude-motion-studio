/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground crystal toys: six-armed snowflakes you plant with a tap, window frost that creeps in and melts under the pointer, and a geode whose crystals shatter and regrow (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4crystal-snowflake-seeds', title: 'Snowflakes you plant', aka: 'tap to seed a snowflake, six-fold symmetry, branching ice arms, dendrite star, paper snowflake generator', tool: 'Canvas 2D (one random arm, mirrored and rotated six times)', runs: 'CPU',
    notice: 'Snowflakes grow from a seed: six arms push out, and side branches sprout as the tip passes them. Each flake draws one random arm, mirrors it, and repeats it every 60 degrees, so no two flakes match. Tap to plant a flake, and hold and drag to carry it while it grows.',
    use: 'winter hero sections, loading states, generative holiday cards',
    params: [
      { key: 'speed', label: 'Growth speed', min: 10, max: 160, step: 5, value: 55 },
      { key: 'branches', label: 'Side branches', min: 0, max: 10, step: 1, value: 6 },
      { key: 'angle', label: 'Branch angle', min: 20, max: 90, step: 1, value: 60, unit: 'deg' },
      { key: 'size', label: 'Flake size', min: 30, max: 120, step: 2, value: 78 },
    ],
    prompt: 'Snowflakes growing from seeds on a near-black night sky, each with six mirrored arms about {size} pixels long and {branches} side branches at {angle} from the arm, arms growing at {speed} pixels per second, cream lines with a soft cyan glow, a few small flakes drifting down, flat vector style.',
    controls: [{ label: 'Clear the sky', fn: L => { if (L.clear) L.clear(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAXB = 10, MAXF = 6, ND = 46;
      /** @type {{x:number,y:number,age:number,rot:number,spin:number,scale:number,fade:number,dying:boolean,jit:Float32Array,len:Float32Array,sub:Float32Array}[]} */
      const flakes = [];
      const dx = new Float32Array(ND), dy = new Float32Array(ND), dz = new Float32Array(ND);
      for (let i = 0; i < ND; i++) { dx[i] = Math.random() * W; dy[i] = Math.random() * H; dz[i] = 0.4 + Math.random() * 0.9; }
      let held = -1, idle = 9, auto = 0.2, time = 0;
      const plant = (x, y, scale) => {
        const f = { x, y, age: 0, rot: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 0.24, scale, fade: 1, dying: false, jit: new Float32Array(MAXB), len: new Float32Array(MAXB), sub: new Float32Array(MAXB) };
        for (let i = 0; i < MAXB; i++) { f.jit[i] = Math.random() - 0.5; f.len[i] = Math.random(); f.sub[i] = Math.random(); }
        flakes.push(f);
        let live = 0;
        for (let i = flakes.length - 1; i >= 0; i--) { if (!flakes[i].dying) { live++; if (live > MAXF) flakes[i].dying = true; } }
        return f;
      };
      L.clear = () => { for (const f of flakes) f.dying = true; auto = 0.6; };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); idle = 0;
        stage.setPointerCapture(e.pointerId);
        plant(x, y, 0.75 + Math.random() * 0.45); held = flakes.length - 1;
      });
      stage.addEventListener('pointermove', e => {
        if (held < 0 || !flakes[held]) return;
        const [x, y] = at(stage, e); idle = 0;
        flakes[held].x = x; flakes[held].y = y;
      });
      const up = () => { held = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const arm = (f, prog, R, n, ca, sa) => {
        const tip = Math.min(R, prog);
        g.moveTo(0, 0); g.lineTo(tip, 0);
        for (let i = 0; i < n; i++) {
          const p = (i + 0.75 + f.jit[i] * 0.5) / (n + 0.7) * R;
          if (p >= tip) continue;
          const bl = Math.min(R * (0.14 + 0.4 * f.len[i]) * (1 - 0.55 * p / R), (prog - p) * 0.8);
          for (let s = -1; s <= 1; s += 2) {
            g.moveTo(p, 0); g.lineTo(p + ca * bl, s * sa * bl);
            if (f.sub[i] > 0.4 && bl > 9) {
              const qx = p + ca * bl * 0.55, qy = s * sa * bl * 0.55, sl = bl * 0.42;
              g.moveTo(qx, qy); g.lineTo(qx + sl, qy);
              g.moveTo(qx, qy); g.lineTo(qx + (ca * ca - sa * sa) * sl, qy + s * 2 * sa * ca * sl);
            }
          }
        }
        if (prog > R) {
          const c = Math.min(6, (prog - R) * 0.5);
          g.moveTo(tip + c, 0); g.lineTo(tip, c * 0.6); g.lineTo(tip - c, 0); g.lineTo(tip, -c * 0.6); g.closePath();
        }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; idle += d;
        const sp = L.p.speed, n = L.p.branches | 0, ang = L.p.angle * Math.PI / 180, ca = Math.cos(ang), sa = Math.sin(ang);
        const bgr = g.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 380);
        bgr.addColorStop(0, C.navy); bgr.addColorStop(1, C.bg);
        g.fillStyle = bgr; g.fillRect(0, 0, W, H);
        g.fillStyle = C.cream;
        for (let i = 0; i < ND; i++) {
          dy[i] += d * 16 * dz[i]; dx[i] += d * 7 * Math.sin(time * 0.7 + i);
          if (dy[i] > H + 4) { dy[i] = -4; dx[i] = Math.random() * W; }
          g.globalAlpha = 0.16 + 0.22 * dz[i]; g.fillRect(dx[i], dy[i], 1.4 * dz[i] + 0.6, 1.4 * dz[i] + 0.6);
        }
        g.globalAlpha = 1;
        auto -= d;
        const last = flakes[flakes.length - 1];
        const grown = !last || last.dying || last.age * sp > L.p.size * last.scale * 1.25;
        if (auto <= 0 && idle > 2.5 && grown) {
          plant(70 + Math.random() * (W - 140), 60 + Math.random() * (H - 130), 0.6 + Math.random() * 0.55);
          auto = 0.8;
        }
        g.lineCap = 'round'; g.lineJoin = 'round';
        for (let k = flakes.length - 1; k >= 0; k--) {
          const f = flakes[k];
          f.age += d; f.rot += f.spin * d;
          if (f.dying) { f.fade -= d * 1.4; if (f.fade <= 0) { flakes.splice(k, 1); if (held === k) held = -1; else if (held > k) held--; continue; } }
          const R = L.p.size * f.scale, prog = f.age * sp, core = Math.min(R, prog) * 0.13;
          g.save(); g.translate(f.x, f.y); g.rotate(f.rot);
          g.beginPath();
          for (let a = 0; a < 6; a++) { arm(f, prog, R, n, ca, sa); g.rotate(Math.PI / 3); }
          for (let a = 0; a <= 6; a++) { const q = a * Math.PI / 3 + Math.PI / 6; if (a) g.lineTo(Math.cos(q) * core, Math.sin(q) * core); else g.moveTo(Math.cos(q) * core, Math.sin(q) * core); }
          g.globalAlpha = 0.22 * f.fade; g.strokeStyle = C.cyan; g.lineWidth = 7; g.stroke();
          g.globalAlpha = f.fade; g.strokeStyle = C.cream; g.lineWidth = 1.7; g.stroke();
          g.restore();
        }
        g.globalAlpha = 1;
        hint(g, 'tap to plant a snowflake, hold to carry it');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4crystal-frost-window', title: 'Frost on the window', aka: 'window frost, ice ferns, creeping frost, breath on cold glass, melt with your finger, fern frost pattern', tool: 'Canvas 2D (cell growth rule on a 160 by 90 grid + ImageData)', runs: 'CPU',
    notice: 'Feathery frost creeps in from the edges of a cold window and slowly hides the city lights behind it. A free cell freezes only when it touches a few frozen neighbors, which makes thin fern branches instead of a solid sheet. Move the pointer over the glass to warm it: the frost melts under your hand and grows back when you leave.',
    use: 'winter landing pages, reveal masks, cozy ambient backgrounds',
    params: [
      { key: 'speed', label: 'Freeze speed', min: 0.2, max: 4, step: 0.1, value: 1.2 },
      { key: 'feather', label: 'Feather density', min: 1, max: 3, step: 1, value: 2 },
      { key: 'warmth', label: 'Warm spot', min: 16, max: 100, step: 2, value: 46, unit: 'px' },
    ],
    prompt: 'A cold window at night with blurred city lights behind it, feathery fern frost creeping in from the edges at speed {speed} with feather density {feather}, a warm spot of radius {warmth} melting a clear hole in the frost that slowly freezes over again, cream and pale cyan ice on a near-black navy background.',
    controls: [{ label: 'Wipe the glass', fn: L => { if (L.wipe) L.wipe(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const GW = 160, GH = 90, GN = GW * GH, CELL = W / GW, NB = 11;
      const ice = new Uint8Array(GN), f = new Float32Array(GN), heat = new Float32Array(GN), grain = new Float32Array(GN);
      const vein = new Float32Array(GN);
      for (let i = 0; i < GN; i++) { const x = i % GW, y = i / GW | 0, a = EX.noise(x * 0.085, y * 0.085, 3.7), b = EX.noise(x * 0.2 + 9, y * 0.2, 1.3), r = Math.max(0, 1 - Math.abs(a - 0.5 + 0.35 * (b - 0.5)) * 7); vein[i] = 0.03 + r * r * r; grain[i] = Math.min(1, 0.34 + 0.6 * r * r + 0.12 * Math.random()); }
      const off = document.createElement('canvas'); off.width = GW; off.height = GH;
      const og = off.getContext('2d'), img = og.createImageData(GW, GH), px = img.data;
      for (let i = 0; i < GN; i++) { const c = grain[i]; px[i * 4] = 205 + 39 * c; px[i * 4 + 1] = 228 + 11 * c; px[i * 4 + 2] = 240 - 10 * c; }
      const cols = [C.amber, C.coral, C.cyan, C.violet, C.amber, C.green];
      const bx = new Float32Array(NB), by = new Float32Array(NB), br = new Float32Array(NB);
      for (let i = 0; i < NB; i++) { bx[i] = 40 + Math.random() * 560; by[i] = 70 + Math.random() * 230; br[i] = 14 + Math.random() * 26; }
      let mx = W / 2, my = H / 2, idle = 9, time = 0, hot = 0, lastFe = L.p.feather | 0;
      const grow = picks => {
        const fe = L.p.feather | 0;
        for (let k = 0; k < picks; k++) {
          const x = Math.random() * GW | 0, y = Math.random() * GH | 0, i = y * GW + x;
          if (ice[i] || heat[i] > 0.12 || Math.random() > vein[i]) continue;
          if (x === 0 || y === 0 || x === GW - 1 || y === GH - 1) { if (Math.random() < 0.05) ice[i] = 1; continue; }
          const n = ice[i - 1] + ice[i + 1] + ice[i - GW] + ice[i + GW] + ice[i - GW - 1] + ice[i - GW + 1] + ice[i + GW - 1] + ice[i + GW + 1];
          if (n >= 1 && n <= fe) ice[i] = 1; else if (n >= 4 && Math.random() < 0.02) ice[i] = 1;
        }
      };
      const soft = i => { const x = i % GW; return i < GW || i >= GN - GW || x === 0 || x === GW - 1 ? ice[i] : (ice[i] * 3 + ice[i - 1] + ice[i + 1] + ice[i - GW] + ice[i + GW] + 0.5 * (ice[i - GW - 1] + ice[i - GW + 1] + ice[i + GW - 1] + ice[i + GW + 1])) / 9; };
      const warm = (cx, cy, rad, amt) => {
        const gx = cx / CELL, gy = cy / CELL, r = rad / CELL;
        const x0 = Math.max(0, Math.floor(gx - r)), x1 = Math.min(GW - 1, Math.ceil(gx + r)), y0 = Math.max(0, Math.floor(gy - r)), y1 = Math.min(GH - 1, Math.ceil(gy + r));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const q = 1 - Math.hypot(x - gx, y - gy) / r; if (q <= 0) continue;
          const i = y * GW + x, v = Math.min(1, q * 2.2) * amt; if (v > heat[i]) heat[i] = v;
        }
      };
      L.wipe = () => { ice.fill(0); heat.fill(0.6); };
      for (let k = 0; k < 110; k++) grow(2600);
      for (let i = 0; i < GN; i++) f[i] = soft(i) * grain[i];
      const move = e => { const [x, y] = at(stage, e); mx = x; my = y; idle = 0; };
      stage.addEventListener('pointerdown', move);
      stage.addEventListener('pointermove', move);
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; idle += d;
        if ((L.p.feather | 0) !== lastFe) { lastFe = L.p.feather | 0; L.wipe(); }
        let hx = mx, hy = my, hr = L.p.warmth;
        if (idle > 2.5) { hx = W / 2 + 235 * Math.sin(time * 0.33); hy = H / 2 + 115 * Math.sin(time * 0.52 + 1); hr = L.p.warmth * 0.75; }
        hot += ((idle < 0.4 || idle > 2.5 ? 1 : 0) - hot) * Math.min(1, d * 6);
        if (hot > 0.05) warm(hx, hy, hr, hot);
        grow(L.p.speed * 60000 * d | 0);
        const cool = Math.exp(-d * 1.1), up = Math.min(1, d * 3.5), down = Math.min(1, d * 7);
        for (let i = 0; i < GN; i++) {
          const h = heat[i] * cool; heat[i] = h;
          if (h > 0.12) ice[i] = 0;
          const tg = soft(i) * grain[i], v = f[i];
          f[i] = v + (tg - v) * (tg > v ? up : down);
          px[i * 4 + 3] = f[i] * 238;
        }
        og.putImageData(img, 0, 0);
        const sky = g.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, C.bg); sky.addColorStop(1, C.navy);
        g.fillStyle = sky; g.fillRect(0, 0, W, H);
        for (let i = 0; i < NB; i++) {
          const x = bx[i] + 12 * Math.sin(time * 0.3 + i * 1.7), y = by[i] + 7 * Math.sin(time * 0.23 + i);
          g.globalAlpha = 0.2 + 0.1 * Math.sin(time * 0.9 + i * 2.1); g.fillStyle = cols[i % cols.length];
          g.beginPath(); g.arc(x, y, br[i], 0, 6.2832); g.fill();
        }
        g.globalAlpha = 1;
        g.imageSmoothingEnabled = true;
        g.drawImage(off, 0, 0, W, H);
        if (hot > 0.05) {
          const gl = g.createRadialGradient(hx, hy, 0, hx, hy, hr * 1.3);
          gl.addColorStop(0, C.amber); gl.addColorStop(1, 'rgba(255,176,32,0)');
          g.globalAlpha = 0.16 * hot; g.fillStyle = gl; g.fillRect(hx - hr * 1.3, hy - hr * 1.3, hr * 2.6, hr * 2.6); g.globalAlpha = 1;
        }
        g.strokeStyle = C.navy; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
        g.fillStyle = C.bg; g.globalAlpha = 0.55; g.fillRect(8, H - 38, 318, 30); g.globalAlpha = 1;
        hint(g, 'move over the glass to melt the frost');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4crystal-geode-shatter', title: 'Geode that regrows', aka: 'geode cross-section, amethyst cave, crystals growing inward, shatter and regrow, crystal cluster, agate rim', tool: 'Canvas 2D (faceted prisms anchored on a noise outline)', runs: 'CPU',
    notice: 'A cut geode fills with pointed crystals that grow from the rock wall toward the hollow middle. Each crystal is a two-facet prism anchored on a noisy outline, and a glint runs around the ring. Tap or drag across the crystals to shatter them into sparks, then watch them grow back.',
    use: 'gem and jewelry pages, reward screens, satisfying break and regrow loops',
    params: [
      { key: 'count', label: 'Crystals', min: 30, max: 160, step: 2, value: 96 },
      { key: 'speed', label: 'Growth speed', min: 5, max: 120, step: 5, value: 40 },
      { key: 'reach', label: 'Reach inward', min: 0.3, max: 1, step: 0.05, value: 0.75 },
      { key: 'width', label: 'Crystal width', min: 0.4, max: 2, step: 0.1, value: 1 },
    ],
    prompt: 'A geode cut in half on a near-black background, {count} pointed crystals in violet, cyan and cream growing from the rock wall toward the hollow centre at {speed} pixels per second, reach {reach} of the way in, crystal width {width}, an amber and coral agate rim, a glint running around the ring, some crystals shattering into sparks and growing back, flat vector style.',
    controls: [{ label: 'Shatter all', fn: L => { if (L.smash) L.smash(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAXN = 160, MS = 260, CX = 320, CY = 172, TAU = Math.PI * 2;
      const bx = new Float32Array(MAXN), by = new Float32Array(MAXN), ux = new Float32Array(MAXN), uy = new Float32Array(MAXN), dist = new Float32Array(MAXN);
      const tl = new Float32Array(MAXN), wd = new Float32Array(MAXN), len = new Float32Array(MAXN), hue = new Uint8Array(MAXN);
      const sx = new Float32Array(MS), sy = new Float32Array(MS), svx = new Float32Array(MS), svy = new Float32Array(MS), sl = new Float32Array(MS), sc = new Uint8Array(MS);
      const cols = [C.violet, C.cyan, C.violet, C.cream];
      /** @type {number[]} */
      let order = [];
      let N = 0, sn = 0, mx = -999, my = -999, down = false, idle = 9, auto = 1.5, time = 0;
      const wall = a => 122 * (0.78 + 0.44 * EX.noise(Math.cos(a) * 1.1 + 3, Math.sin(a) * 1.1 + 3, 2.4));
      const build = () => {
        N = L.p.count | 0; order = [];
        for (let i = 0; i < N; i++) {
          const a = (i + Math.random() * 0.8) / N * TAU, rw = wall(a);
          bx[i] = CX + Math.cos(a) * rw * 1.55; by[i] = CY + Math.sin(a) * rw;
          const q = Math.atan2(CY - by[i], CX - bx[i]) + (Math.random() - 0.5) * 0.8;
          ux[i] = Math.cos(q); uy[i] = Math.sin(q); dist[i] = Math.hypot(CX - bx[i], CY - by[i]);
          tl[i] = 0.25 + 0.7 * Math.random(); wd[i] = 5 + 8 * Math.random(); hue[i] = Math.random() * cols.length | 0;
          len[i] = tl[i] * dist[i] * 0.5 * Math.random(); order.push(i);
        }
        order.sort((p, q) => tl[q] - tl[p]);
      };
      build();
      const outline = s => {
        g.beginPath();
        for (let k = 0; k <= 90; k++) { const a = k / 90 * TAU, rw = wall(a) * s, x = CX + Math.cos(a) * rw * 1.55, y = CY + Math.sin(a) * rw; if (k) g.lineTo(x, y); else g.moveTo(x, y); }
        g.closePath();
      };
      const shatter = (x, y, r) => {
        for (let i = 0; i < N; i++) {
          if (len[i] < 6) continue;
          const mxx = bx[i] + ux[i] * len[i] * 0.6, myy = by[i] + uy[i] * len[i] * 0.6;
          if (Math.min((mxx - x) ** 2 + (myy - y) ** 2, (bx[i] + ux[i] * len[i] - x) ** 2 + (by[i] + uy[i] * len[i] - y) ** 2) > r * r) continue;
          for (let k = 0; k < 4; k++) {
            const j = sn++ % MS, u = Math.random();
            sx[j] = bx[i] + ux[i] * len[i] * u; sy[j] = by[i] + uy[i] * len[i] * u;
            svx[j] = (Math.random() - 0.5) * 220 + ux[i] * 60; svy[j] = (Math.random() - 0.5) * 220 + uy[i] * 60 - 40; sl[j] = 0.5 + Math.random() * 0.6; sc[j] = hue[i];
          }
          len[i] = 0;
        }
      };
      L.smash = () => shatter(CX, CY, 999);
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); mx = x; my = y; down = true; idle = 0; stage.setPointerCapture(e.pointerId); shatter(x, y, 62); });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); mx = x; my = y; if (down) { idle = 0; shatter(x, y, 44); } });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const facet = (ax, ay, bx2, by2, cx, cy, dx, dy) => { g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx2, by2); g.lineTo(cx, cy); g.lineTo(dx, dy); g.closePath(); g.fill(); };
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; idle += d; auto -= d;
        if ((L.p.count | 0) !== N) build();
        if (auto <= 0 && idle > 2.5) { const i = Math.random() * N | 0; shatter(bx[i] + ux[i] * len[i] * 0.6, by[i] + uy[i] * len[i] * 0.6, 42); auto = 2.4; }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        outline(1.17); g.fillStyle = C.navy; g.fill(); g.strokeStyle = C.amber; g.lineWidth = 3; g.stroke();
        outline(1.09); g.globalAlpha = 0.55; g.strokeStyle = C.coral; g.lineWidth = 2.5; g.stroke();
        outline(1.0); g.globalAlpha = 1; g.fillStyle = C.bg; g.fill(); g.globalAlpha = 0.5; g.strokeStyle = C.cream; g.lineWidth = 2; g.stroke();
        const sp = L.p.speed, reach = L.p.reach, wk = L.p.width;
        for (let o = 0; o < N; o++) {
          const i = order[o], target = tl[i] * dist[i] * reach;
          len[i] = len[i] < target ? Math.min(target, len[i] + sp * (0.4 + tl[i]) * d) : Math.max(target, len[i] - 90 * d);
          const l = len[i]; if (l < 1) continue;
          const w = Math.min(wd[i] * wk, l * 0.45), tx = -uy[i] * w, ty = ux[i] * w, sh = l * 0.7;
          const px = bx[i] + ux[i] * l, py = by[i] + uy[i] * l, qx = bx[i] + ux[i] * sh, qy = by[i] + uy[i] * sh;
          const near = Math.max(0, 1 - Math.hypot(px - mx, py - my) / 80), a0 = Math.atan2(by[i] - CY, bx[i] - CX);
          const glint = Math.max(0, Math.cos(a0 - time * 0.9)) ** 24;
          g.fillStyle = cols[hue[i]];
          g.globalAlpha = 0.88; facet(bx[i], by[i], bx[i] - tx, by[i] - ty, qx - tx, qy - ty, px, py);
          g.globalAlpha = 0.5; facet(bx[i], by[i], bx[i] + tx, by[i] + ty, qx + tx, qy + ty, px, py);
          const hi = Math.min(0.8, glint * 0.7 + near * 0.6);
          if (hi > 0.02) { g.fillStyle = C.cream; g.globalAlpha = hi; facet(bx[i], by[i], bx[i] - tx, by[i] - ty, qx - tx, qy - ty, px, py); }
        }
        for (let j = 0; j < MS; j++) {
          if (sl[j] <= 0) continue;
          sl[j] -= d; svy[j] += 420 * d; sx[j] += svx[j] * d; sy[j] += svy[j] * d;
          g.globalAlpha = Math.max(0, Math.min(1, sl[j] * 2)); g.fillStyle = cols[sc[j]]; g.fillRect(sx[j] - 2, sy[j] - 2, 4, 4);
        }
        g.globalAlpha = 1;
        hint(g, 'tap or drag to shatter the crystals');
      };
    },
  });
})();
