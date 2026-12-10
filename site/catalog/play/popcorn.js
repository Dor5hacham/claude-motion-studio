/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground popcorn pot: kernels heat up, jiggle, pop with a squash and stretch burst, pile up and lift the lid (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4pop-popcorn-pot', title: 'Popcorn pot', aka: 'popping corn, kernel pop burst, squash and stretch pop, puff pile, lid rattle, shake the pan', tool: 'Canvas 2D + circle collisions', runs: 'CPU',
    notice: 'Amber kernels jiggle on the hot pot floor, then each one pops at its own random moment into a puffy cream shape that stretches, squashes and bounces. Every piece is a circle that pushes its neighbors apart, so the pile grows, lifts the lid and spills over the rim. Tap the pot to shake it, or drag sideways to slide the pot and toss the pile.',
    use: 'game feel prototypes, loading and waiting screens, playful food brand moments, squash and stretch lessons',
    params: [
      { key: 'heat', label: 'Heat', min: 0.1, max: 1, step: 0.05, value: 0.6 },
      { key: 'kernels', label: 'Kernels', min: 10, max: 120, step: 1, value: 70 },
      { key: 'size', label: 'Puff size', min: 6, max: 14, step: 0.5, value: 10 },
      { key: 'bounce', label: 'Bounce', min: 0, max: 0.8, step: 0.05, value: 0.4 },
    ],
    prompt: 'A glass popcorn pot over a flame at heat {heat}, {kernels} amber kernels that jiggle and then pop at random times with a squash and stretch burst into cream puffs of radius {size}, bouncing with restitution {bounce}, piling up until they lift the rattling lid and spill over the rim, flat vector style in cream, amber and coral on a near-black background.',
    controls: [
      { label: 'Refill pot', fn: L => { if (L.refill) L.refill(); } },
      { label: 'Shake', fn: L => { if (L.shake) L.shake(320); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 120, PL = 215, PR = 425, CX = 320, TOP = 150, BOT = 300, FLOOR = 338, GR = 900, NR = 12;
      const x = new Float32Array(MAX), y = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX);
      const rad = new Float32Array(MAX), tmp = new Float32Array(MAX), thr = new Float32Array(MAX), pt = new Float32Array(MAX), rot = new Float32Array(MAX);
      const pop = new Uint8Array(MAX), ins = new Uint8Array(MAX);
      const rx = new Float32Array(NR), ry = new Float32Array(NR), rt = new Float32Array(NR).fill(9);
      let n = 0, nK = 0, popped = 0, doneT = 0, ox = 0, ov = 0, lidY = TOP, lidV = 0, down = false, lx = 0, time = 0, ri = 0;
      const build = () => {
        n = nK = L.p.kernels | 0; popped = 0; doneT = 0; lidY = TOP; lidV = 0;
        for (let i = 0; i < n; i++) {
          x[i] = PL + ox + 14 + Math.random() * (PR - PL - 28); y[i] = TOP + 30 + Math.random() * 100; vx[i] = 0; vy[i] = 0;
          rad[i] = 3.6; tmp[i] = 0; thr[i] = 0.5 + Math.random() * 6; pt[i] = 9; rot[i] = Math.random() * 6.28; pop[i] = 0; ins[i] = 1;
        }
      };
      const shake = pw => {
        ov += (Math.random() < 0.5 ? -1 : 1) * pw * 2.2; lidV -= pw * 0.6;
        for (let i = 0; i < n; i++) { vy[i] -= pw * (0.3 + Math.random()); vx[i] += (Math.random() - 0.5) * pw * 1.2; }
      };
      L.refill = build; L.shake = shake;
      build();
      stage.addEventListener('pointerdown', e => { const p = at(stage, e); down = true; lx = p[0]; stage.setPointerCapture(e.pointerId); shake(240); });
      stage.addEventListener('pointermove', e => {
        const p = at(stage, e);
        if (down) { const dx = (p[0] - lx) * 0.7; ox = Math.max(-70, Math.min(70, ox + dx)); ov = 0; }
        lx = p[0];
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      const step = h => {
        const heat = L.p.heat, b = L.p.bounce, Lw = PL + ox, Rw = PR + ox;
        lidV += 500 * h; lidY += lidV * h;
        if (lidY > TOP) { lidY = TOP; lidV = 0; }
        if (lidY < 30) { lidY = 30; lidV = 0; }
        for (let i = 0; i < n; i++) {
          const r = rad[i];
          vy[i] += GR * h;
          if (y[i] <= TOP) ins[i] = x[i] > Lw && x[i] < Rw ? 1 : 0;
          const inside = ins[i] === 1;
          if (!pop[i]) {
            const hot = inside && y[i] > BOT - 30;
            tmp[i] += heat * h * (hot ? 1 : 0.25);
            if (hot && y[i] > BOT - r - 2 && Math.random() < heat * (0.3 + tmp[i] / thr[i]) * h * 9) { vy[i] -= 60 + Math.random() * 150 * heat; vx[i] += (Math.random() - 0.5) * 120; }
            if (tmp[i] > thr[i]) {
              pop[i] = 1; pt[i] = 0; popped++; rad[i] = L.p.size * (0.8 + Math.random() * 0.45);
              vy[i] = -(240 + Math.random() * 260); vx[i] = (Math.random() - 0.5) * 280;
              rx[ri] = x[i]; ry[ri] = y[i]; rt[ri] = 0; ri = (ri + 1) % NR;
            }
          } else pt[i] += h;
          x[i] += vx[i] * h; y[i] += vy[i] * h; rot[i] += vx[i] * h * 0.03;
          let floor = FLOOR;
          if (inside) {
            floor = BOT;
            if (y[i] > TOP) {
              if (x[i] < Lw + r) { x[i] = Lw + r; vx[i] = Math.abs(vx[i]) * b; }
              if (x[i] > Rw - r) { x[i] = Rw - r; vx[i] = -Math.abs(vx[i]) * b; }
            }
            if (y[i] > lidY - 3) {
              const pen = lidY + r - y[i];
              if (pen > 0) {
                if (vy[i] < -60) { lidV = Math.min(lidV, vy[i] * 0.35); vy[i] = -vy[i] * 0.3; }
                y[i] += pen * 0.5; lidY -= pen * 0.5; if (lidV > 0) lidV = 0;
              }
            } else if (y[i] + r > lidY - 7) {
              y[i] = lidY - 7 - r; if (vy[i] > 0) vy[i] = -vy[i] * b;
              vx[i] += (x[i] < CX + ox ? -1 : 1) * 260 * h;
            }
          } else if (y[i] > TOP - r * 0.5) {
            if (x[i] > Lw - r && x[i] < CX + ox) { x[i] = Lw - r - Math.random(); vx[i] = -Math.abs(vx[i]) * b - 20; }
            else if (x[i] < Rw + r && x[i] >= CX + ox) { x[i] = Rw + r + Math.random(); vx[i] = Math.abs(vx[i]) * b + 20; }
          }
          if (y[i] > floor - r) { y[i] = floor - r; if (vy[i] > 0) vy[i] = vy[i] > 50 ? -vy[i] * b : 0; vx[i] *= 0.9; }
          if (x[i] < r) { x[i] = r; vx[i] = Math.abs(vx[i]) * b; }
          if (x[i] > W - r) { x[i] = W - r; vx[i] = -Math.abs(vx[i]) * b; }
        }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const dx = x[j] - x[i], dy = y[j] - y[i], rr = rad[i] + rad[j];
          if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue;
          const d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr || d2 < 1e-6) continue;
          const dd = Math.sqrt(d2), nx = dx / dd, ny = dy / dd, pen = (rr - dd) * 0.5;
          x[i] -= nx * pen; y[i] -= ny * pen; x[j] += nx * pen; y[j] += ny * pen;
          const rv = (vx[j] - vx[i]) * nx + (vy[j] - vy[i]) * ny;
          if (rv < 0) { const k = -rv * (1 + b) * 0.5; vx[i] -= nx * k; vy[i] -= ny * k; vx[j] += nx * k; vy[j] += ny * k; }
        }
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05), heat = L.p.heat;
        time += d;
        if ((L.p.kernels | 0) !== nK) build();
        ov += (-ox * 160 - ov * 8) * d; if (!down) ox += ov * d;
        step(d * 0.5); step(d * 0.5);
        if (popped >= n) { doneT += d; if (doneT > 5) build(); } else doneT = 0;
        for (let k = 0; k < NR; k++) rt[k] += d;

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.18; g.fillStyle = C.cream; g.fillRect(0, FLOOR, W, 2); g.globalAlpha = 1;
        const px = CX + ox;
        for (let k = 0; k < 5; k++) {
          const fx = px + (k - 2) * 40, fh = (8 + 24 * heat) * (0.75 + 0.25 * Math.sin(time * 13 + k * 2.1));
          g.fillStyle = C.coral; g.beginPath(); g.moveTo(fx - 13, FLOOR); g.quadraticCurveTo(fx - 9, FLOOR - fh * 0.5, fx, FLOOR - fh); g.quadraticCurveTo(fx + 9, FLOOR - fh * 0.5, fx + 13, FLOOR); g.fill();
          g.fillStyle = C.amber; g.beginPath(); g.moveTo(fx - 7, FLOOR); g.quadraticCurveTo(fx - 4, FLOOR - fh * 0.3, fx, FLOOR - fh * 0.6); g.quadraticCurveTo(fx + 4, FLOOR - fh * 0.3, fx + 7, FLOOR); g.fill();
        }
        g.globalAlpha = 0.6; g.fillStyle = C.navy; g.fillRect(PL + ox, TOP, PR - PL, BOT - TOP); g.globalAlpha = 1;
        g.globalAlpha = 0.25 + 0.6 * heat; g.fillStyle = C.coral; g.fillRect(PL + ox - 2, BOT, PR - PL + 4, 6); g.globalAlpha = 1;

        const fade = doneT > 4.4 ? Math.max(0, (5 - doneT) / 0.6) : 1;
        for (let i = 0; i < n; i++) {
          g.save(); g.translate(x[i], y[i]);
          if (pop[i]) {
            const s = 1 + 0.55 * Math.exp(-pt[i] * 8) * Math.cos(pt[i] * 26), gr = Math.min(1, 0.35 + pt[i] * 8), r = rad[i];
            g.scale(gr / s, gr * s); g.rotate(rot[i]);
            g.globalAlpha = fade; g.fillStyle = C.cream; g.beginPath(); g.arc(0, 0, r * 0.68, 0, 6.2832);
            for (let k = 0; k < 3; k++) { const a = k * 2.094, lx2 = Math.cos(a) * r * 0.46, ly2 = Math.sin(a) * r * 0.46; g.moveTo(lx2 + r * 0.56, ly2); g.arc(lx2, ly2, r * 0.56, 0, 6.2832); }
            g.fill();
            g.globalAlpha = 0.55 * fade; g.fillStyle = C.amber; g.beginPath(); g.arc(r * 0.1, r * 0.08, r * 0.24, 0, 6.2832); g.fill();
          } else {
            g.rotate(rot[i]);
            const glow = Math.min(1, tmp[i] / thr[i]);
            g.fillStyle = glow > 0.75 && Math.sin(time * 30 + i) > 0 ? C.coral : C.amber;
            g.beginPath(); g.ellipse(0, 0, 4.6, 3.3, 0, 0, 6.2832); g.fill();
          }
          g.restore();
        }
        g.globalAlpha = 1;
        g.strokeStyle = C.amber; g.lineWidth = 2.5;
        for (let k = 0; k < NR; k++) if (rt[k] < 0.3) { g.globalAlpha = 1 - rt[k] / 0.3; g.beginPath(); g.arc(rx[k], ry[k], 6 + rt[k] * 110, 0, 6.2832); g.stroke(); }
        g.globalAlpha = 0.8; g.strokeStyle = C.cream; g.lineWidth = 3; g.lineJoin = 'round'; g.lineCap = 'round';
        g.beginPath(); g.moveTo(PL + ox, TOP); g.lineTo(PL + ox, BOT); g.lineTo(PR + ox, BOT); g.lineTo(PR + ox, TOP); g.stroke();
        g.globalAlpha = 1;
        g.fillStyle = C.cream; g.fillRect(PL + ox - 12, lidY - 7, PR - PL + 24, 7);
        g.fillStyle = C.coral; g.beginPath(); g.arc(px, lidY - 13, 7, 0, 6.2832); g.fill();

        g.fillStyle = C.cream; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.globalAlpha = 0.85; g.font = '600 19px system-ui, sans-serif'; g.fillText('popped ' + popped + ' / ' + n, 14, 28);
        g.globalAlpha = 0.5; g.font = '19px system-ui, sans-serif'; g.fillText('tap the pot to shake it, drag to slide it', 14, 58);
        g.globalAlpha = 1;
      };
    },
  });
})();
