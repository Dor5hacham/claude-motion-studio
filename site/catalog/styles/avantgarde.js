/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Art style cards for the early avant-garde: Italian Futurism as multiplied speed forms, Suprematism as weightless planes that leave a black square, and an Art Deco sunburst gate in gold leaf.
(function () {
  const W = 640, H = 360, CX = 320, CY = 180, TAU = Math.PI * 2;
  const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctx2d = c => /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const rgbOf = hex => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const mixRgb = (a, b, k) => `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)})`;

  function track(stage) {
    const p = { x: CX, y: CY, cx: CX, cy: CY, inside: false, last: -9, now: 0, on: false, clicks: 0 };
    const at = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * stage.width / r.width, (e.clientY - r.top) * stage.height / r.height]; };
    stage.onpointermove = e => { const q = at(e); p.x = q[0]; p.y = q[1]; p.last = p.now; p.inside = true; };
    stage.onpointerleave = () => { p.inside = false; };
    stage.onpointerdown = e => { const q = at(e); p.cx = q[0]; p.cy = q[1]; p.clicks++; };
    return p;
  }

  function sense(p, t) { p.now = t; p.on = p.inside && t - p.last < 4; }

  function grain(seed, count, weave, dark, light) {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(seed);
    g.fillStyle = `rgba(${dark},${weave})`;
    for (let x = 0; x < W; x += 3) g.fillRect(x, 0, 1, H);
    for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
    for (let i = 0; i < count; i++) {
      g.fillStyle = i % 2 ? `rgba(${dark},${(r() * 0.1).toFixed(3)})` : `rgba(${light},${(r() * 0.1).toFixed(3)})`;
      g.fillRect(r() * W, r() * H, 1 + r() * 1.8, 1 + r());
    }
    return c;
  }

  const FUT = { green: '#2E7D4F', blue: '#2B6CB0', pink: '#E8A7B4', red: '#D5322A', cream: '#F3EFE4', black: '#1B1B1B', tan: '#D8CCB0',
    words: ['VRRAAM', 'TRRRAK', 'ZUUUM', 'FSSSH', 'KLANG', 'BRRUUM'], echo: [1, 0.66, 0.46, 0.32], lag: 0.05, span: 960,
    fan: ['#F3EFE4', '#2B6CB0', '#E8A7B4', '#1B1B1B', '#2E7D4F', '#F3EFE4', '#D5322A'], fanAt: [0, 0.21, -0.12, 0.3, 0.05, -0.2, 0.14] };
  const RUN = [
    { ang: -0.16, ax: 320, ay: 236, size: 1.5, per: 2.6, step: 300, ph: 0.3, fill: 0 },
    { ang: Math.PI + 0.11, ax: 330, ay: 96, size: 0.96, per: 1.9, step: 250, ph: 1.9, fill: 1 },
    { ang: -0.62, ax: 250, ay: 196, size: 0.66, per: 1.45, step: 215, ph: 4.1, fill: 2 },
  ];
  const INK = rgbOf(FUT.black), LITE = rgbOf(FUT.cream);

  const burst = u => { const n = Math.floor(u), q = Math.min(1, (u - n) / 0.55); return n + (q < 0.12 ? 0.18 * (q / 0.12) ** 2 : 0.18 + 0.82 * (1 - (1 - (q - 0.12) / 0.88) ** 4)); };
  const warp = (r, t) => t / r.per + 0.2 * Math.sin(0.7 * t + r.ph) + r.ph;
  const travel = (r, t) => burst(warp(r, t)) * r.step;

  function runnerAt(r, d, out) {
    const m = ((d % FUT.span) + FUT.span) % FUT.span - FUT.span / 2;
    out.x = r.ax + Math.cos(r.ang) * m; out.y = r.ay + Math.sin(r.ang) * m;
  }

  function futDab(g, r, x, y, ang, rgb, shade) {
    const l = 3.5 + r() * 5.5, c = Math.cos(ang) * l, s = Math.sin(ang) * l;
    g.strokeStyle = mixRgb(rgb, shade < 0 ? INK : LITE, Math.abs(shade)); g.lineWidth = 2 + r() * 1.7;
    g.beginPath(); g.moveTo(x - c, y - s); g.lineTo(x + c, y + s); g.stroke();
  }

  function futClipping(g, r, x, y, ang) {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.fillStyle = 'rgba(27,27,27,.28)'; g.fillRect(-58, -36, 120, 78);
    g.fillStyle = '#e3d8bd'; g.fillRect(-60, -39, 120, 78);
    g.fillStyle = 'rgba(27,27,27,.86)'; g.fillRect(-52, -31, 74, 9); g.fillRect(-52, -18, 104, 2);
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 2; col++) {
        let x0 = -52 + col * 54;
        for (let k = 0; k < 9 && x0 < -52 + col * 54 + 44; k++) { const w = 3 + r() * 8; g.fillStyle = `rgba(27,27,27,${(0.35 + r() * 0.3).toFixed(2)})`; g.fillRect(x0, -11 + row * 6, w, 2.2); x0 += w + 2; }
      }
    }
    g.restore();
  }

  function futGround() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(41), cols = [FUT.blue, FUT.cream, FUT.green, FUT.pink, FUT.tan].map(rgbOf);
    g.fillStyle = FUT.tan; g.fillRect(0, 0, W, H); g.lineCap = 'round';
    for (let i = 0; i < 9500; i++) {
      const x = r() * W, y = r() * H, ang = Math.atan2(y - 440, x + 100), n = EX.noise(x * 0.008, y * 0.008, 1.7);
      const sec = Math.floor((ang + 1.7) * 8 + (n - 0.5) * 0.7), ring = Math.floor(Math.hypot(x + 100, y - 440) / 120 + (n - 0.5) * 0.9), sky = ang < -0.72 + (ring % 2) * 0.16;
      let k = sec % 2 === 0 ? (sky ? 0 : 2) : [1, 3, 4, sky ? 2 : 0][(sec + ring * 3) % 4];
      if (r() < 0.07) k = Math.floor(r() * 5);
      futDab(g, r, x, y, ang + (sec % 2 ? Math.PI / 2 : 0) + (r() - 0.5) * 0.5, cols[k], r() * 0.5 - 0.25 + (ring % 2 ? 0.08 : -0.06));
    }
    futClipping(g, r, 92, 284, -0.21); futClipping(g, r, 566, 52, 0.15);
    g.strokeStyle = 'rgba(27,27,27,.5)'; g.lineWidth = 1.2;
    for (let j = 0; j < 6; j++) { g.beginPath(); g.arc(-100, 440, 240 + j * 120, -1.5, -0.05); g.stroke(); }
    return c;
  }

  function futTile(hex, seed) {
    const c = canvas2d(64, 64), g = ctx2d(c), r = EX.rng(seed), base = rgbOf(hex);
    g.fillStyle = hex; g.fillRect(0, 0, 64, 64); g.lineCap = 'round';
    for (let i = 0; i < 170; i++) futDab(g, r, r() * 64, r() * 64, (r() - 0.5) * 0.6, base, r() * 0.62 - 0.3);
    return c;
  }

  function futFan(g, tt, px, py) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (let k = 3; k >= 0; k--) {
      const t = tt - k * 0.07, base = burst(t / 3.1 + 0.15 * Math.sin(0.6 * t)) * 1.1;
      for (let j = 0; j < 7; j++) {
        const a = base + j * TAU / 7 + FUT.fanAt[j], w = 0.1 + 0.05 * (j % 3);
        g.globalAlpha = 0.115; g.fillStyle = FUT.fan[j];
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * 820, py + Math.sin(a) * 820); g.lineTo(px + Math.cos(a + w) * 820, py + Math.sin(a + w) * 820); g.closePath(); g.fill();
        if (k) continue;
        g.globalAlpha = 0.6; g.strokeStyle = FUT.black; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a + w) * 820, py + Math.sin(a + w) * 820); g.stroke();
      }
    }
    g.globalAlpha = 1;
  }

  function futForm(g, st, r, q, spin, alpha) {
    const c = Math.cos(r.ang) * r.size, s = Math.sin(r.ang) * r.size;
    g.setTransform(c, s, -s, c, q.x, q.y); g.globalAlpha = alpha;
    g.fillStyle = st.pat[r.fill]; g.beginPath(); g.moveTo(-64, -24); g.lineTo(76, 0); g.lineTo(-64, 24); g.lineTo(-38, 0); g.closePath(); g.fill();
    g.fillStyle = st.pat[(r.fill + 2) % 4]; g.beginPath(); g.moveTo(-34, -44); g.lineTo(48, -10); g.lineTo(-50, -10); g.closePath(); g.fill();
    g.strokeStyle = FUT.black; g.lineWidth = 1.3 / r.size; g.beginPath(); g.moveTo(-64, -24); g.lineTo(76, 0); g.lineTo(-64, 24); g.stroke();
    g.lineWidth = 3.2; g.lineCap = 'butt';
    for (let j = 0; j < 3; j++) {
      g.strokeStyle = j === 1 ? FUT.cream : FUT.black;
      g.beginPath(); g.arc(-10, 8, 18 + j * 10, spin + j * 0.9, spin + j * 0.9 + 2.3); g.stroke();
    }
  }

  function futForce(g, r, vel, force) {
    const len = Math.min(300, 26 + Math.abs(vel) * 0.42) * force / r.size;
    g.globalAlpha = 1; g.lineCap = 'round';
    for (let j = -3; j <= 3 && len > 1; j++) {
      const a = j * 0.075, l = len * (1 - Math.abs(j) * 0.2);
      g.strokeStyle = j % 2 ? FUT.cream : FUT.black; g.lineWidth = (j ? 1.3 : 2.2) / r.size;
      g.beginPath(); g.moveTo(80, j * 3); g.lineTo(80 + Math.cos(a) * l, j * 3 + Math.sin(a) * l); g.stroke();
    }
  }

  function futRunner(g, st, r, tt, p) {
    const n = Math.round(p.echo), q = st.q;
    for (let k = n; k >= 0; k--) {
      const d = travel(r, tt - k * FUT.lag);
      runnerAt(r, d, q);
      futForm(g, st, r, q, d / 26, k ? 0.5 * (1 - k / (n + 1)) : 1);
    }
    futForce(g, r, (travel(r, tt) - travel(r, tt - 0.03)) / 0.03, p.force);
  }

  function futType(g, st, r, i, tt, scale) {
    const u = warp(r, tt), n = Math.floor(u), age = (u - n) * r.per, q = st.q;
    if (scale <= 0 || u - n > 0.84) return;
    const word = FUT.words[(n * 5 + i * 2) % FUT.words.length], side = (n + i) % 2 ? 1 : -1, flip = Math.cos(r.ang) < 0 ? -1 : 1;
    const c = Math.cos(r.ang - 0.07 * side), s = Math.sin(r.ang - 0.07 * side);
    runnerAt(r, (n + 0.62) * r.step, q);
    let off = side * (46 * r.size + 16), back = 0;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = 1;
    for (let k = 0; k < 4; k++) {
      const a = EX.seg(age, k * 0.11, k * 0.11 + 0.1), size = scale * (18 + 16 * r.size) * FUT.echo[k];
      if (a <= 0) break;
      const z = (0.55 + 0.45 * EX.ease.out(a)) * flip;
      g.setTransform(c * z, s * z, -s * z, c * z, q.x - s * off - c * back, q.y + c * off - s * back);
      g.font = i % 2 ? `italic 900 ${size.toFixed(1)}px Georgia, "Times New Roman", serif` : `900 ${size.toFixed(1)}px "Arial Black", Impact, sans-serif`;
      g.fillStyle = k === 1 ? FUT.red : FUT.black; g.fillText(word, 0, 0);
      off += side * size * 0.82; back += size * 1.05;
    }
  }

  function futShatter(g, st, tt) {
    const age = (tt - st.kickT) / 1.1;
    if (age < 0 || age >= 1) return;
    const e = EX.ease.expo(age);
    g.setTransform(1, 0, 0, 1, st.ptr.cx, st.ptr.cy); g.lineCap = 'round'; g.globalAlpha = 1;
    for (let j = 0; j < 16; j++) {
      const a = j * TAU / 16 + 0.4 * Math.sin(j * 12.9), r0 = 14 + (150 + 130 * Math.abs(Math.sin(j * 7.3))) * e, l = 70 * (1 - e) + 6;
      g.strokeStyle = j % 3 ? FUT.black : FUT.red; g.lineWidth = j % 3 ? 1.6 : 3;
      g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * (r0 + l), Math.sin(a) * (r0 + l)); g.stroke();
    }
  }

  function futFrame(g, st, t, dt, p) {
    const tt = t * p.speed, ptr = st.ptr;
    if (ptr.clicks !== st.clicks) { st.clicks = ptr.clicks; st.kickT = tt; }
    st.wgt += ((ptr.on ? 1 : 0) - st.wgt) * Math.min(1, dt * 4);
    const px = EX.lerp(452 + 40 * Math.sin(tt * 0.23), ptr.x, st.wgt), py = EX.lerp(128 + 30 * Math.sin(tt * 0.31 + 1), ptr.y, st.wgt);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(st.ground, 0, 0);
    futFan(g, tt, px, py);
    for (let i = 0; i < RUN.length; i++) futRunner(g, st, RUN[i], tt, p);
    for (let i = 0; i < RUN.length; i++) futType(g, st, RUN[i], i, tt, p.type);
    futShatter(g, st, tt);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(st.grain, 0, 0);
  }

  EX.add({
    cat: 'style', id: 'style-avantgarde-futurism', title: 'Italian Futurism: speed forms that multiply', aka: '1909 to about 1916, Italy (Milan, Rome); dynamism, lines of force, Divisionism, words in freedom',
    tool: 'Canvas 2D (time-sampled echo copies, stippled pattern fills, burst easing, kinetic type)', runs: 'CPU',
    notice: 'Futurism started in Italy in 1909 and painted speed itself: broken Divisionist dabs of color, lines of force in front of a form and contours repeated into a blur. Here three wedge forms cross a stippled ground in sudden bursts, each one drawn again at earlier moments as echo copies, while a fan of planes whips around a turning center and sound words shrink with each echo. The view never moves and nothing rests for long. Move the pointer to carry the turning center; click to shatter lines of force from that point.',
    use: 'sport and racing titles, launch stings, energetic transitions, posters that must feel fast and loud',
    params: [
      { key: 'echo', label: 'Echo copies', min: 4, max: 8, step: 1, value: 6 },
      { key: 'speed', label: 'Speed', min: 0.4, max: 2, step: 0.1, value: 1, unit: 'x' },
      { key: 'force', label: 'Lines of force', min: 0, max: 1.6, step: 0.1, value: 1 },
      { key: 'type', label: 'Type loudness', min: 0, max: 1.6, step: 0.1, value: 1 },
    ],
    prompt: 'STYLE RECIPE, Italian Futurism in motion. Palette: green #2E7D4F and blue #2B6CB0 for earth and sky, pink #E8A7B4, red #D5322A, cream #F3EFE4, ink black #1B1B1B, newsprint tan #D8CCB0. Shapes: sharp wedges, rotating arcs, broken planes, straight lines of force, crossing arcs for sound. Texture: short Divisionist dabs of broken color over the whole ground and inside every form, two pasted newsprint clippings, canvas grain. Composition: no symmetry and no calm center; planes fan out from a turning point that sits off-center. Motion: the camera is fixed and the objects move at {speed} speed; each move is a burst with a short ease-in and a long ease-out at unequal intervals; every moving form leaves {echo} echo copies behind it, sampled 50 ms apart; lines of force extend in front of the form at {force} length and grow with its velocity; sound words in heavy mixed type at {type} size pop on each burst and repeat smaller three times. No slow dissolves, hard cuts only.',
    setup(stage, L) {
      const g = ctx2d(stage), pat = [FUT.red, FUT.blue, FUT.green, FUT.pink].map((hex, i) => g.createPattern(futTile(hex, 50 + i), 'repeat'));
      const st = { ground: futGround(), grain: grain(43, 5000, 0.045, '40,28,16', '255,250,236'), pat, ptr: track(stage), q: { x: 0, y: 0 }, wgt: 0, clicks: 0, kickT: -9 };
      return (t, dt) => { sense(st.ptr, t); futFrame(g, st, t, Math.min(dt, 0.05), L.p); };
    },
  });

  const SUP = { black: '#121212', warm: '#F3EEE2', cool: '#E8ECEC', red: '#C9281F', yellow: '#E6B422', blue: '#1F4E9C', sq: 138, zx: 292, zy: 178, life: 40 };
  const COOL = rgbOf(SUP.cool);

  function supGround() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(61);
    g.fillStyle = SUP.warm; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) {
      const x = r() * W, y = r() * H, R = 60 + r() * 120, gr = g.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, i % 2 ? 'rgba(214,202,176,.10)' : 'rgba(255,255,250,.14)'); gr.addColorStop(1, 'rgba(230,220,200,0)');
      g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2);
    }
    g.lineCap = 'round';
    for (let i = 0; i < 520; i++) {
      const x = r() * W, y = r() * H, l = 14 + r() * 46, a = r() * Math.PI;
      g.strokeStyle = i % 2 ? `rgba(255,255,252,${(0.04 + r() * 0.07).toFixed(3)})` : `rgba(150,132,100,${(0.015 + r() * 0.03).toFixed(3)})`; g.lineWidth = 2 + r() * 5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    const v = g.createRadialGradient(CX, CY, 150, CX, CY, 400); v.addColorStop(0, 'rgba(160,138,100,0)'); v.addColorStop(1, 'rgba(160,138,100,.2)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    return c;
  }

  function supBrush() {
    const c = canvas2d(128, 128), g = ctx2d(c), r = EX.rng(67);
    for (let i = 0; i < 110; i++) {
      const y = r() * 128, x = r() * 128 - 30, l = 30 + r() * 90;
      g.strokeStyle = i % 2 ? `rgba(255,255,255,${(0.03 + r() * 0.08).toFixed(3)})` : `rgba(0,0,0,${(0.03 + r() * 0.07).toFixed(3)})`; g.lineWidth = 0.8 + r() * 2.4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (r() - 0.5) * 3); g.stroke();
    }
    return c;
  }

  function supCracks() {
    const c = canvas2d(128, 128), g = ctx2d(c), r = EX.rng(71);
    g.strokeStyle = 'rgba(226,214,188,.42)'; g.lineWidth = 0.6;
    for (let i = 0; i < 16; i++) {
      let x = r() * 128, y = r() * 128, a = r() * TAU;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 14; k++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y); }
      g.stroke();
    }
    return c;
  }

  function supOutline(kind, w, h, r) {
    const pts = [], wob = () => (r() - 0.5) * 1.1;
    if (kind === 1) {
      for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, rr = w / 2 + wob() * 0.7; pts.push(Math.cos(a) * rr, Math.sin(a) * rr); }
      return pts;
    }
    const cs = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    for (let i = 0; i < 4; i++) {
      const a = cs[i], b = cs[(i + 1) % 4], n = Math.max(1, Math.min(22, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 15)));
      for (let j = 0; j < n; j++) pts.push(EX.lerp(a[0], b[0], j / n) + (j ? wob() : 0), EX.lerp(a[1], b[1], j / n) + (j ? wob() : 0));
    }
    return pts;
  }

  function supForms(seed, n) {
    const r = EX.rng(seed * 97 + 13), cols = [SUP.black, SUP.red, SUP.yellow, SUP.blue, SUP.black], fs = [];
    const add = (kind, w, h, u, v, rot, ci) => fs.push({ kind, w, h, u, v, rot, rgb: rgbOf(cols[ci]), black: cols[ci] === SUP.black, pts: supOutline(kind, w, h, r),
      du: (r() - 0.5) * 2.2, dv: (r() - 0.5) * 1.5, turn: (r() - 0.5) * 0.16, turnAt: 13 + r() * 8, far: 0.7 + r() * 0.3, delay: 0, dur: 6, s0: 0.3, s1: 1,
      x: SUP.zx, y: SUP.zy, sc: 1, ro: 0, k: 0, ox: 0, oy: 0, vx: 0, vy: 0 });
    add(0, SUP.sq, SUP.sq, -170 + r() * 40, -34 + r() * 30, (r() - 0.5) * 0.08, 0);
    add(0, 240 + r() * 70, 10 + r() * 7, 34 + r() * 20, 42 + r() * 26, 0, 0);
    add(0, 84 + r() * 40, 54 + r() * 26, 96 + r() * 60, -52 + r() * 22, (r() - 0.5) * 0.06, 1 + (seed + 2) % 3);
    const d = 38 + r() * 20; add(1, d, d, -52 + r() * 70, -84 + r() * 26, 0, [0, 3, 1][Math.floor(r() * 3)]);
    for (let i = 4; i < n; i++) {
      const bar = r() < 0.66, w = bar ? 30 + r() * 74 : 15 + r() * 26, h = bar ? 5 + r() * 7 : w * (0.6 + r() * 0.6);
      add(0, w, h, (r() - 0.5) * 470, (r() - 0.5) * 190, (r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.1, Math.floor(r() * 5));
    }
    fs.forEach((f, i) => { f.delay = 1 + i * 0.5; });
    fs[0].delay = 1.2; fs[0].dur = 9; fs[0].s0 = 1; fs[0].s1 = 0.42 + r() * 0.14;
    return fs;
  }

  function supPush(f, ptr, dt) {
    if (ptr.on) {
      const dx = f.x - ptr.x, dy = f.y - ptr.y, d = Math.hypot(dx, dy) || 1, k = Math.max(0, 1 - d / 170);
      f.vx += dx / d * k * k * 110 * dt; f.vy += dy / d * k * k * 110 * dt;
    }
    f.vx += (-0.35 * f.ox - 0.9 * f.vx) * dt; f.vy += (-0.35 * f.oy - 0.9 * f.vy) * dt;
    f.ox += f.vx * dt; f.oy += f.vy * dt;
  }

  function supPlace(st, f, i, m, tilt, drift, dt) {
    const io = EX.ease.inOut, sq = st.forms[0], e = io(EX.seg(m, f.delay, f.delay + f.dur)), far = Math.max(0, m - f.delay) * drift;
    const u = f.u + f.du * far, v = f.v + f.dv * far, ct = Math.cos(tilt), sn = Math.sin(tilt), rec = io(EX.seg(m, 22, 35)) * f.far;
    const sx = i ? sq.x - sq.ox : SUP.zx, sy = i ? sq.y - sq.oy : SUP.zy;
    const x = EX.lerp(sx, CX + u * ct - v * sn, e), y = EX.lerp(sy, CY + u * sn + v * ct, e);
    supPush(f, st.ptr, dt);
    f.x = (i && e <= 0 ? x : CX + (x - CX) * (1 - 0.18 * rec)) + f.ox; f.y = (i && e <= 0 ? y : CY + (y - CY) * (1 - 0.18 * rec)) + f.oy;
    f.sc = EX.lerp(f.s0, f.s1, e) * (1 - 0.3 * rec);
    f.ro = EX.lerp(i ? tilt + f.rot : -0.03, tilt + f.rot, e) + f.turn * io(EX.seg(m, f.turnAt, f.turnAt + 7));
    f.k = 0.93 * io(EX.seg(m, 27 + f.delay * 0.5, 33 + f.delay * 0.5));
  }

  function supDraw(g, st, f) {
    const c = Math.cos(f.ro) * f.sc, s = Math.sin(f.ro) * f.sc, p = f.pts;
    g.setTransform(c, s, -s, c, f.x, f.y); g.beginPath(); g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.closePath(); g.globalAlpha = 1; g.fillStyle = mixRgb(f.rgb, COOL, f.k); g.fill();
    g.fillStyle = st.brush; g.fill();
    if (f.black) { g.globalAlpha = 1 - f.k; g.fillStyle = st.crack; g.fill(); g.globalAlpha = 1; }
  }

  function supFrame(g, st, t, dt, p) {
    const ptr = st.ptr, n = Math.round(p.forms);
    if (ptr.clicks !== st.clicks || t - st.t0 >= p.hold + SUP.life) { st.clicks = ptr.clicks; st.t0 = t; st.seed++; st.forms = supForms(st.seed, n); }
    const fs = st.forms, m = t - st.t0 - p.hold, tilt = p.tilt * Math.PI / 180;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(st.ground, 0, 0);
    for (let i = 0; i < fs.length; i++) supPlace(st, fs[i], i, m, tilt, p.drift, dt);
    for (let i = 1; i < fs.length; i++) supDraw(g, st, fs[i]);
    supDraw(g, st, fs[0]);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(st.grain, 0, 0);
  }

  EX.add({
    cat: 'style', id: 'style-avantgarde-suprematism', title: 'Suprematism: planes that leave the black square', aka: '1915 to the late 1920s, Russia (Petrograd, Moscow, Vitebsk); non-objective art, geometric abstraction, white on white',
    tool: 'Canvas 2D (hand-wobbled outlines, brush and craquelure pattern fills, long ease drift, soft pointer field)', runs: 'CPU',
    notice: 'Suprematism began in Russia in 1915 as painting reduced to flat squares, bars and circles in black, red, yellow and blue that float on a white ground with no horizon and no gravity. The piece starts from zero with one black square, then bars, a circle and colored planes slide out from behind it along one tilted axis, drift at a slow constant speed and turn a few degrees. At the end the forms move away into the white and lose contrast until they are white on white, and a hard cut starts a new arrangement. Move the pointer to push the planes gently; click to cut to a new arrangement.',
    use: 'gallery and museum idents, calm title cards, editorial openers, minimal brand films, loading states that feel weightless',
    params: [
      { key: 'forms', label: 'Forms', min: 5, max: 14, step: 1, value: 10, restart: true },
      { key: 'drift', label: 'Drift speed', min: 0, max: 3, step: 0.1, value: 1, unit: 'x' },
      { key: 'tilt', label: 'Axis tilt', min: -40, max: 40, step: 1, value: -24, unit: ' degrees' },
      { key: 'hold', label: 'Square hold', min: 1, max: 6, step: 0.5, value: 3, unit: ' s' },
    ],
    prompt: 'STYLE RECIPE, Suprematism in motion. Palette: black #121212, warm white ground #F3EEE2, cool white #E8ECEC, red #C9281F, yellow #E6B422, blue #1F4E9C. Shapes: the square first, then rectangles, long bars and one circle; flat planes with no outline, no shadow and no gradient. Texture: oil on canvas painted by hand, so edges wobble by half a pixel, brush strokes show inside each plane, fine cracks show in the black, and the ground has canvas weave. Composition: {forms} forms float off-center on white along one axis tilted {tilt}, with no horizon and no gravity. Motion: start from zero with one black square and hold it for {hold}; the other forms slide out from behind it with a 6 s ease-in-out, 0.5 s apart; then every form drifts at a constant slow speed ({drift}) and some turn a few degrees and stop. After 22 s the forms move away into the white and their color fades to cool white on warm white. End with a hard cut to a new arrangement. Nothing falls, bounces or casts a shadow.',
    setup(stage, L) {
      const g = ctx2d(stage);
      const st = { ground: supGround(), grain: grain(63, 4200, 0.04, '70,56,36', '255,255,255'), brush: g.createPattern(supBrush(), 'repeat'), crack: g.createPattern(supCracks(), 'repeat'),
        ptr: track(stage), seed: 1, forms: supForms(1, Math.round(L.p.forms)), t0: 0, clicks: 0 };
      return (t, dt) => { sense(st.ptr, t); supFrame(g, st, t, Math.min(dt, 0.05), L.p); };
    },
  });

  const DECO = { black: '#0D0D0F', gold: '#C8A232', silver: '#BFC3C7', ivory: '#F1E8D2', ebony: '#3A2317', jade: '#2E8B6A', x0: 78, x1: 562, y0: 26, y1: 334, base: 298, sun: 104, hw: 242, dh: 308, cycle: 40, shut: 34.5 };

  function decoLeaf(base, hi, lo, seed) {
    const c = canvas2d(256, 256), g = ctx2d(c), r = EX.rng(seed), b = rgbOf(base), lite = rgbOf(hi), dark = rgbOf(lo);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const k = r() * 0.34 - 0.14; g.fillStyle = mixRgb(b, k < 0 ? dark : lite, Math.abs(k)); g.fillRect(x * 32, y * 32, 32, 32); }
    g.fillStyle = 'rgba(50,28,4,.3)';
    for (let i = 0; i < 8; i++) { g.fillRect(i * 32, 0, 1, 256); g.fillRect(0, i * 32, 256, 1); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? `rgba(255,246,206,${(r() * 0.3).toFixed(3)})` : `rgba(52,28,2,${(r() * 0.24).toFixed(3)})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1); }
    return c;
  }

  function decoGround() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(77);
    g.fillStyle = '#1a110c'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 520; i++) { g.fillStyle = i % 3 ? `rgba(58,35,23,${(r() * 0.8).toFixed(3)})` : `rgba(8,6,6,${(r() * 0.7).toFixed(3)})`; g.fillRect(r() * W, 0, 1 + r() * 3, H); }
    const lac = g.createLinearGradient(0, DECO.y0, 0, DECO.y1); lac.addColorStop(0, '#16141a'); lac.addColorStop(0.5, DECO.black); lac.addColorStop(1, '#09090b');
    g.fillStyle = lac; g.fillRect(DECO.x0, DECO.y0, DECO.x1 - DECO.x0, DECO.y1 - DECO.y0);
    g.fillStyle = 'rgba(13,13,15,.82)'; g.fillRect(28, DECO.y0, 40, DECO.y1 - DECO.y0); g.fillRect(W - 68, DECO.y0, 40, DECO.y1 - DECO.y0);
    return c;
  }

  function decoGloss() {
    const c = canvas2d(W, H), g = ctx2d(c);
    const band = g.createLinearGradient(120, 0, 420, 360); band.addColorStop(0.3, 'rgba(255,255,255,0)'); band.addColorStop(0.5, 'rgba(255,255,255,.05)'); band.addColorStop(0.7, 'rgba(255,255,255,0)');
    g.fillStyle = band; g.fillRect(0, 0, W, H);
    const v = g.createRadialGradient(CX, CY, 170, CX, CY, 420); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    return c;
  }

  function decoDoorBase() {
    const w = DECO.hw, h = DECO.dh, c = canvas2d(w, h), g = ctx2d(c), r = EX.rng(91);
    g.fillStyle = '#131015'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 170; i++) { g.fillStyle = `rgba(58,35,23,${(r() * 0.5).toFixed(3)})`; g.fillRect(r() * w, 0, 1 + r() * 2.5, h); }
    g.fillStyle = DECO.black; g.beginPath(); g.arc(w, h / 2, 52, 0, TAU); g.fill();
    const jade = g.createRadialGradient(w - 12, h / 2 - 14, 2, w, h / 2, 34); jade.addColorStop(0, '#5fc19c'); jade.addColorStop(0.5, DECO.jade); jade.addColorStop(1, '#1b5a45');
    g.fillStyle = jade; g.beginPath(); g.arc(w, h / 2, 31, 0, TAU); g.fill();
    return c;
  }

  function decoDoorInlay(gold, silver) {
    const w = DECO.hw, h = DECO.dh, c = canvas2d(w, h), g = ctx2d(c);
    for (let j = 0; j < 11; j++) {
      const y = -150 + j * 46;
      g.strokeStyle = gold; g.lineWidth = 7; g.beginPath(); g.moveTo(w + 6, y); g.lineTo(-6, y + 150); g.stroke();
      g.strokeStyle = silver; g.lineWidth = 1.6; g.beginPath(); g.moveTo(w + 6, y + 23); g.lineTo(-6, y + 173); g.stroke();
    }
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(w, h / 2, 60, 0, TAU); g.fill();
    g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); g.fillRect(0, 0, 14, h); g.fillRect(w - 9, 0, 9, h);
    g.globalCompositeOperation = 'source-over'; g.strokeStyle = gold; g.fillStyle = gold;
    g.lineWidth = 4.5; g.beginPath(); g.arc(w, h / 2, 52, 0, TAU); g.stroke();
    g.lineWidth = 1.6; g.beginPath(); g.arc(w, h / 2, 38, 0, TAU); g.stroke();
    g.lineWidth = 2; g.strokeRect(7, 7, w, h - 14);
    g.fillRect(w - 3, 0, 3, h / 2 - 52); g.fillRect(w - 3, h / 2 + 52, 3, h / 2 - 52);
    g.fillStyle = DECO.ivory; g.fillRect(w - 6.5, 14, 1, h / 2 - 72); g.fillRect(w - 6.5, h / 2 + 58, 1, h / 2 - 72);
    return c;
  }

  function decoTiers(st, T, tau) {
    const h = Math.min(34, 210 / T); let below = DECO.base;
    for (let k = 0; k < st.tiers.length; k++) {
      const q = st.tiers[k], rise = k < T ? EX.ease.inOut(EX.seg(tau, 6 + k * 0.9, 7.5 + k * 0.9)) : 0;
      const w = 176 - k * 136 / Math.max(1, T - 1), top = DECO.base - (k + 1) * h * rise;
      q.x = CX - w / 2; q.w = w; q.y = top; q.h = Math.max(0, below - top); below = Math.min(below, top);
    }
    st.spire = EX.ease.inOut(EX.seg(tau, 6 + T * 0.9, 7.6 + T * 0.9)); st.top = below;
  }

  function decoRays(mg, st, tau, t, rays) {
    const io = EX.ease.inOut, close = 1 - io(EX.seg(tau, 32, DECO.shut)), f = io(EX.seg(tau, 3, 8)) * close, sun = DECO.sun * io(EX.seg(tau, 2.2, 4.6)) * close;
    const n = Math.round(rays / 2), spread = f * 1.52, by = DECO.base, r0 = DECO.sun + 16;
    mg.save(); mg.beginPath(); mg.rect(DECO.x0, DECO.y0, DECO.x1 - DECO.x0, by - DECO.y0); mg.clip();
    for (let i = 0; i < n && f > 0.01; i++) {
      const a = (i + 0.5) / n * spread, hw = 0.3 * spread / n, long = i % 2 === 0, r1 = long ? 470 : 200 + 26 * Math.sin(t * 0.8 - i * 0.6);
      mg.fillStyle = long ? st.gold : st.silver;
      for (let side = -1; side <= 1; side += 2) {
        const a0 = -Math.PI / 2 + side * a - hw, a1 = a0 + 2 * hw;
        mg.beginPath(); mg.moveTo(CX + Math.cos(a0) * r0, by + Math.sin(a0) * r0); mg.lineTo(CX + Math.cos(a0) * r1, by + Math.sin(a0) * r1);
        mg.lineTo(CX + Math.cos(a1) * r1, by + Math.sin(a1) * r1); mg.lineTo(CX + Math.cos(a1) * r0, by + Math.sin(a1) * r0); mg.closePath(); mg.fill();
      }
    }
    if (sun > 1) {
      mg.fillStyle = st.gold; mg.beginPath(); mg.arc(CX, by, sun, Math.PI, TAU); mg.fill();
      mg.strokeStyle = st.gold; mg.lineWidth = 1.6;
      for (let j = 1; j <= 2; j++) { mg.beginPath(); mg.arc(CX, by, sun + j * 5.5, Math.PI, TAU); mg.stroke(); }
    }
    mg.restore();
  }

  function decoTower(g, mg, st) {
    mg.globalCompositeOperation = 'destination-out'; mg.fillStyle = DECO.black;
    for (let k = 0; k < st.tiers.length; k++) { const q = st.tiers[k]; if (q.h > 0.5) mg.fillRect(q.x - 3, q.y, q.w + 6, q.h); }
    mg.globalCompositeOperation = 'source-over';
    for (let k = 0; k < st.tiers.length; k++) {
      const q = st.tiers[k], n = Math.min(24, Math.floor((q.w - 12) / 8));
      if (q.h <= 0.5) continue;
      g.fillStyle = st.lacq; g.fillRect(q.x - 3, q.y, q.w + 6, q.h);
      g.fillStyle = DECO.jade;
      for (let j = -1; j <= 1 && q.h > 12; j++) g.fillRect(CX + j * 9 - 1.5, q.y + 9, 3, q.h - 11);
      mg.fillStyle = st.gold; mg.fillRect(q.x - 3, q.y, q.w + 6, 3); mg.fillRect(q.x, q.y, 1.5, q.h); mg.fillRect(q.x + q.w - 1.5, q.y, 1.5, q.h);
      mg.globalAlpha = 0.55;
      for (let j = 0; j < n && q.h > 8; j++) { const fx = q.x + 6 + (q.w - 12) * (j + 0.5) / n; if (Math.abs(fx - CX) > 15) mg.fillRect(fx - 0.5, q.y + 7, 1, q.h - 7); }
      mg.globalAlpha = 1;
    }
    if (st.spire <= 0) return;
    const tip = st.top - 38 * st.spire, d = 6 * st.spire;
    mg.fillStyle = st.gold; mg.fillRect(CX - 1, tip, 2, st.top - tip);
    mg.beginPath(); mg.moveTo(CX, tip - d * 1.6); mg.lineTo(CX + d, tip); mg.lineTo(CX, tip + d * 1.6); mg.lineTo(CX - d, tip); mg.closePath(); mg.fill();
  }

  function decoTrim(mg, st, t, march) {
    const x0 = DECO.x0, x1 = DECO.x1, by = DECO.base, off = (t * march * 16) % 22;
    mg.fillStyle = st.gold; mg.fillRect(x0, by, x1 - x0, 4);
    mg.strokeStyle = st.gold; mg.setLineDash([54, 12]); mg.lineDashOffset = -t * march * 18;
    for (let j = 0; j < 4; j++) {
      const y = by + 11.5 + j * 6; mg.lineWidth = 2.4 - j * 0.5;
      mg.beginPath(); mg.moveTo(CX, y); mg.lineTo(x0, y); mg.moveTo(CX, y); mg.lineTo(x1, y); mg.stroke();
    }
    mg.setLineDash([]); mg.lineWidth = 2; mg.strokeRect(16, 14, 608, 332);
    mg.lineWidth = 1; mg.strokeRect(x0 - 3.5, DECO.y0 - 3.5, x1 - x0 + 7, DECO.y1 - DECO.y0 + 7);
    for (let side = 0; side < 2; side++) {
      mg.save(); if (side) { mg.translate(W, 0); mg.scale(-1, 1); }
      mg.strokeRect(25.5, DECO.y0 - 3.5, 45, DECO.y1 - DECO.y0 + 7);
      mg.beginPath(); mg.rect(28, DECO.y0, 40, DECO.y1 - DECO.y0); mg.clip();
      mg.lineWidth = 5; mg.lineJoin = 'miter'; mg.beginPath();
      for (let i = 0; i < 18; i++) { const y = DECO.y1 + 24 - i * 22 - off; mg.moveTo(26, y + 21); mg.lineTo(48, y); mg.lineTo(70, y + 21); }
      mg.stroke(); mg.restore();
    }
  }

  function decoDoors(g, mg, st, vw) {
    if (vw < 0.5) return;
    for (let side = 0; side < 2; side++) {
      g.save(); mg.save();
      if (side) { g.translate(W, 0); g.scale(-1, 1); mg.translate(W, 0); mg.scale(-1, 1); }
      g.drawImage(st.doorBase, DECO.hw - vw, 0, vw, DECO.dh, DECO.x0, DECO.y0, vw, DECO.dh);
      mg.globalCompositeOperation = 'destination-out'; mg.fillStyle = DECO.black; mg.fillRect(DECO.x0, DECO.y0, vw, DECO.dh);
      mg.globalCompositeOperation = 'source-over'; mg.drawImage(st.doorInlay, DECO.hw - vw, 0, vw, DECO.dh, DECO.x0, DECO.y0, vw, DECO.dh);
      g.restore(); mg.restore();
    }
  }

  function decoSheen(mg, lx) {
    const gr = mg.createLinearGradient(lx - 260, 46, lx + 260, -46);
    gr.addColorStop(0, 'rgba(24,10,0,.22)'); gr.addColorStop(0.3, 'rgba(24,10,0,.06)'); gr.addColorStop(0.45, 'rgba(255,240,190,.2)'); gr.addColorStop(0.5, 'rgba(255,250,224,.86)');
    gr.addColorStop(0.55, 'rgba(255,240,190,.2)'); gr.addColorStop(0.7, 'rgba(24,10,0,.06)'); gr.addColorStop(1, 'rgba(24,10,0,.22)');
    mg.globalCompositeOperation = 'source-atop'; mg.fillStyle = gr; mg.fillRect(0, 0, W, H); mg.globalCompositeOperation = 'source-over';
  }

  function decoFrame(g, st, t, dt, p) {
    const mg = st.mg, io = EX.ease.inOut, ptr = st.ptr;
    let tau = (((t - st.t0) % DECO.cycle) + DECO.cycle) % DECO.cycle;
    if (ptr.clicks !== st.clicks) { st.clicks = ptr.clicks; if (tau > 9 && tau < 32) { st.t0 = t - 32; tau = 32; } }
    const open = io(EX.seg(tau, 1, 4.2)) * (1 - io(EX.seg(tau, DECO.shut, 37.5)));
    st.wgt += ((ptr.on ? 1 : 0) - st.wgt) * Math.min(1, dt * 3);
    const lx = EX.lerp(EX.lerp(-170, 810, io(EX.seg((t / p.sheen) % 1, 0, 0.72))), ptr.x, st.wgt);
    decoTiers(st, Math.round(p.tiers), tau);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(st.ground, 0, 0);
    mg.setTransform(1, 0, 0, 1, 0, 0); mg.globalCompositeOperation = 'source-over'; mg.globalAlpha = 1; mg.clearRect(0, 0, W, H);
    decoRays(mg, st, tau, t, p.rays);
    decoTower(g, mg, st);
    decoTrim(mg, st, t, p.march);
    decoDoors(g, mg, st, DECO.hw * (1 - open));
    decoSheen(mg, lx);
    g.drawImage(st.metal, 0, 0); g.drawImage(st.gloss, 0, 0);
  }

  EX.add({
    cat: 'style', id: 'style-avantgarde-artdeco', title: 'Art Deco: sunburst gate in gold leaf', aka: 'about 1910 to 1939, Paris first and then worldwide; Style Moderne, Jazz Age, Streamline Moderne',
    tool: 'Canvas 2D (gold leaf pattern fills, metal layer with a source-atop highlight sweep, mirrored geometry, dashed streamlines)', runs: 'CPU',
    notice: 'Art Deco is the decorative style of the 1920s and 1930s that spread from Paris after the 1925 exhibition: mirror symmetry, sunbursts, chevrons and stepped towers in black lacquer, gold, chrome, ivory and jade. Two lacquer doors separate on the central axis, a sunburst of gold and silver rays fans open, and a stepped tower rises one tier at a time at equal intervals while chevrons march up the side bands. A bright highlight crosses the gold again and again, slow and smooth like a liner under way. Move the pointer to carry the light across the metal; click to close the doors and open them again.',
    use: 'luxury and hospitality idents, award show openers, event invitations, premium product reveals, title cards with ceremony',
    params: [
      { key: 'rays', label: 'Rays', min: 12, max: 44, step: 4, value: 28 },
      { key: 'tiers', label: 'Tower tiers', min: 3, max: 7, step: 1, value: 5 },
      { key: 'march', label: 'Chevron march', min: 0, max: 3, step: 0.1, value: 1, unit: 'x' },
      { key: 'sheen', label: 'Highlight period', min: 2, max: 10, step: 0.5, value: 5, unit: ' s' },
    ],
    prompt: 'STYLE RECIPE, Art Deco in motion. Palette: black lacquer #0D0D0F, gold leaf #C8A232, silver chrome #BFC3C7, ivory #F1E8D2, Macassar ebony #3A2317, jade #2E8B6A. Shapes: a half sunburst of {rays} rays that alternate long gold and short silver, a stepped tower of {tiers} tiers with fluted gold trim and jade windows, chevron bands, a round jade medallion, long horizontal streamlines. Texture: gold leaf laid in squares with visible seams and specks, striped ebony veneer, polished lacquer with a soft reflection. Composition: strict mirror symmetry on the central vertical axis, a frame of thin gold lines, ornament that radiates from one center. Motion: two inlaid doors separate from the center with a slow ease-in-out; the sun rises and the rays fan open from the axis over 5 s; the tower rises one tier every 0.9 s; chevrons march up both side bands and streamline dashes run outward at a constant {march} speed; a bright highlight crosses all metal every {sheen}. After 32 s the fan folds and the doors close, then the cycle repeats. No jitter and no rough motion.',
    setup(stage, L) {
      const g = ctx2d(stage), metal = canvas2d(W, H);
      const gold = g.createPattern(decoLeaf(DECO.gold, '#F6E08A', '#5A3C0A', 81), 'repeat'), silver = g.createPattern(decoLeaf(DECO.silver, '#FFFFFF', '#50565E', 83), 'repeat');
      const lacq = g.createLinearGradient(0, 80, 0, DECO.base); lacq.addColorStop(0, '#1b181f'); lacq.addColorStop(1, '#0a090c');
      const st = { ground: decoGround(), gloss: decoGloss(), doorBase: decoDoorBase(), doorInlay: decoDoorInlay(gold, silver), metal, mg: ctx2d(metal), gold, silver, lacq,
        tiers: Array.from({ length: 7 }, () => ({ x: 0, y: 0, w: 0, h: 0 })), spire: 0, top: DECO.base, ptr: track(stage), t0: 0, wgt: 0, clicks: 0 };
      return (t, dt) => { sense(st.ptr, t); decoFrame(g, st, t, Math.min(dt, 0.05), L.p); };
    },
  });
})();
