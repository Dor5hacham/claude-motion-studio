/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground rope toy: a scarfed character that swings on a grapple rope through a sky of anchor rings (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4grapple-swing', title: 'Grapple swing', aka: 'Grappling hook, rope swing runner, pendulum traversal, hook and release, web swing toy', tool: 'Canvas 2D + rope constraint', runs: 'CPU',
    notice: 'A small round character with a scarf swings through an endless night sky of anchor rings and plays by itself when you leave it alone. The rope is a distance limit: when the character is farther from the anchor than the rope length, it is put back on the circle and its outward speed is removed, which gives a true pendulum. Press near an anchor ring to shoot a rope to it, hold to swing, and let go to fly.',
    use: 'game feel prototypes, traversal mechanics, pendulum explainers, playful hero sections',
    params: [
      { key: 'gravity', label: 'Gravity', min: 300, max: 1800, step: 20, value: 900 },
      { key: 'rope', label: 'Rope length', min: 50, max: 180, step: 2, value: 115 },
      { key: 'gap', label: 'Anchor gap', min: 110, max: 280, step: 5, value: 170 },
    ],
    prompt: 'A small round coral character with an amber scarf swings on a rope through a scrolling night sky of glowing cyan anchor rings, gravity {gravity}, rope length {rope}, anchor gap {gap}, pendulum motion with a release into a long arc, a fading cyan motion trail and thin cream speed lines, a soft violet cloud floor that bounces the character back up, flat vector style on a near-black background.',
    controls: [{ label: 'Boost', fn: L => { if (L.boost) L.boost(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(41);
      const NA = 12, NT = 36, NS = 70, FLOOR = 318;
      const ax = new Float32Array(NA), ay = new Float32Array(NA), pulse = new Float32Array(NA);
      const tx = new Float32Array(NT), ty = new Float32Array(NT);
      const sx = new Float32Array(NS), sy = new Float32Array(NS), sd = new Float32Array(NS);
      let x = 120, y = 170, vx = 280, vy = -140, att = -1, rope = 115, cam = -90, camV = 0, nextX = 60;
      let tAcc = 0, time = 0, lastIn = -9, held = false, hov = -1, attT = 0, freeT = 1, bounce = 0;
      for (let i = 0; i < NA; i++) { nextX += L.p.gap * (0.75 + 0.5 * rnd()); ax[i] = nextX; ay[i] = 30 + rnd() * 80; }
      for (let i = 0; i < NS; i++) { sx[i] = rnd() * W; sy[i] = rnd() * 300; sd[i] = 0.08 + rnd() * 0.5; }
      for (let i = 0; i < NT; i++) { tx[i] = x; ty[i] = y; }
      const near = (wx, wy) => { let b = -1, bd = 1e12; for (let i = 0; i < NA; i++) { const d2 = (ax[i] - wx) ** 2 + (ay[i] - wy) ** 2; if (d2 < bd) { bd = d2; b = i; } } return b; };
      const attach = i => { att = i; rope = Math.max(30, Math.hypot(ax[i] - x, ay[i] - y)); pulse[i] = 1; attT = 0; };
      L.boost = () => { att = -1; held = false; freeT = 0; vx = Math.max(vx, 0) + 380; vy = -360; };
      stage.addEventListener('pointerdown', e => {
        const [px, py] = at(stage, e);
        stage.setPointerCapture(e.pointerId);
        held = true; lastIn = time; attach(near(px + cam, py));
      });
      stage.addEventListener('pointermove', e => {
        const [px, py] = at(stage, e);
        hov = near(px + cam, py);
        if (held) lastIn = time;
      });
      const up = () => { if (held) { held = false; att = -1; freeT = 0; lastIn = time; } };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { hov = -1; });
      const step = d => {
        const G = L.p.gravity, auto = time - lastIn > 2.2;
        if (held) lastIn = time;
        if (auto) {
          if (att < 0) {
            if (vy > 0 && freeT > 0.22) {
              let b = -1, bs = 1e9;
              for (let i = 0; i < NA; i++) { const dx = ax[i] - x; if (dx < 20 || dx > 340) continue; const s = Math.abs(dx - L.p.rope * 0.8); if (s < bs) { bs = s; b = i; } }
              if (b >= 0) attach(b);
            }
          } else {
            vx += 170 * d;
            const fx = x - ax[att];
            if ((fx > rope * 0.55 && vy < 0) || (fx > rope * 0.25 && vy > -20 && attT > 0.3) || attT > 3) { att = -1; freeT = 0; }
          }
        }
        vy += G * d;
        const drag = 1 - 0.08 * d; vx *= drag; vy *= drag;
        const sp = Math.hypot(vx, vy);
        if (sp > 950) { vx *= 950 / sp; vy *= 950 / sp; }
        x += vx * d; y += vy * d;
        if (att >= 0) {
          attT += d;
          const want = L.p.rope;
          rope += Math.max(-260 * d, Math.min(260 * d, want - rope));
          const dx = x - ax[att], dy = y - ay[att], dist = Math.hypot(dx, dy) || 1;
          if (dist > rope) {
            const nx = dx / dist, ny = dy / dist;
            x = ax[att] + nx * rope; y = ay[att] + ny * rope;
            const vr = vx * nx + vy * ny;
            if (vr > 0) { vx -= vr * nx; vy -= vr * ny; }
          }
        } else freeT += d;
        if (y > FLOOR) { y = FLOOR; vy = -Math.sqrt(2 * G * 200); vx = Math.max(vx, 190); bounce = 1; }
        if (y < 10) { y = 10; if (vy < 0) vy *= -0.3; }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        step(d * 0.5); step(d * 0.5);
        const oc = cam;
        cam += (x - 215 - cam) * Math.min(1, d * 6);
        camV += ((cam - oc) / (d || 0.016) - camV) * Math.min(1, d * 8);
        for (let i = 0; i < NA; i++) {
          if (pulse[i] > 0) pulse[i] = Math.max(0, pulse[i] - d * 2.2);
          if (i !== att && ax[i] < cam - 130) { nextX = Math.max(nextX, cam + W) + L.p.gap * (0.75 + 0.5 * rnd()); ax[i] = nextX; ay[i] = 30 + rnd() * 80; if (hov === i) hov = -1; }
        }
        tAcc += d; if (tAcc >= 1 / 60) { tAcc = 0; tx.copyWithin(1, 0, NT - 1); ty.copyWithin(1, 0, NT - 1); } tx[0] = x; ty[0] = y;
        bounce = Math.max(0, bounce - d * 3);

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // stars that stretch into streaks with camera speed
        g.strokeStyle = C.cream; g.lineCap = 'round';
        for (let i = 0; i < NS; i++) {
          const px = ((sx[i] - cam * sd[i]) % W + W) % W, len = 1 + Math.abs(camV) * sd[i] * 0.05;
          g.globalAlpha = 0.15 + sd[i] * 0.7; g.lineWidth = 1 + sd[i] * 1.6;
          g.beginPath(); g.moveTo(px, sy[i]); g.lineTo(px + len, sy[i]); g.stroke();
        }
        // cloud floor
        g.globalAlpha = 1; g.fillStyle = C.navy; g.strokeStyle = C.violet; g.lineWidth = 2 + bounce * 3;
        g.beginPath(); g.moveTo(0, H);
        for (let px = 0; px <= W; px += 16) g.lineTo(px, FLOOR + 14 + Math.sin((px + cam) * 0.03) * 5 + Math.sin((px + cam) * 0.011 + time) * 4);
        g.lineTo(W, H); g.closePath(); g.fill(); g.stroke();
        // anchors
        for (let i = 0; i < NA; i++) {
          const px = ax[i] - cam; if (px < -40 || px > W + 40) continue;
          g.globalAlpha = 1; g.strokeStyle = i === att ? C.amber : C.cyan; g.lineWidth = 2.5;
          g.beginPath(); g.arc(px, ay[i], 7, 0, TAU); g.stroke();
          g.fillStyle = i === att ? C.amber : C.cyan; g.beginPath(); g.arc(px, ay[i], 2.5, 0, TAU); g.fill();
          if (i === hov && !held) { g.globalAlpha = 0.45; g.strokeStyle = C.cream; g.lineWidth = 1.5; g.beginPath(); g.arc(px, ay[i], 13 + Math.sin(time * 6) * 1.5, 0, TAU); g.stroke(); }
          if (pulse[i] > 0) { g.globalAlpha = pulse[i]; g.strokeStyle = C.amber; g.lineWidth = 2; g.beginPath(); g.arc(px, ay[i], 7 + (1 - pulse[i]) * 28, 0, TAU); g.stroke(); }
        }
        // motion trail
        g.strokeStyle = C.cyan;
        for (let i = 1; i < NT; i++) {
          const k = 1 - i / NT;
          g.globalAlpha = k * 0.45; g.lineWidth = 2 + k * 12;
          g.beginPath(); g.moveTo(tx[i - 1] - cam, ty[i - 1]); g.lineTo(tx[i] - cam, ty[i]); g.stroke();
        }
        const cx = x - cam, sp = Math.hypot(vx, vy), ang = Math.atan2(vy, vx), st = Math.min(sp / 900, 1), co = Math.cos(ang), si = Math.sin(ang);
        // rope, with sag when it is slack
        if (att >= 0) {
          const bx = ax[att] - cam, by = ay[att], slack = Math.max(0, rope - Math.hypot(bx - cx, by - y));
          g.globalAlpha = 0.95; g.strokeStyle = C.cream; g.lineWidth = 2;
          g.beginPath(); g.moveTo(cx, y); g.quadraticCurveTo((cx + bx) / 2, (y + by) / 2 + slack * 0.6, bx, by); g.stroke();
        }
        // speed lines behind the character
        g.strokeStyle = C.cream; g.lineWidth = 1.5;
        for (let k = 0; k < 8; k++) {
          const ph = (time * 2.6 + k * 0.37) % 1, o = (k - 3.5) * 8, back = 22 + ph * 70, len = sp * 0.07;
          const lx = cx - co * back - si * o, ly = y - si * back + co * o;
          g.globalAlpha = st * st * (1 - ph) * 0.7;
          g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx - co * len, ly - si * len); g.stroke();
        }
        // scarf
        g.globalAlpha = 1; g.strokeStyle = C.amber; g.lineWidth = 4; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(cx - co * 6, y - si * 6 - 3);
        g.quadraticCurveTo(tx[4] - cam, ty[4] - 6 + Math.sin(time * 14) * 3, tx[9] - cam, ty[9] - 2 + Math.sin(time * 14 + 1.5) * 4); g.stroke();
        // body with squash and stretch along the velocity
        g.save(); g.translate(cx, y); g.rotate(ang); g.scale(1 + st * 0.3, 1 - st * 0.2);
        g.fillStyle = C.coral; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill();
        g.restore();
        g.fillStyle = C.cream; g.beginPath(); g.arc(cx + co * 4, y + si * 4 - 2, 4.4, 0, TAU); g.fill();
        g.fillStyle = C.bg; g.beginPath(); g.arc(cx + co * 5.8, y + si * 5.8 - 2, 2.1, 0, TAU); g.fill();
        // labels
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textBaseline = 'alphabetic';
        g.textAlign = 'left'; g.fillText('press near a ring to rope it, let go to fly', 14, H - 12);
        g.textAlign = 'right'; g.fillText(Math.max(0, Math.round(x / 40)) + ' m', W - 14, 28);
        g.globalAlpha = 1;
      };
    },
  });

})();
