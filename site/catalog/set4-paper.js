/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Paper toys you can handle: a folding hand fan and a pop-up card (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. */
  const pt = (stage, e) => {
    const r = stage.getBoundingClientRect();
    return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
  };
  const hexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  /** Color string for hex color h scaled by brightness k. */
  const shade = (h, k) => { const c = hexRgb(h); return 'rgb(' + Math.min(255, c[0] * k | 0) + ',' + Math.min(255, c[1] * k | 0) + ',' + Math.min(255, c[2] * k | 0) + ')'; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '15px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, 24); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'paper-fan', title: 'Folding hand fan', aka: 'pleated fan, sensu, accordion fold, paper fan', tool: 'Canvas 2D + pleat shading', runs: 'CPU',
    notice: 'A pleated paper fan breathes open and closed on its own. Each pleat is two facets, and their tilt comes from how far the paper is squeezed, so a closed fan shows hard light and dark stripes and an open fan goes almost flat. Drag around the rivet to open or shut it; flick it fast and it throws paper petals.',
    use: 'loaders, playful reveals, menus that open like a fan, festive intros',
    params: [
      { key: 'ribs', label: 'Pleats', min: 6, max: 28, step: 1, value: 14 },
      { key: 'open', label: 'Widest opening', min: 90, max: 200, step: 5, value: 160, unit: ' deg' },
      { key: 'speed', label: 'Breathing speed', min: 0, max: 2, step: 0.05, value: 0.7 },
    ],
    prompt: 'A pleated paper hand fan with {ribs} pleats that opens up to an angle of {open} and breathes open and shut at speed {speed}, each pleat shaded as two tilted facets so the closed fan shows strong light and dark stripes, sunset bands painted across it, petals thrown off when it is flicked, dark background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const PX = 320, PY = 336, R = 290, R0 = 46;
      const bands = [[R0, 120, C.cream], [120, 200, C.amber], [200, 262, C.coral], [262, R, C.violet]];
      let spread = 1.5, vel = 0, drag = false, idleAt = 0, target = 1.5, time = 0;
      const NP = 140, px = new Float32Array(NP), py = new Float32Array(NP), vx = new Float32Array(NP), vy = new Float32Array(NP), life = new Float32Array(NP), hue = new Uint8Array(NP);
      let pi = 0;
      const pal = [C.coral, C.amber, C.cream, C.violet, C.cyan];
      const aim = (x, y) => { const a = Math.atan2(y - PY, x - PX) + Math.PI / 2; target = Math.abs(a) * 2; };
      stage.addEventListener('pointerdown', e => { drag = true; stage.setPointerCapture(e.pointerId); const [x, y] = pt(stage, e); aim(x, y); });
      stage.addEventListener('pointermove', e => { if (drag) { const [x, y] = pt(stage, e); aim(x, y); } });
      const up = () => { if (drag) { drag = false; idleAt = time + 2.5; } };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time = t;
        const maxS = L.p.open * Math.PI / 180, n = L.p.ribs | 0;
        if (!drag && t > idleAt) target = maxS * (0.5 + 0.48 * Math.sin(t * L.p.speed * 1.6));
        target = Math.max(0.08, Math.min(maxS, target));
        vel += ((target - spread) * 160 - vel * 16) * d; spread += vel * d;
        spread = Math.max(0.06, Math.min(maxS * 1.05, spread));
        // a quick flick throws petals off the rim
        const flick = Math.abs(vel);
        if (flick > 2.5) for (let k = 0; k < Math.min(6, flick | 0); k++) {
          const a = -Math.PI / 2 + (Math.random() - 0.5) * spread, s = 80 + Math.random() * 160 * Math.min(flick / 8, 2);
          px[pi] = PX + Math.cos(a) * R; py[pi] = PY + Math.sin(a) * R; vx[pi] = Math.cos(a) * s + Math.sign(vel) * Math.cos(a + Math.PI / 2) * 60; vy[pi] = Math.sin(a) * s; life[pi] = 1.6; hue[pi] = (Math.random() * 5) | 0; pi = (pi + 1) % NP;
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // pleat tilt: paper width per pleat is fixed, so a narrower pleat must tilt more
        const w0 = maxS * 1.05 / n, w = spread / n, phi = Math.acos(Math.min(1, w / w0));
        const kA = 0.55 + 0.45 * Math.cos(phi - 0.5), kB = 0.35 + 0.45 * Math.cos(phi + 0.5);
        const a0 = -Math.PI / 2 - spread / 2;
        for (let i = 0; i < n; i++) {
          for (let f = 0; f < 2; f++) {
            const aa = a0 + (i + f * 0.5) * w, ab = aa + w * 0.5, k = f ? kB : kA;
            const ca = Math.cos(aa), sa = Math.sin(aa), cb = Math.cos(ab), sb = Math.sin(ab);
            for (const [r1, r2, col] of bands) {
              g.fillStyle = shade(col, k);
              g.beginPath(); g.moveTo(PX + ca * r1, PY + sa * r1); g.lineTo(PX + ca * r2, PY + sa * r2); g.lineTo(PX + cb * r2, PY + sb * r2); g.lineTo(PX + cb * r1, PY + sb * r1); g.closePath(); g.fill();
            }
          }
        }
        // painted sun and a crease line on every mountain fold
        g.strokeStyle = 'rgba(11,11,16,0.35)'; g.lineWidth = 1;
        for (let i = 0; i <= n; i++) { const a = a0 + i * w; g.beginPath(); g.moveTo(PX + Math.cos(a) * R0, PY + Math.sin(a) * R0); g.lineTo(PX + Math.cos(a) * R, PY + Math.sin(a) * R); g.stroke(); }
        // bamboo ribs below the paper and the two guard sticks
        g.strokeStyle = '#8a6a3c'; g.lineWidth = 3;
        for (let i = 0; i <= n; i++) { const a = a0 + i * w; g.beginPath(); g.moveTo(PX, PY); g.lineTo(PX + Math.cos(a) * R0, PY + Math.sin(a) * R0); g.stroke(); }
        g.strokeStyle = '#b08850'; g.lineWidth = 6; g.lineCap = 'round';
        for (const a of [a0, a0 + spread]) { g.beginPath(); g.moveTo(PX, PY); g.lineTo(PX + Math.cos(a) * (R + 4), PY + Math.sin(a) * (R + 4)); g.stroke(); }
        g.lineCap = 'butt';
        g.fillStyle = C.amber; g.beginPath(); g.arc(PX, PY, 8, 0, 7); g.fill();
        g.fillStyle = C.bg; g.beginPath(); g.arc(PX, PY, 3, 0, 7); g.fill();
        // petals
        for (let k = 0; k < NP; k++) {
          if (life[k] <= 0) continue;
          life[k] -= d; vx[k] *= 1 - 1.2 * d; vy[k] += 90 * d; px[k] += vx[k] * d; py[k] += vy[k] * d;
          g.globalAlpha = Math.min(1, life[k]); g.fillStyle = pal[hue[k]];
          g.save(); g.translate(px[k], py[k]); g.rotate(life[k] * 6 + k); g.fillRect(-5, -2.5, 10, 5); g.restore();
        }
        g.globalAlpha = 1;
        hint(g, 'drag around the rivet to open the fan, flick it fast');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'paper-popup', title: 'Pop-up card', aka: 'pop-up book, parallel fold, paper engineering, greeting card', tool: 'Canvas 2D + orthographic 3D faces', runs: 'CPU',
    notice: 'A greeting card opens and a paper town stands up inside it, then folds flat again. Every piece is a parallel fold glued to both pages, so its corner is the sum of two page vectors and it rises with the hinge angle; each face is drawn with an affine canvas transform and shaded by its angle to the light. Drag up or down to open and close the card, and sideways to turn it.',
    use: 'greeting and invite reveals, storybook intros, product unboxing',
    params: [
      { key: 'open', label: 'Opening angle', min: 60, max: 170, step: 5, value: 100, unit: ' deg' },
      { key: 'tilt', label: 'Camera height', min: 10, max: 70, step: 1, value: 30, unit: ' deg' },
      { key: 'speed', label: 'Auto speed', min: 0, max: 2, step: 0.05, value: 0.6 },
    ],
    prompt: 'A pop-up greeting card that opens to an angle of {open} and folds shut again at speed {speed}, a paper town with a house, a tower and a tree standing up on parallel folds, faces shaded by their angle to the light, a sun on the back page, seen from a camera height of {tilt}, dark background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const CW = 400, D = 160, X0 = -CW / 2;
      let th = 0, thV = 0, yaw = 0, drag = false, lx = 0, ly = 0, dragTh = 1, idleAt = 0, time = 0;
      const lt = (() => { const v = [-0.35, 0.55, 0.76], m = Math.hypot(v[0], v[1], v[2]); return v.map(c => c / m); })();
      stage.addEventListener('pointerdown', e => { drag = true; stage.setPointerCapture(e.pointerId); [lx, ly] = pt(stage, e); dragTh = th; });
      stage.addEventListener('pointermove', e => {
        if (!drag) return;
        const [x, y] = pt(stage, e);
        dragTh = Math.max(0, Math.min(Math.PI * 0.97, dragTh - (y - ly) * 0.012));
        yaw = Math.max(-0.7, Math.min(0.7, yaw + (x - lx) * 0.004)); lx = x; ly = y;
      });
      const up = () => { if (drag) { drag = false; idleAt = time + 2.5; } };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      let cy = 1, sy = 0, ce = 1, se = 0;
      const sx = v => v[0] * cy - v[1] * sy;
      const sv = v => -(v[2] * ce - (v[0] * sy + v[1] * cy) * se);
      /** Draws in face space: local (s, t) maps to o + s*ex + t*ey. Returns lambert brightness and whether the front faces the viewer. */
      const face = (o, ex, ey, fn) => {
        const nx = ex[1] * ey[2] - ex[2] * ey[1], ny = ex[2] * ey[0] - ex[0] * ey[2], nz = ex[0] * ey[1] - ex[1] * ey[0];
        const facing = nx * sy * ce + ny * cy * ce + nz * se;
        const k = 0.55 + 0.45 * Math.abs(nx * lt[0] + ny * lt[1] + nz * lt[2]);
        g.save();
        g.transform(sx(ex), sv(ex), sx(ey), sv(ey), 320 + sx(o), 232 + sv(o));
        fn(k, facing > 0);
        g.restore();
      };
      const piece = (x0, wd, a, h, u, col, deco) => {
        const vb = [0, 1, 0], ex = [1, 0, 0];
        face([x0, u[1] * h, u[2] * h], ex, vb, k => { g.fillStyle = shade(col, k * 0.8); g.fillRect(0, 0, wd, a); });
        face([x0, a, 0], ex, u, (k, fr) => { g.fillStyle = shade(col, k); g.fillRect(0, 0, wd, h); deco(k, !fr); });
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time = t;
        const maxT = L.p.open * Math.PI / 180;
        let target = dragTh;
        if (!drag && t > idleAt) {
          const c = 0.5 + 0.5 * Math.cos(t * L.p.speed * 1.4);
          target = maxT * Math.min(1, c * 1.4);
          yaw += (0.3 * Math.sin(t * 0.35) - yaw) * d * 0.8;
        }
        if (drag) target = dragTh;
        thV += ((target - th) * 90 - thV * 11) * d; th += thV * d;
        th = Math.max(0, Math.min(Math.PI * 0.99, th));
        cy = Math.cos(yaw); sy = Math.sin(yaw);
        const e = L.p.tilt * Math.PI / 180; ce = Math.cos(e); se = Math.sin(e);
        const u = [0, Math.cos(th), Math.sin(th)];
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // base page
        face([X0, 0, 0], [1, 0, 0], [0, 1, 0], k => {
          g.fillStyle = shade(C.green, k * 0.75); g.fillRect(0, 0, CW, D);
          g.fillStyle = shade(C.paper, k * 0.9); g.beginPath(); g.moveTo(170, D); g.quadraticCurveTo(200, 80, 150, 0); g.lineTo(190, 0); g.quadraticCurveTo(240, 80, 230, D); g.fill();
        });
        const back = (k, fr) => {
          if (!fr) {
            g.fillStyle = shade(C.navy, k * 1.3); g.fillRect(0, 0, CW, D);
            g.fillStyle = C.amber; g.beginPath(); g.arc(300, 110, 24, 0, 7); g.fill();
            g.strokeStyle = C.amber; g.lineWidth = 3;
            for (let i = 0; i < 10; i++) { const a = i * 0.628 + time * 0.6; g.beginPath(); g.moveTo(300 + Math.cos(a) * 32, 110 + Math.sin(a) * 32); g.lineTo(300 + Math.cos(a) * 42, 110 + Math.sin(a) * 42); g.stroke(); }
            g.fillStyle = shade(C.cream, k); for (let i = 0; i < 14; i++) g.fillRect((i * 97) % 380 + 8, 40 + (i * 53) % 110, 2, 2);
          } else {
            g.fillStyle = shade(C.coral, k); g.fillRect(0, 0, CW, D);
            g.fillStyle = shade(C.cream, k); g.font = 'bold 48px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('open me', CW / 2, D / 2);
          }
        };
        // the outside of the cover faces the camera while the card is nearly shut: then it hides the pieces
        const outside = (-u[2] * cy * ce + u[1] * se) > 0;
        if (!outside) face([X0, 0, 0], [1, 0, 0], u, back);
        // when the cover is on top it hides the folded pieces, so skip them (the roof and antenna would poke past its edge)
        if (!outside) {
          piece(-160, 110, 62, 70, u, C.cream, (k, fr) => {
            if (!fr) return;
            g.fillStyle = shade(C.coral, k); g.beginPath(); g.moveTo(-8, 70); g.lineTo(55, 112); g.lineTo(118, 70); g.fill();
            g.fillStyle = C.amber; g.fillRect(16, 26, 18, 18); g.fillRect(74, 26, 18, 18);
            g.fillStyle = shade(C.violet, k); g.fillRect(45, 0, 20, 34);
          });
          piece(10, 70, 36, 120, u, C.violet, (k, fr) => {
            if (!fr) return;
            for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) { g.fillStyle = (r * 3 + c + ((time * 2) | 0)) % 4 ? shade(C.amber, k) : shade(C.navy, k); g.fillRect(10 + c * 20, 14 + r * 21, 10, 12); }
            g.fillStyle = shade(C.violet, k); g.fillRect(20, 120, 30, 16); g.fillRect(32, 136, 6, 18);
          });
          piece(120, 50, 104, 34, u, '#8a6a3c', (k, fr) => {
            if (!fr) return;
            g.fillStyle = shade(C.green, k); g.beginPath(); g.arc(25, 60, 34, 0, 7); g.arc(6, 44, 20, 0, 7); g.arc(44, 44, 20, 0, 7); g.fill();
          });
        }
        if (outside) face([X0, 0, 0], [1, 0, 0], u, back);
        hint(g, 'drag up or down to open the card, sideways to turn it');
      };
    },
  });
})();
