/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground gyroscope in gimbal rings: spin it up by dragging, tap to push it, and watch it precess and nutate (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4gyro-gimbal', title: 'Gyroscope in gimbal rings', aka: 'gimbal gyroscope, heavy symmetric top, precession, nutation loops, gyroscopic stability, Euler angles',
    tool: 'Canvas 2D + Euler angle top equations', runs: 'CPU',
    notice: 'A spinning rotor sits in two gimbal rings with a weight on one end of its axle, and a glowing trace follows the tip of the axle. The heavy symmetric top equations turn the pull of gravity into a slow sideways precession with small nutation loops, and as the spin decays the loops grow until the rotor droops onto its stop. Drag across the stage to spin the rotor up, and tap to push the axle; with enough spin it circles instead of falling.',
    use: 'physics explainers, science museum kiosks, playful hero sections',
    params: [
      { key: 'weight', label: 'Axle weight', min: 0, max: 20, step: 0.5, value: 8 },
      { key: 'friction', label: 'Spin friction', min: 0, max: 0.3, step: 0.01, value: 0.05 },
      { key: 'trail', label: 'Trace length (s)', min: 0, max: 6, step: 0.5, value: 3 },
    ],
    prompt: 'A gyroscope in two gimbal rings drawn as a pseudo 3D wireframe with depth shading, an axle weight of {weight} pulling one end down so the spinning rotor precesses and nutates instead of falling, spin friction {friction} so the loops slowly grow, a {trail} second glowing trace of the axle tip drawing looping cusps, cream, amber, coral and cyan lines on a near-black background.',
    controls: [
      { label: 'Spin up', fn: L => { if (L.spin) L.spin(); } },
      { label: 'Push', fn: L => { if (L.push) L.push(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const I1 = 4, I3 = 1.6, WMAX = 45, TMIN = 0.22, TMAX = 2.45;
      const R1 = 118, R2 = 98, RR = 64, CX = 300, CY = 160;
      const cyaw = Math.cos(0.55), syaw = Math.sin(0.55), cp = Math.cos(0.32), sp = Math.sin(0.32);
      let th = 1.15, ph = 0, ps = 0, thd = 0.9, phd = 0, w3 = 32, rest = 0, lift = 0, idle = 0;
      let down = false, sx = 0, sy = 0, lx = 0, ly = 0, travel = 0, downT = 0, time = 0, flash = 0;
      const TN = 400;
      const tx = new Float32Array(TN), ty = new Float32Array(TN), td = new Float32Array(TN);
      let thead = 0, tcount = 0;
      const ripples = new Float32Array(3 * 6);
      let rip = 0;
      // Projection output (screen x, screen y, depth -1..1).
      let qx = 0, qy = 0, qd = 0;
      const proj = (X, Y, Z) => {
        const x1 = X * cyaw - Y * syaw, y1 = X * syaw + Y * cyaw;
        qx = CX + x1; qy = CY - (Z * cp + y1 * sp); qd = (-y1 * cp + Z * sp) / R1;
      };
      const seg = (x0, y0, x1, y1, dep, col, w) => {
        const k = Math.max(0, Math.min(1, (dep + 1) / 2));
        g.globalAlpha = 0.22 + 0.78 * k; g.strokeStyle = col; g.lineWidth = w * (0.55 + 0.7 * k);
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      };
      // Circle of radius R around centre (ox, oy, oz) in the plane spanned by unit vectors u and v.
      const ring = (ox, oy, oz, ux, uy, uz, vx, vy, vz, R, col, w) => {
        const n = 56;
        proj(ox + ux * R, oy + uy * R, oz + uz * R);
        let px = qx, py = qy, pd = qd;
        for (let i = 1; i <= n; i++) {
          const a = i / n * Math.PI * 2, c = Math.cos(a) * R, s = Math.sin(a) * R;
          proj(ox + ux * c + vx * s, oy + uy * c + vy * s, oz + uz * c + vz * s);
          seg(px, py, qx, qy, (pd + qd) / 2, col, w);
          px = qx; py = qy; pd = qd;
        }
      };
      const dot = (X, Y, Z, r, col) => {
        proj(X, Y, Z);
        const k = Math.max(0, Math.min(1, (qd + 1) / 2));
        g.globalAlpha = 0.4 + 0.6 * k; g.fillStyle = col;
        g.beginPath(); g.arc(qx, qy, r * (0.75 + 0.4 * k), 0, Math.PI * 2); g.fill();
      };
      const push = (dx, dy) => { thd += 2.4 * dy; phd += 1.4 * dx; lift = 0; rest = 0; };
      L.spin = () => { w3 = WMAX; flash = 1; rest = 0; };
      L.push = () => push(0.3, 1);
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e);
        down = true; sx = lx = x; sy = ly = y; travel = 0; downT = time; idle = 0;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        if (!down) return;
        const [x, y] = at(stage, e);
        const l = Math.hypot(x - lx, y - ly);
        travel += l; lx = x; ly = y; idle = 0;
        if (travel > 10) { w3 = Math.min(WMAX, w3 + l * 0.05); flash = Math.min(1, flash + l * 0.01); rest = 0; if (lift <= 0 && th > TMAX - 0.05) lift = 1.2; }
      });
      const up = () => {
        if (!down) return;
        down = false;
        if (travel < 10 && time - downT < 0.5) {
          proj(0, 0, 0);
          const dx = sx - qx, dy = sy - qy, l = Math.hypot(dx, dy) || 1;
          push(dx / l, -dy / l < 0 ? 1 : -0.6);
          ripples[rip * 3] = sx; ripples[rip * 3 + 1] = sy; ripples[rip * 3 + 2] = 1; rip = (rip + 1) % 6;
        }
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      const step = h => {
        const mgl = L.p.weight, s = Math.sin(th), c = Math.cos(th);
        const thdd = (I1 * phd * phd * s * c - I3 * w3 * phd * s + mgl * s) / I1;
        const phdd = thd * (I3 * w3 - 2 * I1 * phd * c) / (I1 * s);
        thd += thdd * h; phd += phdd * h;
        th += thd * h; ph += phd * h; ps += (w3 - phd * c) * h;
        if (th < TMIN) { th = TMIN; thd = Math.abs(thd) * 0.35; }
        if (th > TMAX) { th = TMAX; thd = -Math.abs(thd) * 0.35; phd *= 0.9; }
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; idle += d;
        const f = L.p.friction;
        w3 *= Math.exp(-f * d);
        const damp = Math.exp(-(0.08 + f) * d);
        thd *= damp; phd *= Math.exp(-0.02 * d);
        if (lift > 0) {
          lift -= d;
          const k = Math.min(1, 3 * d);
          th += (1.15 - th) * k; thd *= 0.8; phd *= 0.9; w3 += (38 - w3) * k;
          if (lift <= 0) thd = 0.8;
        } else {
          const n = 10, h = d / n;
          for (let i = 0; i < n; i++) step(h);
        }
        if (th > TMAX - 0.03 && w3 < 8) rest += d; else rest = 0;
        if (rest > 2.2 && !down) { lift = 1.4; rest = 0; }
        if (idle > 9 && lift <= 0) { push(Math.sin(time), 1); idle = 0; }
        flash = Math.max(0, flash - d * 1.5);

        const s = Math.sin(th), c = Math.cos(th), sf = Math.sin(ph), cf = Math.cos(ph);
        const ax = s * cf, ay = s * sf, az = c;
        const px0 = -sf, py0 = cf;
        const bx = -c * cf, by = -c * sf, bz = s;

        // Tip trace.
        proj(ax * (R2 + 14), ay * (R2 + 14), az * (R2 + 14));
        tx[thead] = qx; ty[thead] = qy; td[thead] = qd; thead = (thead + 1) % TN; tcount = Math.min(TN, tcount + 1);

        g.globalAlpha = 1; g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.lineCap = 'round';

        // Stand.
        const zb = -R1 - 24;
        ring(0, 0, zb, 1, 0, 0, 0, 1, 0, 64, C.navy, 3);
        ring(0, 0, zb, 1, 0, 0, 0, 1, 0, 40, C.navy, 2);
        proj(0, 0, zb); const bxs = qx, bys = qy;
        proj(0, 0, -R1); seg(bxs, bys, qx, qy, 0.2, C.violet, 5);
        proj(0, 0, R1 + 16); const tpx = qx, tpy = qy;
        proj(0, 0, R1); seg(tpx, tpy, qx, qy, 0.6, C.violet, 3);

        // Outer gimbal (turns about the vertical axis) and inner gimbal (turns about the pivot axis).
        ring(0, 0, 0, px0, py0, 0, 0, 0, 1, R1, C.cyan, 3.2);
        ring(0, 0, 0, px0, py0, 0, ax, ay, az, R2, C.violet, 3);
        dot(0, 0, R1, 5, C.cream); dot(0, 0, -R1, 5, C.cream);
        dot(px0 * R1, py0 * R1, 0, 5, C.cyan); dot(-px0 * R1, -py0 * R1, 0, 5, C.cyan);

        // Rotor disc.
        const spd = Math.min(1, w3 / WMAX);
        g.globalAlpha = 0.08 + 0.18 * spd; g.fillStyle = C.amber;
        g.beginPath();
        for (let i = 0; i <= 40; i++) {
          const a = i / 40 * Math.PI * 2, cc = Math.cos(a) * RR, ss = Math.sin(a) * RR;
          proj(px0 * cc + bx * ss, py0 * cc + by * ss, bz * ss);
          if (i) g.lineTo(qx, qy); else g.moveTo(qx, qy);
        }
        g.fill();
        ring(ax * 5, ay * 5, az * 5, px0, py0, 0, bx, by, bz, RR, C.amber, 2.4);
        ring(-ax * 5, -ay * 5, -az * 5, px0, py0, 0, bx, by, bz, RR, C.amber, 2.4);
        const spokes = 6, blur = Math.min(0.9, Math.abs(w3) * d / 0.6);
        proj(0, 0, 0); const ox = qx, oy = qy;
        for (let k = 0; k < spokes; k++) {
          const a = ps + k * Math.PI * 2 / spokes, cc = Math.cos(a) * RR, ss = Math.sin(a) * RR;
          proj(px0 * cc + bx * ss, py0 * cc + by * ss, bz * ss);
          seg(ox, oy, qx, qy, qd, k ? C.coral : C.cream, 2.6 * (1 - blur * 0.6));
        }

        // Axle and end weight.
        proj(-ax * (R2 + 8), -ay * (R2 + 8), -az * (R2 + 8)); const a0x = qx, a0y = qy, a0d = qd;
        proj(ax * (R2 + 14), ay * (R2 + 14), az * (R2 + 14));
        seg(a0x, a0y, qx, qy, (a0d + qd) / 2, C.cream, 3);
        dot(ax * (R2 + 14), ay * (R2 + 14), az * (R2 + 14), 5 + L.p.weight * 0.45, C.coral);

        // Trace of the axle tip.
        const tn = Math.min(tcount, Math.round(L.p.trail * 60));
        g.lineWidth = 2; g.strokeStyle = C.green;
        for (let i = 1; i < tn; i++) {
          const a = (thead - i + TN) % TN, b = (thead - i - 1 + TN) % TN;
          g.globalAlpha = (1 - i / tn) * (0.35 + 0.5 * Math.max(0, Math.min(1, (td[a] + 1) / 2)));
          g.beginPath(); g.moveTo(tx[a], ty[a]); g.lineTo(tx[b], ty[b]); g.stroke();
        }

        // Tap ripples.
        for (let i = 0; i < 6; i++) {
          const k = ripples[i * 3 + 2];
          if (k <= 0) continue;
          ripples[i * 3 + 2] = Math.max(0, k - d * 2);
          g.globalAlpha = k * 0.8; g.strokeStyle = C.coral; g.lineWidth = 2;
          g.beginPath(); g.arc(ripples[i * 3], ripples[i * 3 + 1], 8 + (1 - k) * 40, 0, Math.PI * 2); g.stroke();
        }

        // Spin meter.
        const mx = 596, my0 = 52, mh = 230;
        g.globalAlpha = 0.25; g.fillStyle = C.navy; g.fillRect(mx, my0, 16, mh);
        g.globalAlpha = 0.85 + 0.15 * flash; g.fillStyle = spd > 0.25 ? C.amber : C.coral;
        g.fillRect(mx, my0 + mh * (1 - spd), 16, mh * spd);
        g.globalAlpha = 0.7; g.fillStyle = C.cream; g.font = '17px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.fillText('spin', mx + 8, my0 - 12);
        g.textAlign = 'left';
        g.globalAlpha = 0.6;
        g.fillText('precession ' + (phd >= 0 ? '+' : '') + phd.toFixed(2) + ' rad/s', 14, 28);
        if (lift > 0) { g.globalAlpha = 0.7; g.fillStyle = C.amber; g.fillText('lifting and spinning up', 14, 52); }
        g.globalAlpha = 1;
        hint(g, 'drag to spin the rotor, tap to push it');
      };
    },
  });

})();
