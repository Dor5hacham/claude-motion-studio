/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground color mixing toys: wet paint drops that mix like pigments when you stir them, and soft lamps that mix like light (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.55; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 20, H - 14); g.globalAlpha = 1; };
  /** Hex color to rgb 0..255. @returns {number[]} */
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  EX.add({
    cat: 'play', id: 'w4mix-wet-paint', title: 'Wet paint you stir', aka: 'pigment mixing, subtractive color, paint drops, stir the paint, color theory toy, fluid dye', tool: 'Canvas 2D + grid fluid solver', runs: 'CPU',
    notice: 'Drops of wet paint land on cream paper, spread, and swirl into each other. Each cell stores how much red, green and blue light the pigment absorbs, so two paints multiply like real pigments: cyan and amber make green, and everything together makes mud. Tap to drop the next color and drag to stir the paint.',
    use: 'color theory explainers, art app onboarding, playful hero sections',
    params: [
      { key: 'size', label: 'Drop size', min: 10, max: 60, step: 1, value: 30, unit: ' px' },
      { key: 'stir', label: 'Stir strength', min: 0.2, max: 2, step: 0.1, value: 1 },
      { key: 'thick', label: 'Paint thickness', min: 0, max: 4, step: 0.1, value: 0.8 },
    ],
    prompt: 'Wet paint drops of cyan, amber, coral and violet about {size} wide on cream paper, stirred with strength {stir} into swirls, paint thickness {thick}, colors mixing like real pigments so cyan and amber turn green, top view, soft edges, dark frame around the paper.',
    controls: [{ label: 'Wash the paper', fn: L => { if (L.wash) L.wash(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const GW = 120, GH = 60, N = GW * GH, PX = 20, PY = 14, CELL = 5;
      let u = new Float32Array(N), v = new Float32Array(N), u2 = new Float32Array(N), v2 = new Float32Array(N);
      let a0 = new Float32Array(N), a1 = new Float32Array(N), a2 = new Float32Array(N), b0 = new Float32Array(N), b1 = new Float32Array(N), b2 = new Float32Array(N);
      const p = new Float32Array(N), div = new Float32Array(N);
      const off = document.createElement('canvas'); off.width = GW; off.height = GH;
      const og = off.getContext('2d'), img = og.createImageData(GW, GH), px = img.data;
      for (let i = 3; i < px.length; i += 4) px[i] = 255;
      const paper = rgb(C.cream);
      const inks = [C.cyan, C.amber, C.coral, C.violet];
      const absorb = inks.map(h => rgb(h).map(c => Math.min(2.4, -Math.log(Math.max(c / 255, 0.05)))));
      const rnd = EX.rng(41);
      let next = 0, mx = W / 2, my = H / 2, lx = mx, ly = my, moved = false, idle = 9, time = 0, auto = 1.2, total = 0;
      const drop = (x, y, k) => {
        const cx = (x - PX) / CELL, cy = (y - PY) / CELL, s = Math.max(2, L.p.size / CELL / 2), R = Math.ceil(s * 2.2), ab = absorb[k];
        for (let j = Math.max(1, Math.floor(cy - R)); j <= Math.min(GH - 2, Math.ceil(cy + R)); j++) for (let i = Math.max(1, Math.floor(cx - R)); i <= Math.min(GW - 2, Math.ceil(cx + R)); i++) {
          const dx = i - cx, dy = j - cy, d2 = dx * dx + dy * dy, w = Math.exp(-d2 / (s * s)), q = i + j * GW;
          a0[q] = Math.min(3.2, a0[q] + ab[0] * w * 1.9); a1[q] = Math.min(3.2, a1[q] + ab[1] * w * 1.9); a2[q] = Math.min(3.2, a2[q] + ab[2] * w * 1.9);
          const push = 14 * w / (Math.sqrt(d2) + 1);
          u[q] += dx * push; v[q] += dy * push;
        }
      };
      const seed = () => {
        a0.fill(0); a1.fill(0); a2.fill(0); u.fill(0); v.fill(0);
        drop(190, 120, 0); drop(218, 138, 1); drop(400, 120, 2); drop(470, 210, 3); drop(120, 230, 1); drop(540, 100, 0);
      };
      L.wash = () => { a0.fill(0); a1.fill(0); a2.fill(0); auto = 0.6; };
      seed();
      const push = (x, y, vx, vy, rad) => {
        const cx = (x - PX) / CELL, cy = (y - PY) / CELL, R = Math.ceil(rad * 2);
        for (let j = Math.max(1, Math.floor(cy - R)); j <= Math.min(GH - 2, Math.ceil(cy + R)); j++) for (let i = Math.max(1, Math.floor(cx - R)); i <= Math.min(GW - 2, Math.ceil(cx + R)); i++) {
          const dx = i - cx, dy = j - cy, w = Math.exp(-(dx * dx + dy * dy) / (rad * rad)), q = i + j * GW;
          u[q] += (vx - u[q]) * w; v[q] += (vy - v[q]) * w;
        }
      };
      const advect = (src, dst, d) => {
        for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) {
          const q = i + j * GW;
          let x = i - u[q] * d, y = j - v[q] * d;
          x = x < 0.5 ? 0.5 : x > GW - 1.5 ? GW - 1.5 : x; y = y < 0.5 ? 0.5 : y > GH - 1.5 ? GH - 1.5 : y;
          const i0 = x | 0, j0 = y | 0, fx = x - i0, fy = y - j0, k = i0 + j0 * GW;
          dst[q] = (src[k] * (1 - fx) + src[k + 1] * fx) * (1 - fy) + (src[k + GW] * (1 - fx) + src[k + GW + 1] * fx) * fy;
        }
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = lx = x; my = ly = y; idle = 0;
        drop(Math.max(PX + 10, Math.min(PX + GW * CELL - 10, x)), Math.max(PY + 10, Math.min(PY + GH * CELL - 10, y)), next);
        next = (next + 1) % inks.length;
      });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); mx = x; my = y; moved = true; idle = 0; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; idle += d;
        if (idle > 2.5) {
          // A hidden spoon stirs while nobody touches the paint.
          mx = 320 + 210 * Math.sin(time * 0.9) + 40 * Math.sin(time * 2.3); my = 164 + 100 * Math.sin(time * 1.4 + 1); moved = true;
          auto -= d;
          if (auto < 0 && total < 0.75) { auto = 1.6; drop(PX + 50 + rnd() * 500, PY + 40 + rnd() * 220, next); next = (next + 1) % inks.length; }
        }
        if (moved && d > 1e-4) {
          const vx = (mx - lx) / CELL / d * 0.5 * L.p.stir, vy = (my - ly) / CELL / d * 0.5 * L.p.stir, sp = Math.hypot(vx, vy);
          const lim = sp > 160 ? 160 / sp : 1;
          if (sp > 0.5) for (let s = 1; s <= 3; s++) push(lx + (mx - lx) * s / 3, ly + (my - ly) * s / 3, vx * lim, vy * lim, 4.5);
          lx = mx; ly = my; moved = false;
        }
        advect(u, u2, d); advect(v, v2, d);
        let sw = u; u = u2; u2 = sw; sw = v; v = v2; v2 = sw;
        const damp = Math.exp(-L.p.thick * d);
        for (let q = 0; q < N; q++) { u[q] *= damp; v[q] *= damp; }
        for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) { const q = i + j * GW; div[q] = 0.5 * (u[q + 1] - u[q - 1] + v[q + GW] - v[q - GW]); }
        p.fill(0);
        for (let it = 0; it < 14; it++) for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) { const q = i + j * GW; p[q] = (p[q - 1] + p[q + 1] + p[q - GW] + p[q + GW] - div[q]) * 0.25; }
        for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) { const q = i + j * GW; u[q] -= 0.5 * (p[q + 1] - p[q - 1]); v[q] -= 0.5 * (p[q + GW] - p[q - GW]); }
        advect(a0, b0, d); advect(a1, b1, d); advect(a2, b2, d);
        sw = a0; a0 = b0; b0 = sw; sw = a1; a1 = b1; b1 = sw; sw = a2; a2 = b2; b2 = sw;
        // The paper soaks the paint up slowly, so the picture never ends as pure mud.
        const soak = Math.exp(-0.035 * d);
        let sum = 0;
        for (let q = 0, o = 0; q < N; q++, o += 4) {
          a0[q] *= soak; a1[q] *= soak; a2[q] *= soak; sum += a0[q] + a1[q] + a2[q];
          px[o] = paper[0] * Math.exp(-a0[q]); px[o + 1] = paper[1] * Math.exp(-a1[q]); px[o + 2] = paper[2] * Math.exp(-a2[q]);
        }
        total = sum / (N * 3);
        og.putImageData(img, 0, 0);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.save();
        g.beginPath(); g.roundRect(PX, PY, GW * CELL, GH * CELL, 14); g.clip();
        g.imageSmoothingEnabled = true;
        g.drawImage(off, 1, 1, GW - 2, GH - 2, PX, PY, GW * CELL, GH * CELL);
        g.restore();
        if (idle < 2.5) { g.strokeStyle = C.bg; g.globalAlpha = 0.5; g.lineWidth = 2; g.beginPath(); g.arc(mx, my, 9, 0, 6.2832); g.stroke(); g.globalAlpha = 1; }
        hint(g, 'tap to drop paint, drag to stir');
        g.fillStyle = inks[next]; g.beginPath(); g.arc(W - 32, H - 21, 9, 0, 6.2832); g.fill();
        g.globalAlpha = 0.55; g.fillStyle = C.cream; g.textAlign = 'right'; g.fillText('next', W - 48, H - 14); g.globalAlpha = 1;
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4mix-three-lamps', title: 'Three lamps that mix light', aka: 'additive color, RGB light mixing, colored shadows, stage lamps, color theory toy', tool: 'Canvas 2D + lighter blending', runs: 'CPU',
    notice: 'Three colored lamps drift over a dark wall and the wall gets brighter where they overlap, until all three together make white. Light adds, so this is the opposite of paint: more colors give a lighter result. Drag a lamp to move it, and watch the dots change color as the lamps pass over them.',
    use: 'color theory explainers, stage lighting mockups, glowing hero backgrounds',
    params: [
      { key: 'size', label: 'Lamp size', min: 50, max: 150, step: 1, value: 105, unit: ' px' },
      { key: 'soft', label: 'Soft edge', min: 0, max: 1, step: 0.05, value: 0.25 },
      { key: 'drift', label: 'Drift speed', min: 0, max: 2, step: 0.05, value: 0.7 },
    ],
    prompt: 'Three soft round lamps in coral, green and violet with radius {size} and edge softness {soft} drifting at speed {drift} over a near-black wall, light adding where they overlap until the center is white, a grid of small dots that take the color of the light on them, flat and clean.',
    controls: [{ label: 'Bring lamps together', fn: L => { if (L.meet) L.meet(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const cols = [C.coral, C.green, C.violet], cv = cols.map(rgb);
      const lamps = cols.map((c, i) => ({ x: 320 + 90 * Math.cos(i * 2.094), y: 170 + 70 * Math.sin(i * 2.094), ph: i * 2.094, hold: 0 }));
      let grab = -1, gx = 0, gy = 0, time = 0, meet = 0;
      L.meet = () => { meet = 2.5; };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); let best = 1e9;
        for (let i = 0; i < 3; i++) { const d2 = (lamps[i].x - x) ** 2 + (lamps[i].y - y) ** 2; if (d2 < best) { best = d2; grab = i; } }
        gx = lamps[grab].x - x; gy = lamps[grab].y - y;
        if (best > L.p.size * L.p.size) { gx = 0; gy = 0; }
        lamps[grab].x = x + gx; lamps[grab].y = y + gy;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => { if (grab < 0) return; const [x, y] = at(stage, e); lamps[grab].x = Math.max(0, Math.min(W, x + gx)); lamps[grab].y = Math.max(0, Math.min(H, y + gy)); });
      const up = () => { if (grab >= 0) lamps[grab].hold = 3; grab = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d * L.p.drift; meet = Math.max(0, meet - d);
        const R = L.p.size, soft = L.p.soft;
        for (let i = 0; i < 3; i++) {
          const l = lamps[i];
          if (i === grab) continue;
          if (l.hold > 0 && meet <= 0) { l.hold -= d; continue; }
          let tx = 320 + 110 * Math.sin(time * 0.6 + l.ph) + 40 * Math.sin(time * 1.3 + l.ph * 2), ty = 168 + 60 * Math.cos(time * 0.8 + l.ph * 1.7);
          if (meet > 0) { tx = 320 + 30 * Math.cos(l.ph); ty = 168 + 30 * Math.sin(l.ph); }
          const k = 1 - Math.exp(-d * (meet > 0 ? 5 : 1.6));
          l.x += (tx - l.x) * k; l.y += (ty - l.y) * k;
        }
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          const l = lamps[i], gr = g.createRadialGradient(l.x, l.y, R * (1 - soft) * 0.98, l.x, l.y, R);
          gr.addColorStop(0, cols[i]); gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr; g.beginPath(); g.arc(l.x, l.y, R, 0, 6.2832); g.fill();
        }
        g.globalCompositeOperation = 'source-over';
        // Dots take the summed color of the light that reaches them.
        for (let y = 30; y < H - 30; y += 30) for (let x = 20; x <= W - 20; x += 30) {
          let r = 0, gg = 0, b = 0;
          for (let i = 0; i < 3; i++) {
            const dd = Math.hypot(lamps[i].x - x, lamps[i].y - y), inner = R * (1 - soft) * 0.98;
            const w = dd >= R ? 0 : dd <= inner ? 1 : (R - dd) / (R - inner);
            r += cv[i][0] * w; gg += cv[i][1] * w; b += cv[i][2] * w;
          }
          const lit = r + gg + b > 1;
          g.fillStyle = lit ? 'rgb(' + Math.min(255, r | 0) + ',' + Math.min(255, gg | 0) + ',' + Math.min(255, b | 0) + ')' : C.navy;
          g.strokeStyle = C.bg; g.lineWidth = 1.5;
          g.beginPath(); g.arc(x, y, lit ? 6 : 3, 0, 6.2832); g.fill(); if (lit) g.stroke();
        }
        for (let i = 0; i < 3; i++) {
          const l = lamps[i];
          g.strokeStyle = C.cream; g.globalAlpha = i === grab ? 0.9 : 0.35; g.lineWidth = 2;
          g.beginPath(); g.arc(l.x, l.y, 10, 0, 6.2832); g.stroke();
        }
        g.globalAlpha = 1;
        hint(g, 'drag a lamp');
      };
    },
  });
})();
