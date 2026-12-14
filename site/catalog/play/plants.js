/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground plant toys: a bonsai you prune with a slice and a meadow of shy flowers that open where you pass (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  /** Returns true when segment a-b crosses segment c-d. */
  const cross = (ax, ay, bx, by, cx, cy, dx, dy) => {
    const d1 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const d2 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
    const d3 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx);
    const d4 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
    return d1 * d2 < 0 && d3 * d4 < 0;
  };

  EX.add({
    cat: 'play', id: 'w4plant-bonsai-prune', title: 'Bonsai you prune', aka: 'pruning toy, slice branches, bonsai trimmer, cut and regrow tree, garden shears', tool: 'Canvas 2D + recursive branches', runs: 'CPU',
    notice: 'A small bonsai sways in a breeze while its branches slowly grow back from every cut. The tree is a list of branches, each one stored as an angle and a length relative to its parent, so a cut resets the growth of that branch and everything above it. Swipe across the branches to slice them off and watch the pieces tumble into the pot; click empty sky to gust the wind.',
    use: 'calm loading screens, gardening apps, playful empty states',
    params: [
      { key: 'depth', label: 'Branch depth', min: 4, max: 8, step: 1, value: 7 },
      { key: 'spread', label: 'Spread', unit: ' deg', min: 10, max: 50, step: 1, value: 28 },
      { key: 'regrow', label: 'Regrow speed', min: 0, max: 1, step: 0.05, value: 0.35 },
      { key: 'wind', label: 'Wind', min: 0, max: 1, step: 0.05, value: 0.3 },
    ],
    prompt: 'A small bonsai tree in a ceramic pot with branch depth {depth} and {spread} spread, swaying in wind {wind}, a swipe slicing branches off so they tumble down and regrow at speed {regrow}, flat vector style with cream bark, green leaf clusters and a coral pot on a near-black background.',
    controls: [{ label: 'Regrow everything', fn: L => { if (L.regrowAll) L.regrowAll(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAXN = 512;
      const par = new Int16Array(MAXN), dep = new Uint8Array(MAXN), ang = new Float32Array(MAXN), len = new Float32Array(MAXN);
      const grow = new Float32Array(MAXN), x0 = new Float32Array(MAXN), y0 = new Float32Array(MAXN), x1 = new Float32Array(MAXN), y1 = new Float32Array(MAXN);
      const ph = new Float32Array(MAXN), absA = new Float32Array(MAXN);
      let n = 0, builtDepth = -1, builtSpread = -1;
      const build = () => {
        const rng = EX.rng(7);
        const D = L.p.depth | 0, sp = L.p.spread * Math.PI / 180;
        n = 0;
        par[0] = -1; dep[0] = 0; ang[0] = -Math.PI / 2 + (rng() - 0.5) * 0.2; len[0] = 56; grow[0] = 1; ph[0] = 0; n = 1;
        for (let i = 0; i < n && n < MAXN - 2; i++) {
          if (dep[i] >= D) continue;
          const kids = dep[i] < 2 || rng() < 0.85 ? 2 : 1;
          for (let k = 0; k < kids; k++) {
            const j = n++;
            par[j] = i; dep[j] = dep[i] + 1;
            const side = kids === 1 ? (rng() - 0.5) : (k === 0 ? -1 : 1);
            ang[j] = side * sp * (0.6 + rng() * 0.8) + (rng() - 0.5) * 0.25;
            len[j] = len[i] * (0.68 + rng() * 0.14);
            grow[j] = 1; ph[j] = rng() * 6.28;
          }
        }
        builtDepth = L.p.depth; builtSpread = L.p.spread;
      };
      let boost = 0;
      L.regrowAll = () => { for (let i = 1; i < n; i++) grow[i] = 0; boost = 10; };
      // falling pieces: each piece is a set of segments in local coordinates
      const MP = 24;
      const pieces = [];
      let gust = 0, gustDir = 1;
      const spawnPiece = (root) => {
        const segs = [];
        let cx = 0, cy = 0, cnt = 0;
        for (let i = root; i < n; i++) {
          let p = i, inside = false;
          while (p >= 0) { if (p === root) { inside = true; break; } p = par[p]; }
          if (!inside || grow[i] < 0.05) continue;
          segs.push(x0[i], y0[i], x1[i], y1[i], dep[i]);
          cx += x0[i] + x1[i]; cy += y0[i] + y1[i]; cnt += 2;
        }
        if (!cnt) return;
        cx /= cnt; cy /= cnt;
        for (let s = 0; s < segs.length; s += 5) { segs[s] -= cx; segs[s + 1] -= cy; segs[s + 2] -= cx; segs[s + 3] -= cy; }
        if (pieces.length >= MP) pieces.shift();
        pieces.push({ segs, x: cx, y: cy, vx: (Math.random() - 0.5) * 80, vy: -40 - Math.random() * 60, a: 0, va: (Math.random() - 0.5) * 5, life: 4 });
        for (let i = root; i < n; i++) {
          let p = i;
          while (p >= 0) { if (p === root) { grow[i] = 0; break; } p = par[p]; }
        }
      };
      let down = false, lx = 0, ly = 0, cuts = 0;
      const trail = [];
      stage.addEventListener('pointerdown', e => {
        down = true; [lx, ly] = at(stage, e); cuts = 0; trail.length = 0;
        try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      });
      stage.addEventListener('pointermove', e => {
        if (!down) return;
        const [x, y] = at(stage, e);
        for (let i = 1; i < n; i++) {
          if (grow[i] < 0.3) continue;
          if (cross(lx, ly, x, y, x0[i], y0[i], x1[i], y1[i])) { spawnPiece(i); cuts++; }
        }
        trail.push(x, y, 0.35);
        if (trail.length > 60) trail.splice(0, 3);
        lx = x; ly = y;
      });
      const up = () => {
        if (down && cuts === 0 && trail.length < 6) { gust = 1; gustDir = lx < W / 2 ? 1 : -1; }
        down = false;
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const baseX = 320, baseY = 292;
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (L.p.depth !== builtDepth || L.p.spread !== builtSpread) build();
        gust = Math.max(0, gust - d * 0.6);
        boost = Math.max(0, boost - d);
        const rate = Math.max(L.p.regrow, boost > 0 ? 1 : 0) * 0.5;
        for (let i = 1; i < n; i++) {
          const pg = grow[par[i]];
          if (pg > 0.85 && grow[i] < 1) grow[i] = Math.min(1, grow[i] + d * rate * (1 + dep[i] * 0.2));
        }
        // layout
        const wind = L.p.wind;
        for (let i = 0; i < n; i++) {
          const w = (Math.sin(t * 1.3 + ph[i]) * 0.5 + Math.sin(t * 0.7) * 0.8) * wind * 0.04 * dep[i] + gust * gustDir * 0.09 * dep[i] * (0.6 + 0.4 * Math.sin(t * 9 + ph[i]));
          let a, sx, sy;
          if (i === 0) { a = ang[0] + w * 0.3; sx = baseX; sy = baseY; }
          else { const p = par[i]; a = ang[i] + absA[p] + w; sx = x1[p]; sy = y1[p]; }
          const L2 = len[i] * grow[i];
          x0[i] = sx; y0[i] = sy; x1[i] = sx + Math.cos(a) * L2; y1[i] = sy + Math.sin(a) * L2;
          absA[i] = a;
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // pot
        g.fillStyle = C.coral; g.beginPath(); g.moveTo(230, 292); g.lineTo(410, 292); g.lineTo(392, 334); g.lineTo(248, 334); g.closePath(); g.fill();
        g.fillStyle = C.navy; g.fillRect(222, 286, 196, 8);
        // branches
        g.lineCap = 'round'; g.strokeStyle = C.cream;
        const D = builtDepth;
        for (let i = 0; i < n; i++) {
          if (grow[i] < 0.02) continue;
          g.globalAlpha = 0.9; g.lineWidth = Math.max(1, (D + 1 - dep[i]) * 1.6);
          g.beginPath(); g.moveTo(x0[i], y0[i]); g.lineTo(x1[i], y1[i]); g.stroke();
        }
        // leaf clusters at tips that are grown
        g.fillStyle = C.green;
        for (let i = 0; i < n; i++) {
          if (dep[i] < D - 1 || grow[i] < 0.5) continue;
          const r = 4 + 5 * (grow[i] - 0.5) * 2;
          g.globalAlpha = 0.75; g.beginPath(); g.arc(x1[i], y1[i], r, 0, 6.283); g.fill();
        }
        g.globalAlpha = 1;
        // falling pieces
        for (let k = pieces.length - 1; k >= 0; k--) {
          const P = pieces[k];
          P.vy += 420 * d; P.x += P.vx * d; P.y += P.vy * d; P.a += P.va * d; P.life -= d;
          if (P.y > 300 && P.vy > 0) { P.y = 300; P.vy *= -0.3; P.vx *= 0.6; P.va *= 0.5; }
          if (P.life <= 0) { pieces.splice(k, 1); continue; }
          g.save(); g.translate(P.x, P.y); g.rotate(P.a); g.globalAlpha = Math.min(1, P.life);
          const s = P.segs;
          for (let q = 0; q < s.length; q += 5) {
            g.strokeStyle = C.amber; g.lineWidth = Math.max(1, (D + 1 - s[q + 4]) * 1.4);
            g.beginPath(); g.moveTo(s[q], s[q + 1]); g.lineTo(s[q + 2], s[q + 3]); g.stroke();
            if (s[q + 4] >= D - 1) { g.fillStyle = C.amber; g.beginPath(); g.arc(s[q + 2], s[q + 3], 4, 0, 6.283); g.fill(); }
          }
          g.restore();
        }
        // blade trail
        g.strokeStyle = C.cyan; g.lineWidth = 3;
        for (let q = 0; q + 5 < trail.length; q += 3) {
          trail[q + 2] -= d;
          if (trail[q + 2] <= 0) continue;
          g.globalAlpha = trail[q + 2] * 2.5; g.beginPath(); g.moveTo(trail[q], trail[q + 1]); g.lineTo(trail[q + 3], trail[q + 4]); g.stroke();
        }
        if (!down && trail.length && trail[trail.length - 1] <= 0) trail.length = 0;
        g.globalAlpha = 1;
        g.save(); g.translate(0, 34 - H + 14); hint(g, 'swipe across branches to prune, click sky for a gust'); g.restore();
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4plant-shy-meadow', title: 'Shy flower meadow', aka: 'flowers open on hover, blooming meadow, petals unfold, bee trail, pollen burst', tool: 'Canvas 2D + eased petals', runs: 'CPU',
    notice: 'A meadow of closed buds sways in the breeze, and each flower opens its petals when something passes close, then slowly folds shut again. A wandering bee opens a trail of flowers on its own, and every flower eases its openness toward a target with its own speed, so the field ripples like a wave. Move the pointer through the meadow to open a path of blooms, and click to blow a puff of pollen.',
    use: 'hover effects, garden or spring themes, friendly landing pages',
    params: [
      { key: 'count', label: 'Flowers', min: 10, max: 80, step: 1, value: 44 },
      { key: 'petals', label: 'Petals', min: 4, max: 12, step: 1, value: 7 },
      { key: 'reach', label: 'Reach', unit: ' px', min: 30, max: 160, step: 5, value: 80 },
      { key: 'linger', label: 'Linger', unit: ' s', min: 0.3, max: 5, step: 0.1, value: 1.6 },
    ],
    prompt: 'A dark meadow of {count} closed flower buds on swaying stems, each flower opening {petals} petals when the pointer passes within {reach} and folding shut after {linger}, a small bee wandering and opening a trail of blooms, pollen puffs on click, flat vector style in coral, amber, violet and cyan on a near-black background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MF = 80, MPOL = 400;
      const fx = new Float32Array(MF), fh = new Float32Array(MF), fo = new Float32Array(MF), fhold = new Float32Array(MF), fph = new Float32Array(MF), fsz = new Float32Array(MF);
      const fcol = [];
      const cols = [C.coral, C.amber, C.violet, C.cyan, C.cream];
      const tipX = new Float32Array(MF), tipY = new Float32Array(MF);
      const rng = EX.rng(11);
      for (let i = 0; i < MF; i++) {
        fx[i] = 0; fh[i] = 0; fph[i] = rng() * 6.28; fsz[i] = 9 + rng() * 8; fcol.push(cols[i % cols.length]);
      }
      let builtCount = -1;
      const layout = () => {
        const N = L.p.count | 0;
        const r = EX.rng(5);
        for (let i = 0; i < N; i++) { fx[i] = 20 + (i + 0.5) / N * 600 + (r() - 0.5) * (560 / N); fh[i] = 70 + r() * 170; }
        builtCount = L.p.count;
      };
      const px = new Float32Array(MPOL), py = new Float32Array(MPOL), pvx = new Float32Array(MPOL), pvy = new Float32Array(MPOL), pl = new Float32Array(MPOL);
      let pi = 0;
      const puff = (x, y, k) => {
        for (let j = 0; j < k; j++) {
          const a = Math.random() * 6.283, s = 30 + Math.random() * 140;
          px[pi] = x; py[pi] = y; pvx[pi] = Math.cos(a) * s; pvy[pi] = Math.sin(a) * s - 40; pl[pi] = 1 + Math.random();
          pi = (pi + 1) % MPOL;
        }
      };
      let mx = -999, my = -999, inside = false;
      stage.addEventListener('pointermove', e => { [mx, my] = at(stage, e); inside = true; });
      stage.addEventListener('pointerleave', () => { inside = false; });
      stage.addEventListener('pointerdown', e => {
        [mx, my] = at(stage, e); inside = true; puff(mx, my, 60);
        const N = L.p.count | 0;
        for (let i = 0; i < N; i++) { const dx = tipX[i] - mx, dy = tipY[i] - my; if (dx * dx + dy * dy < 160 * 160) fhold[i] = L.p.linger + 1; }
      });
      let bx = 320, by = 150;
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (L.p.count !== builtCount) layout();
        const N = L.p.count | 0, P = L.p.petals | 0, R2 = L.p.reach * L.p.reach;
        bx = 320 + Math.sin(t * 0.37) * 270 + Math.sin(t * 1.3) * 30;
        by = 170 + Math.sin(t * 0.61) * 80 + Math.cos(t * 2.1) * 15;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, 318, W, 42);
        g.lineCap = 'round';
        for (let i = 0; i < N; i++) {
          const sway = Math.sin(t * 1.1 + fph[i]) * 6 + Math.sin(t * 0.4 + fx[i] * 0.01) * 5;
          const bxs = fx[i], bys = 320, tx = fx[i] + sway, ty = 320 - fh[i];
          tipX[i] = tx; tipY[i] = ty;
          let dx = tx - bx, dy = ty - by;
          if (dx * dx + dy * dy < R2 * 0.6) fhold[i] = L.p.linger;
          if (inside) { dx = tx - mx; dy = ty - my; if (dx * dx + dy * dy < R2) fhold[i] = L.p.linger; }
          fhold[i] = Math.max(0, fhold[i] - d);
          const target = fhold[i] > 0 ? 1 : 0;
          const k = target ? 5 : 1.6;
          fo[i] += (target - fo[i]) * Math.min(1, k * d);
          g.strokeStyle = C.green; g.globalAlpha = 0.7; g.lineWidth = 2.5;
          g.beginPath(); g.moveTo(bxs, bys); g.quadraticCurveTo(bxs, bys - fh[i] * 0.5, tx, ty); g.stroke();
          // leaf
          g.fillStyle = C.green; g.globalAlpha = 0.5;
          g.beginPath(); g.ellipse(bxs + 7 + sway * 0.2, bys - fh[i] * 0.3, 8, 3, -0.6, 0, 6.283); g.fill();
          // petals
          const o = EX.ease.back(Math.min(1, Math.max(0, fo[i])));
          const s = fsz[i];
          g.fillStyle = fcol[i]; g.globalAlpha = 0.95;
          for (let p = 0; p < P; p++) {
            const base = -Math.PI / 2 + (p - (P - 1) / 2) * (0.22 + 5.8 / P * o * 0.95);
            const pl2 = s * (0.7 + 0.5 * o);
            const cx = tx + Math.cos(base) * pl2 * 0.55, cy = ty + Math.sin(base) * pl2 * 0.55;
            g.beginPath(); g.ellipse(cx, cy, pl2 * 0.55, s * (0.18 + 0.2 * o), base, 0, 6.283); g.fill();
          }
          if (fo[i] > 0.3) { g.fillStyle = C.amber; g.globalAlpha = Math.min(1, (fo[i] - 0.3) * 2); g.beginPath(); g.arc(tx, ty, s * 0.28, 0, 6.283); g.fill(); }
          if (fo[i] > 0.9 && Math.random() < d * 0.8) puff(tx, ty, 2);
        }
        // pollen
        g.fillStyle = C.amber;
        for (let j = 0; j < MPOL; j++) {
          if (pl[j] <= 0) continue;
          pl[j] -= d; pvx[j] *= 1 - 1.5 * d; pvy[j] = pvy[j] * (1 - 1.5 * d) + 30 * d;
          px[j] += pvx[j] * d; py[j] += pvy[j] * d;
          g.globalAlpha = Math.max(0, Math.min(1, pl[j])) * 0.8; g.fillRect(px[j] - 1.5, py[j] - 1.5, 3, 3);
        }
        // bee
        g.globalAlpha = 1;
        g.fillStyle = C.amber; g.beginPath(); g.ellipse(bx, by, 7, 5, 0, 0, 6.283); g.fill();
        g.fillStyle = C.bg; g.fillRect(bx - 1.5, by - 5, 3, 10);
        g.fillStyle = C.cream; g.globalAlpha = 0.6;
        const flap = Math.sin(t * 40) * 3;
        g.beginPath(); g.ellipse(bx - 2, by - 7 - flap * 0.3, 5, 3 + flap * 0.4, -0.4, 0, 6.283); g.fill();
        g.globalAlpha = 1;
        hint(g, 'move through the meadow to open flowers, click for pollen');
      };
    },
  });
})();
