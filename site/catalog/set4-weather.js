/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Weather toys to play with: a fogged window, a grass field, lightning on demand and snow that settles (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Pointer position in stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s, y = H - 14) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, y); g.globalAlpha = 1; };

  // ---------- 1. fogged window ----------
  EX.add({
    cat: 'play', id: 'sky-fogwindow', title: 'Wipe the fogged window', aka: 'steamed-up glass, finger wipe, condensation, sliding raindrops, drop merging',
    tool: 'Canvas 2D + fog density grid + drop particles', runs: 'CPU',
    notice: 'A night street glows behind a steamed-up window while raindrops land, grow and merge. A drop that gets heavy enough slides down in stop-and-go hops and cuts a clear trail through the fog, which slowly grows back. Drag across the glass to wipe it clear: the water you sweep up gathers into a fat drop that runs.',
    use: 'cozy openers, rainy-day moods, reveal transitions, playful hero sections',
    params: [
      { key: 'rain', label: 'Rain', min: 0, max: 80, step: 1, value: 30, unit: ' drops/s' },
      { key: 'refog', label: 'Fog regrowth', min: 0, max: 1, step: 0.05, value: 0.3 },
      { key: 'brush', label: 'Wipe width', min: 10, max: 60, step: 1, value: 28, unit: ' px' },
    ],
    prompt: 'A steamed-up night window you wipe with a finger: raindrops land at {rain}, merge and slide down in stop-and-go hops that cut clear trails, the fog grows back at rate {refog}, and a {brush} wide finger wipe reveals warm bokeh street lights behind the glass.',
    controls: [{ label: 'Breathe on it', fn: L => { if (L.fogAll) L.fogAll(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(11);
      // The street behind the glass: sharp, and a blurred copy shown where the glass is fogged.
      const sharp = document.createElement('canvas'); sharp.width = W; sharp.height = H;
      const s = sharp.getContext('2d');
      const sky = s.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, C.navy); sky.addColorStop(1, C.bg);
      s.fillStyle = sky; s.fillRect(0, 0, W, H);
      for (let x = -10; x < W; x += 40 + rnd() * 50) {
        const bw = 40 + rnd() * 60, top = 60 + rnd() * 140;
        s.fillStyle = '#121225'; s.fillRect(x, top, bw, H - top);
        for (let wy = top + 10; wy < 290; wy += 16) for (let wx = x + 6; wx < x + bw - 10; wx += 13) {
          if (rnd() < 0.35) { s.fillStyle = rnd() < 0.7 ? 'rgba(255,176,32,0.75)' : 'rgba(43,196,230,0.55)'; s.fillRect(wx, wy, 7, 9); }
        }
      }
      s.fillStyle = '#08080c'; s.fillRect(0, 300, W, 60);
      s.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 40; i++) {
        const x = rnd() * W, y = 150 + rnd() * 170, r = 8 + rnd() * 26, col = [C.amber, C.coral, C.cyan, C.cream][i % 4];
        const gr = s.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        s.globalAlpha = 0.35 + rnd() * 0.35; s.fillStyle = gr; s.beginPath(); s.arc(x, y, r, 0, 7); s.fill();
      }
      s.globalAlpha = 1; s.globalCompositeOperation = 'source-over';
      const blur = document.createElement('canvas'); blur.width = W; blur.height = H;
      const bctx = blur.getContext('2d'); bctx.filter = 'blur(7px)'; bctx.drawImage(sharp, 0, 0); bctx.filter = 'none';
      // Fog density on a 5 px grid, uploaded as an alpha image every frame.
      const FW = 128, FH = 72, CS = W / FW;
      const fog = new Float32Array(FW * FH).fill(1), tex = new Float32Array(FW * FH);
      for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) tex[y * FW + x] = 0.8 + 0.2 * EX.noise(x * 0.15, y * 0.15, 3);
      const fc = document.createElement('canvas'); fc.width = FW; fc.height = FH;
      const fctx = fc.getContext('2d'); const img = fctx.createImageData(FW, FH); const px = img.data;
      const mix = document.createElement('canvas'); mix.width = W; mix.height = H;
      const mctx = mix.getContext('2d');
      /** Lowers fog inside a soft disc. */
      const clearDisc = (cx, cy, R, soft) => {
        const x0 = Math.max(0, Math.floor((cx - R) / CS)), x1 = Math.min(FW - 1, Math.floor((cx + R) / CS));
        const y0 = Math.max(0, Math.floor((cy - R) / CS)), y1 = Math.min(FH - 1, Math.floor((cy + R) / CS));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const dd = Math.hypot((x + 0.5) * CS - cx, (y + 0.5) * CS - cy) / R;
          if (dd < 1) { const i = y * FW + x, v = dd < soft ? 0 : (dd - soft) / (1 - soft); if (v < fog[i]) fog[i] = v; }
        }
      };
      // Drops on the glass.
      const MAX = 420;
      const dx = new Float32Array(MAX), dy = new Float32Array(MAX), dr = new Float32Array(MAX), dv = new Float32Array(MAX), stick = new Float32Array(MAX), trail = new Float32Array(MAX);
      let n = 0, acc = 0, swept = 0;
      const addDrop = (x, y, r) => { if (n >= MAX) return; dx[n] = x; dy[n] = y; dr[n] = r; dv[n] = 0; stick[n] = 0; trail[n] = 0; n++; };
      const kill = i => { n--; dx[i] = dx[n]; dy[i] = dy[n]; dr[i] = dr[n]; dv[i] = dv[n]; stick[i] = stick[n]; trail[i] = trail[n]; };
      for (let i = 0; i < 160; i++) addDrop(rnd() * W, rnd() * H, 1 + rnd() * rnd() * 5);
      const SLIDE = 5;
      /** Wipes a stroke from (ax, ay) to (bx, by): clears fog and sweeps up drops. */
      const wipe = (ax, ay, bx, by) => {
        const R = L.p.brush / 2, len = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.ceil(len / (R * 0.4)));
        for (let k = 0; k <= steps; k++) {
          const cx = ax + (bx - ax) * k / steps, cy = ay + (by - ay) * k / steps;
          clearDisc(cx, cy, R, 0.55);
          for (let i = n - 1; i >= 0; i--) if (Math.hypot(dx[i] - cx, dy[i] - cy) < R) { swept += dr[i] * dr[i]; kill(i); }
        }
        if (swept > 40) { addDrop(bx, by + R * 0.8, Math.min(9, Math.sqrt(swept))); swept = 0; }
      };
      // A first wiped wave so the street shows from the start.
      for (let k = 0; k < 40; k++) { const x0 = 90 + k * 11, x1 = x0 + 11; wipe(x0, 170 + Math.sin(x0 * 0.03) * 40, x1, 170 + Math.sin(x1 * 0.03) * 40); }
      swept = 0;
      L.fogAll = () => fog.fill(1);
      let down = false, lx = 0, ly = 0;
      stage.addEventListener('pointerdown', e => { down = true; [lx, ly] = at(stage, e); stage.setPointerCapture(e.pointerId); wipe(lx, ly, lx, ly); });
      stage.addEventListener('pointermove', e => { if (!down) return; const [x, y] = at(stage, e); wipe(lx, ly, x, y); lx = x; ly = y; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        // regrow fog
        const grow = L.p.refog * d * 0.35;
        for (let i = 0; i < fog.length; i++) if (fog[i] < 1) fog[i] = Math.min(1, fog[i] + grow);
        // new drops
        acc += L.p.rain * d;
        while (acc >= 1) { acc--; addDrop(rnd() * W, rnd() * H, 0.8 + rnd() * rnd() * 3.5); }
        // slide heavy drops
        for (let i = n - 1; i >= 0; i--) {
          const r = dr[i];
          if (r > SLIDE) {
            if (stick[i] > 0) { stick[i] -= d; dv[i] *= 0.6; }
            else { dv[i] = Math.min(dv[i] + 500 * d, 30 + r * 16); if (rnd() < d * 2.5) stick[i] = 0.05 + rnd() * 0.3; }
            const step = dv[i] * d;
            dy[i] += step; dx[i] += (rnd() - 0.5) * step * 0.5;
            trail[i] += step;
            if (trail[i] > 8) { trail[i] = 0; const tr = 0.6 + rnd() * 1.1; addDrop(dx[i] + (rnd() - 0.5) * 2, dy[i] - r * 1.2, tr); dr[i] = Math.sqrt(Math.max(1, r * r - tr * tr * 0.6)); }
            clearDisc(dx[i], dy[i] - r * 0.5, r * 1.4, 0.4);
            if (dy[i] - r > H) { kill(i); continue; }
          } else if (r > 1.4) clearDisc(dx[i], dy[i], r * 1.15, 0.6);
        }
        // merge touching drops (area is kept)
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const sr = dr[i] + dr[j], ex = dx[j] - dx[i];
          if (ex > sr || ex < -sr) continue;
          const ey = dy[j] - dy[i];
          if (ex * ex + ey * ey < sr * sr * 0.6) {
            const a = dr[i] * dr[i], b = dr[j] * dr[j];
            dx[i] = (dx[i] * a + dx[j] * b) / (a + b); dy[i] = Math.max(dy[i], dy[j]) - 0.3 * Math.min(dr[i], dr[j]);
            dr[i] = Math.min(13, Math.sqrt(a + b)); dv[i] = Math.max(dv[i], dv[j]);
            kill(j); j--;
          }
        }
        // fog image
        for (let i = 0, k = 0; i < fog.length; i++, k += 4) { px[k] = 176; px[k + 1] = 184; px[k + 2] = 200; px[k + 3] = fog[i] * tex[i] * 255; }
        fctx.putImageData(img, 0, 0);
        // street, blurred where fogged, then the fog tint
        g.globalCompositeOperation = 'source-over';
        g.drawImage(sharp, 0, 0);
        // passing car lights
        g.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 3; k++) {
          const cx = ((t * (60 + k * 35) + k * 260) % (W + 200)) - 100, cy = 318 + k * 9, col = k === 1 ? 'rgba(255,90,54,0.8)' : 'rgba(244,239,230,0.85)';
          for (const o of [-14, 14]) { const gr = g.createRadialGradient(cx + o, cy, 0, cx + o, cy, 22); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(cx + o - 22, cy - 22, 44, 44); }
        }
        g.globalCompositeOperation = 'source-over';
        mctx.globalCompositeOperation = 'source-over'; mctx.clearRect(0, 0, W, H); mctx.drawImage(blur, 0, 0);
        mctx.globalCompositeOperation = 'destination-in'; mctx.imageSmoothingEnabled = true; mctx.drawImage(fc, 0, 0, W, H);
        g.drawImage(mix, 0, 0);
        g.globalAlpha = 0.6; g.imageSmoothingEnabled = true; g.drawImage(fc, 0, 0, W, H); g.globalAlpha = 1;
        // drops: shadow, body, highlight
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath();
        for (let i = 0; i < n; i++) { const r = dr[i]; g.moveTo(dx[i] + r, dy[i] + r * 0.2); g.arc(dx[i], dy[i] + r * 0.2, r, 0, 7); }
        g.fill();
        g.fillStyle = 'rgba(200,215,235,0.22)'; g.beginPath();
        for (let i = 0; i < n; i++) { const r = dr[i]; g.moveTo(dx[i] + r, dy[i]); g.arc(dx[i], dy[i], r, 0, 7); }
        g.fill();
        g.fillStyle = 'rgba(244,239,230,0.8)'; g.beginPath();
        for (let i = 0; i < n; i++) { const r = dr[i]; if (r < 1.2) continue; const hr = r * 0.3; g.moveTo(dx[i] - r * 0.35 + hr, dy[i] - r * 0.4); g.arc(dx[i] - r * 0.35, dy[i] - r * 0.4, hr, 0, 7); }
        g.fill();
        hint(g, 'drag to wipe the glass');
      };
    },
  });

  // ---------- 2. grass you brush through ----------
  EX.add({
    cat: 'play', id: 'sky-grassbrush', title: 'Brush through tall grass', aka: 'touchable meadow, bending blades, parting grass, dandelion seeds, spring vegetation',
    tool: 'Canvas 2D + damped spring per blade', runs: 'CPU',
    notice: 'Hundreds of blades sway in gusts that roll across the meadow, each one a damped spring that leans with the wind. Move the pointer through the grass and the blades part around it, then whip back and wobble. Flick fast past a dandelion and its seeds blow away on the wind.',
    use: 'nature openers, calm interactive backgrounds, game foliage, product pages with a touch of play',
    params: [
      { key: 'wind', label: 'Wind', min: 0, max: 2, step: 0.05, value: 0.8 },
      { key: 'stiff', label: 'Blade stiffness', min: 2, max: 40, step: 1, value: 12 },
      { key: 'count', label: 'Blades', min: 200, max: 1600, step: 50, value: 900 },
    ],
    prompt: 'A night meadow of {count} grass blades, each a damped spring with stiffness {stiff}, swaying in rolling wind gusts of strength {wind}; the blades part around the pointer and whip back, and flicking past a dandelion blows its seeds away, under a pale moon with drifting fireflies.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(5);
      const BANDS = ['#1f3a3a', '#24503f', '#2f6b4a', '#3f8f5c', C.green];
      /** @type {{x:number,y:number,h:number,w:number,a:number,v:number,ph:number,band:number,puff:number}[]} */
      let blades = [];
      let built = 0;
      const build = () => {
        built = L.p.count; blades = [];
        for (let i = 0; i < built; i++) {
          const z = Math.pow(rnd(), 0.8), y = 205 + z * 165;
          blades.push({ x: rnd() * (W + 20) - 10, y, h: 30 + z * 80 + rnd() * 26, w: 0.8 + z * 2.6, a: 0, v: 0, ph: rnd() * 6.28, band: Math.min(4, Math.floor(z * 5)), puff: rnd() < 0.05 && z > 0.25 ? 1 : 0 });
        }
        blades.sort((p, q) => p.y - q.y);
      };
      build();
      const SEEDS = 300;
      const sx = new Float32Array(SEEDS), sy = new Float32Array(SEEDS), svx = new Float32Array(SEEDS), svy = new Float32Array(SEEDS), sl = new Float32Array(SEEDS);
      let si = 0;
      const flies = Array.from({ length: 22 }, (_, i) => ({ s: i * 13.7, x: 0, y: 0 }));
      const gust = new Float32Array(Math.ceil(W / 8) + 4);
      let px = -999, py = -999, pvx = 0, pvy = 0, lt = 0;
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e), now = performance.now() / 1000, dtp = Math.max(0.008, now - lt);
        if (px > -900 && now - lt < 0.2) { pvx = pvx * 0.4 + 0.6 * (x - px) / dtp; pvy = pvy * 0.4 + 0.6 * (y - py) / dtp; }
        px = x; py = y; lt = now;
      });
      stage.addEventListener('pointerdown', e => { [px, py] = at(stage, e); lt = performance.now() / 1000; });
      const leave = () => { px = py = -999; pvx = pvy = 0; };
      stage.addEventListener('pointerleave', leave); stage.addEventListener('pointercancel', leave);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (L.p.count !== built) build();
        const wind = L.p.wind, k = L.p.stiff, damp = 2 * Math.sqrt(k) * 0.28;
        for (let i = 0; i < gust.length; i++) gust[i] = EX.noise(i * 0.06 - t * 0.9, t * 0.15, 1.5);
        pvx *= Math.pow(0.02, d); pvy *= Math.pow(0.02, d);
        const R = 70, speed = Math.hypot(pvx, pvy);
        // sky, moon, hills
        const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, C.navy); sky.addColorStop(0.65, C.bg); g.fillStyle = sky; g.fillRect(0, 0, W, H);
        g.fillStyle = C.cream; g.globalAlpha = 0.9; g.beginPath(); g.arc(520, 70, 26, 0, 7); g.fill();
        g.globalAlpha = 0.08; g.beginPath(); g.arc(520, 70, 60, 0, 7); g.fill(); g.globalAlpha = 1;
        g.fillStyle = '#141a2a'; g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 20) g.lineTo(x, 200 - 30 * EX.noise(x * 0.006, 4.2));
        g.lineTo(W, H); g.fill();
        // blades, one path per depth band
        let band = -1;
        g.beginPath();
        for (let i = 0; i < blades.length; i++) {
          const b = blades[i];
          if (b.band !== band) { if (band >= 0) g.fill(); band = b.band; g.fillStyle = BANDS[band]; g.beginPath(); }
          const gu = gust[Math.max(0, Math.min(gust.length - 1, (b.x / 8) | 0))];
          let target = wind * (0.12 + 0.75 * gu * gu) + Math.sin(t * 3 + b.ph) * 0.05 * wind;
          if (px > -900) {
            const mx = b.x + Math.sin(b.a) * b.h * 0.55, my = b.y - b.h * 0.55, ox = mx - px, oy = (my - py) * 1.3, dd = Math.hypot(ox, oy);
            if (dd < R) {
              const f = 1 - dd / R;
              target += (ox >= 0 ? 1 : -1) * f * 1.3;
              b.v += pvx * 0.012 * f * d * 60 / Math.max(1, b.h * 0.03);
              if (b.puff === 1 && speed > 500) {
                b.puff = -1;
                const tx = b.x + Math.sin(b.a) * b.h, ty = b.y - Math.cos(b.a) * b.h;
                for (let q = 0; q < 14; q++) { sx[si] = tx; sy[si] = ty; svx[si] = pvx * 0.25 + (rnd() - 0.5) * 80; svy[si] = pvy * 0.15 - 30 - rnd() * 60; sl[si] = 3 + rnd() * 3; si = (si + 1) % SEEDS; }
              }
            }
          }
          if (b.puff < 0) { b.puff += d / 6; if (b.puff >= 0) b.puff = 1; }
          b.v += ((target - b.a) * k - b.v * damp) * d;
          b.a = Math.max(-1.45, Math.min(1.45, b.a + b.v * d));
          const sa = Math.sin(b.a), ca = Math.cos(b.a), tx = b.x + sa * b.h, ty = b.y - ca * b.h;
          const cx = b.x + Math.sin(b.a * 0.45) * b.h * 0.55, cy = b.y - Math.cos(b.a * 0.45) * b.h * 0.55;
          g.moveTo(b.x - b.w, b.y + 2);
          g.quadraticCurveTo(cx - b.w * 0.6, cy, tx, ty);
          g.quadraticCurveTo(cx + b.w * 0.6, cy, b.x + b.w, b.y + 2);
          g.closePath();
        }
        g.fill();
        // dandelion puffs
        g.fillStyle = 'rgba(244,239,230,0.85)'; g.beginPath();
        for (const b of blades) if (b.puff > 0) { const tx = b.x + Math.sin(b.a) * b.h, ty = b.y - Math.cos(b.a) * b.h, r = 2 + b.w * 0.9; g.moveTo(tx + r, ty); g.arc(tx, ty, r, 0, 7); }
        g.fill();
        // seeds float off
        g.strokeStyle = 'rgba(244,239,230,0.8)'; g.lineWidth = 1; g.beginPath();
        for (let i = 0; i < SEEDS; i++) {
          if (sl[i] <= 0) continue;
          sl[i] -= d; svx[i] += (wind * 60 - svx[i]) * d * 0.8; svy[i] += (-8 - svy[i]) * d * 0.9;
          sx[i] += svx[i] * d + Math.sin(t * 4 + i) * 0.3; sy[i] += svy[i] * d;
          g.moveTo(sx[i] - 2.5, sy[i] - 2); g.lineTo(sx[i], sy[i]); g.lineTo(sx[i] + 2.5, sy[i] - 2); g.moveTo(sx[i], sy[i]); g.lineTo(sx[i], sy[i] + 3);
        }
        g.stroke();
        // fireflies
        g.globalCompositeOperation = 'lighter';
        for (const f of flies) {
          f.x = W * EX.noise(f.s, t * 0.05, 7) * 1.4 - W * 0.2; f.y = 140 + 200 * EX.noise(f.s, t * 0.05, 9) - 40;
          const a = 0.5 + 0.5 * Math.sin(t * 2.3 + f.s * 3);
          g.fillStyle = `rgba(255,176,32,${(0.15 * a).toFixed(3)})`; g.beginPath(); g.arc(f.x, f.y, 7, 0, 7); g.fill();
          g.fillStyle = `rgba(255,220,120,${(0.9 * a).toFixed(3)})`; g.beginPath(); g.arc(f.x, f.y, 1.6, 0, 7); g.fill();
        }
        g.globalCompositeOperation = 'source-over';
        hint(g, 'move through the grass, flick a dandelion', 28);
      };
    },
  });

  // ---------- 3. lightning on demand ----------
  EX.add({
    cat: 'play', id: 'sky-strike', title: 'Call down lightning', aka: 'click to strike, stepped leader, return stroke, branching bolt, thunder flash',
    tool: 'Canvas 2D + biased random-walk leader', runs: 'CPU',
    notice: 'Click anywhere and a dim stepped leader crawls down from the clouds toward that spot, forking as it searches. When it touches down, the return stroke lights only the connected channel, the sky flashes, the ground sparks and a thunder ring rolls out. Branches that never connected fade, and each strike leaves a glowing scorch.',
    use: 'storm scenes, dramatic reveals, power and energy themes, game spell effects',
    params: [
      { key: 'branch', label: 'Branching', min: 0, max: 0.4, step: 0.01, value: 0.14 },
      { key: 'speed', label: 'Leader speed', min: 300, max: 4000, step: 50, value: 1400, unit: ' px/s' },
      { key: 'storm', label: 'Storm activity', min: 0, max: 2, step: 0.05, value: 0.5, unit: ' strikes/s' },
    ],
    prompt: 'A night storm where a click calls down lightning: a dim stepped leader crawls from the clouds toward the click at {speed}, forking with branch chance {branch}, then a white return stroke lights only the connected channel, the sky flashes, sparks fly and a thunder ring spreads; idle strikes come at {storm}.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(23);
      const ground = x => 300 + 18 * EX.noise(x * 0.008, 2.7) - 9;
      // clouds, drawn once
      const cl = document.createElement('canvas'); cl.width = W; cl.height = 120;
      const cg = cl.getContext('2d');
      for (let i = 0; i < 90; i++) {
        const x = rnd() * W, y = 10 + rnd() * 50, r = 20 + rnd() * 40, gr = cg.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(46,42,90,0.55)'); gr.addColorStop(1, 'rgba(29,27,58,0)'); cg.fillStyle = gr; cg.fillRect(x - r, y - r, r * 2, r * 2);
      }
      const MAXS = 700;
      const mk = () => ({ on: false, phase: 0, age: 0, tx: 0, ty: 0, n: 0, x1: new Float32Array(MAXS), y1: new Float32Array(MAXS), x2: new Float32Array(MAXS), y2: new Float32Array(MAXS), par: new Int16Array(MAXS), main: new Uint8Array(MAXS), depth: new Uint8Array(MAXS), tips: /** @type {{x:number,y:number,a:number,seg:number,main:boolean,life:number}[]} */ ([]) });
      const bolts = [mk(), mk(), mk(), mk(), mk()];
      let next = 0;
      const strike = (tx, ty) => {
        const b = bolts[next]; next = (next + 1) % bolts.length;
        b.on = true; b.phase = 0; b.age = 0; b.n = 0; b.tx = tx; b.ty = Math.min(Math.max(ty, 95), ground(tx));
        const sx0 = tx + (rnd() - 0.5) * 160;
        b.tips = [{ x: sx0, y: 50, a: Math.PI / 2, seg: -1, main: true, life: 1e9 }];
      };
      const SP = 500;
      const spx = new Float32Array(SP), spy = new Float32Array(SP), spvx = new Float32Array(SP), spvy = new Float32Array(SP), spl = new Float32Array(SP);
      let spi = 0;
      /** @type {{x:number,y:number,age:number}[]} */
      const scorch = [], rings = [];
      const RAIN = 160, rx = new Float32Array(RAIN), ry = new Float32Array(RAIN);
      for (let i = 0; i < RAIN; i++) { rx[i] = rnd() * W; ry[i] = rnd() * H; }
      let idle = 0, autoAcc = 0, flash = 0;
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); strike(x, y); idle = 0; });
      strike(330, 300);
      const grow = (b, budget) => {
        let guard = 0;
        while (budget > 0 && b.phase === 0 && guard++ < 400) {
          const tips = b.tips; let used = 0;
          for (let k = tips.length - 1; k >= 0; k--) {
            const p = tips[k];
            const len = 6 + rnd() * 8;
            let a;
            if (p.main) a = Math.atan2(b.ty - p.y, b.tx - p.x) + (rnd() - 0.5) * 1.5;
            else { p.a += (rnd() - 0.5) * 0.9; p.a += (Math.PI / 2 - p.a) * 0.08; a = p.a + (rnd() - 0.5) * 0.6; }
            const nx = p.x + Math.cos(a) * len, ny = p.y + Math.sin(a) * len;
            // keep room for the main channel and its final link to the target
            if (!p.main && b.n > MAXS - 120) { tips.splice(k, 1); continue; }
            if (b.n >= MAXS - 1) { b.phase = 1; break; }
            const s = b.n++;
            b.x1[s] = p.x; b.y1[s] = p.y; b.x2[s] = nx; b.y2[s] = ny; b.par[s] = p.seg; b.main[s] = 0; b.depth[s] = p.main ? 0 : 1;
            p.x = nx; p.y = ny; p.seg = s; p.life--; used += len;
            if (rnd() < L.p.branch * (p.main ? 1 : 0.35) && tips.length < 40) tips.push({ x: nx, y: ny, a: a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.6), seg: s, main: false, life: 5 + rnd() * 22 });
            if (p.main && Math.hypot(b.tx - nx, b.ty - ny) < 14) {
              const f = b.n++; b.x1[f] = nx; b.y1[f] = ny; b.x2[f] = b.tx; b.y2[f] = b.ty; b.par[f] = s; b.depth[f] = 0;
              for (let q = f; q >= 0; q = b.par[q]) b.main[q] = 1;
              b.phase = 1; b.age = 0;
              for (let q = 0; q < 45; q++) { const an = -Math.PI * rnd(), v = 60 + rnd() * 260; spx[spi] = b.tx; spy[spi] = b.ty; spvx[spi] = Math.cos(an) * v; spvy[spi] = Math.sin(an) * v; spl[spi] = 0.4 + rnd() * 0.8; spi = (spi + 1) % SP; }
              if (b.ty >= ground(b.tx) - 2) { scorch.push({ x: b.tx, y: b.ty, age: 0 }); if (scorch.length > 12) scorch.shift(); }
              rings.push({ x: b.tx, y: b.ty, age: 0 }); if (rings.length > 8) rings.shift();
              break;
            }
            if (!p.main && (p.life <= 0 || ny > H || nx < -20 || nx > W + 20)) tips.splice(k, 1);
          }
          budget -= Math.max(used, 1) / Math.max(1, tips.length) * 1.0;
        }
      };
      const intensity = a => Math.max(Math.exp(-a * 7), 0.85 * Math.exp(-Math.abs(a - 0.15) * 45), 0.6 * Math.exp(-Math.abs(a - 0.3) * 45));
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        idle += d;
        if (idle > 1.5 && L.p.storm > 0) { autoAcc += L.p.storm * d * (0.5 + rnd()); if (autoAcc > 1) { autoAcc = 0; const x = 40 + rnd() * (W - 80); strike(x, ground(x)); } }
        flash = 0;
        for (const b of bolts) {
          if (!b.on) continue;
          if (b.phase === 0) { b.age += d; grow(b, L.p.speed * d); if (b.age > 3) b.on = false; }
          else { b.age += d; flash = Math.max(flash, intensity(b.age)); if (b.age > 1.4) b.on = false; }
        }
        const shake = flash > 0.5 ? (flash - 0.5) * 8 : 0;
        g.save();
        g.translate((rnd() - 0.5) * shake, (rnd() - 0.5) * shake);
        // sky and flash
        const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, C.navy); sky.addColorStop(1, C.bg);
        g.fillStyle = sky; g.fillRect(-10, -10, W + 20, H + 20);
        if (flash > 0.01) { g.fillStyle = `rgba(122,92,255,${(flash * 0.35).toFixed(3)})`; g.fillRect(-10, -10, W + 20, H + 20); }
        g.drawImage(cl, 0, 0);
        // rain
        g.strokeStyle = 'rgba(244,239,230,0.18)'; g.lineWidth = 1; g.beginPath();
        for (let i = 0; i < RAIN; i++) { ry[i] += 520 * d; rx[i] -= 60 * d; if (ry[i] > H) { ry[i] -= H + 20; rx[i] = rnd() * (W + 40); } if (rx[i] < -10) rx[i] += W + 20; g.moveTo(rx[i], ry[i]); g.lineTo(rx[i] - 2.5, ry[i] + 12); }
        g.stroke();
        // ground
        g.fillStyle = flash > 0.05 ? '#28244f' : '#17162c'; g.beginPath(); g.moveTo(-10, H + 10);
        for (let x = -10; x <= W + 10; x += 10) g.lineTo(x, ground(x));
        g.lineTo(W + 10, H + 10); g.fill();
        // scorch marks
        g.globalCompositeOperation = 'lighter';
        for (const s of scorch) {
          s.age += d; const a = Math.max(0, 1 - s.age / 6); if (a <= 0) continue;
          const gr = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, 26); gr.addColorStop(0, `rgba(255,90,54,${(0.7 * a).toFixed(3)})`); gr.addColorStop(0.4, `rgba(255,176,32,${(0.25 * a).toFixed(3)})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr; g.fillRect(s.x - 26, s.y - 26, 52, 52);
        }
        // bolts
        g.lineCap = 'round'; g.lineJoin = 'round';
        for (const b of bolts) {
          if (!b.on) continue;
          if (b.phase === 0) {
            g.strokeStyle = `rgba(43,196,230,${(0.35 + 0.25 * rnd()).toFixed(3)})`; g.lineWidth = 1.2; g.beginPath();
            for (let s = 0; s < b.n; s++) { g.moveTo(b.x1[s], b.y1[s]); g.lineTo(b.x2[s], b.y2[s]); }
            g.stroke();
            continue;
          }
          const I = intensity(b.age), fade = Math.max(0, 1 - b.age / 1.1);
          if (fade > 0) {
            g.strokeStyle = `rgba(160,140,255,${((0.35 + 0.5 * I) * fade).toFixed(3)})`; g.lineWidth = 1.2; g.beginPath();
            for (let s = 0; s < b.n; s++) if (!b.main[s]) { g.moveTo(b.x1[s], b.y1[s]); g.lineTo(b.x2[s], b.y2[s]); }
            g.stroke();
          }
          for (const [lw, col, al] of /** @type {[number, string, number][]} */ ([[14, '122,92,255', 0.22], [6, '43,196,230', 0.5], [2.2, '255,255,255', 1]])) {
            g.strokeStyle = `rgba(${col},${(al * I).toFixed(3)})`; g.lineWidth = lw; g.beginPath();
            for (let s = 0; s < b.n; s++) if (b.main[s]) { g.moveTo(b.x1[s], b.y1[s]); g.lineTo(b.x2[s], b.y2[s]); }
            g.stroke();
          }
          // afterimage of the channel, as the eye keeps it
          g.strokeStyle = `rgba(43,196,230,${(0.45 * Math.max(0, 1 - b.age / 1.4)).toFixed(3)})`; g.lineWidth = 1.6; g.beginPath();
          for (let s = 0; s < b.n; s++) if (b.main[s]) { g.moveTo(b.x1[s], b.y1[s]); g.lineTo(b.x2[s], b.y2[s]); }
          g.stroke();
          if (I > 0.05) { const gr = g.createRadialGradient(b.tx, b.ty, 0, b.tx, b.ty, 70); gr.addColorStop(0, `rgba(244,239,230,${(0.6 * I).toFixed(3)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(b.tx - 70, b.ty - 70, 140, 140); }
        }
        // sparks
        g.fillStyle = C.amber; g.beginPath();
        for (let i = 0; i < SP; i++) {
          if (spl[i] <= 0) continue;
          spl[i] -= d; spvy[i] += 500 * d; spx[i] += spvx[i] * d; spy[i] += spvy[i] * d;
          if (spy[i] > ground(spx[i])) { spy[i] = ground(spx[i]); spvy[i] *= -0.35; spvx[i] *= 0.6; }
          g.rect(spx[i] - 1, spy[i] - 1, 2.2, 2.2);
        }
        g.fill();
        g.globalCompositeOperation = 'source-over';
        // thunder rings
        g.lineWidth = 1.5;
        for (const r of rings) {
          r.age += d; const a = Math.max(0, 1 - r.age / 2.2); if (a <= 0) continue;
          g.strokeStyle = `rgba(244,239,230,${(0.25 * a).toFixed(3)})`; g.beginPath(); g.ellipse(r.x, r.y, r.age * 260, r.age * 120, 0, 0, Math.PI * 2); g.stroke();
        }
        g.restore();
        hint(g, 'click anywhere to call a strike');
      };
    },
  });

  // ---------- 4. snow that settles on what you draw ----------
  EX.add({
    cat: 'play', id: 'sky-snowledges', title: 'Snow that settles on your lines', aka: 'draw ledges for snow, snow piles, accumulating snowfall, snow drifts, falling-sand snow',
    tool: 'Canvas 2D + cellular snow grid', runs: 'CPU',
    notice: 'Flakes drift down in a shifting wind and come to rest wherever they land, building soft caps on branches, roofs and every line you draw. Settled snow is a grid of cells that slides off steep edges, so piles grow, spill over the ends and melt slowly from the ground. Drag to draw new ledges, and clear the lines to watch every pile drop.',
    use: 'winter greetings, cozy seasonal backgrounds, interactive holiday cards, kids toys',
    params: [
      { key: 'snow', label: 'Snowfall', min: 100, max: 2000, step: 50, value: 900, unit: ' flakes' },
      { key: 'wind', label: 'Wind', min: 0, max: 1, step: 0.05, value: 0.3 },
      { key: 'melt', label: 'Melt', min: 0.05, max: 1, step: 0.05, value: 0.25 },
    ],
    prompt: 'Snow made of {snow} that drift down in wind of strength {wind} and settle on branches, a roof and every line the user draws, piling into soft caps that spill over the edges and melt from the ground at rate {melt}, cream snow and amber lines on a dark night background.',
    controls: [{ label: 'Clear lines', fn: L => { if (L.clearLines) L.clearLines(); } }, { label: 'Reset', fn: L => { if (L.reset) L.reset(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(31);
      const GW = 320, GH = 180, CS = 2;
      const grid = new Uint8Array(GW * GH), shade = new Uint8Array(GW * GH);
      for (let i = 0; i < shade.length; i++) shade[i] = (rnd() * 3) | 0;
      const off = document.createElement('canvas'); off.width = GW; off.height = GH;
      const octx = off.getContext('2d'); const img = octx.createImageData(GW, GH); const pix = new Uint32Array(img.data.buffer);
      // little-endian ABGR colors
      const SNOW = [0xFFE6EFF4, 0xFFF0F3F7, 0xFFE0D9D2], SHADOW = 0xFFD8C8BE, LINE = 0xFF20B0FF;
      /** Paints a thick segment of line cells between two stage points. */
      const line = (ax, ay, bx, by) => {
        const len = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.ceil(len / CS));
        for (let k = 0; k <= steps; k++) {
          const cx = ((ax + (bx - ax) * k / steps) / CS) | 0, cy = ((ay + (by - ay) * k / steps) / CS) | 0;
          for (let oy = 0; oy < 2; oy++) for (let ox = 0; ox < 2; ox++) { const x = cx + ox, y = cy + oy; if (x >= 0 && x < GW && y >= 0 && y < GH - 1) grid[y * GW + x] = 2; }
        }
      };
      const preset = () => {
        grid.fill(0);
        line(30, 120, 250, 165); line(120, 140, 170, 105);
        line(380, 215, 470, 150); line(470, 150, 560, 215); line(400, 215, 540, 215);
        line(250, 270, 360, 270);
        // a head start: a few cells of snow on every surface
        for (let x = 0; x < GW; x++) {
          for (let y = 1; y < GH; y++) if (grid[y * GW + x] === 2 && grid[(y - 1) * GW + x] === 0) { for (let q = 1; q <= 3 && y - q >= 0; q++) grid[(y - q) * GW + x] = 1; break; }
          for (let y = GH - 4; y < GH; y++) if (grid[y * GW + x] === 0) grid[y * GW + x] = 1;
        }
      };
      preset();
      L.reset = preset;
      L.clearLines = () => { for (let i = 0; i < grid.length; i++) if (grid[i] === 2) grid[i] = 0; };
      const MAXF = 2000;
      const fx = new Float32Array(MAXF), fy = new Float32Array(MAXF), fs = new Float32Array(MAXF), fp = new Float32Array(MAXF);
      for (let i = 0; i < MAXF; i++) { fx[i] = rnd() * W; fy[i] = rnd() * H; fs[i] = rnd(); fp[i] = rnd() * 6.28; }
      let down = false, lx = 0, ly = 0;
      stage.addEventListener('pointerdown', e => { down = true; [lx, ly] = at(stage, e); stage.setPointerCapture(e.pointerId); line(lx, ly, lx, ly); });
      stage.addEventListener('pointermove', e => { if (!down) return; const [x, y] = at(stage, e); line(lx, ly, x, y); lx = x; ly = y; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      /** Rests a flake in the first free cell at or above (x, y). */
      const settle = (x, y) => { while (y >= 0 && grid[y * GW + x] !== 0) y--; if (y >= 0) grid[y * GW + x] = 1; };
      let flip = 0, filled = 0;
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        const nf = Math.min(MAXF, L.p.snow | 0), wind = L.p.wind * 70 * (EX.noise(t * 0.25, 1.3) * 2 - 0.3);
        // flakes fall and land
        for (let i = 0; i < nf; i++) {
          fy[i] += (22 + fs[i] * 26) * d; fx[i] += (wind * (0.6 + fs[i] * 0.6) + Math.sin(t * 1.5 + fp[i]) * 9) * d;
          if (fx[i] < 0) fx[i] += W; else if (fx[i] >= W) fx[i] -= W;
          const x = (fx[i] / CS) | 0, y = (fy[i] / CS) | 0;
          if (y < 0) continue;
          if (y >= GH - 1 || grid[(y + 1) * GW + x] !== 0 || grid[y * GW + x] !== 0) {
            settle(x, Math.min(y, GH - 1));
            fx[i] = rnd() * W; fy[i] = -4 - rnd() * 30;
          }
        }
        // settled snow slides off edges (bottom row first, so each cell moves once)
        flip ^= 1;
        for (let y = GH - 2; y >= 0; y--) {
          const row = y * GW;
          for (let q = 0; q < GW; q++) {
            const x = flip ? q : GW - 1 - q, i = row + x;
            if (grid[i] !== 1) continue;
            if (grid[i + GW] === 0) { grid[i] = 0; grid[i + GW] = 1; continue; }
            const dir = rnd() < 0.5 ? -1 : 1;
            for (const s of [dir, -dir]) {
              const nx = x + s;
              if (nx < 0 || nx >= GW) continue;
              if (grid[i + s] === 0 && grid[i + GW + s] === 0) { grid[i] = 0; grid[i + GW + s] = 1; break; }
            }
          }
        }
        // melt from the ground and from exposed tops
        // per-second rates; deeper ground piles melt faster, so the depth levels off
        const mr = L.p.melt, fr = d * 60;
        const base = (GH - 1) * GW;
        for (let x = 0; x < GW; x++) {
          if (grid[base + x] !== 1) continue;
          let depth = 1;
          for (let y = GH - 2; y >= 0 && grid[y * GW + x] === 1; y--) depth++;
          if (rnd() < mr * 0.01 * fr * (1 + depth / 6 + depth * depth / 200)) grid[base + x] = 0;
        }
        for (let k = 0, kn = mr * 300 * fr * (1 + Math.pow(filled / 6000, 4)); k < kn; k++) { const i = GW + ((rnd() * (grid.length - GW)) | 0); if (grid[i] === 1 && grid[i - GW] === 0 && rnd() < 0.3) grid[i] = 0; }
        // grid to pixels
        filled = 0;
        for (let i = 0; i < grid.length; i++) { const v = grid[i]; if (v === 1) filled++; pix[i] = v === 0 ? 0 : v === 2 ? LINE : (i >= GW && grid[i - GW] === 0 ? 0xFFFFFFFF : (i + GW < grid.length && grid[i + GW] === 0 ? SHADOW : SNOW[shade[i]])); }
        octx.putImageData(img, 0, 0);
        const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, C.navy); sky.addColorStop(1, C.bg);
        g.fillStyle = sky; g.fillRect(0, 0, W, H);
        g.imageSmoothingEnabled = true; g.drawImage(off, 0, 0, W, H);
        g.fillStyle = 'rgba(244,239,230,0.9)'; g.beginPath();
        for (let i = 0; i < nf; i++) { const r = 0.8 + fs[i] * 1.6; g.moveTo(fx[i] + r, fy[i]); g.arc(fx[i], fy[i], r, 0, 7); }
        g.fill();
        hint(g, 'drag to draw ledges for the snow', 28);
      };
    },
  });
})();
