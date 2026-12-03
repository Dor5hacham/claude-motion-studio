/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// A sealed glass terrarium with moss, swaying ferns, a shy snail and living condensation (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;

  EX.add({
    cat: 'play', id: 'w4terra-jar', title: 'Sealed terrarium', aka: 'bottle garden, moss jar, snail, ferns, condensation droplets, glass mister, closed ecosystem',
    tool: 'Canvas 2D + droplet merge physics + offscreen fog layer', runs: 'CPU',
    notice: 'A corked glass jar holds moss, two clumps of ferns that sway in the warm air and a snail that slowly crawls over the moss. Water condenses on the glass as tiny drops that grow, merge when they touch and slide down once they are heavy, wiping clear streaks through the fog. Tap the glass to mist it, tap the snail to make it hide in its shell, and move the pointer inside the jar to bend the ferns.',
    use: 'cozy ambient scenes, nature and biology explainers, idle screens, weather and humidity widgets',
    params: [
      { key: 'hum', label: 'Humidity', min: 0, max: 100, step: 1, value: 60, unit: ' %' },
      { key: 'light', label: 'Light', min: 0, max: 100, step: 1, value: 70, unit: ' %' },
      { key: 'snail', label: 'Snail speed', min: 0, max: 3, step: 0.05, value: 1 },
    ],
    prompt: 'A sealed apothecary-jar terrarium on a dark wooden table, cork stopper, soil and pebble layers visible through the glass, green moss mounds, two clumps of ferns swaying gently, a small snail with an amber spiral shell crawling over the moss and leaving a glistening trail. Condensation on the glass at {hum} humidity: tiny drops nucleate, grow, merge and slide down in streaks that clear the fog. Warm light from the upper left at {light} brightness, glowing mushrooms when it is dark, snail speed {snail}, cozy painterly palette of greens, amber and cream on near black.',
    controls: [
      { label: 'Mist the glass', fn: L => { if (L.mistAll) L.mistAll(); } },
      { label: 'Poke the snail', fn: L => { if (L.poke) L.poke(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const rnd = EX.rng(41);
      // jar geometry (stage pixels)
      const JX0 = 160, JX1 = 480, JT = 98, JB = 316, NX0 = 232, NX1 = 408, NT = 60;
      const jarPath = () => {
        g.beginPath();
        g.moveTo(NX0, NT); g.lineTo(NX0, 72);
        g.bezierCurveTo(NX0, 86, JX0, 82, JX0, JT + 14);
        g.lineTo(JX0, JB - 14); g.quadraticCurveTo(JX0, JB, JX0 + 16, JB);
        g.lineTo(JX1 - 16, JB); g.quadraticCurveTo(JX1, JB, JX1, JB - 14);
        g.lineTo(JX1, JT + 14);
        g.bezierCurveTo(JX1, 82, NX1, 86, NX1, 72); g.lineTo(NX1, NT);
        g.closePath();
      };
      // moss surface height along x
      const mounds = [[205, 20, 34], [262, 13, 26], [330, 24, 44], [400, 15, 30], [448, 18, 26]];
      const surf = x => { let y = 262; for (const m of mounds) { const u = (x - m[0]) / m[2]; y -= m[1] * Math.exp(-u * u); } return y; };

      // static bed: room, table, back glass, soil layers, pebbles, moss texture
      const bed = document.createElement('canvas'); bed.width = W; bed.height = H;
      const b = /** @type {CanvasRenderingContext2D} */ (bed.getContext('2d'));
      {
        const wall = b.createLinearGradient(0, 0, W, H);
        wall.addColorStop(0, '#2a2438'); wall.addColorStop(0.45, '#15131f'); wall.addColorStop(1, C.bg);
        b.fillStyle = wall; b.fillRect(0, 0, W, H);
        // soft window patch on the wall
        const win = b.createRadialGradient(80, 40, 10, 80, 40, 260);
        win.addColorStop(0, 'rgba(255,176,32,0.22)'); win.addColorStop(1, 'rgba(255,176,32,0)');
        b.fillStyle = win; b.fillRect(0, 0, W, H);
        // table
        const tb = b.createLinearGradient(0, 312, 0, H);
        tb.addColorStop(0, '#3a2618'); tb.addColorStop(1, '#140d09');
        b.fillStyle = tb; b.fillRect(0, 312, W, H - 312);
        b.strokeStyle = 'rgba(255,176,32,0.07)'; b.lineWidth = 1;
        for (let i = 0; i < 16; i++) { const y = 318 + i * 3 + rnd() * 2; b.beginPath(); b.moveTo(0, y); for (let x = 0; x <= W; x += 40) b.lineTo(x, y + Math.sin(x * 0.02 + i) * 1.2); b.stroke(); }
        b.fillStyle = 'rgba(255,176,32,0.18)'; b.fillRect(0, 312, W, 1.5);
        // jar shadow
        const sh = b.createRadialGradient(360, 322, 10, 360, 322, 220);
        sh.addColorStop(0, 'rgba(0,0,0,0.6)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
        b.save(); b.translate(360, 322); b.scale(1.2, 0.12); b.translate(-360, -322); b.fillStyle = sh; b.beginPath(); b.arc(360, 322, 220, 0, 7); b.fill(); b.restore();
        // inside of the jar
        b.save();
        b.beginPath();
        b.moveTo(NX0, NT); b.lineTo(NX0, 72); b.bezierCurveTo(NX0, 86, JX0, 82, JX0, JT + 14); b.lineTo(JX0, JB - 14); b.quadraticCurveTo(JX0, JB, JX0 + 16, JB);
        b.lineTo(JX1 - 16, JB); b.quadraticCurveTo(JX1, JB, JX1, JB - 14); b.lineTo(JX1, JT + 14); b.bezierCurveTo(JX1, 82, NX1, 86, NX1, 72); b.lineTo(NX1, NT); b.closePath();
        b.clip();
        const air = b.createLinearGradient(0, NT, 0, JB);
        air.addColorStop(0, '#1d2a2a'); air.addColorStop(1, '#0f1716');
        b.fillStyle = air; b.fillRect(JX0, NT, JX1 - JX0, JB - NT);
        // pebble layer
        b.fillStyle = '#2b2a30'; b.fillRect(JX0, 296, JX1 - JX0, 22);
        for (let i = 0; i < 140; i++) { const x = JX0 + rnd() * (JX1 - JX0), y = 297 + rnd() * 19, r = 2 + rnd() * 3.5; const v = 70 + rnd() * 70 | 0; b.fillStyle = `rgb(${v},${v - 6},${v - 14})`; b.beginPath(); b.ellipse(x, y, r * 1.3, r, rnd() * 3, 0, 7); b.fill(); }
        // charcoal band and soil
        b.fillStyle = '#121014'; b.fillRect(JX0, 289, JX1 - JX0, 8);
        b.fillStyle = '#3b2818'; b.beginPath(); b.moveTo(JX0, 290);
        for (let x = JX0; x <= JX1; x += 8) b.lineTo(x, surf(x) + 10 + Math.sin(x * 0.07) * 2);
        b.lineTo(JX1, 290); b.closePath(); b.fill();
        for (let i = 0; i < 500; i++) { const x = JX0 + rnd() * (JX1 - JX0), y = surf(x) + 10 + rnd() * (280 - surf(x)); b.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.25)' : 'rgba(255,176,32,0.07)'; b.fillRect(x, y, 1.5, 1.5); }
        // moss mounds with stipple texture
        b.fillStyle = '#1f4a2c'; b.beginPath(); b.moveTo(JX0, 300);
        for (let x = JX0; x <= JX1; x += 3) b.lineTo(x, surf(x) + Math.sin(x * 0.9) * 1.2);
        b.lineTo(JX1, 300); b.lineTo(JX1, surf(JX1) + 14); b.lineTo(JX0, surf(JX0) + 14); b.closePath();
        b.beginPath(); b.moveTo(JX0, surf(JX0) + 14);
        for (let x = JX0; x <= JX1; x += 3) b.lineTo(x, surf(x) + Math.sin(x * 0.9) * 1.2);
        for (let x = JX1; x >= JX0; x -= 6) b.lineTo(x, surf(x) + 12 + Math.sin(x * 0.2) * 3);
        b.closePath(); b.fill();
        const mossCols = ['#2a6236', '#3b8044', '#1f4f30', '#5fd38d', '#86c25e'];
        for (let i = 0; i < 3200; i++) {
          const x = JX0 + rnd() * (JX1 - JX0), top = surf(x), y = top - 1 + rnd() * 14;
          const k = (y - top) / 14;
          b.fillStyle = mossCols[(rnd() * (k < 0.3 ? 5 : 3)) | 0];
          b.globalAlpha = 0.5 + 0.5 * (1 - k);
          b.beginPath(); b.arc(x, y, 0.8 + rnd() * 1.4, 0, 7); b.fill();
        }
        b.globalAlpha = 1;
        // a mossy stone
        const st = b.createRadialGradient(280, 236, 2, 286, 246, 26);
        st.addColorStop(0, '#9a98a2'); st.addColorStop(1, '#2e2d35');
        b.fillStyle = st; b.beginPath(); b.ellipse(288, 247, 24, 13, -0.15, 0, 7); b.fill();
        for (let i = 0; i < 120; i++) { const a = Math.PI + rnd() * Math.PI, rr = rnd(); b.fillStyle = mossCols[(rnd() * 3) | 0]; b.beginPath(); b.arc(288 + Math.cos(a) * 22 * rr, 249 + Math.sin(a) * 12 * (0.6 + 0.4 * rr), 0.8 + rnd() * 1.2, 0, 7); b.fill(); }
        b.restore();
      }

      // ferns: base x, base y, length, lean, phase, color
      const ferns = [
        { x: 228, len: 128, lean: -0.38, ph: 0.3, col: '#24603a', n: 16 },
        { x: 240, len: 112, lean: 0.05, ph: 1.1, col: '#2a6c40', n: 15 },
        { x: 420, len: 138, lean: 0.3, ph: 3.1, col: '#24603a', n: 17 },
        { x: 236, len: 98, lean: 0.32, ph: 1.9, col: '#3f9a52', n: 14 },
        { x: 410, len: 108, lean: -0.2, ph: 4.4, col: '#4fae5e', n: 14 },
        { x: 430, len: 88, lean: 0.6, ph: 5.2, col: '#3a8c4c', n: 12 },
      ].map(f => ({ ...f, y: surf(f.x) + 4, bend: 0 }));
      const mush = [[352, 0.9], [362, 0.6], [188, 0.7]].map(([x, s]) => ({ x, s, y: surf(x) + 2 }));

      // condensation
      const MAXD = 320;
      const dx = new Float32Array(MAXD), dy = new Float32Array(MAXD), dr = new Float32Array(MAXD), dv = new Float32Array(MAXD), dlim = new Float32Array(MAXD), dgrow = new Float32Array(MAXD);
      let nd = 0;
      const GX0 = JX0 + 6, GX1 = JX1 - 6, GY0 = 104, GY1 = JB - 6;
      const addDrop = (x, y, r) => {
        if (nd >= MAXD || x < GX0 || x > GX1 || y < GY0 || y > GY1) return;
        dx[nd] = x; dy[nd] = y; dr[nd] = r; dv[nd] = 0; dlim[nd] = 4.2 + rnd() * 2.6; dgrow[nd] = 0.6 + rnd() * 0.8; nd++;
      };
      const killDrop = i => { nd--; dx[i] = dx[nd]; dy[i] = dy[nd]; dr[i] = dr[nd]; dv[i] = dv[nd]; dlim[i] = dlim[nd]; dgrow[i] = dgrow[nd]; };
      for (let i = 0; i < 160; i++) addDrop(GX0 + rnd() * (GX1 - GX0), GY0 + Math.pow(rnd(), 1.5) * (GY1 - GY0), 0.5 + Math.pow(rnd(), 2) * 5.5);
      // fog layer, cleared by sliding drops and refilled by humidity
      const FX = JX0 - 2, FY = NT - 2, FW = JX1 - JX0 + 4, FH = JB - NT + 4;
      const fog = document.createElement('canvas'); fog.width = FW; fog.height = FH;
      const fg = /** @type {CanvasRenderingContext2D} */ (fog.getContext('2d'));
      fg.fillStyle = 'rgb(255,255,255)'; fg.fillRect(0, 0, FW, FH);
      fg.lineCap = 'round';
      // spray particles from a tap
      const MAXS = 220, sx = new Float32Array(MAXS), sy = new Float32Array(MAXS), svx = new Float32Array(MAXS), svy = new Float32Array(MAXS), sl = new Float32Array(MAXS);
      let ns = 0, fogT = 0;
      const puffs = [];
      const mist = (x, y, n) => {
        for (let i = 0; i < n && ns < MAXS; i++) {
          const a = rnd() * 6.283, v = 40 + rnd() * 160;
          sx[ns] = x; sy[ns] = y; svx[ns] = Math.cos(a) * v; svy[ns] = Math.sin(a) * v * 0.8; sl[ns] = 0.2 + rnd() * 0.35; ns++;
        }
        if (puffs.length < 8) puffs.push({ x, y, age: 0 });
        const rg = fg.createRadialGradient(x - FX, y - FY, 0, x - FX, y - FY, 60);
        rg.addColorStop(0, 'rgba(255,255,255,0.9)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
        fg.globalCompositeOperation = 'source-over'; fg.fillStyle = rg; fg.fillRect(0, 0, FW, FH);
      };
      L.mistAll = () => { for (let i = 0; i < 6; i++) mist(GX0 + 30 + rnd() * (GX1 - GX0 - 60), GY0 + 20 + rnd() * 140, 30); };

      // snail
      const sn = { x: 300, dir: 1, ext: 1, hide: 0, phase: 0 };
      const trail = []; for (let i = 0; i < 70; i++) trail.push(sn.x);
      let trailT = 0;
      L.poke = () => { sn.hide = 2.6; };
      const shellPos = () => {
        const yS = surf(sn.x), a = Math.atan2(surf(sn.x + 4) - surf(sn.x - 4), 8);
        return { x: sn.x - sn.dir * 5 + Math.sin(a) * 14, y: yS - 18, a };
      };

      // dust motes in the light beam
      const NM = 50, mx = new Float32Array(NM), my = new Float32Array(NM), mp = new Float32Array(NM);
      for (let i = 0; i < NM; i++) { mx[i] = rnd() * W; my[i] = rnd() * H; mp[i] = rnd() * 6.28; }

      let px = -999, py = -999, inside = false;
      const toStage = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * 640 / r.width, (e.clientY - r.top) * 360 / r.height]; };
      stage.addEventListener('pointermove', e => { [px, py] = toStage(e); inside = true; });
      stage.addEventListener('pointerleave', () => { inside = false; });
      stage.addEventListener('pointerdown', e => {
        [px, py] = toStage(e); inside = true;
        const s = shellPos();
        if (Math.hypot(px - s.x, py - s.y) < 30 || (Math.abs(px - sn.x) < 30 && Math.abs(py - surf(sn.x) + 8) < 18)) { L.poke(); return; }
        if (px > JX0 && px < JX1 && py > NT && py < JB) mist(px, py, 70);
      });

      const drawFern = (f, t, sway) => {
        let x = f.x, y = f.y, a = -Math.PI / 2 + f.lean + f.bend;
        const seg = f.len / f.n;
        g.strokeStyle = f.col; g.fillStyle = f.col; g.lineCap = 'round';
        for (let i = 0; i < f.n; i++) {
          const u = i / f.n;
          a += (f.lean * 0.12 + Math.sin(t * 1.3 + f.ph + u * 2) * 0.035 * sway) * (0.4 + u) + f.bend * 0.05 * u;
          const nx = x + Math.cos(a) * seg, ny = y + Math.sin(a) * seg;
          g.lineWidth = 2.4 * (1 - u) + 0.6;
          g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
          // paired leaflets, longest in the middle of the frond
          const ll = (u < 0.1 ? 0 : 1) * (5 + 19 * Math.sin(Math.PI * Math.min(1, u * 1.1))) * (1 - u * 0.45) * f.len / 120;
          if (ll > 0) {
            const flut = Math.sin(t * 3 + f.ph + i) * 0.12 * sway;
            for (const sgn of [-1, 1]) {
              const la = a + sgn * (1.05 - u * 0.3) + flut;
              const ex = nx + Math.cos(la) * ll, ey = ny + Math.sin(la) * ll + ll * 0.25;
              g.beginPath(); g.moveTo(nx, ny);
              g.quadraticCurveTo((nx + ex) / 2 + Math.cos(la + sgn * 1.5) * 3.5, (ny + ey) / 2 + Math.sin(la + sgn * 1.5) * 3.5, ex, ey);
              g.quadraticCurveTo((nx + ex) / 2 - Math.cos(la + sgn * 1.5) * 2, (ny + ey) / 2 - Math.sin(la + sgn * 1.5) * 2, nx, ny);
              g.fill();
            }
          }
          x = nx; y = ny;
        }
        g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill();
      };

      const drawSnail = (t, light) => {
        const ys = surf(sn.x), a = Math.atan2(surf(sn.x + 4) - surf(sn.x - 4), 8);
        const e = sn.ext, crawl = Math.sin(sn.phase) * 0.06 * e;
        g.save(); g.translate(sn.x, ys); g.rotate(a); g.scale(sn.dir * 1.35, 1.35);
        // body (foot) stretching forward
        const len = 6 + 24 * e * (1 + crawl);
        g.fillStyle = '#c9b8a0';
        g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(-18, -4, -10, -5);
        g.lineTo(len - 4, -5 - 4 * e); g.quadraticCurveTo(len + 4, -6 * e - 3, len + 2, 0); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(-8, -5, len, 1.2);
        // eye stalks
        if (e > 0.05) {
          const sL = 13 * e * e, wob = Math.sin(t * 2.2) * 0.15;
          g.strokeStyle = '#c9b8a0'; g.lineWidth = 1.8; g.lineCap = 'round';
          for (const [ang, k] of [[-1.15 + wob, 1], [-0.75 + wob * 0.7, 0.85]]) {
            const ex = len - 1 + Math.cos(ang) * sL * k, ey = -6 * e + Math.sin(ang) * sL * k;
            g.beginPath(); g.moveTo(len - 1, -6 * e); g.lineTo(ex, ey); g.stroke();
            g.fillStyle = '#2a2430'; g.beginPath(); g.arc(ex, ey, 1.8, 0, 7); g.fill();
          }
        }
        // shell with a spiral
        const shx = -4, shy = -13;
        const grd = g.createRadialGradient(shx - 4, shy - 5, 2, shx, shy, 15);
        grd.addColorStop(0, C.amber); grd.addColorStop(0.6, '#c2611f'); grd.addColorStop(1, '#5a2a12');
        g.fillStyle = grd; g.beginPath(); g.arc(shx, shy, 13, 0, 7); g.fill();
        g.strokeStyle = 'rgba(40,16,8,0.75)'; g.lineWidth = 1.6; g.beginPath();
        for (let k = 0; k <= 60; k++) { const th = k * 0.23, rr = 12 * Math.exp(-th * 0.17); const X = shx + Math.cos(-th) * rr, Y = shy + Math.sin(-th) * rr; if (k) g.lineTo(X, Y); else g.moveTo(X, Y); }
        g.stroke();
        g.fillStyle = `rgba(255,240,220,${0.25 + 0.4 * light})`; g.beginPath(); g.ellipse(shx - 5, shy - 6, 3.5, 2, -0.6, 0, 7); g.fill();
        g.restore();
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        const hum = L.p.hum / 100, light = L.p.light / 100;
        g.drawImage(bed, 0, 0);

        // pointer wind bends the ferns
        for (const f of ferns) {
          let target = 0;
          if (inside && px > JX0 && px < JX1 && py > NT && py < JB) {
            const ddx = f.x - px, fall = Math.exp(-(ddx * ddx) / 9000) * Math.max(0, 1 - Math.abs(py - (f.y - f.len * 0.5)) / 160);
            target = Math.sign(ddx || 1) * 0.9 * fall;
          }
          f.bend += (target - f.bend) * Math.min(1, d * 3);
        }
        g.save(); jarPath(); g.clip();
        // back ferns, then mushrooms, snail, front ferns
        drawFern(ferns[0], t, 1); drawFern(ferns[1], t, 1); drawFern(ferns[2], t, 1);
        const glow = 1 - light;
        for (const m of mush) {
          g.fillStyle = '#d8cbb0'; g.fillRect(m.x - 1.2 * m.s, m.y - 12 * m.s, 2.4 * m.s, 12 * m.s);
          g.fillStyle = glow > 0.45 ? C.cyan : '#c9a77a';
          g.beginPath(); g.ellipse(m.x, m.y - 12 * m.s, 7 * m.s, 4.5 * m.s, 0, Math.PI, 0); g.fill();
          if (glow > 0.05) {
            const pul = 0.7 + 0.3 * Math.sin(t * 1.7 + m.x);
            const gr = g.createRadialGradient(m.x, m.y - 12 * m.s, 0, m.x, m.y - 12 * m.s, 34 * m.s);
            gr.addColorStop(0, `rgba(43,196,230,${0.45 * glow * pul})`); gr.addColorStop(1, 'rgba(43,196,230,0)');
            g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(m.x - 40, m.y - 52, 80, 80); g.globalCompositeOperation = 'source-over';
          }
        }
        // snail crawl, hide and slime trail
        if (sn.hide > 0) { sn.hide -= d; sn.ext += (0 - sn.ext) * Math.min(1, d * 14); }
        else sn.ext += (1 - sn.ext) * Math.min(1, d * 1.2);
        if (sn.ext > 0.9) {
          const v = 7 * L.p.snail * (0.6 + 0.4 * Math.max(0, Math.sin(sn.phase)));
          sn.phase += d * 3 * L.p.snail; sn.x += sn.dir * v * d;
          if (sn.x > 432) sn.dir = -1; if (sn.x < 208) sn.dir = 1;
          trailT += d; if (trailT > 0.4) { trailT = 0; trail.push(sn.x); trail.shift(); }
        }
        g.lineWidth = 2; g.lineCap = 'round';
        for (let i = 1; i < trail.length; i++) {
          const x0 = trail[i - 1], x1 = trail[i];
          if (Math.abs(x1 - x0) > 20) continue;
          g.strokeStyle = `rgba(200,230,240,${(i / trail.length) * 0.35 * (0.3 + light)})`;
          g.beginPath(); g.moveTo(x0, surf(x0) - 0.5); g.lineTo(x1, surf(x1) - 0.5); g.stroke();
        }
        drawSnail(t, light);
        drawFern(ferns[3], t, 1); drawFern(ferns[4], t, 1); drawFern(ferns[5], t, 1);

        // light: warm beams through the jar, or dim night
        g.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 3; k++) {
          const off = k * 70 + Math.sin(t * 0.3 + k) * 6;
          const lg = g.createLinearGradient(100 + off, 40, 260 + off, 320);
          lg.addColorStop(0, `rgba(255,176,32,${0.16 * light})`); lg.addColorStop(1, 'rgba(255,176,32,0)');
          g.fillStyle = lg; g.beginPath(); g.moveTo(150 + off, 40); g.lineTo(190 + off, 40); g.lineTo(360 + off, 330); g.lineTo(290 + off, 330); g.closePath(); g.fill();
        }
        for (let i = 0; i < NM; i++) {
          mp[i] += d; mx[i] += Math.sin(mp[i] * 0.7) * 4 * d + 2 * d; my[i] += Math.cos(mp[i] * 0.5) * 3 * d - 1 * d;
          if (mx[i] > JX1) mx[i] = JX0; if (my[i] < NT) my[i] = 300;
          g.fillStyle = `rgba(255,220,160,${(0.2 + 0.6 * light) * (0.5 + 0.5 * Math.sin(mp[i] * 2))})`;
          g.fillRect(mx[i], my[i], 1.6, 1.6);
        }
        g.globalCompositeOperation = 'source-over';
        if (light < 1) { g.fillStyle = `rgba(6,8,20,${0.62 * (1 - light)})`; g.fillRect(JX0, NT, JX1 - JX0, JB - NT); }
        g.restore();
        // dim the room with the light too
        if (light < 1) { g.fillStyle = `rgba(6,8,20,${0.45 * (1 - light)})`; g.fillRect(0, 0, W, H); }

        // condensation: nucleate, grow, merge, slide
        const rate = 40 * hum * hum + 2;
        let births = rate * d; while (births > 0) { if (rnd() < births) addDrop(GX0 + rnd() * (GX1 - GX0), GY0 + Math.pow(rnd(), 1.6) * (GY1 - GY0), 0.4 + rnd() * 0.6); births -= 1; }
        // refill the fog in steps big enough not to stall in 8-bit alpha
        fogT += d;
        if (fogT > 0.2) { fg.globalCompositeOperation = 'source-over'; fg.fillStyle = `rgba(255,255,255,${fogT * (0.08 + 0.4 * hum)})`; fg.fillRect(0, 0, FW, FH); fogT = 0; }
        fg.globalCompositeOperation = 'destination-out'; fg.strokeStyle = 'rgba(0,0,0,0.5)';
        for (let i = nd - 1; i >= 0; i--) {
          if (dv[i] === 0) {
            // grow in damp air, evaporate when the air is dry
            dr[i] += d * (0.55 * hum * dgrow[i] / (1 + dr[i] * 0.4) - 0.5 * Math.max(0, 0.35 - hum));
            if (dr[i] < 0.3) { killDrop(i); continue; }
            if (dr[i] > dlim[i]) dv[i] = 10;
          } else {
            // stop and go slide, faster when heavy
            const oy = dy[i], ox = dx[i];
            dv[i] = Math.min(dv[i] + d * 140 * dr[i] / 5, 30 + dr[i] * 14);
            if (rnd() < d * 2) dv[i] *= 0.2;
            dy[i] += dv[i] * d; dx[i] += Math.sin(dy[i] * 0.07 + i) * 0.07;
            dr[i] -= d * 0.12;
            fg.lineWidth = dr[i] * 0.8; fg.beginPath(); fg.moveTo(ox - FX, oy - FY); fg.lineTo(dx[i] - FX, dy[i] - FY); fg.stroke();
            if (rnd() < d * 3) addDrop(dx[i] + (rnd() - 0.5), dy[i] - dr[i] - 2, 0.5 + rnd() * 0.5);
            if (dy[i] > GY1 || dr[i] < 1) { killDrop(i); continue; }
          }
        }
        // merge touching drops, conserving volume
        for (let i = 0; i < nd; i++) {
          for (let j = i + 1; j < nd; j++) {
            const ex = dx[j] - dx[i], ey = dy[j] - dy[i], rs = dr[i] + dr[j];
            if (ex * ex + ey * ey < rs * rs * 0.8) {
              const vi = dr[i] ** 3, vj = dr[j] ** 3, s = vi + vj;
              dx[i] = (dx[i] * vi + dx[j] * vj) / s; dy[i] = (dy[i] * vi + dy[j] * vj) / s;
              dr[i] = Math.min(Math.cbrt(s), 6.5); dv[i] = Math.max(dv[i], dv[j]);
              if (dr[i] > dlim[i] && dv[i] === 0) dv[i] = 10;
              killDrop(j); j = i;
            }
          }
        }
        // spray particles fly out, slow and stick as new drops
        for (let i = ns - 1; i >= 0; i--) {
          sl[i] -= d; svx[i] *= 1 - d * 4; svy[i] *= 1 - d * 4;
          sx[i] += svx[i] * d; sy[i] += svy[i] * d;
          if (sl[i] <= 0) { addDrop(sx[i], sy[i], 0.6 + rnd() * 1.6); ns--; sx[i] = sx[ns]; sy[i] = sy[ns]; svx[i] = svx[ns]; svy[i] = svy[ns]; sl[i] = sl[ns]; }
        }

        g.save(); jarPath(); g.clip();
        g.globalAlpha = (0.03 + 0.2 * hum) * (0.35 + 0.65 * light); g.drawImage(fog, FX, FY); g.globalAlpha = 1;
        for (let k = puffs.length - 1; k >= 0; k--) {
          const p = puffs[k]; p.age += d;
          if (p.age > 1.6) { puffs.splice(k, 1); continue; }
          const rr = 20 + p.age * 70, al = 0.35 * (1 - p.age / 1.6);
          const pg = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr);
          pg.addColorStop(0, `rgba(230,244,240,${al})`); pg.addColorStop(1, 'rgba(230,244,240,0)');
          g.fillStyle = pg; g.fillRect(p.x - rr, p.y - rr, rr * 2, rr * 2);
        }
        g.fillStyle = 'rgba(236,246,244,0.8)';
        for (let i = 0; i < ns; i++) g.fillRect(sx[i] - 0.8, sy[i] - 0.8, 1.6, 1.6);
        // drops: dark lens, bright rim below, sharp highlight above
        const hl = 0.45 + 0.5 * light;
        g.fillStyle = 'rgba(8,16,18,0.14)';
        g.beginPath(); for (let i = 0; i < nd; i++) { if (dr[i] < 0.9) continue; g.moveTo(dx[i] + dr[i], dy[i]); g.arc(dx[i], dy[i], dr[i], 0, 6.283); } g.fill();
        g.fillStyle = `rgba(214,240,236,${0.5 * hl})`;
        g.beginPath(); for (let i = 0; i < nd; i++) { const r = dr[i]; if (r < 0.9) { g.moveTo(dx[i] + r, dy[i]); g.arc(dx[i], dy[i], r, 0, 6.283); continue; } g.moveTo(dx[i] + r * 0.9, dy[i] + r * 0.15); g.arc(dx[i], dy[i] + r * 0.15, r * 0.9, 0.1, Math.PI - 0.1); } g.fill();
        g.fillStyle = `rgba(255,250,240,${0.95 * hl})`;
        g.beginPath(); for (let i = 0; i < nd; i++) { const r = dr[i]; if (r < 1.2) continue; g.moveTo(dx[i] - r * 0.05, dy[i] - r * 0.4); g.arc(dx[i] - r * 0.35, dy[i] - r * 0.4, r * 0.32, 0, 6.283); } g.fill();
        // glass reflections
        const rf = g.createLinearGradient(JX0, 0, JX0 + 40, 0);
        rf.addColorStop(0, 'rgba(244,239,230,0)'); rf.addColorStop(0.5, `rgba(244,239,230,${0.08 + 0.1 * light})`); rf.addColorStop(1, 'rgba(244,239,230,0)');
        g.fillStyle = rf; g.fillRect(JX0 + 6, JT, 40, JB - JT - 20);
        const rf2 = g.createLinearGradient(0, JT + 20, 0, JB - 30);
        rf2.addColorStop(0, 'rgba(244,239,230,0)'); rf2.addColorStop(0.4, `rgba(244,239,230,${0.04 + 0.07 * light})`); rf2.addColorStop(1, 'rgba(244,239,230,0)');
        g.fillStyle = rf2; g.fillRect(JX1 - 26, JT + 20, 5, JB - JT - 50);
        g.restore();
        // glass outline and rims
        jarPath(); g.strokeStyle = `rgba(200,235,235,${0.25 + 0.2 * light})`; g.lineWidth = 2.5; g.stroke();
        g.strokeStyle = 'rgba(43,196,230,0.12)'; g.lineWidth = 6; g.beginPath(); g.moveTo(JX0 + 16, JB - 2); g.lineTo(JX1 - 16, JB - 2); g.stroke();
        // cork stopper
        const ck = g.createLinearGradient(0, 34, 0, 70);
        ck.addColorStop(0, '#c99a62'); ck.addColorStop(1, '#7a5532');
        g.fillStyle = ck; g.beginPath(); g.moveTo(NX0 - 6, 36); g.lineTo(NX1 + 6, 36); g.lineTo(NX1 - 2, 70); g.lineTo(NX0 + 2, 70); g.closePath(); g.fill();
        g.fillStyle = 'rgba(60,36,18,0.55)';
        for (let i = 0; i < 26; i++) { const cx = NX0 + 6 + ((i * 53) % 164), cy = 40 + ((i * 29) % 26); g.fillRect(cx, cy, 2 + (i % 3), 1.5); }
        g.fillStyle = 'rgba(255,230,190,0.25)'; g.fillRect(NX0 - 4, 36, NX1 - NX0 + 8, 2);
        if (light < 1) { g.fillStyle = `rgba(6,8,20,${0.4 * (1 - light)})`; g.fillRect(NX0 - 8, 34, NX1 - NX0 + 16, 38); }
        // little hygrometer label on the table
        g.fillStyle = 'rgba(244,239,230,0.55)'; g.font = '600 18px system-ui, sans-serif'; g.textAlign = 'right';
        g.fillText(`humidity ${L.p.hum | 0}%`, 624, 344);
        g.textAlign = 'left'; g.fillStyle = 'rgba(244,239,230,0.5)';
        g.fillText('tap the glass to mist it, tap the snail', 16, 344);
        g.fillText('move inside the jar to bend the ferns', 16, 26);
      };
    },
  });
})();
