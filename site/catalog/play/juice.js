/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Game-feel toys: tiny playable scenes with sliders for shake, hit-stop, squash, sparks and easing (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  const TAU = Math.PI * 2;
  /** Pointer position in stage design pixels. @returns {number[]} */
  const pos = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  /** Fixed-size particle pool, so nothing is allocated per frame. */
  const pool = n => ({ n, i: 0, x: new Float32Array(n), y: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n), l: new Float32Array(n), m: new Float32Array(n), s: new Float32Array(n), c: new Array(n).fill(C.cream) });
  const emit = (p, x, y, vx, vy, life, size, col) => { const i = p.i; p.x[i] = x; p.y[i] = y; p.vx[i] = vx; p.vy[i] = vy; p.l[i] = life; p.m[i] = life; p.s[i] = size; p.c[i] = col; p.i = (i + 1) % p.n; };
  const burst = (p, x, y, n, speed, cols, life, size) => {
    for (let k = 0; k < n; k++) { const a = Math.random() * TAU, v = speed * (0.25 + Math.random() * 0.75); emit(p, x, y, Math.cos(a) * v, Math.sin(a) * v, life * (0.6 + Math.random() * 0.6), size * (0.5 + Math.random()), cols[k % cols.length]); }
  };
  const stepPool = (p, d, grav, drag) => {
    const f = Math.exp(-drag * d);
    for (let i = 0; i < p.n; i++) { if (p.l[i] <= 0) continue; p.l[i] -= d; p.vx[i] *= f; p.vy[i] = p.vy[i] * f + grav * d; p.x[i] += p.vx[i] * d; p.y[i] += p.vy[i] * d; }
  };
  const drawPool = (g, p) => {
    for (let i = 0; i < p.n; i++) { if (p.l[i] <= 0) continue; const k = p.l[i] / p.m[i], s = p.s[i] * (0.3 + 0.7 * k); g.globalAlpha = Math.min(1, k * 1.6); g.fillStyle = p.c[i]; g.fillRect(p.x[i] - s / 2, p.y[i] - s / 2, s, s); }
    g.globalAlpha = 1;
  };
  const hint = (g, text) => { g.font = '600 19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = C.cream; g.globalAlpha = 0.5; g.fillText(text, 14, H - 12); g.globalAlpha = 1; };
  /** Smooth camera shake offset from trauma (squared, so small hits stay calm). */
  const shakeAt = (trauma, t) => { const k = trauma * trauma; return [k * 16 * (EX.noise(t * 22, 1.3) - 0.5) * 2, k * 16 * (EX.noise(t * 22, 7.7) - 0.5) * 2, k * 0.05 * (EX.noise(t * 18, 4.1) - 0.5) * 2]; };

  // ---------- 1. breakout ----------
  EX.add({
    cat: 'play', id: 'juice-breakout', title: 'Juicy breakout', aka: 'brick breaker, arkanoid, game feel, screen shake, hit-stop, squash and stretch, impact sparks', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'A tiny brick breaker plays itself, and every hit gets screen shake, a short hit-stop freeze, squash on the ball and a spray of sparks. Set one slider to zero to feel how flat the same game gets without that effect. Move the pointer over the stage to take the paddle, and click to kick the ball faster.',
    use: 'game feel studies, arcade UI, teaching impact and juice',
    params: [
      { key: 'shake', label: 'Screen shake', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'stop', label: 'Hit-stop', min: 0, max: 160, step: 10, value: 60, unit: ' ms' },
      { key: 'squash', label: 'Squash and stretch', min: 0, max: 1, step: 0.05, value: 0.7 },
      { key: 'sparks', label: 'Sparks per hit', min: 0, max: 50, step: 1, value: 18 },
    ],
    prompt: 'A juicy mini breakout game on a dark background: the ball breaks rows of coral, amber, green, cyan and violet bricks, each hit adds screen shake at strength {shake}, a hit-stop freeze of {stop}, squash and stretch on the ball at {squash} and {sparks} sparks, and the wall drops back in with an overshoot ease when it is cleared.',
    controls: [{ label: 'New wall', group: false, fn: L => L.state && L.state.wall() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'pan-y';
      const COLS = 10, ROWS = 5, BW = 58, BH = 20, BX = (W - COLS * BW) / 2, BY = 44, R = 8, PY = 322;
      const ROWC = [C.coral, C.amber, C.green, C.cyan, C.violet];
      const alive = new Uint8Array(COLS * ROWS), born = new Float32Array(COLS * ROWS);
      const sp = pool(1500), TR = 12, tx = new Float32Array(TR), ty = new Float32Array(TR);
      const rings = new Float32Array(16 * 4); let ri = 0; // x, y, age, size
      let clock = 0, bx = W / 2, by = 250, vx = 0.55, vy = -0.83, boost = 0, px = W / 2, userX = W / 2, userT = -9;
      let trauma = 0, freeze = 0, sqT = 0, padT = 9, score = 0, pop = 0, lost = 0, refill = 0, ti = 0, kick = 0;
      const wall = () => { for (let i = 0; i < alive.length; i++) { alive[i] = 1; born[i] = clock + 0.035 * (i % COLS) + 0.07 * Math.floor(i / COLS); } };
      wall();
      for (let i = 0; i < TR; i++) { tx[i] = bx; ty[i] = by; }
      L.state = { wall };
      const ring = (x, y, s) => { rings[ri * 4] = x; rings[ri * 4 + 1] = y; rings[ri * 4 + 2] = 0; rings[ri * 4 + 3] = s; ri = (ri + 1) % 16; };
      stage.onpointermove = e => { userX = pos(stage, e)[0]; userT = clock; };
      stage.onpointerdown = e => { userX = pos(stage, e)[0]; userT = clock; boost = 0.9; kick = 1; burst(sp, bx, by, 14, 260, [C.cream, C.amber], 0.4, 4); };
      const hitFx = (x, y, col, big) => {
        const p = L.p;
        trauma = Math.min(1, trauma + (big ? 0.38 : 0.1) * p.shake);
        if (big) { freeze = p.stop / 1000; score++; pop = 1; }
        sqT = 1;
        burst(sp, x, y, big ? p.sparks : Math.round(p.sparks / 4), big ? 300 : 160, big ? [col, col, C.cream] : [C.cream], 0.7, big ? 5 : 3);
        ring(x, y, big ? 1 : 0.5);
      };
      const step = h => {
        const speed = 330 * (1 + boost);
        bx += vx * speed * h; by += vy * speed * h;
        if (bx < R) { bx = R; vx = Math.abs(vx); hitFx(bx, by, C.cream, false); }
        if (bx > W - R) { bx = W - R; vx = -Math.abs(vx); hitFx(bx, by, C.cream, false); }
        if (by < R) { by = R; vy = Math.abs(vy); hitFx(bx, by, C.cream, false); }
        // paddle
        const pw = 100;
        if (vy > 0 && by + R >= PY && by < PY + 14 && Math.abs(bx - px) < pw / 2 + R) {
          const off = Math.max(-1, Math.min(1, (bx - px) / (pw / 2))), a = -Math.PI / 2 + off * 1.0;
          vx = Math.cos(a); vy = Math.sin(a); by = PY - R; padT = 0; hitFx(bx, by, C.cream, false);
        }
        if (by > H + 30) { bx = px; by = PY - 40; vx = 0.5; vy = -0.86; lost = 1; trauma = Math.min(1, trauma + 0.6 * L.p.shake); return; }
        // bricks
        for (let i = 0; i < alive.length; i++) {
          if (!alive[i] || clock < born[i] + 0.3) continue;
          const x0 = BX + (i % COLS) * BW + 3, y0 = BY + Math.floor(i / COLS) * BH + 3, x1 = x0 + BW - 6, y1 = y0 + BH - 6;
          const nx = Math.max(x0, Math.min(bx, x1)), ny = Math.max(y0, Math.min(by, y1)), dx = bx - nx, dy = by - ny;
          if (dx * dx + dy * dy > R * R) continue;
          alive[i] = 0;
          const ox = Math.min(bx + R - x0, x1 - (bx - R)), oy = Math.min(by + R - y0, y1 - (by - R));
          if (ox < oy) vx = bx < (x0 + x1) / 2 ? -Math.abs(vx) : Math.abs(vx); else vy = by < (y0 + y1) / 2 ? -Math.abs(vy) : Math.abs(vy);
          hitFx((x0 + x1) / 2, (y0 + y1) / 2, ROWC[Math.floor(i / COLS)], true);
          let left = 0; for (let k = 0; k < alive.length; k++) left += alive[k];
          if (!left) refill = 0.7;
          break;
        }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), p = L.p;
        trauma = Math.max(0, trauma - d * 1.4);
        lost = Math.max(0, lost - d * 2.5); pop = Math.max(0, pop - d * 4); kick = Math.max(0, kick - d * 3);
        if (freeze > 0) freeze -= d;
        else {
          clock += d;
          boost *= Math.exp(-1.2 * d);
          sqT = Math.max(0, sqT - d / 0.16); padT += d;
          if (refill > 0) { refill -= d; if (refill <= 0) wall(); }
          // auto paddle aims a little off-centre so the ball sweeps the wall; the pointer takes over
          const target = clock - userT < 2.5 ? userX : bx + 26 * Math.sin(clock * 0.9);
          px += (Math.max(50, Math.min(W - 50, target)) - px) * (1 - Math.exp(-(clock - userT < 2.5 ? 20 : 14) * d));
          for (let s = 0; s < 4; s++) step(d / 4);
          if (Math.abs(vy) < 0.3) { vy = vy < 0 ? -0.3 : 0.3; const n = Math.hypot(vx, vy); vx /= n; vy /= n; }
          stepPool(sp, d, 420, 2.2);
          for (let k = 0; k < 16; k++) rings[k * 4 + 2] += d;
          ti = (ti + 1) % TR; tx[ti] = bx; ty[ti] = by;
        }
        const [ox, oy, rot] = shakeAt(trauma, t);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.translate(W / 2 + ox, H / 2 + oy); g.rotate(rot); g.translate(-W / 2, -H / 2);
        g.fillStyle = C.navy; g.globalAlpha = 0.35; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
        // bricks with drop-in overshoot
        for (let i = 0; i < alive.length; i++) {
          if (!alive[i]) continue;
          const k = EX.clamp01((clock - born[i]) / 0.45); if (k <= 0) continue;
          const e = EX.ease.back(k), x0 = BX + (i % COLS) * BW + 3, y0 = BY + Math.floor(i / COLS) * BH + 3 - (1 - e) * 70;
          g.globalAlpha = Math.min(1, k * 3); g.fillStyle = ROWC[Math.floor(i / COLS)]; g.fillRect(x0, y0, BW - 6, BH - 6);
          g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x0, y0, BW - 6, 3);
        }
        g.globalAlpha = 1;
        // impact rings
        for (let k = 0; k < 16; k++) {
          const a = rings[k * 4 + 2]; if (a > 0.35 || rings[k * 4 + 3] === 0) continue;
          g.strokeStyle = C.cream; g.globalAlpha = (1 - a / 0.35) * 0.8; g.lineWidth = 3 * rings[k * 4 + 3];
          g.beginPath(); g.arc(rings[k * 4], rings[k * 4 + 1], 6 + a * 140 * rings[k * 4 + 3], 0, TAU); g.stroke();
        }
        g.globalAlpha = 1;
        drawPool(g, sp);
        // trail
        for (let k = 1; k < TR; k++) { const j = (ti - k + TR) % TR, f = 1 - k / TR; g.globalAlpha = f * 0.35; g.fillStyle = boost > 0.2 ? C.amber : C.cyan; g.beginPath(); g.arc(tx[j], ty[j], R * f, 0, TAU); g.fill(); }
        g.globalAlpha = 1;
        // ball: stretched along its path, squashed on impact
        const s = p.squash, e = sqT;
        g.save(); g.translate(bx, by); g.rotate(Math.atan2(vy, vx));
        g.scale(1 + s * (0.3 + 0.4 * boost) * (1 - e) - 0.45 * s * e, 1 - 0.15 * s * (1 - e) + 0.4 * s * e);
        g.fillStyle = freeze > 0 ? '#ffffff' : C.cream; g.beginPath(); g.arc(0, 0, R * (1 + 0.4 * kick), 0, TAU); g.fill(); g.restore();
        // paddle bends on contact
        const bend = s * 10 * Math.exp(-7 * padT) * Math.cos(28 * padT);
        g.strokeStyle = C.coral; g.lineWidth = 12; g.lineCap = 'round';
        g.beginPath(); g.moveTo(px - 44, PY + 6); g.quadraticCurveTo(px, PY + 6 + bend * 2, px + 44, PY + 6); g.stroke();
        if (lost > 0) { g.fillStyle = C.coral; g.globalAlpha = lost * 0.25; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
        g.setTransform(1, 0, 0, 1, 0, 0);
        // score pops on each brick
        g.save(); g.translate(W - 20, 24); g.scale(1 + 0.6 * pop, 1 + 0.6 * pop);
        g.font = '700 20px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = pop > 0.5 ? C.amber : C.cream; g.fillText(String(score), 0, 0); g.restore();
        hint(g, clock - userT < 2.5 ? 'your paddle now, click to kick the ball' : 'move the pointer to take the paddle');
      };
    },
  });

  // ---------- 2. slingshot ----------
  EX.add({
    cat: 'play', id: 'juice-slingshot', title: 'Slingshot with slow-motion hits', aka: 'catapult, launch arc, trajectory preview, aim line, bullet time, impact juice', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'Pull the pouch back and a dotted arc shows where the stone will go, lighting up any target it would hit. On release the band snaps back with a springy wobble, and each hit pops the target with sparks, screen shake and a dip into slow motion. Drag back from anywhere on the stage and let go to fire; when you stop, it aims and shoots by itself.',
    use: 'game feel studies, launch and aim mechanics, physics explainers',
    params: [
      { key: 'power', label: 'Launch power', min: 3, max: 9, step: 0.5, value: 6 },
      { key: 'grav', label: 'Gravity', min: 200, max: 1400, step: 50, value: 700 },
      { key: 'shake', label: 'Screen shake', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'slowmo', label: 'Slow motion on hit', min: 0, max: 1, step: 0.05, value: 0.6 },
    ],
    prompt: 'A slingshot toy with game-feel juice on a dark background: the pouch is pulled back and a dotted trajectory preview bends under gravity {grav}, launch power {power}, floating bullseye targets pop into sparks with screen shake at {shake} and a slow-motion dip of {slowmo}, and the elastic band wobbles back after release.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const AX = 120, AY = 228, GROUND = 326, MAXP = 105, R = 9, NT = 4;
      const TC = [C.coral, C.amber, C.cyan, C.violet];
      const sp = pool(1200);
      const tg = Array.from({ length: NT }, (_, k) => ({ x: 340 + k * 75, y: 90 + (k % 2) * 120, r: 22, alive: 1, born: -1, dead: 0, ph: k * 1.7, glow: 0 }));
      const place = (o, now) => { o.x = 300 + Math.random() * 300; o.y = 60 + Math.random() * 220; o.r = 16 + Math.random() * 12; o.alive = 1; o.born = now; };
      let qx = AX, qy = AY, qvx = 0, qvy = 0, aiming = false, idle = 0, clock = 0, rt = 0;
      let on = false, sx = 0, sy = 0, svx = 0, svy = 0, sage = 0, sq = 0;
      let trauma = 0, ts = 1, zx = W / 2, zy = H / 2, zoom = 0, hits = 0, pop = 0;
      /** @type {{t:number, px:number, py:number}} */ let auto = null;
      const PRE = 48, prx = new Float32Array(PRE), pry = new Float32Array(PRE);
      /** Fills the preview arc for a launch from (x, y); returns the closest pass to the given target, or -1 per hit flags in glow. */
      const trace = (x, y, vx, vy, mark) => {
        const G = L.p.grav, h = 1 / 30; let best = 1e9;
        if (mark) for (const o of tg) o.glow = 0;
        for (let i = 0; i < PRE; i++) {
          prx[i] = x; pry[i] = y;
          vy += G * h; x += vx * h; y += vy * h;
          if (y > GROUND) { y = GROUND; vy = 0; vx = 0; }
          for (const o of tg) { if (!o.alive) continue; const dd = Math.hypot(o.x - x, o.y + Math.sin(clock * 2 + o.ph) * 8 - y); if (mark && dd < o.r + R) o.glow = 1; if (dd < best) best = dd; }
        }
        return best;
      };
      const fire = () => {
        const dx = AX - qx, dy = AY - qy;
        if (Math.hypot(dx, dy) < 12) return;
        on = true; sx = qx; sy = qy; svx = dx * L.p.power; svy = dy * L.p.power; sage = 0;
        qvx = dx * 14; qvy = dy * 14; idle = 0;
        burst(sp, qx, qy, 10, 180, [C.cream], 0.35, 3);
      };
      const setPull = (x, y) => { let dx = x - AX, dy = y - AY; const l = Math.hypot(dx, dy); if (l > MAXP) { dx *= MAXP / l; dy *= MAXP / l; } qx = AX + dx; qy = AY + dy; qvx = qvy = 0; };
      stage.onpointerdown = e => { const [x, y] = pos(stage, e); aiming = true; auto = null; idle = 0; setPull(x, y); stage.setPointerCapture(e.pointerId); };
      stage.onpointermove = e => { if (!aiming) return; const [x, y] = pos(stage, e); setPull(x, y); };
      stage.onpointerup = stage.onpointercancel = () => { if (aiming) { aiming = false; fire(); } };
      return (t, dt) => {
        const rd = Math.min(dt, 0.05), p = L.p;
        ts += (1 - ts) * (1 - Math.exp(-2.2 * rd));
        const d = rd * ts;
        clock += d; rt += rd;
        trauma = Math.max(0, trauma - rd * 1.3); pop = Math.max(0, pop - rd * 3);
        zoom += ((1 - ts) * 0.12 - zoom) * (1 - Math.exp(-8 * rd));
        // pouch springs back with overshoot when not held
        if (!aiming && !auto) { qvx += (-(qx - AX) * 520 - qvx * 9) * d; qvy += (-(qy - AY) * 520 - qvy * 9) * d; qx += qvx * d; qy += qvy * d; }
        // auto aim when idle
        if (!aiming && !on) idle += rd;
        if (!aiming && !auto && !on && idle > 1.6) {
          let best = 1e9, bx = AX - 60, by = AY + 30;
          const live = tg.filter(o => o.alive);
          if (live.length) {
            for (let k = 0; k < 40; k++) {
              const a = Math.PI * (0.02 + Math.random() * 0.45), l = MAXP * (0.45 + Math.random() * 0.55);
              const px = AX - Math.cos(a) * l, py = AY + Math.sin(a) * l, c = trace(px, py, (AX - px) * p.power, (AY - py) * p.power, false);
              if (c < best) { best = c; bx = px; by = py; }
            }
            auto = { t: 0, px: bx, py: by };
          }
        }
        if (auto) {
          auto.t += rd; const k = EX.ease.inOut(EX.clamp01(auto.t / 0.7));
          qx = AX + (auto.px - AX) * k; qy = AY + (auto.py - AY) * k;
          if (auto.t > 1.0) { auto = null; fire(); }
        }
        // stone
        if (on) {
          sage += d;
          for (let s = 0; s < 3; s++) {
            const h = d / 3;
            svy += p.grav * h; sx += svx * h; sy += svy * h;
            if (sy > GROUND - R) {
              sy = GROUND - R;
              if (Math.abs(svy) > 90) { sq = 1; burst(sp, sx, GROUND, 6, 90 + Math.abs(svy) * 0.15, [C.cream], 0.45, 3); trauma = Math.min(1, trauma + 0.12 * p.shake); }
              svy = -svy * 0.5; svx *= 0.8;
            }
            for (const o of tg) {
              if (!o.alive || clock < o.born + 0.35) continue;
              const oy = o.y + Math.sin(clock * 2 + o.ph) * 8;
              if (Math.hypot(o.x - sx, oy - sy) < o.r + R) {
                o.alive = 0; o.dead = clock; hits++; pop = 1;
                const col = TC[tg.indexOf(o)];
                burst(sp, o.x, oy, 46, 380, [col, col, C.cream], 0.9, 5);
                trauma = Math.min(1, trauma + 0.5 * p.shake);
                ts = Math.min(ts, 1 - 0.88 * p.slowmo); zx = o.x; zy = oy;
                svx *= 0.85; svy *= 0.85;
              }
            }
          }
          if (sage > 3.2 || sx > W + 40 || sx < -40) on = false;
        }
        sq = Math.max(0, sq - rd / 0.15);
        for (const o of tg) if (!o.alive && clock - o.dead > 1.1) place(o, clock);
        stepPool(sp, d, 500, 1.8);
        // draw
        const [ox, oy, rot] = shakeAt(trauma, rt);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const z = 1 + zoom;
        g.translate(zx + ox, zy + oy); g.rotate(rot); g.scale(z, z); g.translate(-zx, -zy);
        g.fillStyle = C.navy; g.fillRect(-40, GROUND, W + 80, H - GROUND + 40);
        g.strokeStyle = C.cream; g.globalAlpha = 0.25; g.lineWidth = 2; g.beginPath(); g.moveTo(-40, GROUND); g.lineTo(W + 40, GROUND); g.stroke(); g.globalAlpha = 1;
        // preview
        const pulling = aiming || !!auto, pdx = AX - qx, pdy = AY - qy;
        if (pulling && Math.hypot(pdx, pdy) > 8) {
          trace(qx, qy, pdx * p.power, pdy * p.power, true);
          for (let i = 1; i < PRE; i += 2) { g.globalAlpha = 0.85 * (1 - i / PRE); g.fillStyle = C.cream; g.beginPath(); g.arc(prx[i], pry[i], 4.4 - 2.6 * i / PRE, 0, TAU); g.fill(); }
          g.globalAlpha = 1;
        } else for (const o of tg) o.glow = 0;
        // targets
        tg.forEach((o, k) => {
          if (!o.alive) return;
          const sc = EX.ease.back(EX.clamp01((clock - o.born) / 0.45)), oy2 = o.y + Math.sin(clock * 2 + o.ph) * 8, r = o.r * sc;
          if (r <= 0.5) return;
          if (o.glow) { g.strokeStyle = C.cream; g.lineWidth = 2; g.globalAlpha = 0.6 + 0.4 * Math.sin(rt * 14); g.beginPath(); g.arc(o.x, oy2, r + 7, 0, TAU); g.stroke(); g.globalAlpha = 1; }
          g.fillStyle = TC[k]; g.beginPath(); g.arc(o.x, oy2, r, 0, TAU); g.fill();
          g.fillStyle = C.bg; g.beginPath(); g.arc(o.x, oy2, r * 0.62, 0, TAU); g.fill();
          g.fillStyle = TC[k]; g.beginPath(); g.arc(o.x, oy2, r * 0.3, 0, TAU); g.fill();
        });
        drawPool(g, sp);
        // slingshot: back band, fork, stone or pouch, front band
        const lx = AX - 16, ly = AY - 8, rx = AX + 16, ry = AY - 8;
        g.lineCap = 'round';
        g.strokeStyle = C.coral; g.lineWidth = 4; g.beginPath(); g.moveTo(rx, ry); g.lineTo(qx, qy); g.stroke();
        g.strokeStyle = C.amber; g.lineWidth = 9;
        g.beginPath(); g.moveTo(AX, GROUND); g.lineTo(AX, AY + 30); g.lineTo(lx, ly); g.moveTo(AX, AY + 30); g.lineTo(rx, ry); g.stroke();
        if (!on || pulling) { g.fillStyle = C.cream; g.beginPath(); g.arc(qx, qy, R, 0, TAU); g.fill(); }
        g.strokeStyle = C.coral; g.lineWidth = 4; g.beginPath(); g.moveTo(lx, ly); g.lineTo(qx, qy); g.stroke();
        if (on) {
          const sp2 = Math.hypot(svx, svy), st = Math.min(0.5, sp2 / 2400);
          g.save(); g.translate(sx, sy);
          if (sq > 0) g.scale(1 + 0.5 * sq, 1 - 0.4 * sq); else { g.rotate(Math.atan2(svy, svx)); g.scale(1 + st, 1 - st * 0.5); }
          g.fillStyle = C.cream; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.restore();
        }
        g.setTransform(1, 0, 0, 1, 0, 0);
        if (ts < 0.95) { g.fillStyle = C.cyan; g.globalAlpha = (1 - ts) * 0.12; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
        g.save(); g.translate(W - 20, 24); g.scale(1 + 0.6 * pop, 1 + 0.6 * pop);
        g.font = '700 20px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = pop > 0.4 ? C.amber : C.cream; g.fillText('hits ' + hits, 0, 0); g.restore();
        hint(g, 'drag back from anywhere and let go to fire');
      };
    },
  });

  // ---------- 3. coin pickup ----------
  EX.add({
    cat: 'play', id: 'juice-coins', title: 'Coin pickup that flies to the counter', aka: 'collectible feedback, item magnet, HUD fly-to, reward burst, plus one popup', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'A little cyan blob roams the field and every spinning coin near it is pulled in by a magnet, bursts into sparkles and then flies along an eased arc into the counter, which pops when it lands. The arc time, the magnet reach and the sparkle count are sliders, so you can feel a reward go from dull to delicious. Move the pointer to steer the blob, and click to spray a fresh fountain of coins.',
    use: 'reward feedback in games and apps, gamified UI, loyalty and points screens',
    params: [
      { key: 'magnet', label: 'Magnet reach', min: 0, max: 180, step: 5, value: 80, unit: ' px' },
      { key: 'fly', label: 'Fly to counter', min: 0.2, max: 1.6, step: 0.05, value: 0.7, unit: ' s' },
      { key: 'sparkle', label: 'Sparkles per coin', min: 0, max: 40, step: 1, value: 14 },
      { key: 'count', label: 'Coins on the field', min: 4, max: 40, step: 1, value: 16 },
    ],
    prompt: 'A coin pickup with game-feel juice on a dark background: a small cyan blob squashes as it moves, spinning gold coins within a {magnet} magnet reach slide into it, each one bursts into {sparkle} sparkles, shows a plus one popup and flies along an eased arc into a counter in the corner in {fly}, the counter pops with an overshoot, {count} coins on the field.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'pan-y';
      const N = 64, HX = W - 86, HY = 30;
      const cx = new Float32Array(N), cy = new Float32Array(N), cvx = new Float32Array(N), cvy = new Float32Array(N), cph = new Float32Array(N), cb = new Float32Array(N), cs = new Uint8Array(N);
      const F = 48, fx = new Float32Array(F), fy = new Float32Array(F), ft = new Float32Array(F), fon = new Uint8Array(F);
      const T = 12, tx = new Float32Array(T), ty = new Float32Array(T), tt = new Float32Array(T); let tI = 0;
      const sp = pool(1400);
      let clock = 0, px = W / 2, py = H / 2, pvx = 0, pvy = 0, userX = 0, userY = 0, userT = -9, total = 0, pop = 0, gulp = 0, fI = 0, spawnT = 0;
      const addCoin = (x, y, vx, vy) => { for (let i = 0; i < N; i++) if (!cs[i]) { cs[i] = 1; cx[i] = x; cy[i] = y; cvx[i] = vx; cvy[i] = vy; cph[i] = Math.random() * TAU; cb[i] = clock; return; } };
      const alive = () => { let n = 0; for (let i = 0; i < N; i++) n += cs[i]; return n; };
      for (let k = 0; k < 16; k++) addCoin(40 + Math.random() * (W - 80), 70 + Math.random() * (H - 120), 0, 0);
      stage.onpointermove = e => { const q = pos(stage, e); userX = q[0]; userY = q[1]; userT = clock; };
      stage.onpointerdown = e => {
        const q = pos(stage, e); userX = q[0]; userY = q[1]; userT = clock;
        for (let k = 0; k < 9; k++) { const a = Math.random() * TAU, v = 120 + Math.random() * 260; addCoin(q[0], q[1], Math.cos(a) * v, Math.sin(a) * v); }
        burst(sp, q[0], q[1], 16, 220, [C.amber, C.cream], 0.5, 4);
      };
      const coinShape = (x, y, r, spin, a) => {
        const sx = Math.max(0.12, Math.abs(Math.cos(spin)));
        g.globalAlpha = a;
        g.fillStyle = '#b87400'; g.beginPath(); g.ellipse(x, y + 1.5, r * sx, r, 0, 0, TAU); g.fill();
        g.fillStyle = C.amber; g.beginPath(); g.ellipse(x, y, r * sx, r, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(x - r * sx * 0.25, y - r * 0.55, Math.max(1, r * sx * 0.3), r * 1.1);
        g.globalAlpha = 1;
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), p = L.p;
        clock += d;
        pop = Math.max(0, pop - d * 3.5); gulp = Math.max(0, gulp - d * 6);
        // player: pointer when it moved lately, otherwise a wandering loop
        const user = clock - userT < 2.5;
        const gx = user ? userX : W / 2 + Math.sin(clock * 0.55) * 250 + Math.sin(clock * 1.3) * 30, gy = user ? userY : H / 2 + 20 + Math.sin(clock * 0.9 + 1) * 110;
        const ax = (gx - px) * 60 - pvx * 11, ay = (gy - py) * 60 - pvy * 11;
        pvx += ax * d; pvy += ay * d; px += pvx * d; py += pvy * d;
        // keep the field topped up
        spawnT -= d;
        if (alive() < p.count && spawnT <= 0) { addCoin(40 + Math.random() * (W - 80), 70 + Math.random() * (H - 120), 0, 0); spawnT = 0.18; }
        const reach = p.magnet + 18;
        for (let i = 0; i < N; i++) {
          if (!cs[i]) continue;
          const dx = px - cx[i], dy = py - cy[i], dd = Math.hypot(dx, dy) || 1;
          if (clock - cb[i] > 0.3 && dd < reach) { const f = 2400 * (1 - dd / reach) + 300; cvx[i] += dx / dd * f * d; cvy[i] += dy / dd * f * d; }
          const fr = Math.exp(-3.5 * d); cvx[i] *= fr; cvy[i] *= fr;
          cx[i] += cvx[i] * d; cy[i] += cvy[i] * d;
          if (cx[i] < 14) { cx[i] = 14; cvx[i] = Math.abs(cvx[i]) * 0.6; } if (cx[i] > W - 14) { cx[i] = W - 14; cvx[i] = -Math.abs(cvx[i]) * 0.6; }
          if (cy[i] < 60) { cy[i] = 60; cvy[i] = Math.abs(cvy[i]) * 0.6; } if (cy[i] > H - 36) { cy[i] = H - 36; cvy[i] = -Math.abs(cvy[i]) * 0.6; }
          if (dd < 20 && clock - cb[i] > 0.3) {
            cs[i] = 0; gulp = 1;
            burst(sp, cx[i], cy[i], p.sparkle, 240, [C.amber, C.cream, C.amber], 0.6, 4);
            fx[fI] = cx[i]; fy[fI] = cy[i]; ft[fI] = 0; fon[fI] = 1; fI = (fI + 1) % F;
            tx[tI] = cx[i]; ty[tI] = cy[i]; tt[tI] = 0; tI = (tI + 1) % T;
          }
        }
        stepPool(sp, d, 60, 3);
        for (let k = 0; k < T; k++) tt[k] += d;
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.strokeStyle = C.navy; g.lineWidth = 1;
        g.beginPath(); for (let x = 40; x < W; x += 40) { g.moveTo(x, 50); g.lineTo(x, H - 26); } for (let y = 50; y < H - 20; y += 40) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
        if (p.magnet > 0) { g.strokeStyle = C.cyan; g.globalAlpha = 0.18 + 0.08 * Math.sin(clock * 6); g.setLineDash([4, 6]); g.beginPath(); g.arc(px, py, reach, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
        for (let i = 0; i < N; i++) {
          if (!cs[i]) continue;
          const k = EX.ease.back(EX.clamp01((clock - cb[i]) / 0.35));
          coinShape(cx[i], cy[i] + Math.sin(clock * 3 + cph[i]) * 2, 9 * k, clock * 4 + cph[i], Math.min(1, k * 2));
        }
        // player with squash and stretch along its velocity
        const v = Math.hypot(pvx, pvy), st = Math.min(0.45, v / 1400);
        g.save(); g.translate(px, py); g.rotate(Math.atan2(pvy, pvx)); g.scale(1 + st - 0.15 * gulp, 1 - st * 0.6 + 0.25 * gulp);
        g.fillStyle = C.cyan; g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fill();
        g.restore();
        g.fillStyle = C.bg; const ex = pvx / (v + 60) * 5, ey = pvy / (v + 60) * 5;
        g.beginPath(); g.arc(px - 5 + ex, py - 3 + ey, 2.6, 0, TAU); g.arc(px + 5 + ex, py - 3 + ey, 2.6, 0, TAU); g.fill();
        drawPool(g, sp);
        // plus one popups
        g.font = '700 16px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (let k = 0; k < T; k++) { const a = tt[k]; if (a > 0.8) continue; g.globalAlpha = 1 - a / 0.8; g.fillStyle = C.cream; g.fillText('+1', tx[k], ty[k] - 24 - EX.ease.out(a / 0.8) * 30); }
        g.globalAlpha = 1;
        // coins flying to the counter on an eased arc
        for (let k = 0; k < F; k++) {
          if (!fon[k]) continue;
          ft[k] += d / p.fly;
          if (ft[k] >= 1) { fon[k] = 0; total++; pop = 1; burst(sp, HX, HY, 6, 140, [C.amber, C.cream], 0.35, 3); continue; }
          const e = EX.ease.inOut(ft[k]), mx = fx[k] + (HX - fx[k]) * 0.15, my = Math.max(6, Math.min(fy[k], HY) - 90);
          const x = (1 - e) * (1 - e) * fx[k] + 2 * (1 - e) * e * mx + e * e * HX, y = (1 - e) * (1 - e) * fy[k] + 2 * (1 - e) * e * my + e * e * HY;
          if (Math.random() < 0.6) emit(sp, x, y, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, 0.35, 3, C.amber);
          coinShape(x, y, 9 * (1 + 0.5 * Math.sin(e * Math.PI)), clock * 10 + k, 1);
        }
        // counter
        const sc = 1 + 0.5 * pop * Math.cos(pop * 9);
        g.save(); g.translate(HX, HY); g.scale(sc, sc); coinShape(0, 0, 12, clock * 3, 1); g.restore();
        g.save(); g.translate(HX + 22, HY); g.scale(1 + 0.4 * pop, 1 + 0.4 * pop);
        g.font = '700 22px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = pop > 0.5 ? C.amber : C.cream; g.fillText(String(total), 0, 0); g.restore();
        hint(g, user ? 'click to spray more coins' : 'move the pointer to steer, click for coins');
      };
    },
  });

  // ---------- 4. dash ----------
  EX.add({
    cat: 'play', id: 'juice-dash', title: 'Dash with afterimages and knockback', aka: 'blink dash, dodge roll, ghost trail, anticipation, knockback, spring back', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'A coral cube crouches, then dashes with an expo ease, leaving a row of fading afterimages and speed streaks, and lands with a squash and a ring of dust. Any post it passes through is knocked away with sparks and springs back home. Click or tap anywhere to dash there; when you stop, it dashes on its own.',
    use: 'character movement feel, dash and dodge abilities, teaching anticipation and follow-through',
    params: [
      { key: 'ghosts', label: 'Afterimages', min: 0, max: 14, step: 1, value: 7 },
      { key: 'dtime', label: 'Dash time', min: 0.06, max: 0.5, step: 0.02, value: 0.16, unit: ' s' },
      { key: 'antic', label: 'Anticipation', min: 0, max: 0.25, step: 0.01, value: 0.08, unit: ' s' },
      { key: 'squash', label: 'Squash and stretch', min: 0, max: 1, step: 0.05, value: 0.7 },
    ],
    prompt: 'A game-feel dash on a dark background: a coral cube crouches for {antic} of anticipation, then dashes in {dtime} with an expo ease, leaving {ghosts} fading violet afterimages and speed streaks, squash and stretch at {squash}, lands with a dust ring, and knocks cream posts aside so they spring back home.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'pan-y';
      const NP = 7, hx = new Float32Array(NP), hy = new Float32Array(NP), ox = new Float32Array(NP), oy = new Float32Array(NP), ovx = new Float32Array(NP), ovy = new Float32Array(NP), hitT = new Float32Array(NP);
      for (let i = 0; i < NP; i++) { hx[i] = 90 + i * 77; hy[i] = 130 + (i % 2) * 100; hitT[i] = -9; }
      const GN = 16, gxs = new Float32Array(GN), gys = new Float32Array(GN), gas = new Float32Array(GN), gts = new Float32Array(GN); let gI = 0;
      for (let k = 0; k < GN; k++) gts[k] = -9;
      const sp = pool(900);
      let clock = 0, px = 80, py = 180, sx = 0, sy = 0, ex = 0, ey = 0, ang = 0, phase = 0, pt = 0, landT = 9, gDone = 0, idle = 0, mx = W / 2, my = H / 2, trauma = 0, dashes = 0;
      const go = (x, y) => {
        sx = px; sy = py; ex = Math.max(24, Math.min(W - 24, x)); ey = Math.max(56, Math.min(H - 40, y));
        if (Math.hypot(ex - sx, ey - sy) < 8) return;
        ang = Math.atan2(ey - sy, ex - sx); phase = 1; pt = 0; gDone = 0; idle = 0;
      };
      stage.onpointermove = e => { const q = pos(stage, e); mx = q[0]; my = q[1]; };
      stage.onpointerdown = e => { const q = pos(stage, e); mx = q[0]; my = q[1]; go(q[0], q[1]); idle = -1.5; };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), p = L.p;
        clock += d; landT += d; trauma = Math.max(0, trauma - d * 1.6);
        if (phase === 0) { idle += d; if (idle > 1.0) { const i = Math.floor(Math.random() * NP); go(hx[i] + (Math.random() - 0.5) * 120, hy[i] + (Math.random() - 0.5) * 80); } }
        else if (phase === 1) { pt += d; if (pt >= p.antic) { phase = 2; pt = 0; burst(sp, px, py, 8, 120, [C.cream], 0.35, 3); } }
        else {
          pt += d;
          const k = Math.min(1, pt / p.dtime), e = EX.ease.expo(k);
          const nx = sx + (ex - sx) * e, ny = sy + (ey - sy) * e;
          // speed streaks behind the cube
          for (let s = 0; s < 3; s++) emit(sp, nx + (Math.random() - 0.5) * 24, ny + (Math.random() - 0.5) * 24, -Math.cos(ang) * 240, -Math.sin(ang) * 240, 0.22, 2.5, C.cream);
          // afterimages at even steps along the dash
          while (gDone < p.ghosts && k >= (gDone + 1) / (p.ghosts + 1)) { gxs[gI] = sx + (ex - sx) * EX.ease.expo((gDone + 1) / (p.ghosts + 1)); gys[gI] = sy + (ey - sy) * EX.ease.expo((gDone + 1) / (p.ghosts + 1)); gas[gI] = ang; gts[gI] = clock; gI = (gI + 1) % GN; gDone++; }
          // knock posts that the cube passes through
          for (let i = 0; i < NP; i++) {
            if (clock - hitT[i] < 0.3) continue;
            if (Math.hypot(hx[i] + ox[i] - nx, hy[i] + oy[i] - ny) < 28) {
              hitT[i] = clock; const side = Math.random() < 0.5 ? -1 : 1;
              ovx[i] += Math.cos(ang) * 520 - Math.sin(ang) * 260 * side; ovy[i] += Math.sin(ang) * 520 + Math.cos(ang) * 260 * side;
              burst(sp, hx[i] + ox[i], hy[i] + oy[i], 18, 280, [C.amber, C.cream, C.coral], 0.5, 4);
              trauma = Math.min(1, trauma + 0.3);
            }
          }
          px = nx; py = ny;
          if (k >= 1) { phase = 0; landT = 0; idle = Math.min(idle, 0); dashes++; trauma = Math.min(1, trauma + 0.15); for (let a = 0; a < 18; a++) { const th = a / 18 * TAU; emit(sp, px + Math.cos(th) * 14, py + Math.sin(th) * 14, Math.cos(th) * 150, Math.sin(th) * 150, 0.4, 4, C.cream); } }
        }
        // posts spring home
        for (let i = 0; i < NP; i++) { ovx[i] += (-ox[i] * 90 - ovx[i] * 6) * d; ovy[i] += (-oy[i] * 90 - ovy[i] * 6) * d; ox[i] += ovx[i] * d; oy[i] += ovy[i] * d; }
        stepPool(sp, d, 0, 5);
        // draw
        const [sxk, syk, rot] = shakeAt(trauma * 0.8, t);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.translate(W / 2 + sxk, H / 2 + syk); g.rotate(rot); g.translate(-W / 2, -H / 2);
        g.fillStyle = C.cream; g.globalAlpha = 0.1;
        for (let x = 20; x < W; x += 40) for (let y = 60; y < H - 30; y += 40) g.fillRect(x - 1.5, y - 1.5, 3, 3);
        g.globalAlpha = 1;
        // target marker
        if (phase > 0) { g.strokeStyle = C.coral; g.globalAlpha = 0.5; g.lineWidth = 2; g.beginPath(); g.arc(ex, ey, 10 + 4 * Math.sin(clock * 20), 0, TAU); g.stroke(); g.globalAlpha = 1; }
        // posts
        for (let i = 0; i < NP; i++) {
          const x = hx[i] + ox[i], y = hy[i] + oy[i], hot = Math.max(0, 1 - (clock - hitT[i]) / 0.25);
          g.strokeStyle = C.navy; g.lineWidth = 2; g.beginPath(); g.moveTo(hx[i], hy[i]); g.lineTo(x, y); g.stroke();
          g.fillStyle = hot > 0 ? '#ffffff' : C.cream; g.beginPath(); g.arc(x, y, 10 + 4 * hot, 0, TAU); g.fill();
          g.fillStyle = C.amber; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill();
        }
        drawPool(g, sp);
        // afterimages
        const box = (x, y, a, scA, scB, col, alpha) => {
          g.save(); g.translate(x, y); g.rotate(a); g.scale(scA, scB); g.rotate(-a);
          g.globalAlpha = alpha; g.fillStyle = col; g.fillRect(-17, -17, 34, 34); g.restore(); g.globalAlpha = 1;
        };
        for (let k = 0; k < GN; k++) { const a = clock - gts[k]; if (a > 0.6) continue; box(gxs[k], gys[k], gas[k], 1 + 0.4 * p.squash, 1 - 0.25 * p.squash, C.violet, 0.6 * (1 - a / 0.6)); }
        // the cube: crouch before, stretch during, squash on landing
        const s = p.squash; let a1 = 1, b1 = 1;
        if (phase === 1) { const k = p.antic > 0 ? EX.clamp01(pt / p.antic) : 1; a1 = 1 - 0.35 * s * k; b1 = 1 + 0.25 * s * k; }
        else if (phase === 2) { a1 = 1 + 0.6 * s; b1 = 1 - 0.3 * s; }
        else { const w = Math.exp(-9 * landT) * Math.cos(22 * landT); a1 = 1 + 0.4 * s * w; b1 = 1 - 0.35 * s * w; }
        box(px, py, ang, a1, b1, C.coral, 1);
        // eyes follow the pointer
        const lx = mx - px, ly = my - py, ll = Math.hypot(lx, ly) || 1;
        g.fillStyle = C.bg; g.beginPath(); g.arc(px - 6 + lx / ll * 3, py - 3 + ly / ll * 3, 3, 0, TAU); g.arc(px + 6 + lx / ll * 3, py - 3 + ly / ll * 3, 3, 0, TAU); g.fill();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.font = '700 20px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = C.cream; g.fillText(dashes + ' dashes', W - 20, 24);
        hint(g, 'click or tap anywhere to dash there');
      };
    },
  });
})();
