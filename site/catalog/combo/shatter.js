/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Combo cards where physics drives a transition: a glass pane that smashes, a liquid that floods the frame, and a theatre curtain that opens on the next poster.
(function () {
  const W = 640, H = 360, C = EX.C, FONT = 'Bahnschrift, "Segoe UI", sans-serif', ease = EX.ease, seg = EX.seg, clamp01 = EX.clamp01, TAU = Math.PI * 2;
  const STEP = 1 / 120, MAXSTEPS = 24, G = EX.G;

  const toStage = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * stage.width / r.width, (e.clientY - r.top) * stage.height / r.height]; };
  const advance = (S, t, tick) => { let n = 0; while (S.clock + STEP <= t && n < MAXSTEPS) { S.clock += STEP; tick(); n++; } if (t - S.clock > STEP * 2) S.clock = t; };
  const noGL = stage => {
    const g = stage.getContext('2d'); g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
    g.fillStyle = C.cream; g.font = `500 16px ${FONT}`; g.textAlign = 'center'; g.fillText('This combo needs WebGL2, which this browser does not offer.', W / 2, H / 2);
    return () => {};
  };

  const MOTIF = {
    sun(g, p) {
      g.fillStyle = p.acc; g.beginPath(); g.arc(468, 132, 112, 0, TAU); g.fill();
      g.fillStyle = p.bg; for (let i = 0; i < 7; i++) g.fillRect(340, 146 + i * 15, 260, 2 + i * 1.5);
      g.strokeStyle = p.ink; g.globalAlpha = 0.35; g.lineWidth = 1; g.beginPath(); g.arc(468, 132, 140, 0, TAU); g.moveTo(300, 132); g.lineTo(W, 132); g.stroke(); g.globalAlpha = 1;
    },
    bars(g, p) {
      g.save(); g.translate(500, 130); g.rotate(-0.42); g.fillStyle = p.acc;
      for (let i = 0; i < 8; i++) g.fillRect(-150 + i * 36, -280, 10 + (i % 3) * 7, 560);
      g.restore();
    },
    rings(g, p) {
      g.strokeStyle = p.acc; for (let i = 0; i < 10; i++) { g.globalAlpha = 1 - i * 0.085; g.lineWidth = 11 - i; g.beginPath(); g.arc(560, 72, 26 + i * 30, 0, TAU); g.stroke(); }
      g.globalAlpha = 1; g.fillStyle = p.acc; g.beginPath(); g.arc(560, 72, 9, 0, TAU); g.fill();
    },
    dots(g, p) {
      g.fillStyle = p.acc;
      for (let j = 0; j < 15; j++) for (let i = 0; i < 24; i++) { const x = 290 + i * 15 + (j % 2) * 7.5, y = 12 + j * 15, r = 7 * clamp01(1 - Math.hypot(x - 520, y - 104) / 200); if (r > 0.5) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }
    },
    waves(g, p) {
      g.strokeStyle = p.acc; g.lineWidth = 3; g.lineCap = 'round';
      for (let j = 0; j < 9; j++) { g.globalAlpha = 1 - j * 0.09; g.beginPath(); for (let x = 300; x <= W; x += 8) { const y = 26 + j * 21 + Math.sin(x * 0.028 + j * 0.7) * 9; if (x === 300) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); }
      g.globalAlpha = 1;
    },
    petals(g, p) {
      g.save(); g.translate(500, 112); g.fillStyle = p.acc;
      for (let k = 0; k < 8; k++) { g.rotate(TAU / 8); g.beginPath(); g.ellipse(56, 0, 48, 20, 0, 0, TAU); g.fill(); }
      g.fillStyle = p.ink; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.fill(); g.restore();
    },
    arch(g, p) {
      for (let i = 0; i < 3; i++) { const x = 384 + i * 82; g.fillStyle = i === 1 ? p.ink : p.acc; g.beginPath(); g.moveTo(x, 186); g.lineTo(x, 96); g.arc(x + 36, 96, 36, Math.PI, 0); g.lineTo(x + 72, 186); g.closePath(); g.fill(); }
    },
    spot(g, p) {
      const gr = g.createLinearGradient(0, 0, 0, 200); gr.addColorStop(0, p.acc); gr.addColorStop(1, 'rgba(255,90,54,0.05)');
      g.fillStyle = gr; g.globalAlpha = 0.8; g.beginPath(); g.moveTo(480, 0); g.lineTo(520, 0); g.lineTo(612, 196); g.lineTo(388, 196); g.closePath(); g.fill();
      g.globalAlpha = 1; g.fillStyle = p.acc; g.beginPath(); g.ellipse(500, 196, 112, 15, 0, 0, TAU); g.fill();
    },
    burst(g, p) {
      g.save(); g.translate(512, 108); g.fillStyle = p.acc;
      for (let k = 0; k < 16; k++) { const a = k * TAU / 16; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 140, a, a + TAU / 32); g.closePath(); g.fill(); }
      g.fillStyle = p.bg; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill(); g.fillStyle = p.ink; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); g.restore();
    },
  };

  const SCENES = {
    glass: [
      { bg: C.cream, ink: C.navy, acc: C.coral, motif: 'sun', kick: 'Chapter one', l1: 'Before anything moves,', l2: 'it waits.', word: 'SILENCE', foot: 'PART 01' },
      { bg: C.coral, ink: C.cream, acc: C.navy, motif: 'bars', kick: 'Chapter two', l1: 'One hit,', l2: 'a thousand pieces.', word: 'IMPACT', foot: 'PART 02' },
      { bg: C.navy, ink: C.cream, acc: C.cyan, motif: 'rings', kick: 'Chapter three', l1: 'The room', l2: 'is still ringing.', word: 'AFTER', foot: 'PART 03' },
    ],
    flood: [
      { bg: C.amber, ink: C.navy, acc: C.coral, motif: 'dots', kick: 'Field notes', l1: 'Cracked ground,', l2: 'white sky.', word: 'DROUGHT', foot: 'DAY 01' },
      { bg: '#10324a', ink: C.cream, acc: C.cyan, motif: 'waves', kick: 'Field notes', l1: 'The river', l2: 'forgets its banks.', word: 'FLOOD', foot: 'DAY 40' },
      { bg: '#e8eedf', ink: '#1f3b2c', acc: C.green, motif: 'petals', kick: 'Field notes', l1: 'What the water', l2: 'leaves behind.', word: 'BLOOM', foot: 'DAY 90' },
    ],
    banner: [
      { bg: '#7a1b2b', ink: C.cream, acc: C.amber, motif: 'arch', kick: 'Opening night', l1: 'Doors at seven,', l2: 'curtain at half past.', word: 'PREMIERE', foot: '19:30' },
      { bg: '#221d44', ink: C.cream, acc: C.coral, motif: 'spot', kick: 'After the interval', l1: 'Same stage,', l2: 'new light.', word: 'ACT TWO', foot: '21:00' },
      { bg: C.paper, ink: C.navy, acc: C.coral, motif: 'burst', kick: 'By demand', l1: 'One more time,', l2: 'louder.', word: 'ENCORE', foot: '22:45' },
    ],
  };

  function poster(p, i, s) {
    const cv = document.createElement('canvas'); cv.width = W * s; cv.height = H * s; const g = cv.getContext('2d'); g.scale(s, s);
    g.fillStyle = p.bg; g.fillRect(0, 0, W, H); MOTIF[p.motif](g, p);
    const r = EX.rng(31 + i); g.fillStyle = p.ink; g.globalAlpha = 0.05; for (let k = 0; k < 1800; k++) g.fillRect(r() * W, r() * H, 1, 1); g.globalAlpha = 1;
    g.textBaseline = 'alphabetic'; g.font = `600 11px ${FONT}`; g.letterSpacing = '3px';
    g.fillText(p.kick.toUpperCase(), 34, 42); g.fillRect(34, 52, 132, 2);
    g.textAlign = 'right'; g.fillText(`0${i + 1} / 03`, W - 34, 42);
    g.textAlign = 'left'; g.letterSpacing = '0px'; g.font = `400 14px ${FONT}`; g.globalAlpha = 0.85; g.fillText(p.l1, 34, 80); g.fillText(p.l2, 34, 99); g.globalAlpha = 1;
    let size = 160; g.letterSpacing = '-4px'; g.font = `700 ${size}px ${FONT}`; const w = g.measureText(p.word).width;
    if (w > 572) { size = Math.floor(size * 572 / w); g.font = `700 ${size}px ${FONT}`; }
    g.fillText(p.word, 28, H - 42);
    g.letterSpacing = '2px'; g.font = `600 10px ${FONT}`; g.fillText('MOTION STUDIO', 34, H - 20); g.textAlign = 'right'; g.fillText(p.foot, W - 34, H - 20);
    return cv;
  }

  function progVF(vs, fs) {
    const gl = G.gl, p = gl.createProgram();
    /** @type {[number, string][]} */ ([[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]).forEach(([k, src]) => { const sh = gl.createShader(k); gl.shaderSource(sh, src); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  function texOf(cv) {
    const gl = G.gl, tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tx;
  }

  const AIMS = [[236, 150], [430, 196], [318, 118], [176, 222]], FLOOR_T = 1.9, DN = 110;

  function clipHalf(poly, nx, ny, d) {
    const out = [], n = poly.length / 2;
    for (let k = 0; k < n; k++) {
      const ax = poly[2 * k], ay = poly[2 * k + 1], k2 = (k + 1) % n, bx = poly[2 * k2], by = poly[2 * k2 + 1], da = ax * nx + ay * ny - d, db = bx * nx + by * ny - d;
      if (da <= 0) out.push(ax, ay);
      if ((da <= 0) !== (db <= 0)) { const f = da / (da - db); out.push(ax + (bx - ax) * f, ay + (by - ay) * f); }
    }
    return out;
  }
  function voronoiCell(seeds, i) {
    let poly = [0, 0, W, 0, W, H, 0, H]; const sx = seeds[i][0], sy = seeds[i][1];
    for (let j = 0; j < seeds.length && poly.length >= 6; j++) {
      if (j === i) continue;
      const qx = seeds[j][0], qy = seeds[j][1], nx = qx - sx, ny = qy - sy;
      poly = clipHalf(poly, nx, ny, (nx * (sx + qx) + ny * (sy + qy)) / 2);
    }
    return poly;
  }
  function makeShard(poly, ix, iy, P, r) {
    const n = poly.length / 2; let A = 0, cx = 0, cy = 0;
    for (let k = 0; k < n; k++) { const ax = poly[2 * k], ay = poly[2 * k + 1], k2 = (k + 1) % n, bx = poly[2 * k2], by = poly[2 * k2 + 1], c = ax * by - bx * ay; A += c; cx += (ax + bx) * c; cy += (ay + by) * c; }
    A /= 2; if (Math.abs(A) < 4) return null; cx /= 6 * A; cy /= 6 * A;
    const pts = new Float32Array(poly.length); let r2 = 0, rad = 0;
    for (let k = 0; k < n; k++) { pts[2 * k] = poly[2 * k] - cx; pts[2 * k + 1] = poly[2 * k + 1] - cy; const q = pts[2 * k] ** 2 + pts[2 * k + 1] ** 2; r2 += q; rad = Math.max(rad, Math.sqrt(q)); }
    const m = Math.abs(A), dx = cx - ix, dy = cy - iy, d = Math.hypot(dx, dy) || 1, kick = P.force * 820 * Math.exp(-d / 170);
    return {
      pts, n, cx, cy, m, I: m * r2 / n * 0.5, rad, d, x: cx, y: cy, a: 0, ph: r() * TAU,
      vx: dx / d * kick + (r() - 0.5) * 50, vy: dy / d * kick - 140 * r() * P.force * Math.exp(-d / 260), w: (r() - 0.5) * (1.5 + kick / 80),
      rel: 0.04 + d / 1400 + (d / 620) ** 2 * 0.3, zA: 0.32 * P.force * Math.exp(-d / 150) * (0.4 + 0.6 * r()),
    };
  }
  function glassImpact(S, P, ix, iy) {
    const r = EX.rng(101 + S.cycle * 7), n = P.n | 0, seeds = [[ix, iy]];
    const far = Math.max(Math.hypot(ix, iy), Math.hypot(W - ix, iy), Math.hypot(ix, H - iy), Math.hypot(W - ix, H - iy));
    for (let k = 0; seeds.length < n && k < n * 40; k++) { const a = r() * TAU, d = far * Math.pow(r(), 1.7), x = ix + Math.cos(a) * d, y = iy + Math.sin(a) * d; if (x > -16 && x < W + 16 && y > -16 && y < H + 16) seeds.push([x, y]); }
    S.list = [];
    for (let i = 0; i < seeds.length; i++) { const poly = voronoiCell(seeds, i); if (poly.length >= 6) { const s = makeShard(poly, ix, iy, P, r); if (s) S.list.push(s); } }
    S.list.sort((a, b) => a.zA - b.zA);
    S.ix = ix; S.iy = iy; S.mode = 1; S.tt = 0; S.cycle++;
    const D = S.dust;
    for (let i = 0; i < DN; i++) { const a = r() * TAU, v = 120 + 760 * r() * r(); D.x[i] = ix; D.y[i] = iy; D.vx[i] = Math.cos(a) * v; D.vy[i] = Math.sin(a) * v - 160; D.l[i] = 0.5 + 1.1 * r(); D.s[i] = 1 + 2 * r(); }
  }
  function floorHit(s, e, mu) {
    const c = Math.cos(s.a), si = Math.sin(s.a), FY = H - 1; let by = FY, brx = 0, bry = 0, hit = false;
    for (let k = 0; k < s.n; k++) { const rx = s.pts[2 * k] * c - s.pts[2 * k + 1] * si, ry = s.pts[2 * k] * si + s.pts[2 * k + 1] * c; if (s.y + ry > by) { by = s.y + ry; brx = rx; bry = ry; hit = true; } }
    if (!hit) return;
    s.y -= by - FY;
    const vn = s.vy + s.w * brx; if (vn <= 0) return;
    const im = 1 / s.m, ii = 1 / s.I, j = (1 + e) * vn / (im + brx * brx * ii);
    s.vy -= j * im; s.w -= brx * j * ii;
    const vt = s.vx - s.w * bry, jt = Math.max(-mu * j, Math.min(mu * j, vt / (im + bry * bry * ii)));
    s.vx -= jt * im; s.w += bry * jt * ii;
  }
  function glassTick(S, P) {
    S.tt += STEP;
    if (S.mode === 0) { if (S.tt >= S.hold) { const a = AIMS[S.cycle % AIMS.length]; glassImpact(S, P, S.hover ? S.mx : a[0], S.hover ? S.my : a[1]); } return; }
    const tm = S.tt, floor = tm < FLOOR_T, D = S.dust; let gone = true;
    for (const s of S.list) {
      if (tm < s.rel) { gone = false; continue; }
      s.vy += P.grav * STEP; s.vx *= 0.999; s.w *= 0.998; s.x += s.vx * STEP; s.y += s.vy * STEP; s.a += s.w * STEP;
      if (floor) floorHit(s, P.bounce, 0.45);
      if (s.y - s.rad < H + 4) gone = false;
    }
    for (let i = 0; i < DN; i++) {
      if (D.l[i] <= 0) continue;
      D.l[i] -= STEP; D.vy[i] += P.grav * STEP; D.x[i] += D.vx[i] * STEP; D.y[i] += D.vy[i] * STEP;
      if (floor && D.y[i] > H - 2) { D.y[i] = H - 2; D.vy[i] *= -0.35; D.vx[i] *= 0.7; }
    }
    if ((gone && tm > FLOOR_T) || tm > 6) { S.k = (S.k + 1) % 3; S.mode = 0; S.tt = 0; S.hold = 1.9; S.list = []; }
  }
  function glassPush(S, x, y, vx, vy, rad, burst) {
    for (const s of S.list) {
      const dx = s.x - x, dy = s.y - y, d = Math.hypot(dx, dy) || 1, R = rad + s.rad * 0.5; if (d > R) continue;
      const f = 1 - d / R; if (burst && S.tt < s.rel) s.rel = S.tt;
      if (S.tt < s.rel) continue;
      s.vx += (vx + dx / d * burst) * f; s.vy += (vy + dy / d * burst) * f; s.w += (dx * vy - dy * vx) / (d * 90) * f;
    }
  }

  function shardPath(g, s, fresh) { const p = s.pts; if (fresh) g.beginPath(); g.moveTo(p[0], p[1]); for (let k = 1; k < s.n; k++) g.lineTo(p[2 * k], p[2 * k + 1]); g.closePath(); }
  function shardXf(g, s, tm, dx, dy) { const sc = 1 + s.zA * ease.out(clamp01((tm - s.rel) / 0.7)), c = Math.cos(s.a) * sc, si = Math.sin(s.a) * sc; g.setTransform(c, si, -si, c, s.x + dx, s.y + dy); return sc; }
  function drawShard(g, s, A, tm, sheen) {
    const sc = shardXf(g, s, tm, 2.5, 3.5); shardPath(g, s, true); g.fillStyle = 'rgba(10,12,22,0.9)'; g.fill();
    shardXf(g, s, tm, 0, 0); shardPath(g, s, true);
    g.save(); g.clip(); g.drawImage(A, -s.cx, -s.cy);
    const k = 0.5 + 0.5 * Math.sin(s.a * 2.2 + s.ph); g.globalAlpha = 0.08 + 0.6 * k * k; g.fillStyle = sheen; g.fillRect(-s.rad, -s.rad, s.rad * 2, s.rad * 2); g.restore();
    g.lineWidth = 1.3 / sc; g.strokeStyle = 'rgba(255,255,255,0.72)'; g.stroke();
  }
  function drawIntact(g, S, A, tm) {
    g.save(); g.beginPath(); let any = false;
    for (const s of S.list) if (tm < s.rel) { any = true; g.setTransform(1, 0, 0, 1, s.cx, s.cy); shardPath(g, s, false); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!any) { g.restore(); return; }
    g.clip(); g.drawImage(A, 0, 0);
    const R = tm * 1400;
    for (let pass = 0; pass < 2; pass++) {
      g.beginPath();
      for (const s of S.list) if (tm < s.rel && s.d < R) { g.setTransform(1, 0, 0, 1, s.cx + pass * 0.9, s.cy + pass * 0.9); shardPath(g, s, false); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.lineWidth = 1.1; g.strokeStyle = pass ? 'rgba(255,255,255,0.6)' : 'rgba(10,10,20,0.75)'; g.stroke();
    }
    g.restore();
  }
  function reticle(g, S, ink) {
    const a = AIMS[S.cycle % AIMS.length], x = S.hover ? S.mx : a[0], y = S.hover ? S.my : a[1];
    const k = ease.inOut(seg(S.tt, S.hold - 0.7, S.hold)), vis = S.hover ? 1 : seg(S.tt, S.hold - 1.1, S.hold - 0.75);
    if (vis <= 0) return;
    const r = 40 - 26 * k; g.globalAlpha = vis * 0.9; g.strokeStyle = ink; g.lineWidth = 1.5;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    g.beginPath(); for (let i = 0; i < 4; i++) { const an = i * TAU / 4 + k * 0.8; g.moveTo(x + Math.cos(an) * (r + 4), y + Math.sin(an) * (r + 4)); g.lineTo(x + Math.cos(an) * (r + 13), y + Math.sin(an) * (r + 13)); } g.stroke();
    g.fillStyle = ink; g.beginPath(); g.arc(x, y, 2.5, 0, TAU); g.fill(); g.globalAlpha = 1;
  }
  function impactFx(g, S, tm) {
    if (tm < 0.5) {
      const f = 1 - tm / 0.5, gr = g.createRadialGradient(S.ix, S.iy, 0, S.ix, S.iy, 170);
      gr.addColorStop(0, `rgba(255,250,240,${0.9 * f})`); gr.addColorStop(1, 'rgba(255,250,240,0)');
      g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(S.ix - 170, S.iy - 170, 340, 340); g.globalCompositeOperation = 'source-over';
      g.strokeStyle = `rgba(255,255,255,${0.8 * f})`; g.lineWidth = 1 + 3 * f; g.beginPath(); g.arc(S.ix, S.iy, 12 + 540 * ease.out(tm / 0.5), 0, TAU); g.stroke();
    }
    const D = S.dust; g.fillStyle = '#ffffff';
    for (let i = 0; i < DN; i++) { if (D.l[i] <= 0) continue; g.globalAlpha = Math.min(1, D.l[i] * 1.5) * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.7 + D.l[i] * 30))); g.fillRect(D.x[i], D.y[i], D.s[i], D.s[i]); }
    g.globalAlpha = 1;
  }
  function glassDraw(g, S, imgs, sheen) {
    const A = imgs[S.k], B = imgs[(S.k + 1) % 3], tm = S.tt;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (S.mode === 0) { g.drawImage(A, 0, 0); reticle(g, S, SCENES.glass[S.k].ink); return; }
    const z = 1 + 0.06 * (1 - ease.out(seg(tm, 0.15, 2.4)));
    g.setTransform(z, 0, 0, z, W / 2 * (1 - z), H / 2 * (1 - z)); g.drawImage(B, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
    const dim = 0.45 * (1 - ease.inOut(seg(tm, 0.1, 1.8))); if (dim > 0.005) { g.fillStyle = `rgba(6,6,12,${dim})`; g.fillRect(0, 0, W, H); }
    drawIntact(g, S, A, tm);
    g.fillStyle = 'rgba(6,8,16,0.24)';
    for (const s of S.list) if (tm >= s.rel) { const sc = 1 + s.zA * ease.out(clamp01((tm - s.rel) / 0.7)), o = 7 + 60 * (sc - 1); shardXf(g, s, tm, o, o * 1.4); shardPath(g, s, true); g.fill(); }
    for (const s of S.list) if (tm >= s.rel) drawShard(g, s, A, tm, sheen);
    g.setTransform(1, 0, 0, 1, 0, 0); impactFx(g, S, tm);
  }

  EX.add({
    cat: 'combo', id: 'combo-shatter-glass', title: 'Glass smash transition', aka: 'shatter wipe, broken glass reveal, smash cut, Voronoi fracture with rigid bodies', tool: 'Canvas 2D (Voronoi cells by half-plane clipping + impulse rigid bodies)', runs: 'CPU',
    notice: 'A reticle tightens over the poster, the pane cracks from the hit and breaks into Voronoi shards, and the next poster pushes in behind them. The fracture comes from the shattered type card: cells clipped by bisector half-planes, packed densely around the impact. Every shard then becomes a rigid body from the physics engine card, released as the crack front reaches it, bouncing and rocking on the floor with impulses and friction until the floor drops away.',
    use: 'chapter breaks, "breakthrough" reveals, trailer hits, game menus, sports graphics',
    mix: ['t2-shatter', 'x-rigid'],
    params: [
      { key: 'n', label: 'Shards', min: 24, max: 140, step: 1, value: 72 },
      { key: 'force', label: 'Impact force', min: 0.2, max: 2.5, step: 0.1, value: 1, unit: 'x' },
      { key: 'grav', label: 'Gravity', min: 300, max: 2600, step: 50, value: 1500, unit: ' px/s²' },
      { key: 'bounce', label: 'Bounce', min: 0, max: 0.8, step: 0.02, value: 0.32 },
    ],
    prompt: 'Glass smash transition between three typographic posters (cream, coral and navy, Bahnschrift headlines SILENCE, IMPACT, AFTER). A reticle tightens over the hit point for 0.7 s, then the pane cracks outward at 1,400 px/s and breaks into {n} Voronoi shards (cells clipped by bisector half-planes, seeds packed densely around the impact). Each shard is a 2D rigid body released when the crack front reaches it: impact force {force} pushes it out and spins it, gravity {grav}, it hits the floor with restitution {bounce} and friction 0.45 and rocks to rest, then the floor drops away at 1.9 s. Shards keep the print, with a dark glass thickness, a white bevel edge, a specular streak that flares as they spin and soft shadows on the next poster, which pushes in from 106% behind them. White flash, shock ring and glass dust at the hit. Click to aim the hit; move fast through the falling shards to swat them.',
    setup(stage, L) {
      const g = stage.getContext('2d'), imgs = SCENES.glass.map((p, i) => poster(p, i, 1));
      const sheen = g.createLinearGradient(-70, -50, 70, 50);
      /** @type {[number, string][]} */ ([[0, 'rgba(220,245,255,0)'], [0.4, 'rgba(220,245,255,0.05)'], [0.5, 'rgba(240,252,255,0.85)'], [0.58, 'rgba(220,245,255,0.05)'], [1, 'rgba(220,245,255,0)']]).forEach(([o, c]) => sheen.addColorStop(o, c));
      const D = { x: new Float32Array(DN), y: new Float32Array(DN), vx: new Float32Array(DN), vy: new Float32Array(DN), l: new Float32Array(DN), s: new Float32Array(DN) };
      const S = { k: 0, mode: 0, tt: 0, hold: 0.9, clock: 0, cycle: 0, list: [], ix: 0, iy: 0, mx: 0, my: 0, hover: false, dust: D };
      stage.addEventListener('pointermove', e => {
        const [x, y] = toStage(stage, e);
        if (S.mode === 1 && S.hover) { const vx = Math.max(-1500, Math.min(1500, (x - S.mx) * 30)), vy = Math.max(-1500, Math.min(1500, (y - S.my) * 30)); glassPush(S, x, y, vx * 0.4, vy * 0.4, 46, 0); }
        S.mx = x; S.my = y; S.hover = true;
      });
      stage.addEventListener('pointerleave', () => { S.hover = false; });
      stage.addEventListener('pointerdown', e => { const [x, y] = toStage(stage, e); S.mx = x; S.my = y; if (S.mode === 0) glassImpact(S, L.p, x, y); else glassPush(S, x, y, 0, -200, 110, 520); });
      const tick = () => glassTick(S, L.p);
      return t => { advance(S, t, tick); glassDraw(g, S, imgs, sheen); };
    },
  });

  const HR = 28, CS = HR, GOX = 40, GOY = 140, GW = Math.ceil((W + 140) / CS), GH = Math.ceil((H + 170) / CS), FN = 1900, NFULL = 1750, RHO0 = 2, KS = 0.35, KN = 0.6, GRAV = 0.075, FW = 320, FH = 180, SPLAT = 26;

  function fluidNew() {
    const f = () => new Float32Array(FN);
    return {
      n: 0, x: f(), y: f(), px: f(), py: f(), vx: f(), vy: f(), head: new Int32Array(GW * GH), next: new Int32Array(FN), nb: new Int32Array(64), nq: new Float32Array(64), buf: new Float32Array(FN * 3),
      r: EX.rng(5), mode: 0, tt: 0, k: 0, cycle: 0, clock: 0, emit: 0, theta: 0, wallR: true, spout: W * 0.5, spoutV: 0, noz: 0, level: 0, clear: 0,
      hover: false, down: false, mx: 0, my: 0, pvx: 0, pvy: 0,
    };
  }
  function sphRelax(F) {
    const x = F.x, y = F.y, head = F.head, next = F.next, nb = F.nb, nq = F.nq;
    for (let i = 0; i < F.n; i++) {
      const gx = Math.min(GW - 1, Math.max(0, ((x[i] + GOX) / CS) | 0)), gy = Math.min(GH - 1, Math.max(0, ((y[i] + GOY) / CS) | 0)); let m = 0, d = 0, dn = 0;
      for (let oy = -1; oy <= 1; oy++) {
        const yy = gy + oy; if (yy < 0 || yy >= GH) continue;
        for (let ox = -1; ox <= 1; ox++) {
          const xx = gx + ox; if (xx < 0 || xx >= GW) continue;
          for (let j = head[yy * GW + xx], c = 0; j >= 0 && m < 64 && c < 96; j = next[j], c++) {
            if (j === i) continue;
            const dx = x[j] - x[i], dy = y[j] - y[i], q2 = (dx * dx + dy * dy) / (HR * HR); if (q2 >= 1) continue;
            const q = 1 - Math.sqrt(q2); d += q * q; dn += q * q * q; nb[m] = j; nq[m++] = q;
          }
        }
      }
      const P = KS * (d - RHO0), PN = KN * dn; let ax = 0, ay = 0;
      for (let k = 0; k < m; k++) { const j = nb[k], q = nq[k], dx = x[j] - x[i], dy = y[j] - y[i], len = Math.sqrt(dx * dx + dy * dy) || 1, D = (P * q + PN * q * q) * 0.5 / len; x[j] += dx * D; y[j] += dy * D; ax -= dx * D; ay -= dy * D; }
      x[i] += ax; y[i] += ay;
    }
  }
  function sphStep(F) {
    const gx = Math.sin(F.theta) * GRAV, gy = Math.cos(F.theta) * GRAV, r = F.r;
    for (let i = 0; i < F.n; i++) { F.vx[i] += gx; F.vy[i] += gy; F.px[i] = F.x[i]; F.py[i] = F.y[i]; F.x[i] += F.vx[i]; F.y[i] += F.vy[i]; }
    F.head.fill(-1);
    for (let i = 0; i < F.n; i++) { const c = Math.min(GH - 1, Math.max(0, ((F.y[i] + GOY) / CS) | 0)) * GW + Math.min(GW - 1, Math.max(0, ((F.x[i] + GOX) / CS) | 0)); F.next[i] = F.head[c]; F.head[c] = i; }
    sphRelax(F);
    for (let i = 0; i < F.n; i++) {
      let x = F.x[i], y = F.y[i];
      if (x < 2) x = 2 + r() * 0.1; if (F.wallR && x > W - 2) x = W - 2 - r() * 0.1; if (y > H - 2) y = H - 2 - r() * 0.1; if (y < -120) y = -120;
      F.x[i] = x; F.y[i] = y;
      const vx = (x - F.px[i]) * 0.996, vy = (y - F.py[i]) * 0.996, v = Math.hypot(vx, vy), k = v > 12 ? 12 / v : 1; F.vx[i] = vx * k; F.vy[i] = vy * k;
    }
    for (let i = F.n - 1; i >= 0; i--) if (F.x[i] > W + 40) { const l = --F.n; F.x[i] = F.x[l]; F.y[i] = F.y[l]; F.vx[i] = F.vx[l]; F.vy[i] = F.vy[l]; }
  }
  function fluidPoke(F, x, y, rad, kick, tvx, tvy, drag) {
    const R2 = rad * rad;
    for (let i = 0; i < F.n; i++) {
      const dx = F.x[i] - x, dy = F.y[i] - y, d2 = dx * dx + dy * dy; if (d2 > R2) continue;
      const f = 1 - d2 / R2, d = Math.sqrt(d2) || 1;
      F.vx[i] += dx / d * kick * f + (tvx - F.vx[i]) * drag * f; F.vy[i] += dy / d * kick * f + (tvy - F.vy[i]) * drag * f;
    }
  }
  function floodTick(F, P) {
    F.tt += STEP; const r = F.r;
    const tgt = F.hover ? F.mx : W * (0.5 + 0.3 * Math.sin(F.clock * 0.85 + F.cycle * 2.1)), ns = F.spout + (Math.max(30, Math.min(W - 30, tgt)) - F.spout) * 0.05;
    F.spoutV = ns - F.spout; F.spout = ns; F.noz += ((F.mode === 0 ? 1 : 0) - F.noz) * 0.06;
    if (F.mode === 0) {
      F.emit += P.rate * STEP;
      for (let c = 0; F.emit >= 1 && F.n < FN && c < 40; c++) { F.emit -= 1; const i = F.n++; F.x[i] = F.spout + (r() - 0.5) * P.width; F.y[i] = -6 - r() * 10; F.vx[i] = F.spoutV + (r() - 0.5) * 0.3; F.vy[i] = 3.6 + r(); }
      if (F.n >= NFULL) { F.mode = 1; F.tt = 0; }
    } else if (F.mode === 1) { F.level = ease.inOut(seg(F.tt, 0, 0.6)); if (F.tt > 0.9) { F.mode = 2; F.tt = 0; } }
    else if (F.mode === 2) { F.level = 1 - ease.out(seg(F.tt, 0, 0.5)); F.theta = 1.0 * ease.inOut(seg(F.tt, 0.05, 0.8)); F.wallR = F.tt < 0.12; if (F.n < 25 || F.tt > 3.6) { F.mode = 3; F.tt = 0; } }
    else { F.clear = ease.inOut(seg(F.tt, 0, 0.4)); if (F.tt > 1.0) { F.k = (F.k + 2) % 3; F.cycle++; F.n = 0; F.theta = 0; F.wallR = true; F.clear = 0; F.mode = 0; F.tt = 0; } }
    if (F.down) fluidPoke(F, F.mx, F.my, 70, 0, F.pvx * STEP, F.pvy * STEP, 0.25);
    sphStep(F);
  }

  const PTS_VS = `#version 300 es
layout(location=0) in vec3 aP; uniform float uSize; out float vS;
void main(){vS=aP.z; gl_Position=vec4(aP.x/320.-1.,1.-aP.y/180.,0.,1.); gl_PointSize=uSize;}`;
  const PTS_FS = `#version 300 es
precision highp float; in float vS; out vec4 o;
void main(){vec2 d=gl_PointCoord*2.-1.; float r2=dot(d,d); if(r2>1.) discard; float k=(1.-r2)*(1.-r2)*.18; o=vec4(k,k*vS,0.,k);}`;
  const FLOOD_FS = `uniform sampler2D uA,uB,uF; uniform float uLevel,uClear,uRefr,uTint;
float caus(vec2 p,float t){vec2 q=p;float s=0.;for(int i=0;i<3;i++){float fi=float(i);q+=.55*vec2(sin(q.y*1.4+t*.9+fi*1.3),sin(q.x*1.2-t*.7+fi*2.1));s+=pow(.5+.5*sin(q.x*1.7+q.y*.9),10.);}return s;}
void main(){vec2 uv=vUv, e=vec2(1.5/320.,1.5/180.); vec4 fc=texture(uF,uv); float f=fc.r;
  float gx=texture(uF,uv+vec2(e.x,0.)).r-texture(uF,uv-vec2(e.x,0.)).r, gy=texture(uF,uv+vec2(0.,e.y)).r-texture(uF,uv-vec2(0.,e.y)).r;
  float L=uLevel*1.16-.08+.012*sin(uv.x*21.+uT*3.1)*uLevel*(1.-uLevel)*4.;
  float s=max(f-(.42+uClear*1.2),(L-uv.y)*3.); float aa=fwidth(s)*1.2+1e-4; float inside=smoothstep(-aa,aa,s); float depth=clamp(s*3.,0.,1.);
  vec2 off=vec2(gx,gy)*uRefr*.09*(1.-depth*.75)+uRefr*.0024*vec2(sin(uv.y*40.+uT*2.3),sin(uv.x*34.-uT*1.9));
  vec3 b=vec3(texture(uB,uv-off*1.1).r,texture(uB,uv-off).g,texture(uB,uv-off*.9).b);
  vec3 tint=vec3(.16,.62,.82); b=mix(b,b*tint*1.45+tint*.06,uTint*(.35+.65*depth));
  vec2 ap=uv*vec2(uRes.x/uRes.y,1.); b+=vec3(.75,.95,1.)*caus(ap*6.+vec2(0.,uT*.2),uT*1.2)*.08*(.3+uTint)*depth;
  float foam=clamp(fc.g/max(f,.05)*1.6,0.,1.)*(1.-depth*.6); b=mix(b,vec3(.94,.98,1.),foam*.6);
  float band=smoothstep(0.,.05,s)*smoothstep(.2,.06,s); float rim=band*(.45+.55*clamp(-gy*9.,0.,1.));
  vec3 a=texture(uA,uv).rgb; float wet=smoothstep(-.3,0.,s)*(1.-inside); a*=1.-.3*wet;
  vec3 col=mix(a,b,inside)+vec3(.9,.97,1.)*rim*.55*inside; o=vec4(col,1.);}`;

  let floodRes = null;
  function floodGL() {
    if (floodRes) return floodRes;
    const gl = G.gl, pts = progVF(PTS_VS, PTS_FS), comp = G.prog(FLOOD_FS), field = G.target(FW, FH, false, true);
    const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, FN * 3 * 4, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    floodRes = { pts, comp, field, vao, buf, tex: SCENES.flood.map((p, i) => texOf(poster(p, i, 1.5))) };
    return floodRes;
  }
  function floodDraw(R, F, P, t) {
    const gl = G.gl;
    for (let i = 0; i < F.n; i++) { F.buf[3 * i] = F.x[i]; F.buf[3 * i + 1] = F.y[i]; F.buf[3 * i + 2] = clamp01((Math.abs(F.vx[i]) + Math.abs(F.vy[i]) - 3) * 0.25); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.field.fb); gl.viewport(0, 0, FW, FH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (F.n) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(R.pts.p); gl.uniform1f(R.pts.u.uSize, SPLAT);
      gl.bindVertexArray(R.vao); gl.bindBuffer(gl.ARRAY_BUFFER, R.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, F.buf, 0, F.n * 3);
      gl.drawArrays(gl.POINTS, 0, F.n); gl.bindVertexArray(null); gl.disable(gl.BLEND);
    }
    const inB = R.tex[(F.k + 1) % 3], out = R.tex[F.mode < 2 ? F.k : (F.k + 2) % 3];
    G.draw(R.comp, null, { uA: out, uB: inB, uF: R.field, uLevel: F.level, uClear: F.clear, uRefr: P.refr, uTint: P.tint, uT: t }, W, H);
  }
  function nozzle(g, F, P) {
    if (F.noz < 0.01) return;
    const x = F.spout, hw = P.width / 2 + 9, y1 = 22 - 46 * (1 - F.noz);
    const gr = g.createLinearGradient(x - hw, 0, x + hw, 0); gr.addColorStop(0, '#1d2236'); gr.addColorStop(0.35, '#9aa6c2'); gr.addColorStop(0.55, '#e9eef8'); gr.addColorStop(1, '#1d2236');
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.roundRect(x - hw + 4, -10, hw * 2, y1 + 14, 6); g.fill();
    g.fillStyle = gr; g.beginPath(); g.roundRect(x - hw, -10, hw * 2, y1 + 10, 6); g.fill();
    g.fillRect(x - hw - 5, y1 - 7, hw * 2 + 10, 7);
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x - hw - 5, y1 - 7, hw * 2 + 10, 1.5);
  }

  EX.add({
    cat: 'combo', id: 'combo-shatter-flood', title: 'Liquid flood transition', aka: 'liquid wipe, water fill transition, pour reveal, fluid matte', tool: 'JavaScript SPH particles + WebGL2 point splats and a threshold matte shader', runs: 'GPU',
    notice: 'A nozzle pours water into the frame; wherever the water is, you see the next poster through it, bent at the surface and lit by caustics. When the frame is full, the tank tilts and the water rushes out of the right side, revealing a third poster on the dry glass. The particles come from the SPH water tank card, they are splatted on the GPU into a density field like the metaballs card, and its threshold is the matte, while the field slope bends the picture underneath like the liquid glass lens.',
    use: 'brand reveals for drinks and weather, chapter transitions, "wash away the old" moments, loading screens',
    mix: ['s2-sph', 'metaballs', 'ui2-glass'],
    params: [
      { key: 'rate', label: 'Pour rate', min: 250, max: 1000, step: 10, value: 600, unit: ' per s' },
      { key: 'width', label: 'Stream width', min: 12, max: 140, step: 2, value: 54, unit: ' px' },
      { key: 'refr', label: 'Refraction', min: 0, max: 2.5, step: 0.05, value: 1 },
      { key: 'tint', label: 'Water tint', min: 0, max: 1, step: 0.05, value: 0.4 },
    ],
    prompt: 'Liquid flood transition between three typographic posters (amber DROUGHT, deep blue FLOOD, pale green BLOOM). A chrome nozzle slides in at the top edge and pours a {width} stream of SPH water particles ({rate} particles, Clavet double density relaxation, radius 28 px, rest density 2) that splashes and fills the frame. Splat the particles on the GPU as soft points into a 320 x 180 density field; its threshold is the matte: inside the water the next poster shows, refracted by the field slope (strength {refr}) with a red and blue split, a cyan tint of {tint}, moving caustics, white foam where particles are fast and a bright meniscus on the top surface; the dry poster darkens where it is wet. When full, gravity tilts 57 degrees, the right wall opens and the water rushes out, revealing a third poster. The nozzle follows the pointer; drag to stir, click to splash.',
    setup(stage, L) {
      if (!G.gl) return noGL(stage);
      const g = stage.getContext('2d'), R = floodGL(), F = fluidNew();
      stage.addEventListener('pointermove', e => { const [x, y] = toStage(stage, e); if (F.hover) { F.pvx = F.pvx * 0.5 + (x - F.mx) * 30; F.pvy = F.pvy * 0.5 + (y - F.my) * 30; } F.mx = x; F.my = y; F.hover = true; });
      stage.addEventListener('pointerleave', () => { F.hover = false; F.down = false; F.pvx = F.pvy = 0; });
      stage.addEventListener('pointerdown', e => { const [x, y] = toStage(stage, e); F.mx = x; F.my = y; F.down = true; fluidPoke(F, x, y, 100, 7, 0, 0, 0); });
      stage.addEventListener('pointerup', () => { F.down = false; });
      const tick = () => floodTick(F, L.p);
      return t => { advance(F, t, tick); floodDraw(R, F, L.p, t); G.copy(g, W, H); nozzle(g, F, L.p); };
    },
  });

  const HW = 20, CH = 24, HN = HW * CH, NP = HN * 2, FOC = 900, ITER = 10, X0 = -12, OV = 24, SP = (W / 2 + OV - X0) / (HW - 1), TOP = 16, SPY = (H + 8 - TOP) / (CH - 1), ZC = -30, GATHER = 84, CLOSED = 1.2, PLEAT = 0.12, PLUMB = 0.003, DAMP = 0.97;
  const restX = i => { const c = i % HW; return i >= HN ? W - X0 - (HW - 1 - c) * SP : X0 + c * SP; };
  const restY = i => TOP + Math.floor((i % HN) / HW) * SPY;
  const restZ = i => ZC - (i >= HN ? 4 : 0);
  const isTop = i => i % HN < HW;

  function curtainLinks() {
    const a = [], b = [], kd = [], add = (i, j, k) => { a.push(i); b.push(j); kd.push(k); };
    for (let h = 0; h < 2; h++) for (let j = 0; j < CH; j++) for (let i = 0; i < HW; i++) {
      const p = h * HN + j * HW + i;
      if (i < HW - 1) add(p, p + 1, 3); if (j < CH - 1) add(p, p + HW, 0);
      if (i < HW - 1 && j < CH - 1) { add(p, p + HW + 1, 1); add(p + 1, p + HW, 1); }
      if (j < CH - 2) add(p, p + 2 * HW, 2);
    }
    return { a, b, kd };
  }
  function curtainNew() {
    const { a, b, kd } = curtainLinks(), f = () => new Float32Array(NP);
    const rl = Float32Array.from(a, (p, c) => Math.hypot(restX(b[c]) - restX(p), restY(b[c]) - restY(p), restZ(b[c]) - restZ(p)));
    const S = {
      x: f(), y: f(), z: f(), ox: f(), oy: f(), oz: f(), inv: f(), pos: new Float32Array(NP * 3), nrm: new Float32Array(NP * 3), st: Float32Array.of(1, 0.85, 0.6, 1),
      ca: Int32Array.from(a), cb: Int32Array.from(b), kind: Uint8Array.from(kd), rl, nc: a.length, tt: 0, k: 0, open: 0, clock: 0, grab: -1, mx: 0, my: 0,
    };
    for (let i = 0; i < NP; i++) { S.x[i] = S.ox[i] = restX(i); S.y[i] = S.oy[i] = restY(i); S.z[i] = S.oz[i] = restZ(i); S.inv[i] = isTop(i) ? 0 : 1; }
    return S;
  }
  function curtainOpen(tt, P) {
    const o1 = CLOSED + P.dur, o2 = o1 + P.show;
    if (tt < CLOSED) return 0;
    return tt < o1 ? ease.inOut(seg(tt, CLOSED, o1)) : tt < o2 ? 1 : 1 - ease.inOut(seg(tt, o2, o2 + P.dur));
  }
  function curtainRings(S) {
    const d = EX.lerp(SP, GATHER / (HW - 1), S.open), pz = Math.sqrt(Math.max(0, SP * SP - d * d));
    for (let h = 0; h < 2; h++) for (let c = 0; c < HW; c++) {
      const i = h * HN + c, n = h ? HW - 1 - c : c;
      S.x[i] = h ? W - X0 - n * d : X0 + n * d; S.y[i] = TOP; S.z[i] = restZ(i) - (n % 2) * pz;
      S.ox[i] = S.x[i]; S.oy[i] = S.y[i]; S.oz[i] = S.z[i];
    }
  }
  function curtainIntegrate(S, P) {
    const g2 = P.grav * STEP * STEP, air = P.air * 140 * STEP * STEP, tn = S.clock * 0.5;
    for (let i = 0; i < NP; i++) {
      if (S.inv[i] === 0) continue;
      const x = S.x[i], y = S.y[i], z = S.z[i], n = EX.noise(x * 0.008 + tn, y * 0.008, tn) - 0.5;
      S.x[i] += (x - S.ox[i]) * DAMP; S.y[i] += (y - S.oy[i]) * DAMP + g2; S.z[i] += (z - S.oz[i]) * DAMP + air * n;
      S.ox[i] = x; S.oy[i] = y; S.oz[i] = z;
    }
    if (S.grab >= 0) {
      const i = S.grab, zt = -90, s = (FOC + zt) / FOC, tx = W / 2 + (S.mx - W / 2) * s, ty = H / 2 + (S.my - H / 2) * s;
      S.ox[i] = S.x[i]; S.oy[i] = S.y[i]; S.oz[i] = S.z[i]; S.x[i] += (tx - S.x[i]) * 0.3; S.y[i] += (ty - S.y[i]) * 0.3; S.z[i] += (zt - S.z[i]) * 0.3;
    }
  }
  function curtainSolve(S, P) {
    const st = S.st, x = S.x, y = S.y, z = S.z, inv = S.inv;
    for (let it = 0; it < ITER; it++) {
      for (let c = 0; c < S.nc; c++) {
        const a = S.ca[c], b = S.cb[c], wa = inv[a], wb = inv[b], ws = wa + wb; if (ws === 0) continue;
        const dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a], d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < 1e-6) continue;
        const kd = S.kind[c]; if (d < S.rl[c] && (kd === 1 || kd === 3)) continue;
        const k = (d - S.rl[c]) / d * st[kd] / ws;
        x[a] += dx * k * wa; y[a] += dy * k * wa; z[a] += dz * k * wa; x[b] -= dx * k * wb; y[b] -= dy * k * wb; z[b] -= dz * k * wb;
      }
    }
    curtainPleats(S, P);
    for (let i = 0; i < NP; i++) z[i] = Math.max(-260, Math.min(-2, z[i]));
  }
  function curtainPleats(S, P) {
    const x = S.x, z = S.z;
    for (let p = 0; p < NP; p++) {
      if (isTop(p) || S.inv[p] === 0) continue;
      const i = p % HW, n = p >= HN ? HW - 1 - i : i, l = i > 0 ? p - 1 : p, r = i < HW - 1 ? p + 1 : p, ds = Math.abs(x[r] - x[l]) / (r - l);
      const off = (n % 2) * P.pleat * Math.sqrt(Math.max(0, SP * SP - ds * ds));
      z[p] += (restZ(p) - off - z[p]) * PLEAT; x[p] += (x[(p >= HN ? HN : 0) + i] - x[p]) * PLUMB;
    }
  }
  function curtainTick(S, P) {
    const end = CLOSED + 2 * P.dur + P.show;
    S.tt += STEP; if (S.tt >= end) { S.tt -= end; S.k = (S.k + 1) % 3; }
    S.open = curtainOpen(S.tt, P);
    curtainRings(S); curtainIntegrate(S, P); curtainSolve(S, P);
  }
  function curtainPress(S, x, y) {
    let best = -1, bd = 2500;
    for (let i = 0; i < NP; i++) {
      if (isTop(i)) continue;
      const s = FOC / (FOC + S.z[i]), dx = W / 2 + (S.x[i] - W / 2) * s - x, dy = H / 2 + (S.y[i] - H / 2) * s - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    if (best >= 0) { S.grab = best; S.inv[best] = 0; }
  }
  function curtainUnpress(S) { if (S.grab >= 0) { S.inv[S.grab] = 1; S.grab = -1; } }
  function curtainNormals(S) {
    const x = S.x, y = S.y, z = S.z;
    for (let p = 0; p < NP; p++) {
      const i = p % HW, j = Math.floor((p % HN) / HW), l = i < HW - 1 ? p : p - 1, r = l + 1, u = j > 0 ? p - HW : p, d = j < CH - 1 ? p + HW : p;
      const ax = x[r] - x[l], ay = y[r] - y[l], az = z[r] - z[l], bx = x[d] - x[u], by = y[d] - y[u], bz = z[d] - z[u];
      const nx = az * by - ay * bz, ny = ax * bz - az * bx, nz = ay * bx - ax * by, L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      S.nrm[3 * p] = nx / L; S.nrm[3 * p + 1] = ny / L; S.nrm[3 * p + 2] = nz / L; S.pos[3 * p] = x[p]; S.pos[3 * p + 1] = y[p]; S.pos[3 * p + 2] = z[p];
    }
  }

  const MESH_VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUv; uniform float uMode; out vec3 vN; out vec2 vUv;
void main(){vN=aN; vUv=aUv; vec2 sc; float w=1., dz=0.;
  if(uMode>.5){sc=aP.xy+(-aP.z)*vec2(.42,.62);}
  else{w=(900.+aP.z)/900.; sc=vec2(320.,180.)+(aP.xy-vec2(320.,180.))/w; dz=clamp(aP.z/700.,-1.,1.);}
  gl_Position=vec4((sc.x/320.-1.)*w,(1.-sc.y/180.)*w,dz*w,w);}`;
  const MESH_FS = `#version 300 es
precision highp float; in vec3 vN; in vec2 vUv; uniform sampler2D uTex; uniform float uMode; out vec4 o;
void main(){if(uMode>.5){o=vec4(1.);return;}
  vec3 n=normalize(vN), Lv=normalize(vec3(-.3,-.5,-.8)), V=vec3(0.,0.,-1.), Hh=normalize(Lv+V); vec3 base=texture(uTex,vUv).rgb;
  if(!gl_FrontFacing){n=-n; base*=.55;}
  float nv=max(dot(n,V),0.), dif=.22+.85*max(dot(n,Lv),0.), sheen=pow(1.-nv,2.5), gold=smoothstep(.3,.5,base.g);
  vec3 c=base*dif+base*vec3(1.7,1.25,1.15)*sheen*(1.-gold)+gold*pow(max(dot(n,Hh),0.),20.)*vec3(1.,.85,.5)*.7;
  o=vec4(c,1.);}`;
  const CURTAIN_BG_FS = `uniform sampler2D uB,uS;
void main(){vec2 e=vec2(1.6/320.,1.6/180.); float s=0.;
  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++)s+=texture(uS,vUv+vec2(float(i),float(j))*e).r;
  vec2 q=(vUv-vec2(.5,.42))*vec2(1.78,1.); float spot=.5+.65*exp(-dot(q,q)*2.2);
  o=vec4(texture(uB,vUv).rgb*spot*(1.-.5*s/25.),1);}`;

  function velvet() {
    const s = 1.5, cv = document.createElement('canvas'); cv.width = W * s; cv.height = H * s; const g = cv.getContext('2d'); g.scale(s, s);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2e050c'); gr.addColorStop(0.35, '#7d1222'); gr.addColorStop(0.8, '#8f1a2a'); gr.addColorStop(1, '#4a0912'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const r = EX.rng(17); g.fillStyle = '#000'; for (let k = 0; k < 2600; k++) { g.globalAlpha = 0.04 + 0.05 * r(); g.fillRect(r() * W, r() * H, 1, 2 + r() * 5); } g.globalAlpha = 1;
    const gold = g.createLinearGradient(0, H - 40, 0, H - 26); gold.addColorStop(0, '#f6d48a'); gold.addColorStop(0.5, '#b07a22'); gold.addColorStop(1, '#f0c66e');
    g.fillStyle = gold; g.fillRect(0, H - 40, W, 12); g.fillRect(0, H - 50, W, 3);
    g.strokeStyle = '#d9a645'; g.lineWidth = 1.2; g.beginPath(); for (let x = 1; x < W; x += 3) { g.moveTo(x, H - 28); g.lineTo(x + 0.5, H - 12 - 3 * r()); } g.stroke();
    g.strokeStyle = '#e8bd62'; g.fillStyle = '#e8bd62'; g.textAlign = 'center';
    [{ ch: 'M', word: 'MOTION', x: W * 0.27 }, { ch: 'S', word: 'STUDIO', x: W * 0.73 }].forEach(({ ch, word, x }) => {
      g.lineWidth = 3; g.beginPath(); g.arc(x, 118, 46, 0, TAU); g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(x, 118, 54, 0, TAU); g.stroke();
      g.font = `700 54px ${FONT}`; g.fillText(ch, x, 137); g.font = `600 11px ${FONT}`; g.letterSpacing = '6px'; g.fillText(word, x + 3, 196); g.letterSpacing = '0px';
    });
    return cv;
  }

  let curtainRes = null;
  function curtainGL() {
    if (curtainRes) return curtainRes;
    const gl = G.gl, mesh = progVF(MESH_VS, MESH_FS), bg = G.prog(CURTAIN_BG_FS), sh = G.target(FW, FH, false, true), vao = gl.createVertexArray();
    const uv = new Float32Array(NP * 2), idx = new Uint16Array(2 * (HW - 1) * (CH - 1) * 6);
    for (let i = 0; i < NP; i++) { uv[2 * i] = restX(i) / W; uv[2 * i + 1] = 1 - restY(i) / H; }
    let q = 0;
    for (let h = 0; h < 2; h++) for (let j = 0; j < CH - 1; j++) for (let i = 0; i < HW - 1; i++) { const p = h * HN + j * HW + i; idx.set([p, p + HW, p + 1, p + 1, p + HW, p + HW + 1], q); q += 6; }
    gl.bindVertexArray(vao);
    const mk = (loc, n, data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (typeof data === 'number') gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); else gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); return b; };
    const pb = mk(0, 3, NP * 12), nb = mk(1, 3, NP * 12); mk(2, 2, uv);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    curtainRes = { mesh, bg, sh, vao, pb, nb, ni: idx.length, cloth: texOf(velvet()), tex: SCENES.banner.map((p, i) => texOf(poster(p, i, 1.5))) };
    return curtainRes;
  }
  function curtainDraw(R, S) {
    const gl = G.gl; curtainNormals(S);
    gl.bindVertexArray(R.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.pos); gl.bindBuffer(gl.ARRAY_BUFFER, R.nb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.nrm);
    gl.useProgram(R.mesh.p); gl.bindFramebuffer(gl.FRAMEBUFFER, R.sh.fb); gl.viewport(0, 0, FW, FH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(R.mesh.u.uMode, 1); gl.drawElements(gl.TRIANGLES, R.ni, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null);
    G.draw(R.bg, null, { uB: R.tex[S.k], uS: R.sh }, W, H);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST);
    gl.useProgram(R.mesh.p); gl.uniform1f(R.mesh.u.uMode, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.cloth); gl.uniform1i(R.mesh.u.uTex, 0);
    gl.bindVertexArray(R.vao); gl.drawElements(gl.TRIANGLES, R.ni, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST);
  }
  function drawRail(g, S) {
    const rail = g.createLinearGradient(0, 3, 0, 11); rail.addColorStop(0, '#fff0c8'); rail.addColorStop(0.5, '#b8862e'); rail.addColorStop(1, '#5a3a0c');
    g.fillStyle = '#0b0b10'; g.fillRect(0, 0, W, 4); g.fillStyle = rail; g.fillRect(0, 4, W, 6);
    g.strokeStyle = '#d9a645'; g.lineWidth = 1.6;
    for (let h = 0; h < 2; h++) for (let c = 0; c < HW; c += 2) {
      const i = h * HN + c, s = FOC / (FOC + S.z[i]), x = W / 2 + (S.x[i] - W / 2) * s, y = H / 2 + (S.y[i] - H / 2) * s;
      g.beginPath(); g.ellipse(x, y - 3, 3.2, 5, 0, 0, TAU); g.stroke();
    }
  }

  EX.add({
    cat: 'combo', id: 'combo-shatter-banner', title: 'Theatre curtain transition', aka: 'stage curtain reveal, velvet drape wipe, tab curtain, pleated cloth gather, curtain call', tool: 'JavaScript 3D Verlet cloth + WebGL2 mesh with per-vertex normals, velvet sheen and a blurred shadow pass', runs: 'GPU',
    notice: 'Two velvet curtains hang from brass rings on a rail. To change the scene the rings slide apart, and the top edge of each curtain bunches into pleats whose depth comes from the accordion fold rule: when two rings move closer than the cloth between them, the cloth folds out by the square root of the difference of their squares. The rest of each curtain is the Verlet cloth card in 3D, so the hem swings after the rail stops. The folds are lit like the waving flag card, with a velvet sheen on the slopes, and each curtain casts a soft shadow on the spotlit poster behind. The curtains close, the poster changes, and they open again. Drag a curtain to pull it.',
    use: 'theatre and event announcements, award shows and premieres, chapter reveals, playful slide transitions',
    mix: ['cloth2d', 't2-flag', 'mg2-accordion'],
    params: [
      { key: 'dur', label: 'Open and close time', min: 1, max: 4, step: 0.1, value: 2.2, unit: ' s' },
      { key: 'show', label: 'Time open', min: 1, max: 6, step: 0.5, value: 3, unit: ' s' },
      { key: 'grav', label: 'Gravity', min: 800, max: 4000, step: 50, value: 2600, unit: ' px/s²' },
      { key: 'pleat', label: 'Pleat depth', min: 0, max: 1.5, step: 0.05, value: 1, unit: 'x' },
      { key: 'air', label: 'Air sway', min: 0, max: 3, step: 0.1, value: 1, unit: 'x' },
    ],
    prompt: 'Theatre curtain transition between three posters (burgundy PREMIERE, indigo ACT TWO, paper ENCORE, Bahnschrift headlines). Two red velvet curtains with a gold braid hem, a fringe and a gold M and S crest on the two halves hang from brass rings on a rail; each is a 20 x 24 point 3D Verlet cloth (vertical and vertical bend links, sideways and shear links that resist stretch but buckle freely when pushed together, a weak pull that keeps each column under its ring, 10 solver passes, 120 steps per second, gravity {grav}, noise air sway {air}). The rings slide apart over {dur} with ease-in-out, bunching each curtain into alternating pleats of depth {pleat} multiplied by sqrt(rest^2 - spacing^2) wherever its points crowd together, so the hem lags and swings; the curtains stay open {show}, then close, the poster behind changes, and they open again. Render the cloth as a WebGL2 mesh in perspective with per-vertex normals, diffuse light from the upper left, a velvet sheen on the slopes and a highlight on the gold, and a blurred shadow on the spotlit poster. Drag a curtain to pull it.',
    setup(stage, L) {
      if (!G.gl) return noGL(stage);
      const g = stage.getContext('2d'), R = curtainGL(), S = curtainNew();
      stage.addEventListener('pointermove', e => { const [x, y] = toStage(stage, e); S.mx = x; S.my = y; });
      stage.addEventListener('pointerdown', e => { const [x, y] = toStage(stage, e); S.mx = x; S.my = y; curtainPress(S, x, y); });
      stage.addEventListener('pointerup', () => curtainUnpress(S));
      stage.addEventListener('pointerleave', () => curtainUnpress(S));
      const tick = () => curtainTick(S, L.p);
      return t => { advance(S, t, tick); curtainDraw(R, S); G.copy(g, W, H); drawRail(g, S); };
    },
  });
})();
