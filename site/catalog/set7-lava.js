/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground lava toy: drop stepping stones into a flowing lava river so a little hopper can cross it (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];

  EX.add({
    cat: 'play', id: 'w4lavaflow-stepping-stones', title: 'The floor is lava', aka: 'stepping stones over lava, lava river hopper, hot foot crossing, sinking platforms, floor is lava game', tool: 'Canvas 2D + value noise', runs: 'CPU',
    notice: 'A lava river flows between two banks while a little cream hopper tries to cross it on stepping stones that drift downstream, glow hotter and slowly sink. The lava is value noise on a coarse grid, warped, scrolled and stretched across the river through a heat color ramp, and the hopper always jumps to the furthest stone in its reach on a squashy arc. Tap or drag across the lava to drop stones where it needs them; when you stop, a helper drops them for you.',
    use: 'game feel prototypes, playful loading screens, squash and stretch explainers',
    params: [
      { key: 'flow', label: 'Lava flow speed', min: 0, max: 80, step: 1, value: 26 },
      { key: 'life', label: 'Seconds before a stone sinks', min: 2, max: 14, step: 0.5, value: 6 },
      { key: 'reach', label: 'Hop reach', min: 70, max: 220, step: 1, value: 130 },
      { key: 'heat', label: 'Bubbles per second', min: 0, max: 30, step: 1, value: 8 },
    ],
    prompt: 'A floor-is-lava toy: a glowing lava river flowing at {flow} pixels per second between two dark banks, stepping stones that glow hotter and sink after {life} seconds, a small round cream hopper with a reach of {reach} pixels jumping from stone to stone with squash and stretch, {heat} bubbles per second popping on the lava, flat vector style in coral, amber and cream on a near-black background.',
    controls: [
      { label: 'Drop a bridge', fn: L => { if (L.bridge) L.bridge(); } },
      { label: 'Reset', fn: L => { if (L.reset) L.reset(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const RX0 = 70, RX1 = 570, CELL = 5, LW = (RX1 - RX0) / CELL, LH = H / CELL;
      const tex = document.createElement('canvas'); tex.width = LW; tex.height = LH;
      const tg = tex.getContext('2d');
      const img = tg.createImageData(LW, LH), pix = img.data;
      const sp = [0, 0.38, 0.58, 0.8, 1], sc = [[22, 5, 9], [96, 16, 18], hex(C.coral), hex(C.amber), hex(C.cream)];
      const lut = new Uint8Array(768);
      for (let i = 0; i < 256; i++) {
        const v = i / 255; let k = 0;
        while (k < 3 && v > sp[k + 1]) k++;
        const u = Math.min(1, (v - sp[k]) / (sp[k + 1] - sp[k]));
        for (let j = 0; j < 3; j++) lut[i * 3 + j] = sc[k][j] + (sc[k + 1][j] - sc[k][j]) * u;
      }
      for (let i = 3; i < pix.length; i += 4) pix[i] = 255;
      const rnd = EX.rng(41);
      const edgeL = new Float32Array(19), edgeR = new Float32Array(19);
      for (let k = 0; k < 19; k++) { edgeL[k] = RX0 + (rnd() - 0.5) * 12; edgeR[k] = RX1 + (rnd() - 0.5) * 12; }
      const NP = 24, pebX = new Float32Array(NP), pebY = new Float32Array(NP), pebR = new Float32Array(NP);
      for (let k = 0; k < NP; k++) { const left = k < NP / 2; pebX[k] = left ? 6 + rnd() * 52 : RX1 + 12 + rnd() * 52; pebY[k] = rnd() * H; pebR[k] = 2 + rnd() * 5; }
      // stones
      const MS = 40;
      const sx = new Float32Array(MS), sy = new Float32Array(MS), sr = new Float32Array(MS), sl = new Float32Array(MS), sd = new Float32Array(MS), sdip = new Float32Array(MS);
      const sa = new Uint8Array(MS), sgen = new Int32Array(MS), sh = new Float32Array(MS * 8);
      // sparks
      const MP = 500;
      const px = new Float32Array(MP), py = new Float32Array(MP), pvx = new Float32Array(MP), pvy = new Float32Array(MP), pl = new Float32Array(MP), pc = new Uint8Array(MP);
      const PAL = [C.amber, C.coral, C.cream, C.cyan, C.green];
      // bubbles and splash rings
      const MB = 64;
      const bx = new Float32Array(MB), by = new Float32Array(MB), bm = new Float32Array(MB), bt = new Float32Array(MB), bd = new Float32Array(MB), bon = new Uint8Array(MB);
      const MR = 24;
      const rx = new Float32Array(MR), ry = new Float32Array(MR), rt = new Float32Array(MR), ron = new Uint8Array(MR);
      const DASH = [4, 6], NODASH = [];
      let time = 0, off = 0, lastUser = -10, down = false, lx = 0, ly = 0, gen = 0, pi = 0, bi = 0, ri = 0, bacc = 0, hvx = -1, hvy = -1;
      // hopper: mode 0 standing, 1 hopping, 2 fell in. on: stone index, -1 left bank, -2 right bank
      let hx = 36, hy = 180, mode = 0, on = -1, dir = 1, bankY = 180, wait = 0, fx = 0, fy = 0, tgt = 0, tgtGen = 0, tx = 0, ty = 0, hu = 0, hT = 0.5, hH = 40;
      let sqA = 0, sqT = 9, ft = 0, crossings = 0, splashes = 0, cheer = 0;

      const spark = (x, y, n, spd, col, up) => {
        for (let k = 0; k < n; k++) {
          const a = rnd() * Math.PI * 2, s = spd * (0.3 + rnd() * 0.7);
          px[pi] = x; py[pi] = y; pvx[pi] = Math.cos(a) * s; pvy[pi] = Math.sin(a) * s * 0.6 - up * (0.5 + rnd() * 0.5);
          pl[pi] = 0.6 + rnd() * 0.5; pc[pi] = col === -1 ? (rnd() * 3) | 0 : col === -2 ? 2 + ((rnd() * 3) | 0) : col;
          pi = (pi + 1) % MP;
        }
      };
      const bubble = (x, y, m) => { bx[bi] = x; by[bi] = y; bm[bi] = m; bt[bi] = 0; bd[bi] = 0.6 + rnd() * 0.9; bon[bi] = 1; bi = (bi + 1) % MB; };
      const ring = (x, y) => { rx[ri] = x; ry[ri] = y; rt[ri] = 0; ron[ri] = 1; ri = (ri + 1) % MR; };
      const drop = (x, y) => {
        x = Math.max(RX0 + 20, Math.min(RX1 - 20, x)); y = Math.max(26, Math.min(H - 26, y));
        let k = -1, worst = -1;
        for (let i = 0; i < MS; i++) {
          if (!sa[i]) { k = i; break; }
          if (sl[i] > worst && !(mode === 0 && on === i) && !(mode === 1 && tgt === i)) { worst = sl[i]; k = i; }
        }
        if (k < 0) return;
        sa[k] = 1; sx[k] = x; sy[k] = y; sr[k] = 15 + rnd() * 6; sl[k] = 0; sd[k] = 0; sdip[k] = 0; sgen[k] = ++gen;
        for (let j = 0; j < 8; j++) sh[k * 8 + j] = 0.84 + rnd() * 0.24;
        spark(x, y, 12, 160, -1, 120); ring(x, y);
      };
      const supX = s => s >= 0 ? sx[s] : (s === -1 ? 36 : 604);
      const supY = s => s >= 0 ? sy[s] - sr[s] * 0.25 + sdip[s] * 4 : bankY;
      const choose = () => {
        const goal = dir > 0 ? -2 : -1, reach = L.p.reach;
        if (Math.abs(supX(goal) - hx) <= reach) return goal;
        const dying = on >= 0 && ((1 - sl[on]) * L.p.life < 1.2 || sy[on] > H - 40);
        let best = -3, bs = -1e9;
        for (let i = 0; i < MS; i++) {
          if (!sa[i] || i === on || (1 - sl[i]) * L.p.life < 0.9 || sd[i] < 0.15 || sy[i] > H - 30 || sy[i] < 14) continue;
          const dx = (sx[i] - hx) * dir;
          if (Math.hypot(sx[i] - hx, sy[i] - hy) > reach || (dx < 12 && !dying)) continue;
          const score = dx - sl[i] * 40 - Math.abs(sy[i] - hy) * 0.15;
          if (score > bs) { bs = score; best = i; }
        }
        if (best === -3 && dying && ((1 - sl[on]) * L.p.life < 0.6 || sy[on] > H - 40)) { const back = dir > 0 ? -1 : -2; if (Math.abs(supX(back) - hx) <= reach) return back; }
        return best;
      };
      const startHop = s => {
        fx = hx; fy = hy; tgt = s; tgtGen = s >= 0 ? sgen[s] : 0;
        tx = supX(s); ty = s >= 0 ? supY(s) : Math.max(40, Math.min(H - 40, hy + (rnd() - 0.5) * 40));
        const dist = Math.hypot(tx - fx, ty - fy);
        hT = 0.32 + dist / 700; hH = 18 + dist * 0.3; hu = 0; mode = 1; on = -3;
        spark(hx, hy, 5, 60, 2, 30);
      };
      const fall = () => { mode = 2; ft = 0; splashes++; spark(hx, hy, 26, 200, -1, 150); ring(hx, hy); };
      const respawn = () => { on = dir > 0 ? -1 : -2; bankY = 180; mode = 0; wait = 0; sqA = 1; sqT = 0; hx = supX(on); hy = bankY; spark(hx, hy - 12, 10, 90, 2, 60); };
      L.bridge = () => {
        const reach = L.p.reach, step = Math.min(reach * 0.72, 100), goalX = dir > 0 ? 604 : 36;
        const n = Math.ceil(Math.abs(goalX - hx) / step);
        for (let i = 1; i < n; i++) drop(hx + dir * i * step, hy - L.p.flow * 0.3);
        lastUser = time;
      };
      L.reset = () => { sa.fill(0); pl.fill(0); bon.fill(0); ron.fill(0); dir = 1; crossings = 0; splashes = 0; respawn(); };
      drop(150, 170); drop(262, 205); drop(372, 160);

      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); down = true; lx = x; ly = y; hvx = x; hvy = y; lastUser = time; drop(x, y);
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e); hvx = x; hvy = y;
        if (down && Math.hypot(x - lx, y - ly) > 38) { lx = x; ly = y; lastUser = time; drop(x, y); }
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { hvx = -1; });

      const stonePath = (k, x, y, r) => {
        g.beginPath();
        for (let j = 0; j < 8; j++) {
          const a = j / 8 * Math.PI * 2, rr = r * sh[k * 8 + j], X = x + Math.cos(a) * rr, Y = y + Math.sin(a) * rr * 0.72;
          if (j) g.lineTo(X, Y); else g.moveTo(X, Y);
        }
        g.closePath();
      };
      const edgePath = (edge, side) => {
        g.beginPath(); g.moveTo(side, -2);
        for (let k = 0; k < 19; k++) g.lineTo(edge[k], k * 20);
        g.lineTo(side, H + 2); g.closePath();
      };
      const edgeLine = edge => { g.beginPath(); g.moveTo(edge[0], 0); for (let k = 1; k < 19; k++) g.lineTo(edge[k], k * 20); };

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const flow = L.p.flow, reach = L.p.reach;
        off += flow * d;

        // lava texture
        let q = 0;
        for (let j = 0; j < LH; j++) {
          const wy = (j + 0.5) * CELL - off;
          for (let i = 0; i < LW; i++) {
            const wx = RX0 + (i + 0.5) * CELL;
            const n1 = EX.noise(wx * 0.011, wy * 0.011, time * 0.1);
            const n2 = EX.noise(wx * 0.022 + n1 * 1.3, wy * 0.022 - n1, time * 0.3);
            let v = (n2 * 0.75 + n1 * 0.5 - 0.5) * 2.1;
            const edge = Math.min(i, LW - 1 - i);
            if (edge < 6) v -= (6 - edge) * 0.04;
            v = v < 0 ? 0 : v > 1 ? 1 : v;
            const li = ((v * 255) | 0) * 3;
            pix[q] = lut[li]; pix[q + 1] = lut[li + 1]; pix[q + 2] = lut[li + 2]; q += 4;
          }
        }
        tg.putImageData(img, 0, 0);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        g.drawImage(tex, RX0 - 6, -6, RX1 - RX0 + 12, H + 12);

        // stones update
        for (let k = 0; k < MS; k++) {
          if (!sa[k]) continue;
          sy[k] += flow * d; sl[k] += d / L.p.life; sd[k] += d; sdip[k] *= Math.exp(-d * 6);
          if (sl[k] > 0.45 && rnd() < d * 8 * sl[k]) bubble(sx[k] + (rnd() - 0.5) * sr[k] * 2.2, sy[k] + (rnd() - 0.5) * sr[k] * 1.5, 3 + rnd() * 4);
          if (sl[k] >= 1 || sy[k] > H + 30) {
            sa[k] = 0;
            if (sl[k] >= 1) { spark(sx[k], sy[k], 10, 90, 1, 50); bubble(sx[k], sy[k], 12); ring(sx[k], sy[k]); }
          }
        }
        // ambient bubbles
        bacc += L.p.heat * d;
        while (bacc >= 1) { bacc -= 1; bubble(RX0 + 16 + rnd() * (RX1 - RX0 - 32), rnd() * H, 4 + rnd() * 8); }

        // hopper
        sqT += d; cheer = Math.max(0, cheer - d * 0.8);
        if (mode === 0) {
          if (on >= 0 && !sa[on]) fall();
          else {
            hx = supX(on); hy = on >= 0 ? supY(on) : bankY;
            wait += d;
            if (on >= 0 && sl[on] > 0.6 && rnd() < d * 5) spark(hx + (rnd() - 0.5) * 16, hy - 26, 1, 30, 3, 60);
            if (wait > 0.22) {
              const c = choose();
              if (c !== -3) startHop(c);
              else if (time - lastUser > 2.2 && (wait > 0.45 || (on >= 0 && (1 - sl[on]) * L.p.life < 1.6))) {
                const a = -flow / 80 * 0.8 + (rnd() - 0.5) * 0.5, dist = reach * (0.62 + rnd() * 0.2);
                drop(hx + dir * Math.cos(a) * dist, hy + Math.sin(a) * dist - flow * 0.2);
                wait = 0.15;
              }
            }
          }
        } else if (mode === 1) {
          if (tgt >= 0 && sa[tgt] && sgen[tgt] === tgtGen) { tx = sx[tgt]; ty = supY(tgt); }
          hu = Math.min(1, hu + d / hT);
          hx = fx + (tx - fx) * hu; hy = fy + (ty - fy) * hu - hH * 4 * hu * (1 - hu);
          if (hu >= 1) {
            if (tgt >= 0 && !(sa[tgt] && sgen[tgt] === tgtGen)) fall();
            else {
              mode = 0; on = tgt; wait = 0; sqA = 1; sqT = 0;
              if (tgt >= 0) { sdip[tgt] = 1; spark(hx, hy, 8, 110, 0, 60); ring(hx, hy + 4); }
              else {
                bankY = ty; spark(hx, hy, 6, 80, 2, 40);
                if (tgt === (dir > 0 ? -2 : -1)) { crossings++; dir = -dir; cheer = 1; spark(hx, hy - 20, 30, 220, -2, 200); }
              }
            }
          }
        } else {
          ft += d; hy += 16 * d;
          if (rnd() < d * 20) spark(hx + (rnd() - 0.5) * 14, hy - 4, 1, 40, 1, 80);
          if (ft > 1.2) respawn();
        }

        // bubbles
        for (let k = 0; k < MB; k++) {
          if (!bon[k]) continue;
          bt[k] += d; by[k] += flow * d;
          if (bt[k] > bd[k]) { bon[k] = 0; spark(bx[k], by[k], 4, 90, 0, 60); continue; }
          const r = bm[k] * Math.min(1, bt[k] / bd[k] * 1.4);
          g.globalAlpha = 0.6; g.fillStyle = C.amber; g.beginPath(); g.arc(bx[k], by[k], r, 0, 7); g.fill();
          g.globalAlpha = 0.8; g.fillStyle = C.cream; g.beginPath(); g.arc(bx[k] - r * 0.35, by[k] - r * 0.35, r * 0.3, 0, 7); g.fill();
        }
        // splash rings
        g.globalCompositeOperation = 'lighter';
        for (let k = 0; k < MR; k++) {
          if (!ron[k]) continue;
          rt[k] += d * 2; if (rt[k] >= 1) { ron[k] = 0; continue; }
          g.globalAlpha = (1 - rt[k]) * 0.8; g.strokeStyle = C.amber; g.lineWidth = 3 * (1 - rt[k]) + 0.5;
          g.beginPath(); g.ellipse(rx[k], ry[k], 6 + rt[k] * 34, (6 + rt[k] * 34) * 0.72, 0, 0, 7); g.stroke();
        }
        g.globalCompositeOperation = 'source-over';

        // banks
        g.globalAlpha = 1; g.fillStyle = C.navy;
        edgePath(edgeL, -2); g.fill(); edgePath(edgeR, W + 2); g.fill();
        g.globalAlpha = 0.35; g.fillStyle = C.bg;
        for (let k = 0; k < NP; k++) { g.beginPath(); g.arc(pebX[k], pebY[k], pebR[k], 0, 7); g.fill(); }
        g.globalCompositeOperation = 'lighter';
        for (let s = 0; s < 2; s++) {
          const e = s ? edgeR : edgeL;
          g.globalAlpha = 0.18; g.strokeStyle = C.coral; g.lineWidth = 16; edgeLine(e); g.stroke();
          g.globalAlpha = 0.55; g.strokeStyle = C.amber; g.lineWidth = 3; edgeLine(e); g.stroke();
        }
        g.globalCompositeOperation = 'source-over';
        // goal flag
        {
          const fxp = dir > 0 ? 612 : 28, fyp = 36;
          g.globalAlpha = 0.9; g.fillStyle = C.cream; g.fillRect(fxp - 1, fyp, 2, 34);
          g.fillStyle = C.green; g.beginPath(); g.moveTo(fxp + 1, fyp);
          const wv = Math.sin(time * 6) * 3;
          g.lineTo(fxp + 1 - dir * 18, fyp + 5 + wv); g.lineTo(fxp + 1, fyp + 12); g.closePath(); g.fill();
        }

        // stones
        for (let k = 0; k < MS; k++) {
          if (!sa[k]) continue;
          const life = sl[k], pop = sd[k] < 0.18 ? 1.6 - sd[k] / 0.18 * 0.6 : 1;
          const r = sr[k] * (1 - 0.3 * life) * pop, x = sx[k], y = sy[k] + sdip[k] * 4 - (pop - 1) * 30;
          g.globalAlpha = 0.35 + life * 0.45; g.fillStyle = C.amber; stonePath(k, x, y + 2, r + 5); g.fill();
          g.globalAlpha = 1; g.fillStyle = C.navy; stonePath(k, x, y, r); g.fill();
          g.globalAlpha = 0.25 * (1 - life); g.fillStyle = C.cream; stonePath(k, x - r * 0.15, y - r * 0.18, r * 0.55); g.fill();
          if (life > 0.35) { g.globalAlpha = (life - 0.35) * 1.2; g.fillStyle = C.coral; stonePath(k, x, y, r * 0.9); g.fill(); }
          if (life > 0.75 && Math.sin(time * 22) > 0) { g.globalAlpha = 0.9; g.strokeStyle = C.amber; g.lineWidth = 2; stonePath(k, x, y, r); g.stroke(); }
        }
        // ghost stone under the pointer
        if (hvx >= 0) {
          g.globalAlpha = 0.35; g.strokeStyle = C.cream; g.lineWidth = 1.5; g.setLineDash(DASH);
          g.beginPath(); g.ellipse(Math.max(RX0 + 20, Math.min(RX1 - 20, hvx)), Math.max(26, Math.min(H - 26, hvy)), 18, 13, 0, 0, 7); g.stroke();
          g.setLineDash(NODASH);
        }
        // reach ring
        if (mode === 0) {
          g.globalAlpha = 0.16; g.strokeStyle = C.cream; g.lineWidth = 1.5; g.setLineDash(DASH);
          g.beginPath(); g.arc(hx, hy - 10, reach, 0, 7); g.stroke(); g.setLineDash(NODASH);
        }

        // hopper
        {
          let st = 0, bob = 0, scl = 1, al = 1;
          if (mode === 1) st = 0.22 * Math.abs(Math.cos(hu * Math.PI));
          const sq = sqA * Math.cos(sqT * 24) * Math.exp(-sqT * 6);
          const panic = mode === 0 && on >= 0 && sl[on] > 0.55 ? (sl[on] - 0.55) / 0.45 : 0;
          if (panic > 0) bob = -Math.abs(Math.sin(time * 16)) * 7 * panic;
          if (mode === 2) { scl = Math.max(0, 1 - ft * 0.8); al = Math.max(0, 1 - ft); }
          const bw = 12 * (1 + 0.35 * sq - st) * scl, bh = 12 * (1 - 0.35 * sq + st) * scl;
          const x = hx, y = hy + bob;
          if (mode === 1) {
            const gx = fx + (tx - fx) * hu, gy = fy + (ty - fy) * hu, k = 1 - 0.5 * Math.sin(hu * Math.PI);
            g.globalAlpha = 0.4; g.fillStyle = C.bg; g.beginPath(); g.ellipse(gx, gy + 2, 11 * k, 4 * k, 0, 0, 7); g.fill();
          }
          g.globalAlpha = al;
          const fsp = mode === 1 ? 7 : 5;
          g.fillStyle = C.amber; g.beginPath();
          g.ellipse(x - fsp, y - 1, 4 * scl, 2.5 * scl, 0, 0, 7); g.moveTo(x + fsp + 4, y - 1); g.ellipse(x + fsp, y - 1, 4 * scl, 2.5 * scl, 0, 0, 7); g.fill();
          g.fillStyle = mode === 2 ? C.coral : C.cream;
          g.beginPath(); g.ellipse(x, y - bh - 2, bw, bh, 0, 0, 7); g.fill(); g.strokeStyle = C.bg; g.lineWidth = 1.5; g.stroke();
          if (panic > 0) { g.globalAlpha = al * panic; g.fillStyle = C.coral; g.beginPath(); g.arc(x - 7, y - bh - 1, 2.6, 0, 7); g.moveTo(x + 9.6, y - bh - 1); g.arc(x + 7, y - bh - 1, 2.6, 0, 7); g.fill(); g.globalAlpha = al; }
          const ex = x + dir * 3.5, ey = y - bh * 1.3 - 2, er = (panic > 0 || mode === 2 ? 2.6 : 1.9) * scl;
          g.fillStyle = C.bg; g.beginPath(); g.arc(ex - 3.6, ey, er, 0, 7); g.moveTo(ex + 3.6 + er, ey); g.arc(ex + 3.6, ey, er, 0, 7); g.fill();
          if (mode === 1 || mode === 2) { g.fillStyle = C.coral; g.beginPath(); g.arc(x + dir * 3, y - bh * 0.75 - 2, 2.2 * scl, 0, 7); g.fill(); }
          else { g.strokeStyle = C.bg; g.lineWidth = 1.4; g.beginPath(); g.arc(x + dir * 3, y - bh * 0.95 - 2, 3, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
          if (mode === 2) { g.globalAlpha = al; g.fillStyle = C.amber; g.font = 'bold 18px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('hot!', hx, hy - 34 - ft * 20); }
          if (cheer > 0) { g.globalAlpha = Math.min(1, cheer * 1.5); g.fillStyle = C.green; g.font = 'bold 20px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('made it!', Math.max(60, Math.min(W - 60, hx)), hy - 44 - (1 - cheer) * 24); }
        }

        // sparks
        g.globalCompositeOperation = 'lighter';
        for (let k = 0; k < MP; k++) {
          if (pl[k] <= 0) continue;
          pl[k] -= d * 1.2; pvy[k] += 420 * d; px[k] += pvx[k] * d; py[k] += pvy[k] * d;
          g.globalAlpha = Math.max(0, Math.min(1, pl[k] * 1.5)); g.fillStyle = PAL[pc[k]];
          const s = 1.5 + pl[k] * 2.5; g.fillRect(px[k] - s / 2, py[k] - s / 2, s, s);
        }
        g.globalCompositeOperation = 'source-over';

        // text
        g.font = '17px system-ui, sans-serif'; g.textBaseline = 'alphabetic';
        const hint = 'tap or drag on the lava to drop stones', score = 'crossings ' + crossings + '   dips ' + splashes;
        g.textAlign = 'left'; g.globalAlpha = 0.6; g.fillStyle = C.bg;
        g.fillRect(8, H - 34, g.measureText(hint).width + 14, 26);
        g.globalAlpha = 0.75; g.fillStyle = C.cream; g.fillText(hint, 15, H - 15);
        g.textAlign = 'right'; g.globalAlpha = 0.6; g.fillStyle = C.bg;
        g.fillRect(W - 16 - g.measureText(score).width, 8, g.measureText(score).width + 8, 26);
        g.globalAlpha = 0.8; g.fillStyle = C.cream; g.fillText(score, W - 12, 27);
        g.globalAlpha = 1;
      };
    },
  });
})();
