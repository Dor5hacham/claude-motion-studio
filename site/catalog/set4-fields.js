/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Magnetism and electric field toys: bar magnets, compass needles, iron filings and charged particles (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;

  /** Pointer position in stage pixels. @param {HTMLElement} el @param {PointerEvent} e */
  const pos = (el, e) => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  /** A bar magnet: center x, y, angle a, half length hl. N pole at +a. */
  const mkMag = (x, y, a, hl) => ({ x, y, a, hl, s: 1 });
  /** Adds the field of a list of magnets at (px, py) to out[0], out[1]. Each pole is a 2D point source. */
  const field = (mags, px, py, out) => {
    let bx = 0, by = 0;
    for (const m of mags) {
      const ca = Math.cos(m.a) * m.hl, sa = Math.sin(m.a) * m.hl;
      for (let k = 0; k < 2; k++) {
        const q = (k ? -1 : 1) * m.s, sx = m.x + (k ? -ca : ca), sy = m.y + (k ? -sa : sa);
        const dx = px - sx, dy = py - sy, r2 = dx * dx + dy * dy + 30, inv = q / (r2 * Math.sqrt(r2));
        bx += dx * inv; by += dy * inv;
      }
    }
    out[0] = bx * 4000; out[1] = by * 4000;
  };
  /** Draws a bar magnet with the N half in coral and the S half in cyan. */
  const drawMag = (g, m, hot) => {
    g.save(); g.translate(m.x, m.y); g.rotate(m.a);
    const hl = m.hl + 10, hw = 13;
    g.fillStyle = m.s > 0 ? C.coral : C.cyan; g.fillRect(0, -hw, hl, hw * 2);
    g.fillStyle = m.s > 0 ? C.cyan : C.coral; g.fillRect(-hl, -hw, hl, hw * 2);
    g.strokeStyle = hot ? C.amber : C.cream; g.lineWidth = hot ? 3 : 1.5; g.strokeRect(-hl, -hw, hl * 2, hw * 2);
    g.fillStyle = C.bg; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(m.s > 0 ? 'N' : 'S', hl * 0.6, 1); g.fillText(m.s > 0 ? 'S' : 'N', -hl * 0.6, 1);
    g.restore();
  };
  /** Finds the magnet under (px, py); returns [magnet, end] where end is true near a tip. */
  const hitMag = (mags, px, py) => {
    for (let i = mags.length - 1; i >= 0; i--) {
      const m = mags[i], dx = px - m.x, dy = py - m.y, c = Math.cos(m.a), s = Math.sin(m.a);
      const lx = dx * c + dy * s, ly = -dx * s + dy * c;
      if (Math.abs(lx) < m.hl + 16 && Math.abs(ly) < 22) return [m, Math.abs(lx) > m.hl * 0.55];
    }
    return [null, false];
  };
  /** Pointer drag for magnets: drag the body to move, drag an end to turn. Returns state with the held magnet. */
  const magDrag = (stage, mags, onEmpty) => {
    const st = { held: null, turn: false, off: 0, ox: 0, oy: 0, px: -1, py: -1 };
    stage.addEventListener('pointerdown', e => {
      const [x, y] = pos(stage, e); const [m, end] = hitMag(mags, x, y);
      if (!m) { if (onEmpty) onEmpty(x, y); return; }
      st.held = m; st.turn = end; st.ox = m.x - x; st.oy = m.y - y; st.off = m.a - Math.atan2(y - m.y, x - m.x);
      stage.setPointerCapture(e.pointerId); e.preventDefault();
    });
    stage.addEventListener('pointermove', e => {
      const [x, y] = pos(stage, e); st.px = x; st.py = y;
      const m = st.held; if (!m) return;
      if (st.turn) m.a = Math.atan2(y - m.y, x - m.x) + st.off;
      else { m.x = Math.max(20, Math.min(W - 20, x + st.ox)); m.y = Math.max(20, Math.min(H - 20, y + st.oy)); }
    });
    const up = () => { st.held = null; };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    stage.style.touchAction = 'none';
    return st;
  };
  const hint = (g, s) => { g.font = '15px system-ui, sans-serif'; g.fillStyle = 'rgba(11,11,16,0.8)'; g.fillRect(6, H - 33, g.measureText(s).width + 16, 26); g.globalAlpha = 0.6; g.fillStyle = C.cream; g.font = '15px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  // 1. Bar magnets with traced field lines and a grid of swinging compass needles.
  EX.add({
    cat: 'play', id: 'field-compass', title: 'Bar magnets and compass grid', aka: 'magnetic field lines, compass needles, dipole field, bar magnet toy', tool: 'Canvas 2D + traced field lines', runs: 'CPU',
    notice: 'Two bar magnets sit on a table of compass needles, and live field lines run from every north pole to a south pole. Each needle is a damped spring that swings toward the local field, so it overshoots and wobbles before it settles. Drag a magnet to move it, drag one of its ends to turn it, and flip the right magnet with the button.',
    use: 'physics explainers, science lessons, playful interactive hero sections',
    params: [
      { key: 'lines', label: 'Lines per pole', min: 4, max: 24, step: 1, value: 12 },
      { key: 'swing', label: 'Needle springiness', min: 2, max: 40, step: 1, value: 14 },
      { key: 'spin', label: 'Idle spin', min: 0, max: 1.5, step: 0.05, value: 0.35, unit: ' rad/s' },
    ],
    prompt: 'Two draggable bar magnets (north half coral, south half cyan) on a dark table covered by a grid of small compass needles that swing like damped springs (springiness {swing}) to align with the live magnetic field, {lines} field lines traced from each north pole, the right magnet slowly turning at {spin}, clean scientific illustration style.',
    controls: [{ label: 'Flip right magnet', fn: L => { L.flip = true; } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const mags = [mkMag(200, 180, 0, 50), mkMag(450, 180, Math.PI * 0.75, 50)];
      const st = magDrag(stage, mags, null);
      const S = 32, nx = Math.floor(W / S), ny = Math.floor(H / S), N = nx * ny;
      const na = new Float32Array(N), nw = new Float32Array(N), npx = new Float32Array(N), npy = new Float32Array(N);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; npx[k] = (i + 0.5) * S + (W - nx * S) / 2; npy[k] = (j + 0.5) * S + (H - ny * S) / 2; na[k] = (k * 2.39996) % 6.283; }
      const b = [0, 0], b2 = [0, 0];
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (L.flip) { L.flip = false; mags[1].s *= -1; }
        if (st.held !== mags[1]) mags[1].a += L.p.spin * d;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // compass needles
        const k = L.p.swing;
        for (let i = 0; i < N; i++) {
          field(mags, npx[i], npy[i], b);
          const mag = Math.hypot(b[0], b[1]), tgt = Math.atan2(b[1], b[0]);
          let diff = tgt - na[i]; diff -= Math.round(diff / 6.2832) * 6.2832;
          nw[i] += (k * Math.min(1, mag * 3 + 0.08) * Math.sin(diff) - 1.6 * nw[i]) * d;
          na[i] += nw[i] * d;
          const c = Math.cos(na[i]) * 9, s = Math.sin(na[i]) * 9, x = npx[i], y = npy[i];
          g.fillStyle = 'rgba(29,27,58,0.75)'; g.beginPath(); g.arc(x, y, 11, 0, 6.2832); g.fill();
          g.lineWidth = 3; g.lineCap = 'round';
          g.strokeStyle = C.coral; g.beginPath(); g.moveTo(x, y); g.lineTo(x + c, y + s); g.stroke();
          g.strokeStyle = C.cream; g.beginPath(); g.moveTo(x, y); g.lineTo(x - c, y - s); g.stroke();
        }
        // field lines, traced with midpoint steps from each north pole
        const nl = L.p.lines | 0;
        g.lineWidth = 1.8; g.lineCap = 'round'; g.lineJoin = 'round';
        for (const m of mags) {
          const ca = Math.cos(m.a) * m.hl * m.s, sa = Math.sin(m.a) * m.hl * m.s;
          const sx = m.x + ca, sy = m.y + sa;
          for (let l = 0; l < nl; l++) {
            const th = (l + 0.5) / nl * Math.PI * 2;
            let x = sx + Math.cos(th) * 7, y = sy + Math.sin(th) * 7;
            g.strokeStyle = l % 2 ? 'rgba(255,176,32,0.7)' : 'rgba(150,125,255,0.85)';
            g.beginPath(); g.moveTo(x, y);
            for (let s = 0; s < 260; s++) {
              field(mags, x, y, b); let r = Math.hypot(b[0], b[1]) || 1;
              const mx = x + b[0] / r * 2.5, my = y + b[1] / r * 2.5;
              field(mags, mx, my, b2); r = Math.hypot(b2[0], b2[1]) || 1;
              x += b2[0] / r * 5; y += b2[1] / r * 5;
              g.lineTo(x, y);
              if (x < -20 || x > W + 20 || y < -20 || y > H + 20) break;
              let hitS = false;
              for (const q of mags) { const qx = q.x - Math.cos(q.a) * q.hl * q.s, qy = q.y - Math.sin(q.a) * q.hl * q.s; if ((x - qx) ** 2 + (y - qy) ** 2 < 36) hitS = true; }
              if (hitS) break;
            }
            g.stroke();
          }
        }
        for (const m of mags) drawMag(g, m, m === st.held);
        hint(g, 'drag a magnet to move it, drag an end to turn it');
      };
    },
  });

  // 2. Iron filings that only line up while they are shaken.
  EX.add({
    cat: 'play', id: 'field-filings', title: 'Iron filings shake table', aka: 'iron filings, magnetic field pattern, shaken filings, field visualization', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'Two thousand iron filings lie around a bar magnet. Like real filings they only turn toward the field while they are shaken, so a steady hum slowly draws the field pattern and a hard shake scatters them first. Drag the magnet and the old pattern stays until you shake again; click the table to shake one spot, or press Shake.',
    use: 'science explainers, tactile toys, reveal transitions that draw a hidden pattern',
    params: [
      { key: 'count', label: 'Filings', min: 300, max: 3000, step: 100, value: 2000 },
      { key: 'hum', label: 'Table hum', min: 0, max: 1, step: 0.05, value: 0.25 },
      { key: 'len', label: 'Filing length', min: 3, max: 14, step: 0.5, value: 7, unit: ' px' },
    ],
    prompt: 'Top-down view of {count} short iron filings on a dark table around a draggable bar magnet; the filings only align to the magnetic field while the table shakes (background hum {hum}), so a shake scatters them and then the field-line pattern grows back, filings {len} long in cream, clean scientific style.',
    controls: [{ label: 'Shake', fn: L => { L.shake = 1; } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const MAX = 3000, R = EX.rng(11);
      const fx = new Float32Array(MAX), fy = new Float32Array(MAX), fa = new Float32Array(MAX), fe = new Float32Array(MAX);
      for (let i = 0; i < MAX; i++) { fx[i] = R() * W; fy[i] = R() * H; fa[i] = R() * 6.283; fe[i] = 0; }
      const mags = [mkMag(W / 2, H / 2, 0.3, 60)];
      const kick = (x, y, rad, amt) => { for (let i = 0; i < MAX; i++) { const dd = Math.hypot(fx[i] - x, fy[i] - y); if (dd < rad) fe[i] = Math.min(1.5, fe[i] + amt * (1 - dd / rad)); } };
      const st = magDrag(stage, mags, (x, y) => kick(x, y, 110, 1.2));
      let idle = 0;
      const b = [0, 0];
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (L.shake) { L.shake = 0; for (let i = 0; i < MAX; i++) fe[i] = 1.4; }
        const m = mags[0];
        // with no input the magnet wanders slowly and the hum redraws the pattern
        idle = st.held ? 0 : idle + d;
        if (idle > 2.5) { m.a += 0.25 * d; m.x += (W / 2 + Math.sin(t * 0.3) * 120 - m.x) * 0.3 * d; m.y += (H / 2 + Math.sin(t * 0.21) * 50 - m.y) * 0.3 * d; }
        const n = L.p.count | 0, hum = L.p.hum, len = L.p.len / 2;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.lineWidth = 1.4; g.lineCap = 'round';
        g.strokeStyle = 'rgba(244,239,230,0.78)';
        g.beginPath();
        for (let i = 0; i < n; i++) {
          const e = fe[i] + hum;
          if (e > 0.01) {
            field(mags, fx[i], fy[i], b);
            const bm = Math.hypot(b[0], b[1]);
            const tgt = Math.atan2(b[1], b[0]);
            let diff = tgt - fa[i]; diff -= Math.round(diff / Math.PI) * Math.PI;
            fa[i] += diff * Math.min(1, e * Math.min(1, bm * 25) * 14 * d) + (R() - 0.5) * fe[i] * 0.6;
            fx[i] += (R() - 0.5) * fe[i] * 3;
            fy[i] += (R() - 0.5) * fe[i] * 3;
            if (fx[i] < 0) fx[i] += W; else if (fx[i] > W) fx[i] -= W;
            if (fy[i] < 0) fy[i] += H; else if (fy[i] > H) fy[i] -= H;
            fe[i] *= Math.exp(-1.2 * d);
          }
          const c = Math.cos(fa[i]) * len, s = Math.sin(fa[i]) * len;
          g.moveTo(fx[i] - c, fy[i] - s); g.lineTo(fx[i] + c, fy[i] + s);
        }
        g.stroke();
        drawMag(g, m, !!st.held);
        hint(g, 'drag the magnet, click the table to shake it');
      };
    },
  });

  // 3. Charged particles curling into spirals in a magnetic field.
  EX.add({
    cat: 'play', id: 'field-cyclotron', title: 'Cyclotron slingshot', aka: 'Lorentz force, charged particle in a magnetic field, cyclotron motion, bubble chamber spirals, E cross B drift', tool: 'Canvas 2D + exact rotation integrator', runs: 'CPU',
    notice: 'A magnetic field points into the screen, so every charged particle bends into a circle: coral positive charges turn one way and cyan negative ones the other. A little drag makes them lose speed and wind into bubble chamber spirals, and an electric field makes the circles drift sideways. Drag and release anywhere to fling a new particle along the drag, and flip the field with the button.',
    use: 'physics explainers, particle-detector style backgrounds, generative line art',
    params: [
      { key: 'field', label: 'Field strength', min: 0.5, max: 6, step: 0.1, value: 2.4 },
      { key: 'drag', label: 'Drag', min: 0, max: 0.6, step: 0.02, value: 0.18 },
      { key: 'efield', label: 'Electric field', min: -60, max: 60, step: 1, value: 0 },
    ],
    prompt: 'Charged particles flung into a uniform magnetic field (strength {field}) drawing bubble-chamber spirals, positive charges coral and negative cyan curling opposite ways, drag {drag} makes them spiral inward, an electric field of {efield} makes the circles drift sideways (E cross B drift), glowing fading trails on a dark background with a faint grid of field crosses.',
    controls: [{ label: 'Flip field', fn: L => { L.flipB = true; } }, { label: 'Clear', fn: L => { L.clear = true; } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const NP = 18, TL = 360, R = EX.rng(5);
      const P = [];
      for (let i = 0; i < NP; i++) P.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, q: 1, age: 0, head: 0, n: 0, tx: new Float32Array(TL), ty: new Float32Array(TL) });
      let next = 0, bs = 1, auto = 0.3, sign = 1;
      const launch = (x, y, vx, vy, q) => {
        const p = P[next]; next = (next + 1) % NP;
        Object.assign(p, { on: true, x, y, vx, vy, q, age: 0, head: 0, n: 0 });
      };
      const aim = { on: false, x: 0, y: 0, cx: 0, cy: 0 };
      stage.style.touchAction = 'none';
      stage.addEventListener('pointerdown', e => { const [x, y] = pos(stage, e); Object.assign(aim, { on: true, x, y, cx: x, cy: y }); stage.setPointerCapture(e.pointerId); e.preventDefault(); });
      stage.addEventListener('pointermove', e => { if (!aim.on) return; const [x, y] = pos(stage, e); aim.cx = x; aim.cy = y; });
      const rel = () => {
        if (!aim.on) return; aim.on = false;
        let vx = (aim.cx - aim.x) * 3, vy = (aim.cy - aim.y) * 3;
        if (Math.hypot(vx, vy) < 40) { const a = R() * 6.283; vx = Math.cos(a) * 160; vy = Math.sin(a) * 160; }
        sign = -sign; launch(aim.x, aim.y, vx, vy, sign);
      };
      stage.addEventListener('pointerup', rel); stage.addEventListener('pointercancel', rel);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (L.flipB) { L.flipB = false; bs = -bs; }
        if (L.clear) { L.clear = false; for (const p of P) p.on = false; }
        auto -= d;
        if (auto <= 0) { auto = 0.9; const a = R() * 6.283, sp = 120 + R() * 200; launch(80 + R() * 480, 60 + R() * 240, Math.cos(a) * sp, Math.sin(a) * sp, R() < 0.5 ? 1 : -1); }
        const B = L.p.field * bs, k = L.p.drag, E = L.p.efield;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // field markers: crosses for into the screen, dots for out of it
        g.strokeStyle = 'rgba(122,92,255,0.35)'; g.fillStyle = 'rgba(122,92,255,0.45)'; g.lineWidth = 1.2;
        g.beginPath();
        for (let y = 20; y < H; y += 40) for (let x = 20; x < W; x += 40) {
          if (bs > 0) { g.moveTo(x - 3, y - 3); g.lineTo(x + 3, y + 3); g.moveTo(x + 3, y - 3); g.lineTo(x - 3, y + 3); } else { g.moveTo(x + 2, y); g.arc(x, y, 2, 0, 6.2832); }
        }
        if (bs > 0) g.stroke(); else g.fill();
        // electric field arrows along the left edge
        if (Math.abs(E) > 2) {
          g.strokeStyle = 'rgba(255,176,32,0.5)'; g.lineWidth = 2; g.beginPath();
          const dir = Math.sign(E), lenE = 8 + Math.abs(E) * 0.25;
          for (let y = 40; y < H; y += 60) { g.moveTo(14, y - dir * lenE); g.lineTo(14, y + dir * lenE); g.lineTo(9, y + dir * (lenE - 6)); g.moveTo(14, y + dir * lenE); g.lineTo(19, y + dir * (lenE - 6)); }
          g.stroke();
        }
        for (const p of P) {
          if (!p.on) continue;
          const sub = 4, h = d / sub;
          for (let s = 0; s < sub; s++) {
            // exact rotation of the velocity by the magnetic force, then electric push and drag
            const w = p.q * B * h, c = Math.cos(w), sn = Math.sin(w);
            const vx = p.vx * c - p.vy * sn, vy = p.vx * sn + p.vy * c;
            p.vx = vx; p.vy = vy + p.q * E * 4 * h;
            const f = Math.exp(-k * h); p.vx *= f; p.vy *= f;
            p.x += p.vx * h; p.y += p.vy * h;
          }
          p.age += d;
          const lj = (p.head - 1 + TL) % TL;
          if (!p.n || (p.x - p.tx[lj]) ** 2 + (p.y - p.ty[lj]) ** 2 > 6) { p.tx[p.head] = p.x; p.ty[p.head] = p.y; p.head = (p.head + 1) % TL; p.n = Math.min(TL, p.n + 1); }
          if (p.x < -150 || p.x > W + 150 || p.y < -150 || p.y > H + 150 || p.age > 16) p.on = false;
          // trail in 6 bands that fade toward the tail
          const col = p.q > 0 ? '255,90,54' : '43,196,230', bands = 6, per = Math.ceil(p.n / bands);
          g.lineWidth = 1.8; g.lineCap = 'round'; g.lineJoin = 'round';
          for (let bnd = 0; bnd < bands; bnd++) {
            const i0 = bnd * per, i1 = Math.min(p.n - 1, i0 + per);
            if (i1 <= i0) break;
            g.strokeStyle = `rgba(${col},${(0.12 + 0.85 * (bnd + 1) / bands) * Math.min(1, (16 - p.age) / 2)})`;
            g.beginPath();
            for (let i = i0; i <= i1; i++) { const j = (p.head - p.n + i + TL) % TL; if (i === i0) g.moveTo(p.tx[j], p.ty[j]); else g.lineTo(p.tx[j], p.ty[j]); }
            g.stroke();
          }
          g.fillStyle = `rgb(${col})`; g.beginPath(); g.arc(p.x, p.y, 4, 0, 6.2832); g.fill();
        }
        if (aim.on) {
          g.strokeStyle = C.amber; g.lineWidth = 2; g.setLineDash([6, 5]);
          g.beginPath(); g.moveTo(aim.x, aim.y); g.lineTo(aim.cx, aim.cy); g.stroke(); g.setLineDash([]);
          g.fillStyle = sign > 0 ? C.cyan : C.coral; g.beginPath(); g.arc(aim.x, aim.y, 6, 0, 6.2832); g.fill();
        }
        hint(g, 'drag and release to fling a charge');
      };
    },
  });
  // 4. A rain of small charges falling through the field of two big charges.
  EX.add({
    cat: 'play', id: 'field-charge-rain', title: 'Charge rain', aka: 'electric field, Coulomb force, test charges, ion rain, electrostatics toy', tool: 'Canvas 2D + Coulomb forces', runs: 'CPU',
    notice: 'Small charges rain down past one big positive and one big negative charge. Each drop feels the Coulomb pull of both, so positive drops swing toward the cyan charge, negative drops toward the coral one, and each drop that lands makes a ring flash. Drag the big charges around, and click or drag anywhere else to drop a burst of charges.',
    use: 'physics explainers, playful backgrounds, attraction and repulsion metaphors',
    params: [
      { key: 'strength', label: 'Big charge strength', min: 0.2, max: 3, step: 0.1, value: 1.2 },
      { key: 'rain', label: 'Rain rate', min: 0, max: 200, step: 5, value: 60, unit: ' /s' },
      { key: 'gravity', label: 'Gravity', min: 0, max: 200, step: 5, value: 40 },
    ],
    prompt: 'Small positive (coral) and negative (cyan) charges rain down at {rain} past two large draggable charges of strength {strength}, each drop bent by Coulomb forces into curved streaks, gravity {gravity}, opposite charges swallowed with a ring flash, dark background, glowing particles with short motion trails.',
    controls: [{ label: 'Swap signs', fn: L => { L.swap = true; } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const MAX = 1500, R = EX.rng(21);
      const x = new Float32Array(MAX), y = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX), q = new Int8Array(MAX), on = new Uint8Array(MAX);
      const big = [{ x: 230, y: 200, q: 1, glow: 0 }, { x: 420, y: 160, q: -1, glow: 0 }];
      const rings = []; for (let i = 0; i < 24; i++) rings.push({ x: 0, y: 0, r: 0, a: 0, q: 1 });
      let ri = 0, nx = 0, acc = 0, held = null, ox = 0, oy = 0, drop = false, dx = 0, dy = 0;
      const spawn = (px, py, pvx, pvy) => { const i = nx; nx = (nx + 1) % MAX; x[i] = px; y[i] = py; vx[i] = pvx; vy[i] = pvy; q[i] = R() < 0.5 ? 1 : -1; on[i] = 1; };
      const burst = (px, py) => { for (let k = 0; k < 24; k++) { const a = R() * 6.283, sp = 20 + R() * 60; spawn(px, py, Math.cos(a) * sp, Math.sin(a) * sp); } };
      stage.style.touchAction = 'none';
      stage.addEventListener('pointerdown', e => {
        const [px, py] = pos(stage, e);
        held = big.find(b => (b.x - px) ** 2 + (b.y - py) ** 2 < 900) || null;
        if (held) { ox = held.x - px; oy = held.y - py; } else { drop = true; dx = px; dy = py; burst(px, py); }
        stage.setPointerCapture(e.pointerId); e.preventDefault();
      });
      stage.addEventListener('pointermove', e => {
        const [px, py] = pos(stage, e);
        if (held) { held.x = Math.max(25, Math.min(W - 25, px + ox)); held.y = Math.max(25, Math.min(H - 25, py + oy)); }
        else if (drop) { dx = px; dy = py; }
      });
      const up = () => { held = null; drop = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (L.swap) { L.swap = false; for (const b of big) b.q = -b.q; }
        // with no input the big charges circle slowly
        if (!held) { big[0].x += (230 + Math.sin(t * 0.4) * 60 - big[0].x) * 0.5 * d; big[1].y += (170 + Math.sin(t * 0.33) * 70 - big[1].y) * 0.5 * d; }
        acc += L.p.rain * d;
        while (acc >= 1) { acc -= 1; spawn(R() * W, -5, (R() - 0.5) * 20, 20 + R() * 30); }
        if (drop) for (let k = 0; k < 3; k++) spawn(dx + (R() - 0.5) * 10, dy + (R() - 0.5) * 10, (R() - 0.5) * 40, (R() - 0.5) * 40);
        const ks = L.p.strength * 350000, gr = L.p.gravity;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.lineWidth = 2; g.lineCap = 'round';
        for (let s = 0; s < 2; s++) {
          g.strokeStyle = s ? 'rgba(43,196,230,0.85)' : 'rgba(255,90,54,0.85)';
          const want = s ? -1 : 1;
          g.beginPath();
          for (let i = 0; i < MAX; i++) {
            if (!on[i] || q[i] !== want) continue;
            let ax = 0, ay = gr;
            for (const b of big) {
              const ex = x[i] - b.x, ey = y[i] - b.y, r2 = ex * ex + ey * ey;
              if (r2 < 196) { on[i] = 0; if (b.q !== q[i]) { b.glow = 1; const rg = rings[ri]; ri = (ri + 1) % rings.length; Object.assign(rg, { x: b.x, y: b.y, r: 14, a: 1, q: q[i] }); } break; }
              const f = ks * b.q * q[i] / (r2 * Math.sqrt(r2 + 100));
              ax += ex * f; ay += ey * f;
            }
            if (!on[i]) continue;
            vx[i] = (vx[i] + ax * d) * (1 - 0.3 * d); vy[i] = (vy[i] + ay * d) * (1 - 0.3 * d);
            const sp2 = vx[i] * vx[i] + vy[i] * vy[i]; if (sp2 > 250000) { const c = 500 / Math.sqrt(sp2); vx[i] *= c; vy[i] *= c; }
            const ox2 = x[i], oy2 = y[i];
            x[i] += vx[i] * d; y[i] += vy[i] * d;
            if (x[i] < -30 || x[i] > W + 30 || y[i] > H + 30 || y[i] < -200) { on[i] = 0; continue; }
            g.moveTo(ox2 - vx[i] * 0.04, oy2 - vy[i] * 0.04); g.lineTo(x[i], y[i]);
          }
          g.stroke();
        }
        for (const rg of rings) {
          if (rg.a <= 0) continue;
          rg.r += 60 * d; rg.a -= 1.6 * d;
          g.strokeStyle = rg.q > 0 ? C.coral : C.cyan; g.globalAlpha = Math.max(0, rg.a); g.lineWidth = 1.5;
          g.beginPath(); g.arc(rg.x, rg.y, rg.r, 0, 6.2832); g.stroke(); g.globalAlpha = 1;
        }
        for (const b of big) {
          b.glow = Math.max(0, b.glow - 2 * d);
          const col = b.q > 0 ? C.coral : C.cyan;
          g.fillStyle = col; g.globalAlpha = 0.18 + 0.3 * b.glow; g.beginPath(); g.arc(b.x, b.y, 30 + 8 * b.glow, 0, 6.2832); g.fill(); g.globalAlpha = 1;
          g.beginPath(); g.arc(b.x, b.y, 18, 0, 6.2832); g.fill();
          g.strokeStyle = b === held ? C.amber : C.cream; g.lineWidth = 2; g.stroke();
          g.strokeStyle = C.bg; g.lineWidth = 3.5; g.beginPath(); g.moveTo(b.x - 8, b.y); g.lineTo(b.x + 8, b.y);
          if (b.q > 0) { g.moveTo(b.x, b.y - 8); g.lineTo(b.x, b.y + 8); }
          g.stroke();
        }
        hint(g, 'drag the big charges, click anywhere to drop more');
      };
    },
  });
})();
