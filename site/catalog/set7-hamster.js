/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground hamster toy: a hamster wheel with momentum that carries the hamster over the top (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  /** Draws a round hamster at the origin, facing +x, feet on +y. */
  const drawHamster = (g, HR, gait, time, run, look) => {
    const b = Math.sin(gait * 2) * (run ? 2 : 0);
    // feet
    g.fillStyle = C.coral;
    for (let k = 0; k < 2; k++) {
      const ph = gait + k * Math.PI, fx = (k ? -8 : 8) + (run ? Math.cos(ph) * 7 : 0), fy = HR - 3 + (run ? Math.min(0, Math.sin(ph)) * 4 : 0);
      g.beginPath(); g.ellipse(fx, fy, 5, 3, 0, 0, Math.PI * 2); g.fill();
    }
    // tail
    g.beginPath(); g.arc(-HR + 1, 2 + b, 4, 0, Math.PI * 2); g.fillStyle = C.cream; g.fill();
    // body
    g.beginPath(); g.ellipse(0, b, HR + 3, HR - 1, 0, 0, Math.PI * 2); g.fillStyle = C.amber; g.fill();
    g.beginPath(); g.ellipse(4, 5 + b, HR - 6, HR - 9, 0, 0, Math.PI * 2); g.fillStyle = C.cream; g.fill();
    // ear
    g.beginPath(); g.arc(4, -HR + 3 + b, 6, 0, Math.PI * 2); g.fillStyle = C.amber; g.fill();
    g.beginPath(); g.arc(4, -HR + 3 + b, 3, 0, Math.PI * 2); g.fillStyle = C.coral; g.fill();
    // eye
    g.fillStyle = C.bg;
    if (look === 'dizzy') {
      g.strokeStyle = C.bg; g.lineWidth = 1.6; g.beginPath();
      for (let i = 0; i < 10; i++) { const a = i * 0.9 + time * 8, rr = 0.6 + i * 0.4; g.lineTo(13 + Math.cos(a) * rr, -5 + b + Math.sin(a) * rr); }
      g.stroke();
    } else if (look === 'rest') { g.fillRect(10, -5 + b, 6, 1.8); }
    else { g.beginPath(); g.arc(13, -5 + b, 2.6, 0, Math.PI * 2); g.fill(); }
    // nose and cheek
    g.beginPath(); g.arc(HR + 2, 0 + b, 2.6, 0, Math.PI * 2); g.fillStyle = C.coral; g.fill();
    g.globalAlpha = 0.35; g.beginPath(); g.arc(12, 4 + b, 4, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  };

  EX.add({
    cat: 'play', id: 'w4hamster-wheel', title: 'Hamster wheel with momentum', aka: 'hamster wheel, running wheel, loop the loop, pendulum and flywheel, rodent treadmill toy', tool: 'Canvas 2D + rigid body pendulum', runs: 'CPU',
    notice: 'A round hamster runs in a wheel, and the wheel spins up under its feet. The wheel is a flywheel with friction and the hamster is a weight on its rim, so when the hamster stops running the wheel carries it up the back, over the top if it spins fast enough, until it falls off and tumbles down dizzy. Tap the wheel to push the rim down where you tap, or drag around it to spin it fast and send the hamster looping.',
    use: 'game feel prototypes, physics explainers, playful loading screens, mascot animation',
    params: [
      { key: 'energy', label: 'Hamster energy', min: 0.2, max: 1, step: 0.05, value: 0.75 },
      { key: 'friction', label: 'Wheel friction', min: 0.02, max: 1, step: 0.02, value: 0.2 },
      { key: 'stamina', label: 'Run time', min: 1, max: 12, step: 0.5, value: 4, unit: ' s' },
    ],
    prompt: 'A round cartoon hamster running inside a big spoked hamster wheel, hamster energy {energy}, wheel friction {friction}, the hamster runs for {stamina} at a time and then stops, the spinning wheel carries it up and over the top and it tumbles down dizzy with little stars, flywheel and pendulum physics, flat vector style in amber, cream and coral on a near-black background.',
    controls: [{ label: 'Big spin', fn: L => { if (L.spin) L.spin(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const CX = 320, CY = 172, R = 140, HR = 19, RH = R - 6 - HR, GR = 700, KH = 1.25;
      let th = 0, om = 0, phi = 0, mode = 'run', runT = 0, restT = 0, dizzy = 0, gait = 0, sRel = 0, loops = 0, lastPhi = 0, best = 0;
      let hx = 0, hy = 0, vx = 0, vy = 0, rot = 0, vr = 0, bounces = 0, time = 0;
      let down = false, dragA = 0, dragT = 0, moved = 0, downX = 0;
      const ang = (x, y) => Math.atan2(x - CX, y - CY);
      L.spin = () => { om -= 9; };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e);
        down = true; moved = 0; downX = x; dragA = ang(x, y); dragT = performance.now();
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        if (!down) return;
        const [x, y] = at(stage, e), a = ang(x, y), now = performance.now();
        const da = wrap(a - dragA), dtt = Math.max((now - dragT) / 1000, 1 / 120);
        moved += Math.abs(da);
        const target = Math.max(-16, Math.min(16, -da / dtt));
        om = om * 0.6 + target * 0.4;
        dragA = a; dragT = now;
      });
      const up = () => {
        if (!down) return;
        down = false;
        if (moved < 0.08) om += downX < CX ? 2.8 : -2.8;
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const startRun = () => { mode = 'run'; runT = L.p.stamina * (0.7 + Math.random() * 0.6); };
      const sit = r => { mode = 'sit'; restT = r; loops = 0; lastPhi = phi; };
      startRun();
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const fr = L.p.friction, sMax = 140 + 340 * L.p.energy;
        const steps = 4, h = d / steps;
        for (let s = 0; s < steps; s++) {
          if (mode === 'run') {
            // legs push the hamster forward along the rim, its weight turns the wheel back
            const steep = Math.max(0, phi - 0.9);
            sRel = sMax * Math.max(0, 1 - steep * 2.5);
            om += (-KH * Math.sin(phi) - fr * om) * h;
            phi += (om + sRel / R) * h;
            gait += (sRel / 9 + 2) * h;
            runT -= h;
            if (phi > 1.45 || phi < -1.2 || om < -(sMax / R) * 1.9) sit(0.6);
            else if (runT <= 0) sit(1.4 + Math.random());
          } else if (mode === 'sit') {
            // gripping the rim: hamster and wheel turn as one pendulum
            om += (-KH * Math.sin(phi) - fr * om) * h;
            phi = wrap(phi + om * h);
            if (Math.abs(phi - lastPhi) > Math.PI) loops++;
            lastPhi = phi;
            const nrm = RH * om * om + GR * Math.cos(phi);
            if (nrm < 0 || (loops >= 2 && Math.cos(phi) < -0.85)) {
              mode = 'fly'; bounces = 0;
              hx = CX + Math.sin(phi) * RH; hy = CY + Math.cos(phi) * RH;
              vx = Math.cos(phi) * om * RH; vy = -Math.sin(phi) * om * RH;
              vr = om * 2 + (Math.random() - 0.5) * 6; rot = -phi;
            }
          } else {
            om -= fr * om * h;
            vy += GR * h; hx += vx * h; hy += vy * h; rot += vr * h;
            const dx = hx - CX, dy = hy - CY, dd = Math.hypot(dx, dy);
            if (dd > RH) {
              const nx = dx / dd, ny = dy / dd, vn = vx * nx + vy * ny;
              hx = CX + nx * RH; hy = CY + ny * RH;
              if (vn > 0) {
                const tx = ny, ty = -nx, rim = om * RH, vt = vx * tx + vy * ty;
                const vt2 = vt + (rim - vt) * 0.35;
                om += (vt - rim) * 0.12 / RH;
                vx = tx * vt2 - nx * vn * 0.45; vy = ty * vt2 - ny * vn * 0.45;
                vr = -vr * 0.6 + (vt2 - vt) * 0.05;
                bounces++;
                if (vn < 120 || bounces > 4) {
                  phi = Math.atan2(nx, ny); om = om * 0.85 + (vt2 / RH) * 0.15;
                  sit(0); dizzy = 1.8;
                }
              }
            }
          }
          th += om * h;
        }
        if (mode === 'sit') {
          restT -= d; dizzy = Math.max(0, dizzy - d);
          if (restT <= 0 && dizzy <= 0 && Math.abs(phi) < 0.5 && Math.abs(om) < 2.2) startRun();
        }
        const rpm = Math.abs(om) * 60 / (2 * Math.PI);
        best = Math.max(best, rpm);

        // scene
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, 330, W, 30);
        g.strokeStyle = C.violet; g.lineWidth = 10; g.lineCap = 'round';
        g.beginPath(); g.moveTo(CX - 70, 330); g.lineTo(CX, CY); g.lineTo(CX + 70, 330); g.stroke();
        // motion blur sweep on the rim
        const blur = Math.min(1, Math.abs(om) / 10);
        if (blur > 0.05) {
          g.globalAlpha = blur * 0.35; g.strokeStyle = C.cyan; g.lineWidth = 2;
          for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(CX, CY, R - 30 - k * 26, 0, Math.PI * 2); g.stroke(); }
          g.globalAlpha = 1;
        }
        // spokes
        g.strokeStyle = C.cyan; g.lineWidth = 3;
        for (let k = 0; k < 8; k++) {
          const a = th + k * Math.PI / 4;
          g.globalAlpha = 0.75 - blur * 0.35;
          g.beginPath(); g.moveTo(CX, CY); g.lineTo(CX + Math.sin(a) * (R - 4), CY + Math.cos(a) * (R - 4)); g.stroke();
        }
        g.globalAlpha = 1;
        // rim and rungs
        g.strokeStyle = C.cream; g.lineWidth = 7;
        g.beginPath(); g.arc(CX, CY, R, 0, Math.PI * 2); g.stroke();
        g.lineWidth = 2; g.strokeStyle = C.cream; g.globalAlpha = 0.55;
        g.beginPath(); g.arc(CX, CY, R - 7, 0, Math.PI * 2); g.stroke();
        g.globalAlpha = 1;
        g.fillStyle = C.amber;
        for (let k = 0; k < 36; k++) {
          const a = th + k * Math.PI / 18;
          g.beginPath(); g.arc(CX + Math.sin(a) * (R - 4), CY + Math.cos(a) * (R - 4), 2.4, 0, Math.PI * 2); g.fill();
        }
        g.beginPath(); g.arc(CX, CY, 11, 0, Math.PI * 2); g.fillStyle = C.coral; g.fill();
        g.beginPath(); g.arc(CX, CY, 4, 0, Math.PI * 2); g.fillStyle = C.bg; g.fill();

        // hamster
        g.save();
        if (mode === 'fly') { g.translate(hx, hy); g.rotate(rot); }
        else { g.translate(CX + Math.sin(phi) * RH, CY + Math.cos(phi) * RH); g.rotate(-phi); }
        drawHamster(g, HR, gait, time, mode === 'run', dizzy > 0 || mode === 'fly' ? 'dizzy' : mode === 'sit' ? 'rest' : 'eye');
        if (dizzy > 0) {
          g.fillStyle = C.amber;
          for (let k = 0; k < 3; k++) {
            const a = time * 5 + k * 2.1, sx = Math.cos(a) * 18, sy = -HR - 10 + Math.sin(a) * 5;
            g.globalAlpha = Math.min(1, dizzy);
            g.beginPath();
            for (let i = 0; i < 10; i++) { const rr = i % 2 ? 1.6 : 4.2, b = i * Math.PI / 5; g.lineTo(sx + Math.cos(b) * rr, sy + Math.sin(b) * rr); }
            g.fill();
          }
          g.globalAlpha = 1;
        }
        g.restore();
        if (mode === 'run' && sRel > 0) {
          // dust puffs behind the feet
          g.fillStyle = C.cream; g.globalAlpha = 0.25;
          for (let k = 0; k < 3; k++) {
            const u = (time * 3 + k / 3) % 1, a = phi - 0.12 - u * 0.25;
            g.beginPath(); g.arc(CX + Math.sin(a) * (R - 10), CY + Math.cos(a) * (R - 10), 2 + u * 4, 0, Math.PI * 2); g.fill();
          }
          g.globalAlpha = 1;
        }

        // readout and hint
        g.fillStyle = C.cream; g.font = '600 20px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText(Math.round(rpm) + ' rpm', 16, 32);
        g.globalAlpha = 0.6; g.font = '16px system-ui, sans-serif';
        g.fillText('best ' + Math.round(best) + ' rpm', 16, 54);
        g.textAlign = 'right';
        g.fillText(mode === 'run' ? 'running' : mode === 'fly' ? 'tumbling' : dizzy > 0 ? 'dizzy' : Math.abs(phi) > 1.2 ? 'whee' : 'resting', W - 16, 32);
        g.globalAlpha = 0.5; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left';
        g.fillText('tap or drag the wheel to spin it', 14, H - 12);
        g.globalAlpha = 1;
      };
    },
  });

})();
