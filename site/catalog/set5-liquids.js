/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground pouring toys: a jug you tilt to fill a glass, and a honey dipper whose strand stretches and coils on a plate (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 12); g.globalAlpha = 1; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  EX.add({
    cat: 'play', id: 'w4pour-jug-glass', title: 'Tilt the jug, fill the glass', aka: 'pouring water, pitcher and tumbler, pour stream particles, filling glass, sloshing surface, overflow', tool: 'Canvas 2D + particles + 1D spring surface', runs: 'CPU',
    notice: 'A jug pours a stream of water into a glass, and the surface in the glass ripples where the stream lands. The stream is a chain of falling particles joined into one ribbon, and the surface is a row of springs that pass waves to their neighbors. Move the pointer sideways to carry the jug and down to tilt it; miss the glass and the water splashes on the table, and a full glass spills and then empties.',
    use: 'drink and food brand moments, loading and progress metaphors, playful physics toys',
    params: [
      { key: 'flow', label: 'Flow', min: 0.3, max: 2, step: 0.05, value: 1 },
      { key: 'thick', label: 'Stream thickness', min: 2, max: 7, step: 0.5, value: 4, unit: 'px' },
      { key: 'glass', label: 'Glass width', min: 70, max: 220, step: 5, value: 130, unit: 'px' },
      { key: 'slosh', label: 'Slosh', min: 0, max: 1, step: 0.05, value: 0.6 },
    ],
    prompt: 'A cream outlined jug tilts and pours a cyan stream of water, flow {flow} and stream thickness {thick}, into a glass {glass} wide whose surface ripples with slosh {slosh}; the glass fills, spills over the rim and empties, flat vector style in cyan and cream on a near-black background.',
    controls: [{ label: 'Empty the glass', fn: L => { if (L.empty) L.empty(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MP = 1000, NC = 44, TABLE = 326, GH = 170, GX = 440;
      const px = new Float32Array(MP), py = new Float32Array(MP), vx = new Float32Array(MP), vy = new Float32Array(MP), st = new Uint8Array(MP);
      const sh = new Float32Array(NC), sv = new Float32Array(NC);
      const rnd = EX.rng(7);
      let head = 0, acc = 0, level = 0, fullT = 0, draining = false, time = 0, idle = 99, tx = 350, ty = 150, jx = 350, tilt = 0;
      const JY = 96;
      L.empty = () => { draining = true; };
      const move = e => { const [x, y] = at(stage, e); tx = x; ty = y; idle = 0; };
      stage.addEventListener('pointerdown', move);
      stage.addEventListener('pointermove', move);
      const jugPath = () => {
        g.beginPath(); g.moveTo(-28, -40); g.lineTo(22, -40); g.lineTo(36, -46); g.lineTo(30, -30); g.lineTo(30, 34); g.quadraticCurveTo(30, 42, 22, 42); g.lineTo(-22, 42); g.quadraticCurveTo(-30, 42, -30, 34); g.lineTo(-30, -34); g.closePath();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; idle += d;
        const gw = L.p.glass, gl = GX - gw / 2, gr = GX + gw / 2, flow = L.p.flow;
        let wantX = tx, wantT = clamp((ty - 60) / 190, 0, 1) * 1.35;
        if (idle > 2.5) { wantX = GX - 100 + 16 * Math.sin(time * 0.5); wantT = draining ? 0.2 : 0.86 + 0.3 * Math.sin(time * 0.9); }
        jx += (clamp(wantX, 50, 590) - jx) * Math.min(1, d * 7);
        tilt += (wantT - tilt) * Math.min(1, d * 7);
        const cs = Math.cos(tilt), sn = Math.sin(tilt);
        const spx = jx + 34 * cs + 44 * sn, spy = JY + 34 * sn - 44 * cs;
        // emit the stream from the spout
        const over = tilt - 0.58;
        if (over > 0) {
          acc += d * flow * (40 + 260 * over);
          while (acc >= 1) {
            acc -= 1; const i = head; head = (head + 1) % MP; const f = rnd() * d;
            st[i] = 1; vx[i] = 30 + 130 * over + (rnd() - 0.5) * 8; vy[i] = 20 + 60 * over;
            px[i] = spx + vx[i] * f; py[i] = spy + vy[i] * f;
          }
        } else acc = 0;
        // particles
        const top = TABLE - 4 - level, drop = 15 * L.p.thick / 4;
        for (let i = 0; i < MP; i++) {
          if (!st[i]) continue;
          vy[i] += 900 * d; px[i] += vx[i] * d; py[i] += vy[i] * d;
          if (st[i] === 1 && px[i] > gl + 3 && px[i] < gr - 3 && py[i] > TABLE - GH - 4) {
            const c = clamp(((px[i] - gl) / gw * NC) | 0, 0, NC - 1);
            if (py[i] >= top + sh[c]) {
              if (level >= GH - 8) { st[i] = 2; px[i] = rnd() < 0.5 ? gl - 3 : gr + 3; py[i] = TABLE - GH; vx[i] = (px[i] < GX ? -1 : 1) * (15 + rnd() * 50); vy[i] = -30 - rnd() * 60; }
              else { st[i] = 0; if (!draining) level += drop / gw; sv[c] += 18 + vy[i] * 0.06; }
              continue;
            }
          }
          if (py[i] > TABLE) {
            if (st[i] === 3) st[i] = 0;
            else { st[i] = 3; py[i] = TABLE; vy[i] *= -0.22 * (0.5 + rnd()); vx[i] = vx[i] * 0.4 + (rnd() - 0.5) * 140; }
          }
        }
        // glass state
        if (level >= GH - 8) { fullT += d; if (fullT > 2) draining = true; } else fullT = 0;
        if (draining) { level -= 130 * d; if (level <= 0) { level = 0; draining = false; } }
        // surface springs
        const k = 60 + 240 * L.p.slosh, damp = Math.exp(-d * (5 - 3.6 * L.p.slosh));
        for (let s = 0; s < 2; s++) {
          const h = d / 2;
          for (let i = 0; i < NC; i++) { const a = sh[i > 0 ? i - 1 : 0], b = sh[i < NC - 1 ? i + 1 : NC - 1]; sv[i] += (-12 * sh[i] + k * (a + b - 2 * sh[i])) * h * (0.4 + L.p.slosh); }
          for (let i = 0; i < NC; i++) { sv[i] *= damp; sh[i] = clamp(sh[i] + sv[i] * h, -14, 14); }
        }
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.strokeStyle = C.navy; g.lineWidth = 4; g.beginPath(); g.moveTo(0, TABLE + 2); g.lineTo(W, TABLE + 2); g.stroke();
        // water in the glass
        if (level > 0.5) {
          g.beginPath(); g.moveTo(gl + 3, TABLE - 4);
          for (let i = 0; i < NC; i++) g.lineTo(gl + 3 + (gw - 6) * i / (NC - 1), Math.min(TABLE - 4, top + sh[i] * Math.min(1, level / 12)));
          g.lineTo(gr - 3, TABLE - 4); g.closePath();
          g.globalAlpha = 0.8; g.fillStyle = C.cyan; g.fill(); g.globalAlpha = 1;
          g.strokeStyle = C.cream; g.lineWidth = 1.5; g.globalAlpha = 0.6; g.beginPath();
          for (let i = 0; i < NC; i++) { const x = gl + 3 + (gw - 6) * i / (NC - 1), y = Math.min(TABLE - 4, top + sh[i] * Math.min(1, level / 12)); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
          g.stroke(); g.globalAlpha = 1;
        }
        // stream ribbon and drops
        g.strokeStyle = C.cyan; g.fillStyle = C.cyan; g.lineCap = 'round'; g.lineWidth = L.p.thick;
        g.beginPath();
        for (let i = 0; i < MP; i++) {
          if (st[i] !== 1) continue;
          const j = (i + MP - 1) % MP;
          if (st[j] === 1 && Math.abs(px[i] - px[j]) + Math.abs(py[i] - py[j]) < 34) { g.moveTo(px[j], py[j]); g.lineTo(px[i], py[i]); }
          else { g.moveTo(px[i], py[i]); g.lineTo(px[i] + 0.1, py[i]); }
        }
        g.stroke();
        g.beginPath();
        for (let i = 0; i < MP; i++) if (st[i] > 1) { g.moveTo(px[i] + 2.2, py[i]); g.arc(px[i], py[i], 2.2, 0, 6.283); }
        g.fill();
        // glass
        g.strokeStyle = C.cream; g.lineWidth = 3; g.lineJoin = 'round'; g.globalAlpha = 0.85;
        g.beginPath(); g.moveTo(gl, TABLE - GH); g.lineTo(gl, TABLE - 1); g.lineTo(gr, TABLE - 1); g.lineTo(gr, TABLE - GH); g.stroke();
        g.globalAlpha = 0.25; g.lineWidth = 2; g.beginPath(); g.moveTo(gl + 9, TABLE - GH + 14); g.lineTo(gl + 9, TABLE - 40); g.stroke(); g.globalAlpha = 1;
        // jug
        g.save(); g.translate(jx, JY); g.rotate(tilt);
        g.save(); jugPath(); g.clip(); g.rotate(-tilt); g.globalAlpha = 0.8; g.fillStyle = C.cyan; g.fillRect(-90, -12 + 2 * Math.sin(time * 3), 180, 140); g.restore();
        g.strokeStyle = C.cream; g.lineWidth = 3; jugPath(); g.stroke();
        g.lineWidth = 5; g.beginPath(); g.moveTo(-30, -22); g.bezierCurveTo(-58, -24, -58, 26, -30, 22); g.stroke();
        g.restore();
        g.fillStyle = C.cream; g.globalAlpha = 0.7; g.font = '15px system-ui, sans-serif'; g.textAlign = 'center';
        g.fillText(draining ? 'emptying' : Math.round(clamp(level / (GH - 8), 0, 1) * 100) + '% full', GX, TABLE + 24); g.globalAlpha = 1;
        hint(g, 'move sideways to carry, down to tilt');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4pour-honey-coil', title: 'Honey dipper that coils', aka: 'liquid rope coiling, viscous thread, honey drizzle, syrup strand, stretchy strand, treacle', tool: 'Canvas 2D + falling strand points + diffusing height field', runs: 'CPU',
    notice: 'Honey runs off a dipper in one long strand, and where the strand lands it winds into a small coil that sinks into a slowly spreading pool. Each point of the strand keeps its own place as it falls, so the strand bends and stretches thin when the dipper moves, and the pool is a height field that levels out by diffusion. Move the pointer to carry the dipper and draw with the honey; move fast to stretch the strand.',
    use: 'food and craft brand moments, viscosity explainers, slow and satisfying hero loops',
    params: [
      { key: 'visc', label: 'Thickness of the honey', min: 0.5, max: 3, step: 0.1, value: 1.2 },
      { key: 'flow', label: 'Flow', min: 0.3, max: 2, step: 0.05, value: 1 },
      { key: 'coil', label: 'Coil size', min: 3, max: 24, step: 1, value: 11, unit: 'px' },
    ],
    prompt: 'A wooden honey dipper trails one long amber strand of honey with thickness {visc} and flow {flow}; the strand bends and stretches as the dipper moves and winds into coils {coil} wide where it lands, then sinks into a slowly spreading pool, flat vector style in amber and cream on a near-black background.',
    controls: [{ label: 'Wipe the plate', fn: L => { if (L.wipe) L.wipe(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MS = 900, MC = 260, NH = 160, CW = W / NH, PLATE = 322;
      const sx = new Float32Array(MS), sy = new Float32Array(MS), svy = new Float32Array(MS);
      const cx = new Float32Array(MC), co = new Float32Array(MC), cb = new Float32Array(MC), cbrk = new Uint8Array(MC);
      const ph = new Float32Array(NH), tmp = new Float32Array(NH);
      let n = 0, chead = 0, time = 0, idle = 99, tx = 320, ty = 90, dx = 320, dy = 90, phase = 0, landT = -9, landX = 320, lastC = -9;
      cb.fill(-99);
      L.wipe = () => { ph.fill(0); cb.fill(-99); };
      const move = e => { const [x, y] = at(stage, e); tx = x; ty = y; idle = 0; };
      stage.addEventListener('pointerdown', move);
      stage.addEventListener('pointermove', move);
      const topAt = x => PLATE - ph[clamp((x / CW) | 0, 0, NH - 1)];
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; idle += d;
        const visc = L.p.visc, flow = L.p.flow, R = L.p.coil;
        if (idle > 2.5) { const u = time * 0.2, fr = u - Math.floor(u), e = EX.clamp01((fr - 0.7) / 0.3), s = Math.floor(u) + e * e * (3 - 2 * e); tx = 320 + 200 * Math.sin(s * 2.4); ty = 96 + 22 * Math.sin(time * 0.8); }
        dx += (clamp(tx, 30, 610) - dx) * Math.min(1, d * 6);
        dy += (clamp(ty - 30, 36, 190) - dy) * Math.min(1, d * 6);
        const tipX = dx, tipY = dy + 26;
        // strand: index 0 is the oldest, lowest point
        if (n >= MS) { sx.copyWithin(0, 1, n); sy.copyWithin(0, 1, n); svy.copyWithin(0, 1, n); n--; }
        sx[n] = tipX; sy[n] = tipY; svy[n] = 50 / visc; n++;
        const term = 330 / visc, grav = 620 / visc;
        for (let i = 0; i < n; i++) {
          svy[i] = Math.min(term, svy[i] + grav * d); sy[i] += svy[i] * d;
          if (i < n - 1) sx[i] += (sx[i + 1] - sx[i]) * Math.min(1, d * 1.2);
        }
        let cut = 0;
        while (cut < n && sy[cut] >= topAt(sx[cut]) - 1) { landX = sx[cut]; landT = time; cut++; }
        if (cut) { sx.copyWithin(0, cut, n); sy.copyWithin(0, cut, n); svy.copyWithin(0, cut, n); n -= cut; }
        // coil and pool
        const landing = time - landT < 0.12;
        if (landing) {
          phase += d * 16 / Math.sqrt(visc);
          const x = landX + R * Math.cos(phase), c = clamp((x / CW) | 0, 1, NH - 2), a = 330 * flow * d / CW;
          ph[c] += a * 0.5; ph[c - 1] += a * 0.25; ph[c + 1] += a * 0.25;
          cx[chead] = x; co[chead] = -2.5 - R * 0.42 * (1 - Math.sin(phase)); cb[chead] = time; cbrk[chead] = time - lastC > 0.1 ? 1 : 0; lastC = time;
          chead = (chead + 1) % MC;
        }
        const kd = Math.min(0.45, d * 9 / visc), keep = 1 - 0.07 * d;
        // tall honey slumps faster, so a mound cannot grow into a spike
        tmp.set(ph);
        for (let i = 0; i < NH - 1; i++) { const f = Math.min(0.45, kd * (1 + (ph[i] + ph[i + 1]) / 30)) * (ph[i + 1] - ph[i]); tmp[i] += f; tmp[i + 1] -= f; }
        for (let i = 0; i < NH; i++) ph[i] = tmp[i] * keep;
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.strokeStyle = C.cream; g.globalAlpha = 0.5; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(24, PLATE + 2); g.lineTo(W - 24, PLATE + 2); g.stroke();
        g.globalAlpha = 0.2; g.beginPath(); g.moveTo(90, PLATE + 9); g.lineTo(W - 90, PLATE + 9); g.stroke(); g.globalAlpha = 1;
        // pool
        g.beginPath(); g.moveTo(0, PLATE);
        for (let i = 0; i < NH; i++) g.lineTo((i + 0.5) * CW, PLATE - ph[i]);
        g.lineTo(W, PLATE); g.closePath(); g.fillStyle = C.amber; g.fill();
        // coils riding on the pool
        const life = 1.3 * visc + 0.5;
        g.lineWidth = 2 + 1.6 * flow; g.lineJoin = 'round';
        for (let q = 0; q < MC - 1; q++) {
          const i = (chead + q) % MC, j = (i + 1) % MC, age = time - cb[j];
          if (age > life || cb[i] < 0 || cbrk[j] || time - cb[i] > life || Math.abs(cx[i] - cx[j]) > R * 0.6 + 8) continue;
          const f = 1 - age / life, back = co[j] < -2.5 - R * 0.42;
          g.globalAlpha = f * (back ? 0.55 : 1); g.strokeStyle = back ? C.coral : C.cream;
          g.beginPath(); g.moveTo(cx[i], topAt(cx[i]) + co[i] * f); g.lineTo(cx[j], topAt(cx[j]) + co[j] * f); g.stroke();
        }
        g.globalAlpha = 1;
        g.strokeStyle = C.cream; g.globalAlpha = 0.35; g.lineWidth = 1.5; g.beginPath();
        for (let i = 0; i < NH; i++) { if (ph[i] < 1.5) continue; g.moveTo((i + 0.5) * CW - 2, PLATE - ph[i] + 1.5); g.lineTo((i + 0.5) * CW + 2, PLATE - ph[i] + 1.5); }
        g.stroke(); g.globalAlpha = 1;
        // strand, thinner where it is stretched
        g.strokeStyle = C.amber;
        const base = 4 + 5 * flow;
        for (let i = 0; i < n - 1; i++) {
          const len = Math.abs(sx[i + 1] - sx[i]) + Math.abs(sy[i + 1] - sy[i]), u = i / n;
          g.lineWidth = Math.max(1.4, base * (0.45 + 0.55 * u) * Math.min(1, 5 / (len + 0.5) + 0.35));
          g.beginPath(); g.moveTo(sx[i], sy[i]); g.lineTo(sx[i + 1], sy[i + 1]); g.stroke();
        }
        // dipper: stick and ribbed head coated in honey
        g.strokeStyle = C.cream; g.lineWidth = 7; g.beginPath(); g.moveTo(dx + 3, dy - 22); g.lineTo(dx + 74, dy - 120); g.stroke();
        g.save(); g.translate(dx, dy); g.rotate(0.62);
        for (let i = 0; i < 5; i++) {
          const w = 15 - Math.abs(i - 2) * 3;
          g.fillStyle = C.amber; g.beginPath(); g.ellipse(0, -20 + i * 10, w + 2, 5.5, 0, 0, 6.283); g.fill();
          g.fillStyle = C.cream; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(0, -21.5 + i * 10, w, 3, 0, 0, 6.283); g.fill(); g.globalAlpha = 1;
        }
        g.restore();
        g.fillStyle = C.amber; g.beginPath(); g.arc(tipX, tipY - 3, base * 0.62, 0, 6.283); g.fill();
        hint(g, 'move the dipper, fast to stretch the strand');
      };
    },
  });
})();
