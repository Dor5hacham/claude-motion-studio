/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground bowling: a lane seen from above at an angle, a hooking ball you swipe and ten pins that scatter and fall (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, LEN = 9, K = 1, YN = 352, YH = -162, HW = 150, UP = 0.8, BR = 0.2, PR = 0.12, PH = 0.75, V0 = 0.3;
  let PX = 0, PY = 0, WX = 0, WV = 0;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  /** Projects a lane point (x across, v along) to stage pixels in PX, PY and returns the scale. */
  const proj = (x, v) => { const s = 1 / (1 + K * v / LEN); PX = 320 + x * HW * s; PY = YH + (YN - YH) * s; return s; };
  /** Maps stage pixels back to the lane plane in WX, WV. */
  const unproj = (sx, sy) => { const s = clamp((sy - YH) / (YN - YH), 0.45, 1.05); WV = (1 / s - 1) * LEN / K; WX = (sx - 320) / (HW * s); };
  /** The oil ends past the middle of the lane, so the hook bites late. */
  const bite = u => { const k = clamp((u - 0.35) / 0.4, 0, 1); return 0.2 + 0.8 * k * k * (3 - 2 * k); };
  /** Moves a free ball one step. */
  const roll = (b, d) => {
    if (b.gut) { b.x += (Math.sign(b.x) * 1.13 - b.x) * Math.min(1, d * 12); b.vx = 0; }
    else { b.vx += b.spin * 7 * bite(b.v / LEN) * d; b.x += b.vx * d; if (Math.abs(b.x) > 1) b.gut = 1; }
    b.v += b.vv * d;
  };

  EX.add({
    cat: 'play', id: 'w4bowl-hook-lane', title: 'Hook ball bowling', aka: 'ten pin bowling, bowling lane, hook shot, strike and spare, pin scatter, circle collisions', tool: 'Canvas 2D + circle collisions', runs: 'CPU',
    notice: 'A bowling ball rolls down a lane seen from above at an angle, curves late as its spin bites, and scatters ten pins that knock each other over. The ball and pins are circles on the lane plane with mass, bounce and friction, and a simple perspective turns that plane into the picture. Swipe up the lane to roll: aim to one side and the hook curves the ball back, or click a pin to roll straight at it.',
    use: 'game feel prototypes, physics explainers, playful hero sections',
    params: [
      { key: 'speed', label: 'Ball speed', min: 4, max: 12, step: 0.5, value: 7 },
      { key: 'hook', label: 'Hook', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'weight', label: 'Ball weight', min: 1, max: 8, step: 0.5, value: 4.5 },
      { key: 'bounce', label: 'Pin bounce', min: 0.3, max: 1, step: 0.05, value: 0.75 },
    ],
    prompt: 'A bowling lane seen from above at an angle, a violet ball rolling at speed {speed} with hook {hook} that curves late into the pocket, ball weight {weight} times a pin, ten cream pins with coral stripes scattering with bounce {bounce} and falling over, warm wood lane on a near-black background, flat vector style.',
    controls: [{ label: 'New rack', fn: L => { if (L.rack) L.rack(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(11);
      const pins = [];
      for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) pins.push({ hx: (i - r / 2) * 0.578, hv: LEN - 1.9 + r * 0.5, x: 0, v: 0, vx: 0, vv: 0, fall: 0, fx: 0, fv: 1, off: 0, a: 1, drop: 0 });
      const ball = { x: 0, v: V0, vx: 0, vv: 0, spin: 0, gut: 0, rot: 0 };
      const ghost = { x: 0, v: 0, vx: 0, vv: 0, spin: 0, gut: 0 };
      /** @type {any[]} */
      const order = [...pins, ball];
      const byDepth = (a, b) => b.v - a.v;
      let state = 'aim', st = 0, ballNo = 1, idle = 9, drag = false, sx0 = 0, sy0 = 0, sx1 = 0, sy1 = 0, msg = '', msgT = 9, strikes = 0, before = 10, ar = 0, aspin = 0, ax = 0, queued = false;
      const rack = () => {
        for (let k = 0; k < 10; k++) { const p = pins[k]; p.x = p.hx; p.v = p.hv; p.vx = 0; p.vv = 0; p.fall = 0; p.off = 0; p.a = 1; p.drop = 1 + k * 0.04; }
        ball.x = 0; ball.v = V0; ball.vx = 0; ball.vv = 0; ball.spin = 0; ball.gut = 0;
        state = 'aim'; st = 0; ballNo = 1; before = 10;
      };
      L.rack = () => { rack(); idle = 0; queued = false; };
      rack();
      const standing = () => { let n = 0; for (let k = 0; k < 10; k++) if (!pins[k].off && !pins[k].fall) n++; return n; };
      const launch = () => { ball.v = V0; ball.vv = L.p.speed; ball.vx = ar * L.p.speed; ball.spin = aspin; ball.gut = 0; before = standing(); state = 'roll'; st = 0; };
      const setGhost = (ratio, spin) => { ghost.x = ax; ghost.v = V0; ghost.vv = L.p.speed; ghost.vx = ratio * L.p.speed; ghost.spin = spin; ghost.gut = 0; };
      const aim = () => {
        const len = Math.hypot(sx1 - sx0, sy1 - sy0);
        if (len < 10) { unproj(sx1, sy1); ar = WV > 1.2 ? clamp((WX - ax) / (WV - V0), -0.3, 0.3) : 0; aspin = 0; return; }
        unproj(sx1, sy1); const x1 = WX, v1 = WV; unproj(sx0, sy0);
        ar = clamp(0.6 * (x1 - WX) / Math.max(0.8, v1 - WV), -0.16, 0.16);
        aspin = L.p.hook * clamp(-ar * 12, -1, 1);
      };
      /** Picks a launch angle for the idle player by trying a fan of rolls. */
      const autoRoll = () => {
        const side = rnd() < 0.5 ? -1 : 1;
        let tx = side * 0.12 + (rnd() - 0.5) * 0.3, tv = LEN - 1.9, n = 0, mx = 0, mv = 0;
        for (let k = 0; k < 10; k++) if (!pins[k].off && !pins[k].fall) { mx += pins[k].x; mv += pins[k].v; n++; }
        if (n && n < 10) { tx = mx / n + (rnd() - 0.5) * 0.2; tv = mv / n; }
        ax = ball.x = side * (0.2 + 0.4 * rnd());
        aspin = -side * L.p.hook;
        let best = 9;
        for (let a = -0.3; a <= 0.3; a += 0.01) {
          setGhost(a, aspin);
          for (let i = 0; i < 400 && ghost.v < tv; i++) roll(ghost, 0.02);
          const err = ghost.gut ? 5 : Math.abs(ghost.x - tx);
          if (err < best) { best = err; ar = a; }
        }
        launch();
      };
      const topple = (p, nx, nv) => {
        if (p.fall) return;
        const sp = Math.hypot(p.vx, p.vv);
        p.fall = 0.001; p.fx = sp > 0.05 ? p.vx / sp : nx; p.fv = sp > 0.05 ? p.vv / sp : nv;
      };
      /** Resolves two overlapping circles; returns the closing speed. */
      const hit = (a, b, ma, mb, rr, e) => {
        const dx = b.x - a.x, dv = b.v - a.v, dd = dx * dx + dv * dv;
        if (dd >= rr * rr || dd < 1e-9) return 0;
        const dist = Math.sqrt(dd), nx = dx / dist, nv = dv / dist, im = 1 / ma, jm = 1 / mb, pen = (rr - dist) / (im + jm);
        a.x -= nx * pen * im; a.v -= nv * pen * im; b.x += nx * pen * jm; b.v += nv * pen * jm;
        const rel = (b.vx - a.vx) * nx + (b.vv - a.vv) * nv;
        if (rel >= 0) return 0;
        const j = -(1 + e) * rel / (im + jm);
        a.vx -= j * im * nx; a.vv -= j * im * nv; b.vx += j * jm * nx; b.vv += j * jm * nv;
        HNX = nx; HNV = nv;
        return -rel;
      };
      let HNX = 0, HNV = 1;
      const step = d => {
        const e = L.p.bounce;
        if (state === 'roll') {
          roll(ball, d);
          ball.rot += ball.vv * d / BR;
          if (!ball.gut) for (let k = 0; k < 10; k++) {
            const p = pins[k]; if (p.off) continue;
            if (hit(ball, p, L.p.weight, 1, BR + PR, e * 0.9) > 0.3) topple(p, HNX, HNV);
          }
        }
        for (let k = 0; k < 10; k++) {
          const p = pins[k]; if (p.off) continue;
          for (let q = k + 1; q < 10; q++) {
            const o = pins[q]; if (o.off) continue;
            if (hit(p, o, 1, 1, PR * 2, e) > 0.45) { topple(p, -HNX, -HNV); topple(o, HNX, HNV); }
          }
          p.x += p.vx * d; p.v += p.vv * d;
          const f = Math.exp(-(p.fall ? 1.8 : 6) * d); p.vx *= f; p.vv *= f;
          if (Math.abs(p.x) > 1.16) { p.x = Math.sign(p.x) * 1.16; p.vx *= -0.5; }
          if (p.v > LEN + 0.9) { p.v = LEN + 0.9; p.vv *= -0.4; }
          if (p.fall && p.fall < 1) p.fall = Math.min(1, p.fall + d / 0.3);
          if (p.drop > 0) p.drop = Math.max(0, p.drop - d * 1.2);
        }
      };
      const at = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(e); idle = 0;
        drag = true; queued = false; sx0 = sx1 = x; sy0 = sy1 = y;
        ax = clamp((x - 320) / (HW * 0.955), -0.8, 0.8);
        aim();
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => { idle = 0; if (!drag) return; const [x, y] = at(e); sx1 = x; sy1 = y; aim(); });
      stage.addEventListener('pointerup', () => { if (!drag) return; drag = false; aim(); queued = true; });
      stage.addEventListener('pointercancel', () => { drag = false; });

      const quad = (xa, xb, va, vb) => {
        g.beginPath();
        proj(xa, va); g.moveTo(PX, PY); proj(xb, va); g.lineTo(PX, PY); proj(xb, vb); g.lineTo(PX, PY); proj(xa, vb); g.lineTo(PX, PY);
        g.closePath(); g.fill();
      };
      const drawLane = () => {
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; quad(-1.28, 1.28, -0.7, LEN + 1.1);
        g.globalAlpha = 0.24; g.fillStyle = C.amber; quad(-1, 1, -0.7, LEN + 0.35); g.globalAlpha = 1;
        g.globalAlpha = 0.6; g.fillStyle = C.bg; quad(-1.28, 1.28, LEN + 0.35, LEN + 1.1); g.globalAlpha = 1;
        g.strokeStyle = C.cream; g.globalAlpha = 0.07; g.lineWidth = 1; g.beginPath();
        for (let i = -4; i <= 4; i++) { proj(i * 0.2, -0.7); g.moveTo(PX, PY); proj(i * 0.2, LEN + 0.35); g.lineTo(PX, PY); }
        g.stroke();
        g.globalAlpha = 0.35; g.lineWidth = 2; g.beginPath(); proj(-1, 0.9); g.moveTo(PX, PY); proj(1, 0.9); g.lineTo(PX, PY); g.stroke();
        g.globalAlpha = 0.55; g.fillStyle = C.coral;
        for (let i = -3; i <= 3; i++) {
          const v = 3.4 - Math.abs(i) * 0.28, x = i * 0.25;
          g.beginPath(); proj(x - 0.05, v); g.moveTo(PX, PY); proj(x + 0.05, v); g.lineTo(PX, PY); proj(x, v + 0.45); g.lineTo(PX, PY); g.closePath(); g.fill();
        }
        g.globalAlpha = 0.16; g.fillStyle = C.cream;
        for (let k = 0; k < 10; k++) { const s = proj(pins[k].hx, pins[k].hv); g.beginPath(); g.ellipse(PX, PY, PR * HW * s * 0.6, PR * HW * s * 0.3, 0, 0, 6.2832); g.fill(); }
        g.globalAlpha = 1;
      };
      const drawPin = p => {
        const t = p.fall, sm = t * t * (3 - 2 * t), ang = sm * 1.5708, sn = Math.sin(ang) * PH, cs = Math.cos(ang) * PH;
        const lift = p.drop > 0 ? Math.min(1, p.drop) ** 2 * 1.6 : 0;
        const s = proj(p.x, p.v), bx = PX, gy = PY, by = PY - (lift + PR * 0.5 * sm) * s * HW * UP, w = PR * 2 * HW * s;
        const s2 = proj(p.x + p.fx * sn, p.v + p.fv * sn), tx = PX, ty = PY - (cs + lift + PR * 0.5 * sm) * s2 * HW * UP;
        g.globalAlpha = 0.35 * p.a; g.fillStyle = C.bg;
        g.beginPath(); g.ellipse(bx, gy, w * 0.6, w * 0.27, 0, 0, 6.2832); g.fill();
        g.globalAlpha = p.a; g.lineCap = 'round'; g.strokeStyle = C.cream;
        const X = u => bx + (tx - bx) * u, Y = u => by + (ty - by) * u;
        g.lineWidth = w; g.beginPath(); g.moveTo(X(0.12), Y(0.12)); g.lineTo(X(0.5), Y(0.5)); g.stroke();
        g.lineWidth = w * 0.5; g.beginPath(); g.moveTo(X(0.5), Y(0.5)); g.lineTo(X(0.86), Y(0.86)); g.stroke();
        g.lineWidth = w * 0.72; g.beginPath(); g.moveTo(X(0.9), Y(0.9)); g.lineTo(X(0.91), Y(0.91)); g.stroke();
        g.lineCap = 'butt'; g.strokeStyle = C.coral; g.lineWidth = w * 0.52;
        g.beginPath(); g.moveTo(X(0.66), Y(0.66)); g.lineTo(X(0.71), Y(0.71)); g.moveTo(X(0.75), Y(0.75)); g.lineTo(X(0.8), Y(0.8)); g.stroke();
        g.globalAlpha = 1;
      };
      const drawBall = () => {
        const s = proj(ball.x, ball.v), r = BR * HW * s, cx = PX, cy = PY - r * (ball.gut ? 0.45 : UP);
        g.globalAlpha = 0.4; g.fillStyle = C.bg; g.beginPath(); g.ellipse(cx, PY, r * 1.05, r * 0.42, 0, 0, 6.2832); g.fill(); g.globalAlpha = 1;
        g.fillStyle = C.violet; g.beginPath(); g.arc(cx, cy, r, 0, 6.2832); g.fill();
        g.globalAlpha = 0.3; g.fillStyle = C.cream; g.beginPath(); g.arc(cx - r * 0.35, cy - r * 0.4, r * 0.28, 0, 6.2832); g.fill(); g.globalAlpha = 1;
        const face = Math.cos(ball.rot);
        if (face > 0.05) {
          const hy = cy - Math.sin(ball.rot) * r * 0.75, hr = r * 0.11;
          g.fillStyle = C.bg;
          for (let k = -1; k <= 1; k++) { g.beginPath(); g.ellipse(cx + k * r * 0.26 + ball.spin * r * 0.2, hy - (k ? 0 : r * 0.2 * face), hr, hr * face, 0, 0, 6.2832); g.fill(); }
        }
      };
      const say = s => { msg = s; msgT = 0; };

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        st += d; idle += d; msgT += d;
        for (let i = 0; i < 4; i++) step(d / 4);
        if (state === 'aim') {
          if (drag || queued) ball.x = ax;
          if (queued && !drag && st > 0.3) { queued = false; launch(); }
          else if (!drag && !queued && st > (idle > 4 ? 0.9 : 4)) autoRoll();
        } else if (state === 'roll') {
          if (ball.v > LEN + 1.2 || st > 6 || (ball.vv < 0.4 && st > 0.5)) { state = 'settle'; st = 0; }
        } else if (state === 'settle') {
          if (st > 1.3) {
            const left = standing(), down = before - left;
            if (!left) { say(ballNo === 1 ? 'Strike!' : 'Spare!'); if (ballNo === 1) strikes++; }
            else say(down ? down + ' down' : ball.gut ? 'Gutter ball' : 'Missed');
            state = 'sweep'; st = 0;
          }
        } else {
          for (let k = 0; k < 10; k++) if (pins[k].fall) pins[k].a = Math.max(0, pins[k].a - d * 2.5);
          if (st > 0.6) {
            const left = standing(), no = ballNo;
            if (no === 1 && left > 0) {
              for (let k = 0; k < 10; k++) if (pins[k].fall) pins[k].off = 1;
              ball.x = 0; ball.v = V0; ball.vx = 0; ball.vv = 0; ball.spin = 0; ball.gut = 0; state = 'aim'; st = 0; ballNo = 2;
            } else rack();
          }
        }

        drawLane();
        if (drag) {
          setGhost(ar, aspin);
          g.fillStyle = C.cyan;
          for (let i = 0; i < 300 && ghost.v < LEN - 1.4; i++) {
            roll(ghost, 0.02);
            if (i % 3 === 0) { const s = proj(ghost.x, ghost.v); g.globalAlpha = 0.75; g.beginPath(); g.arc(PX, PY - 2, 4.5 * s, 0, 6.2832); g.fill(); }
          }
          g.globalAlpha = 1;
        }
        order.sort(byDepth);
        for (let i = 0; i < 11; i++) {
          const o = order[i];
          if (o === ball) { if (ball.v < LEN + 0.6) drawBall(); }
          else if (!o.off && o.a > 0) drawPin(o);
        }
        g.textBaseline = 'alphabetic';
        if (msgT < 2.6) {
          const pop = EX.ease.back(Math.min(1, msgT / 0.3));
          g.globalAlpha = Math.min(1, (2.6 - msgT) * 2); g.fillStyle = C.amber; g.textAlign = 'left';
          g.font = '700 ' + (16 + 12 * pop).toFixed(1) + 'px system-ui, sans-serif'; g.fillText(msg, 16, 40);
        }
        g.globalAlpha = 0.7; g.fillStyle = C.cream; g.textAlign = 'right'; g.font = '16px system-ui, sans-serif';
        g.fillText('ball ' + ballNo + ' of 2', W - 16, 30);
        g.fillText('strikes ' + strikes, W - 16, 52);
        g.globalAlpha = 0.5; g.textAlign = 'left'; g.font = '16px system-ui, sans-serif';
        g.fillText('swipe up to roll', 12, H - 14);
        g.globalAlpha = 1;
      };
    },
  });
})();
