/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground tightrope act: a walker with a long balance pole crosses a sagging rope while you blow wind at them (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 12); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4walker-tightrope', title: 'Tightrope walker in the wind', aka: 'high wire act, balance pole, inverted pendulum balance, funambulist, wind gust toy, safety net bounce',
    tool: 'Canvas 2D + inverted pendulum with a saturating balance controller', runs: 'CPU',
    notice: 'A walker crosses a rope that dips under their weight, leaning and swinging a long pole to stay upright. The body is an inverted pendulum and the pole is a balance controller with limited strength, so a long pole makes the fall slower and a strong push beats it. Drag sideways to blow wind, or tap near the walker to nudge them; if they fall they bounce in the net and climb back up.',
    use: 'game feel prototypes, physics explainers, playful loading screens',
    params: [
      { key: 'pole', label: 'Pole length', min: 60, max: 220, step: 5, value: 150 },
      { key: 'gusts', label: 'Gusts', min: 0, max: 1, step: 0.05, value: 0.35 },
      { key: 'slack', label: 'Rope slack', min: 0, max: 1, step: 0.05, value: 0.5 },
      { key: 'speed', label: 'Walk speed', min: 0, max: 80, step: 1, value: 34 },
    ],
    prompt: 'A tightrope walker holding a balance pole {pole} pixels long, crossing a rope with slack {slack} that dips under their weight, gusts of wind at strength {gusts} making them lean and wobble, walking at {speed} pixels per second, a safety net below that they bounce into and climb back from, flat vector style in cream, coral and amber on a near-black background.',
    controls: [{ label: 'Big gust', fn: L => { if (L.gust) L.gust(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const X0 = 46, X1 = 594, Y0 = 132, NETY = 314, NS = 70;
      const sx = new Float32Array(NS), sy = new Float32Array(NS), sl = new Float32Array(NS);
      const rng = EX.rng(7);
      for (let i = 0; i < NS; i++) { sx[i] = rng() * W; sy[i] = 20 + rng() * 300; sl[i] = 0.5 + rng(); }
      let time = 0, wx = 200, dir = 1, ph = 0, th = 0.05, om = 0, u = 0;
      let dip = 0, dipV = 0, net = 0, netV = 0, netX = W / 2, kick = 0, falls = 0;
      let state = 0, fx = 0, fy = 0, fvx = 0, fvy = 0, spin = 0, fang = 0, timer = 0;
      let down = false, lastX = 0, downX = 0, downY = 0, moved = 0;
      L.gust = () => { kick = (rng() < 0.5 ? -1 : 1) * 7; };
      const natSag = () => 6 + 30 * L.p.slack;
      const ropeY = x => {
        const uu = (x - X0) / (X1 - X0), base = Y0 + 4 * natSag() * uu * (1 - uu);
        const tri = x < wx ? (x - X0) / (wx - X0) : (X1 - x) / (X1 - wx);
        return base + dip * Math.max(0, tri);
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); down = true; lastX = x; downX = x; downY = y; moved = 0;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        const [x] = at(stage, e);
        if (down) { const dx = x - lastX; kick = Math.max(-6, Math.min(6, kick + dx * 0.05)); moved += Math.abs(dx); }
        lastX = x;
      });
      const up = () => {
        if (down && moved < 6 && state === 0) {
          const fyy = ropeY(wx);
          if (Math.abs(downX - wx) < 120 && downY > fyy - 140 && downY < fyy + 60) om += (wx > downX ? 1 : -1) * 0.9;
        }
        down = false;
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      const figure = (x, y, ang, step, pole, poleAng, climb) => {
        g.save(); g.translate(x, y); g.rotate(ang);
        g.lineCap = 'round'; g.lineJoin = 'round';
        const s = Math.sin(step);
        g.strokeStyle = C.cream; g.lineWidth = 4;
        g.beginPath();
        if (climb) { g.moveTo(-4, 0 + 6 * s); g.lineTo(0, -32); g.lineTo(4, -6 * s); }
        else { g.moveTo(-6 * s, 0); g.lineTo(-2 * s, -16); g.lineTo(0, -32); g.lineTo(2 * s, -16); g.lineTo(6 * s, 0); }
        g.stroke();
        g.strokeStyle = C.coral; g.lineWidth = 9;
        g.beginPath(); g.moveTo(0, -32); g.lineTo(0, -58); g.stroke();
        g.fillStyle = C.cream; g.beginPath(); g.arc(0, -70, 8, 0, Math.PI * 2); g.fill();
        g.fillStyle = C.amber; g.fillRect(-7, -82, 14, 4); g.fillRect(-4, -89, 8, 7);
        if (pole > 0) {
          g.save(); g.translate(0, -48); g.rotate(poleAng);
          g.strokeStyle = C.cream; g.lineWidth = 3;
          g.beginPath(); g.moveTo(0, -10); g.lineTo(-16, 0); g.moveTo(0, -10); g.lineTo(16, 0); g.stroke();
          g.strokeStyle = C.amber; g.lineWidth = 3;
          g.beginPath(); g.moveTo(-pole / 2, 4); g.quadraticCurveTo(0, -4, pole / 2, 4); g.stroke();
          g.fillStyle = C.amber; g.beginPath(); g.arc(-pole / 2, 5, 4.5, 0, Math.PI * 2); g.arc(pole / 2, 5, 4.5, 0, Math.PI * 2); g.fill();
          g.restore();
        } else {
          g.strokeStyle = C.cream; g.lineWidth = 3;
          g.beginPath(); g.moveTo(0, -54); g.lineTo(-8, -82 - 4 * s); g.moveTo(0, -54); g.lineTo(8, -82 + 4 * s); g.stroke();
        }
        g.restore();
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const P = L.p.pole;
        const G = 900 / (60 + P);
        const gust = L.p.gusts * 2.6 * (EX.noise(time * 0.45, 4.2) * 2 - 1);
        kick *= Math.exp(-1.3 * d);
        const wind = gust + kick;
        const SUB = 4, h = d / SUB;
        for (let k = 0; k < SUB; k++) {
          if (state === 0) {
            u = Math.max(-0.8 * G - 2, Math.min(0.8 * G + 2, (2.2 * G + 4) * th + 3.4 * om));
            const torque = G * Math.sin(th) - u + wind * 2.4 / (1 + P / 110) + dipV * 0.002 * Math.sin(ph);
            om += torque * h; th += om * h;
            if (Math.abs(th) > 1.05) {
              state = 1; falls++;
              fx = wx + Math.sin(th) * 40; fy = ropeY(wx) - Math.cos(th) * 40;
              fvx = Math.sin(th) * 80 + wind * 20; fvy = -40; spin = om * 1.2; fang = th;
            }
          }
          const target = state === 0 ? (18 + 70 * L.p.slack) * 4 * ((wx - X0) / (X1 - X0)) * (1 - (wx - X0) / (X1 - X0)) * (1 + 0.06 * Math.abs(Math.sin(ph))) : 0;
          dipV += (-(dip - target) * 160 - dipV * 3) * h; dip += dipV * h;
          netV += (-net * 120 - netV * 4) * h; net += netV * h;
        }
        if (state === 0) {
          const v = L.p.speed * Math.max(0, 1 - Math.abs(th) * 2.2);
          wx += dir * v * d; ph += v * d / 9;
          if (wx > X1 - 60) { wx = X1 - 60; dir = -1; }
          if (wx < X0 + 60) { wx = X0 + 60; dir = 1; }
        } else if (state === 1) {
          fvy += 900 * d; fvx += wind * 30 * d; fx += fvx * d; fy += fvy * d; fang += spin * d;
          fx = Math.max(X0 + 20, Math.min(X1 - 20, fx));
          const nyy = NETY + net;
          if (fy > nyy - 14 && fvy > 0) {
            netX = fx; netV += fvy * 0.5; fy = nyy - 14; fvy *= -0.42; fvx *= 0.6; spin *= 0.5;
            if (Math.abs(fvy) < 90) { state = 2; timer = 0; }
          }
        } else if (state === 2) {
          timer += d; fang *= Math.exp(-6 * d); fy = NETY + net - 14;
          if (timer > 0.8) { state = 3; timer = 0; wx = Math.max(X0 + 60, Math.min(X1 - 60, fx)); }
        } else if (state === 3) {
          timer += d;
          if (timer > 2.2) { state = 0; th = 0; om = 0; kick *= 0.2; }
        }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // wind streaks
        const wa = Math.min(1, Math.abs(wind) / 3);
        g.strokeStyle = C.cyan; g.lineWidth = 1.5;
        for (let i = 0; i < NS; i++) {
          sx[i] += (wind * 90 * sl[i] + 6) * d;
          if (sx[i] > W + 40) { sx[i] = -40; sy[i] = 20 + rng() * 300; }
          if (sx[i] < -40) { sx[i] = W + 40; sy[i] = 20 + rng() * 300; }
          g.globalAlpha = 0.08 + 0.5 * wa * sl[i] * 0.6;
          g.beginPath(); g.moveTo(sx[i], sy[i]); g.lineTo(sx[i] - wind * 9 * sl[i] - 3, sy[i] + Math.sin(time * 3 + i) * 1.5); g.stroke();
        }
        g.globalAlpha = 1;
        // towers
        g.fillStyle = C.navy;
        g.fillRect(X0 - 8, Y0 - 6, 10, H - Y0 + 6); g.fillRect(X1 - 2, Y0 - 6, 10, H - Y0 + 6);
        g.fillStyle = C.violet; g.fillRect(X0 - 30, Y0 - 2, 34, 6); g.fillRect(X1 - 4, Y0 - 2, 34, 6);
        // net
        g.strokeStyle = C.violet; g.lineWidth = 1.2; g.globalAlpha = 0.7;
        const netAt = x => NETY + net * Math.max(0, 1 - Math.abs(x - netX) / 220) + 4 * Math.sin((x - X0) / (X1 - X0) * Math.PI);
        g.beginPath();
        for (let x = X0; x <= X1; x += 12) { const y = netAt(x); if (x === X0) g.moveTo(x, y); else g.lineTo(x, y); }
        g.stroke();
        g.beginPath();
        for (let x = X0; x < X1; x += 24) { g.moveTo(x, netAt(x)); g.lineTo(x + 12, netAt(x + 12) + 16); g.lineTo(x + 24, netAt(x + 24)); }
        g.stroke();
        g.globalAlpha = 1;
        // rope
        g.strokeStyle = C.cream; g.lineWidth = 2.5;
        g.beginPath();
        for (let x = X0; x <= X1; x += 6) { const y = ropeY(x); if (x === X0) g.moveTo(x, y); else g.lineTo(x, y); }
        g.lineTo(X1, ropeY(X1));
        g.stroke();
        // walker
        if (state === 0) {
          const fyy = ropeY(wx);
          figure(wx, fyy, th, ph, P, -th * 1.15 - u * 0.05, false);
        } else if (state === 1 || state === 2) {
          g.save(); g.translate(fx, fy); g.rotate(fang); g.translate(0, 40); figure(0, 0, 0, time * 12, 0, 0, false); g.restore();
        } else {
          const k = Math.min(1, timer / 2.2);
          const top = ropeY(wx), hang = top + 82, m = Math.max(0, (k - 0.8) / 0.2);
          const y = k < 0.8 ? NETY + 26 + (hang - NETY - 26) * (k / 0.8) : hang + (top - hang) * m * m * (3 - 2 * m);
          g.strokeStyle = C.amber; g.lineWidth = 2;
          g.beginPath(); g.moveTo(wx, top); g.lineTo(wx, NETY + net); g.stroke();
          figure(wx, y, 0, time * 9, 0, 0, true);
          if (k > 0.85) { g.globalAlpha = (k - 0.85) / 0.15; g.strokeStyle = C.amber; g.lineWidth = 3; g.beginPath(); g.moveTo(wx - P / 2, top - 44); g.lineTo(wx + P / 2, top - 44); g.stroke(); g.globalAlpha = 1; }
        }
        // wind meter
        g.strokeStyle = C.cyan; g.fillStyle = C.cyan; g.lineWidth = 3; g.globalAlpha = 0.85;
        const mx = W / 2, mL = wind * 26;
        g.beginPath(); g.moveTo(mx, 26); g.lineTo(mx + mL, 26); g.stroke();
        if (Math.abs(mL) > 4) { const sg = Math.sign(mL); g.beginPath(); g.moveTo(mx + mL + sg * 8, 26); g.lineTo(mx + mL, 20); g.lineTo(mx + mL, 32); g.fill(); }
        g.globalAlpha = 0.6; g.fillStyle = C.cream; g.font = '14px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('wind', mx, 52);
        g.textAlign = 'right'; g.fillText('falls ' + falls, W - 14, 26);
        g.globalAlpha = 1;
        hint(g, 'drag sideways to blow wind, tap the walker to nudge');
      };
    },
  });
})();
