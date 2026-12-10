/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Art style cards for styles trending on X in 2026: a mechanical octopus that takes itself apart, ink-wash toon 3D with a grow-and-shed cycle, and a beat-locked VJ loop of a skull machine.
(function () {
  const W = 640, H = 360, TAU = Math.PI * 2, FONT = 'Bahnschrift, "Segoe UI", "Helvetica Neue", Arial, sans-serif';
  const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctx2d = c => /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const mix = (a, b, k) => { const p = hex(a), q = hex(b); return `rgb(${Math.round(p[0] + (q[0] - p[0]) * k)},${Math.round(p[1] + (q[1] - p[1]) * k)},${Math.round(p[2] + (q[2] - p[2]) * k)})`; };

  function pointer(stage) {
    const p = { x: W / 2, y: H / 2, on: false, down: 0 };
    const at = e => { const r = stage.getBoundingClientRect(); p.x = (e.clientX - r.left) * stage.width / r.width; p.y = (e.clientY - r.top) * stage.height / r.height; p.on = true; };
    stage.addEventListener('pointermove', at);
    stage.addEventListener('pointerdown', e => { at(e); p.down++; });
    stage.addEventListener('pointerleave', () => { p.on = false; });
    return p;
  }

  function grain(seed, count, light, dark) {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(seed);
    for (let i = 0; i < count; i++) {
      g.fillStyle = i % 2 ? `rgba(255,255,255,${(r() * light).toFixed(3)})` : `rgba(0,0,0,${(r() * dark).toFixed(3)})`;
      g.fillRect(r() * W, r() * H, 1 + r() * 1.6, 1);
    }
    return c;
  }

  const TD = { bg: '#14161A', steel: '#8A9099', brass: '#C9A24A', copper: '#B8733A', glass: '#9FD8E6', white: '#F2F2F0', arms: 8, segs: 14, groups: 6, F: 700, S: 0.74, cx: 320, cy: 168, pitch: 0.45 };
  const TD_KIND = ['dome', 'gear', 'plate', 'optic', 'screw', 'piston', 'seg'];
  const TD_LABEL = ['GLASS DOME', 'DRIVE GEAR', 'COLLAR PLATE', 'OPTIC SENSOR', 'M2 SCREW', 'SERVO PISTON', 'ARM SEGMENT'];

  function tdShades(c) { const s = []; for (let k = 0; k < 4; k++) s.push(mix(c, TD.bg, k * 0.2)); s.push(mix(c, TD.white, 0.55)); return s; }

  function tdPart(list, kind, x, y, z, dx, dy, dz, dist, grp, r, mat) {
    const n = Math.hypot(dx, dy, dz) || 1;
    list.push({ k: TD_KIND.indexOf(kind), x, y, z, dx: dx / n, dy: dy / n, dz: dz / n, dist, g: grp, r, mat, a: 0, x2: 0, y2: 0, z2: 0 });
    return list[list.length - 1];
  }

  function tdArms(list) {
    for (let i = 0; i < TD.arms; i++) {
      const a0 = i * TAU / TD.arms;
      for (let s = 0; s < TD.segs; s++) {
        const a = a0 + 0.22 * Math.sin(s * 0.45), R = 64 + s * 9.5, y = 26 + s * 6.5 - (s > 8 ? (s - 8) * (s - 8) * 2.6 : 0);
        const c = Math.cos(a), sn = Math.sin(a), mat = s % 3 === 2 ? 1 : i % 2 ? 2 : 0, r = 9.5 - s * 0.45;
        tdPart(list, 'seg', c * R, y, sn * R, c, 0.25, sn, 16 + s * 8, 4 + (i % 2), r, mat);
        tdPart(list, 'screw', c * R, y - r * 0.75, sn * R, c, -0.9, sn, 30 + s * 8, 4 + (i % 2), 1.9, 0);
      }
    }
  }

  function tdParts() {
    const list = [];
    tdPart(list, 'dome', 0, -72, 0, 0, -1, 0, 120, 0, 60, 3);
    for (let i = 0; i < 3; i++) tdPart(list, 'gear', 0, -98 + i * 26, 0, 0, -1, 0, 40 + i * 18, 1, 18 - i * 3, 1).a = i;
    for (let i = 0; i < TD.arms; i++) { const a = i * TAU / TD.arms; tdPart(list, 'gear', Math.cos(a) * 30, -72, Math.sin(a) * 30, Math.cos(a), -0.5, Math.sin(a), 78, 1, 12, i % 2 ? 1 : 2).a = i; }
    for (let i = 0; i < 16; i++) { const a = (i + 0.5) * TAU / 16; tdPart(list, 'plate', Math.cos(a) * 58, -18, Math.sin(a) * 58, Math.cos(a), 0, Math.sin(a), 62, 2, 11, i % 2 ? 0 : 2).a = a; }
    for (let i = 0; i < TD.arms; i++) { const a = (i + 0.5) * TAU / TD.arms; tdPart(list, 'optic', Math.cos(a) * 63, -32, Math.sin(a) * 63, Math.cos(a), -0.3, Math.sin(a), 92, 2, 5.5, 3); }
    for (let i = 0; i < 16; i++) { const a = i * TAU / 16; tdPart(list, 'screw', Math.cos(a) * 61, -4, Math.sin(a) * 61, Math.cos(a), 0.3, Math.sin(a), 80, 3, 2.1, 0); }
    for (let i = 0; i < TD.arms; i++) {
      const a = i * TAU / TD.arms, c = Math.cos(a), s = Math.sin(a), p = tdPart(list, 'piston', c * 38, 2, s * 38, c, 0.6, s, 48, 3, 3, 0);
      p.x2 = c * 66; p.y2 = 24; p.z2 = s * 66;
    }
    tdArms(list);
    return list;
  }

  function tdGear(teeth) {
    const p = new Path2D(), n = teeth * 2;
    for (let i = 0; i <= n * 2; i++) { const a = i * TAU / (n * 2), r = (i >> 1) % 2 ? 0.78 : 1; p.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    p.closePath(); p.moveTo(0.34, 0); p.arc(0, 0, 0.34, 0, TAU, true);
    return p;
  }

  function tdProject(st, x, y, z, out) {
    const c = st.cy, s = st.sy, cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
    const x1 = x * c - z * s, z1 = x * s + z * c, y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp, f = TD.F / (TD.F + z2);
    out[0] = TD.cx + x1 * f * TD.S; out[1] = TD.cy + y2 * f * TD.S; out[2] = z2; out[3] = f * TD.S;
  }

  function tdExplode(tl, P, grp, stagger) {
    const s1 = 0.12 * P + grp * stagger, d1 = 0.1 * P, s2 = 0.58 * P + (TD.groups - 1 - grp) * stagger, d2 = 0.13 * P;
    return EX.ease.out(EX.seg(tl, s1, s1 + d1)) * (1 - EX.ease.inOut(EX.seg(tl, s2, s2 + d2)));
  }

  function tdStage(g, st) {
    g.drawImage(st.back, 0, 0);
    const o = st.o;
    g.strokeStyle = 'rgba(242,242,240,0.09)'; g.lineWidth = 1;
    for (let ring = 0; ring < 2; ring++) {
      g.beginPath();
      for (let i = 0; i <= 48; i++) { const a = i * TAU / 48, R = 150 + ring * 60; tdProject(st, Math.cos(a) * R, 120, Math.sin(a) * R, o); if (i) g.lineTo(o[0], o[1]); else g.moveTo(o[0], o[1]); }
      g.stroke();
    }
    g.beginPath();
    for (let i = 0; i < 36; i++) { const a = i * TAU / 36; tdProject(st, Math.cos(a) * 150, 120, Math.sin(a) * 150, o); g.moveTo(o[0], o[1]); tdProject(st, Math.cos(a) * (i % 3 ? 160 : 175), 120, Math.sin(a) * (i % 3 ? 160 : 175), o); g.lineTo(o[0], o[1]); }
    g.stroke();
  }

  function tdPlate(g, st, p, e, sh) {
    const o = st.o, tx = -Math.sin(p.a), tz = Math.cos(p.a), cx = p.x + p.dx * e, cy = p.y + p.dy * e, cz = p.z + p.dz * e;
    g.fillStyle = sh; g.beginPath();
    for (let k = 0; k < 4; k++) { const u = k === 0 || k === 3 ? -1 : 1, v = k < 2 ? -1 : 1; tdProject(st, cx + tx * u * p.r, cy + v * 8, cz + tz * u * p.r, o); if (k) g.lineTo(o[0], o[1]); else g.moveTo(o[0], o[1]); }
    g.closePath(); g.fill(); g.strokeStyle = 'rgba(20,22,26,0.7)'; g.lineWidth = 0.8; g.stroke();
  }

  function tdDraw(g, st, i, e, t) {
    const p = st.parts[i], x = st.px[i], y = st.py[i], s = st.ps[i], sh = st.shade[p.mat], lv = Math.max(0, Math.min(3, Math.floor((st.pz[i] + 180) / 100))), r = p.r * s;
    if (p.k === 0) {
      g.fillStyle = 'rgba(159,216,230,0.10)'; g.strokeStyle = 'rgba(159,216,230,0.55)'; g.lineWidth = 1.2;
      g.beginPath(); g.ellipse(x, y, r, r * 0.92, 0, Math.PI * 1.02, Math.PI * 1.98 + 0.001); g.ellipse(x, y + r * 0.05, r, r * 0.3, 0, 0, Math.PI); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(242,242,240,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r * 0.8, Math.PI * 1.2, Math.PI * 1.42); g.stroke();
    } else if (p.k === 1) {
      g.setTransform(r, 0, 0, r * 0.9, x, y); g.rotate(t * (p.a % 2 ? -0.6 : 0.6) * (1 + 3 * e) + p.a);
      g.fillStyle = sh[lv]; g.fill(st.gear, 'evenodd'); g.setTransform(1, 0, 0, 1, 0, 0);
    } else if (p.k === 2) tdPlate(g, st, p, e * p.dist * st.spread, sh[lv]);
    else if (p.k === 3) {
      g.fillStyle = TD.glass; g.shadowColor = TD.glass; g.shadowBlur = 10; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.shadowBlur = 0;
      g.fillStyle = TD.white; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, TAU); g.fill();
    } else if (p.k === 4) {
      g.fillStyle = sh[lv]; g.beginPath(); g.arc(x, y, Math.max(1, r), 0, TAU); g.fill();
    } else if (p.k === 5) {
      g.lineCap = 'round'; g.strokeStyle = sh[Math.min(3, lv + 1)]; g.lineWidth = r * 2.2; g.beginPath(); g.moveTo(x, y); g.lineTo(st.qx[i], st.qy[i]); g.stroke();
      g.strokeStyle = sh[4]; g.lineWidth = r * 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo((x + st.qx[i]) / 2, (y + st.qy[i]) / 2); g.stroke();
    } else {
      g.fillStyle = sh[lv]; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(20,22,26,0.8)'; g.lineWidth = 1; g.stroke();
      g.fillStyle = sh[4]; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.32, 0, TAU); g.fill();
    }
  }

  function tdLabels(g, st, alpha) {
    if (alpha <= 0) return;
    const best = st.best; best.fill(-1);
    for (let i = 0; i < st.parts.length; i++) { const k = st.parts[i].k; if (best[k] < 0 || st.pz[i] < st.pz[best[k]]) best[k] = i; }
    g.globalAlpha = alpha; g.strokeStyle = TD.white; g.fillStyle = TD.white; g.lineWidth = 0.8; g.font = `600 9px ${FONT}`;
    for (let k = 0; k < TD_KIND.length; k++) {
      const i = best[k]; if (i < 0) continue;
      const x = st.px[i], y = st.py[i], left = x < TD.cx, lx = left ? 26 : W - 26, ly = 40 + k * 44, ex = left ? lx + 96 : lx - 96;
      g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ly); g.lineTo(lx, ly); g.stroke();
      g.textAlign = left ? 'left' : 'right'; g.fillText(TD_LABEL[k], lx, ly - 4);
      g.fillStyle = 'rgba(242,242,240,0.55)'; g.fillText(String(k + 1).padStart(2, '0') + ' / ' + st.count[k], lx, ly + 11); g.fillStyle = TD.white;
    }
    g.globalAlpha = 1;
  }

  function tdBack() {
    const c = canvas2d(W, H), g = ctx2d(c), rg = g.createRadialGradient(W / 2, H * 0.45, 20, W / 2, H * 0.5, 420);
    rg.addColorStop(0, '#262a31'); rg.addColorStop(1, TD.bg); g.fillStyle = rg; g.fillRect(0, 0, W, H);
    g.drawImage(grain(31, 3000, 0.05, 0.08), 0, 0);
    return c;
  }

  function tdSetup(stage, L) {
    const g = ctx2d(stage), parts = tdParts(), n = parts.length, ptr = pointer(stage);
    const st = { parts, px: new Float32Array(n), py: new Float32Array(n), pz: new Float32Array(n), ps: new Float32Array(n), qx: new Float32Array(n), qy: new Float32Array(n), ord: Array.from({ length: n }, (_, i) => i), ex: new Float32Array(TD.groups), best: new Int32Array(TD_KIND.length), count: new Int32Array(TD_KIND.length), o: new Float32Array(4), cy: 1, sy: 0, pitch: TD.pitch, spread: 1, gear: tdGear(10), back: tdBack(), shade: [tdShades(TD.steel), tdShades(TD.brass), tdShades(TD.copper), tdShades(TD.glass)], yawP: 0, pitP: 0 };
    parts.forEach(p => { st.count[p.k]++; });
    const byDepth = (a, b) => st.pz[b] - st.pz[a];
    return (t, dt) => {
      const p = L.p, P = p.loop, tl = t % P, k = Math.min(1, dt * 3), o = st.o;
      st.yawP += ((ptr.on ? (ptr.x / W - 0.5) * 1.6 : 0) - st.yawP) * k; st.pitP += ((ptr.on ? (ptr.y / H - 0.5) * 0.5 : 0) - st.pitP) * k;
      const yaw = tl / P * p.turn * Math.PI / 180 + st.yawP;
      st.cy = Math.cos(yaw); st.sy = Math.sin(yaw); st.pitch = TD.pitch + st.pitP; st.spread = p.spread;
      for (let q = 0; q < TD.groups; q++) st.ex[q] = tdExplode(tl, P, q, p.stagger);
      for (let i = 0; i < n; i++) {
        const q = parts[i], e = st.ex[q.g] * q.dist * p.spread;
        tdProject(st, q.x + q.dx * e, q.y + q.dy * e, q.z + q.dz * e, o); st.px[i] = o[0]; st.py[i] = o[1]; st.pz[i] = o[2]; st.ps[i] = o[3];
        if (q.k === 5) { tdProject(st, q.x2 + q.dx * e, q.y2 + q.dy * e, q.z2 + q.dz * e, o); st.qx[i] = o[0]; st.qy[i] = o[1]; }
      }
      st.ord.sort(byDepth);
      tdStage(g, st);
      for (let j = 0; j < n; j++) { const i = st.ord[j]; tdDraw(g, st, i, st.ex[parts[i].g], t); }
      const lab = EX.seg(tl, 0.12 * P + 5 * p.stagger + 0.1 * P, 0.12 * P + 5 * p.stagger + 0.1 * P + 0.6) * (1 - EX.seg(tl, 0.58 * P - 0.6, 0.58 * P));
      tdLabels(g, st, lab);
      g.fillStyle = 'rgba(242,242,240,0.6)'; g.font = `600 10px ${FONT}`; g.textAlign = 'left'; g.fillText('UNIT 08  /  ' + n + ' PARTS', 18, H - 16);
      g.textAlign = 'right'; g.fillText('T+' + tl.toFixed(1).padStart(4, '0') + ' / ' + P.toFixed(0) + ' S', W - 18, H - 16);
    };
  }

  EX.add({
    cat: 'style', id: 'style-x-teardown', title: 'Mechanical creature teardown: a robot octopus that takes itself apart',
    aka: 'trending on X, 2026; exploded view loop, mechanical teardown, living X-ray, labeled cutaway, turntable product shot',
    tool: 'Canvas 2D (284 parts projected in 3D, depth sort, staggered explode groups)', runs: 'CPU',
    notice: 'Teardown loops show an animal-shaped machine of hundreds of parts that comes apart in groups, holds with labels, and goes back together, on a slow turntable. People share them because every pause shows more detail and the loop never ends, so viewers watch it again. Here 284 parts in six groups fly out along their own axes with ease-out, labels draw in with thin leader lines, and the octopus reassembles with ease-in-out while the 8-fold turntable ends where it started. Move the pointer to turn and tilt it.',
    use: 'product and engineering explainers, hardware launches, robotics reels, loops for social feeds',
    params: [
      { key: 'spread', label: 'Explode distance', min: 0.3, max: 1.6, step: 0.05, value: 1 },
      { key: 'stagger', label: 'Group stagger', min: 0, max: 0.8, step: 0.05, value: 0.4, unit: ' s' },
      { key: 'turn', label: 'Turntable', min: 0, max: 360, step: 45, value: 315, unit: ' deg' },
      { key: 'loop', label: 'Loop length', min: 16, max: 32, step: 1, value: 24, unit: ' s' },
    ],
    prompt: 'STYLE RECIPE, mechanical creature teardown (exploded view loop, trending on X in 2026). Palette: studio charcoal #14161A, brushed steel #8A9099, brass #C9A24A, copper #B8733A, clear glass #9FD8E6, label white #F2F2F0. Subject: one invented animal-shaped robot (an octopus) built from hundreds of hard-surface parts: arm segments, screws, gears, collar plates, servo pistons, optic sensors, a glass dome. Composition: centered and symmetric on a dark seamless studio, a lot of negative space, a faint turntable ring under it. Motion: hold assembled, then the parts move out in six staggered groups ({stagger} apart) along their own outward axes with ease-out, explode distance {spread}; hold while thin white leader lines and small caps labels draw in; then reassemble in reverse group order with ease-in-out. A constant turntable turns {turn} over the loop, a multiple of the 8-fold symmetry, so the {loop} loop ends exactly on its first frame. Do not copy a specific post or model.',
    setup: tdSetup,
  });

  const INK = { paper: '#EDE6D6', ink: '#1C1A18', grey: '#6E6A63', red: '#C23B22', indigo: '#2E3A59', lit: '#E6DECD', F: 520, cx: 320, cy: 250, pitch: 0.32, stems: 8, M: 12, beat: 9 };
  const INK_ROCKS = [
    { x: -90, z: 20, b: [[0, 30, 0, 38], [-26, 18, 10, 26], [22, 14, -6, 24]] },
    { x: 80, z: -40, b: [[0, 44, 0, 46], [30, 22, 12, 30], [-24, 20, -10, 26]] },
    { x: 10, z: 90, b: [[0, 16, 0, 22], [18, 10, 6, 14]] },
    { x: 190, z: 70, b: [[0, 20, 0, 26], [-16, 12, 8, 16]] },
    { x: -200, z: -60, b: [[0, 26, 0, 30], [20, 14, 4, 18]] },
  ];

  function inkPaper() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(5);
    g.fillStyle = INK.paper; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.035; g.fillStyle = '#6E6A63';
    for (let y = 0; y < H; y += 2) g.fillRect(0, y, W, 0.6);
    for (let x = 0; x < W; x += 3) g.fillRect(x, 0, 0.5, H);
    g.globalAlpha = 1; g.drawImage(grain(17, 4200, 0.08, 0.07), 0, 0);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(110,106,99,${(r() * 0.05).toFixed(3)})`; g.beginPath(); g.ellipse(r() * W, r() * H, 20 + r() * 80, 10 + r() * 30, r() * 3, 0, TAU); g.fill(); }
    return c;
  }

  function inkRidges() {
    const w = 1280, c = canvas2d(w, H), g = ctx2d(c);
    for (let layer = 0; layer < 2; layer++) {
      g.fillStyle = layer ? 'rgba(110,106,99,0.22)' : 'rgba(46,58,89,0.12)'; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= w; x += 4) { const a = x / w * TAU, n = EX.noise(Math.cos(a) * 2.2 + 5 + layer * 9, Math.sin(a) * 2.2 + 5); g.lineTo(x, 190 - layer * 20 - n * 120 + layer * 40); }
      g.lineTo(w, H); g.closePath(); g.fill();
    }
    const fade = g.createLinearGradient(0, 110, 0, 230); fade.addColorStop(0, 'rgba(237,230,214,0)'); fade.addColorStop(1, 'rgba(237,230,214,1)');
    g.fillStyle = fade; g.fillRect(0, 110, w, H - 110);
    return c;
  }

  function inkPool() {
    const c = canvas2d(256, 96), g = ctx2d(c), r = EX.rng(9);
    for (let i = 0; i < 70; i++) {
      const a = r() * TAU, d = Math.sqrt(r()), x = 128 + Math.cos(a) * d * 100, y = 48 + Math.sin(a) * d * 32, rad = 10 + r() * 26;
      const rg = g.createRadialGradient(x, y, 0, x, y, rad); rg.addColorStop(0, `rgba(28,26,24,${(0.09 * (1 - d * 0.7)).toFixed(3)})`); rg.addColorStop(1, 'rgba(28,26,24,0)');
      g.fillStyle = rg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    return c;
  }

  function inkProject(st, x, y, z, out) {
    const x1 = x * st.cy - z * st.sy, z1 = x * st.sy + z * st.cy, cp = Math.cos(INK.pitch), sp = Math.sin(INK.pitch);
    const y2 = -y * cp - z1 * sp, z2 = -y * sp + z1 * cp, f = INK.F / (INK.F + z2);
    out[0] = INK.cx + x1 * f; out[1] = INK.cy + y2 * f; out[2] = z2; out[3] = f;
  }

  function inkBlob(g, st, x, y, r, seed, t) {
    const lx = st.lx * r * 0.5, ly = st.ly * r * 0.5;
    g.save(); g.beginPath(); g.ellipse(x, y, r * 1.12, r * 0.84, 0, 0, TAU); g.clip();
    g.fillStyle = INK.grey; g.fillRect(x - r, y - r, r * 2, r * 2);
    g.fillStyle = 'rgba(46,58,89,0.35)'; g.fillRect(x - r, y - r, r * 2, r * 2);
    g.fillStyle = INK.lit; g.beginPath(); g.ellipse(x + lx, y + ly, r * 1.14, r * 0.86, 0, 0, TAU); g.fill();
    g.restore();
    g.strokeStyle = INK.ink; g.lineCap = 'round';
    for (let k = 0; k < 18; k++) {
      const n = EX.noise(k * 0.55 + seed, seed * 3.1, t * 0.08);
      if (n < st.brk) continue;
      g.lineWidth = 0.8 + (n - 0.3) * 6; g.beginPath(); g.ellipse(x, y, r * 1.12, r * 0.84, 0, k * TAU / 18, (k + 1) * TAU / 18 + 0.05); g.stroke();
    }
  }

  function inkStemGeo(i, n, st, t, pts) {
    const h1 = hash(i * 17 + n * 3.3), h2 = hash(i * 5.1 + n * 9.7), rock = INK_ROCKS[i % INK_ROCKS.length], top = rock.b[0];
    const a = h1 * TAU, lean = 0.25 + h2 * 0.5, ht = 70 + hash(i + n * 1.9) * 90, rx = rock.x + top[0] + Math.cos(a) * top[3] * 0.4, rz = rock.z + top[2] + Math.sin(a) * top[3] * 0.4, ry = top[1] + top[3] * 0.7;
    for (let k = 0; k <= INK.M; k++) {
      const u = k / INK.M, b = Math.pow(u, 1.6) * lean * ht, sway = Math.sin(t * 0.7 + i * 1.3) * u * u * 10 + st.wind * u * u * 30;
      inkProject(st, rx + Math.cos(a) * b + sway, ry + u * ht, rz + Math.sin(a) * b, st.o);
      pts[k * 3] = st.o[0]; pts[k * 3 + 1] = st.o[1]; pts[k * 3 + 2] = st.o[3];
    }
  }

  function inkStem(g, st, i, t, C) {
    const off = i * C / INK.stems + hash(i) * 2, n = Math.floor((t + off) / C), u = ((t + off) % C) / C, pts = st.pts;
    const grow = EX.ease.inOut(EX.seg(u, 0.1, 0.42)), die = EX.seg(u, 0.8, 1), alpha = 1 - EX.ease.inOut(EX.seg(u, 0.86, 1));
    if (grow <= 0) return;
    inkStemGeo(i, n, st, t, pts);
    const top = grow * INK.M, last = Math.floor(top);
    g.strokeStyle = INK.ink; g.lineCap = 'round'; g.globalAlpha = alpha * 0.92;
    for (let k = 0; k < last && k < INK.M; k++) {
      g.lineWidth = Math.max(0.6, (3.4 - k * 0.24) * pts[k * 3 + 2]); g.beginPath(); g.moveTo(pts[k * 3], pts[k * 3 + 1]); g.lineTo(pts[k * 3 + 3], pts[k * 3 + 4]); g.stroke();
    }
    for (let k = 3; k < last; k += 3) {
      const x = pts[k * 3], y = pts[k * 3 + 1], s = pts[k * 3 + 2] * 11 * EX.ease.back(EX.seg(top, k, k + 2)), side = k % 2 ? 1 : -1, fall = die * die * 90;
      g.fillStyle = k % 6 ? INK.ink : INK.grey; g.beginPath(); g.ellipse(x + side * s * 0.8 + die * 30 * side, y + fall, s, s * 0.32, side * 0.6 + die * 3, 0, TAU); g.fill();
    }
    if (grow >= 1) inkFlower(g, pts, i, n, die, EX.seg(u, 0.42, 0.5));
    g.globalAlpha = 1;
  }

  function inkFlower(g, pts, i, n, die, open) {
    const x = pts[INK.M * 3], y = pts[INK.M * 3 + 1], s = pts[INK.M * 3 + 2] * 9 * EX.ease.back(open), red = (i + n) % 3 === 0;
    for (let k = 0; k < 5; k++) {
      const a = k * TAU / 5 + i, fall = die * die * (60 + k * 25), dx = Math.cos(a) * s + die * (20 + k * 12);
      g.fillStyle = red ? INK.red : INK.ink; g.beginPath(); g.ellipse(x + dx, y + Math.sin(a) * s * 0.6 + fall, s * 0.75, s * 0.4, a + die * 4, 0, TAU); g.fill();
    }
    if (!red) return;
    g.fillStyle = INK.ink; g.beginPath(); g.arc(x, y, s * 0.25, 0, TAU); g.fill();
  }

  function inkSlash(g, st, tb) {
    if (tb < 0 || tb > 1.8) return;
    const prog = EX.ease.expo(EX.seg(tb, 0, 0.22)), fade = 1 - EX.seg(tb, 0.5, 1.8), N = 30, end = Math.floor(prog * N);
    g.strokeStyle = INK.ink; g.lineCap = 'butt';
    for (let b = 0; b < 9; b++) {
      g.globalAlpha = fade * (0.55 + hash(b * 3.7 + st.seed) * 0.45); g.lineWidth = 1.4 + hash(b + st.seed) * 2.4; g.beginPath();
      for (let s = 0; s <= end; s++) {
        const u = s / N, x = 70 + u * 500, y = 270 - u * 170 - Math.sin(u * Math.PI) * 40, w = (b - 4) * (5 - u * 4.4);
        if (hash(b * 31 + s * 7.3 + st.seed) < 0.18 + u * 0.4) g.moveTo(x, y + w); else g.lineTo(x, y + w);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  function inkStorm(g, tb, count) {
    if (tb < 0 || tb > 4.5) return;
    g.fillStyle = INK.red;
    for (let j = 0; j < count; j++) {
      const u = (tb - 0.15 - hash(j) * 1.2) / 2.8; if (u <= 0 || u >= 1) continue;
      const x = -40 + u * 740 + Math.sin(j * 1.7 + u * 6) * 26, y = 50 + hash(j * 2.3) * 230 + Math.sin(u * 5 + j) * 18 - u * 60, s = 2.5 + hash(j * 5.1) * 3.5;
      g.globalAlpha = Math.min(1, (1 - u) * 4); g.beginPath(); g.ellipse(x, y, s, s * 0.45, u * 9 + j, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }

  function inkRocks(g, st, t) {
    const o = st.o;
    for (let r = 0; r < INK_ROCKS.length; r++) {
      const R = INK_ROCKS[r]; inkProject(st, R.x, 0, R.z, o);
      const w = (R.b[0][3] * 3.4 + 40) * o[3] * (0.6 + st.wash * 0.8);
      g.globalAlpha = st.wash; g.drawImage(st.pool, o[0] - w / 2, o[1] - w * 0.16, w, w * 0.375); g.globalAlpha = 1;
    }
    const ord = st.rord;
    for (let r = 0; r < INK_ROCKS.length; r++) { inkProject(st, INK_ROCKS[r].x, 0, INK_ROCKS[r].z, o); st.rz[r] = o[2]; }
    ord.sort((a, b) => st.rz[b] - st.rz[a]);
    for (let j = 0; j < ord.length; j++) {
      const R = INK_ROCKS[ord[j]];
      for (let k = 0; k < R.b.length; k++) { const b = R.b[k]; inkProject(st, R.x + b[0], b[1], R.z + b[2], o); inkBlob(g, st, o[0], o[1], b[3] * o[3], ord[j] * 7 + k, t); }
    }
  }

  function inkSetup(stage, L) {
    const g = ctx2d(stage), ptr = pointer(stage), st = { cy: 1, sy: 0, lx: 0, ly: 0, o: new Float32Array(4), pts: new Float32Array((INK.M + 1) * 3), rz: new Float32Array(INK_ROCKS.length), rord: INK_ROCKS.map((_, i) => i), brk: 0.3, wash: 1, wind: 0, seed: 0, yawP: 0, paper: inkPaper(), ridges: inkRidges(), pool: inkPool(), hit: -99, seen: 0 };
    return (t, dt) => {
      const p = L.p, k = Math.min(1, dt * 2);
      st.yawP += ((ptr.on ? (ptr.x / W - 0.5) * 1.4 : 0) - st.yawP) * k;
      if (ptr.down !== st.seen) { st.seen = ptr.down; st.hit = t; }
      const yaw = 0.35 * Math.sin(t * TAU / 40) + t * 0.03 + st.yawP, beat = (t - 2) % INK.beat, tb = t - st.hit < 4.5 ? t - st.hit : beat;
      st.cy = Math.cos(yaw); st.sy = Math.sin(yaw); st.lx = -0.75 * st.cy + 0.2 * st.sy; st.ly = -0.55; st.brk = p.brk; st.wash = p.wash; st.seed = Math.floor((t - 2) / INK.beat);
      st.wind = tb > 0.1 && tb < 3 ? Math.sin(EX.seg(tb, 0.1, 3) * Math.PI) : 0;
      g.drawImage(st.paper, 0, 0);
      const rx = ((-yaw * 300) % 1280 + 1280) % 1280;
      g.drawImage(st.ridges, -rx, 0); g.drawImage(st.ridges, 1280 - rx, 0);
      g.fillStyle = INK.red; g.globalAlpha = 0.88; g.beginPath(); g.arc(500 - yaw * 40, 74, 24, 0, TAU); g.fill(); g.globalAlpha = 1;
      inkRocks(g, st, t);
      for (let i = 0; i < INK.stems; i++) inkStem(g, st, i, t, p.cycle);
      inkStorm(g, tb, p.petals);
      inkSlash(g, st, tb);
      g.globalAlpha = 0.5; g.drawImage(st.paper, 0, 0, 160, 90, 0, 0, W, H); g.globalAlpha = 1;
    };
  }

  EX.add({
    cat: 'style', id: 'style-x-inktoon', title: 'Ink-wash toon 3D: rocks and stems that grow and shed in sumi-e',
    aka: 'trending on X, 2026; sumi-e NPR, ink-wash shader, toon shading with ink outlines, non-photorealistic rendering',
    tool: 'Canvas 2D (3D projection, two-band toon light, broken outlines, analytic petal storm)', runs: 'CPU',
    notice: 'Ink-wash toon is real 3D rendered like a brush-and-ink print: two flat light bands, outlines that break up like a dry brush, soft ink pools and a lot of empty paper with one red accent. People share it because a game or 3D scene suddenly looks hand-painted, and the calm drift makes the sharp action beats hit harder. Here the camera drifts around toon-lit rocks while stems grow, flower, shed their petals and respawn in a Delay, Grow, Keep, Die cycle, and every few seconds a brush slash and a petal storm cut through. Move the pointer to turn the camera, and press for a slash.',
    use: 'game trailers, title cards, calm scene backgrounds, poetry and tea brand loops, seasonal greetings',
    params: [
      { key: 'cycle', label: 'Grow cycle', min: 6, max: 20, step: 1, value: 11, unit: ' s' },
      { key: 'brk', label: 'Line break', min: 0, max: 0.7, step: 0.05, value: 0.35 },
      { key: 'wash', label: 'Ink pool', min: 0, max: 1, step: 0.05, value: 0.8 },
      { key: 'petals', label: 'Storm petals', min: 0, max: 160, step: 10, value: 90 },
    ],
    prompt: 'STYLE RECIPE, ink-wash toon 3D (sumi-e NPR, trending on X in 2026). Palette: rice paper #EDE6D6, sumi ink #1C1A18, wash grey #6E6A63, indigo shadow tint #2E3A59, one vermilion accent #C23B22 (sun disc, a few flowers, storm petals). Render real 3D forms (rocks, stems, leaves) with two-band quantized toon light and indigo-tinted shadows, outlines that break up with noise like a dry brush (break amount {brk}), a soft uneven ink-wash pool under each form (strength {wash}), faint distant ridges in wash and a silk or paper grain over the frame. Composition: flat areas, a lot of empty paper, forms low in the frame. Motion: a slow drifting camera; stems, leaves and flowers grow from 0 to 1 and shed in staggered groups with eased timing in a Delay, Grow, Keep, Die cycle of {cycle} that respawns forever; at regular beats one fast dry-brush slash and a storm of {petals} red petals sweep across. Do not copy a specific game or painting.',
    setup: inkSetup,
  });

  const VJ_SCENE = `
uniform float uB; uniform vec2 uLook;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float sdBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float sdTorus(vec3 p,vec2 t){return length(vec2(length(p.xz)-t.x,p.y))-t.y;}
float pulse(){return exp(-fract(uB)*5.);}
float skull(vec3 p){
  vec3 q=vec3(abs(p.x),p.y,p.z);
  float d=length((p-vec3(0,.25,-.08))*vec3(1.,1.04,.9))-.92;
  d=smin(d,sdBox(p-vec3(0,-.3,.3),vec3(.4,.28,.36),.2),.3);
  d=max(d,-(length(q-vec3(1.02,-.28,.35))-.42));
  d=max(d,-(length(q-vec3(.34,-.04,.8))-.23));
  d=max(d,-sdBox(p-vec3(0,-.32,.9),vec3(.04,.1,.2),.03));
  vec3 j=p-vec3(0,-.78-.06*pulse(),.3);
  d=min(d,max(sdBox(j,vec3(.42,.1,.34),.08),-(length(j.xz+vec2(0,.5))-.4)));
  vec3 t=p-vec3(0,-.6,.66);float id=clamp(floor(t.x/.1+.5),-3.,3.);t.x-=id*.1;
  d=min(d,sdBox(t,vec3(.033,.06,.04),.012));
  return d;
}
vec2 map(vec3 p){
  float s=skull(p);vec2 r=vec2(s,1.);
  vec3 a=p;a.yz*=rot(.5);a.xz*=rot(uB*PI/4.);
  float r1=sdTorus(a,vec2(1.55,.045));if(r1<r.x)r=vec2(r1,2.);
  vec3 b=p;b.xy*=rot(-.4);b.yz*=rot(PI*.5);b.xz*=rot(-uB*PI/8.);
  float r2=sdTorus(b,vec2(1.85,.03));if(r2<r.x)r=vec2(r2,3.);
  vec3 c=p;c.xz*=rot(uB*PI/8.);float an=atan(c.z,c.x),sec=TAU/12.,id=floor(an/sec+.5);c.xz*=rot(-id*sec);
  float cu=sdBox(c-vec3(2.2,.0+.12*sin(id*1.7+uB*PI/2.),0),vec3(.07),.02);if(cu<r.x)r=vec2(cu,4.);
  return r;
}
vec3 nrm(vec3 p){vec2 e=vec2(.002,-.002);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
vec3 tunnel(vec3 rd){
  float r=length(rd.xy),a=atan(rd.y,rd.x);
  float v=.35/max(r,.04)+uB*.5,u=a/TAU*24.+uB/16.*3.;
  float gl=smoothstep(.05,0.,.5-abs(fract(u)-.5))+smoothstep(.07,0.,.5-abs(fract(v)-.5));
  float fade=smoothstep(.0,.5,r);
  vec3 c=mix(vec3(.48,.24,1.),vec3(.71,1.,.22),step(.5,fract(floor(v)*.5)));
  return c*gl*fade*(.35+.65*pulse())*.8+vec3(.03,.03,.04);
}
`;
  const VJ_MAIN = `
const float TAU=6.2831853;
${VJ_SCENE}
void main(){
  vec2 uv=(vUv*uRes-.5*uRes)/uRes.y;
  vec3 ro=vec3(0,0,6.4);vec3 rd=normalize(vec3(uv,-1.55));
  float yaw=.45*sin(uB*PI/8.)+uLook.x,pit=.12*sin(uB*PI/4.)+uLook.y;
  ro.yz*=rot(pit);rd.yz*=rot(pit);ro.xz*=rot(yaw);rd.xz*=rot(yaw);
  float t=0.;vec2 h=vec2(0);
  for(int i=0;i<96;i++){h=map(ro+rd*t);if(h.x<.001||t>12.)break;t+=h.x*.9;}
  vec3 col=tunnel(rd);
  if(t<12.){
    vec3 p=ro+rd*t,n=nrm(p),l=normalize(vec3(.4,.9,.6));
    float dif=max(dot(n,l),0.),fr=pow(1.-max(dot(n,-rd),0.),3.),sp=pow(max(dot(reflect(rd,n),l),0.),32.);
    vec3 base=vec3(.05,.05,.07)+vec3(.12)*dif+vec3(.8)*sp*.5;
    vec3 q=vec3(abs(p.x),p.y,p.z);
    if(h.y<1.5){
      float sweep=mix(-1.3,1.4,fract(uB/4.)),band=smoothstep(.06,0.,abs(p.y-sweep));
      float seam=smoothstep(.02,0.,abs(fract(p.y*4.+.25)-.5)-.47)*step(.0,p.z);
      base+=vec3(0,.9,1.)*(band*1.4+seam*.35*(.4+.6*pulse()))+vec3(0,.9,1.)*fr*.6;
      base+=vec3(1,.18,.33)*smoothstep(.34,.12,length(q-vec3(.34,-.04,.68)))*(1.2+2.*pulse());
    }else if(h.y<2.5)base=vec3(1,.18,.33)*(1.3+.7*pulse());
    else if(h.y<3.5)base=vec3(0,.9,1.)*(1.1+.5*step(.5,fract(uB*.5)));
    else base=vec3(.71,1.,.22)*(.6+1.4*pulse());
    col=mix(base,col,smoothstep(6.,12.,t));
  }
  o=vec4(col,1.);
}`;
  const VJ_POST = `
uniform sampler2D uScene; uniform float uB,uGlow,uFringe,uStrobe;
void main(){
  vec2 uv=vUv,d=uv-.5;float k=uFringe*.006*length(d)*2.;
  vec3 c=vec3(texture(uScene,uv+d*k).r,texture(uScene,uv).g,texture(uScene,uv-d*k).b);
  vec3 bl=vec3(0);
  for(int i=0;i<16;i++){float a=float(i)*2.39996,r=(float(i)+1.)/16.;vec2 o2=vec2(cos(a),sin(a))*r*vec2(.05,.09);bl+=max(texture(uScene,uv+o2).rgb-.45,0.)*(1.2-r);}
  c+=bl/16.*uGlow*3.;
  float fl=uStrobe*exp(-fract(uB/4.)*4.*9.);c+=vec3(fl);
  c*=1.-.55*dot(d,d)*2.;c*=.94+.06*sin(uv.y*uRes.y*3.14159);
  c+=(hash21(uv*uRes+fract(uB*7.31)*97.)-.5)*.07;
  o=vec4(c,1.);
}`;

  function vjSetup(stage, L) {
    const g = ctx2d(stage), G = EX.G;
    if (!G.gl) { g.fillStyle = '#07070A'; g.fillRect(0, 0, W, H); g.fillStyle = '#F2F2F0'; g.font = `600 16px ${FONT}`; g.textAlign = 'center'; g.fillText('This card needs WebGL2.', W / 2, H / 2); return () => {}; }
    const scene = G.prog(VJ_MAIN), post = G.prog(VJ_POST), tgt = G.target(W, H), ptr = pointer(stage), look = [0, 0];
    const uS = { uB: 0, uLook: look }, uP = { uScene: tgt, uB: 0, uGlow: 1, uFringe: 1, uStrobe: 1 };
    return (t, dt) => {
      const p = L.p, k = Math.min(1, dt * 3), b = t * p.bpm / 60;
      look[0] += ((ptr.on ? (ptr.x / W - 0.5) * 1.2 : 0) - look[0]) * k; look[1] += ((ptr.on ? (ptr.y / H - 0.5) * 0.6 : 0) - look[1]) * k;
      uS.uB = b; uP.uB = b; uP.uGlow = p.glow; uP.uFringe = p.fringe; uP.uStrobe = p.strobe;
      G.draw(scene, tgt, uS); G.draw(post, null, uP, W, H); G.copy(g, W, H);
    };
  }

  EX.add({
    cat: 'style', id: 'style-x-vjskull', title: 'Seamless VJ loop: a skull machine locked to a beat grid',
    aka: 'trending on X, 2026; VJ loop, stage visual, Eevee loop, beat-synced motion graphics, perfect loop',
    tool: 'WebGL2 (ray-marched SDF skull and rings, then a post pass for bloom, fringe, strobe and grain)', runs: 'GPU',
    notice: 'A VJ loop is a short clip that plays behind a DJ or band: a centered sculptural object in a black void, neon light and a loop with no visible seam. People share them because a perfect loop on the beat is hypnotic and every artist can use it on stage. Here every period divides 16 beats, so the rings, the light sweep, the tunnel scroll and the camera sway all end on frame 0, while pulses hit each beat and a strobe opens each bar. Move the pointer to look around the skull.',
    use: 'stage and club screens, music visualizers, album and track loops, live stream backgrounds',
    params: [
      { key: 'bpm', label: 'Tempo', min: 80, max: 160, step: 1, value: 120, unit: ' bpm' },
      { key: 'glow', label: 'Bloom', min: 0, max: 2, step: 0.05, value: 1 },
      { key: 'fringe', label: 'Chromatic fringe', min: 0, max: 3, step: 0.1, value: 1.2 },
      { key: 'strobe', label: 'Bar strobe', min: 0, max: 1, step: 0.05, value: 0.5 },
    ],
    prompt: 'STYLE RECIPE, seamless VJ loop (beat-locked sculptural loop, trending on X in 2026). Palette: void black #07070A, hot pink #FF2D55, cyan #00E5FF, acid green #B4FF39, violet #7A3CFF; high contrast, only two or three neon accents at once. Subject: an invented mechanical skull at the center with orbiting emissive rings and a halo of small cubes, inside a scrolling neon grid tunnel. Look: dark metal with cyan rim light, emissive strips and glowing eye sockets, bloom strength {glow}, chromatic fringe {fringe} at the edges, fine grain and faint scanlines, symmetric framing for screens and stages. Motion: tempo {bpm}; the loop is 16 beats and every period divides it (rings turn once every 8 or 16 beats, the light sweep climbs every 4 beats, the tunnel scrolls half a cell per beat, the camera sways over 16 beats), so the last frame equals frame 0; constant-speed rotation hides the loop point; a pulse on every beat (eyes, jaw, cubes) and a white strobe of strength {strobe} on the first beat of each bar. Do not copy a specific post or artwork.',
    setup: vjSetup,
  });
})();
