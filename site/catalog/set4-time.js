/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Time manipulation toys: rewind a physics scene with a timeline scrubber, and a slow-motion bubble (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. */
  const pos = (stage, e) => {
    const r = stage.getBoundingClientRect();
    return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
  };

  // ---------- 1. Rewind the bouncing balls ----------
  EX.add({
    cat: 'play', id: 'time-rewind', title: 'Rewind the bouncing balls', aka: 'time scrubber, replay buffer, ring buffer, undo physics, kill cam, timeline scrub',
    tool: 'Canvas 2D + ring buffer of saved states', runs: 'CPU',
    notice: 'Balls bounce and collide while every step of their state is saved in a ring buffer. Drag the timeline at the bottom to scrub through the past; let go and the simulation continues from that moment, so a new future replaces the old one. Click inside the box to blast the balls apart.',
    use: 'replay systems, time-rewind game mechanics, kill cams, debugging tools for simulations',
    params: [
      { key: 'n', label: 'Balls', min: 10, max: 80, step: 1, value: 40 },
      { key: 'grav', label: 'Gravity', min: 0, max: 1200, step: 10, value: 600 },
      { key: 'mem', label: 'Memory', min: 2, max: 10, step: 0.5, value: 6, unit: ' s' },
      { key: 'bounce', label: 'Bounce', min: 0.5, max: 1, step: 0.01, value: 0.9 },
    ],
    prompt: 'A rewindable physics toy: {n} colored balls bounce and collide in a box with gravity {grav} and restitution {bounce}, every simulation step stored in a ring buffer holding {mem} of history, a timeline scrubber at the bottom that drags the scene back and forth through time with fading ghost trails, releasing it starts a new branch of the future, dark background, flat coral, amber, cyan and violet balls.',
    controls: [{ label: 'Rewind 2 s', fn: L => L.state && L.state.rewind() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const MAXN = 80, MAXF = 600, STRIDE = MAXN * 4, HZ = 60, STEP = 1 / HZ;
      const X0 = 20, X1 = 620, Y0 = 20, Y1 = 306, TY = 326;
      const S = new Float32Array(STRIDE), RAD = new Float32Array(MAXN), COL = [];
      const buf = new Float32Array(MAXF * STRIDE);
      const rnd = EX.rng(11);
      let n = 0, head = 0, count = 0, cursor = 0, mode = 'live', acc = 0, idle = 0, autoLeft = 0, autoAcc = 0, flash = 0, grabbed = false;
      const blasts = [];
      const pal = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream];
      const reset = () => {
        n = Math.round(L.p.n); head = 0; count = 0; cursor = 0; mode = 'live';
        for (let i = 0; i < MAXN; i++) {
          RAD[i] = 7 + rnd() * 8; COL[i] = pal[i % pal.length];
          S[i * 4] = X0 + 30 + rnd() * (X1 - X0 - 60); S[i * 4 + 1] = Y0 + 20 + rnd() * 160;
          S[i * 4 + 2] = (rnd() - 0.5) * 500; S[i * 4 + 3] = (rnd() - 0.5) * 300;
        }
        push();
      };
      /** Index of stored frame k (0 is the oldest kept). */
      const slot = k => (head - count + k + MAXF * 2) % MAXF;
      const cap = () => Math.round(L.p.mem * HZ);
      function push() {
        buf.set(S, head * STRIDE); head = (head + 1) % MAXF; count = Math.min(count + 1, cap()); cursor = count - 1;
      }
      const load = k => { const o = slot(k) * STRIDE; for (let j = 0; j < STRIDE; j++) S[j] = buf[o + j]; };
      /** Cuts the stored future after the cursor so the next step starts a new branch. */
      const branch = () => { load(cursor); head = (slot(cursor) + 1) % MAXF; count = cursor + 1; mode = 'live'; flash = 1; };
      const step = () => {
        const gr = L.p.grav, e = L.p.bounce;
        for (let i = 0; i < n; i++) {
          const o = i * 4, r = RAD[i];
          S[o + 3] += gr * STEP; S[o] += S[o + 2] * STEP; S[o + 1] += S[o + 3] * STEP;
          if (S[o] < X0 + r) { S[o] = X0 + r; S[o + 2] = Math.abs(S[o + 2]) * e; }
          if (S[o] > X1 - r) { S[o] = X1 - r; S[o + 2] = -Math.abs(S[o + 2]) * e; }
          if (S[o + 1] < Y0 + r) { S[o + 1] = Y0 + r; S[o + 3] = Math.abs(S[o + 3]) * e; }
          if (S[o + 1] > Y1 - r) { S[o + 1] = Y1 - r; S[o + 3] = -Math.abs(S[o + 3]) * e; S[o + 2] *= 0.995; }
        }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const a = i * 4, b = j * 4, dx = S[b] - S[a], dy = S[b + 1] - S[a + 1], rr = RAD[i] + RAD[j], d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr || d2 < 1e-6) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ma = RAD[i] * RAD[i], mb = RAD[j] * RAD[j], over = rr - d;
          S[a] -= nx * over * mb / (ma + mb); S[a + 1] -= ny * over * mb / (ma + mb);
          S[b] += nx * over * ma / (ma + mb); S[b + 1] += ny * over * ma / (ma + mb);
          const vn = (S[b + 2] - S[a + 2]) * nx + (S[b + 3] - S[a + 3]) * ny;
          if (vn > 0) continue;
          const jimp = -(1 + e) * vn / (1 / ma + 1 / mb);
          S[a + 2] -= jimp * nx / ma; S[a + 3] -= jimp * ny / ma; S[b + 2] += jimp * nx / mb; S[b + 3] += jimp * ny / mb;
        }
      };
      const blast = (px, py) => {
        for (let i = 0; i < n; i++) {
          const o = i * 4, dx = S[o] - px, dy = S[o + 1] - py, d = Math.hypot(dx, dy) || 1;
          if (d < 200) { const k = 1100 * (1 - d / 200); S[o + 2] += dx / d * k; S[o + 3] += dy / d * k; }
        }
        blasts.push([px, py, 0]); if (blasts.length > 6) blasts.shift();
      };
      const cursorFromX = x => { cursor = Math.max(0, Math.min(count - 1, Math.round((x - X0) / (X1 - X0) * (cap() - 1)))); load(cursor); };
      reset();
      L.state = {
        rewind() { if (count > 2) { if (mode === 'scrub') branch(); mode = 'auto'; autoLeft = 2 * HZ; autoAcc = 0; idle = 0; } },
      };
      stage.style.touchAction = 'none';
      stage.addEventListener('pointerdown', e => {
        const [x, y] = pos(stage, e); idle = 0;
        if (y > Y1) { if (mode === 'live') cursor = count - 1; mode = 'scrub'; grabbed = true; stage.setPointerCapture(e.pointerId); cursorFromX(x); }
        else { if (mode !== 'live') branch(); blast(x, y); }
      });
      stage.addEventListener('pointermove', e => { if (grabbed) { idle = 0; cursorFromX(pos(stage, e)[0]); } });
      const up = () => { if (grabbed) { grabbed = false; branch(); } };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (Math.round(L.p.n) !== n) reset();
        if (count > cap()) count = cap();
        if (cursor > count - 1) cursor = count - 1;
        idle += d; flash = Math.max(0, flash - d * 2);
        if (mode === 'live') {
          acc += d; let k = 0;
          while (acc >= STEP && k < 4) { step(); push(); acc -= STEP; k++; }
          if (k === 4) acc = 0;
          if (idle > 6 && count > Math.min(2.5 * HZ, cap() - 1)) L.state.rewind();
        } else if (mode === 'auto') {
          // reverse play at 3x real time, whatever the display refresh rate
          autoAcc += d * 3 * HZ;
          const back = Math.min(Math.floor(autoAcc), autoLeft, cursor);
          autoAcc -= back; cursor -= back; autoLeft -= back; load(cursor);
          if (autoLeft <= 0 || cursor <= 0) { branch(); blast(X0 + 60 + rnd() * (X1 - X0 - 120), Y1 - 30); idle = 0; }
        }
        const past = mode !== 'live';
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.strokeStyle = past ? C.violet : 'rgba(244,239,230,0.25)'; g.lineWidth = 2; g.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
        // ghost trails from the stored frames before the shown one
        const tl = 14;
        g.lineCap = 'round';
        for (let i = 0; i < n; i++) {
          g.strokeStyle = COL[i]; g.globalAlpha = past ? 0.45 : 0.22; g.lineWidth = RAD[i] * 0.55; g.beginPath();
          for (let k = 0; k <= tl; k += 2) {
            const f = cursor - k; if (f < 0) break;
            const o = slot(f) * STRIDE + i * 4;
            if (k === 0) g.moveTo(buf[o], buf[o + 1]); else g.lineTo(buf[o], buf[o + 1]);
          }
          g.stroke();
        }
        g.globalAlpha = 1;
        for (let i = 0; i < n; i++) {
          const o = i * 4; g.fillStyle = COL[i]; g.beginPath(); g.arc(S[o], S[o + 1], RAD[i], 0, 7); g.fill();
        }
        for (const b of blasts) {
          b[2] += d; if (b[2] > 0.5) continue;
          g.strokeStyle = C.amber; g.globalAlpha = 1 - b[2] * 2; g.lineWidth = 3; g.beginPath(); g.arc(b[0], b[1], 20 + b[2] * 360, 0, 7); g.stroke();
        }
        g.globalAlpha = 1;
        if (past) {
          g.fillStyle = 'rgba(122,92,255,0.10)'; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
          g.fillStyle = 'rgba(11,11,16,0.25)'; for (let y = Y0; y < Y1; y += 4) g.fillRect(X0, y, X1 - X0, 1);
          g.fillStyle = C.coral; g.font = 'bold 22px system-ui, sans-serif'; g.textAlign = 'left';
          g.fillText(mode === 'auto' ? '<< rewind' : '|| scrubbing', X0 + 14, Y0 + 32);
        }
        if (flash > 0) { g.fillStyle = 'rgba(95,211,141,' + (flash * 0.25).toFixed(3) + ')'; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0); }
        // timeline
        const c = cap(), fx = X0 + (count - 1) / (c - 1) * (X1 - X0), px = X0 + cursor / (c - 1) * (X1 - X0);
        g.fillStyle = C.navy; g.fillRect(X0, TY - 6, X1 - X0, 12);
        g.fillStyle = 'rgba(43,196,230,0.45)'; g.fillRect(X0, TY - 6, fx - X0, 12);
        g.fillStyle = 'rgba(244,239,230,0.35)';
        for (let s = 0; s <= L.p.mem; s++) g.fillRect(X0 + s * HZ / (c - 1) * (X1 - X0) - 0.5, TY + 8, 1, 5);
        g.fillStyle = past ? C.coral : C.cream; g.beginPath(); g.arc(px, TY, grabbed ? 11 : 9, 0, 7); g.fill();
        g.fillStyle = 'rgba(244,239,230,0.6)'; g.font = '16px system-ui, sans-serif'; g.textAlign = 'right';
        g.fillText('-' + ((count - 1 - cursor) / HZ).toFixed(1) + ' s', X1, TY + 29);
        g.textAlign = 'left'; g.fillText('drag the timeline, click the box', X0, TY + 29);
      };
    },
  });

  // ---------- 2. Slow-motion bubble ----------
  EX.add({
    cat: 'play', id: 'time-bubble', title: 'Slow-motion bubble', aka: 'time bubble, local time scale, bullet time field, stasis field, chronosphere',
    tool: 'Canvas 2D + per-particle time scale', runs: 'CPU',
    notice: 'Rain, splashes, bullets and a wall of clocks all move with their own local clock. Inside the bubble that follows your pointer, time runs slower, so streaks shrink into drops and bullets crawl while the world outside keeps full speed. Hold the pointer down to stop time inside the bubble completely.',
    use: 'bullet time effects, stasis fields and time powers in games, explaining time scale in game engines',
    params: [
      { key: 'size', label: 'Bubble size', min: 50, max: 170, step: 1, value: 100, unit: ' px' },
      { key: 'slow', label: 'Time inside', min: 0.01, max: 0.6, step: 0.01, value: 0.08 },
      { key: 'rain', label: 'Rain drops', min: 100, max: 1500, step: 10, value: 700 },
    ],
    prompt: 'A slow-motion bubble effect: a round lens of radius {size} follows the pointer and runs time at {slow} of normal speed inside it, {rain} rain drops shrink from long streaks to hanging droplets as they enter, bullets crawl through it with ripple wakes, a background grid of clocks whose second hands slow down inside the bubble, holding the pointer freezes time, dark background, cyan rain and amber bullets.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const MAXR = 1500, MAXS = 900, GROUND = 344;
      const rnd = EX.rng(5);
      const rx = new Float32Array(MAXR), ry = new Float32Array(MAXR), rv = new Float32Array(MAXR);
      for (let i = 0; i < MAXR; i++) { rx[i] = rnd() * W; ry[i] = rnd() * GROUND; rv[i] = 420 + rnd() * 260; }
      const sx = new Float32Array(MAXS), sy = new Float32Array(MAXS), svx = new Float32Array(MAXS), svy = new Float32Array(MAXS), sl = new Float32Array(MAXS);
      let sHead = 0;
      const CC = 10, CR = 4, clocks = new Float32Array(CC * CR);
      for (let i = 0; i < clocks.length; i++) clocks[i] = rnd() * 6.28;
      const bullets = [0, 1, 2, 3].map(i => ({ x: rnd() * W, y: 60 + i * 70, v: (i % 2 ? -1 : 1) * (700 + rnd() * 300), age: 0 }));
      let bx = W / 2, by = H / 2, tx = W / 2, ty = H / 2, idle = 99, hold = false, freeze = 0, R = 100, s = 0.1;
      /** Local time scale at (x, y): s inside the bubble, 1 outside, with a soft edge. */
      const rate = (x, y) => {
        const dx = x - bx, dy = y - by, d2 = dx * dx + dy * dy;
        if (d2 >= R * R) return 1;
        const k = Math.max(0, (Math.sqrt(d2) - R * 0.7) / (R * 0.3)), e = k * k * (3 - 2 * k);
        return s + (1 - s) * e;
      };
      stage.style.touchAction = 'none';
      stage.addEventListener('pointermove', e => { [tx, ty] = pos(stage, e); idle = 0; });
      stage.addEventListener('pointerdown', e => { [tx, ty] = pos(stage, e); idle = 0; hold = true; stage.setPointerCapture(e.pointerId); });
      const up = () => { hold = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { idle = 3; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        idle += d;
        if (idle > 2.5) { tx = W / 2 + Math.sin(t * 0.45) * 220; ty = 175 + Math.sin(t * 0.83) * 95; }
        const f = 1 - Math.exp(-d * 10); bx += (tx - bx) * f; by += (ty - by) * f;
        freeze += ((hold ? 1 : 0) - freeze) * (1 - Math.exp(-d * 8));
        R = L.p.size; s = L.p.slow * (1 - freeze);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // bubble body under everything
        g.fillStyle = 'rgba(122,92,255,0.10)'; g.beginPath(); g.arc(bx, by, R, 0, 7); g.fill();
        // clocks
        g.lineCap = 'round';
        for (let j = 0; j < CR; j++) for (let i = 0; i < CC; i++) {
          const cx = 32 + i * 64, cy = 48 + j * 80, k = j * CC + i, r = rate(cx, cy);
          clocks[k] += d * r * Math.PI * 2 * 0.6;
          g.strokeStyle = r < 0.9 ? 'rgba(122,92,255,0.8)' : 'rgba(244,239,230,0.16)'; g.lineWidth = 1.5;
          g.beginPath(); g.arc(cx, cy, 15, 0, 7); g.stroke();
          g.strokeStyle = r < 0.9 ? C.amber : 'rgba(255,176,32,0.45)'; g.lineWidth = 2;
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(clocks[k]) * 12, cy - Math.cos(clocks[k]) * 12); g.stroke();
        }
        // rain
        const nr = Math.round(L.p.rain);
        g.strokeStyle = 'rgba(43,196,230,0.55)'; g.lineWidth = 1.5; g.beginPath();
        for (let i = 0; i < nr; i++) {
          const r = rate(rx[i], ry[i]), v = rv[i] * r;
          ry[i] += v * d; rx[i] += 50 * r * d;
          if (ry[i] > GROUND) {
            for (let q = 0; q < 2; q++) {
              const o = sHead; sHead = (sHead + 1) % MAXS;
              sx[o] = rx[i]; sy[o] = GROUND; svx[o] = (rnd() - 0.5) * 160; svy[o] = -60 - rnd() * 140; sl[o] = 0.5;
            }
            ry[i] = -rnd() * 40; rx[i] = rnd() * (W + 60) - 60;
          }
          if (rx[i] > W) rx[i] -= W;
          const len = 2 + v * 0.028;
          g.moveTo(rx[i], ry[i]); g.lineTo(rx[i] - 50 * r * 0.028, ry[i] - len);
        }
        g.stroke();
        // splashes
        g.fillStyle = C.cyan;
        for (let i = 0; i < MAXS; i++) {
          if (sl[i] <= 0) continue;
          const r = rate(sx[i], sy[i]), h = d * r;
          sl[i] -= h; svy[i] += 600 * h; sx[i] += svx[i] * h; sy[i] += svy[i] * h;
          if (sy[i] > GROUND) sl[i] = 0;
          g.fillRect(sx[i] - 1, sy[i] - 1, 2, 2);
        }
        g.fillStyle = 'rgba(244,239,230,0.12)'; g.fillRect(0, GROUND, W, H - GROUND);
        // bullets with wakes
        for (const b of bullets) {
          const r = rate(b.x, b.y), v = b.v * r;
          b.x += v * d; b.age += d * r;
          if (b.x > W + 40) b.x = -40; if (b.x < -40) b.x = W + 40;
          const tail = Math.max(4, Math.abs(v) * 0.06), dir = Math.sign(b.v);
          if (r < 0.9) {
            for (let w = 0; w < 3; w++) {
              const ph = (b.age * 3 + w / 3) % 1;
              g.strokeStyle = 'rgba(244,239,230,' + (0.4 * (1 - ph)).toFixed(3) + ')'; g.lineWidth = 1;
              g.beginPath(); g.arc(b.x - dir * ph * 40, b.y, 4 + ph * 22, 0, 7); g.stroke();
            }
          }
          const gr = g.createLinearGradient(b.x - dir * tail, 0, b.x, 0);
          gr.addColorStop(0, 'rgba(255,176,32,0)'); gr.addColorStop(1, 'rgba(255,176,32,0.9)');
          g.fillStyle = gr; g.fillRect(Math.min(b.x, b.x - dir * tail), b.y - 1.5, tail, 3);
          g.fillStyle = C.amber; g.beginPath(); g.ellipse(b.x, b.y, 7, 3.5, 0, 0, 7); g.fill();
        }
        // bubble rim and readout
        g.strokeStyle = freeze > 0.5 ? C.coral : C.cyan; g.lineWidth = 2; g.globalAlpha = 0.85;
        g.beginPath(); g.arc(bx, by, R, 0, 7); g.stroke();
        g.globalAlpha = 0.35; g.beginPath(); g.arc(bx, by, R * 0.7, 0, 7); g.stroke(); g.globalAlpha = 1;
        g.fillStyle = freeze > 0.5 ? C.coral : C.cream; g.font = 'bold 14px system-ui, sans-serif'; g.textAlign = 'center';
        g.fillText(freeze > 0.5 ? 'time stopped' : 'x' + s.toFixed(2), bx, by + R + 18 > H - 4 ? by - R - 8 : by + R + 18);
        g.fillStyle = 'rgba(244,239,230,0.6)'; g.font = '16px system-ui, sans-serif'; g.textAlign = 'left';
        g.fillText('move the bubble, hold to stop time', 12, H - 7);
      };
    },
  });

})();
