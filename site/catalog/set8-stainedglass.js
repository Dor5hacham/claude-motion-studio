/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// A stained glass window in a stone interior, with its colored light projected onto the floor and walls (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;

  EX.add({
    cat: 'play', id: 'w4glass-chapel', title: 'Sunlight through a stained glass window', aka: 'cathedral light, colored light pools, projected window, light shafts, chapel interior',
    tool: 'Canvas 2D + plane projection', runs: 'CPU',
    notice: 'A lancet window with a rose and a diamond lattice glows in a dim stone room, and its colored light lands on the floor and the side walls. Each pane is cast along the true sun direction onto the floor and wall planes, so a high sun gives a small pool near the wall and a low sun stretches it long and pushes it up a side wall. Drag anywhere to move the sun across the sky outside; dust drifts through the colored shafts.',
    use: 'architectural mood scenes, time-of-day studies, light and color explainers, calm backgrounds',
    params: [
      { key: 'time', label: 'Time of day', min: 6, max: 18, step: 0.1, value: 9.5, unit: ' h' },
      { key: 'haze', label: 'Haze', min: 0, max: 1, step: 0.01, value: 0.55 },
    ],
    controls: [{ label: 'Pass a cloud', group: false, fn: L => { L.cloud = 1; } }],
    prompt: 'A dim stone chapel interior with one tall pointed stained glass window (rose head, diamond lattice in coral, amber, cyan and violet), the sun outside at {time}, its colored light pools projected across the stone floor and side wall, haze {haze} making visible light shafts with drifting dust, quiet and painterly, dark background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      // Camera: eye at height EY, back wall at depth D, focal length F, horizon HZ (all in room units, y up).
      const F = 300, D = 10, EY = 2.8, HZ = 210, RW = 5, RH = 9;
      const sx = (x, z) => W / 2 + F * x / z, sy = (y, z) => HZ - F * (y - EY) / z;
      // Window on the back wall: half width WX, sill Y0, springing line YS, equilateral pointed arch.
      const WX = 1.5, Y0 = 1.6, YS = 4.4, AR = 2 * WX, RCX = 0, RCY = 5.45, RR = 1.05;
      const inWin = (x, y) => y >= Y0 && x >= -WX && x <= WX && (y <= YS || ((x - WX) ** 2 + (y - YS) ** 2 <= AR * AR && (x + WX) ** 2 + (y - YS) ** 2 <= AR * AR));
      const outline = [-WX, Y0, -WX, YS];
      for (let k = 1; k <= 10; k++) { const a = Math.PI - k / 10 * Math.PI / 3; outline.push(WX + AR * Math.cos(a), YS + AR * Math.sin(a)); }
      for (let k = 1; k <= 10; k++) { const a = Math.PI / 3 - k / 10 * Math.PI / 3; outline.push(-WX + AR * Math.cos(a), YS + AR * Math.sin(a)); }
      outline.push(WX, Y0);

      const PAL = ['#000000', C.coral, C.amber, C.cyan, C.violet, C.green, C.navy, C.cream];
      // Diamond lattice: cell centers (i * HW, Y0 + j * HH) with i + j even.
      const HW = 0.375, HH = 0.55;
      const latColor = (i, j) => {
        const a = Math.abs(i);
        if (a >= 3) return (j % 4 < 2) ? 3 : 4;
        if (a === 0) return (j / 2) % 2 ? 2 : 1;
        if (a === 1) return j % 6 === 1 ? 7 : 4;
        return j % 3 === 0 ? 5 : 6;
      };
      const roseColor = (r, ang) => {
        if (r < 0.28) return 2;
        const n = Math.floor(((ang / (Math.PI * 2)) * 8 + 8) % 8);
        if (r < 0.62) return n % 2 ? 4 : 1;
        const m = Math.floor(((ang / (Math.PI * 2)) * 8 + 8.5) % 8);
        return m % 2 ? 5 : 3;
      };
      /** Palette index of the glass at window point (x, y); 0 for lead or outside. */
      const colorAt = (x, y) => {
        if (!inWin(x, y)) return 0;
        const dx = x - RCX, dy = y - RCY, r = Math.hypot(dx, dy);
        if (r < RR + 0.12) {
          if (r > RR - 0.03 || Math.abs(r - 0.28) < 0.03 || Math.abs(r - 0.62) < 0.03) return 0;
          const ang = Math.atan2(dy, dx), sec = ((ang / (Math.PI * 2)) * 8 + 8) % 1, sec2 = ((ang / (Math.PI * 2)) * 8 + 8.5) % 1;
          if (r > 0.28 && r < 0.62 && (sec < 0.05 || sec > 0.95)) return 0;
          if (r > 0.62 && (sec2 < 0.04 || sec2 > 0.96)) return 0;
          return roseColor(r, ang);
        }
        const u = x / HW, v = (y - Y0) / HH, P = Math.round((u + v) / 2), Q = Math.round((v - u) / 2);
        const i = P - Q, j = P + Q, du = Math.abs(u - i), dv = Math.abs(v - j);
        if (du + dv > 0.86) return 0;
        return latColor(i, j);
      };

      // Pane polygons in window units: lattice first, then a lead disc and the rose on top.
      /** @type {{p: number[], c: number, beam: boolean}[]} */
      const panes = [];
      for (let j = -1; j <= 11; j++) for (let i = -4; i <= 4; i++) {
        if ((i + j) & 1) continue;
        const cx = i * HW, cy = Y0 + j * HH;
        const dr = Math.hypot(cx - RCX, cy - RCY);
        if (dr + 0.4 < RR) continue;
        const anyIn = inWin(cx, cy) || inWin(cx - HW * 0.9, cy) || inWin(cx + HW * 0.9, cy) || inWin(cx, cy + HH * 0.9) || inWin(cx, cy - HH * 0.9);
        if (!anyIn) continue;
        panes.push({ p: [cx - HW, cy, cx, cy - HH, cx + HW, cy, cx, cy + HH], c: latColor(i, j), beam: inWin(cx, cy) && dr > RR + 0.3 });
      }
      const ring = (r0, r1, a0, a1, n) => {
        const p = [];
        for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; p.push(RCX + r1 * Math.cos(a), RCY + r1 * Math.sin(a)); }
        for (let k = n; k >= 0; k--) { const a = a0 + (a1 - a0) * k / n; p.push(RCX + r0 * Math.cos(a), RCY + r0 * Math.sin(a)); }
        return p;
      };
      const disc = [];
      for (let k = 0; k < 20; k++) disc.push(RCX + (RR + 0.1) * Math.cos(k / 20 * 6.2832), RCY + (RR + 0.1) * Math.sin(k / 20 * 6.2832));
      panes.push({ p: disc, c: 0, beam: false });
      const TAU = Math.PI * 2;
      for (let n = 0; n < 8; n++) panes.push({ p: ring(0.28, 0.62, n / 8 * TAU, (n + 1) / 8 * TAU, 4), c: n % 2 ? 4 : 1, beam: true });
      for (let n = 0; n < 8; n++) panes.push({ p: ring(0.62, RR, (n - 0.5) / 8 * TAU, (n + 0.5) / 8 * TAU, 4), c: n % 2 ? 5 : 3, beam: true });
      const core = [];
      for (let k = 0; k < 12; k++) core.push(RCX + 0.28 * Math.cos(k / 12 * TAU), RCY + 0.28 * Math.sin(k / 12 * TAU));
      panes.push({ p: core, c: 2, beam: true });

      const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
      const ctx = c => /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
      const rnd = EX.rng(41);

      // ---------- the room, painted once ----------
      const room = mk(W, H), r = ctx(room);
      r.fillStyle = C.bg; r.fillRect(0, 0, W, H);
      const poly = (c, pts) => { c.beginPath(); for (let k = 0; k < pts.length; k += 2) (k ? c.lineTo(pts[k], pts[k + 1]) : c.moveTo(pts[k], pts[k + 1])); c.closePath(); };
      const ZN = 0.7;
      // ceiling vault
      let gr = r.createLinearGradient(0, 0, 0, sy(RH, D));
      gr.addColorStop(0, C.bg); gr.addColorStop(1, C.navy);
      r.fillStyle = gr; r.fillRect(0, 0, W, sy(RH, D) + 1);
      // back wall blocks
      const bw = [sx(-RW, D), sy(RH, D), sx(RW, D), sy(0, D)];
      r.fillStyle = '#1a1824'; r.fillRect(bw[0], bw[1], bw[2] - bw[0], bw[3] - bw[1]);
      for (let row = 0; row < RH / 0.5; row++) {
        let x = -RW - rnd() * 0.8;
        while (x < RW) {
          const w = 0.9 + rnd() * 0.9, x0 = Math.max(x, -RW), x1 = Math.min(x + w, RW);
          r.fillStyle = `rgba(244,239,230,${0.03 + rnd() * 0.06})`;
          r.fillRect(sx(x0, D) + 0.6, sy((row + 1) * 0.5, D) + 0.6, sx(x1, D) - sx(x0, D) - 1.2, F * 0.5 / D - 1.2);
          x += w;
        }
      }
      // side walls in perspective
      for (const side of [-1, 1]) {
        r.fillStyle = '#15131d';
        poly(r, [sx(side * RW, D), sy(0, D), sx(side * RW, D), sy(RH, D), sx(side * RW, ZN), sy(RH, ZN), sx(side * RW, ZN), sy(0, ZN)]); r.fill();
        for (let row = 0; row < RH / 0.5; row++) {
          let z = D + rnd() * 0.8;
          while (z > ZN + 0.2) {
            const z1 = Math.max(z - 0.9 - rnd() * 0.9, ZN), y0 = row * 0.5, y1 = y0 + 0.5, X = side * RW;
            r.fillStyle = `rgba(244,239,230,${0.025 + rnd() * 0.05})`;
            poly(r, [sx(X, z), sy(y0 + 0.03, z), sx(X, z), sy(y1 - 0.03, z), sx(X, z1 + 0.04), sy(y1 - 0.03, z1 + 0.04), sx(X, z1 + 0.04), sy(y0 + 0.03, z1 + 0.04)]); r.fill();
            z = z1;
          }
        }
      }
      // floor flagstones
      r.fillStyle = '#16141c';
      poly(r, [sx(-RW, D), sy(0, D), sx(RW, D), sy(0, D), sx(RW, ZN), sy(0, ZN), sx(-RW, ZN), sy(0, ZN)]); r.fill();
      for (let zi = 0; zi < 8; zi++) for (let xi = 0; xi < 8; xi++) {
        const z0 = D - zi * 1.25, z1 = z0 - 1.25, x0 = -RW + xi * 1.25 + (zi % 2) * 0.62, x1 = Math.min(x0 + 1.25, RW);
        if (z1 < ZN) continue;
        r.fillStyle = `rgba(244,239,230,${0.03 + rnd() * 0.05})`;
        poly(r, [sx(x0 + 0.04, z0 - 0.04), sy(0, z0 - 0.04), sx(x1 - 0.04, z0 - 0.04), sy(0, z0 - 0.04), sx(x1 - 0.04, z1 + 0.04), sy(0, z1 + 0.04), sx(x0 + 0.04, z1 + 0.04), sy(0, z1 + 0.04)]); r.fill();
        if (xi === 0 && zi % 2) { r.fillStyle = 'rgba(244,239,230,0.04)'; poly(r, [sx(-RW, z0), sy(0, z0), sx(x0, z0), sy(0, z0), sx(x0, z1), sy(0, z1), sx(-RW, z1), sy(0, z1)]); r.fill(); }
      }
      // contact shadows along the floor edges
      gr = r.createLinearGradient(0, sy(0, D), 0, sy(0, D) + 26);
      gr.addColorStop(0, 'rgba(11,11,16,0.7)'); gr.addColorStop(1, 'rgba(11,11,16,0)');
      r.fillStyle = gr; r.fillRect(0, sy(0, D), W, 26);
      // window reveal (deep stone splay) and sill
      const wpts = [];
      for (let k = 0; k < outline.length; k += 2) wpts.push(sx(outline[k], D), sy(outline[k + 1], D));
      r.lineJoin = 'round';
      r.strokeStyle = '#0d0c12'; r.lineWidth = 30; poly(r, wpts); r.stroke();
      r.strokeStyle = '#26232f'; r.lineWidth = 20; poly(r, wpts); r.stroke();
      r.strokeStyle = '#3a3542'; r.lineWidth = 8; poly(r, wpts); r.stroke();
      r.fillStyle = '#3a3542'; r.fillRect(sx(-WX, D) - 18, sy(Y0, D) + 2, (WX * 2 * F / D) + 36, 7);
      r.fillStyle = 'rgba(11,11,16,0.6)'; r.fillRect(sx(-WX, D) - 18, sy(Y0, D) + 9, (WX * 2 * F / D) + 36, 5);
      // grain
      const id = r.getImageData(0, 0, W, H), px = id.data;
      for (let k = 0; k < px.length; k += 4) { const n = (rnd() - 0.5) * 14; px[k] += n; px[k + 1] += n; px[k + 2] += n; }
      r.putImageData(id, 0, 0);

      // ---------- the window glass, painted once ----------
      const art = mk(W, H), a = ctx(art);
      a.save(); poly(a, wpts); a.clip();
      for (const pn of panes) {
        const pts = [];
        for (let k = 0; k < pn.p.length; k += 2) pts.push(sx(pn.p[k], D), sy(pn.p[k + 1], D));
        a.fillStyle = PAL[pn.c]; poly(a, pts); a.fill();
        if (pn.c) { a.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,0'},${rnd() * 0.18})`; a.fill(); }
        a.strokeStyle = C.bg; a.lineWidth = 2.2; a.stroke();
      }
      for (let k = 0; k < 160; k++) { a.fillStyle = `rgba(255,255,255,${rnd() * 0.12})`; a.fillRect(sx(-WX, D) + rnd() * WX * 2 * F / D, sy(7.1, D) + rnd() * 170, 1 + rnd() * 3, 1); }
      a.restore();
      a.strokeStyle = C.bg; a.lineWidth = 3; poly(a, wpts); a.stroke();

      // ---------- per-frame buffers ----------
      const lightCv = mk(W, H), lc = ctx(lightCv);
      const bloom = mk(128, 72), bc = ctx(bloom);
      const beams = mk(160, 90), sc = ctx(beams);
      const surf = {
        floor: [sx(-RW, D), sy(0, D), sx(RW, D), sy(0, D), sx(RW, ZN), sy(0, ZN), sx(-RW, ZN), sy(0, ZN)],
        right: [sx(RW, D), sy(0, D), sx(RW, D), sy(RH, D), sx(RW, ZN), sy(RH, ZN), sx(RW, ZN), sy(0, ZN)],
        left: [sx(-RW, D), sy(0, D), sx(-RW, D), sy(RH, D), sx(-RW, ZN), sy(RH, ZN), sx(-RW, ZN), sy(0, ZN)],
      };
      let lx = 0, ly = -1, lz = -0.5;
      const out = [0, 0];
      /** Casts window point (x, y) along the light onto plane kind 0 floor, 1 right wall, -1 left wall; writes screen xy to out. */
      const cast = (x, y, kind) => {
        const s = kind === 0 ? -y / ly : (kind * RW - x) / lx;
        const X = x + s * lx, Y = y + s * ly, Z = Math.max(0.6, D + s * lz);
        out[0] = sx(X, Z); out[1] = sy(Y, Z);
      };
      /** Casts onto whichever surface the ray meets first. */
      const castNear = (x, y) => {
        let s = -y / ly;
        if (lx > 1e-4) s = Math.min(s, (RW - x) / lx); else if (lx < -1e-4) s = Math.min(s, (-RW - x) / lx);
        const X = x + s * lx, Y = y + s * ly, Z = Math.max(0.6, D + s * lz);
        out[0] = sx(X, Z); out[1] = sy(Y, Z);
      };
      const pathCast = (c, pts, kind) => {
        c.beginPath();
        for (let k = 0; k < pts.length; k += 2) { cast(pts[k], pts[k + 1], kind); k ? c.lineTo(out[0], out[1]) : c.moveTo(out[0], out[1]); }
        c.closePath();
      };

      // dust motes in room units
      const N = 1400, mx = new Float32Array(N), my = new Float32Array(N), mz = new Float32Array(N), ph = new Float32Array(N), mc = new Uint8Array(N);
      for (let k = 0; k < N; k++) { mx[k] = (rnd() * 2 - 1) * RW; my[k] = rnd() * 8.5; mz[k] = 3 + rnd() * 6.9; ph[k] = rnd() * TAU; }

      // sun: azimuth A (0 straight behind the window, + to the right) and elevation E, both in degrees
      const base = h => { const u = (h - 6) / 12; return [(u - 0.5) * 130, 26 + 50 * Math.sin(Math.PI * u)]; };
      const toScreen = (A, E) => [W / 2 + A / 65 * 290, 336 - (E - 14) / 62 * 300];
      const fromScreen = (x, y) => [Math.max(-65, Math.min(65, (x - W / 2) / 290 * 65)), Math.max(14, Math.min(76, 14 + (336 - y) / 300 * 62))];
      let sunA = 0, sunE = 60, uA = 0, uE = 60, wu = 0, idle = 99, dragging = false, cloud = 0;
      const here = e => { const b = stage.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; };
      stage.addEventListener('pointerdown', e => { dragging = true; stage.setPointerCapture(e.pointerId); [uA, uE] = fromScreen(...here(e)); idle = 0; });
      stage.addEventListener('pointermove', e => { if (!dragging) return; [uA, uE] = fromScreen(...here(e)); idle = 0; });
      const up = () => { dragging = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      stage.style.touchAction = 'none';
      const counts = new Int32Array(PAL.length), order = new Int16Array(N), starts = new Int32Array(PAL.length);
      let first = true;

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if (L.cloud) { cloud = 1; L.cloud = 0; }
        cloud = Math.max(0, cloud - d * 0.35);
        // sun position: slider path with a slow sway, pulled to the pointer while dragging
        const [bA, bE] = base(L.p.time + 0.5 * Math.sin(t * 0.21));
        idle += d;
        if (dragging) wu = 1; else if (idle > 2.5) wu = Math.max(0, wu - d * 0.4);
        const wt = EX.ease.inOut(wu);
        const tA = bA + (uA - bA) * wt, tE = bE + (uE - bE) * wt;
        const kf = first ? 1 : 1 - Math.exp(-d * 10); first = false;
        sunA += (tA - sunA) * kf; sunE += (tE - sunE) * kf;
        const ar = sunA * Math.PI / 180, er = sunE * Math.PI / 180;
        lx = -Math.sin(ar) * Math.cos(er); ly = -Math.sin(er); lz = -Math.cos(ar) * Math.cos(er);
        // light strength: low sun is weaker and warmer; clouds dim it
        const cn = EX.noise(t * 0.13, 4.2), cover = Math.max(cloud * Math.sin(Math.PI * Math.min(1, (1 - cloud) * 1.6 + 0.02)), EX.clamp01((cn - 0.62) * 4) * 0.6);
        const I = (0.45 + 0.55 * EX.clamp01((sunE - 10) / 40)) * (1 - 0.85 * cover);
        const warm = 1 - EX.clamp01((sunE - 18) / 40);
        const sr = 255, sg = Math.round(240 - 70 * warm), sb = Math.round(228 - 140 * warm);
        const haze = L.p.haze;

        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.drawImage(room, 0, 0);
        g.fillStyle = C.bg; g.globalAlpha = 0.45 - 0.25 * I; g.fillRect(0, 0, W, H); g.globalAlpha = 1;

        // colored pools: panes cast onto floor and side walls, each clipped to its own surface
        lc.globalCompositeOperation = 'source-over';
        lc.fillStyle = '#000'; lc.fillRect(0, 0, W, H);
        lc.lineJoin = 'round';
        for (const kind of [0, 1, -1]) {
          if (kind !== 0 && kind * lx <= 1e-4) continue;
          lc.save(); poly(lc, kind === 0 ? surf.floor : kind > 0 ? surf.right : surf.left); lc.clip();
          pathCast(lc, outline, kind); lc.clip();
          for (const pn of panes) {
            pathCast(lc, pn.p, kind);
            lc.fillStyle = PAL[pn.c]; lc.fill();
            lc.strokeStyle = '#000'; lc.lineWidth = 1.8; lc.stroke();
          }
          lc.restore();
        }
        lc.globalCompositeOperation = 'multiply';
        lc.fillStyle = `rgb(${sr},${sg},${sb})`; lc.fillRect(0, 0, W, H);
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = 0.85 * I; g.drawImage(lightCv, 0, 0);
        bc.clearRect(0, 0, 128, 72); bc.drawImage(lightCv, 0, 0, 128, 72);
        g.globalAlpha = 0.5 * I; g.drawImage(bloom, 0, 0, W, H);

        // window glass: dim base, then lit by the sun, brightest when the sun sits right behind it
        const [ssx, ssy] = toScreen(sunA, sunE);
        const wcx = W / 2, wcy = sy(4.6, D), prox = Math.exp(-Math.hypot(ssx - wcx, ssy - wcy) / 170);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.35; g.drawImage(art, 0, 0);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, I * (0.5 + 0.6 * prox)); g.drawImage(art, 0, 0);
        g.save(); poly(g, wpts); g.clip();
        const sg2 = g.createRadialGradient(ssx, ssy, 0, ssx, ssy, 120);
        sg2.addColorStop(0, `rgba(${sr},${sg},${sb},0.75)`); sg2.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = I * (0.25 + 0.75 * prox); g.fillStyle = sg2; g.fillRect(0, 0, W, H);
        g.restore();

        // light shafts in the haze, drawn small so upscaling softens them
        sc.setTransform(1, 0, 0, 1, 0, 0); sc.globalCompositeOperation = 'source-over'; sc.clearRect(0, 0, 160, 90);
        sc.setTransform(0.25, 0, 0, 0.25, 0, 0); sc.globalCompositeOperation = 'lighter'; sc.globalAlpha = 0.07;
        for (const pn of panes) {
          if (!pn.beam) continue;
          sc.fillStyle = PAL[pn.c];
          const p = pn.p, n = p.length;
          for (let k = 0; k < n; k += 2) {
            const k2 = (k + 2) % n;
            sc.beginPath(); sc.moveTo(sx(p[k], D), sy(p[k + 1], D)); sc.lineTo(sx(p[k2], D), sy(p[k2 + 1], D));
            castNear(p[k2], p[k2 + 1]); sc.lineTo(out[0], out[1]);
            castNear(p[k], p[k + 1]); sc.lineTo(out[0], out[1]); sc.fill();
          }
        }
        sc.setTransform(1, 0, 0, 1, 0, 0); sc.globalAlpha = 1;
        g.globalAlpha = Math.min(1, haze * I * 1.5); g.drawImage(beams, 0, 0, W, H);

        // dust: each mote traces back toward the sun; it glows in the color of the pane it sees
        counts.fill(0);
        for (let k = 0; k < N; k++) {
          mx[k] += (0.09 * Math.sin(my[k] * 1.3 + t * 0.3 + ph[k])) * d;
          my[k] += (0.06 * Math.sin(mx[k] * 1.1 + t * 0.23 + ph[k]) - 0.015) * d;
          mz[k] += (0.07 * Math.cos(my[k] * 0.9 - t * 0.27 + ph[k])) * d;
          if (my[k] < 0) my[k] += 8.5; if (mx[k] < -RW) mx[k] += 2 * RW; if (mx[k] > RW) mx[k] -= 2 * RW;
          if (mz[k] < 3) mz[k] += 6.9; if (mz[k] > 9.9) mz[k] -= 6.9;
          const s = (mz[k] - D) / lz, c = colorAt(mx[k] - s * lx, my[k] - s * ly);
          mc[k] = c; counts[c]++;
        }
        let acc = 0;
        for (let c = 0; c < PAL.length; c++) { starts[c] = acc; acc += counts[c]; counts[c] = starts[c]; }
        for (let k = 0; k < N; k++) order[counts[mc[k]]++] = k;
        for (let c = 1; c < PAL.length; c++) {
          if (c === 6) continue;
          const end = counts[c];
          if (end === starts[c]) continue;
          g.fillStyle = c === 7 ? `rgb(${sr},${sg},${sb})` : PAL[c];
          for (let q = starts[c]; q < end; q++) {
            const k = order[q], z = mz[k], sz = Math.min(3.2, Math.max(1.3, 11 / z));
            g.globalAlpha = Math.min(1, (0.25 + 0.9 * haze) * I * (0.55 + 0.45 * Math.sin(t * 2.3 + ph[k] * 5)));
            g.fillRect(sx(mx[k], z) - sz / 2, sy(my[k], z) - sz / 2, sz, sz);
          }
        }

        // the sun outside: a soft glow and a ring you can grab, plus its path for the time slider
        g.globalCompositeOperation = 'lighter';
        const sgl = g.createRadialGradient(ssx, ssy, 0, ssx, ssy, 60);
        sgl.addColorStop(0, `rgba(${sr},${sg},${sb},0.35)`); sgl.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = 0.5 + 0.5 * I; g.fillStyle = sgl; g.fillRect(ssx - 60, ssy - 60, 120, 120);
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 0.3; g.fillStyle = C.cream;
        for (let h = 6; h <= 18.01; h += 0.25) { const [pa, pe] = base(h), [qx, qy] = toScreen(pa, pe); g.fillRect(qx - 1, qy - 1, 2, 2); }
        g.globalAlpha = dragging ? 0.95 : 0.7; g.strokeStyle = C.cream; g.lineWidth = 1.5;
        g.beginPath(); g.arc(ssx, ssy, 9, 0, TAU); g.stroke();
        for (let k = 0; k < 8; k++) { const q = k / 8 * TAU + t * 0.3; g.beginPath(); g.moveTo(ssx + Math.cos(q) * 13, ssy + Math.sin(q) * 13); g.lineTo(ssx + Math.cos(q) * 18, ssy + Math.sin(q) * 18); g.stroke(); }

        g.globalAlpha = 0.55; g.fillStyle = C.cream; g.font = '15px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('drag the sun across the sky', 14, 24);
        g.globalAlpha = 1;
      };
    },
  });
})();
