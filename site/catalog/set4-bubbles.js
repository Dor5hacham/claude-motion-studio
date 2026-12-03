/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Bubble and foam toys for the Playground: blown soap bubbles, a pokeable foam, a fizzy glass and endless bubble wrap (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;

  /** Maps a pointer event to stage pixels. */
  const pt = (stage, e) => {
    const r = stage.getBoundingClientRect();
    return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
  };
  const hint = (g, s, y = H - 14) => {
    g.globalAlpha = 0.55; g.fillStyle = C.cream; g.font = '17px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText(s, 14, y); g.globalAlpha = 1;
  };

  EX.add({
    cat: 'play', id: 'bubble-wand', title: 'Blow soap bubbles', aka: 'bubble wand, soap film, thin-film rainbow, bubble pop, droplets',
    tool: 'Canvas 2D + soft-body bubble physics', runs: 'CPU',
    notice: 'Soap bubbles with a swirling thin-film rainbow drift on the wind, bump into each other and pop into a spray of droplets. Each bubble has a short life, sinks slowly and pops on the floor. Press and drag to blow your own: the drag length sets the size and the release launches it; tap a bubble to pop it.',
    use: 'playful loading screens, kid-friendly game juice, summer and party motion graphics',
    params: [
      { key: 'wind', label: 'Wind', min: -60, max: 60, step: 1, value: 18, unit: ' px/s' },
      { key: 'film', label: 'Film swirl', min: 0, max: 3, step: 0.05, value: 1 },
      { key: 'life', label: 'Bubble life', min: 2, max: 14, step: 0.5, value: 7, unit: ' s' },
    ],
    prompt: 'Soap bubbles blown by dragging from a wand, size set by drag length, each with a swirling thin-film rainbow rim (swirl speed {film}) and a white highlight, drifting on a wind of {wind}, bumping softly into each other, living about {life} before they pop into a spray of falling droplets, on a near-black background.',
    controls: [
      { label: 'Blow a burst', fn: L => L.burst && L.burst() },
      { label: 'Pop all', fn: L => L.popAll && L.popAll() },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const MAXB = 48, MAXD = 900;
      /** @type {{x:number,y:number,vx:number,vy:number,r:number,age:number,life:number,ph:number,held:boolean}[]} */
      const bs = [];
      const dx = new Float32Array(MAXD), dy = new Float32Array(MAXD), dvx = new Float32Array(MAXD), dvy = new Float32Array(MAXD), da = new Float32Array(MAXD), dh = new Float32Array(MAXD);
      let dn = 0, auto = 0.3, idle = 9, time = 0;
      const rnd = EX.rng(11);
      const add = (x, y, r, vx, vy) => {
        if (bs.length >= MAXB) pop(0);
        const b = { x, y, vx, vy, r, age: 0, life: L.p.life * (0.75 + rnd() * 0.5), ph: rnd(), held: false };
        bs.push(b); return b;
      };
      const pop = i => {
        const b = bs[i];
        const n = Math.min(40, 10 + b.r * 0.6 | 0);
        for (let k = 0; k < n && dn < MAXD; k++) {
          const a = k / n * Math.PI * 2 + rnd() * 0.3, s = 60 + rnd() * 120;
          dx[dn] = b.x + Math.cos(a) * b.r; dy[dn] = b.y + Math.sin(a) * b.r;
          dvx[dn] = Math.cos(a) * s + b.vx; dvy[dn] = Math.sin(a) * s + b.vy - 40; da[dn] = 1; dh[dn] = (b.ph * 360 + a * 57) % 360; dn++;
        }
        bs.splice(i, 1);
      };
      L.burst = () => { for (let k = 0; k < 8; k++) add(60 + rnd() * 40, 200 + rnd() * 80, 12 + rnd() * 30, 60 + rnd() * 90, -40 - rnd() * 50); };
      L.popAll = () => { while (bs.length) pop(bs.length - 1); };
      /** @type {null | {x:number,y:number,b:any,mx:number,my:number}} */
      let drag = null;
      stage.addEventListener('pointerdown', e => {
        const [x, y] = pt(stage, e); idle = 0;
        stage.setPointerCapture(e.pointerId);
        drag = { x, y, b: null, mx: x, my: y };
      });
      stage.addEventListener('pointermove', e => {
        if (!drag) return;
        const [x, y] = pt(stage, e); idle = 0;
        drag.mx = x; drag.my = y;
        const len = Math.hypot(x - drag.x, y - drag.y);
        if (!drag.b && len > 8) { drag.b = add(drag.x, drag.y, 6, 0, 0); drag.b.held = true; }
      });
      const up = () => {
        if (!drag) return;
        if (drag.b) {
          const b = drag.b, ax = drag.mx - drag.x, ay = drag.my - drag.y, len = Math.hypot(ax, ay) || 1;
          b.held = false; b.vx = ax / len * 50; b.vy = ay / len * 50; b.age = 0;
        } else {
          for (let i = bs.length - 1; i >= 0; i--) if (Math.hypot(bs[i].x - drag.x, bs[i].y - drag.y) < bs[i].r + 6) { pop(i); break; }
        }
        drag = null;
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      const drawBubble = b => {
        const wob = Math.sin(time * 5 + b.ph * 9) * 0.05;
        const fade = Math.min(1, b.age * 4 + (b.held ? 1 : 0));
        g.save(); g.translate(b.x, b.y); g.scale(1 + wob, 1 - wob);
        const gr = g.createRadialGradient(-b.r * 0.3, -b.r * 0.3, b.r * 0.1, 0, 0, b.r);
        gr.addColorStop(0, 'rgba(255,255,255,0.02)'); gr.addColorStop(0.8, 'rgba(122,92,255,0.06)'); gr.addColorStop(1, 'rgba(43,196,230,0.22)');
        g.globalAlpha = fade; g.fillStyle = gr; g.beginPath(); g.arc(0, 0, b.r, 0, 7); g.fill();
        const seg = 18, spin = time * L.p.film * 1.4 + b.ph * 6;
        g.lineWidth = Math.max(1.5, b.r * 0.07);
        for (let s = 0; s < seg; s++) {
          const a0 = s / seg * Math.PI * 2, a1 = a0 + Math.PI * 2 / seg + 0.02;
          const hue = (200 + 160 * Math.sin(a0 * 2 + spin) + 60 * Math.sin(a0 - spin * 0.7 + b.ph * 3)) % 360;
          g.strokeStyle = `hsla(${hue | 0},90%,68%,0.75)`;
          g.beginPath(); g.arc(0, 0, b.r - g.lineWidth * 0.5, a0, a1); g.stroke();
        }
        g.globalAlpha = 0.85 * fade; g.strokeStyle = '#fff'; g.lineWidth = Math.max(1.5, b.r * 0.08); g.lineCap = 'round';
        g.beginPath(); g.arc(0, 0, b.r * 0.72, Math.PI * 1.1, Math.PI * 1.4); g.stroke();
        g.beginPath(); g.arc(b.r * 0.35, b.r * 0.4, b.r * 0.08, 0, 7); g.fillStyle = '#fff'; g.globalAlpha = 0.4 * fade; g.fill();
        g.restore(); g.globalAlpha = 1;
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; idle += d;
        // the wand on the left blows on its own while nobody plays
        if (idle > 3) {
          auto -= d;
          if (auto <= 0) { auto = 0.9 + rnd() * 0.8; add(78, 236, 14 + rnd() * 30, 70 + rnd() * 60, -30 - rnd() * 40); }
        }
        if (drag && drag.b) {
          const b = drag.b, ax = drag.mx - drag.x, ay = drag.my - drag.y, len = Math.hypot(ax, ay) || 1;
          b.r = Math.min(80, 6 + len * 0.45);
          b.x = drag.x + ax / len * b.r; b.y = drag.y + ay / len * b.r;
        }
        const wind = L.p.wind;
        for (let i = 0; i < bs.length; i++) {
          const b = bs[i];
          if (b.held) continue;
          b.age += d;
          const gust = (EX.noise(time * 0.4, b.ph * 10) - 0.5) * 50;
          b.vx += (wind - b.vx) * 0.6 * d + gust * d;
          b.vy += (14 - 120 / (b.r + 10) - b.vy) * 0.5 * d + (EX.noise(b.ph * 10, time * 0.5) - 0.5) * 40 * d;
          b.x += b.vx * d; b.y += b.vy * d;
          for (let j = i + 1; j < bs.length; j++) {
            const o = bs[j], ex = o.x - b.x, ey = o.y - b.y, dd = Math.hypot(ex, ey), m = b.r + o.r;
            if (dd < m && dd > 0.01) {
              const push = (m - dd) * 0.5, nx = ex / dd, ny = ey / dd;
              const wb = o.held ? 1 : o.r / m, wo = o.held ? 0 : b.r / m;
              b.x -= nx * push * wb * 2; b.y -= ny * push * wb * 2; o.x += nx * push * wo * 2; o.y += ny * push * wo * 2;
              const rv = (o.vx - b.vx) * nx + (o.vy - b.vy) * ny;
              if (rv < 0) { b.vx += nx * rv * 0.8; b.vy += ny * rv * 0.8; if (!o.held) { o.vx -= nx * rv * 0.8; o.vy -= ny * rv * 0.8; } }
            }
          }
          if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy) * 0.5; }
        }
        for (let i = bs.length - 1; i >= 0; i--) {
          const b = bs[i];
          if (b.held) continue;
          if (b.age > b.life || b.y + b.r > H - 2 || b.x < -b.r * 2 - 20 || b.x > W + b.r * 2 + 20) pop(i);
        }
        for (let k = 0; k < dn; k++) {
          dvy[k] += 420 * d; dx[k] += dvx[k] * d; dy[k] += dvy[k] * d; da[k] -= d * 1.4;
          if (da[k] <= 0 || dy[k] > H + 5) { dn--; dx[k] = dx[dn]; dy[k] = dy[dn]; dvx[k] = dvx[dn]; dvy[k] = dvy[dn]; da[k] = da[dn]; dh[k] = dh[dn]; k--; }
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, H - 22, W, 22);
        // wand
        g.strokeStyle = C.amber; g.lineWidth = 4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(30, 330); g.lineTo(62, 256); g.stroke();
        g.lineWidth = 3; g.beginPath(); g.ellipse(70, 240, 11, 16, 0.4, 0, 7); g.stroke();
        for (const b of bs) drawBubble(b);
        for (let k = 0; k < dn; k++) {
          g.globalAlpha = Math.max(0, da[k]); g.fillStyle = `hsl(${dh[k] | 0},85%,72%)`;
          g.fillRect(dx[k] - 1.5, dy[k] - 1.5, 3, 3);
        }
        g.globalAlpha = 1;
        if (drag && drag.b) {
          g.strokeStyle = C.cream; g.globalAlpha = 0.4; g.lineWidth = 2; g.setLineDash([4, 5]);
          g.beginPath(); g.arc(drag.x, drag.y, 8, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        }
        hint(g, 'drag to blow a bubble, tap one to pop it');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'bubble-foam', title: 'Poke the foam', aka: 'soap froth, Plateau borders, power diagram, Lloyd relaxation, foam coarsening, cell packing',
    tool: 'Canvas 2D + weighted Voronoi relaxation', runs: 'CPU',
    notice: 'A wet foam of soap cells that keeps shuffling: each cell is a weighted Voronoi region that slides toward its own centre and grows or shrinks toward its target area. Cells pop now and then and their neighbours swell to fill the hole, just as real froth coarsens. Tap a cell to pop it, or drag through the foam to smear it and watch it relax back.',
    use: 'organic backgrounds, cell and tissue visuals, soap and beer foam motion, relaxing ambient loops',
    params: [
      { key: 'cells', label: 'Cells', min: 20, max: 110, step: 1, value: 60 },
      { key: 'relax', label: 'Relax speed', min: 0.2, max: 4, step: 0.1, value: 1.5 },
      { key: 'wet', label: 'Wall thickness', min: 1, max: 9, step: 0.5, value: 3.5, unit: ' px' },
    ],
    prompt: 'A wet soap foam of {cells} cells as a weighted Voronoi diagram, each cell relaxing toward its centroid at speed {relax} and toward a target area, cream Plateau-border walls {wet} thick, faint thin-film tints inside the cells, cells popping now and then so neighbours swell into the gap, on a near-black background.',
    controls: [{ label: 'Pop ten', fn: L => L.popMany && L.popMany() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const GW = 192, GH = 108, SX = W / GW, SY = H / GH, MAX = 120;
      const sx = new Float32Array(MAX), sy = new Float32Array(MAX), sw = new Float32Array(MAX), sz = new Float32Array(MAX), grow = new Float32Array(MAX);
      const cx = new Float32Array(MAX), cy = new Float32Array(MAX), cn = new Float32Array(MAX), cr = new Float32Array(MAX), cg = new Float32Array(MAX), cb = new Float32Array(MAX), ph = new Float32Array(MAX);
      const off = document.createElement('canvas'); off.width = GW; off.height = GH;
      const og = /** @type {CanvasRenderingContext2D} */ (off.getContext('2d'));
      const img = og.createImageData(GW, GH), px = img.data;
      const rnd = EX.rng(5);
      let n = 0, auto = 1.5, time = 0;
      /** @type {{x:number,y:number,a:number,r:number}[]} */
      const rings = [];
      const tint = k => {
        const hue = rnd() * 6.283;
        cr[k] = 30 + 26 * (0.5 + 0.5 * Math.cos(hue)); cg[k] = 26 + 30 * (0.5 + 0.5 * Math.cos(hue + 2.1)); cb[k] = 46 + 40 * (0.5 + 0.5 * Math.cos(hue + 4.2));
        ph[k] = rnd() * 100;
      };
      const spawn = (x, y, small) => {
        if (n >= MAX) return;
        sx[n] = x; sy[n] = y; sw[n] = 0; sz[n] = 0.4 + rnd() * 1.4; grow[n] = small ? 0.05 : 1; tint(n); n++;
      };
      const kill = k => {
        rings.push({ x: sx[k], y: sy[k], a: 1, r: Math.sqrt(cn[k] * SX * SY / Math.PI) });
        n--;
        sx[k] = sx[n]; sy[k] = sy[n]; sw[k] = sw[n]; sz[k] = sz[n]; grow[k] = grow[n]; cn[k] = cn[n]; cr[k] = cr[n]; cg[k] = cg[n]; cb[k] = cb[n]; ph[k] = ph[n];
      };
      const nearest = (x, y) => {
        let best = -1, bd = 1e18;
        for (let k = 0; k < n; k++) { const ex = x - sx[k], ey = y - sy[k], q = ex * ex + ey * ey - sw[k]; if (q < bd) { bd = q; best = k; } }
        return best;
      };
      for (let k = 0; k < L.p.cells; k++) spawn(rnd() * W, rnd() * H, false);
      L.popMany = () => { for (let k = 0; k < 10 && n > 3; k++) kill(rnd() * n | 0); };
      /** @type {null | {x:number,y:number,moved:number}} */
      let drag = null;
      stage.addEventListener('pointerdown', e => {
        const [x, y] = pt(stage, e); stage.setPointerCapture(e.pointerId); drag = { x, y, moved: 0 };
      });
      stage.addEventListener('pointermove', e => {
        if (!drag) return;
        const [x, y] = pt(stage, e), mx = x - drag.x, my = y - drag.y;
        drag.moved += Math.hypot(mx, my);
        for (let k = 0; k < n; k++) {
          const ex = sx[k] - x, ey = sy[k] - y, f = Math.exp(-(ex * ex + ey * ey) / (2 * 45 * 45));
          sx[k] += mx * f; sy[k] += my * f;
        }
        drag.x = x; drag.y = y;
      });
      const up = () => {
        if (drag && drag.moved < 6 && n > 3) { const k = nearest(drag.x, drag.y); if (k >= 0) kill(k); }
        drag = null;
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        const want = L.p.cells | 0;
        // the foam coarsens on its own: a cell pops, and a new small one is born later
        auto -= d;
        if (auto <= 0 && n > 3) { auto = 1.4 + rnd() * 1.6; kill(rnd() * n | 0); }
        if (n < want && rnd() < d * 3) spawn(rnd() * W, rnd() * H, true);
        while (n > want) kill(rnd() * n | 0);
        cx.fill(0); cy.fill(0); cn.fill(0);
        const wet = L.p.wet;
        for (let j = 0, o = 0; j < GH; j++) {
          const y = (j + 0.5) * SY;
          for (let i = 0; i < GW; i++, o += 4) {
            const x = (i + 0.5) * SX;
            let b1 = 1e18, b2 = 1e18, k1 = 0, k2 = 0;
            for (let k = 0; k < n; k++) {
              const ex = x - sx[k], ey = y - sy[k], q = ex * ex + ey * ey - sw[k];
              if (q < b1) { b2 = b1; k2 = k1; b1 = q; k1 = k; } else if (q < b2) { b2 = q; k2 = k; }
            }
            cx[k1] += x; cy[k1] += y; cn[k1]++;
            const sep = Math.hypot(sx[k1] - sx[k2], sy[k1] - sy[k2]) || 1;
            const dist = (b2 - b1) / (2 * sep);
            const e = Math.max(0, 1 - dist / wet);
            const dome = Math.min(1, Math.sqrt(Math.max(0, (x - sx[k1]) ** 2 + (y - sy[k1]) ** 2)) / 60);
            const sh = 0.55 + 0.6 * dome + 0.25 * Math.sin(ph[k1] + time * 0.8 + x * 0.02);
            px[o] = cr[k1] * sh + (244 - cr[k1] * sh) * e;
            px[o + 1] = cg[k1] * sh + (239 - cg[k1] * sh) * e;
            px[o + 2] = cb[k1] * sh + (230 - cb[k1] * sh) * e;
            px[o + 3] = 255;
          }
        }
        // relax: slide toward the centroid, and adjust each weight toward the target area
        let tot = 0;
        for (let k = 0; k < n; k++) { grow[k] = Math.min(1, grow[k] + d * 0.25); tot += sz[k] * grow[k]; }
        const rate = Math.min(1, L.p.relax * d * 2), cell = SX * SY, area = W * H;
        for (let k = n - 1; k >= 0; k--) {
          if (cn[k] === 0) { sw[k] += 400 * d; if (grow[k] > 0.9) grow[k] = 0.3; continue; }
          sx[k] += (cx[k] / cn[k] - sx[k]) * rate; sy[k] += (cy[k] / cn[k] - sy[k]) * rate;
          const target = area * sz[k] * grow[k] / tot;
          sw[k] += (target - cn[k] * cell) * 0.4 * L.p.relax * d;
          sz[k] = Math.max(0.3, Math.min(2, sz[k] + (EX.noise(ph[k], time * 0.2) - 0.5) * d * 0.6));
        }
        let mean = 0;
        for (let k = 0; k < n; k++) mean += sw[k];
        mean /= Math.max(1, n);
        for (let k = 0; k < n; k++) sw[k] -= mean;
        og.putImageData(img, 0, 0);
        g.imageSmoothingEnabled = true;
        g.drawImage(off, 0, 0, W, H);
        for (let i = rings.length - 1; i >= 0; i--) {
          const r = rings[i];
          r.a -= d * 2.5; r.r += d * 80;
          if (r.a <= 0) { rings.splice(i, 1); continue; }
          g.globalAlpha = r.a * 0.8; g.strokeStyle = C.cream; g.lineWidth = 2;
          g.beginPath(); g.arc(r.x, r.y, r.r, 0, 7); g.stroke();
          g.fillStyle = C.cyan;
          for (let s = 0; s < 8; s++) { const a = s * 0.785 + r.x; g.fillRect(r.x + Math.cos(a) * r.r * 1.3 - 1.5, r.y + Math.sin(a) * r.r * 1.3 - 1.5, 3, 3); }
        }
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(11,11,16,0.6)'; g.fillRect(0, H - 38, 370, 38);
        hint(g, 'tap a cell to pop it, drag to stir the foam');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'bubble-glass', title: 'Tilt a fizzy glass', aka: 'soda bubbles, champagne fizz, nucleation sites, carbonation, beer head, rising bubbles',
    tool: 'Canvas 2D + bubbles in a rotating frame', runs: 'CPU',
    notice: 'Streams of bubbles rise from a few nucleation spots on the glass, grow as they climb, and gather as a foam head that slowly pops away. The glass is a rotating frame but the liquid surface and the rise direction stay level, so tilting it makes the streams slide along the wall. Drag sideways to tilt the glass, and tap to shake it into a burst of fizz.',
    use: 'drink and food ads, product shots, playful idle animations, physics explainers',
    params: [
      { key: 'fizz', label: 'Fizz', min: 5, max: 120, step: 1, value: 45, unit: ' /s' },
      { key: 'size', label: 'Bubble size', min: 1, max: 5, step: 0.1, value: 2.2, unit: ' px' },
      { key: 'head', label: 'Foam life', min: 0.5, max: 8, step: 0.1, value: 3, unit: ' s' },
    ],
    prompt: 'A glass of amber soda you can tilt, streams of bubbles rising straight up from nucleation spots at {fizz}, starting at {size} and growing as they climb, sliding along the tilted wall, gathering as a cream foam head on a level surface where each bubble lasts about {head} before popping, clean flat style on a near-black background.',
    controls: [
      { label: 'Shake', fn: L => L.shake && L.shake() },
      { label: 'Level', fn: L => L.level && L.level() },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const MB = 1400, MF = 420, CX = 320, CY = 200, HW = 82, HH = 128;
      const bx = new Float32Array(MB), by = new Float32Array(MB), br = new Float32Array(MB), bp = new Float32Array(MB);
      const fx = new Float32Array(MF), fy = new Float32Array(MF), fr = new Float32Array(MF), fl = new Float32Array(MF), fa = new Float32Array(MF);
      let nb = 0, nf = 0, ang = 0, target = 0, idle = 9, acc = 0, time = 0, slosh = 0, sv = 0;
      const rnd = EX.rng(3);
      const sites = [[-50, HH - 3], [-12, HH - 3], [30, HH - 3], [-HW + 3, 70], [HW - 3, 40], [58, HH - 3]];
      const toWorld = (lx, ly) => [CX + lx * Math.cos(ang) - ly * Math.sin(ang), CY + lx * Math.sin(ang) + ly * Math.cos(ang)];
      const surface = () => CY - 44 + slosh;
      const addB = (x, y, r) => { if (nb < MB) { bx[nb] = x; by[nb] = y; br[nb] = r; bp[nb] = rnd() * 6.28; nb++; } };
      L.shake = () => {
        sv += 140;
        for (let k = 0; k < 260; k++) { const [x, y] = toWorld((rnd() - 0.5) * 2 * (HW - 8), HH - rnd() * 150); addB(x, y, L.p.size * (0.6 + rnd())); }
      };
      L.level = () => { target = 0; idle = 0; };
      /** @type {null | {x:number,a:number,moved:number}} */
      let drag = null;
      stage.addEventListener('pointerdown', e => {
        const [x] = pt(stage, e); stage.setPointerCapture(e.pointerId); drag = { x, a: target, moved: 0 }; idle = 0;
      });
      stage.addEventListener('pointermove', e => {
        if (!drag) return;
        const [x] = pt(stage, e);
        drag.moved = Math.max(drag.moved, Math.abs(x - drag.x));
        target = Math.max(-0.55, Math.min(0.55, drag.a + (x - drag.x) * 0.006)); idle = 0;
      });
      const up = () => { if (drag && drag.moved < 6) L.shake(); drag = null; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; idle += d;
        if (idle > 3) target = Math.sin(time * 0.5) * 0.35;
        const prev = ang;
        ang += (target - ang) * Math.min(1, d * 6);
        sv += (-(slosh) * 60 - sv * 3) * d - (ang - prev) * 900; slosh += sv * d;
        slosh = Math.max(-14, Math.min(14, slosh));
        const ca = Math.cos(ang), sa = Math.sin(ang), Ls = surface();
        // nucleation: each spot streams bubbles
        acc += L.p.fizz * d;
        while (acc >= 1) { acc--; const s = sites[rnd() * sites.length | 0], [x, y] = toWorld(s[0] + (rnd() - 0.5) * 3, s[1] - 2); addB(x, y, L.p.size * (0.5 + rnd() * 0.4)); }
        for (let k = 0; k < nb; k++) {
          br[k] += d * L.p.size * 0.35;
          by[k] -= (25 + br[k] * 18) * d;
          bx[k] += Math.sin(time * 7 + bp[k]) * 10 * d;
          // keep inside the glass, in its local frame
          let lx = (bx[k] - CX) * ca + (by[k] - CY) * sa, ly = -(bx[k] - CX) * sa + (by[k] - CY) * ca;
          const r = br[k];
          lx = Math.max(-HW + r + 2, Math.min(HW - r - 2, lx)); ly = Math.max(-HH + r, Math.min(HH - r - 2, ly));
          bx[k] = CX + lx * ca - ly * sa; by[k] = CY + lx * sa + ly * ca;
          if (by[k] < Ls + r) {
            if (nf < MF) { fx[nf] = bx[k]; fy[nf] = Ls - 2; fr[nf] = Math.min(9, r * 1.6 + 1.5); fl[nf] = L.p.head * (0.5 + rnd()); fa[nf] = 0; nf++; }
            nb--; bx[k] = bx[nb]; by[k] = by[nb]; br[k] = br[nb]; bp[k] = bp[nb]; k--;
          }
        }
        // foam head: rests on the surface, packs against itself, and pops with age
        for (let k = 0; k < nf; k++) {
          fa[k] += d;
          fy[k] += ((Ls - fr[k]) - fy[k]) * Math.min(1, d * 4);
          for (let j = k + 1; j < nf; j++) {
            const ex = fx[j] - fx[k], ey = fy[j] - fy[k], m = fr[k] + fr[j];
            if (Math.abs(ex) < m && Math.abs(ey) < m) {
              const dd = Math.hypot(ex, ey) || 0.01;
              if (dd < m) { const p = (m - dd) * 0.25 / dd; fx[k] -= ex * p; fy[k] -= ey * p; fx[j] += ex * p; fy[j] += ey * p; }
            }
          }
          let lx = (fx[k] - CX) * ca + (fy[k] - CY) * sa, ly = -(fx[k] - CX) * sa + (fy[k] - CY) * ca;
          lx = Math.max(-HW + fr[k], Math.min(HW - fr[k], lx)); ly = Math.max(-HH + fr[k], ly);
          fx[k] = CX + lx * ca - ly * sa; fy[k] = CY + lx * sa + ly * ca;
          if (fa[k] > fl[k]) { nf--; fx[k] = fx[nf]; fy[k] = fy[nf]; fr[k] = fr[nf]; fl[k] = fl[nf]; fa[k] = fa[nf]; k--; }
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.save(); g.translate(CX, CY); g.rotate(ang);
        g.beginPath(); g.rect(-HW, -HH, HW * 2, HH * 2); g.clip();
        g.rotate(-ang);
        const lg = g.createLinearGradient(0, Ls - CY, 0, 200);
        lg.addColorStop(0, 'rgba(255,176,32,0.75)'); lg.addColorStop(1, 'rgba(255,90,54,0.55)');
        g.fillStyle = lg;
        g.beginPath(); g.moveTo(-300, Ls - CY);
        for (let x = -300; x <= 300; x += 20) g.lineTo(x, Ls - CY + Math.sin(x * 0.03 + time * 3) * (1 + Math.abs(sv) * 0.03) + x * slosh * 0.004);
        g.lineTo(300, 300); g.lineTo(-300, 300); g.closePath(); g.fill();
        g.restore();
        // rising bubbles
        g.strokeStyle = 'rgba(244,239,230,0.75)'; g.lineWidth = 1;
        g.beginPath();
        for (let k = 0; k < nb; k++) { g.moveTo(bx[k] + br[k], by[k]); g.arc(bx[k], by[k], br[k], 0, 6.283); }
        g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.8)';
        for (let k = 0; k < nb; k++) g.fillRect(bx[k] - br[k] * 0.4, by[k] - br[k] * 0.5, 1.2, 1.2);
        // foam head
        g.strokeStyle = 'rgba(11,11,16,0.35)';
        for (let k = 0; k < nf; k++) {
          const f = Math.min(1, fa[k] * 6), life = 1 - fa[k] / fl[k];
          g.globalAlpha = f * Math.min(1, life * 4);
          g.fillStyle = C.cream; g.beginPath(); g.arc(fx[k], fy[k], fr[k], 0, 6.283); g.fill(); g.stroke();
        }
        g.globalAlpha = 1;
        // glass outline
        g.save(); g.translate(CX, CY); g.rotate(ang);
        g.strokeStyle = 'rgba(244,239,230,0.7)'; g.lineWidth = 3; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(-HW - 2, -HH - 4); g.lineTo(-HW - 2, HH + 2); g.lineTo(HW + 2, HH + 2); g.lineTo(HW + 2, -HH - 4); g.stroke();
        g.fillStyle = 'rgba(244,239,230,0.08)'; g.fillRect(-HW + 8, -HH + 10, 10, HH * 2 - 30);
        g.lineWidth = 6; g.beginPath(); g.moveTo(-HW - 6, HH + 6); g.lineTo(HW + 6, HH + 6); g.stroke();
        g.restore();
        hint(g, 'drag sideways to tilt, tap to shake', 28);
      };
    },
  });

  EX.add({
    cat: 'play', id: 'bubble-wrap', title: 'Endless bubble wrap', aka: 'pop the bubble wrap, squeeze to pop, packing bubbles, stress toy, fidget sheet',
    tool: 'Canvas 2D + per-cell squeeze state', runs: 'CPU',
    notice: 'A sheet of plastic bubble wrap that never runs out. Hold a bubble and it squashes and flattens until it pops with a ring and a jolt, then it slowly blows back up. Press and hold to pop one, or drag across the sheet to pop a whole row.',
    use: 'fidget toys, stress-relief apps, satisfying idle loops, packaging and shipping promos',
    params: [
      { key: 'size', label: 'Bubble size', min: 24, max: 60, step: 1, value: 38, unit: ' px' },
      { key: 'squeeze', label: 'Squeeze to pop', min: 0.03, max: 0.6, step: 0.01, value: 0.14, unit: ' s' },
      { key: 'refill', label: 'Refill time', min: 0.5, max: 12, step: 0.5, value: 4, unit: ' s' },
    ],
    prompt: 'An endless sheet of plastic bubble wrap with {size} glossy domes on a hex grid, each bubble squashing under the finger and popping after a {squeeze} squeeze with a ring, flying shards and a small screen jolt, flat popped bubbles reinflating over {refill}, a counter of pops, on a near-black background.',
    controls: [{ label: 'Refill all', fn: L => L.refill && L.refill() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const MAX = 1400;
      const inf = new Float32Array(MAX), pr = new Float32Array(MAX), cxs = new Float32Array(MAX), cys = new Float32Array(MAX);
      let s = 0, cols = 0, rows = 0, n = 0, count = 0, shake = 0, idle = 9, time = 0;
      const rnd = EX.rng(9);
      /** @type {{x:number,y:number,a:number,r:number}[]} */
      const rings = [];
      const sx = new Float32Array(200), sy = new Float32Array(200), svx = new Float32Array(200), svy = new Float32Array(200), sa = new Float32Array(200);
      let ns = 0;
      const build = () => {
        s = L.p.size; cols = Math.ceil(W / s) + 1; rows = Math.ceil(H / (s * 0.866)) + 1; n = Math.min(MAX, cols * rows);
        for (let i = 0; i < n; i++) {
          const c = i % cols, r = (i / cols) | 0;
          cxs[i] = c * s + (r % 2 ? s / 2 : 0) - s * 0.25; cys[i] = r * s * 0.866 + s * 0.3; inf[i] = 1; pr[i] = 0;
        }
      };
      build();
      L.refill = () => { for (let i = 0; i < n; i++) inf[i] = 1; };
      const at = (x, y) => {
        let best = -1, bd = (s * 0.45) ** 2;
        for (let i = 0; i < n; i++) { const q = (x - cxs[i]) ** 2 + (y - cys[i]) ** 2; if (q < bd) { bd = q; best = i; } }
        return best;
      };
      const pop = i => {
        inf[i] = 0; pr[i] = 0; count++; shake = Math.min(6, shake + 3);
        rings.push({ x: cxs[i], y: cys[i], a: 1, r: s * 0.3 });
        if (rings.length > 40) rings.shift();
        for (let k = 0; k < 7 && ns < 200; k++) {
          const a = rnd() * 6.283, v = 80 + rnd() * 140;
          sx[ns] = cxs[i]; sy[ns] = cys[i]; svx[ns] = Math.cos(a) * v; svy[ns] = Math.sin(a) * v - 60; sa[ns] = 1; ns++;
        }
      };
      /** @type {null | {x:number,y:number}} */
      let down = null;
      stage.addEventListener('pointerdown', e => { const [x, y] = pt(stage, e); stage.setPointerCapture(e.pointerId); down = { x, y }; idle = 0; });
      stage.addEventListener('pointermove', e => { if (!down) return; const [x, y] = pt(stage, e); down.x = x; down.y = y; idle = 0; });
      const up = () => { down = null; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; idle += d;
        if (L.p.size !== s) build();
        // a ghost finger wanders and pops while nobody plays
        let fx = -99, fy = -99;
        if (down) { fx = down.x; fy = down.y; }
        else if (idle > 3) { fx = EX.noise(time * 0.25, 1) * W * 1.6 - W * 0.3; fy = EX.noise(5, time * 0.25) * H * 1.6 - H * 0.3; }
        const hit = fx > -50 ? at(fx, fy) : -1;
        for (let i = 0; i < n; i++) {
          if (i === hit && inf[i] > 0.95) { pr[i] += d / L.p.squeeze; if (pr[i] >= 1) pop(i); }
          else pr[i] = Math.max(0, pr[i] - d * 6);
          if (inf[i] < 1) inf[i] = Math.min(1, inf[i] + d / L.p.refill);
        }
        for (let k = 0; k < ns; k++) {
          svy[k] += 500 * d; sx[k] += svx[k] * d; sy[k] += svy[k] * d; sa[k] -= d * 1.8;
          if (sa[k] <= 0) { ns--; sx[k] = sx[ns]; sy[k] = sy[ns]; svx[k] = svx[ns]; svy[k] = svy[ns]; sa[k] = sa[ns]; k--; }
        }
        shake = Math.max(0, shake - d * 30);
        const ox = (rnd() - 0.5) * shake, oy = (rnd() - 0.5) * shake;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.save(); g.translate(ox, oy);
        g.fillStyle = 'rgba(43,196,230,0.07)'; g.fillRect(-10, -10, W + 20, H + 20);
        const R = s * 0.4;
        for (let i = 0; i < n; i++) {
          const x = cxs[i], y = cys[i], f = inf[i];
          if (f < 0.97) {
            // popped: a flat wrinkled disc that slowly puffs up again
            g.strokeStyle = 'rgba(244,239,230,0.18)'; g.lineWidth = 1;
            g.beginPath(); g.arc(x, y, R * (0.85 + 0.15 * f), 0, 6.283); g.stroke();
            g.beginPath(); g.moveTo(x - R * 0.4, y - R * 0.2); g.lineTo(x + R * 0.1, y + R * 0.15); g.lineTo(x + R * 0.35, y - R * 0.25); g.stroke();
            if (f > 0.1) { g.globalAlpha = f * 0.8; g.fillStyle = 'rgba(43,196,230,0.25)'; g.beginPath(); g.arc(x, y, R * f, 0, 6.283); g.fill(); g.globalAlpha = 1; }
            continue;
          }
          const p = pr[i], rr = R * (1 + p * 0.18);
          g.fillStyle = p > 0 ? `rgba(255,${(176 - p * 90) | 0},${(32 + p * 20) | 0},${0.25 + p * 0.4})` : 'rgba(43,196,230,0.22)';
          g.beginPath(); g.arc(x, y, rr, 0, 6.283); g.fill();
          g.strokeStyle = 'rgba(244,239,230,0.35)'; g.lineWidth = 1.2; g.stroke();
          g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = Math.max(1.5, R * 0.14 * (1 - p * 0.7)); g.lineCap = 'round';
          g.beginPath(); g.arc(x, y + R * p * 0.2, rr * (0.62 - p * 0.25), Math.PI * 1.08, Math.PI * 1.42); g.stroke();
          g.strokeStyle = 'rgba(11,11,16,0.45)'; g.lineWidth = Math.max(1.5, R * 0.16); g.beginPath(); g.arc(x, y, rr * 0.78, 0.1, 1.5); g.stroke();
        }
        for (let i = rings.length - 1; i >= 0; i--) {
          const r = rings[i];
          r.a -= d * 3; r.r += d * 140;
          if (r.a <= 0) { rings.splice(i, 1); continue; }
          g.globalAlpha = r.a; g.strokeStyle = C.amber; g.lineWidth = 2.5; g.beginPath(); g.arc(r.x, r.y, r.r, 0, 6.283); g.stroke();
        }
        g.fillStyle = C.cream;
        for (let k = 0; k < ns; k++) { g.globalAlpha = sa[k]; g.fillRect(sx[k] - 1.5, sy[k] - 1.5, 3, 3); }
        g.globalAlpha = 1;
        if (fx > -50 && !down) { g.strokeStyle = C.cream; g.globalAlpha = 0.35; g.lineWidth = 2; g.beginPath(); g.arc(fx, fy, 14, 0, 6.283); g.stroke(); g.globalAlpha = 1; }
        g.restore();
        g.fillStyle = 'rgba(11,11,16,0.7)'; g.fillRect(0, 0, 150, 38); g.fillRect(0, H - 38, 340, 38);
        g.fillStyle = C.amber; g.font = 'bold 20px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
        g.fillText('pops: ' + count, 14, 20);
        hint(g, 'hold a bubble to pop it, or drag a row');
      };
    },
  });
})();
