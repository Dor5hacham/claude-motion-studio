/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Calm Playground toys: a zen sand garden you rake around movable stones, and a night sky where you release paper lanterns (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.55; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  const rgb = hex => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

  EX.add({
    cat: 'play', id: 'w4zen-sand-garden', title: 'Zen sand garden you rake', aka: 'karesansui, raked gravel garden, rock garden, rake grooves, heightfield shading, meditation toy', tool: 'Canvas 2D + heightfield', runs: 'CPU',
    notice: 'A raked gravel garden with dark stones, where a quiet ghost rake draws slow curves while nobody plays. The sand is a small heightfield: each rake stroke writes a ripple across its tines, rings form around every stone, and the light comes from the slope between cells. Drag on open sand to rake your own grooves, drag a stone to move it and watch fresh rings form, and tap Smooth to start again.',
    use: 'calm loading screens, wellness apps, ambient hero sections',
    params: [
      { key: 'tines', label: 'Rake tines', min: 2, max: 9, step: 1, value: 5 },
      { key: 'gap', label: 'Tine gap', min: 6, max: 18, step: 1, value: 10, unit: ' px' },
      { key: 'depth', label: 'Groove depth', min: 0.2, max: 1.5, step: 0.05, value: 0.8 },
      { key: 'settle', label: 'Sand settling', min: 0, max: 1, step: 0.05, value: 0.05 },
    ],
    prompt: 'A top-down zen sand garden with three dark stones, a wooden rake with {tines} tines spaced {gap} apart pulling grooves of depth {depth} that flow around the stones in concentric rings, sand settling {settle}, soft side light raking across the ridges, warm cream sand on a near-black frame, calm and minimal.',
    controls: [{ label: 'Smooth the sand', fn: L => { if (L.smooth) L.smooth(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const S = 4, GW = W / S, GH = H / S, N = GW * GH;
      const h = new Float32Array(N), tmp = new Float32Array(N);
      const off = document.createElement('canvas'); off.width = GW; off.height = GH;
      const og = /** @type {CanvasRenderingContext2D} */ (off.getContext('2d'));
      const img = og.createImageData(GW, GH), pix = img.data;
      const cr = rgb(C.cream), am = rgb(C.amber), sand = [cr[0] * 0.88 + am[0] * 0.12, cr[1] * 0.88 + am[1] * 0.12, cr[2] * 0.8 + am[2] * 0.2], warm = am, shadow = rgb(C.navy);
      const stones = [{ x: 190, y: 150, r: 30 }, { x: 430, y: 110, r: 22 }, { x: 470, y: 250, r: 36 }];
      let grabbed = -1, down = false, lx = 0, ly = 0, idle = 2.4, time = 0, gx = 0, gy = 0, gStarted = false, rx = -99, ry = -99;
      const ring = (s, amt) => {
        const gap = L.p.gap, dep = L.p.depth, reach = s.r + gap * 3.2;
        const x0 = Math.max(0, ((s.x - reach) / S) | 0), x1 = Math.min(GW - 1, ((s.x + reach) / S) | 0);
        const y0 = Math.max(0, ((s.y - reach) / S) | 0), y1 = Math.min(GH - 1, ((s.y + reach) / S) | 0);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const d = Math.hypot(x * S + 2 - s.x, y * S + 2 - s.y) - s.r - 3;
          if (d < 0 || d > reach - s.r) continue;
          const i = y * GW + x, target = -Math.cos(d / gap * Math.PI * 2) * dep;
          h[i] += (target - h[i]) * amt;
        }
      };
      const smooth = () => { h.fill(0); for (const s of stones) ring(s, 1); };
      L.smooth = smooth;
      smooth();
      const nearStone = (x, y) => { for (const s of stones) if ((x - s.x) ** 2 + (y - s.y) ** 2 < (s.r + L.p.gap * 3) ** 2) return true; return false; };
      // Stamp a rake stroke from (ax, ay) to (bx, by): a cosine ripple across the tines.
      const rake = (ax, ay, bx, by) => {
        const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
        if (len < 0.5) return;
        const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
        const n = L.p.tines | 0, gap = L.p.gap, dep = L.p.depth, half = gap * n / 2;
        const pad = half + 4;
        const x0 = Math.max(0, ((Math.min(ax, bx) - pad) / S) | 0), x1 = Math.min(GW - 1, ((Math.max(ax, bx) + pad) / S) | 0);
        const y0 = Math.max(0, ((Math.min(ay, by) - pad) / S) | 0), y1 = Math.min(GH - 1, ((Math.max(ay, by) + pad) / S) | 0);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const px = x * S + 2, py = y * S + 2, qx = px - ax, qy = py - ay;
          const along = qx * ux + qy * uy;
          if (along < -2 || along > len + 2) continue;
          const across = qx * nx + qy * ny;
          if (Math.abs(across) > half) continue;
          if (nearStone(px, py)) continue;
          const i = y * GW + x, target = -Math.cos((across + half) / gap * Math.PI * 2) * dep;
          const edge = Math.min(1, (half - Math.abs(across)) / 4);
          h[i] += (target - h[i]) * 0.7 * edge;
        }
      };
      const ghostPos = t => [W / 2 + Math.sin(t * 0.23) * 230 + Math.sin(t * 0.61) * 40, H / 2 + Math.sin(t * 0.37 + 1) * 120];
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); down = true; lx = x; ly = y; idle = 0; rx = x; ry = y;
        stage.setPointerCapture(e.pointerId);
        grabbed = -1;
        for (let k = 0; k < stones.length; k++) if ((x - stones[k].x) ** 2 + (y - stones[k].y) ** 2 < (stones[k].r + 6) ** 2) grabbed = k;
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e); rx = x; ry = y;
        if (!down) return;
        idle = 0;
        if (grabbed >= 0) {
          const s = stones[grabbed];
          s.x = Math.max(s.r, Math.min(W - s.r, x)); s.y = Math.max(s.r, Math.min(H - s.r, y));
          for (const o of stones) { if (o === s) continue; const ex = s.x - o.x, ey = s.y - o.y, dd = Math.hypot(ex, ey) || 1, m = s.r + o.r + 8; if (dd < m) { s.x = o.x + ex / dd * m; s.y = o.y + ey / dd * m; } }
        } else rake(lx, ly, x, y);
        lx = x; ly = y;
      });
      const up = () => { down = false; if (grabbed >= 0) ring(stones[grabbed], 1); grabbed = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { if (!down) { rx = -99; ry = -99; } });
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; idle += d;
        // Ghost rake while idle.
        if (idle > 2.5 && !down) {
          const [x, y] = ghostPos(time * 0.9);
          if (gStarted) rake(gx, gy, x, y);
          gx = x; gy = y; gStarted = true;
        } else gStarted = false;
        // Keep the rings around each stone crisp; settling only softens the open sand.
        for (let s = 0; s < stones.length; s++) ring(stones[s], s === grabbed ? 0.35 : 0.05);
        // Settling: a light blur toward flat.
        const k = L.p.settle * d * 0.9;
        if (k > 0) {
          tmp.set(h);
          for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) {
            const i = y * GW + x, avg = (tmp[i - 1] + tmp[i + 1] + tmp[i - GW] + tmp[i + GW]) * 0.25;
            h[i] += (avg - tmp[i]) * k * 3 - tmp[i] * k * 0.15;
          }
        }
        // Shade the heightfield.
        for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
          const i = y * GW + x;
          const sx = h[x > 0 ? i - 1 : i] - h[x < GW - 1 ? i + 1 : i], sy = h[y > 0 ? i - GW : i] - h[y < GH - 1 ? i + GW : i];
          const lit = Math.max(-1, Math.min(1, (sx * 0.8 + sy * 0.6) * 1.4));
          const v = 0.82 + h[i] * 0.06;
          let r = sand[0] * v, gg = sand[1] * v, b = sand[2] * v;
          if (lit > 0) { r += (warm[0] - r) * lit * 0.25 + 18 * lit; gg += (warm[1] - gg) * lit * 0.25 + 14 * lit; b += 6 * lit; }
          else { const s = -lit * 0.55; r += (shadow[0] - r) * s; gg += (shadow[1] - gg) * s; b += (shadow[2] - b) * s; }
          const o = i * 4; pix[o] = r; pix[o + 1] = gg; pix[o + 2] = b; pix[o + 3] = 255;
        }
        og.putImageData(img, 0, 0);
        g.imageSmoothingEnabled = true;
        g.drawImage(off, 0, 0, W, H);
        // Stones with soft shadows.
        for (let s = 0; s < stones.length; s++) {
          const st = stones[s], lift = s === grabbed ? 6 : 0;
          g.fillStyle = 'rgba(11,11,16,0.28)';
          g.beginPath(); g.ellipse(st.x + 6 + lift, st.y + 7 + lift, st.r * 1.02, st.r * 0.9, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = C.navy;
          g.beginPath(); g.ellipse(st.x - lift * 0.3, st.y - lift * 0.3, st.r, st.r * 0.86, 0.3 * s, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(244,239,230,0.16)';
          g.beginPath(); g.ellipse(st.x - st.r * 0.3 - lift * 0.3, st.y - st.r * 0.3 - lift * 0.3, st.r * 0.45, st.r * 0.3, -0.5, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(95,211,141,0.35)';
          g.beginPath(); g.arc(st.x + st.r * 0.35, st.y + st.r * 0.25, st.r * 0.18, 0, Math.PI * 2); g.fill();
        }
        // Rake head at the pointer or the ghost.
        const showGhost = idle > 2.5 && !down;
        const hx = showGhost ? gx : rx, hy = showGhost ? gy : ry;
        if (hx > -50 && grabbed < 0) {
          const n = L.p.tines | 0, half = L.p.gap * n / 2;
          g.globalAlpha = showGhost ? 0.35 : 0.75;
          g.strokeStyle = C.coral; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(hx - half, hy); g.lineTo(hx + half, hy); g.stroke();
          g.lineWidth = 1.5;
          for (let i = 0; i < n; i++) { const tx = hx - half + L.p.gap * (i + 0.5); g.beginPath(); g.moveTo(tx, hy); g.lineTo(tx, hy + 6); g.stroke(); }
          g.globalAlpha = 1;
        }
        g.fillStyle = 'rgba(11,11,16,0.55)'; g.fillRect(0, H - 40, 330, 40);
        hint(g, 'drag to rake, drag a stone to move it');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4zen-lantern-release', title: 'Paper lantern release', aka: 'sky lanterns, lantern festival, floating lights, wish lanterns, night sky release', tool: 'Canvas 2D + sprites', runs: 'CPU',
    notice: 'Glowing paper lanterns rise from a dark lake into a starry sky, sway on the breeze, shrink into the distance and fade like far stars. Each lantern is a cached glow sprite with its own flicker, buoyancy and wobble, and the lake shows a rippled reflection of everything above. Tap anywhere to release a lantern there, hold to release a stream, and move the pointer near the lanterns to fan them aside.',
    use: 'celebration screens, new year greetings, calm ambient backgrounds',
    params: [
      { key: 'rate', label: 'Auto releases per minute', min: 0, max: 60, step: 1, value: 14 },
      { key: 'wind', label: 'Breeze', min: -1, max: 1, step: 0.05, value: 0.25 },
      { key: 'lift', label: 'Lift', min: 0.3, max: 2, step: 0.05, value: 1 },
      { key: 'glow', label: 'Glow', min: 0.3, max: 1.5, step: 0.05, value: 1 },
    ],
    prompt: 'Paper sky lanterns rising from a still night lake, {rate} released per minute, breeze {wind}, lift {lift}, glow {glow}, warm amber and coral lantern light, lanterns shrinking with distance among faint stars, a rippled reflection on the water, calm cinematic mood, near-black and navy background.',
    controls: [{ label: 'Release twenty', fn: L => { if (L.burst) L.burst(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 160, LAKE = 290;
      const x = new Float32Array(MAX), y = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX), age = new Float32Array(MAX), ph = new Float32Array(MAX), hue = new Uint8Array(MAX), on = new Uint8Array(MAX);
      const rnd = EX.rng ? EX.rng(7) : Math.random;
      const stars = []; for (let i = 0; i < 110; i++) stars.push([rnd() * W, rnd() * (LAKE - 20), 0.4 + rnd() * 1.2, rnd() * 6]);
      // Pre-rendered glow and lantern sprites (amber and coral).
      const sprite = (col) => {
        const c = document.createElement('canvas'); c.width = 96; c.height = 96;
        const cg = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
        const gr = cg.createRadialGradient(48, 50, 2, 48, 50, 48);
        gr.addColorStop(0, col); gr.addColorStop(0.25, col + '88'); gr.addColorStop(1, col + '00');
        cg.fillStyle = gr; cg.fillRect(0, 0, 96, 96);
        cg.fillStyle = col;
        cg.beginPath(); cg.moveTo(38, 36); cg.lineTo(58, 36); cg.lineTo(61, 62); cg.lineTo(35, 62); cg.closePath(); cg.fill();
        cg.fillStyle = 'rgba(255,255,255,0.55)';
        cg.beginPath(); cg.moveTo(42, 40); cg.lineTo(54, 40); cg.lineTo(56, 58); cg.lineTo(40, 58); cg.closePath(); cg.fill();
        cg.fillStyle = 'rgba(11,11,16,0.35)'; cg.fillRect(35, 60, 26, 3);
        return c;
      };
      const sprites = [sprite(C.amber), sprite(C.coral), sprite('#ffd27a')];
      let px = -999, py = -999, down = false, hold = 0, acc = 0, time = 0;
      const spawn = (sx, sy) => {
        for (let i = 0; i < MAX; i++) if (!on[i]) {
          on[i] = 1; x[i] = sx; y[i] = sy; vx[i] = (rnd() - 0.5) * 20; vy[i] = -10 - rnd() * 10; age[i] = 0; ph[i] = rnd() * 6.28; hue[i] = (rnd() * 3) | 0;
          return;
        }
      };
      L.burst = () => { for (let k = 0; k < 20; k++) spawn(60 + rnd() * (W - 120), LAKE - 4 - rnd() * 10); };
      for (let k = 0; k < 10; k++) { spawn(80 + rnd() * 480, 40 + rnd() * 220); age[k] = 3 + rnd() * 8; }
      stage.addEventListener('pointerdown', e => {
        const [a, b] = at(stage, e); px = a; py = b; down = true; hold = 0;
        stage.setPointerCapture(e.pointerId);
        spawn(a, Math.min(b, LAKE - 4));
      });
      stage.addEventListener('pointermove', e => { const [a, b] = at(stage, e); px = a; py = b; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { if (!down) { px = -999; py = -999; } });
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        acc += d * L.p.rate / 60;
        while (acc >= 1) { acc -= 1; spawn(60 + rnd() * (W - 120), LAKE - 4); }
        if (down) { hold += d; while (hold > 0.18) { hold -= 0.18; spawn(px + (rnd() - 0.5) * 10, Math.min(py, LAKE - 4)); } }
        // Sky.
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const sky = g.createLinearGradient(0, 0, 0, LAKE);
        sky.addColorStop(0, C.bg); sky.addColorStop(1, C.navy);
        g.fillStyle = sky; g.fillRect(0, 0, W, LAKE);
        g.fillStyle = C.cream;
        for (const s of stars) { g.globalAlpha = 0.25 + 0.25 * Math.sin(time * 1.3 + s[3]); g.fillRect(s[0], s[1], s[2], s[2]); }
        g.globalAlpha = 1;
        // Hills.
        g.fillStyle = '#121128';
        g.beginPath(); g.moveTo(0, LAKE);
        for (let i = 0; i <= 32; i++) { const hx = i * W / 32; g.lineTo(hx, LAKE - 18 - 14 * Math.sin(i * 0.7) - 8 * Math.sin(i * 1.9)); }
        g.lineTo(W, LAKE); g.fill();
        const wind = L.p.wind * 26, lift = L.p.lift, glow = L.p.glow;
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < MAX; i++) {
          if (!on[i]) continue;
          age[i] += d;
          const depth = Math.max(0, (LAKE - y[i]) / LAKE);
          let fx = wind + Math.sin(time * 0.7 + ph[i]) * 6, fy = -18 * lift;
          const ex = x[i] - px, ey = y[i] - py, e2 = ex * ex + ey * ey;
          if (e2 < 90 * 90 && e2 > 1) { const f = (1 - Math.sqrt(e2) / 90) * 900 / Math.sqrt(e2); fx += ex * f * 0.05; fy += ey * f * 0.05; }
          vx[i] += (fx - vx[i] * 0.9) * d; vy[i] += (fy - vy[i] * 0.6) * d;
          x[i] += vx[i] * d * (1 - depth * 0.6); y[i] += vy[i] * d * (1 - depth * 0.6);
          if (y[i] < -30 || x[i] < -60 || x[i] > W + 60 || age[i] > 40) { on[i] = 0; continue; }
          const sc = 0.95 - depth * 0.7, fade = Math.min(1, age[i] * 1.5) * Math.min(1, (y[i] + 30) / 80);
          const flick = 0.85 + 0.15 * Math.sin(time * 9 + ph[i] * 3) * Math.sin(time * 5.3 + ph[i]);
          const sz = 96 * sc;
          g.globalAlpha = Math.min(1, fade * flick * glow);
          const sw = Math.sin(time * 1.5 + ph[i]) * 0.12;
          g.setTransform(Math.cos(sw), Math.sin(sw), -Math.sin(sw), Math.cos(sw), x[i], y[i]);
          g.drawImage(sprites[hue[i]], -sz / 2, -sz / 2, sz, sz);
          g.setTransform(1, 0, 0, 1, 0, 0);
        }
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
        // Lake with rippled reflection: copy sky rows in strips.
        g.fillStyle = C.bg; g.fillRect(0, LAKE, W, H - LAKE);
        for (let ry = 0; ry < H - LAKE; ry += 3) {
          const src = LAKE - 2 - ry * 2.2;
          if (src < 0) break;
          const off = Math.sin(time * 2 + ry * 0.5) * (1 + ry * 0.08);
          g.globalAlpha = 0.5 * (1 - ry / (H - LAKE));
          g.drawImage(stage, 0, src, W, 3, off, LAKE + ry, W, 3);
        }
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(43,196,230,0.12)'; g.fillRect(0, LAKE, W, 1);
        hint(g, 'tap or hold to release a lantern');
      };
    },
  });
})();
