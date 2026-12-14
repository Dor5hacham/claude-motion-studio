/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Motion workbench: motion path maker. Points become a Catmull-Rom curve written as cubic beziers, an arc-length table moves a banking paper plane along it, and the instrument writes SVG, CSS, WAAPI and prompt output.
whenShown(document.getElementById('wb-path'), () => {
  const host = document.getElementById('wb-path'); if (!host) return;
  const PW = 640, PH = 360, MAXP = 32, SUB = 64, N = 1024, STOPS = 25, UNDO = 60, FPS = 24, MAXT = 120, TRAIL = 16, LAT = 3000, HIT = 18, PS = 1.2, TAU = Math.PI * 2;
  /** @type {[string, number, number, number, number][]} */
  const CURVES = [['linear', 0, 0, 1, 1], ['ease-in-out', 0.65, 0, 0.35, 1], ['ease-out', 0.22, 1, 0.36, 1], ['ease-in', 0.64, 0, 0.78, 0], ['expo-in-out', 0.87, 0, 0.13, 1]];
  const DEF = [52, 300, 140, 176, 250, 96, 352, 150, 330, 262, 236, 236, 262, 132, 400, 96, 500, 214, 594, 92];
  const P = new Float64Array(MAXP * 2), C = new Float64Array(MAXP * 4), DS = new Float64Array(MAXP * SUB + 1);
  const X = new Float64Array(N + 1), Y = new Float64Array(N + 1), A = new Float64Array(N + 1), KR = new Float64Array(N + 1), K = new Float64Array(N + 1), SG = new Uint8Array(N + 1);
  const TE = new Float64Array(MAXT + 1), BK = new Float64Array(STOPS + 1), TR = new Float64Array(TRAIL * 4 + 4);
  const st = { n: 0, len: 0, ease: 1, dur: 2.4, bank: 24, peak: 0, vmax: 0, hover: -1, drag: -1, moved: false, added: false, lastTap: 0, lastIdx: -1, ticks: 2, path: new Path2D() };
  const lay = { W: 960, sc: 1.5 }, o = { x: 0, y: 0, a: 0 }, q = { x: 0, y: 0, a: 0 };
  /** @type {Float64Array[]} */
  const undo = [];
  /** @type {(x: number) => number} */
  let E = x => x;
  const r1 = v => Math.round(v * 10) / 10 + 0, f1 = v => String(r1(v)), wrap = a => a - TAU * Math.round(a / TAU);

  function cubicEase(x1, y1, x2, y2) {
    if (x1 === y1 && x2 === y2) return x => x;
    const ax = 1 - 3 * x2 + 3 * x1, bx = 3 * x2 - 6 * x1, cx = 3 * x1, ay = 1 - 3 * y2 + 3 * y1, by = 3 * y2 - 6 * y1, cy = 3 * y1;
    const bxf = t => ((ax * t + bx) * t + cx) * t;
    const solve = x => {
      let t = x;
      for (let i = 0; i < 8; i++) {
        const e = bxf(t) - x, d = (3 * ax * t + 2 * bx) * t + cx;
        if (Math.abs(e) < 1e-9) return t;
        if (Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      let lo = 0, hi = 1; t = x;
      for (let i = 0; i < 50; i++) {
        const e = bxf(t) - x;
        if (Math.abs(e) < 1e-9) return t;
        if (e > 0) hi = t; else lo = t;
        t = (lo + hi) / 2;
      }
      return t;
    };
    return x => { if (x <= 0) return 0; if (x >= 1) return 1; const t = solve(x); return ((ay * t + by) * t + cy) * t; };
  }

  function controls(n) {
    for (let i = 0; i < n - 1 && i < MAXP - 1; i++) {
      const x1 = P[2 * i], y1 = P[2 * i + 1], x2 = P[2 * i + 2], y2 = P[2 * i + 3];
      const x0 = i > 0 ? P[2 * i - 2] : 2 * x1 - x2, y0 = i > 0 ? P[2 * i - 1] : 2 * y1 - y2;
      const x3 = i + 2 < n ? P[2 * i + 4] : 2 * x2 - x1, y3 = i + 2 < n ? P[2 * i + 5] : 2 * y2 - y1;
      C[4 * i] = r1(x1 + (x2 - x0) / 6); C[4 * i + 1] = r1(y1 + (y2 - y0) / 6);
      C[4 * i + 2] = r1(x2 - (x3 - x1) / 6); C[4 * i + 3] = r1(y2 - (y3 - y1) / 6);
    }
  }

  function bez(i, t, j) {
    const u = 1 - t, x0 = P[2 * i], y0 = P[2 * i + 1], x1 = C[4 * i], y1 = C[4 * i + 1], x2 = C[4 * i + 2], y2 = C[4 * i + 3], x3 = P[2 * i + 2], y3 = P[2 * i + 3];
    X[j] = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
    Y[j] = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
    const dx = 3 * (u * u * (x1 - x0) + 2 * u * t * (x2 - x1) + t * t * (x3 - x2)), dy = 3 * (u * u * (y1 - y0) + 2 * u * t * (y2 - y1) + t * t * (y3 - y2));
    const ex = 6 * (u * (x2 - 2 * x1 + x0) + t * (x3 - 2 * x2 + x1)), ey = 6 * (u * (y2 - 2 * y1 + y0) + t * (y3 - 2 * y2 + y1)), m = dx * dx + dy * dy;
    A[j] = m > 1e-9 ? Math.atan2(dy, dx) : (j > 0 ? A[j - 1] : 0);
    KR[j] = m > 1e-9 ? Math.max(-0.2, Math.min(0.2, (dx * ey - dy * ex) / Math.pow(m, 1.5))) : 0;
  }

  function arcTable(n) {
    const m = (n - 1) * SUB; let s = 0; bez(0, 0, 0); DS[0] = 0;
    for (let k = 1; k <= m; k++) {
      const px = X[0], py = Y[0]; bez(Math.floor((k - 1) / SUB), ((k - 1) % SUB + 1) / SUB, 0);
      s += Math.hypot(X[0] - px, Y[0] - py); DS[k] = s;
    }
    st.len = s; let c = 1;
    for (let j = 0; j <= N; j++) {
      const target = s * j / N;
      for (let g = 0; g < m && c < m && DS[c] < target; g++) c++;
      const s0 = DS[c - 1], s1 = DS[c], f = s1 > s0 ? Math.min(1, Math.max(0, (target - s0) / (s1 - s0))) : 0, seg = Math.floor((c - 1) / SUB);
      SG[j] = seg; bez(seg, ((c - 1) % SUB + f) / SUB, j);
    }
  }

  function smooth() {
    const ds = st.len / N, w = Math.max(1, Math.min(48, Math.round(22 / Math.max(ds, 1e-3))));
    for (let j = 0; j <= N; j++) {
      let s = 0, c = 0;
      for (let i = -w; i <= w; i++) { const k = j + i; if (k >= 0 && k <= N) { s += KR[k]; c++; } }
      K[j] = s / c;
    }
  }

  function timing() {
    const c = CURVES[st.ease]; E = cubicEase(c[1], c[2], c[3], c[4]);
    st.ticks = Math.max(2, Math.min(MAXT, Math.round(st.dur * FPS)));
    for (let i = 0; i <= st.ticks; i++) TE[i] = E(i / st.ticks);
    const h = 1e-4; st.peak = 0; st.vmax = 0;
    for (let k = 0; k <= STOPS; k++) {
      const u = k / STOPS, a = Math.max(0, u - h), b = Math.min(1, u + h), v = st.len / st.dur * (E(b) - E(a)) / (b - a);
      const kap = K[Math.round(E(u) * N)], lat = v * v * kap;
      BK[k] = st.n >= 2 ? r1(st.bank * Math.tanh(lat / LAT)) : 0;
      st.peak = Math.max(st.peak, Math.abs(BK[k]));
    }
    for (let i = 0; i <= 200; i++) { const u = i / 200, a = Math.max(0, u - h), b = Math.min(1, u + h); st.vmax = Math.max(st.vmax, st.len / st.dur * (E(b) - E(a)) / (b - a)); }
  }

  function dString() {
    let d = 'M ' + f1(P[0]) + ' ' + f1(P[1]);
    for (let i = 0; i < st.n - 1; i++) d += ' C ' + [C[4 * i], C[4 * i + 1], C[4 * i + 2], C[4 * i + 3], P[2 * i + 2], P[2 * i + 3]].map(f1).join(' ');
    return d;
  }

  function rebuild() {
    if (st.n >= 2) {
      controls(st.n); arcTable(st.n); smooth();
      const p = new Path2D(); p.moveTo(P[0], P[1]);
      for (let i = 0; i < st.n - 1; i++) p.bezierCurveTo(C[4 * i], C[4 * i + 1], C[4 * i + 2], C[4 * i + 3], P[2 * i + 2], P[2 * i + 3]);
      st.path = p;
    } else st.len = 0;
    timing(); outputs(); undoBtn.disabled = undo.length === 0;
  }

  function at(e, r) {
    const f = Math.min(N, Math.max(0, e * N)), j = Math.min(N - 1, Math.floor(f)), t = f - j;
    r.x = X[j] + (X[j + 1] - X[j]) * t; r.y = Y[j] + (Y[j + 1] - Y[j]) * t; r.a = A[j] + wrap(A[j + 1] - A[j]) * t;
    return j;
  }
  const bankAt = u => { const f = Math.min(1, Math.max(0, u)) * STOPS, k = Math.min(STOPS - 1, Math.floor(f)); return BK[k] + (BK[k + 1] - BK[k]) * (f - k); };

  function outputs() {
    if (st.n < 2) { const m = 'Add at least two points to make a path.'; out.d.textContent = m; out.css.textContent = m; out.js.textContent = m; out.say.textContent = m; return; }
    const d = dString(), c = CURVES[st.ease], ez = st.ease === 0 ? 'linear' : `cubic-bezier(${c[1]}, ${c[2]}, ${c[3]}, ${c[4]})`, s = f1(st.dur) + 's', ms = Math.round(st.dur * 1000), bank = st.bank > 0;
    const css = [
      '/* <div class="stage"><div class="plane"><div class="body"></div></div></div> */',
      '.stage { position: relative; width: 640px; height: 360px; }',
      '.plane {', '  position: absolute; left: 0; top: 0;', `  offset-path: path("${d}");`, '  offset-rotate: auto;', `  animation: fly ${s} ${ez} infinite;`, '}',
      '@keyframes fly {', '  from { offset-distance: 0%; }', '  to { offset-distance: 100%; }', '}',
    ];
    const vals = Array.from(BK, f1);
    if (bank) {
      css.push(`.plane > .body { animation: bank ${s} linear infinite; }`, '@keyframes bank {');
      for (let k = 0; k <= STOPS; k++) css.push(`  ${k * 100 / STOPS}% { transform: rotateX(${vals[k]}deg); }`);
      css.push('}');
    }
    const js = [
      "const plane = document.querySelector('.plane');",
      `Object.assign(plane.style, { position: 'absolute', left: '0', top: '0', offsetPath: 'path("${d}")', offsetRotate: 'auto' });`,
      'plane.animate(', "  [{ offsetDistance: '0%' }, { offsetDistance: '100%' }],", `  { duration: ${ms}, easing: '${ez}', iterations: Infinity }`, ');',
    ];
    if (bank) js.push(`const bank = [${vals.join(', ')}];`, "plane.querySelector('.body').animate(", '  bank.map(a => ({ transform: `rotateX(${a}deg)` })),', `  { duration: ${ms}, iterations: Infinity }`, ');');
    out.d.textContent = d; out.css.textContent = css.join('\n'); out.js.textContent = js.join('\n');
    const tilt = bank && st.peak > 0 ? `bank it into each turn, up to ${Math.round(st.peak)} degrees where it turns fastest` : 'keep it level, with no bank';
    out.say.textContent = `Fly a paper plane along this SVG path in a 640 x 360 px box: "${d}". Move it at constant speed along the path (arc length) with ${c[0]} timing (${ez}) over ${f1(st.dur)} s, looping. Turn its nose to the path tangent and ${tilt}.`;
  }

  function grid(g, sc) {
    g.fillStyle = '#1e1e2a';
    for (let x = 40; x < PW; x += 40) for (let y = 40; y < PH; y += 40) g.fillRect(x - 1 / sc, y - 1 / sc, 2 / sc, 2 / sc);
    g.strokeStyle = '#3a3a4c'; g.lineWidth = 1.5 / sc; g.beginPath();
    for (let i = 0; i < 4; i++) {
      const cx = i % 2 ? PW - 10 : 10, cy = i < 2 ? 10 : PH - 10, sx = i % 2 ? -1 : 1, sy = i < 2 ? 1 : -1;
      g.moveTo(cx, cy + sy * 14); g.lineTo(cx, cy); g.lineTo(cx + sx * 14, cy);
    }
    g.stroke();
  }

  function track(g, u, sc) {
    const j = at(E(u), o);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#33334a'; g.lineWidth = 2; g.stroke(st.path);
    g.strokeStyle = 'rgba(122,92,255,0.45)'; g.fillStyle = 'rgba(122,92,255,0.8)'; g.lineWidth = 1 / sc; g.beginPath();
    for (let i = 0; i < st.n - 1; i++) { g.moveTo(P[2 * i], P[2 * i + 1]); g.lineTo(C[4 * i], C[4 * i + 1]); g.moveTo(P[2 * i + 2], P[2 * i + 3]); g.lineTo(C[4 * i + 2], C[4 * i + 3]); }
    g.stroke();
    for (let i = 0; i < st.n - 1; i++) for (let k = 0; k < 2; k++) { const x = C[4 * i + 2 * k], y = C[4 * i + 2 * k + 1]; g.fillRect(x - 2, y - 2, 4, 4); }
    for (let pass = 0; pass < 2; pass++) {
      g.strokeStyle = pass ? '#ff5a36' : 'rgba(255,90,54,0.16)'; g.lineWidth = pass ? 2.6 : 9; g.beginPath(); g.moveTo(X[0], Y[0]);
      for (let i = 1; i <= j; i++) g.lineTo(X[i], Y[i]);
      g.lineTo(o.x, o.y); g.stroke();
    }
  }

  function ticks(g, u) {
    const nt = st.ticks, major = FPS / 2;
    g.lineWidth = 1.4; g.lineCap = 'butt';
    for (let i = 0; i <= nt; i++) {
      at(TE[i], q);
      const big = i % major === 0 || i === nt, h = big ? 8 : 4.5, nx = -Math.sin(q.a) * h, ny = Math.cos(q.a) * h;
      g.strokeStyle = i / nt <= u ? (big ? '#ffb020' : 'rgba(255,176,32,0.75)') : (big ? '#a39e96' : 'rgba(163,158,150,0.55)');
      g.beginPath(); g.moveTo(q.x - nx, q.y - ny); g.lineTo(q.x + nx, q.y + ny); g.stroke();
    }
  }

  function trail(g, u) {
    let m = 0;
    for (let k = 0; k <= TRAIL; k++) {
      const uk = u - k * 0.012; if (uk < 0) break;
      at(E(uk), q); const w = 13 * PS * Math.cos(bankAt(uk) * Math.PI / 180), bx = q.x - Math.cos(q.a) * 14 * PS, by = q.y - Math.sin(q.a) * 14 * PS, nx = -Math.sin(q.a) * w, ny = Math.cos(q.a) * w;
      TR[4 * k] = bx + nx; TR[4 * k + 1] = by + ny; TR[4 * k + 2] = bx - nx; TR[4 * k + 3] = by - ny; m = k;
    }
    g.lineWidth = 1.2; g.lineCap = 'round';
    for (let k = 0; k < m; k++) {
      g.strokeStyle = `rgba(43,196,230,${(0.55 * (1 - k / m)).toFixed(3)})`; g.beginPath();
      g.moveTo(TR[4 * k], TR[4 * k + 1]); g.lineTo(TR[4 * k + 4], TR[4 * k + 5]);
      g.moveTo(TR[4 * k + 2], TR[4 * k + 3]); g.lineTo(TR[4 * k + 6], TR[4 * k + 7]); g.stroke();
    }
  }

  function plane(g, x, y, a, deg) {
    const phi = deg * Math.PI / 180, c = Math.cos(phi), s = Math.sin(phi), k = s * 6, S = PS;
    const shape = (ox, oy) => { g.beginPath(); g.moveTo(ox + 18 * S, oy); g.lineTo(ox - 14 * S, oy - 13 * S * c); g.lineTo(ox - 9 * S, oy); g.lineTo(ox - 14 * S, oy + 13 * S * c); g.closePath(); };
    g.save(); g.translate(x + 7, y + 13); g.rotate(a); g.fillStyle = 'rgba(0,0,0,0.5)'; shape(0, 0); g.fill(); g.restore();
    g.save(); g.translate(x, y); g.rotate(a);
    const lit = v => { const m = Math.max(0, Math.min(1, v)); return `rgb(${Math.round(150 + 86 * m)},${Math.round(144 + 87 * m)},${Math.round(156 + 66 * m)})`; };
    g.fillStyle = lit(0.75 + s * 0.6); g.beginPath(); g.moveTo(18 * S, 0); g.lineTo(-14 * S, -13 * S * c); g.lineTo(-9 * S, 0); g.closePath(); g.fill();
    g.fillStyle = lit(0.45 - s * 0.6); g.beginPath(); g.moveTo(18 * S, 0); g.lineTo(-14 * S, 13 * S * c); g.lineTo(-9 * S, 0); g.closePath(); g.fill();
    g.fillStyle = '#ff5a36'; g.beginPath(); g.moveTo(16 * S, 0); g.lineTo(-12 * S, k * S); g.lineTo(-9 * S, 0); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(8,8,12,0.35)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(18 * S, 0); g.lineTo(-9 * S, 0); g.stroke();
    g.restore();
  }

  function anchors(g) {
    for (let i = 0; i < st.n; i++) {
      const x = P[2 * i], y = P[2 * i + 1], on = i === st.drag || (st.drag < 0 && i === st.hover), r = on ? 8 : 5.5;
      g.fillStyle = on ? '#ffb020' : i === 0 ? '#2bc4e6' : '#08080c'; g.strokeStyle = on ? '#ffb020' : '#2bc4e6'; g.lineWidth = 1.8;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
      if (i === st.n - 1 && st.n > 1 && !on) { g.fillStyle = '#2bc4e6'; g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); }
    }
    if (st.drag >= 0) {
      const x = P[2 * st.drag], y = P[2 * st.drag + 1], tx = x > PW - 120 ? x - 104 : x + 14, ty = y < 30 ? y + 26 : y - 14;
      g.font = '600 11px Cascadia Mono, Consolas'; g.fillStyle = '#ffb020'; g.fillText(`${f1(x)}, ${f1(y)}`, tx, ty);
    }
  }

  function hud(g, W, sc, narrow) {
    const fs = narrow ? 19 : 14, m = 18;
    g.font = `600 ${fs}px Cascadia Mono, Consolas`; g.textBaseline = 'alphabetic';
    if (st.n >= 2) {
      const parts = [['LENGTH', Math.round(st.len) + ' PX'], ['TIME', f1(st.dur) + ' S'], ['PEAK', Math.round(st.vmax) + ' PX/S']];
      let x = m + 6;
      for (let i = 0; i < 3; i++) { g.fillStyle = '#6d6a76'; g.fillText(parts[i][0], x, m + fs + 4); x += g.measureText(parts[i][0] + ' ').width; g.fillStyle = '#ece7de'; g.fillText(parts[i][1], x, m + fs + 4); x += g.measureText(parts[i][1] + '   ').width; }
    }
    g.fillStyle = '#6d6a76'; g.textAlign = 'right';
    g.fillText(narrow ? 'TAP ADD  DRAG MOVE  2X TAP DELETE' : 'CLICK TO ADD  DRAG TO MOVE  DOUBLE-CLICK TO DELETE', W - m - 6, PH * sc - m - 2);
    g.textAlign = 'left';
    if (st.n < 2) {
      g.textAlign = 'center'; g.fillStyle = '#ece7de'; g.font = '700 34px Bahnschrift, Segoe UI, sans-serif';
      g.fillText(st.n ? 'Place one more point' : 'Click to place points', W / 2, PH * sc / 2);
      g.font = `${narrow ? 19 : 16}px Segoe UI, sans-serif`; g.fillStyle = '#a39e96'; g.fillText('Two or more points make a path. Undo brings the last one back.', W / 2, PH * sc / 2 + (narrow ? 34 : 32)); g.textAlign = 'left';
    }
  }

  function strip(g, u, W, H, sc, narrow) {
    const top = PH * sc, x0 = narrow ? 128 : 170, x1 = W - (narrow ? 28 : 40), y0 = top + (narrow ? 42 : 36), y1 = H - (narrow ? 36 : 26), fs = narrow ? 19 : 13, nt = st.ticks;
    g.fillStyle = '#0d0d14'; g.fillRect(0, top, W, H - top); g.fillStyle = '#2a2a38'; g.fillRect(0, top, W, 1);
    g.font = `600 ${fs}px Cascadia Mono, Consolas`; g.fillStyle = '#a39e96';
    g.fillText('TIME', narrow ? 20 : 24, y0 + fs * 0.35); g.fillText('SPACING', narrow ? 20 : 24, y1 + fs * 0.35);
    if (!narrow) { g.fillStyle = '#6d6a76'; g.font = '11px Cascadia Mono, Consolas'; g.fillText('1 tick = 1 frame, 24 fps', 24, y0 + 20); g.fillText('distance along path', 24, y1 + 20); }
    g.fillStyle = '#2a2a38'; g.fillRect(x0, y0, x1 - x0, 1); g.fillRect(x0, y1, x1 - x0, 1);
    if (st.n < 2) return;
    g.lineWidth = 1;
    for (let i = 0; i <= nt; i++) {
      const a = x0 + (x1 - x0) * i / nt, b = x0 + (x1 - x0) * TE[i], done = i / nt <= u, big = i % (FPS / 2) === 0 || i === nt;
      g.strokeStyle = done ? 'rgba(255,176,32,0.32)' : 'rgba(163,158,150,0.14)'; g.beginPath(); g.moveTo(a, y0 + 6); g.lineTo(b, y1 - 6); g.stroke();
      g.strokeStyle = done ? '#ffb020' : '#6d6a76'; g.beginPath(); g.moveTo(a, y0 - (big ? 8 : 4)); g.lineTo(a, y0 + (big ? 8 : 4)); g.moveTo(b, y1 - (big ? 8 : 4)); g.lineTo(b, y1 + (big ? 8 : 4)); g.stroke();
    }
    const a = x0 + (x1 - x0) * u, b = x0 + (x1 - x0) * E(u);
    g.strokeStyle = '#ff5a36'; g.lineWidth = 2; g.beginPath(); g.moveTo(a, y0); g.lineTo(b, y1); g.stroke();
    g.fillStyle = '#ff5a36'; g.beginPath(); g.arc(a, y0, 4.5, 0, TAU); g.arc(b, y1, 4.5, 0, TAU); g.fill();
  }

  function draw(g, t, W, H, narrow) {
    const sc = W / PW, u = st.n >= 2 ? (t % st.dur) / st.dur : 0;
    lay.W = W; lay.sc = sc;
    g.fillStyle = '#08080c'; g.fillRect(0, 0, W, H);
    g.save(); g.scale(sc, sc); grid(g, sc);
    if (st.n >= 2) { track(g, u, sc); ticks(g, u); trail(g, u); at(E(u), o); plane(g, o.x, o.y, o.a, bankAt(u)); }
    anchors(g); g.restore();
    hud(g, W, sc, narrow); strip(g, u, W, H, sc, narrow);
  }

  function el(tag, cls, text, parent) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  function copyBtn(parent, src, cls) {
    const b = el('button', cls, 'Copy', parent);
    b.onclick = () => navigator.clipboard.writeText(src.textContent).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1200); }, () => { b.textContent = 'Blocked'; setTimeout(() => { b.textContent = 'Copy'; }, 1200); });
    return b;
  }

  function box(parent, title, full) {
    const b = el('div', 'wb-path-box' + (full ? ' full' : ''), '', parent), bar = el('div', 'wb-path-bar', '', b), pre = el('pre', '', '', null);
    el('span', '', title, bar); copyBtn(bar, pre, ''); b.appendChild(pre);
    return pre;
  }

  function range(parent, label, min, max, step, value, fmt, set) {
    const l = el('label', '', label, parent), inp = /** @type {HTMLInputElement} */ (el('input', '', '', l)), v = el('b', '', fmt(value), l);
    inp.type = 'range'; inp.min = String(min); inp.max = String(max); inp.step = String(step); inp.value = String(value);
    inp.oninput = () => { const x = Number(inp.value); v.textContent = fmt(x); set(x); rebuild(); };
  }

  const head = el('div', 'head', '', host), easeRow = el('div', 'btns', '', null), ctl = el('div', 'wb-path-ctl', '', null);
  host.classList.add('wb-path');
  el('h3', '', 'Motion path maker', head);
  el('p', 'dim', 'Click to add points, drag them to reshape, double-click one to delete it. The points become a smooth Catmull-Rom curve, written as cubic beziers. The plane moves by arc length, so only the easing decides the spacing: each tick is one frame, and the ticks bunch up where it is slow. It turns its nose to the path and banks into the turns, harder where it is fast.', head);
  head.appendChild(easeRow); head.appendChild(ctl);
  const stage = el('div', 'stage', '', host), cv = /** @type {HTMLCanvasElement} */ (el('canvas', '', '', stage));
  cv.id = 'wb-path-canvas'; cv.width = 960; cv.height = 640;
  const foot = el('div', 'foot', '', host), grid2 = el('div', 'wb-path-out', '', foot);
  const out = { d: box(grid2, 'SVG path d', true), css: box(grid2, 'CSS offset-path', false), js: box(grid2, 'Web Animations API', false), say: el('span', '', '', null) };
  const say = el('div', 'say', '', foot); copyBtn(say, out.say, 'wb-path-copy'); say.appendChild(out.say);

  const L = addDemo(cv, narrow => narrow ? [640, 500] : [960, 640], draw);
  const easeBtns = CURVES.map((c, i) => { const b = el('button', '', c[0], easeRow); b.onclick = () => { st.ease = i; L.t0 = performance.now(); easeBtns.forEach((x, k) => x.classList.toggle('on', k === st.ease)); rebuild(); }; return b; });
  easeBtns[st.ease].classList.add('on');
  range(ctl, 'Duration', 0.6, 5, 0.1, st.dur, x => f1(x) + ' s', x => { st.dur = x; });
  range(ctl, 'Bank', 0, 45, 1, st.bank, x => x + '°', x => { st.bank = x; });
  const acts = el('div', 'wb-path-acts', '', ctl), undoBtn = /** @type {HTMLButtonElement} */ (el('button', '', 'Undo', acts));
  el('button', '', 'Clear', acts).onclick = () => { if (st.n) { push(); st.n = 0; rebuild(); } };
  el('button', '', 'Default path', acts).onclick = () => { push(); load(DEF); L.t0 = performance.now(); rebuild(); };
  undoBtn.onclick = () => { const s = undo.pop(); if (!s) return; P.set(s); st.n = s.length / 2; st.hover = -1; rebuild(); };

  function load(arr) { P.set(arr); st.n = arr.length / 2; }
  function push() { undo.push(P.slice(0, st.n * 2)); if (undo.length > UNDO) undo.shift(); }

  function toPath(e) {
    const r = cv.getBoundingClientRect(), k = lay.W / r.width / lay.sc;
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k, k];
  }

  function hit(x, y, rad) {
    let best = -1, bd = rad * rad;
    for (let i = 0; i < st.n; i++) { const d = (P[2 * i] - x) ** 2 + (P[2 * i + 1] - y) ** 2; if (d <= bd) { bd = d; best = i; } }
    return best;
  }

  function insert(x, y, k) {
    let at2 = st.n;
    if (st.n >= 2) {
      let bd = (12 * k) ** 2, bj = -1;
      for (let j = 0; j <= N; j++) { const d = (X[j] - x) ** 2 + (Y[j] - y) ** 2; if (d < bd) { bd = d; bj = j; } }
      if (bj >= 0) at2 = SG[bj] + 1;
    }
    for (let i = st.n; i > at2; i--) { P[2 * i] = P[2 * i - 2]; P[2 * i + 1] = P[2 * i - 1]; }
    P[2 * at2] = r1(x); P[2 * at2 + 1] = r1(y); st.n++;
    return at2;
  }

  function remove(i) {
    for (let k = i; k < st.n - 1; k++) { P[2 * k] = P[2 * k + 2]; P[2 * k + 1] = P[2 * k + 3]; }
    st.n--; st.hover = -1; rebuild();
  }

  cv.onpointerdown = e => {
    const [x, y, k] = toPath(e); if (y > PH + 2 || x < 0 || x > PW) return;
    const i = hit(x, y, HIT * k), now = performance.now();
    if (i >= 0 && i === st.lastIdx && now - st.lastTap < 340) { push(); st.lastTap = 0; remove(i); return; }
    if (i < 0 && st.n >= MAXP) return;
    push(); st.added = i < 0; st.drag = i >= 0 ? i : insert(x, y, k); st.moved = false; st.lastIdx = st.drag; st.lastTap = now;
    cv.setPointerCapture(e.pointerId); e.preventDefault(); rebuild();
  };
  cv.onpointermove = e => {
    const [x, y, k] = toPath(e);
    if (st.drag < 0) { st.hover = hit(x, y, HIT * k); cv.style.cursor = st.hover >= 0 ? 'grab' : y > PH ? 'default' : 'crosshair'; return; }
    P[2 * st.drag] = r1(Math.min(PW, Math.max(0, x))); P[2 * st.drag + 1] = r1(Math.min(PH, Math.max(0, y))); st.moved = true; cv.style.cursor = 'grabbing'; rebuild();
  };
  const end = () => { if (st.drag >= 0 && !st.moved && !st.added) undo.pop(); if (st.added || st.moved) st.lastTap = 0; st.drag = -1; st.added = false; undoBtn.disabled = undo.length === 0; };
  cv.onpointerup = end; cv.onpointercancel = end;
  cv.onpointerleave = () => { if (st.drag < 0) st.hover = -1; };

  load(DEF); rebuild();
});
