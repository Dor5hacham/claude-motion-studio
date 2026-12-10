/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Third set of 2D motion-graphics demos (Canvas 2D, CPU): shape layer operators, rubber hose limbs and cel-shaded FX.
(function () {
  const { C, ease, seg, lerp } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  const INK = C.navy;
  const toStage = (cv, e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  const layer = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const hash = n => { let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };

  function mkPath(cap) { return { x: new Float32Array(cap), y: new Float32Array(cap), s: new Float32Array(cap), n: 0, len: 0, cap }; }
  function pushPt(p, x, y) {
    if (p.n >= p.cap) return;
    const i = p.n;
    p.x[i] = x; p.y[i] = y; p.s[i] = i ? p.s[i - 1] + Math.hypot(x - p.x[i - 1], y - p.y[i - 1]) : 0;
    p.n = i + 1; p.len = p.s[i];
  }
  function roundCorners(p, q, m, r) {
    p.n = 0; pushPt(p, q[0], q[1]);
    for (let i = 1; i < m - 1; i++) {
      const ax = q[2 * i - 2], ay = q[2 * i - 1], bx = q[2 * i], by = q[2 * i + 1], cx = q[2 * i + 2], cy = q[2 * i + 3];
      const l1 = Math.hypot(bx - ax, by - ay) || 1, l2 = Math.hypot(cx - bx, cy - by) || 1, k = Math.min(r, l1 / 2, l2 / 2);
      const x0 = bx - (bx - ax) / l1 * k, y0 = by - (by - ay) / l1 * k, x1 = bx + (cx - bx) / l2 * k, y1 = by + (cy - by) / l2 * k;
      for (let j = 0; j <= 8; j++) { const u = j / 8, v = 1 - u; pushPt(p, v * v * x0 + 2 * u * v * bx + u * u * x1, v * v * y0 + 2 * u * v * by + u * u * y1); }
    }
    pushPt(p, q[2 * m - 2], q[2 * m - 1]);
  }
  function trimPath(g, p, a, b) {
    a = Math.max(0, a); b = Math.min(p.len, b);
    if (b - a < 0.25 || p.n < 2) return;
    let on = false;
    g.beginPath();
    for (let i = 1; i < p.n; i++) {
      const s0 = p.s[i - 1], d = p.s[i] - s0;
      if (p.s[i] < a || d <= 0) continue;
      if (s0 > b) break;
      if (!on) { const u = Math.max(0, (a - s0) / d); g.moveTo(lerp(p.x[i - 1], p.x[i], u), lerp(p.y[i - 1], p.y[i], u)); on = true; }
      const u = Math.min(1, (b - s0) / d); g.lineTo(lerp(p.x[i - 1], p.x[i], u), lerp(p.y[i - 1], p.y[i], u));
    }
    g.stroke();
  }
  function pointAt(p, d, o) {
    d = Math.min(p.len, Math.max(0, d));
    let i = 1;
    for (; i < p.n - 1; i++) if (p.s[i] >= d) break;
    const s0 = p.s[i - 1], sl = p.s[i] - s0 || 1, u = (d - s0) / sl;
    o[0] = lerp(p.x[i - 1], p.x[i], u); o[1] = lerp(p.y[i - 1], p.y[i], u);
    return o;
  }
  function normals(q, m) {
    let cx = 0, cy = 0;
    for (let i = 0; i < m; i++) { cx += q[2 * i] / m; cy += q[2 * i + 1] / m; }
    const out = new Float32Array(m);
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m, dx = q[2 * j] - q[2 * i], dy = q[2 * j + 1] - q[2 * i + 1];
      let a = Math.atan2(-dx, dy);
      if (Math.cos(a) * ((q[2 * i] + q[2 * j]) / 2 - cx) + Math.sin(a) * ((q[2 * i + 1] + q[2 * j + 1]) / 2 - cy) < 0) a += Math.PI;
      out[i] = a;
    }
    return out;
  }
  function offsetPoly(g, q, nA, m, d) {
    g.beginPath();
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m, a0 = nA[i], xj = q[2 * j], yj = q[2 * j + 1];
      if (i === 0) g.moveTo(q[0] + Math.cos(a0) * d, q[1] + Math.sin(a0) * d);
      g.lineTo(xj + Math.cos(a0) * d, yj + Math.sin(a0) * d);
      let da = nA[j] - a0; da -= TAU * Math.round(da / TAU);
      g.arc(xj, yj, d, a0, a0 + da, da < 0);
    }
    g.closePath();
  }
  function zigLine(g, x0, y0, x1, y1, ridges, amp) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * amp * 2, ny = dx / l * amp * 2;
    for (let i = 0; i < ridges; i++) {
      const um = (i + 0.5) / ridges, u1 = (i + 1) / ridges;
      g.quadraticCurveTo(x0 + dx * um + nx, y0 + dy * um + ny, x0 + dx * u1, y0 + dy * u1);
    }
  }
  function zigCircle(g, r, ridges, amp, rot) {
    const n = Math.max(3, Math.round(ridges)) * 2;
    g.beginPath();
    for (let i = 0; i < n; i++) { const a = rot + i / n * TAU, rr = r + (i % 2 ? -amp : amp); if (i) g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    g.closePath();
  }

  const HOUSE = [514, 300, 606, 300, 606, 238, 560, 190, 514, 238];
  const CHIPS = ['Trim paths', 'Round corners', 'Repeater', 'Offset paths', 'Zig zag'];
  const CHIP_ON = [[0, 0.9, 6.4], [0, 8.5, 9.6], [1, 1.4, 2.8], [2, 0.2, 1.4], [2, 2.0, 2.9], [2, 4.0, 4.8], [2, 6.4, 7.7], [3, 6.0, 7.6], [4, 0.4, 1.4], [4, 6.3, 7.7]];
  const SHOP_STRIPES = 6;

  function paperLayer() {
    const c = layer(), g = c.getContext('2d');
    g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(29,27,58,0.08)';
    for (let y = 10; y < H; y += 20) for (let x = 10; x < W; x += 20) g.fillRect(x - 1, y - 1, 2, 2);
    const v = g.createRadialGradient(W / 2, H / 2, 140, W / 2, H / 2, 420);
    v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(120,96,70,0.18)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    return c;
  }

  function shapeInit(cv, L) {
    const st = { g: cv.getContext('2d'), L, bg: paperLayer(), A: mkPath(64), B: mkPath(64), house: mkPath(8), check: mkPath(4), hn: normals(HOUSE, 5), q: new Float32Array(8), o: new Float32Array(2), o2: new Float32Array(2), hub: [320, 112], hv: [0, 0], aim: null, chipW: null };
    for (let i = 0; i <= 5; i++) pushPt(st.house, HOUSE[(i % 5) * 2], HOUSE[(i % 5) * 2 + 1]);
    pushPt(st.check, -11, 1); pushPt(st.check, -3, 9); pushPt(st.check, 12, -9);
    cv.onpointermove = e => { st.aim = toStage(cv, e); };
    cv.onpointerleave = () => { st.aim = null; };
    return st;
  }
  function hubStep(st, dt) {
    const a = st.aim, tx = a ? Math.min(390, Math.max(272, a[0])) : 320, ty = a ? Math.min(150, Math.max(84, a[1])) : 112;
    const w = 9, z = 2 * 0.55 * w, h = st.hub, v = st.hv, k = Math.min(dt, 1 / 30);
    v[0] += (w * w * (tx - h[0]) - z * v[0]) * k; v[1] += (w * w * (ty - h[1]) - z * v[1]) * k;
    h[0] += v[0] * k; h[1] += v[1] * k;
  }
  function buildRoute(st, r) {
    const q = st.q, hx = st.hub[0], hy = st.hub[1];
    q[0] = 140; q[1] = 288; q[2] = 196; q[3] = 288; q[4] = hx - 64; q[5] = hy; q[6] = hx; q[7] = hy; roundCorners(st.A, q, 4, r);
    q[0] = hx; q[1] = hy; q[2] = hx + 64; q[3] = hy; q[4] = 446; q[5] = 288; q[6] = 540; q[7] = 288; roundCorners(st.B, q, 4, r);
  }
  function trimBoth(g, st, a, b) { trimPath(g, st.A, a, b); trimPath(g, st.B, a - st.A.len, b - st.A.len); }
  function drawRoute(st, a, b, tail, D) {
    const g = st.g;
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = INK; g.lineWidth = 13; trimBoth(g, st, a, b);
    g.strokeStyle = C.paper; g.lineWidth = 2; g.setLineDash([6, 8]); trimBoth(g, st, a, b); g.setLineDash([]);
    if (tail > 1) { g.strokeStyle = C.coral; g.lineWidth = 5; trimBoth(g, st, D - tail, D); }
  }
  function maskedText(g, txt, x, y, k, font, color, right) {
    if (k <= 0) return;
    g.save(); g.font = font; g.textAlign = right ? 'right' : 'left';
    const w = g.measureText(txt).width + 8;
    g.beginPath(); g.rect(right ? x - w : x - 4, y - 24, w + 4, 30); g.clip();
    g.fillStyle = color; g.fillText(txt, x, y + (1 - k) * 28); g.restore();
  }
  function drawProgress(g, D, total, k) {
    if (k <= 0) return;
    const u = D / total, x = 320, y = 236;
    g.save(); g.translate(x, y); g.scale(k, k);
    g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(29,27,58,0.12)'; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.stroke();
    if (u > 0.002) { g.strokeStyle = C.coral; g.beginPath(); g.arc(0, 0, 30, -Math.PI / 2, -Math.PI / 2 + u * TAU); g.stroke(); }
    g.fillStyle = INK; g.textAlign = 'center'; g.font = '700 17px Bahnschrift'; g.fillText(Math.round(u * 100) + '%', 0, 6);
    g.font = '600 10px Segoe UI'; g.fillStyle = 'rgba(29,27,58,0.6)'; g.fillText(u > 0.995 ? 'delivered' : u > 0 ? 'on its way' : 'ready', 0, 52);
    g.restore(); g.textAlign = 'left';
  }
  function stepLabel(g, n, txt, x, y, k) {
    if (k <= 0) return;
    g.save(); g.translate(x, y); g.scale(k, k);
    g.font = '600 12px Segoe UI'; const w = g.measureText(txt).width + 30;
    g.fillStyle = '#fbf7ef'; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.roundRect(-w / 2, -11, w, 22, 11); g.fill(); g.stroke();
    g.fillStyle = C.coral; g.beginPath(); g.arc(-w / 2 + 11, 0, 7, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.font = '700 9px Segoe UI'; g.textAlign = 'center'; g.fillText(String(n), -w / 2 + 11, 3.2);
    g.fillStyle = INK; g.font = '600 12px Segoe UI'; g.textAlign = 'left'; g.fillText(txt, -w / 2 + 22, 4.2);
    g.restore();
  }
  function drawShop(g, lt, k) {
    if (k <= 0) return;
    g.save(); g.translate(82, 300); g.scale(1, k); g.translate(-82, -300);
    g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 3;
    g.fillStyle = '#fbf7ef'; g.beginPath(); g.roundRect(40, 214, 84, 86, [0, 0, 4, 4]); g.fill(); g.stroke();
    g.fillStyle = C.cyan; g.beginPath(); g.roundRect(50, 240, 30, 26, 4); g.fill(); g.stroke();
    g.fillStyle = C.coral; g.beginPath(); g.roundRect(90, 252, 24, 48, [12, 12, 0, 0]); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.roundRect(48, 172, 68, 22, 5); g.fill();
    g.fillStyle = C.paper; g.font = '700 12px Bahnschrift'; g.textAlign = 'center'; g.fillText('SHOP', 82, 188);
    g.beginPath(); g.moveTo(32, 196); g.lineTo(132, 196); g.lineTo(132, 216); zigLine(g, 132, 216, 32, 216, SHOP_STRIPES, -4); g.closePath();
    g.save(); g.clip();
    const sw = 100 / SHOP_STRIPES;
    for (let i = 0; i < SHOP_STRIPES; i++) {
      const u = ease.back(seg(lt, 0.3 + i * 0.07, 0.6 + i * 0.07));
      g.fillStyle = i % 2 ? '#fbf7ef' : C.coral; g.fillRect(32 + i * sw, 196, sw + 0.5, 32 * u);
    }
    g.restore(); g.stroke();
    g.restore(); g.textAlign = 'left';
  }
  function drawHouse(st, lt, k) {
    const g = st.g, P = st.L.p;
    const draw = ease.inOut(seg(lt, 0.9, 1.8)), fill = seg(lt, 1.5, 1.9) * k;
    const u = seg(lt, 6.0, 6.7), sq = Math.sin(u * TAU) * (1 - u) * 0.08;
    for (let i = 1; i <= 3; i++) {
      const e = ease.out(seg(lt, 6.0 + i * 0.09, 6.9 + i * 0.09)), a = 1 - seg(lt, 6.5 + i * 0.12, 7.5 + i * 0.12);
      if (e <= 0 || a <= 0) continue;
      g.strokeStyle = i === 1 ? C.coral : i === 2 ? C.amber : C.cyan; g.globalAlpha = a; g.lineWidth = 2.5;
      offsetPoly(g, HOUSE, st.hn, 5, P.offset * i * e); g.stroke();
    }
    g.globalAlpha = 1;
    g.save(); g.translate(560, 300); g.scale((1 + sq * 0.6) * (0.4 + 0.6 * k), (1 - sq) * k); g.translate(-560, -300);
    if (fill > 0) {
      g.globalAlpha = fill;
      g.fillStyle = '#fbf7ef'; g.beginPath(); for (let i = 0; i < 5; i++) g.lineTo(HOUSE[2 * i], HOUSE[2 * i + 1]); g.closePath(); g.fill();
      g.save(); g.clip(); g.fillStyle = C.violet; g.fillRect(500, 180, 120, 58); g.restore();
      g.fillStyle = INK; g.beginPath(); g.roundRect(548, 262, 24, 38, [12, 12, 0, 0]); g.fill();
      g.fillStyle = C.amber; g.beginPath(); g.arc(560, 222, 9, 0, TAU); g.fill();
      g.globalAlpha = 1;
    }
    g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = 'round'; g.lineCap = 'round';
    trimPath(g, st.house, 0, draw * st.house.len);
    g.restore();
  }
  function drawHub(st, lt, k) {
    if (k <= 0) return;
    const g = st.g, n = Math.round(st.L.p.copies), x = st.hub[0], y = st.hub[1];
    const rot = -0.6 * (1 - ease.out(seg(lt, 2.0, 2.8))) + TAU / n * ease.back(seg(lt, 4.1, 4.5));
    for (let i = 0; i < 3; i++) {
      const e = ease.out(seg(lt, 4.05 + i * 0.08, 4.75 + i * 0.08)), a = (1 - e) * (e > 0 ? 1 : 0);
      if (a <= 0) continue;
      g.strokeStyle = `rgba(255,90,54,${a})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 30 + e * (16 + i * 12), 0, TAU); g.stroke();
    }
    g.save(); g.translate(x, y); g.scale(k, k);
    g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 4;
    for (let i = 0; i < n; i++) {
      const u = ease.back(seg(lt, 2.05 + i * 0.035, 2.35 + i * 0.035)), a = rot + i / n * TAU;
      if (u <= 0) continue;
      g.beginPath(); g.moveTo(Math.cos(a) * 36, Math.sin(a) * 36); g.lineTo(Math.cos(a) * (36 + 9 * u), Math.sin(a) * (36 + 9 * u)); g.stroke();
    }
    g.fillStyle = '#fbf7ef'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 27, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = C.cyan; g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.fill();
    g.strokeStyle = INK; g.lineWidth = 2.5; g.rotate(rot * 0.5);
    for (let s = 0; s < 2; s++) {
      g.beginPath(); g.arc(0, 0, 9, s * Math.PI + 0.3, s * Math.PI + 2.6); g.stroke();
      const a = s * Math.PI + 2.6, ax = Math.cos(a) * 9, ay = Math.sin(a) * 9;
      g.beginPath(); g.moveTo(ax + 4, ay - 3); g.lineTo(ax, ay); g.lineTo(ax + 1, ay + 5); g.stroke();
    }
    g.restore();
  }
  function drawParcel(st, lt, D, D0) {
    const g = st.g, A = st.A, sc = ease.back(seg(lt, 2.45, 2.75)) * (1 - ease.inExpo(seg(lt, 5.75, 6.05)));
    if (sc <= 0) return;
    const p = D <= A.len ? pointAt(A, D, st.o) : pointAt(st.B, D - A.len, st.o);
    const p0 = D0 <= A.len ? pointAt(A, D0, st.o2) : pointAt(st.B, D0 - A.len, st.o2);
    const vx = p[0] - p0[0], vy = p[1] - p0[1], sp = Math.hypot(vx, vy), ang = Math.atan2(vy, vx), sq = Math.min(0.35, sp * 0.05);
    g.save(); g.translate(p[0], p[1] - 4); g.rotate(vx * 0.03);
    g.rotate(ang); g.scale(sc * (1 + sq), sc * (1 - sq * 0.5)); g.rotate(-ang);
    g.fillStyle = 'rgba(29,27,58,0.25)'; g.beginPath(); g.ellipse(0, 14, 14, 4, 0, 0, TAU); g.fill();
    g.fillStyle = C.amber; g.strokeStyle = INK; g.lineWidth = 2.5; g.lineJoin = 'round';
    g.beginPath(); g.roundRect(-14, -12, 28, 23, 3); g.fill(); g.stroke();
    g.fillStyle = '#d98a10'; g.fillRect(-3, -10.5, 6, 20);
    g.beginPath(); g.moveTo(-14, -5); g.lineTo(14, -5); g.stroke();
    g.restore();
  }
  function drawBadge(st, lt, out) {
    const g = st.g, P = st.L.p, k = ease.back(seg(lt, 6.35, 6.85)) * (1 - out);
    if (k <= 0) return;
    const x = 578, y = 74;
    for (let i = 0; i < 3; i++) {
      const e = ease.out(seg(lt, 6.5 + i * 0.09, 7.3 + i * 0.09)), a = (1 - seg(lt, 6.9 + i * 0.09, 7.7 + i * 0.09)) * (e > 0 ? 1 : 0);
      if (a > 0) { g.strokeStyle = `rgba(255,90,54,${a})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 34 * (1 + 0.32 * (i + 1) * e), 0, TAU); g.stroke(); }
    }
    g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = C.coral; g.strokeStyle = C.coral; g.lineWidth = 5; g.lineJoin = 'round';
    zigCircle(g, 30, P.ridges, 4.5, (lt - 6.35) * 0.35 - (1 - k) * 1.4); g.fill(); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round';
    trimPath(g, st.check, 0, ease.out(seg(lt, 6.75, 7.15)) * st.check.len);
    g.restore();
    maskedText(g, 'Delivered', 536, 81, ease.out(seg(lt, 6.7, 7.1)) * (1 - out), '700 18px Bahnschrift', INK, true);
  }
  function drawChips(st, lt) {
    const g = st.g;
    g.font = '600 11px Segoe UI'; g.textAlign = 'left';
    if (!st.chipW) st.chipW = CHIPS.map(s => g.measureText(s).width + 28);
    let x = 22;
    for (let i = 0; i < CHIPS.length; i++) {
      let a = 0;
      for (let j = 0; j < CHIP_ON.length; j++) { const c = CHIP_ON[j]; if (c[0] === i) a = Math.max(a, Math.min(seg(lt, c[1], c[1] + 0.2), 1 - seg(lt, c[2] - 0.25, c[2]))); }
      const w = st.chipW[i];
      g.fillStyle = `rgba(29,27,58,${0.07 + a * 0.93})`; g.beginPath(); g.roundRect(x, 323, w, 22, 11); g.fill();
      g.fillStyle = C.coral; g.beginPath(); g.arc(x + 11, 334, 3.5 * (0.4 + 0.6 * a), 0, TAU); g.fill();
      g.fillStyle = `rgba(29,27,58,${0.6 * (1 - a)})`; g.fillText(CHIPS[i], x + 19, 338);
      g.fillStyle = `rgba(244,239,230,${a})`; g.fillText(CHIPS[i], x + 19, 338);
      x += w + 6;
    }
  }
  function parcelDist(st, lt) {
    const a = st.A.len;
    if (lt < 4.0) return ease.inOut(seg(lt, 2.7, 4.0)) * a;
    if (lt < 4.6) return a;
    return a + ease.inOut(seg(lt, 4.6, 6.0)) * st.B.len;
  }
  function shapeFrame(st, t, dt) {
    const g = st.g, P = st.L.p, lt = t % 10, out = ease.inOut(seg(lt, 8.6, 9.5));
    hubStep(st, dt);
    buildRoute(st, P.radius * ease.inOut(seg(lt, 1.5, 2.6)));
    const total = st.A.len + st.B.len, D = parcelDist(st, lt), D0 = parcelDist(st, Math.max(0, lt - 1 / 60));
    const tailK = (lt < 4.3 ? 1 - ease.out(seg(lt, 4.0, 4.3)) : ease.out(seg(lt, 4.6, 5.0))) * (1 - seg(lt, 6.0, 6.45));
    g.drawImage(st.bg, 0, 0);
    g.textAlign = 'left';
    const tk = ease.out(seg(lt, 0, 0.6)) * (1 - ease.inOut(seg(lt, 8.8, 9.3)));
    maskedText(g, 'EXPLAINER', 24, 34, tk, '700 11px Segoe UI', C.coral);
    maskedText(g, 'How a parcel gets to you', 24, 58, ease.out(seg(lt, 0.1, 0.7)) * (1 - ease.inOut(seg(lt, 8.75, 9.25))), '600 21px Bahnschrift', INK);
    drawRoute(st, out * total, ease.inOut(seg(lt, 1.1, 2.5)) * total, P.trail / 100 * total * tailK, D);
    drawProgress(g, D, total, ease.back(seg(lt, 2.3, 2.7)) * (1 - ease.inOut(seg(lt, 8.65, 9.05))));
    const shopK = ease.back(seg(lt, 0.15, 0.6)) * (1 - ease.inOut(seg(lt, 8.7, 9.15)));
    drawShop(g, lt, shopK);
    drawHub(st, lt, ease.back(seg(lt, 1.9, 2.3)) * (1 - ease.inOut(seg(lt, 8.8, 9.2))));
    drawParcel(st, lt, D, D0);
    drawHouse(st, lt, 1 - ease.inOut(seg(lt, 8.9, 9.35)));
    drawBadge(st, lt, ease.inOut(seg(lt, 8.6, 8.95)));
    stepLabel(g, 1, 'Packed', 82, 154, ease.back(seg(lt, 0.7, 1.0)) * (1 - ease.inOut(seg(lt, 8.6, 8.9))));
    stepLabel(g, 2, 'Sorted', st.hub[0] + 74, st.hub[1] - 40, ease.back(seg(lt, 4.1, 4.4)) * (1 - ease.inOut(seg(lt, 8.6, 8.9))));
    if (st.aim && lt > 2.3 && lt < 8.6) { g.strokeStyle = 'rgba(29,27,58,0.35)'; g.lineWidth = 1; g.setLineDash([3, 4]); g.beginPath(); g.arc(st.hub[0], st.hub[1], 52, 0, TAU); g.stroke(); g.setLineDash([]); }
    drawChips(st, lt);
  }

  EX.add({
    cat: 'mg', id: 'mg3-shapeops', title: 'Shape layer operators explainer', aka: 'After Effects shape layers, trim paths, repeater, offset paths, zig zag, round corners, explainer animation, journey line',
    tool: 'Canvas 2D (path operators: trim, round corners, repeater, offset, zig zag)', runs: 'CPU',
    notice: 'A whole explainer built from the five shape layer operators of After Effects, rebuilt as small path functions. Trim paths draws the route, the house and the check mark and gives the parcel its trail, round corners turns the sharp route into curves, a repeater makes the awning stripes, the hub ticks and the pulse rings, offset paths grows outlines from the house, and zig zag cuts the awning scallops and the badge. The chips at the bottom light up for each operator in use. Move the pointer to drag the sorting hub: the route is rebuilt every frame.',
    use: 'explainer videos, onboarding and delivery tracking animations, infographics, learning what each shape operator does',
    params: [
      { key: 'radius', label: 'Round corners', min: 0, max: 60, step: 1, value: 30, unit: ' px' },
      { key: 'copies', label: 'Repeater copies', min: 4, max: 24, step: 1, value: 12 },
      { key: 'offset', label: 'Offset paths', min: 2, max: 18, step: 1, value: 8, unit: ' px' },
      { key: 'ridges', label: 'Zig zag ridges', min: 6, max: 24, step: 1, value: 14 },
      { key: 'trail', label: 'Trail length', min: 4, max: 50, step: 1, value: 22, unit: '%' },
    ],
    prompt: 'Flat explainer "How a parcel gets to you" on warm paper with a faint dot grid, built only from After Effects style shape layer operators recreated in Canvas 2D: a shop whose awning stripes drop in from a repeater with a zig zag scalloped edge, a navy route with a dashed centre line drawn on with trim paths while round corners grow to {radius}, a sorting hub with {copies} radial repeater ticks that click one step round as the parcel passes and three repeater pulse rings, an amber parcel that rides the route with squash along its velocity and a coral trim-path trail {trail} of the route long, the house drawn on with trim paths then three offset path outlines {offset} apart pulsing out on arrival, and a coral zig zag badge with {ridges} ridges and a trim-path check mark; chips at the bottom light up for each operator in use; the pointer drags the hub and the route rebuilds every frame; 10 s loop with overshoot entrances and a trim-start wipe out.',
    setup(cv, L) { const st = shapeInit(cv, L); return (t, dt) => shapeFrame(st, t, dt); },
  });
  const INK2 = '#1b1512', CREAM2 = '#fbf4e4', BLUSH = '#e0674c';
  const GLOVE = [[14, 0, 12, 11], [25, -7, 6, 5], [28, 0, 6, 5], [25, 7, 6, 5], [9, -11, 5.5, 4.5]];
  const limb = () => ({ sx: 0, sy: 0, ex: 0, ey: 0, d: 0, len: 0, R: 0, cx: 0, cy: 0, a0: 0, a1: 0, ccw: false, ta: 0 });

  function filmBg() {
    const c = layer(), g = c.getContext('2d');
    g.fillStyle = '#efe3c8'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(120,84,40,0.08)';
    for (let y = 0; y < 300; y += 24) for (let x = (y / 24) % 2 ? 12 : 0; x < W + 12; x += 24) { g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x + 4, y); g.lineTo(x, y + 4); g.lineTo(x - 4, y); g.fill(); }
    g.fillStyle = '#dfcca5'; g.fillRect(0, 300, W, 60);
    g.strokeStyle = 'rgba(27,21,18,0.16)'; g.lineWidth = 1;
    for (let i = 1; i < 6; i++) { const y = 300 + i * i * 2.2; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = INK2; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 300); g.lineTo(W, 300); g.stroke();
    const s = g.createRadialGradient(320, 230, 10, 320, 230, 260); s.addColorStop(0, 'rgba(255,251,238,0.75)'); s.addColorStop(1, 'rgba(255,251,238,0)'); g.fillStyle = s; g.fillRect(0, 0, W, H);
    const v = g.createRadialGradient(320, 180, 170, 320, 180, 390); v.addColorStop(0, 'rgba(46,28,12,0)'); v.addColorStop(0.7, 'rgba(46,28,12,0.3)'); v.addColorStop(1, 'rgba(20,12,6,0.9)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    return c;
  }
  function grainLayer(seed) {
    const c = layer(), g = c.getContext('2d'), r = EX.rng(seed * 977 + 13);
    g.fillStyle = 'rgba(30,20,10,0.2)';
    for (let i = 0; i < 900; i++) { const s = r() * 1.6 + 0.5; g.fillRect(r() * W, r() * H, s, s); }
    g.fillStyle = 'rgba(255,250,236,0.28)';
    for (let i = 0; i < 700; i++) { const s = r() * 1.4 + 0.4; g.fillRect(r() * W, r() * H, s, s); }
    g.strokeStyle = 'rgba(30,20,10,0.4)'; g.lineWidth = 1;
    const x = r() * W, y = r() * H;
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 14, y + 4, x - 6, y + 14, x + 8, y + 24); g.stroke();
    return c;
  }
  function hoseSolve(o, sx, sy, ex, ey, len, bend) {
    const dx = ex - sx, dy = ey - sy, d = Math.hypot(dx, dy);
    o.sx = sx; o.sy = sy; o.ex = ex; o.ey = ey; o.d = d; o.len = len;
    if (d >= len - 0.5 || d < 0.01) { o.R = 0; o.ta = Math.atan2(dy, dx); return o; }
    const k = d / len;
    let lo = 1e-4, hi = Math.PI - 1e-4;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (Math.sin(m) / m > k) lo = m; else hi = m; }
    const h = (lo + hi) / 2, R = len / (2 * h), nx = -dy / d * bend, ny = dx / d * bend, off = R * Math.cos(h);
    o.R = R; o.cx = (sx + ex) / 2 - nx * off; o.cy = (sy + ey) / 2 - ny * off;
    o.a0 = Math.atan2(sy - o.cy, sx - o.cx); o.a1 = Math.atan2(ey - o.cy, ex - o.cx);
    const span = ((o.a1 - o.a0) % TAU + TAU) % TAU, apex = ((Math.atan2(ny, nx) - o.a0) % TAU + TAU) % TAU;
    o.ccw = apex > span;
    o.ta = o.a1 + (o.ccw ? -Math.PI / 2 : Math.PI / 2);
    return o;
  }
  function strokeHose(g, o, w) {
    g.beginPath();
    if (o.R > 0) { g.lineWidth = w; g.arc(o.cx, o.cy, o.R, o.a0, o.a1, o.ccw); }
    else { g.lineWidth = w * Math.max(0.4, Math.min(1, Math.sqrt(o.len / Math.max(1, o.d)))); g.moveTo(o.sx, o.sy); g.lineTo(o.ex, o.ey); }
    g.stroke();
  }
  function drawGlove(g, x, y, ang, side) {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(1, side);
    g.fillStyle = INK2;
    for (let i = 0; i < GLOVE.length; i++) { const q = GLOVE[i]; g.beginPath(); g.ellipse(q[0], q[1], q[2] + 2.6, q[3] + 2.6, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#fffdf6';
    for (let i = 0; i < GLOVE.length; i++) { const q = GLOVE[i]; g.beginPath(); g.ellipse(q[0], q[1], q[2], q[3], 0, 0, TAU); g.fill(); }
    g.strokeStyle = INK2; g.lineWidth = 2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(20, -3.5); g.lineTo(25, -3.5); g.moveTo(20, 3.5); g.lineTo(25, 3.5); g.stroke();
    g.fillStyle = '#fffdf6'; g.lineWidth = 2.4; g.beginPath(); g.roundRect(-4, -10, 9, 20, 4); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(0.5, -7); g.lineTo(0.5, 7); g.stroke();
    g.restore();
  }
  function drawShoe(g, x, y, side, ang) {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(side, 1);
    g.fillStyle = INK2; g.beginPath(); g.ellipse(11, 0, 23, 12, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,248,230,0.8)'; g.beginPath(); g.ellipse(18, -5, 7, 3, -0.25, 0, TAU); g.fill();
    g.restore();
  }
  function bodyPt(b, lx, ly, o) {
    const x = lx * b.sx, y = ly * b.sy, c = Math.cos(b.rot), s = Math.sin(b.rot);
    o[0] = b.x + x * c - y * s; o[1] = b.y + x * s + y * c;
    return o;
  }
  function drawFace(g, st, b, tq) {
    const lx = st.look[0], ly = st.look[1], blink = (tq % 3.4) < 0.13 ? 0.12 : 1, open = b.dn;
    for (let s = -1; s <= 1; s += 2) {
      const ex = s * 15 + lx * 5, ey = -28 + ly * 4;
      g.fillStyle = INK2; g.beginPath(); g.ellipse(ex, ey, 8, 15 * blink, 0, 0, TAU); g.fill();
      if (blink > 0.5) { const px = ex + 1 + lx * 2, py = ey - 3 + ly * 3; g.fillStyle = CREAM2; g.beginPath(); g.moveTo(px, py); g.arc(px, py, 7.5, -1.85, -0.95); g.closePath(); g.fill(); }
    }
    g.fillStyle = 'rgba(224,103,76,0.45)';
    for (let s = -1; s <= 1; s += 2) { g.beginPath(); g.ellipse(s * 33, -2, 9, 5.5, 0, 0, TAU); g.fill(); }
    g.fillStyle = INK2; g.beginPath(); g.moveTo(-23, 2); g.quadraticCurveTo(0, 18 + open * 16, 23, 2); g.quadraticCurveTo(0, 9, -23, 2); g.fill();
    g.save(); g.clip(); g.fillStyle = BLUSH; g.beginPath(); g.ellipse(4, 14 + open * 9, 10, 6, 0, 0, TAU); g.fill(); g.restore();
    g.strokeStyle = INK2; g.lineWidth = 2.5; g.lineCap = 'round';
    for (let s = -1; s <= 1; s += 2) { g.beginPath(); g.arc(s * 25, 1, 4, s < 0 ? -0.4 : Math.PI - 1.2, s < 0 ? 1.2 : Math.PI + 0.4); g.stroke(); }
    g.fillStyle = INK2; g.beginPath(); g.ellipse(lx * 6, -6 + ly * 3, 7.5, 5.5, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,248,230,0.8)'; g.beginPath(); g.ellipse(lx * 6 - 2.5, -8 + ly * 3, 2.5, 1.6, 0, 0, TAU); g.fill();
  }
  function drawBean(g, st, b, tq) {
    g.save(); g.translate(b.x, b.y); g.rotate(b.rot); g.scale(b.sx, b.sy);
    g.lineWidth = 4; g.strokeStyle = INK2; g.fillStyle = CREAM2;
    g.beginPath(); g.ellipse(0, 0, 54, 70, 0, 0, TAU); g.fill();
    g.save(); g.clip(); g.fillStyle = INK2; g.fillRect(-60, 40, 120, 40); g.restore();
    g.stroke();
    drawFace(g, st, b, tq);
    g.save(); g.translate(0, 24); g.rotate(b.tie);
    g.fillStyle = BLUSH; g.lineWidth = 2.5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-17, -10); g.lineTo(-15, 10); g.closePath(); g.moveTo(0, 0); g.lineTo(17, -10); g.lineTo(15, 10); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(0, 0, 4.5, 5.5, 0, 0, TAU); g.fill(); g.stroke();
    g.restore();
    g.translate(6, -63 + (st.hatY - b.y) / b.sy); g.rotate(-0.2 + b.hatTilt);
    g.fillStyle = INK2; g.beginPath(); g.ellipse(0, 0, 36, 7, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(0, -2, 24, 27, 0, Math.PI, TAU); g.fill();
    g.fillStyle = BLUSH; g.fillRect(-23.5, -10, 47, 6);
    g.fillStyle = 'rgba(255,248,230,0.55)'; g.beginPath(); g.ellipse(-10, -19, 4, 8, 0.5, 0, TAU); g.fill();
    g.restore();
  }
  function hosePose(st, tq, dt) {
    const P = st.L.p, b = st.b, p = tq * P.bpm / 60, f = p - Math.floor(p), dn = Math.pow((Math.cos(f * TAU) + 1) / 2, 1.6), sw = Math.sin(p * Math.PI);
    b.p = p; b.dn = dn;
    b.x = 320 + sw * 18; b.y = 172 + dn * 20; b.rot = sw * 0.08;
    b.sx = 1 + P.squash * dn; b.sy = 1 - P.squash * dn * 0.85;
    b.tie = Math.sin(p * Math.PI - 0.8) * 0.25; b.hatTilt = Math.sin(p * Math.PI - 1.1) * 0.12;
    for (let i = 0; i < 6; i++) { const h = dt / 6; st.hatV += (260 * (b.y - st.hatY) - 9 * st.hatV) * h; st.hatY += st.hatV * h; }
    const aim = st.aim, k = Math.min(1, dt * 8);
    st.reach += ((aim ? 1 : 0) - st.reach) * k;
    if (aim) { st.hand[0] = aim[0]; st.hand[1] = aim[1]; }
    const lx = aim ? Math.max(-1, Math.min(1, (aim[0] - b.x) / 160)) : Math.sin(tq * 0.9) * 0.5, ly = aim ? Math.max(-1, Math.min(1, (aim[1] - b.y + 30) / 120)) : -0.2;
    st.look[0] += (lx - st.look[0]) * k; st.look[1] += (ly - st.look[1]) * k;
  }
  function hoseLimbs(st) {
    const P = st.L.p, b = st.b, o = st.tmp, len = P.hose, p = b.p, f = p - Math.floor(p), odd = Math.floor(p) % 2;
    for (let s = -1; s <= 1; s += 2) {
      bodyPt(b, s * 22, 58, o);
      const kick = (odd ? s > 0 : s < 0) ? Math.sin(f * Math.PI) : 0;
      st.kick[s < 0 ? 0 : 1] = kick;
      hoseSolve(st.limbs[s < 0 ? 0 : 1], o[0], o[1], 320 + s * (46 + kick * 24), 289 - kick * 38, len * 0.82, -s);
    }
    for (let s = -1; s <= 1; s += 2) {
      bodyPt(b, s * 47, 6, o);
      const ph = p * Math.PI + (s > 0 ? Math.PI : 0);
      let hx = o[0] + s * (40 + 12 * Math.cos(ph)), hy = o[1] + 8 - 44 * Math.sin(ph);
      if (s > 0 && st.reach > 0.01) { hx = lerp(hx, st.hand[0], st.reach); hy = lerp(hy, st.hand[1], st.reach); }
      hoseSolve(st.limbs[s < 0 ? 2 : 3], o[0], o[1], hx, hy, len, s);
    }
  }
  function drawRig(g, st) {
    g.save(); g.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) {
      const o = st.limbs[i];
      g.setLineDash([4, 4]); g.strokeStyle = 'rgba(27,21,18,0.55)'; g.beginPath(); g.moveTo(o.sx, o.sy); g.lineTo(o.ex, o.ey); g.stroke();
      if (o.R > 0 && o.R < 500) {
        g.strokeStyle = 'rgba(200,70,40,0.6)'; g.beginPath(); g.arc(o.cx, o.cy, o.R, 0, TAU); g.stroke();
        g.setLineDash([]); g.beginPath(); g.moveTo(o.cx, o.cy); g.lineTo(o.sx, o.sy); g.moveTo(o.cx, o.cy); g.lineTo(o.ex, o.ey); g.stroke();
        g.fillStyle = BLUSH; g.beginPath(); g.arc(o.cx, o.cy, 3, 0, TAU); g.fill();
      }
      g.setLineDash([]); g.fillStyle = '#fffdf6'; g.strokeStyle = INK2;
      for (let e = 0; e < 2; e++) { g.beginPath(); g.arc(e ? o.ex : o.sx, e ? o.ey : o.sy, 4, 0, TAU); g.fill(); g.stroke(); }
    }
    const a = st.limbs[3];
    g.fillStyle = INK2; g.font = '600 12px Segoe UI'; g.textAlign = 'left';
    g.fillText('length ' + Math.round(a.len) + ' px (fixed)', 440, 40); g.fillText('chord ' + Math.round(a.d) + ' px', 440, 56);
    g.fillText(a.R > 0 ? 'radius ' + Math.round(a.R) + ' px' : 'stretched: thinner line', 440, 72);
    g.font = '12px Segoe UI'; g.fillText('Every limb is one circular arc of fixed length: solve sin(h) / h = chord / length.', 24, 342);
    g.restore();
  }
  function hoseInit(cv, L) {
    const st = { g: cv.getContext('2d'), L, bg: filmBg(), grain: [grainLayer(1), grainLayer(2), grainLayer(3)], limbs: [limb(), limb(), limb(), limb()], tmp: new Float32Array(2), kick: new Float32Array(2), b: { x: 320, y: 180, rot: 0, sx: 1, sy: 1, p: 0, dn: 0, tie: 0, hatTilt: 0 }, hatY: 180, hatV: 0, aim: null, reach: 0, hand: [420, 160], look: [0, 0], last: -1 };
    cv.onpointermove = e => { st.aim = toStage(cv, e); };
    cv.onpointerleave = () => { st.aim = null; };
    return st;
  }
  function hoseFrame(st, t) {
    const step = 1 / st.L.p.fps, n = Math.floor(t / step);
    if (n === st.last) return;
    const dt = st.last < 0 ? step : Math.min(0.2, Math.max(0, n - st.last) * step);
    st.last = n;
    const g = st.g, b = st.b, tq = n * step;
    hosePose(st, tq, dt); hoseLimbs(st);
    g.fillStyle = '#140c06'; g.fillRect(0, 0, W, H);
    g.setTransform(1, 0, 0, 1, (hash(n * 3) - 0.5) * 1.6, (hash(n * 3 + 1) - 0.5) * 1.6);
    g.drawImage(st.bg, 0, 0);
    g.fillStyle = 'rgba(40,24,10,0.28)'; g.beginPath(); g.ellipse(b.x, 302, 92 - b.dn * 6, 10, 0, 0, TAU); g.fill();
    g.strokeStyle = INK2; g.lineCap = 'round';
    strokeHose(g, st.limbs[0], 7.5); strokeHose(g, st.limbs[1], 7.5);
    for (let i = 0; i < 2; i++) { const o = st.limbs[i], s = i ? 1 : -1; drawShoe(g, o.ex, o.ey, s, -s * st.kick[i] * 0.45); }
    drawBean(g, st, b, tq);
    g.strokeStyle = INK2; g.lineCap = 'round';
    strokeHose(g, st.limbs[2], 7); strokeHose(g, st.limbs[3], 7);
    drawGlove(g, st.limbs[2].ex, st.limbs[2].ey, st.limbs[2].ta, -1); drawGlove(g, st.limbs[3].ex, st.limbs[3].ey, st.limbs[3].ta, 1);
    if (st.L.rig) drawRig(g, st);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(st.grain[n % 3], 0, 0);
    if (hash(n * 7 + 2) < 0.22) { g.strokeStyle = 'rgba(30,20,10,0.3)'; g.lineWidth = 1; const x = hash(n * 11) * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 3, H); g.stroke(); }
    g.fillStyle = `rgba(30,18,8,${(hash(n * 5) * 0.08).toFixed(3)})`; g.fillRect(0, 0, W, H);
  }

  EX.add({
    cat: 'mg', id: 'mg3-rubberhose', title: 'Rubber hose limbs', aka: 'rubber hose animation, Rubberhose rig, 1930s cartoon, noodle limbs, constant-length arc, bendy limbs',
    tool: 'Canvas 2D (constant-length arc solved by bisection, stepped time)', runs: 'CPU',
    notice: 'Arms and legs have no elbows or knees. Each limb is one circular arc of fixed length through two points, so moving the hand or the hip only changes how much the hose bends: solve sin(h) / h = chord / length for the half angle h and the circle follows. When the body squashes on the downbeat the legs bow out, and when a hand is pulled past the hose length the line gets thinner instead of longer. Move the pointer and the right hand reaches for it; Show rig draws every circle and chord.',
    use: 'retro cartoon spots, mascots, character explainers, bouncy loops, learning the Rubberhose style without a plugin',
    params: [
      { key: 'hose', label: 'Hose length', min: 60, max: 130, step: 1, value: 84, unit: ' px' },
      { key: 'bpm', label: 'Tempo', min: 70, max: 160, step: 2, value: 104, unit: ' bpm' },
      { key: 'squash', label: 'Squash', min: 0, max: 0.3, step: 0.01, value: 0.14 },
      { key: 'fps', label: 'Frame rate', min: 8, max: 60, step: 4, value: 24, unit: ' fps' },
    ],
    controls: [{ label: 'Character', on: true, fn: L => { L.rig = false; } }, { label: 'Show rig', fn: L => { L.rig = true; } }],
    prompt: '1930s rubber hose cartoon on aged cream paper with diamond wallpaper, film grain, gate weave, flicker and scratches: a bean-shaped character with pie-cut eyes, rosy cheeks, a coral bow tie, a bowler hat on a bouncy spring, white four-finger gloves and big black shoes dances a Charleston at {bpm}; every arm and leg is a hose {hose} long drawn as one circular arc through its two ends (solve sin(h) / h = chord / length by bisection), so the legs bow out when the body squashes by {squash} on the downbeat and the line thins when a limb is stretched past its length; the right hand reaches for the cursor and the eyes follow it; drawn on held frames at {fps}, with a rig view that shows each circle and chord.',
    setup(cv, L) { const st = hoseInit(cv, L); return t => hoseFrame(st, t); },
  });
  const INK3 = '#170f24', FLASH = '#fff1c9';
  const TONES = [
    [['#c8321f', '#c8321f'], ['#ff8a1c', '#ff8a1c'], [FLASH, FLASH]],
    [['#382c58', '#6b3352'], ['#7a6ca0', '#d0684f'], ['#cdc3e6', '#ffc46a']],
    [['#55394a', '#8a4632'], ['#a07c72', '#e0924f'], ['#d8c0ae', '#ffd28c']],
  ];
  const WARM_STEPS = 6;
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const RAMP = TONES.map(k => k.map(([a, b]) => { const A = hex(a), B = hex(b); return [...Array(WARM_STEPS).keys()].map(i => { const u = i / (WARM_STEPS - 1); return `rgb(${A.map((v, j) => Math.round(lerp(v, B[j], u))).join(',')})`; }); }));
  const SKY = ['#1d1b3a', '#29244e', '#3b2c62', '#573472', '#833f74', '#b44f6a', '#e0704f'];

  function desertBg() {
    const c = layer(), g = c.getContext('2d'), r = EX.rng(41);
    g.fillStyle = SKY[SKY.length - 1]; g.fillRect(0, 0, W, H);
    for (let i = 0; i < SKY.length; i++) { g.fillStyle = SKY[i]; g.fillRect(0, i * 38 - (i ? 6 * i : 0), W, 60); }
    g.fillStyle = 'rgba(244,239,230,0.7)';
    for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * 110, s = r() < 0.2 ? 2 : 1; g.fillRect(x, y, s, s); }
    g.fillStyle = '#ffb020'; g.beginPath(); g.arc(468, 246, 58, 0, TAU); g.fill();
    g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(468, 246, 40, 0, TAU); g.fill();
    g.fillStyle = '#4a2a5a'; g.beginPath(); g.moveTo(0, 262); g.lineTo(0, 206); g.lineTo(30, 206); g.lineTo(44, 196); g.lineTo(150, 196); g.lineTo(166, 214); g.lineTo(206, 220); g.lineTo(232, 262); g.fill();
    g.beginPath(); g.moveTo(380, 262); g.lineTo(404, 228); g.lineTo(436, 226); g.lineTo(446, 216); g.lineTo(520, 216); g.lineTo(540, 236); g.lineTo(600, 238); g.lineTo(618, 226); g.lineTo(W, 226); g.lineTo(W, 262); g.fill();
    g.fillStyle = '#6a3a68'; g.fillRect(44, 196, 106, 4); g.fillRect(446, 216, 74, 4); g.fillRect(618, 226, 22, 3);
    g.fillStyle = '#2a1c3c'; g.fillRect(0, 262, W, H - 262);
    g.fillStyle = '#33224a';
    for (let i = 0; i < 7; i++) { const y = 266 + i * i * 2.1 + i * 4; g.fillRect(0, y, W, 2 + i * 0.6); }
    cactus(g, 88, 318, 1.15); cactus(g, 586, 300, 0.85); cactus(g, 262, 270, 0.45);
    return c;
  }
  function cactus(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = '#140c20';
    g.beginPath(); g.roundRect(-9, -78, 18, 80, 9); g.roundRect(-34, -52, 14, 30, 7); g.roundRect(20, -64, 14, 34, 7); g.roundRect(-34, -30, 30, 12, 6); g.roundRect(4, -40, 30, 12, 6); g.fill();
    g.fillStyle = 'rgba(224,112,79,0.55)'; g.fillRect(5, -72, 3, 64); g.fillRect(29, -58, 2, 24);
    g.restore();
  }
  function fxInit(cv, L) {
    const mk = n => [...Array(n)].map((_, i) => ({ on: false, id: i, born: 0 }));
    const fx = layer();
    const st = { g: cv.getContext('2d'), L, bg: desertBg(), fx, f: fx.getContext('2d'), rng: EX.rng(9), puffs: mk(110), rocks: mk(32), booms: mk(4), meteors: mk(3), aim: null, tq: 0, last: -1, nextAuto: 0.2 };
    cv.onpointermove = e => { st.aim = toStage(cv, e); };
    cv.onpointerleave = () => { st.aim = null; };
    cv.onpointerdown = e => { const p = toStage(cv, e); launch(st, p[0], p[1], st.tq); st.nextAuto = Math.max(st.nextAuto, st.tq + 3.4); };
    return st;
  }
  function slot(pool) {
    let best = pool[0];
    for (let i = 0; i < pool.length; i++) { const q = pool[i]; if (!q.on) { best = q; break; } if (q.born < best.born) best = q; }
    best.on = true;
    return best;
  }
  function launch(st, x, y, tq) {
    const m = slot(st.meteors), side = x < 320 ? -1 : 1;
    m.born = tq; m.dur = 0.5; m.x1 = Math.min(600, Math.max(40, x)); m.y1 = Math.min(326, Math.max(274, y));
    m.x0 = m.x1 + side * 240; m.y0 = -40;
  }
  function boom(st, x, y, tb) {
    const P = st.L.p, r = st.rng, s = 0.75 + (y - 274) / 52 * 0.4, b = slot(st.booms);
    b.x = x; b.y = y; b.s = s; b.born = tb;
    const add = (kind, px, py, vx, vy, rad, life, delay) => {
      const q = slot(st.puffs);
      q.kind = kind; q.x0 = px; q.y0 = py; q.vx = vx; q.vy = vy; q.r = rad; q.life = life; q.born = tb + delay; q.boom = b; q.ed = -Math.PI / 2 + (r() - 0.5) * 4.4; q.bj = (r() - 0.5) * 0.24;
    };
    for (let i = 0; i < 10; i++) add(0, x + (r() - 0.5) * 38 * s, y - 12 * s - r() * 30 * s, (r() - 0.5) * 80 * s, -(30 + r() * 80) * s, (18 + r() * 17) * s, 0.45 + r() * 0.4, r() * 0.06);
    for (let i = 0; i < P.count; i++) { const v = 60 + r() * 160; add(1, x + (r() - 0.5) * 40 * s, y - 16 * s, (r() - 0.5) * (30 + v * 0.7) * s, -v * s, (20 + r() * 20) * s, 1.9 + r() * 1.4, 0.05 + r() * 0.3); }
    for (let i = 0; i < 10; i++) { const d = i % 2 ? 1 : -1; add(2, x + d * r() * 14 * s, y - 3, d * (80 + r() * 190) * s, -r() * 18 * s, (8 + r() * 9) * s, 0.9 + r() * 0.7, 0.03); }
    for (let i = 0; i < 12; i++) {
      const q = slot(st.rocks), vy = -(180 + r() * 300) * s, yg = y + (r() - 0.3) * 14 * s;
      q.x0 = x + (r() - 0.5) * 20; q.y0 = y - 8; q.vx = (r() - 0.5) * 520 * s; q.vy = vy; q.born = tb; q.spin = (r() - 0.5) * 18; q.size = (3 + r() * 5) * s;
      q.tl = (-vy + Math.sqrt(vy * vy + 2 * 900 * Math.max(0, yg - q.y0))) / 900;
    }
  }
  function puffState(st, q, tq, n) {
    const P = st.L.p, a = tq - q.born, u = a / q.life;
    if (a < 0) return false;
    if (u >= 1) { q.on = false; return false; }
    const drag = q.kind === 2 ? 3.2 : q.kind === 1 ? 1.3 : 4, e = (1 - Math.exp(-drag * a)) / drag, rise = q.kind === 1 ? 24 : q.kind === 0 ? 12 : 3;
    const j = hash(q.id * 131 + n), wind = P.wind * (q.kind === 1 ? 1 : 0.35);
    q.cx = q.x0 + q.vx * e + wind * a + (j - 0.5) * 1.4; q.cy = q.y0 + q.vy * e - 0.5 * rise * a * a + (hash(q.id * 71 + n) - 0.5) * 1.4;
    let rr = q.r * (0.3 + 0.7 * ease.out(Math.min(1, a / (q.kind === 1 ? 0.5 : 0.14))));
    const bp = Math.min(0.9, Math.max(0.1, P.breakup / 100 + q.bj)), ee = q.kind === 0 ? 0 : seg(u, bp, 1);
    if (q.kind === 0) rr *= 1 - Math.pow(seg(u, 0.45, 1), 2); else rr *= (1 + 0.4 * u) * (1 - 0.7 * ee);
    q.rr = rr * (1 + (j - 0.5) * 0.07); q.e = ee;
    if (ee > 0.82) { q.on = false; return false; }
    const B = q.boom, fx = B.x - q.cx, fy = B.y - 22 * B.s - q.cy, fl = Math.hypot(fx, fy) || 1, w = q.kind === 0 ? 1 : 1 - seg(tq - B.born, 0.25, 1.3);
    let lx = lerp(-0.5, fx / fl, w), ly = lerp(-0.86, fy / fl, w); const ll = Math.hypot(lx, ly) || 1; lx /= ll; ly /= ll;
    q.lx = lx; q.ly = ly; q.warm = Math.round(w * (WARM_STEPS - 1));
    if (ee > 0) { const ca = Math.cos(q.ed), sa = Math.sin(q.ed); q.e1x = q.cx + ca * q.rr * (1 - 0.5 * ee); q.e1y = q.cy + sa * q.rr * (1 - 0.5 * ee); q.e1r = q.rr * (0.15 + 1.9 * ee); q.e2r = ee > 0.12 ? q.rr * 0.7 * (ee - 0.12) / 0.88 : 0; q.e2x = q.cx - Math.cos(q.ed + 1.3) * q.rr * 0.35; q.e2y = q.cy - Math.sin(q.ed + 1.3) * q.rr * 0.35; }
    return true;
  }
  function puffPass(st, kind, lw) {
    const g = st.f, ps = st.puffs, R = RAMP[kind];
    g.fillStyle = INK3; g.beginPath();
    for (let i = 0; i < ps.length; i++) { const q = ps[i]; if (q.vis && q.kind === kind) { g.moveTo(q.cx + q.rr + lw, q.cy); g.arc(q.cx, q.cy, q.rr + lw, 0, TAU); } }
    g.fill();
    for (let tone = 0; tone < 3; tone++) {
      const f = tone === 0 ? 1 : tone === 1 ? 0.8 : 0.46;
      for (let i = 0; i < ps.length; i++) {
        const q = ps[i];
        if (!q.vis || q.kind !== kind) continue;
        const r = q.rr * f, o = q.rr - r;
        g.fillStyle = R[tone][q.warm]; g.beginPath(); g.arc(q.cx + q.lx * o, q.cy + q.ly * o, r, 0, TAU); g.fill();
      }
    }
  }
  function erodePass(st, lw) {
    const g = st.f, ps = st.puffs;
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath();
    for (let i = 0; i < ps.length; i++) { const q = ps[i]; if (!q.vis || q.e <= 0) continue; g.moveTo(q.e1x + q.e1r, q.e1y); g.arc(q.e1x, q.e1y, q.e1r, 0, TAU); if (q.e2r > 0) { g.moveTo(q.e2x + q.e2r, q.e2y); g.arc(q.e2x, q.e2y, q.e2r, 0, TAU); } }
    g.fill();
    if (lw > 0) {
      g.globalCompositeOperation = 'source-atop'; g.strokeStyle = INK3; g.lineWidth = lw; g.beginPath();
      for (let i = 0; i < ps.length; i++) { const q = ps[i]; if (!q.vis || q.e <= 0) continue; const a = q.e1r + lw / 2; g.moveTo(q.e1x + a, q.e1y); g.arc(q.e1x, q.e1y, a, 0, TAU); if (q.e2r > 0) { const b = q.e2r + lw / 2; g.moveTo(q.e2x + b, q.e2y); g.arc(q.e2x, q.e2y, b, 0, TAU); } }
      g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  }
  function drawRocks(st, tq) {
    const g = st.g, rs = st.rocks;
    g.lineJoin = 'round';
    for (let i = 0; i < rs.length; i++) {
      const q = rs[i];
      if (!q.on) continue;
      const a = tq - q.born;
      if (a < 0) continue;
      if (a > q.tl + 0.8) { q.on = false; continue; }
      const aa = Math.min(a, q.tl), x = q.x0 + q.vx * aa, y = q.y0 + q.vy * aa + 450 * aa * aa;
      g.globalAlpha = 1 - seg(a, q.tl + 0.3, q.tl + 0.8);
      if (a < q.tl) { const b = Math.max(0, aa - 0.05); g.strokeStyle = 'rgba(255,241,201,0.55)'; g.lineWidth = q.size * 0.6; g.beginPath(); g.moveTo(q.x0 + q.vx * b, q.y0 + q.vy * b + 450 * b * b); g.lineTo(x, y); g.stroke(); }
      g.save(); g.translate(x, y); g.rotate(q.spin * aa);
      g.fillStyle = '#3a2547'; g.strokeStyle = INK3; g.lineWidth = 1.6; g.beginPath();
      for (let k = 0; k < 5; k++) { const an = k / 5 * TAU, rr = q.size * (0.7 + 0.5 * hash(q.id * 9 + k)); if (k) g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); else g.moveTo(rr, 0); }
      g.closePath(); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,196,106,0.7)'; g.fillRect(-q.size * 0.4, -q.size * 0.5, q.size * 0.5, q.size * 0.25);
      g.restore();
    }
    g.globalAlpha = 1;
  }
  function drawMeteors(st, tq) {
    const g = st.g, ms = st.meteors;
    for (let i = 0; i < ms.length; i++) {
      const m = ms[i];
      if (!m.on) continue;
      const u = (tq - m.born) / m.dur;
      if (u >= 1) { m.on = false; boom(st, m.x1, m.y1, tq); continue; }
      const k = u * u, x = lerp(m.x0, m.x1, k), y = lerp(m.y0, m.y1, k), dx = m.x1 - m.x0, dy = m.y1 - m.y0, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, tl = 60 + 120 * u;
      g.save(); g.translate(x, y); g.rotate(Math.atan2(uy, ux));
      g.strokeStyle = 'rgba(255,241,201,0.6)'; g.lineWidth = 1.5;
      for (let j = -1; j <= 1; j += 2) { g.beginPath(); g.moveTo(-tl * 0.3, j * 16); g.lineTo(-tl * 1.1, j * 16); g.stroke(); }
      g.fillStyle = C.coral; g.beginPath(); g.moveTo(8, 0); g.lineTo(-tl, -9); g.lineTo(-tl * 0.8, 0); g.lineTo(-tl, 9); g.closePath(); g.fill();
      g.fillStyle = C.amber; g.beginPath(); g.moveTo(6, 0); g.lineTo(-tl * 0.7, -5); g.lineTo(-tl * 0.7, 5); g.closePath(); g.fill();
      g.fillStyle = FLASH; g.strokeStyle = INK3; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fill(); g.stroke();
      g.restore();
    }
  }
  function drawBooms(st, tq, under) {
    const g = st.g, bs = st.booms;
    for (let i = 0; i < bs.length; i++) {
      const b = bs[i], a = tq - b.born;
      if (!b.on || a < 0) continue;
      if (a > 3.5) { b.on = false; continue; }
      if (under) {
        g.fillStyle = `rgba(10,5,16,${(0.55 * (1 - seg(a, 1.6, 3.4))).toFixed(3)})`; g.beginPath(); g.ellipse(b.x, b.y + 2, 48 * b.s, 9 * b.s, 0, 0, TAU); g.fill();
        if (a < 0.6) { const e = ease.out(a / 0.6), rx = (24 + 190 * e) * b.s; g.strokeStyle = FLASH; g.lineWidth = 6 * (1 - a / 0.6) * b.s; g.beginPath(); g.ellipse(b.x, b.y, rx, rx * 0.18, 0, 0, TAU); g.stroke(); }
      } else if (a < 0.55) {
        const gr = g.createRadialGradient(b.x, b.y - 20, 10, b.x, b.y - 20, 260 * b.s);
        gr.addColorStop(0, `rgba(255,176,32,${(0.55 * (1 - a / 0.55)).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,176,32,0)');
        g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
      }
    }
  }
  function impactFrame(st, tq, step) {
    const g = st.g, bs = st.booms;
    for (let i = 0; i < bs.length; i++) {
      const b = bs[i];
      if (!b.on) continue;
      const k = Math.round((tq - b.born) / step);
      if (k !== 0 && k !== 1) continue;
      g.fillStyle = k ? FLASH : INK3; g.fillRect(0, 0, W, H);
      g.fillStyle = k ? INK3 : FLASH; g.beginPath();
      for (let j = 0; j < 28; j++) { const an = j / 28 * TAU + b.id, rr = j % 2 ? 30 * b.s : (90 + 150 * hash(b.id * 31 + j + Math.round(b.born * 10))) * b.s; const x = b.x + Math.cos(an) * rr, y = b.y - 24 + Math.sin(an) * rr * 0.8; if (j) g.lineTo(x, y); else g.moveTo(x, y); }
      g.closePath(); g.fill();
      return;
    }
  }
  function fxFrame(st, t) {
    const P = st.L.p, step = 1 / P.fps, n = Math.floor(t / step);
    if (n === st.last) return;
    st.last = n;
    const tq = n * step, g = st.g, f = st.f, lw = P.line;
    st.tq = tq;
    if (tq >= st.nextAuto) { launch(st, 110 + st.rng() * 420, 276 + st.rng() * 48, tq); st.nextAuto = tq + 3.4; }
    g.drawImage(st.bg, 0, 0);
    drawBooms(st, tq, true);
    const ps = st.puffs;
    for (let i = 0; i < ps.length; i++) { const q = ps[i]; q.vis = q.on && puffState(st, q, tq, n); }
    f.clearRect(0, 0, W, H);
    puffPass(st, 1, lw); puffPass(st, 2, lw); puffPass(st, 0, lw);
    erodePass(st, lw);
    g.drawImage(st.fx, 0, 0);
    drawRocks(st, tq);
    drawMeteors(st, tq);
    drawBooms(st, tq, false);
    if (st.aim) { const x = st.aim[0], y = Math.min(326, Math.max(274, st.aim[1])); g.strokeStyle = 'rgba(255,90,54,0.8)'; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.beginPath(); g.ellipse(x, y, 26, 6, 0, 0, TAU); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.moveTo(x, y - 6); g.lineTo(x, y + 6); g.stroke(); }
    g.fillStyle = 'rgba(244,239,230,0.45)'; g.font = '11px Segoe UI'; g.textAlign = 'right'; g.fillText('click the ground to drop a meteor', W - 14, H - 12); g.textAlign = 'left';
    impactFrame(st, tq, step);
  }

  EX.add({
    cat: 'mg', id: 'mg3-toonfx', title: 'Cel-shaded explosion FX', aka: '2D FX animation, toon smoke, anime explosion, impact frames, cel shading, smoke dissipation, FX elements pack',
    tool: 'Canvas 2D (circle puffs with union outlines, destination-out erosion, held frames)', runs: 'CPU',
    notice: 'Hand-drawn style FX built from circles. Every puff gets an ink outline drawn as one union under all fills, then a shadow, a mid tone and a highlight whose circles touch the edge on the light side, so the tones never leave the silhouette. The light comes from the fireball first and from the sky later. Smoke breaks up from a set point of its life: eroding circles are cut out with destination-out and get their own outline with source-atop. Two impact frames flash on contact, and everything is held on twos with a small boil.',
    use: 'anime and cartoon action, game VFX sprites, punchy motion design accents, FX element packs',
    params: [
      { key: 'fps', label: 'Frame rate', min: 8, max: 24, step: 4, value: 12, unit: ' fps' },
      { key: 'count', label: 'Smoke puffs', min: 6, max: 26, step: 1, value: 16 },
      { key: 'breakup', label: 'Breakup point', min: 20, max: 80, step: 1, value: 45, unit: '%' },
      { key: 'line', label: 'Line weight', min: 0, max: 5, step: 0.5, value: 2.5, unit: ' px' },
      { key: 'wind', label: 'Wind', min: -80, max: 80, step: 5, value: 25, unit: ' px/s' },
    ],
    prompt: 'Cel-shaded 2D FX animation in a flat desert at dusk (banded sky from navy to coral, an amber sun behind violet mesas, saguaro silhouettes): a meteor with speed lines streaks in, two impact frames flash (a cream starburst on black, then black on cream), then a three-tone fireball, a column of {count} smoke puffs, a dust ring that skids along the ground, a shock ring and tumbling debris; every puff is a circle with an ink outline {line} thick drawn as one union, a mid tone and a highlight placed so they touch the edge on the light side, lit warm by the fireball and then cool by the sky; puffs grow with ease-out, drift with {wind} of wind and break up from {breakup} of their life as eroding circles cut outlined holes; held at {fps} with a small boil; click the ground to drop a meteor.',
    setup(cv, L) { const st = fxInit(cv, L); return t => fxFrame(st, t); },
  });
})();
