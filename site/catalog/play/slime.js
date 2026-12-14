/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground slime toy: a slime you slice into pieces that crawl back together (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s, y) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, y); g.globalAlpha = 1; };


  EX.add({
    cat: 'play', id: 'w4slime-slice', title: 'Slime you can slice', aka: 'slice the slime, split and merge blobs, cut goo, self healing slime, metaball marching squares', tool: 'Canvas 2D + marching squares metaballs', runs: 'CPU',
    notice: 'A violet slime drifts around, gets cut into pieces and the pieces crawl back together and fuse. Each piece is a point with a radius, and a marching squares outline of the summed field draws them as one skin, so two pieces grow a neck when they touch. Drag across the slime to slice it; an off-center cut gives a big piece and a small one.',
    use: 'toy apps, fruit slicing game feel, liquid logos, loaders',
    params: [
      { key: 'size', label: 'Size', min: 40, max: 95, step: 1, value: 72 },
      { key: 'pull', label: 'Pull together', min: 0, max: 1, step: 0.05, value: 0.5 },
      { key: 'heal', label: 'Time before merge', unit: ' s', min: 0.3, max: 4, step: 0.1, value: 1.2 },
    ],
    prompt: 'A glossy violet slime blob of radius {size} drifting on a near-black background, a fast cream slash cuts it in two, the halves fly apart, then crawl back with pull {pull} and fuse into one skin again after {heal}, metaball necks where pieces touch, soft highlights, flat vector style.',
    controls: [{ label: 'Chop it up', fn: L => { if (L.chop) L.chop(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MB = 16, CS = 6, GW = Math.ceil(W / CS), GH = H / CS, GW1 = GW + 1, MS = 24;
      const bx = new Float32Array(MB), by = new Float32Array(MB), bvx = new Float32Array(MB), bvy = new Float32Array(MB), br = new Float32Array(MB), cool = new Float32Array(MB);
      const F = new Float32Array(GW1 * (GH + 1));
      const sl = new Float32Array(MS * 5), qx = new Float32Array(4), qy = new Float32Array(4), qv = new Float32Array(4);
      const rnd = EX.rng(77);
      let n = 1, down = false, mx = 0, my = 0, time = 0, lastIn = -9, auto = 1, si = 0;
      bx[0] = 320; by[0] = 180; br[0] = L.p.size; bvx[0] = 40; bvy[0] = -20;
      const slash = (x0, y0, x1, y1) => { const o = si * 5; sl[o] = x0; sl[o + 1] = y0; sl[o + 2] = x1; sl[o + 3] = y1; sl[o + 4] = time; si = (si + 1) % MS; };
      /** Splits blob i along direction (ux, uy); s is the signed cut offset from -1 to 1. */
      const split = (i, ux, uy, s) => {
        if (n >= MB || br[i] < 13) return false;
        const A = br[i] * br[i], f = 0.5 + 0.38 * s, r1 = Math.sqrt(A * f), r2 = Math.sqrt(A * (1 - f)), nx = -uy, ny = ux, j = n++;
        const x = bx[i], y = by[i], off = br[i] * 0.4;
        bx[j] = x - nx * off; by[j] = y - ny * off; br[j] = r2; bvx[j] = bvx[i] - nx * 170; bvy[j] = bvy[i] - ny * 170;
        bx[i] = x + nx * off; by[i] = y + ny * off; br[i] = r1; bvx[i] += nx * 170; bvy[i] += ny * 170;
        cool[i] = cool[j] = L.p.heal;
        return true;
      };
      L.chop = () => {
        const m = n;
        for (let i = 0; i < m; i++) { const a = rnd() * 6.2832, ux = Math.cos(a), uy = Math.sin(a); if (split(i, ux, uy, rnd() * 0.6 - 0.3)) slash(bx[i] - ux * 80, by[i] - uy * 80, bx[i] + ux * 80, by[i] + uy * 80); }
      };
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); mx = x; my = y; down = true; lastIn = time; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e);
        if (down) {
          lastIn = time;
          const ex = x - mx, ey = y - my, len = Math.hypot(ex, ey);
          if (len > 0.5) {
            slash(mx, my, x, y);
            const ux = ex / len, uy = ey / len, m = n;
            for (let i = 0; i < m; i++) {
              if (cool[i] > L.p.heal - 0.25) continue;
              const rx = bx[i] - mx, ry = by[i] - my, along = rx * ux + ry * uy, side = rx * -uy + ry * ux;
              if (along >= 0 && along <= len && Math.abs(side) < br[i] * 0.85) split(i, ux, uy, side / br[i]);
            }
          }
        }
        mx = x; my = y;
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const contour = th => {
        g.beginPath();
        for (let j = 0; j < GH; j++) {
          let run = -1;
          const y0 = j * CS;
          for (let i = 0; i < GW; i++) {
            const k = j * GW1 + i, a = F[k], b = F[k + 1], c = F[k + GW1 + 1], e = F[k + GW1];
            const m = (a > th ? 1 : 0) + (b > th ? 2 : 0) + (c > th ? 4 : 0) + (e > th ? 8 : 0);
            if (m === 15) { if (run < 0) run = i; continue; }
            if (run >= 0) { g.rect(run * CS, y0, (i - run) * CS, CS); run = -1; }
            if (m === 0) continue;
            const x0 = i * CS;
            qx[0] = x0; qy[0] = y0; qv[0] = a; qx[1] = x0 + CS; qy[1] = y0; qv[1] = b; qx[2] = x0 + CS; qy[2] = y0 + CS; qv[2] = c; qx[3] = x0; qy[3] = y0 + CS; qv[3] = e;
            let first = true;
            for (let q = 0; q < 4; q++) {
              const p = (q + 1) & 3, in0 = qv[q] > th, in1 = qv[p] > th;
              if (in0) { if (first) { g.moveTo(qx[q], qy[q]); first = false; } else g.lineTo(qx[q], qy[q]); }
              if (in0 !== in1) {
                const u = (th - qv[q]) / (qv[p] - qv[q]), x = qx[q] + (qx[p] - qx[q]) * u, y = qy[q] + (qy[p] - qy[q]) * u;
                if (first) { g.moveTo(x, y); first = false; } else g.lineTo(x, y);
              }
            }
            g.closePath();
          }
          if (run >= 0) g.rect(run * CS, y0, (GW - run) * CS, CS);
        }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), pull = L.p.pull;
        time += d;
        // keep the total amount of slime equal to the size slider
        let A = 0; for (let i = 0; i < n; i++) A += br[i] * br[i];
        const sc = Math.sqrt(L.p.size * L.p.size / A); if (Math.abs(sc - 1) > 0.002) for (let i = 0; i < n; i++) br[i] *= sc;
        if (time - lastIn > 2.5) {
          auto -= d;
          if (auto <= 0) {
            auto = 1.5 + rnd() * 1.5;
            let big = -1; for (let i = 0; i < n; i++) if (cool[i] <= 0 && br[i] > 22 && (big < 0 || br[i] > br[big])) big = i;
            if (big >= 0 && n < 7) { const a = rnd() * 6.2832, ux = Math.cos(a), uy = Math.sin(a), x = bx[big], y = by[big], q = br[big] * 1.5; if (split(big, ux, uy, rnd() * 0.8 - 0.4)) slash(x - ux * q, y - uy * q, x + ux * q, y + uy * q); }
          }
        }
        for (let i = 0; i < n; i++) {
          cool[i] = Math.max(0, cool[i] - d);
          bvx[i] += (EX.noise(time * 0.35, i * 7.3) - 0.5) * 160 * d + (320 - bx[i]) * 0.25 * d;
          bvy[i] += (EX.noise(time * 0.35, i * 7.3 + 40) - 0.5) * 160 * d + (180 - by[i]) * 0.25 * d;
        }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const ex = bx[j] - bx[i], ey = by[j] - by[i], dd = Math.hypot(ex, ey) || 0.01, ux = ex / dd, uy = ey / dd, sum = br[i] + br[j];
          const mi = br[i] * br[i], mj = br[j] * br[j], tot = mi + mj;
          let f;
          if (cool[i] > 0 || cool[j] > 0) f = dd < sum * 1.15 ? -(sum * 1.15 - dd) * 14 : 0;
          else f = 60 + pull * 520;
          bvx[i] += ux * f * d * mj / tot; bvy[i] += uy * f * d * mj / tot; bvx[j] -= ux * f * d * mi / tot; bvy[j] -= uy * f * d * mi / tot;
        }
        const drag = Math.exp(-1.6 * d);
        for (let i = 0; i < n; i++) {
          bvx[i] *= drag; bvy[i] *= drag; bx[i] += bvx[i] * d; by[i] += bvy[i] * d;
          const r = br[i];
          if (bx[i] < r) { bx[i] = r; bvx[i] = Math.abs(bvx[i]) * 0.6; } else if (bx[i] > W - r) { bx[i] = W - r; bvx[i] = -Math.abs(bvx[i]) * 0.6; }
          if (by[i] < r) { by[i] = r; bvy[i] = Math.abs(bvy[i]) * 0.6; } else if (by[i] > H - r) { by[i] = H - r; bvy[i] = -Math.abs(bvy[i]) * 0.6; }
        }
        // merge on contact
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          if (cool[i] > 0 || cool[j] > 0) continue;
          if (Math.hypot(bx[j] - bx[i], by[j] - by[i]) > (br[i] + br[j]) * 0.6) continue;
          const mi = br[i] * br[i], mj = br[j] * br[j], tot = mi + mj;
          bx[i] = (bx[i] * mi + bx[j] * mj) / tot; by[i] = (by[i] * mi + by[j] * mj) / tot;
          bvx[i] = (bvx[i] * mi + bvx[j] * mj) / tot; bvy[i] = (bvy[i] * mi + bvy[j] * mj) / tot; br[i] = Math.sqrt(tot);
          n--; bx[j] = bx[n]; by[j] = by[n]; bvx[j] = bvx[n]; bvy[j] = bvy[n]; br[j] = br[n]; cool[j] = cool[n]; j--;
        }
        // field
        for (let j = 0; j <= GH; j++) for (let i = 0; i <= GW; i++) {
          const x = i * CS, y = j * CS; let v = 0;
          for (let b = 0; b < n; b++) { const ex = x - bx[b], ey = y - by[b]; v += br[b] * br[b] / (ex * ex + ey * ey + 1); }
          F[j * GW1 + i] = v;
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.violet; contour(1); g.fill();
        g.fillStyle = C.cream; g.globalAlpha = 0.1; contour(1.7); g.fill(); g.globalAlpha = 0.1; contour(3); g.fill();
        g.globalAlpha = 0.7;
        for (let i = 0; i < n; i++) { const r = br[i]; g.beginPath(); g.ellipse(bx[i] - r * 0.36, by[i] - r * 0.42, r * 0.2, r * 0.1, -0.6, 0, 6.2832); g.fill(); }
        g.globalAlpha = 1;
        // slashes
        g.strokeStyle = C.cream; g.lineCap = 'round';
        for (let s = 0; s < MS; s++) {
          const o = s * 5, age = time - sl[o + 4];
          if (sl[o + 4] === 0 || age > 0.35) continue;
          g.globalAlpha = 1 - age / 0.35; g.lineWidth = 4 * (1 - age / 0.35) + 0.5;
          g.beginPath(); g.moveTo(sl[o], sl[o + 1]); g.lineTo(sl[o + 2], sl[o + 3]); g.stroke();
        }
        g.globalAlpha = 1;
        hint(g, 'drag across the slime to slice it', H - 14);
      };
    },
  });
})();
