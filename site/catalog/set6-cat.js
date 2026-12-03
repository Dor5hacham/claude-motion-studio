/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground cartoon cat cards: a cat that stalks and pounces on a laser dot you move, and a cat that taps things off a shelf (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, FY = 304, G = 1900;
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  EX.add({
    cat: 'play', id: 'w4cat-laser-pounce', title: 'Cat that hunts the laser dot', aka: 'laser pointer cat, pounce anticipation, butt wiggle, squash and stretch character, state machine pet', tool: 'Canvas 2D + a five state machine', runs: 'CPU',
    notice: 'A ginger cat built from a capsule, circles and lines stalks a red dot, crouches, wiggles its back end, then pounces, overshoots and slides to a stop. A small state machine (sit, stalk, crouch, jump, slide) picks the pose, and each pose blends into the next so the anticipation and the follow-through read clearly. Move the pointer to steer the dot, hold it still to make the cat sit and swish its tail, and click to dare it to pounce at once.',
    use: 'character animation lessons, mascots and empty states, game feel prototypes',
    params: [
      { key: 'lazy', label: 'Laziness', min: 0, max: 1, step: 0.05, value: 0.3 },
      { key: 'power', label: 'Pounce power', min: 0.5, max: 2, step: 0.05, value: 1 },
      { key: 'wiggle', label: 'Wiggle seconds', min: 0.2, max: 1.5, step: 0.05, value: 0.6 },
    ],
    prompt: 'A simple cartoon ginger cat made of flat shapes chases a red laser dot along a floor: laziness {lazy}, pounce power {power}. It crouches low, wiggles its back end for {wiggle} seconds as anticipation, pounces in a stretched arc, overshoots, squashes on landing and slides with dust puffs, then sits and swishes its tail when the dot stops. Flat vector style in amber, coral and cream on a near-black background.',
    controls: [{ label: 'Tease the cat', fn: L => { if (L.tease) L.tease(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(11);
      let lx = 460, ly = 280, plx = lx, ply = ly, lsp = 0, stillT = 0, moveT = 0, idle = 9, time = 0, auto = false;
      let ax = lx, ay = ly, aSx = lx, aSy = ly, aPhase = 2, aT = 0, aDur = 0.5;
      let x = 170, y = 0, vx = 0, vy = 0, face = 1, faceS = 1, state = 0, st = 0, walk = 0, wig = 0, squash = 0, count = 0, flash = 0;
      let wSit = 1, wCr = 0, wAir = 0, pitch = 0, dn = 0;
      const ND = 20, dpx = new Float32Array(ND), dpy = new Float32Array(ND), dl = new Float32Array(ND);
      const puff = (px, py) => { dpx[dn] = px; dpy[dn] = py; dl[dn] = 1; dn = (dn + 1) % ND; };
      const dart = far => {
        aSx = lx; aSy = ly;
        ax = far ? (x < 320 ? 390 + rnd() * 200 : 50 + rnd() * 200) : 50 + rnd() * 540;
        ay = rnd() < 0.65 ? 262 + rnd() * 70 : 120 + rnd() * 120;
        aPhase = 0; aT = 0; aDur = 0.3 + Math.hypot(ax - aSx, ay - aSy) / 800;
      };
      L.tease = () => { idle = 9; auto = true; dart(true); };
      const at = e => {
        const r = stage.getBoundingClientRect();
        lx = clamp((e.clientX - r.left) * W / r.width, 8, W - 8); ly = clamp((e.clientY - r.top) * H / r.height, 8, H - 8);
        idle = 0; auto = false;
      };
      stage.addEventListener('pointermove', at);
      stage.addEventListener('pointerdown', e => { at(e); flash = 1; if (state < 2) { state = 2; st = 0; } });
      stage.addEventListener('pointerleave', () => { idle = Math.max(idle, 1.5); });
      const leg = (sx, sy, fx, fy, far) => {
        g.lineWidth = 11; g.strokeStyle = C.amber; g.beginPath(); g.moveTo(sx, sy); g.lineTo(fx, fy); g.stroke();
        if (far) { g.globalAlpha = 0.35; g.strokeStyle = C.bg; g.stroke(); g.globalAlpha = 1; }
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), p = L.p;
        time += d; idle += d; st += d;
        // The laser dot plays by itself when nobody moves it.
        if (idle > 2.5) {
          if (!auto) { auto = true; dart(false); }
          aT += d;
          if (aPhase === 0) { const u = Math.min(1, aT / aDur), e = u * u * (3 - 2 * u); lx = lerp(aSx, ax, e); ly = lerp(aSy, ay, e); if (u >= 1) { aPhase = 1; aT = 0; } }
          else if (aPhase === 1) { lx = ax + Math.sin(aT * 9) * 16; ly = ay + Math.sin(aT * 13) * 7; if (aT > 2.4) { aPhase = 2; aT = 0; } }
          else if (aT > 1.3) dart(false);
        }
        const sp = Math.hypot(lx - plx, ly - ply) / Math.max(d, 0.001); plx = lx; ply = ly;
        lsp = lerp(lsp, sp, Math.min(1, d * 10));
        if (lsp < 14) { stillT += d; if (stillT > 0.3) moveT = 0; } else { stillT = 0; moveT += d; }
        const ddx = lx - x, adx = Math.abs(ddx), range = 80 + 90 * p.power;
        if (state === 0) {
          vx = 0; if (adx > 26) face = ddx > 0 ? 1 : -1;
          if (moveT > 0.1 + p.lazy * 1.4 && st > 0.3) { state = adx > range ? 1 : 2; st = 0; }
        } else if (state === 1) {
          face = ddx > 0 ? 1 : -1;
          vx = lerp(vx, face * (240 - 150 * p.lazy), Math.min(1, d * 8)); x += vx * d; walk += Math.abs(vx) * d * 0.09;
          if (stillT > 0.45) { state = 0; st = 0; } else if (adx < range) { state = 2; st = 0; }
        } else if (state === 2) {
          vx = lerp(vx, 0, Math.min(1, d * 12)); x += vx * d; wig += d;
          if (adx > 10) face = ddx > 0 ? 1 : -1;
          if (st > p.wiggle) {
            const hT = Math.min(225, clamp(FY - 52 - ly, 30, 215) * (0.55 + 0.45 * p.power));
            vy = Math.sqrt(2 * G * hT);
            vx = clamp(clamp(ddx, -330, 330) / (2 * vy / G * 0.85) * (0.6 + 0.4 * p.power), -1100, 1100);
            state = 3; st = 0; y = 0.01;
          }
        } else if (state === 3) {
          vy -= G * d; y += vy * d; x += vx * d;
          if (y <= 0) {
            y = 0; state = 4; st = 0; squash = 1; count++;
            for (let i = 0; i < 5; i++) puff(x + (rnd() - 0.5) * 50, FY - rnd() * 6);
            if (Math.hypot(lx - x, ly - (FY - 30)) < 80) { flash = 1; if (auto) dart(true); }
          }
        } else {
          const fr = 2200 / p.power, s = Math.sign(vx);
          vx -= s * Math.min(Math.abs(vx), fr * d); x += vx * d;
          if (Math.abs(vx) > 140 && rnd() < 0.5) puff(x + s * 30, FY - rnd() * 5);
          if (Math.abs(vx) < 8) { state = 0; st = 0; moveT = 0; vx = 0; }
        }
        if (x < 50 || x > 590) { x = clamp(x, 50, 590); if (Math.abs(vx) > 120) { vx = -vx * 0.35; squash = 1; } }
        const k = Math.min(1, d * 14);
        wSit = lerp(wSit, state === 0 ? 1 : 0, k * 0.6); wCr = lerp(wCr, state === 2 ? 1 : state === 4 ? 0.6 : 0, k); wAir = lerp(wAir, state === 3 ? 1 : 0, k);
        pitch = lerp(pitch, state === 3 ? -Math.atan2(vy, Math.abs(vx) + 200) * 0.8 : 0, k);
        squash = Math.max(0, squash - d * 4); flash = Math.max(0, flash - d * 2.5);
        faceS = lerp(faceS, face, Math.min(1, d * 16));

        // Room.
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.6; g.fillStyle = C.navy; g.fillRect(0, 282, W, H - 282);
        g.globalAlpha = 0.15; g.fillStyle = C.cream; g.fillRect(0, 281, W, 2);
        g.globalAlpha = 0.4; g.fillStyle = C.bg; g.beginPath(); g.ellipse(x, FY + 4, 52 * (1 - y / 420), 7 * (1 - y / 420), 0, 0, 6.2832); g.fill();
        g.fillStyle = C.cream;
        for (let i = 0; i < ND; i++) if (dl[i] > 0) { dl[i] -= d * 2.2; g.globalAlpha = Math.max(0, dl[i]) * 0.35; g.beginPath(); g.arc(dpx[i], dpy[i] - (1 - dl[i]) * 12, 3 + (1 - dl[i]) * 9, 0, 6.2832); g.fill(); }
        g.globalAlpha = 1;

        // Cat, drawn facing right in its own space with the feet at the origin.
        g.save();
        g.translate(x, FY - y); g.scale(Math.abs(faceS) < 0.06 ? 0.06 : faceS, 1); g.scale(1 + squash * 0.16, 1 - squash * 0.22);
        g.translate(0, -40); g.rotate(pitch * wAir); g.translate(0, 40);
        g.lineCap = 'round'; g.lineJoin = 'round';
        const wg = state === 2 ? Math.sin(wig * 24) * wCr : 0;
        const cx = 24 - wSit * 12 + wCr * 4 + wAir * 12, cy = -44 - wSit * 14 + wCr * 18;
        const hx = -24 + wSit * 8 + wCr * 2 - wAir * 12 + wg * 5, hy = -44 + wSit * 22 + wCr * 8 + (state === 2 ? Math.cos(wig * 24) * wCr * 2 : 0);
        let hdx = cx + 18 - wSit * 6 + wCr * 8 + wAir * 6, hdy = cy - 20 - wSit * 8 + wCr * 12 + wAir * 10;
        let lvx = (lx - x) * face - hdx, lvy = ly - (FY - y + hdy);
        const ln = Math.hypot(lvx, lvy) || 1; lvx /= ln; lvy /= ln; hdx += lvx * 3; hdy += lvy * 3;
        // Tail.
        const ws = state === 0 ? 3 + Math.min(lsp, 300) / 50 : 6, s1 = Math.sin(time * ws), s2 = Math.sin(time * ws - 1.1), low = Math.max(wAir, wCr);
        const tbx = hx - 16, tby = hy - 4;
        const tmx = tbx + lerp(-24, -28, low), tmy = tby + lerp(-14 + s1 * 6, wAir > wCr ? -2 : 2, low);
        const ttx = tmx + lerp(-6 + s2 * (16 + wSit * 12), -24, low), tty = tmy + lerp(-28, -5 + s2 * 7, low);
        g.strokeStyle = C.amber; g.lineWidth = 9; g.beginPath(); g.moveTo(tbx, tby); g.quadraticCurveTo(tmx, tmy, ttx, tty); g.stroke();
        g.fillStyle = C.coral; g.beginPath(); g.arc(ttx, tty, 4.5, 0, 6.2832); g.fill();
        // Legs: the far pair first, then the body, then the near pair.
        const mv = state === 1 ? Math.min(1, Math.abs(vx) / 80) : 0, br = state === 4 ? 14 : 0;
        for (let pass = 1; pass >= 0; pass--) {
          const ph = walk + pass * Math.PI, off = pass ? -7 : 0;
          const fsw = Math.sin(ph) * 13 * mv, fl = Math.max(0, Math.cos(ph)) * 7 * mv, bsw = Math.sin(ph + 1.6) * 13 * mv, bl = Math.max(0, Math.cos(ph + 1.6)) * 7 * mv;
          leg(cx + 4 + off, cy + 10, lerp(cx + 6 + off + fsw + br, cx + 32 + off, wAir), lerp(-fl, cy + 16, wAir), pass === 1);
          leg(hx - 2 + off, hy + 10, lerp(hx - 4 + off + bsw + br + wSit * 18, hx - 32 + off, wAir), lerp(-bl, hy + 14, wAir), pass === 1);
          if (pass === 1) {
            g.strokeStyle = C.amber; g.lineWidth = 42; g.beginPath(); g.moveTo(hx, hy); g.lineTo(cx, cy); g.stroke();
            let nx = -(cy - hy), ny = cx - hx; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl; if (ny > 0) { nx = -nx; ny = -ny; }
            g.strokeStyle = C.coral; g.lineWidth = 4;
            for (let i = 1; i <= 3; i++) { const u = i / 4, bx = lerp(hx, cx, u), by = lerp(hy, cy, u); g.beginPath(); g.moveTo(bx + nx * 9, by + ny * 9); g.lineTo(bx + nx * 19, by + ny * 19); g.stroke(); }
          }
        }
        // Head.
        const et = -31 + wCr * 9;
        g.fillStyle = C.amber;
        g.beginPath(); g.moveTo(hdx - 15, hdy - 9); g.lineTo(hdx - 11, hdy + et); g.lineTo(hdx - 1, hdy - 16); g.fill();
        g.beginPath(); g.moveTo(hdx + 2, hdy - 16); g.lineTo(hdx + 12, hdy + et); g.lineTo(hdx + 16, hdy - 9); g.fill();
        g.beginPath(); g.arc(hdx, hdy, 19, 0, 6.2832); g.fill();
        g.fillStyle = C.coral;
        g.beginPath(); g.moveTo(hdx - 11, hdy - 13); g.lineTo(hdx - 10, hdy + et + 8); g.lineTo(hdx - 5, hdy - 15); g.fill();
        g.beginPath(); g.moveTo(hdx + 6, hdy - 15); g.lineTo(hdx + 11, hdy + et + 8); g.lineTo(hdx + 12, hdy - 13); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.ellipse(hdx + 8, hdy + 8, 9, 6, 0, 0, 6.2832); g.fill();
        g.fillStyle = C.coral; g.beginPath(); g.arc(hdx + 10, hdy + 4, 2.3, 0, 6.2832); g.fill();
        const exc = Math.max(wCr, wAir), lid = state === 0 && stillT > 2.5 ? 0.45 : 1;
        for (let i = 0; i < 2; i++) {
          const ex = hdx - 3 + i * 14, ey = hdy - 4;
          g.fillStyle = C.green; g.beginPath(); g.ellipse(ex, ey, 4.8, 5.8 * lid, 0, 0, 6.2832); g.fill();
          g.fillStyle = C.bg; g.beginPath(); g.ellipse(ex + lvx * 1.6, ey + lvy * 1.4 * lid, 1.4 + exc * 2.6, 4.8 * lid, 0, 0, 6.2832); g.fill();
        }
        g.globalAlpha = 0.6; g.strokeStyle = C.cream; g.lineWidth = 1; g.beginPath();
        g.moveTo(hdx + 14, hdy + 7); g.lineTo(hdx + 31, hdy + 3); g.moveTo(hdx + 14, hdy + 9); g.lineTo(hdx + 31, hdy + 11);
        g.moveTo(hdx + 2, hdy + 8); g.lineTo(hdx - 14, hdy + 4); g.moveTo(hdx + 2, hdy + 10); g.lineTo(hdx - 14, hdy + 12); g.stroke();
        g.globalAlpha = 1;
        g.restore();

        // Laser beam and dot.
        g.globalAlpha = 0.12; g.strokeStyle = C.coral; g.lineWidth = 2; g.beginPath(); g.moveTo(320, -20); g.lineTo(lx, ly); g.stroke();
        g.fillStyle = C.coral;
        g.globalAlpha = 0.18; g.beginPath(); g.arc(lx, ly, 17, 0, 6.2832); g.fill();
        g.globalAlpha = 0.45; g.beginPath(); g.arc(lx, ly, 9, 0, 6.2832); g.fill();
        g.globalAlpha = 1; g.beginPath(); g.arc(lx, ly, 4.5, 0, 6.2832); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.arc(lx, ly, 1.8, 0, 6.2832); g.fill();
        if (flash > 0) { g.globalAlpha = flash * 0.7; g.strokeStyle = C.coral; g.lineWidth = 2; g.beginPath(); g.arc(lx, ly, 10 + (1 - flash) * 34, 0, 6.2832); g.stroke(); }
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textBaseline = 'alphabetic';
        g.textAlign = 'left'; g.fillText('move the dot, click to dare the cat', 14, H - 14);
        g.textAlign = 'right'; g.fillText('pounces ' + count, W - 14, 30);
        g.globalAlpha = 1;
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4cat-shelf-knock', title: 'Cat that knocks things off the shelf', aka: 'cat pushes cup off table, comic timing, stare and tap, falling props, mischief loop', tool: 'Canvas 2D + simple rigid props', runs: 'CPU',
    notice: 'A cat walks along a shelf, stops behind the nearest thing, stares at you, and taps it three times until it tips over the edge and tumbles to the floor. The pause before the first tap is the joke: the timing, not the physics, makes it funny. Click anywhere to put a new thing on the shelf, and move the pointer so the cat keeps an eye on you.',
    use: 'comic timing lessons, mascots, playful loading and empty states',
    params: [
      { key: 'mischief', label: 'Mischief', min: 0, max: 1, step: 0.05, value: 0.5 },
      { key: 'gravity', label: 'Gravity', min: 300, max: 2400, step: 50, value: 1300 },
      { key: 'count', label: 'Things on the shelf', min: 1, max: 8, step: 1, value: 4 },
    ],
    prompt: 'A cartoon ginger cat sits on a wall shelf behind {count} small objects (cups, a vase, books), mischief {mischief}. It stares at the viewer, then slowly taps one object three times with a paw until it tips off the shelf and tumbles to the floor under gravity {gravity}, bounces once and rests. Flat vector style in amber, cream, violet and cyan on a near-black background.',
    controls: [{ label: 'Restock the shelf', fn: L => { if (L.restock) L.restock(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(5), SH = 170, FL = 338, N = 14, cols = [C.cream, C.violet, C.cyan, C.green];
      const ob = [];
      for (let i = 0; i < N; i++) ob.push({ live: false, on: false, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, w: 0, h: 0, k: 0, push: 0, fade: 0 });
      let cx = 320, tgt = -1, wait = 0, tap = 0, mx = 320, my = 100, stock = 0, knocked = 0, time = 0, ext = 0;
      const place = px => {
        for (let i = 0; i < N; i++) {
          const o = ob[i]; if (o.live) continue;
          o.live = true; o.on = true; o.k = (rnd() * 4) | 0; o.w = o.k === 1 ? 20 : 24 + rnd() * 12; o.h = o.k === 1 ? 50 : 26 + rnd() * 14;
          o.x = clamp(px, 80, 570); o.y = SH - o.h / 2; o.a = 0; o.vx = 0; o.vy = 0; o.va = 0; o.push = 0; o.fade = 1;
          return;
        }
      };
      L.restock = () => { for (let i = 0; i < 5; i++) place(100 + i * 100 + rnd() * 40); };
      const at = e => { const r = stage.getBoundingClientRect(); mx = (e.clientX - r.left) * W / r.width; my = (e.clientY - r.top) * H / r.height; };
      stage.addEventListener('pointermove', at);
      stage.addEventListener('pointerdown', e => { at(e); place(mx); });
      place(200); place(330); place(470);
      return (t, dt) => {
        const d = Math.min(dt, 0.05), p = L.p;
        time += d; stock += d;
        let cnt = 0; for (let i = 0; i < N; i++) if (ob[i].live && ob[i].on) cnt++;
        if (cnt < p.count && stock > 0.9) {
          // Try a few places and keep the one farthest from the things already on the shelf.
          stock = 0; let bx = 320, bd = -1;
          for (let j = 0; j < 8; j++) {
            const qx = 90 + rnd() * 470; let md = 1e9;
            for (let i = 0; i < N; i++) if (ob[i].live && ob[i].on) md = Math.min(md, Math.abs(ob[i].x - qx));
            if (md > bd) { bd = md; bx = qx; }
          }
          place(bx);
        }
        if (tgt < 0 || !ob[tgt].live || !ob[tgt].on) {
          tgt = -1; let best = 1e9;
          for (let i = 0; i < N; i++) if (ob[i].live && ob[i].on && Math.abs(ob[i].x - 26 - cx) < best) { best = Math.abs(ob[i].x - 26 - cx); tgt = i; }
          wait = 0; tap = 0;
        }
        let stare = false, walking = false; ext = 0;
        if (tgt >= 0) {
          const o = ob[tgt], gx = o.x - 26, sp = (110 + 220 * p.mischief) * d;
          if (Math.abs(gx - cx) > 2) { cx += clamp(gx - cx, -sp, sp); walking = true; }
          else {
            wait += d; stare = true;
            if (wait > 0.35 + (1 - p.mischief) * 1.3) {
              tap += d * (1.6 + 3 * p.mischief); ext = Math.sin((tap % 1) * Math.PI);
              if (Math.floor(tap + 0.5) > o.push) {
                o.push++; o.x += 4; o.a += 0.09;
                if (o.push >= 3) { o.on = false; o.vy = 40; o.vx = 24; o.va = 2 + rnd() * 3; knocked++; }
              }
            }
          }
        }
        for (let i = 0; i < N; i++) {
          const o = ob[i]; if (!o.live || o.on) continue;
          o.vy += p.gravity * d; o.y += o.vy * d; o.x += o.vx * d; o.a += o.va * d;
          if (o.y + o.h / 2 > FL) {
            o.y = FL - o.h / 2;
            if (o.vy > 140) { o.vy = -o.vy * 0.35; o.va *= 0.5; }
            else { o.vy = 0; o.vx = 0; o.va = 0; o.a = lerp(o.a, Math.round(o.a / (Math.PI / 2)) * (Math.PI / 2), Math.min(1, d * 10)); o.fade -= d * 0.7; if (o.fade <= 0) o.live = false; }
          }
        }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.6; g.fillStyle = C.navy; g.fillRect(0, FL, W, H - FL); g.globalAlpha = 1;
        g.lineCap = 'round'; g.lineJoin = 'round';
        // Cat behind the shelf line: tail, body, head.
        const bob = walking ? Math.sin(time * 16) * 2.5 : 0, hy = SH - 66 + bob;
        g.strokeStyle = C.amber; g.lineWidth = 9; g.beginPath(); g.moveTo(cx - 22, SH - 8); g.quadraticCurveTo(cx - 40, SH + 22, cx - 30 + Math.sin(time * 3.2) * 12, SH + 48); g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.ellipse(cx, SH - 25, 30, 27, 0, 0, 6.2832); g.fill();
        g.beginPath(); g.moveTo(cx - 17, hy - 8); g.lineTo(cx - 14, hy - 31); g.lineTo(cx - 2, hy - 16); g.fill();
        g.beginPath(); g.moveTo(cx + 2, hy - 16); g.lineTo(cx + 14, hy - 31); g.lineTo(cx + 17, hy - 8); g.fill();
        g.beginPath(); g.arc(cx, hy, 21, 0, 6.2832); g.fill();
        g.strokeStyle = C.coral; g.lineWidth = 4;
        for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(cx + i * 7, hy - 19); g.lineTo(cx + i * 7, hy - 11); g.stroke(); }
        let lvx = mx - cx, lvy = my - hy; const ln = Math.hypot(lvx, lvy) || 1; lvx = stare ? 0 : lvx / ln; lvy = stare ? 0 : lvy / ln;
        for (let i = -1; i <= 1; i += 2) {
          g.fillStyle = C.green; g.beginPath(); g.ellipse(cx + i * 8, hy - 2, 5.2, 6.2, 0, 0, 6.2832); g.fill();
          g.fillStyle = C.bg; g.beginPath(); g.ellipse(cx + i * 8 + lvx * 2, hy - 2 + lvy * 2, stare ? 3.6 : 1.8, 5, 0, 0, 6.2832); g.fill();
        }
        g.fillStyle = C.cream; g.beginPath(); g.ellipse(cx, hy + 10, 9, 6, 0, 0, 6.2832); g.fill();
        g.fillStyle = C.coral; g.beginPath(); g.arc(cx, hy + 6, 2.3, 0, 6.2832); g.fill();
        // Shelf.
        g.fillStyle = C.cream; g.globalAlpha = 0.9; g.fillRect(50, SH, 540, 9); g.globalAlpha = 0.35; g.fillRect(90, SH + 9, 6, 26); g.fillRect(544, SH + 9, 6, 26); g.globalAlpha = 1;
        // Things.
        for (let i = 0; i < N; i++) {
          const o = ob[i]; if (!o.live) continue;
          g.save(); g.translate(o.x, o.y); g.rotate(o.a); g.globalAlpha = Math.max(0, Math.min(1, o.fade * 2));
          g.fillStyle = cols[o.k]; g.fillRect(-o.w / 2, -o.h / 2, o.w, o.h);
          g.fillStyle = C.coral; g.fillRect(-o.w / 2, -o.h / 2 + 6, o.w, 5);
          g.restore();
        }
        g.globalAlpha = 1;
        // Paw.
        const o2 = tgt >= 0 ? ob[tgt] : null, px2 = lerp(cx + 15, o2 ? o2.x - 2 : cx + 15, ext), py2 = lerp(SH - 7, o2 ? o2.y - o2.h * 0.25 : SH - 7, ext);
        g.strokeStyle = C.amber; g.lineWidth = 11; g.beginPath(); g.moveTo(cx + 13, SH - 30); g.lineTo(px2, py2); g.stroke();
        g.fillStyle = C.cream; g.beginPath(); g.arc(px2, py2, 5.5, 0, 6.2832); g.fill();
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textBaseline = 'alphabetic';
        g.textAlign = 'left'; g.fillText('click to put a thing on the shelf', 14, H - 7);
        g.textAlign = 'right'; g.fillText('knocked off ' + knocked, W - 14, 30);
        g.globalAlpha = 1;
      };
    },
  });
})();
