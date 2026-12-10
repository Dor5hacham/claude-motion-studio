/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Living brushes: what you paint with the pointer grows, spins or melts (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Pointer position in stage pixels. @returns {number[]} */
  const pos = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s, al = 0.5) => { g.globalAlpha = al; g.fillStyle = C.cream; g.font = '600 16px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  /** A wandering pen that paints by itself: its heading is steered by noise and pulled back toward the middle. */
  const makePen = seed => {
    const p = {
      x: W / 2, y: H / 2, a: seed * 6.28, t: 0,
      step(d, speed) {
        p.t += d;
        p.a += (EX.noise(p.t * 0.6, seed * 13.1) - 0.5) * 9 * d;
        const dx = W / 2 - p.x, dy = H / 2 - p.y, far = Math.min(1, Math.hypot(dx / (W * 0.38), dy / (H * 0.34)));
        let da = Math.atan2(dy, dx) - p.a; da = Math.atan2(Math.sin(da), Math.cos(da));
        p.a += da * far * far * 4 * d;
        p.x += Math.cos(p.a) * speed * d; p.y += Math.sin(p.a) * speed * d;
      },
    };
    return p;
  };

  EX.add({
    cat: 'play', id: 'paint-vine', title: 'Vine brush', aka: 'growing brush, generative ivy, living stroke, growth along a path',
    tool: 'Canvas 2D + arc-length growth', runs: 'CPU',
    notice: 'Every stroke you paint becomes a path that a vine climbs along, growing leaves on alternate sides and curling tendrils as it goes. When the stroke ends, the tip opens into a flower, and the oldest vines wither away. Drag across the stage to plant a vine or click for a single flower; an auto-pen plants vines while you rest.',
    use: 'playful drawing tools, botanical intros, growth and nature transitions',
    params: [
      { key: 'speed', label: 'Grow speed', min: 40, max: 400, step: 10, value: 170, unit: ' px/s' },
      { key: 'leaves', label: 'Leaf density', min: 0.3, max: 3, step: 0.1, value: 1.2 },
      { key: 'curl', label: 'Tendril curl', min: 0, max: 3, step: 0.1, value: 1.4 },
    ],
    prompt: 'A living vine brush: the pointer stroke becomes a path that a green vine grows along at {speed}, sprouting leaves on alternating sides (density {leaves}) that unfurl and sway, tendrils curling with strength {curl}, a coral flower blooming at the tip when the stroke ends, old vines withering, dark background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      /** @type {any[]} */
      const vines = [];
      let cur = null, auto = null, autoLeft = 0, idle = 3, time = 0;
      const pen = makePen(0.3);
      const newVine = (x, y) => {
        const v = { xs: [x], ys: [y], ls: [0], grown: 0, open: true, fade: 1, dying: false, bloom: 0 };
        vines.push(v);
        for (let i = 0; i < vines.length - 7; i++) vines[i].dying = true;
        return v;
      };
      const addPt = (v, x, y) => {
        const n = v.xs.length - 1, dl = Math.hypot(x - v.xs[n], y - v.ys[n]);
        if (dl < 6 || n > 500) return;
        v.xs.push(x); v.ys.push(y); v.ls.push(v.ls[n] + dl);
      };
      const endAuto = () => { if (auto) auto.open = false; auto = null; };
      stage.addEventListener('pointerdown', e => { const [x, y] = pos(stage, e); endAuto(); cur = newVine(x, y); idle = 0; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { if (!cur) return; const [x, y] = pos(stage, e); addPt(cur, x, y); idle = 0; });
      const up = () => { if (cur) cur.open = false; cur = null; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      const hash = k => { const s = Math.sin(k * 127.1) * 43758.5; return s - Math.floor(s); };
      const leaf = (x, y, a, sz, k) => {
        g.save(); g.translate(x, y); g.rotate(a);
        g.fillStyle = k % 3 ? C.green : '#3e9c68';
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(sz * 0.5, -sz * 0.5, sz, 0); g.quadraticCurveTo(sz * 0.5, sz * 0.5, 0, 0); g.fill();
        g.strokeStyle = 'rgba(11,11,16,0.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(1, 0); g.lineTo(sz * 0.8, 0); g.stroke();
        g.restore();
      };
      const tendril = (x, y, a, side, sc, curl, k) => {
        g.strokeStyle = C.green; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y);
        let ang = a + side * 0.7;
        for (let j = 0; j < 22; j++) {
          ang += side * curl * 0.03 * j * (1 + 0.15 * Math.sin(time * 2 + k));
          x += Math.cos(ang) * 2.4 * sc; y += Math.sin(ang) * 2.4 * sc;
          g.lineTo(x, y);
        }
        g.stroke();
      };
      const flower = (x, y, b, k) => {
        const r = 9 * b;
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3 + time * 0.5 + k;
          g.fillStyle = i % 2 ? C.coral : '#ff7a5c';
          g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.7, r * 0.38, a, 0, 7); g.fill();
        }
        g.fillStyle = C.amber; g.beginPath(); g.arc(x, y, r * 0.38, 0, 7); g.fill();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        // the auto-pen plants vines while nobody draws
        if (!cur) {
          idle += d;
          if (idle > 2.5) {
            if (!auto) { auto = newVine(pen.x, pen.y); autoLeft = 1.4 + Math.random() * 1.2; }
            pen.step(d, 210); addPt(auto, pen.x, pen.y);
            autoLeft -= d;
            if (autoLeft <= 0) { endAuto(); idle = 1.3; }
          }
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const gap = 34 / L.p.leaves, curl = L.p.curl;
        g.lineCap = 'round'; g.lineJoin = 'round';
        for (let vi = vines.length - 1; vi >= 0; vi--) {
          const v = vines[vi];
          const n = v.xs.length, total = v.ls[n - 1];
          v.grown = Math.min(total, v.grown + L.p.speed * d);
          if (v.dying) { v.fade -= d * 0.6; if (v.fade <= 0) { vines.splice(vi, 1); continue; } }
          g.globalAlpha = Math.max(0, v.fade);
          // stem: thick at the root, thin at the growing tip
          let tipX = v.xs[0], tipY = v.ys[0], tipA = 0;
          for (let i = 1; i < n; i++) {
            if (v.ls[i - 1] >= v.grown) break;
            const f = Math.min(1, (v.grown - v.ls[i - 1]) / (v.ls[i] - v.ls[i - 1]));
            const x1 = v.xs[i - 1] + (v.xs[i] - v.xs[i - 1]) * f, y1 = v.ys[i - 1] + (v.ys[i] - v.ys[i - 1]) * f;
            g.strokeStyle = '#3e9c68'; g.lineWidth = 1.5 + 3.5 * Math.max(0, 1 - v.ls[i - 1] / Math.max(200, v.grown));
            g.beginPath(); g.moveTo(v.xs[i - 1], v.ys[i - 1]); g.lineTo(x1, y1); g.stroke();
            tipX = x1; tipY = y1; tipA = Math.atan2(v.ys[i] - v.ys[i - 1], v.xs[i] - v.xs[i - 1]);
          }
          // leaves and tendrils at even arc-length steps
          let i = 1;
          for (let k = 1; k * gap < v.grown; k++) {
            const s = k * gap;
            while (i < n - 1 && v.ls[i] < s) i++;
            const f = Math.min(1, Math.max(0, (s - v.ls[i - 1]) / (v.ls[i] - v.ls[i - 1] || 1)));
            const x = v.xs[i - 1] + (v.xs[i] - v.xs[i - 1]) * f, y = v.ys[i - 1] + (v.ys[i] - v.ys[i - 1]) * f;
            const a = Math.atan2(v.ys[i] - v.ys[i - 1], v.xs[i] - v.xs[i - 1]);
            const side = k % 2 ? 1 : -1, sc = Math.min(1, (v.grown - s) / 45) * (v.dying ? Math.max(0.3, v.fade) : 1);
            if (curl > 0 && k % 4 === 3) tendril(x, y, a, side, sc, curl, k);
            else leaf(x, y, a + side * (0.85 + 0.25 * Math.sin(time * 2.2 + k * 0.9)), (10 + 7 * hash(k)) * sc, k);
          }
          // a bud at the growing tip, a flower once the stroke is done and fully grown
          if (v.grown < total || v.open) { g.fillStyle = C.cream; g.beginPath(); g.arc(tipX, tipY, 2.6, 0, 7); g.fill(); }
          else { v.bloom = Math.min(1, v.bloom + d * 1.6); flower(tipX, tipY, EX.ease.back(v.bloom), tipA); }
        }
        g.globalAlpha = 1;
        hint(g, 'drag to plant a vine, click for a flower');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'paint-kaleido', title: 'Spinning kaleidoscope painter', aka: 'symmetry painter, mandala brush, rotational symmetry, differential rotation, galaxy spiral',
    tool: 'Canvas 2D + polar coordinates', runs: 'CPU',
    notice: 'Every stroke is repeated around the center into a mandala, and then it never stops turning. Points near the middle turn faster than points at the rim, so straight strokes slowly wind into spirals, like the arms of a galaxy. Drag anywhere to paint; while you rest an auto-pen adds strokes for you.',
    use: 'drawing toys, mandala and pattern generators, meditative loops, music visuals',
    params: [
      { key: 'folds', label: 'Folds', min: 3, max: 12, step: 1, value: 6 },
      { key: 'spin', label: 'Spin', min: -2, max: 2, step: 0.05, value: 0.4 },
      { key: 'twist', label: 'Twist', min: 0, max: 3, step: 0.1, value: 1.2 },
      { key: 'mirror', label: 'Mirror', min: 0, max: 1, step: 1, value: 1 },
    ],
    prompt: 'A spinning kaleidoscope painter: pointer strokes are repeated {folds} times around the center (mirror {mirror}), glowing in coral, amber, cyan and violet, and every stroke keeps rotating at speed {spin} with inner points turning faster by a twist of {twist}, so strokes wind into galaxy spirals, dark background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const CX = W / 2, CY = H / 2, CAP = 260, MAX = 8;
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream];
      /** @type {any[]} */
      const strokes = [];
      let cur = null, auto = null, autoT = 0, idle = 3, time = 0, ci = 0;
      const newStroke = () => {
        const s = { r: new Float32Array(CAP), a: new Float32Array(CAP), n: 0, col: cols[ci++ % cols.length], fade: 1, dying: false };
        strokes.push(s);
        for (let i = 0; i < strokes.length - MAX; i++) strokes[i].dying = true;
        return s;
      };
      const addPt = (s, x, y) => {
        const r = Math.hypot(x - CX, y - CY), a = Math.atan2(y - CY, x - CX);
        if (s.n > 0) { const lx = s.r[s.n - 1] * Math.cos(s.a[s.n - 1]), ly = s.r[s.n - 1] * Math.sin(s.a[s.n - 1]); if (Math.hypot(x - CX - lx, y - CY - ly) < 4) return; }
        if (s.n >= CAP) return;
        s.r[s.n] = r; s.a[s.n] = a; s.n++;
      };
      stage.addEventListener('pointerdown', e => { const [x, y] = pos(stage, e); auto = null; cur = newStroke(); addPt(cur, x, y); idle = 0; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { if (!cur) return; const [x, y] = pos(stage, e); addPt(cur, x, y); idle = 0; });
      const up = () => { cur = null; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if (!cur) {
          idle += d;
          if (idle > 2.5) {
            if (!auto) { auto = newStroke(); autoT = 0; }
            autoT += d;
            const u = autoT / 1.4, r = 18 + u * 150, a = time * 0.3 + 1.2 * (EX.noise(u * 2, time * 0.1, 3) - 0.5) * 3 + u * 0.8;
            addPt(auto, CX + r * Math.cos(a), CY + r * Math.sin(a));
            if (u >= 1) { auto = null; idle = 1.8; }
          }
        }
        const spin = L.p.spin, tw = L.p.twist, folds = Math.round(L.p.folds), mirror = L.p.mirror >= 0.5;
        // soft clear leaves a short glowing trail behind the turning strokes
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 0.28; g.fillStyle = C.bg; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
        g.lineWidth = 1.8; g.lineCap = 'round'; g.lineJoin = 'round';
        for (let si = strokes.length - 1; si >= 0; si--) {
          const s = strokes[si];
          if (s.dying) { s.fade -= d * 0.5; if (s.fade <= 0) { strokes.splice(si, 1); continue; } }
          for (let i = 0; i < s.n; i++) s.a[i] += d * spin * (0.3 + tw * 50 / (s.r[i] + 25));
          if (!s.n) continue;
          const p = new Path2D();
          if (s.n === 1) p.arc(s.r[0] * Math.cos(s.a[0]), s.r[0] * Math.sin(s.a[0]), 2.5, 0, 7);
          else { p.moveTo(s.r[0] * Math.cos(s.a[0]), s.r[0] * Math.sin(s.a[0])); for (let i = 1; i < s.n; i++) p.lineTo(s.r[i] * Math.cos(s.a[i]), s.r[i] * Math.sin(s.a[i])); }
          g.strokeStyle = s.col; g.globalAlpha = 0.85 * s.fade;
          for (let k = 0; k < folds; k++) {
            g.save(); g.translate(CX, CY); g.rotate(k * Math.PI * 2 / folds);
            g.stroke(p);
            if (mirror) { g.scale(1, -1); g.stroke(p); }
            g.restore();
          }
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        hint(g, 'drag anywhere to paint the mandala', 0.15);
      };
    },
  });

  EX.add({
    cat: 'play', id: 'paint-melt', title: 'Melting ink brush', aka: 'dissolving stroke, ink to particles, noise field drift, disintegration brush',
    tool: 'Canvas 2D + particles on a noise field', runs: 'CPU',
    notice: 'Paint a thick stroke and watch: after a moment it melts from its oldest end, each blob of ink breaking into particles that drift away on a swirling noise field and fade. Your newest marks stay solid until their turn comes, and the pointer stirs the loose ink as it passes. Drag to paint; an auto-pen writes loops while you rest.',
    use: 'disintegration and dissolve transitions, drawing toys, handwriting reveals',
    params: [
      { key: 'delay', label: 'Melt delay', min: 0.2, max: 4, step: 0.1, value: 1.2, unit: ' s' },
      { key: 'flow', label: 'Flow strength', min: 10, max: 200, step: 5, value: 70 },
      { key: 'life', label: 'Particle life', min: 0.5, max: 5, step: 0.1, value: 2.5, unit: ' s' },
      { key: 'size', label: 'Brush size', min: 4, max: 26, step: 1, value: 13, unit: ' px' },
    ],
    prompt: 'An ink brush whose strokes melt: thick strokes {size} wide stay solid for {delay}, then dissolve from the oldest end into particles that drift on a swirling noise field (strength {flow}) and fade over {life}, warm coral, amber and cyan ink on a dark background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.green];
      const PN = 4096, PM = 3000;
      const qx = new Float32Array(PN), qy = new Float32Array(PN), qt = new Float32Array(PN), qs = new Int32Array(PN), qw = new Float32Array(PN);
      const ppx = new Float32Array(PM), ppy = new Float32Array(PM), pa = new Float32Array(PM), pl = new Float32Array(PM), pc = new Uint8Array(PM);
      let qh = 0, qtl = 0, pi = 0, sid = 0, drawing = false, lx = 0, ly = 0, idle = 3, time = 0;
      let autoOn = false, autoT = 0, ax0 = 0, ay0 = 0, mx = -999, my = -999, mvx = 0, mvy = 0;
      const push = (x, y) => {
        if (qtl - qh >= PN) qh++;
        const i = qtl % PN; qx[i] = x; qy[i] = y; qt[i] = time; qs[i] = sid; qw[i] = L.p.size; qtl++;
      };
      const paintTo = (x, y) => {
        const dl = Math.hypot(x - lx, y - ly);
        if (dl < 3) return;
        const steps = Math.min(40, Math.ceil(dl / 4));
        for (let s = 1; s <= steps; s++) push(lx + (x - lx) * s / steps, ly + (y - ly) * s / steps);
        lx = x; ly = y;
      };
      const begin = (x, y) => { sid++; lx = x; ly = y; push(x, y); };
      stage.addEventListener('pointerdown', e => { const [x, y] = pos(stage, e); autoOn = false; drawing = true; begin(x, y); idle = 0; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => {
        const [x, y] = pos(stage, e);
        if (mx > -999) { mvx = (x - mx) * 30; mvy = (y - my) * 30; }
        mx = x; my = y;
        if (drawing) { paintTo(x, y); idle = 0; }
      });
      const up = () => { drawing = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { mx = my = -999; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        // the auto-pen writes a looping cursive line while nobody paints
        if (!drawing) {
          idle += d;
          if (idle > 2.5) {
            if (!autoOn) { autoOn = true; autoT = 0; ax0 = 70; ay0 = 90 + Math.random() * 170; sid++; lx = ax0; ly = ay0 - 28; push(lx, ly); }
            autoT += d;
            paintTo(ax0 + 125 * autoT - 28 * Math.sin(autoT * 7), ay0 - 28 * Math.cos(autoT * 7));
            if (ax0 + 125 * autoT > 560) { autoOn = false; idle = 2.1; }
          }
        }
        // melt the oldest ink into particles
        const delay = L.p.delay, life = L.p.life, flow = L.p.flow;
        while (qh < qtl && time - qt[qh % PN] > delay) {
          const i = qh % PN, w = qw[i], c = qs[i] % cols.length, k = 2 + Math.round(w / 4);
          for (let j = 0; j < k; j++) {
            const a = Math.random() * 6.28, rr = Math.random() * w * 0.5;
            ppx[pi] = qx[i] + Math.cos(a) * rr; ppy[pi] = qy[i] + Math.sin(a) * rr; pa[pi] = 0; pl[pi] = life * (0.6 + Math.random() * 0.4); pc[pi] = c;
            pi = (pi + 1) % PM;
          }
          qh++;
        }
        mvx *= Math.pow(0.02, d); mvy *= Math.pow(0.02, d);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // particles drift along a slowly changing noise field
        const z = time * 0.15;
        for (let i = 0; i < PM; i++) {
          if (pa[i] >= pl[i]) continue;
          pa[i] += d;
          const ang = EX.noise(ppx[i] * 0.006, ppy[i] * 0.006, z) * 12.57;
          ppx[i] += Math.cos(ang) * flow * d; ppy[i] += (Math.sin(ang) * flow + 12) * d;
          const ex = ppx[i] - mx, ey = ppy[i] - my, e2 = ex * ex + ey * ey;
          if (e2 < 4900) { const f = (1 - e2 / 4900) * d; ppx[i] += mvx * f; ppy[i] += mvy * f; }
        }
        for (let c = 0; c < cols.length; c++) {
          g.fillStyle = cols[c];
          for (let i = 0; i < PM; i++) {
            if (pc[i] !== c || pa[i] >= pl[i]) continue;
            g.globalAlpha = 1 - pa[i] / pl[i];
            g.fillRect(ppx[i] - 1.5, ppy[i] - 1.5, 3, 3);
          }
        }
        g.globalAlpha = 1;
        // the solid ink that has not melted yet, one path per stroke
        g.lineCap = 'round'; g.lineJoin = 'round';
        let i = qh;
        while (i < qtl) {
          const s = qs[i % PN];
          g.strokeStyle = cols[s % cols.length]; g.lineWidth = qw[i % PN];
          g.beginPath(); g.moveTo(qx[i % PN], qy[i % PN]); g.lineTo(qx[i % PN] + 0.01, qy[i % PN]);
          i++;
          while (i < qtl && qs[i % PN] === s) { g.lineTo(qx[i % PN], qy[i % PN]); i++; }
          g.stroke();
        }
        hint(g, 'drag to paint, then watch the ink melt');
      };
    },
  });
})();
