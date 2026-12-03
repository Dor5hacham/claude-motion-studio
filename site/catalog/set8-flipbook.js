/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// A paper flipbook on a lamp-lit desk: sprung pages riffle past and play a pencil animation (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, MAXP = 60;

  EX.add({
    cat: 'play', id: 'w4flipbook-riffle', title: 'Riffle flipbook', aka: 'flip book, thumb riffle, kineograph, pencil animation, page spring', tool: 'Canvas 2D + spring pages + oblique projection', runs: 'CPU',
    notice: 'A small flipbook lies open under a desk lamp, and its pages riffle from the right stack to the left one. Each page is a spring hinged at the spine that bends against the air as it flies, and the pencil drawing on the top page plays at exactly the speed you flip. Drag left or right across the book to riffle forward or back, flick to let it run, or hold the right edge to lift the next pages.',
    use: 'hand-made animation explainers, tactile hero scenes, page and paper physics, frame-rate lessons',
    params: [
      { key: 'pages', label: 'Pages', min: 12, max: 60, step: 1, value: 32 },
      { key: 'style', label: 'Drawing (ball, walker, flower)', min: 1, max: 3, step: 1, value: 1 },
      { key: 'rate', label: 'Auto riffle', min: 4, max: 30, step: 1, value: 14, unit: ' pages/s' },
      { key: 'stiff', label: 'Page spring', min: 60, max: 600, step: 10, value: 260 },
    ],
    prompt: 'A small paper flipbook of {pages} pages lying open on a warm lamp-lit wooden desk beside a pencil and a coffee ring, the pages riffling from right to left at {rate}, each page a spring of stiffness {stiff} hinged at the spine that bends as it flies and slaps down with a soft shadow, the graphite pencil drawing number {style} (bouncing ball, walking figure or blooming flower) playing at the speed of the flip, paper grain, page edges and a coral cover.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'pan-y';
      const SX = 320, BY = 318, PW = 168, PD = 168, KX = 0.17, KY = 0.6, TH = 0.5, CT = 5, M = 10, EPS = 0.015, PI = Math.PI, GAP = 0.3;
      const PHI = Math.atan2(KY, KX);
      const PX = (X, Z) => SX + X + Z * KX, PY = (Y, Z) => BY - Y - Z * KY;
      const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
      const shades = []; for (let i = 0; i < 64; i++) { const k = 0.42 + 0.58 * i / 63; shades.push(`rgb(${239 * k | 0},${232 * k | 0},${220 * k | 0})`); }
      const nums = []; for (let i = 0; i <= MAXP; i++) nums.push(String(i));

      // paper grain, tiled through a pattern so it follows the page transform
      const tex = document.createElement('canvas'); tex.width = tex.height = 64;
      const tg = tex.getContext('2d'), rnd = EX.rng(11);
      for (let i = 0; i < 420; i++) { tg.fillStyle = rnd() < 0.55 ? 'rgba(29,27,58,0.07)' : 'rgba(255,255,255,0.22)'; tg.fillRect(rnd() * 64, rnd() * 64, 1 + rnd() * 1.5, 1); }
      tg.strokeStyle = 'rgba(29,27,58,0.06)';
      for (let i = 0; i < 16; i++) { const x = rnd() * 64, y = rnd() * 64; tg.beginPath(); tg.moveTo(x, y); tg.quadraticCurveTo(x + 6, y + rnd() * 6 - 3, x + 4 + rnd() * 10, y + rnd() * 8 - 4); tg.stroke(); }
      const pat = g.createPattern(tex, 'repeat');
      const gutter = g.createLinearGradient(0, 0, 22, 0); gutter.addColorStop(0, 'rgba(11,11,16,0.28)'); gutter.addColorStop(1, 'rgba(11,11,16,0)');
      const edgeShade = g.createLinearGradient(0, 0, 0, PD); edgeShade.addColorStop(0, 'rgba(11,11,16,0.1)'); edgeShade.addColorStop(1, 'rgba(255,176,32,0.06)');

      // ---------- static desk: wood, lamp light, cover, pencil, coffee ring ----------
      const bgc = document.createElement('canvas'); bgc.width = W; bgc.height = H;
      const b = bgc.getContext('2d');
      {
        const lw = 320, lh = 180, wc = document.createElement('canvas'); wc.width = lw; wc.height = lh;
        const wg = wc.getContext('2d'), img = wg.createImageData(lw, lh), D = img.data;
        for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
          const yy = y * 2 + 14, plank = Math.floor(yy / 62);
          const n = EX.noise(x * 0.012 + plank * 7.3, y * 0.16, plank);
          const ring = 0.5 + 0.5 * Math.sin(n * 26 + x * 0.012);
          const seam = (yy % 62) < 2 ? 0.45 : 1;
          const k = (0.12 + 0.08 * ring + 0.05 * EX.noise(x * 0.3, y * 0.05, 3)) * seam;
          const o = (y * lw + x) * 4;
          D[o] = 11 + 244 * k; D[o + 1] = 11 + 165 * k; D[o + 2] = 16 + 16 * k; D[o + 3] = 255;
        }
        wg.putImageData(img, 0, 0);
        b.drawImage(wc, 0, 0, W, H);
        // coffee ring
        b.strokeStyle = 'rgba(11,11,16,0.35)'; b.lineWidth = 4; b.beginPath(); b.ellipse(582, 66, 42, 25, 0, 0, 7); b.stroke();
        b.lineWidth = 1.5; b.beginPath(); b.ellipse(585, 68, 37, 21, 0, 0.6, 4.4); b.stroke();
        // cover shadow, then the coral board
        const cover = (y) => { b.beginPath(); b.moveTo(PX(-PW - 8, -6), PY(y, -6)); b.lineTo(PX(PW + 8, -6), PY(y, -6)); b.lineTo(PX(PW + 8, PD + 6), PY(y, PD + 6)); b.lineTo(PX(-PW - 8, PD + 6), PY(y, PD + 6)); b.closePath(); };
        b.save(); b.shadowColor = 'rgba(0,0,0,0.7)'; b.shadowBlur = 26; b.shadowOffsetX = 16; b.shadowOffsetY = 12; b.fillStyle = C.bg; cover(0); b.fill(); b.restore();
        b.fillStyle = C.coral; b.beginPath(); b.moveTo(PX(-PW - 8, -6), PY(0, -6)); b.lineTo(PX(PW + 8, -6), PY(0, -6)); b.lineTo(PX(PW + 8, PD + 6), PY(0, PD + 6)); b.lineTo(PX(PW + 8, PD + 6), PY(CT, PD + 6)); b.lineTo(PX(-PW - 8, -6), PY(CT, -6)); b.closePath(); b.fill();
        b.fillStyle = 'rgba(11,11,16,0.4)'; b.fill();
        b.fillStyle = C.coral; cover(CT); b.fill();
        const cg = b.createLinearGradient(PX(-PW, 0), 0, PX(PW, PD), 0); cg.addColorStop(0, 'rgba(255,176,32,0.25)'); cg.addColorStop(1, 'rgba(11,11,16,0.25)');
        b.fillStyle = cg; cover(CT); b.fill();
        // cloth spine tape
        b.fillStyle = C.navy; b.beginPath(); b.moveTo(PX(-10, -6), PY(CT, -6)); b.lineTo(PX(10, -6), PY(CT, -6)); b.lineTo(PX(10, PD + 6), PY(CT, PD + 6)); b.lineTo(PX(-10, PD + 6), PY(CT, PD + 6)); b.closePath(); b.fill();
        b.fillStyle = C.navy; b.fillRect(PX(-10, -6), PY(CT, -6), 20, CT);
        // pencil
        b.save(); b.translate(586, 292); b.rotate(-1.12);
        b.save(); b.shadowColor = 'rgba(0,0,0,0.6)'; b.shadowBlur = 8; b.shadowOffsetX = 9; b.shadowOffsetY = 6; b.fillStyle = C.amber; b.fillRect(-56, -6, 108, 12); b.restore();
        b.fillStyle = 'rgba(244,239,230,0.35)'; b.fillRect(-56, -6, 108, 3.5);
        b.fillStyle = 'rgba(11,11,16,0.3)'; b.fillRect(-56, 2, 108, 4);
        b.fillStyle = C.paper; b.beginPath(); b.moveTo(52, -6); b.lineTo(74, -1.5); b.lineTo(74, 1.5); b.lineTo(52, 6); b.closePath(); b.fill();
        b.fillStyle = C.navy; b.beginPath(); b.moveTo(68, -2.7); b.lineTo(78, 0); b.lineTo(68, 2.7); b.closePath(); b.fill();
        b.fillStyle = '#9a958c'; b.fillRect(-67, -6.5, 11, 13);
        b.fillStyle = C.coral; b.beginPath(); b.roundRect(-80, -6, 14, 12, 3); b.fill();
        b.fillStyle = C.navy; b.font = '700 7px monospace'; b.fillText('HB 2', -10, 2.5);
        b.restore();
        // shavings and crumbs
        for (let i = 0; i < 14; i++) { b.fillStyle = i % 3 ? 'rgba(239,232,220,0.5)' : 'rgba(255,90,54,0.6)'; b.beginPath(); b.ellipse(528 + rnd() * 40, 316 + rnd() * 26, 1 + rnd() * 2, 0.8 + rnd(), rnd() * 3, 0, 7); b.fill(); }
        // lamp pool and vignette
        let gr = b.createRadialGradient(250, 150, 20, 250, 150, 430);
        gr.addColorStop(0, 'rgba(255,176,32,0.3)'); gr.addColorStop(0.45, 'rgba(255,176,32,0.08)'); gr.addColorStop(1, 'rgba(255,176,32,0)');
        b.globalCompositeOperation = 'lighter'; b.fillStyle = gr; b.fillRect(0, 0, W, H); b.globalCompositeOperation = 'source-over';
        gr = b.createRadialGradient(300, 190, 170, 300, 190, 440); gr.addColorStop(0, 'rgba(11,11,16,0)'); gr.addColorStop(1, 'rgba(11,11,16,0.85)');
        b.fillStyle = gr; b.fillRect(0, 0, W, H);
      }
      const warm = g.createRadialGradient(230, 110, 10, 230, 110, 330); warm.addColorStop(0, 'rgba(255,176,32,0.1)'); warm.addColorStop(1, 'rgba(255,176,32,0)');

      // ---------- pencil drawings, in page units (x from the spine, y from the far edge) ----------
      let jn = 0, jf = 0, N = 0;
      const J = () => (hash(jf, jn++) - 0.5) * 1.7;
      const ln = (x1, y1, x2, y2) => { for (let r = 0; r < 2; r++) { g.beginPath(); g.moveTo(x1 + J(), y1 + J()); g.lineTo(x2 + J(), y2 + J()); g.stroke(); } };
      const el = (x, y, rx, ry, rot, fill) => {
        if (fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); }
        for (let r = 0; r < 2; r++) { g.beginPath(); g.ellipse(x + J(), y + J(), Math.max(0.5, rx + J() * 0.4), Math.max(0.5, ry + J() * 0.4), rot, 0, 7); g.stroke(); }
      };
      const art = (f, al) => {
        const st = Math.round(L.p.style), p = f / N;
        jf = f * 7 + st * 131; jn = 0;
        g.globalAlpha = al; g.strokeStyle = C.navy; g.lineWidth = 1.5; g.lineCap = 'round'; g.lineJoin = 'round';
        if (st === 1) {
          const hg = Math.abs(Math.sin(3 * PI * p)), x = 92 + 44 * Math.sin(2 * PI * p), c = Math.max(0, 1 - hg * 5), r = 12;
          const y = 131 - r * (1 - 0.32 * c) - 82 * hg;
          ln(24, 132, 162, 132);
          for (let k = 0; k < 8; k++) ln(30 + k * 17, 135, 24 + k * 17, 142);
          el(x, 134, 14 * (1 - 0.55 * hg), 2.6, 0, 'rgba(29,27,58,0.25)');
          if (hg > 0.2 && hg < 0.92) { const dir = Math.cos(3 * PI * p) * Math.sign(Math.sin(3 * PI * p)) > 0 ? 1 : -1; ln(x - 5, y + dir * 17, x - 5, y + dir * 30); ln(x + 4, y + dir * 17, x + 4, y + dir * 26); }
          el(x, y, r * (1 + 0.38 * c), r * (1 - 0.32 * c), 0, 'rgba(255,90,54,0.8)');
          ln(x - 5, y - 5, x - 1, y - 7);
        } else if (st === 2) {
          const ph = 4 * PI * p, base = 136, hx = 90, hy = base - 49 + 3 * Math.abs(Math.sin(ph));
          ln(22, base, 164, base);
          const o = (p * 64) % 16;
          for (let k = 0; k < 8; k++) { const xx = 28 + k * 16 - o; ln(xx, base + 6, xx + 7, base + 6); }
          for (let s = -1; s <= 1; s += 2) {
            const th = s * 0.55 * Math.sin(ph), kx = hx + 24 * Math.sin(th), ky = hy + 24 * Math.cos(th);
            const sh = th - 0.9 * Math.max(0, s * Math.cos(ph)), fx = kx + 24 * Math.sin(sh), fy = ky + 24 * Math.cos(sh);
            ln(hx, hy, kx, ky); ln(kx, ky, fx, fy); ln(fx, fy, fx + 7, fy);
            const aa = -s * 0.6 * Math.sin(ph), ex = hx + 3 + 15 * Math.sin(aa), ey = hy - 29 + 15 * Math.cos(aa);
            ln(hx + 3, hy - 29, ex, ey); ln(ex, ey, ex + 13 * Math.sin(aa + 1.1), ey + 13 * Math.cos(aa + 1.1));
          }
          ln(hx, hy, hx + 4, hy - 32);
          g.strokeStyle = C.coral; g.lineWidth = 3;
          ln(hx + 4, hy - 33, hx - 12, hy - 34 + 4 * Math.sin(ph * 2)); ln(hx - 12, hy - 34 + 4 * Math.sin(ph * 2), hx - 24, hy - 31 + 4 * Math.sin(ph * 2 + 1.5));
          g.strokeStyle = C.navy; g.lineWidth = 1.5;
          el(hx + 6, hy - 43, 9, 9, 0, 'rgba(255,176,32,0.6)');
          el(hx + 10, hy - 45, 0.8, 0.8, 0, C.navy);
        } else {
          const gr = 0.5 - 0.5 * Math.cos(2 * PI * p), base = 138, top = base - 26 - 64 * gr, sw = 5 * Math.sin(4 * PI * p) * gr, cx = 92 + sw;
          ln(22, base, 164, base);
          g.beginPath(); g.ellipse(92, base, 22, 6, 0, PI, 2 * PI); g.stroke();
          for (let r = 0; r < 2; r++) { g.beginPath(); g.moveTo(92 + J(), base - 3); g.quadraticCurveTo(84 + J(), (base + top) / 2, cx + J(), top); g.stroke(); }
          if (gr > 0.15) { const lx = 88, ly = (base + top) / 2 + 6; el(lx - 9 * gr, ly, 10 * gr, 3.5 * gr + 0.5, -0.5, 'rgba(95,211,141,0.7)'); el(lx + 11 * gr, ly - 9, 9 * gr, 3 * gr + 0.5, 0.5, 'rgba(95,211,141,0.7)'); }
          const len = 3 + 17 * gr;
          for (let k = 0; k < 7; k++) { const an = k * 2 * PI / 7 + gr * 0.9; el(cx + Math.cos(an) * len * 0.62, top + Math.sin(an) * len * 0.62, len * 0.55, len * 0.24 + 1, an, 'rgba(122,92,255,0.55)'); }
          el(cx, top, 3 + 3 * gr, 3 + 3 * gr, 0, 'rgba(255,176,32,0.9)');
          el(146, 28, 9, 9, 0, 'rgba(255,176,32,0.45)');
          for (let k = 0; k < 8; k++) { const an = k * PI / 4 + p * PI; ln(146 + 13 * Math.cos(an), 28 + 13 * Math.sin(an), 146 + 18 * Math.cos(an), 28 + 18 * Math.sin(an)); }
        }
        g.fillStyle = C.navy; g.globalAlpha = al * 0.55; g.font = '11px monospace'; g.fillText(nums[f + 1], 144, 160);
        g.globalAlpha = 1;
      };

      // ---------- pages: each one a damped spring on its hinge angle ----------
      const a = new Float32Array(MAXP), v = new Float32Array(MAXP), curl = new Float32Array(MAXP), side = new Int8Array(MAXP);
      const xs = new Float32Array(M + 1), ys = new Float32Array(M + 1);
      const order = [], byDepth = (p, q) => Math.abs(a[q] - PHI) - Math.abs(a[p] - PHI);
      let head = 0, hv = 0, idle = 2, autoDir = 1, autoPause = 0.4, drag = false, lastX = 0, lastT = 0, pX = -1, pY = -1, flips = 0, rate = 0, hR = 0, hL = 0;

      const curve = i => {
        const ai = a[i];
        let x = 0, y = CT + TH * ((N - i) + ((i + 1) - (N - i)) * ai / PI);
        const bend = Math.max(-1.1, Math.min(1.1, -v[i] * 0.045)) + curl[i], ds = PW / M;
        xs[0] = 0; ys[0] = y;
        for (let k = 1; k <= M; k++) {
          const th = ai + bend * Math.pow(k / M, 1.4);
          x += ds * Math.cos(th); y += ds * Math.sin(th);
          xs[k] = x; ys[k] = Math.max(y, CT + (x > 0 ? hR : hL) + TH);
        }
      };
      const quad = (x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3) => {
        g.beginPath(); g.moveTo(PX(x0, z0), PY(y0, z0)); g.lineTo(PX(x1, z1), PY(y1, z1)); g.lineTo(PX(x2, z2), PY(y2, z2)); g.lineTo(PX(x3, z3), PY(y3, z3)); g.closePath();
      };
      // top face of a stack, in page units; dir 1 is the right page, -1 the left page (seen from the back)
      const stackTop = (h, dir, f, al) => {
        g.save(); g.transform(dir, 0, -KX, KY, PX(0, PD), PY(CT + h, PD));
        g.fillStyle = shades[61]; g.fillRect(3, 0, PW - 3, PD);
        g.fillStyle = pat; g.fillRect(3, 0, PW - 3, PD);
        g.fillStyle = edgeShade; g.fillRect(3, 0, PW - 3, PD);
        if (f >= 0) art(f, al);
        g.fillStyle = gutter; g.fillRect(3, 0, 22, PD);
        g.restore();
      };
      const stackSides = (h, dir) => {
        g.fillStyle = shades[34]; quad(3 * dir, CT, 0, PW * dir, CT, 0, PW * dir, CT + h, 0, 3 * dir, CT + h, 0); g.fill();
        g.strokeStyle = 'rgba(11,11,16,0.22)'; g.lineWidth = 0.6; g.beginPath();
        for (let y = CT + 1.5; y < CT + h; y += 2) { g.moveTo(PX(3 * dir, 0), PY(y, 0)); g.lineTo(PX(PW * dir, 0), PY(y, 0)); }
        if (dir > 0) for (let y = CT + 1.5; y < CT + h; y += 2) { g.moveTo(PX(PW, 0), PY(y, 0)); g.lineTo(PX(PW, PD), PY(y, PD)); }
        g.stroke();
        if (dir > 0) { g.fillStyle = 'rgba(11,11,16,0.28)'; quad(PW, CT, 0, PW, CT, PD, PW, CT + h, PD, PW, CT + h, 0); g.fill(); }
      };

      const toStage = e => { const r = stage.getBoundingClientRect(); pX = (e.clientX - r.left) * W / r.width; pY = (e.clientY - r.top) * H / r.height; };
      stage.addEventListener('pointerdown', e => { toStage(e); drag = true; lastX = pX; lastT = performance.now(); hv = 0; idle = 0; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => {
        toStage(e);
        if (!drag) return;
        const now = performance.now(), dh = -(pX - lastX) * N / 300;
        head = Math.max(0, Math.min(N, head + dh));
        hv = Math.max(-45, Math.min(45, hv * 0.5 + 0.5 * dh / Math.max(0.008, (now - lastT) / 1000)));
        lastX = pX; lastT = now; idle = 0;
      });
      const up = () => { drag = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { if (!drag) pX = -1; });

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        const n = Math.round(L.p.pages);
        if (n !== N) { N = n; head = Math.min(head, N); for (let i = 0; i < MAXP; i++) { a[i] = i < head ? PI : 0; v[i] = 0; curl[i] = 0; side[i] = a[i] > PI / 2 ? 1 : 0; } }
        // input, momentum and the idle auto riffle
        if (drag) { if (performance.now() - lastT > 90) hv *= Math.exp(-10 * d); }
        else {
          idle += d; head += hv * d; hv *= Math.exp(-2.5 * d);
          if (idle > 1.4 && Math.abs(hv) < 2) {
            if (autoPause > 0) autoPause -= d;
            else {
              head += autoDir * L.p.rate * (autoDir < 0 ? 2.5 : 1) * d;
              if (head >= N) { autoDir = -1; autoPause = 0.6; }
              if (head <= 0) { autoDir = 1; autoPause = 0.5; }
            }
          }
        }
        head = Math.max(0, Math.min(N, head));
        const hover = !drag && pX > SX + PW - 50 && pX < SX + PW + 50 && pY > 140;
        const liftAmt = drag ? 0.24 : hover ? 0.1 : 0;
        const K = L.p.stiff, Cd = 2 * Math.sqrt(K) * 0.4, hs = d / 2;
        for (let i = 0; i < N; i++) {
          const near = i >= head ? Math.max(0, 1 - (i - head) / 4) : 1, rest = liftAmt * near;
          let T;
          if (i < head) T = (i === 0 || a[i - 1] > GAP) ? PI : rest;
          else T = (i === N - 1 || a[i + 1] < PI - GAP) ? rest : PI;
          curl[i] += ((T === rest ? rest * 2.4 : 0) - curl[i]) * Math.min(1, d * 12);
          for (let s = 0; s < 2; s++) {
            v[i] += (K * (T - a[i]) - Cd * v[i]) * hs; a[i] += v[i] * hs;
            if (a[i] > PI) { a[i] = PI; if (v[i] > 0) v[i] *= -0.3; }
            if (a[i] < 0) { a[i] = 0; if (v[i] < 0) v[i] *= -0.3; }
          }
          const sd = a[i] > PI / 2 ? 1 : 0;
          if (sd !== side[i]) { flips++; side[i] = sd; }
        }
        rate += (flips / Math.max(d, 1e-3) - rate) * Math.min(1, d * 2.5); flips = 0;
        let fR = N, fL = -1;
        for (let i = 0; i < N; i++) if (a[i] < EPS) { fR = i; break; }
        for (let i = N - 1; i >= 0; i--) if (a[i] > PI - EPS) { fL = i; break; }
        hR = (N - fR) * TH; hL = (fL + 1) * TH;

        g.drawImage(bgc, 0, 0);
        if (fL >= 0) { stackSides(hL, -1); stackTop(hL, -1, fL, 0.09); }
        if (fR < N) { stackSides(hR, 1); stackTop(hR, 1, fR, 1); }
        else stackTop(0, 1, -1, 1);

        order.length = 0;
        for (let i = 0; i < N; i++) if (a[i] >= EPS && a[i] <= PI - EPS) order.push(i);
        order.sort(byDepth);
        // soft shadows of the flying pages on the stacks below
        g.fillStyle = 'rgba(11,11,16,0.13)';
        for (const i of order) {
          curve(i);
          g.beginPath();
          for (let k = 0; k <= M; k++) { const fy = CT + (xs[k] > 0 ? hR : hL), x = xs[k] + (ys[k] - fy) * 0.55; if (k) g.lineTo(PX(x, 0), PY(fy, 0)); else g.moveTo(PX(x, 0), PY(fy, 0)); }
          for (let k = M; k >= 0; k--) { const fy = CT + (xs[k] > 0 ? hR : hL), x = xs[k] + (ys[k] - fy) * 0.55; g.lineTo(PX(x, PD), PY(fy, PD)); }
          g.fill();
        }
        for (const i of order) {
          curve(i);
          g.lineWidth = 0.8;
          for (let k = 0; k < M; k++) {
            const dx = xs[k + 1] - xs[k], dy = ys[k + 1] - ys[k], l = Math.hypot(dx, dy) || 1;
            let nx = -dy / l, ny = dx / l;
            if (nx * KX + ny * KY < 0) { nx = -nx; ny = -ny; }
            const lit = Math.max(0, nx * -0.45 + ny * 0.89), si = Math.max(0, Math.min(63, Math.round((0.5 + 0.5 * lit) * 63)));
            g.fillStyle = g.strokeStyle = shades[si];
            quad(xs[k], ys[k], 0, xs[k + 1], ys[k + 1], 0, xs[k + 1], ys[k + 1], PD, xs[k], ys[k], PD); g.fill(); g.stroke();
          }
          g.strokeStyle = 'rgba(11,11,16,0.3)'; g.lineWidth = 1; g.beginPath();
          for (let k = 0; k <= M; k++) { if (k) g.lineTo(PX(xs[k], 0), PY(ys[k], 0)); else g.moveTo(PX(xs[k], 0), PY(ys[k], 0)); }
          g.lineTo(PX(xs[M], PD), PY(ys[M], PD));
          g.stroke();
          // the drawing rides along while the page still faces up
          const cx = xs[M] - xs[0], cy = ys[M] - ys[0];
          if (a[i] < 1.4 && -cy * KX + cx * KY > 0) {
            // clip to the curled page outline so the flat drawing never floats off the paper
            g.save(); g.beginPath();
            for (let k = 0; k <= M; k++) g.lineTo(PX(xs[k], 0), PY(ys[k], 0));
            for (let k = M; k >= 0; k--) g.lineTo(PX(xs[k], PD), PY(ys[k], PD));
            g.clip(); g.transform(cx / PW, -cy / PW, -KX, KY, PX(xs[0], PD), PY(ys[0], PD));
            art(i, Math.min(1, 1.4 - a[i]));
            g.restore();
          }
        }
        g.fillStyle = warm; g.fillRect(0, 0, W, H);

        // thumb
        if (pX >= 0) {
          g.save();
          if (drag) { g.fillStyle = 'rgba(244,239,230,0.16)'; g.strokeStyle = 'rgba(255,176,32,0.8)'; g.lineWidth = 2; g.beginPath(); g.ellipse(pX, pY, 15, 21, -0.3, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(pX - 2, pY - 9, 7, 6, -0.3, 0, 7); g.stroke(); }
          else { g.strokeStyle = 'rgba(244,239,230,0.45)'; g.lineWidth = 1.5; g.beginPath(); g.arc(pX, pY, 10, 0, 7); g.stroke(); }
          g.restore();
        }
        // readouts and hint
        g.fillStyle = C.cream; g.font = '600 16px system-ui, sans-serif';
        g.globalAlpha = 0.85; g.fillText('frame ' + (Math.min(fR, N - 1) + 1) + ' / ' + N, 18, 30);
        g.globalAlpha = 0.6; g.fillText(Math.round(rate) + ' pages/s', 18, 52);
        g.globalAlpha = 0.5; g.font = '15px system-ui, sans-serif'; g.fillText('drag across the book to riffle', 18, H - 14);
        g.globalAlpha = 1;
      };
    },
  });
})();
