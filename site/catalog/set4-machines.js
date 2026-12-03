/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Generative drawing machines you tinker with: gears, turntables, a rose engine lathe and a trammel (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  const INKS = [C.coral, C.cyan, C.amber, C.violet, C.green, C.cream];
  /** Pointer position in stage pixels. */
  const pos = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  /** Offscreen ink layer, made once per setup. */
  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const hint = (g, s, x, y) => { g.fillStyle = 'rgba(244,239,230,0.55)'; g.font = '15px ui-monospace, monospace'; g.fillText(s, x, y); };
  const label = (g, s) => { g.fillStyle = 'rgba(244,239,230,0.8)'; g.font = '15px ui-monospace, monospace'; g.fillText(s, 14, 24); };

  // ---------- 1. Gear spirograph ----------
  EX.add({
    cat: 'play', id: 'mach-spirograph', title: 'Gear spirograph you can grab', aka: 'hypotrochoid, toothed ring and wheel, drawing toy, roulette curve', tool: 'Canvas 2D + rolling gear geometry', runs: 'CPU',
    notice: 'A toothed wheel rolls inside a 96-tooth ring and a pen in one of its holes draws the curve. The wheel turns by the true gear ratio, so the pattern closes after a number of laps set by the shared factors of the two tooth counts. Drag around the ring to roll the wheel by hand, and drag in or out to swap to a bigger or smaller wheel in a new ink.',
    use: 'generative art, logo flourishes, loading patterns, math explainers',
    params: [
      { key: 'teeth', label: 'Wheel teeth', min: 18, max: 84, step: 1, value: 52 },
      { key: 'pen', label: 'Pen hole', min: 0.15, max: 1.1, step: 0.01, value: 0.78 },
      { key: 'speed', label: 'Roll speed', min: 0, max: 14, step: 0.1, value: 5, unit: ' rad/s' },
    ],
    prompt: 'A gear spirograph drawing machine seen from above: a toothed wheel with {teeth} teeth rolling inside a 96-tooth ring, the pen hole at {pen} of the wheel radius, rolling at {speed}, layered hypotrochoid curves in coral, cyan and amber ink on a dark background, the gear teeth drawn as clean line art.',
    controls: [{ label: 'Clear paper', fn: L => L.state && L.state.clear() }, { label: 'Next ink', fn: L => L.state && L.state.ink() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const ink = layer(W, H), k = ink.getContext('2d');
      const CX = W / 2, CY = H / 2, RING = 96, M = 1.55, R = RING * M;
      let a = 0, teeth = L.p.teeth, lastSlider = L.p.teeth, col = 0, last = null, drag = false, target = 0, total = 0;
      const pen = (ang, tw) => {
        const r = tw * M, cx = CX + (R - r) * Math.cos(ang), cy = CY + (R - r) * Math.sin(ang), spin = -(R - r) / r * ang, d = L.p.pen * r;
        return [cx + d * Math.cos(spin), cy + d * Math.sin(spin), cx, cy, r, spin];
      };
      const restart = () => { last = null; col = (col + 1) % INKS.length; total = 0; };
      /** Rolls the wheel from a to goal and inks the pen path. */
      const roll = goal => {
        const n = Math.min(600, Math.ceil(Math.abs(goal - a) / 0.01));
        k.strokeStyle = INKS[col]; k.lineWidth = 1.2; k.lineCap = 'round'; k.lineJoin = 'round'; k.globalAlpha = 0.8;
        k.beginPath();
        if (last) k.moveTo(last[0], last[1]);
        for (let i = 1; i <= n; i++) {
          const q = pen(a + (goal - a) * i / n, teeth);
          if (last) k.lineTo(q[0], q[1]); else { k.moveTo(q[0], q[1]); last = [0, 0]; }
          last[0] = q[0]; last[1] = q[1];
        }
        k.stroke(); k.globalAlpha = 1;
        total += Math.abs(goal - a); a = goal;
      };
      L.state = { clear: () => { k.clearRect(0, 0, W, H); last = null; total = 0; }, ink: restart };
      for (let i = 0; i < 60; i++) roll(a + Math.PI / 5);
      const ptr = e => { const [x, y] = pos(stage, e); const ang = Math.atan2(y - CY, x - CX), dist = Math.hypot(x - CX, y - CY); return { ang, dist }; };
      const setFrom = e => {
        const { ang, dist } = ptr(e);
        // unwrap the pointer angle so the wheel keeps rolling the short way round
        let da = ang - (target % (2 * Math.PI)); da = Math.atan2(Math.sin(da), Math.cos(da)); target += da;
        const tw = Math.round(Math.min(84, Math.max(18, (R - dist) / M + 8)));
        if (Math.abs(tw - teeth) >= 2) { teeth = tw; last = null; total = 0; }
      };
      stage.addEventListener('pointerdown', e => { drag = true; target = a; restart(); stage.setPointerCapture(e.pointerId); setFrom(e); });
      stage.addEventListener('pointermove', e => { if (drag) setFrom(e); });
      const up = () => { drag = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (L.p.teeth !== lastSlider) { lastSlider = L.p.teeth; teeth = lastSlider; restart(); }
        const goal = drag ? a + (target - a) * Math.min(1, d * 12) : a + L.p.speed * d;
        roll(goal);
        // after many laps the curve has closed: fade the paper and switch wheel and ink so it keeps evolving
        if (!drag && total > 2 * Math.PI * 30) {
          k.globalCompositeOperation = 'destination-out'; k.fillStyle = 'rgba(0,0,0,0.55)'; k.fillRect(0, 0, W, H); k.globalCompositeOperation = 'source-over';
          restart(); teeth = 18 + ((teeth - 18 + 23) % 67);
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.drawImage(ink, 0, 0);
        // ring gear
        g.strokeStyle = 'rgba(244,239,230,0.35)'; g.lineWidth = 1.2;
        g.beginPath();
        for (let i = 0; i <= RING * 2; i++) { const th = i / (RING * 2) * 2 * Math.PI, rr = R + (i % 2 ? 0 : 4); i ? g.lineTo(CX + rr * Math.cos(th), CY + rr * Math.sin(th)) : g.moveTo(CX + rr * Math.cos(th), CY + rr * Math.sin(th)); }
        g.stroke();
        // rolling wheel with teeth, holes and the pen
        const [px, py, wx, wy, r, spin] = pen(a, teeth);
        g.fillStyle = 'rgba(43,196,230,0.10)'; g.strokeStyle = drag ? C.amber : C.cyan; g.lineWidth = 1.5;
        g.beginPath();
        for (let i = 0; i <= teeth * 2; i++) { const th = spin + i / (teeth * 2) * 2 * Math.PI, rr = r - (i % 2 ? 0 : 4); i ? g.lineTo(wx + rr * Math.cos(th), wy + rr * Math.sin(th)) : g.moveTo(wx + rr * Math.cos(th), wy + rr * Math.sin(th)); }
        g.fill(); g.stroke();
        g.fillStyle = 'rgba(244,239,230,0.25)';
        for (let h = 0.2; h < 1; h += 0.16) { g.beginPath(); g.arc(wx + h * r * Math.cos(spin), wy + h * r * Math.sin(spin), 2, 0, 7); g.fill(); }
        g.strokeStyle = 'rgba(244,239,230,0.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(wx, wy); g.lineTo(px, py); g.stroke();
        g.fillStyle = INKS[col]; g.beginPath(); g.arc(px, py, 4.5, 0, 7); g.fill();
        g.strokeStyle = C.cream; g.lineWidth = 1.5; g.stroke();
        label(g, 'ring 96  wheel ' + teeth);
        hint(g, 'drag round the ring to roll it', 14, H - 30);
        hint(g, 'drag in or out for a new wheel', 14, H - 12);
      };
    },
  });

  // ---------- 2. Pintograph ----------
  EX.add({
    cat: 'play', id: 'mach-pintograph', title: 'Pintograph on a turning table', aka: 'twin turntable drawing machine, linkage drawing arm, lateral harmonograph, drawing robot', tool: 'Canvas 2D + circle-intersection linkage', runs: 'CPU',
    notice: 'Two turntables spin at different speeds and push two long arms that meet at a pen, while the paper itself turns slowly underneath. The pen position is solved every frame as the crossing point of two circles, so every lace pattern comes from the real linkage. Drag a turntable to move it, or drag the paper to spin it by hand and smear the pattern.',
    use: 'kinetic art loops, generative backgrounds, maker and plotter explainers',
    params: [
      { key: 'ratio', label: 'Right table speed', min: 0.5, max: 2.5, step: 0.01, value: 1.03, unit: 'x' },
      { key: 'paper', label: 'Paper speed', min: -0.2, max: 0.2, step: 0.005, value: 0.025, unit: ' rev/s' },
      { key: 'arm', label: 'Arm length', min: 175, max: 240, step: 1, value: 200 },
    ],
    prompt: 'A pintograph drawing machine seen from above: two spinning turntables, the right one at {ratio} the speed of the left, pushing two {arm} pixel arms that meet at a pen over paper turning at {paper}, lace-like rotating curves in cyan and coral ink on a dark background, technical line-art style.',
    controls: [{ label: 'Clear paper', fn: L => L.state && L.state.clear() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const PR = 118, PX = W / 2, PY = 140, S = PR * 2 + 4;
      const ink = layer(S, S), k = ink.getContext('2d');
      const tables = [{ x: 190, y: 296, r: 50, th: 0 }, { x: 450, y: 296, r: 44, th: 1.3 }];
      let phi = 0, last = null, hue = 0, drag = null, prevAng = 0, spinHand = 0;
      L.state = { clear: () => { k.clearRect(0, 0, S, S); last = null; } };
      const penAt = () => {
        const p1 = [tables[0].x + tables[0].r * Math.cos(tables[0].th), tables[0].y + tables[0].r * Math.sin(tables[0].th)];
        const p2 = [tables[1].x + tables[1].r * Math.cos(tables[1].th), tables[1].y + tables[1].r * Math.sin(tables[1].th)];
        const la = L.p.arm, dx = p2[0] - p1[0], dy = p2[1] - p1[1], D = Math.hypot(dx, dy) || 1e-6;
        const hh = Math.sqrt(Math.max(0, la * la - D * D / 4)), mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2;
        // the crossing point above the tables
        return [p1, p2, [mx + hh * dy / D, my - hh * dx / D]];
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = pos(stage, e);
        stage.setPointerCapture(e.pointerId);
        const hit = tables.findIndex(tb => Math.hypot(x - tb.x, y - tb.y) < tb.r + 18);
        if (hit >= 0) drag = { table: hit, ox: x - tables[hit].x, oy: y - tables[hit].y };
        else { drag = { table: -1, ox: 0, oy: 0 }; prevAng = Math.atan2(y - PY, x - PX); }
      });
      stage.addEventListener('pointermove', e => {
        if (!drag) return;
        const [x, y] = pos(stage, e);
        if (drag.table >= 0) {
          const tb = tables[drag.table], lo = drag.table ? 380 : 90, hi = drag.table ? 560 : 270;
          tb.x = Math.min(hi, Math.max(lo, x - drag.ox)); tb.y = Math.min(310, Math.max(250, y - drag.oy));
        } else {
          const ang = Math.atan2(y - PY, x - PX); let da = ang - prevAng; da = Math.atan2(Math.sin(da), Math.cos(da)); prevAng = ang; spinHand += da;
        }
      });
      const up = () => { drag = null; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      let pen = null, p1 = null, p2 = null;
      /** Advances the machine by d seconds in small sub-steps and inks the pen path on the paper. */
      const step = d => {
        const base = 3, sub = 14;
        k.lineWidth = 1; k.lineCap = 'round';
        k.strokeStyle = `hsla(${190 + 50 * Math.sin(hue)}, 85%, 62%, 0.5)`;
        k.beginPath();
        if (last) k.moveTo(last[0], last[1]);
        for (let i = 0; i < sub; i++) {
          tables[0].th += base * d / sub; tables[1].th += base * L.p.ratio * d / sub;
          phi += (L.p.paper * 2 * Math.PI * d + spinHand) / sub;
          [p1, p2, pen] = penAt();
          // pen position in paper coordinates
          const rx = pen[0] - PX, ry = pen[1] - PY, c = Math.cos(-phi), s = Math.sin(-phi);
          const qx = S / 2 + rx * c - ry * s, qy = S / 2 + rx * s + ry * c;
          if (last) k.lineTo(qx, qy); else { k.moveTo(qx, qy); last = [0, 0]; }
          last[0] = qx; last[1] = qy;
        }
        k.stroke();
        spinHand = 0; hue += d * 0.25;
      };
      for (let i = 0; i < 600; i++) step(1 / 60);
      return (t, dt) => {
        step(Math.min(dt, 0.05));
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // paper disc
        g.save(); g.translate(PX, PY); g.rotate(phi);
        g.fillStyle = C.navy; g.beginPath(); g.arc(0, 0, PR, 0, 7); g.fill();
        g.save(); g.beginPath(); g.arc(0, 0, PR, 0, 7); g.clip(); g.drawImage(ink, -S / 2, -S / 2); g.restore();
        g.strokeStyle = 'rgba(244,239,230,0.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(PR - 10, 0); g.lineTo(PR, 0); g.stroke();
        g.restore();
        // turntables
        tables.forEach((tb, n) => {
          g.fillStyle = 'rgba(29,27,58,0.9)'; g.strokeStyle = drag && drag.table === n ? C.amber : 'rgba(244,239,230,0.45)'; g.lineWidth = 1.5;
          g.beginPath(); g.arc(tb.x, tb.y, tb.r + 6, 0, 7); g.fill(); g.stroke();
          g.strokeStyle = 'rgba(244,239,230,0.2)';
          for (let s = 0; s < 6; s++) { const a = tb.th + s * Math.PI / 3; g.beginPath(); g.moveTo(tb.x, tb.y); g.lineTo(tb.x + (tb.r + 6) * Math.cos(a), tb.y + (tb.r + 6) * Math.sin(a)); g.stroke(); }
        });
        // arms and pen
        g.strokeStyle = C.amber; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(pen[0], pen[1]); g.moveTo(p2[0], p2[1]); g.lineTo(pen[0], pen[1]); g.stroke();
        for (const p of [p1, p2]) { g.fillStyle = C.bg; g.strokeStyle = C.cream; g.lineWidth = 1.5; g.beginPath(); g.arc(p[0], p[1], 4, 0, 7); g.fill(); g.stroke(); }
        g.fillStyle = C.coral; g.beginPath(); g.arc(pen[0], pen[1], 5, 0, 7); g.fill();
        label(g, 'ratio ' + L.p.ratio.toFixed(2));
        hint(g, 'drag a turntable', 14, 48);
        hint(g, 'drag the paper', 14, 68);
        hint(g, 'to spin it', 14, 86);
      };
    },
  });

  // ---------- 3. Rose engine guilloche ----------
  EX.add({
    cat: 'play', id: 'mach-rose-engine', title: 'Rose engine guilloche lathe', aka: 'guilloche, engine turning, rosette cam, banknote pattern, watch dial engraving', tool: 'Canvas 2D + cam-driven lathe', runs: 'CPU',
    notice: 'A lathe turns a plate while a wavy rosette cam rocks the cutter in and out, so every turn cuts one wavy ring. After each turn the cutter steps inward and the waves shift by part of a lobe, which weaves the moire found on banknotes and watch dials. Drag on the plate to steer the cutter by hand.',
    use: 'security patterns, premium backgrounds, watch and jewelry motion, engraving looks',
    params: [
      { key: 'lobes', label: 'Cam lobes', min: 3, max: 24, step: 1, value: 12 },
      { key: 'depth', label: 'Cam depth', min: 0, max: 24, step: 0.5, value: 9, unit: ' px' },
      { key: 'shift', label: 'Shift per turn', min: 0, max: 1, step: 0.05, value: 0.35 },
      { key: 'speed', label: 'Plate speed', min: 0.1, max: 2, step: 0.05, value: 0.7, unit: ' rev/s' },
    ],
    prompt: 'A rose engine lathe cutting a guilloche pattern: a {lobes}-lobe rosette cam rocking the cutter {depth} in and out, each turn shifted by {shift} of a lobe, the plate turning at {speed}, fine amber engraved lines weaving into moire on a dark navy plate, macro technical style.',
    controls: [{ label: 'Clear plate', fn: L => L.state && L.state.clear() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const PX = 230, PY = 180, PR = 158, S = 340, CX = 560, CY = 180, CR = 40;
      const ink = layer(S, S), k = ink.getContext('2d');
      const tones = [C.amber, C.cyan, C.coral, C.cream];
      let th = 0, turn = 0, rb = 146, phase = 0, tone = 0, last = null, drag = false, handR = 0;
      const fresh = () => { rb = 146; phase = 0; last = null; turn = 0; };
      L.state = { clear: () => { k.clearRect(0, 0, S, S); fresh(); } };
      const cutR = a => Math.max(4, rb + L.p.depth * Math.sin(L.p.lobes * a + phase));
      /** Turns the plate by da in small steps and engraves the cut on the plate. */
      const cut = da => {
        const n = Math.max(1, Math.ceil(da / 0.008));
        k.strokeStyle = tones[tone]; k.globalAlpha = 0.7; k.lineWidth = 0.9; k.lineJoin = 'round';
        k.beginPath();
        if (last) k.moveTo(last[0], last[1]);
        for (let i = 0; i < n; i++) {
          th += da / n; turn += da / n;
          if (drag) rb += (handR - rb) * 0.02;
          else { rb -= 4.5 * da / n / (2 * Math.PI); phase += L.p.shift * da / n / L.p.lobes; }
          const r = cutR(th), x = S / 2 + r * Math.cos(-th), y = S / 2 + r * Math.sin(-th);
          if (last) k.lineTo(x, y); else { k.moveTo(x, y); last = [0, 0]; }
          last[0] = x; last[1] = y;
          if (!drag && turn >= 2 * Math.PI) {
            turn -= 2 * Math.PI;
            if (rb < 26) {
              k.stroke(); k.beginPath();
              k.globalAlpha = 1; k.globalCompositeOperation = 'destination-out'; k.fillStyle = 'rgba(0,0,0,0.6)'; k.fillRect(0, 0, S, S); k.globalCompositeOperation = 'source-over'; k.globalAlpha = 0.7;
              fresh(); tone = (tone + 1) % tones.length; k.strokeStyle = tones[tone];
            }
          }
        }
        k.stroke(); k.globalAlpha = 1;
      };
      const steer = e => { const [x, y] = pos(stage, e); handR = Math.min(PR - 6, Math.max(10, Math.hypot(x - PX, y - PY))); };
      stage.addEventListener('pointerdown', e => { drag = true; last = null; stage.setPointerCapture(e.pointerId); steer(e); });
      stage.addEventListener('pointermove', e => { if (drag) steer(e); });
      const up = () => { if (drag) { drag = false; last = null; turn = 0; } };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      for (let i = 0; i < 10 * 60; i++) cut(0.7 * 2 * Math.PI / 60);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        cut(L.p.speed * 2 * Math.PI * d);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // plate with its engraving
        g.save(); g.translate(PX, PY); g.rotate(th);
        g.fillStyle = C.navy; g.beginPath(); g.arc(0, 0, PR, 0, 7); g.fill();
        g.drawImage(ink, -S / 2, -S / 2);
        g.strokeStyle = 'rgba(244,239,230,0.3)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, PR, 0, 7); g.stroke();
        g.lineWidth = 1; g.beginPath(); g.moveTo(PR - 12, 0); g.lineTo(PR, 0); g.stroke();
        g.restore();
        // rosette cam turning with the plate, and its follower
        const off = L.p.depth * Math.sin(L.p.lobes * th + phase);
        g.save(); g.translate(CX, CY); g.rotate(Math.PI - th);
        g.fillStyle = 'rgba(29,27,58,0.95)'; g.strokeStyle = C.cyan; g.lineWidth = 1.5;
        g.beginPath();
        for (let i = 0; i <= 180; i++) { const a = i / 180 * 2 * Math.PI, rr = CR + 0.8 * L.p.depth * Math.sin(L.p.lobes * a + phase); i ? g.lineTo(rr * Math.cos(a), rr * Math.sin(a)) : g.moveTo(rr, 0); }
        g.fill(); g.stroke();
        g.restore();
        const r = cutR(th), tipX = PX + r, fx = CX - CR - 0.8 * off - 6;
        g.strokeStyle = C.cream; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(tipX + 8, CY); g.lineTo(fx, CY); g.stroke();
        g.fillStyle = C.cream; g.beginPath(); g.arc(fx, CY, 6, 0, 7); g.fill();
        g.fillStyle = drag ? C.amber : C.coral; g.beginPath(); g.moveTo(tipX, CY); g.lineTo(tipX + 12, CY - 7); g.lineTo(tipX + 12, CY + 7); g.closePath(); g.fill();
        label(g, L.p.lobes + ' lobes');
        hint(g, 'drag on the plate', 430, H - 30);
        hint(g, 'to steer the cutter', 430, H - 12);
      };
    },
  });

  // ---------- 4. Trammel of Archimedes ----------
  EX.add({
    cat: 'play', id: 'mach-trammel', title: 'Trammel of Archimedes with many pens', aka: 'ellipsograph, ellipse trammel, sliding rod mechanism, nested ellipses', tool: 'Canvas 2D + sliding linkage', runs: 'CPU',
    notice: 'A rod rides in two crossed grooves, one slider in each, and every pen fixed along the rod draws its own ellipse: a pen halfway draws a circle, pens past the ends draw long flat ellipses. The grooves turn slowly over the paper, so the ellipses fan out into a rosette and old ink fades. Drag around the center to crank the rod by hand, and drag in or out to stretch it.',
    use: 'mechanism explainers, ellipse construction, kinetic loops, maker content',
    params: [
      { key: 'rod', label: 'Slider gap', min: 30, max: 90, step: 1, value: 64, unit: ' px' },
      { key: 'pens', label: 'Pens', min: 1, max: 5, step: 1, value: 4 },
      { key: 'speed', label: 'Crank speed', min: 0.1, max: 2, step: 0.05, value: 0.6, unit: ' rev/s' },
      { key: 'turn', label: 'Base spin', min: -0.1, max: 0.1, step: 0.005, value: 0.03, unit: ' rev/s' },
    ],
    prompt: 'A trammel of Archimedes drawing machine: a rod sliding in two crossed grooves with the sliders {rod} apart, {pens} pens along the rod each drawing its own ellipse, cranked at {speed} while the base turns at {turn}, nested ellipses fanning into a rosette in coral, cyan and amber ink on a dark background, clean technical line art.',
    controls: [{ label: 'Clear paper', fn: L => L.state && L.state.clear() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const OX = 250, OY = 180, S = 360;
      const ink = layer(S, S), k = ink.getContext('2d');
      const LAM = [-0.5, 1.5, 0.25, 0.75, 0.5], COLS = [C.coral, C.cyan, C.amber, C.violet, C.green];
      /** @type {number[][]} */
      const lastP = LAM.map(() => [0, 0]);
      let fadeT = 0, al = 0, be = 0, rod = L.p.rod, lastSlider = L.p.rod, fresh = true, drag = false, prevAng = 0, hand = 0, handRod = rod;
      L.state = { clear: () => { k.clearRect(0, 0, S, S); fresh = true; } };
      /** Point on the rod at parameter lam, in base coordinates. */
      const at = (lam, a, len) => [(1 - lam) * len * Math.cos(a), lam * len * Math.sin(a)];
      const step = d => {
        const n = Math.min(400, Math.ceil((L.p.speed * 2 * Math.PI * d + Math.abs(hand)) / 0.02));
        const da = (L.p.speed * 2 * Math.PI * d * (drag ? 0 : 1) + hand) / n;
        hand = 0;
        fadeT += d;
        if (fadeT > 1.5) { fadeT = 0; k.globalCompositeOperation = 'destination-out'; k.fillStyle = 'rgba(0,0,0,0.14)'; k.fillRect(0, 0, S, S); k.globalCompositeOperation = 'source-over'; }
        k.lineWidth = 1.3; k.lineCap = 'round'; k.lineJoin = 'round';
        const pens = Math.round(L.p.pens);
        for (let p = 0; p < pens; p++) {
          let a = al, b = be, len = rod;
          k.strokeStyle = COLS[p]; k.beginPath(); k.moveTo(lastP[p][0], lastP[p][1]);
          for (let i = 1; i <= n; i++) {
            a += da; b += L.p.turn * 2 * Math.PI * d / n; if (drag) len += (handRod - len) * 0.05;
            // the grooves turn by b over paper that stays still
            const q = at(LAM[p], a, len), c = Math.cos(b), s = Math.sin(b);
            const x = S / 2 + q[0] * c - q[1] * s, y = S / 2 + q[0] * s + q[1] * c;
            if (fresh) k.moveTo(x, y); else k.lineTo(x, y);
            lastP[p][0] = x; lastP[p][1] = y;
          }
          k.stroke();
          if (p === pens - 1) { al = a; be = b; rod = len; }
        }
        fresh = false;
      };
      const angle = e => { const [x, y] = pos(stage, e); return [Math.atan2(y - OY, x - OX), Math.hypot(x - OX, y - OY)]; };
      stage.addEventListener('pointerdown', e => { drag = true; stage.setPointerCapture(e.pointerId); const [a, r] = angle(e); prevAng = a; handRod = Math.min(90, Math.max(30, r * 0.55)); });
      stage.addEventListener('pointermove', e => {
        if (!drag) return;
        const [a, r] = angle(e); let da = a - prevAng; da = Math.atan2(Math.sin(da), Math.cos(da)); prevAng = a;
        hand += da * 2; handRod = Math.min(90, Math.max(30, r * 0.55));
      });
      const up = () => { drag = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      fresh = true;
      for (let i = 0; i < 240; i++) step(1 / 60);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (L.p.rod !== lastSlider) { lastSlider = L.p.rod; rod = lastSlider; }
        step(d);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.save(); g.translate(OX, OY);
        g.fillStyle = 'rgba(29,27,58,0.7)'; g.beginPath(); g.arc(0, 0, 172, 0, 7); g.fill();
        g.drawImage(ink, -S / 2, -S / 2);
        g.rotate(be);
        // crossed grooves
        g.strokeStyle = 'rgba(244,239,230,0.22)'; g.lineWidth = 8; g.lineCap = 'butt';
        g.beginPath(); g.moveTo(-160, 0); g.lineTo(160, 0); g.moveTo(0, -160); g.lineTo(0, 160); g.stroke();
        // rod, sliders and pens
        const pens = Math.round(L.p.pens);
        let lo = 0, hi = 1;
        for (let p = 0; p < pens; p++) { lo = Math.min(lo, LAM[p]); hi = Math.max(hi, LAM[p]); }
        const e0 = at(lo - 0.08, al, rod), e1 = at(hi + 0.08, al, rod), A = at(0, al, rod), B = at(1, al, rod);
        g.strokeStyle = C.cream; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(e0[0], e0[1]); g.lineTo(e1[0], e1[1]); g.stroke();
        g.fillStyle = C.cream;
        g.fillRect(A[0] - 7, A[1] - 5, 14, 10); g.fillRect(B[0] - 5, B[1] - 7, 10, 14);
        for (let p = 0; p < pens; p++) { const q = at(LAM[p], al, rod); g.fillStyle = COLS[p]; g.beginPath(); g.arc(q[0], q[1], 5, 0, 7); g.fill(); g.strokeStyle = C.bg; g.lineWidth = 1.5; g.stroke(); }
        g.restore();
        label(g, 'gap ' + Math.round(rod) + ' px');
        hint(g, 'drag around the center', 440, H - 48);
        hint(g, 'to crank it, in or out', 440, H - 30);
        hint(g, 'to stretch the rod', 440, H - 12);
      };
    },
  });
})();
