/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground dog walk: drag the hand that holds a Verlet rope leash while a little dog trots, sniffs, strains and fetches a ball (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, GY = 300;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4dog-leash-walk', title: 'Walk the dog', aka: 'Dog walk, leash physics, Verlet rope leash, fetch the ball, trotting gait, pet toy', tool: 'Canvas 2D + Verlet rope', runs: 'CPU',
    notice: 'A small dog trots along a night sidewalk on a leash, stops to sniff the tree, the hydrant and the lamp post, and wags its tail. The leash is a Verlet rope pinned to your hand and to the collar, so when it runs out of length it snaps taut, the dog leans in and strains, and its legs follow a diagonal trot cycle. Drag anywhere to move the hand and lead the dog, and tap to throw the ball: the dog runs after it and brings it back.',
    use: 'pet and lifestyle app heroes, game feel prototypes, rope physics explainers, playful loading screens',
    params: [
      { key: 'leash', label: 'Leash length', min: 90, max: 320, step: 5, value: 190 },
      { key: 'speed', label: 'Trot speed', min: 40, max: 180, step: 5, value: 90 },
      { key: 'curious', label: 'Curiosity', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'size', label: 'Dog size', min: 0.6, max: 1.5, step: 0.05, value: 1 },
    ],
    prompt: 'A small cartoon dog on a leash trotting along a night sidewalk past a tree, a bush, a fire hydrant, flowers and a lamp post, the leash a sagging Verlet rope {leash} pixels long that snaps taut when the dog pulls, trot speed {speed}, curiosity {curious} for how long it stops to sniff, dog size {size}, wagging tail and a diagonal trot gait, a tapped green ball that the dog chases and brings back to the hand, flat vector style in amber, cream, coral and cyan on a near-black background.',
    controls: [{ label: 'Throw ball', fn: L => { if (L.throwBall) L.throwBall(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const NR = 20;
      const rx = new Float32Array(NR), ry = new Float32Array(NR), rox = new Float32Array(NR), roy = new Float32Array(NR);
      const POI = [96, 226, 352, 470, 574];
      let time = 0, hx = 220, hy = 140, tx = 220, ty = 140, lastIn = -10, down = false, moved = false, px0 = 0, py0 = 0, pt0 = 0;
      let dogX = 330, vx = 0, face = 1, dir = 1, phase = 0, state = 0, timer = 0, poi = 3, strain = 0, strainT = 0, happy = 0, jy = 0, jvy = 0, sniff = 0, autoT = 5, blink = 2;
      let bx = 0, by = 0, bvx = 0, bvy = 0, bs = 0, lastCol = GY - 40;
      for (let i = 0; i < NR; i++) { rx[i] = rox[i] = hx + (dogX - hx) * i / (NR - 1); ry[i] = roy[i] = hy + (GY - 40 - hy) * i / (NR - 1); }
      const blob = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); };
      const pickPoi = () => { let n = poi; while (n === poi) n = (Math.random() * POI.length) | 0; poi = n; };
      const nearHand = () => { let b = 0; for (let i = 1; i < POI.length; i++) if (Math.abs(POI[i] - hx) < Math.abs(POI[b] - hx)) b = i; poi = b; };
      const throwBall = x => {
        if (bs === 2) return;
        const T = 0.85, G = 900;
        bx = hx; by = hy; bvx = (x - hx) / T; bvy = (GY - 7 - hy - 0.5 * G * T * T) / T; bs = 1; state = 2; timer = 0;
      };
      L.throwBall = () => throwBall(dogX < 320 ? 500 + Math.random() * 100 : 40 + Math.random() * 100);
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); down = true; moved = false; px0 = x; py0 = y; pt0 = time; lastIn = time; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => {
        if (!down) return;
        const [x, y] = at(stage, e);
        if (Math.hypot(x - px0, y - py0) > 10) moved = true;
        if (moved) { tx = x; ty = y; }
        lastIn = time;
      });
      stage.addEventListener('pointerup', e => { if (!down) return; down = false; const [x] = at(stage, e); if (!moved && time - pt0 < 0.45) throwBall(x); lastIn = time; });
      stage.addEventListener('pointercancel', () => { down = false; });

      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        const s = L.p.size, LEN = L.p.leash, SP = L.p.speed, cur = L.p.curious;
        // hand: follows the drag, or an idle owner who strolls behind the dog
        if (time - lastIn > 2.5) {
          tx = Math.max(40, Math.min(600, dogX - face * LEN * 0.45)); ty = Math.max(140, GY - 40 * s - LEN * 0.8) + Math.sin(time * 4.4) * 5;
          hx += (tx - hx) * Math.min(1, d * 1.2); hy += (ty - hy) * Math.min(1, d * 3);
          autoT -= d; if (autoT <= 0 && bs === 0 && state < 2) { L.throwBall(); autoT = 7 + Math.random() * 4; }
        } else { hx += (tx - hx) * Math.min(1, d * 14); hy += (ty - hy) * Math.min(1, d * 14); autoT = 5; }
        hx = Math.max(10, Math.min(630, hx)); hy = Math.max(16, lastCol - LEN * 0.97, Math.min(GY - 20, hy));

        // ball
        if (bs === 1) {
          bvy += 900 * d; bx += bvx * d; by += bvy * d;
          if (by > GY - 7) { by = GY - 7; bvy = Math.abs(bvy) > 60 ? -bvy * 0.5 : 0; bvx *= Math.pow(0.25, d); }
          if (bx < 8) { bx = 8; bvx = Math.abs(bvx) * 0.6; } else if (bx > 632) { bx = 632; bvx = -Math.abs(bvx) * 0.6; }
        }

        // dog brain
        const head = 32 * s, prevX = dogX;
        let goal = dogX, run = 1;
        if (state === 0) {
          const side = POI[poi] >= dogX ? 1 : -1; goal = POI[poi] - side * head;
          if (Math.abs(goal - dogX) < 6) { state = 1; timer = 0.8 + cur * 3.2; dir = side; }
          if (strainT > 1.6) { nearHand(); strainT = 0; }
        } else if (state === 1) {
          timer -= d;
          if (timer <= 0) { pickPoi(); state = 0; }
          if (strainT > 1) { nearHand(); state = 0; strainT = 0; }
        } else if (state === 2) {
          if (bs !== 1) state = 0;
          else {
            const side = bx >= dogX ? 1 : -1; goal = bx - side * head; run = 1.9;
            if (Math.abs(dogX + dir * head - bx) < 14 * s + 4 && by > GY - 30) { bs = 2; state = 3; }
          }
        } else {
          run = 1.5; const side = hx >= dogX ? 1 : -1; goal = hx - side * 30 * s;
          if (Math.abs(goal - dogX) < 20 * s + 8) { bs = 0; state = 0; happy = 2.2; jvy = -260; pickPoi(); }
        }
        const dxg = goal - dogX;
        if (state !== 1 && Math.abs(dxg) > 4) dir = dxg > 0 ? 1 : -1;
        const vdes = Math.abs(dxg) < 3 ? 0 : Math.sign(dxg) * Math.min(SP * run, Math.abs(dxg) * 4);
        vx += (vdes - vx) * Math.min(1, d * 6);
        dogX = Math.max(20, Math.min(620, dogX + vx * d));
        face += (dir - face) * Math.min(1, d * 9);
        sniff += ((state === 1 ? 1 : 0) - sniff) * Math.min(1, d * 5);
        happy = Math.max(0, happy - d);
        jvy += 900 * d; jy += jvy * d; if (jy > 0) { jy = 0; jvy = 0; }

        // body pose in local coordinates (x points forward)
        const bodyY = GY - 30 * s;
        let hLX = 26 * s + sniff * 9 * s + strain * 5 * s + Math.sin(time * 31) * 1.3 * sniff;
        let hLY = (bodyY - 15 * s) * (1 - sniff) + (GY - 9 * s) * sniff + strain * 3 * s;
        const shX = 15 * s;
        let colX = shX + (hLX - shX) * 0.45;
        // leash constraint: the collar cannot leave a circle of the leash length around the hand
        const shY0 = bodyY - 4 * s + jy, colY0 = shY0 + (hLY + jy - shY0) * 0.45;
        const vy0 = colY0 - hy, allow = Math.abs(vy0) >= LEN ? 0 : Math.sqrt(LEN * LEN - vy0 * vy0);
        const ex = dogX + face * colX - hx;
        let pull = 0;
        if (Math.abs(ex) > allow) { pull = Math.sign(ex); dogX = hx + pull * allow - face * colX; if (vx * pull > 0) vx = 0; }
        const away = pull !== 0 && vdes * pull > 0;
        strain += ((away ? 1 : 0) - strain) * Math.min(1, d * 6);
        strainT = away ? strainT + d : 0;
        const avx = Math.abs(dogX - prevX) / Math.max(d, 1e-3);
        const legV = Math.min(420, Math.max(avx, strain * SP * 1.6));
        phase += d * legV / (5 * s);
        const amp = Math.min(1, legV / 30);
        const bob = -Math.abs(Math.sin(phase)) * 2 * s * amp;
        const by0 = bodyY + jy + bob;
        hLY += jy + bob;
        const shY = by0 - 4 * s;
        colX = shX + (hLX - shX) * 0.45;
        const colY = shY + (hLY - shY) * 0.45;
        const cX = dogX + face * colX, cY = colY; lastCol = colY;

        // rope (pull-only Verlet constraints)
        const rest = LEN / (NR - 1);
        for (let i = 1; i < NR - 1; i++) {
          const ux = (rx[i] - rox[i]) * 0.985, uy = (ry[i] - roy[i]) * 0.985;
          rox[i] = rx[i]; roy[i] = ry[i]; rx[i] += ux; ry[i] += uy + 700 * d * d;
        }
        rx[0] = hx; ry[0] = hy; rx[NR - 1] = cX; ry[NR - 1] = cY;
        for (let it = 0; it < 14; it++) {
          for (let i = 0; i < NR - 1; i++) {
            const ddx = rx[i + 1] - rx[i], ddy = ry[i + 1] - ry[i], dist = Math.hypot(ddx, ddy) || 1;
            if (dist <= rest) continue;
            const w0 = i === 0 ? 0 : 1, w1 = i + 1 === NR - 1 ? 0 : 1, ws = w0 + w1;
            if (!ws) continue;
            const k = (dist - rest) / dist / ws;
            rx[i] += ddx * k * w0; ry[i] += ddy * k * w0; rx[i + 1] -= ddx * k * w1; ry[i + 1] -= ddy * k * w1;
          }
          for (let i = 1; i < NR - 1; i++) if (ry[i] > GY - 2) ry[i] = GY - 2;
        }

        // scene
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.14; g.fillStyle = C.cream; g.beginPath(); g.arc(560, 60, 26, 0, 6.283); g.fill();
        g.globalAlpha = 0.5; g.fillStyle = C.navy; g.beginPath(); g.moveTo(0, GY);
        for (let x = 0; x <= W; x += 40) g.lineTo(x, 236 + Math.sin(x * 0.05) * 10 + Math.sin(x * 0.13) * 6);
        g.lineTo(W, GY); g.fill();
        g.globalAlpha = 1; g.fillStyle = C.navy; g.fillRect(0, GY, W, H - GY);
        g.globalAlpha = 0.18; g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.moveTo(0, GY); g.lineTo(W, GY);
        for (let x = 40; x < W; x += 90) { g.moveTo(x, GY); g.lineTo(x - 14, H); }
        g.stroke(); g.globalAlpha = 1;
        // points of interest
        g.fillStyle = C.cream; g.globalAlpha = 0.3; g.fillRect(POI[0] - 6, GY - 70, 12, 70); g.globalAlpha = 1; g.fillStyle = C.green;
        blob(POI[0], GY - 92, 34); blob(POI[0] - 26, GY - 70, 22); blob(POI[0] + 26, GY - 72, 22);
        g.globalAlpha = 1; blob(POI[1] - 12, GY - 12, 15); blob(POI[1] + 10, GY - 14, 17); blob(POI[1], GY - 24, 14);
        g.globalAlpha = 1; g.fillStyle = C.coral; g.fillRect(POI[2] - 8, GY - 30, 16, 30); g.fillRect(POI[2] - 13, GY - 21, 26, 7); g.fillRect(POI[2] - 11, GY - 4, 22, 4);
        g.beginPath(); g.arc(POI[2], GY - 30, 8, Math.PI, 0); g.fill();
        for (let i = 0; i < 5; i++) {
          const fx = POI[3] - 18 + i * 9, sw = Math.sin(time * 2 + i) * 3, fh = 18 + (i % 3) * 7;
          g.strokeStyle = C.green; g.lineWidth = 2; g.beginPath(); g.moveTo(fx, GY); g.lineTo(fx + sw, GY - fh); g.stroke();
          g.fillStyle = i % 2 ? C.violet : C.cyan; g.beginPath(); g.arc(fx + sw, GY - fh, 4, 0, 6.283); g.fill();
        }
        g.globalAlpha = 0.12; g.fillStyle = C.amber; g.beginPath(); g.arc(POI[4], GY - 120, 54, 0, 6.283); g.fill();
        g.globalAlpha = 0.45; g.fillStyle = C.cream; g.fillRect(POI[4] - 3, GY - 116, 6, 116);
        g.globalAlpha = 1; g.fillStyle = C.amber; g.beginPath(); g.arc(POI[4], GY - 120, 9, 0, 6.283); g.fill();
        // smell wisps while sniffing
        if (sniff > 0.2) {
          const nx = dogX + face * (hLX + 16 * s);
          g.strokeStyle = C.cyan; g.lineWidth = 2;
          for (let k = 0; k < 3; k++) {
            const u = (time * 0.8 + k / 3) % 1;
            g.globalAlpha = sniff * (1 - u) * 0.7; g.beginPath();
            for (let j = 0; j <= 6; j++) { const yy = GY - 6 - u * 50 - j * 4; const xx = nx + (k - 1) * 9 + Math.sin(j * 1.3 + time * 6 + k) * 3; if (j) g.lineTo(xx, yy); else g.moveTo(xx, yy); }
            g.stroke();
          }
          g.globalAlpha = sniff * 0.75; g.fillStyle = C.cyan; g.font = '14px system-ui, sans-serif'; g.textAlign = 'center';
          g.fillText('sniff sniff', nx, GY - 70 - 30 * s); g.globalAlpha = 1;
        }

        // dog
        g.save(); g.translate(dogX, 0); g.scale(face, 1);
        g.lineCap = 'round'; g.lineJoin = 'round';
        const leg = (hip, ph, far, back) => {
          const hipY = by0 + 5 * s, fx = hip + Math.sin(ph) * 9 * s * amp, fy = GY + jy - Math.max(0, Math.cos(ph)) * 7 * s * amp;
          g.globalAlpha = far ? 0.55 : 1; g.strokeStyle = C.amber; g.lineWidth = 5 * s;
          g.beginPath(); g.moveTo(hip, hipY); g.lineTo((hip + fx) / 2 + (back ? -3 : 1.5) * s, (hipY + fy) / 2); g.lineTo(fx, fy); g.stroke();
        };
        leg(-15 * s, phase, true, true); leg(15 * s, phase + Math.PI, true, false);
        // tail
        const wr = happy > 0 || state >= 2 ? 24 : state === 1 ? 14 : 9, wa = happy > 0 ? 0.75 : 0.45;
        const tw = 0.7 + Math.sin(time * wr) * wa, tbx = -22 * s, tby = by0 - 5 * s;
        g.globalAlpha = 1; g.strokeStyle = C.amber; g.lineWidth = 4.5 * s; g.beginPath(); g.moveTo(tbx, tby);
        g.quadraticCurveTo(tbx - 10 * s, tby - 2 * s, tbx - Math.sin(tw) * 18 * s, tby - Math.cos(tw) * 18 * s); g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.ellipse(0, by0, 24 * s, 12 * s, strain * 0.12, 0, 6.283); g.fill();
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.beginPath(); g.ellipse(3 * s, by0 + 5 * s, 14 * s, 5 * s, 0, 0, 6.283); g.fill();
        g.globalAlpha = 1;
        leg(-15 * s, phase + Math.PI, false, true); leg(15 * s, phase, false, false);
        g.strokeStyle = C.amber; g.lineWidth = 11 * s; g.beginPath(); g.moveTo(shX, shY); g.lineTo(hLX, hLY); g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.arc(hLX, hLY, 10 * s, 0, 6.283); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.ellipse(hLX + 9 * s, hLY + 3 * s, 8 * s, 5.5 * s, 0, 0, 6.283); g.fill();
        g.fillStyle = C.bg; g.beginPath(); g.arc(hLX + 16 * s, hLY + 1.5 * s, 2.6 * s, 0, 6.283); g.fill();
        blink -= d; if (blink < -0.12) blink = 2 + Math.random() * 3;
        if (blink > 0) { g.beginPath(); g.arc(hLX + 3 * s, hLY - 3 * s, 1.8 * s, 0, 6.283); g.fill(); }
        else { g.strokeStyle = C.bg; g.lineWidth = 1.5 * s; g.beginPath(); g.moveTo(hLX + 1.5 * s, hLY - 3 * s); g.lineTo(hLX + 4.5 * s, hLY - 3 * s); g.stroke(); }
        const flop = Math.sin(phase * 2) * 2 * s * amp + Math.min(4, Math.abs(vx) / 40) * s;
        g.fillStyle = C.coral; g.beginPath(); g.moveTo(hLX - 3 * s, hLY - 9 * s); g.lineTo(hLX - 11 * s - flop, hLY + 7 * s - strain * 3 * s); g.lineTo(hLX + 1 * s, hLY - 1 * s); g.closePath(); g.fill();
        const nnx = hLX - shX, nny = hLY - shY, nl = Math.hypot(nnx, nny) || 1;
        g.strokeStyle = C.cyan; g.lineWidth = 3.5 * s; g.beginPath();
        g.moveTo(colX - nny / nl * 6 * s, colY + nnx / nl * 6 * s); g.lineTo(colX + nny / nl * 6 * s, colY - nnx / nl * 6 * s); g.stroke();
        if (bs === 2) { g.fillStyle = C.green; g.beginPath(); g.arc(hLX + 15 * s, hLY + 6 * s, 6, 0, 6.283); g.fill(); }
        g.restore();

        // ball
        if (bs === 1) {
          g.fillStyle = C.green; g.beginPath(); g.arc(bx, by, 7, 0, 6.283); g.fill();
          g.strokeStyle = C.cream; g.globalAlpha = 0.7; g.lineWidth = 1.5; g.beginPath(); g.arc(bx, by, 4.5, bx * 0.1, bx * 0.1 + 2.5); g.stroke(); g.globalAlpha = 1;
        }
        // leash
        const taut = Math.hypot(cX - hx, cY - hy) / LEN;
        g.strokeStyle = taut > 0.96 ? C.coral : C.cyan; g.lineWidth = taut > 0.96 ? 3.2 : 2.4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(rx[0], ry[0]); for (let i = 1; i < NR; i++) g.lineTo(rx[i], ry[i]); g.stroke();
        // hand and sleeve
        g.strokeStyle = C.violet; g.lineWidth = 18; g.beginPath(); g.moveTo(hx + 60, hy - 160); g.lineTo(hx + 8, hy - 12); g.stroke();
        g.fillStyle = C.cream; g.beginPath(); g.arc(hx, hy, 10, 0, 6.283); g.fill();
        g.strokeStyle = C.amber; g.lineWidth = 3; g.beginPath(); g.arc(hx, hy + 2, 7, 0.3, 2.8); g.stroke();
        if (bs === 0) { g.fillStyle = C.green; g.beginPath(); g.arc(hx - 15, hy - 2, 7, 0, 6.283); g.fill(); }
        hint(g, 'drag to lead the dog, tap to throw the ball');
      };
    },
  });
})();
