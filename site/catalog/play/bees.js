/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground insect toys: bees that work the flowers you plant and carry nectar home, butterflies that land on a pointer that holds still, and a dragonfly that darts between gnats (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 8); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4bee-flower-run', title: 'Bees that work your flowers', aka: 'honey bee foraging, plant a flower, hive and nectar run, wobbly bee flight paths, pollinator garden toy', tool: 'Canvas 2D + steering with sine wobble', runs: 'CPU',
    notice: 'Bees leave the hive, fly a wobbly line to a flower, sip for a moment and carry a drop of nectar home, and the honey count goes up with each delivery. Each bee steers toward its target while two sine waves bend its heading, so no two paths are the same. Tap or drag anywhere to plant flowers, and sweep the pointer past a bee to push it off course.',
    use: 'playful hero sections, loading screens, nature themed explainers',
    params: [
      { key: 'bees', label: 'Bees', min: 3, max: 40, step: 1, value: 14 },
      { key: 'wobble', label: 'Path wobble', min: 0, max: 1.5, step: 0.05, value: 0.7 },
      { key: 'speed', label: 'Flight speed', min: 40, max: 240, step: 5, value: 120, unit: ' px/s' },
    ],
    prompt: 'A night garden toy with {bees} small amber bees that fly wobbly paths (wobble {wobble}) at {speed} from a hanging hive to hand planted flowers and back with nectar, dotted flight trails, a honey counter, flat vector style in amber, coral, violet and cream on a near-black background.',
    controls: [{ label: 'Mow the garden', fn: L => { if (L.mow) L.mow(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MB = 40, TL = 10, MF = 14, GY = 330, HX = 566, HY = 92, EY = HY + 12;
      const rnd = EX.rng(7);
      const bx = new Float32Array(MB), by = new Float32Array(MB), vx = new Float32Array(MB), vy = new Float32Array(MB), ph = new Float32Array(MB), wait = new Float32Array(MB);
      const st = new Uint8Array(MB), tg = new Int16Array(MB);
      const tr = new Float32Array(MB * TL * 2).fill(-999);
      /** @type {{x:number,y:number,born:number,col:string,sway:number}[]} */
      const fl = [];
      const cols = [C.coral, C.violet, C.cyan, C.cream];
      let time = 0, honey = 0, pulse = 0, mx = -999, my = -999, down = false, lx = 0, ly = 0, next = 0, th = 0, trT = 0, hot = 0;
      const plant = (x, y) => {
        x = Math.max(24, Math.min(W - 24, x)); y = Math.max(x > 480 ? 190 : 70, Math.min(GY - 36, y));
        const f = { x, y, born: time, col: cols[(rnd() * cols.length) | 0], sway: rnd() * TAU };
        if (fl.length < MF) fl.push(f); else { fl[next] = f; next = (next + 1) % MF; }
        lx = x; ly = y;
      };
      L.mow = () => { fl.length = 0; next = 0; };
      for (let i = 0; i < MB; i++) { st[i] = 3; wait[i] = 0.2 + i * 0.22; ph[i] = rnd() * TAU; bx[i] = HX; by[i] = EY; tg[i] = -1; }
      plant(110, 210); plant(230, 130); plant(350, 240); plant(440, 160); plant(60, 110);
      for (const f of fl) f.born = -1;
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); down = true; mx = x; my = y; plant(x, y); stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e); if (Math.hypot(x - mx, y - my) > 1.5) hot = 0.6; mx = x; my = y;
        if (down && Math.hypot(x - lx, y - ly) > 60) plant(x, y);
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { mx = -999; my = -999; });
      const grow = f => { const u = Math.min(1, (time - f.born) / 0.6); return 1 - (1 - u) * (1 - u); };
      const headX = f => f.x + Math.sin(time * 1.2 + f.sway) * 4;
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; pulse = Math.max(0, pulse - d * 3); hot = Math.max(0, hot - d);
        const n = L.p.bees | 0, wob = L.p.wobble, sp = L.p.speed;
        for (let i = 0; i < n; i++) {
          if (st[i] === 3) {
            wait[i] -= d;
            if (wait[i] <= 0) { st[i] = 0; tg[i] = fl.length ? (rnd() * fl.length) | 0 : -1; bx[i] = HX; by[i] = EY; vx[i] = -sp * 0.5; vy[i] = sp * 0.3; }
            continue;
          }
          if (st[i] === 1) {
            if (tg[i] >= fl.length) { st[i] = 0; tg[i] = -1; continue; }
            const f = fl[tg[i]];
            bx[i] = headX(f) + Math.sin(time * 9 + ph[i]) * 3; by[i] = f.y - 5 + Math.cos(time * 7 + ph[i]) * 2;
            wait[i] -= d; if (wait[i] <= 0) st[i] = 2;
            continue;
          }
          let tx = HX, ty = EY;
          if (st[i] === 0) {
            if (tg[i] >= fl.length || (tg[i] < 0 && fl.length)) tg[i] = fl.length ? (rnd() * fl.length) | 0 : -1;
            if (tg[i] < 0) { tx = HX - 140 + Math.cos(time * 0.7 + ph[i]) * 80; ty = HY + 70 + Math.sin(time * 0.9 + ph[i] * 2) * 60; }
            else { const f = fl[tg[i]]; tx = headX(f); ty = f.y - 5; }
          }
          const dx = tx - bx[i], dy = ty - by[i], dist = Math.hypot(dx, dy), near = Math.min(1, dist / 70);
          const a = Math.atan2(dy, dx) + (Math.sin(time * 3.1 + ph[i]) * 0.9 + Math.sin(time * 7.3 + ph[i] * 3) * 0.5) * wob * near;
          const k = Math.min(1, 6 * d);
          vx[i] += (Math.cos(a) * sp - vx[i]) * k; vy[i] += (Math.sin(a) * sp - vy[i]) * k;
          const mdx = bx[i] - mx, mdy = by[i] - my, md = Math.hypot(mdx, mdy);
          if (hot > 0 && md < 60 && md > 0.01) { const p = 1400 * d * (1 - md / 60) / md; vx[i] += mdx * p; vy[i] += mdy * p; }
          bx[i] += vx[i] * d; by[i] += vy[i] * d;
          if (dist < 8 + sp * d) {
            if (st[i] === 2) { st[i] = 3; wait[i] = 0.4 + rnd() * 1.2; honey++; pulse = 1; }
            else if (tg[i] >= 0) { st[i] = 1; wait[i] = 0.7 + rnd() * 0.9; }
          }
        }
        trT -= d;
        if (trT <= 0) {
          trT = 0.035; th = (th + 1) % TL;
          for (let i = 0; i < MB; i++) { const o = (i * TL + th) * 2; if (i < n && st[i] !== 3 && st[i] !== 1) { tr[o] = bx[i]; tr[o + 1] = by[i]; } else tr[o] = -999; }
        }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, GY, W, H - GY);
        g.strokeStyle = C.green; g.globalAlpha = 0.5; g.lineWidth = 2; g.beginPath(); g.moveTo(0, GY); g.lineTo(W, GY); g.stroke(); g.globalAlpha = 1;
        // flowers
        g.lineCap = 'round';
        for (const f of fl) {
          const gr = grow(f), hx = headX(f), hy = GY + (f.y - GY) * gr, bend = Math.sin(f.sway) * 16;
          g.strokeStyle = C.green; g.lineWidth = 3; g.beginPath(); g.moveTo(f.x, GY); g.quadraticCurveTo(f.x + bend, (GY + hy) / 2, hx, hy); g.stroke();
          g.fillStyle = C.green; g.beginPath(); g.ellipse(f.x + bend * 0.5 + 7, GY + (hy - GY) * 0.45, 8 * gr, 3.5 * gr, -0.5, 0, TAU); g.fill();
          g.fillStyle = f.col;
          for (let p = 0; p < 6; p++) { const pa = p * TAU / 6 + f.sway; g.beginPath(); g.arc(hx + Math.cos(pa) * 9 * gr, hy + Math.sin(pa) * 9 * gr, 6.5 * gr, 0, TAU); g.fill(); }
          g.fillStyle = C.amber; g.beginPath(); g.arc(hx, hy, 5.5 * gr, 0, TAU); g.fill();
        }
        // hive
        g.strokeStyle = C.cream; g.globalAlpha = 0.35; g.lineWidth = 4; g.beginPath(); g.moveTo(W, 26); g.quadraticCurveTo(HX + 30, 30, HX, HY - 30); g.stroke(); g.globalAlpha = 1;
        const hs = 1 + pulse * 0.08, widths = [20, 29, 34, 31, 22];
        g.fillStyle = C.amber; g.strokeStyle = C.bg; g.lineWidth = 2;
        for (let b = 0; b < 5; b++) { g.beginPath(); g.ellipse(HX, HY - 24 + b * 12, widths[b] * hs, 8 * hs, 0, 0, TAU); g.fill(); g.stroke(); }
        g.fillStyle = C.bg; g.beginPath(); g.arc(HX, EY, 6.5, 0, TAU); g.fill();
        // trails
        g.fillStyle = C.amber;
        for (let i = 0; i < n; i++) for (let s = 1; s < TL; s++) {
          const o = (i * TL + (th + s) % TL) * 2; if (tr[o] < -900) continue;
          g.globalAlpha = 0.06 + 0.3 * s / TL; g.fillRect(tr[o] - 1, tr[o + 1] - 1, 2, 2);
        }
        g.globalAlpha = 1;
        // bees
        for (let i = 0; i < n; i++) {
          if (st[i] === 3) continue;
          const dir = vx[i] < 0 ? -1 : 1, flap = Math.abs(Math.sin(time * 38 + ph[i]));
          g.save(); g.translate(bx[i], by[i]); g.scale(dir * 1.25, 1.25);
          if (st[i] !== 1) g.rotate(Math.max(-0.5, Math.min(0.5, vy[i] / (sp + 1) * 0.6)));
          g.fillStyle = C.cream; g.globalAlpha = 0.6;
          g.beginPath(); g.ellipse(-1, -5, 3.2, 1.5 + 4 * flap, 0.3, 0, TAU); g.fill();
          g.beginPath(); g.ellipse(2, -5, 2.6, 1.2 + 3.4 * flap, -0.2, 0, TAU); g.fill();
          g.globalAlpha = 1;
          g.fillStyle = C.amber; g.beginPath(); g.ellipse(0, 0, 7, 4.6, 0, 0, TAU); g.fill();
          g.strokeStyle = C.bg; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-2.6, -4); g.lineTo(-2.6, 4); g.moveTo(1, -4.4); g.lineTo(1, 4.4); g.stroke();
          g.fillStyle = C.cream; g.beginPath(); g.arc(6.4, -0.4, 2.5, 0, TAU); g.fill();
          if (st[i] === 2) { g.fillStyle = C.coral; g.beginPath(); g.arc(-1, 6, 2.4, 0, TAU); g.fill(); }
          g.restore();
        }
        g.fillStyle = C.cream; g.globalAlpha = 0.85; g.font = '600 19px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.fillText('honey ' + honey, HX, HY + 58); g.globalAlpha = 1;
        hint(g, fl.length ? 'tap or drag to plant flowers' : 'no flowers left: tap to plant one');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4bee-butterfly-perch', title: 'Butterflies that land on a still pointer', aka: 'butterfly wing flap with phase offset, hold still and they land, perch on the cursor, startle and scatter, patience toy', tool: 'Canvas 2D + flap phase offset + stillness timer', runs: 'CPU',
    notice: 'Butterflies drift around the stage, and each hind wing pair closes a little later than the fore wings, which is what makes the flap look soft. A timer counts how long the pointer has stayed still, and when the amber ring is full the nearest butterflies come down one by one and perch around it. Hold the pointer still to collect them, then move it to startle them all into the air.',
    use: 'calm landing pages, cursor rewards, patience and focus interactions',
    params: [
      { key: 'count', label: 'Butterflies', min: 3, max: 40, step: 1, value: 16 },
      { key: 'flap', label: 'Flap rate', min: 1, max: 12, step: 0.5, value: 5, unit: ' Hz' },
      { key: 'lag', label: 'Hind wing lag', min: 0, max: 1.5, step: 0.05, value: 0.7, unit: ' rad' },
      { key: 'patience', label: 'Still time to land', min: 0.2, max: 3, step: 0.1, value: 0.8, unit: ' s' },
    ],
    prompt: 'Top view of {count} flat vector butterflies that drift over a near-black background, wings flapping at {flap} with the hind wings lagging the fore wings by {lag}, and after the cursor holds still for {patience} they land one by one in a ring around it, then scatter when it moves, in coral, amber, cyan, violet and green with cream bodies.',
    controls: [{ label: 'Startle them', fn: L => { if (L.startle) L.startle(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MB = 40, MP = 9;
      const rnd = EX.rng(21);
      const px = new Float32Array(MB), py = new Float32Array(MB), vx = new Float32Array(MB), vy = new Float32Array(MB), ph = new Float32Array(MB), fp = new Float32Array(MB), sz = new Float32Array(MB), hd = new Float32Array(MB);
      const st = new Uint8Array(MB), slot = new Int8Array(MB), ci = new Uint8Array(MB), used = new Int8Array(MP).fill(-1);
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.green];
      for (let i = 0; i < MB; i++) { px[i] = 40 + rnd() * (W - 80); py[i] = 40 + rnd() * (H - 100); const a = rnd() * TAU; vx[i] = Math.cos(a) * 60; vy[i] = Math.sin(a) * 60; ph[i] = rnd() * TAU; fp[i] = rnd() * TAU; sz[i] = 11 + rnd() * 7; ci[i] = i % cols.length; }
      let time = 0, inside = false, ax = -999, ay = -999, still = 0, moved = 0, assignT = 0;
      const release = (kick) => {
        for (let i = 0; i < MB; i++) {
          if (!st[i] && !kick) continue;
          const a = Math.atan2(py[i] - ay, px[i] - ax) + (rnd() - 0.5) * 1.2, s = st[i] ? 260 : 200;
          st[i] = 0; vx[i] = Math.cos(a) * s; vy[i] = Math.sin(a) * s;
        }
        used.fill(-1);
      };
      L.startle = () => { if (!inside) { ax = W / 2; ay = H / 2; } still = 0; release(true); };
      const move = e => {
        const [x, y] = at(stage, e); inside = true;
        if (Math.hypot(x - ax, y - ay) > 8) { ax = x; ay = y; still = 0; moved = 0.3; release(false); }
      };
      stage.addEventListener('pointermove', move);
      stage.addEventListener('pointerdown', move);
      stage.addEventListener('pointerleave', () => { inside = false; still = 0; release(false); });
      stage.addEventListener('pointercancel', () => { inside = false; still = 0; release(false); });
      const wing = (side, f, cx, cy, rx, ry, rot) => { g.beginPath(); g.ellipse(side * cx * f, cy, rx * f, ry, side * rot, 0, TAU); g.fill(); };
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; moved = Math.max(0, moved - d);
        const n = L.p.count | 0, hz = L.p.flap, lag = L.p.lag, pat = L.p.patience;
        for (let i = n; i < MB; i++) if (st[i]) { used[slot[i]] = -1; st[i] = 0; }
        if (inside) still += d;
        if (inside && still > pat) {
          assignT -= d;
          if (assignT <= 0) {
            let s = -1; for (let k = 0; k < MP; k++) if (used[k] < 0) { s = k; break; }
            if (s >= 0) {
              let best = -1, bd = 1e9;
              for (let i = 0; i < n; i++) { if (st[i]) continue; const dd = (px[i] - ax) ** 2 + (py[i] - ay) ** 2; if (dd < bd) { bd = dd; best = i; } }
              if (best >= 0) { st[best] = 1; slot[best] = s; used[s] = best; assignT = 0.3; }
            }
          }
        }
        for (let i = 0; i < n; i++) {
          if (st[i]) {
            const sa = slot[i] * 2.4 - 1.2, sr = 16 + slot[i] * 3.4, tx = ax + Math.cos(sa) * sr, ty = ay + Math.sin(sa) * sr * 0.85;
            if (st[i] === 2) { px[i] = tx; py[i] = ty; fp[i] += d * TAU * 0.6; continue; }
            const dx = tx - px[i], dy = ty - py[i], dist = Math.hypot(dx, dy);
            if (dist < 3) { st[i] = 2; hd[i] = sa; vx[i] = 0; vy[i] = 0; continue; }
            const s = Math.min(190, dist * 4 + 30), k = Math.min(1, 7 * d);
            vx[i] += (dx / dist * s - vx[i]) * k; vy[i] += (dy / dist * s - vy[i]) * k;
          } else {
            const a = ph[i] + time * 0.5 + Math.sin(time * 1.7 + ph[i] * 3) * 1.6;
            vx[i] += Math.cos(a) * 110 * d; vy[i] += Math.sin(a) * 110 * d;
            if (px[i] < 50) vx[i] += 260 * d; if (px[i] > W - 50) vx[i] -= 260 * d;
            if (py[i] < 44) vy[i] += 260 * d; if (py[i] > H - 64) vy[i] -= 260 * d;
            if (inside && moved > 0) { const mx = px[i] - ax, my = py[i] - ay, md = Math.hypot(mx, my); if (md < 80 && md > 0.01) { const p = 1500 * d * (1 - md / 80) / md; vx[i] += mx * p; vy[i] += my * p; } }
            const sp = Math.hypot(vx[i], vy[i]) || 1;
            if (sp > 75) { const k = 1 - Math.min(1, 2.2 * d) * (1 - 75 / sp); vx[i] *= k; vy[i] *= k; }
            else if (sp < 35) { vx[i] *= 1 + 2 * d; vy[i] *= 1 + 2 * d; }
          }
          px[i] += vx[i] * d; py[i] += vy[i] * d; fp[i] += d * TAU * hz;
          let da = Math.atan2(vy[i], vx[i]) - hd[i]; da = Math.atan2(Math.sin(da), Math.cos(da)); hd[i] += da * Math.min(1, 8 * d);
        }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy;
        for (let k = 0; k < 6; k++) { g.globalAlpha = 0.35; g.beginPath(); g.arc(70 + k * 104 + Math.sin(time * 0.2 + k) * 14, 90 + (k % 3) * 90 + Math.cos(time * 0.17 + k * 2) * 12, 34 + (k % 2) * 22, 0, TAU); g.fill(); }
        g.globalAlpha = 1;
        if (inside) {
          g.strokeStyle = C.cream; g.globalAlpha = 0.45; g.lineWidth = 1.5; g.beginPath(); g.arc(ax, ay, 8, 0, TAU); g.stroke();
          g.strokeStyle = C.amber; g.globalAlpha = 0.9; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(ax, ay, 8, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, still / pat)); g.stroke();
          g.globalAlpha = 1;
        }
        for (let i = 0; i < n; i++) {
          const perched = st[i] === 2, c = Math.abs(Math.cos(fp[i])), c2 = Math.abs(Math.cos(fp[i] - lag));
          const f1 = perched ? 0.6 + 0.4 * c : 0.14 + 0.86 * c, f2 = perched ? 0.6 + 0.4 * c2 : 0.14 + 0.86 * c2, s = sz[i];
          g.save(); g.translate(px[i], py[i] + (perched ? 0 : Math.sin(fp[i]) * 2.5)); g.rotate(hd[i] + Math.PI / 2);
          g.fillStyle = cols[ci[i]];
          g.globalAlpha = 0.75; wing(-1, f2, s * 0.42, s * 0.34, s * 0.42, s * 0.36, 0.5); wing(1, f2, s * 0.42, s * 0.34, s * 0.42, s * 0.36, 0.5);
          g.globalAlpha = 1; wing(-1, f1, s * 0.56, -s * 0.24, s * 0.56, s * 0.44, -0.45); wing(1, f1, s * 0.56, -s * 0.24, s * 0.56, s * 0.44, -0.45);
          g.fillStyle = C.bg; g.globalAlpha = 0.55; wing(-1, f1, s * 0.72, -s * 0.34, s * 0.16, s * 0.14, 0); wing(1, f1, s * 0.72, -s * 0.34, s * 0.16, s * 0.14, 0);
          g.globalAlpha = 1; g.strokeStyle = C.cream; g.lineCap = 'round'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, -s * 0.5); g.lineTo(0, s * 0.5); g.stroke();
          g.lineWidth = 1; g.beginPath(); g.moveTo(0, -s * 0.5); g.lineTo(-s * 0.22, -s * 0.85); g.moveTo(0, -s * 0.5); g.lineTo(s * 0.22, -s * 0.85); g.stroke();
          g.restore();
        }
        hint(g, 'hold the pointer still and they land on it');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4bee-dragonfly-hunt', title: 'Dragonfly that darts and hovers', aka: 'dart and hover flight, gnat hunter, stop and go motion, ease out dash, trailing tail follow through', tool: 'Canvas 2D + ease-out dash + follow chain', runs: 'CPU',
    notice: 'A dragonfly hangs in the air on blurred wings, then dashes in a straight line to the nearest gnat and stops dead to eat it. Each dash is one ease out move between two points, and the tail is a chain of points that follow the head, so it whips round after every turn. Tap anywhere to release a puff of gnats and watch it clear them.',
    use: 'stop and go timing studies, cursor companions, game enemy movement',
    params: [
      { key: 'gnats', label: 'Gnats in the air', min: 0, max: 40, step: 1, value: 12 },
      { key: 'speed', label: 'Dash speed', min: 150, max: 1400, step: 10, value: 620, unit: ' px/s' },
      { key: 'hover', label: 'Hover time', min: 0.05, max: 2, step: 0.05, value: 0.55, unit: ' s' },
    ],
    prompt: 'A flat vector dragonfly with a cyan segmented tail and four translucent cream wings that hovers for {hover}, then dashes at {speed} with an ease out stop to catch one of {gnats} drifting gnats, its tail whipping round behind it, on a near-black background with navy lily pads.',
    controls: [{ label: 'Release a swarm', fn: L => { if (L.swarm) L.swarm(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MG = 90, NS = 8;
      const rnd = EX.rng(5);
      const gx = new Float32Array(MG), gy = new Float32Array(MG), gp = new Float32Array(MG), ga = new Uint8Array(MG);
      const sx = new Float32Array(NS), sy = new Float32Array(NS);
      let x = 320, y = 170, fx = 320, fy = 170, tx = 320, ty = 170, u = 1, dur = 1, hover = 0.5, tgt = -1, time = 0, caught = 0, alive = 0, spT = 0, flash = 0, ex = 0, ey = 0;
      for (let s = 0; s < NS; s++) { sx[s] = x - s * 8; sy[s] = y; }
      const spawn = (px, py) => { for (let i = 0; i < MG; i++) if (!ga[i]) { ga[i] = 1; gx[i] = Math.max(12, Math.min(W - 12, px)); gy[i] = Math.max(12, Math.min(H - 40, py)); gp[i] = rnd() * TAU; alive++; return; } };
      const puff = (px, py, k) => { for (let i = 0; i < k; i++) spawn(px + (rnd() - 0.5) * 70, py + (rnd() - 0.5) * 70); };
      L.swarm = () => puff(120 + rnd() * 400, 80 + rnd() * 160, 16);
      stage.addEventListener('pointerdown', e => { const [px, py] = at(stage, e); puff(px, py, 7); });
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; flash = Math.max(0, flash - d * 2.5);
        spT -= d;
        if (alive < (L.p.gnats | 0) && spT <= 0) { spawn(30 + rnd() * 580, 30 + rnd() * 250); spT = 0.2; }
        for (let i = 0; i < MG; i++) {
          if (!ga[i]) continue;
          gx[i] = Math.max(8, Math.min(W - 8, gx[i] + (Math.sin(time * 1.3 + gp[i]) * 24 + Math.cos(time * 2.9 + gp[i] * 2) * 16) * d));
          gy[i] = Math.max(8, Math.min(H - 36, gy[i] + (Math.cos(time * 1.7 + gp[i] * 1.3) * 24 + Math.sin(time * 3.3 + gp[i]) * 14) * d));
        }
        if (u < 1) {
          u = Math.min(1, u + d / dur);
          const e = 1 - (1 - u) ** 3;
          if (tgt >= 0 && ga[tgt]) { tx = gx[tgt]; ty = gy[tgt]; }
          x = fx + (tx - fx) * e; y = fy + (ty - fy) * e;
          if (u >= 1) {
            if (tgt >= 0 && ga[tgt]) { ga[tgt] = 0; alive--; caught++; flash = 1; ex = tx; ey = ty; }
            tgt = -1; hover = L.p.hover;
          }
        } else {
          hover -= d;
          x = tx + Math.sin(time * 5.1) * 3; y = ty + Math.cos(time * 7.3) * 2.5;
          if (hover <= 0) {
            let bd = 1e9; tgt = -1;
            for (let i = 0; i < MG; i++) { if (!ga[i]) continue; const dd = (gx[i] - x) ** 2 + (gy[i] - y) ** 2; if (dd < bd) { bd = dd; tgt = i; } }
            fx = x; fy = y;
            if (tgt >= 0) { tx = gx[tgt]; ty = gy[tgt]; } else { tx = 60 + rnd() * 520; ty = 50 + rnd() * 220; }
            dur = Math.max(0.12, Math.hypot(tx - fx, ty - fy) / L.p.speed * 1.6); u = 0;
          }
        }
        sx[0] = x; sy[0] = y;
        for (let s = 1; s < NS; s++) { const dx = sx[s] - sx[s - 1], dy = sy[s] - sy[s - 1], l = Math.hypot(dx, dy) || 1; sx[s] = sx[s - 1] + dx / l * 8; sy[s] = sy[s - 1] + dy / l * 8; }
        const ang = Math.atan2(sy[0] - sy[1], sx[0] - sx[1]);

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy;
        for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(70 + k * 128, 322 + (k % 2) * 10, 54, 9, 0, 0.5, TAU); g.fill(); }
        g.fillStyle = C.cream;
        for (let i = 0; i < MG; i++) { if (!ga[i]) continue; g.globalAlpha = 0.55 + 0.35 * Math.sin(time * 30 + gp[i]); g.beginPath(); g.arc(gx[i], gy[i], 2.1, 0, TAU); g.fill(); }
        if (flash > 0) { g.globalAlpha = flash; g.strokeStyle = C.amber; g.lineWidth = 2; g.beginPath(); g.arc(ex, ey, 6 + (1 - flash) * 18, 0, TAU); g.stroke(); }
        g.globalAlpha = 1; g.lineCap = 'round'; g.strokeStyle = C.cyan;
        for (let s = 1; s < NS; s++) { g.lineWidth = 6 - s * 0.6; g.beginPath(); g.moveTo(sx[s - 1], sy[s - 1]); g.lineTo(sx[s], sy[s]); g.stroke(); }
        g.save(); g.translate(sx[1], sy[1]); g.rotate(ang);
        g.fillStyle = C.cream;
        for (let k = 0; k < 4; k++) {
          const side = k < 2 ? -1 : 1, back = k % 2, fl = 0.7 + 0.3 * Math.sin(time * 80 + k * 1.7);
          g.globalAlpha = 0.28 + 0.14 * fl;
          g.beginPath(); g.ellipse(2 - back * 9, side * 15 * fl, 4.2 - back * 0.6, (15 - back * 2) * fl, side * (back ? 0.25 : -0.12), 0, TAU); g.fill();
        }
        g.globalAlpha = 1; g.fillStyle = C.green; g.beginPath(); g.arc(12, 0, 5, 0, TAU); g.fill();
        g.fillStyle = C.bg; g.beginPath(); g.arc(14, -2.6, 1.5, 0, TAU); g.arc(14, 2.6, 1.5, 0, TAU); g.fill();
        g.restore();
        g.fillStyle = C.cream; g.globalAlpha = 0.85; g.font = '600 19px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
        g.fillText('caught ' + caught, W - 14, 28); g.globalAlpha = 1;
        hint(g, 'tap to release a puff of gnats');
      };
    },
  });
})();
