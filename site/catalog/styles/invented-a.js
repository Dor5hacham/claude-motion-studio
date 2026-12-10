/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Art style cards for three styles invented for this project: Hatchmist (a plotter ink landscape), Plate Riot (a loud off-register print) and Phase Frieze (scrolling key pattern bands with a swell).
(function () {
  const W = 640, H = 360, TAU = Math.PI * 2;
  const bez = (x1, y1, x2, y2) => x => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let u = x;
    for (let i = 0; i < 8; i++) {
      const v = 1 - u, f = 3 * x1 * u * v * v + 3 * x2 * u * u * v + u * u * u - x, d = 3 * x1 * v * v + 6 * (x2 - x1) * u * v + 3 * (1 - x2) * u * u;
      if (Math.abs(d) < 1e-5) break;
      u = EX.clamp01(u - f / d);
    }
    return 3 * y1 * u * (1 - u) * (1 - u) + 3 * y2 * u * u * (1 - u) + u * u * u;
  };
  const track = stage => {
    const p = { x: W / 2, y: H / 2, on: false, moved: false, click: false };
    const at = e => { const r = stage.getBoundingClientRect(); p.x = (e.clientX - r.left) * W / r.width; p.y = (e.clientY - r.top) * H / r.height; };
    stage.addEventListener('pointermove', e => { at(e); p.on = true; p.moved = true; });
    stage.addEventListener('pointerdown', e => { at(e); p.click = true; });
    stage.addEventListener('pointerleave', () => { p.on = false; });
    return p;
  };

  const HM = { paper: '#F1EBDC', dark: '#1C1B19', mid: '#6F6D67', pale: '#B9B4A6', accents: ['#2F5F8F', '#A56A45'], life: 21.6, rise: 2.4, valley: 350, travel: 300, step: 2, wait: 0.8 };
  const HM_BANDS = [
    { ink: HM.pale, gap: 8, lw: 1, par: 0.25, base: 106, amp: 46, floor: 156, f: 0.0085 },
    { ink: HM.mid, gap: 5, lw: 1, par: 0.5, base: 182, amp: 52, floor: 232, f: 0.011 },
    { ink: HM.dark, gap: 3, lw: 1.25, par: 1, base: 292, amp: 44, floor: 346, f: 0.0135 },
  ];
  const HM_EASE = bez(0.33, 0, 0.15, 1), HM_RISE = bez(0.45, 0, 0.55, 1), HM_NOISE = [1, 0.55, 1.45, 0.8];
  const HM_GLYPHS = {
    0: [[0, 1, 1, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1]], 1: [[1, 1, 2, 0, 2, 6]], 2: [[0, 1, 1, 0, 3, 0, 4, 1, 4, 2, 0, 6, 4, 6]],
    3: [[0, 0, 4, 0, 2, 2.5, 3, 2.5, 4, 3.5, 4, 5, 3, 6, 1, 6, 0, 5]], 4: [[3, 6, 3, 0, 0, 4, 4, 4]], 5: [[4, 0, 0, 0, 0, 2.5, 3, 2.5, 4, 3.5, 4, 5, 3, 6, 0, 6]],
    6: [[4, 0, 2, 0, 0, 2, 0, 5, 1, 6, 3, 6, 4, 5, 4, 4, 3, 3, 0, 3]], 7: [[0, 0, 4, 0, 1.5, 6]], 8: [[1, 3, 0, 2, 0, 1, 1, 0, 3, 0, 4, 1, 4, 2, 3, 3, 1, 3, 0, 4, 0, 5, 1, 6, 3, 6, 4, 5, 4, 4, 3, 3]],
    9: [[4, 3, 1, 3, 0, 2, 0, 1, 1, 0, 3, 0, 4, 1, 4, 4, 2, 6, 0, 6]], P: [[0, 6, 0, 0, 3, 0, 4, 1, 4, 2, 3, 3, 0, 3]], '-': [[1, 3, 3, 3]], '.': [[2, 5.4, 2.2, 6]],
  };

  function hmRidgeY(sc, b, x) {
    const B = HM_BANDS[b], ph = sc.seed * 0.37 + b * 2.1;
    const v = 0.42 * Math.sin(x * B.f + ph) + 0.22 * Math.sin(x * B.f * 2.3 + ph * 1.7)
      + sc.noise * (1.3 * (EX.noise(x * 0.006 + sc.seed, b * 9.1) - 0.5) + 0.4 * (EX.noise(x * 0.03, sc.seed + b * 4.7) - 0.5));
    return B.base - B.amp * (v > 0 ? v * (1 + 0.8 * v) : v * 0.6);
  }

  function hmRidge(sc, b, rnd) {
    const B = HM_BANDS[b], n = Math.floor((W + HM.travel * B.par) / HM.step) + 1;
    const r = { n, xs: new Float32Array(n), ys: new Float32Array(n), hu: new Float32Array(n), strokes: [] };
    for (let i = 0; i < n; i++) { r.xs[i] = i * HM.step; r.ys[i] = hmRidgeY(sc, b, i * HM.step); }
    let at = sc.t0 + b * 1.8, i0 = 0;
    for (let k = 0; k < 4; k++) {
      const i1 = k === 3 ? n - 1 : Math.floor(n * (k + 0.8 + 0.4 * rnd()) / 4), dur = 0.9 + 0.7 * rnd();
      r.strokes.push({ i0, i1, t0: at, dur });
      at += dur + 0.12; i0 = i1 + 4;
    }
    return r;
  }

  function hmRidgeDone(r, x) {
    for (let k = 0; k < r.strokes.length; k++) { const s = r.strokes[k]; if (x / HM.step <= s.i1 + 4) return s.t0 + s.dur; }
    return 0;
  }

  function hmHatch(sc, b, rnd) {
    const B = HM_BANDS[b], N = HM_BANDS[b + 1], r = sc.ridges[b], max = Math.floor((r.n - 1) * HM.step / B.gap);
    const h = new Float32Array(max * 8), shift = N ? 72 * (N.par - B.par) : 0;
    let n = 0, at = 0;
    for (let j = 0; j < max; j++) {
      const x = j * B.gap + 1;
      if (EX.noise(x * 0.007 + sc.seed * 1.3, b * 5.7) < 0.4) continue;
      const y0 = hmRidgeY(sc, b, x) + 2.5, fl = N ? Math.min(B.floor, hmRidgeY(sc, b + 1, x + shift) - 9) : B.floor;
      const len = (fl - y0) * (0.3 + 0.75 * EX.noise(x * 0.021 + sc.seed, b * 3.3 + 11));
      if (len < 9) continue;
      const lean = Math.max(-0.5, Math.min(0.5, (hmRidgeY(sc, b, x + 3) - hmRidgeY(sc, b, x - 3)) * 0.09)) + 0.12, o = n * 8;
      at = Math.max(hmRidgeDone(r, x), at + sc.stagger);
      h[o] = x; h[o + 1] = y0; h[o + 2] = x + lean * len * 0.5 + 0.07 * len; h[o + 3] = y0 + len * 0.5;
      h[o + 4] = x + lean * len; h[o + 5] = y0 + len; h[o + 6] = at; h[o + 7] = 0.9 + 0.7 * rnd();
      n++;
    }
    return { h, n };
  }

  function hmMarks(sc) {
    let hx = 200, hy = 0, bx = 200, by = 0;
    for (let x = 150; x <= 540; x += 6) {
      const ym = hmRidgeY(sc, 1, x), yn = hmRidgeY(sc, 2, x + 36);
      if (ym > hy) { hy = ym; hx = x; }
      if (yn > by) { by = yn; bx = x; }
    }
    const y = Math.min(250, by - 20), t1 = sc.t0 + 7.4, t2 = sc.t0 + 11.5;
    sc.marks.push({ pts: [hx - 8, hy - 6, hx - 3.6, hy - 10.4, hx, hy - 13], par: 0.5, t0: t1, dur: 0.9 });
    sc.marks.push({ pts: [hx, hy - 13, hx + 4, hy - 10, hx + 8, hy - 6], par: 0.5, t0: t1 + 1.02, dur: 0.9 });
    sc.marks.push({ pts: [hx - 5.5, hy - 6, hx - 5.8, hy - 1, hx + 5.5, hy - 1.4, hx + 5.5, hy - 6], par: 0.5, t0: t1 + 2.04, dur: 0.9 });
    sc.marks.push({ pts: [bx - 13, y - 4, bx - 7, y, bx + 6, y + 0.6, bx + 14, y - 4], par: 0.5, t0: t2, dur: 1.1 });
    sc.marks.push({ pts: [bx + 2, y - 1, bx + 3, y - 8, bx + 5.5, y - 16], par: 0.5, t0: t2 + 1.22, dur: 0.9 });
  }

  function hmLabel(sc) {
    const text = 'P-' + String(14 + sc.idx).padStart(3, '0') + ' 2026.12';
    let at = sc.t0 + 0.6;
    for (let i = 0; i < text.length; i++) {
      const gl = HM_GLYPHS[text[i]];
      if (!gl) continue;
      for (let k = 0; k < gl.length; k++) {
        sc.marks.push({ pts: gl[k].map((v, j) => j % 2 ? 20 + i * 12 + v * 1.4 : 615 + v * 1.4), par: 0, t0: at, dur: 0.9 });
        at += 1.02;
      }
    }
  }

  function hmScene(seed, idx, t0, L) {
    const rnd = EX.rng(seed);
    const sc = { seed: (seed % 997) * 0.731, idx, t0, mistAt: t0 + HM.life, noise: L.p.noise * HM_NOISE[idx % 4], stagger: L.p.stagger / 1000, ridges: [], hatch: [], marks: [] };
    for (let b = 0; b < 3; b++) sc.ridges.push(hmRidge(sc, b, rnd));
    for (let b = 0; b < 3; b++) sc.hatch.push(hmHatch(sc, b, rnd));
    hmMarks(sc); hmLabel(sc);
    return sc;
  }

  function hmStroke(g, h, o, p, ox) {
    const x0 = h[o] - ox, y0 = h[o + 1], cx = h[o + 2] - ox, cy = h[o + 3], x1 = h[o + 4] - ox, y1 = h[o + 5], len = y1 - y0, d = p * len;
    const u = Math.min(d, len - 6) / len, ax = x0 + (cx - x0) * u, ay = y0 + (cy - y0) * u, bx = cx + (x1 - cx) * u, by = cy + (y1 - cy) * u;
    g.moveTo(x0, y0); g.quadraticCurveTo(ax, ay, ax + (bx - ax) * u, ay + (by - ay) * u);
    if (d > len - 4.5) {
      const a = 9 / len, b = 2 * (len - Math.min(d, len - 2)) / len;
      g.moveTo(x1 + (cx - x1) * a, y1 + (cy - y1) * a); g.lineTo(x1 + (cx - x1) * b, y1 + (cy - y1) * b);
    }
    if (d > len - 0.9) { const a = 1.8 / len; g.moveTo(x1 + (cx - x1) * a, y1 + (cy - y1) * a); g.lineTo(x1, y1); }
  }

  function hmDrawHatch(g, hb, t, ox) {
    const h = hb.h;
    g.beginPath();
    for (let i = 0; i < hb.n; i++) {
      const o = i * 8, p = HM_EASE((t - h[o + 6]) / h[o + 7]), sx = h[o] - ox;
      if (p > 0 && sx > -60 && sx < W + 60) hmStroke(g, h, o, p, ox);
    }
    g.stroke();
  }

  function hmDrawRidge(g, r, t, ox) {
    g.beginPath();
    for (let k = 0; k < r.strokes.length; k++) {
      const s = r.strokes[k], end = s.i0 + Math.floor(HM_EASE((t - s.t0) / s.dur) * (s.i1 - s.i0));
      let down = false;
      for (let i = s.i0; i < end; i++) {
        if (t < r.hu[i] || i === s.i1 - 4 || i === s.i1 - 2) { down = false; continue; }
        if (!down) g.moveTo(r.xs[i] - ox, r.ys[i]);
        g.lineTo(r.xs[i + 1] - ox, r.ys[i + 1]); down = true;
      }
    }
    g.stroke();
  }

  function hmPoly(g, pts, p, ox) {
    const segs = pts.length / 2 - 1, d = p * segs;
    g.moveTo(pts[0] - ox, pts[1]);
    for (let i = 1; i <= segs; i++) {
      const q = Math.min(1, d - (i - 1)), a = i * 2;
      if (q <= 0) break;
      g.lineTo(pts[a - 2] + (pts[a] - pts[a - 2]) * q - ox, pts[a - 1] + (pts[a + 1] - pts[a - 1]) * q);
    }
  }

  function hmInMist(x, y, ptr, R, t) {
    const dx = x - ptr.x, dy = y - ptr.y, d2 = dx * dx + dy * dy;
    if (d2 > R * R * 1.7) return false;
    const r = R * (0.75 + 0.55 * EX.noise(x * 0.02, y * 0.02, t * 0.25));
    return d2 < r * r;
  }

  function hmPointerMist(sc, ptr, t, off, R) {
    for (let b = 0; b < 3; b++) {
      const ox = off * HM_BANDS[b].par, r = sc.ridges[b], hb = sc.hatch[b], h = hb.h;
      for (let i = 0; i < r.n; i++) if (hmInMist(r.xs[i] - ox, r.ys[i], ptr, R, t)) r.hu[i] = t + HM.wait + (i % 24) * 0.03;
      for (let i = 0; i < hb.n; i++) {
        const o = i * 8;
        if (h[o + 6] < t + HM.wait && hmInMist(h[o + 2] - ox, h[o + 3], ptr, R, t)) h[o + 6] = t + HM.wait + (i % 6) * 0.045;
      }
    }
  }

  function hmDraw(g, sc, t, off) {
    g.globalAlpha = 1; g.fillStyle = HM.paper; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.85; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let b = 0; b < 3; b++) {
      const B = HM_BANDS[b];
      g.strokeStyle = B.ink; g.lineWidth = B.lw;
      hmDrawHatch(g, sc.hatch[b], t, off * B.par); hmDrawRidge(g, sc.ridges[b], t, off * B.par);
    }
    g.strokeStyle = HM.accents[sc.idx % 2]; g.lineWidth = 1.25;
    for (let i = 0; i < sc.marks.length; i++) {
      const m = sc.marks[i], p = HM_EASE((t - m.t0) / m.dur);
      if (p <= 0) continue;
      g.beginPath(); hmPoly(g, m.pts, p, off * m.par); g.stroke();
    }
    g.globalAlpha = 1;
    if (t <= sc.mistAt) return;
    const edge = EX.lerp(HM.valley, -34, HM_RISE((t - sc.mistAt) / HM.rise));
    g.fillStyle = HM.paper; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, edge + 9 * Math.sin(x * 0.011 + t * 0.6) + 18 * (EX.noise(x * 0.008, t * 0.15) - 0.5));
    g.lineTo(W, H); g.fill();
  }

  EX.add({
    cat: 'style', id: 'style-new-hatchmist', title: 'Hatchmist: a pen draws three ridges and mist clears the sheet',
    aka: 'invented here: Chinese ink wash landscape (shan shui) x generative plotter art (algorists)',
    tool: 'Canvas 2D (rule-made polylines, per-stroke draw-on timing, parallax)', runs: 'CPU',
    notice: 'A landscape is a rule that a pen follows slowly, and mist is the place where the rule stops. From the ink wash landscape the style takes the three distances, the blank paper as mist and the very small hut and boat; from plotter art it takes one pen width, tone made only from hatching and a ridge made from sine and noise terms. Every stroke draws along its path with a slow ramp and a long settle, far band first, the view travels sideways at a constant speed, and the only transition is a band of blank paper that rises from the valley. Your pointer is a patch of mist, and a click clears the sheet for a new landscape.',
    use: 'calm title cards and chapter openers, loading states that reward waiting, backgrounds for long text, generative print editions',
    params: [
      { key: 'noise', label: 'Ridge noise', min: 0.2, max: 2, step: 0.1, value: 1, restart: true },
      { key: 'stagger', label: 'Hatch stagger', min: 20, max: 90, step: 5, value: 45, unit: ' ms', restart: true },
      { key: 'drift', label: 'View travel', min: 0, max: 12, step: 1, value: 6, unit: ' px/s' },
      { key: 'mist', label: 'Pointer mist', min: 40, max: 160, step: 10, value: 90, unit: ' px' },
    ],
    prompt: 'STYLE RECIPE, Hatchmist (invented: Chinese ink wash landscape x generative plotter art). Palette: paper #F1EBDC, dark ink #1C1B19, middle ink #6F6D67, pale ink #B9B4A6, and one accent pen for each scene, blue #2F5F8F or brown #A56A45. Shapes: three ridge lines as polylines made from sine terms plus noise amount {noise}, stacked as a far, a middle and a near band; tone comes only from hatching that hangs from each ridge, at 8, 5 and 3 px spacing; a hut is three strokes and a boat is two; mist is where the hatch rule stops and the paper stays blank; no outline around a fill and no solid fill. Texture: one pen width of 1 px (1.25 px for the near band), round caps, ink at 85 percent opacity, a stroke end that tapers over 6 px as shorter dashes, plain paper with no grain. Type: one small vertical column of single-stroke monospaced characters at the right edge, with a program number and a date, for example P-014. Motion: every stroke draws along its path in 900 to 1600 ms with cubic-bezier(0.33, 0, 0.15, 1), and the pen-up pause between ridge strokes is 120 ms; bands start 1800 ms apart, far band first, and hatch lines follow each other by {stagger}; the view travels sideways at a constant {drift} with parallax 0.25, 0.5 and 1 and never zooms; the only transition is mist, a blank band of paper that grows upward from the valley line in 2400 ms with cubic-bezier(0.45, 0, 0.55, 1) and covers the old strokes before the next scene draws; the loop is 24 s, with one changed noise amount for each scene; within {mist} of the pointer the strokes stop, and they draw again 800 ms after it leaves. Forbidden: solid fills, fades on a finished line, straight horizontal ridges, bounce, overshoot, hard cuts, more than two pen colors in one scene.',
    setup(stage, L) {
      const g = stage.getContext('2d'), ptr = track(stage), seeds = EX.rng(1407);
      let n = 0, sc = hmScene(Math.floor(seeds() * 1e6), n, 0, L);
      return t => {
        if (ptr.click) { ptr.click = false; sc.mistAt = Math.min(sc.mistAt, t); }
        if (t >= sc.mistAt + HM.rise) sc = hmScene(Math.floor(seeds() * 1e6), ++n, t, L);
        const off = (t - sc.t0) * L.p.drift;
        if (ptr.on) hmPointerMist(sc, ptr, t, off, L.p.mist);
        hmDraw(g, sc, t, off);
      };
    },
  });

  const PR = { paper: '#FFF6E0', black: '#111111', cols: ['#FFD400', '#E0201B', '#2B6CD4', '#F39BBF'], fly: 0.28, pop: 0.16, snap: 0.08, tb: 0.64, tw: 0.765, word: 0.22, shout: 0.82, exit: 0.2, far: 620, cx: 320, cy: 352, mid: 190, gap: 0.04 };
  const PR_IN = bez(0.08, 0.82, 0.17, 1), PR_POP = bez(0.34, 1.8, 0.64, 1), PR_WORD = bez(0.34, 1.9, 0.64, 1), PR_OUT = bez(0.7, 0, 0.84, 0);
  const PR_WORDS = ['ZAKK', 'BRUMP', 'KRIK', 'VOOT', 'SPLAK', 'DZONK'], PR_FAN = [-30, 30, -60, 60, 30], PR_FONT = 'px Impact, "Arial Black", sans-serif';

  function prShapes() {
    const circle = [], zig = [], burst = [];
    for (let i = 0; i < 40; i++) circle.push(46 * Math.cos(i / 40 * TAU), 46 * Math.sin(i / 40 * TAU));
    for (let i = 0; i <= 10; i++) zig.push(-120 + i * 24, (i % 2 ? -10 : 10) - 13);
    for (let i = 10; i >= 0; i--) zig.push(-120 + i * 24, (i % 2 ? -10 : 10) + 13);
    for (let i = 0; i < 28; i++) { const r = i % 2 ? 0.72 : 1, a = i / 28 * TAU; burst.push(110 * r * Math.cos(a), 62 * r * Math.sin(a)); }
    const plate = (pts, x, y, rot, rad, lvl) => ({ pts, x, y, rot, rad, lvl, col: 0, mode: 0, rank: 0, dx: 1, dy: 0, rx: x, rr: 0, fan: 0 });
    return [
      plate([-125, -20, 125, -20, 125, 20, -125, 20], 322, 322, 0, 125, 0), plate([-95, 36, 95, 36, 95, -40], 300, 262, 0, 95, 1),
      plate(circle, 272, 212, 0, 46, 2), plate(zig, 352, 150, -30, 120, 3), plate(burst, 300, 68, 0, 108, 4),
    ];
  }

  function prPatterns(g, spacing) {
    const out = [];
    for (let c = 0; c < 4; c++) {
      const row = [];
      for (let k = 0; k < 6; k++) {
        const s = Math.round(spacing * 1.414 * Math.pow(1.2, k)), cv = document.createElement('canvas'), q = cv.getContext('2d');
        cv.width = cv.height = s; q.fillStyle = PR.cols[c];
        for (let d = 0; d < 2; d++) { q.beginPath(); q.arc(s * (0.25 + d * 0.5), s * (0.25 + d * 0.5), spacing * 0.29, 0, TAU); q.fill(); }
        row.push(g.createPattern(cv, 'repeat'));
      }
      out.push(row);
    }
    return out;
  }

  function prCycle(st, ptr) {
    const n = st.n, a = ptr.on ? Math.atan2(PR.mid - ptr.y, PR.cx - ptr.x) : (n * 2.4 + 0.5) % TAU;
    st.fx = Math.cos(a); st.fy = Math.sin(a); st.flip = n % 2 ? -1 : 1; st.word = PR_WORDS[n % PR_WORDS.length];
    for (let i = 0; i < 5; i++) {
      const p = st.plates[i], b = a + (i - 1.5) * 0.2;
      p.col = (i + n) % 4; p.mode = i === 4 ? 2 : (i + n) % 2; p.rank = i === 4 ? 4 : p.col;
      p.dx = Math.cos(b); p.dy = Math.sin(b);
      p.rx = PR.cx + (p.x - PR.cx) * st.flip;
      p.rr = (i === 3 && n % 3 === 0 ? -60 : p.rot) * st.flip * Math.PI / 180;
      p.fan = PR_FAN[i] * st.flip * Math.PI / 180;
    }
  }

  const prStart = p => p.rank === 4 ? PR.tw : p.rank * 0.09 + (p.rank % 3 === 2 ? 0.045 : 0);

  function prPose(st, p, tau, tx, o) {
    const s = prStart(p), late = p.rank === 4, q = (tau - s) / PR.fly;
    const back = late ? 0 : PR.far * (1 - PR_IN(q)), e = PR_OUT((tau - tx) / PR.exit) * p.fan, c = Math.cos(e), sn = Math.sin(e);
    const x = p.rx + st.lx * p.lvl - p.dx * back - PR.cx, y = p.y + st.ly * p.lvl - p.dy * back - PR.cy;
    o.vis = tau >= s && tau < tx + PR.exit; o.fly = !late && q < 1;
    o.x = PR.cx + x * c - y * sn; o.y = PR.cy + x * sn + y * c; o.rot = p.rr + e;
    o.sc = late ? 0.2 + 0.8 * PR_WORD((tau - s) / PR.word) : 1.12 - 0.12 * PR_POP((tau - s - PR.fly) / PR.pop);
  }

  function prPath(g, p, x, y, rot, sc, fl) {
    const c = Math.cos(rot) * sc, s = Math.sin(rot) * sc, pts = p.pts;
    g.beginPath();
    for (let i = 0; i < pts.length; i += 2) g.lineTo(x + pts[i] * fl * c - pts[i + 1] * s, y + pts[i] * fl * s + pts[i + 1] * c);
    g.closePath();
  }

  function prEchoes(g, st, p, tau, tx, E, o) {
    const s = prStart(p), stop = s + PR.fly, hold = tau >= stop && tau < tx;
    for (let k = E; k >= 1; k--) {
      const cut = (E + 1 - k) * 0.2 / (E + 1);
      let tk = -1, push = 0;
      if (tau < stop + cut) tk = Math.min(tau, stop) - PR.gap * k;
      if (tau >= tx) tk = tau - PR.gap * k >= tx ? tau - PR.gap * k : -1;
      if (hold && tk < s && st.since < cut) { tk = tau; push = k * (5 + 2 * p.lvl); }
      if (tk < s) continue;
      prPose(st, p, tk, tx, o);
      prPath(g, p, o.x + st.fx * push, o.y + st.fy * push, o.rot, o.sc, st.flip);
      g.fillStyle = st.pats[p.col][k]; g.fill();
    }
  }

  function prForce(g, p, o, dx, dy) {
    g.strokeStyle = PR.black; g.lineWidth = 3; g.beginPath();
    for (let j = 0; j < 4; j++) {
      const side = (j - 1.5) * p.rad * 0.3, a = p.rad * 0.8 + 16 + (j % 2) * 12, b = a + 46 + (j * 37) % 60;
      g.moveTo(o.x + dx * a - dy * side, o.y + dy * a + dx * side); g.lineTo(o.x + dx * b - dy * side, o.y + dy * b + dx * side);
    }
    g.stroke();
  }

  function prPlate(g, st, p, tau, tx, o, reg) {
    prPose(st, p, tau, tx, o);
    if (!o.vis) return;
    prPath(g, p, o.x + reg, o.y - reg * 0.6, o.rot, o.sc, st.flip);
    g.fillStyle = p.mode === 0 ? PR.cols[p.col] : PR.paper; g.fill();
    if (p.mode === 1) { g.fillStyle = st.pats[p.col][0]; g.fill(); }
    const m = p.rank === 4 ? 0 : 26 * EX.clamp01(1 - (tau - PR.tb) / PR.snap);
    if (p.rank === 4 || tau >= PR.tb) {
      prPath(g, p, o.x + st.fx * m, o.y + st.fy * m, o.rot, o.sc, st.flip);
      g.strokeStyle = PR.black; g.lineWidth = 6; g.stroke();
    }
    if (o.fly) prForce(g, p, o, p.dx, p.dy);
    else if (p.rank < 4 && tau < tx && st.since < 0.2) prForce(g, p, o, st.fx, st.fy);
  }

  function prWord(g, st, o, tau, tx, reg) {
    const j = Math.floor((tau - PR.tw) / PR.shout);
    if (j < 0 || j > 2 || tau >= tx) return;
    const sc = 0.2 + 0.8 * PR_WORD((tau - PR.tw - j * PR.shout) / PR.word);
    g.save(); g.translate(o.x, o.y); g.rotate(-10 * st.flip * Math.PI / 180); g.scale(sc, sc);
    g.font = Math.round(60 * Math.pow(0.7, j)) + PR_FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'miter'; g.miterLimit = 2;
    g.fillStyle = j === 0 ? PR.cols[1 + st.n % 2] : j === 1 ? PR.paper : PR.black; g.fillText(st.word, j === 0 ? reg : 0, 4 - (j === 0 ? reg * 0.6 : 0));
    g.strokeStyle = PR.black; g.lineWidth = 4; g.strokeText(st.word, 0, 4);
    g.restore();
  }

  function prLean(st, ptr, t, dt, lean) {
    if (ptr.moved) { ptr.moved = false; st.moveT = t; }
    st.since = t - st.moveT;
    let tx = st.fx * lean * 0.5, ty = 0;
    if (ptr.on) {
      const dx = PR.cx - ptr.x, dy = PR.mid - ptr.y, d = Math.hypot(dx, dy) || 1;
      st.fx = dx / d; st.fy = dy / d; tx = st.fx * lean; ty = st.fy * lean * 0.4;
    }
    const k = 1 - Math.exp(-dt * 14);
    st.lx += (tx - st.lx) * k; st.ly += (ty - st.ly) * k;
  }

  function prDraw(g, st, tau, tx, L) {
    const o = st.o, reg = L.p.register;
    g.fillStyle = PR.paper; g.fillRect(0, 0, W, H);
    g.fillStyle = st.pats[(st.n + 2) % 4][2]; g.beginPath(); g.arc(PR.cx - st.flip * 170, 150, 132, 0, TAU); g.fill();
    g.fillStyle = PR.black; g.fillRect(0, 346, W, 6);
    g.lineJoin = 'miter'; g.miterLimit = 3; g.lineCap = 'butt';
    for (let i = 0; i < 4; i++) prEchoes(g, st, st.plates[i], tau, tx, L.p.echoes, o);
    for (let i = 0; i < 5; i++) prPlate(g, st, st.plates[i], tau, tx, o, reg);
    if (o.vis) prWord(g, st, o, tau, tx, reg);
  }

  EX.add({
    cat: 'style', id: 'style-new-plate-riot', title: 'Plate Riot: five plates slam into a leaning tower',
    aka: 'invented here: Italian Futurism x Pop Art (Ben-Day dots) x Memphis design',
    tool: 'Canvas 2D (polygon plates, dot patterns on a fixed grid, hard-copy echoes)', runs: 'CPU',
    notice: 'Every plate of the print arrives at full speed, leaves its echoes behind and refuses to match the plate next to it. The style takes lines of force and repeated speed copies from Futurism, flat ink, equal dots and off-register color from Pop Art, and loud shapes that never match their neighbors from Memphis. The color plates slam in one by one off the beat and pop on arrival, the black line snaps into register last, a new sound word bursts at the top, and the tower fans out with hard cuts and no fades. The plates lean away from your pointer, and a click knocks the tower apart.',
    use: 'stings and bumpers, sale and launch announcements, sports and music promos, any moment that must be loud for one second',
    params: [
      { key: 'cycle', label: 'Cycle', min: 2000, max: 4400, step: 200, value: 2800, unit: ' ms' },
      { key: 'dots', label: 'Dot grid', min: 6, max: 12, step: 1, value: 8, unit: ' px', restart: true },
      { key: 'echoes', label: 'Echo copies', min: 0, max: 5, step: 1, value: 5 },
      { key: 'register', label: 'Off register', min: 0, max: 4, step: 0.5, value: 3, unit: ' px' },
      { key: 'lean', label: 'Lean per level', min: 0, max: 16, step: 1, value: 8, unit: ' px' },
    ],
    prompt: 'STYLE RECIPE, Plate Riot (invented: Italian Futurism x Pop Art Ben-Day dots x Memphis design). Palette: paper #FFF6E0, black #111111, red #E0201B, yellow #FFD400, blue #2B6CD4, pink #F39BBF. Shapes: flat plates (slab, wedge, circle, zigzag bar, burst), each with a 6 px black outline and one fill mode, solid, dotted or empty; dot fields use equal dots on a fixed {dots} grid, and a tint is wider spacing, never a larger dot; no two neighbors share a color or a pattern; 4 straight black lines of force extend in front of a moving plate. Texture: flat ink and hard edges, each color plate {register} off the black line like a print out of register; no gradients and no blur. Type: heavy condensed capitals (Impact, fallback Arial Black) on a slant of 10 degrees inside the burst; new short sound words such as ZAKK, BRUMP and KRIK; the first shout is the largest and each repeat is 70 percent of the one before it, solid first and outline second. Motion: a cycle of {cycle} (build, hold, fan out). Each color plate enters on a straight path from outside the frame in 280 ms with cubic-bezier(0.08, 0.82, 0.17, 1), pops from 112 to 100 percent in 160 ms with cubic-bezier(0.34, 1.8, 0.64, 1) and stops at a tilt of 0, 30 or 60 degrees. It leaves {echoes} echo copies 40 ms apart, each with dot spacing 20 percent wider, removed by hard cuts, oldest first, within 200 ms of the stop. Order: yellow, red, blue, pink, with a stagger of 90 ms and every third plate 45 ms late; the black line plate snaps into register last in 80 ms, linear. The sound word scales from 20 to 100 percent in 220 ms with cubic-bezier(0.34, 1.9, 0.64, 1) and holds for 600 ms. The exit turns all plates about one center by 30 or 60 degrees in 200 ms with cubic-bezier(0.7, 0, 0.84, 0), and the next cycle swaps colors and patterns with hard cuts. The tower leans {lean} for each level away from the pointer. Forbidden: fades, blur, gradients, dots that change size, symmetric layouts, equal calm intervals, more than 2 full-frame color swaps in one second.',
    setup(stage, L) {
      const g = stage.getContext('2d'), ptr = track(stage);
      const st = { n: 0, c0: 0, fx: 1, fy: 0, flip: 1, word: '', lx: 0, ly: 0, moveT: -9, since: 9, plates: prShapes(), pats: prPatterns(g, L.p.dots), o: { x: 0, y: 0, rot: 0, sc: 1, vis: false, fly: false } };
      prCycle(st, ptr);
      return (t, dt) => {
        const cyc = L.p.cycle / 1000, tx = cyc - 2 * PR.exit;
        if (ptr.click) { ptr.click = false; if (t - st.c0 < tx) st.c0 = t - tx; }
        if (t - st.c0 >= cyc) { st.c0 = t - st.c0 < cyc + 0.1 ? st.c0 + cyc : t; st.n++; prCycle(st, ptr); }
        prLean(st, ptr, t, dt, L.p.lean);
        prDraw(g, st, t - st.c0, tx, L);
      };
    },
  });

  const PF = { pale: '#F5F3EC', dark: '#2A1B12', buff: '#E3B778', clay: '#C98A4B', rest: ['#D3202A', '#1D3C8F'], bands: 9, bh: 40, pad: 5, n: 161, dx: 4, wipe: 0.32, pen: 480, stagger: 0.18, lag: 0.25, hold: 0.34 };
  const PF_WIPE = bez(0.6, 0, 0.4, 1);
  const PF_KEY = [0, 1, 0.375, 1, 0.375, 0.34, 0.125, 0.34, 0.125, 0, 0.875, 0, 0.875, 0.66, 0.625, 0.66, 0.625, 1, 1, 1];
  const PF_BATTLE = [0, 1, 0.25, 1, 0.25, 0, 0.75, 0, 0.75, 1, 1, 1];
  const PF_COMB = [0, 0, 0.25, 0, 0.25, 1, 0.25, 0, 0.75, 0, 0.75, 1, 0.75, 0, 1, 0];
  const PF_STEP = [0, 1, 0.2, 1, 0.2, 0.667, 0.4, 0.667, 0.4, 0.333, 0.6, 0.333, 0.6, 0, 0.8, 0, 0.8, 1, 1, 1];
  const PF_WORD = [[0, 4, 0, 0, 4, 0, 4, 2, 0, 2], [0, 0, 0, 4, 0, 2, 4, 2, 4, 0, 4, 4], [0, 4, 0, 0, 4, 0, 4, 4, 4, 2, 0, 2], [4, 0, 0, 0, 0, 2, 4, 2, 4, 4, 0, 4], [4, 0, 0, 0, 0, 2, 3, 2, 0, 2, 0, 4, 4, 4], [1, 1, 3, 1, 3, 3, 1, 3, 1, 1, 3, 1]];

  function pfTpl(pts, open) {
    const cum = [0];
    let s = 0;
    for (let i = 2; i < pts.length; i += 2) { s += Math.abs(pts[i] - pts[i - 2]) + Math.abs(pts[i + 1] - pts[i - 1]); cum.push(s); }
    for (let i = 0; i < cum.length; i++) cum[i] /= s;
    return { pts, open, cum };
  }

  function pfBands() {
    const key = [pfTpl(PF_KEY, false)], yek = [pfTpl(PF_KEY.map((v, i) => i % 2 ? 1 - v : v), false)], bat = [pfTpl(PF_BATTLE, false)], comb = [pfTpl(PF_COMB, false)], step = [pfTpl(PF_STEP, false)];
    const word = PF_WORD.map(a => pfTpl(a.map((v, i) => i % 2 ? v / 4 : 0.2 + v * 0.15), true));
    const band = (tpl, lw, unit, speed, ground) => ({ tpl, lw, unit, ups: speed / unit, ground, dir: 1, base: 0, cur: 0, next: 0, w0: -9 });
    const out = [band(bat, 8, 32, 48, PF.buff), band(key, 4, 32, 32, PF.pale), band(comb, 2, 16, 16, PF.clay), band(key, 2, 24, 24, PF.pale), band(word, 4, 32, 24, PF.buff),
      band(yek, 4, 32, 48, PF.pale), band(step, 2, 32, 32, PF.clay), band(yek, 2, 24, 24, PF.pale), band(bat, 6, 32, 16, PF.buff)];
    for (let b = 0; b < PF.bands; b++) { out[b].dir = b % 2 ? -1 : 1; out[b].base = out[b].cur = out[b].next = b === 4 ? 1 : 0; }
    return out;
  }

  function pfBounds(st, band, a, off) {
    const P = st.phi, G = st.G, B = st.B, N = PF.n - 1;
    P[0] = 0;
    for (let i = 0; i < N; i++) P[i + 1] = P[i] + PF.dx / (band.unit * (1 + a * 0.5 * (G[i] + G[i + 1])));
    const ci = Math.min(N - 1, Math.max(0, Math.floor(st.cx / PF.dx))), base = P[ci] + (P[ci + 1] - P[ci]) * (st.cx / PF.dx - ci) + off;
    const k0 = Math.floor(-base), w0 = band.unit * (1 + a * G[0]), wN = band.unit * (1 + a * G[N]);
    let n = 1, i = 0;
    B[0] = (k0 + base) * w0;
    for (let k = k0 + 1; n < 70; k++) {
      const target = k + base;
      if (target > P[N]) { B[n++] = W + (target - P[N]) * wN; break; }
      for (; i < N - 1 && P[i + 1] < target; i++);
      B[n++] = PF.dx * (i + (target - P[i]) / (P[i + 1] - P[i]));
    }
    st.k0 = k0;
    return n;
  }

  function pfPath(g, band, st, n, y, penX) {
    const top = y + PF.pad + band.lw / 2, h = PF.bh - 2 * PF.pad - band.lw, T = band.tpl, m = T.length;
    g.beginPath();
    for (let j = 0; j < n - 1; j++) {
      const x0 = st.B[j], w = st.B[j + 1] - x0;
      if (x0 >= penX) break;
      const tp = T[(((st.k0 + j) % m) + m) % m], f = Math.min(1, (penX - x0) / w), p = tp.pts;
      for (let i = 0; i < tp.cum.length; i++) {
        const c = tp.cum[i], a = i * 2;
        if (c <= f) {
          if (i === 0 && (tp.open || j === 0)) g.moveTo(x0 + p[0] * w, top + p[1] * h); else g.lineTo(x0 + p[a] * w, top + p[a + 1] * h);
          continue;
        }
        const q = (f - tp.cum[i - 1]) / (c - tp.cum[i - 1]);
        g.lineTo(x0 + (p[a - 2] + (p[a] - p[a - 2]) * q) * w, top + (p[a - 1] + (p[a + 1] - p[a - 1]) * q) * h);
        break;
      }
    }
  }

  function pfLook(g, band, st, n, y, look, penX) {
    if (look > 1) { g.fillStyle = PF.rest[look - 2]; g.fillRect(0, y, W, PF.bh); return; }
    g.fillStyle = look ? PF.dark : band.ground; g.fillRect(0, y, W, PF.bh);
    g.strokeStyle = look ? PF.pale : PF.dark; g.lineWidth = band.lw;
    pfPath(g, band, st, n, y, penX); g.stroke();
  }

  function pfBand(g, band, st, n, y, t, penX) {
    const q = (t - band.w0) / PF.wipe;
    if (q >= 1) band.cur = band.next;
    pfLook(g, band, st, n, y, band.cur, penX);
    if (band.cur === band.next) return;
    const e = W * PF_WIPE(q);
    g.save(); g.beginPath(); g.rect(band.dir > 0 ? 0 : W - e, y, e, PF.bh); g.clip();
    pfLook(g, band, st, n, y, band.next, penX);
    g.restore();
  }

  function pfTargets(st, ptr, t) {
    const want = ptr.on ? Math.max(0, Math.min(PF.bands - 1, PF.bands - 1 - Math.floor(ptr.y / PF.bh))) : (Math.floor(t / 4) % 2 ? 2 : 6);
    if (want !== st.rest && t - st.restT >= PF.hold) { st.rest = want; st.restT = t; }
    const col = 2 + Math.floor(t / 2) % 2;
    for (let b = 0; b < PF.bands; b++) {
      const band = st.bands[b], look = b === st.rest ? col : band.base;
      if (look === band.next) continue;
      if (look > 1 && band.next > 1) { band.next = look; continue; }
      band.cur = band.next; band.next = look; band.w0 = t;
    }
  }

  EX.add({
    cat: 'style', id: 'style-new-phase-frieze', title: 'Phase Frieze: nine key pattern bands and a travelling swell',
    aka: 'invented here: Greek Geometric pottery x Op Art x De Stijl (Neo-Plasticism)',
    tool: 'Canvas 2D (one continuous path per band, unit widths from a phase function)', runs: 'CPU',
    notice: 'One key pattern, drawn as a single path, fills every band, and the only event is a change of its phase. The style takes the stacked bands and the key pattern from Greek Geometric pottery, the swelling progression of unit widths from Op Art, and the strict horizontal and vertical strokes with one red or blue rest bar from De Stijl. Every band scrolls at a constant speed against its neighbors, a swell of wider units passes up through the bands, and a band changes only by a straight wipe or a hard color cut. Pointer X sets the center of the swell, pointer Y selects the rest band, and a click draws all bands again from the bottom up.',
    use: 'seamless looping backgrounds, stage and LED wall content, borders and lower thirds, brand patterns that need rhythm without figures',
    params: [
      { key: 'speed', label: 'Scroll speed', min: 0, max: 2, step: 0.25, value: 1 },
      { key: 'swell', label: 'Swell', min: 0, max: 14, step: 1, value: 8, unit: ' px' },
      { key: 'width', label: 'Swell width', min: 80, max: 320, step: 10, value: 170, unit: ' px' },
      { key: 'period', label: 'Swell period', min: 2000, max: 10000, step: 500, value: 6000, unit: ' ms' },
    ],
    prompt: 'STYLE RECIPE, Phase Frieze (invented: Greek Geometric pottery x Op Art x De Stijl). Palette: pale ground #F5F3EC, dark slip #2A1B12, buff clay #E3B778, orange clay #C98A4B, red #D3202A, blue #1D3C8F. Shapes: nine horizontal bands from edge to edge with no gap; each band holds one periodic unit made only of horizontal and vertical strokes (key pattern, battlement, step, comb), drawn as a single continuous path; a base unit of 16 px gets up to {swell} wider around one center, with a falloff of {width}, so the field seems to swell; one band is inverted, and one band is a solid red or blue bar as a rest. Texture: hard flat strokes with square caps and mitre joins in weights of 2, 4, 6 or 8 px; no gradient, no texture and no outline around a stroke. Type: one word in capitals built from the same strokes on a 5 by 5 grid, set in a band as one more periodic unit. Motion: every band scrolls at a constant speed with cubic-bezier(0, 0, 1, 1), at 16, 24, 32 or 48 px per second times {speed}, adjacent bands in opposite directions, each by a whole number of units in a loop of 8000 ms; the swell amount moves as a sine wave with a period of {period} and an amplitude of 3 px, 250 ms later for each band from the bottom to the top; the build draws the bands from the bottom up with a stagger of 180 ms, each as one path while the pen travels 480 px per second; a band changes into the rest bar with a straight wipe along X in 320 ms with cubic-bezier(0.6, 0, 0.4, 1), and the rest bar changes color with a hard cut; pointer X sets the center of the swell and pointer Y selects the rest band. Forbidden: rotation, diagonal travel, curves, overshoot, fades, blur, overlap of bands, an empty band, more than 3 changes in one second.',
    setup(stage, L) {
      const g = stage.getContext('2d'), ptr = track(stage);
      const st = { bands: pfBands(), G: new Float32Array(PF.n), phi: new Float32Array(PF.n), B: new Float32Array(72), k0: 0, cx: W / 2, s: 0, b0: 0, rest: 6, restT: -9 };
      return (t, dt) => {
        if (ptr.click) { ptr.click = false; st.b0 = t; }
        st.s += dt * L.p.speed;
        st.cx += ((ptr.on ? ptr.x : W / 2 + 200 * Math.sin(t * TAU / 8)) - st.cx) * (1 - Math.exp(-dt * 8));
        for (let i = 0; i < PF.n; i++) { const d = (i * PF.dx - st.cx) / L.p.width; st.G[i] = Math.exp(-d * d); }
        pfTargets(st, ptr, t);
        g.fillStyle = PF.dark; g.fillRect(0, 0, W, H); g.lineJoin = 'miter'; g.lineCap = 'square';
        for (let b = 0; b < PF.bands; b++) {
          const band = st.bands[b], penX = PF.pen * (t - st.b0 - b * PF.stagger);
          if (penX <= 0) continue;
          const a = (L.p.swell + 3 * Math.sin(TAU * (t - PF.lag * b) / (L.p.period / 1000))) / 16;
          pfBand(g, band, st, pfBounds(st, band, a, band.dir * band.ups * st.s), H - (b + 1) * PF.bh, t, penX);
        }
      };
    },
  });
})();
