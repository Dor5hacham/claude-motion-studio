/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground claw crane toy: aim a swinging claw over a pile of soft round prizes and try to carry one to the chute (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;

  EX.add({
    cat: 'play', id: 'w4claw-crane-toy', title: 'Claw crane toy', aka: 'claw machine, prize grabber, arcade crane game, pendulum claw on a cable, slippery grip', tool: 'Canvas 2D + pendulum and soft circle physics', runs: 'CPU',
    notice: 'A claw hangs on a cable above a pile of soft round prizes, goes down, closes and tries to carry one prize to the chute on the left. The cable is a pendulum that the trolley acceleration pushes, the prizes are circles that push each other apart, and each second the held prize can slip out by chance (more when the claw swings). Drag to aim the claw and release to drop it; leave it alone and it plays by itself.',
    use: 'game feel prototypes, playful hero sections, pendulum and chance explainers',
    params: [
      { key: 'prizes', label: 'Prizes', min: 8, max: 40, step: 1, value: 26 },
      { key: 'grip', label: 'Grip strength', min: 0, max: 1, step: 0.05, value: 0.7 },
      { key: 'swing', label: 'Cable swing', min: 0, max: 2, step: 0.05, value: 1 },
      { key: 'speed', label: 'Trolley speed', min: 80, max: 500, step: 10, value: 260 },
    ],
    prompt: 'An arcade claw crane toy seen from the side: a glass cabinet with {prizes} soft round prizes with tiny eyes in a pile, a claw on a cable that swings like a pendulum (swing amount {swing}) under a trolley that moves at {speed} px per second, the claw drops, closes on a prize and carries it to a chute on the left, grip strength {grip} so the prize sometimes slips out and falls back, flat vector style in cream, coral, amber, cyan and violet on a near-black background.',
    controls: [
      { label: 'Drop claw', fn: L => { if (L.drop) L.drop(); } },
      { label: 'Shake pile', fn: L => { if (L.shake) L.shake(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MP = 40, LEFT = 50, RIGHT = 590, TOP = 14, FLOOR = 310, DIV = 134, DIVY = 232, RAIL = 30, L0 = 46, GR = 900, CHUTE = 90;
      const x = new Float32Array(MP), y = new Float32Array(MP), vx = new Float32Array(MP), vy = new Float32Array(MP), ox = new Float32Array(MP), oy = new Float32Array(MP);
      const r = new Float32Array(MP), sq = new Float32Array(MP), gone = new Float32Array(MP), col = new Uint8Array(MP);
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream];
      const rnd = EX.rng(11);
      let N = 0, tx = 360, tvx = 0, aim = 360, ptr = 360, th = 0, om = 0, len = L0, open = 1, state = 0, st = 0, held = -1, won = 0, time = 0, last = -9, down = false;
      let hx = 360, hy = RAIL + L0, hvx = 0, hvy = 0, msg = '', msgT = 0, autoT = 0.6, armed = false;
      const place = (i, top) => { x[i] = DIV + 36 + rnd() * (RIGHT - DIV - 72); y[i] = top ? TOP + 24 : 90 + rnd() * 200; vx[i] = 0; vy[i] = 0; gone[i] = 0; ox[i] = x[i]; oy[i] = y[i]; };
      const build = () => {
        N = L.p.prizes | 0;
        for (let i = 0; i < N; i++) { r[i] = 13 + rnd() * 7; col[i] = i % cols.length; place(i, false); }
        if (held >= N) held = -1;
      };
      build();
      const drop = () => { if (state === 0) { state = 1; st = 0; armed = false; } };
      L.drop = drop;
      L.shake = () => { for (let i = 0; i < N; i++) if (i !== held) { vy[i] -= 250 + rnd() * 350; vx[i] += (rnd() - 0.5) * 400; } };
      const px = e => { const b = stage.getBoundingClientRect(); return Math.max(LEFT + 26, Math.min(RIGHT - 26, (e.clientX - b.left) * W / b.width)); };
      stage.addEventListener('pointerdown', e => { down = true; ptr = px(e); last = time; armed = false; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { ptr = px(e); last = time; armed = false; });
      stage.addEventListener('pointerup', () => { if (down) { down = false; last = time; drop(); } });
      stage.addEventListener('pointercancel', () => { down = false; });
      const say = (s) => { msg = s; msgT = 1.6; };
      const letGo = () => { if (held >= 0) { vx[held] = hvx; vy[held] = hvy; ox[held] = x[held]; oy[held] = y[held]; held = -1; } };
      return (t, dt) => {
        const d = Math.max(1e-4, Math.min(dt, 0.05));
        time += d; st += d; msgT -= d;
        if ((L.p.prizes | 0) !== N) build();
        const user = time - last <= 2.5 || down;
        if (state === 0) {
          if (user) aim = ptr;
          else {
            autoT -= d;
            if (!armed && autoT <= 0) {
              aim = DIV + 40 + rnd() * (RIGHT - DIV - 80);
              for (let k = 0; k < 8; k++) { const i = (rnd() * N) | 0; if (!gone[i] && x[i] > DIV + 28) { aim = x[i]; break; } }
              aim = Math.max(LEFT + 26, Math.min(RIGHT - 26, aim)); armed = true;
            }
            if (armed && Math.abs(tx - aim) < 3 && Math.abs(tvx) < 30) { drop(); autoT = 0.7; }
          }
        }
        // trolley and pendulum
        const tgt = state >= 4 ? CHUTE : aim, sp = L.p.speed;
        const want = Math.max(-sp, Math.min(sp, (tgt - tx) * 7));
        const dv = Math.max(-sp * 6 * d, Math.min(sp * 6 * d, want - tvx));
        tvx += dv; tx += tvx * d;
        if (tx < LEFT + 26) { tx = LEFT + 26; tvx = 0; } else if (tx > RIGHT - 26) { tx = RIGHT - 26; tvx = 0; }
        om += (-(GR / len) * Math.sin(th) - (dv / d) / (len + 60) * 0.5 * L.p.swing * Math.cos(th)) * d;
        om *= Math.exp(-0.9 * d); th += om * d;
        if (th > 1.1) { th = 1.1; om = 0; } else if (th < -1.1) { th = -1.1; om = 0; }
        if (state === 1) len += 240 * d;
        else if (state === 3) len -= 200 * d;
        const lim = Math.asin(Math.min(1, Math.max(0.05, Math.min(tx - LEFT - 14, RIGHT - 14 - tx) / len)));
        if (th > lim) { th = lim; om = -Math.abs(om) * 0.3; } else if (th < -lim) { th = -lim; om = Math.abs(om) * 0.3; }
        const sn = Math.sin(th), cs = Math.cos(th);
        const nhx = tx + sn * len, nhy = RAIL + cs * len;
        hvx = (nhx - hx) / d; hvy = (nhy - hy) / d; hx = nhx; hy = nhy;
        const gx = hx + sn * 30, gy = hy + cs * 30;
        // claw states: 0 idle, 1 going down, 2 closing, 3 lifting, 4 carrying, 5 releasing
        let ot = 1;
        if (state === 1) {
          let touch = gy + 8 >= FLOOR;
          for (let i = 0; i < N && !touch; i++) if (!gone[i] && Math.hypot(x[i] - gx, y[i] - gy) < r[i] * 0.8) touch = true;
          if (touch) { state = 2; st = 0; }
        } else if (state === 2) {
          ot = 0;
          if (st >= 0.35) {
            let best = 1e9;
            for (let i = 0; i < N; i++) { const dd = Math.hypot(x[i] - gx, y[i] - gy); if (!gone[i] && dd < r[i] + 12 && dd < best) { best = dd; held = i; } }
            if (held < 0) say('missed');
            state = 3; st = 0;
          }
        } else if (state === 3) {
          ot = 0;
          if (len <= L0) { len = L0; state = held >= 0 ? 4 : 0; st = 0; autoT = 0.5; }
        } else if (state === 4) {
          ot = 0;
          if (held < 0) { state = 0; autoT = 0.5; }
          else if (Math.abs(tx - CHUTE) < 3) { state = 5; st = 0; letGo(); }
        } else if (state === 5) {
          if (st > 0.6) { state = 0; autoT = 0.3; }
        }
        if (held >= 0) {
          ot = Math.max(0, Math.min(1, (r[held] - 4) / 16));
          const slip = ((1 - L.p.grip) * 0.7 + Math.abs(om) * 0.35 * (1 - L.p.grip * 0.5)) * d;
          if ((state === 3 || state === 4) && rnd() < slip) { letGo(); say('slipped'); }
        }
        open += (ot - open) * Math.min(1, 14 * d);
        if (held >= 0) { const k = Math.min(1, 22 * d); x[held] += (gx - x[held]) * k; y[held] += (gy - y[held]) * k; }
        // prizes
        const SUB = 2, h = d / SUB;
        for (let s = 0; s < SUB; s++) {
          for (let i = 0; i < N; i++) {
            if (i === held) continue;
            ox[i] = x[i]; oy[i] = y[i];
            vy[i] += GR * h; x[i] += vx[i] * h; y[i] += vy[i] * h;
          }
          for (let it = 0; it < 3; it++) {
            for (let i = 0; i < N; i++) {
              for (let j = i + 1; j < N; j++) {
                const dx = x[j] - x[i], dy = y[j] - y[i], rr = r[i] + r[j], d2 = dx * dx + dy * dy;
                if (d2 >= rr * rr) continue;
                const dd = Math.sqrt(d2) || 0.01, p = (rr - dd) / dd, wi = i === held ? 0 : j === held ? 1 : 0.5, wj = j === held ? 0 : i === held ? 1 : 0.5;
                x[i] -= dx * p * wi; y[i] -= dy * p * wi; x[j] += dx * p * wj; y[j] += dy * p * wj;
              }
            }
            for (let i = 0; i < N; i++) {
              if (i === held) continue;
              const cy = Math.max(DIVY, Math.min(FLOOR, y[i])), dx = x[i] - DIV, dy = y[i] - cy, dd = Math.hypot(dx, dy) || 0.01;
              if (dd < r[i] + 3) { const p = (r[i] + 3 - dd) / dd; x[i] += (dx || 0.01) * p; y[i] += dy * p; }
              if (x[i] < LEFT + r[i]) x[i] = LEFT + r[i]; else if (x[i] > RIGHT - r[i]) x[i] = RIGHT - r[i];
              if (y[i] < TOP + r[i]) y[i] = TOP + r[i];
              if (y[i] > FLOOR - r[i]) { if (it === 0 && vy[i] > 220) sq[i] = Math.min(0.3, vy[i] / 1600); y[i] = FLOOR - r[i]; }
            }
          }
          for (let i = 0; i < N; i++) {
            if (i === held) continue;
            let ux = (x[i] - ox[i]) / h * 0.997, uy = (y[i] - oy[i]) / h * 0.997;
            if (y[i] >= FLOOR - r[i] - 0.5) ux *= 0.9;
            const v = Math.hypot(ux, uy); if (v > 1200) { ux *= 1200 / v; uy *= 1200 / v; }
            vx[i] = ux; vy[i] = uy;
          }
        }
        for (let i = 0; i < N; i++) {
          sq[i] *= Math.exp(-7 * d);
          if (gone[i] > 0) { gone[i] += d; if (gone[i] > 1) place(i, true); }
          else if (i !== held && x[i] < DIV && y[i] > FLOOR - r[i] - 3) { gone[i] = 0.001; won++; say('you won one'); }
        }

        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.globalAlpha = 0.28; g.fillRect(LEFT, TOP, RIGHT - LEFT, FLOOR - TOP); g.globalAlpha = 1;
        g.fillRect(LEFT - 6, FLOOR, RIGHT - LEFT + 12, 10);
        g.strokeStyle = C.navy; g.lineWidth = 3; g.strokeRect(LEFT, TOP, RIGHT - LEFT, FLOOR - TOP);
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = C.cream; g.globalAlpha = 0.6; g.lineWidth = 5;
        g.beginPath(); g.moveTo(DIV, DIVY); g.lineTo(DIV, FLOOR - 3); g.stroke();
        g.globalAlpha = 0.35; g.lineWidth = 2;
        g.beginPath(); g.moveTo(LEFT + 6, RAIL - 6); g.lineTo(RIGHT - 6, RAIL - 6); g.stroke();
        const ay = DIVY - 26 + Math.sin(time * 4) * 4;
        g.beginPath(); g.moveTo(CHUTE, ay - 16); g.lineTo(CHUTE, ay); g.moveTo(CHUTE - 7, ay - 7); g.lineTo(CHUTE, ay); g.lineTo(CHUTE + 7, ay - 7); g.stroke();
        g.globalAlpha = 1;
        for (let i = 0; i < N; i++) {
          const k = gone[i] > 0 ? Math.max(0, 1 - gone[i] * 1.6) : 1; if (k <= 0) continue;
          const rx = r[i] * (1 + sq[i]) * k, ry = r[i] * (1 - sq[i]) * k, cy = y[i] + (r[i] - ry) * (gone[i] > 0 ? 0 : 1);
          g.fillStyle = cols[col[i]]; g.beginPath(); g.ellipse(x[i], cy, rx, ry, 0, 0, 6.2832); g.fill();
          g.fillStyle = C.bg; g.beginPath();
          g.arc(x[i] - rx * 0.32, cy - ry * 0.12, rx * 0.11, 0, 6.2832); g.arc(x[i] + rx * 0.32, cy - ry * 0.12, rx * 0.11, 0, 6.2832); g.fill();
        }
        g.strokeStyle = C.cream; g.lineWidth = 2; g.globalAlpha = 0.8;
        g.beginPath(); g.moveTo(tx, RAIL); g.lineTo(hx, hy); g.stroke(); g.globalAlpha = 1;
        g.fillStyle = C.amber; g.fillRect(tx - 16, RAIL - 12, 32, 12);
        g.save(); g.translate(hx, hy); g.rotate(-th);
        g.lineWidth = 4; g.beginPath();
        for (let s = -1; s <= 1; s += 2) { g.moveTo(s * 6, 4); g.lineTo(s * (10 + 14 * open), 17); g.lineTo(s * (3 + 16 * open), 37); }
        g.stroke();
        g.fillStyle = C.coral; g.fillRect(-10, -6, 20, 12);
        g.restore();
        g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textBaseline = 'alphabetic';
        g.globalAlpha = 0.5; g.textAlign = 'left'; g.fillText('drag to aim, release to drop the claw', 14, H - 14);
        g.globalAlpha = msgT > 0 ? 0.95 : 0.6; g.textAlign = 'right'; g.fillText(msgT > 0 ? msg : 'won ' + won, W - 14, H - 14);
        g.globalAlpha = 1; g.textAlign = 'left';
      };
    },
  });
})();
