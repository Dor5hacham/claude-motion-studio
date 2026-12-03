/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground fairground toy: a ferris wheel at dusk whose gondolas hang as damped pendulums and swing when you spin or brake the wheel (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  EX.add({
    cat: 'play', id: 'w4ferris-dusk-wheel', title: 'Ferris wheel with swinging gondolas', aka: 'Big wheel, observation wheel, fairground ride, pendulum gondolas, chase lights, carnival at dusk', tool: 'Canvas 2D + pendulum physics', runs: 'CPU',
    notice: 'A ferris wheel turns against a dusk sky while lights chase around its rim and along its spokes. Each gondola is a damped pendulum that hangs from a moving pivot, so every change of wheel speed pushes it sideways and it swings before it settles. Drag the wheel to spin it faster, turn it backward or hold it still, and watch the gondolas swing.',
    use: 'physics explainers, playful hero sections, loading scenes, event and festival pages',
    params: [
      { key: 'gondolas', label: 'Gondolas', min: 4, max: 16, step: 1, value: 10 },
      { key: 'speed', label: 'Cruise speed (rpm)', min: 0, max: 8, step: 0.1, value: 2.5 },
      { key: 'damping', label: 'Swing damping', min: 0.1, max: 4, step: 0.1, value: 0.9 },
      { key: 'chase', label: 'Light chase speed', min: 0, max: 4, step: 0.1, value: 1.2 },
    ],
    prompt: 'A ferris wheel at dusk with {gondolas} gondolas turning at {speed} rpm, each gondola a pendulum that swings when the wheel speeds up or brakes (swing damping {damping}), coloured lights chasing around the rim and along the spokes at speed {chase}, stars above a dark fairground, flat vector style in cream, amber, coral and cyan on a near-black background.',
    controls: [
      { label: 'Give it a shove', fn: L => { if (L.shove) L.shove(); } },
      { label: 'Emergency brake', fn: L => { if (L.brake) L.brake(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const CX = 320, CY = 160, R = 116, LEN = 30, MAXN = 16, NL = 60, GR = 900, GY = 326;
      const phi = new Float32Array(MAXN), w = new Float32Array(MAXN);
      const rnd = EX.rng(11);
      /** @type {number[][]} */
      const stars = [];
      for (let i = 0; i < 46; i++) stars.push([rnd() * W, rnd() * 230, rnd() * TAU, 0.6 + rnd() * 1.2]);
      const cols = [C.amber, C.coral, C.cyan, C.cream];
      const cab = [C.coral, C.amber, C.cyan, C.violet, C.green];
      let th = 0, om = 0.3, dir = 1, pend = 0, drag = false, lastA = 0, time = 0, brake = 0;
      L.shove = () => { om = clamp(om + dir * 3.2, -7, 7); brake = 0; };
      L.brake = () => { brake = 1.4; };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e);
        drag = true; pend = 0; brake = 0; lastA = Math.atan2(y - CY, x - CX);
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        if (!drag) return;
        const [x, y] = at(stage, e);
        const a = Math.atan2(y - CY, x - CX);
        let da = a - lastA;
        if (da > Math.PI) da -= TAU; else if (da < -Math.PI) da += TAU;
        if (Math.hypot(x - CX, y - CY) > 12) pend += da;
        lastA = a;
      });
      const up = () => { drag = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const sky = g.createLinearGradient(0, 0, 0, GY);
      sky.addColorStop(0, C.bg); sky.addColorStop(0.5, C.navy); sky.addColorStop(0.82, C.violet + '88'); sky.addColorStop(1, C.coral + 'aa');
      const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const N = clamp(L.p.gondolas | 0, 1, MAXN);
        const prev = om;
        if (drag) {
          th += pend;
          om = clamp(om + (pend / Math.max(d, 0.004) - om) * 0.4, -7, 7);
          pend = 0;
        } else {
          if (brake > 0) { brake -= d; om *= Math.exp(-d * 5); }
          else om += (L.p.speed * TAU / 60 * dir - om) * (1 - Math.exp(-d * 0.45));
          th += om * d;
        }
        if (Math.abs(om) > 0.08) dir = om < 0 ? -1 : 1;
        const alpha = clamp((om - prev) / Math.max(d, 0.004), -25, 25);
        const h = d / 4, damp = L.p.damping;
        for (let i = 0; i < N; i++) {
          const a = th + i * TAU / N, ca = Math.cos(a), sa = Math.sin(a);
          const ax = -R * alpha * sa - R * om * om * ca, ay = R * alpha * ca - R * om * om * sa;
          for (let s = 0; s < 4; s++) {
            const acc = (-ax * Math.cos(phi[i]) - (GR - ay) * Math.sin(phi[i])) / LEN - damp * w[i];
            w[i] = clamp(w[i] + acc * h, -30, 30);
            phi[i] += w[i] * h;
          }
        }
        for (let i = N; i < MAXN; i++) { phi[i] = 0; w[i] = 0; }

        // Sky, stars and ground.
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = sky; g.fillRect(0, 0, W, GY);
        g.fillStyle = C.cream;
        for (let i = 0; i < stars.length; i++) { const s = stars[i]; g.globalAlpha = (0.25 + 0.3 * Math.sin(time * s[3] + s[2])) * (1 - s[1] / 260); dot(s[0], s[1], 1.1); }
        g.globalAlpha = 1;
        g.fillStyle = C.bg; g.fillRect(0, GY, W, H - GY);
        g.beginPath(); g.moveTo(0, GY);
        for (let x = 0; x <= W; x += 40) g.lineTo(x, GY - 6 - 10 * EX.noise(x * 0.01, 3.1));
        g.lineTo(W, GY); g.fill();
        // Tents on the fairground.
        for (let k = 0; k < 4; k++) {
          const x = [70, 150, 500, 585][k], s = [26, 18, 22, 28][k];
          g.fillStyle = C.bg; g.beginPath(); g.moveTo(x - s, GY); g.lineTo(x - s, GY - s * 0.7); g.lineTo(x, GY - s * 1.5); g.lineTo(x + s, GY - s * 0.7); g.lineTo(x + s, GY); g.fill();
          g.fillStyle = cols[k]; g.globalAlpha = 0.5 + 0.4 * Math.sin(time * 3 + k * 2); dot(x, GY - s * 1.5 - 3, 2); g.globalAlpha = 1;
        }
        // Support legs.
        g.strokeStyle = C.cream; g.lineCap = 'round'; g.globalAlpha = 0.35; g.lineWidth = 5;
        g.beginPath(); g.moveTo(CX - 74, GY); g.lineTo(CX, CY); g.lineTo(CX + 74, GY); g.stroke();
        // Wheel frame.
        g.globalAlpha = 0.55; g.lineWidth = 2;
        g.beginPath(); g.arc(CX, CY, R, 0, TAU); g.stroke();
        g.globalAlpha = 0.3; g.lineWidth = 1.2;
        g.beginPath(); g.arc(CX, CY, R - 9, 0, TAU); g.moveTo(CX + R * 0.55, CY); g.arc(CX, CY, R * 0.55, 0, TAU);
        for (let i = 0; i < N; i++) { const a = th + i * TAU / N; g.moveTo(CX, CY); g.lineTo(CX + R * Math.cos(a), CY + R * Math.sin(a)); }
        g.stroke();
        // Chase lights on the rim and the spokes.
        g.globalCompositeOperation = 'lighter';
        const ch = time * L.p.chase;
        for (let i = 0; i < NL; i++) {
          const a = th + i * TAU / NL, x = CX + (R - 4.5) * Math.cos(a), y = CY + (R - 4.5) * Math.sin(a);
          const f = i * 4 / NL - ch, b = 1 - (f - Math.floor(f));
          g.fillStyle = cols[((i * 4 / NL) | 0) % 4];
          g.globalAlpha = 0.18 * b * b; dot(x, y, 7);
          g.globalAlpha = 0.25 + 0.75 * b * b; dot(x, y, 2.1);
        }
        for (let i = 0; i < N; i++) {
          const a = th + i * TAU / N, ca = Math.cos(a), sa = Math.sin(a);
          g.fillStyle = cols[i % 4];
          for (let j = 1; j <= 4; j++) {
            const f = j / 4 - ch * 1.5 + i * 0.5, b = 1 - (f - Math.floor(f)), rr = R * j / 5.2;
            g.globalAlpha = 0.15 + 0.7 * b * b; dot(CX + rr * ca, CY + rr * sa, 1.7);
          }
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        // Gondolas.
        for (let i = 0; i < N; i++) {
          const a = th + i * TAU / N;
          g.save();
          g.translate(CX + R * Math.cos(a), CY + R * Math.sin(a));
          g.rotate(-phi[i]);
          g.strokeStyle = C.cream; g.lineWidth = 1.6; g.globalAlpha = 0.8;
          g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 13); g.stroke();
          g.globalAlpha = 1;
          g.fillStyle = C.cream; g.beginPath(); g.moveTo(-12, 16); g.quadraticCurveTo(0, 6, 12, 16); g.fill();
          g.fillStyle = cab[i % 5]; g.beginPath(); g.roundRect(-10, 16, 20, 15, 4); g.fill();
          g.fillStyle = C.bg; g.globalAlpha = 0.75; g.fillRect(-7, 19, 14, 5);
          g.restore();
        }
        g.globalAlpha = 1;
        g.fillStyle = C.cream; dot(CX, CY, 7);
        g.fillStyle = C.amber; dot(CX, CY, 4);
        // Readout and hint.
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textBaseline = 'alphabetic';
        g.textAlign = 'left'; g.fillText('drag the wheel to spin or brake it', 14, H - 10);
        g.textAlign = 'right'; g.fillText((Math.abs(om) * 60 / TAU).toFixed(1) + ' rpm' + (brake > 0 ? '  brake' : ''), W - 14, H - 10);
        g.globalAlpha = 1; g.textAlign = 'left';
      };
    },
  });
})();
