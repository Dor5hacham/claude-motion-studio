/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground vortex toys: a tornado you drag across a field that spins dust, lifts debris, flings it out and bends the grass, and a bathtub drain whirlpool (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, 30); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4tornado-field', title: 'Tornado you drag across a field', aka: 'Rankine vortex, twister toy, dust funnel, debris tornado, storm chaser, swirling particles', tool: 'Canvas 2D + Rankine vortex', runs: 'CPU',
    notice: 'A dust funnel hangs from a storm cloud and wanders over a grassy field, sucking up planks, leaves and cans, spinning them up the funnel and flinging them out. Each dust grain orbits the axis with Rankine vortex speed: it grows with radius inside the core and falls off as one over radius outside, so the edge spins fastest. Drag anywhere to steer the base of the tornado and watch the grass lean in and the debris lift off.',
    use: 'weather explainers, game feel prototypes, playful hero sections',
    params: [
      { key: 'spin', label: 'Spin', min: 0.3, max: 2, step: 0.05, value: 1 },
      { key: 'width', label: 'Funnel width', min: 30, max: 110, step: 1, value: 62 },
      { key: 'dust', label: 'Dust grains', min: 200, max: 2000, step: 50, value: 1100 },
      { key: 'debris', label: 'Debris pieces', min: 0, max: 80, step: 1, value: 40 },
    ],
    prompt: 'A tornado funnel of {dust} swirling dust grains hanging from a dark storm cloud over a grassy field, funnel width {width} px, spin {spin}, {debris} planks, leaves and cans lifted up the funnel and flung out, grass bending toward the base, Rankine vortex motion, flat vector style in amber, cream, coral and green on a near-black background.',
    controls: [{ label: 'Scatter debris', fn: L => { if (L.scatter) L.scatter(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const GY = 318, TOP = 46, MP = 2000, MD = 80, NG = 150;
      const pa = new Float32Array(MP), ph = new Float32Array(MP), pr = new Float32Array(MP), ps = new Float32Array(MP);
      const dx = new Float32Array(MD), dy = new Float32Array(MD), dvx = new Float32Array(MD), dvy = new Float32Array(MD);
      const drot = new Float32Array(MD), dvr = new Float32Array(MD), da = new Float32Array(MD), dh = new Float32Array(MD);
      const dr = new Float32Array(MD), dtop = new Float32Array(MD), dkind = new Uint8Array(MD), dst = new Uint8Array(MD);
      const gx = new Float32Array(NG), glen = new Float32Array(NG), gph = new Float32Array(NG), gbend = new Float32Array(NG);
      const rnd = Math.random;
      let baseX = 200, baseV = 0, topX = 200, targetX = 200, dragging = false, lastDrag = -10, time = 0;
      for (let i = 0; i < MP; i++) { pa[i] = rnd() * 6.283; ph[i] = rnd(); pr[i] = 0.55 + rnd() * 0.7; ps[i] = 0.6 + rnd() * 0.8; }
      for (let i = 0; i < NG; i++) { gx[i] = (i + rnd() * 0.8) * W / NG; glen[i] = 10 + rnd() * 16; gph[i] = rnd() * 6.283; }
      const scatter = () => {
        for (let k = 0; k < MD; k++) {
          dx[k] = 20 + rnd() * 600; dy[k] = GY - 2; dvx[k] = 0; dvy[k] = 0; drot[k] = rnd() * 6.283; dvr[k] = 0;
          dkind[k] = k % 3; dst[k] = 0;
        }
      };
      L.scatter = scatter;
      scatter();
      // Funnel radius at height h in 0..1, with a wide dust skirt at the ground.
      const funnelR = (h, w) => w * (0.2 + 0.8 * Math.pow(h, 1.4)) + w * 1.1 * Math.max(0, 0.1 - h) / 0.1;
      const axisX = h => baseX + (topX - baseX) * Math.pow(h, 0.7) + Math.sin(time * 1.4 + h * 5) * 10 * h;
      // Rankine angular speed: solid body inside the core, 1/r outside.
      const omega = (r, rc, v) => (r < rc ? v / rc : v * rc / (r * r));
      stage.addEventListener('pointerdown', e => { const [x] = at(stage, e); dragging = true; targetX = x; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { if (!dragging) return; const [x] = at(stage, e); targetX = Math.max(20, Math.min(W - 20, x)); lastDrag = time; });
      const up = () => { dragging = false; lastDrag = time; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const w = L.p.width, V = 230 * L.p.spin, nP = Math.min(MP, L.p.dust | 0), nD = Math.min(MD, L.p.debris | 0);
        if (!dragging && time - lastDrag > 2.5) targetX = 320 + Math.sin(time * 0.21) * 230 + Math.sin(time * 0.57) * 40;
        const prevX = baseX;
        baseX += (targetX - baseX) * Math.min(1, d * (dragging ? 6 : 1.5));
        baseV = (baseX - prevX) / Math.max(d, 1e-4);
        topX += (baseX - topX) * Math.min(1, d * 0.6);
        // Sky and ground.
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.globalAlpha = 0.55; g.fillRect(0, GY, W, H - GY); g.globalAlpha = 1;
        // Storm cloud.
        g.fillStyle = C.navy;
        for (let i = 0; i < 9; i++) {
          const cx = topX + (i - 4) * 62 + Math.sin(time * 0.4 + i * 1.7) * 14;
          g.globalAlpha = 0.85; g.beginPath(); g.ellipse(cx, TOP - 22 + Math.sin(i * 2.3) * 8, 70, 30, 0, 0, 6.283); g.fill();
        }
        g.globalAlpha = 1;
        // Grass: blades lean toward the base (inflow) and whip harder near the core.
        g.strokeStyle = C.green; g.lineWidth = 1.6; g.beginPath();
        for (let i = 0; i < NG; i++) {
          const ox = gx[i] - baseX, r = Math.abs(ox) + 1, rc = w * 0.9;
          const wind = r < rc ? V * r / rc : V * rc / r;
          const target = -Math.sign(ox) * Math.min(1.3, wind / 160) + Math.sin(time * 9 + gph[i]) * Math.min(0.5, wind / 500);
          gbend[i] += (target - gbend[i]) * Math.min(1, d * 8);
          const b = gbend[i], l = glen[i];
          g.moveTo(gx[i], GY + 2);
          g.quadraticCurveTo(gx[i] + b * l * 0.3, GY - l * 0.6, gx[i] + Math.sin(b) * l, GY + 2 - Math.cos(b) * l);
        }
        g.stroke();
        // Dust: back half first (dim), then front half (bright).
        const span = GY - TOP;
        for (let i = 0; i < nP; i++) {
          const h = ph[i], R = funnelR(h, w), r = pr[i] * R;
          pa[i] += omega(r, R * 0.85, V) * d * (0.8 + 0.4 * ps[i]);
          ph[i] += d * (0.12 + 0.2 * ps[i]) * L.p.spin;
          if (ph[i] > 1) { ph[i] = 0; pa[i] = rnd() * 6.283; }
        }
        for (let pass = 0; pass < 2; pass++) {
          g.fillStyle = pass ? C.amber : C.cream;
          g.globalAlpha = pass ? 0.75 : 0.22;
          for (let i = 0; i < nP; i++) {
            const s = Math.sin(pa[i]);
            if ((s > 0) !== (pass === 1)) continue;
            const h = ph[i], r = pr[i] * funnelR(h, w);
            const x = axisX(h) + r * Math.cos(pa[i]), y = GY - h * span + r * s * 0.16;
            const z = 1.2 + ps[i] * (pass ? 1.4 : 0.8);
            g.fillRect(x, y, z, z);
          }
        }
        g.globalAlpha = 1;
        // Debris: on the ground, riding the funnel, or flying free.
        for (let k = 0; k < nD; k++) {
          if (dst[k] === 0) {
            const ox = dx[k] - baseX;
            if (Math.abs(ox) < w * 0.75 && L.p.spin > 0.45) { dst[k] = 1; da[k] = ox > 0 ? 0 : Math.PI; dh[k] = 0.01; dr[k] = Math.abs(ox) / funnelR(0.01, w); dtop[k] = 0.3 + rnd() * 0.6; dvr[k] = (rnd() - 0.5) * 14; }
          } else if (dst[k] === 1) {
            const R = funnelR(dh[k], w);
            dr[k] += (0.95 - dr[k]) * d * 2;
            const r = dr[k] * R, om = omega(r, R * 0.85, V);
            da[k] += om * d;
            dh[k] += d * (0.16 + 0.12 * L.p.spin);
            dx[k] = axisX(dh[k]) + r * Math.cos(da[k]); dy[k] = GY - dh[k] * span + r * Math.sin(da[k]) * 0.16;
            drot[k] += dvr[k] * d;
            if (dh[k] > dtop[k]) {
              dst[k] = 2;
              dvx[k] = -r * om * Math.sin(da[k]) * 0.9 + Math.cos(da[k]) * 90 + baseV * 0.3;
              dvy[k] = -60 - rnd() * 80;
            }
          } else {
            dvy[k] += 320 * d; dvx[k] *= 1 - 0.3 * d;
            dx[k] += dvx[k] * d; dy[k] += dvy[k] * d; drot[k] += dvr[k] * d;
            if (dx[k] < 8) { dx[k] = 8; dvx[k] = Math.abs(dvx[k]) * 0.5; }
            if (dx[k] > W - 8) { dx[k] = W - 8; dvx[k] = -Math.abs(dvx[k]) * 0.5; }
            if (dy[k] >= GY - 2) { dy[k] = GY - 2; dst[k] = 0; dvx[k] = 0; dvy[k] = 0; drot[k] = Math.round(drot[k] / Math.PI) * Math.PI; }
          }
          const kd = dkind[k];
          g.save(); g.translate(dx[k], dy[k]); g.rotate(drot[k]);
          if (kd === 0) { g.fillStyle = C.amber; g.fillRect(-9, -2, 18, 4); }
          else if (kd === 1) { g.fillStyle = C.green; g.beginPath(); g.ellipse(0, 0, 6, 3, 0, 0, 6.283); g.fill(); }
          else { g.fillStyle = C.coral; g.fillRect(-3, -5, 6, 10); }
          g.restore();
        }
        // Ground ring under the base.
        g.strokeStyle = C.cyan; g.globalAlpha = dragging ? 0.6 : 0.25; g.lineWidth = 1.5;
        g.beginPath(); g.ellipse(baseX, GY + 6, w * 0.9, 7, 0, 0, 6.283); g.stroke(); g.globalAlpha = 1;
        hint(g, 'drag to steer the tornado');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4tornado-bath-drain', title: 'Bathtub drain whirlpool', aka: 'plughole vortex, bath whirlpool, Rankine vortex with sink, rubber duck swirl, stir the water', tool: 'Canvas 2D + Rankine vortex with sink', runs: 'CPU',
    notice: 'Seen from above, foam on bath water spirals into the plughole while rubber ducks circle closer and closer until they get pulled down and pop back up at the rim. Every speck follows a velocity field made of a Rankine vortex around the drain plus an inward sink flow, and relaxes back to it after you disturb it. Drag your finger through the water to stir it, drag the drain to move the whirlpool, and use the button to pull the plug.',
    use: 'fluid explainers, loading screens, playful hero sections',
    params: [
      { key: 'spin', label: 'Swirl', min: 0.2, max: 2, step: 0.05, value: 1 },
      { key: 'sink', label: 'Drain pull', min: 0, max: 2, step: 0.05, value: 0.8 },
      { key: 'foam', label: 'Foam specks', min: 300, max: 2500, step: 50, value: 1400 },
    ],
    prompt: 'Top-down view of bath water swirling into a plughole, {foam} foam specks drawn as short streaks spiraling inward, swirl {spin}, drain pull {sink}, rubber ducks circling the drain and getting sucked down, a finger stirring wakes into the water, Rankine vortex with a sink, flat vector style in cyan, cream and amber on a near-black background.',
    controls: [{ label: 'Pull the plug', fn: L => { if (L.plug) L.plug(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MP = 2500, ND = 4, X0 = 30, Y0 = 24, X1 = 610, Y1 = 336;
      const px = new Float32Array(MP), py = new Float32Array(MP), vx = new Float32Array(MP), vy = new Float32Array(MP);
      const ux = new Float32Array(ND), uy = new Float32Array(ND), uvx = new Float32Array(ND), uvy = new Float32Array(ND), us = new Float32Array(ND);
      const rnd = Math.random;
      let cx = 400, cy = 190, mode = 0, down = false, mx = 0, my = 0, lx = 0, ly = 0, fvx = 0, fvy = 0, boost = 0, time = 0, idle = 99;
      const spawn = (i, arr) => {
        const a = arr === 1;
        let x, y;
        const side = (rnd() * 4) | 0;
        if (side === 0) { x = X0 + 6; y = Y0 + rnd() * (Y1 - Y0); } else if (side === 1) { x = X1 - 6; y = Y0 + rnd() * (Y1 - Y0); }
        else if (side === 2) { x = X0 + rnd() * (X1 - X0); y = Y0 + 6; } else { x = X0 + rnd() * (X1 - X0); y = Y1 - 6; }
        if (a) { px[i] = x; py[i] = y; vx[i] = 0; vy[i] = 0; } else { ux[i] = x; uy[i] = y; uvx[i] = 0; uvy[i] = 0; us[i] = 1; }
      };
      for (let i = 0; i < MP; i++) { px[i] = X0 + rnd() * (X1 - X0); py[i] = Y0 + rnd() * (Y1 - Y0); }
      for (let k = 0; k < ND; k++) { ux[k] = 80 + k * 140; uy[k] = 70 + (k % 2) * 220; us[k] = 1; }
      L.plug = () => { boost = 4; };
      // Flow at a point: Rankine swirl around the drain plus an inward sink.
      const RC = 26;
      let fx = 0, fy = 0;
      const flow = (x, y, V, S) => {
        const ox = x - cx, oy = y - cy, r = Math.hypot(ox, oy) + 0.01;
        const vt = r < RC ? V * r / RC : V * RC / r, vr = -S * 2200 / Math.max(r, RC);
        fx = (-oy * vt + ox * vr) / r; fy = (ox * vt + oy * vr) / r;
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); down = true; mx = lx = x; my = ly = y; idle = 0;
        mode = Math.hypot(x - cx, y - cy) < 34 ? 1 : 0;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => { if (!down) return; const [x, y] = at(stage, e); mx = x; my = y; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; idle += d;
        if (down) { fvx = (mx - lx) / Math.max(d, 1e-3); fvy = (my - ly) / Math.max(d, 1e-3); lx = mx; ly = my; idle = 0; } else { fvx = 0; fvy = 0; }
        if (down && mode === 1) { cx = Math.max(X0 + 40, Math.min(X1 - 40, mx)); cy = Math.max(Y0 + 40, Math.min(Y1 - 40, my)); }
        else if (!down && idle > 3) { cx += (320 + Math.sin(time * 0.3) * 150 - cx) * d * 0.3; cy += (180 + Math.sin(time * 0.47) * 60 - cy) * d * 0.3; }
        boost = Math.max(0, boost - d);
        const V = 260 * L.p.spin * (1 + boost * 0.35), S = L.p.sink * (1 + boost * 0.8), n = Math.min(MP, L.p.foam | 0);
        const stir = down && mode === 0;
        // Tub and water.
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.beginPath(); g.roundRect(X0 - 12, Y0 - 12, X1 - X0 + 24, Y1 - Y0 + 24, 40); g.fill();
        // Dimple rings around the drain.
        g.strokeStyle = C.cyan; g.lineWidth = 1.2;
        for (let k = 1; k <= 5; k++) {
          const rr = k * 14 + ((time * 30 * L.p.spin) % 14);
          g.globalAlpha = 0.25 * (1 - k / 6); g.beginPath(); g.arc(cx, cy, rr, 0, 6.283); g.stroke();
        }
        g.globalAlpha = 1;
        // Foam streaks.
        g.strokeStyle = C.cream; g.globalAlpha = 0.7; g.lineWidth = 1.3; g.beginPath();
        const decay = 1 - Math.min(1, d * 1.8);
        for (let i = 0; i < n; i++) {
          // Midpoint step along the flow so specks spiral in instead of drifting out; vx, vy hold the stir wake.
          flow(px[i], py[i], V, S);
          const hx = px[i] + fx * d * 0.5, hy = py[i] + fy * d * 0.5;
          flow(hx, hy, V, S);
          vx[i] *= decay; vy[i] *= decay;
          if (stir) { const ox = px[i] - mx, oy = py[i] - my, q = ox * ox + oy * oy; if (q < 2500) { const f = (1 - q / 2500) * Math.min(1, d * 10); vx[i] += (fvx - fx - vx[i]) * f; vy[i] += (fvy - fy - vy[i]) * f; } }
          vx[i] += fx; vy[i] += fy;
          px[i] += vx[i] * d; py[i] += vy[i] * d;
          g.moveTo(px[i], py[i]); g.lineTo(px[i] - vx[i] * 0.06, py[i] - vy[i] * 0.06);
          vx[i] -= fx; vy[i] -= fy;
          if (px[i] < X0) { px[i] = X0; vx[i] = 0; } else if (px[i] > X1) { px[i] = X1; vx[i] = 0; }
          if (py[i] < Y0) { py[i] = Y0; vy[i] = 0; } else if (py[i] > Y1) { py[i] = Y1; vy[i] = 0; }
          if (Math.hypot(px[i] - cx, py[i] - cy) < 9) spawn(i, 1);
        }
        g.stroke(); g.globalAlpha = 1;
        // Drain grate.
        g.fillStyle = C.bg; g.beginPath(); g.arc(cx, cy, 13, 0, 6.283); g.fill();
        g.strokeStyle = C.cream; g.globalAlpha = 0.7; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 13, 0, 6.283); g.stroke();
        g.lineWidth = 1.5; g.beginPath();
        for (let k = 0; k < 3; k++) { const a = time * V / RC * 0.2 + k * 1.047; g.moveTo(cx - Math.cos(a) * 11, cy - Math.sin(a) * 11); g.lineTo(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11); }
        g.stroke(); g.globalAlpha = 1;
        // Rubber ducks ride the same flow, heavier, and shrink as they go down.
        for (let k = 0; k < ND; k++) {
          const dd = Math.hypot(ux[k] - cx, uy[k] - cy);
          if (dd < 12 || us[k] < 1) { us[k] -= d * 1.5; if (us[k] <= 0) spawn(k, 0); }
          flow(ux[k], uy[k], V, S);
          uvx[k] += (fx * 0.8 - uvx[k]) * Math.min(1, d * 1.2); uvy[k] += (fy * 0.8 - uvy[k]) * Math.min(1, d * 1.2);
          // The rim pushes ducks back so they float clear of the wall and the hint text.
          uvx[k] += (ux[k] < X0 + 36 ? 1 : ux[k] > X1 - 36 ? -1 : 0) * 120 * d; uvy[k] += (uy[k] < Y0 + 40 ? 1 : uy[k] > Y1 - 36 ? -1 : 0) * 120 * d;
          if (stir) { const ox = ux[k] - mx, oy = uy[k] - my, q = ox * ox + oy * oy; if (q < 3600) { const f = (1 - q / 3600) * Math.min(1, d * 6); uvx[k] += (fvx - uvx[k]) * f; uvy[k] += (fvy - uvy[k]) * f; } }
          ux[k] = Math.max(X0 + 10, Math.min(X1 - 10, ux[k] + uvx[k] * d)); uy[k] = Math.max(Y0 + 10, Math.min(Y1 - 10, uy[k] + uvy[k] * d));
          const s = Math.max(0.05, us[k]), dir = uvx[k] >= 0 ? 1 : -1;
          g.save(); g.translate(ux[k], uy[k]); g.scale(s * dir, s); g.rotate(Math.sin(time * 3 + k) * 0.15);
          g.fillStyle = C.amber; g.beginPath(); g.ellipse(0, 0, 15, 10, 0, 0, 6.283); g.fill();
          g.beginPath(); g.arc(9, -8, 7, 0, 6.283); g.fill();
          g.fillStyle = C.coral; g.beginPath(); g.moveTo(15, -9); g.lineTo(22, -7); g.lineTo(15, -5); g.fill();
          g.fillStyle = C.bg; g.beginPath(); g.arc(11, -10, 1.6, 0, 6.283); g.fill();
          g.restore();
        }
        if (stir) { g.strokeStyle = C.cyan; g.globalAlpha = 0.5; g.lineWidth = 2; g.beginPath(); g.arc(mx, my, 22, 0, 6.283); g.stroke(); g.globalAlpha = 1; }
        if (boost > 0) { g.fillStyle = C.coral; g.globalAlpha = Math.min(1, boost); g.font = '19px system-ui, sans-serif'; g.textAlign = 'right'; g.fillText('plug pulled', W - 14, 30); g.globalAlpha = 1; }
        g.font = '19px system-ui, sans-serif';
        g.fillStyle = C.bg; g.globalAlpha = 0.75; g.fillRect(6, 10, g.measureText('drag to stir, drag the drain to move it').width + 16, 28); g.globalAlpha = 1;
        hint(g, 'drag to stir, drag the drain to move it');
      };
    },
  });
})();
