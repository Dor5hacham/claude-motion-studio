/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Light toys for the Playground: a laser that bounces off mirrors, a flashlight in a dark forest and a candle seen through a lens (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Pointer position in stage design pixels. */
  const pos = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  /** Squared distance from point (px, py) to the segment (ax, ay)-(bx, by). */
  const segD2 = (px, py, ax, ay, bx, by) => {
    const ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey || 1;
    let s = ((px - ax) * ex + (py - ay) * ey) / l; s = s < 0 ? 0 : s > 1 ? 1 : s;
    const qx = ax + s * ex - px, qy = ay + s * ey - py; return qx * qx + qy * qy;
  };
  const hint = (g, txt) => { g.font = '15px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = C.cream; g.globalAlpha = 0.55; g.fillText(txt, 12, H - 12); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'light-laser-mirrors', title: 'Laser and mirror puzzle', aka: 'laser bounce, ray reflection, mirror maze, light puzzle, angle of incidence',
    tool: 'Canvas 2D + ray-segment reflection', runs: 'CPU',
    notice: 'A laser fires across a dusty room and bounces off each mirror at the same angle it came in. Every frame the beam is traced as a ray: find the nearest mirror it hits, reflect the direction about that mirror, and go again. Drag a mirror to turn it, drag empty space to aim the laser, and try to light all three crystals.',
    use: 'puzzle games, optics explainers, sci-fi interfaces',
    params: [
      { key: 'bounces', label: 'Max bounces', min: 1, max: 30, step: 1, value: 12 },
      { key: 'spin', label: 'Idle spin', min: 0, max: 1, step: 0.05, value: 0.5 },
      { key: 'glow', label: 'Beam glow', min: 0.2, max: 2, step: 0.1, value: 1 },
    ],
    prompt: 'A laser beam bouncing between rotatable mirrors with up to {bounces} reflections, each bounce traced as a ray and reflected about the mirror, glowing coral beam with a white core (glow {glow}), dust motes lighting up where the beam passes, sparks at each hit, three crystal targets that light up when the beam touches them, mirrors that drift slowly when idle (spin {spin}), dark background.',
    controls: [{ label: 'Scramble mirrors', fn: L => L.scramble && L.scramble() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const R = EX.rng(5);
      const spots = [[170, 70], [300, 290], [430, 80], [545, 225], [250, 175], [405, 200]];
      const mirrors = spots.map(([x, y]) => ({ x, y, a: 0, len: 68, w: 0 }));
      const scramble = () => { for (const m of mirrors) { m.a = R() * Math.PI; m.w = (R() < 0.5 ? -1 : 1) * (0.25 + R() * 0.35); } };
      scramble();
      L.scramble = scramble;
      // each crystal sits on a path between two mirrors, so all three can be lit at once
      const targets = [{ x: 300, y: 75, lit: 0, hit: false }, { x: 488, y: 152, lit: 0, hit: false }, { x: 398, y: 264, lit: 0, hit: false }];
      const src = { x: 34, y: 120 };
      let aim = 0.3, idle = 9, drag = null, hover = null, cheer = 0;
      const MAXB = 30, px = new Float32Array(MAXB + 2), py = new Float32Array(MAXB + 2);
      let np = 0;
      const NS = 240, sx = new Float32Array(NS), sy = new Float32Array(NS), svx = new Float32Array(NS), svy = new Float32Array(NS), sl = new Float32Array(NS);
      let si = 0;
      const spark = (x, y, nx, ny) => {
        const a = Math.atan2(ny, nx) + (R() - 0.5) * 2.4, v = 60 + R() * 170;
        sx[si] = x; sy[si] = y; svx[si] = Math.cos(a) * v; svy[si] = Math.sin(a) * v; sl[si] = 0.25 + R() * 0.4; si = (si + 1) % NS;
      };
      const ND = 280, qx = new Float32Array(ND), qy = new Float32Array(ND), qp = new Float32Array(ND);
      for (let i = 0; i < ND; i++) { qx[i] = R() * W; qy[i] = R() * H; qp[i] = R() * 6.28; }
      const near = (x, y) => {
        let b = null, bd = 18 * 18;
        for (const m of mirrors) {
          const hx = Math.cos(m.a) * m.len / 2, hy = Math.sin(m.a) * m.len / 2, dd = segD2(x, y, m.x - hx, m.y - hy, m.x + hx, m.y + hy);
          if (dd < bd) { bd = dd; b = m; }
        }
        return b;
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = pos(stage, e), m = near(x, y);
        drag = m ? { m, off: m.a - Math.atan2(y - m.y, x - m.x) } : { m: null, off: 0 };
        if (!m) aim = Math.atan2(y - src.y, x - src.x);
        idle = 0; stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = pos(stage, e);
        hover = near(x, y);
        if (!drag) return;
        idle = 0;
        if (drag.m) { if (Math.hypot(x - drag.m.x, y - drag.m.y) > 8) drag.m.a = Math.atan2(y - drag.m.y, x - drag.m.x) + drag.off; }
        else aim = Math.atan2(y - src.y, x - src.x);
      });
      const up = () => { drag = null; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        idle += d;
        if (idle > 5 && cheer < 0.01) for (const m of mirrors) m.a += m.w * L.p.spin * d; // drift when idle, hold a solved puzzle
        // trace the beam
        const B = L.p.bounces | 0;
        let x = src.x + Math.cos(aim) * 18, y = src.y + Math.sin(aim) * 18, dx = Math.cos(aim), dy = Math.sin(aim), last = null;
        px[0] = x; py[0] = y; np = 1;
        for (let b = 0; b <= B; b++) {
          let best = 1e9, bm = null;
          for (const m of mirrors) {
            if (m === last) continue;
            const hx = Math.cos(m.a) * m.len / 2, hy = Math.sin(m.a) * m.len / 2;
            const ex = 2 * hx, ey = 2 * hy, ax = m.x - hx - x, ay = m.y - hy - y, den = dx * ey - dy * ex;
            if (Math.abs(den) < 1e-9) continue;
            const tt = (ax * ey - ay * ex) / den, s = (ax * dy - ay * dx) / den;
            if (tt > 0.001 && s >= 0 && s <= 1 && tt < best) { best = tt; bm = m; }
          }
          const tw = Math.min(dx > 0 ? (W - x) / dx : dx < 0 ? -x / dx : 1e9, dy > 0 ? (H - y) / dy : dy < 0 ? -y / dy : 1e9);
          if (bm && best < tw && b < B) {
            x += dx * best; y += dy * best; px[np] = x; py[np] = y; np++;
            const nx = -Math.sin(bm.a), ny = Math.cos(bm.a), dot = dx * nx + dy * ny;
            dx -= 2 * dot * nx; dy -= 2 * dot * ny; last = bm;
            if (R() < 0.45) spark(x, y, dx, dy);
          } else {
            const tt = Math.min(best, tw);
            x += dx * tt; y += dy * tt; px[np] = x; py[np] = y; np++;
            if (R() < 0.8) spark(x, y, -dx, -dy);
            break;
          }
        }
        let litN = 0;
        for (const tg of targets) {
          tg.hit = false;
          for (let i = 1; i < np; i++) if (segD2(tg.x, tg.y, px[i - 1], py[i - 1], px[i], py[i]) < 15 * 15) { tg.hit = true; break; }
          tg.lit += ((tg.hit ? 1 : 0) - tg.lit) * Math.min(1, d * 6);
          if (tg.lit > 0.5) litN++;
        }
        cheer = litN === 3 ? Math.min(1, cheer + d * 2) : Math.max(0, cheer - d * 2);

        // room
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.strokeStyle = C.violet; g.globalAlpha = 0.09; g.lineWidth = 1; g.beginPath();
        for (let i = 40; i < W; i += 40) { g.moveTo(i, 0); g.lineTo(i, H); }
        for (let j = 40; j < H; j += 40) { g.moveTo(0, j); g.lineTo(W, j); }
        g.stroke(); g.globalAlpha = 1;
        // dust motes glow where the beam passes
        g.fillStyle = C.cream;
        for (let i = 0; i < ND; i++) {
          qx[i] += Math.sin(t * 0.4 + qp[i]) * d * 7; qy[i] += d * (3 + (i % 5));
          if (qy[i] > H) { qy[i] = 0; qx[i] = R() * W; }
          let m2 = 1e9;
          for (let k = 1; k < np && m2 > 4; k++) { const dd = segD2(qx[i], qy[i], px[k - 1], py[k - 1], px[k], py[k]); if (dd < m2) m2 = dd; }
          const a = Math.max(0, 1 - Math.sqrt(m2) / (14 * L.p.glow + 4));
          g.globalAlpha = 0.07 + a * 0.9; const s = 1.2 + a * 1.6; g.fillRect(qx[i] - s / 2, qy[i] - s / 2, s, s);
        }
        g.globalAlpha = 1;
        // crystals
        for (const tg of targets) {
          const s = 12 + tg.lit * 4 + cheer * 3 * Math.sin(t * 8);
          if (tg.lit > 0.02) {
            g.globalCompositeOperation = 'lighter'; g.fillStyle = C.green; g.globalAlpha = 0.18 * tg.lit;
            g.beginPath(); g.arc(tg.x, tg.y, 30 + 6 * Math.sin(t * 6), 0, 7); g.fill();
            g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
          }
          g.beginPath(); g.moveTo(tg.x, tg.y - s * 1.3); g.lineTo(tg.x + s, tg.y); g.lineTo(tg.x, tg.y + s * 1.3); g.lineTo(tg.x - s, tg.y); g.closePath();
          g.fillStyle = tg.lit > 0.5 ? C.green : C.navy; g.fill();
          g.strokeStyle = tg.lit > 0.5 ? C.cream : C.violet; g.lineWidth = 2; g.stroke();
        }
        // mirrors
        g.lineCap = 'round';
        for (const m of mirrors) {
          const hx = Math.cos(m.a) * m.len / 2, hy = Math.sin(m.a) * m.len / 2;
          if (m === hover || (drag && drag.m === m)) {
            g.strokeStyle = C.cyan; g.globalAlpha = 0.45; g.lineWidth = 1.5; g.setLineDash([4, 6]);
            g.beginPath(); g.arc(m.x, m.y, m.len / 2 + 6, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
          }
          g.strokeStyle = C.navy; g.lineWidth = 9; g.beginPath(); g.moveTo(m.x - hx, m.y - hy); g.lineTo(m.x + hx, m.y + hy); g.stroke();
          g.strokeStyle = C.cream; g.lineWidth = 4; g.stroke();
          g.fillStyle = C.cyan; g.beginPath(); g.arc(m.x, m.y, 3.5, 0, 7); g.fill();
        }
        // emitter
        g.save(); g.translate(src.x, src.y); g.rotate(aim);
        g.fillStyle = C.navy; g.strokeStyle = C.violet; g.lineWidth = 2; g.fillRect(-18, -10, 32, 20); g.strokeRect(-18, -10, 32, 20);
        g.fillStyle = C.coral; g.fillRect(12, -5, 7, 10);
        g.restore();
        // beam
        g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(px[0], py[0]); for (let i = 1; i < np; i++) g.lineTo(px[i], py[i]);
        const gw = L.p.glow * (1 + 0.06 * Math.sin(t * 47));
        g.strokeStyle = C.coral; g.globalAlpha = 0.1; g.lineWidth = 20 * gw; g.stroke();
        g.globalAlpha = 0.32; g.lineWidth = 7 * gw; g.stroke();
        g.strokeStyle = C.cream; g.globalAlpha = 0.95; g.lineWidth = 2; g.stroke();
        g.setLineDash([3, 18]); g.lineDashOffset = -t * 170; g.strokeStyle = C.amber; g.globalAlpha = 0.8; g.lineWidth = 3.5; g.stroke(); g.setLineDash([]);
        g.fillStyle = C.coral;
        for (let i = 1; i < np; i++) { g.globalAlpha = 0.35; g.beginPath(); g.arc(px[i], py[i], 7 + 3 * Math.sin(t * 20 + i), 0, 7); g.fill(); }
        g.fillStyle = C.amber;
        for (let i = 0; i < NS; i++) {
          if (sl[i] <= 0) continue;
          sl[i] -= d; sx[i] += svx[i] * d; sy[i] += svy[i] * d; svy[i] += 300 * d;
          g.globalAlpha = Math.min(1, sl[i] * 3); g.fillRect(sx[i] - 1, sy[i] - 1, 2.2, 2.2);
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        // score
        g.font = '600 16px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'top';
        g.fillStyle = litN === 3 ? C.green : C.cream; g.globalAlpha = litN === 3 ? 1 : 0.75;
        g.fillText(litN === 3 ? 'all three crystals lit' : 'crystals lit ' + litN + ' / 3', W - 40, 12);
        g.globalAlpha = 1;
        hint(g, 'drag a mirror to turn it, drag empty space to aim');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'light-flashlight-forest', title: 'Flashlight in a dark forest', aka: 'torch beam reveal, light cone mask, hidden scene, night critters, spotlight search',
    tool: 'Canvas 2D + destination-in light mask', runs: 'CPU',
    notice: 'A forest at night is pitch dark except for pairs of eyes that blink back at you. The flashlight is a soft cone mask that cuts the painted scene out of the dark, and every critter it touches jumps and runs sideways out of the beam. Move the pointer to swing the flashlight and try to spot every critter.',
    use: 'hidden object games, horror and mystery intros, reveal transitions',
    params: [
      { key: 'beam', label: 'Beam width', min: 6, max: 40, step: 1, value: 18, unit: ' deg' },
      { key: 'count', label: 'Critters', min: 2, max: 12, step: 1, value: 7 },
      { key: 'battery', label: 'Weak battery', min: 0, max: 1, step: 0.05, value: 0.2 },
    ],
    prompt: 'A flashlight beam in a pitch-dark night forest, a soft {beam} light cone that reveals the painted scene only where it shines, {count} small critters whose glowing eyes blink in the dark and who jump and run out of the beam when lit, battery flicker {battery}, warm haze and dust in the beam, dark background.',
    controls: [{ label: 'New night', fn: L => L.reset && L.reset() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const R = EX.rng(21);
      const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
      const scene = mk(), lit = mk(), mask = mk();
      const sg = scene.getContext('2d'), lg = lit.getContext('2d'), mg = mask.getContext('2d');
      const GY = 262; // ground line
      // paint the hidden forest once
      {
        const sky = sg.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, C.navy); sky.addColorStop(1, C.violet);
        sg.fillStyle = sky; sg.fillRect(0, 0, W, H); sg.fillStyle = C.navy; sg.globalAlpha = 0.78; sg.fillRect(0, 0, W, H); sg.globalAlpha = 1;
        sg.fillStyle = C.cream; for (let i = 0; i < 90; i++) { sg.globalAlpha = 0.3 + R() * 0.6; sg.fillRect(R() * W, R() * 200, 1.5, 1.5); }
        sg.globalAlpha = 1;
        // far hills
        sg.fillStyle = C.violet; sg.globalAlpha = 0.35; sg.beginPath(); sg.moveTo(0, H);
        for (let x = 0; x <= W; x += 16) sg.lineTo(x, 190 - EX.noise(x * 0.008, 4) * 70); sg.lineTo(W, H); sg.fill(); sg.globalAlpha = 1;
        // trees
        const trees = [[40, 26], [150, 20], [285, 30], [410, 22], [515, 28], [615, 20]];
        for (const [tx, tw] of trees) {
          sg.fillStyle = C.navy; sg.fillRect(tx - tw / 2, 60, tw, GY - 50); sg.fillStyle = C.amber; sg.globalAlpha = 0.3; sg.fillRect(tx - tw / 2, 60, tw, GY - 50); sg.globalAlpha = 1;
          sg.fillStyle = C.amber; sg.globalAlpha = 0.18; sg.fillRect(tx - tw / 2, 60, tw / 3, GY - 50); sg.globalAlpha = 1;
          for (let k = 0; k < 7; k++) {
            sg.fillStyle = C.green; sg.globalAlpha = 0.85;
            sg.beginPath(); sg.arc(tx + (R() - 0.5) * 90, 40 + R() * 60, 30 + R() * 22, 0, 7); sg.fill();
            if (k % 2 === 0) { sg.fillStyle = C.bg; sg.globalAlpha = 0.4; sg.fill(); }
          }
          sg.globalAlpha = 1;
        }
        // ground
        sg.fillStyle = C.navy; sg.beginPath(); sg.moveTo(0, H);
        for (let x = 0; x <= W; x += 10) sg.lineTo(x, GY + (EX.noise(x * 0.02, 1) - 0.5) * 18); sg.lineTo(W, H); sg.fill();
        sg.fillStyle = C.green; sg.globalAlpha = 0.22; sg.fill(); sg.globalAlpha = 1;
        sg.strokeStyle = C.green; sg.lineWidth = 1.5;
        for (let i = 0; i < 260; i++) { const x = R() * W, y = GY + 4 + R() * (H - GY); sg.globalAlpha = 0.4 + R() * 0.4; sg.beginPath(); sg.moveTo(x, y); sg.lineTo(x + (R() - 0.5) * 6, y - 6 - R() * 8); sg.stroke(); }
        sg.globalAlpha = 1;
        // mushrooms, flowers, rocks
        for (let i = 0; i < 9; i++) {
          const x = 20 + R() * 600, y = GY + 20 + R() * 70, s = 5 + R() * 6;
          sg.fillStyle = C.cream; sg.fillRect(x - s * 0.25, y - s, s * 0.5, s);
          sg.fillStyle = C.coral; sg.beginPath(); sg.arc(x, y - s, s, Math.PI, 0); sg.fill();
          sg.fillStyle = C.cream; sg.beginPath(); sg.arc(x - s * 0.4, y - s * 1.4, s * 0.18, 0, 7); sg.arc(x + s * 0.35, y - s * 1.3, s * 0.15, 0, 7); sg.fill();
        }
        for (let i = 0; i < 14; i++) { const x = R() * W, y = GY + 10 + R() * 85; sg.fillStyle = i % 2 ? C.cyan : C.amber; sg.beginPath(); sg.arc(x, y, 2.6, 0, 7); sg.fill(); }
        for (let i = 0; i < 6; i++) { const x = R() * W, y = GY + 30 + R() * 60; sg.fillStyle = C.cream; sg.globalAlpha = 0.28; sg.beginPath(); sg.ellipse(x, y, 16 + R() * 12, 8 + R() * 5, 0, Math.PI, 0); sg.fill(); sg.globalAlpha = 1; }
        // a small tent with a sign
        sg.fillStyle = C.amber; sg.beginPath(); sg.moveTo(470, 300); sg.lineTo(505, 245); sg.lineTo(540, 300); sg.fill();
        sg.fillStyle = C.navy; sg.beginPath(); sg.moveTo(497, 300); sg.lineTo(505, 270); sg.lineTo(513, 300); sg.fill();
        sg.fillStyle = C.navy; sg.fillRect(196, 262, 4, 34); sg.fillRect(176, 252, 46, 18);
        sg.fillStyle = C.amber; sg.globalAlpha = 0.3; sg.fillRect(196, 262, 4, 34); sg.fillRect(176, 252, 46, 18); sg.globalAlpha = 1;
        sg.fillStyle = C.cream; sg.font = '600 10px system-ui, sans-serif'; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillText('BOO', 199, 261);
      }
      const O = { x: 320, y: 378 }, RANGE = 560;
      const fall = mg.createRadialGradient(O.x, O.y, 20, O.x, O.y, RANGE);
      fall.addColorStop(0, '#fff'); fall.addColorStop(0.65, 'rgba(255,255,255,0.85)'); fall.addColorStop(1, 'rgba(255,255,255,0)');
      const haze = g.createRadialGradient(O.x, O.y, 20, O.x, O.y, RANGE);
      haze.addColorStop(0, 'rgba(255,176,32,0.22)'); haze.addColorStop(1, 'rgba(255,176,32,0)');
      const COLS = [C.coral, C.violet, C.cyan, C.amber, C.green, C.cream];
      const crit = [];
      for (let i = 0; i < 12; i++) crit.push({ x: 0, y: 0, h: 0, vx: 0, vy: 0, scared: 0, found: false, ph: R() * 6.28, col: COLS[i % COLS.length], eye: i % 2 ? C.green : C.amber });
      const reset = () => { for (const c of crit) { c.x = 30 + R() * 580; c.y = GY + 18 + R() * 70; c.h = 0; c.vx = 0; c.vy = 0; c.scared = 0; c.found = false; } };
      reset();
      L.reset = reset;
      let aim = -Math.PI / 2, aimT = aim, idle = 9, allT = 0;
      const ND = 70, mx = new Float32Array(ND), my = new Float32Array(ND), mp = new Float32Array(ND);
      for (let i = 0; i < ND; i++) { mx[i] = R() * W; my[i] = R() * H; mp[i] = R() * 6.28; }
      const point = e => { const [x, y] = pos(stage, e); aimT = Math.max(-Math.PI + 0.12, Math.min(-0.12, Math.atan2(y - O.y, x - O.x))); idle = 0; };
      stage.addEventListener('pointermove', point);
      stage.addEventListener('pointerdown', point);
      const cone = (ctx, half) => { ctx.beginPath(); ctx.moveTo(O.x, O.y); ctx.arc(O.x, O.y, RANGE, aim - half, aim + half); ctx.closePath(); ctx.fill(); };
      const inBeam = (x, y, half) => { let a = Math.atan2(y - O.y, x - O.x) - aim; a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(a) < half && Math.hypot(x - O.x, y - O.y) < RANGE * 0.92; };
      const drawCritter = (ctx, c, t) => {
        const x = c.x, y = c.y + c.h, sc = c.scared > 0.4;
        ctx.fillStyle = c.col;
        ctx.beginPath(); ctx.moveTo(x - 12, y - 6); ctx.lineTo(x - 9, y - 22); ctx.lineTo(x - 3, y - 10); ctx.moveTo(x + 12, y - 6); ctx.lineTo(x + 9, y - 22); ctx.lineTo(x + 3, y - 10); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x, y - 2, 15, 12 + (sc ? 2 : 0), 0, 0, 7); ctx.fill();
        ctx.fillStyle = C.bg; ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.ellipse(x, y + 3, 9, 6, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
        const er = sc ? 5.5 : 4.5, lx = (O.x - x) / 400, ly = (O.y - y) / 400;
        const blink = !sc && Math.sin(t * 1.3 + c.ph * 3) > 0.96;
        for (const s of [-1, 1]) {
          const ex = x + s * 5.5, ey = y - 5;
          if (blink) { ctx.strokeStyle = C.bg; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex - 4, ey); ctx.lineTo(ex + 4, ey); ctx.stroke(); continue; }
          ctx.fillStyle = C.cream; ctx.beginPath(); ctx.arc(ex, ey, er, 0, 7); ctx.fill();
          ctx.fillStyle = C.bg; ctx.beginPath(); ctx.arc(ex + lx * 2, ey + ly * 2, sc ? 1.4 : 2.2, 0, 7); ctx.fill();
        }
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05), half = L.p.beam * Math.PI / 180, n = L.p.count | 0, bat = L.p.battery;
        idle += d;
        if (idle > 2.5) aimT = -Math.PI / 2 + Math.sin(t * 0.37) * 1.2 + Math.sin(t * 1.1) * 0.12;
        aim += (aimT - aim) * Math.min(1, d * 7);
        let f = 1 - bat * (0.35 + 0.15 * Math.sin(t * 33));
        if (EX.noise(t * 5, 2.5) > 0.7 - bat * 0.12) f *= 1 - bat * 0.85;
        f = Math.max(0.04, f);
        // critters react to the beam
        let found = 0;
        const sa = Math.sin(aim), ca = Math.cos(aim);
        for (let i = 0; i < n; i++) {
          const c = crit[i];
          if (f > 0.35 && inBeam(c.x, c.y - 4, half * 0.95)) {
            if (c.scared < 0.3 && c.h === 0) c.vy = -190;
            c.scared = 1; c.found = true;
            const side = ca * (c.y - O.y) - sa * (c.x - O.x);
            c.vx += ((side >= 0 ? 1 : -1) * 190 - c.vx) * Math.min(1, d * 8);
          } else {
            c.scared = Math.max(0, c.scared - d * 0.6);
            c.vx += (Math.sin(t * 0.6 + c.ph) * 28 * (1 - c.scared) + c.vx * c.scared * 0.5 - c.vx) * Math.min(1, d * 2);
          }
          if (c.scared > 0.5 && c.h === 0 && R() < d * 5) c.vy = -110;
          c.x += c.vx * d;
          if (c.x < 18) { c.x = 18; c.vx = Math.abs(c.vx); }
          if (c.x > W - 18) { c.x = W - 18; c.vx = -Math.abs(c.vx); }
          c.vy += 700 * d; c.h += c.vy * d;
          if (c.h > 0) { c.h = 0; c.vy = 0; }
          if (c.found) found++;
        }
        allT = found === n ? allT + d : 0;
        if (allT > 4) { reset(); allT = 0; }
        // light mask: three soft cones added together, fading with distance
        mg.globalCompositeOperation = 'source-over'; mg.clearRect(0, 0, W, H);
        mg.globalCompositeOperation = 'lighter'; mg.fillStyle = fall;
        for (const k of [1.25, 1, 0.78]) { mg.globalAlpha = 0.34 * f; cone(mg, half * k); }
        mg.globalAlpha = 1; mg.globalCompositeOperation = 'source-over';
        // lit layer: scene plus critters, cut by the mask
        lg.globalCompositeOperation = 'source-over'; lg.drawImage(scene, 0, 0);
        for (let i = 0; i < n; i++) drawCritter(lg, crit[i], t);
        lg.globalCompositeOperation = 'destination-in'; lg.drawImage(mask, 0, 0); lg.globalCompositeOperation = 'source-over';
        // the dark
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.05; g.drawImage(scene, 0, 0); g.globalAlpha = 1;
        // eyes in the dark
        for (let i = 0; i < n; i++) {
          const c = crit[i];
          if (Math.sin(t * 1.3 + c.ph * 3) > 0.93) continue;
          const y = c.y + c.h - 5;
          g.fillStyle = c.eye;
          for (const s of [-1, 1]) {
            g.globalAlpha = 0.22; g.beginPath(); g.arc(c.x + s * 5.5, y, 5, 0, 7); g.fill();
            g.globalAlpha = 0.95; g.beginPath(); g.arc(c.x + s * 5.5, y, 1.9, 0, 7); g.fill();
          }
        }
        g.globalAlpha = 1;
        g.drawImage(lit, 0, 0);
        // warm haze and dust in the beam
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = haze; g.globalAlpha = f; cone(g, half);
        g.fillStyle = C.cream;
        for (let i = 0; i < ND; i++) {
          mx[i] += Math.sin(t * 0.5 + mp[i]) * d * 8; my[i] -= d * 4;
          if (my[i] < 0) { my[i] = H; mx[i] = R() * W; }
          if (!inBeam(mx[i], my[i], half)) continue;
          g.globalAlpha = 0.5 * f; g.fillRect(mx[i], my[i], 1.6, 1.6);
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        // the flashlight
        g.save(); g.translate(O.x, O.y); g.rotate(aim);
        g.fillStyle = C.navy; g.strokeStyle = C.violet; g.lineWidth = 2;
        g.fillRect(-10, -9, 40, 18); g.strokeRect(-10, -9, 40, 18);
        g.fillStyle = C.amber; g.globalAlpha = 0.5 + 0.5 * f; g.fillRect(30, -11, 6, 22);
        g.restore(); g.globalAlpha = 1;
        // score
        g.font = '600 16px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'top';
        g.fillStyle = found === n ? C.green : C.cream; g.globalAlpha = 0.85;
        g.fillText(found === n ? 'all ' + n + ' critters spotted' : 'spotted ' + found + ' of ' + n, W - 14, 12);
        g.globalAlpha = 1;
        hint(g, 'move the pointer to swing the flashlight');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'light-lens-bench', title: 'Candle and lens bench', aka: 'thin lens, ray diagram, focal length, real and virtual image, camera obscura',
    tool: 'Canvas 2D + thin-lens ray tracing', runs: 'CPU',
    notice: 'Rays leave a candle flame, bend at a glass lens and meet again to paint a flipped copy of the candle on the right. Each ray turns by its height divided by the focal length, so the image grows, shrinks, flips and turns into a ghostly upright virtual image when the candle is inside the focal point. Drag the lens or the candle along the bench.',
    use: 'physics lessons, camera and optics explainers, science museum kiosks',
    params: [
      { key: 'focal', label: 'Focal length', min: 50, max: 220, step: 1, value: 110, unit: ' px' },
      { key: 'rays', label: 'Rays', min: 3, max: 25, step: 1, value: 11 },
      { key: 'size', label: 'Candle height', min: 30, max: 90, step: 1, value: 56 },
    ],
    prompt: 'A thin convex lens on an optical bench with a candle on the left, {rays} rays fanning from the flame, bending at the lens with focal length {focal} and meeting to form a flipped real image, dashed back-extensions showing an upright virtual image when the candle is inside the focal point, candle height {size}, glowing amber rays with moving photons, dark background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const AX = 190, AP = 104; // optical axis and lens half height
      let ox = 110, lx = 330, idle = 9, drag = 0;
      const drawCandle = (ctx, h, flick) => {
        ctx.fillStyle = C.cream; ctx.fillRect(-7, -h * 0.62, 14, h * 0.62);
        ctx.fillStyle = C.navy; ctx.fillRect(-1, -h * 0.7, 2, h * 0.08);
        ctx.fillStyle = C.coral; ctx.beginPath(); ctx.ellipse(0, -h * 0.82 - flick, 5.5, h * 0.17 + flick, 0, 0, 7); ctx.fill();
        ctx.fillStyle = C.amber; ctx.beginPath(); ctx.ellipse(0, -h * 0.8 - flick * 0.5, 3, h * 0.11, 0, 0, 7); ctx.fill();
      };
      stage.addEventListener('pointerdown', e => {
        const [x] = pos(stage, e);
        drag = Math.abs(x - lx) < Math.abs(x - ox) ? 1 : 2;
        idle = 0; stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        if (!drag) return;
        const [x] = pos(stage, e);
        idle = 0;
        if (drag === 1) lx = Math.max(ox + 40, Math.min(W - 60, x)); else ox = Math.max(20, Math.min(lx - 40, x));
      });
      const up = () => { drag = 0; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        const d = Math.min(dt, 0.05), f = L.p.focal, n = L.p.rays | 0, hO = L.p.size;
        idle += d;
        if (idle > 2.5) {
          const tx = Math.max(ox + 40, Math.min(W - 60, 300 + Math.sin(t * 0.33) * 130));
          lx += (tx - lx) * Math.min(1, d * 2);
        }
        const flick = Math.sin(t * 13) * 1.2 + Math.sin(t * 29) * 0.8;
        const fy = AX - hO - flick * 0.5; // flame tip, where the rays start
        const u = lx - ox, v = Math.abs(u - f) < 0.5 ? 1e6 : 1 / (1 / f - 1 / u), m = -v / u;

        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // bench and focal marks
        g.strokeStyle = C.violet; g.globalAlpha = 0.5; g.lineWidth = 1; g.setLineDash([6, 6]);
        g.beginPath(); g.moveTo(0, AX); g.lineTo(W, AX); g.stroke(); g.setLineDash([]);
        g.fillStyle = C.violet; g.globalAlpha = 0.9; g.font = '600 13px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
        for (const [k, lab] of /** @type {[number, string][]} */ ([[-2, '2F'], [-1, 'F'], [1, 'F'], [2, '2F']])) {
          const x = lx + k * f; if (x < 4 || x > W - 4) continue;
          g.fillRect(x - 1, AX - 6, 2, 12); g.fillText(lab, x, AX + 9);
        }
        g.globalAlpha = 1;
        // rays: one fan from the flame tip, bent at the lens
        g.globalCompositeOperation = 'lighter';
        g.beginPath();
        for (let i = 0; i < n; i++) {
          const yl = AX - AP * 0.92 + (2 * AP * 0.92) * (n === 1 ? 0.5 : i / (n - 1));
          const m1 = (yl - fy) / u, m2 = m1 - (yl - AX) / f;
          g.moveTo(ox, fy); g.lineTo(lx, yl); g.lineTo(W + 10, yl + m2 * (W + 10 - lx));
        }
        g.strokeStyle = C.amber; g.globalAlpha = 0.16; g.lineWidth = 5; g.stroke();
        g.globalAlpha = 0.55; g.lineWidth = 1.4; g.stroke();
        g.setLineDash([2, 20]); g.lineDashOffset = -t * 140; g.strokeStyle = C.cream; g.globalAlpha = 0.9; g.lineWidth = 2.6; g.stroke(); g.setLineDash([]);
        // virtual image: dashed back extensions
        if (v < 0 && v > -2000) {
          g.beginPath();
          for (let i = 0; i < n; i++) {
            const yl = AX - AP * 0.92 + (2 * AP * 0.92) * (n === 1 ? 0.5 : i / (n - 1));
            const m2 = (yl - fy) / u - (yl - AX) / f, xe = Math.max(0, lx + v);
            g.moveTo(lx, yl); g.lineTo(xe, yl + m2 * (xe - lx));
          }
          g.setLineDash([4, 6]); g.strokeStyle = C.cyan; g.globalAlpha = 0.3; g.lineWidth = 1; g.stroke(); g.setLineDash([]);
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        // candle glow and the candle itself
        g.globalCompositeOperation = 'lighter'; g.fillStyle = C.amber; g.globalAlpha = 0.12 + 0.03 * Math.sin(t * 17);
        g.beginPath(); g.arc(ox, fy + hO * 0.15, 26, 0, 7); g.fill();
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.save(); g.translate(ox, AX); drawCandle(g, hO, flick); g.restore();
        // the image
        const ix = lx + v, sm = Math.max(-6, Math.min(6, m));
        let label;
        if (Math.abs(v) > 3000) label = 'image at infinity: candle sits on the focal point';
        else {
          g.save(); g.translate(ix, AX); g.scale(Math.abs(sm), sm);
          g.globalAlpha = v > 0 ? 0.85 : 0.4; drawCandle(g, hO, flick);
          g.restore(); g.globalAlpha = 1;
          label = (v > 0 ? 'real image, upside down, ' : 'virtual image, upright, ') + Math.abs(m).toFixed(1) + 'x';
          if (ix < 0 || ix > W) label += ' (off screen)';
        }
        // the lens
        const bulge = Math.max(4, Math.min(18, 1500 / f));
        g.beginPath(); g.moveTo(lx, AX - AP);
        g.quadraticCurveTo(lx + bulge * 2, AX, lx, AX + AP); g.quadraticCurveTo(lx - bulge * 2, AX, lx, AX - AP);
        g.fillStyle = C.cyan; g.globalAlpha = drag === 1 ? 0.4 : 0.25; g.fill();
        g.globalAlpha = 1; g.strokeStyle = C.cyan; g.lineWidth = 2; g.stroke();
        g.fillStyle = C.cyan; g.fillRect(lx - 1, AX + AP + 4, 2, H - AX - AP - 34);
        // readout
        g.font = '600 16px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'top';
        g.fillStyle = v > 0 ? C.amber : C.cyan; g.globalAlpha = 0.9;
        g.fillText(label, W - 14, 12);
        g.globalAlpha = 1;
        hint(g, 'drag the lens or the candle along the bench');
      };
    },
  });
})();
