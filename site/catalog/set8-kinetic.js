/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Kinetic wind sculptures in lit dusk scenes that you blow on (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;

  EX.add({
    cat: 'play', id: 'w4kinetic-dusk-moire', title: 'Dusk wind sculpture with moire rings', aka: 'kinetic wind sculpture, counter-rotating rings, moire spiral, wind spinner, backlit sculpture at sunset',
    tool: 'Canvas 2D + layered spiral blades', runs: 'CPU',
    notice: 'A tall wind sculpture stands on a hill in front of a setting sun, with four nested rings of thin curved blades on one axle. Each ring catches the wind with an opposite blade pitch and its own inertia, so the rings turn against each other and their overlapping lines form moire spirals that bloom and fold. Drag across the sky to blow a gust in that direction, and tap to give a quick puff.',
    use: 'title backgrounds, calm loops for ambient screens, moire and op-art studies, kinetic art pitches',
    params: [
      { key: 'blades', label: 'Blades per ring', min: 8, max: 72, step: 1, value: 44 },
      { key: 'breeze', label: 'Breeze', min: 0, max: 2, step: 0.05, value: 0.7 },
      { key: 'twist', label: 'Blade twist', min: 0, max: 2.5, step: 0.05, value: 1.1, unit: ' rad' },
    ],
    prompt: 'A backlit kinetic wind sculpture on a dark hilltop at dusk, four nested rings of {blades} thin curved blades on one axle that counter-rotate in a breeze of strength {breeze}, each blade twisted by {twist} so the overlapping rings form shifting moire spirals, a huge low sun glowing behind it, layered violet hills, swaying grass and wind streaks, film grain, warm coral and amber palette on near black.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const cv = /** @type {HTMLCanvasElement} */ (stage);
      const rnd = EX.rng(41);
      const SX = 400, SY = 268, SR = 92;          // sun
      const AX = 400, AY = 146;                    // axle (rest position)
      const hillY = x => 318 - 66 * Math.exp(-Math.pow((x - AX) / 210, 2)) + 5 * Math.sin(x * 0.021) + 3 * Math.sin(x * 0.057 + 1);

      // static backdrop: sky, sun, far hills, mist, grain, vignette
      const bg = document.createElement('canvas'); bg.width = W; bg.height = H;
      const b = /** @type {CanvasRenderingContext2D} */ (bg.getContext('2d'));
      const sky = b.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#07070d'); sky.addColorStop(0.3, C.navy); sky.addColorStop(0.55, '#4a2f6e');
      sky.addColorStop(0.72, '#b4475a'); sky.addColorStop(0.85, C.coral); sky.addColorStop(1, C.amber);
      b.fillStyle = sky; b.fillRect(0, 0, W, H);
      const glow = b.createRadialGradient(SX, SY, 10, SX, SY, 330);
      glow.addColorStop(0, 'rgba(255,176,32,0.55)'); glow.addColorStop(0.35, 'rgba(255,90,54,0.28)'); glow.addColorStop(1, 'rgba(255,90,54,0)');
      b.fillStyle = glow; b.fillRect(0, 0, W, H);
      const disc = b.createRadialGradient(SX, SY - 20, 4, SX, SY, SR);
      disc.addColorStop(0, '#fff6dc'); disc.addColorStop(0.55, '#ffd27a'); disc.addColorStop(0.9, C.amber); disc.addColorStop(1, 'rgba(255,176,32,0)');
      b.fillStyle = disc; b.beginPath(); b.arc(SX, SY, SR, 0, 7); b.fill();
      // thin cloud bands across the sun
      for (let i = 0; i < 5; i++) {
        const y = 196 + i * 13 + rnd() * 5;
        b.fillStyle = `rgba(122,60,110,${0.18 + 0.1 * rnd()})`;
        b.beginPath(); b.ellipse(SX - 60 + rnd() * 140, y, 90 + rnd() * 120, 1.6 + rnd() * 1.8, 0, 0, 7); b.fill();
      }
      // far ridges
      const ridge = (base, amp, f, ph, col) => {
        b.fillStyle = col; b.beginPath(); b.moveTo(0, H);
        for (let x = 0; x <= W; x += 4) b.lineTo(x, base - amp * EX.noise(x * f, ph) - 8 * Math.sin(x * 0.011 + ph));
        b.lineTo(W, H); b.closePath(); b.fill();
      };
      ridge(262, 38, 0.012, 3.1, '#5b2d5e');
      const mist = b.createLinearGradient(0, 230, 0, 300);
      mist.addColorStop(0, 'rgba(255,90,54,0)'); mist.addColorStop(1, 'rgba(255,140,80,0.35)');
      b.fillStyle = mist; b.fillRect(0, 230, W, 70);
      ridge(290, 30, 0.017, 7.7, '#2c1838');
      // stars that stay
      for (let i = 0; i < 70; i++) { b.fillStyle = `rgba(244,239,230,${0.15 + 0.5 * rnd() * rnd()})`; b.fillRect(rnd() * W, rnd() * 120, 1, 1); }
      // grain
      const img = b.getImageData(0, 0, W, H), px = img.data;
      for (let i = 0; i < px.length; i += 4) { const n = (rnd() - 0.5) * 14; px[i] += n; px[i + 1] += n; px[i + 2] += n; }
      b.putImageData(img, 0, 0);
      const vig = b.createRadialGradient(W / 2, H / 2, 140, W / 2, H / 2, 420);
      vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.55)');
      b.fillStyle = vig; b.fillRect(0, 0, W, H);

      // near hill as a cached path
      const hill = new Path2D(); hill.moveTo(0, H);
      for (let x = 0; x <= W; x += 4) hill.lineTo(x, hillY(x));
      hill.lineTo(W, H); hill.closePath();
      const rim = new Path2D();
      for (let x = 0; x <= W; x += 4) (x ? rim.lineTo(x, hillY(x)) : rim.moveTo(x, hillY(x)));

      // twinkling stars, wind streaks and grass
      const tw = Array.from({ length: 24 }, () => [rnd() * W, rnd() * 110, rnd() * 6, 0.6 + rnd()]);
      const NS = 90, st = new Float32Array(NS * 3);
      for (let i = 0; i < NS; i++) { st[i * 3] = rnd() * W; st[i * 3 + 1] = 20 + rnd() * 250; st[i * 3 + 2] = 0.5 + rnd(); }
      const NG = 170, gx = new Float32Array(NG), gh = new Float32Array(NG);
      for (let i = 0; i < NG; i++) { gx[i] = (i + rnd()) * W / NG; gh[i] = 5 + rnd() * 11; }

      // rings: inner radius, outer radius, pitch sign, gain, inertia
      const RINGS = [[14, 56, 1, 1.0, 0.8], [34, 80, -1, 0.85, 1.1], [58, 104, 1, 0.7, 1.5], [82, 126, -1, 0.6, 2.0]];
      const ang = [0, 0.7, 1.9, 3.1], om = [0, 0, 0, 0];
      let wind = 0, gust = 0, lean = 0, down = false, lx = 0, ly = 0, puffX = -99, puffY = 0, puffA = 0;

      const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
      cv.style.touchAction = 'none';
      cv.addEventListener('pointerdown', e => {
        const [x, y] = pos(e); down = true; lx = x; ly = y;
        gust += x < AX ? 2.2 : -2.2; puffX = x; puffY = y; puffA = 1;
        cv.setPointerCapture(e.pointerId);
      });
      cv.addEventListener('pointermove', e => {
        if (!down) return;
        const [x, y] = pos(e);
        gust = Math.max(-7, Math.min(7, gust + (x - lx) * 0.035));
        puffX = x; puffY = y; puffA = Math.min(1, puffA + Math.hypot(x - lx, y - ly) * 0.02);
        lx = x; ly = y;
      });
      const up = () => { down = false; };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

      const DARK = '#120a16';
      const HL = ['rgba(255,214,140,0.18)', 'rgba(255,214,140,0.38)', 'rgba(255,230,180,0.62)', 'rgba(255,246,220,0.9)'];
      const LIGHT = Math.atan2(SY - AY, SX - AX);   // direction from the axle toward the sun
      /** Adds one curved blade to path p (spiral from r0 to r1, swept by sw). */
      const blade = (p, cx, cy, a, r0, r1, sw) => {
        for (let s = 0; s <= 4; s++) {
          const u = s / 4, r = r0 + (r1 - r0) * u, q = a + sw * u * u;
          const x = cx + Math.cos(q) * r, y = cy + Math.sin(q) * r;
          s ? p.lineTo(x, y) : p.moveTo(x, y);
        }
      };
      let paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        const n = Math.round(L.p.blades), twist = L.p.twist;
        // wind: breeze with slow noise gusts, plus your gusts that fade
        const target = L.p.breeze * (0.35 + 1.1 * EX.noise(t * 0.25, 1.3)) + gust;
        wind += (target - wind) * Math.min(1, d * 2.5);
        gust *= Math.exp(-d * 0.9);
        puffA *= Math.exp(-d * 2.5);
        lean += (Math.max(-6, Math.min(6, wind * 2.2)) - lean) * Math.min(1, d * 3);
        const ax = AX + lean, ay = AY + Math.abs(lean) * 0.12;
        for (let k = 0; k < 4; k++) {
          const R = RINGS[k];
          om[k] += (R[2] * wind * R[3] * 2.4 - om[k] * 0.9) * d / R[4];
          ang[k] += om[k] * d;
        }

        g.drawImage(bg, 0, 0);
        for (const s of tw) { g.fillStyle = `rgba(244,239,230,${0.25 + 0.25 * Math.sin(t * s[3] * 2 + s[2])})`; g.fillRect(s[0], s[1], 1.5, 1.5); }

        // wind streaks
        const sp = 18 + Math.abs(wind) * 120, dir = wind >= 0 ? 1 : -1;
        g.strokeStyle = 'rgba(244,239,230,0.13)'; g.lineWidth = 1; g.beginPath();
        for (let i = 0; i < NS; i++) {
          const o = i * 3, f = st[o + 2];
          st[o] += (wind * 90 + 8) * f * d;
          if (st[o] > W + 60) st[o] -= W + 120; else if (st[o] < -60) st[o] += W + 120;
          const y = st[o + 1] + Math.sin(t * 1.3 + st[o] * 0.02 + i) * 3, len = 6 + sp * 0.25 * f;
          g.moveTo(st[o], y); g.lineTo(st[o] - dir * len, y + Math.sin(t + i) * 1.5);
        }
        g.stroke();

        // mast and tripod
        const base = hillY(AX);
        g.lineCap = 'round';
        g.strokeStyle = DARK; g.lineWidth = 4;
        g.beginPath(); g.moveTo(AX - 26, base + 6); g.lineTo(ax, ay + 70); g.lineTo(AX + 26, base + 6); g.stroke();
        g.lineWidth = 5; g.beginPath(); g.moveTo(AX, base + 4); g.quadraticCurveTo(AX + lean * 0.3, (base + ay) / 2, ax, ay); g.stroke();
        g.strokeStyle = 'rgba(255,200,120,0.55)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(AX + 2, base + 2); g.quadraticCurveTo(AX + 2 + lean * 0.3, (base + ay) / 2, ax + 2, ay + 8); g.stroke();

        // rings: dark silhouettes against the sun, then sun glints on the blades facing the light
        paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
        for (let k = 0; k < 4; k++) {
          const R = RINGS[k], sil = new Path2D(), sw = twist * R[2];
          for (let i = 0; i < n; i++) {
            const a = ang[k] + i * 6.283185 / n;
            blade(sil, ax, ay, a, R[0], R[1], sw);
            const mid = a + sw * 0.25 + (R[2] > 0 ? 1.5708 : -1.5708);
            const gl = Math.pow(Math.max(0, Math.cos(mid - LIGHT)), 6) * 0.8 + 0.2 * Math.max(0, Math.cos(a - LIGHT));
            blade(paths[Math.min(3, Math.floor(gl * 4))], ax + 0.7, ay + 0.7, a, R[0], R[1], sw);
          }
          g.strokeStyle = DARK; g.lineWidth = 1.7; g.globalAlpha = 0.92; g.stroke(sil);
          // rim hoops that hold the blades
          g.lineWidth = 1.2; g.globalAlpha = 0.75; g.beginPath(); g.arc(ax, ay, R[1], 0, 7); g.stroke();
          g.globalAlpha = 1;
          // tip weights
          g.fillStyle = k % 2 ? C.amber : C.cream; g.globalAlpha = 0.55;
          for (let i = 0; i < n; i += 2) { const a = ang[k] + i * 6.283185 / n + sw; g.fillRect(ax + Math.cos(a) * R[1] - 1, ay + Math.sin(a) * R[1] - 1, 2, 2); }
          g.globalAlpha = 1;
        }
        g.lineWidth = 0.8;
        for (let j = 0; j < 4; j++) { g.strokeStyle = HL[j]; g.stroke(paths[j]); }
        // hub
        g.fillStyle = DARK; g.beginPath(); g.arc(ax, ay, 9, 0, 7); g.fill();
        g.strokeStyle = C.amber; g.lineWidth = 1.2; g.beginPath(); g.arc(ax, ay, 9, 0.6, 2.6); g.stroke();
        g.fillStyle = C.coral; g.beginPath(); g.arc(ax, ay, 2.5, 0, 7); g.fill();

        // near hill with a sunlit rim, and grass bending in the wind
        g.fillStyle = '#0b0710'; g.fill(hill);
        g.strokeStyle = 'rgba(255,140,80,0.5)'; g.lineWidth = 1.2; g.stroke(rim);
        g.strokeStyle = '#0b0710'; g.lineWidth = 1.3; g.beginPath();
        for (let i = 0; i < NG; i++) {
          const x = gx[i], y = hillY(x) + 2, h = gh[i];
          const bend = Math.max(-1, Math.min(1, wind * 0.35)) * h * 0.9 + Math.sin(t * 2.6 + x * 0.06) * (1 + Math.abs(wind)) * 0.9;
          g.moveTo(x, y); g.quadraticCurveTo(x + bend * 0.3, y - h * 0.6, x + bend, y - h + Math.abs(bend) * 0.3);
        }
        g.stroke();

        // your puff of air
        if (puffA > 0.02) {
          g.strokeStyle = `rgba(244,239,230,${0.35 * puffA})`; g.lineWidth = 1.2;
          for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(puffX, puffY, 8 + j * 9 + (1 - puffA) * 26, 0, 7); g.stroke(); }
        }

        // wind gauge and hint
        g.fillStyle = 'rgba(244,239,230,0.55)'; g.font = '16px system-ui, sans-serif'; g.textAlign = 'left';
        g.fillText(`wind ${wind >= 0 ? '→' : '←'} ${Math.abs(wind).toFixed(1)}`, 16, 24);
        g.fillStyle = 'rgba(244,239,230,0.45)'; g.textAlign = 'right';
        g.fillText('drag across the sky to blow wind', W - 16, 24);
        g.textAlign = 'left';
      };
    },
  });
})();
