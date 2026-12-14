/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground origami crane: a square sheet folds itself into a paper crane, with a scrubber you drag through the folds and wings that flap when tapped (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
  const U = 1 - Math.SQRT1_2;

  EX.add({
    cat: 'play', id: 'w4crane-origami-fold', title: 'Origami crane that folds itself', aka: 'paper crane, orizuru, fold sequence, paper folding steps, kite fold, flapping bird', tool: 'Canvas 2D + fold line reflection', runs: 'CPU',
    notice: 'A square sheet folds itself into a paper crane in five steps, then the crane flaps its wings. Each flap turns about its fold line: the distance of each corner from the line is scaled by the cosine of the fold angle, and the shade follows the same angle. Drag the slider to move through the folds in both directions, tap the paper for the next fold, and tap the finished crane to make it flap.',
    use: 'step by step explainers, onboarding sequences, loading scenes, logo reveals',
    params: [
      { key: 'size', label: 'Paper size', min: 70, max: 120, step: 1, value: 100, unit: ' px' },
      { key: 'speed', label: 'Time per fold', min: 0.4, max: 3, step: 0.1, value: 1.2, unit: ' s' },
      { key: 'flap', label: 'Wing swing', min: 30, max: 150, step: 5, value: 100, unit: ' deg' },
      { key: 'paper', label: 'Paper color', min: 0, max: 4, step: 1, value: 0 },
    ],
    prompt: 'A square origami sheet with a {size} half diagonal folds itself into a paper crane in five clear steps, {speed} per fold: fold in half, fold both corners down, fold the edges to the middle, pull out the neck and tail, bend the beak and open the wings. Each flap rotates about its fold line with shading that follows the fold angle. At the end the crane flaps its wings through {flap}. Flat vector style, coral paper with a cream back on a near-black background.',
    controls: [
      { label: 'Unfold', fn: L => { if (L.go) L.go(0); } },
      { label: 'Flap', fn: L => { if (L.go) L.go(5); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const TX0 = 90, TX1 = 550, TY = 306, STEPS = 5, CY = 150;
      const NAMES = ['a square sheet', 'fold it in half', 'fold both corners down', 'fold the edges to the middle', 'pull out the neck and tail', 'bend the beak, open the wings'];
      const TINTS = [C.coral, C.amber, C.cyan, C.violet, C.green];
      const OFF = [0, -0.4, -0.5, -0.5, 0.05, 0.05], SCL = [1, 1, 1.4, 1.5, 1.25, 1.25];
      const tmp = new Float32Array(8);
      let p = 0, target = -1, drag = false, idle = 99, hold = 0, wait = 0, rewind = false, flapT = 9, autoFlap = 0, time = 0, pendFlap = false;
      const key = (arr, x) => { const i = Math.min(STEPS - 1, x | 0); return arr[i] + (arr[i + 1] - arr[i]) * sm(x - i); };
      const poly = (q, n, col, sh) => {
        g.beginPath(); g.moveTo(q[0], q[1]);
        for (let i = 2; i < n; i += 2) g.lineTo(q[i], q[i + 1]);
        g.closePath(); g.fillStyle = col; g.fill();
        if (sh > 0) { g.globalAlpha = Math.min(0.8, sh); g.fillStyle = C.bg; g.fill(); }
        g.globalAlpha = 0.55; g.strokeStyle = C.bg; g.stroke(); g.globalAlpha = 1;
      };
      /** Turns the polygon q about the line (x0,y0)-(x1,y1) by e half turns and draws it. */
      const flap = (q, x0, y0, x1, y1, e, cf, cb, sb) => {
        const th = cl(e) * Math.PI, co = Math.cos(th), si = Math.sin(th);
        const dx = x1 - x0, dy = y1 - y0, ln = Math.hypot(dx, dy), ux = dx / ln, uy = dy / ln;
        for (let i = 0; i < q.length; i += 2) {
          const rx = q[i] - x0, ry = q[i + 1] - y0, s = rx * ux + ry * uy, dd = ry * ux - rx * uy;
          tmp[i] = x0 + ux * s - uy * dd * co; tmp[i + 1] = y0 + uy * s + ux * dd * co - Math.abs(dd) * si * 0.3;
        }
        poly(tmp, q.length, co > 0 ? cf : cb, co > 0 ? 0.45 * (1 - co) : sb + (0.45 - sb) * (1 + co));
      };
      /** Draws a triangle that moves from a to b. */
      const morph = (a, b, e, col, sh) => { for (let i = 0; i < 6; i++) tmp[i] = a[i] + (b[i] - a[i]) * e; poly(tmp, 6, col, sh); };
      const TRI_BASE = [-1, 0, 1, 0, 0, 1], TRI_TOP = [-1, 0, 0, -1, 1, 0];
      const DIA = [0, 0, 0.5, 0.5, 0, 1, -0.5, 0.5], F2L = [0, 0, -1, 0, -0.5, 0.5], F2R = [0, 0, 1, 0, 0.5, 0.5];
      const KITE = [0, 0, U, U, 0, 1, -U, U], F3L = [0, 1, -0.5, 0.5, -U, U], F3R = [0, 1, 0.5, 0.5, U, U];
      const K_WING = [-U, U, U, U, 0, U + 0.02], K_TAIL = [U, U, 0, 1, 0, 0], K_NECK = [-U, U, 0, 1, 0, 0], K_BODY = [-U, U, U, U, 0, 1];
      const B_FAR = [-0.2, 0.27, 0.22, 0.27, 0.1, -0.75], B_NEAR = [-0.24, 0.27, 0.24, 0.27, 0.1, -0.75];
      const B_TAIL = [0.3, 0.27, 0.02, 0.27, 0.74, -0.42], B_NECK = [-0.3, 0.27, -0.02, 0.27, -0.66, -0.38], B_BODY = [-0.28, 0.25, 0.28, 0.25, 0, 0.6];
      const wing = (phi, side, col, sh) => {
        tmp[0] = -0.22 - 0.02 * side; tmp[1] = 0.27; tmp[2] = 0.23 + 0.01 * side; tmp[3] = 0.27;
        const co = Math.cos(phi);
        tmp[4] = 0.1 + side * 0.34 * Math.sin(phi); tmp[5] = 0.27 - (side > 0 ? 1.02 : 0.96) * (co < 0 ? co * 0.55 : co);
        poly(tmp, 6, col, sh);
      };
      const drawPaper = tint => {
        const cream = C.cream;
        if (p < 1) {
          poly(TRI_BASE, 6, cream, 0.06 * sm(p * 4));
          flap(TRI_TOP, -1, 0, 1, 0, sm(p), cream, tint, 0);
        } else if (p < 2) {
          const u = p - 1;
          poly(DIA, 8, tint, 0.14 * sm(u * 4));
          flap(F2L, 0, 0, -0.5, 0.5, sm(u / 0.6), tint, tint, 0);
          flap(F2R, 0, 0, 0.5, 0.5, sm((u - 0.4) / 0.6), tint, tint, 0.04);
        } else if (p < 3) {
          const u = p - 2;
          poly(KITE, 8, tint, 0.14 * sm(u * 4));
          flap(F3L, 0, 1, -U, U, sm(u / 0.6), tint, tint, 0);
          flap(F3R, 0, 1, U, U, sm((u - 0.4) / 0.6), tint, tint, 0.04);
        } else {
          const e4 = sm(p - 3), e5 = sm(p - 4);
          const env = flapT < 1.6 ? 1 - flapT / 1.6 : 0;
          const phi = e5 * (0.45 + 0.08 * Math.sin(time * 2.2)) + env * L.p.flap * Math.PI / 180 * (0.5 - 0.5 * Math.cos(flapT * 15)) * e5;
          if (e5 > 0) wing(phi, -1, tint, 0.32); else morph(K_WING, B_FAR, e4, tint, 0.32 * e4);
          morph(K_TAIL, B_TAIL, e4, tint, 0.14 * e4);
          morph(K_NECK, B_NECK, e4, tint, 0.1 * e4);
          if (e5 > 0) {
            tmp[0] = -0.66; tmp[1] = -0.38; tmp[2] = -0.562; tmp[3] = -0.28; tmp[4] = -0.66 - 0.24 * e5; tmp[5] = -0.38 + 0.18 * e5;
            poly(tmp, 6, tint, 0.24);
          }
          morph(K_BODY, B_BODY, e4, tint, 0.2 * e4);
          if (e5 > 0) wing(phi, 1, tint, 0.02 + 0.2 * Math.abs(Math.sin(phi)) * (phi > 1.57 ? 1 : 0.4)); else morph(K_WING, B_NEAR, e4, tint, 0.02);
        }
      };
      const setFromX = x => { target = cl((x - TX0) / (TX1 - TX0)) * STEPS; };
      L.go = v => { idle = 0; rewind = false; hold = 0; drag = false; target = v; pendFlap = v >= STEPS; if (p >= STEPS - 0.02 && pendFlap) { flapT = 0; pendFlap = false; target = -1; } };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e);
        idle = 0; rewind = false; hold = 0; pendFlap = false;
        if (y > 280) { drag = true; setFromX(x); stage.setPointerCapture(e.pointerId); }
        else if (p >= STEPS - 0.02) { flapT = 0; autoFlap = 0; }
        else target = Math.min(STEPS, Math.floor(p + 0.02) + 1);
      });
      stage.addEventListener('pointermove', e => { if (drag) { idle = 0; setFromX(at(stage, e)[0]); } });
      const up = () => { drag = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; idle += d; flapT += d;
        if (drag) p += (target - p) * Math.min(1, d * 14);
        else if (target >= 0) {
          const s = target > p ? 1 : -1;
          p += s * d * (s > 0 ? 1.4 : 3);
          if ((target - p) * s <= 0) { p = target; target = -1; if (pendFlap) { flapT = 0; pendFlap = false; } }
        } else if (idle > 4) {
          if (rewind) { p -= d * 3; if (p <= 0) { p = 0; rewind = false; wait = 0; } }
          else if (p < STEPS) { if (p <= 0 && wait < 0.8) wait += d; else { p = Math.min(STEPS, p + d / L.p.speed); if (p >= STEPS) { flapT = 0; autoFlap = 0; } } }
          else { hold += d; autoFlap += d; if (autoFlap > 2.6) { autoFlap = 0; flapT = 0; } if (hold > 8.5) { hold = 0; rewind = true; } }
        }
        p = Math.max(0, Math.min(STEPS, p));
        const tint = TINTS[Math.max(0, Math.min(4, L.p.paper | 0))];
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const a = L.p.size, sc = key(SCL, p), e5 = sm(p - 4);
        const lift = flapT < 1.6 ? Math.sin(Math.PI * flapT / 1.6) * 0.16 * e5 : 0;
        const bob = Math.sin(time * 1.8) * 0.02 * e5 + Math.sin(time * 1.3) * 0.008;
        // ground shadow
        g.globalAlpha = 0.35 - lift; g.fillStyle = '#000';
        g.beginPath(); g.ellipse(320, CY + 1.12 * a + 8, a * (0.9 - 0.3 * sm(p - 0.5) - lift), 7, 0, 0, 6.2832); g.fill(); g.globalAlpha = 1;
        g.save();
        g.translate(320, CY + (key(OFF, p) + bob - lift) * a * sc);
        g.scale(a * sc, a * sc);
        g.lineWidth = 1.2 / (a * sc); g.lineJoin = 'round';
        drawPaper(tint);
        g.restore();
        // scrubber
        const kx = TX0 + (TX1 - TX0) * p / STEPS;
        g.lineCap = 'round'; g.lineWidth = 4;
        g.globalAlpha = 0.25; g.strokeStyle = C.cream; g.beginPath(); g.moveTo(TX0, TY); g.lineTo(TX1, TY); g.stroke();
        g.globalAlpha = 1; g.strokeStyle = tint; g.beginPath(); g.moveTo(TX0, TY); g.lineTo(kx, TY); g.stroke();
        for (let i = 0; i <= STEPS; i++) {
          const x = TX0 + (TX1 - TX0) * i / STEPS;
          g.globalAlpha = i <= p + 0.01 ? 1 : 0.4; g.fillStyle = i <= p + 0.01 ? tint : C.cream;
          g.beginPath(); g.arc(x, TY, 4.5, 0, 6.2832); g.fill();
        }
        g.globalAlpha = 1; g.fillStyle = C.cream; g.beginPath(); g.arc(kx, TY, drag ? 12 : 10, 0, 6.2832); g.fill();
        g.fillStyle = C.bg; g.beginPath(); g.arc(kx, TY, 3.5, 0, 6.2832); g.fill();
        // labels
        const done = p >= STEPS - 0.02, k = p <= 0.001 ? 0 : Math.min(STEPS, Math.ceil(p - 0.001));
        g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.font = '600 20px system-ui, sans-serif';
        g.globalAlpha = 0.9; g.fillStyle = tint; g.fillText(k + ' / ' + STEPS, 14, 30);
        g.fillStyle = C.cream; g.fillText(done ? 'a paper crane' : NAMES[k], 74, 30);
        g.globalAlpha = 0.5; g.font = '19px system-ui, sans-serif';
        g.fillText(done ? 'tap the crane to flap its wings' : 'drag the slider to fold, or tap the paper', 14, H - 14);
        g.globalAlpha = 1;
      };
    },
  });
})();
