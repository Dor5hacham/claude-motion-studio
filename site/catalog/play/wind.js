/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground wind toys: a kite you fly by pulling its line, a bunch of helium balloons on strings you drag and let go, and a pinwheel meadow you blow on (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4wind-kite', title: 'Kite on a line you pull', aka: 'kite flying toy, gusty wind, tail ribbon, line tension, pull to climb',
    tool: 'Canvas 2D + point physics + Verlet tail', runs: 'CPU',
    notice: 'A diamond kite rides a gusty wind on a sagging line, and its ribbon tail whips behind it. The kite feels drag from the air moving past it, so when you pull the line fast the air speed goes up and the kite climbs. Drag the handle anywhere to fly it; yank it away from the kite to make it shoot up, or let the line go slack and watch it dive.',
    use: 'playful hero sections, loading screens, wind and physics explainers',
    params: [
      { key: 'wind', label: 'Wind', min: 0, max: 1, step: 0.05, value: 0.55 },
      { key: 'gust', label: 'Gustiness', min: 0, max: 1, step: 0.05, value: 0.5 },
      { key: 'line', label: 'Line length', min: 120, max: 330, step: 5, value: 240, unit: ' px' },
      { key: 'tail', label: 'Tail bows', min: 4, max: 24, step: 1, value: 14 },
    ],
    prompt: 'A coral diamond kite flying on a sagging cream line of {line}, wind strength {wind} with gustiness {gust}, a long ribbon tail with {tail} bows whipping behind it, the kite climbs when the line is pulled fast and dives when it goes slack, drifting wind streaks, flat vector style on a near-black background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MT = 25;
      const tx = new Float32Array(MT), ty = new Float32Array(MT), tox = new Float32Array(MT), toy = new Float32Array(MT), tvx = new Float32Array(MT), tvy = new Float32Array(MT);
      const SN = 40;
      const sx = new Float32Array(SN), sy = new Float32Array(SN), sl = new Float32Array(SN);
      for (let i = 0; i < SN; i++) { sx[i] = Math.random() * W; sy[i] = Math.random() * (H - 40); sl[i] = 20 + Math.random() * 50; }
      let hx = 130, hy = 320, kx = 360, ky = 120, vx = 0, vy = 0, ang = 0, down = false, time = 0, gustV = 0;
      let phx = hx, phy = hy;
      const cap = (v) => Math.max(-1200, Math.min(1200, v));
      for (let i = 0; i < MT; i++) { tx[i] = kx; ty[i] = ky + i * 9; tox[i] = tx[i]; toy[i] = ty[i]; }
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); hx = x; hy = y; down = true; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { if (!down) return; const [x, y] = at(stage, e); hx = x; hy = y; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        // after a drag the handle glides back to its idle path instead of jumping there
        if (!down) { const e = Math.min(1, d * 1.5); hx += (130 + Math.sin(time * 0.5) * 50 - hx) * e; hy += (318 + Math.sin(time * 0.9) * 6 - hy) * e; }
        const hvx = d > 0 ? cap((hx - phx) / d) : 0, hvy = d > 0 ? cap((hy - phy) / d) : 0; phx = hx; phy = hy;
        const gust = L.p.gust * (Math.sin(time * 1.3) * 0.6 + Math.sin(time * 3.7 + 1) * 0.4) * (0.5 + 0.5 * Math.sin(time * 0.31));
        gustV = gust;
        const wind = 40 + L.p.wind * 260 * (1 + gust);
        // air speed seen by the kite
        const ax = wind - vx, ay = -vy;
        const aspd = Math.hypot(ax, ay);
        vx += ax * 1.6 * d; vy += ay * 1.6 * d;
        vy -= aspd * 2.1 * d;   // lift grows with air speed
        vy += 160 * d;          // gravity
        kx += vx * d; ky += vy * d;
        // line constraint
        const len = L.p.line;
        let dx = kx - hx, dy = ky - hy, dist = Math.hypot(dx, dy) || 1;
        let taut = 0;
        if (dist > len) {
          const nx = dx / dist, ny = dy / dist;
          kx = hx + nx * len; ky = hy + ny * len;
          const rv = (vx - hvx) * nx + (vy - hvy) * ny;
          if (rv > 0) { vx -= rv * nx; vy -= rv * ny; }
          // pulling the handle away gives a burst of air speed, which turns into climb
          const pull = -((hvx) * nx + (hvy) * ny);
          if (pull > 0 && kx > hx + 10) vy -= Math.min(pull, 900) * 0.9 * d * 4;
          taut = 1; dx = kx - hx; dy = ky - hy; dist = len;
        }
        if (ky < 18) { ky = 18; if (vy < 0) vy *= -0.3; }
        if (ky > H - 20) { ky = H - 20; if (vy > 0) vy *= -0.3; vx *= 0.8; }
        if (kx < 18) { kx = 18; vx = Math.abs(vx) * 0.3; }
        if (kx > W - 18) { kx = W - 18; vx = -Math.abs(vx) * 0.3; }
        const target = (Math.atan2(dy, dx) + Math.PI / 2) * 0.6 + Math.sin(time * 6) * 0.08 * (0.3 + L.p.gust);
        ang += (target - ang) * Math.min(1, d * 6);
        // tail Verlet
        const n = L.p.tail | 0;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const bx = kx - sa * 28, by = ky + ca * 28;
        tx[0] = bx; ty[0] = by;
        const seg = 9;
        for (let i = 1; i <= n; i++) {
          // air drag pulls each node toward the wind velocity, plus a travelling flutter wave
          const awy = Math.sin(time * 8 - i * 0.6) * wind * 0.45;
          tvx[i] += (wind - tvx[i]) * 5 * d; tvy[i] += ((awy - tvy[i]) * 5 + 120) * d;
          tox[i] = tx[i]; toy[i] = ty[i]; tx[i] += tvx[i] * d; ty[i] += tvy[i] * d;
        }
        for (let it = 0; it < 6; it++) {
          for (let i = 1; i <= n; i++) {
            const ex = tx[i] - tx[i - 1], ey = ty[i] - ty[i - 1], l = Math.hypot(ex, ey) || 1, k = (l - seg) / l;
            if (i === 1) { tx[i] -= ex * k; ty[i] -= ey * k; }
            else { tx[i] -= ex * k * 0.5; ty[i] -= ey * k * 0.5; tx[i - 1] += ex * k * 0.5; ty[i - 1] += ey * k * 0.5; }
          }
        }
        if (d > 0) for (let i = 1; i <= n; i++) { tvx[i] = (tx[i] - tox[i]) / d; tvy[i] = (ty[i] - toy[i]) / d; }
        // unused nodes wait at the tail end, so a longer tail grows out smoothly
        for (let i = n + 1; i < MT; i++) { tx[i] = tx[n]; ty[i] = ty[n]; tvx[i] = tvx[n]; tvy[i] = tvy[n]; }
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.strokeStyle = C.cyan; g.lineWidth = 1.5;
        for (let i = 0; i < SN; i++) {
          sx[i] += (wind * (0.8 + (i % 5) * 0.12)) * d;
          if (sx[i] > W + 60) { sx[i] = -sl[i]; sy[i] = Math.random() * (H - 40); }
          g.globalAlpha = 0.12 + 0.12 * Math.max(0, gustV);
          g.beginPath(); g.moveTo(sx[i], sy[i]); g.lineTo(sx[i] + sl[i] * (0.6 + L.p.wind), sy[i]); g.stroke();
        }
        g.globalAlpha = 1;
        // ground
        g.fillStyle = C.navy; g.fillRect(0, H - 8, W, 8);
        // line with sag when slack
        const slack = Math.max(0, 1 - dist / len);
        const mx = (hx + kx) / 2, my = (hy + ky) / 2 + (taut ? 6 : 6 + slack * 120);
        g.strokeStyle = C.cream; g.globalAlpha = 0.8; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(mx, my, kx, ky); g.stroke(); g.globalAlpha = 1;
        // tail
        g.strokeStyle = C.amber; g.lineWidth = 2;
        g.beginPath(); g.moveTo(tx[0], ty[0]); for (let i = 1; i <= n; i++) g.lineTo(tx[i], ty[i]); g.stroke();
        for (let i = 2; i <= n; i += 2) {
          g.fillStyle = (i / 2) % 2 ? C.coral : C.violet;
          g.save(); g.translate(tx[i], ty[i]); g.rotate(Math.atan2(ty[i] - ty[i - 1], tx[i] - tx[i - 1]));
          g.beginPath(); g.moveTo(0, 0); g.lineTo(-4, -6); g.lineTo(4, -6); g.closePath(); g.moveTo(0, 0); g.lineTo(-4, 6); g.lineTo(4, 6); g.closePath(); g.fill();
          g.restore();
        }
        // kite
        g.save(); g.translate(kx, ky); g.rotate(ang);
        g.fillStyle = C.coral; g.beginPath(); g.moveTo(0, -30); g.lineTo(22, -6); g.lineTo(0, 28); g.closePath(); g.fill();
        g.fillStyle = C.amber; g.beginPath(); g.moveTo(0, -30); g.lineTo(-22, -6); g.lineTo(0, 28); g.closePath(); g.fill();
        g.strokeStyle = C.navy; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -30); g.lineTo(0, 28); g.moveTo(-22, -6); g.lineTo(22, -6); g.stroke();
        g.restore();
        // handle
        g.fillStyle = C.cream; g.beginPath(); g.arc(hx, hy, down ? 9 : 7, 0, Math.PI * 2); g.fill();
        g.strokeStyle = C.coral; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 13, 0, Math.PI * 2); g.stroke();
        hint(g, 'drag the handle to fly the kite');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4wind-balloons', title: 'Balloon bunch on strings', aka: 'helium balloons, bunch of balloons, string physics, pop to release, buoyant cluster',
    tool: 'Canvas 2D + Verlet strings + circle collisions', runs: 'CPU',
    notice: 'A bunch of helium balloons floats on strings tied to one knot, bumping and squeezing against each other in a breeze. Each string is a short Verlet chain, the balloon at its end pulls up with buoyancy, and the balloons push each other apart as circles. Drag the knot to swing the whole bunch around, and click a balloon to snip its string and let it float away; a new one is tied on soon after.',
    use: 'party and celebration screens, success states, playful hero sections',
    params: [
      { key: 'count', label: 'Balloons', min: 3, max: 14, step: 1, value: 8 },
      { key: 'lift', label: 'Lift', min: 0.3, max: 1.5, step: 0.05, value: 0.8 },
      { key: 'wind', label: 'Breeze', min: 0, max: 1, step: 0.05, value: 0.35 },
    ],
    prompt: 'A bunch of {count} shiny helium balloons in coral, amber, cyan, violet and green on cream strings tied to one knot, lift {lift}, a breeze of {wind} making them bump and squeeze together, one string snipped and a balloon floating away, soft highlights, flat vector style on a near-black background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MB = 14, S = 9, NP = MB * S;
      const px = new Float32Array(NP), py = new Float32Array(NP), ox = new Float32Array(NP), oy = new Float32Array(NP);
      const free = new Uint8Array(MB), rad = new Float32Array(MB), back = new Float32Array(MB), seg = new Float32Array(MB);
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.green];
      let kx = 320, ky = 300, down = false, time = 0, grabK = false;
      const tie = (b) => {
        free[b] = 0; rad[b] = 17 + ((b * 7) % 5) * 2.2; seg[b] = 11 + ((b * 5) % 7) * 2.6; back[b] = 0;
        const a = -Math.PI / 2 + (b / MB - 0.5) * 1.6;
        for (let s = 0; s < S; s++) { const i = b * S + s; px[i] = kx + Math.cos(a) * s * seg[b] * 0.8; py[i] = ky + Math.sin(a) * s * seg[b] * 0.8 + 40; ox[i] = px[i]; oy[i] = py[i]; }
      };
      for (let b = 0; b < MB; b++) tie(b);
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); stage.setPointerCapture(e.pointerId); down = true; grabK = true;
        const n = L.p.count | 0;
        for (let b = 0; b < n; b++) {
          if (free[b]) continue;
          const i = b * S + S - 1;
          if ((px[i] - x) ** 2 + (py[i] - y) ** 2 < rad[b] * rad[b]) { free[b] = 1; grabK = false; break; }
        }
        if (grabK) { kx = x; ky = y; }
      });
      stage.addEventListener('pointermove', e => { if (!down || !grabK) return; const [x, y] = at(stage, e); kx = x; ky = Math.max(60, y); });
      const up = () => { down = false; grabK = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        const n = L.p.count | 0;
        if (!down) { kx += (320 + Math.sin(time * 0.6) * 120 - kx) * Math.min(1, d * 2); ky += (300 + Math.sin(time * 1.1) * 15 - ky) * Math.min(1, d * 2); }
        const breeze = L.p.wind * (120 + 100 * Math.sin(time * 0.9) + 60 * Math.sin(time * 2.3));
        const up2 = L.p.lift * 650;
        for (let b = 0; b < n; b++) {
          if (free[b]) { back[b] += d; if (back[b] > 2 && py[b * S + S - 1] < -60) tie(b); else if (back[b] > 7) tie(b); }
          for (let s = 0; s < S; s++) {
            const i = b * S + s;
            if (s === 0 && !free[b]) { px[i] = kx; py[i] = ky; ox[i] = kx; oy[i] = ky; continue; }
            const top = s === S - 1;
            const fy = top ? -up2 : 5, fx = top ? breeze : breeze * 0.2;
            const nx = px[i] + (px[i] - ox[i]) * 0.97 + fx * d * d, ny = py[i] + (py[i] - oy[i]) * 0.97 + fy * d * d;
            ox[i] = px[i]; oy[i] = py[i]; px[i] = nx; py[i] = ny;
          }
        }
        for (let it = 0; it < 8; it++) {
          for (let b = 0; b < n; b++) {
            for (let s = 1; s < S; s++) {
              const i = b * S + s, j = i - 1;
              const ex = px[i] - px[j], ey = py[i] - py[j], l = Math.hypot(ex, ey) || 1, k = (l - seg[b]) / l;
              if (s === 1 && !free[b]) { px[i] -= ex * k; py[i] -= ey * k; }
              else { const wi = s === S - 1 ? 0.3 : 0.5; px[i] -= ex * k * wi; py[i] -= ey * k * wi; px[j] += ex * k * (1 - wi); py[j] += ey * k * (1 - wi); }
            }
          }
          for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
            const i = a * S + S - 1, j = b * S + S - 1;
            const ex = px[j] - px[i], ey = py[j] - py[i], l = Math.hypot(ex, ey) || 1, m = rad[a] + rad[b] - 2;
            if (l < m) { const k = (m - l) / l * 0.5; px[i] -= ex * k; py[i] -= ey * k; px[j] += ex * k; py[j] += ey * k; }
          }
          for (let b = 0; b < n; b++) {
            const i = b * S + S - 1;
            if (px[i] < rad[b]) px[i] = rad[b];
            if (px[i] > W - rad[b]) px[i] = W - rad[b];
            if (!free[b] && py[i] < rad[b] + 4) py[i] = rad[b] + 4;
          }
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.strokeStyle = C.cream; g.lineWidth = 1.2; g.globalAlpha = 0.7;
        for (let b = 0; b < n; b++) {
          g.beginPath(); g.moveTo(px[b * S], py[b * S]);
          for (let s = 1; s < S; s++) g.lineTo(px[b * S + s], py[b * S + s] + (s === S - 1 ? rad[b] * 0.9 : 0));
          g.stroke();
        }
        g.globalAlpha = 1;
        for (let b = 0; b < n; b++) {
          const i = b * S + S - 1, r = rad[b];
          const tilt = Math.atan2(px[i] - px[i - 1], -(py[i] - py[i - 1])) * 0.5;
          g.save(); g.translate(px[i], py[i]); g.rotate(tilt);
          g.fillStyle = cols[b % cols.length];
          g.beginPath(); g.ellipse(0, 0, r * 0.88, r, 0, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.moveTo(-4, r * 0.95); g.lineTo(4, r * 0.95); g.lineTo(0, r * 0.95 - 5); g.closePath(); g.moveTo(-4, r + 4); g.lineTo(4, r + 4); g.lineTo(0, r - 1); g.fill();
          g.fillStyle = C.cream; g.globalAlpha = 0.45;
          g.beginPath(); g.ellipse(-r * 0.35, -r * 0.4, r * 0.16, r * 0.28, -0.5, 0, Math.PI * 2); g.fill();
          g.globalAlpha = 1; g.restore();
        }
        g.fillStyle = C.cream; g.beginPath(); g.arc(kx, ky, down && grabK ? 8 : 6, 0, Math.PI * 2); g.fill();
        hint(g, 'drag the knot, click a balloon to let it go');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4wind-pinwheels', title: 'Pinwheel meadow you blow on', aka: 'pinwheel field, paper windmills, pointer wind, spin up and coast, gust wave',
    tool: 'Canvas 2D + wind field from pointer velocity', runs: 'CPU',
    notice: 'A meadow of paper pinwheels on sticks turns slowly in a breeze that rolls across the field in waves. Your pointer is a gust: its speed is stamped into a coarse wind grid that spreads and fades, and each pinwheel spins up from the wind at its hub, then coasts down with friction. Swipe fast across the field to set a whole row whirring, or hold still over one to watch it slow.',
    use: 'playful hero sections, hover effects, wind and flow explainers',
    params: [
      { key: 'count', label: 'Pinwheels per row', min: 5, max: 14, step: 1, value: 9 },
      { key: 'breeze', label: 'Breeze', min: 0, max: 1, step: 0.05, value: 0.3 },
      { key: 'friction', label: 'Friction', min: 0.2, max: 3, step: 0.1, value: 1 },
    ],
    prompt: 'A meadow of paper pinwheels on thin sticks, {count} per row in three rows, a rolling breeze of {breeze} turning them in waves, a fast swipe sets a whole row whirring and they coast down with friction {friction}, four-blade pinwheels in coral, amber, cyan, violet and green, flat vector style on a near-black background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const GX = 32, GY = 18, CW = W / GX, CH = H / GY;
      let wf = new Float32Array(GX * GY), wt = new Float32Array(GX * GY);
      const MP = 14 * 3;
      const rot = new Float32Array(MP), spin = new Float32Array(MP);
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.green];
      let lx = -1, ly = -1, time = 0;
      const blow = e => {
        const [x, y] = at(stage, e);
        if (lx >= 0) {
          const sp = Math.min(60, Math.hypot(x - lx, y - ly));
          const gx = Math.max(1, Math.min(GX - 2, (x / CW) | 0)), gy = Math.max(1, Math.min(GY - 2, (y / CH) | 0));
          for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) wf[(gy + j) * GX + gx + i] += sp * (i === 0 && j === 0 ? 1 : 0.5);
        }
        lx = x; ly = y;
      };
      stage.addEventListener('pointermove', blow);
      stage.addEventListener('pointerdown', e => { lx = -1; blow(e); });
      stage.addEventListener('pointerleave', () => { lx = -1; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        // spread and fade the wind grid
        const fade = Math.exp(-d * 2.2);
        for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) {
          const k = y * GX + x;
          const l = x > 0 ? wf[k - 1] : wf[k], r = x < GX - 1 ? wf[k + 1] : wf[k], u = y > 0 ? wf[k - GX] : wf[k], dn = y < GY - 1 ? wf[k + GX] : wf[k];
          wt[k] = (wf[k] * 0.6 + (l + r + u + dn) * 0.1) * fade;
        }
        const tmp = wf; wf = wt; wt = tmp;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, H - 34, W, 34);
        const n = L.p.count | 0;
        const fr = L.p.friction;
        for (let row = 0; row < 3; row++) {
          const baseY = 120 + row * 85, r = 20 + row * 5, stick = 70 - row * 8;
          for (let c = 0; c < n; c++) {
            const idx = row * 14 + c;
            const x = (c + 0.5 + (row % 2) * 0.3) * (W / (n + 0.3)), y = baseY - stick + Math.sin(time * 1.5 + c) * 2;
            const gx = Math.max(0, Math.min(GX - 1, (x / CW) | 0)), gy = Math.max(0, Math.min(GY - 1, (y / CH) | 0));
            const wave = L.p.breeze * (0.6 + 0.4 * Math.sin(x * 0.012 - time * 1.4)) * 6;
            const push = wf[gy * GX + gx] * 0.9 + wave;
            spin[idx] = Math.min(20, spin[idx] + (push - spin[idx] * fr) * d * 3);
            rot[idx] += spin[idx] * d;
            g.strokeStyle = C.cream; g.globalAlpha = 0.5; g.lineWidth = 2;
            g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + stick); g.stroke(); g.globalAlpha = 1;
            g.save(); g.translate(x, y); g.rotate(rot[idx]);
            for (let b = 0; b < 4; b++) {
              g.fillStyle = cols[(c + b + row) % cols.length];
              g.beginPath(); g.moveTo(0, 0); g.lineTo(r, 0); g.lineTo(r * 0.15, -r * 0.85); g.closePath(); g.fill();
              g.fillStyle = C.bg; g.globalAlpha = 0.25;
              g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.15, -r * 0.85); g.lineTo(r * 0.5, -r * 0.4); g.closePath(); g.fill(); g.globalAlpha = 1;
              g.rotate(Math.PI / 2);
            }
            g.restore();
            g.fillStyle = C.cream; g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill();
          }
        }
        hint(g, 'swipe fast across the pinwheels');
      };
    },
  });
})();
