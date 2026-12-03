/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground trampoline: a long springy mat that flings beads when you press it and let go (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;


  EX.add({
    cat: 'play', id: 'w4tramp-bead-thump', title: 'Bead mat you can thump', aka: 'Wave trampoline, bouncing beads on a springy mat, press and release launcher, 1D wave equation toy', tool: 'Canvas 2D + 1D wave equation', runs: 'CPU',
    notice: 'Coloured beads sit on a long springy mat while taps send waves along it and toss the beads into the air. The mat is a line of points joined by springs, and each bead rides the mat until the mat drops away under it. Press the mat down and let go to fling the beads above that spot, or drag along it to make your own waves.',
    use: 'physics explainers, playful footers, wave equation lessons',
    params: [
      { key: 'balls', label: 'Beads', min: 8, max: 60, step: 1, value: 32 },
      { key: 'tension', label: 'Mat tension', min: 3000, max: 20000, step: 500, value: 9000 },
      { key: 'tap', label: 'Tap strength', min: 200, max: 1200, step: 50, value: 900 },
      { key: 'rate', label: 'Taps per minute', min: 0, max: 120, step: 5, value: 50 },
    ],
    prompt: '{balls} small coloured beads resting on a long springy trampoline mat held up by a row of coil springs, mat tension {tension}, an unseen finger taps the mat {rate} times per minute with strength {tap}, waves run along the mat and toss the beads into the air, side view, flat vector style in coral, amber, cyan, green and violet on a near-black background.',
    controls: [{ label: 'Big thump', fn: L => { if (L.thump) L.thump(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const NP = 81, X0 = 40, SP = 7, X1 = X0 + SP * (NP - 1), MY = 250, G = 900, NB = 60;
      const y = new Float32Array(NP), v = new Float32Array(NP);
      const bx = new Float32Array(NB), by = new Float32Array(NB), bvx = new Float32Array(NB), bvy = new Float32Array(NB), br = new Float32Array(NB);
      const cols = [C.coral, C.amber, C.cyan, C.green, C.violet];
      const rnd = EX.rng(77);
      for (let i = 0; i < NB; i++) { br[i] = 5 + rnd() * 4; bx[i] = X0 + 20 + rnd() * (X1 - X0 - 40); by[i] = MY - br[i]; }
      let down = false, mx = 320, my = MY, time = 0, next = 0.5, tapX = 0, tapT = -9;
      const tap = (x, s, wd) => { for (let i = 1; i < NP - 1; i++) v[i] += s * Math.exp(-(((X0 + i * SP - x) / wd) ** 2)); tapX = x; tapT = time; };
      L.thump = () => tap(320, 900, 120);
      const pos = e => { const r = stage.getBoundingClientRect(); mx = (e.clientX - r.left) * W / r.width; my = (e.clientY - r.top) * H / r.height; };
      stage.addEventListener('pointerdown', e => { pos(e); down = true; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', pos);
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const n = L.p.balls | 0, T = L.p.tension;
        next -= d * L.p.rate / 60;
        if (next <= 0) { next += 1; if (!down) tap(X0 + 60 + rnd() * (X1 - X0 - 120), L.p.tap, 30); }
        const pd = down ? Math.max(14, Math.min(58, my - MY + 20)) : 0;
        const SUB = 8, h = d / SUB;
        for (let s = 0; s < SUB; s++) {
          for (let i = 1; i < NP - 1; i++) v[i] += (T * (y[i - 1] + y[i + 1] - 2 * y[i]) - 120 * y[i] - 2.2 * v[i]) * h;
          for (let i = 1; i < NP - 1; i++) {
            y[i] += v[i] * h;
            if (y[i] > 60) { y[i] = 60; if (v[i] > 0) v[i] = 0; } else if (y[i] < -70) { y[i] = -70; if (v[i] < 0) v[i] = 0; }
            if (pd > 0) {
              const req = pd * Math.exp(-(((X0 + i * SP - mx) / 40) ** 2));
              if (y[i] < req) { y[i] += (req - y[i]) * 0.3; v[i] *= 0.5; }
            }
          }
          for (let k = 0; k < n; k++) {
            bvy[k] += G * h; by[k] += bvy[k] * h; bx[k] += bvx[k] * h;
            if (bx[k] < X0 + 12) { bx[k] = X0 + 12; bvx[k] = Math.abs(bvx[k]) * 0.5; } else if (bx[k] > X1 - 12) { bx[k] = X1 - 12; bvx[k] = -Math.abs(bvx[k]) * 0.5; }
            if (by[k] < br[k]) { by[k] = br[k]; bvy[k] = Math.abs(bvy[k]) * 0.4; }
            const f = (bx[k] - X0) / SP, i = Math.min(NP - 2, f | 0), u = f - i;
            const m = MY + y[i] + (y[i + 1] - y[i]) * u, mv = v[i] + (v[i + 1] - v[i]) * u;
            if (by[k] + br[k] > m) {
              by[k] = m - br[k];
              if (bvy[k] > mv) bvy[k] = Math.max(-640, mv - (bvy[k] - mv) * 0.25);
              bvx[k] += (y[i + 1] - y[i]) / SP * G * 0.6 * h; bvx[k] *= 1 - 3 * h;
            }
          }
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // base bar and coil springs
        g.strokeStyle = C.violet; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(X0 - 10, 326); g.lineTo(X1 + 10, 326); g.moveTo(X0, 326); g.lineTo(X0, MY); g.moveTo(X1, 326); g.lineTo(X1, MY); g.stroke();
        g.globalAlpha = 0.55; g.lineWidth = 1.5; g.beginPath();
        for (let i = 4; i < NP - 1; i += 4) {
          const x = X0 + i * SP, top = MY + y[i] + 3;
          g.moveTo(x, top);
          for (let k = 1; k < 8; k++) g.lineTo(x + (k % 2 ? 5 : -5), top + (324 - top) * k / 8);
          g.lineTo(x, 324);
        }
        g.stroke(); g.globalAlpha = 1;
        // tap ring
        const ta = time - tapT;
        if (ta < 0.45) { g.strokeStyle = C.cyan; g.globalAlpha = 1 - ta / 0.45; g.lineWidth = 2; g.beginPath(); g.arc(tapX, MY, 8 + ta * 90, Math.PI, 2 * Math.PI); g.stroke(); g.globalAlpha = 1; }
        // mat
        g.strokeStyle = C.cream; g.lineWidth = 4;
        g.beginPath(); g.moveTo(X0, MY);
        for (let i = 1; i < NP; i++) g.lineTo(X0 + i * SP, MY + y[i]);
        g.stroke();
        // beads
        for (let k = 0; k < n; k++) { g.fillStyle = cols[k % 5]; g.beginPath(); g.arc(bx[k], by[k] - 2, br[k], 0, 6.2832); g.fill(); }
        if (down) { g.strokeStyle = C.cyan; g.lineWidth = 2; g.beginPath(); g.arc(mx, MY + pd + 12, 9, 0, 6.2832); g.stroke(); }
        g.fillStyle = C.cream; g.globalAlpha = 0.5; g.font = '17px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('press the mat and let go to fling the beads', 14, H - 9);
        g.globalAlpha = 1;
      };
    },
  });
})();
