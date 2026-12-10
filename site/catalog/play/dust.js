/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground dust toy: Brownian dust motes in a sunbeam that your hand stirs into eddies (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4dust-sunbeam', title: 'Dust motes in a sunbeam', aka: 'Brownian dust, light shaft particles, stirred air eddies, window light, floating specks, volumetric beam toy', tool: 'Canvas 2D + Brownian particles + point vortices', runs: 'CPU',
    notice: 'Thousands of tiny dust motes drift through a dark room, and only the ones inside the slanted shaft of window light glow. Each mote takes small random kicks every frame (Brownian motion), and your moving hand drops point vortices that spin the air into eddies and slowly fade. Wave or drag through the beam to stir the dust, and click to clap a puff outward.',
    use: 'calm hero backgrounds, ambient loading screens, atmosphere in game rooms',
    params: [
      { key: 'angle', label: 'Light angle', min: 15, max: 75, step: 1, value: 38, unit: ' deg' },
      { key: 'motes', label: 'Motes', min: 400, max: 3000, step: 100, value: 2000 },
      { key: 'heat', label: 'Brownian jitter', min: 0, max: 3, step: 0.1, value: 1 },
      { key: 'width', label: 'Beam width', min: 30, max: 110, step: 1, value: 64, unit: ' px' },
    ],
    prompt: 'Thousands of tiny dust motes floating in a dark room, glowing only inside a slanted sunbeam from a window at an angle of {angle}, beam half width {width}, {motes} motes in Brownian motion with jitter {heat}, a hand waving through the light and stirring the dust into slow swirling eddies, warm cream and amber light on a near-black background, calm and cinematic.',
    controls: [{ label: 'Clap a puff', fn: L => { if (L.puff) L.puff(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 3000, NV = 24;
      const px = new Float32Array(MAX), py = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX), pz = new Float32Array(MAX);
      const lv = new Uint8Array(MAX);
      const ex = new Float32Array(NV), ey = new Float32Array(NV), es = new Float32Array(NV);
      let ev = 0;
      const rnd = EX.rng(42);
      const FL = 318;
      const cols = ['rgba(244,239,230,0.10)', 'rgba(255,190,90,0.45)', 'rgba(255,214,150,0.75)', 'rgba(255,244,225,1)'];
      for (let i = 0; i < MAX; i++) { px[i] = rnd() * W; py[i] = rnd() * FL; pz[i] = rnd(); }
      let mx = -999, my = -999, lx = 0, ly = 0, over = false, down = false, time = 0, auto = 1.2, puffT = -9, pfx = W / 2, pfy = H / 2;
      const vortex = (x, y, s) => { ex[ev] = x; ey[ev] = y; es[ev] = s; ev = (ev + 1) % NV; };
      const puff = (x, y) => {
        pfx = x; pfy = y; puffT = time;
        const n = L.p.motes | 0;
        for (let i = 0; i < n; i++) {
          const dx = px[i] - x, dy = py[i] - y, d2 = dx * dx + dy * dy + 400;
          if (d2 > 40000) continue;
          const k = 9000 / d2;
          vx[i] += dx * k * 0.12; vy[i] += dy * k * 0.12;
        }
        vortex(x - 30, y, 1400); vortex(x + 30, y, -1400);
      };
      L.puff = () => {
        const a = L.p.angle * Math.PI / 180;
        puff(95 + Math.cos(a) * 200, 60 + Math.sin(a) * 200);
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = lx = x; my = ly = y; down = true; over = true;
        stage.setPointerCapture(e.pointerId);
        puff(x, y);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e);
        over = true;
        const dx = x - lx, dy = y - ly, sp = Math.hypot(dx, dy);
        if (sp > 6 && lx > -900) {
          // a moving hand sheds vortices on both sides of its path, spinning opposite ways
          const nx = -dy / sp, ny = dx / sp, s = Math.min(sp, 40) * 45;
          vortex(x + nx * 18, y + ny * 18, s); vortex(x - nx * 18, y - ny * 18, -s);
          lx = x; ly = y;
        } else if (lx < -900) { lx = x; ly = y; }
        mx = x; my = y;
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { if (!down) { over = false; lx = -999; } });

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const n = L.p.motes | 0, heat = L.p.heat, hw = L.p.width;
        const a = L.p.angle * Math.PI / 180, Dx = Math.cos(a), Dy = Math.sin(a), Nx = -Dy, Ny = Dx;
        const P0x = 95, P0y = 60;
        // a lazy breeze stirs the air by itself so the room never looks still
        auto -= d;
        if (auto <= 0) {
          auto = 1.4 + rnd() * 1.6;
          const s = 120 + rnd() * 260;
          vortex(P0x + Dx * s + Nx * (rnd() - 0.5) * hw, P0y + Dy * s + Ny * (rnd() - 0.5) * hw, (rnd() < 0.5 ? -1 : 1) * (600 + rnd() * 700));
        }
        const fade = Math.exp(-d * 0.9);
        for (let k = 0; k < NV; k++) es[k] *= fade;
        const kick = heat * 38 * Math.sqrt(d), damp = Math.exp(-d * 1.6), drift = 5 * d;
        const ins = 1 / 14;
        for (let i = 0; i < n; i++) {
          let x = px[i], y = py[i], ux = vx[i], uy = vy[i];
          let fx = 0, fy = 0;
          for (let k = 0; k < NV; k++) {
            const s = es[k];
            if (s < 4 && s > -4) continue;
            const dx = x - ex[k], dy = y - ey[k], r2 = dx * dx + dy * dy + 300;
            if (r2 > 26000) continue;
            const f = s / r2;
            fx += -dy * f; fy += dx * f;
          }
          ux = ux * damp + (rnd() - 0.5) * kick + fx * d * 3;
          uy = uy * damp + (rnd() - 0.5) * kick + fy * d * 3 + drift * (0.3 - pz[i]);
          x += ux * d; y += uy * d;
          if (x < -4) x += W + 8; else if (x > W + 4) x -= W + 8;
          if (y < -4) y += FL + 8; else if (y > FL + 4) y -= FL + 8;
          px[i] = x; py[i] = y; vx[i] = ux; vy[i] = uy;
          // brightness from the distance to the shaft axis, with a mullion shadow down the middle
          const rx = x - P0x, ry = y - P0y, along = rx * Dx + ry * Dy, perp = rx * Nx + ry * Ny, ap = perp < 0 ? -perp : perp;
          let b = along < 0 ? 0 : (hw - ap) * ins;
          if (b > 1) b = 1;
          if (b > 0) { b *= 1 - 0.75 * Math.exp(-ap * ap * 0.3); b *= 1 - along / 1100; }
          lv[i] = b <= 0.04 ? 0 : b < 0.3 ? 1 : b < 0.6 ? 2 : 3;
        }

        g.globalCompositeOperation = 'source-over';
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // floor line and the pool of light where the shaft lands
        g.fillStyle = C.navy; g.globalAlpha = 0.55; g.fillRect(0, FL, W, H - FL); g.globalAlpha = 1;
        const L1 = 900;
        g.globalCompositeOperation = 'lighter';
        const sF = (FL - P0y) / Dy, cx = P0x + Dx * sF, rw = hw / Dy;
        g.fillStyle = 'rgba(255,176,32,0.22)';
        g.beginPath(); g.ellipse(cx, FL + 14, rw, 12, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,214,150,0.18)';
        g.beginPath(); g.ellipse(cx, FL + 14, rw * 0.7, 7, 0, 0, Math.PI * 2); g.fill();
        g.save(); g.beginPath(); g.rect(0, 0, W, FL); g.clip();
        const grad = g.createLinearGradient(P0x, P0y, P0x + Dx * 520, P0y + Dy * 520);
        grad.addColorStop(0, 'rgba(255,176,32,0.20)'); grad.addColorStop(1, 'rgba(255,176,32,0.04)');
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(P0x + Nx * hw, P0y + Ny * hw); g.lineTo(P0x + Nx * 1.5, P0y + Ny * 1.5);
        g.lineTo(P0x + Nx * 1.5 + Dx * L1, P0y + Ny * 1.5 + Dy * L1); g.lineTo(P0x + Nx * hw + Dx * L1, P0y + Ny * hw + Dy * L1); g.closePath(); g.fill();
        g.beginPath();
        g.moveTo(P0x - Nx * hw, P0y - Ny * hw); g.lineTo(P0x - Nx * 1.5, P0y - Ny * 1.5);
        g.lineTo(P0x - Nx * 1.5 + Dx * L1, P0y - Ny * 1.5 + Dy * L1); g.lineTo(P0x - Nx * hw + Dx * L1, P0y - Ny * hw + Dy * L1); g.closePath(); g.fill();
        g.restore();
        // motes: dim ones everywhere, bright ones only in the light
        for (let l = 0; l < 4; l++) {
          g.fillStyle = cols[l];
          g.beginPath();
          for (let i = 0; i < n; i++) {
            if (lv[i] !== l) continue;
            const s = l === 0 ? 1 : 0.9 + pz[i] * 1.6;
            g.rect(px[i] - s * 0.5, py[i] - s * 0.5, s, s);
          }
          g.fill();
        }
        g.globalCompositeOperation = 'source-over';
        // the window frame the light pours through
        g.save(); g.translate(P0x, P0y); g.rotate(a + Math.PI / 2);
        g.fillStyle = C.cream; g.globalAlpha = 0.9; g.fillRect(-hw, -4, hw * 2, 8);
        g.fillStyle = C.navy; g.globalAlpha = 1; g.fillRect(-3, -6, 6, 12); g.fillRect(-hw - 5, -6, 5, 12); g.fillRect(hw, -6, 5, 12);
        g.restore();
        // puff ring
        const pa = time - puffT;
        if (pa < 0.6) { g.strokeStyle = C.cream; g.globalAlpha = 0.4 * (1 - pa / 0.6); g.lineWidth = 2; g.beginPath(); g.arc(pfx, pfy, 10 + pa * 160, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
        // the hand: an open palm outline that follows the pointer
        if (over) {
          g.strokeStyle = C.cream; g.globalAlpha = down ? 0.55 : 0.3; g.lineWidth = 2; g.lineCap = 'round';
          g.beginPath(); g.arc(mx, my + 6, 11, 0, Math.PI * 2); g.stroke();
          for (let f = 0; f < 4; f++) { const fx = mx - 9 + f * 6; g.beginPath(); g.moveTo(fx, my - 2); g.lineTo(fx, my - 14 - (f === 1 || f === 2 ? 4 : 0)); g.stroke(); }
          g.beginPath(); g.moveTo(mx + 10, my + 6); g.lineTo(mx + 18, my - 2); g.stroke();
          g.globalAlpha = 1;
        }
        hint(g, 'wave through the light to stir the dust, click to puff');
      };
    },
  });

})();
