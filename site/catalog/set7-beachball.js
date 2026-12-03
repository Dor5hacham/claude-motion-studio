/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground toy: a stadium crowd bats striped beach balls around while you tap them yourself (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  /** @param {string} h @returns {number[]} */
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  EX.add({
    cat: 'play', id: 'w4beach-crowd-ball', title: 'Beach ball over the crowd', aka: 'stadium beach ball, keep it up, crowd volley, pseudo-3D sphere stripes, squash on impact, anticipation wave', tool: 'Canvas 2D + per-pixel sphere shading', runs: 'CPU',
    notice: 'Striped beach balls float over a night stadium crowd, and the fans under each ball lift their hands in a wave toward the spot where it will land, then bat it back up. Every ball is shaded pixel by pixel as a real sphere with a tumbling 3D rotation, so its six stripes turn and squash along each hit. Tap or swipe a ball to bat it yourself, or tap the crowd to make the fans jump and cheer.',
    use: 'sports and event hero sections, game feel prototypes, squash and stretch lessons, playful loading screens',
    params: [
      { key: 'balls', label: 'Balls', min: 1, max: 4, step: 1, value: 2 },
      { key: 'size', label: 'Ball size', min: 18, max: 56, step: 1, value: 32 },
      { key: 'grav', label: 'Gravity', min: 150, max: 900, step: 10, value: 380 },
      { key: 'eager', label: 'Crowd eagerness', min: 0, max: 1, step: 0.05, value: 0.6 },
    ],
    prompt: 'A side view of a night stadium crowd in three rows batting {balls} striped beach balls into the air, ball size {size}, gravity {grav}, crowd eagerness {eager}, hands rising in a wave toward where each ball will land, each ball tumbling with its six stripes turning in 3D and squashing on every hit, floodlights over the stands, flat vector style in coral, amber, cyan and cream on a near-black background.',
    controls: [{ label: 'Drop the balls again', fn: L => { if (L.drop) L.drop(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = Math.random;

      // Static background: sky, floodlight cones and the distant upper tier, drawn once.
      const bgc = document.createElement('canvas'); bgc.width = W; bgc.height = H;
      const bg = bgc.getContext('2d');
      const sky = bg.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, C.bg); sky.addColorStop(1, C.navy);
      bg.fillStyle = sky; bg.fillRect(0, 0, W, H);
      for (const lx of [70, 570]) {
        const cone = bg.createRadialGradient(lx, 52, 4, lx, 52, 300); cone.addColorStop(0, 'rgba(244,239,230,0.22)'); cone.addColorStop(1, 'rgba(244,239,230,0)');
        bg.fillStyle = cone; bg.fillRect(0, 0, W, H);
        bg.fillStyle = C.cream; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) bg.fillRect(lx - 16 + i * 9, 44 + j * 9, 6, 6);
        bg.fillStyle = C.navy; bg.fillRect(lx - 2, 64, 4, 88);
      }
      const PAL = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream];
      for (let r = 0; r < 9; r++) {
        const y = 150 + r * 10, gap = 6 + r * 0.6;
        for (let x = (r % 2) * 3; x < W; x += gap) { bg.globalAlpha = 0.18 + 0.03 * r; bg.fillStyle = PAL[(rnd() * 6) | 0]; bg.beginPath(); bg.arc(x, y, 1.6 + r * 0.15, 0, 6.283); bg.fill(); }
      }
      bg.globalAlpha = 0.5; bg.fillStyle = C.amber; bg.fillRect(0, 238, W, 2); bg.globalAlpha = 1;

      // Fans in three rows, drawn back to front.
      const ROWS = [[258, 0.8, 25, 0.6], [291, 0.92, 29, 0.8], [327, 1.06, 33, 1]];
      const MF = 90;
      const fx = new Float32Array(MF), fy = new Float32Array(MF), fs = new Float32Array(MF), fa = new Float32Array(MF), fc = new Uint8Array(MF);
      const fr = new Float32Array(MF), fv = new Float32Array(MF), fj = new Float32Array(MF), fjv = new Float32Array(MF), fl = new Float32Array(MF), fph = new Float32Array(MF);
      let nf = 0;
      ROWS.forEach(([y, s, gap, a], ri) => {
        for (let x = -6 + (ri % 2) * gap * 0.5; x < W + 10 && nf < MF; x += gap) {
          fx[nf] = x + (rnd() - 0.5) * 5; fy[nf] = y + (rnd() - 0.5) * 3; fs[nf] = s; fa[nf] = a; fc[nf] = (rnd() * 5) | 0; fph[nf] = rnd() * 6.283; fr[nf] = 0.15; nf++;
        }
      });
      const handX = (i, side) => { const s = fs[i], ang = (1 - fr[i]) * 2.2 + 0.25; return fx[i] + side * (9 * s + Math.sin(ang) * 22 * s); };
      const handY = i => { const s = fs[i], ang = (1 - fr[i]) * 2.2 + 0.25; return fy[i] + fj[i] + 2 * s - Math.cos(ang) * 22 * s; };

      // Ball texture: one small canvas, shaded per pixel for each ball in turn.
      const S = 96, HS = S / 2;
      const tex = document.createElement('canvas'); tex.width = S; tex.height = S;
      const tg = tex.getContext('2d');
      const img = tg.createImageData(S, S), data = img.data;
      const LX = -0.45, LY = -0.55, LZ = 0.7, LN = Math.hypot(LX, LY, LZ);
      const pix = [];
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = (i + 0.5 - HS) / HS, v = (j + 0.5 - HS) / HS; if (u * u + v * v < 1) pix.push(j * S + i); }
      const NP = pix.length;
      const pIdx = new Int32Array(pix), pu = new Float32Array(NP), pv = new Float32Array(NP), pz = new Float32Array(NP), psh = new Float32Array(NP), psp = new Float32Array(NP), pal = new Float32Array(NP);
      for (let k = 0; k < NP; k++) {
        const i = pIdx[k] % S, j = (pIdx[k] / S) | 0, u = (i + 0.5 - HS) / HS, v = (j + 0.5 - HS) / HS, rr = Math.sqrt(u * u + v * v), z = Math.sqrt(Math.max(0, 1 - rr * rr));
        pu[k] = u; pv[k] = v; pz[k] = z;
        const lam = Math.max(0, (u * LX + v * LY + z * LZ) / LN);
        psh[k] = 0.36 + 0.64 * lam; psp[k] = Math.pow(lam, 28) * 150; pal[k] = Math.min(1, (1 - rr) * HS) * 255;
      }
      const GORE = [C.coral, C.cream, C.cyan, C.amber, C.cream, C.green].map(rgb), CAP = rgb(C.cream);

      // Balls: position, velocity, 3x3 rotation matrix, spin, squash spring.
      const MB = 4;
      const bx = new Float32Array(MB), by = new Float32Array(MB), vx = new Float32Array(MB), vy = new Float32Array(MB), on = new Uint8Array(MB), cool = new Float32Array(MB);
      const M = new Float64Array(MB * 9), wx = new Float32Array(MB), wy = new Float32Array(MB), wz = new Float32Array(MB);
      const sq = new Float32Array(MB), sqv = new Float32Array(MB), sqa = new Float32Array(MB);
      const spawn = k => {
        on[k] = 1; bx[k] = 120 + rnd() * 400; by[k] = -40 - k * 90; vx[k] = (rnd() - 0.5) * 120; vy[k] = 0; cool[k] = 0;
        const o = k * 9; M.fill(0, o, o + 9); M[o] = 1; M[o + 4] = 1; M[o + 8] = 1;
        const a = rnd() * 3, cA = Math.cos(a), sA = Math.sin(a); M[o + 4] = cA; M[o + 5] = -sA; M[o + 7] = sA; M[o + 8] = cA;
        wx[k] = (rnd() - 0.5) * 4; wy[k] = (rnd() - 0.5) * 4; wz[k] = (rnd() - 0.5) * 3; sq[k] = 0; sqv[k] = 0;
      };
      L.drop = () => { for (let k = 0; k < MB; k++) on[k] = 0; };
      const rotate = (k, d) => {
        const w = Math.hypot(wx[k], wy[k], wz[k]), th = w * d; if (th < 1e-6) return;
        const x = wx[k] / w, y = wy[k] / w, z = wz[k] / w, c = Math.cos(th), s = Math.sin(th), t1 = 1 - c;
        const r00 = c + x * x * t1, r01 = x * y * t1 - z * s, r02 = x * z * t1 + y * s;
        const r10 = y * x * t1 + z * s, r11 = c + y * y * t1, r12 = y * z * t1 - x * s;
        const r20 = z * x * t1 - y * s, r21 = z * y * t1 + x * s, r22 = c + z * z * t1;
        const o = k * 9;
        for (let col = 0; col < 3; col++) {
          const a0 = M[o + col], a1 = M[o + 3 + col], a2 = M[o + 6 + col];
          M[o + col] = r00 * a0 + r01 * a1 + r02 * a2; M[o + 3 + col] = r10 * a0 + r11 * a1 + r12 * a2; M[o + 6 + col] = r20 * a0 + r21 * a1 + r22 * a2;
        }
        // Gram-Schmidt on the columns keeps the matrix a clean rotation.
        let n = Math.hypot(M[o], M[o + 3], M[o + 6]); M[o] /= n; M[o + 3] /= n; M[o + 6] /= n;
        const dp = M[o] * M[o + 1] + M[o + 3] * M[o + 4] + M[o + 6] * M[o + 7];
        M[o + 1] -= dp * M[o]; M[o + 4] -= dp * M[o + 3]; M[o + 7] -= dp * M[o + 6];
        n = Math.hypot(M[o + 1], M[o + 4], M[o + 7]); M[o + 1] /= n; M[o + 4] /= n; M[o + 7] /= n;
        M[o + 2] = M[o + 3] * M[o + 7] - M[o + 6] * M[o + 4]; M[o + 5] = M[o + 6] * M[o + 1] - M[o] * M[o + 7]; M[o + 8] = M[o] * M[o + 4] - M[o + 3] * M[o + 1];
      };
      const shade = k => {
        const o = k * 9, m0 = M[o], m1 = M[o + 1], m2 = M[o + 2], m3 = M[o + 3], m4 = M[o + 4], m5 = M[o + 5], m6 = M[o + 6], m7 = M[o + 7], m8 = M[o + 8];
        for (let q = 0; q < NP; q++) {
          const u = pu[q], v = pv[q], z = pz[q];
          const ex = m0 * u + m3 * v + m6 * z, ey = m1 * u + m4 * v + m7 * z, ez = m2 * u + m5 * v + m8 * z;
          let col;
          if (ez > 0.9 || ez < -0.9) col = CAP;
          else { let gi = Math.floor((Math.atan2(ey, ex) + Math.PI) * 0.95493); if (gi > 5) gi = 5; col = GORE[gi]; }
          const sh = psh[q], sp = psp[q], p = pIdx[q] * 4;
          data[p] = col[0] * sh + sp; data[p + 1] = col[1] * sh + sp; data[p + 2] = col[2] * sh + sp; data[p + 3] = pal[q];
        }
        tg.putImageData(img, 0, 0);
      };

      // Pops, pointer and score.
      const MP = 16, ppx = new Float32Array(MP), ppy = new Float32Array(MP), ppa = new Float32Array(MP).fill(9);
      let pop = 0, you = 0, crowd = 0, mx = -99, my = -99, lx = 0, ly = 0, down = false, hover = false, handT = 0, time = 0;
      const addPop = (x, y) => { ppx[pop] = x; ppy[pop] = y; ppa[pop] = 0; pop = (pop + 1) % MP; };
      const bat = (k, nx, ny, sp, side) => {
        vx[k] = nx * sp; vy[k] = ny * sp;
        wz[k] += side * 5 + (rnd() - 0.5) * 2; wx[k] += (rnd() - 0.5) * 7; wy[k] += (rnd() - 0.5) * 7;
        sqv[k] += 7 + sp * 0.006; sqa[k] = Math.atan2(ny, nx); cool[k] = 0.15;
      };
      const ballR = k => L.p.size * (1 - 0.1 * k);
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y; lx = x; ly = y; down = true; handT = 1;
        stage.setPointerCapture(e.pointerId);
        let hit = false;
        for (let k = 0; k < MB; k++) {
          if (!on[k]) continue;
          const dx = bx[k] - x, dy = by[k] - y, dd = Math.hypot(dx, dy);
          if (dd > ballR(k) + 34) continue;
          const nx = dd > 1 ? dx / dd : 0, ny = dd > 1 ? dy / dd : -1, l = Math.hypot(nx, ny - 0.35);
          bat(k, nx / l, (ny - 0.35) / l, 620, Math.sign(dx) || 1);
          addPop(bx[k] - nx * ballR(k), by[k] - ny * ballR(k)); you++; hit = true;
        }
        if (!hit) for (let i = 0; i < nf; i++) if (Math.abs(fx[i] - x) < 70 && y > 200) { fjv[i] = -150 - rnd() * 80; fv[i] += 8; }
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e); hover = true;
        if (down) {
          const pvx = (x - lx) * 40, pvy = (y - ly) * 40;
          for (let k = 0; k < MB; k++) {
            if (!on[k] || cool[k] > 0) continue;
            const dx = bx[k] - x, dy = by[k] - y, dd = Math.hypot(dx, dy);
            if (dd > ballR(k) + 12) continue;
            let nvx = pvx * 0.9 + (dx / (dd || 1)) * 250, nvy = pvy * 0.9 + (dy / (dd || 1)) * 250 - 100;
            const sp = Math.min(1100, Math.hypot(nvx, nvy)) || 1, n = Math.hypot(nvx, nvy) || 1; nvx /= n; nvy /= n;
            bat(k, nvx, nvy, sp, Math.sign(pvx) || 1); addPop(x, y); you++;
          }
        }
        lx = x; ly = y; mx = x; my = y;
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { hover = false; });

      return (t, dt) => {
        const d = Math.min(dt, 0.05), G = L.p.grav, eager = L.p.eager, nb = L.p.balls | 0;
        time += d; handT = Math.max(0, handT - d);
        for (let k = 0; k < MB; k++) if (k >= nb) on[k] = 0; else if (!on[k]) spawn(k);

        // Ball motion, walls and ball to ball bumps.
        for (let k = 0; k < nb; k++) {
          const R = ballR(k);
          vy[k] += G * d; vx[k] *= 1 - 0.25 * d; vy[k] *= 1 - 0.12 * d;
          bx[k] += vx[k] * d; by[k] += vy[k] * d; cool[k] -= d;
          if (bx[k] < R) { bx[k] = R; vx[k] = Math.abs(vx[k]) * 0.8; wz[k] -= 2; }
          if (bx[k] > W - R) { bx[k] = W - R; vx[k] = -Math.abs(vx[k]) * 0.8; wz[k] += 2; }
          if (by[k] < -260) { by[k] = -260; vy[k] = Math.abs(vy[k]) * 0.3; }
          wx[k] *= 1 - 0.3 * d; wy[k] *= 1 - 0.3 * d; wz[k] += ((vx[k] / R) * 0.6 - wz[k]) * 0.8 * d;
          rotate(k, d);
          sqv[k] += (-340 * sq[k] - 10 * sqv[k]) * d; sq[k] = Math.max(-0.3, Math.min(0.35, sq[k] + sqv[k] * d));
        }
        for (let a = 0; a < nb; a++) for (let b = a + 1; b < nb; b++) {
          const dx = bx[b] - bx[a], dy = by[b] - by[a], dd = Math.hypot(dx, dy), rr = ballR(a) + ballR(b);
          if (dd >= rr || dd < 1e-3) continue;
          const nx = dx / dd, ny = dy / dd, pen = (rr - dd) / 2;
          bx[a] -= nx * pen; by[a] -= ny * pen; bx[b] += nx * pen; by[b] += ny * pen;
          const rel = (vx[b] - vx[a]) * nx + (vy[b] - vy[a]) * ny;
          if (rel < 0) { const j = -rel * 0.95; vx[a] -= nx * j; vy[a] -= ny * j; vx[b] += nx * j; vy[b] += ny * j; sqv[a] += 3; sqv[b] += 3; sqa[a] = sqa[b] = Math.atan2(ny, nx); }
        }

        // Fans raise their hands toward where each ball will come down.
        for (let i = 0; i < nf; i++) {
          let want = 0.14 + 0.1 * Math.sin(time * 3 + fph[i]);
          for (let k = 0; k < nb; k++) {
            const hy = 235, dyb = hy - by[k];
            let tl = 0;
            if (dyb > 0) tl = (vy[k] + Math.sqrt(vy[k] * vy[k] + 2 * G * dyb)) / G;
            const land = Math.max(0, Math.min(W, bx[k] + vx[k] * tl * 0.85));
            const sig = 26 + 80 * eager, dx = fx[i] - land;
            const near = Math.max(0, Math.min(1, 1.15 - tl * 0.7));
            const w = Math.exp(-dx * dx / (2 * sig * sig)) * near * (0.4 + 0.6 * eager + 0.2);
            if (w > want) want = Math.min(1.05, w);
          }
          fv[i] += ((want - fr[i]) * 70 - fv[i] * 10) * d; fr[i] = Math.max(-0.1, Math.min(1.15, fr[i] + fv[i] * d));
          fjv[i] += (-fj[i] * 120 - fjv[i] * 8) * d; fj[i] += fjv[i] * d;
          fl[i] = Math.max(0, fl[i] - d * 3);
        }

        // Hands bat any ball that comes down onto them.
        for (let k = 0; k < nb; k++) {
          if (cool[k] > 0 || vy[k] < -40) continue;
          const R = ballR(k);
          let hitBy = -1, hx = 0, hy = 0;
          for (let i = 0; i < nf && hitBy < 0; i++) {
            if (Math.abs(fx[i] - bx[k]) > R + 40) continue;
            for (let side = -1; side <= 1; side += 2) {
              const x = handX(i, side), y = handY(i), r = R + 5 * fs[i];
              if ((x - bx[k]) ** 2 + (y - by[k]) ** 2 < r * r) { hitBy = i; hx = x; hy = y; break; }
            }
          }
          if (hitBy < 0 && by[k] > 300) { hitBy = 0; let best = 1e9; for (let i = 0; i < nf; i++) { const dx = Math.abs(fx[i] - bx[k]); if (dx < best) { best = dx; hitBy = i; } } hx = fx[hitBy]; hy = by[k] + R; }
          if (hitBy < 0) continue;
          const hgt = 80 + rnd() * (60 + 150 * eager), sp = Math.sqrt(2 * G * hgt);
          const tvx = (W / 2 - bx[k]) * 0.35 + (rnd() - 0.5) * 240 * (0.4 + eager) + vx[k] * 0.3;
          const l = Math.hypot(tvx, sp);
          bat(k, tvx / l, -sp / l, l, Math.sign(bx[k] - hx) || 1);
          fl[hitBy] = 1; fjv[hitBy] -= 90; addPop(hx, hy); crowd++;
        }

        // Draw.
        g.drawImage(bgc, 0, 0);
        g.fillStyle = C.cream;
        for (let f = 0; f < 3; f++) { const n = EX.noise(time * 7 + f * 13.1, f); if (n > 0.8) { g.globalAlpha = (n - 0.8) * 4; g.beginPath(); g.arc((f * 233 + Math.floor(time * 0.7 + f) * 157) % W, 158 + ((f * 37 + Math.floor(time * 0.7 + f) * 23) % 70), 2.5, 0, 6.283); g.fill(); } }
        g.globalAlpha = 1;
        for (let k = 0; k < nb; k++) { if (by[k] > 150) continue; const s = 1 - Math.max(0, by[k]) / 300; g.globalAlpha = 0.12 * s; g.fillStyle = C.bg; g.beginPath(); g.ellipse(bx[k], 244, ballR(k) * 1.2, 5, 0, 0, 6.283); g.fill(); }
        g.lineCap = 'round';
        for (let i = 0; i < nf; i++) {
          const s = fs[i], x = fx[i], y = fy[i] + fj[i], shirt = PAL[fc[i]];
          g.globalAlpha = fa[i];
          g.strokeStyle = shirt; g.lineWidth = 4.6 * s;
          const ang = (1 - fr[i]) * 2.2 + 0.25, ax = Math.sin(ang) * 22 * s, ay = Math.cos(ang) * 22 * s;
          g.beginPath(); g.moveTo(x - 9 * s, y + 2 * s); g.lineTo(x - 9 * s - ax, y + 2 * s - ay); g.moveTo(x + 9 * s, y + 2 * s); g.lineTo(x + 9 * s + ax, y + 2 * s - ay); g.stroke();
          g.fillStyle = shirt; g.beginPath(); g.ellipse(x, y + 17 * s, 13 * s, 18 * s, 0, Math.PI, 0); g.fill(); g.fillRect(x - 13 * s, y + 17 * s, 26 * s, 30 * s);
          g.fillStyle = C.cream; g.beginPath(); g.arc(x, y - 8 * s, 8 * s, 0, 6.283); g.fill();
          g.beginPath(); g.arc(x - 9 * s - ax, y + 2 * s - ay, 4.2 * s, 0, 6.283); g.arc(x + 9 * s + ax, y + 2 * s - ay, 4.2 * s, 0, 6.283); g.fill();
          if (fl[i] > 0) { g.globalAlpha = fl[i] * 0.8; g.fillStyle = C.amber; g.beginPath(); g.arc(x, y - 8 * s, 11 * s, 0, 6.283); g.fill(); }
        }
        g.globalAlpha = 1;
        for (let k = 0; k < nb; k++) {
          const R = ballR(k);
          if (by[k] + R < 0) { g.fillStyle = C.coral; g.globalAlpha = 0.8; g.beginPath(); g.moveTo(bx[k], 6); g.lineTo(bx[k] - 8, 18); g.lineTo(bx[k] + 8, 18); g.fill(); g.globalAlpha = 1; continue; }
          shade(k);
          g.save(); g.translate(bx[k], by[k]); g.rotate(sqa[k]); g.scale(1 - sq[k], 1 + sq[k] * 0.7); g.rotate(-sqa[k]);
          g.drawImage(tex, -R, -R, 2 * R, 2 * R); g.restore();
        }
        g.strokeStyle = C.cream; g.lineWidth = 2.5;
        for (let p = 0; p < MP; p++) {
          if (ppa[p] > 0.4) continue; ppa[p] += d;
          const a = ppa[p] / 0.4; g.globalAlpha = 1 - a; g.beginPath(); g.arc(ppx[p], ppy[p], 6 + a * 26, 0, 6.283); g.stroke();
        }
        if (hover || handT > 0) {
          g.globalAlpha = hover ? 0.85 : handT; g.fillStyle = C.cream; g.strokeStyle = C.bg; g.lineWidth = 2;
          g.beginPath(); g.ellipse(mx, my + 4, 11, 12, 0, 0, 6.283); g.fill(); g.stroke();
          for (let f = 0; f < 4; f++) { g.beginPath(); g.ellipse(mx - 8 + f * 5.4, my - 10 + Math.abs(f - 1.5) * 2, 2.8, 6.5, 0, 0, 6.283); g.fill(); g.stroke(); }
          g.beginPath(); g.ellipse(mx - 13, my + 4, 3, 6, -0.7, 0, 6.283); g.fill(); g.stroke();
        }
        g.globalAlpha = 0.55; g.fillStyle = C.cream; g.font = '18px system-ui, sans-serif'; g.textBaseline = 'alphabetic';
        g.textAlign = 'left'; g.fillText('tap or swipe a ball to bat it', 14, 26);
        g.textAlign = 'right'; g.fillText('you ' + you + '   crowd ' + crowd, W - 14, 26);
        g.globalAlpha = 1;
      };
    },
  });
})();
