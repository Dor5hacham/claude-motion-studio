/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground desert toy: tumbleweeds made of tangled curves that roll and bounce over dunes in gusts you can blow (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  EX.add({
    cat: 'play', id: 'w4tumble-dune-weeds', title: 'Tumbleweeds on the dunes', aka: 'tumbleweed, desert wind toy, rolling brush balls, gusts over sand dunes, bouncing tangle balls', tool: 'Canvas 2D + circle physics', runs: 'CPU',
    notice: 'Tumbleweeds made of tangled loops roll and hop over sand dunes while the wind comes in gusts. Each one is a circle body that bounces off the dune slope and off the others, puffs dust on each landing and drops twigs on hard hits. Drag across the stage to blow the wind in that direction (drag up to lift them), or click to puff the nearest ones away.',
    use: 'playful hero sections, game feel prototypes, wind and bounce explainers',
    params: [
      { key: 'weeds', label: 'Tumbleweeds', min: 1, max: 12, step: 1, value: 6 },
      { key: 'gust', label: 'Wind', min: 0, max: 2, step: 0.05, value: 1 },
      { key: 'bounce', label: 'Bounce', min: 0.2, max: 0.95, step: 0.05, value: 0.65 },
      { key: 'tangle', label: 'Tangle', min: 2, max: 9, step: 1, value: 6 },
    ],
    prompt: 'Desert tumbleweeds made of tangled looping curves, {weeds} of them rolling and bouncing over dark sand dunes in gusts of wind (strength {gust}), bounce {bounce}, each ball drawn from {tangle} tangled loops, dust puffs on each landing and twigs breaking off on hard hits, a low coral sun and one green cactus, flat vector style in amber, cream and coral on a near-black background.',
    controls: [{ label: 'Big gust', fn: L => { if (L.gust) L.gust(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAXW = 12, LOOPS = 9, NP = 30, ND = 400, NB = 160, NS = 36, GR = 520;
      const rnd = EX.rng(41);
      const gy = x => 262 + 26 * Math.sin(x * 0.011 + 0.6) + 14 * Math.sin(x * 0.027 + 2) + 5 * Math.sin(x * 0.06);
      const gs = x => 26 * 0.011 * Math.cos(x * 0.011 + 0.6) + 14 * 0.027 * Math.cos(x * 0.027 + 2) + 5 * 0.06 * Math.cos(x * 0.06);
      const fy = x => 216 + 18 * Math.sin(x * 0.008 + 1.7) + 8 * Math.sin(x * 0.021);
      const COL = [C.amber, C.cream, C.amber, C.coral, C.amber, C.cream, C.amber, C.coral, C.cream];
      const weeds = [];
      for (let i = 0; i < MAXW; i++) {
        const pts = new Float32Array(LOOPS * NP * 2);
        for (let k = 0; k < LOOPS; k++) {
          const k1 = 2 + Math.floor(rnd() * 3), k2 = 5 + Math.floor(rnd() * 4), p1 = rnd() * 6.283, p2 = rnd() * 6.283;
          const sx = 0.45 + 0.55 * rnd(), phi = rnd() * 3.1416, om = k === 0 ? 0 : 0.08 + 0.3 * rnd(), oa = rnd() * 6.283, cp = Math.cos(phi), sp = Math.sin(phi);
          for (let j = 0; j < NP; j++) {
            const a = j / NP * 6.2832;
            const rad = k === 0 ? 0.92 + 0.08 * Math.sin(a * k2 + p2) : (1 - om) * (0.8 + 0.13 * Math.sin(a * k1 + p1) + 0.07 * Math.sin(a * k2 + p2));
            const lx = rad * Math.cos(a) * (k === 0 ? 1 : sx), ly = rad * Math.sin(a);
            pts[(k * NP + j) * 2] = lx * cp - ly * sp + om * Math.cos(oa); pts[(k * NP + j) * 2 + 1] = lx * sp + ly * cp + om * Math.sin(oa);
          }
        }
        const r0 = 15 + rnd() * 15, x = (i * 173 + 40) % W;
        weeds.push({ x, y: gy(x) - r0 - rnd() * 70, vx: 90 + rnd() * 60, vy: 0, r0, r: r0, worn: 0, ang: rnd() * 6, spin: 0, pts });
      }
      const dx = new Float32Array(ND), dy = new Float32Array(ND), dvx = new Float32Array(ND), dvy = new Float32Array(ND), dl = new Float32Array(ND), ds = new Float32Array(ND);
      const bx = new Float32Array(NB), by = new Float32Array(NB), bvx = new Float32Array(NB), bvy = new Float32Array(NB), ba = new Float32Array(NB), bs = new Float32Array(NB), bl = new Float32Array(NB);
      const sx = new Float32Array(NS), sy = new Float32Array(NS), sf = new Float32Array(NS);
      for (let i = 0; i < NS; i++) { sx[i] = rnd() * W; sy[i] = 20 + rnd() * 300; sf[i] = 0.5 + rnd(); }
      let di = 0, bi = 0, time = 0, uwx = 0, uwy = 0, down = false, mx = -999, my = -999, seen = false;
      const dust = (x, y, n, sp) => {
        for (let k = 0; k < n; k++) {
          const a = -Math.random() * 3.1416, v = sp * (0.3 + Math.random());
          dx[di] = x; dy[di] = y; dvx[di] = Math.cos(a) * v; dvy[di] = Math.sin(a) * v * 0.6; dl[di] = 1; ds[di] = 2 + Math.random() * 4; di = (di + 1) % ND;
        }
      };
      const bits = (x, y, vx, vy, n) => {
        for (let k = 0; k < n; k++) {
          bx[bi] = x; by[bi] = y; bvx[bi] = vx + (Math.random() - 0.5) * 160; bvy[bi] = vy - Math.random() * 140;
          ba[bi] = Math.random() * 6.28; bs[bi] = (Math.random() - 0.5) * 20; bl[bi] = 2 + Math.random() * 2; bi = (bi + 1) % NB;
        }
      };
      L.gust = () => { uwx += 700; uwy -= 300; };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y; down = true; seen = true;
        stage.setPointerCapture(e.pointerId);
        const n = L.p.weeds | 0;
        for (let i = 0; i < n; i++) {
          const w = weeds[i], ex = w.x - x, ey = w.y - y, dd = Math.hypot(ex, ey) || 1;
          if (dd < 160) { const k = 320 * (1 - dd / 160); w.vx += ex / dd * k; w.vy += ey / dd * k - 110; }
        }
        dust(x, y, 14, 90);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e);
        if (seen) { const k = down ? 7 : 2; uwx = clamp(uwx + (x - mx) * k, -900, 900); uwy = clamp(uwy + (y - my) * k, -800, 500); }
        mx = x; my = y; seen = true;
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { if (!down) seen = false; });

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const n = clamp(L.p.weeds | 0, 1, MAXW), e0 = L.p.bounce, nz = EX.noise(time * 0.22, 5.3);
        const fade = Math.exp(-1.4 * d);
        uwx *= fade; uwy *= fade;
        const wx = 25 + L.p.gust * (80 + 290 * nz) + uwx;

        for (let i = 0; i < n; i++) {
          const w = weeds[i];
          w.worn = Math.max(0, w.worn - d * 0.03); w.r = w.r0 * (1 - w.worn);
          const near = seen ? 0.45 + 0.55 * Math.exp(-((w.x - mx) ** 2 + (w.y - my) ** 2) / 40000) : 1;
          w.vx += (wx - w.vx) * 1.6 * d;
          w.vy += (GR + uwy * 1.5 * near) * d;
          w.x += w.vx * d; w.y += w.vy * d; w.ang += w.spin * d;
          if (w.y < -200) { w.y = -200; if (w.vy < 0) w.vy = 0; }
          const s = gs(w.x), il = 1 / Math.sqrt(1 + s * s), nx = s * il, ny = -il, gap = (gy(w.x) - w.y) * il;
          if (gap < w.r) {
            const pen = w.r - gap; w.x += nx * pen; w.y += ny * pen;
            const vn = w.vx * nx + w.vy * ny;
            if (vn < 0) {
              const imp = -vn, e = imp < 45 ? 0 : e0;
              w.vx -= (1 + e) * vn * nx; w.vy -= (1 + e) * vn * ny;
              if (imp > 70) dust(w.x - nx * w.r, w.y - ny * w.r, Math.min(14, 3 + imp / 30 | 0), 30 + imp * 0.25);
              if (imp > 170) { bits(w.x, w.y, w.vx * 0.5, -60, 2 + (imp / 120 | 0)); w.worn = Math.min(0.3, w.worn + 0.04); }
              if (imp < 45 && Math.abs(w.vx) > 60 && Math.random() < d * 3) w.vy = -(0.3 + 0.6 * Math.random()) * Math.abs(w.vx) * (0.5 + e0);
              // a stalled weed gets a small stray puff, so calm air is not a dead stage
              else if (imp < 45 && Math.abs(w.vx) < 40 && Math.random() < d * 0.4) { w.vy = -(120 + 45 * Math.random()); w.vx += 50 + 70 * Math.random(); }
            }
            const vt = w.vx * il + w.vy * s * il;
            w.spin += (vt / w.r - w.spin) * Math.min(1, 12 * d);
            if (Math.abs(vt) > 110 && Math.random() < d * 14) dust(w.x - nx * w.r, w.y - ny * w.r, 1, 22);
          }
          if (w.x > W + 70) { w.x = -60; w.y = Math.min(w.y, gy(-60) - w.r); }
          else if (w.x < -70) { w.x = W + 60; w.y = Math.min(w.y, gy(W + 60) - w.r); }
        }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const a = weeds[i], b = weeds[j], ex = b.x - a.x, ey = b.y - a.y, rr = a.r + b.r, d2 = ex * ex + ey * ey;
          if (d2 >= rr * rr || d2 < 0.01) continue;
          const dd = Math.sqrt(d2), nx = ex / dd, ny = ey / dd, pen = (rr - dd) * 0.5;
          a.x -= nx * pen; a.y -= ny * pen; b.x += nx * pen; b.y += ny * pen;
          const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (vn < 0) {
            const imp = -(1 + 0.8) * vn * 0.5;
            a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
            if (vn < -70) { bits(a.x + nx * a.r, a.y + ny * a.r, (a.vx + b.vx) * 0.5, -40, 4); a.worn = Math.min(0.3, a.worn + 0.03); b.worn = Math.min(0.3, b.worn + 0.03); }
          }
        }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // sun and far ridge
        g.fillStyle = C.amber; g.globalAlpha = 0.1; g.beginPath(); g.arc(516, 196, 74, 0, 6.2832); g.fill();
        g.fillStyle = C.coral; g.globalAlpha = 0.9; g.beginPath(); g.arc(516, 196, 44, 0, 6.2832); g.fill();
        g.globalAlpha = 1; g.fillStyle = C.bg; g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 16) g.lineTo(x, fy(x));
        g.lineTo(W, H); g.fill();
        g.fillStyle = C.navy; g.globalAlpha = 0.55; g.fill(); g.globalAlpha = 1;
        // wind streaks
        g.strokeStyle = C.cream; g.globalAlpha = 0.16; g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath();
        for (let i = 0; i < NS; i++) {
          sx[i] += wx * sf[i] * d; sy[i] += uwy * 0.25 * sf[i] * d;
          if (sx[i] > W + 60) sx[i] -= W + 120; else if (sx[i] < -60) sx[i] += W + 120;
          if (sy[i] > 330) sy[i] -= 310; else if (sy[i] < 20) sy[i] += 310;
          g.moveTo(sx[i], sy[i]); g.lineTo(sx[i] - wx * 0.14 * sf[i] - 3, sy[i] - uwy * 0.035 * sf[i]);
        }
        g.stroke(); g.globalAlpha = 1;
        // near dune
        g.fillStyle = C.navy; g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 8) g.lineTo(x, gy(x));
        g.lineTo(W, H); g.fill();
        g.strokeStyle = C.amber; g.lineWidth = 2; g.globalAlpha = 0.8; g.beginPath();
        for (let x = 0; x <= W; x += 8) { if (x) g.lineTo(x, gy(x)); else g.moveTo(x, gy(x)); }
        g.stroke();
        g.lineWidth = 1; g.globalAlpha = 0.16; g.setLineDash([10, 9]);
        for (let k = 1; k <= 3; k++) { g.beginPath(); for (let x = 0; x <= W; x += 16) { const y = gy(x + k * 22) + k * 17; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
        g.setLineDash([]); g.globalAlpha = 1;
        // cactus that leans with the wind
        const cx = 118, cy = gy(cx) + 3, lean = clamp(wx * 0.014, -9, 9);
        g.strokeStyle = C.green; g.lineWidth = 11; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx, cy - 34, cx + lean, cy - 66); g.stroke();
        g.lineWidth = 7; g.beginPath(); g.moveTo(cx + lean * 0.3, cy - 26); g.lineTo(cx - 17 + lean * 0.4, cy - 28); g.lineTo(cx - 17 + lean * 0.7, cy - 46); g.stroke();
        g.beginPath(); g.moveTo(cx + lean * 0.5, cy - 38); g.lineTo(cx + 16 + lean * 0.6, cy - 40); g.lineTo(cx + 16 + lean * 0.9, cy - 55); g.stroke();
        // twigs
        g.strokeStyle = C.amber; g.lineWidth = 1.6; g.globalAlpha = 0.85; g.beginPath();
        for (let i = 0; i < NB; i++) {
          if (bl[i] <= 0) continue;
          bl[i] -= d;
          bvx[i] += (wx * 0.6 - bvx[i]) * 1.2 * d; bvy[i] += GR * d;
          bx[i] += bvx[i] * d; by[i] += bvy[i] * d; ba[i] += bs[i] * d;
          const gh = gy(bx[i]) - 2;
          if (by[i] > gh) { by[i] = gh; bvy[i] *= -0.3; bvx[i] *= 0.9; bs[i] *= 0.8; }
          const len = 5 * Math.min(1, bl[i]), ca = Math.cos(ba[i]) * len, sa = Math.sin(ba[i]) * len;
          g.moveTo(bx[i] - ca, by[i] - sa); g.lineTo(bx[i] + ca, by[i] + sa);
        }
        g.stroke(); g.globalAlpha = 1;
        // shadows, then the tangled balls
        g.fillStyle = C.bg;
        for (let i = 0; i < n; i++) {
          const w = weeds[i], gh = gy(w.x), hgt = Math.max(0, gh - w.y - w.r), k = 1 / (1 + hgt * 0.02);
          g.globalAlpha = 0.5 * k; g.beginPath(); g.ellipse(w.x, gh + 2, w.r * (0.6 + 0.5 * k), 3.5, Math.atan(gs(w.x)), 0, 6.2832); g.fill();
        }
        g.globalAlpha = 0.9; g.lineJoin = 'round';
        const nl = clamp(L.p.tangle | 0, 1, LOOPS);
        for (let i = 0; i < n; i++) {
          const w = weeds[i], p = w.pts;
          g.save(); g.translate(w.x, w.y); g.rotate(w.ang); g.scale(w.r, w.r); g.lineWidth = 1.5 / w.r;
          for (let k = 0; k < nl; k++) {
            g.strokeStyle = COL[k]; g.beginPath();
            const o = k * NP * 2; g.moveTo(p[o], p[o + 1]);
            for (let j = 1; j < NP; j++) g.lineTo(p[o + j * 2], p[o + j * 2 + 1]);
            g.closePath(); g.stroke();
          }
          g.restore();
        }
        // dust
        g.fillStyle = C.amber;
        for (let i = 0; i < ND; i++) {
          if (dl[i] <= 0) continue;
          dl[i] -= d * 1.3;
          dvx[i] += (wx * 0.5 - dvx[i]) * 2 * d; dvy[i] -= 18 * d;
          dx[i] += dvx[i] * d; dy[i] += dvy[i] * d;
          if (dl[i] <= 0) continue;
          g.globalAlpha = dl[i] * 0.32; g.beginPath(); g.arc(dx[i], dy[i], ds[i] * (1.9 - dl[i]), 0, 6.2832); g.fill();
        }
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('drag to blow the wind, click to puff', 14, H - 14); g.globalAlpha = 1;
      };
    },
  });
})();
