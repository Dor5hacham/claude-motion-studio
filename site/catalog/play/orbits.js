/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Gravity sandbox toys: fling planets, drop them into a binary star, stir a ring of moons (Canvas 2D, velocity Verlet).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  const pos = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, text) => { g.font = '600 19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = C.cream; g.globalAlpha = 0.45; g.fillText(text, 14, H - 12); g.globalAlpha = 1; };
  const label = (g, text, x, y, align) => { g.font = '600 17px system-ui, sans-serif'; g.textAlign = align; g.textBaseline = 'top'; g.fillStyle = C.cream; g.globalAlpha = 0.7; g.fillText(text, x, y); g.globalAlpha = 1; };
  const starField = seed => { const r = EX.rng(seed), a = new Float32Array(270); for (let i = 0; i < 270; i += 3) { a[i] = r() * W; a[i + 1] = r() * H; a[i + 2] = r(); } return a; };
  const drawStars = (g, a, t) => { g.fillStyle = C.cream; for (let i = 0; i < a.length; i += 3) { g.globalAlpha = 0.1 + 0.3 * a[i + 2] * (0.6 + 0.4 * Math.sin(t * 1.3 + i)); g.fillRect(a[i], a[i + 1], 1.5, 1.5); } g.globalAlpha = 1; };
  const glow = (g, x, y, r, col) => { g.fillStyle = col; for (let k = 4; k >= 1; k--) { g.globalAlpha = 0.07 * (5 - k); g.beginPath(); g.arc(x, y, r * (1 + k * 0.55), 0, 7); g.fill(); } g.globalAlpha = 1; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const COLS = [C.cyan, C.amber, C.green, C.violet, C.coral, C.cream];
  const capture = (stage, e) => { try { stage.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ } };

  // 1. Fling a planet around a sun with a live trajectory preview.
  EX.add({
    cat: 'play', id: 'orbit-fling', title: 'Planet fling into orbit', aka: 'Kepler orbit sandbox, orbit prediction, launch into orbit, escape velocity, velocity Verlet', tool: 'Canvas 2D + velocity Verlet integration', runs: 'CPU',
    notice: 'A sun pulls on every planet with inverse-square gravity, and each planet is stepped with velocity Verlet, so its orbit closes on itself instead of drifting. While you aim, the same integrator runs ahead and draws the dotted path the planet will take. Drag back from any point and let go to fling a planet; a short tap gives a perfect circular orbit.',
    use: 'game aiming aids, physics explainers, space-themed onboarding',
    params: [
      { key: 'mass', label: 'Sun mass', min: 0.4, max: 3, step: 0.1, value: 1.4 },
      { key: 'preview', label: 'Preview length', min: 1, max: 8, step: 0.5, value: 4, unit: ' s' },
      { key: 'power', label: 'Fling power', min: 0.5, max: 3, step: 0.1, value: 1.5 },
    ],
    prompt: 'A gravity sandbox: drag back from any point and release to fling a planet around a glowing sun of mass {mass}, a dotted live trajectory preview {preview} ahead computed with the same velocity Verlet integrator, fling power {power}, colored fading orbit trails, dark starfield background.',
    controls: [{ label: 'Clear planets', fn: L => L.state.clear() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const SX = W / 2, SY = H / 2, MAX = 10, TR = 110, HZ = 240;
      const stars = starField(11);
      const ps = [];
      for (let i = 0; i < MAX; i++) ps.push({ x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, on: false, col: COLS[i % COLS.length], tr: new Float32Array(TR * 2), ti: 0, tn: 0 });
      const flashes = [];
      for (let i = 0; i < 6; i++) flashes.push({ x: 0, y: 0, a: 0 });
      let next = 0, nf = 0;
      const A = [0, 0];
      const sunR = () => 7 + L.p.mass * 3;
      const acc = (x, y) => { const dx = SX - x, dy = SY - y, r2 = dx * dx + dy * dy + 40, k = L.p.mass * 1e6 / (r2 * Math.sqrt(r2)); A[0] = dx * k; A[1] = dy * k; };
      const step = (b, h) => { b.vx += b.ax * h * 0.5; b.vy += b.ay * h * 0.5; b.x += b.vx * h; b.y += b.vy * h; acc(b.x, b.y); b.ax = A[0]; b.ay = A[1]; b.vx += b.ax * h * 0.5; b.vy += b.ay * h * 0.5; };
      const launch = (x, y, vx, vy) => {
        const b = ps[next]; next = (next + 1) % MAX;
        b.x = x; b.y = y; b.vx = vx; b.vy = vy; acc(x, y); b.ax = A[0]; b.ay = A[1]; b.on = true; b.ti = 0; b.tn = 0;
      };
      const circ = (x, y, f) => { const dx = x - SX, dy = y - SY, r = Math.hypot(dx, dy) || 1, v = Math.sqrt(L.p.mass * 1e6 / r) * f; return [-dy / r * v, dx / r * v]; };
      L.state = { clear() { for (const b of ps) b.on = false; } };
      // aiming: (x0, y0) is the planet, (cx, cy) the pulled-back pointer
      let aiming = false, user = false, x0 = 0, y0 = 0, cx = 0, cy = 0, idle = 1.5, autoT = 0, pullX = 0, pullY = 0;
      const pv = new Float32Array(2 * 8 * 60 + 4); let pn = 0, hit = false;
      const tmp = { x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0 };
      const velocity = () => { const k = L.p.power * 2; return [(x0 - cx) * k, (y0 - cy) * k]; };
      const predict = (vx, vy) => {
        tmp.x = x0; tmp.y = y0; tmp.vx = vx; tmp.vy = vy; acc(x0, y0); tmp.ax = A[0]; tmp.ay = A[1];
        pn = 0; hit = false; const n = Math.round(L.p.preview * HZ), rr = sunR();
        for (let i = 1; i <= n; i++) {
          step(tmp, 1 / HZ);
          if (i % 4 === 0) { pv[2 * pn] = tmp.x; pv[2 * pn + 1] = tmp.y; pn++; }
          if (Math.hypot(tmp.x - SX, tmp.y - SY) < rr) { pv[2 * pn] = tmp.x; pv[2 * pn + 1] = tmp.y; pn++; hit = true; break; }
          if (Math.abs(tmp.x - SX) > 1200 || Math.abs(tmp.y - SY) > 1200) break;
        }
      };
      stage.style.touchAction = 'none';
      stage.onpointerdown = e => { capture(stage, e); [x0, y0] = pos(stage, e); cx = x0; cy = y0; aiming = true; user = true; idle = 0; };
      stage.onpointermove = e => { if (user) { [cx, cy] = pos(stage, e); idle = 0; } };
      stage.onpointerup = stage.onpointercancel = () => {
        if (!user) return;
        user = false; aiming = false; idle = 0;
        if (Math.hypot(cx - x0, cy - y0) < 5) { const v = circ(x0, y0, 1); launch(x0, y0, v[0], v[1]); } else { const v = velocity(); launch(x0, y0, v[0], v[1]); }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        idle += d;
        // demo aim when nobody touches the card
        if (!user) {
          if (!aiming && idle > 2.2) {
            const a = Math.random() * Math.PI * 2, r = 105 + Math.random() * 60;
            x0 = SX + Math.cos(a) * r * 1.5; y0 = SY + Math.sin(a) * r * 0.85;
            const v = circ(x0, y0, 0.8 + Math.random() * 0.45), k = L.p.power * 2;
            pullX = -v[0] / k; pullY = -v[1] / k; aiming = true; autoT = 0;
          }
          if (aiming) {
            autoT += d; const e = EX.ease.out(Math.min(1, autoT / 1.1));
            cx = x0 + pullX * e; cy = y0 + pullY * e;
            if (autoT > 1.6) { const v = velocity(); launch(x0, y0, v[0], v[1]); aiming = false; idle = 0; }
          }
        }
        const n = Math.max(1, Math.round(d * HZ)), h = d / n, rr = sunR();
        for (const b of ps) {
          if (!b.on) continue;
          for (let s = 0; s < n; s++) step(b, h);
          b.tr[2 * b.ti] = b.x; b.tr[2 * b.ti + 1] = b.y; b.ti = (b.ti + 1) % TR; b.tn = Math.min(TR, b.tn + 1);
          if (Math.hypot(b.x - SX, b.y - SY) < rr) { b.on = false; const f = flashes[nf]; nf = (nf + 1) % flashes.length; f.x = b.x; f.y = b.y; f.a = 1; }
          else if (Math.abs(b.x - SX) > 1500 || Math.abs(b.y - SY) > 1500) b.on = false;
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        drawStars(g, stars, t);
        // trails
        g.lineWidth = 2; g.lineCap = 'round';
        for (const b of ps) {
          if (!b.on || b.tn < 2) continue;
          g.strokeStyle = b.col;
          for (let i = 1; i < b.tn; i++) {
            const j0 = (b.ti - b.tn + i - 1 + TR) % TR, j1 = (b.ti - b.tn + i + TR) % TR;
            g.globalAlpha = 0.6 * i / b.tn; g.beginPath(); g.moveTo(b.tr[2 * j0], b.tr[2 * j0 + 1]); g.lineTo(b.tr[2 * j1], b.tr[2 * j1 + 1]); g.stroke();
          }
        }
        g.globalAlpha = 1;
        glow(g, SX, SY, rr, C.amber);
        g.fillStyle = C.cream; g.beginPath(); g.arc(SX, SY, rr * 0.55, 0, 7); g.fill();
        for (const b of ps) { if (!b.on) continue; g.fillStyle = b.col; g.beginPath(); g.arc(b.x, b.y, 5, 0, 7); g.fill(); }
        for (const f of flashes) {
          if (f.a <= 0) continue;
          g.strokeStyle = C.coral; g.lineWidth = 2; g.globalAlpha = f.a; g.beginPath(); g.arc(f.x, f.y, 8 + (1 - f.a) * 40, 0, 7); g.stroke(); f.a -= d * 1.5;
        }
        g.globalAlpha = 1;
        if (aiming) {
          const v = velocity();
          predict(v[0], v[1]);
          g.fillStyle = C.cream;
          for (let i = 0; i < pn; i++) { g.globalAlpha = 0.9 * (1 - i / (pn + 1)) + 0.08; g.fillRect(pv[2 * i] - 1.5, pv[2 * i + 1] - 1.5, 3, 3); }
          if (hit && pn > 0) { const x = pv[2 * pn - 2], y = pv[2 * pn - 1]; g.globalAlpha = 1; g.strokeStyle = C.coral; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 6, y - 6); g.lineTo(x + 6, y + 6); g.moveTo(x + 6, y - 6); g.lineTo(x - 6, y + 6); g.stroke(); }
          g.globalAlpha = 0.6; g.strokeStyle = C.cream; g.lineWidth = 1.5; g.setLineDash([4, 4]);
          g.beginPath(); g.moveTo(x0, y0); g.lineTo(cx, cy); g.stroke(); g.setLineDash([]);
          g.globalAlpha = 1; g.strokeStyle = C.amber; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + v[0] * 0.25, y0 + v[1] * 0.25); g.stroke();
          g.fillStyle = COLS[next % COLS.length]; g.beginPath(); g.arc(x0, y0, 6, 0, 7); g.fill();
          g.fillStyle = C.cream; g.beginPath(); g.arc(cx, cy, 4, 0, 7); g.fill();
        }
        g.globalAlpha = 1;
        hint(g, 'drag back and let go to fling a planet');
      };
    },
  });

  // 2. A binary star; dropped planets wander, get thrown out or swallowed.
  EX.add({
    cat: 'play', id: 'orbit-binary', title: 'Binary star planet drop', aka: 'circumbinary planet, three-body chaos, Tatooine orbit, gravitational slingshot ejection', tool: 'Canvas 2D + velocity Verlet integration', runs: 'CPU',
    notice: 'Two stars circle their shared center of mass, and every planet you drop starts on the circular speed it would have around one star of their total mass. Far out the orbits stay calm; close in, the planets are tossed between the stars until they are swallowed or thrown out. Click or drag across the stage to drop planets, and watch the counts of kept, ejected and eaten worlds.',
    use: 'chaos explainers, sci-fi backdrops, generative motion with real physics',
    params: [
      { key: 'ratio', label: 'Mass ratio', min: 0.1, max: 1, step: 0.05, value: 0.6 },
      { key: 'sep', label: 'Star separation', min: 50, max: 170, step: 5, value: 100, unit: ' px' },
      { key: 'speed', label: 'Time scale', min: 0.3, max: 2.5, step: 0.1, value: 1 },
    ],
    prompt: 'A binary star with mass ratio {ratio} and separation {sep} orbiting their barycenter, planets dropped in on circular speed and integrated with velocity Verlet, calm wide orbits and chaotic close ones that get ejected or swallowed, glowing trails colored by fate, time scale {speed}, dark space background.',
    controls: [{ label: 'Drop a ring', fn: L => L.state.ring() }, { label: 'Clear', fn: L => L.state.clear() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const CX = W / 2, CY = H / 2, MAX = 36, TR = 70, K = 0.9e6, HZ = 300;
      const stars = starField(23);
      const ps = [];
      for (let i = 0; i < MAX; i++) ps.push({ x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, on: false, tr: new Float32Array(TR * 2), ti: 0, tn: 0, bound: true });
      const flashes = [];
      for (let i = 0; i < 8; i++) flashes.push({ x: 0, y: 0, a: 0 });
      let next = 0, nf = 0, phi = 0, kept = 0, ejected = 0, eaten = 0;
      const S = [0, 0, 0, 0], A = [0, 0];
      const place = ph => {
        const q = L.p.ratio, a = L.p.sep, r1 = a * q / (1 + q), r2 = a / (1 + q), c = Math.cos(ph), s = Math.sin(ph);
        S[0] = CX - r1 * c; S[1] = CY - r1 * s; S[2] = CX + r2 * c; S[3] = CY + r2 * s;
      };
      const acc = (x, y) => {
        let dx = S[0] - x, dy = S[1] - y, r2 = dx * dx + dy * dy + 30, k = K / (r2 * Math.sqrt(r2));
        A[0] = dx * k; A[1] = dy * k;
        dx = S[2] - x; dy = S[3] - y; r2 = dx * dx + dy * dy + 30; k = K * L.p.ratio / (r2 * Math.sqrt(r2));
        A[0] += dx * k; A[1] += dy * k;
      };
      const drop = (x, y) => {
        const b = ps[next]; next = (next + 1) % MAX;
        const dx = x - CX, dy = y - CY, r = Math.hypot(dx, dy) || 1, v = Math.sqrt(K * (1 + L.p.ratio) / r);
        b.x = x; b.y = y; b.vx = -dy / r * v; b.vy = dx / r * v; acc(x, y); b.ax = A[0]; b.ay = A[1]; b.on = true; b.ti = 0; b.tn = 0; b.bound = true;
      };
      L.state = {
        ring() { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; drop(CX + Math.cos(a) * 150, CY + Math.sin(a) * 150); } },
        clear() { for (const b of ps) b.on = false; kept = ejected = eaten = 0; },
      };
      let held = false, px = 0, py = 0, dropT = 0, idle = 0;
      stage.style.touchAction = 'none';
      stage.onpointerdown = e => { capture(stage, e); [px, py] = pos(stage, e); held = true; dropT = 0; idle = 0; drop(px, py); };
      stage.onpointermove = e => { if (held) [px, py] = pos(stage, e); };
      stage.onpointerup = stage.onpointercancel = () => { held = false; };
      place(0);
      return (t, dt) => {
        const d = Math.min(dt, 0.05) * L.p.speed;
        idle += d;
        if (held) { dropT += d; if (dropT > 0.12) { dropT = 0; drop(px, py); } }
        let alive = 0;
        for (const b of ps) if (b.on) alive++;
        if (!held && idle > 1.1 && alive < 14) { idle = 0; const a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 120; drop(CX + Math.cos(a) * r, CY + Math.sin(a) * r * 0.8); }
        const q = L.p.ratio, om = Math.sqrt(K * (1 + q) / Math.pow(L.p.sep, 3));
        const n = Math.max(1, Math.round(d * HZ)), h = d / n;
        for (let s = 0; s < n; s++) {
          place(phi + om * h); // star positions at the end of this substep
          for (const b of ps) {
            if (!b.on) continue;
            b.vx += b.ax * h * 0.5; b.vy += b.ay * h * 0.5; b.x += b.vx * h; b.y += b.vy * h;
            acc(b.x, b.y); b.ax = A[0]; b.ay = A[1]; b.vx += b.ax * h * 0.5; b.vy += b.ay * h * 0.5;
          }
          phi += om * h;
        }
        const R1 = 6 + 6 / (1 + q) * 1.2, R2 = 6 + 6 * q / (1 + q) * 1.2;
        kept = 0;
        for (const b of ps) {
          if (!b.on) continue;
          b.tr[2 * b.ti] = b.x; b.tr[2 * b.ti + 1] = b.y; b.ti = (b.ti + 1) % TR; b.tn = Math.min(TR, b.tn + 1);
          const d1 = Math.hypot(b.x - S[0], b.y - S[1]), d2 = Math.hypot(b.x - S[2], b.y - S[3]);
          const e = 0.5 * (b.vx * b.vx + b.vy * b.vy) - K / d1 - K * q / d2;
          b.bound = e < 0;
          if (d1 < R1 || d2 < R2) { b.on = false; eaten++; const f = flashes[nf]; nf = (nf + 1) % flashes.length; f.x = b.x; f.y = b.y; f.a = 1; }
          else if (Math.hypot(b.x - CX, b.y - CY) > 700) { b.on = false; ejected++; }
          else kept++;
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        drawStars(g, stars, t);
        g.lineWidth = 2; g.lineCap = 'round';
        for (const b of ps) {
          if (!b.on || b.tn < 2) continue;
          g.strokeStyle = b.bound ? C.cyan : C.coral;
          for (let i = 1; i < b.tn; i += 2) {
            const j0 = (b.ti - b.tn + i - 1 + TR) % TR, j1 = (b.ti - b.tn + Math.min(i + 1, b.tn - 1) + TR) % TR;
            g.globalAlpha = 0.55 * i / b.tn; g.beginPath(); g.moveTo(b.tr[2 * j0], b.tr[2 * j0 + 1]); g.lineTo(b.tr[2 * j1], b.tr[2 * j1 + 1]); g.stroke();
          }
        }
        g.globalAlpha = 0.25; g.strokeStyle = C.cream; g.lineWidth = 1; g.setLineDash([3, 5]);
        g.beginPath(); g.arc(CX, CY, L.p.sep * q / (1 + q), 0, 7); g.stroke();
        g.beginPath(); g.arc(CX, CY, L.p.sep / (1 + q), 0, 7); g.stroke(); g.setLineDash([]);
        g.globalAlpha = 1;
        glow(g, S[0], S[1], R1, C.amber);
        glow(g, S[2], S[3], R2, C.coral);
        for (const b of ps) { if (!b.on) continue; g.fillStyle = b.bound ? C.cream : C.coral; g.beginPath(); g.arc(b.x, b.y, 3.5, 0, 7); g.fill(); }
        for (const f of flashes) {
          if (f.a <= 0) continue;
          g.strokeStyle = C.amber; g.lineWidth = 2; g.globalAlpha = f.a; g.beginPath(); g.arc(f.x, f.y, 6 + (1 - f.a) * 30, 0, 7); g.stroke(); f.a -= d * 2;
        }
        g.globalAlpha = 1;
        if (held) { g.strokeStyle = C.cream; g.globalAlpha = 0.6; g.lineWidth = 1.5; g.beginPath(); g.arc(px, py, 10 + 4 * Math.sin(t * 10), 0, 7); g.stroke(); g.globalAlpha = 1; }
        label(g, 'kept ' + kept + '   ejected ' + ejected + '   eaten ' + eaten, W - 14, 12, 'right');
        hint(g, 'click or drag to drop planets');
      };
    },
  });

  // 3. A comet whose ion tail points away from the sun and whose dust tail curves.

  // 4. A ring of moons pumped by an outer shepherd moon at a period resonance.
  EX.add({
    cat: 'play', id: 'orbit-moons', title: 'Moon ring kicked into resonance', aka: 'orbital resonance, Lindblad resonance, shepherd moon, ring density waves, 2:1 resonance', tool: 'Canvas 2D + velocity Verlet integration', runs: 'CPU',
    notice: 'A ring of small moons circles a planet, and a violet shepherd moon orbits farther out with a period set by the ratio slider; near whole-number ratios such as 2:1 or 3:2 its tugs arrive in step and pump the ring into a wave. Ring friction slowly calms each moon back toward a circle, so the wave settles into a shape; set it to zero for pure velocity Verlet chaos. Hold or drag anywhere to add a gravity well that stirs the ring, or press a kick button.',
    use: 'resonance and harmonics explainers, planetary science, hypnotic loading states',
    params: [
      { key: 'ratio', label: 'Period ratio', min: 1.5, max: 3.2, step: 0.05, value: 2 },
      { key: 'shep', label: 'Shepherd mass', min: 0, max: 0.02, step: 0.001, value: 0.003 },
      { key: 'count', label: 'Moons', min: 12, max: 90, step: 1, value: 48 },
      { key: 'fric', label: 'Ring friction', min: 0, max: 1, step: 0.05, value: 0.3 },
    ],
    prompt: 'A ring of {count} small moons orbiting a banded planet, an outer violet shepherd moon (mass {shep} of the planet) whose orbital period is {ratio} times the ring period, its tugs pumping the ring into a lobed resonance wave, ring friction {fric}, moons colored cyan when pulled in and coral when pushed out, velocity Verlet integration, dark background.',
    controls: [{ label: 'Kick 2 lobes', fn: L => L.state.kick(2) }, { label: 'Kick 3 lobes', fn: L => L.state.kick(3) }, { label: 'Reset ring', fn: L => L.state.reset() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const CX = W / 2, CY = H / 2, GM = 2.5e6, R0 = 100, MAX = 90, HZ = 240;
      const stars = starField(53);
      const mx = new Float32Array(MAX), my = new Float32Array(MAX), mvx = new Float32Array(MAX), mvy = new Float32Array(MAX), max_ = new Float32Array(MAX), may = new Float32Array(MAX);
      let n = 0, shA = 0, wx = 0, wy = 0, well = 0, held = false, idle = 0, autoM = 2;
      const S = [0, 0], A = [0, 0];
      const acc = (x, y) => {
        let dx = CX - x, dy = CY - y, r2 = dx * dx + dy * dy, k = GM / (r2 * Math.sqrt(r2));
        A[0] = dx * k; A[1] = dy * k;
        dx = S[0] - x; dy = S[1] - y; r2 = dx * dx + dy * dy + 80; k = GM * L.p.shep / (r2 * Math.sqrt(r2));
        A[0] += dx * k; A[1] += dy * k;
        if (well > 0) { dx = wx - x; dy = wy - y; r2 = dx * dx + dy * dy + 900; k = GM * 0.03 * well / (r2 * Math.sqrt(r2)); A[0] += dx * k; A[1] += dy * k; }
      };
      const setMoon = (i, a) => {
        const v = Math.sqrt(GM / R0);
        mx[i] = CX + Math.cos(a) * R0; my[i] = CY + Math.sin(a) * R0; mvx[i] = -Math.sin(a) * v; mvy[i] = Math.cos(a) * v;
        acc(mx[i], my[i]); max_[i] = A[0]; may[i] = A[1];
      };
      const reset = () => { n = Math.round(L.p.count); for (let i = 0; i < n; i++) setMoon(i, i / n * Math.PI * 2); };
      L.state = {
        reset,
        kick(m) {
          for (let i = 0; i < n; i++) {
            const dx = mx[i] - CX, dy = my[i] - CY, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), s = 14 * Math.cos(m * a);
            mvx[i] += dx / r * s; mvy[i] += dy / r * s;
          }
        },
      };
      stage.style.touchAction = 'none';
      stage.onpointerdown = e => { capture(stage, e); [wx, wy] = pos(stage, e); held = true; idle = 0; };
      stage.onpointermove = e => { if (held) [wx, wy] = pos(stage, e); };
      stage.onpointerup = stage.onpointercancel = () => { held = false; idle = 0; };
      reset();
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (Math.round(L.p.count) !== n) reset();
        idle += d;
        // with no input, the ring kicks itself now and then, alternating 2 and 3 lobes
        if (!held && idle > 7) { idle = 0; L.state.kick(autoM); autoM = autoM === 2 ? 3 : 2; }
        well += ((held ? 1 : 0) - well) * Math.min(1, d * 6);
        const rs = R0 * Math.pow(L.p.ratio, 2 / 3), ws = Math.sqrt(GM / (rs * rs * rs));
        const steps = Math.max(1, Math.round(d * HZ)), h = d / steps;
        for (let s = 0; s < steps; s++) {
          shA += ws * h; S[0] = CX + Math.cos(shA) * rs; S[1] = CY + Math.sin(shA) * rs;
          for (let i = 0; i < n; i++) {
            mvx[i] += max_[i] * h * 0.5; mvy[i] += may[i] * h * 0.5; mx[i] += mvx[i] * h; my[i] += mvy[i] * h;
            acc(mx[i], my[i]); max_[i] = A[0]; may[i] = A[1]; mvx[i] += max_[i] * h * 0.5; mvy[i] += may[i] * h * 0.5;
          }
        }
        // ring friction: each moon slowly loses its non-circular motion, as if it bumped into ring dust
        const damp = Math.exp(-L.p.fric * d);
        for (let i = 0; i < n; i++) {
          const dx = mx[i] - CX, dy = my[i] - CY, r = Math.hypot(dx, dy);
          if (!(r >= 26 && r <= 700)) { setMoon(i, Math.atan2(dy, dx) || 0); continue; }
          const ux = dx / r, uy = dy / r, vr = mvx[i] * ux + mvy[i] * uy, vt = mvy[i] * ux - mvx[i] * uy, vc = Math.sqrt(GM / r);
          const nr = vr * damp, nt = vc + (vt - vc) * damp;
          mvx[i] = ux * nr - uy * nt; mvy[i] = uy * nr + ux * nt;
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        drawStars(g, stars, t);
        g.strokeStyle = C.cream; g.lineWidth = 1; g.globalAlpha = 0.18; g.setLineDash([3, 6]);
        g.beginPath(); g.arc(CX, CY, R0, 0, 7); g.stroke();
        g.strokeStyle = C.violet; g.globalAlpha = 0.35; g.beginPath(); g.arc(CX, CY, rs, 0, 7); g.stroke(); g.setLineDash([]);
        // ring polyline
        g.globalAlpha = 0.45; g.strokeStyle = C.cream; g.lineWidth = 1.5; g.beginPath();
        for (let i = 0; i <= n; i++) { const j = i % n, p = (i + n - 1) % n; if (i && Math.abs(mx[j] - mx[p]) + Math.abs(my[j] - my[p]) < 60) g.lineTo(mx[j], my[j]); else g.moveTo(mx[j], my[j]); }
        g.stroke();
        g.globalAlpha = 1;
        // planet
        g.fillStyle = C.navy; g.beginPath(); g.arc(CX, CY, 24, 0, 7); g.fill();
        g.save(); g.beginPath(); g.arc(CX, CY, 24, 0, 7); g.clip();
        g.fillStyle = C.violet; g.globalAlpha = 0.5;
        for (let b = -2; b <= 2; b++) g.fillRect(CX - 26, CY + b * 9 - 2 + Math.sin(t + b) * 1.5, 52, 4);
        g.restore(); g.globalAlpha = 1;
        for (let i = 0; i < n; i++) {
          const dr = Math.hypot(mx[i] - CX, my[i] - CY) - R0;
          g.fillStyle = dr > 2 ? C.coral : dr < -2 ? C.cyan : C.cream;
          g.beginPath(); g.arc(mx[i], my[i], 2.5 + Math.min(2.5, Math.abs(dr) * 0.1), 0, 7); g.fill();
        }
        if (L.p.shep > 0) glow(g, S[0], S[1], 4 + L.p.shep * 80, C.violet);
        else { g.strokeStyle = C.violet; g.lineWidth = 1.5; g.beginPath(); g.arc(S[0], S[1], 4, 0, 7); g.stroke(); }
        if (well > 0.02) {
          g.strokeStyle = C.amber; g.lineWidth = 1.5;
          for (let k = 0; k < 3; k++) { const f = (t * 0.8 + k / 3) % 1; g.globalAlpha = well * f * 0.7; g.beginPath(); g.arc(wx, wy, 34 * (1 - f) + 4, 0, 7); g.stroke(); }
          g.globalAlpha = 1;
        }
        label(g, 'shepherd ' + L.p.ratio.toFixed(2) + ' : 1', W - 14, 12, 'right');
        hint(g, 'hold or drag to stir the ring');
      };
    },
  });
})();
