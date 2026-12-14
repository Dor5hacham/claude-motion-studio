/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground circus toys: a juggler whose balls fly on exact parabolas and a trapeze you pump by tapping in time (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 12); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4circus-juggler', title: 'Juggler with true ballistic arcs', aka: 'siteswap cascade, fountain juggling pattern, toss juggling, projectile motion, parabola throws', tool: 'Canvas 2D + analytic projectile motion', runs: 'CPU',
    notice: 'A juggler keeps a cascade in the air, and the view zooms out when the throws get higher. Each throw is solved as an exact parabola that lands in the other hand a fixed number of beats later, so more balls or slower hands must mean higher throws. Swipe across a ball to swat it out of the pattern, then tap anywhere to toss a new ball into the gap.',
    use: 'physics explainers, playful hero sections, loading screens with character',
    params: [
      { key: 'balls', label: 'Balls', min: 2, max: 7, step: 1, value: 3 },
      { key: 'speed', label: 'Throws per second', min: 3, max: 7, step: 0.1, value: 3.6 },
      { key: 'gravity', label: 'Gravity', min: 0.4, max: 1.5, step: 0.05, value: 1 },
    ],
    prompt: 'A simple flat circus juggler keeping {balls} balls in the air at {speed} throws per second with gravity {gravity}, every ball on a true parabolic arc in a cascade pattern, short motion trails, one ball knocked out and bouncing on the ring floor, flat vector style in cream, coral, amber and cyan on a near-black background.',
    controls: [{ label: 'Drop everything', fn: L => { if (L.dropAll) L.dropAll(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const FLOOR = 332, CX = 320, HY = 262, D = 0.9, G0 = 2600, R = 9;
      const COLS = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream];
      const rnd = EX.rng(41);
      /** @type {{m:number,x:number,y:number,x0:number,y0:number,vx:number,vy:number,ft:number,tb:number,cb:number,col:string,life:number}[]} */
      const balls = [];
      const hp = [0, 0];
      let bt = 0, h = 0, sp = 0, grav = 0, zs = 1, down = false, lastUser = -9, refill = 0, time = 0, colI = 0, lx = 0, ly = 0, flash = 0;
      const handPos = (s, beat) => {
        const th = (beat - s) * Math.PI, dir = s ? 1 : -1;
        hp[0] = CX + dir * (62 - 24 * Math.cos(th)); hp[1] = HY - 14 * Math.sin(th);
        return hp;
      };
      const retime = b => {
        const tau = (b.cb - bt) / sp; if (tau < 0.02) return;
        const p = handPos(b.tb & 1, b.cb);
        b.x0 = b.x; b.y0 = b.y; b.ft = 0; b.vx = (p[0] - b.x) / tau; b.vy = (p[1] - R - b.y) / tau - 0.5 * grav * tau;
      };
      const mk = (x, y) => ({ m: 0, x, y, x0: x, y0: y, vx: 0, vy: 0, ft: 0, tb: 0, cb: 0, col: COLS[colI++ % COLS.length], life: 0 });
      const drop = (b, ix, iy) => {
        if (b.m === 0) { b.vy = b.vy + grav * b.ft; }
        else if (b.m === 1) { b.vx = 0; b.vy = 0; }
        b.vx += ix; b.vy += iy; b.m = 2; b.life = 0;
      };
      const reset = () => {
        for (const b of balls) if (b.m < 2) drop(b, (rnd() - 0.5) * 260, -rnd() * 200);
        h = L.p.balls | 0;
        const b0 = Math.ceil(bt) + 1;
        for (let i = 0; i < h; i++) { const b = mk(CX, HY); b.m = 1; b.tb = b0 + i; b.cb = bt; balls.push(b); }
      };
      const hole = () => {
        for (let r = 0; r < h; r++) { let used = false; for (const b of balls) if (b.m < 2 && b.tb % h === r) { used = true; break; } if (!used) return r; }
        return -1;
      };
      const tossIn = (x, y) => {
        const r = hole(); if (r < 0) return false;
        const b0 = Math.ceil(bt + D + 0.55 * sp), b = mk(x, y);
        b.tb = b0 + (((r - b0) % h) + h) % h; b.cb = b.tb - D; retime(b); balls.push(b);
        return true;
      };
      const swat = (x, y, rad, ix, iy) => {
        let best = rad * rad, hit = null;
        for (const b of balls) { if (b.m !== 0) continue; const d2 = (b.x - x) ** 2 + (b.y - y) ** 2; if (d2 < best) { best = d2; hit = b; } }
        if (hit) { drop(hit, ix, iy); flash = 1; lx = hit.x; ly = hit.y; }
        return !!hit;
      };
      L.dropAll = () => { for (const b of balls) if (b.m < 2) drop(b, (rnd() - 0.5) * 320, -rnd() * 260); lastUser = time - 0.4; };
      const world = e => { const [x, y] = at(stage, e); return [CX + (x - CX) / zs, FLOOR + (y - FLOOR) / zs]; };
      let px = 0, py = 0;
      stage.addEventListener('pointerdown', e => {
        const [x, y] = world(e); down = true; px = x; py = y; lastUser = time;
        stage.setPointerCapture(e.pointerId);
        if (swat(x, y, 44 / zs, (rnd() - 0.5) * 200, -120)) return;
        if (!tossIn(x, y)) swat(x, y, 1e5, (rnd() - 0.5) * 200, -120);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = world(e);
        if (down) { if (swat(x, y, 30 / zs, (x - px) * 14, (y - py) * 14)) lastUser = time; }
        px = x; py = y;
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const arm = (sx, sy, hx, hy, dir) => {
        const mx = (sx + hx) / 2 + dir * 10, my = Math.max(sy, hy) + 16;
        g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(mx, my, hx, hy); g.stroke();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const nsp = L.p.speed, ng = G0 * L.p.gravity;
        if ((L.p.balls | 0) !== h) { sp = nsp; grav = ng; reset(); }
        if (nsp !== sp || ng !== grav) { sp = nsp; grav = ng; for (const b of balls) if (b.m === 0) retime(b); }
        bt += d * sp;
        refill -= d;
        if (refill <= 0 && time - lastUser > 1.5 && hole() >= 0) { refill = 0.55; const side = rnd() < 0.5 ? -1 : 1; tossIn(CX + side * (330 / zs), FLOOR - 150 / zs); }
        let top = null;
        for (let i = balls.length - 1; i >= 0; i--) {
          const b = balls[i];
          if (b.m === 0) {
            b.ft += d; b.x = b.x0 + b.vx * b.ft; b.y = b.y0 + b.vy * b.ft + 0.5 * grav * b.ft * b.ft;
            if (bt >= b.cb) b.m = 1;
          }
          if (b.m === 1) {
            const p = handPos(b.tb & 1, bt); b.x = p[0]; b.y = p[1] - R;
            if (bt >= b.tb) { b.m = 0; b.cb = b.tb + h - D; b.tb += h; retime(b); }
          } else if (b.m === 2) {
            b.life += d; b.vy += grav * d; b.x += b.vx * d; b.y += b.vy * d;
            if (b.y > FLOOR - R) { b.y = FLOOR - R; b.vy = -Math.abs(b.vy) * 0.55; b.vx *= 0.8; }
            if (b.life > 4) { balls.splice(i, 1); continue; }
          }
          if (b.m === 0 && (!top || b.y < top.y)) top = b;
        }
        while (balls.length > 48) balls.shift();
        const tau = (h - D) / sp, peak = grav * tau * tau / 8;
        const z = Math.max(0.2, Math.min(1, (FLOOR - 26) / (FLOOR - HY + peak + 34)));
        zs += (z - zs) * Math.min(1, d * 3.5);

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // tent stripes
        g.fillStyle = C.navy; g.globalAlpha = 0.55;
        for (let i = -4; i < 4; i += 2) { g.beginPath(); g.moveTo(CX, -260); g.lineTo(CX + i * 110, FLOOR); g.lineTo(CX + (i + 1) * 110, FLOOR); g.fill(); }
        g.globalAlpha = 1;
        g.fillStyle = C.navy; g.fillRect(0, FLOOR, W, H - FLOOR);
        g.strokeStyle = C.amber; g.lineWidth = 2; g.globalAlpha = 0.7; g.beginPath(); g.moveTo(0, FLOOR); g.lineTo(W, FLOOR); g.stroke(); g.globalAlpha = 1;

        g.save(); g.translate(CX, FLOOR); g.scale(zs, zs); g.translate(-CX, -FLOOR);
        // juggler
        const bob = Math.sin(bt * Math.PI) * 1.5;
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = C.cream; g.lineWidth = 7;
        g.beginPath(); g.moveTo(CX - 10, 262 + bob); g.lineTo(CX - 16, FLOOR - 3); g.moveTo(CX + 10, 262 + bob); g.lineTo(CX + 16, FLOOR - 3); g.stroke();
        g.fillStyle = C.coral; g.beginPath(); g.moveTo(CX - 24, 212 + bob); g.lineTo(CX + 24, 212 + bob); g.lineTo(CX + 15, 266 + bob); g.lineTo(CX - 15, 266 + bob); g.fill();
        g.fillStyle = C.amber; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(CX, 224 + k * 14 + bob, 2.6, 0, 7); g.fill(); }
        const hl = handPos(0, bt), lhx = hl[0], lhy = hl[1], hr = handPos(1, bt), rhx = hr[0], rhy = hr[1];
        g.strokeStyle = C.cream; g.lineWidth = 6;
        arm(CX - 22, 216 + bob, lhx, lhy, -1); arm(CX + 22, 216 + bob, rhx, rhy, 1);
        g.fillStyle = C.cream;
        g.beginPath(); g.arc(lhx, lhy, 6, 0, 7); g.fill(); g.beginPath(); g.arc(rhx, rhy, 6, 0, 7); g.fill();
        const hy = 192 + bob;
        g.beginPath(); g.arc(CX, hy, 17, 0, 7); g.fill();
        g.fillStyle = C.violet; g.beginPath(); g.moveTo(CX - 15, hy - 11); g.lineTo(CX + 15, hy - 11); g.lineTo(CX + 3, hy - 42); g.fill();
        g.fillStyle = C.amber; g.beginPath(); g.arc(CX + 3, hy - 43, 4.5, 0, 7); g.fill();
        let ex = 0, ey = -2;
        if (top) { const a = Math.atan2(top.y - hy, top.x - CX); ex = Math.cos(a) * 2.6; ey = Math.sin(a) * 2.6; }
        g.fillStyle = C.bg; g.beginPath(); g.arc(CX - 6 + ex, hy - 2 + ey, 2.6, 0, 7); g.arc(CX + 6 + ex, hy - 2 + ey, 2.6, 0, 7); g.fill();
        g.strokeStyle = C.bg; g.lineWidth = 2; g.beginPath(); g.arc(CX, hy + 4, 6, 0.25, Math.PI - 0.25); g.stroke();
        // balls with analytic trails
        const rr = R / Math.sqrt(zs);
        for (const b of balls) {
          g.fillStyle = b.col;
          if (b.m === 0) for (let k = 1; k <= 6; k++) {
            const ft = b.ft - k * 0.022; if (ft < 0) break;
            g.globalAlpha = 0.3 * (1 - k / 7);
            g.beginPath(); g.arc(b.x0 + b.vx * ft, b.y0 + b.vy * ft + 0.5 * grav * ft * ft, rr * (1 - k / 9), 0, 7); g.fill();
          }
          g.globalAlpha = b.m === 2 ? Math.max(0, Math.min(1, 4 - b.life)) : 1;
          g.beginPath(); g.arc(b.x, b.m === 2 ? Math.min(b.y, FLOOR - rr) : b.y, rr, 0, 7); g.fill();
        }
        g.globalAlpha = 1;
        if (flash > 0) { flash -= d * 4; g.strokeStyle = C.cream; g.lineWidth = 2 / zs; g.globalAlpha = Math.max(0, flash); g.beginPath(); g.arc(lx, ly, (1.2 - flash) * 34 / zs, 0, 7); g.stroke(); g.globalAlpha = 1; }
        g.restore();

        let n = 0; for (const b of balls) if (b.m < 2) n++;
        g.fillStyle = C.cream; g.globalAlpha = 0.8; g.font = '15px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
        g.fillText(n + ' of ' + h + ' balls, ' + (h % 2 ? 'cascade' : 'fountain') + ', peak ' + Math.round(peak) + ' px', W - 14, 24);
        g.globalAlpha = 1;
        hint(g, hole() >= 0 ? 'tap to toss a ball in' : 'swipe a ball to swat it');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4circus-trapeze', title: 'Trapeze you pump by tapping', aka: 'swing pumping, driven pendulum, resonance timing game, parametric swing, flying trapeze', tool: 'Canvas 2D + pendulum integration', runs: 'CPU',
    notice: 'A flyer hangs from a trapeze that swings as a real pendulum, with legs that trail behind the motion. A push only adds energy when it is in step with the swing, so a tap in the green zone at the bottom makes the arc grow and a tap near the top of the arc does almost nothing. Tap as the flyer passes the bottom to pump the swing over the top, or drag the flyer and let go.',
    use: 'resonance explainers, timing mini games, playful hero sections',
    params: [
      { key: 'length', label: 'Rope length', min: 90, max: 210, step: 5, value: 160, unit: ' px' },
      { key: 'push', label: 'Push strength', min: 0.2, max: 1.5, step: 0.05, value: 0.6 },
      { key: 'drag', label: 'Air drag', min: 0, max: 0.6, step: 0.02, value: 0.12 },
    ],
    prompt: 'A flat vector circus flyer swinging on a trapeze with {length} ropes as a true pendulum, push strength {push}, air drag {drag}, legs trailing behind the swing, a green timing zone at the bottom of the arc, sparks on each well timed push, an energy meter at the side, cream, coral, amber and green on a near-black background.',
    controls: [{ label: 'Stop the swing', fn: L => { if (L.stop) L.stop(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const PX = 320, PY = 34, GR = 1400, NS = 48, TAU = Math.PI * 2;
      const sp = new Float32Array(NS * 5);
      const rnd = EX.rng(77);
      let th = 0.55, om = 0, th2 = 0.55, om2 = 0, grab = false, lastTap = -9, msg = '', msgT = 0, time = 0, si = 0, mx = 0, my = 0, thPrev = 0.55, glow = 0;
      const wrap = a => a - TAU * Math.round(a / TAU);
      const pump = user => {
        const Lr = L.p.length, a = wrap(th), q = Math.max(0, 1 - Math.abs(a) / 0.45);
        if (Math.abs(om) < 0.15 && Math.abs(a) < 0.12) om += L.p.push * 0.8;
        else om += Math.sign(om) * L.p.push * q;
        if (user) { msg = q > 0.7 ? 'perfect' : q > 0.25 ? 'good' : 'too late, wait for the bottom'; msgT = 1.2; lastTap = time; }
        glow = q;
        const bx = PX + Math.sin(th) * Lr, by = PY + Math.cos(th) * Lr, n = Math.round(4 + q * 14);
        for (let k = 0; k < n; k++) {
          const i = (si++ % NS) * 5, an = rnd() * TAU, v = 60 + rnd() * 160 * q;
          sp[i] = bx; sp[i + 1] = by + 40; sp[i + 2] = Math.cos(an) * v; sp[i + 3] = Math.sin(an) * v; sp[i + 4] = 0.5 + rnd() * 0.4;
        }
      };
      L.stop = () => { th = wrap(th) * 0.1; om = 0; th2 = th; om2 = 0; lastTap = time - 1.5; };
      const at = e => { const r = stage.getBoundingClientRect(); mx = (e.clientX - r.left) * W / r.width; my = (e.clientY - r.top) * H / r.height; };
      stage.addEventListener('pointerdown', e => {
        at(e); stage.setPointerCapture(e.pointerId);
        const Lr = L.p.length, bx = PX + Math.sin(th) * Lr, by = PY + Math.cos(th) * Lr + 34;
        if ((mx - bx) ** 2 + (my - by) ** 2 < 52 * 52) { grab = true; lastTap = time; } else pump(true);
      });
      stage.addEventListener('pointermove', e => { at(e); });
      const up = () => { if (grab) lastTap = time; grab = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const Lr = L.p.length, k = GR / Lr;
        const before = wrap(th);
        if (grab) {
          const want = Math.atan2(mx - PX, my - PY);
          th += wrap(want - th) * Math.min(1, d * 18);
          om += ((th - thPrev) / Math.max(d, 0.004) - om) * 0.35;
        } else {
          for (let s = 0; s < 4; s++) { const hh = d / 4; om += -k * Math.sin(th) * hh; om *= Math.exp(-L.p.drag * hh); th += om * hh; }
        }
        thPrev = th;
        const E = 0.5 * om * om + k * (1 - Math.cos(th)), Eflip = 2 * k;
        const after = wrap(th);
        if (!grab && time - lastTap > 3 && before * after <= 0 && Math.abs(after) < 0.4 && E < k * (1 - Math.cos(1.15))) pump(false);
        om2 += ((th - th2) * 70 - om2 * 7) * d; th2 += om2 * d;
        glow = Math.max(0, glow - d * 2); msgT = Math.max(0, msgT - d);

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.globalAlpha = 0.5;
        for (let i = -4; i < 4; i += 2) { g.beginPath(); g.moveTo(PX, -200); g.lineTo(PX + i * 120, H); g.lineTo(PX + (i + 1) * 120, H); g.fill(); }
        g.globalAlpha = 1;
        // timing zone
        const inZone = Math.abs(after) < 0.45;
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = C.green; g.lineWidth = 8; g.globalAlpha = 0.22 + (inZone ? 0.3 : 0) + glow * 0.4;
        g.beginPath(); g.arc(PX, PY, Math.min(Lr + 84, 318), Math.PI / 2 - 0.45, Math.PI / 2 + 0.45); g.stroke(); g.globalAlpha = 1;
        // rig
        g.strokeStyle = C.amber; g.lineWidth = 5; g.beginPath(); g.moveTo(PX - 90, PY); g.lineTo(PX + 90, PY); g.stroke();
        const sx = Math.sin(th), cy = Math.cos(th), bx = PX + sx * Lr, by = PY + cy * Lr;
        g.strokeStyle = C.cream; g.globalAlpha = 0.8; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(PX - 22, PY); g.lineTo(bx - 22 * cy, by + 22 * sx); g.moveTo(PX + 22, PY); g.lineTo(bx + 22 * cy, by - 22 * sx); g.stroke(); g.globalAlpha = 1;
        g.strokeStyle = C.amber; g.lineWidth = 4; g.beginPath(); g.moveTo(bx - 26 * cy, by + 26 * sx); g.lineTo(bx + 26 * cy, by - 26 * sx); g.stroke();
        // flyer
        const shx = bx + sx * 20, shy = by + cy * 20, a1 = th2, a2 = th2 - om2 * 0.14;
        const hx = shx + Math.sin(a1) * 32, hy = shy + Math.cos(a1) * 32, fx = hx + Math.sin(a2) * 36, fy = hy + Math.cos(a2) * 36;
        g.strokeStyle = C.cream; g.lineWidth = 5;
        g.beginPath(); g.moveTo(bx - 12 * cy, by + 12 * sx); g.lineTo(shx, shy); g.lineTo(bx + 12 * cy, by - 12 * sx); g.stroke();
        g.strokeStyle = C.coral; g.lineWidth = 12; g.beginPath(); g.moveTo(shx, shy); g.lineTo(hx, hy); g.stroke();
        g.strokeStyle = C.cream; g.lineWidth = 6; g.beginPath(); g.moveTo(hx, hy); g.lineTo(fx, fy); g.stroke();
        g.fillStyle = C.cream; g.beginPath(); g.arc(bx + sx * 9, by + cy * 9, 9, 0, 7); g.fill();
        // sparks
        g.fillStyle = C.amber;
        for (let i = 0; i < NS * 5; i += 5) {
          if (sp[i + 4] <= 0) continue;
          sp[i + 4] -= d; sp[i + 3] += 300 * d; sp[i] += sp[i + 2] * d; sp[i + 1] += sp[i + 3] * d;
          g.globalAlpha = Math.max(0, Math.min(1, sp[i + 4] * 2)); g.fillRect(sp[i] - 2, sp[i + 1] - 2, 4, 4);
        }
        g.globalAlpha = 1;
        // energy meter
        const f = Math.min(1, E / Eflip);
        g.strokeStyle = C.cream; g.globalAlpha = 0.5; g.lineWidth = 1.5; g.strokeRect(600, 60, 16, 220); g.globalAlpha = 1;
        g.fillStyle = f >= 1 ? C.coral : C.cyan; g.fillRect(602, 278 - 216 * f, 12, 216 * f);
        g.fillStyle = C.cream; g.globalAlpha = 0.8; g.font = '15px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
        g.fillText(f >= 1 ? 'over the top' : 'energy ' + Math.round(f * 100) + '%', W - 14, 44);
        if (msgT > 0) { g.globalAlpha = Math.min(1, msgT * 2); g.textAlign = 'center'; g.font = '22px system-ui, sans-serif'; g.fillStyle = msg === 'perfect' ? C.green : C.cream; g.fillText(msg, PX, 330 - (1.2 - msgT) * 14); }
        g.globalAlpha = 1;
        hint(g, 'tap as the flyer passes the bottom');
      };
    },
  });
})();
