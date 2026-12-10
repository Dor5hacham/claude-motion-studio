/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Mechanisms you play with: gear trains, an escapement, a Geneva drive with a cam, and a piston engine (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  /** Pointer position in stage pixels. */
  const sp = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.45; g.fillStyle = C.cream; g.font = '13px system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  /** Spur gear outline: N teeth, module m, turned by a. */
  const gearPath = (g, x, y, N, m, a) => {
    const R = N * m / 2, ro = R + m, ri = R - 1.25 * m, s = TAU / N;
    g.beginPath();
    for (let i = 0; i < N; i++) {
      const c = a + i * s;
      const pts = [[ri, c - 0.3 * s], [ro, c - 0.13 * s], [ro, c + 0.13 * s], [ri, c + 0.3 * s]];
      for (let k = 0; k < 4; k++) { const px = x + pts[k][0] * Math.cos(pts[k][1]), py = y + pts[k][0] * Math.sin(pts[k][1]); if (i === 0 && k === 0) g.moveTo(px, py); else g.lineTo(px, py); }
    }
    g.closePath();
  };

  // 1. Gear train you build
  EX.add({
    cat: 'play', id: 'gear-train-builder', title: 'Gear train you build and crank', aka: 'spur gears, meshing gears, gear ratio, idler gear, involute toy, gearbox sandbox', tool: 'Canvas 2D + exact tooth phase solve', runs: 'CPU',
    notice: 'A motor turns the coral drive gear and every gear you add meshes with its neighbor, turning the other way at the ratio of their tooth counts. The tooth phase of each new gear is solved so its gaps always meet the teeth of its parent. Click empty space to add a gear, and drag any gear to crank the whole train by hand.',
    use: 'mechanical explainers, ratio and torque lessons, satisfying toy interactions',
    params: [{ key: 'speed', label: 'Motor speed', min: -1, max: 1, step: 0.05, value: 0.25, unit: ' rev/s' }, { key: 'teeth', label: 'Next gear teeth', min: 8, max: 40, step: 1, value: 16 }, { key: 'drive', label: 'Drive gear teeth', min: 12, max: 40, step: 1, value: 24 }],
    prompt: 'An interactive spur gear sandbox: a coral drive gear with {drive} teeth turned by a motor at {speed}, click to add meshing gears of {teeth} teeth that snap to the nearest gear with the tooth phase solved so teeth always interlock, each gear turning opposite to its neighbor at the tooth ratio, speed readouts on every gear, flat colors on a dark background.',
    controls: [
      { label: 'Clear gears', fn: L => L.api && L.api.clear() },
      { label: 'Random train', fn: L => L.api && L.api.random() },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const m = 4, MAXG = 16, cols = [C.amber, C.cyan, C.violet, C.green, C.cream];
      // gear: parent index, direction from parent, teeth; gear 0 is the drive gear at a fixed place
      /** @type {{p:number, dir:number, N:number, x:number, y:number, k:number, c:number, a:number}[]} */
      let gears = [];
      const base = () => [{ p: -1, dir: 0, N: L.p.drive, x: 170, y: 185, k: 1, c: 0, a: 0 }];
      let A = 0, drag = -1, grabAng = 0, grabTarget = 0, hover = null, flash = 0, flashX = 0, flashY = 0;
      const rad = gr => gr.N * m / 2;
      /** Solves positions, angles and the linear map angle = k * A + c for every gear. */
      const solve = () => {
        gears[0].N = L.p.drive;
        for (let i = 0; i < gears.length; i++) {
          const q = gears[i];
          if (q.p < 0) { q.k = 1; q.c = 0; } else {
            const pa = gears[q.p], r = pa.N / q.N, th = q.dir;
            q.x = pa.x + (rad(pa) + rad(q)) * Math.cos(th); q.y = pa.y + (rad(pa) + rad(q)) * Math.sin(th);
            q.k = -r * pa.k; q.c = th + Math.PI - Math.PI / q.N + th * r - r * pa.c;
          }
          q.a = q.k * A + q.c;
        }
      };
      const hit = (x, y) => { for (let i = gears.length - 1; i >= 0; i--) if (Math.hypot(x - gears[i].x, y - gears[i].y) < rad(gears[i]) + m) return i; return -1; };
      /** Where a new gear would sit for a pointer at (x, y), or null when it would jam. */
      const place = (x, y) => {
        let best = -1, bd = 1e9;
        for (let i = 0; i < gears.length; i++) { const d = Math.hypot(x - gears[i].x, y - gears[i].y) - rad(gears[i]); if (d < bd) { bd = d; best = i; } }
        const pa = gears[best], N = L.p.teeth, dir = Math.atan2(y - pa.y, x - pa.x), R = N * m / 2, D = rad(pa) + R;
        const nx = pa.x + D * Math.cos(dir), ny = pa.y + D * Math.sin(dir);
        let ok = nx - R - m > 0 && nx + R + m < W && ny - R - m > 0 && ny + R + m < H - 26 && gears.length < MAXG;
        for (let i = 0; i < gears.length && ok; i++) if (i !== best && Math.hypot(nx - gears[i].x, ny - gears[i].y) < rad(gears[i]) + R + 2.5 * m) ok = false;
        return { p: best, dir, N, x: nx, y: ny, ok };
      };
      const add = (x, y) => { const s = place(x, y); if (s.ok) gears.push({ p: s.p, dir: s.dir, N: s.N, x: s.x, y: s.y, k: 0, c: 0, a: 0 }); else { flash = 1; flashX = s.x; flashY = s.y; } return s.ok; };
      const random = () => {
        gears = base(); solve();
        const rr = EX.rng((Math.random() * 1e9) | 0);
        for (let n = 0; n < 200 && gears.length < 9; n++) {
          const keep = L.p.teeth; L.p.teeth = 10 + Math.floor(rr() * 26);
          const pa = gears[Math.floor(rr() * gears.length)], a = rr() * TAU;
          const s = place(pa.x + Math.cos(a) * 200, pa.y + Math.sin(a) * 200);
          if (s.ok && s.p === gears.indexOf(pa)) { gears.push({ p: s.p, dir: s.dir, N: s.N, x: s.x, y: s.y, k: 0, c: 0, a: 0 }); solve(); }
          L.p.teeth = keep;
        }
      };
      L.api = { clear: () => { gears = base(); }, random };
      gears = base(); solve();
      const keep0 = L.p.teeth;
      for (const [x, y, nt] of [[300, 110, 14], [330, 260, 20], [420, 120, 26], [520, 220, 12]]) { L.p.teeth = nt; solve(); add(x, y); }
      L.p.teeth = keep0;
      let downX = 0, downY = 0;
      stage.addEventListener('pointerdown', e => {
        const [x, y] = sp(stage, e); downX = x; downY = y; solve();
        const i = hit(x, y);
        if (i >= 0) { drag = i; grabAng = Math.atan2(y - gears[i].y, x - gears[i].x); grabTarget = gears[i].a; stage.setPointerCapture(e.pointerId); }
        else drag = -2;
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = sp(stage, e);
        hover = [x, y];
        if (drag >= 0) {
          const q = gears[drag], an = Math.atan2(y - q.y, x - q.x);
          grabTarget += wrap(an - grabAng); grabAng = an;
          A = (grabTarget - q.c) / q.k;
        }
      });
      stage.addEventListener('pointerup', e => {
        const [x, y] = sp(stage, e);
        if (drag === -2 && Math.hypot(x - downX, y - downY) < 12) { solve(); add(x, y); }
        drag = -1;
      });
      stage.addEventListener('pointerleave', () => { hover = null; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (drag < 0) A += d * L.p.speed * TAU;
        solve();
        flash = Math.max(0, flash - d * 2);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // preview of the next gear, so the teeth slider shows at once
        gearPath(g, 34, 34, L.p.teeth, 40 / L.p.teeth, t * 0.8);
        g.strokeStyle = C.green; g.globalAlpha = 0.7; g.lineWidth = 1.2; g.stroke();
        g.fillStyle = C.cream; g.font = '12px system-ui, sans-serif'; g.textAlign = 'left';
        g.fillText('next gear: ' + L.p.teeth + ' teeth', 64, 38); g.globalAlpha = 1;
        // mesh lines from each gear to its parent
        g.strokeStyle = 'rgba(244,239,230,0.08)'; g.lineWidth = 1;
        for (const q of gears) if (q.p >= 0) { g.beginPath(); g.moveTo(gears[q.p].x, gears[q.p].y); g.lineTo(q.x, q.y); g.stroke(); }
        gears.forEach((q, i) => {
          const col = i === 0 ? C.coral : cols[i % cols.length], R = rad(q);
          gearPath(g, q.x, q.y, q.N, m, q.a);
          g.fillStyle = col; g.globalAlpha = i === drag ? 0.5 : 0.28; g.fill(); g.globalAlpha = 1;
          g.strokeStyle = col; g.lineWidth = 1.6; g.stroke();
          // spokes show the turning
          g.lineWidth = 3; g.lineCap = 'round';
          const sk = q.N >= 20 ? 5 : 3;
          for (let s = 0; s < sk; s++) { const an = q.a + s * TAU / sk; g.beginPath(); g.moveTo(q.x + 7 * Math.cos(an), q.y + 7 * Math.sin(an)); g.lineTo(q.x + (R - 2 * m) * Math.cos(an), q.y + (R - 2 * m) * Math.sin(an)); g.stroke(); }
          g.fillStyle = C.bg; g.beginPath(); g.arc(q.x, q.y, 5, 0, TAU); g.fill(); g.stroke();
          // turning speed relative to the drive gear
          const rel = Math.abs(q.k);
          const lab = i === 0 ? 'drive' : (q.k > 0 ? '' : '-') + (rel >= 10 ? rel.toFixed(0) : rel.toFixed(2)) + 'x';
          g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round';
          g.strokeStyle = C.bg; g.lineWidth = 4; g.strokeText(lab, q.x, q.y + 21);
          g.fillStyle = C.cream; g.fillText(lab, q.x, q.y + 21);
        });
        // ghost of the next gear under the pointer
        if (hover && drag < 0 && hit(hover[0], hover[1]) < 0) {
          const s = place(hover[0], hover[1]);
          const pa = gears[s.p], r = pa.N / s.N, ang = s.dir + Math.PI - Math.PI / s.N + (s.dir - pa.a) * r;
          gearPath(g, s.x, s.y, s.N, m, ang);
          g.setLineDash([4, 4]); g.strokeStyle = s.ok ? C.green : C.coral; g.lineWidth = 1.2; g.stroke(); g.setLineDash([]);
        }
        if (flash > 0) { g.strokeStyle = C.coral; g.globalAlpha = flash; g.lineWidth = 2; g.beginPath(); g.arc(flashX, flashY, 30 + (1 - flash) * 30, 0, TAU); g.stroke(); g.fillStyle = C.coral; g.font = '13px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('would jam', flashX, flashY); g.globalAlpha = 1; }
        g.fillStyle = C.cream; g.globalAlpha = 0.7; g.font = '12px system-ui, sans-serif'; g.textAlign = 'right';
        g.fillText(gears.length + ' / ' + MAXG + ' gears', W - 14, 22); g.globalAlpha = 1;
        hint(g, 'click empty space to add a gear, drag a gear to crank');
      };
    },
  });

  // 2. Anchor escapement
  EX.add({
    cat: 'play', id: 'gear-escapement', title: 'Anchor escapement you wind', aka: 'clock escapement, pendulum clock, escape wheel and pallets, tick tock, weight-driven clock', tool: 'Canvas 2D + pendulum integration', runs: 'CPU',
    notice: 'A falling weight tries to spin the escape wheel, and the anchor on the pendulum lets it slip by half a tooth on each swing, which gives the tick. Each release gives the pendulum a small push, so the swing settles where the push matches the friction. Drag the weight up to wind it, and grab the bob to swing or stop the pendulum.',
    use: 'clockwork explainers, rhythm and timing visuals, steampunk interfaces',
    params: [{ key: 'len', label: 'Pendulum length', min: 0.25, max: 1, step: 0.01, value: 0.6, unit: ' m' }, { key: 'weight', label: 'Drive weight', min: 0.3, max: 3, step: 0.1, value: 1.4, unit: ' kg' }],
    prompt: 'A weight-driven anchor escapement: a {len} pendulum with an anchor and two pallets letting a 30-tooth escape wheel advance half a tooth per swing, a {weight} weight on a cord slowly falling, each release giving the pendulum a push, tick and tock labels flashing at the pallets, the user drags the weight up to wind the clock, flat line art on a dark background.',
    controls: [{ label: 'Wind fully', fn: L => { if (L.api) L.api.wind(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const P = [250, 52], WC = [250, 178], WR = 62, N = 30, DR = 20, WX = 440, TOP = 70, BOT = 330;
      let th = 0.25, om = 0, wa = 0, wTarget = 0, wy = 120, grab = 0, lastTh = 0, lastT = 0, ticks = 0, tickFlash = 0, tickSide = 0;
      L.api = { wind: () => { wy = TOP; } };
      const pxLen = () => 70 + L.p.len * 230;
      stage.addEventListener('pointerdown', e => {
        const [x, y] = sp(stage, e);
        if (Math.abs(x - WX) < 40 && y > wy - 30 && y < wy + 40) grab = 2; else grab = 1;
        stage.setPointerCapture(e.pointerId);
        if (grab === 1) { th = Math.max(-0.7, Math.min(0.7, Math.atan2(x - P[0], y - P[1]))); om = 0; lastTh = th; lastT = performance.now(); }
      });
      stage.addEventListener('pointermove', e => {
        if (!grab) return;
        const [x, y] = sp(stage, e);
        if (grab === 2) {
          const ny = Math.max(TOP, Math.min(BOT, y));
          wy = ny;
        } else {
          const now = performance.now(), nt = Math.max(-0.7, Math.min(0.7, Math.atan2(x - P[0], y - P[1])));
          om = (nt - lastTh) / Math.max(0.008, (now - lastT) / 1000); th = nt; lastTh = nt; lastT = now;
        }
      });
      const up = () => { grab = 0; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05), lp = pxLen();
        if (grab !== 1) {
          const w0 = 9.81 / L.p.len;
          const n = 4, h = d / n;
          for (let s = 0; s < n; s++) {
            const prev = th;
            om += (-w0 * Math.sin(th) - 0.12 * om) * h; th += om * h;
            if ((prev < 0) !== (th < 0) && wy < BOT) {
              // escape: the wheel slips half a tooth and the pallet gives the pendulum a push
              om += Math.sign(om) * 0.03 * L.p.weight * Math.sqrt(w0 / 16);
              wTarget += Math.PI / N; wy = Math.min(BOT, wy + DR * Math.PI / N);
              ticks++; tickFlash = 1; tickSide = th > 0 ? 1 : -1;
            }
          }
        }
        wa += (wTarget - wa) * Math.min(1, d * 30);
        tickFlash = Math.max(0, tickFlash - d * 3);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // pendulum rod and bob hang behind the wheel
        g.save(); g.translate(P[0], P[1]); g.rotate(-th);
        g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, lp); g.stroke();
        g.fillStyle = grab === 1 ? C.coral : C.cream; g.beginPath(); g.arc(0, lp, 16, 0, TAU); g.fill();
        g.restore();
        // escape wheel with sawtooth teeth
        g.save(); g.translate(WC[0], WC[1]); g.rotate(wa);
        g.beginPath();
        for (let i = 0; i < N; i++) { const a0 = i * TAU / N, a1 = (i + 1) * TAU / N; g.lineTo((WR - 10) * Math.cos(a0), (WR - 10) * Math.sin(a0)); g.lineTo(WR * Math.cos(a1 - 0.03), WR * Math.sin(a1 - 0.03)); }
        g.closePath(); g.fillStyle = 'rgba(255,176,32,0.2)'; g.fill(); g.strokeStyle = C.amber; g.lineWidth = 1.5; g.stroke();
        for (let s = 0; s < 4; s++) { const a = s * TAU / 4; g.beginPath(); g.moveTo(0, 0); g.lineTo((WR - 14) * Math.cos(a), (WR - 14) * Math.sin(a)); g.stroke(); }
        g.beginPath(); g.arc(0, 0, DR, 0, TAU); g.strokeStyle = C.cream; g.stroke();
        g.restore();
        // cord and weight
        g.strokeStyle = C.cream; g.lineWidth = 1.5; g.beginPath(); g.moveTo(WC[0], WC[1] - DR); g.lineTo(WX, TOP - 26); g.lineTo(WX, wy); g.stroke();
        g.beginPath(); g.arc(WX, TOP - 26, 6, 0, TAU); g.stroke();
        g.fillStyle = grab === 2 ? C.coral : C.violet; g.fillRect(WX - 16, wy, 32, 30 + L.p.weight * 8);
        g.fillStyle = C.cream; g.font = '11px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(L.p.weight.toFixed(1) + ' kg', WX, wy + 19);
        g.globalAlpha = 0.25; g.fillRect(WX - 22, BOT + 26, 44, 2); g.globalAlpha = 1;
        // pendulum with anchor, rigid together around P
        g.save(); g.translate(P[0], P[1]); g.rotate(-th);
        g.strokeStyle = C.cyan; g.lineWidth = 3; g.lineCap = 'round';
        const span = 0.62, pk = WC[1] - P[1];
        const pal = sgn => { const a = -Math.PI / 2 + sgn * span; return [WR * Math.cos(a), pk + WR * Math.sin(a)]; };
        const pl = pal(-1), pr = pal(1);
        g.beginPath(); g.moveTo(pl[0] - 4, pl[1] - 8); g.lineTo(0, -6); g.lineTo(pr[0] + 4, pr[1] - 8); g.stroke();
        g.strokeStyle = C.coral; g.lineWidth = 5;
        g.beginPath(); g.moveTo(pl[0] - 4, pl[1] - 8); g.lineTo(pl[0] + 3, pl[1] + 6); g.stroke();
        g.beginPath(); g.moveTo(pr[0] + 4, pr[1] - 8); g.lineTo(pr[0] - 3, pr[1] + 6); g.stroke();
        g.restore();
        g.fillStyle = C.cream; g.beginPath(); g.arc(P[0], P[1], 4, 0, TAU); g.fill();
        if (tickFlash > 0) { g.globalAlpha = tickFlash; g.fillStyle = C.coral; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(ticks % 2 ? 'tick' : 'tock', WC[0] + tickSide * 80, WC[1] - 70); g.globalAlpha = 1; }
        // readouts
        const T = TAU * Math.sqrt(L.p.len / 9.81);
        g.fillStyle = C.cream; g.font = '12px system-ui, sans-serif'; g.textAlign = 'left'; g.globalAlpha = 0.75;
        g.fillText('period ' + T.toFixed(2) + ' s', 500, 30); g.fillText('ticks ' + ticks, 500, 48);
        g.fillText(wy >= BOT ? 'run down: wind it' : 'swing ' + (Math.abs(th) * 57.3).toFixed(0).padStart(2, ' ') + ' deg', 500, 66);
        // winding level
        g.globalAlpha = 0.3; g.fillRect(500, 80, 110, 6); g.globalAlpha = 1; g.fillStyle = C.green; g.fillRect(500, 80, 110 * (BOT - wy) / (BOT - TOP), 6);
        hint(g, 'drag the weight up to wind, grab the bob to swing it');
      };
    },
  });

  // 3. Geneva drive feeding a cam
  EX.add({
    cat: 'play', id: 'gear-geneva-cam', title: 'Geneva drive turning a cam', aka: 'Maltese cross, intermittent motion, indexing mechanism, cam and follower, film projector advance', tool: 'Canvas 2D + slot and pin geometry', runs: 'CPU',
    notice: 'The pin on the crank drops into a slot and turns the Geneva wheel one step, then the round lock holds it still until the next slot. The wheel drives a cam by a belt, and a knife-edge follower rides the cam, with its height plotted at the top. Drag the crank to turn it by hand and click the cam to change its shape.',
    use: 'mechanism explainers, film and packaging machine visuals, stop-and-go motion design',
    params: [{ key: 'speed', label: 'Crank speed', min: 0, max: 1.2, step: 0.05, value: 0.35, unit: ' rev/s' }, { key: 'slots', label: 'Slots', min: 3, max: 8, step: 1, value: 4 }, { key: 'lift', label: 'Cam lift', min: 10, max: 45, step: 1, value: 30, unit: ' px' }],
    prompt: 'A Geneva drive with {slots} slots: a crank pin enters each slot tangentially and indexes the wheel one step, a locking disc holds it between steps, the wheel drives a cam by a belt and a knife-edge follower rides the cam with lift {lift}, a scrolling plot of the follower height, crank speed {speed}, flat technical line art on a dark background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const D = [130, 200], Aa = 120, CX = 520, CY = 270, R0 = 38;
      let phi = Math.PI, alpha = Math.PI + Math.PI / 4, drag = false, grabAng = 0, shape = 0, n = 0;
      const shapes = ['heart', 'snail', 'harmonic', 'double'];
      const hist = new Float32Array(240); let hi = 0, acc = 0, filled = false;
      const prof = (psi) => {
        const u = ((psi % TAU) + TAU) % TAU, lift = L.p.lift;
        if (shape === 0) return R0 + lift * (1 - Math.abs(u - Math.PI) / Math.PI);
        if (shape === 1) return R0 + lift * u / TAU;
        if (shape === 2) return R0 + lift * 0.5 * (1 - Math.cos(u));
        return R0 + lift * 0.5 * (1 - Math.cos(2 * u));
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = sp(stage, e);
        if (Math.hypot(x - CX, y - CY) < R0 + 50) { shape = (shape + 1) % shapes.length; return; }
        drag = true; grabAng = Math.atan2(y - D[1], x - D[0]); stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        if (!drag) return;
        const [x, y] = sp(stage, e), an = Math.atan2(y - D[1], x - D[0]);
        phi += wrap(an - grabAng); grabAng = an;
      });
      const up = () => { drag = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        n = L.p.slots;
        const r = Aa * Math.sin(Math.PI / n), R = Aa * Math.cos(Math.PI / n), st = TAU / n, GX = D[0] + Aa, GY = D[1];
        if (!drag) phi += d * L.p.speed * TAU;
        const px = D[0] + r * Math.cos(phi), py = D[1] + r * Math.sin(phi);
        const engaged = Math.abs(wrap(phi)) < Math.PI / 2 - Math.PI / n;
        if (engaged) { const beta = Math.atan2(py - GY, px - GX); alpha = beta + Math.round((alpha - beta) / st) * st; }
        else alpha = Math.PI + st / 2 + Math.round((alpha - Math.PI - st / 2) / st) * st;
        const camA = alpha * 1.0;
        const fy = CY - prof(-Math.PI / 2 - camA);
        if (!filled) { hist.fill(CY - fy); filled = true; }
        acc += d;
        while (acc > 1 / 60) { acc -= 1 / 60; hist[hi] = CY - fy; hi = (hi + 1) % hist.length; }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const rl = Aa - R + 0.25 * (R - (Aa - r));
        // Geneva wheel with slots and lock cut-outs
        g.save(); g.translate(GX, GY); g.rotate(alpha);
        g.fillStyle = 'rgba(255,176,32,0.25)'; g.strokeStyle = C.amber; g.lineWidth = 1.5;
        g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
        g.save(); g.clip(); g.fillStyle = C.bg;
        for (let k = 0; k < n; k++) {
          const a = k * st, ca = a + st / 2;
          g.beginPath(); g.arc(Aa * Math.cos(ca), Aa * Math.sin(ca), rl + 2, 0, TAU); g.fill();
          g.save(); g.rotate(a); g.fillRect(Aa - r - 8, -7, R - (Aa - r) + 12, 14); g.restore();
        }
        g.restore();
        g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.strokeStyle = C.amber; g.stroke();
        g.restore();
        // driver: lock disc with a bite toward the pin, crank arm and pin
        g.fillStyle = 'rgba(43,196,230,0.22)'; g.strokeStyle = C.cyan; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(D[0], D[1]); g.arc(D[0], D[1], rl, phi + 0.9, phi + TAU - 0.9); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = drag ? C.coral : C.cream; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(D[0], D[1]); g.lineTo(px, py); g.stroke();
        g.fillStyle = C.coral; g.beginPath(); g.arc(px, py, 6, 0, TAU); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.arc(D[0], D[1], 4, 0, TAU); g.fill(); g.beginPath(); g.arc(GX, GY, 4, 0, TAU); g.fill();
        // belt from the wheel hub to the cam hub
        g.strokeStyle = 'rgba(244,239,230,0.35)'; g.lineWidth = 2;
        const ba = Math.atan2(CY - GY, CX - GX), nx = -Math.sin(ba) * 22, ny = Math.cos(ba) * 22;
        g.beginPath(); g.moveTo(GX + nx, GY + ny); g.lineTo(CX + nx, CY + ny); g.moveTo(GX - nx, GY - ny); g.lineTo(CX - nx, CY - ny); g.stroke();
        g.beginPath(); g.arc(CX, CY, 22, 0, TAU); g.stroke();
        // cam profile
        g.beginPath();
        for (let s = 0; s <= 96; s++) { const psi = s / 96 * TAU, rr = prof(psi); const a = psi + camA; if (s) g.lineTo(CX + rr * Math.cos(a), CY + rr * Math.sin(a)); else g.moveTo(CX + rr * Math.cos(a), CY + rr * Math.sin(a)); }
        g.closePath(); g.fillStyle = 'rgba(122,92,255,0.3)'; g.fill(); g.strokeStyle = C.violet; g.lineWidth = 2; g.stroke();
        g.fillStyle = C.cream; g.beginPath(); g.arc(CX, CY, 4, 0, TAU); g.fill();
        // follower rod and guide
        g.strokeStyle = 'rgba(244,239,230,0.3)'; g.lineWidth = 1; g.strokeRect(CX - 9, 120, 18, 30);
        g.strokeStyle = C.cream; g.lineWidth = 5; g.beginPath(); g.moveTo(CX, fy - 70); g.lineTo(CX, fy - 6); g.stroke();
        g.fillStyle = C.coral; g.beginPath(); g.moveTo(CX - 6, fy - 8); g.lineTo(CX + 6, fy - 8); g.lineTo(CX, fy); g.closePath(); g.fill();
        // follower height plot
        const PX = 360, PY = 20, PW = 260, PH = 80;
        g.strokeStyle = 'rgba(244,239,230,0.15)'; g.lineWidth = 1; g.strokeRect(PX, PY, PW, PH);
        g.strokeStyle = C.green; g.lineWidth = 2; g.beginPath();
        for (let s = 0; s < hist.length; s++) { const v = hist[(hi + s) % hist.length], x = PX + s / (hist.length - 1) * PW, y = PY + PH - 6 - Math.max(0, Math.min(1, (v - R0) / 45)) * (PH - 12); if (s) g.lineTo(x, y); else g.moveTo(x, y); }
        g.stroke();
        g.fillStyle = C.cream; g.font = '12px system-ui, sans-serif'; g.textAlign = 'left'; g.globalAlpha = 0.7;
        g.fillText('follower height', PX, PY + PH + 16); g.textAlign = 'right'; g.fillText(shapes[shape] + ' cam', PX + PW, PY + PH + 16);
        g.textAlign = 'left'; g.fillText(engaged ? 'indexing' : 'locked', 20, 30); g.globalAlpha = 1;
        hint(g, 'drag the crank, click the cam to change its shape');
      };
    },
  });

  // 4. Crank-slider piston engine
  EX.add({
    cat: 'play', id: 'gear-piston-engine', title: 'Piston engine you can flick', aka: 'crank-slider, four-stroke cycle, connecting rod, flywheel, slider-crank kinematics, internal combustion', tool: 'Canvas 2D + crank-slider solve', runs: 'CPU',
    notice: 'A four-stroke cylinder turns a flywheel through a connecting rod, and the piston height is solved exactly from the crank angle and rod length. The plot compares the true piston path with a pure sine, so a short rod shows the lopsided motion. Grab the flywheel and flick it, or set the throttle and watch it speed up.',
    use: 'engineering explainers, automotive visuals, physics of rotating machines',
    params: [{ key: 'thr', label: 'Throttle', min: 0, max: 1, step: 0.01, value: 0.45 }, { key: 'ratio', label: 'Rod to crank ratio', min: 1.6, max: 4.2, step: 0.05, value: 2.6 }],
    prompt: 'A single-cylinder four-stroke engine in clean line art: crank-slider kinematics with rod to crank ratio {ratio}, the cylinder glowing coral on the power stroke, cyan intake and grey exhaust puffs, a flywheel the user can grab and flick, throttle {thr} driving the speed, a side plot of piston height against a pure sine, dark background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const CC = [240, 272], r = 40, FR = 62, BORE = 70;
      let th = 0.3, om = 6, drag = false, grabAng = 0, lastT = 0;
      const puffs = []; for (let i = 0; i < 40; i++) puffs.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, col: 0 });
      let pi = 0;
      const emit = (x, y, col) => { const p = puffs[pi]; pi = (pi + 1) % puffs.length; p.x = x; p.y = y; p.vx = 30 + Math.random() * 30; p.vy = -10 - Math.random() * 20; p.life = 1; p.col = col; };
      const pistonY = (a, l) => CC[1] - (r * Math.cos(a) + Math.sqrt(l * l - r * r * Math.sin(a) * Math.sin(a)));
      stage.addEventListener('pointerdown', e => {
        const [x, y] = sp(stage, e);
        drag = true; grabAng = Math.atan2(y - CC[1], x - CC[0]); lastT = performance.now(); om = 0;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        if (!drag) return;
        const [x, y] = sp(stage, e), an = Math.atan2(y - CC[1], x - CC[0]), now = performance.now();
        const da = wrap(an - grabAng);
        th += da; om = om * 0.5 + 0.5 * da / Math.max(0.008, (now - lastT) / 1000); grabAng = an; lastT = now;
      });
      const up = () => { drag = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05), l = r * L.p.ratio;
        if (!drag) {
          const n = 4, h = d / n;
          for (let s = 0; s < n; s++) {
            const c = ((th % (2 * TAU)) + 2 * TAU) % (2 * TAU);
            let torque = 0;
            if (c < Math.PI) {
              const p = Math.pow(1 - c / Math.PI, 2), sn = Math.sin(c);
              torque = 9 * L.p.thr * p * r * sn * (1 + r * Math.cos(c) / Math.sqrt(l * l - r * r * sn * sn));
            }
            om += (torque - 0.7 * om - Math.sign(om) * 0.6) * h;
            if (Math.abs(om) < 0.3 && L.p.thr > 0.02) om = 1.2; // the starter catches it when it stalls
            th += om * h;
          }
        }
        const cyc = ((th % (2 * TAU)) + 2 * TAU) % (2 * TAU), phase = Math.floor(cyc / Math.PI);
        const yp = pistonY(th, l), topY = pistonY(0, l) - 34, cx = CC[0];
        if (phase === 1 && Math.random() < 0.5) emit(cx + BORE / 2 + 6, topY + 10, 0);
        if (phase === 2 && Math.random() < 0.3) emit(cx - BORE / 2 - 30, topY + 10, 1);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // cylinder
        const gasCol = phase === 0 ? 'rgba(255,90,54,' + (0.15 + 0.6 * (1 - cyc / Math.PI)).toFixed(3) + ')' : phase === 2 ? 'rgba(43,196,230,0.18)' : phase === 3 ? 'rgba(255,176,32,' + (0.1 + 0.3 * (cyc - 3 * Math.PI) / Math.PI).toFixed(3) + ')' : 'rgba(244,239,230,0.08)';
        g.fillStyle = gasCol; g.fillRect(cx - BORE / 2, topY, BORE, yp - 22 - topY);
        g.strokeStyle = C.cream; g.lineWidth = 2;
        g.beginPath(); g.moveTo(cx - BORE / 2 - 4, topY + 2 * r + 60); g.lineTo(cx - BORE / 2 - 4, topY - 4); g.lineTo(cx + BORE / 2 + 4, topY - 4); g.lineTo(cx + BORE / 2 + 4, topY + 2 * r + 60); g.stroke();
        // spark plug and valves
        g.fillStyle = phase === 0 && cyc < 0.35 ? C.amber : 'rgba(244,239,230,0.5)'; g.fillRect(cx - 4, topY - 18, 8, 14);
        if (phase === 0 && cyc < 0.35) { g.fillStyle = C.amber; g.beginPath(); g.arc(cx, topY + 4, 9, 0, TAU); g.fill(); }
        const valve = (vx, open) => { g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.moveTo(vx, topY - 16); g.lineTo(vx, topY - 4 + (open ? 6 : 0)); g.moveTo(vx - 8, topY - 4 + (open ? 6 : 0)); g.lineTo(vx + 8, topY - 4 + (open ? 6 : 0)); g.stroke(); };
        valve(cx - 22, phase === 2); valve(cx + 22, phase === 1);
        // flywheel and crank
        const pinX = CC[0] + r * Math.sin(th), pinY = CC[1] - r * Math.cos(th);
        g.strokeStyle = drag ? C.coral : C.violet; g.lineWidth = 8; g.beginPath(); g.arc(CC[0], CC[1], FR, 0, TAU); g.stroke();
        g.lineWidth = 3;
        for (let s = 0; s < 3; s++) { const a = th + s * TAU / 3; g.beginPath(); g.moveTo(CC[0], CC[1]); g.lineTo(CC[0] + (FR - 4) * Math.sin(a + 1), CC[1] - (FR - 4) * Math.cos(a + 1)); g.stroke(); }
        g.strokeStyle = C.amber; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(CC[0], CC[1]); g.lineTo(pinX, pinY); g.stroke();
        // piston and rod
        g.fillStyle = 'rgba(244,239,230,0.85)'; g.fillRect(cx - BORE / 2, yp - 22, BORE, 34);
        g.fillStyle = C.bg; g.fillRect(cx - BORE / 2, yp - 14, BORE, 3); g.fillRect(cx - BORE / 2, yp - 7, BORE, 3);
        g.strokeStyle = C.cyan; g.lineWidth = 7; g.beginPath(); g.moveTo(cx, yp); g.lineTo(pinX, pinY); g.stroke();
        g.fillStyle = C.bg; g.beginPath(); g.arc(cx, yp, 4, 0, TAU); g.fill(); g.beginPath(); g.arc(pinX, pinY, 4, 0, TAU); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.arc(CC[0], CC[1], 5, 0, TAU); g.fill();
        // puffs
        for (const p of puffs) if (p.life > 0) {
          p.life -= d * 1.2; p.x += (p.col ? -p.vx : p.vx) * d; p.y += p.vy * d;
          g.globalAlpha = Math.max(0, p.life) * 0.5; g.fillStyle = p.col ? C.cyan : C.cream;
          g.beginPath(); g.arc(p.x, p.y, 4 + (1 - p.life) * 10, 0, TAU); g.fill();
        }
        g.globalAlpha = 1;
        // plot: piston height over one turn against a pure sine
        const PX = 380, PY = 70, PW = 230, PH = 190, yTop = pistonY(0, l), yBot = pistonY(Math.PI, l);
        g.strokeStyle = 'rgba(244,239,230,0.15)'; g.lineWidth = 1; g.strokeRect(PX, PY, PW, PH);
        g.setLineDash([4, 4]); g.strokeStyle = 'rgba(244,239,230,0.5)'; g.beginPath();
        for (let s = 0; s <= 80; s++) { const a = s / 80 * TAU, x = PX + s / 80 * PW, y = PY + PH / 2 - Math.cos(a) * PH / 2 * 0.9; if (s) g.lineTo(x, y); else g.moveTo(x, y); }
        g.stroke(); g.setLineDash([]);
        const norm = yy => PY + PH * 0.05 + (yy - yTop) / (yBot - yTop) * PH * 0.9;
        g.strokeStyle = C.coral; g.lineWidth = 2; g.beginPath();
        for (let s = 0; s <= 80; s++) { const a = s / 80 * TAU, x = PX + s / 80 * PW; if (s) g.lineTo(x, norm(pistonY(a, l))); else g.moveTo(x, norm(pistonY(a, l))); }
        g.stroke();
        const ca = ((th % TAU) + TAU) % TAU;
        g.fillStyle = C.coral; g.beginPath(); g.arc(PX + ca / TAU * PW, norm(yp), 5, 0, TAU); g.fill();
        g.fillStyle = C.cream; g.globalAlpha = 0.75; g.font = '12px system-ui, sans-serif'; g.textAlign = 'left';
        g.fillText('piston height vs pure sine', PX, PY - 10);
        g.fillText(['power', 'exhaust', 'intake', 'compression'][phase] + ' stroke', PX, PY + PH + 18);
        g.textAlign = 'right'; g.fillText((Math.abs(om) * 60 / TAU).toFixed(0) + ' rpm', PX + PW, PY + PH + 18);
        g.globalAlpha = 1;
        hint(g, 'grab the flywheel and flick it');
      };
    },
  });
})();
