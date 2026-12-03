/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground clockwork sky: a brass gear train under the horizon that you crank to drive the sun, moon and stars (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
  /** Angle of gear 2 that meshes with gear 1 (teeth n1, angle a1) along direction phi. */
  const mesh = (phi, a1, n1, n2) => phi + Math.PI + (phi - a1) * n1 / n2 - Math.PI / n2;
  /** Traces a spur gear outline: n teeth, module m, angle a. */
  const gearPath = (g, x, y, n, m, a) => {
    const r = m * n / 2, ra = r + m, rr = r - m * 1.1, pa = TAU / n;
    g.beginPath();
    for (let k = 0; k < n; k++) {
      const b = a + k * pa;
      g.lineTo(x + Math.cos(b - pa * 0.34) * rr, y + Math.sin(b - pa * 0.34) * rr);
      g.lineTo(x + Math.cos(b - pa * 0.16) * ra, y + Math.sin(b - pa * 0.16) * ra);
      g.lineTo(x + Math.cos(b + pa * 0.16) * ra, y + Math.sin(b + pa * 0.16) * ra);
      g.lineTo(x + Math.cos(b + pa * 0.34) * rr, y + Math.sin(b + pa * 0.34) * rr);
    }
    g.closePath();
  };
  /** Draws a see-through brass wheel: tooth outline, rim, spokes and hub. */
  const wheel = (g, x, y, n, m, a, col, spokes) => {
    const r = m * n / 2;
    gearPath(g, x, y, n, m, a);
    g.fillStyle = col; g.globalAlpha = 0.22; g.fill();
    g.globalAlpha = 1; g.strokeStyle = col; g.lineWidth = 1.4; g.stroke();
    if (spokes) {
      const ri = r - m * 2.4;
      g.lineWidth = 2; g.beginPath(); g.arc(x, y, ri, 0, TAU);
      for (let k = 0; k < spokes; k++) { const b = a + k * TAU / spokes; g.moveTo(x, y); g.lineTo(x + Math.cos(b) * ri, y + Math.sin(b) * ri); }
      g.stroke();
    }
    g.fillStyle = C.bg; g.beginPath(); g.arc(x, y, Math.max(3, m * 1.6), 0, TAU); g.fill();
    g.strokeStyle = col; g.lineWidth = 1.5; g.stroke();
  };

  EX.add({
    cat: 'play', id: 'w4gearsky-brass-sky', title: 'Brass clockwork sky you crank', aka: 'clockwork orrery, gear-driven sky, astronomical clock, tellurion, lunar train, sidereal ring, crank planetarium', tool: 'Canvas 2D + exact tooth mesh solve', runs: 'CPU',
    notice: 'Under the horizon a brass gear train turns the sky: the crank pinion drives an idler and a 48 tooth sun wheel, and a 58:58 then 56:58 compound train makes the moon lag one turn in 29 days, so its phase waxes and wanes. The star ring has 366 teeth and gains one turn a year on the sun, and the dial in the corner reads the hour. Drag the crank and let go to flick it, or drag across the sky to swing the sun arm and back-drive every gear.',
    use: 'mechanism explainers, astronomy lessons, steampunk hero sections, playful clocks',
    params: [
      { key: 'speed', label: 'Motor (crank turns per second)', min: 0, max: 1.5, step: 0.05, value: 0.3 },
      { key: 'pinion', label: 'Crank pinion teeth', min: 6, max: 24, step: 2, value: 12 },
      { key: 'stars', label: 'Stars', min: 40, max: 400, step: 10, value: 220 },
    ],
    prompt: 'A brass clockwork sky machine: a hand crank with a {pinion} tooth pinion turns an idler and a 48 tooth sun wheel under the horizon, a compound gear train makes the moon arm lag one turn in 29 days with visible phases, a 366 tooth star ring carries {stars} stars, a 24 hour day and night dial, the motor turning the crank {speed} turns per second, meshing teeth drawn exactly, flat vector style in amber, cream and cyan on a near-black and navy background.',
    controls: [
      { label: 'Flick the crank', fn: L => { if (L.flick) L.flick(); } },
    ],
    setup(stage, L) {
      const g = /** @type {CanvasRenderingContext2D} */ (stage.getContext('2d'));
      stage.style.touchAction = 'none';
      const OX = 320, OY = 236, DOME = 214;
      const NS = 48, NI = 20, MS = 2.4;
      const NA = 58, NB = 58, NC = 56, ND = 58, MM = 1.6, MC = MM * (NA + NB) / (NC + ND);
      const NR = 366, MR = 2 * (DOME - 4) / NR, NQ = 14;
      // Fixed shaft positions.
      const phiI = 0.5, IX = OX + Math.cos(phiI) * (NS + NI) * MS / 2, IY = OY + Math.sin(phiI) * (NS + NI) * MS / 2;
      const phiL = 2.78, LX = OX + Math.cos(phiL) * (NA + NB) * MM / 2, LY = OY + Math.sin(phiL) * (NA + NB) * MM / 2;
      const phiQ = Math.PI, QX = OX + Math.cos(phiQ) * (NR + NQ) * MR / 2, QY = OY + Math.sin(phiQ) * (NR + NQ) * MR / 2;
      const SMAX = 400, sr = new Float32Array(SMAX), sa = new Float32Array(SMAX), ss = new Float32Array(SMAX), sp = new Float32Array(SMAX);
      const rnd = EX.rng(41);
      for (let i = 0; i < SMAX; i++) { sr[i] = 24 + Math.sqrt(rnd()) * (DOME - 34); sa[i] = rnd() * TAU; ss[i] = 0.6 + rnd() * rnd() * 2.2; sp[i] = rnd() * TAU; }
      let S = -2.55, vel = 0, mode = 0, grabA = 0, mx = 0, my = 0, time = 0, lastD = 0.016;
      const S0 = S;
      const moonOff = 1.1;
      L.flick = () => { vel = 30; };
      // Crank pinion centre depends on its tooth count.
      const pinPos = () => { const np = L.p.pinion | 0, d = (NI + np) * MS / 2; return [IX + d, IY, np]; };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y;
        const [px, py] = pinPos();
        if (Math.hypot(x - px, y - py) < 78 && y > OY - 30) { mode = 1; grabA = Math.atan2(y - py, x - px); }
        else if (y < OY && Math.hypot(x - OX, y - OY) < DOME + 10) { mode = 2; grabA = Math.atan2(y - OY, x - OX); }
        else { mode = 1; grabA = Math.atan2(y - py, x - px); }
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); mx = x; my = y; });
      const up = () => { mode = 0; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; lastD = d > 0 ? d : lastD;
        const [PX, PY, NP] = pinPos();
        const ratio = NS / NP;
        if (mode === 1) {
          const a = Math.atan2(my - PY, mx - PX), da = wrap(a - grabA); grabA = a;
          S += da / ratio; vel += (da / lastD - vel) * 0.4;
        } else if (mode === 2) {
          const a = Math.atan2(my - OY, mx - OX), da = wrap(a - grabA); grabA = a;
          S += da; vel += (da * ratio / lastD - vel) * 0.4;
        } else {
          vel += (L.p.speed * TAU - vel) * (1 - Math.exp(-d * 1.2));
          S += vel * d / ratio;
        }
        vel = Math.max(-60, Math.min(60, vel));
        // Gear angles from the exact mesh relation.
        const aS = S;
        const aI = mesh(phiI, aS, NS, NI);
        const aP = mesh(0, aI, NI, NP);
        const aB = mesh(phiL, aS, NA, NB);
        const aD = mesh(phiL + Math.PI, aB, NC, ND);
        const sunA = aS, moonA = aD + moonOff;
        const ringA = S * NR / (NR - 1);
        const aQ = mesh(Math.PI, ringA, NR, NQ);
        const alt = -Math.sin(sunA), day = Math.max(0, Math.min(1, (alt + 0.12) / 0.4));
        // Background and sky dome.
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.save();
        g.beginPath(); g.arc(OX, OY, DOME, Math.PI, TAU); g.closePath(); g.clip();
        g.fillStyle = C.navy; g.fillRect(0, 0, W, OY);
        g.globalAlpha = day * 0.45; g.fillStyle = C.cyan; g.fillRect(0, 0, W, OY);
        const dusk = Math.max(0, 1 - Math.abs(alt) / 0.3) * 0.5;
        if (dusk > 0.01) {
          const gr = g.createRadialGradient(OX + Math.cos(sunA) * 180, OY, 0, OX + Math.cos(sunA) * 180, OY, 220);
          gr.addColorStop(0, C.coral); gr.addColorStop(1, 'rgba(255,90,54,0)');
          g.globalAlpha = dusk; g.fillStyle = gr; g.fillRect(0, 0, W, OY);
        }
        // Stars ride the 366 tooth ring.
        const ns = L.p.stars | 0, night = 1 - day;
        g.fillStyle = C.cream;
        for (let i = 0; i < ns; i++) {
          const a = sa[i] + ringA, x = OX + Math.cos(a) * sr[i], y = OY + Math.sin(a) * sr[i];
          if (y > OY - 2) continue;
          g.globalAlpha = night * (0.45 + 0.4 * Math.sin(time * 3 + sp[i]));
          g.fillRect(x - ss[i] / 2, y - ss[i] / 2, ss[i], ss[i]);
        }
        // Arms, sun and moon.
        const sx = OX + Math.cos(sunA) * 176, sy = OY + Math.sin(sunA) * 176;
        const mxp = OX + Math.cos(moonA) * 132, myp = OY + Math.sin(moonA) * 132;
        g.globalAlpha = 0.85; g.lineCap = 'round';
        g.strokeStyle = C.amber; g.lineWidth = 3; g.beginPath(); g.moveTo(OX, OY); g.lineTo(sx, sy); g.stroke();
        g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.moveTo(OX, OY); g.lineTo(mxp, myp); g.stroke();
        g.globalAlpha = 0.25; g.fillStyle = C.amber; g.beginPath(); g.arc(sx, sy, 30, 0, TAU); g.fill();
        g.globalAlpha = 1; g.beginPath(); g.arc(sx, sy, 17, 0, TAU); g.fill();
        g.strokeStyle = C.coral; g.lineWidth = 2; g.beginPath();
        for (let k = 0; k < 12; k++) { const b = k * TAU / 12 + time * 0.6; g.moveTo(sx + Math.cos(b) * 21, sy + Math.sin(b) * 21); g.lineTo(sx + Math.cos(b) * 26, sy + Math.sin(b) * 26); }
        g.stroke();
        // Moon phase: lit half faces the sun, terminator is an ellipse.
        const psi = ((sunA - moonA) % TAU + TAU) % TAU, cp = Math.cos(psi), MRAD = 13;
        g.save(); g.translate(mxp, myp); g.rotate(Math.atan2(sy - myp, sx - mxp));
        g.fillStyle = C.bg; g.beginPath(); g.arc(0, 0, MRAD, 0, TAU); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.arc(0, 0, MRAD, -Math.PI / 2, Math.PI / 2); g.fill();
        g.fillStyle = cp > 0 ? C.bg : C.cream; g.beginPath(); g.ellipse(0, 0, Math.max(0.01, Math.abs(cp) * MRAD), MRAD, 0, 0, TAU); g.fill();
        g.strokeStyle = C.cream; g.globalAlpha = 0.5; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, MRAD, 0, TAU); g.stroke();
        g.restore();
        g.restore();
        // Star ring rim with 366 teeth and its pinion.
        g.save();
        g.beginPath(); g.rect(0, 0, W, OY + 1); g.clip();
        gearPath(g, OX, OY, NR, MR, ringA);
        g.strokeStyle = C.amber; g.globalAlpha = 0.7; g.lineWidth = 1; g.stroke();
        g.restore();
        // Mechanism bay under the horizon.
        g.save();
        g.beginPath(); g.rect(0, OY, W, H - OY); g.clip();
        g.globalAlpha = 0.5; g.fillStyle = C.navy; g.fillRect(0, OY, W, H - OY);
        g.globalAlpha = 0.08; g.strokeStyle = C.cream; g.lineWidth = 1; g.beginPath();
        for (let x = 0; x < W; x += 24) { g.moveTo(x, OY); g.lineTo(x, H); }
        g.stroke(); g.globalAlpha = 1;
        wheel(g, QX, QY, NQ, MR, aQ, C.amber, 0);
        wheel(g, LX, LY, NB, MM, aB, C.cream, 5);
        wheel(g, OX, OY, NS, MS, aS, C.amber, 6);
        wheel(g, OX, OY, NA, MM, aS + 0.1, C.cream, 5);
        wheel(g, LX, LY, NC, MC, aB + 0.2, C.cyan, 4);
        wheel(g, OX, OY, ND, MC, aD, C.cyan, 4);
        wheel(g, IX, IY, NI, MS, aI, C.amber, 4);
        wheel(g, PX, PY, NP, MS, aP, C.coral, 0);
        g.restore();
        // Horizon plate.
        g.fillStyle = C.amber; g.globalAlpha = 0.9; g.fillRect(OX - DOME - 30, OY - 2, (DOME + 30) * 2, 4); g.globalAlpha = 1;
        // Crank arm and handle.
        const HR = 46, hx = PX + Math.cos(aP) * HR, hy = PY + Math.sin(aP) * HR;
        g.strokeStyle = C.coral; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(PX, PY); g.lineTo(hx, hy); g.stroke();
        g.fillStyle = mode === 1 ? C.cream : C.amber; g.beginPath(); g.arc(hx, hy, 11, 0, TAU); g.fill();
        g.strokeStyle = C.coral; g.lineWidth = 3; g.stroke();
        g.fillStyle = C.coral; g.beginPath(); g.arc(PX, PY, 5, 0, TAU); g.fill();
        // Day and night dial.
        const DX = 62, DY = 70, DR = 40;
        g.fillStyle = C.navy; g.beginPath(); g.arc(DX, DY, DR, 0, TAU); g.fill();
        g.fillStyle = C.amber; g.globalAlpha = 0.35; g.beginPath(); g.arc(DX, DY, DR, Math.PI, TAU); g.closePath(); g.fill();
        g.globalAlpha = 0.8; g.strokeStyle = C.cream; g.lineWidth = 1.2; g.beginPath();
        for (let k = 0; k < 24; k++) { const b = k * TAU / 24, r0 = k % 6 ? DR - 5 : DR - 10; g.moveTo(DX + Math.cos(b) * r0, DY + Math.sin(b) * r0); g.lineTo(DX + Math.cos(b) * DR, DY + Math.sin(b) * DR); }
        g.stroke();
        g.globalAlpha = 1; g.strokeStyle = C.amber; g.lineWidth = 3; g.beginPath(); g.moveTo(DX, DY); g.lineTo(DX + Math.cos(sunA) * (DR - 6), DY + Math.sin(sunA) * (DR - 6)); g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.arc(DX, DY, 4, 0, TAU); g.fill();
        const hrs = (((sunA + Math.PI / 2) / TAU * 24 + 12) % 24 + 24) % 24, hh = Math.floor(hrs), mm = Math.floor((hrs - hh) * 60);
        g.fillStyle = C.cream; g.font = '17px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
        g.fillText((hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm, DX, DY + DR + 6);
        // Readout and hint.
        const dayN = Math.floor((S - S0) / TAU) + 1, age = Math.floor(psi / TAU * 29);
        g.textAlign = 'right'; g.globalAlpha = 0.85; g.font = '17px system-ui, sans-serif';
        g.fillText('day ' + dayN, W - 14, 14);
        g.fillText('moon ' + age + ' days old', W - 14, 36);
        g.fillText(ratio.toFixed(ratio % 1 ? 1 : 0) + ' crank turns a day', W - 14, 58);
        g.globalAlpha = 0.55; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '20px system-ui, sans-serif';
        g.fillText('drag the crank or the sky', 14, 26);
        g.globalAlpha = 1;
      };
    },
  });
})();
