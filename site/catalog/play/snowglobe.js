/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Shake toys for the Playground: a glitter jar you shake by dragging and an hourglass you flip with a tap (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4globe-glitter-jar', title: 'Glitter jar you shake', aka: 'calm down jar, sensory bottle, shake toy, swirling glitter, viscous fluid settle',
    tool: 'Canvas 2D + particles in a swirling fluid frame', runs: 'CPU',
    notice: 'A jar of glitter in thick liquid sits on the table and the flakes swirl, twinkle and slowly sink to the bottom. When the jar moves, the liquid lags behind it and starts to spin, and each flake is dragged toward the local liquid flow at a rate set by the viscosity. Grab the jar and shake it hard to stir up a storm, then let go and watch it settle.',
    use: 'calm loading screens, mindful breaks, playful physics explainers',
    params: [
      { key: 'count', label: 'Flakes', min: 200, max: 1800, step: 50, value: 900 },
      { key: 'visc', label: 'Viscosity', min: 0.3, max: 6, step: 0.1, value: 1.6 },
      { key: 'sink', label: 'Sink speed', min: 2, max: 60, step: 1, value: 14 },
    ],
    prompt: 'A glass jar of thick clear liquid with {count} glitter flakes in coral, amber, cyan and violet, viscosity {visc}, flakes sinking at {sink} px per second, the jar shaken so the glitter swirls in a vortex and twinkles, then slowly settles in a heap at the bottom, flat vector style on a near-black background.',
    controls: [{ label: 'Shake it', fn: L => { if (L.shake) L.shake(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 1800, JW = 150, JH = 210;
      const fx = new Float32Array(MAX), fy = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX), fa = new Float32Array(MAX), fs = new Float32Array(MAX), fc = new Uint8Array(MAX);
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.cream];
      const rnd = Math.random;
      for (let i = 0; i < MAX; i++) {
        fx[i] = (rnd() - 0.5) * JW * 0.9; fy[i] = JH / 2 - rnd() * 40; vx[i] = 0; vy[i] = 0;
        fa[i] = rnd() * 6.28; fs[i] = (rnd() - 0.5) * 8; fc[i] = (rnd() * 5) | 0;
      }
      let jx = W / 2, jy = H / 2 + 6, jvx = 0, jvy = 0, tx = jx, ty = jy, tilt = 0;
      let swirl = 0, sx = 0, sy = 0, down = false, ox = 0, oy = 0, idle = 0, auto = 0;
      const kick = () => { swirl = (rnd() < 0.5 ? -1 : 1) * 6; sy -= 50; for (let i = 0; i < MAX; i++) { vx[i] += (rnd() - 0.5) * 260; vy[i] -= rnd() * 320; } };
      L.shake = kick;
      kick();
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e);
        down = true; ox = x - jx; oy = y - jy;
        if (Math.abs(ox) > JW || Math.abs(oy) > JH) { ox = 0; oy = 0; }
        tx = x - ox; ty = y - oy; idle = 0;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => { if (!down) return; const [x, y] = at(stage, e); tx = x - ox; ty = y - oy; idle = 0; });
      const up = () => { down = false; tx = W / 2; ty = H / 2 + 6; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        const n = L.p.count | 0, visc = L.p.visc, sink = L.p.sink;
        idle += d;
        if (!down && idle > 6) { auto = 0.7; idle = 0; kick(); }
        if (auto > 0) { auto -= d; tx = W / 2 + Math.sin(auto * 40) * 70; ty = H / 2 + 6 + Math.cos(auto * 31) * 22; if (auto <= 0) { tx = W / 2; ty = H / 2 + 6; } }
        tx = Math.max(JW / 2 + 10, Math.min(W - JW / 2 - 10, tx)); ty = Math.max(JH / 2 + 8, Math.min(H - JH / 2 - 8, ty));
        // jar follows the target on a stiff spring; its acceleration drives the liquid
        const ax = (tx - jx) * 260 - jvx * 22, ay = (ty - jy) * 260 - jvy * 22;
        jvx += ax * d; jvy += ay * d; jx += jvx * d; jy += jvy * d;
        tilt += ((-jvx * 0.0009) - tilt) * Math.min(1, d * 10);
        sx -= ax * d * 0.9; sy -= ay * d * 0.9;
        swirl += (ax * 0.00004 + (jvx * ay - jvy * ax) * 0.0000002) * d * 60;
        const damp = Math.exp(-d * (0.35 + visc * 0.25));
        sx *= damp; sy *= damp; swirl *= damp; swirl = Math.max(-7, Math.min(7, swirl));
        const k = Math.min(1, d * visc * 3), hw = JW / 2 - 6, hh = JH / 2 - 6;
        for (let i = 0; i < n; i++) {
          const x = fx[i], y = fy[i];
          const sw = Math.abs(swirl);
          const ux = sx - swirl * y * 0.18 + Math.sin(y * 0.05 + t * 0.7) * (3 + sw * 6), uy = sy + swirl * x * 0.18 + Math.sin(x * 0.07 - t * 1.3) * sw * 6 + sink;
          vx[i] += (ux - vx[i]) * k; vy[i] += (uy - vy[i]) * k;
          let nx = x + vx[i] * d, ny = y + vy[i] * d;
          if (nx < -hw) { nx = -hw; vx[i] = Math.abs(vx[i]) * 0.3; } else if (nx > hw) { nx = hw; vx[i] = -Math.abs(vx[i]) * 0.3; }
          const floor = hh - (i % 13) * 0.9 - (1 - (nx / hw) * (nx / hw)) * 10 * Math.min(1, n / 900);
          if (ny > floor) { ny = floor; vy[i] = 0; vx[i] *= 0.8; } else if (ny < -hh) { ny = -hh; vy[i] = Math.abs(vy[i]) * 0.3; }
          fx[i] = nx; fy[i] = ny;
          fa[i] += fs[i] * d * (0.3 + Math.min(3, Math.hypot(vx[i], vy[i]) * 0.02));
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // table
        g.fillStyle = C.navy; g.fillRect(0, H / 2 + JH / 2 + 14, W, H);
        g.save();
        g.translate(jx, jy); g.rotate(tilt);
        // liquid and glass
        g.fillStyle = 'rgba(120,170,220,0.10)';
        g.beginPath(); g.roundRect(-JW / 2, -JH / 2, JW, JH, 22); g.fill();
        for (let i = 0; i < n; i++) {
          const c = Math.cos(fa[i]), s = Math.abs(c);
          g.globalAlpha = 0.35 + 0.65 * s;
          g.fillStyle = s > 0.93 ? C.cream : cols[fc[i]];
          g.fillRect(fx[i] - 2.8 * s - 0.8, fy[i] - 1.6, 5.6 * s + 1.6, 3.2);
        }
        g.globalAlpha = 1;
        g.strokeStyle = C.cream; g.lineWidth = 3; g.globalAlpha = 0.55;
        g.beginPath(); g.roundRect(-JW / 2, -JH / 2, JW, JH, 22); g.stroke();
        g.globalAlpha = 0.18; g.lineWidth = 6;
        g.beginPath(); g.moveTo(-JW / 2 + 16, -JH / 2 + 30); g.lineTo(-JW / 2 + 16, JH / 2 - 40); g.stroke();
        g.globalAlpha = 1;
        g.fillStyle = C.coral; g.beginPath(); g.roundRect(-JW / 2 - 6, -JH / 2 - 22, JW + 12, 22, 6); g.fill();
        g.fillStyle = C.amber; g.fillRect(-JW / 2 - 6, -JH / 2 - 8, JW + 12, 3);
        g.restore();
        hint(g, 'grab the jar and shake it');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4globe-hourglass-flip', title: 'Hourglass you flip', aka: 'sand timer, egg timer, falling sand cone, angle of repose, tap to turn over',
    tool: 'Canvas 2D + cellular automaton sand', runs: 'CPU',
    notice: 'An hourglass trickles sand through its narrow neck, and the grains pile into a cone in the lower bulb while the sand in the upper one sinks toward the neck. Each grain is a cell that falls straight down when it can and slides down a diagonal when it cannot, which is enough to give a stable slope like real sand. Tap anywhere to flip the glass and start the timer again; it also turns itself over when it runs out.',
    use: 'loading states, timers, explaining granular flow',
    params: [
      { key: 'neck', label: 'Neck width', min: 1, max: 5, step: 1, value: 2 },
      { key: 'speed', label: 'Flow speed', min: 1, max: 6, step: 1, value: 2 },
      { key: 'fill', label: 'Sand amount', min: 0.2, max: 0.9, step: 0.05, value: 0.6 },
    ],
    prompt: 'An hourglass with a neck {neck} grains wide, sand flowing at speed {speed}, filled to {fill} of one bulb, amber grains falling through the neck and piling into a cone at the angle of repose, the glass flipping over with a smooth half turn when tapped, flat vector style in cream and amber on a near-black background.',
    controls: [{ label: 'Flip', fn: L => { if (L.flip) L.flip(); } }], stepped: true,
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const CS = 4, GW = 44, GH = 78, MID = (GH - 1) / 2;
      const mask = new Uint8Array(GW * GH), cell = new Uint8Array(GW * GH), tmp = new Uint8Array(GW * GH);
      const shades = [C.amber, C.coral, C.cream, C.amber, C.amber];
      let neck = -1, fill = -1, ang = 0, flipping = false, empty = 0, frame = 0;
      const half = (y) => {
        const s = Math.abs(y - MID) / MID;
        return neck / 2 + (GW / 2 - 1 - neck / 2) * Math.sin(Math.min(1, s * 1.25) * Math.PI / 2);
      };
      const build = () => {
        neck = L.p.neck | 0; fill = L.p.fill;
        for (let y = 0; y < GH; y++) {
          const hw = half(y);
          for (let x = 0; x < GW; x++) {
            const inside = y > 0 && y < GH - 1 && Math.abs(x + 0.5 - GW / 2) <= hw;
            mask[y * GW + x] = inside ? 1 : 0;
          }
        }
        cell.fill(0);
        // fill the top bulb from its bottom up to the chosen amount
        let total = 0;
        for (let y = 0; y < MID; y++) for (let x = 0; x < GW; x++) total += mask[y * GW + x];
        let want = Math.floor(total * fill);
        for (let y = Math.floor(MID) - 1; y >= 0 && want > 0; y--) {
          for (let x = 0; x < GW && want > 0; x++) if (mask[y * GW + x]) { cell[y * GW + x] = 1 + ((x * 7 + y * 13) % 5); want--; }
        }
      };
      build();
      const flip = () => { if (!flipping) { flipping = true; ang = 0; } };
      L.flip = flip;
      stage.addEventListener('pointerdown', e => { at(stage, e); flip(); });
      const step = () => {
        frame++;
        const dir = frame & 1;
        for (let y = GH - 2; y >= 0; y--) {
          for (let k = 0; k < GW; k++) {
            const x = dir ? k : GW - 1 - k, i = y * GW + x, c = cell[i];
            if (!c) continue;
            const b = i + GW;
            if (mask[b] && !cell[b]) { cell[b] = c; cell[i] = 0; continue; }
            const s = Math.random() < 0.5 ? -1 : 1;
            for (let q = 0; q < 2; q++) {
              const dx = q ? -s : s, nx = x + dx;
              if (nx < 0 || nx >= GW) continue;
              const j = b + dx;
              if (mask[j] && !cell[j]) { cell[j] = c; cell[i] = 0; break; }
            }
          }
        }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if ((L.p.neck | 0) !== neck || L.p.fill !== fill) build();
        if (flipping) {
          ang += d * Math.PI / 0.7;
          if (ang >= Math.PI) {
            ang = 0; flipping = false; empty = 0;
            for (let i = 0; i < GW * GH; i++) tmp[i] = cell[GW * GH - 1 - i];
            cell.set(tmp);
          }
        } else {
          const n = L.p.speed | 0;
          for (let s = 0; s < n; s++) step();
          let top = 0;
          for (let i = 0; i < Math.floor(MID) * GW; i++) top += cell[i] ? 1 : 0;
          if (top === 0) { empty += d; if (empty > 0.6) flip(); }
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const ox = -GW * CS / 2, oy = -GH * CS / 2;
        const e = flipping ? (0.5 - 0.5 * Math.cos(ang)) * Math.PI : 0;
        g.save();
        g.translate(W / 2, H / 2 + 4); g.rotate(e);
        const sc = 0.98 - 0.25 * Math.sin(e);
        g.scale(sc, sc);
        // glass outline
        g.strokeStyle = C.cream; g.globalAlpha = 0.55; g.lineWidth = 3;
        g.beginPath();
        for (let y = 0; y <= GH; y++) g.lineTo(-half(Math.min(GH - 1, y)) * CS - 3, oy + y * CS);
        for (let y = GH; y >= 0; y--) g.lineTo(half(Math.min(GH - 1, y)) * CS + 3, oy + y * CS);
        g.closePath(); g.stroke();
        g.globalAlpha = 1;
        // frame caps and posts
        g.fillStyle = C.coral;
        g.fillRect(-GW * CS / 2 - 18, oy - 12, GW * CS + 36, 10);
        g.fillRect(-GW * CS / 2 - 18, -oy + 2, GW * CS + 36, 10);
        g.fillStyle = C.violet;
        g.fillRect(-GW * CS / 2 - 14, oy - 2, 6, GH * CS + 4);
        g.fillRect(GW * CS / 2 + 8, oy - 2, 6, GH * CS + 4);
        for (let y = 0; y < GH; y++) {
          for (let x = 0; x < GW; x++) {
            const c = cell[y * GW + x];
            if (!c) continue;
            g.fillStyle = shades[c - 1];
            g.fillRect(ox + x * CS, oy + y * CS, CS, CS);
          }
        }
        g.restore();
        // timer readout of how much sand is still up top
        let top = 0, all = 0;
        for (let i = 0; i < GW * GH; i++) if (cell[i]) { all++; if (i < Math.floor(MID) * GW) top++; }
        g.fillStyle = C.cyan; g.globalAlpha = 0.85; g.font = '22px system-ui, sans-serif'; g.textAlign = 'left';
        g.fillText(flipping ? 'flip' : Math.round(100 * top / Math.max(1, all)) + '% left', 470, 60);
        g.globalAlpha = 1;
        hint(g, 'tap to flip it');
      };
    },
  });
})();
