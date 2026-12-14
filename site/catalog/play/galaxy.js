/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground galaxy toys: a spiral galaxy built from thousands of stars on tilted elliptical orbits that you spin and tilt, and a star disk with a rotation curve chart that shows the dark matter halo (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4galaxy-ellipse-spiral', title: 'Spiral galaxy from turning ellipses', aka: 'density wave theory, Lin-Shu spiral, Kalnajs ellipses, kinematic spiral arms, nested orbits galaxy',
    tool: 'Canvas 2D + kinematic orbit model', runs: 'CPU',
    notice: 'Thousands of stars circle a bright core, yet the spiral arms stay put. Each star rides an elliptical orbit, and every orbit is turned a little more than the one inside it, so stars crowd where the ellipses touch and that crowding is the arm. Drag sideways to spin the galaxy, drag up or down to tilt it, and click Show orbits to see the ellipses.',
    use: 'astronomy explainers, space hero sections, emergent pattern demos',
    params: [
      { key: 'arms', label: 'Arms', min: 1, max: 5, step: 1, value: 2 },
      { key: 'twist', label: 'Twist', min: 0, max: 8, step: 0.1, value: 2.6 },
      { key: 'ecc', label: 'Orbit stretch', min: 0, max: 0.45, step: 0.01, value: 0.3 },
      { key: 'stars', label: 'Stars', min: 500, max: 4000, step: 100, value: 3600 },
    ],
    prompt: 'A spiral galaxy of {stars} glowing stars on a dark background, each star on an elliptical orbit with stretch {ecc}, each orbit rotated a little more than the one inside it with twist {twist}, so {arms} spiral arms appear where the orbits crowd together, warm amber core, cyan and violet outer stars, slowly rotating and tilted in 3D',
    controls: [{ label: 'Show orbits', fn: L => { L.state.orbits = !L.state.orbits; } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 4000, R = 135;
      const ra = new Float32Array(MAX), th = new Float32Array(MAX), zz = new Float32Array(MAX), sz = new Float32Array(MAX);
      const rng = EX.rng(7);
      for (let i = 0; i < MAX; i++) {
        const u = rng();
        ra[i] = 8 + R * Math.pow(u, 1.15);
        th[i] = rng() * Math.PI * 2;
        zz[i] = (rng() - 0.5) * (rng() - 0.5) * 30 * Math.exp(-ra[i] / 60);
        sz[i] = rng() < 0.06 ? 2 : 1.2;
      }
      const cols = [C.amber, C.cream, C.cyan, C.violet];
      L.state = { orbits: false };
      let spin = 0, spinV = 0.12, tilt = 1.05, down = false, lx = 0, ly = 0, pat = 0, time = 0;
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); lx = x; ly = y; down = true; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => {
        if (!down) return;
        const [x, y] = at(stage, e);
        spinV = spinV * 0.5 + (x - lx) * 0.25;
        spin += (x - lx) * 0.012;
        tilt = Math.max(0, Math.min(1.45, tilt + (y - ly) * 0.008));
        lx = x; ly = y;
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const cx = W / 2, cy = H / 2 - 8;
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const p = L.p, m = p.arms | 0, tw = p.twist, ec = p.ecc, n = p.stars | 0;
        if (!down) { spinV += (0.12 - spinV) * Math.min(1, d * 0.8); spin += spinV * d; }
        pat += d * 0.08;
        const cs = Math.cos(spin), sn = Math.sin(spin), ct = Math.cos(tilt), st = Math.sin(tilt);
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const core = g.createRadialGradient(cx, cy, 0, cx, cy, 70);
        core.addColorStop(0, 'rgba(255,214,150,0.55)'); core.addColorStop(1, 'rgba(255,214,150,0)');
        g.save(); g.translate(cx, cy); g.scale(1, Math.max(0.15, ct)); g.translate(-cx, -cy);
        g.fillStyle = core; g.fillRect(cx - 80, cy - 80, 160, 160); g.restore();
        g.globalCompositeOperation = 'lighter';
        for (let c = 0; c < 4; c++) {
          g.fillStyle = cols[c]; g.globalAlpha = c === 0 ? 0.85 : 0.7;
          for (let i = c; i < n; i += 4) {
            const a = ra[i];
            if ((c === 0) !== (a < 45) && c < 2) continue;
            const phi = tw * a / R + pat;
            th[i] += d * 9 / Math.sqrt(a);
            const ang = th[i];
            const r = a * (1 - ec * Math.cos(m * (ang - phi)));
            const x = r * Math.cos(ang), y = r * Math.sin(ang);
            const xr = x * cs - y * sn, yr = x * sn + y * cs;
            const s = sz[i];
            g.fillRect(cx + xr * 1.35 - s / 2, cy + (yr * ct - zz[i] * st) * 1.1 - s / 2, s, s);
          }
        }
        if (L.state.orbits) {
          g.globalAlpha = 0.35; g.strokeStyle = C.coral; g.lineWidth = 1;
          for (let k = 1; k <= 9; k++) {
            const a = 10 + k * 15, phi = tw * a / R + pat;
            g.beginPath();
            for (let s = 0; s <= 72; s++) {
              const ang = s / 72 * Math.PI * 2, r = a * (1 - ec * Math.cos(m * (ang - phi)));
              const x = r * Math.cos(ang), y = r * Math.sin(ang), xr = x * cs - y * sn, yr = x * sn + y * cs;
              const X = cx + xr * 1.35, Y = cy + yr * ct * 1.1;
              if (s) g.lineTo(X, Y); else g.moveTo(X, Y);
            }
            g.stroke();
          }
        }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        hint(g, 'drag to spin and tilt the galaxy');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4galaxy-dark-halo', title: 'Dark matter rotation curve', aka: 'galaxy rotation curve, dark matter halo, flat rotation curve, Keplerian falloff, differential rotation winding',
    tool: 'Canvas 2D + circular orbit speeds', runs: 'CPU',
    notice: 'A face-on disk of stars turns, and the chart on the right plots orbit speed against distance from the core. Visible mass alone makes the outer stars crawl, like planets around a sun; the dark halo slider adds unseen mass that keeps the curve flat, as real galaxies show. Click or drag on the disk to drop a straight spoke of coral stars and watch the uneven speeds wind it into a spiral.',
    use: 'astronomy and physics explainers, science museum screens, data storytelling',
    params: [
      { key: 'halo', label: 'Dark halo', min: 0, max: 1, step: 0.05, value: 0.7 },
      { key: 'speed', label: 'Time speed', min: 0.2, max: 3, step: 0.1, value: 1 },
      { key: 'stars', label: 'Stars', min: 300, max: 2500, step: 100, value: 1600 },
    ],
    prompt: 'A face-on disk galaxy of {stars} stars turning at time speed {speed}, a dark matter halo of strength {halo} keeping the outer orbit speeds flat, a side chart of orbit speed against radius with the visible-mass curve falling off, coral spokes of tracer stars winding into spirals, dark background, cream and cyan stars',
    controls: [{ label: 'Drop spoke', fn: L => L.state.spoke(150 + 70 * Math.random(), 180 + 40 * (Math.random() - 0.5)) }, { label: 'Clear spokes', fn: L => { L.state.clear(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 2500, TR = 240, CX = 220, CY = 180, R = 150;
      const ra = new Float32Array(MAX), th = new Float32Array(MAX), tr = new Float32Array(TR), tt = new Float32Array(TR);
      const rng = EX.rng(11);
      for (let i = 0; i < MAX; i++) { ra[i] = 6 + R * Math.pow(rng(), 0.75); th[i] = rng() * 6.283; }
      let nt = 0, down = false, lastDrop = 0, time = 0;
      const vel = (r, halo) => {
        const x = r / 25, mvis = 1 - (1 + x) * Math.exp(-x);
        const vv = Math.sqrt(303000 * mvis / Math.max(r, 1));
        const vh = 72 * halo * r / Math.sqrt(r * r + 900);
        return Math.sqrt(vv * vv + vh * vh);
      };
      const spoke = (x, y) => {
        const dx = x - CX, dy = y - CY, len = Math.min(R, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
        if (len < 20) return;
        for (let k = 0; k < 24; k++) { const j = nt % TR; tr[j] = 8 + (len - 8) * k / 23; tt[j] = a; nt++; }
      };
      L.state = { spoke, clear: () => { nt = 0; } };
      spoke(CX + 140, CY);
      const drop = e => { const [x, y] = at(stage, e); if (time - lastDrop > 0.25) { spoke(x, y); lastDrop = time; } };
      stage.addEventListener('pointerdown', e => { down = true; stage.setPointerCapture(e.pointerId); lastDrop = -1; drop(e); });
      stage.addEventListener('pointermove', e => { if (down) drop(e); });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const PX = 420, PY = 60, PW = 200, PH = 210;
      return (t, dt) => {
        const d = Math.min(dt, 0.05) * L.p.speed;
        time += Math.min(dt, 0.05);
        const halo = L.p.halo, n = L.p.stars | 0;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const core = g.createRadialGradient(CX, CY, 0, CX, CY, 45);
        core.addColorStop(0, 'rgba(255,214,150,0.6)'); core.addColorStop(1, 'rgba(255,214,150,0)');
        g.fillStyle = core; g.fillRect(CX - 50, CY - 50, 100, 100);
        g.fillStyle = C.cream; g.globalAlpha = 0.75;
        for (let i = 0; i < n; i++) {
          const r = ra[i]; th[i] += d * vel(r, halo) / r;
          g.fillRect(CX + r * Math.cos(th[i]) - 0.7, CY + r * Math.sin(th[i]) - 0.7, 1.4, 1.4);
        }
        g.globalAlpha = 1; g.fillStyle = C.coral;
        const m = Math.min(nt, TR);
        for (let j = 0; j < m; j++) {
          const r = tr[j]; tt[j] += d * vel(r, halo) / r;
          g.beginPath(); g.arc(CX + r * Math.cos(tt[j]), CY + r * Math.sin(tt[j]), 2.6, 0, 7); g.fill();
        }
        g.globalAlpha = 0.8; g.strokeStyle = C.cream; g.lineWidth = 1;
        g.beginPath(); g.moveTo(PX, PY); g.lineTo(PX, PY + PH); g.lineTo(PX + PW, PY + PH); g.stroke();
        const plot = (col, h, w) => {
          g.strokeStyle = col; g.lineWidth = w; g.beginPath();
          for (let s = 0; s <= 50; s++) { const r = 2 + s / 50 * R, X = PX + s / 50 * PW, Y = PY + PH - vel(r, h) / 110 * PH; if (s) g.lineTo(X, Y); else g.moveTo(X, Y); }
          g.stroke();
        };
        g.globalAlpha = 0.6; plot(C.violet, 0, 1.5);
        g.globalAlpha = 1; plot(C.cyan, halo, 2.5);
        g.font = '15px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillStyle = C.cyan; g.fillText('with halo', PX + 8, PY - 8);
        g.fillStyle = C.violet; g.fillText('stars only', PX + 100, PY - 8);
        g.fillStyle = C.cream; g.globalAlpha = 0.6; g.textAlign = 'right'; g.fillText('radius', PX + PW, PY + PH + 20);
        g.save(); g.translate(PX - 8, PY + PH / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('speed', 0, 0); g.restore();
        g.globalAlpha = 1;
        hint(g, 'click or drag to drop spokes');
      };
    },
  });
})();
