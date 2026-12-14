/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground portal toys: a linked portal pair that throws balls back out with their momentum, two lens portals that show each other's side of the world, and a ring of portals that passes balls round in an endless loop (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 12); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4portal-linked-pair', title: 'Linked portal pair', aka: 'portal physics, momentum through portals, teleport balls, wormhole pair, speedy thing goes in', tool: 'Canvas 2D + vector frame transform', runs: 'CPU',
    notice: 'Balls pour from a spout, fall into a cyan portal and fly out of the coral one with the same speed relative to the portal mouth. Each crossing maps the ball into the entry portal frame, mirrors it and maps it out of the exit frame, so a floor portal under a ceiling portal makes an endless fall. Drag a portal middle to move it, drag its end knob to turn it, and click empty space to drop extra balls.',
    use: 'game mechanic prototypes, physics explainers, playful loading screens',
    params: [
      { key: 'rate', label: 'Balls per second', min: 0, max: 30, step: 1, value: 8 },
      { key: 'grav', label: 'Gravity', min: 100, max: 1400, step: 10, value: 600 },
      { key: 'size', label: 'Portal size', unit: ' px', min: 50, max: 160, step: 2, value: 96 },
      { key: 'bounce', label: 'Wall bounce', min: 0, max: 0.95, step: 0.05, value: 0.6 },
    ],
    prompt: 'Two linked portals drawn as glowing cyan and coral ellipses on a near-black stage, {rate} balls per second pour from a spout under gravity {grav}, fall into one portal and shoot out of the other keeping their speed relative to the portal mouth, portals {size} wide, walls bounce {bounce}, flat vector style with motion trails.',
    controls: [
      { label: 'Endless fall setup', fn: L => { if (L.fall) L.fall(); } },
      { label: 'Burst of balls', fn: L => { if (L.burst) L.burst(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const N = 500, R = 5, VMAX = 1500;
      const x = new Float32Array(N), y = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), life = new Float32Array(N), hue = new Uint8Array(N), cool = new Float32Array(N);
      let head = 0, acc = 0, time = 0, drag = -1, dragMode = 0, flash0 = 0, flash1 = 0;
      const P = [{ x: 250, y: 330, a: -Math.PI / 2, col: C.cyan }, { x: 600, y: 140, a: Math.PI, col: C.coral }];
      const COLS = [C.cream, C.amber, C.violet, C.green];
      const spawn = (sx, sy, svx, svy) => { const i = head; head = (head + 1) % N; x[i] = sx; y[i] = sy; vx[i] = svx; vy[i] = svy; life[i] = 14; hue[i] = (Math.random() * 4) | 0; cool[i] = 0; };
      L.fall = () => { P[0].x = 330; P[0].y = 336; P[0].a = -Math.PI / 2; P[1].x = 330; P[1].y = 24; P[1].a = Math.PI / 2; };
      L.burst = () => { for (let k = 0; k < 40; k++) spawn(60 + Math.random() * 40, 40, 60 + Math.random() * 160, Math.random() * 40); };
      stage.addEventListener('pointerdown', e => {
        const [px, py] = at(stage, e);
        stage.setPointerCapture(e.pointerId);
        const h = L.p.size / 2;
        drag = -1;
        for (let k = 0; k < 2; k++) {
          const p = P[k], tx = -Math.sin(p.a), ty = Math.cos(p.a);
          const ex = p.x + tx * h, ey = p.y + ty * h;
          if ((px - ex) ** 2 + (py - ey) ** 2 < 18 * 18) { drag = k; dragMode = 1; break; }
          if ((px - p.x) ** 2 + (py - p.y) ** 2 < (h * 0.8) ** 2) { drag = k; dragMode = 0; }
        }
        if (drag < 0) for (let k = 0; k < 8; k++) spawn(px + (Math.random() - 0.5) * 10, py + (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 120, -Math.random() * 80);
      });
      stage.addEventListener('pointermove', e => {
        if (drag < 0) return;
        const [px, py] = at(stage, e), p = P[drag];
        if (dragMode === 0) { p.x = Math.max(20, Math.min(W - 20, px)); p.y = Math.max(20, Math.min(H - 20, py)); }
        else p.a = Math.atan2(py - p.y, px - p.x) - Math.PI / 2;
      });
      const end = () => { drag = -1; };
      stage.addEventListener('pointerup', end);
      stage.addEventListener('pointercancel', end);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const h = L.p.size / 2, gr = L.p.grav, bo = L.p.bounce;
        acc += d * L.p.rate;
        while (acc >= 1) { acc -= 1; spawn(70 + Math.random() * 20, 34, 90 + Math.random() * 60, 0); }
        const n0x = Math.cos(P[0].a), n0y = Math.sin(P[0].a), n1x = Math.cos(P[1].a), n1y = Math.sin(P[1].a);
        for (let i = 0; i < N; i++) {
          if (life[i] <= 0) continue;
          life[i] -= d; cool[i] -= d;
          vy[i] += gr * d;
          const sp = Math.hypot(vx[i], vy[i]); if (sp > VMAX) { vx[i] *= VMAX / sp; vy[i] *= VMAX / sp; }
          const ox = x[i], oy = y[i];
          x[i] += vx[i] * d; y[i] += vy[i] * d;
          if (cool[i] <= 0) for (let k = 0; k < 2; k++) {
            const p = P[k], q = P[1 - k];
            const nx = k ? n1x : n0x, ny = k ? n1y : n0y, mx = k ? n0x : n1x, my = k ? n0y : n1y;
            const tx = -ny, ty = nx, ux = -my, uy = mx;
            const dOld = (ox - p.x) * nx + (oy - p.y) * ny, dNew = (x[i] - p.x) * nx + (y[i] - p.y) * ny;
            if (dOld >= 0 && dNew < 0) {
              const s = (x[i] - p.x) * tx + (y[i] - p.y) * ty;
              if (Math.abs(s) < h) {
                const vn = vx[i] * nx + vy[i] * ny, vt = vx[i] * tx + vy[i] * ty;
                x[i] = q.x - s * ux + mx * (R + 1); y[i] = q.y - s * uy + my * (R + 1);
                vx[i] = -vn * mx - vt * ux; vy[i] = -vn * my - vt * uy;
                cool[i] = 0.03;
                if (k) flash0 = 1; else flash1 = 1;
                if (k) flash1 = Math.max(flash1, 0.6); else flash0 = Math.max(flash0, 0.6);
                break;
              }
            }
          }
          if (x[i] < R) { x[i] = R; vx[i] = Math.abs(vx[i]) * bo; }
          if (x[i] > W - R) { x[i] = W - R; vx[i] = -Math.abs(vx[i]) * bo; }
          if (y[i] < R) { y[i] = R; vy[i] = Math.abs(vy[i]) * bo; }
          if (y[i] > H - R) { y[i] = H - R; vy[i] = -Math.abs(vy[i]) * bo; vx[i] *= 0.98; if (Math.abs(vy[i]) < 30) life[i] = Math.min(life[i], 1.2); }
        }
        flash0 *= Math.exp(-d * 6); flash1 *= Math.exp(-d * 6);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(52, 20, 56, 14); g.fillRect(48, 16, 8, 22);
        g.lineCap = 'round';
        for (let i = 0; i < N; i++) {
          if (life[i] <= 0) continue;
          const a = Math.min(1, life[i]);
          g.globalAlpha = 0.35 * a; g.strokeStyle = COLS[hue[i]]; g.lineWidth = R * 1.4;
          g.beginPath(); g.moveTo(x[i], y[i]); g.lineTo(x[i] - vx[i] * 0.03, y[i] - vy[i] * 0.03); g.stroke();
          g.globalAlpha = a; g.fillStyle = COLS[hue[i]];
          g.beginPath(); g.arc(x[i], y[i], R, 0, Math.PI * 2); g.fill();
        }
        g.globalAlpha = 1;
        for (let k = 0; k < 2; k++) {
          const p = P[k], f = k ? flash1 : flash0;
          g.save(); g.translate(p.x, p.y); g.rotate(p.a);
          g.globalAlpha = 0.18 + 0.3 * f; g.fillStyle = p.col;
          g.beginPath(); g.ellipse(-6, 0, 14 + 10 * f, h, 0, 0, Math.PI * 2); g.fill();
          g.globalAlpha = 1; g.strokeStyle = p.col; g.lineWidth = 4 + 3 * f;
          g.beginPath(); g.ellipse(0, 0, 7 + 2 * Math.sin(time * 6 + k), h, 0, 0, Math.PI * 2); g.stroke();
          g.globalAlpha = 0.6; g.lineWidth = 2;
          g.beginPath(); g.moveTo(10, 0); g.lineTo(26, 0); g.lineTo(20, -5); g.moveTo(26, 0); g.lineTo(20, 5); g.stroke();
          g.globalAlpha = 1; g.fillStyle = C.cream;
          g.beginPath(); g.arc(0, h, 6, 0, Math.PI * 2); g.fill();
          g.restore();
        }
        hint(g, 'drag portals, turn one by its knob, click to drop balls');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4portal-lens-pair', title: 'Two windows into each other', aka: 'see-through portal, clipped portal view, linked lens windows, view through a wormhole, render the other side', tool: 'Canvas 2D clip + transform', runs: 'CPU',
    notice: 'Two round windows float over a world of drifting creatures, and each one shows what is at the other window, so a creature can swim into one and appear in the other. Each window clips a circle and draws the whole world again, moved, turned and scaled so the far window lands at its center. Drag either window across the scene and watch the view slide, and tap empty space to scare the creatures.',
    use: 'portal and camera explainers, magnifier effects, playful hero sections',
    params: [
      { key: 'radius', label: 'Window size', unit: ' px', min: 40, max: 120, step: 2, value: 74 },
      { key: 'zoom', label: 'View zoom', min: 0.5, max: 2.5, step: 0.05, value: 1.3 },
      { key: 'spin', label: 'View spin', min: -1, max: 1, step: 0.05, value: 0.25 },
      { key: 'count', label: 'Creatures', min: 5, max: 60, step: 1, value: 30 },
    ],
    prompt: 'Two linked round portal windows of radius {radius} floating over a dark stage full of drifting fish-like shapes, each window shows the other side of the world clipped inside its ring at zoom {zoom}, the view turning at spin {spin}, {count} creatures swimming between amber, violet and green zones, cyan and coral rings, flat vector style.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const M = 60;
      const fx = new Float32Array(M), fy = new Float32Array(M), fa = new Float32Array(M), fs = new Float32Array(M), fk = new Uint8Array(M);
      for (let i = 0; i < M; i++) { fx[i] = Math.random() * W; fy[i] = Math.random() * H; fa[i] = Math.random() * 6.28; fs[i] = 30 + Math.random() * 50; fk[i] = i % 3; }
      const KC = [C.amber, C.violet, C.green];
      const P = [{ x: 170, y: 170, col: C.cyan }, { x: 470, y: 190, col: C.coral }];
      let drag = -1, time = 0, sx = -999, sy = -999, scare = 0;
      stage.addEventListener('pointerdown', e => {
        const [px, py] = at(stage, e);
        stage.setPointerCapture(e.pointerId);
        drag = -1;
        const r = L.p.radius;
        for (let k = 0; k < 2; k++) if ((px - P[k].x) ** 2 + (py - P[k].y) ** 2 < r * r) drag = k;
        if (drag < 0) { sx = px; sy = py; scare = 1; }
      });
      stage.addEventListener('pointermove', e => {
        if (drag < 0) return;
        const [px, py] = at(stage, e);
        P[drag].x = Math.max(0, Math.min(W, px)); P[drag].y = Math.max(0, Math.min(H, py));
      });
      const end = () => { drag = -1; };
      stage.addEventListener('pointerup', end);
      stage.addEventListener('pointercancel', end);
      const world = n => {
        g.fillStyle = C.bg; g.fillRect(-W, -H, 3 * W, 3 * H);
        g.globalAlpha = 0.16;
        for (let o = -W; o <= W; o += W) {
          g.fillStyle = C.amber; g.fillRect(o, -H, W / 3, 3 * H);
          g.fillStyle = C.violet; g.fillRect(o + W / 3, -H, W / 3, 3 * H);
          g.fillStyle = C.green; g.fillRect(o + 2 * W / 3, -H, W / 3, 3 * H);
        }
        g.globalAlpha = 0.5; g.strokeStyle = C.navy; g.lineWidth = 1.5;
        g.beginPath();
        for (let gx = -W; gx <= 2 * W; gx += 40) { g.moveTo(gx, -H); g.lineTo(gx, 2 * H); }
        for (let gy = -H; gy <= 2 * H; gy += 40) { g.moveTo(-W, gy); g.lineTo(2 * W, gy); }
        g.stroke();
        g.globalAlpha = 1;
        for (let i = 0; i < n; i++) {
          const c = Math.cos(fa[i]), s = Math.sin(fa[i]), wig = Math.sin(time * 9 + i) * 0.5;
          g.fillStyle = KC[fk[i]];
          g.beginPath(); g.ellipse(fx[i], fy[i], 11, 6, fa[i], 0, Math.PI * 2); g.fill();
          const tx = fx[i] - c * 10, ty = fy[i] - s * 10, b = fa[i] + Math.PI + wig;
          g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + Math.cos(b - 0.5) * 10, ty + Math.sin(b - 0.5) * 10); g.lineTo(tx + Math.cos(b + 0.5) * 10, ty + Math.sin(b + 0.5) * 10); g.fill();
          g.fillStyle = C.bg; g.beginPath(); g.arc(fx[i] + c * 5 - s * 2, fy[i] + s * 5 + c * 2, 1.6, 0, Math.PI * 2); g.fill();
        }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; scare *= Math.exp(-d * 2);
        const n = L.p.count | 0, r = L.p.radius, z = L.p.zoom;
        for (let i = 0; i < n; i++) {
          fa[i] += Math.sin(time * 0.7 + i * 1.7) * d * 0.9;
          let sp = fs[i];
          if (scare > 0.05) {
            const dx = fx[i] - sx, dy = fy[i] - sy, dd = dx * dx + dy * dy;
            if (dd < 160 * 160) { const want = Math.atan2(dy, dx); let da = want - fa[i]; da = Math.atan2(Math.sin(da), Math.cos(da)); fa[i] += da * Math.min(1, d * 8); sp += 220 * scare; }
          }
          fx[i] += Math.cos(fa[i]) * sp * d; fy[i] += Math.sin(fa[i]) * sp * d;
          if (fx[i] < -15) fx[i] += W + 30; if (fx[i] > W + 15) fx[i] -= W + 30;
          if (fy[i] < -15) fy[i] += H + 30; if (fy[i] > H + 15) fy[i] -= H + 30;
        }
        world(n);
        for (let k = 0; k < 2; k++) {
          const p = P[k], q = P[1 - k], rot = time * L.p.spin * (k ? -1 : 1);
          g.save();
          g.beginPath(); g.arc(p.x, p.y, r, 0, Math.PI * 2); g.clip();
          g.translate(p.x, p.y); g.rotate(rot); g.scale(z, z); g.translate(-q.x, -q.y);
          world(n);
          g.restore();
          g.save(); g.translate(p.x, p.y);
          g.globalAlpha = 0.25; g.strokeStyle = p.col; g.lineWidth = 14;
          g.beginPath(); g.arc(0, 0, r + 4, 0, Math.PI * 2); g.stroke();
          g.globalAlpha = 1; g.lineWidth = 4;
          g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
          g.rotate(rot); g.lineWidth = 2; g.globalAlpha = 0.7;
          for (let j = 0; j < 4; j++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(r - 8, 0); g.lineTo(r + 2, 0); g.stroke(); }
          g.restore();
        }
        g.globalAlpha = 1;
        if (scare > 0.05) { g.globalAlpha = scare * 0.6; g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy, 160 * (1 - scare) + 10, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
        hint(g, 'drag a window, tap empty space to scare the fish');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4portal-ring-loop', title: 'Ring of portals', aka: 'portal ring, endless portal loop, star polygon trails, teleport chain, perpetual motion toy', tool: 'Canvas 2D + vector frame transform', runs: 'CPU',
    notice: 'Portals sit around a circle facing its center, and each one sends a ball out of the portal a few steps further round, so the balls loop forever and their trails weave star patterns. Every crossing maps the ball into the entry portal frame and out of the exit frame, so its angle to the mouth is kept. Press and drag to aim, then let go to launch a new ball.',
    use: 'loading animations, generative backgrounds, game mechanic prototypes',
    params: [
      { key: 'n', label: 'Portals', min: 3, max: 12, step: 1, value: 7 },
      { key: 'step', label: 'Exit step', min: 1, max: 5, step: 1, value: 2 },
      { key: 'speed', label: 'Ball speed', min: 60, max: 600, step: 10, value: 260 },
      { key: 'trail', label: 'Trail length', min: 4, max: 60, step: 1, value: 30 },
    ],
    prompt: 'A ring of {n} glowing portals around a circle on a near-black stage, each portal sends balls out of the portal {step} places further round, balls fly at {speed} px per second and loop forever, trails {trail} points long weave a star polygon, cyan, coral, amber and violet, flat vector style.',
    controls: [{ label: 'Clear balls', fn: L => { if (L.clear) L.clear(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const B = 24, T = 60, CX = W / 2, CY = H / 2 - 6, RR = 150, HW = 34;
      const x = new Float32Array(B), y = new Float32Array(B), vx = new Float32Array(B), vy = new Float32Array(B), on = new Uint8Array(B), cool = new Float32Array(B);
      const tx = new Float32Array(B * T), ty = new Float32Array(B * T), th = new Int16Array(B), tl = new Int16Array(B);
      const COLS = [C.cyan, C.coral, C.amber, C.violet, C.green, C.cream];
      const glow = new Float32Array(12);
      let head = 0, down = false, ax = 0, ay = 0, bx = 0, by = 0, time = 0, samp = 0;
      const launch = (sx, sy, dx, dy) => {
        const i = head; head = (head + 1) % B;
        const m = Math.hypot(dx, dy) || 1, sp = L.p.speed, r0 = Math.hypot(sx - CX, sy - CY);
        if (r0 > RR - 12) { sx = CX + (sx - CX) * (RR - 12) / r0; sy = CY + (sy - CY) * (RR - 12) / r0; }
        x[i] = sx; y[i] = sy; vx[i] = dx / m * sp; vy[i] = dy / m * sp; on[i] = 1; cool[i] = 0; th[i] = 0; tl[i] = 0;
      };
      L.clear = () => { on.fill(0); };
      launch(CX - 40, CY + 20, 1, -0.35);
      launch(CX + 30, CY - 30, -0.4, 1);
      launch(CX, CY + 40, 0.8, 0.6);
      stage.addEventListener('pointerdown', e => { [ax, ay] = at(stage, e); bx = ax; by = ay; down = true; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { if (down) [bx, by] = at(stage, e); });
      const up = () => {
        if (!down) return; down = false;
        const dx = bx - ax, dy = by - ay;
        if (dx * dx + dy * dy > 64) launch(ax, ay, dx, dy); else launch(ax, ay, Math.cos(time * 3), Math.sin(time * 3));
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const push = i => { const k = i * T + th[i]; tx[k] = x[i]; ty[k] = y[i]; th[i] = (th[i] + 1) % T; if (tl[i] < T) tl[i]++; };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const n = L.p.n | 0, st = (L.p.step | 0) % n || 1, sp = L.p.speed, trail = L.p.trail | 0;
        for (let k = 0; k < n; k++) glow[k] *= Math.exp(-d * 5);
        samp += d; const rec = samp >= 1 / 30; if (rec) samp = 0;
        for (let i = 0; i < B; i++) {
          if (!on[i]) continue;
          const m = Math.hypot(vx[i], vy[i]) || 1; vx[i] *= sp / m; vy[i] *= sp / m;
          cool[i] -= d;
          const ox = x[i], oy = y[i];
          x[i] += vx[i] * d; y[i] += vy[i] * d;
          const r = Math.hypot(x[i] - CX, y[i] - CY);
          if (r > RR && cool[i] <= 0 && Math.hypot(ox - CX, oy - CY) <= RR) {
            const ang = Math.atan2(y[i] - CY, x[i] - CX), seg = Math.PI * 2 / n;
            const k = ((Math.round(ang / seg) % n) + n) % n, pa = k * seg;
            const px = CX + Math.cos(pa) * RR, py = CY + Math.sin(pa) * RR;
            const nx = -Math.cos(pa), ny = -Math.sin(pa), tX = -ny, tY = nx;
            const s = (x[i] - px) * tX + (y[i] - py) * tY;
            if (Math.abs(s) < HW) {
              const j = (k + st) % n, qa = j * seg, qx = CX + Math.cos(qa) * RR, qy = CY + Math.sin(qa) * RR;
              const mx = -Math.cos(qa), my = -Math.sin(qa), ux = -my, uy = mx;
              const vn = vx[i] * nx + vy[i] * ny, vt = vx[i] * tX + vy[i] * tY;
              push(i);
              x[i] = qx - s * ux + mx * 2; y[i] = qy - s * uy + my * 2;
              vx[i] = -vn * mx - vt * ux; vy[i] = -vn * my - vt * uy;
              tx[i * T + th[i]] = NaN; ty[i * T + th[i]] = NaN; th[i] = (th[i] + 1) % T; if (tl[i] < T) tl[i]++;
              cool[i] = 0.05; glow[k] = 1; glow[j] = 1;
            } else {
              const ex = (x[i] - CX) / r, ey = (y[i] - CY) / r, dn = vx[i] * ex + vy[i] * ey;
              if (dn > 0) { vx[i] -= 2 * dn * ex; vy[i] -= 2 * dn * ey; }
              x[i] = ox; y[i] = oy;
            }
          }
          if (Math.hypot(x[i] - CX, y[i] - CY) > RR + 40) on[i] = 0;
          if (rec) push(i);
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.35; g.strokeStyle = C.navy; g.lineWidth = 3;
        g.beginPath(); g.arc(CX, CY, RR, 0, Math.PI * 2); g.stroke();
        g.lineCap = 'round'; g.lineJoin = 'round';
        for (let i = 0; i < B; i++) {
          if (!on[i]) continue;
          const col = COLS[i % COLS.length], cnt = Math.min(tl[i], trail);
          g.strokeStyle = col; g.lineWidth = 2.5;
          let pen = false;
          g.globalAlpha = 0.55; g.beginPath();
          for (let q = cnt; q >= 1; q--) {
            const k = i * T + ((th[i] - q + T) % T), px = tx[k], py = ty[k];
            if (px !== px) { pen = false; continue; }
            if (pen) g.lineTo(px, py); else { g.moveTo(px, py); pen = true; }
          }
          if (pen) g.lineTo(x[i], y[i]);
          g.stroke();
          g.globalAlpha = 1; g.fillStyle = col;
          g.beginPath(); g.arc(x[i], y[i], 5, 0, Math.PI * 2); g.fill();
        }
        for (let k = 0; k < n; k++) {
          const pa = k * Math.PI * 2 / n;
          g.save(); g.translate(CX + Math.cos(pa) * RR, CY + Math.sin(pa) * RR); g.rotate(pa);
          g.globalAlpha = 0.2 + 0.5 * glow[k]; g.fillStyle = k % 2 ? C.coral : C.cyan;
          g.beginPath(); g.ellipse(3, 0, 8 + 8 * glow[k], HW, 0, 0, Math.PI * 2); g.fill();
          g.globalAlpha = 1; g.strokeStyle = k % 2 ? C.coral : C.cyan; g.lineWidth = 3;
          g.beginPath(); g.ellipse(0, 0, 5, HW, 0, 0, Math.PI * 2); g.stroke();
          g.restore();
        }
        if (down) {
          g.globalAlpha = 0.8; g.strokeStyle = C.cream; g.lineWidth = 2; g.setLineDash([6, 6]);
          g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.setLineDash([]);
          g.beginPath(); g.arc(ax, ay, 6, 0, Math.PI * 2); g.stroke();
        }
        g.globalAlpha = 1;
        hint(g, 'drag to aim, let go to launch a ball');
      };
    },
  });
})();
