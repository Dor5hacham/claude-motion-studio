/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground park fountains: water jets you aim by dragging, a rippling basin with a choreographed water show, and leapfrog water rods that hop between pads (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;

  EX.add({
    cat: 'play', id: 'w4fountain-aim-jets', title: 'Fountain jets you aim', aka: 'park fountain, dancing water jets, parabolic water streams, water show choreography, musical fountain toy', tool: 'Canvas 2D + particles + spring water surface', runs: 'CPU',
    notice: 'Colored water jets arc out of a basin in parabolic streams and splash back into water that ripples. Each drop is a particle under gravity, and each landing kicks a row of linked springs that makes the surface wave. Drag anywhere to aim the nearest nozzle so the top of its arc follows your pointer, or press Play water show for a choreographed routine.',
    use: 'playful hero sections, particle and projectile explainers, event and park themed intros',
    params: [
      { key: 'jets', label: 'Jets', min: 3, max: 7, step: 1, value: 5 },
      { key: 'pressure', label: 'Pressure', min: 0.6, max: 1.3, step: 0.05, value: 1 },
      { key: 'gravity', label: 'Gravity', min: 300, max: 1400, step: 50, value: 700 },
      { key: 'flow', label: 'Drops per second per jet', min: 40, max: 300, step: 10, value: 170 },
    ],
    prompt: 'A park fountain at night seen from the side with {jets} colored water jets arcing in parabolic streams out of a stone basin, pressure {pressure}, gravity {gravity}, {flow} drops per second per jet, drops splashing back into the basin and sending ripples along the water surface, the jets dancing in a choreographed water show, flat vector style in cyan, violet, amber and coral on a near-black background.',
    controls: [
      { label: 'Play water show', fn: L => { if (L.show) L.show(); } },
      { label: 'Reset aim', fn: L => { if (L.resetAim) L.resetAim(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAXP = 4000, WY = 266, NY = 261, BX0 = 34, BX1 = 606, BY = 310, NC = 117, DX = (BX1 - BX0) / (NC - 1), MJ = 7, SHOW = 14;
      const COLS = [C.cyan, C.violet, C.amber, C.coral, C.green, C.cyan, C.violet];
      const px = new Float32Array(MAXP), py = new Float32Array(MAXP), vx = new Float32Array(MAXP), vy = new Float32Array(MAXP), life = new Float32Array(MAXP);
      const kind = new Uint8Array(MAXP), col = new Uint8Array(MAXP);
      const h = new Float32Array(NC), hv = new Float32Array(NC);
      const jx = new Float32Array(MJ), ang = new Float32Array(MJ), pow = new Float32Array(MJ), uAng = new Float32Array(MJ), uPow = new Float32Array(MJ), acc = new Float32Array(MJ);
      const rnd = EX.rng(11);
      let n = 0, nj = 0, drag = -1, hover = -1, show = -1, time = 0;
      const layout = () => {
        nj = L.p.jets | 0;
        const sp = Math.min(96, 460 / Math.max(1, nj - 1));
        for (let i = 0; i < nj; i++) {
          const u = nj > 1 ? i / (nj - 1) - 0.5 : 0;
          jx[i] = 320 + u * (nj - 1) * sp; uAng[i] = -u * 0.9; uPow[i] = 0.75 + 0.25 * Math.cos(u * Math.PI);
          ang[i] = uAng[i]; pow[i] = uPow[i]; acc[i] = 0;
        }
      };
      layout();
      L.show = () => { show = 0; drag = -1; };
      L.resetAim = () => { show = -1; layout(); };
      /** Maps a pointer event to stage pixels. @returns {number[]} */
      const at = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
      const nearest = x => { let b = 0; for (let i = 1; i < nj; i++) if (Math.abs(jx[i] - x) < Math.abs(jx[b] - x)) b = i; return b; };
      // Sets the jet so the top of its parabola sits at the pointer.
      const aim = (i, x, y) => {
        const G = L.p.gravity, hgt = Math.max(24, NY - y), v0y = Math.sqrt(2 * G * hgt), v0x = (x - jx[i]) * G / v0y;
        const base = Math.sqrt(2 * G * 150) * L.p.pressure;
        uAng[i] = Math.max(-1.25, Math.min(1.25, Math.atan2(v0x, v0y)));
        uPow[i] = Math.max(0.25, Math.min(1.7, Math.hypot(v0x, v0y) / base));
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(e);
        show = -1; drag = nearest(x); aim(drag, x, y);
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(e);
        hover = nearest(x);
        if (drag >= 0) aim(drag, x, y);
      });
      const up = () => { drag = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { hover = -1; });

      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        if ((L.p.jets | 0) !== nj) layout();
        const G = L.p.gravity, base = Math.sqrt(2 * G * 150) * L.p.pressure, flow = L.p.flow;
        if (show >= 0) { show += d; if (show > SHOW) show = -1; }

        // Jets: ease toward the target aim, then emit drops.
        for (let i = 0; i < nj; i++) {
          const u = nj > 1 ? i / (nj - 1) - 0.5 : 0, s = show;
          let ta, tp;
          if (s < 0) { ta = uAng[i] + (drag === i ? 0 : 0.07 * Math.sin(time * 0.9 + i * 1.7)); tp = uPow[i] * (1 + 0.05 * Math.sin(time * 1.4 + i * 2.1)); }
          else if (s < 3) { ta = 0; tp = 0.65 + 0.4 * Math.sin(s * 4 - i * 0.9); }
          else if (s < 6) { ta = -u * 1.7 * Math.sin((s - 3) * Math.PI / 3); tp = 0.9; }
          else if (s < 9) { ta = 0.45 * Math.sin(s * 3) * (i % 2 ? 1 : -1) - u * 0.8; tp = 0.85; }
          else if (s < 12) { ta = -u * 0.4; tp = Math.floor(s * 5) % nj === i ? 1.2 : 0.3; }
          else { ta = -u * 0.9; tp = 1.1 + 0.08 * Math.sin(s * 12 + i); }
          // Keep the show water below the top of the stage at high pressure.
          if (s >= 0) tp = Math.min(tp, 1.25 / L.p.pressure);
          const k = 1 - Math.exp(-d * (drag === i ? 30 : s >= 0 ? 12 : 7));
          ang[i] += (ta - ang[i]) * k; pow[i] += (tp - pow[i]) * k;
          acc[i] += flow * d;
          while (acc[i] >= 1) {
            acc[i] -= 1;
            if (n < MAXP) {
              const sp = base * pow[i] * (0.97 + 0.06 * rnd()), a = ang[i] + (rnd() - 0.5) * 0.035, f = rnd() * d;
              vx[n] = sp * Math.sin(a); vy[n] = -sp * Math.cos(a);
              px[n] = jx[i] + vx[n] * f; py[n] = NY - 6 + vy[n] * f; kind[n] = 0; col[n] = i; life[n] = 9; n++;
            }
          }
        }

        // Drops: gravity, then splash where they meet the water.
        for (let i = n - 1; i >= 0; i--) {
          vy[i] += G * d; px[i] += vx[i] * d; py[i] += vy[i] * d; life[i] -= d;
          let dead = life[i] <= 0 || py[i] > H + 10 || px[i] < -20 || px[i] > W + 20;
          if (!dead && vy[i] > 0 && px[i] > BX0 && px[i] < BX1) {
            const c = Math.round((px[i] - BX0) / DX);
            if (py[i] > WY - h[c]) {
              if (kind[i] === 0) {
                hv[c] -= 7;
                if (rnd() < 0.4) {
                  kind[i] = 1; py[i] = WY - h[c] - 1; life[i] = 0.8;
                  vy[i] = -Math.min(vy[i] * 0.4, 240) * (0.3 + 0.7 * rnd()); vx[i] = vx[i] * 0.15 + (rnd() - 0.5) * 170;
                } else dead = true;
              } else { hv[c] -= 1.5; dead = true; }
            }
          }
          if (dead) { n--; px[i] = px[n]; py[i] = py[n]; vx[i] = vx[n]; vy[i] = vy[n]; life[i] = life[n]; kind[i] = kind[n]; col[i] = col[n]; }
        }

        // Water surface: a row of linked springs, stepped in small substeps.
        const ns = Math.ceil(d * 240), hd = d / ns, damp = Math.exp(-1.6 * hd);
        for (let s = 0; s < ns; s++) {
          for (let i = 0; i < NC; i++) {
            const l = h[i > 0 ? i - 1 : 0], r = h[i < NC - 1 ? i + 1 : NC - 1];
            hv[i] = (hv[i] + (2500 * (l + r - 2 * h[i]) - 40 * h[i]) * hd) * damp;
          }
          for (let i = 0; i < NC; i++) { h[i] += hv[i] * hd; if (h[i] > 14) h[i] = 14; else if (h[i] < -14) h[i] = -14; }
        }

        // Draw.
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.beginPath(); g.moveTo(BX0, BY);
        for (let i = 0; i < NC; i++) g.lineTo(BX0 + i * DX, WY - h[i]);
        g.lineTo(BX1, BY); g.closePath(); g.fillStyle = C.navy; g.fill();
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < nj; i++) {
          g.fillStyle = COLS[i];
          g.globalAlpha = 0.1 + 0.08 * pow[i]; g.beginPath(); g.ellipse(jx[i], WY + 24, 36, 15, 0, 0, 6.2832); g.fill();
          g.globalAlpha = 0.14 + 0.1 * pow[i]; g.beginPath(); g.ellipse(jx[i], WY + 22, 18, 8, 0, 0, 6.2832); g.fill();
        }
        g.lineCap = 'round'; g.lineWidth = 2.2; g.globalAlpha = 0.6;
        for (let c = 0; c < nj; c++) {
          g.beginPath();
          for (let i = 0; i < n; i++) if (kind[i] === 0 && col[i] === c) { g.moveTo(px[i], py[i]); g.lineTo(px[i] - vx[i] * 0.022, py[i] - vy[i] * 0.022); }
          g.strokeStyle = COLS[c]; g.stroke();
        }
        g.globalAlpha = 0.8; g.fillStyle = C.cream; g.beginPath();
        for (let i = 0; i < n; i++) if (kind[i] === 1) g.rect(px[i] - 1.2, py[i] - 1.2, 2.4, 2.4);
        g.fill();
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 0.85; g.strokeStyle = C.cyan; g.lineWidth = 2; g.beginPath();
        for (let i = 0; i < NC; i++) g.lineTo(BX0 + i * DX, WY - h[i]);
        g.stroke();
        g.globalAlpha = 0.9; g.strokeStyle = C.cream; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath();
        g.moveTo(BX0 - 5, WY - 16); g.lineTo(BX0 - 5, BY + 4); g.lineTo(BX1 + 5, BY + 4); g.lineTo(BX1 + 5, WY - 16); g.stroke();
        for (let i = 0; i < nj; i++) {
          g.globalAlpha = 0.45; g.fillStyle = C.cream; g.fillRect(jx[i] - 2.5, NY, 5, BY - NY);
          g.save(); g.translate(jx[i], NY); g.rotate(ang[i]);
          g.globalAlpha = 1; g.fillStyle = C.cream; g.fillRect(-4, -12, 8, 14);
          g.fillStyle = COLS[i]; g.fillRect(-4, -12, 8, 4);
          g.restore();
          if (i === drag || (drag < 0 && i === hover)) {
            g.globalAlpha = i === drag ? 0.9 : 0.5; g.strokeStyle = COLS[i]; g.lineWidth = 2;
            g.beginPath(); g.arc(jx[i], NY - 4, 15, 0, 6.2832); g.stroke();
          }
        }
        if (show >= 0) {
          g.globalAlpha = 0.8; g.fillStyle = C.amber; g.fillRect(0, 0, W * show / SHOW, 3);
          g.font = '17px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillText('water show', W - 14, 26);
        }
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('drag to aim the nearest jet', 14, H - 12);
        g.globalAlpha = 1;
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4fountain-leapfrog', title: 'Leapfrog water jets', aka: 'jumping jets, leaping water arcs, hopping water rods, glass rod fountain, pad to pad water relay', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'Smooth rods of water leap from pad to pad in clean arcs and chain onward like a game of leapfrog. Each rod is a short slice of one parabola, drawn from its tail time to its head time, and each landing fires the next pad. Click a pad or swipe across the row to launch leaps in both directions.',
    use: 'playful loaders, relay and handoff metaphors, theme park and event intros',
    params: [
      { key: 'hops', label: 'Hops per chain', min: 1, max: 8, step: 1, value: 4 },
      { key: 'height', label: 'Arc height', min: 60, max: 230, step: 5, value: 150 },
      { key: 'length', label: 'Rod length', min: 0.1, max: 0.9, step: 0.05, value: 0.35 },
      { key: 'speed', label: 'Speed', min: 0.4, max: 2, step: 0.1, value: 1 },
    ],
    prompt: 'A row of six fountain pads at night where smooth glassy rods of water leap from pad to pad in clean parabolic arcs, each chain making {hops} hops, arc height {height}, rod length {length}, speed {speed}, a ring of ripples where each rod lands, flat vector style in cyan, violet, amber and coral on a near-black background.',
    controls: [{ label: 'Fire all pads', fn: L => { if (L.all) L.all(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const NP = 6, PY = 296, MS = 48, MR = 24;
      const COLS = [C.cyan, C.violet, C.amber, C.coral, C.green];
      const padX = i => 70 + i * 100;
      const sa = new Int8Array(MS), sb = new Int8Array(MS), sdir = new Int8Array(MS), shop = new Int8Array(MS), scol = new Uint8Array(MS), son = new Uint8Array(MS), sdone = new Uint8Array(MS);
      const sage = new Float32Array(MS), sT = new Float32Array(MS), sh = new Float32Array(MS);
      const rx = new Float32Array(MR), ra = new Float32Array(MR).fill(9), rc = new Uint8Array(MR), flash = new Float32Array(NP), fcol = new Uint8Array(NP);
      const rnd = EX.rng(5);
      let auto = 0, nextCol = 0, ri = 0, down = false, lastPad = -1, hover = -1;
      const fire = (a, dir, hops, c) => {
        let b = a + dir; if (b < 0 || b >= NP) { dir = -dir; b = a + dir; }
        for (let k = 0; k < MS; k++) if (!son[k]) {
          son[k] = 1; sdone[k] = 0; sa[k] = a; sb[k] = b; sdir[k] = dir; shop[k] = hops; scol[k] = c; sage[k] = 0;
          sh[k] = L.p.height; sT[k] = 2 * Math.sqrt(2 * sh[k] / 900); flash[a] = 1; fcol[a] = c;
          return;
        }
      };
      const trigger = p => {
        const c = nextCol; nextCol = (nextCol + 1) % COLS.length;
        fire(p, 1, L.p.hops | 0, c); if (p > 0 && p < NP - 1) fire(p, -1, L.p.hops | 0, c);
      };
      L.all = () => { for (let i = 0; i < NP; i++) fire(i, i % 2 ? -1 : 1, L.p.hops | 0, i % COLS.length); };
      /** Maps a pointer event to a pad index. @returns {number} */
      const padAt = e => { const r = stage.getBoundingClientRect(); return Math.max(0, Math.min(NP - 1, Math.round(((e.clientX - r.left) * W / r.width - 70) / 100))); };
      stage.addEventListener('pointerdown', e => { down = true; lastPad = padAt(e); trigger(lastPad); stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { const p = padAt(e); hover = p; if (down && p !== lastPad) { lastPad = p; trigger(p); } });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { hover = -1; });

      return (t, dt) => {
        const d = Math.min(dt, 0.05), d2 = d * L.p.speed, len = L.p.length;
        let active = 0;
        for (let k = 0; k < MS; k++) if (son[k]) {
          active++; sage[k] += d2;
          if (!sdone[k] && sage[k] >= sT[k]) {
            sdone[k] = 1; rx[ri] = padX(sb[k]); ra[ri] = 0; rc[ri] = scol[k]; ri = (ri + 1) % MR;
            flash[sb[k]] = 1; fcol[sb[k]] = scol[k];
            if (shop[k] > 1) fire(sb[k], sdir[k], shop[k] - 1, scol[k]);
          }
          if (sage[k] - len > sT[k]) son[k] = 0;
        }
        auto += d;
        if ((active === 0 && auto > 0.5) || auto > 2.2) { auto = 0; trigger(Math.floor(rnd() * NP)); }

        g.globalAlpha = 1; g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.lineWidth = 2;
        for (let i = 0; i < MR; i++) if (ra[i] < 0.7) {
          ra[i] += d; const q = ra[i] / 0.7, r = 22 + q * 50;
          g.globalAlpha = Math.max(0, 0.7 * (1 - q)); g.strokeStyle = COLS[rc[i]];
          g.beginPath(); g.ellipse(rx[i], PY, r, r * 0.3, 0, 0, 6.2832); g.stroke();
        }
        for (let i = 0; i < NP; i++) {
          flash[i] = Math.max(0, flash[i] - d * 2.2);
          g.globalAlpha = 1; g.fillStyle = C.navy; g.beginPath(); g.ellipse(padX(i), PY, 24, 8, 0, 0, 6.2832); g.fill();
          if (flash[i] > 0) { g.globalAlpha = flash[i] * 0.8; g.fillStyle = COLS[fcol[i]]; g.fill(); }
          g.globalAlpha = i === hover ? 1 : 0.55; g.strokeStyle = C.cream; g.lineWidth = i === hover ? 2.5 : 1.5; g.stroke();
        }
        g.lineCap = 'round'; g.lineJoin = 'round';
        for (let k = 0; k < MS; k++) if (son[k]) {
          const T = sT[k], s0 = Math.max(0, sage[k] - len), s1 = Math.min(T, sage[k]);
          if (s1 <= s0) continue;
          const xa = padX(sa[k]), xb = padX(sb[k]);
          g.beginPath();
          for (let j = 0; j <= 16; j++) { const q = (s0 + (s1 - s0) * j / 16) / T; g.lineTo(xa + (xb - xa) * q, PY - 4 * sh[k] * q * (1 - q)); }
          g.globalAlpha = 0.85; g.strokeStyle = COLS[scol[k]]; g.lineWidth = 6; g.stroke();
          g.globalAlpha = 0.75; g.strokeStyle = C.cream; g.lineWidth = 1.6; g.stroke();
        }
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('click a pad or swipe across the row', 14, H - 12);
        g.globalAlpha = 1;
      };
    },
  });
})();
