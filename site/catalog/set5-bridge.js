/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground structure toy: a steel truss bridge with stress-colored members that a truck drives across, which you can cut apart (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4bridge-truss', title: 'Truss bridge stress test', aka: 'Warren truss, stress colored members, bridge builder, structural failure toy, load test, verlet truss', tool: 'Canvas 2D + Verlet integration', runs: 'CPU',
    notice: 'A steel truss spans a canyon while a truck drives across it again and again. Every joint is a Verlet point and every member a stiff spring, and each member glows coral when it is pulled and cyan when it is squeezed. Tap a member to cut it and watch the load find a new path, or cut enough that the deck snaps and the truck drops; the bridge rebuilds itself a few seconds later.',
    use: 'engineering explainers, physics toys, game feel prototypes, playful hero sections',
    params: [
      { key: 'panels', label: 'Panels', min: 4, max: 10, step: 1, value: 7 },
      { key: 'load', label: 'Truck weight', min: 1, max: 12, step: 0.5, value: 5 },
      { key: 'strength', label: 'Steel strength', min: 0.2, max: 3, step: 0.05, value: 1.6 },
      { key: 'speed', label: 'Truck speed', min: 20, max: 160, step: 5, value: 70 },
    ],
    prompt: 'A steel Warren truss bridge with {panels} panels over a dark canyon, a truck of weight {load} driving across at speed {speed}, steel strength {strength}, members glowing coral in tension and cyan in compression, one member cut and the deck sagging, flat vector style in cream, amber, coral and cyan on a near-black background.',
    controls: [{ label: 'Rebuild bridge', fn: L => { if (L.rebuild) L.rebuild(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MN = 32, MM = 64, MS = 160;
      const px = new Float32Array(MN), py = new Float32Array(MN), ox = new Float32Array(MN), oy = new Float32Array(MN), inv = new Float32Array(MN), fy = new Float32Array(MN);
      const ma = new Int16Array(MM), mb = new Int16Array(MM), ml = new Float32Array(MM), mOn = new Uint8Array(MM), mDeck = new Int16Array(MM), mS = new Float32Array(MM);
      const sx = new Float32Array(MS), sy = new Float32Array(MS), svx = new Float32Array(MS), svy = new Float32Array(MS), sl = new Float32Array(MS);
      const X0 = 90, X1 = 550, DY = 236, TH = 62, GR = 260;
      let ref = 1e-6, nn = 0, nm = 0, N = 0, bN = 0, time = 0, built = 0, lastBreak = -1, hover = -1, si = 0;
      // truck state: on deck (fall = 0) or falling free
      let tx = -60, ty = DY, tvx = 0, tvy = 0, tang = 0, fall = 0, wait = 0;
      const addM = (a, b, deck) => { ma[nm] = a; mb[nm] = b; ml[nm] = Math.hypot(px[b] - px[a], py[b] - py[a]); mOn[nm] = 1; mDeck[nm] = deck; mS[nm] = 0; nm++; };
      const build = () => {
        N = L.p.panels | 0; bN = N; nn = 0; nm = 0; built = time; lastBreak = -1; ref = 1e-6;
        const seg = (X1 - X0) / N;
        for (let i = 0; i <= N; i++) { px[nn] = X0 + seg * i; py[nn] = DY; inv[nn] = i === 0 || i === N ? 0 : 1; nn++; }
        for (let i = 0; i < N; i++) { px[nn] = X0 + seg * (i + 0.5); py[nn] = DY - TH; inv[nn] = 1; nn++; }
        for (let i = 0; i < nn; i++) { ox[i] = px[i]; oy[i] = py[i]; }
        for (let i = 0; i < N; i++) addM(i, i + 1, i);
        for (let i = 0; i < N - 1; i++) addM(N + 1 + i, N + 2 + i, -1);
        for (let i = 0; i < N; i++) { addM(i, N + 1 + i, -1); addM(N + 1 + i, i + 1, -1); }
      };
      L.rebuild = () => { build(); fall = 0; tx = -60; wait = 0; };
      build();
      const spark = (x, y, n) => {
        for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, v = 40 + Math.random() * 160; sx[si] = x; sy[si] = y; svx[si] = Math.cos(a) * v; svy[si] = Math.sin(a) * v - 60; sl[si] = 0.5 + Math.random() * 0.5; si = (si + 1) % MS; }
      };
      const kill = (m) => { if (!mOn[m]) return; mOn[m] = 0; lastBreak = time; spark((px[ma[m]] + px[mb[m]]) / 2, (py[ma[m]] + py[mb[m]]) / 2, 14); };
      const nearest = (x, y) => {
        let best = 16 * 16, bi = -1;
        for (let m = 0; m < nm; m++) {
          if (!mOn[m]) continue;
          const a = ma[m], b = mb[m], ex = px[b] - px[a], ey = py[b] - py[a], l2 = ex * ex + ey * ey || 1;
          const s = Math.max(0, Math.min(1, ((x - px[a]) * ex + (y - py[a]) * ey) / l2));
          const d2 = (x - px[a] - ex * s) ** 2 + (y - py[a] - ey * s) ** 2;
          if (d2 < best) { best = d2; bi = m; }
        }
        return bi;
      };
      let down = false;
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); down = true; stage.setPointerCapture(e.pointerId); const m = nearest(x, y); if (m >= 0) kill(m); });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); hover = nearest(x, y); if (down && hover >= 0) kill(hover); });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { hover = -1; });
      // which deck member the truck sits on, or -1 when off the bridge
      const deckAt = (x) => { if (x < X0 || x > X1) return -2; const i = Math.min(N - 1, Math.floor((x - X0) / ((X1 - X0) / N))); return i; };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if ((L.p.panels | 0) !== bN) L.rebuild();
        if (lastBreak >= 0 && time - lastBreak > 7 && !down && (fall || tx < X0 - 20 || tx > X1)) L.rebuild();
        // truck motion
        if (!fall) {
          tx += L.p.speed * d;
          if (tx > W + 60) { tx = -60; }
        }
        fy.fill(0);
        let onDeck = -2, u = 0;
        if (!fall) {
          onDeck = deckAt(tx);
          if (onDeck >= 0) {
            const seg = (X1 - X0) / N; u = (tx - X0) / seg - onDeck;
            if (!mOn[onDeck]) { fall = 1; tvx = L.p.speed; tvy = 0; }
            else { fy[onDeck] += L.p.load * GR * (1 - u); fy[onDeck + 1] += L.p.load * GR * u; }
          }
        }
        const SUB = 4, h = d / SUB, ITER = 14;
        for (let s = 0; s < SUB; s++) {
          for (let i = 0; i < nn; i++) {
            if (inv[i] === 0) continue;
            const vx = (px[i] - ox[i]) * 0.995, vy = (py[i] - oy[i]) * 0.995;
            ox[i] = px[i]; oy[i] = py[i];
            px[i] += vx; py[i] += vy + (GR + fy[i]) * h * h;
          }
          for (let it = 0; it < ITER; it++) {
            for (let m = 0; m < nm; m++) {
              if (!mOn[m]) continue;
              const a = ma[m], b = mb[m], dx = px[b] - px[a], dy = py[b] - py[a], dd = Math.hypot(dx, dy) || 1e-6;
              const w = inv[a] + inv[b]; if (!w) continue;
              const k = (dd - ml[m]) / dd / w * 0.9;
              px[a] += dx * k * inv[a]; py[a] += dy * k * inv[a]; px[b] -= dx * k * inv[b]; py[b] -= dy * k * inv[b];
            }
          }
          for (let i = 0; i < nn; i++) if (py[i] > H + 200) { py[i] = H + 200; oy[i] = py[i]; }
        }
        // stress and failure
        // ref is the peak strain of the intact bridge; after a cut, members that go well past it snap
        let peak = 0, alive = 0;
        for (let m = 0; m < nm; m++) if (mOn[m]) { alive++; const a = ma[m], b = mb[m]; peak = Math.max(peak, Math.abs(Math.hypot(px[b] - px[a], py[b] - py[a]) - ml[m]) / ml[m]); }
        if (alive === nm && time - built > 0.6) ref = Math.max(peak, ref * (1 - d * 0.4), 1e-6);
        for (let m = 0; m < nm; m++) {
          if (!mOn[m]) { mS[m] = 0; continue; }
          const a = ma[m], b = mb[m], strain = (Math.hypot(px[b] - px[a], py[b] - py[a]) - ml[m]) / ml[m];
          mS[m] += (strain / ref - mS[m]) * Math.min(1, d * 12);
          if (alive < nm && time - built > 0.6 && Math.abs(strain) > ref * (1 + L.p.strength)) kill(m);
        }
        // truck pose
        if (!fall) {
          if (onDeck >= 0) {
            const a = onDeck, b = onDeck + 1;
            ty = py[a] + (py[b] - py[a]) * u; tang = Math.atan2(py[b] - py[a], px[b] - px[a]);
          } else { ty = DY; tang = 0; }
        } else {
          tvy += 600 * d; tx += tvx * d; ty += tvy * d; tang += d * 1.4;
          if (ty > H + 80) { wait += d; if (wait > 1.2 && lastBreak < 0) { fall = 0; wait = 0; tx = -60; } }
        }
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy;
        g.beginPath(); g.moveTo(0, DY); g.lineTo(X0, DY); g.lineTo(X0 + 10, DY + 30); g.lineTo(X0 - 4, H); g.lineTo(0, H); g.fill();
        g.beginPath(); g.moveTo(W, DY); g.lineTo(X1, DY); g.lineTo(X1 - 10, DY + 30); g.lineTo(X1 + 4, H); g.lineTo(W, H); g.fill();
        g.strokeStyle = C.cream; g.globalAlpha = 0.25; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, DY); g.lineTo(X0, DY); g.moveTo(X1, DY); g.lineTo(W, DY); g.stroke(); g.globalAlpha = 1;
        g.lineCap = 'round';
        for (let m = 0; m < nm; m++) {
          if (!mOn[m]) continue;
          const a = ma[m], b = mb[m], s = Math.max(-1, Math.min(1, mS[m]));
          g.strokeStyle = C.cream; g.globalAlpha = 0.18; g.lineWidth = mDeck[m] >= 0 ? 6 : 4;
          g.beginPath(); g.moveTo(px[a], py[a]); g.lineTo(px[b], py[b]); g.stroke();
          g.strokeStyle = s > 0 ? C.coral : C.cyan; g.globalAlpha = Math.min(1, 0.3 + Math.sqrt(Math.abs(s)) * 0.95);
          g.beginPath(); g.moveTo(px[a], py[a]); g.lineTo(px[b], py[b]); g.stroke();
          if (m === hover) { g.strokeStyle = C.amber; g.lineWidth = 9; g.globalAlpha = 0.5; g.stroke(); }
        }
        g.globalAlpha = 1; g.fillStyle = C.cream;
        for (let i = 0; i < nn; i++) { g.beginPath(); g.arc(px[i], py[i], inv[i] ? 3.5 : 6, 0, 6.283); g.fill(); }
        // truck
        g.save(); g.translate(tx, ty); g.rotate(tang);
        const sc = 0.8 + L.p.load * 0.05;
        g.scale(sc, sc);
        g.fillStyle = C.amber; g.fillRect(-30, -30, 40, 22);
        g.fillStyle = C.coral; g.fillRect(12, -24, 18, 16);
        g.fillStyle = C.navy; g.fillRect(20, -21, 7, 7);
        g.fillStyle = C.bg; g.strokeStyle = C.cream; g.lineWidth = 2;
        for (const wx of [-20, 2, 22]) { g.beginPath(); g.arc(wx, -5, 5, 0, 6.283); g.fill(); g.stroke(); }
        g.restore();
        // sparks
        g.fillStyle = C.amber;
        for (let k = 0; k < MS; k++) {
          if (sl[k] <= 0) continue;
          sl[k] -= d; svy[k] += 500 * d; sx[k] += svx[k] * d; sy[k] += svy[k] * d;
          g.globalAlpha = Math.max(0, sl[k]); g.fillRect(sx[k] - 1.5, sy[k] - 1.5, 3, 3);
        }
        g.globalAlpha = 1;
        g.fillStyle = C.cream; g.globalAlpha = 0.6; g.font = '15px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'top';
        g.fillStyle = C.coral; g.fillText('tension', W - 14, 14); g.fillStyle = C.cyan; g.fillText('compression', W - 14, 34); g.globalAlpha = 1;
        hint(g, 'tap or swipe a member to cut it');
      };
    },
  });
})();
