/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Kinetic typography toys: letters with physics and behaviour that react to the pointer (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  const WORDS = ['MOTION', 'PLAY', 'TINKER', 'STARS'];
  const FONT = 'Bahnschrift, system-ui, sans-serif';
  /** Maps a pointer event to stage design pixels. */
  const toStage = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.font = `600 16px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = C.cream; g.globalAlpha = 0.45; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  const COLS = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream];

  // 1. Laundry letters on a sagging clothesline.
  EX.add({
    cat: 'play', id: 'letters-clothesline', title: 'Word on a clothesline', aka: 'hanging letters, laundry type, pendulum letters, wind-blown word, verlet line', tool: 'Canvas 2D + verlet rope + driven pendulums', runs: 'CPU',
    notice: 'Each letter is a sheet of laundry pegged to a sagging line, and the wind makes the word sway. The line is a verlet rope and every sheet is a pendulum driven by how its peg accelerates, so a tug on the line ripples through the whole word. Drag the line or a letter and let go to see it swing.',
    use: 'playful headlines, kids and summer brands, loading screens, title cards',
    params: [{ key: 'wind', label: 'Wind', min: 0, max: 3, step: 0.1, value: 1 }, { key: 'sag', label: 'Line slack', min: 1, max: 1.2, step: 0.01, value: 1.08 }, { key: 'drag', label: 'Air damping', min: 0.2, max: 3, step: 0.1, value: 0.8 }],
    prompt: 'A word spelled with letters printed on colored sheets of laundry, pegged to a sagging clothesline that is a verlet rope, each sheet swinging as a pendulum in gusty wind of strength {wind}, line slack {sag}, air damping {drag}, flat bold colors on a dark background.',
    setup(stage, L) {
      const g = /** @type {HTMLCanvasElement} */ (stage).getContext('2d');
      stage.style.touchAction = 'none';
      const N = 28, X0 = 40, X1 = 600, Y0 = 70, HANG = 46;
      const px = new Float32Array(N), py = new Float32Array(N), ox = new Float32Array(N), oy = new Float32Array(N);
      for (let i = 0; i < N; i++) { px[i] = ox[i] = X0 + (X1 - X0) * i / (N - 1); py[i] = oy[i] = Y0; }
      let word = 0, sheets = [], grab = null, ptr = [0, 0], gust = 0;
      const build = () => {
        const w = WORDS[word], n = w.length;
        sheets = [...w].map((ch, i) => ({ ch, k: Math.round((i + 1) * (N - 1) / (n + 1)), th: 0, om: 0, vx: 0, vy: 0, col: COLS[i % COLS.length] }));
      };
      build();
      L.state = { next: () => { word = (word + 1) % WORDS.length; build(); }, gust: () => { gust = 1.6; } };
      const bob = s => [px[s.k] + HANG * Math.sin(s.th), py[s.k] + HANG * Math.cos(s.th)];
      stage.addEventListener('pointerdown', e => {
        ptr = toStage(stage, e);
        let best = 40, pick = null;
        for (const s of sheets) { const b = bob(s), dd = Math.hypot(b[0] - ptr[0], b[1] - ptr[1]); if (dd < best) { best = dd; pick = { sheet: s }; } }
        if (!pick) for (let i = 1; i < N - 1; i++) { const dd = Math.hypot(px[i] - ptr[0], py[i] - ptr[1]); if (dd < best) { best = dd; pick = { k: i }; } }
        grab = pick;
      });
      stage.addEventListener('pointermove', e => { ptr = toStage(stage, e); });
      const up = () => { grab = null; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointerleave', up); stage.addEventListener('pointercancel', up);
      let time = 0;
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (d <= 0) return;
        time += d;
        gust = Math.max(0, gust - d * 0.6);
        const wind = L.p.wind * (0.55 + 0.9 * EX.noise(time * 0.35, 1.7)) + gust * 3;
        const rest = (X1 - X0) / (N - 1) * L.p.sag;
        // verlet rope
        const grav = 520, d2 = d * d;
        for (let i = 1; i < N - 1; i++) {
          const vx = (px[i] - ox[i]) * 0.99, vy = (py[i] - oy[i]) * 0.99;
          ox[i] = px[i]; oy[i] = py[i];
          px[i] += vx + wind * 40 * d2 * (0.6 + 0.4 * Math.sin(time * 3 + i * 0.4));
          py[i] += vy + grav * d2;
        }
        for (const s of sheets) py[s.k] += 120 * d2;
        if (grab && grab.k) { px[grab.k] = ptr[0]; py[grab.k] = ptr[1]; }
        for (let it = 0; it < 12; it++) {
          for (let i = 0; i < N - 1; i++) {
            const dx = px[i + 1] - px[i], dy = py[i + 1] - py[i], dl = Math.hypot(dx, dy) || 1e-6, f = (dl - rest) / dl * 0.5;
            const fa = i === 0 ? 0 : 1, fb = i + 1 === N - 1 ? 0 : 1, sum = fa + fb || 1;
            px[i] += dx * f * 2 * fa / sum; py[i] += dy * f * 2 * fa / sum;
            px[i + 1] -= dx * f * 2 * fb / sum; py[i + 1] -= dy * f * 2 * fb / sum;
          }
          if (grab && grab.k) { px[grab.k] = ptr[0]; py[grab.k] = ptr[1]; }
        }
        // driven pendulums
        for (const s of sheets) {
          const vx = (px[s.k] - ox[s.k]) / d, vy = (py[s.k] - oy[s.k]) / d;
          const ax = Math.max(-4000, Math.min(4000, (vx - s.vx) / d)), ay = Math.max(-4000, Math.min(4000, (vy - s.vy) / d));
          s.vx = vx; s.vy = vy;
          if (grab && grab.sheet === s) {
            const nt = Math.atan2(ptr[0] - px[s.k], ptr[1] - py[s.k]);
            let dth = nt - s.th; dth = Math.atan2(Math.sin(dth), Math.cos(dth));
            s.om = dth / d * 0.5; s.th += dth * 0.5;
          } else {
            const acc = -(grav * Math.sin(s.th) + ax * Math.cos(s.th) - ay * Math.sin(s.th)) / HANG + wind * 9 * Math.cos(s.th) * (0.7 + 0.3 * Math.sin(time * 5 + s.k)) / 3;
            s.om += acc * d; s.om *= Math.exp(-L.p.drag * d); s.th += s.om * d;
          }
        }
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, 300, W, 60);
        g.strokeStyle = 'rgba(244,239,230,0.55)'; g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(X0, Y0 - 10); g.lineTo(X0, 310); g.moveTo(X1, Y0 - 10); g.lineTo(X1, 310); g.stroke();
        g.strokeStyle = C.cream; g.lineWidth = 2;
        g.beginPath(); g.moveTo(px[0], py[0]);
        for (let i = 1; i < N - 1; i++) g.quadraticCurveTo(px[i], py[i], (px[i] + px[i + 1]) / 2, (py[i] + py[i + 1]) / 2);
        g.lineTo(px[N - 1], py[N - 1]); g.stroke();
        for (const s of sheets) {
          const bw = 64, bh = 78;
          g.save(); g.translate(px[s.k], py[s.k]); g.rotate(-s.th);
          // shadow
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-bw / 2 + 5, 6, bw, bh);
          g.fillStyle = s.col; g.beginPath();
          const flap = Math.sin(time * 6 + s.k) * 3 * Math.min(1, L.p.wind);
          g.moveTo(-bw / 2, 2); g.lineTo(bw / 2, 2); g.lineTo(bw / 2 + flap, bh); g.quadraticCurveTo(flap, bh + 6, -bw / 2 + flap, bh); g.closePath(); g.fill();
          g.fillStyle = C.bg; g.font = `800 56px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(s.ch, flap / 2, bh / 2 + 4);
          g.fillStyle = C.amber; g.fillRect(-4, -6, 8, 14);
          g.restore();
        }
        hint(g, 'drag the line or a letter, then let go');
      };
    },
    controls: [{ label: 'Next word', group: false, fn: L => L.state && L.state.next() }, { label: 'Gust', group: false, fn: L => L.state && L.state.gust() }],
  });

  // 2. A flock of letters that forms a block of text where you hold the pointer.
  EX.add({
    cat: 'play', id: 'letters-swarm', title: 'Letter swarm that spells', aka: 'flocking letters, boid typography, words that flock, school of letters, text from a swarm', tool: 'Canvas 2D + boids + critically damped springs', runs: 'CPU',
    notice: 'A school of small letters flies as a flock, each letter turned to face where it goes. Press and hold anywhere and every letter leaves the flock and springs to its own slot, so the swarm prints the word again and again around the pointer, then bursts apart when you let go. Hover without pressing and the pointer is a shark that the school swims away from.',
    use: 'logo and title reveals, playful loaders, music visuals, interactive posters',
    params: [{ key: 'count', label: 'Letters', min: 40, max: 320, step: 10, value: 180 }, { key: 'speed', label: 'Flock speed', min: 0.4, max: 2.5, step: 0.1, value: 1 }, { key: 'size', label: 'Letter size', min: 12, max: 30, step: 1, value: 18, unit: ' px' }],
    prompt: 'A flock of {count} small bold letters flying as boids at speed {speed}, each letter rotated to its heading, that springs into lines of the repeated word when the pointer is held and bursts apart on release, letter size {size}, colored letters on a dark background with soft motion trails.',
    setup(stage, L) {
      const g = /** @type {HTMLCanvasElement} */ (stage).getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 320, rnd = EX.rng(11);
      const x = new Float32Array(MAX), y = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX), an = new Float32Array(MAX), tx = new Float32Array(MAX), ty = new Float32Array(MAX);
      for (let i = 0; i < MAX; i++) { x[i] = rnd() * W; y[i] = rnd() * H; const a = rnd() * 6.283; vx[i] = Math.cos(a) * 80; vy[i] = Math.sin(a) * 80; an[i] = a; }
      let word = 0, down = false, hover = false, idle = 0, force = 0, spellPrev = false;
      const ptr = [W / 2, H / 2], anchor = [W / 2, H / 2];
      const burst = () => { for (let i = 0; i < MAX; i++) { const a = rnd() * 6.283, s = 120 + rnd() * 220; vx[i] += Math.cos(a) * s; vy[i] += Math.sin(a) * s; } };
      L.state = { next: () => { word = (word + 1) % WORDS.length; }, spell: () => { force = 3; } };
      stage.addEventListener('pointerdown', e => { const p = toStage(stage, e); ptr[0] = p[0]; ptr[1] = p[1]; down = true; hover = true; idle = 0; });
      stage.addEventListener('pointermove', e => { const p = toStage(stage, e); ptr[0] = p[0]; ptr[1] = p[1]; hover = true; idle = 0; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { down = false; hover = false; });
      let time = 0, fit = 1, scale = 1;
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; idle += d; force = Math.max(0, force - d);
        const n = Math.min(MAX, Math.round(L.p.count)), w = WORDS[word], wl = w.length, sz = L.p.size;
        // auto demo: when nobody touches the card, spell in the middle now and then
        const auto = idle > 2.5 && (time % 7) > 4.4;
        const spell = down || force > 0 || auto;
        if (spellPrev && !spell) burst();
        spellPrev = spell;
        if (spell) {
          const tgtX = down ? ptr[0] : W / 2, tgtY = down ? ptr[1] : H / 2;
          anchor[0] += (tgtX - anchor[0]) * Math.min(1, d * 8); anchor[1] += (tgtY - anchor[1]) * Math.min(1, d * 8);
          // lay the repeated word out in rows around the anchor
          // shrink the printed block until it fits on the stage
          const copies = Math.ceil(n / wl);
          let f = 1, adv = 0, ww = 0, gap = 0, lh = 0, per = 1, rows = 1;
          for (let it = 0; it < 12; it++) {
            adv = sz * f * 0.78; ww = wl * adv; gap = sz * f * 0.9; lh = sz * f * 1.25;
            per = Math.max(1, Math.min(copies, Math.floor(600 / (ww + gap)))); rows = Math.ceil(copies / per);
            if (rows * lh <= H - 60) break;
            f *= 0.9;
          }
          fit = f;
          const bw = per * (ww + gap) - gap, bh = rows * lh;
          const ax = Math.max(bw / 2 + 8, Math.min(W - bw / 2 - 8, anchor[0])), ay = Math.max(bh / 2 + 8, Math.min(H - bh / 2 - 8, anchor[1]));
          for (let i = 0; i < n; i++) {
            const c = Math.floor(i / wl), j = i % wl, col = c % per, row = Math.floor(c / per);
            tx[i] = ax - bw / 2 + col * (ww + gap) + j * adv + adv / 2; ty[i] = ay - bh / 2 + row * lh + lh / 2;
            // a wave runs through the printed block so it still breathes while it holds
            ty[i] += Math.sin(time * 4 - tx[i] * 0.03 - row * 0.5) * sz * 0.22;
          }
        }
        const sp = 95 * L.p.speed;
        for (let i = 0; i < n; i++) {
          let fx = 0, fy = 0;
          if (spell) {
            fx = (tx[i] - x[i]) * 40 - vx[i] * 12; fy = (ty[i] - y[i]) * 40 - vy[i] * 12;
          } else {
            let sx = 0, sy = 0, axv = 0, ayv = 0, cx = 0, cy = 0, cnt = 0;
            for (let k = 0; k < n; k++) {
              if (k === i) continue;
              let dx = x[k] - x[i], dy = y[k] - y[i];
              if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W;
              if (dy > H / 2) dy -= H; else if (dy < -H / 2) dy += H;
              const q = dx * dx + dy * dy;
              if (q > 2500) continue;
              cnt++; axv += vx[k]; ayv += vy[k]; cx += dx; cy += dy;
              if (q < 400) { const s = 1 / Math.max(q, 4); sx -= dx * s; sy -= dy * s; }
            }
            if (cnt) { fx += (axv / cnt - vx[i]) * 1.6 + cx / cnt * 1.4; fy += (ayv / cnt - vy[i]) * 1.6 + cy / cnt * 1.4; }
            fx += sx * 1800; fy += sy * 1800;
            // gentle wander so the flock never freezes into one straight line
            const wa = EX.noise(x[i] * 0.01, y[i] * 0.01, time * 0.3) * 12.6;
            fx += Math.cos(wa) * 40; fy += Math.sin(wa) * 40;
            if (hover) {
              const dx = x[i] - ptr[0], dy = y[i] - ptr[1], q = dx * dx + dy * dy;
              if (q < 110 * 110) { const s = (1 - Math.sqrt(q) / 110) * 2600 / (Math.sqrt(q) + 1); fx += dx * s; fy += dy * s; }
            }
          }
          vx[i] += fx * d; vy[i] += fy * d;
          if (!spell) {
            const v = Math.hypot(vx[i], vy[i]) || 1, lim = v > sp * 2.2 ? sp * 2.2 / v : v < sp * 0.6 ? sp * 0.6 / v : 1;
            vx[i] *= lim; vy[i] *= lim;
          }
          x[i] += vx[i] * d; y[i] += vy[i] * d;
          if (!spell) { if (x[i] < -10) x[i] += W + 20; else if (x[i] > W + 10) x[i] -= W + 20; if (y[i] < -10) y[i] += H + 20; else if (y[i] > H + 10) y[i] -= H + 20; }
          const want = spell && Math.hypot(tx[i] - x[i], ty[i] - y[i]) < 40 ? 0 : Math.atan2(vy[i], vx[i]);
          let da = want - an[i]; da = Math.atan2(Math.sin(da), Math.cos(da));
          an[i] += da * Math.min(1, d * 10);
        }
        // draw
        g.fillStyle = 'rgba(11,11,16,0.42)'; g.fillRect(0, 0, W, H);
        scale += ((spell ? fit : 1) - scale) * Math.min(1, d * 6);
        g.font = `800 ${Math.round(sz * scale)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (let i = 0; i < n; i++) {
          const j = i % wl;
          g.save(); g.translate(x[i], y[i]); g.rotate(an[i]);
          g.fillStyle = COLS[j % COLS.length]; g.fillText(w[j], 0, 0);
          g.restore();
        }
        g.fillStyle = C.bg; g.fillRect(0, H - 34, 330, 34);
        hint(g, spell ? 'let go to burst the word' : 'hover to scare the school, hold to spell');
      };
    },
    controls: [{ label: 'Next word', group: false, fn: L => L.state && L.state.next() }, { label: 'Spell now', group: false, fn: L => L.state && L.state.spell() }],
  });

  // 3. Letter dominoes that topple both ways and stand back up.
  EX.add({
    cat: 'play', id: 'letters-dominoes', title: 'Letter dominoes', aka: 'domino chain, toppling type, chain reaction letters, falling slabs, domino run', tool: 'Canvas 2D + hinged rigid slabs', runs: 'CPU',
    notice: 'The word stands as a row of domino slabs. Each slab tips on its bottom corner under gravity, and when its top edge reaches the next slab it hands its spin on, so the fall runs down the line and each slab comes to rest leaning on the one ahead. Tap the left half of a slab to push it right, the right half to push it left; two chains that meet fold into a tent.',
    use: 'chain reaction explainers, cause and effect, playful word reveals, game intros',
    params: [{ key: 'grav', label: 'Gravity', min: 0.3, max: 3, step: 0.1, value: 1 }, { key: 'gap', label: 'Spacing', min: 40, max: 70, step: 1, value: 50, unit: ' px' }, { key: 'height', label: 'Slab height', min: 64, max: 110, step: 1, value: 96, unit: ' px' }],
    prompt: 'A row of tall domino slabs, each printed with one letter of a word, toppling in a chain reaction on hinged bottom corners, slabs {height} tall and {gap} apart, gravity {grav}, the fallen slabs leaning on each other, then standing back up in a wave, flat colors on a dark background.',
    setup(stage, L) {
      const g = /** @type {HTMLCanvasElement} */ (stage).getContext('2d');
      stage.style.touchAction = 'none';
      const GY = 282, SW = 34;
      let word = 0, n = 0, x0 = 0, key = '', ds = [], still = 0, phase = 'run', riseT = 0, nextDir = 1, flashes = [], down = false;
      const build = () => {
        const s = L.p.gap, h = L.p.height, w = WORDS[word] + ' ';
        n = Math.max(3, Math.floor((W - 20 - 2 * h - SW) / s) + 1);
        x0 = (W - ((n - 1) * s + SW)) / 2;
        ds = [];
        for (let i = 0; i < n; i++) ds.push({ ch: w[i % w.length], col: COLS[(i % w.length) % COLS.length], a: 0, om: 0, dir: 0 });
        phase = 'run'; still = 0;
      };
      L.state = { next: () => { word = (word + 1) % WORDS.length; key = ''; }, push: () => { const i = nextDir > 0 ? 0 : n - 1; if (ds[i] && !ds[i].dir) { ds[i].dir = nextDir; ds[i].om = 4; nextDir = -nextDir; } } };
      const tap = (p, fromMove) => {
        const s = L.p.gap, h = L.p.height;
        if (phase !== 'run' || p[1] < GY - h - 30) return;
        for (let i = 0; i < n; i++) {
          const q = ds[i], left = x0 + i * s;
          if (q.dir || p[0] < left - 8 || p[0] > left + SW + 8) continue;
          q.dir = p[0] < left + SW / 2 ? 1 : -1; q.om = fromMove ? 6 : 4; still = 0;
        }
      };
      stage.addEventListener('pointerdown', e => { down = true; tap(toStage(stage, e), false); });
      stage.addEventListener('pointermove', e => { if (down) tap(toStage(stage, e), true); });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointerleave', up); stage.addEventListener('pointercancel', up);
      const pivotX = (i, dir) => x0 + i * L.p.gap + (dir < 0 ? 0 : SW);
      /** Angle at which a slab comes to rest on the next slab, tipped by b the same way: either its top corner lands on
       * the next slab's back face, or the next slab's top corner lands on its front face, whichever touches first. */
      const lean = (b, s, h) => {
        const cb = Math.cos(b), sb = Math.sin(b), bx = s - SW * cb, by = SW * sb;
        let best = Math.PI / 2;
        const r = (SW - s * cb) / h;
        if (Math.abs(r) <= 1) {
          const a = b - Math.asin(r), cx = h * Math.sin(a) - bx, cy = h * Math.cos(a) - by, along = cx * sb + cy * cb;
          if (a >= 0 && along >= 0 && along <= h) best = Math.min(best, a);
        }
        const tx = bx + h * sb, ty = by + h * cb;
        if (tx * tx + ty * ty <= h * h) best = Math.min(best, Math.atan2(tx, ty));
        return best;
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        const k = `${word}|${L.p.gap}|${L.p.height}`;
        if (k !== key) { key = k; build(); }
        const s = L.p.gap, h = L.p.height, gapX = s - SW;
        let moving = false, anyDown = false;
        if (phase === 'run') {
          for (let i = 0; i < n; i++) {
            const q = ds[i];
            if (!q.dir) continue;
            anyDown = true;
            const j = i + q.dir, nb = ds[j];
            let amax;
            if (!nb) amax = Math.PI / 2;
            else if (!nb.dir) amax = Math.asin(Math.min(1, gapX / h));
            else if (nb.dir === q.dir) amax = lean(nb.a, s, h);
            else amax = Math.asin(Math.min(1, gapX / (2 * h)));
            const before = q.a;
            q.om += L.p.grav * 2600 / h * Math.sin(q.a + 0.06) * d;
            q.a += q.om * d;
            if (q.a >= amax) {
              q.a = amax;
              if (nb && !nb.dir) {
                nb.dir = q.dir; nb.om = Math.max(2, q.om * 0.8);
                if (flashes.length < 30) flashes.push({ x: pivotX(i, q.dir) + q.dir * h * Math.sin(amax), y: GY - h * Math.cos(amax), life: 1 });
              }
              q.om = !nb && q.om > 1.2 ? -q.om * 0.25 : 0;
            }
            if (Math.abs(q.a - before) > 1e-4) moving = true;
          }
          still = moving ? 0 : still + d;
          if (anyDown && still > 1) { phase = 'rise'; riseT = 0; }
          if (!anyDown && still > 0.6) L.state.push();
        } else {
          riseT += d;
          let done = true;
          for (let i = 0; i < n; i++) {
            const q = ds[i], order = nextDir > 0 ? n - 1 - i : i;
            if (riseT < order * 0.07) { done = false; continue; }
            q.om += (-q.a * 160 - q.om * 11) * d; q.a += q.om * d;
            if (Math.abs(q.a) > 0.004 || Math.abs(q.om) > 0.05) done = false;
          }
          if (done) { for (const q of ds) { q.a = 0; q.om = 0; q.dir = 0; } phase = 'run'; still = 0; }
        }
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, GY, W, H - GY);
        g.strokeStyle = 'rgba(244,239,230,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, GY); g.lineTo(W, GY); g.stroke();
        g.textAlign = 'center'; g.textBaseline = 'middle';
        for (let i = 0; i < n; i++) {
          const q = ds[i], dir = q.dir || 1, px = pivotX(i, dir);
          // ground shadow that stretches as the slab tips
          g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath();
          g.ellipse(px - dir * SW / 2 + dir * h * Math.sin(Math.abs(q.a)) * 0.5, GY + 6, SW / 2 + h * Math.sin(Math.abs(q.a)) * 0.5, 5, 0, 0, 7); g.fill();
          g.save(); g.translate(px, GY); g.rotate(dir * q.a);
          const lx = dir > 0 ? -SW : 0;
          g.fillStyle = C.cream; g.fillRect(lx, -h, SW, h);
          g.fillStyle = q.col; g.fillRect(lx, -h, SW, 7); g.fillRect(lx, -7, SW, 7);
          if (q.ch === ' ') { g.fillStyle = C.amber; g.beginPath(); g.arc(lx + SW / 2, -h / 2, 5, 0, 7); g.fill(); }
          else { g.fillStyle = q.col === C.cream ? C.violet : q.col; g.font = `800 28px ${FONT}`; g.fillText(q.ch, lx + SW / 2, -h / 2 + 1); }
          g.strokeStyle = 'rgba(11,11,16,0.6)'; g.lineWidth = 1.5; g.strokeRect(lx, -h, SW, h);
          g.restore();
        }
        for (let f = flashes.length - 1; f >= 0; f--) {
          const fl = flashes[f]; fl.life -= d * 3;
          if (fl.life <= 0) { flashes.splice(f, 1); continue; }
          g.strokeStyle = C.amber; g.globalAlpha = fl.life; g.lineWidth = 2; g.beginPath(); g.arc(fl.x, fl.y, 4 + (1 - fl.life) * 16, 0, 7); g.stroke(); g.globalAlpha = 1;
        }
        if (phase === 'run' && !anyDown) {
          // a bobbing arrow shows where the next push will land
          const i = nextDir > 0 ? 0 : n - 1, ax = x0 + i * s + SW / 2 - nextDir * 30 + Math.sin(t * 8) * 5 * nextDir, ay = GY - h / 2;
          g.fillStyle = C.amber; g.beginPath(); g.moveTo(ax + nextDir * 12, ay); g.lineTo(ax - nextDir * 4, ay - 10); g.lineTo(ax - nextDir * 4, ay + 10); g.closePath(); g.fill();
        }
        if (phase === 'run' && anyDown && !moving) { g.fillStyle = C.amber; g.fillRect(0, GY - 1, W * Math.min(1, still), 3); }
        hint(g, 'tap the left or right half of a slab to push it');
      };
    },
    controls: [{ label: 'Next word', group: false, fn: L => L.state && L.state.next() }, { label: 'Push', group: false, fn: L => L.state && L.state.push() }],
  });

  // 4. A snake made of letters that eats the next letter of its word and grows.
  EX.add({
    cat: 'play', id: 'letters-snake', title: 'Word snake', aka: 'letter snake, slithering text, follow the leader chain, growing word, text worm', tool: 'Canvas 2D + follow-the-leader chain', runs: 'CPU',
    notice: 'A snake whose body is its word, written over and over, slithers after the pointer. Every segment only keeps a fixed distance from the one ahead, which is enough to make the whole body flow and coil like a real snake. Steer it with the pointer to the glowing letter it needs next, tap to make it dash, and when it grows long it sheds its tail and starts again.',
    use: 'playful loaders, game-like title screens, kinetic logos, attention toys',
    params: [{ key: 'speed', label: 'Speed', min: 0.5, max: 2.5, step: 0.1, value: 1.2 }, { key: 'wiggle', label: 'Slither', min: 0, max: 1.5, step: 0.05, value: 0.6 }, { key: 'size', label: 'Letter size', min: 18, max: 42, step: 1, value: 32, unit: ' px' }],
    prompt: 'A snake whose body is a word written over and over in bold colored letters, slithering after the cursor at speed {speed} with slither {wiggle}, each letter turned along the body, letters {size} tall, eating the next glowing letter of the word to grow, dark background.',
    setup(stage, L) {
      const g = /** @type {HTMLCanvasElement} */ (stage).getContext('2d');
      stage.style.touchAction = 'none';
      const MAXS = 72, sx = new Float32Array(MAXS), sy = new Float32Array(MAXS), rnd = EX.rng(5);
      let word = 0, len = WORDS[0].length, ang = 0, hover = 0, dash = 0, time = 0;
      const ptr = [W / 2, H / 2], food = [0, 0], rings = [], shed = [];
      for (let i = 0; i < MAXS; i++) { sx[i] = 120 - i * 10; sy[i] = 180; }
      const placeFood = () => {
        for (let k = 0; k < 20; k++) {
          food[0] = 50 + rnd() * (W - 100); food[1] = 50 + rnd() * (H - 120);
          if (Math.hypot(food[0] - sx[0], food[1] - sy[0]) > 160) break;
        }
      };
      placeFood();
      L.state = { next: () => { word = (word + 1) % WORDS.length; len = WORDS[word].length; }, dash: () => { dash = 0.8; } };
      stage.addEventListener('pointermove', e => { const p = toStage(stage, e); ptr[0] = p[0]; ptr[1] = p[1]; hover = 2; });
      stage.addEventListener('pointerdown', e => { const p = toStage(stage, e); ptr[0] = p[0]; ptr[1] = p[1]; hover = 2; dash = 0.7; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; hover = Math.max(0, hover - d); dash = Math.max(0, dash - d);
        const w = WORDS[word], wl = w.length, sz = L.p.size, sp = sz * 0.82;
        // steer toward the pointer while it is over the card, else toward the food
        const tx = hover > 0 ? ptr[0] : food[0], ty = hover > 0 ? ptr[1] : food[1];
        const want = Math.atan2(ty - sy[0], tx - sx[0]);
        let da = want - ang; da = Math.atan2(Math.sin(da), Math.cos(da));
        const far = Math.hypot(tx - sx[0], ty - sy[0]);
        ang += Math.max(-1, Math.min(1, da)) * Math.min(1, d * 4.5);
        // slow down for sharp turns so the head never orbits its target
        const v = (far < 12 && hover > 0 ? 0.25 : 1) * Math.max(0.3, Math.cos(da)) * 130 * L.p.speed * (dash > 0 ? 2.2 : 1);
        const head = ang + Math.sin(time * 9) * L.p.wiggle * 0.45;
        sx[0] += Math.cos(head) * v * d; sy[0] += Math.sin(head) * v * d;
        sx[0] = Math.max(10, Math.min(W - 10, sx[0])); sy[0] = Math.max(10, Math.min(H - 10, sy[0]));
        for (let i = 1; i < MAXS; i++) {
          const dx = sx[i] - sx[i - 1], dy = sy[i] - sy[i - 1], dl = Math.hypot(dx, dy) || 1;
          if (dl > sp) { sx[i] = sx[i - 1] + dx / dl * sp; sy[i] = sy[i - 1] + dy / dl * sp; }
        }
        // eat
        if (Math.hypot(food[0] - sx[0], food[1] - sy[0]) < sz * 0.9) {
          if (rings.length < 12) rings.push({ x: food[0], y: food[1], life: 1 });
          len++;
          if (len >= Math.min(MAXS, wl * 5)) {
            // shed the tail: the extra letters fly off and the snake starts short again
            for (let i = wl; i < len && shed.length < 80; i++) { const a = rnd() * 6.283; shed.push({ x: sx[i], y: sy[i], vx: Math.cos(a) * 160, vy: Math.sin(a) * 160 - 80, ch: w[i % wl], c: COLS[(i % wl) % COLS.length], life: 1 }); }
            len = wl;
          }
          placeFood();
        }
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        const need = w[len % wl], pulse = 1 + Math.sin(time * 6) * 0.12;
        g.globalAlpha = 0.25; g.fillStyle = C.amber; g.beginPath(); g.arc(food[0], food[1], sz * 0.95 * pulse, 0, 7); g.fill(); g.globalAlpha = 1;
        g.fillStyle = C.amber; g.font = `800 ${Math.round(sz * pulse)}px ${FONT}`; g.fillText(need, food[0], food[1] + 1);
        for (let i = len - 1; i >= 0; i--) {
          const j = i % wl, a = i === 0 ? head : Math.atan2(sy[i - 1] - sy[i], sx[i - 1] - sx[i]);
          const s = i === 0 ? sz * 1.25 : sz * (1 - 0.3 * i / Math.max(1, len));
          g.save(); g.translate(sx[i], sy[i]); g.rotate(a + Math.PI);
          g.fillStyle = COLS[j % COLS.length]; g.font = `800 ${Math.round(s)}px ${FONT}`; g.fillText(w[j], 0, 0);
          if (i === 0) { g.fillStyle = C.cream; g.beginPath(); g.arc(-s * 0.42, -s * 0.24, s * 0.12, 0, 7); g.arc(-s * 0.42, s * 0.24, s * 0.12, 0, 7); g.fill(); g.fillStyle = C.bg; g.beginPath(); g.arc(-s * 0.47, -s * 0.24, s * 0.05, 0, 7); g.arc(-s * 0.47, s * 0.24, s * 0.05, 0, 7); g.fill(); }
          g.restore();
        }
        for (let k = shed.length - 1; k >= 0; k--) {
          const p = shed[k]; p.life -= d * 0.9; p.vy += 300 * d; p.x += p.vx * d; p.y += p.vy * d;
          if (p.life <= 0) { shed.splice(k, 1); continue; }
          g.globalAlpha = p.life; g.fillStyle = p.c; g.font = `800 ${Math.round(sz * 0.8)}px ${FONT}`; g.fillText(p.ch, p.x, p.y); g.globalAlpha = 1;
        }
        for (let k = rings.length - 1; k >= 0; k--) {
          const r = rings[k]; r.life -= d * 2.5;
          if (r.life <= 0) { rings.splice(k, 1); continue; }
          g.globalAlpha = r.life; g.strokeStyle = C.amber; g.lineWidth = 2; g.beginPath(); g.arc(r.x, r.y, sz + (1 - r.life) * 30, 0, 7); g.stroke(); g.globalAlpha = 1;
        }
        g.textAlign = 'right'; g.font = `700 16px ${FONT}`; g.fillStyle = C.cream; g.globalAlpha = 0.6;
        g.fillText(`${len} letters`, W - 14, 24); g.globalAlpha = 1;
        hint(g, 'move the pointer to steer, tap to dash');
      };
    },
    controls: [{ label: 'Next word', group: false, fn: L => L.state && L.state.next() }, { label: 'Dash', group: false, fn: L => L.state && L.state.dash() }],
  });
})();
