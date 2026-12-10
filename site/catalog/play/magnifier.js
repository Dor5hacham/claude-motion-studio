/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground magnifier toy: a brass loupe with a fisheye bulge that you drag over a busy tiny night town to find hidden details (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, S = 3, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4lens-tiny-town', title: 'Loupe over a tiny town', aka: 'magnifying glass hunt, fisheye loupe, hidden object game, I spy magnifier, miniature town zoom',
    tool: 'Canvas 2D + offscreen canvas', runs: 'CPU',
    notice: 'A busy little night town with cars, boats, birds and a balloon, and a brass magnifying glass that drifts over it by itself. The town is drawn at triple size on an offscreen canvas, and the lens redraws it in thin rings that zoom more toward the center, which gives the fisheye bulge. Drag or hover the glass to hunt for seven secret details that are too small to see without it.',
    use: 'hidden object games, product detail zooms, playful landing pages',
    params: [
      { key: 'zoom', label: 'Zoom', min: 1.5, max: 6, step: 0.1, value: 3.4 },
      { key: 'size', label: 'Lens size', min: 40, max: 120, step: 1, value: 80 },
      { key: 'bulge', label: 'Fisheye bulge', min: 0, max: 1, step: 0.05, value: 0.7 },
      { key: 'speed', label: 'Town speed', min: 0, max: 2, step: 0.05, value: 1 },
    ],
    prompt: 'A brass magnifying glass of size {size} with zoom {zoom} and fisheye bulge {bulge} drifting over a busy miniature night town with cars, boats, birds and a hot air balloon moving at speed {speed}, tiny hidden details (a cat on a roof, a note in a window, a UFO, ants on the sidewalk) only readable through the lens, rim highlight and soft shadow, flat vector style in cream, amber, coral, cyan and violet on a near-black background.',
    controls: [{ label: 'Hide them again', fn: L => { if (L.reset) L.reset(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const r = EX.rng(11);
      const bg = document.createElement('canvas'); bg.width = W * S; bg.height = H * S;
      const off = document.createElement('canvas'); off.width = W * S; off.height = H * S;
      const b = bg.getContext('2d'), o = off.getContext('2d');
      b.setTransform(S, 0, 0, S, 0, 0);
      // static layer: sky, moon, hills, houses, road, river bank
      const sky = b.createLinearGradient(0, 0, 0, 260); sky.addColorStop(0, '#07071a'); sky.addColorStop(1, C.navy);
      b.fillStyle = sky; b.fillRect(0, 0, W, 260);
      for (let i = 0; i < 160; i++) { b.globalAlpha = 0.25 + r() * 0.6; b.fillStyle = C.cream; b.fillRect(r() * W, r() * 190, 0.6 + r() * 0.8, 0.6 + r() * 0.8); }
      b.globalAlpha = 1;
      const MX = 585, MY = 58;
      b.fillStyle = C.cream; b.beginPath(); b.arc(MX, MY, 24, 0, TAU); b.fill();
      b.fillStyle = '#d9d0c0'; for (let i = 0; i < 6; i++) { b.beginPath(); b.arc(MX - 14 + r() * 26, MY - 14 + r() * 26, 1.5 + r() * 3, 0, TAU); b.fill(); }
      // man in the moon (hidden 1)
      b.fillStyle = '#3a3550'; b.beginPath(); b.arc(MX - 1.2, MY - 0.8, 0.45, 0, TAU); b.arc(MX + 1.2, MY - 0.8, 0.45, 0, TAU); b.fill();
      b.strokeStyle = '#3a3550'; b.lineWidth = 0.35; b.beginPath(); b.arc(MX, MY + 0.2, 1.4, 0.3, Math.PI - 0.3); b.stroke();
      b.fillStyle = '#2a2550'; b.beginPath(); b.moveTo(0, 230);
      for (let x = 0; x <= W; x += 20) b.lineTo(x, 200 - Math.sin(x * 0.012) * 18 - Math.sin(x * 0.031 + 1) * 8);
      b.lineTo(W, 260); b.lineTo(0, 260); b.fill();
      const houseCols = ['#3b2f6b', '#5a2f4a', '#2c3f5e', '#4a3a2a', '#3f2a5a'], roofCols = [C.coral, C.violet, '#a8402a', '#55408f'];
      /** @type {number[][]} */
      const houses = [];
      let hx = 6;
      while (hx < W - 10) {
        const w = 18 + r() * 20, h = 24 + r() * 46, top = 258 - h, col = houseCols[(r() * 5) | 0], rc = roofCols[(r() * 4) | 0];
        b.fillStyle = col; b.fillRect(hx, top, w, h);
        b.fillStyle = rc; b.beginPath(); b.moveTo(hx - 2, top); b.lineTo(hx + w / 2, top - 9 - r() * 6); b.lineTo(hx + w + 2, top); b.fill();
        for (let wy = top + 5; wy < 250; wy += 9) for (let wx = hx + 3; wx < hx + w - 5; wx += 7) {
          b.fillStyle = r() < 0.55 ? C.amber : '#1a1830'; b.globalAlpha = 0.85; b.fillRect(wx, wy, 3.4, 4.4); b.globalAlpha = 1;
        }
        houses.push([hx, top, w, h]);
        hx += w + 2 + r() * 4;
      }
      // a note in a window (hidden 2)
      const nh = houses[Math.min(12, houses.length - 1)], NX = nh[0] + nh[2] / 2, NY = nh[1] + 10;
      b.fillStyle = C.cream; b.fillRect(NX - 3.2, NY - 2.2, 6.4, 4.4);
      b.fillStyle = C.coral; b.font = 'bold 2.6px system-ui, sans-serif'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText('hi!', NX, NY + 0.1);
      // road, sidewalk, street lamps
      b.fillStyle = '#16151f'; b.fillRect(0, 258, W, 26);
      b.fillStyle = C.amber; b.globalAlpha = 0.7; for (let x = 4; x < W; x += 18) b.fillRect(x, 270.6, 8, 0.8); b.globalAlpha = 1;
      b.fillStyle = '#5b5868'; b.fillRect(0, 284, W, 8);
      for (let x = 30; x < W; x += 80) {
        b.fillStyle = '#8a8698'; b.fillRect(x, 238, 1.2, 20);
        const lg = b.createRadialGradient(x + 0.6, 238, 0, x + 0.6, 238, 14); lg.addColorStop(0, 'rgba(255,176,32,0.45)'); lg.addColorStop(1, 'rgba(255,176,32,0)');
        b.fillStyle = lg; b.fillRect(x - 14, 224, 30, 30); b.fillStyle = C.amber; b.fillRect(x - 1, 237, 3.2, 1.6);
      }
      const river = b.createLinearGradient(0, 292, 0, H); river.addColorStop(0, '#13304a'); river.addColorStop(1, '#08101e');
      b.fillStyle = river; b.fillRect(0, 292, W, H - 292);
      // dynamic content
      const houseCat = houses[Math.min(5, houses.length - 1)];
      const catX = houseCat[0] + houseCat[2] / 2, catY = houseCat[1] - 4;
      const cars = [];
      for (let i = 0; i < 9; i++) cars.push({ x: r() * 700, lane: i % 2, v: 18 + r() * 22, w: 9 + r() * 6, col: [C.coral, C.cyan, C.amber, C.violet, C.green, C.cream][i % 6] });
      const clouds = [];
      for (let i = 0; i < 5; i++) clouds.push({ x: r() * 760, y: 30 + r() * 110, s: 10 + r() * 14, v: 3 + r() * 4 });
      const names = ['the man in the moon', 'a note in a window', 'a cat on a roof', 'a tiny UFO', 'ants on parade', 'a jumping fish', 'a waving pilot'];
      const found = new Float32Array(7).fill(-1);
      const hxs = new Float32Array(7), hys = new Float32Array(7);
      let st = 0, time = 0, lx = 320, ly = 180, vx = 0, tx = 320, ty = 180, lastIn = -9, lastFound = -1, lastName = '', doneAt = -1;
      L.reset = () => { found.fill(-1); doneAt = -1; lastFound = -1; };
      const move = e => { const [x, y] = at(stage, e); tx = x; ty = y; lastIn = time; };
      stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); move(e); });
      stage.addEventListener('pointermove', move);

      const drawTown = () => {
        o.setTransform(1, 0, 0, 1, 0, 0); o.drawImage(bg, 0, 0); o.setTransform(S, 0, 0, S, 0, 0);
        o.fillStyle = C.cream;
        for (const c of clouds) {
          const x = ((c.x + st * c.v) % 760) - 60;
          o.globalAlpha = 0.09; o.beginPath(); o.arc(x, c.y, c.s, 0, TAU); o.arc(x + c.s, c.y + 3, c.s * 0.8, 0, TAU); o.arc(x - c.s, c.y + 4, c.s * 0.7, 0, TAU); o.fill();
        }
        o.globalAlpha = 1;
        // tiny UFO (hidden 4)
        const ux = ((st * 9 + 100) % 720) - 40, uy = 44 + Math.sin(st * 2) * 2;
        o.fillStyle = C.green; o.globalAlpha = 0.3; o.beginPath(); o.moveTo(ux - 0.6, uy); o.lineTo(ux + 0.6, uy); o.lineTo(ux + 2.4, uy + 7); o.lineTo(ux - 2.4, uy + 7); o.fill();
        o.globalAlpha = 1; o.fillStyle = C.cream; o.beginPath(); o.arc(ux, uy - 0.5, 0.9, Math.PI, 0); o.fill();
        o.fillStyle = C.cyan; o.beginPath(); o.ellipse(ux, uy, 2.4, 0.7, 0, 0, TAU); o.fill();
        o.fillStyle = C.amber; for (let k = -1; k <= 1; k++) o.fillRect(ux + k * 1.2 - 0.2, uy - 0.1, 0.4, 0.4);
        hxs[3] = ux; hys[3] = uy;
        // birds
        o.strokeStyle = C.cream; o.lineWidth = 0.8; o.globalAlpha = 0.6;
        for (let i = 0; i < 5; i++) {
          const bx = W + 40 - ((st * (16 + i * 3) + i * 140) % (W + 80)), by = 80 + i * 13 + Math.sin(st + i) * 4, f = Math.sin(st * 9 + i) * 2;
          o.beginPath(); o.moveTo(bx - 3, by - f); o.lineTo(bx, by); o.lineTo(bx + 3, by - f); o.stroke();
        }
        o.globalAlpha = 1;
        // hot air balloon with a waving pilot (hidden 7)
        const bx = 200 + 110 * Math.sin(st * 0.11), by = 108 + 10 * Math.sin(st * 0.4);
        o.strokeStyle = '#8a7a60'; o.lineWidth = 0.35; o.beginPath(); o.moveTo(bx - 9, by + 10); o.lineTo(bx - 2.4, by + 21); o.moveTo(bx + 9, by + 10); o.lineTo(bx + 2.4, by + 21); o.stroke();
        o.fillStyle = C.coral; o.beginPath(); o.arc(bx, by, 16, 0, TAU); o.fill();
        o.fillStyle = C.amber; o.beginPath(); o.ellipse(bx, by, 5, 16, 0, 0, TAU); o.fill();
        o.fillStyle = C.coral; o.beginPath(); o.ellipse(bx, by, 1.8, 16, 0, 0, TAU); o.fill();
        o.fillStyle = '#8a5a2a'; o.fillRect(bx - 2.6, by + 21, 5.2, 3.6);
        o.fillStyle = C.cream; o.beginPath(); o.arc(bx, by + 20.2, 0.7, 0, TAU); o.fill();
        const wa = -1.2 + Math.sin(time * 8) * 0.6;
        o.strokeStyle = C.cream; o.lineWidth = 0.35; o.beginPath(); o.moveTo(bx + 0.4, by + 20.9); o.lineTo(bx + 0.4 + Math.cos(wa) * 1.6, by + 20.9 + Math.sin(wa) * 1.6); o.stroke();
        hxs[6] = bx; hys[6] = by + 21;
        // cat on a roof (hidden 3)
        o.fillStyle = '#0b0b10'; o.beginPath(); o.ellipse(catX, catY + 1.2, 1.5, 1, 0, 0, TAU); o.arc(catX + 1.3, catY, 0.8, 0, TAU); o.fill();
        o.beginPath(); o.moveTo(catX + 0.8, catY - 0.5); o.lineTo(catX + 0.9, catY - 1.4); o.lineTo(catX + 1.3, catY - 0.7); o.lineTo(catX + 1.8, catY - 1.4); o.lineTo(catX + 1.9, catY - 0.5); o.fill();
        o.strokeStyle = '#0b0b10'; o.lineWidth = 0.4; o.beginPath(); o.moveTo(catX - 1.4, catY + 1.4);
        o.quadraticCurveTo(catX - 3, catY + Math.sin(time * 3) * 1.5, catX - 2.6 + Math.sin(time * 3), catY - 1.5); o.stroke();
        o.fillStyle = C.amber; o.fillRect(catX + 1, catY - 0.2, 0.25, 0.25); o.fillRect(catX + 1.5, catY - 0.2, 0.25, 0.25);
        hxs[2] = catX; hys[2] = catY;
        // cars
        for (const c of cars) {
          const dir = c.lane ? -1 : 1, y = c.lane ? 275 : 263;
          const x = dir > 0 ? ((c.x + st * c.v) % 720) - 40 : 680 - ((c.x + st * c.v) % 720);
          o.fillStyle = c.col; o.fillRect(x - c.w / 2, y, c.w, 5); o.fillRect(x - c.w / 4, y - 2.4, c.w / 2, 2.6);
          o.fillStyle = '#0b0b10'; o.beginPath(); o.arc(x - c.w / 3, y + 5, 1.2, 0, TAU); o.arc(x + c.w / 3, y + 5, 1.2, 0, TAU); o.fill();
          o.fillStyle = C.cream; o.fillRect(x + dir * c.w / 2 - (dir > 0 ? 1 : 0), y + 1, 1, 1.4);
          o.globalAlpha = 0.18; o.fillStyle = C.amber; o.beginPath(); o.moveTo(x + dir * c.w / 2, y + 1.6); o.lineTo(x + dir * (c.w / 2 + 16), y - 2); o.lineTo(x + dir * (c.w / 2 + 16), y + 6); o.fill(); o.globalAlpha = 1;
        }
        // ants on parade (hidden 5)
        o.fillStyle = '#0b0b10';
        for (let i = 0; i < 8; i++) {
          const ax = ((st * 7 + 60) % 680) - 20 - i * 1.7, ay = 288 + Math.sin(st * 20 + i) * 0.15;
          o.fillRect(ax - 0.5, ay - 0.2, 1, 0.45); o.fillRect(ax + 0.55, ay - 0.25, 0.4, 0.5);
        }
        o.fillStyle = C.green; o.fillRect(((st * 7 + 60) % 680) - 19, 287.2, 0.8, 0.6);
        hxs[4] = ((st * 7 + 60) % 680) - 26; hys[4] = 288;
        // river ripples and boats
        o.strokeStyle = C.cream;
        for (let i = 0; i < 40; i++) {
          const y = 298 + (i * 37 % 60), x = (i * 97 + st * (6 + (i % 3) * 3)) % 680 - 20, l = 4 + (i % 5) * 2;
          o.globalAlpha = 0.12 + 0.08 * Math.sin(time * 2 + i); o.lineWidth = 0.6; o.beginPath(); o.moveTo(x, y); o.lineTo(x + l, y); o.stroke();
        }
        o.globalAlpha = 1;
        for (let i = 0; i < 2; i++) {
          const x = i ? 640 - ((st * 6 + 200) % 720) + 40 : ((st * 5) % 720) - 40, y = 318 + i * 18 + Math.sin(time * 1.4 + i) * 0.8;
          o.fillStyle = '#8a5a2a'; o.beginPath(); o.moveTo(x - 10, y); o.lineTo(x + 10, y); o.lineTo(x + 7, y + 4); o.lineTo(x - 7, y + 4); o.fill();
          o.fillStyle = C.cream; o.beginPath(); o.moveTo(x, y - 1); o.lineTo(x, y - 15); o.lineTo(x + 8, y - 1); o.fill();
        }
        // jumping fish (hidden 6)
        const p = (st % 2.4) / 2.4;
        if (p < 0.5) {
          const q = p / 0.5, fx = 468 + q * 12, fy = 310 - Math.sin(q * Math.PI) * 9, ang = Math.cos(q * Math.PI) * -0.9;
          o.save(); o.translate(fx, fy); o.rotate(ang); o.fillStyle = C.amber;
          o.beginPath(); o.ellipse(0, 0, 1.6, 0.7, 0, 0, TAU); o.fill(); o.beginPath(); o.moveTo(-1.3, 0); o.lineTo(-2.4, -0.8); o.lineTo(-2.4, 0.8); o.fill();
          o.restore();
        }
        hxs[5] = 474; hys[5] = 305;
        hxs[0] = MX; hys[0] = MY; hxs[1] = NX; hys[1] = NY;
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; st += d * L.p.speed;
        const R = L.p.size, Z = L.p.zoom, B = L.p.bulge;
        drawTown();
        // lens motion: follow the pointer, or wander when idle
        const idle = time - lastIn > 2.5;
        if (idle) { tx = 320 + 250 * Math.sin(time * 0.23); ty = 170 + 110 * Math.sin(time * 0.37 + 1); }
        const k = 1 - Math.exp(-d * (idle ? 2.5 : 12));
        const nx = lx + (tx - lx) * k; vx = vx * 0.85 + (nx - lx) / Math.max(d, 1e-3) * 0.15; lx = nx; ly += (ty - ly) * k;
        // hidden details found when near the lens center at real zoom
        if (Z >= 2.2 && !idle) for (let i = 0; i < 7; i++) {
          if (found[i] < 0 && Math.hypot(hxs[i] - lx, hys[i] - ly) < Math.max(14, R * 0.35)) { found[i] = time; lastFound = time; lastName = names[i]; }
        }
        let nf = 0; for (let i = 0; i < 7; i++) if (found[i] >= 0) nf++;
        if (nf === 7 && doneAt < 0) doneAt = time;
        if (doneAt >= 0 && time - doneAt > 6) L.reset();
        g.drawImage(off, 0, 0, W, H);
        // found markers in the scene
        g.lineWidth = 1.5;
        for (let i = 0; i < 7; i++) if (found[i] >= 0) {
          g.strokeStyle = C.cyan; g.globalAlpha = 0.5 + 0.3 * Math.sin(time * 4 + i);
          g.beginPath(); g.arc(hxs[i], hys[i], 7 + Math.max(0, 1 - (time - found[i]) * 2) * 20, 0, TAU); g.stroke();
        }
        g.globalAlpha = 1;
        // dim outside the lens
        g.fillStyle = 'rgba(11,11,16,0.3)'; g.beginPath(); g.rect(0, 0, W, H); g.arc(lx, ly, R + 4, 0, TAU); g.fill('evenodd');
        // shadow and handle
        const ha = 0.85 + Math.max(-0.5, Math.min(0.5, vx * 0.0015));
        const hc = Math.cos(ha), hs = Math.sin(ha);
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(lx + 7, ly + 10, R + 6, 0, TAU); g.fill();
        g.save(); g.translate(lx + hc * (R + 4), ly + hs * (R + 4)); g.rotate(ha);
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(6, 4, 74, 14);
        g.fillStyle = C.amber; g.fillRect(0, -6, 16, 12);
        g.fillStyle = '#6a3a1c'; g.beginPath(); g.moveTo(14, -7); g.lineTo(76, -6); g.arc(76, 0, 6, -Math.PI / 2, Math.PI / 2); g.lineTo(14, 7); g.fill();
        g.fillStyle = C.coral; g.globalAlpha = 0.5; g.fillRect(18, -5, 54, 2.5); g.globalAlpha = 1;
        g.restore();
        // magnified view in rings: more zoom toward the center gives the bulge
        g.fillStyle = C.bg; g.beginPath(); g.arc(lx, ly, R, 0, TAU); g.fill();
        const N = B > 0 ? 22 : 1;
        for (let i = 0; i < N; i++) {
          const rr = R * (1 - i / N), u = rr / R;
          const z = Z * (1 - B) + B * (1 + (Z - 1) * (1 - u * u));
          const sw = rr / z;
          g.save(); g.beginPath(); g.arc(lx, ly, rr, 0, TAU); g.clip();
          g.drawImage(off, (lx - sw) * S, (ly - sw) * S, 2 * sw * S, 2 * sw * S, lx - rr, ly - rr, 2 * rr, 2 * rr);
          g.restore();
        }
        // glass shading, rim and highlights
        const eg = g.createRadialGradient(lx, ly, R * 0.6, lx, ly, R);
        eg.addColorStop(0, 'rgba(43,196,230,0)'); eg.addColorStop(0.8, 'rgba(43,196,230,0.06)'); eg.addColorStop(1, 'rgba(11,11,16,0.55)');
        g.fillStyle = eg; g.beginPath(); g.arc(lx, ly, R, 0, TAU); g.fill();
        const rim = g.createLinearGradient(lx - R, ly - R, lx + R, ly + R);
        rim.addColorStop(0, '#ffe2a0'); rim.addColorStop(0.45, C.amber); rim.addColorStop(1, '#6a3a10');
        g.strokeStyle = rim; g.lineWidth = 8; g.beginPath(); g.arc(lx, ly, R + 4, 0, TAU); g.stroke();
        g.strokeStyle = C.cream; g.lineWidth = 1; g.globalAlpha = 0.5; g.beginPath(); g.arc(lx, ly, R + 0.5, 0, TAU); g.stroke();
        g.lineWidth = 3; g.globalAlpha = 0.45; g.beginPath(); g.arc(lx, ly, R - 6, 3.5, 4.5); g.stroke();
        g.globalAlpha = 0.16; g.fillStyle = C.cream; g.beginPath(); g.ellipse(lx - R * 0.38, ly - R * 0.42, R * 0.32, R * 0.13, -0.7, 0, TAU); g.fill();
        g.globalAlpha = 1;
        // score and messages
        g.font = '600 19px system-ui, sans-serif'; g.textBaseline = 'top'; g.textAlign = 'right';
        g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = C.bg;
        const score = nf === 7 ? 'all 7 found!' : nf + ' of 7 found';
        g.strokeText(score, W - 14, 12); g.fillStyle = nf === 7 ? C.green : C.cream; g.fillText(score, W - 14, 12);
        if (lastFound >= 0 && time - lastFound < 2.5) {
          g.textAlign = 'left'; g.fillStyle = C.amber; g.globalAlpha = Math.min(1, (2.5 - (time - lastFound)) * 2);
          g.strokeText('found ' + lastName, 14, 12); g.fillText('found ' + lastName, 14, 12); g.globalAlpha = 1;
        }
        if (Z < 2.2) { g.textAlign = 'center'; g.fillStyle = C.coral; g.font = '600 15px system-ui, sans-serif'; g.fillText('zoom past 2.2 to spot things', lx, Math.min(H - 60, ly + R + 12)); }
        hint(g, 'drag the magnifying glass: 7 secrets hide in the town');
      };
    },
  });
})();
