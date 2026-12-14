/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Night sky toys: an aurora curtain you bend by dragging its spline, a meteor shower whose radiant you drag, and star trails around a pole you move (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  /** Fixed star field. @returns {Float32Array} */
  const makeStars = (n, seed) => {
    const r = EX.rng(seed), s = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { s[i * 3] = r() * W; s[i * 3 + 1] = r() * H; s[i * 3 + 2] = 0.3 + r() * r() * 1.4; }
    return s;
  };
  const drawStars = (g, s, t, a) => {
    g.fillStyle = C.cream;
    for (let i = 0; i < s.length; i += 3) {
      g.globalAlpha = a * (0.45 + 0.4 * Math.sin(t * 2 + i));
      g.fillRect(s[i], s[i + 1], s[i + 2], s[i + 2]);
    }
    g.globalAlpha = 1;
  };
  const ridge = (g, seed, base, amp, col) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) g.lineTo(x, base - amp * EX.noise(x * 0.012, seed) - amp * 0.35 * EX.noise(x * 0.05, seed + 5));
    g.lineTo(W, H); g.closePath(); g.fill();
  };

  EX.add({
    cat: 'play', id: 'w4aurora-curtain', title: 'Aurora curtain you bend', aka: 'northern lights, aurora borealis, light curtain, spline drapery, folding rays',
    tool: 'Canvas 2D + Catmull-Rom spline + additive rays', runs: 'CPU',
    notice: 'A green and violet aurora hangs over dark hills, its rays rippling and folding like a curtain in a slow wind. The base of the curtain is a spline through five glowing handles, and hundreds of soft vertical rays are drawn along it with additive blending, their brightness driven by moving noise. Drag any handle to fold the curtain into a new shape, or drag empty sky to pull the nearest fold.',
    use: 'night scene backgrounds, calm loading screens, winter campaign heroes',
    params: [
      { key: 'ripple', label: 'Ripple speed', min: 0, max: 3, step: 0.05, value: 1 },
      { key: 'tall', label: 'Curtain height', min: 40, max: 220, step: 1, value: 140, unit: ' px' },
      { key: 'glow', label: 'Brightness', min: 0.2, max: 1.5, step: 0.05, value: 0.9 },
      { key: 'violet', label: 'Violet fringe', min: 0, max: 1, step: 0.05, value: 0.5 },
    ],
    prompt: 'An aurora borealis curtain over dark hills at night, rays {tall} tall rippling at speed {ripple}, brightness {glow}, violet fringe {violet} on the top edge, the curtain base bent along a draggable spline, additive light rays, starfield, colors green, cyan and violet on near-black navy.',
    controls: [{ label: 'Reset shape', fn: L => { if (L.reset) L.reset(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const stars = makeStars(220, 7);
      const NP = 5, hx = new Float32Array(NP), hy = new Float32Array(NP), bx = new Float32Array(NP), by = new Float32Array(NP);
      const reset = () => { for (let i = 0; i < NP; i++) { bx[i] = 70 + i * 125; by[i] = 220 - 40 * Math.sin(i * 1.3); hx[i] = bx[i]; hy[i] = by[i]; } };
      L.reset = reset; reset();
      // ray sprites: vertical gradient strips, one per palette mix, built once
      const sprite = (top) => {
        const c = document.createElement('canvas'); c.width = 4; c.height = 128;
        const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
        const gr = x.createLinearGradient(0, 0, 0, 128);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.35, top); gr.addColorStop(0.8, C.green); gr.addColorStop(0.93, C.cyan); gr.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = gr; x.fillRect(0, 0, 4, 128); return c;
      };
      const sprG = sprite(C.green), sprV = sprite(C.violet);
      let grab = -1, time = 0;
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); stage.setPointerCapture(e.pointerId);
        let best = 1e9; grab = 0;
        for (let i = 0; i < NP; i++) { const d2 = (hx[i] - x) ** 2 + (hy[i] - y) ** 2; if (d2 < best) { best = d2; grab = i; } }
        bx[grab] = x; by[grab] = y;
      });
      stage.addEventListener('pointermove', e => { if (grab < 0) return; const [x, y] = at(stage, e); bx[grab] = Math.max(10, Math.min(W - 10, x)); by[grab] = Math.max(60, Math.min(H - 20, y)); });
      const up = () => { grab = -1; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      const N = 260, sx = new Float32Array(N), sy = new Float32Array(N);
      const spline = () => {
        for (let k = 0; k < N; k++) {
          const u = k / (N - 1) * (NP - 1), i = Math.min(NP - 2, Math.floor(u)), f = u - i;
          const i0 = Math.max(0, i - 1), i3 = Math.min(NP - 1, i + 2), f2 = f * f, f3 = f2 * f;
          const cr = (p0, p1, p2, p3) => 0.5 * (2 * p1 + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f2 + (-p0 + 3 * p1 - 3 * p2 + p3) * f3);
          sx[k] = cr(hx[i0], hx[i], hx[i + 1], hx[i3]); sy[k] = cr(hy[i0], hy[i], hy[i + 1], hy[i3]);
        }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), p = L.p;
        time += d * p.ripple;
        // handles ease to their targets and sway on their own
        for (let i = 0; i < NP; i++) {
          const sway = grab === i ? 0 : 14 * Math.sin(t * 0.5 + i * 1.7);
          hx[i] += (bx[i] + sway - hx[i]) * Math.min(1, d * 6); hy[i] += (by[i] + sway * 0.6 - hy[i]) * Math.min(1, d * 6);
        }
        spline();
        const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, C.bg); sky.addColorStop(1, C.navy);
        g.fillStyle = sky; g.fillRect(0, 0, W, H);
        drawStars(g, stars, t, 0.8);
        g.globalCompositeOperation = 'lighter';
        for (let k = 0; k < N; k++) {
          const fold = 9 * Math.sin(k * 0.09 + time * 2.1) + 5 * Math.sin(k * 0.23 - time * 3.3);
          const x = sx[k] + fold, y = sy[k];
          const n = EX.noise(k * 0.06 - time * 0.9, time * 0.4);
          const a = p.glow * 0.16 * (0.25 + n * n * 1.8);
          const h = p.tall * (0.6 + 0.6 * EX.noise(k * 0.03 + 9, time * 0.3));
          g.globalAlpha = Math.min(1, a * (1 - p.violet * 0.7)); g.drawImage(sprG, x - 2, y - h, 5, h + 10);
          if (p.violet > 0) { g.globalAlpha = Math.min(1, a * p.violet); g.drawImage(sprV, x - 2, y - h * 1.25, 5, h * 0.9); }
        }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        ridge(g, 3, 300, 70, '#0d1220');
        ridge(g, 11, 335, 40, '#06080f');
        for (let i = 0; i < NP; i++) {
          g.globalAlpha = grab === i ? 0.95 : 0.55; g.strokeStyle = C.cream; g.lineWidth = 1.5;
          g.beginPath(); g.arc(hx[i], hy[i], grab === i ? 9 : 6, 0, Math.PI * 2); g.stroke();
        }
        g.globalAlpha = 1;
        hint(g, 'drag the glowing handles to fold the aurora');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4aurora-meteors', title: 'Meteor shower with a radiant you drag', aka: 'Perseids, shooting stars, meteor radiant, fireball, perspective streaks',
    tool: 'Canvas 2D + particle pool', runs: 'CPU',
    notice: 'Shooting stars streak across a night sky, and every one of them seems to fly out of one point, the radiant, just as in a real meteor shower. Each meteor starts a short way from the radiant and travels straight away from it, leaving a fading trail, and near-radiant meteors look short because they come almost straight at you. Drag the radiant across the sky to aim the shower, and click anywhere else to set off a burst of sparks.',
    use: 'night scene backgrounds, celebration moments, astronomy explainers',
    params: [
      { key: 'rate', label: 'Meteors per second', min: 1, max: 40, step: 1, value: 8 },
      { key: 'speed', label: 'Speed', min: 0.3, max: 2.5, step: 0.05, value: 1 },
      { key: 'trail', label: 'Trail length', min: 10, max: 160, step: 1, value: 70, unit: ' px' },
    ],
    prompt: 'A meteor shower at night with {rate} meteors per second at speed {speed}, all streaking out from one draggable radiant point, trails {trail} long fading behind each head, occasional bright fireballs bursting into sparks, starfield over a dark tree line, cream, amber and cyan on near-black navy.',
    controls: [{ label: 'Fireball', fn: L => { if (L.fire) L.fire(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const stars = makeStars(260, 21), rnd = EX.rng(5);
      const M = 160, mx = new Float32Array(M), my = new Float32Array(M), vx = new Float32Array(M), vy = new Float32Array(M), life = new Float32Array(M), age = new Float32Array(M), big = new Uint8Array(M);
      const S = 400, px = new Float32Array(S), py = new Float32Array(S), pvx = new Float32Array(S), pvy = new Float32Array(S), pl = new Float32Array(S);
      let rx = 420, ry = 80, drag = false, moved = false, acc = 0, flash = 0, si = 0;
      const spawn = (fb) => {
        for (let i = 0; i < M; i++) {
          if (life[i] > 0) continue;
          const ang = rnd() * Math.PI * 2, r0 = 8 + rnd() * 90, sp = (fb ? 140 : 160 + rnd() * 260) * (0.4 + r0 / 90);
          mx[i] = rx + Math.cos(ang) * r0; my[i] = ry + Math.sin(ang) * r0;
          vx[i] = Math.cos(ang) * sp; vy[i] = Math.sin(ang) * sp;
          life[i] = fb ? 1.6 : 0.4 + rnd() * 0.9; age[i] = 0; big[i] = fb ? 1 : 0; return;
        }
      };
      L.fire = () => spawn(true);
      const burst = (x, y) => {
        flash = 1;
        for (let k = 0; k < 70; k++) {
          const a = rnd() * Math.PI * 2, s = 40 + rnd() * 220; si = (si + 1) % S;
          px[si] = x; py[si] = y; pvx[si] = Math.cos(a) * s; pvy[si] = Math.sin(a) * s; pl[si] = 0.6 + rnd() * 0.9;
        }
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); stage.setPointerCapture(e.pointerId);
        moved = false; drag = (x - rx) ** 2 + (y - ry) ** 2 < 40 * 40;
        if (!drag) burst(x, y);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e);
        if (e.buttons && !drag && !moved) { drag = true; }
        if (drag) { moved = true; rx = Math.max(10, Math.min(W - 10, x)); ry = Math.max(10, Math.min(H - 60, y)); }
      });
      const up = () => { drag = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05), p = L.p;
        acc += d * p.rate;
        while (acc >= 1) { acc -= 1; spawn(rnd() < 0.03); }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        if (flash > 0) { g.globalAlpha = flash * 0.18; g.fillStyle = C.cyan; g.fillRect(0, 0, W, H); flash = Math.max(0, flash - d * 2.5); }
        drawStars(g, stars, t, 0.9);
        // radiant marker
        g.globalAlpha = drag ? 0.9 : 0.4 + 0.15 * Math.sin(t * 3); g.strokeStyle = C.amber; g.lineWidth = 1.5;
        g.beginPath(); g.arc(rx, ry, 12, 0, Math.PI * 2); g.moveTo(rx - 20, ry); g.lineTo(rx + 20, ry); g.moveTo(rx, ry - 20); g.lineTo(rx, ry + 20); g.stroke();
        g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
        for (let i = 0; i < M; i++) {
          if (life[i] <= 0) continue;
          mx[i] += vx[i] * d * p.speed; my[i] += vy[i] * d * p.speed; age[i] += d; life[i] -= d;
          const sp = Math.hypot(vx[i], vy[i]) || 1, ux = vx[i] / sp, uy = vy[i] / sp;
          const k = Math.min(1, age[i] * 4) * Math.min(1, life[i] * 3), len = p.trail * (big[i] ? 1.8 : 1) * Math.min(1, age[i] * 3);
          for (let s = 0; s < 4; s++) {
            const a0 = s / 4, a1 = (s + 1) / 4;
            g.globalAlpha = k * (1 - a0) * (big[i] ? 1 : 0.8); g.strokeStyle = s === 0 ? C.cream : big[i] ? C.amber : C.cyan; g.lineWidth = (big[i] ? 4 : 2) * (1 - a0 * 0.7);
            g.beginPath(); g.moveTo(mx[i] - ux * len * a0, my[i] - uy * len * a0); g.lineTo(mx[i] - ux * len * a1, my[i] - uy * len * a1); g.stroke();
          }
          if (big[i] && life[i] <= 0) burst(mx[i], my[i]);
        }
        g.fillStyle = C.amber;
        for (let i = 0; i < S; i++) {
          if (pl[i] <= 0) continue;
          pvy[i] += 90 * d; pvx[i] *= 1 - d * 1.5; pvy[i] *= 1 - d * 1.5; px[i] += pvx[i] * d; py[i] += pvy[i] * d; pl[i] -= d;
          g.globalAlpha = Math.min(1, pl[i]); g.fillRect(px[i] - 1.5, py[i] - 1.5, 3, 3);
        }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        ridge(g, 17, 345, 45, '#05070d');
        hint(g, 'drag the radiant to aim, click the sky for sparks');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4aurora-trails', title: 'Star trails long exposure', aka: 'circumpolar star trails, night photography, pole star, sky rotation, timelapse arcs',
    tool: 'Canvas 2D arcs', runs: 'CPU',
    notice: 'Stars wheel around the celestial pole above a mountain and leave arcs, like a camera shutter left open for hours. Each star keeps a fixed distance from the pole, and its trail is simply an arc whose length is the exposure angle, so no frames are stored. Drag the sky to move the pole and watch every trail swing around the new center.',
    use: 'night photography explainers, calm hero backgrounds, astronomy lessons',
    params: [
      { key: 'expo', label: 'Exposure', min: 0, max: 300, step: 1, value: 90, unit: ' deg' },
      { key: 'spin', label: 'Sky spin', min: 0, max: 1, step: 0.01, value: 0.15 },
      { key: 'count', label: 'Stars', min: 50, max: 900, step: 10, value: 400 },
    ],
    prompt: 'Circumpolar star trails above a dark mountain, {count} stars, an exposure arc of {expo}, the sky spinning at {spin}, trails in cream, amber and cyan arcing around a draggable pole star on a near-black navy sky.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MS = 900, rnd = EX.rng(33), sr = new Float32Array(MS), sa = new Float32Array(MS), sw = new Float32Array(MS), sc = new Uint8Array(MS);
      for (let i = 0; i < MS; i++) { sr[i] = 6 + Math.sqrt(rnd()) * 640; sa[i] = rnd() * Math.PI * 2; sw[i] = 0.4 + rnd() * rnd() * 2; sc[i] = rnd() < 0.7 ? 0 : rnd() < 0.5 ? 1 : 2; }
      const cols = [C.cream, C.amber, C.cyan];
      let pX = 330, pY = 70, tX = 330, tY = 70, drag = false, rot = 0;
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); stage.setPointerCapture(e.pointerId); drag = true; tX = x; tY = y; });
      stage.addEventListener('pointermove', e => { if (!drag) return; const [x, y] = at(stage, e); tX = x; tY = Math.min(H - 40, y); });
      const up = () => { drag = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05), p = L.p;
        rot += d * p.spin;
        pX += (tX - pX) * Math.min(1, d * 5); pY += (tY - pY) * Math.min(1, d * 5);
        const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, C.bg); sky.addColorStop(1, C.navy);
        g.fillStyle = sky; g.fillRect(0, 0, W, H);
        const ex = p.expo * Math.PI / 180, n = Math.min(MS, p.count | 0);
        g.lineCap = 'round';
        for (let i = 0; i < n; i++) {
          const a1 = sa[i] + rot, a0 = a1 - ex, r = sr[i];
          const x = pX + Math.cos(a1) * r, y = pY + Math.sin(a1) * r;
          g.strokeStyle = cols[sc[i]];
          if (ex > 0.002) { g.globalAlpha = 0.55; g.lineWidth = sw[i] * 0.8; g.beginPath(); g.arc(pX, pY, r, a0, a1); g.stroke(); }
          if (x > -5 && x < W + 5 && y > -5 && y < H + 5) { g.globalAlpha = 0.95; g.fillStyle = cols[sc[i]]; g.fillRect(x - sw[i] * 0.6, y - sw[i] * 0.6, sw[i] * 1.2 + 0.5, sw[i] * 1.2 + 0.5); }
        }
        g.globalAlpha = drag ? 0.9 : 0.5; g.strokeStyle = C.amber; g.lineWidth = 1.5;
        g.beginPath(); g.arc(pX, pY, 7, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
        ridge(g, 23, 310, 120, '#0a0d18');
        ridge(g, 29, 340, 40, '#05070d');
        hint(g, 'drag the sky to move the pole star');
      };
    },
  });
})();
