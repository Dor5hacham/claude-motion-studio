/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground cloud and sky toys: puffy clouds you sculpt by dragging, a sun you drag down to sunset with long shadows, and a rain cloud that reveals a rainbow (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.55; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  /** @returns {number[]} */
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  /** @returns {number[]} */
  const mix = (a, b, t) => { t = clamp(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  const css = (a, al = 1) => 'rgba(' + (a[0] | 0) + ',' + (a[1] | 0) + ',' + (a[2] | 0) + ',' + al + ')';
  const K = { bg: rgb(C.bg), cream: rgb(C.cream), coral: rgb(C.coral), amber: rgb(C.amber), cyan: rgb(C.cyan), violet: rgb(C.violet), navy: rgb(C.navy), green: rgb(C.green) };

  EX.add({
    cat: 'play', id: 'w4cloud-sculpt', title: 'Sculpt puffy clouds', aka: 'Cloud sculpting, draw clouds with puffs, cumulus builder, drifting cloud doodle, metaball style sky toy', tool: 'Canvas 2D + pooled circle puffs', runs: 'CPU',
    notice: 'Puffy clouds drift across an evening sky, wobble, and slowly melt away. Each cloud is a pile of circles drawn twice: once in a shade color a little lower, then in cream on top, so the pile reads as one soft shape. Drag across the sky to pipe new puffs like icing, or hold still to grow one fat puff pile.',
    use: 'playful hero backgrounds, weather apps, drawing toys for children',
    params: [
      { key: 'size', label: 'Puff size', min: 10, max: 44, step: 1, value: 24 },
      { key: 'wind', label: 'Wind', min: -80, max: 80, step: 1, value: 22 },
      { key: 'life', label: 'Puff life (seconds)', min: 4, max: 60, step: 1, value: 28 },
      { key: 'wobble', label: 'Wobble', min: 0, max: 1, step: 0.05, value: 0.5 },
    ],
    prompt: 'Puffy cartoon clouds built from overlapping circles of radius {size} px, drifting at wind speed {wind} across a deep navy and violet evening sky with an amber sun, each puff wobbling by {wobble} and melting away after {life} seconds, new puffs popping in along a hand-drawn stroke, flat vector style, cream clouds with soft violet undersides.',
    controls: [{ label: 'Clear sky', fn: L => { if (L.clear) L.clear(); } }, { label: 'Puff burst', fn: L => { if (L.burst) L.burst(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 420;
      const px = new Float32Array(MAX), py = new Float32Array(MAX), pr = new Float32Array(MAX), pa = new Float32Array(MAX), ps = new Float32Array(MAX), pl = new Float32Array(MAX);
      const qx = new Float32Array(MAX), qy = new Float32Array(MAX), qr = new Float32Array(MAX);
      const rnd = EX.rng(11);
      let n = 0, down = false, mx = -99, my = -99, lx = 0, ly = 0, time = 0, hold = 0, auto = 3, inside = false;
      const add = (x, y, r, age) => {
        let i = n;
        if (n >= MAX) { i = 0; for (let k = 1; k < n; k++) if (pa[k] / pl[k] > pa[i] / pl[i]) i = k; } else n++;
        px[i] = x; py[i] = y; pr[i] = r; pa[i] = age; ps[i] = rnd(); pl[i] = 0.7 + rnd() * 0.6;
      };
      const cluster = (cx, cy, s, age) => {
        for (let k = 0; k < 9; k++) { const u = k / 8 - 0.5; add(cx + u * 120 * s + (rnd() - 0.5) * 14, cy - (0.25 - u * u) * 70 * s + (rnd() - 0.5) * 12, (17 + rnd() * 13 + (0.25 - u * u) * 40) * s, age); }
      };
      cluster(140, 110, 1, 1); cluster(370, 190, 1.15, 3); cluster(545, 105, 0.75, 2);
      L.clear = () => { n = 0; auto = 4; };
      L.burst = () => { for (let k = 0; k < 4; k++) cluster(80 + rnd() * 480, 60 + rnd() * 190, 0.6 + rnd() * 0.6, 0); };
      const puff = (x, y) => add(x + (rnd() - 0.5) * 8, y + (rnd() - 0.5) * 8, L.p.size * (0.75 + rnd() * 0.5), 0);
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); down = true; inside = true; mx = lx = x; my = ly = y; hold = 0; puff(x, y);
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e); mx = x; my = y; inside = true;
        if (!down) return;
        const step = Math.max(7, L.p.size * 0.55);
        let dist = Math.hypot(x - lx, y - ly), guard = 0;
        while (dist >= step && guard++ < 12) { lx += (x - lx) / dist * step; ly += (y - ly) / dist * step; puff(lx, ly); dist = Math.hypot(x - lx, y - ly); hold = 0; }
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { inside = false; });
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, css(mix(K.navy, K.violet, 0.22)));
      sky.addColorStop(0.7, css(mix(K.navy, K.cyan, 0.3)));
      sky.addColorStop(1, css(mix(K.navy, K.coral, 0.35)));
      const shade = css(mix(K.violet, K.navy, 0.35)), TAU = Math.PI * 2;
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        const wind = L.p.wind, life = L.p.life, wob = L.p.wobble;
        if (down) { hold += d; if (hold > 0.11) { hold = 0; puff(mx + (rnd() - 0.5) * 26, my + (rnd() - 0.5) * 18); } }
        auto -= d;
        if (auto <= 0 && n < 150) { auto = 5 + rnd() * 4; const s = 0.7 + rnd() * 0.6; cluster(wind >= 0 ? -90 : W + 90, 60 + rnd() * 170, s, 0); }
        g.fillStyle = sky; g.fillRect(0, 0, W, H);
        for (let k = 3; k >= 0; k--) { g.globalAlpha = k ? 0.07 : 1; g.fillStyle = C.amber; g.beginPath(); g.arc(548, 66, 26 + k * 16 + (k ? Math.sin(time * 1.3 + k) * 3 : 0), 0, TAU); g.fill(); }
        g.globalAlpha = 1;
        for (let i = n - 1; i >= 0; i--) {
          pa[i] += d;
          const f = pa[i] / (life * pl[i]);
          if (f >= 1) { n--; px[i] = px[n]; py[i] = py[n]; pr[i] = pr[n]; pa[i] = pa[n]; ps[i] = ps[n]; pl[i] = pl[n]; continue; }
          px[i] += wind * (1 + 0.1 * Math.sin(ps[i] * 40)) * d;
          const m = pr[i] + 40;
          if (px[i] > W + m) px[i] -= W + 2 * m; else if (px[i] < -m) px[i] += W + 2 * m;
        }
        for (let i = 0; i < n; i++) {
          const f = pa[i] / (life * pl[i]), k = Math.min(1, pa[i] / 0.35) - 1;
          const pop = 1 + 2.7 * k * k * k + 1.7 * k * k, fade = f > 0.7 ? 1 - ((f - 0.7) / 0.3) ** 2 : 1;
          qr[i] = Math.max(0, pr[i] * pop * fade * (1 + wob * 0.22 * Math.sin(time * 0.9 + ps[i] * 50)));
          qx[i] = px[i] + wob * 7 * Math.sin(time * 0.45 + ps[i] * 31);
          qy[i] = py[i] + wob * 5 * Math.cos(time * 0.6 + ps[i] * 17) + (1 - fade) * -14;
        }
        g.fillStyle = shade; g.beginPath();
        for (let i = 0; i < n; i++) { g.moveTo(qx[i] + qr[i], qy[i] + qr[i] * 0.3 + 3); g.arc(qx[i], qy[i] + qr[i] * 0.3 + 3, qr[i], 0, TAU); }
        g.fill();
        g.fillStyle = C.cream; g.beginPath();
        for (let i = 0; i < n; i++) { g.moveTo(qx[i] + qr[i], qy[i]); g.arc(qx[i], qy[i], qr[i], 0, TAU); }
        g.fill();
        g.fillStyle = C.bg; g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 16) g.lineTo(x, H - 26 - 14 * Math.sin(x * 0.011 + 1) - 7 * Math.sin(x * 0.037));
        g.lineTo(W, H); g.fill();
        if (inside) { g.strokeStyle = C.cream; g.globalAlpha = down ? 0.8 : 0.35; g.lineWidth = 1.5; g.beginPath(); g.arc(mx, my, L.p.size, 0, TAU); g.stroke(); g.globalAlpha = 1; }
        hint(g, 'drag to pipe new cloud puffs');
      };
    }
  });

  EX.add({
    cat: 'play', id: 'w4cloud-sunset', title: 'Drag the sun to sunset', aka: 'Sunset sky gradient, golden hour, long shadows, time of day scrubber, crepuscular rays, dusk to night', tool: 'Canvas 2D gradients + projected shadows', runs: 'CPU',
    notice: 'A sun crosses a sky with drifting clouds and a row of trees, and the whole palette follows its height: blue at noon, amber and coral at the horizon, stars after it sets. Sky colors are blends keyed to sun height, and each tree shadow gets longer as one over the tangent of the sun angle. Drag the sun anywhere, low to the horizon for long shadows and cloud rays, or below it for night.',
    use: 'time of day pickers, weather headers, lighting explainers',
    params: [
      { key: 'clouds', label: 'Clouds', min: 0, max: 8, step: 1, value: 5 },
      { key: 'haze', label: 'Haze glow', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'wind', label: 'Wind', min: 0, max: 60, step: 1, value: 12 },
    ],
    prompt: 'A flat vector landscape where the sun sinks to the horizon: the sky blends from cyan blue to amber and coral, then to navy with stars, {clouds} drifting clouds lit from the sun side cast long dark rays across the sky, a row of round trees throws shadows that stretch as the sun gets low, haze glow {haze} around the sun, cloud drift speed {wind}.',
    controls: [{ label: 'Noon', fn: L => { if (L.go) L.go(0.5); } }, { label: 'Golden hour', fn: L => { if (L.go) L.go(0.9); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const HZ = 258, TAU = Math.PI * 2, NC = 8, NS = 46;
      const rnd = EX.rng(5);
      const cx = new Float32Array(NC), cy = new Float32Array(NC), cs = new Float32Array(NC);
      for (let i = 0; i < NC; i++) { cx[i] = (i * 0.37 % 1) * W + rnd() * 40; cy[i] = 46 + (i * 0.61 % 1) * 150; cs[i] = 0.7 + rnd() * 0.7; }
      const stx = new Float32Array(NS), sty = new Float32Array(NS);
      for (let i = 0; i < NS; i++) { stx[i] = rnd() * W; sty[i] = rnd() * (HZ - 12); }
      const TX = [58, 150, 262, 371, 476, 583], TY = [296, 322, 288, 330, 300, 316], TH = [44, 60, 38, 66, 48, 56];
      let sx = 440, sy = 80, grab = false, idle = 9, u = 0.62, time = 0;
      const place = (x, y) => { sx = clamp(x, 16, W - 16); sy = clamp(y, 22, HZ + 46); };
      L.go = v => { u = v; idle = 9; grab = false; };
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); grab = true; place(x, y); stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { if (!grab) return; const [x, y] = at(stage, e); place(x, y); });
      const up = () => { if (grab) { grab = false; idle = 0; } };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        if (!grab) {
          idle += d;
          if (idle > 3.5) {
            u = (u + d * 0.035) % 1;
            const tx = 40 + 560 * u, ty = HZ + 40 - 265 * Math.sin(Math.PI * u), k = Math.min(1, d * 2.2);
            sx += (tx - sx) * k; sy += (ty - sy) * k;
          }
        }
        const e = (HZ - sy) / (HZ - 22), day = clamp(e * 1.7, 0, 1), night = clamp(-e * 7, 0, 1), lit = 1 - night, haze = L.p.haze;
        const low = clamp(1 - Math.abs(e) * 2.2, 0, 1);
        const top = mix(mix(mix(K.navy, K.violet, 0.4), mix(K.navy, K.cyan, 0.8), day), K.bg, night * 0.85);
        const mid = mix(mix(mix(K.violet, K.coral, 0.55), mix(K.cyan, K.cream, 0.25), day), K.navy, night * 0.9);
        const bot = mix(mix(mix(K.coral, K.amber, 0.6), mix(K.cyan, K.cream, 0.6), day), mix(K.navy, K.violet, 0.3), night);
        const sky = g.createLinearGradient(0, 0, 0, HZ);
        sky.addColorStop(0, css(top)); sky.addColorStop(0.62, css(mid)); sky.addColorStop(1, css(bot));
        g.fillStyle = sky; g.fillRect(0, 0, W, HZ + 1);
        if (night > 0) {
          g.fillStyle = C.cream;
          for (let i = 0; i < NS; i++) { g.globalAlpha = night * (0.45 + 0.4 * Math.sin(time * 2 + i * 1.7)); g.fillRect(stx[i], sty[i], 2, 2); }
          g.globalAlpha = 1;
        }
        const sunCol = mix(K.coral, mix(K.amber, K.cream, 0.55), clamp(e * 2.2, 0, 1));
        const gr = 90 + 240 * haze * (0.4 + low), glow = g.createRadialGradient(sx, sy, 4, sx, sy, gr);
        glow.addColorStop(0, css(sunCol, 0.2 + 0.6 * haze)); glow.addColorStop(1, css(sunCol, 0));
        g.fillStyle = glow; g.fillRect(0, 0, W, HZ + 1);
        const nc = L.p.clouds | 0, wind = L.p.wind;
        for (let i = 0; i < nc; i++) {
          cx[i] += wind * (0.5 + cs[i] * 0.5) * d;
          if (cx[i] > W + 90) cx[i] = -90;
          const dx = cx[i] - sx, dy = cy[i] - sy, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl;
          const len = (70 + 420 * low) * cs[i], w = 26 * cs[i], fx = cx[i] + ux * len, fy = cy[i] + uy * len;
          const ray = g.createLinearGradient(cx[i], cy[i], fx, fy);
          ray.addColorStop(0, css(K.navy, (0.16 + 0.34 * low) * lit)); ray.addColorStop(1, css(K.navy, 0));
          g.fillStyle = ray; g.beginPath();
          g.moveTo(cx[i] - uy * w, cy[i] + ux * w); g.lineTo(cx[i] + uy * w, cy[i] - ux * w);
          g.lineTo(fx + uy * w * 2.4, fy - ux * w * 2.4); g.lineTo(fx - uy * w * 2.4, fy + ux * w * 2.4); g.fill();
        }
        g.fillStyle = css(sunCol); g.beginPath(); g.arc(sx, sy, grab ? 27 : 24, 0, TAU); g.fill();
        if (grab) { g.strokeStyle = C.cream; g.globalAlpha = 0.6; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy, 34, 0, TAU); g.stroke(); g.globalAlpha = 1; }
        const cLit = css(mix(mix(mix(K.coral, K.amber, 0.45), K.cream, day), mix(K.navy, K.violet, 0.45), night * 0.85));
        const cDark = css(mix(mix(mix(K.violet, K.navy, 0.45), mix(K.cyan, K.navy, 0.45), day), K.bg, night * 0.6));
        for (let pass = 0; pass < 2; pass++) {
          g.fillStyle = pass ? cLit : cDark; g.beginPath();
          for (let i = 0; i < nc; i++) {
            const dx = cx[i] - sx, dy = cy[i] - sy, dl = Math.hypot(dx, dy) || 1, s = cs[i];
            const ox = pass ? 0 : dx / dl * 7 * s, oy = pass ? 0 : dy / dl * 7 * s;
            for (let k = 0; k < 5; k++) {
              const q = k / 4 - 0.5, x = cx[i] + q * 84 * s + ox, y = cy[i] - (0.25 - q * q) * 34 * s + oy, r = (13 + (0.25 - q * q) * 44) * s;
              g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU);
            }
          }
          g.fill();
        }
        const ground = mix(mix(mix(K.navy, K.coral, 0.2), mix(K.green, K.navy, 0.5), day), K.bg, night * 0.8);
        g.fillStyle = css(ground); g.fillRect(0, HZ, W, H - HZ);
        g.fillStyle = css(sunCol, 0.35 * lit * (0.3 + low)); g.fillRect(0, HZ, W, 3);
        const ang = Math.max(0.045, e * 1.25), stretch = Math.min(9, 1 / Math.tan(ang));
        if (lit > 0 && e > -0.05) {
          g.fillStyle = css(mix(ground, K.bg, 0.5 * lit * clamp(e * 12 + 0.6, 0, 1)));
          for (let i = 0; i < 6; i++) {
            const dx = TX[i] - sx, dy = (TY[i] - sy) * 0.5, dl = Math.hypot(dx, dy) || 1, len = TH[i] * stretch;
            const ex = TX[i] + dx / dl * len, ey = TY[i] + Math.max(0.04, dy / dl) * len * 0.45, nx = -dy / dl, ny = dx / dl, cr = TH[i] * 0.34;
            g.beginPath(); g.moveTo(TX[i] - nx * 3, TY[i] - ny * 1.5); g.lineTo(TX[i] + nx * 3, TY[i] + ny * 1.5);
            g.lineTo(ex + nx * cr * 0.4, ey + ny * cr * 0.2); g.lineTo(ex - nx * cr * 0.4, ey - ny * cr * 0.2); g.fill();
            g.beginPath(); g.ellipse(ex, ey, cr * clamp(stretch * 0.7, 1, 2.4), cr * 0.5, Math.atan2(ey - TY[i], ex - TX[i]), 0, TAU); g.fill();
          }
        }
        const tree = css(mix(mix(mix(K.navy, K.bg, 0.5), mix(K.green, K.navy, 0.72), day), K.bg, night * 0.7));
        const rim = css(sunCol, 0.55 * lit * (0.35 + low * 0.65));
        for (let i = 0; i < 6; i++) {
          const h = TH[i], r = h * 0.36, ty = TY[i] - h + r * 0.4, sway = Math.sin(time * 1.1 + i * 2) * 1.5;
          const sd = clamp((sx - TX[i]) / 200, -1, 1);
          g.fillStyle = tree; g.fillRect(TX[i] - 2.5, TY[i] - h * 0.6, 5, h * 0.6);
          g.fillStyle = rim; g.beginPath(); g.arc(TX[i] + sway + sd * 3, ty - 1.5, r, 0, TAU); g.fill();
          g.fillStyle = tree; g.beginPath(); g.arc(TX[i] + sway, ty, r, 0, TAU); g.fill();
        }
        const label = night > 0.5 ? 'night' : e < 0.06 ? 'dusk' : e < 0.3 ? 'golden hour' : e < 0.7 ? 'afternoon' : 'high noon';
        g.globalAlpha = 0.6; g.fillStyle = C.cream; g.font = '15px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
        g.fillText(label, W - 14, H - 14); g.globalAlpha = 1;
        hint(g, 'drag the sun down to the horizon');
      };
    }
  });

  EX.add({
    cat: 'play', id: 'w4cloud-rainbow', title: 'Rain cloud that reveals a rainbow', aka: 'Rainbow in the rain, sun shower, rain curtain reveal, antisolar arc, weather mask toy', tool: 'Canvas 2D clip mask + pooled rain drops', runs: 'CPU',
    notice: 'A rain cloud wanders across a sunny evening sky, and a slice of rainbow shows only inside its curtain of rain. The full bow is always there, a set of colored arcs around a point opposite the sun, and the rain column is used as a clip mask that reveals it. Move or drag the pointer to steer the cloud and sweep the rain along the whole arc.',
    use: 'weather apps, reveal and mask explainers, playful loading screens',
    params: [
      { key: 'rain', label: 'Rain drops', min: 60, max: 900, step: 10, value: 420 },
      { key: 'width', label: 'Cloud width', min: 80, max: 320, step: 5, value: 170 },
      { key: 'sun', label: 'Sun height', min: 0, max: 1, step: 0.02, value: 0.3 },
    ],
    prompt: 'A flat vector sun shower: one grey rain cloud {width} px wide drops {rain} slanted cyan rain streaks, and a bright rainbow arc in coral, amber, green, cyan and violet is visible only inside the rain column, the sun at height {sun} on the left, the bow sinking as the sun climbs, deep navy evening sky over dark hills.',
    controls: [{ label: 'Downpour', fn: L => { if (L.pour) L.pour(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 900, HZ = 316, CY = 72, TAU = Math.PI * 2;
      const du = new Float32Array(MAX), dyy = new Float32Array(MAX), dv = new Float32Array(MAX);
      const rnd = EX.rng(23);
      for (let i = 0; i < MAX; i++) { du[i] = rnd() - 0.5; dyy[i] = CY + rnd() * (HZ - CY); dv[i] = 330 + rnd() * 240; }
      let cxp = 200, tx = 200, idle = 9, time = 0, pour = 0;
      L.pour = () => { pour = 3; };
      const steer = e => { const [x] = at(stage, e); tx = clamp(x, 30, W - 30); idle = 0; };
      stage.addEventListener('pointerdown', e => { steer(e); stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', steer);
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, css(mix(K.navy, K.bg, 0.25))); sky.addColorStop(1, css(mix(K.navy, K.cyan, 0.42)));
      const BOW = [C.coral, C.amber, C.green, C.cyan, C.violet];
      const cloudCol = css(mix(K.cream, K.navy, 0.42)), cloudDark = css(mix(K.cream, K.navy, 0.68));
      const bow = (cy0, al) => { g.lineWidth = 11; for (let k = 0; k < 5; k++) { g.globalAlpha = al; g.strokeStyle = BOW[k]; g.beginPath(); g.arc(W / 2, cy0, 262 - k * 10.5, Math.PI, TAU); g.stroke(); } g.globalAlpha = 1; };
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; idle += d; pour = Math.max(0, pour - d);
        if (idle > 3) tx = W / 2 + 235 * Math.sin(time * 0.33);
        cxp += (tx - cxp) * Math.min(1, d * 4);
        const w = L.p.width * (pour > 0 ? 1.25 : 1), n = Math.min(MAX, (L.p.rain | 0) * (pour > 0 ? 2 : 1)), sun = L.p.sun;
        const bowY = HZ + 10 + sun * 150, sunY = 250 - sun * 200;
        g.fillStyle = sky; g.fillRect(0, 0, W, H);
        for (let k = 2; k >= 0; k--) { g.globalAlpha = k ? 0.09 : 1; g.fillStyle = C.amber; g.beginPath(); g.arc(58, sunY, 20 + k * 15, 0, TAU); g.fill(); }
        g.globalAlpha = 1;
        bow(bowY, 0.07);
        g.save(); g.beginPath(); g.moveTo(cxp - w * 0.42, CY); g.lineTo(cxp + w * 0.42, CY); g.lineTo(cxp + w * 0.42 - 34, HZ + 30); g.lineTo(cxp - w * 0.42 - 34, HZ + 30); g.clip();
        g.fillStyle = css(K.cyan, 0.1); g.fillRect(0, 0, W, H);
        bow(bowY, 0.5 + 0.4 * Math.min(1, n / 420));
        g.restore();
        g.strokeStyle = C.cyan; g.lineWidth = 1.5; g.globalAlpha = 0.6; g.beginPath();
        for (let i = 0; i < n; i++) {
          dyy[i] += dv[i] * d;
          if (dyy[i] > HZ + 14) { dyy[i] = CY + rnd() * 20; du[i] = rnd() - 0.5; }
          const x = cxp + du[i] * w * 0.84 - (dyy[i] - CY) * 0.139;
          g.moveTo(x, dyy[i]); g.lineTo(x - 1.7, dyy[i] + 12);
        }
        g.stroke(); g.globalAlpha = 1;
        g.fillStyle = C.bg; g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 16) g.lineTo(x, HZ - 8 - 10 * Math.sin(x * 0.013 + 2) - 5 * Math.sin(x * 0.041));
        g.lineTo(W, H); g.fill();
        for (let pass = 0; pass < 2; pass++) {
          g.fillStyle = pass ? cloudCol : cloudDark; g.beginPath();
          for (let k = 0; k < 7; k++) {
            const q = k / 6 - 0.5, x = cxp + q * w * 0.86, r = w * (0.11 + (0.25 - q * q) * 0.42) * (1 + 0.05 * Math.sin(time * 1.4 + k * 1.9));
            const y = CY - 8 - (0.25 - q * q) * w * 0.3 + (pass ? 0 : r * 0.3 + 3);
            g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU);
          }
          g.fill();
        }
        hint(g, 'move the cloud to sweep the rainbow');
      };
    }
  });
})();
