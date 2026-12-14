/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground fur toys: a fluffy creature covered in a few thousand short strands that you comb with the pointer, and a head of long hair that you swing (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4fur-comb-critter', title: 'Comb the fluffy critter', aka: 'fur combing toy, hair strands, fluffy monster, pet the creature, spring back fur, strand simulation', tool: 'Canvas 2D + spring strands', runs: 'CPU',
    notice: 'A round fluffy critter breathes and bobs while a soft breeze ruffles its fur, and its eyes follow your pointer. Each of the few thousand strands is a tiny spring whose tip is pushed by the comb and then slowly pulled back to rest. Drag across the fur to comb it into swirls, hold still to part it, and tap the critter to make it shiver.',
    use: 'character toys, mascot hero sections, tactile loading screens',
    params: [
      { key: 'len', label: 'Fur length', min: 6, max: 34, step: 1, value: 18, unit: ' px' },
      { key: 'stiff', label: 'Stiffness', min: 0.4, max: 6, step: 0.1, value: 1.1 },
      { key: 'count', label: 'Strands', min: 600, max: 3000, step: 100, value: 2200 },
    ],
    prompt: 'A round fluffy cartoon critter covered in {count} short fur strands {len} long, a comb drags through the fur leaving swirls that slowly spring back with stiffness {stiff}, big eyes that follow the pointer, violet and coral fur with cream tips on a near-black background, flat vector style.',
    controls: [{ label: 'Shiver', fn: L => { if (L.shiver) L.shiver(); } }, { label: 'Mess it up', fn: L => { if (L.mess) L.mess(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 3000, RX = 112, RY = 96;
      const rx = new Float32Array(MAX), ry = new Float32Array(MAX), dx = new Float32Array(MAX), dy = new Float32Array(MAX);
      const tx = new Float32Array(MAX), ty = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX), lk = new Float32Array(MAX);
      const col = new Uint8Array(MAX);
      const rnd = EX.rng ? EX.rng(7) : Math.random;
      for (let i = 0; i < MAX; i++) {
        const a = rnd() * Math.PI * 2, u = Math.sqrt(rnd());
        rx[i] = Math.cos(a) * u * RX; ry[i] = Math.sin(a) * u * RY;
        let ux = Math.cos(a) * (0.35 + u), uy = Math.sin(a) * (0.35 + u) + 0.45;
        const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l;
        const j = (rnd() - 0.5) * 0.5, c = Math.cos(j), s = Math.sin(j);
        dx[i] = ux * c - uy * s; dy[i] = ux * s + uy * c;
        lk[i] = 0.7 + rnd() * 0.5;
        tx[i] = dx[i] * 18 * lk[i]; ty[i] = dy[i] * 18 * lk[i];
        const q = rnd(); col[i] = q < 0.55 ? 0 : q < 0.8 ? 1 : 2;
      }
      // Draw back to front so the lower strands overlap the upper ones like real fur.
      const order = Array.from({ length: MAX }, (_, i) => i).sort((a, b) => ry[a] - ry[b]);
      const COLS = [C.violet, C.coral, C.cream];
      let mx = 320, my = 120, pvx = 0, pvy = 0, down = false, moved = 0, time = 0, shake = 0, blink = 0, nextBlink = 2, squash = 0;
      let cx = 320, cy = 175;
      L.shiver = () => { shake = 1; squash = 1; };
      L.mess = () => { for (let i = 0; i < MAX; i++) { vx[i] += (Math.random() - 0.5) * 900; vy[i] += (Math.random() - 0.5) * 900; } squash = 0.6; };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y; down = true; moved = 0; pvx = 0; pvy = 0;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e);
        if (down) { pvx = pvx * 0.5 + (x - mx) * 0.5; pvy = pvy * 0.5 + (y - my) * 0.5; moved += Math.abs(x - mx) + Math.abs(y - my); }
        mx = x; my = y;
      });
      const up = () => {
        if (down && moved < 6 && ((mx - cx) / RX) ** 2 + ((my - cy) / RY) ** 2 < 1.4) L.shiver();
        down = false; pvx = 0; pvy = 0;
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const n = Math.min(MAX, L.p.count | 0), len = L.p.len, K = L.p.stiff * L.p.stiff * 4, damp = Math.exp(-4 * d);
        shake = Math.max(0, shake - d * 1.4); squash = Math.max(0, squash - d * 2);
        const breath = 1 + Math.sin(time * 1.7) * 0.025 + Math.sin(time * 18) * squash * 0.04;
        cx = 320 + Math.sin(time * 0.9) * 10 + Math.sin(time * 50) * shake * 5; cy = 175 + Math.sin(time * 1.8) * 5;
        // Comb in the local frame of the critter.
        const lx = mx - cx, ly = my - cy, sp = Math.hypot(pvx, pvy), CR = 46;
        const ux = sp > 0.01 ? pvx / sp : 0, uy = sp > 0.01 ? pvy / sp : 0;
        for (let i = 0; i < n; i++) {
          const L0 = len * lk[i];
          const wob = Math.sin(time * 1.3 + rx[i] * 0.03 + ry[i] * 0.02) * 0.18 + Math.sin(time * 40 + i) * shake * 0.5;
          const c = Math.cos(wob), s = Math.sin(wob);
          const restx = (dx[i] * c - dy[i] * s) * L0, resty = (dx[i] * s + dy[i] * c) * L0;
          vx[i] = (vx[i] + (restx - tx[i]) * K * d) * damp; vy[i] = (vy[i] + (resty - ty[i]) * K * d) * damp;
          tx[i] += vx[i] * d; ty[i] += vy[i] * d;
          if (down) {
            const ex = rx[i] * breath + tx[i] * 0.5 - lx, ey = ry[i] * breath + ty[i] * 0.5 - ly, d2 = ex * ex + ey * ey;
            if (d2 < CR * CR) {
              const dist = Math.sqrt(d2) + 0.001, w = 1 - dist / CR;
              if (sp > 1.5) { tx[i] += (ux * L0 * 1.15 - tx[i]) * w * 0.6; ty[i] += (uy * L0 * 1.15 - ty[i]) * w * 0.6; }
              else { tx[i] += (ex / dist * L0 - tx[i]) * w * 0.25; ty[i] += (ey / dist * L0 - ty[i]) * w * 0.25; }
              vx[i] *= 0.5; vy[i] *= 0.5;
            }
          }
          const tl = Math.hypot(tx[i], ty[i]), mxl = L0 * 1.3;
          if (tl > mxl) { tx[i] *= mxl / tl; ty[i] *= mxl / tl; }
        }
        pvx *= 0.8; pvy *= 0.8;

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // Shadow and feet.
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(cx, 300, 120, 16, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = C.amber;
        for (const fx of [-50, 50]) { g.beginPath(); g.ellipse(cx + fx, cy + RY * breath + 12, 24, 11, 0, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = C.navy; g.beginPath(); g.ellipse(cx, cy, RX * breath + 4, RY * breath + 4, 0, 0, Math.PI * 2); g.fill();
        // Strands in three color passes, each one batched path.
        g.lineCap = 'round';
        for (let pass = 0; pass < 3; pass++) {
          g.strokeStyle = COLS[pass]; g.lineWidth = pass === 2 ? 1.2 : 1.7; g.globalAlpha = pass === 2 ? 0.85 : 0.95;
          g.beginPath();
          for (let k = 0; k < MAX; k++) {
            const i = order[k];
            if (i >= n || col[i] !== pass) continue;
            const bx = cx + rx[i] * breath, by = cy + ry[i] * breath, L0 = len * lk[i];
            g.moveTo(bx, by);
            g.quadraticCurveTo(bx + dx[i] * L0 * 0.45, by + dy[i] * L0 * 0.45, bx + tx[i], by + ty[i]);
          }
          g.stroke();
        }
        g.globalAlpha = 1;
        // Eyes that follow the pointer and blink.
        nextBlink -= d; if (nextBlink < 0) { blink = 1; nextBlink = 2 + Math.random() * 3; }
        blink = Math.max(0, blink - d * 6);
        const open = 1 - Math.sin(blink * Math.PI);
        for (const ex of [-34, 34]) {
          const ox = cx + ex, oy = cy - 18;
          g.fillStyle = C.cream; g.beginPath(); g.ellipse(ox, oy, 17, 17 * Math.max(0.08, open) * (1 - shake * 0.4), 0, 0, Math.PI * 2); g.fill();
          if (open > 0.3) {
            const ax = mx - ox, ay = my - oy, al = Math.hypot(ax, ay) || 1, r = Math.min(7, al * 0.1);
            g.fillStyle = C.bg; g.beginPath(); g.arc(ox + ax / al * r, oy + ay / al * r * open, 8, 0, Math.PI * 2); g.fill();
            g.fillStyle = C.cream; g.beginPath(); g.arc(ox + ax / al * r - 3, oy + ay / al * r * open - 3, 2.2, 0, Math.PI * 2); g.fill();
          }
        }
        // Mouth: a smile, or an open "o" while shivering or being combed.
        g.strokeStyle = C.bg; g.fillStyle = C.bg; g.lineWidth = 4;
        if (shake > 0.05 || (down && sp > 2)) { g.beginPath(); g.ellipse(cx, cy + 22, 9, 7 + shake * 5, 0, 0, Math.PI * 2); g.fill(); }
        else { g.beginPath(); g.arc(cx, cy + 14, 13, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
        // Comb cursor.
        if (down) {
          g.strokeStyle = C.amber; g.globalAlpha = 0.5; g.lineWidth = 1.5;
          g.beginPath(); g.arc(mx, my, CR, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
        }
        hint(g, 'drag to comb the fur, tap the critter');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4fur-hair-flip', title: 'Head of long hair you swing', aka: 'hair flip, verlet hair strands, rock out headbang, swinging locks, rope hair physics', tool: 'Canvas 2D + Verlet chains', runs: 'CPU',
    notice: 'A cartoon head bobs to a slow beat while a mop of long hair swings and settles around it. Each lock is a Verlet chain of points held by distance constraints, a bend rule that keeps it springy, and a collision with the skull so the hair drapes over it. Grab the head and shake it, fling it and let go: it springs home and the hair whips around.',
    use: 'character rigs, music visualizers, playful avatars',
    params: [
      { key: 'len', label: 'Hair length', min: 50, max: 230, step: 5, value: 150, unit: ' px' },
      { key: 'bend', label: 'Springiness', min: 0, max: 0.3, step: 0.01, value: 0.06 },
      { key: 'grav', label: 'Gravity', min: 100, max: 1600, step: 50, value: 700 },
      { key: 'locks', label: 'Locks', min: 20, max: 90, step: 1, value: 64 },
    ],
    prompt: 'A cartoon head with {locks} locks of long hair {len} long that swing and whip around when the head is shaken, springiness {bend}, gravity {grav}, Verlet rope strands that drape over the skull, amber and coral hair, cream face, flat vector style on a near-black background.',
    controls: [{ label: 'Headbang', fn: L => { if (L.bang) L.bang(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const S = 90, P = 14, R = 50, STEP = 1 / 60;
      const x = new Float32Array(S * P), y = new Float32Array(S * P), ox = new Float32Array(S * P), oy = new Float32Array(S * P);
      const sa = new Float32Array(S), sl = new Float32Array(S);
      for (let s = 0; s < S; s++) { sa[s] = -Math.PI * (0.06 + 0.88 * ((s * 0.618034) % 1)); sl[s] = 0.75 + ((s * 0.3819) % 1) * 0.35; }
      let acc = 0, hx = 320, hy = 120, hvx = 0, hvy = 0, tilt = 0, grab = false, gx = 0, gy = 0, gox = 0, goy = 0, time = 0, bangT = 0;
      const place = () => {
        for (let s = 0; s < S; s++) for (let i = 0; i < P; i++) {
          const k = s * P + i, a = sa[s];
          x[k] = hx + Math.cos(a) * R + Math.cos(a) * i * 4; y[k] = hy + Math.sin(a) * R + i * 6;
          ox[k] = x[k]; oy[k] = y[k];
        }
      };
      place();
      L.bang = () => { bangT = 1.6; };
      stage.addEventListener('pointerdown', e => {
        const [px, py] = at(stage, e);
        if ((px - hx) ** 2 + (py - hy) ** 2 < (R + 60) ** 2) { grab = true; gx = px; gy = py; gox = hx - px; goy = hy - py; stage.setPointerCapture(e.pointerId); }
        else { hvx += (px - hx) * 6; hvy += (py - hy) * 6; }
      });
      stage.addEventListener('pointermove', e => { const [px, py] = at(stage, e); gx = px; gy = py; });
      const up = () => { grab = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        acc = Math.min(acc + Math.min(dt, 0.05), 0.05);
        const n = Math.min(S, L.p.locks | 0);
        // Fixed 60 Hz physics steps so the hair feels the same at any frame rate.
        while (acc >= STEP) { acc -= STEP; step(STEP, n); }
        draw(n);
      };
      function step(d, n) {
        time += d; bangT = Math.max(0, bangT - d);
        const seg = L.p.len / (P - 1), bend = L.p.bend, gr = L.p.grav;
        // Head motion: follow the pointer while grabbed, else spring toward a gently swaying home.
        const homeX = 320 + Math.sin(time * 0.8) * 40, homeY = 118 + Math.abs(Math.sin(time * 2.2)) * -10 + (bangT > 0 ? Math.sin(bangT * 22) * 40 : 0);
        if (grab) {
          const nx = Math.max(R, Math.min(W - R, gx + gox)), ny = Math.max(R, Math.min(H - R, gy + goy));
          hvx = (nx - hx) * 0.6 / d; hvy = (ny - hy) * 0.6 / d; hx += hvx * d; hy += hvy * d;
        } else {
          hvx += ((homeX - hx) * 40 - hvx * 5) * d; hvy += ((homeY - hy) * 40 - hvy * 5) * d;
          hx += hvx * d; hy += hvy * d;
        }
        tilt += (Math.max(-0.5, Math.min(0.5, hvx * 0.0012)) - tilt) * Math.min(1, d * 8);
        const wind = Math.sin(time * 0.7) * 30;
        for (let s = 0; s < n; s++) {
          const b = s * P, a = sa[s] + tilt, ls = seg * sl[s];
          x[b] = hx + Math.cos(a) * R; y[b] = hy + Math.sin(a) * R;
          for (let i = 1; i < P; i++) {
            const k = b + i, vx = (x[k] - ox[k]) * 0.985, vy = (y[k] - oy[k]) * 0.985;
            ox[k] = x[k]; oy[k] = y[k];
            x[k] += vx + wind * d * d; y[k] += vy + gr * d * d;
          }
          for (let it = 0; it < 5; it++) {
            for (let i = 1; i < P; i++) {
              const k = b + i, ex = x[k] - x[k - 1], ey = y[k] - y[k - 1], l = Math.hypot(ex, ey) || 1, f = (l - ls) / l;
              if (i === 1) {
                // The first segment leaves the scalp along its normal so the hair has volume.
                const nxr = Math.cos(a), nyr = Math.sin(a);
                x[k] += (x[b] + nxr * ls - x[k]) * 0.3; y[k] += (y[b] + nyr * ls - y[k]) * 0.3;
              } else { x[k] -= ex * f * 0.5; y[k] -= ey * f * 0.5; x[k - 1] += ex * f * 0.5; y[k - 1] += ey * f * 0.5; }
              if (i >= 2 && it === 0) {
                const tgx = 2 * x[k - 1] - x[k - 2], tgy = 2 * y[k - 1] - y[k - 2];
                x[k] += (tgx - x[k]) * bend; y[k] += (tgy - y[k]) * bend;
              }
              const cx = x[k] - hx, cy = y[k] - hy, cl = Math.hypot(cx, cy), rr = R + 3;
              if (cl < rr && cl > 0) { x[k] = hx + cx / cl * rr; y[k] = hy + cy / cl * rr; }
            }
          }
        }
      }
      function draw(n) {

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // Neck and head.
        g.fillStyle = C.navy; g.beginPath(); g.moveTo(hx - 18, hy + 30); g.lineTo(hx + 18, hy + 30); g.lineTo(320 + 30, H); g.lineTo(320 - 30, H); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.arc(hx, hy, R, 0, Math.PI * 2); g.fill();
        // Face, turned with the tilt.
        g.save(); g.translate(hx, hy); g.rotate(tilt);
        const dizzy = Math.min(1, Math.hypot(hvx, hvy) / 900);
        g.fillStyle = C.bg;
        for (const ex of [-17, 17]) {
          if (dizzy > 0.4) { g.strokeStyle = C.bg; g.lineWidth = 3; g.beginPath(); g.moveTo(ex - 6, 8); g.lineTo(ex + 6, 16); g.moveTo(ex + 6, 8); g.lineTo(ex - 6, 16); g.stroke(); }
          else { g.beginPath(); g.arc(ex, 12, 4.5, 0, Math.PI * 2); g.fill(); }
        }
        g.fillStyle = C.coral; g.beginPath(); g.ellipse(0, 32, 9 + dizzy * 4, 3 + dizzy * 8, 0, 0, Math.PI * 2); g.fill();
        g.restore();
        // Hair in two batched color passes, smoothed through segment midpoints.
        g.lineCap = 'round'; g.lineJoin = 'round';
        for (let pass = 0; pass < 2; pass++) {
          g.strokeStyle = pass ? C.coral : C.amber; g.lineWidth = pass ? 2.4 : 3.2;
          g.beginPath();
          for (let s = pass; s < n; s += 2) {
            const b = s * P;
            g.moveTo(x[b], y[b]);
            for (let i = 1; i < P - 1; i++) g.quadraticCurveTo(x[b + i], y[b + i], (x[b + i] + x[b + i + 1]) * 0.5, (y[b + i] + y[b + i + 1]) * 0.5);
            g.lineTo(x[b + P - 1], y[b + P - 1]);
          }
          g.stroke();
        }
        hint(g, grab ? 'shake it' : 'drag the head and fling it');
      }
    },
  });
})();
