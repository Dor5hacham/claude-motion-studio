/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Fire, smoke and light toys: a candle you blow out, shaped fireworks, smoke rings and a campfire you stoke (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  const hint = (g, s) => { g.font = '17px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = C.cream; g.globalAlpha = 0.5; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  const toStage = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'fire-candle', title: 'Candle you can blow out', aka: 'candle flame, flicker, blow out, smoke wisp, relight', tool: 'Canvas 2D + spring and noise', runs: 'CPU',
    notice: 'A candle flame flickers and leans on a spring, pushed by noise, by small drafts and by the air your pointer moves. Swipe fast past the flame and the gust blows it out: smoke curls up from the glowing wick, and after a short wait it relights. Move slowly near it to make it lean without going out.',
    use: 'cozy scenes, birthday and wish moments, calm idle loops',
    params: [{ key: 'flicker', label: 'Flicker', min: 0, max: 1, step: 0.05, value: 0.45 }, { key: 'tough', label: 'Swipe to blow out', min: 400, max: 3000, step: 50, value: 1100, unit: ' px/s' }, { key: 'relight', label: 'Relight after', min: 0.5, max: 6, step: 0.1, value: 2.5, unit: ' s' }],
    prompt: 'A single candle in a dark room, the flame flickering with {flicker} noise and leaning on a spring as air moves past, its warm glow lighting the wall; a swipe faster than {tough} blows it out, a curl of smoke rises from the glowing wick, and it relights after {relight}.',
    controls: [{ label: 'Blow out', group: false, fn: L => L.state && L.state.blow() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const BX = 320, BY = 206;
      let ox = 0, ov = 0, lit = true, out = 0, flame = 1, px = -999, py = -999, pvx = 0, pvy = 0, lastX = 0, lastY = 0, lastT = 0, gust = 0, gustT = 1.5, ember = 0;
      const SM = 300, sx = new Float32Array(SM), sy = new Float32Array(SM), svx = new Float32Array(SM), svy = new Float32Array(SM), sl = new Float32Array(SM);
      let si = 0;
      const emit = n => { for (let k = 0; k < n; k++) { sx[si] = BX + (Math.random() - 0.5) * 3; sy[si] = BY - 2; svx[si] = (Math.random() - 0.5) * 12; svy[si] = -20 - Math.random() * 25; sl[si] = 1.6 + Math.random() * 1.6; si = (si + 1) % SM; } };
      const blow = () => { if (!lit) return; lit = false; out = 0; ember = 1; emit(30); };
      L.state = { blow };
      stage.style.touchAction = 'none';
      stage.addEventListener('pointermove', e => {
        const [x, y] = toStage(stage, e), now = performance.now() / 1000, dtp = Math.max(0.008, now - lastT);
        if (now - lastT < 0.2) { pvx = pvx * 0.4 + 0.6 * (x - lastX) / dtp; pvy = pvy * 0.4 + 0.6 * (y - lastY) / dtp; }
        lastX = x; lastY = y; lastT = now; px = x; py = y;
      });
      stage.addEventListener('pointerleave', () => { px = -999; py = -999; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05), fl = L.p.flicker;
        pvx *= Math.exp(-6 * d); pvy *= Math.exp(-6 * d);
        const dist = Math.hypot(px - BX - ox, py - (BY - 40)), infl = Math.exp(-dist * dist / (2 * 95 * 95));
        const wind = pvx * infl, near = Math.hypot(pvx, pvy) * infl;
        gustT -= d;
        if (gustT < 0) { gust = (Math.random() - 0.5) * 260 * (0.3 + fl); gustT = 1.5 + Math.random() * 3; }
        gust *= Math.exp(-1.2 * d);
        const force = Math.max(-75, Math.min(75, wind * 0.09 + gust * 0.12 + fl * EX.noise(t * 2.3, 0.5) * 26));
        ov += ((force - ox) * 110 - ov * 10) * d; ox += ov * d;
        if (lit && near > L.p.tough) blow();
        if (lit) flame = Math.min(1, flame + d * 1.6);
        else {
          flame = Math.max(0, flame - d * 9); out += d; ember = Math.max(0, ember - d * 0.5);
          if (out < 1.8 && Math.random() < 0.9) emit(1);
          if (out > L.p.relight) { lit = true; flame = 0.05; ember = 0; }
        }
        // room and glow
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const fx = BX + ox * 0.6, fy = BY - 34, glow = flame * (0.9 + fl * 0.1 * EX.noise(t * 7, 3));
        if (glow > 0.01) {
          const gr = g.createRadialGradient(fx, fy, 4, fx, fy, 300);
          gr.addColorStop(0, `rgba(255,176,32,${0.32 * glow})`); gr.addColorStop(0.4, `rgba(255,90,54,${0.1 * glow})`); gr.addColorStop(1, 'rgba(255,90,54,0)');
          g.fillStyle = gr; g.fillRect(0, 0, W, H);
        }
        // table and candle body
        g.fillStyle = C.navy; g.fillRect(0, 318, W, H - 318);
        g.fillStyle = `rgba(255,176,32,${0.18 * glow})`; g.beginPath(); g.ellipse(BX, 318, 150, 10, 0, 0, 7); g.fill();
        const bd = g.createLinearGradient(BX - 30, 0, BX + 30, 0);
        bd.addColorStop(0, '#c9bfae'); bd.addColorStop(0.45, C.cream); bd.addColorStop(1, '#a89e8e');
        g.fillStyle = bd; g.fillRect(BX - 30, BY + 12, 60, 318 - BY - 12);
        g.beginPath(); g.ellipse(BX, BY + 12, 30, 7, 0, 0, 7); g.fillStyle = '#e8dfcf'; g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.moveTo(BX + 14, BY + 14); g.quadraticCurveTo(BX + 20, BY + 40, BX + 16, BY + 52); g.arc(BX + 16, BY + 52, 4, 0, Math.PI); g.quadraticCurveTo(BX + 10, BY + 30, BX + 8, BY + 15); g.fill();
        // wick
        const wx = BX + ox * 0.06;
        g.strokeStyle = '#2a2420'; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(BX, BY + 12); g.quadraticCurveTo(BX, BY + 2, wx, BY - 2); g.stroke();
        if (ember > 0) { g.fillStyle = `rgba(255,90,54,${ember})`; g.beginPath(); g.arc(wx, BY - 2, 2.6, 0, 7); g.fill(); }
        // smoke
        g.fillStyle = C.cream;
        for (let i = 0; i < SM; i++) {
          if (sl[i] <= 0) continue;
          sl[i] -= d;
          svy[i] -= 18 * d; svx[i] += (EX.noise(sx[i] * 0.02, sy[i] * 0.02, t * 0.6) * 90 + wind * 0.04) * d;
          sx[i] += svx[i] * d; sy[i] += svy[i] * d;
          const a = Math.max(0, Math.min(1, sl[i] * 0.5)) * 0.16;
          g.globalAlpha = a; g.beginPath(); g.arc(sx[i], sy[i], 2 + (3.2 - sl[i]) * 3.5, 0, 7); g.fill();
        }
        g.globalAlpha = 1;
        // flame layers, drawn as teardrops from the wick to a spring-driven tip
        if (flame > 0.01) {
          const h = (64 + fl * 16 * EX.noise(t * 6, 1.7)) * flame, w = 12 * flame * (1 + fl * 0.08 * EX.noise(t * 9, 4));
          const tx = BX + ox, ty = BY - h + Math.abs(ox) * 0.25;
          const tear = (s, by, col, a) => {
            const bx = BX + ox * 0.08, x2 = bx + (tx - bx) * s, y2 = by + (ty - by) * s, ww = w * s, lean = (tx - bx) * s;
            g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.moveTo(bx, by);
            g.bezierCurveTo(bx - ww * 1.3, by, bx - ww + lean * 0.25, by - h * s * 0.55, x2, y2);
            g.bezierCurveTo(bx + ww + lean * 0.25, by - h * s * 0.55, bx + ww * 1.3, by, bx, by); g.fill();
          };
          g.globalCompositeOperation = 'lighter';
          tear(1.3, BY + 6, C.coral, 0.35);
          tear(1.0, BY + 2, C.amber, 0.85);
          tear(0.62, BY, C.cream, 0.9);
          g.globalAlpha = 0.45; g.fillStyle = C.cyan; g.beginPath(); g.ellipse(BX + ox * 0.08, BY, 6 * flame, 4 * flame, 0, 0, 7); g.fill();
          g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        }
        if (!lit) {
          const left = Math.max(0, L.p.relight - out);
          g.font = '15px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = C.cream; g.globalAlpha = 0.6;
          g.fillText(`relights in ${left.toFixed(1)} s`, BX, 60); g.globalAlpha = 1;
        }
        hint(g, 'swipe fast past the flame to blow it out');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'fire-shells', title: 'Shaped firework shells', aka: 'fireworks, crossette, heart shell, star shell, pattern shell, pyrotechnics', tool: 'Canvas 2D + particle pool', runs: 'CPU',
    notice: 'Click anywhere and a shell rises from the ground and bursts right at that point. The stars leave at speeds laid out in a shape, so the burst grows as a ring, a heart, a star or a crossette whose stars split again into four, then gravity and drag sag it. The trail slider sets how long the glowing streak behind each star is.',
    use: 'celebrations, success screens, new year and launch moments',
    params: [{ key: 'grav', label: 'Gravity', min: 0, max: 300, step: 5, value: 110, unit: ' px/s²' }, { key: 'stars', label: 'Stars per shell', min: 30, max: 160, step: 2, value: 80 }, { key: 'trail', label: 'Trail length', min: 0, max: 1, step: 0.05, value: 0.6 }],
    prompt: 'Fireworks at night where each shell bursts in a shape (ring, heart, five-point star, crossette stars that split into four), {stars} stars per shell, gravity {grav} sagging the pattern, glowing trails with length {trail}, colors coral, amber, cyan, violet and green on a near-black sky.',
    controls: [{ label: 'Finale', group: false, fn: L => L.state && L.state.finale() }, { label: 'Next shape', group: false, fn: L => L.state && L.state.next() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const COLS = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream];
      const SHAPES = ['ring', 'heart', 'star', 'crossette', 'double ring'];
      const N = 3000, x = new Float32Array(N), y = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), life = new Float32Array(N), max = new Float32Array(N), col = new Uint8Array(N), split = new Uint8Array(N);
      let pi = 0, shape = 0, auto = 0.3;
      const R = 12, rx = new Float32Array(R), ry = new Float32Array(R), r0x = new Float32Array(R), tx = new Float32Array(R), ty = new Float32Array(R), rt = new Float32Array(R), rs = new Uint8Array(R), rc = new Uint8Array(R);
      let ri = 0;
      const spawn = (px, py, pvx, pvy, l, c, s) => { x[pi] = px; y[pi] = py; vx[pi] = pvx; vy[pi] = pvy; life[pi] = max[pi] = l; col[pi] = c; split[pi] = s; pi = (pi + 1) % N; };
      const launch = (px, py, s) => { rx[ri] = r0x[ri] = Math.max(20, Math.min(W - 20, px + (Math.random() - 0.5) * 120)); ry[ri] = H; tx[ri] = px; ty[ri] = Math.min(py, H - 40); rt[ri] = 0.001; rs[ri] = s; rc[ri] = Math.floor(Math.random() * 5); ri = (ri + 1) % R; };
      const burst = (bx, by, s, c) => {
        const n = L.p.stars, sp = 150 + Math.random() * 30, tilt = (Math.random() - 0.5) * 0.5, c2 = (c + 2) % 5;
        for (let k = 0; k < n; k++) {
          const a = k / n * Math.PI * 2;
          let ux = Math.cos(a), uy = Math.sin(a), cc = c, sp2 = 0;
          if (SHAPES[s] === 'heart') { ux = Math.pow(Math.sin(a), 3); uy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16; }
          else if (SHAPES[s] === 'star') { const f = (a * 5 / (Math.PI * 2)) % 1, r = 0.42 + 0.58 * Math.abs(1 - 2 * f); const b = a - Math.PI / 2; ux = Math.cos(b) * r; uy = Math.sin(b) * r; }
          else if (SHAPES[s] === 'crossette') { if (k % Math.max(1, Math.round(n / 12))) continue; sp2 = 1; ux *= 0.75; uy *= 0.75; }
          else if (SHAPES[s] === 'double ring' && k % 2) { ux *= 0.55; uy *= 0.55; cc = c2; }
          const ca = Math.cos(tilt), sa = Math.sin(tilt), qx = ux * ca - uy * sa, qy = ux * sa + uy * ca;
          spawn(bx, by, qx * sp, qy * sp, 1.6 + Math.random() * 0.5, cc, sp2);
        }
        for (let k = 0; k < 18; k++) spawn(bx, by, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, 0.35, 5, 0);
      };
      L.state = {
        finale: () => { for (let k = 0; k < 7; k++) launch(80 + k * 80, 70 + Math.random() * 110, k % SHAPES.length); },
        next: () => { shape = (shape + 1) % SHAPES.length; },
      };
      stage.addEventListener('pointerdown', e => { const [px, py] = toStage(stage, e); launch(px, py, shape); shape = (shape + 1) % SHAPES.length; });
      g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
      return (t, dt) => {
        const d = Math.min(dt, 0.05), gr = L.p.grav, drag = Math.exp(-1.4 * d);
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1; g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        auto -= d;
        if (auto < 0) { auto = 1.1 + Math.random() * 0.9; launch(90 + Math.random() * 460, 60 + Math.random() * 130, Math.floor(Math.random() * SHAPES.length)); }
        g.globalCompositeOperation = 'lighter';
        // rockets: an eased climb from the ground to the click point, shedding sparks
        for (let k = 0; k < R; k++) {
          if (rt[k] <= 0) continue;
          rt[k] += d / 0.9;
          const e = 1 - Math.pow(1 - Math.min(1, rt[k]), 2.2), cx = r0x[k] + (tx[k] - r0x[k]) * e, cy = H + (ty[k] - H) * e;
          rx[k] = cx; ry[k] = cy;
          spawn(cx, cy, (Math.random() - 0.5) * 20, 20 + Math.random() * 30, 0.4, 1, 0);
          g.globalAlpha = 1; g.fillStyle = C.cream; g.fillRect(cx - 1.5, cy - 1.5, 3, 3);
          if (rt[k] >= 1) { rt[k] = 0; burst(tx[k], ty[k], rs[k], rc[k]); }
        }
        // stars, grouped by color so the fill style changes only six times
        for (let i = 0; i < N; i++) {
          if (life[i] <= 0) continue;
          life[i] -= d;
          if (split[i] && life[i] < max[i] * 0.5) {
            split[i] = 0; life[i] = 0;
            const a0 = Math.random() * Math.PI;
            for (let q = 0; q < 4; q++) { const a = a0 + q * Math.PI / 2; spawn(x[i], y[i], vx[i] * 0.3 + Math.cos(a) * 85, vy[i] * 0.3 + Math.sin(a) * 85, 0.9 + Math.random() * 0.3, (col[i] + 1) % 5, 0); }
            continue;
          }
          vx[i] *= drag; vy[i] = vy[i] * drag + gr * d; x[i] += vx[i] * d; y[i] += vy[i] * d;
        }
        // streaks: each star drags a line back along its velocity, so trails need no canvas fade
        const tl = 0.02 + 0.16 * L.p.trail;
        g.lineWidth = 1.4;
        for (let c = 0; c < COLS.length; c++) {
          g.strokeStyle = COLS[c]; g.globalAlpha = 0.45; g.beginPath();
          for (let i = 0; i < N; i++) {
            if (life[i] <= 0 || col[i] !== c) continue;
            const f = Math.min(1, life[i] / max[i] * 2);
            g.moveTo(x[i], y[i]); g.lineTo(x[i] - vx[i] * tl * f, y[i] - vy[i] * tl * f);
          }
          g.stroke();
          g.fillStyle = COLS[c];
          for (let i = 0; i < N; i++) {
            if (life[i] <= 0 || col[i] !== c) continue;
            const f = life[i] / max[i];
            g.globalAlpha = f < 0.25 ? f * 4 * (0.6 + 0.4 * Math.random()) : 1;
            const s = 1.2 + 1.6 * f;
            g.fillRect(x[i] - s / 2, y[i] - s / 2, s, s);
          }
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.fillStyle = C.bg; g.fillRect(0, H - 40, W, 40);
        g.fillStyle = C.navy; g.fillRect(0, H - 40, W, 2);
        hint(g, 'click where a shell should burst');
        g.font = '15px system-ui, sans-serif'; g.textAlign = 'right'; g.fillStyle = C.amber; g.globalAlpha = 0.75;
        g.fillText(`next: ${SHAPES[shape]}`, W - 14, H - 14); g.globalAlpha = 1;
      };
    },
  });

  EX.add({
    cat: 'play', id: 'fire-smokerings', title: 'Smoke ring puffer', aka: 'vortex rings, smoke rings, toroidal vortex, puff, air cannon', tool: 'Canvas 2D + torus particles', runs: 'CPU',
    notice: 'A pipe on the left puffs smoke rings: each ring is a few hundred smoke grains rolling around a torus core while the ring flies forward, widens and slows down. Click anywhere to aim a puff at that point. Drag through a ring and the air you push bends and tears it, then it heals as it rolls on.',
    use: 'calm idle loops, magic and chill scenes, physics explainers about vortex rings',
    params: [{ key: 'size', label: 'Ring size', min: 14, max: 60, step: 1, value: 36, unit: ' px' }, { key: 'power', label: 'Puff power', min: 80, max: 420, step: 5, value: 220, unit: ' px/s' }, { key: 'spin', label: 'Roll speed', min: 0, max: 3, step: 0.05, value: 1.2 }],
    prompt: 'Smoke rings puffed from a pipe in a dark room, each ring {size} wide made of smoke grains rolling around a torus core at roll speed {spin}, launched at {power}, flying forward, widening and slowing down; a hand waved through a ring bends it and it heals, soft cream smoke on a near-black background.',
    controls: [{ label: 'Puff', group: false, fn: L => L.state && L.state.puff() }, { label: 'Volley', group: false, fn: L => L.state && L.state.volley() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const RN = 10, PN = 240, SX = 70, SY = 250;
      const TINT = ['244,239,230', '43,196,230', '122,92,255', '255,176,32', '95,211,141'];
      const rings = [];
      for (let k = 0; k < RN; k++) {
        rings.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, R: 30, age: 0, tint: 0, phi: new Float32Array(PN), th: new Float32Array(PN), a: new Float32Array(PN), ox: new Float32Array(PN), oy: new Float32Array(PN), sx: new Float32Array(PN), sy: new Float32Array(PN) });
      }
      let rk = 0, nP = 0, auto = 0.4, px = -999, py = -999, pvx = 0, pvy = 0, lastT = 0, recoil = 0;
      const puffAt = (ax, ay) => {
        const r = rings[rk]; rk = (rk + 1) % RN;
        let dx = ax - SX, dy = ay - SY; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
        if (dx < 0.2) { dx = 0.2; dy = Math.sign(dy || -1) * Math.sqrt(1 - 0.04); }
        const sp = L.p.power * (0.9 + Math.random() * 0.2);
        r.on = true; r.x = SX + dx * 30; r.y = SY + dy * 30; r.vx = dx * sp; r.vy = dy * sp; r.R = L.p.size * 0.6; r.age = 0; r.tint = nP++ % TINT.length;
        for (let i = 0; i < PN; i++) { r.phi[i] = (i / PN) * Math.PI * 2 + Math.random() * 0.05; r.th[i] = Math.random() * Math.PI * 2; r.a[i] = 0.1 + Math.random() * 0.13; r.ox[i] = 0; r.oy[i] = 0; }
        recoil = 1;
      };
      stage.style.touchAction = 'none';
      L.state = { puff: () => puffAt(600, 120 + Math.random() * 120), volley: () => { for (let k = 0; k < 4; k++) puffAt(620, 40 + k * 80); } };
      stage.addEventListener('pointerdown', e => { const [x, y] = toStage(stage, e); puffAt(x, y); });
      stage.addEventListener('pointermove', e => {
        const [x, y] = toStage(stage, e), now = performance.now() / 1000, dtp = Math.max(0.008, now - lastT);
        if (now - lastT < 0.2 && px > -999) { pvx = pvx * 0.4 + 0.6 * (x - px) / dtp; pvy = pvy * 0.4 + 0.6 * (y - py) / dtp; }
        px = x; py = y; lastT = now;
      });
      stage.addEventListener('pointerleave', () => { px = -999; py = -999; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        pvx *= Math.exp(-5 * d); pvy *= Math.exp(-5 * d); recoil = Math.max(0, recoil - d * 4);
        auto -= d;
        if (auto < 0) { auto = 1.8 + Math.random() * 1.2; puffAt(600, 70 + Math.random() * 200); }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const bgG = g.createRadialGradient(SX, SY, 10, SX, SY, 380); bgG.addColorStop(0, 'rgba(29,27,58,0.9)'); bgG.addColorStop(1, 'rgba(29,27,58,0)');
        g.fillStyle = bgG; g.fillRect(0, 0, W, H);
        for (const r of rings) {
          if (!r.on) continue;
          r.age += d;
          const k = Math.exp(-0.45 * d);
          r.vx *= k; r.vy *= k; r.x += r.vx * d; r.y += r.vy * d; r.R += (L.p.size - r.R) * 1.5 * d + 3 * d;
          const sp = Math.hypot(r.vx, r.vy), ux = r.vx / (sp || 1), uy = r.vy / (sp || 1), nx = -uy, ny = ux;
          // the pointer's wind pushes the ring center and bends nearby grains
          const pd = Math.hypot(px - r.x, py - r.y), infl = Math.exp(-pd * pd / (2 * 70 * 70));
          r.vx += pvx * infl * 2.2 * d; r.vy += pvy * infl * 2.2 * d;
          const fade = Math.min(1, r.age * 3) * Math.max(0, 1 - r.age / 9) * Math.min(1, sp / 25 + 0.25);
          if (fade <= 0.01 || r.x > W + 120 || r.x < -120 || r.y < -120 || r.y > H + 120) { r.on = false; continue; }
          const roll = L.p.spin * (1.2 + sp / 60) * d, R = r.R, relax = Math.exp(-1.2 * d);
          g.fillStyle = `rgb(${TINT[r.tint]})`;
          for (let i = 0; i < PN; i++) {
            r.th[i] += roll / r.a[i] * 0.4;
            const a = r.a[i] * R, cth = Math.cos(r.th[i]), rr = R + a * cth, Y = rr * Math.cos(r.phi[i]), Z = rr * Math.sin(r.phi[i]), X = a * Math.sin(r.th[i]);
            let qx = r.x + ux * (X + Z * 0.6) + nx * Y + r.ox[i], qy = r.y + uy * (X + Z * 0.6) + ny * Y + r.oy[i];
            const gd = Math.hypot(px - qx, py - qy);
            if (gd < 60) { const w = (1 - gd / 60) * d * 0.9; r.ox[i] += pvx * w; r.oy[i] += pvy * w; }
            r.ox[i] *= relax; r.oy[i] *= relax;
            r.sx[i] = qx; r.sy[i] = qy;
            g.globalAlpha = fade * (0.32 + 0.3 * (Z / (rr || 1) + 1) * 0.5);
            const s = 1.8 + R * 0.03;
            g.fillRect(qx - s / 2, qy - s / 2, s, s);
          }
        }
        g.globalAlpha = 1;
        // pipe
        g.save(); g.translate(SX, SY); g.rotate(-0.25);
        g.fillStyle = C.violet; g.fillRect(-60 - recoil * 6, -13, 70, 26);
        g.fillStyle = C.cream; g.globalAlpha = 0.8; g.fillRect(6 - recoil * 6, -16, 8, 32); g.globalAlpha = 1;
        g.restore();
        g.fillStyle = C.navy; g.fillRect(0, H - 34, W, 34);
        hint(g, 'click to aim a puff, drag through rings to bend them');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'fire-campfire', title: 'Campfire you can stoke', aka: 'campfire, bonfire, sparks, embers, wind, particle fire', tool: 'Canvas 2D + additive particles', runs: 'CPU',
    notice: 'A campfire built from about a thousand additive particles that cool from cream to amber to coral as they rise, with sparks that float off on the wind and on curl noise. Hover over the fire and the sparks swirl toward your pointer like moths. Click to toss on a log: the fire flares up and throws a shower of sparks.',
    use: 'cozy night scenes, outdoor and camping themes, warm idle loops',
    params: [{ key: 'wind', label: 'Wind', min: -150, max: 150, step: 5, value: 30, unit: ' px/s' }, { key: 'heat', label: 'Heat', min: 0.3, max: 1.6, step: 0.05, value: 1 }, { key: 'sparks', label: 'Sparks', min: 0, max: 1, step: 0.05, value: 0.5 }],
    prompt: 'A campfire at night made of glowing additive particles that cool from cream to amber to coral as they rise, heat {heat}, sparks rate {sparks} drifting on a wind of {wind} with curl noise, logs crossed under the flames and a warm glow on the ground; a new log makes the fire flare up and throw a shower of sparks.',
    controls: [{ label: 'Add a log', group: false, fn: L => L.state && L.state.stoke(320, 200) }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const FX = 320, FY = 292;
      const FN = 1100, fx = new Float32Array(FN), fy = new Float32Array(FN), fvx = new Float32Array(FN), fvy = new Float32Array(FN), fl = new Float32Array(FN), fm = new Float32Array(FN);
      const SN = 400, sx = new Float32Array(SN), sy = new Float32Array(SN), svx = new Float32Array(SN), svy = new Float32Array(SN), sl = new Float32Array(SN);
      const FCOL = ['244,239,230', '255,176,32', '255,90,54'];
      let fi = 0, si = 0, flare = 0, acc = 0, sacc = 0, px = -999, py = -999, logs = 0;
      const spark = (x, y, vx, vy) => { sx[si] = x; sy[si] = y; svx[si] = vx; svy[si] = vy; sl[si] = 1.5 + Math.random() * 2.5; si = (si + 1) % SN; };
      const stoke = (x, y) => { flare = 1; logs = (logs + 1) % 3; for (let k = 0; k < 70; k++) spark(FX + (Math.random() - 0.5) * 60, FY - 20, (x - FX) * 0.3 + (Math.random() - 0.5) * 220, -120 - Math.random() * 220 + (y - FY) * 0.2); };
      L.state = { stoke };
      stage.style.touchAction = 'none';
      stage.addEventListener('pointerdown', e => { const [x, y] = toStage(stage, e); stoke(x, y); });
      stage.addEventListener('pointermove', e => { const [x, y] = toStage(stage, e); px = x; py = y; });
      stage.addEventListener('pointerleave', () => { px = -999; py = -999; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05), wind = L.p.wind, heat = L.p.heat * (1 + flare * 0.9);
        flare = Math.max(0, flare - d * 0.45);
        acc += d * 750 * Math.min(1.4, heat);
        while (acc > 1) {
          acc--;
          const ox = (Math.random() - 0.5) * 90 * (0.7 + 0.3 * heat);
          fx[fi] = FX + ox; fy[fi] = FY - 8 - Math.random() * 6; fvx[fi] = -ox * 0.5; fvy[fi] = -(60 + Math.random() * 70) * heat;
          fl[fi] = fm[fi] = (0.5 + Math.random() * 0.6) * (1 - Math.abs(ox) / 90) * Math.min(1.5, heat) + 0.15; fi = (fi + 1) % FN;
        }
        sacc += d * 14 * L.p.sparks * heat;
        while (sacc > 1) { sacc--; spark(FX + (Math.random() - 0.5) * 50, FY - 30, (Math.random() - 0.5) * 50, -80 - Math.random() * 120); }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const gl = g.createRadialGradient(FX, FY - 30, 10, FX, FY - 30, 320 * (0.8 + 0.2 * heat));
        gl.addColorStop(0, `rgba(255,120,40,${0.22 * Math.min(1.4, heat) * (0.9 + 0.1 * EX.noise(t * 6, 2))})`); gl.addColorStop(1, 'rgba(255,90,54,0)');
        g.fillStyle = gl; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, FY + 10, W, H - FY - 10);
        // logs: two crossed, plus up to two tossed on with clicks
        g.lineCap = 'round';
        const log = (x1, y1, x2, y2) => { g.strokeStyle = '#4a2f22'; g.lineWidth = 16; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = 'rgba(255,90,54,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x1, y1 - 4); g.lineTo(x2, y2 - 4); g.stroke(); };
        g.globalCompositeOperation = 'lighter';
        // flame particles: rise, sway with the wind, shrink and cool
        for (let c = 0; c < 3; c++) {
          g.fillStyle = `rgb(${FCOL[c]})`;
          for (let i = 0; i < FN; i++) {
            if (fl[i] <= 0) continue;
            const f = fl[i] / fm[i];
            if (c === 0) {
              fl[i] -= d;
              fvx[i] += ((wind * 0.9 - fvx[i]) * 1.5 + EX.noise(fx[i] * 0.03, fy[i] * 0.03, t * 1.5) * 120) * d;
              fvx[i] += (FX + wind * (FY - fy[i]) / 300 - fx[i]) * 2.2 * d * f;
              fx[i] += fvx[i] * d; fy[i] += fvy[i] * d;
            }
            const band = f > 0.66 ? 0 : f > 0.33 ? 1 : 2;
            if (band !== c) continue;
            g.globalAlpha = 0.07 + 0.11 * f;
            const s = 3 + 13 * f;
            g.fillRect(fx[i] - s / 2, fy[i] - s / 2, s, s);
          }
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        log(FX - 70, FY + 6, FX + 50, FY - 14); log(FX + 70, FY + 6, FX - 50, FY - 14);
        if (logs > 0) log(FX - 60, FY - 4, FX + 64, FY + 2);
        if (logs > 1) log(FX - 40, FY - 22, FX + 30, FY + 4);
        g.globalCompositeOperation = 'lighter';
        // sparks: wind, curl noise, and a pull toward the pointer
        g.fillStyle = C.amber;
        for (let i = 0; i < SN; i++) {
          if (sl[i] <= 0) continue;
          sl[i] -= d;
          let ax = (wind - svx[i]) * 0.8 + EX.noise(sx[i] * 0.01, sy[i] * 0.01, t * 0.7) * 160, ay = -40 - svy[i] * 0.6 + EX.noise(sx[i] * 0.01 + 9, sy[i] * 0.01, t * 0.7) * 120;
          if (px > -999) { const dx = px - sx[i], dy = py - sy[i], r = Math.hypot(dx, dy) + 20; if (r < 260) { ax += dx / r * 700 - dy / r * 260; ay += dy / r * 700 + dx / r * 260; } }
          svx[i] += ax * d; svy[i] += ay * d; sx[i] += svx[i] * d; sy[i] += svy[i] * d;
          g.globalAlpha = Math.min(1, sl[i]) * (0.6 + 0.4 * Math.sin(t * 25 + i));
          g.fillRect(sx[i] - 1.2, sy[i] - 1.2, 2.4, 2.4);
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        hint(g, 'hover to call the sparks, click to add a log');
      };
    },
  });
})();
