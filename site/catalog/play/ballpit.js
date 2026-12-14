/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground ball toys: a pit of a few hundred plastic balls with circle physics on a spatial grid, a diver you drag through them and splashes on tap, and a lottery drum you spin (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4pit-ball-pit', title: 'Ball pit you can dive into', aka: 'ball pit, ball pool, plastic balls, circle packing physics, spatial hash grid, position based dynamics, splash', tool: 'Canvas 2D + Verlet circles on a spatial grid', runs: 'CPU',
    notice: 'A pit of colored plastic balls settles under gravity while a round cream diver plunges through it and shoves the balls aside. Each ball is a Verlet circle, and a spatial grid finds the touching pairs so that hundreds of balls push each other apart at 60 frames per second. Move or drag the pointer to steer the diver through the pit, and tap or click to make a splash that throws the balls up.',
    use: 'playful hero sections, loading toys, physics explainers, game feel prototypes',
    params: [
      { key: 'balls', label: 'Balls', min: 100, max: 450, step: 10, value: 300 },
      { key: 'size', label: 'Ball size', min: 5, max: 10, step: 0.5, value: 8 },
      { key: 'gravity', label: 'Gravity', min: 300, max: 2400, step: 50, value: 1400 },
      { key: 'splash', label: 'Splash power', min: 200, max: 1200, step: 50, value: 700 },
    ],
    prompt: 'A ball pit seen from the side with {balls} glossy plastic balls of radius {size} in coral, amber, cyan, violet, green and cream, gravity {gravity}, a round cream diver with two eyes plunging in and pushing the balls aside, then a splash of power {splash} throwing balls into the air, soft bouncy circle physics, flat vector style on a near-black background.',
    controls: [
      { label: 'Big splash', fn: L => { if (L.big) L.big(); } },
      { label: 'Pour again', fn: L => { if (L.pour) L.pour(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 450, STEP = 1 / 120, TOP = 420, DR = 28;
      const x = new Float32Array(MAX), y = new Float32Array(MAX), px = new Float32Array(MAX), py = new Float32Array(MAX);
      const rb = new Float32Array(MAX), rr = new Float32Array(MAX), next = new Int16Array(MAX);
      const head = new Int16Array(64 * 72);
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream];
      const rnd = EX.rng(41);
      // splash rings: x, y, age
      const ring = new Float32Array(6 * 3).fill(9);
      let n = 0, size = L.p.size, acc = 0, time = 0, idle = 9, autoT = 1.5, ri = 0;
      let dx = 320, dy = 120, tx = 320, ty = 120, lx = 1, ly = 0;
      for (let i = 0; i < MAX; i++) rb[i] = 0.85 + rnd() * 0.3;
      const drop = i => { x[i] = 20 + rnd() * (W - 40); y[i] = -20 - rnd() * 380; px[i] = x[i]; py[i] = y[i]; };
      const fill = () => {
        n = Math.min(MAX, L.p.balls | 0);
        const sp = size * 2.35, per = Math.floor((W - 8) / sp);
        for (let i = 0; i < n; i++) {
          x[i] = 6 + sp * 0.5 + (i % per) * sp + (rnd() - 0.5) * 2; y[i] = H - sp * 0.5 - Math.floor(i / per) * sp;
          px[i] = x[i]; py[i] = y[i];
        }
      };
      fill();
      const splash = (sx, sy, pow, rad) => {
        for (let i = 0; i < n; i++) {
          const ex = x[i] - sx, ey = y[i] - sy, d = Math.hypot(ex, ey);
          if (d >= rad) continue;
          const k = 1 - d / rad;
          px[i] -= (ex / (d + 1)) * pow * 0.4 * k * STEP;
          py[i] += pow * k * STEP;
        }
        ring[ri * 3] = sx; ring[ri * 3 + 1] = sy; ring[ri * 3 + 2] = 0; ri = (ri + 1) % 6;
      };
      L.big = () => { splash(W / 2, H - 30, L.p.splash * 1.5, 420); };
      L.pour = () => { for (let i = 0; i < n; i++) drop(i); };
      stage.addEventListener('pointerdown', e => {
        const [a, b] = at(stage, e); tx = a; ty = b; idle = 0;
        stage.setPointerCapture(e.pointerId);
        splash(a, b, L.p.splash, 110);
      });
      stage.addEventListener('pointermove', e => { const [a, b] = at(stage, e); tx = a; ty = b; idle = 0; });
      stage.addEventListener('pointerleave', () => { idle = Math.max(idle, 1.5); });
      const step = () => {
        const G = L.p.gravity * STEP * STEP;
        // the diver chases its target with a speed limit, so it never teleports through the balls
        let mx = (tx - dx) * 0.2, my = (ty - dy) * 0.2;
        const ms = Math.hypot(mx, my);
        if (ms > 11) { mx *= 11 / ms; my *= 11 / ms; }
        dx += mx; dy += my;
        if (ms > 0.6) { lx += (mx / ms - lx) * 0.1; ly += (my / ms - ly) * 0.1; }
        for (let i = 0; i < n; i++) {
          let vx = (x[i] - px[i]) * 0.996, vy = (y[i] - py[i]) * 0.996 + G;
          const s = Math.hypot(vx, vy);
          if (s > 13) { vx *= 13 / s; vy *= 13 / s; }
          px[i] = x[i]; py[i] = y[i]; x[i] += vx; y[i] += vy;
          const r = rr[i];
          if (y[i] > H - r) { y[i] = H - r; if (vy > 1.2) py[i] = y[i] + vy * 0.45; }
          if (x[i] < r) { x[i] = r; if (vx < -1.2) px[i] = x[i] + vx * 0.45; }
          else if (x[i] > W - r) { x[i] = W - r; if (vx > 1.2) px[i] = x[i] + vx * 0.45; }
        }
        const cell = size * 2.32 + 0.01, gw = Math.ceil(W / cell) + 1, gh = Math.ceil((H + TOP) / cell) + 1;
        head.fill(-1, 0, gw * gh);
        for (let i = 0; i < n; i++) {
          const cx = Math.max(0, Math.min(gw - 1, (x[i] / cell) | 0)), cy = Math.max(0, Math.min(gh - 1, ((y[i] + TOP) / cell) | 0));
          const c = cy * gw + cx; next[i] = head[c]; head[c] = i;
        }
        for (let it = 0; it < 4; it++) {
          for (let i = 0; i < n; i++) {
            const cx = Math.max(0, Math.min(gw - 1, (x[i] / cell) | 0)), cy = Math.max(0, Math.min(gh - 1, ((y[i] + TOP) / cell) | 0));
            const x0 = cx > 0 ? cx - 1 : 0, x1 = cx < gw - 1 ? cx + 1 : cx, y0 = cy > 0 ? cy - 1 : 0, y1 = cy < gh - 1 ? cy + 1 : cy;
            for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
              for (let j = head[gy * gw + gx]; j >= 0; j = next[j]) {
                if (j <= i) continue;
                const ex = x[j] - x[i], ey = y[j] - y[i], m = rr[i] + rr[j], d2 = ex * ex + ey * ey;
                if (d2 >= m * m) continue;
                const d = Math.sqrt(d2) || 0.01, k = (m - d) * 0.5 / d;
                x[i] -= ex * k; y[i] -= ey * k; x[j] += ex * k; y[j] += ey * k;
              }
            }
            const r = rr[i], ex = x[i] - dx, ey = y[i] - dy, m = DR + r, d2 = ex * ex + ey * ey;
            if (d2 < m * m) { const d = Math.sqrt(d2) || 0.01, k = (m - d) / d; x[i] += ex * k; y[i] += ey * k; }
            if (y[i] > H - r) y[i] = H - r;
            if (x[i] < r) x[i] = r; else if (x[i] > W - r) x[i] = W - r;
          }
        }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; idle += d;
        size += (L.p.size - size) * Math.min(1, d * 6);
        const want = Math.min(MAX, L.p.balls | 0);
        if (n > want) n = want;
        for (let k = 0; k < 6 && n < want; k++) { drop(n); n++; }
        for (let i = 0; i < n; i++) rr[i] = rb[i] * size;
        if (idle > 2.5) {
          // no input: the diver swims by itself and the pit splashes now and then
          tx = 320 + 250 * Math.sin(time * 0.62); ty = Math.min(H - 34, 236 + 100 * Math.sin(time * 1.45));
          autoT -= d;
          if (autoT <= 0) { autoT = 3.2 + rnd() * 1.6; splash(80 + rnd() * 480, H - 40, L.p.splash * 0.9, 120); }
        }
        acc += d;
        let guard = 0;
        while (acc >= STEP && guard < 6) { step(); acc -= STEP; guard++; }
        if (guard === 6) acc = 0;

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.globalAlpha = 0.5; g.fillRect(0, H - 4, W, 4); g.globalAlpha = 1;
        g.lineWidth = 1.2; g.strokeStyle = C.bg;
        for (let c = 0; c < 6; c++) {
          g.fillStyle = cols[c]; g.beginPath();
          for (let i = c; i < n; i += 6) { g.moveTo(x[i] + rr[i], y[i]); g.arc(x[i], y[i], rr[i], 0, 6.2832); }
          g.fill(); g.stroke();
        }
        g.fillStyle = C.cream; g.globalAlpha = 0.45; g.beginPath();
        for (let i = 0; i < n; i++) { const r = rr[i]; g.moveTo(x[i] - r * 0.1, y[i] - r * 0.36); g.arc(x[i] - r * 0.32, y[i] - r * 0.36, r * 0.22, 0, 6.2832); }
        g.fill(); g.globalAlpha = 1;
        // the diver
        g.fillStyle = C.cream; g.beginPath(); g.arc(dx, dy, DR - 1, 0, 6.2832); g.fill();
        g.strokeStyle = C.coral; g.lineWidth = 3; g.beginPath(); g.arc(dx, dy, DR - 2.5, 0, 6.2832); g.stroke();
        g.fillStyle = C.bg; g.beginPath();
        const ex = dx + lx * 9, ey = dy + ly * 9 - 3;
        g.moveTo(ex - 4, ey); g.arc(ex - 8, ey, 4, 0, 6.2832); g.moveTo(ex + 12, ey); g.arc(ex + 8, ey, 4, 0, 6.2832);
        g.fill();
        g.strokeStyle = C.cream; g.lineWidth = 2;
        for (let k = 0; k < 6; k++) {
          const a = ring[k * 3 + 2]; if (a >= 0.6) continue;
          ring[k * 3 + 2] = a + d;
          g.globalAlpha = 0.6 * (1 - a / 0.6); g.beginPath(); g.arc(ring[k * 3], ring[k * 3 + 1], 12 + a * 260, 0, 6.2832); g.stroke();
        }
        g.globalAlpha = 0.55; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('drag to dive in, tap to splash', 14, 26); g.globalAlpha = 1;
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4pit-lottery-drum', title: 'Lottery drum you can spin', aka: 'lottery machine, bingo cage, raffle drum, tumbling balls, rotating container physics', tool: 'Canvas 2D + Verlet circles in a rotating drum', runs: 'CPU',
    notice: 'Colored balls tumble inside a round drum that turns by itself, and the paddles on its wall lift them and drop them again. Each ball is a Verlet circle that is kept inside the drum, pushed out of the paddles and pushed apart from the other balls. Drag around the drum to spin it by hand, and flick it to throw the balls over the top.',
    use: 'raffle and giveaway pages, loading toys, physics explainers',
    params: [
      { key: 'balls', label: 'Balls', min: 30, max: 150, step: 5, value: 90 },
      { key: 'size', label: 'Ball size', min: 5, max: 9, step: 0.5, value: 7 },
      { key: 'speed', label: 'Drum speed', min: 0, max: 4, step: 0.1, value: 1.3 },
      { key: 'gravity', label: 'Gravity', min: 300, max: 2400, step: 50, value: 1200 },
    ],
    prompt: 'A round lottery drum seen from the front with {balls} glossy balls of radius {size} tumbling inside, the drum turning at speed {speed} with five paddles that lift the balls and drop them, gravity {gravity}, balls in coral, amber, cyan, violet, green and cream, thin cream drum outline, flat vector style on a near-black background.',
    controls: [
      { label: 'Reverse', fn: L => { if (L.flip) L.flip(); } },
      { label: 'Shake', fn: L => { if (L.shake) L.shake(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 150, STEP = 1 / 120, CX = 320, CY = 182, R = 152, NP = 5, PR = 15;
      const x = new Float32Array(MAX), y = new Float32Array(MAX), px = new Float32Array(MAX), py = new Float32Array(MAX), rb = new Float32Array(MAX), rr = new Float32Array(MAX);
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream];
      const rnd = EX.rng(77);
      let n = 0, size = L.p.size, ang = 0, w = L.p.speed, dir = 1, acc = 0, down = false, last = 0, dragA = 0;
      for (let i = 0; i < MAX; i++) rb[i] = 0.88 + rnd() * 0.24;
      const drop = i => { const a = rnd() * 6.2832, q = Math.sqrt(rnd()) * (R - 40); x[i] = CX + Math.cos(a) * q; y[i] = CY + Math.sin(a) * q; px[i] = x[i]; py[i] = y[i]; };
      L.flip = () => { dir = -dir; };
      L.shake = () => { for (let i = 0; i < n; i++) { px[i] += (rnd() - 0.5) * 12; py[i] += (rnd() - 0.5) * 12; } };
      const pa = e => { const [a, b] = at(stage, e); return Math.atan2(b - CY, a - CX); };
      stage.addEventListener('pointerdown', e => { down = true; last = pa(e); dragA = 0; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => {
        if (!down) return;
        const a = pa(e); let da = a - last; last = a;
        if (da > Math.PI) da -= 6.2832; else if (da < -Math.PI) da += 6.2832;
        dragA += da;
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const step = () => {
        const G = L.p.gravity * STEP * STEP, turn = w * STEP;
        ang += turn;
        for (let i = 0; i < n; i++) {
          let vx = (x[i] - px[i]) * 0.997, vy = (y[i] - py[i]) * 0.997 + G;
          const s = Math.hypot(vx, vy);
          if (s > 10) { vx *= 10 / s; vy *= 10 / s; }
          px[i] = x[i]; py[i] = y[i]; x[i] += vx; y[i] += vy;
        }
        for (let it = 0; it < 3; it++) {
          for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
              const ex = x[j] - x[i], ey = y[j] - y[i], m = rr[i] + rr[j], d2 = ex * ex + ey * ey;
              if (d2 >= m * m) continue;
              const d = Math.sqrt(d2) || 0.01, k = (m - d) * 0.5 / d;
              x[i] -= ex * k; y[i] -= ey * k; x[j] += ex * k; y[j] += ey * k;
            }
            for (let p = 0; p < NP; p++) {
              const a = ang + p * 6.2832 / NP, qx = CX + Math.cos(a) * (R - PR + 2), qy = CY + Math.sin(a) * (R - PR + 2);
              const ex = x[i] - qx, ey = y[i] - qy, m = PR + rr[i], d2 = ex * ex + ey * ey;
              if (d2 < m * m) { const d = Math.sqrt(d2) || 0.01, k = (m - d) / d; x[i] += ex * k; y[i] += ey * k; }
            }
            const ex = x[i] - CX, ey = y[i] - CY, lim = R - rr[i] - 2, d = Math.hypot(ex, ey);
            if (d > lim) {
              const k = lim / d;
              // the wall drags the ball along a little, so the pile climbs with the drum
              x[i] = CX + ex * k - ey * k * turn * 0.12; y[i] = CY + ey * k + ex * k * turn * 0.12;
            }
          }
        }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        size += (L.p.size - size) * Math.min(1, d * 6);
        const want = Math.min(MAX, L.p.balls | 0);
        if (n > want) n = want;
        for (let k = 0; k < 4 && n < want; k++) { drop(n); n++; }
        for (let i = 0; i < n; i++) rr[i] = rb[i] * size;
        if (down) { w += (Math.max(-14, Math.min(14, dragA / Math.max(d, 0.004))) - w) * Math.min(1, d * 18); dragA = 0; }
        else w += (L.p.speed * dir - w) * Math.min(1, d * 0.9);
        acc += d;
        let guard = 0;
        while (acc >= STEP && guard < 6) { step(); acc -= STEP; guard++; }
        if (guard === 6) acc = 0;

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.globalAlpha = 0.55; g.beginPath(); g.arc(CX, CY, R, 0, 6.2832); g.fill(); g.globalAlpha = 1;
        g.fillStyle = C.amber; g.beginPath();
        for (let p = 0; p < NP; p++) { const a = ang + p * 6.2832 / NP, qx = CX + Math.cos(a) * (R - PR + 2), qy = CY + Math.sin(a) * (R - PR + 2); g.moveTo(qx + PR, qy); g.arc(qx, qy, PR, 0, 6.2832); }
        g.fill();
        g.lineWidth = 1.2; g.strokeStyle = C.bg;
        for (let c = 0; c < 6; c++) {
          g.fillStyle = cols[c]; g.beginPath();
          for (let i = c; i < n; i += 6) { g.moveTo(x[i] + rr[i], y[i]); g.arc(x[i], y[i], rr[i], 0, 6.2832); }
          g.fill(); g.stroke();
        }
        g.fillStyle = C.cream; g.globalAlpha = 0.45; g.beginPath();
        for (let i = 0; i < n; i++) { const r = rr[i]; g.moveTo(x[i] - r * 0.1, y[i] - r * 0.36); g.arc(x[i] - r * 0.32, y[i] - r * 0.36, r * 0.22, 0, 6.2832); }
        g.fill(); g.globalAlpha = 1;
        g.strokeStyle = C.cream; g.lineWidth = 4; g.beginPath(); g.arc(CX, CY, R, 0, 6.2832); g.stroke();
        g.lineWidth = 2; g.globalAlpha = 0.7; g.beginPath();
        for (let k = 0; k < 20; k++) { const a = ang + k * 6.2832 / 20, c = Math.cos(a), s = Math.sin(a); g.moveTo(CX + c * (R + 4), CY + s * (R + 4)); g.lineTo(CX + c * (R + 12), CY + s * (R + 12)); }
        g.stroke();
        g.globalAlpha = 0.55; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('drag to spin', 14, 26); g.fillText('the drum', 14, 48); g.globalAlpha = 1;
      };
    },
  });
})();
