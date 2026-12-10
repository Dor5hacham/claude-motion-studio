/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground crystal toys: six-armed snowflakes you plant with a tap, and a geode whose crystals shatter and regrow (Canvas 2D, CPU).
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
