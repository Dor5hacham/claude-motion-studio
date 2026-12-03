/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Playground procedural creatures that follow the pointer: a stepping gecko, a hungry centipede, a pulsing jellyfish and a pill bug that rolls up (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;

  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '17px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

  /** Pointer in stage pixels. `act` is the time of the last move or press, `down` is true while pressed. */
  const pointer = (stage, onDown) => {
    const p = { x: W / 2, y: H / 2, down: false, act: -1e9 };
    const at = e => { const r = stage.getBoundingClientRect(); p.x = (e.clientX - r.left) * W / r.width; p.y = (e.clientY - r.top) * H / r.height; p.act = performance.now(); };
    stage.style.touchAction = 'none';
    stage.addEventListener('pointerdown', e => { at(e); p.down = true; try { stage.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } if (onDown) onDown(p); });
    stage.addEventListener('pointermove', at);
    const up = () => { p.down = false; };
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    return p;
  };
  /** True while the pointer was used in the last 2.5 s, so the creature follows it instead of wandering. */
  const live = p => p.down || performance.now() - p.act < 2500;

  /** Moves a follow-the-leader chain: each joint keeps distance seg from the one in front and bends at most maxBend. */
  const follow = (xs, ys, n, seg, headAng, maxBend) => {
    let a0 = headAng;
    for (let i = 1; i < n; i++) {
      const dx = xs[i - 1] - xs[i], dy = ys[i - 1] - ys[i];
      let a1 = (dx * dx + dy * dy) > 1e-6 ? Math.atan2(dy, dx) : a0;
      const df = wrap(a1 - a0);
      if (df > maxBend) a1 = a0 + maxBend; else if (df < -maxBend) a1 = a0 - maxBend;
      xs[i] = xs[i - 1] - Math.cos(a1) * seg; ys[i] = ys[i - 1] - Math.sin(a1) * seg;
      a0 = a1;
    }
  };

  /** Steers a head toward (tx, ty) with a turn-rate limit. Returns the new heading and speed. */
  const steer = (s, tx, ty, top, turn, d) => {
    const dx = tx - s.x, dy = ty - s.y, dist = Math.hypot(dx, dy);
    const want = Math.atan2(dy, dx);
    const df = wrap(want - s.a), mt = turn * d;
    s.a += Math.max(-mt, Math.min(mt, df));
    const goal = dist < 14 ? 0 : Math.min(top, dist * 2.2) * Math.max(0.25, Math.cos(df));
    s.v += (goal - s.v) * Math.min(1, d * 5);
    s.x += Math.cos(s.a) * s.v * d; s.y += Math.sin(s.a) * s.v * d;
  };

  // ---------------------------------------------------------------- gecko
  EX.add({
    cat: 'play', id: 'crit-gecko', title: 'Stepping gecko', aka: 'procedural animation, inverse kinematics legs, foot planting, two-bone IK, follow the leader spine, procedural walk cycle',
    tool: 'Canvas 2D + two-bone IK', runs: 'CPU',
    notice: 'A gecko walks after your pointer. Its spine is a chain where each joint follows the one in front, and each foot stays planted until the body moves too far, then steps to a new foothold solved with two-bone inverse kinematics. Move the pointer around and click to make it flick its tongue and dash.',
    use: 'game characters, procedural animation explainers, playful cursors, loading screens',
    params: [
      { key: 'speed', label: 'Top speed', min: 60, max: 400, step: 10, value: 170, unit: ' px/s' },
      { key: 'stride', label: 'Stride', min: 18, max: 70, step: 1, value: 38, unit: ' px' },
      { key: 'tail', label: 'Tail joints', min: 4, max: 20, step: 1, value: 12 },
    ],
    prompt: 'A top-down procedural gecko that walks after the cursor at up to {speed}: a follow-the-leader spine with {tail} tail joints, four two-bone IK legs whose feet stay planted and step to new footholds every {stride} in diagonal pairs, a tongue flick and dash on click, green body with amber spots on a dark background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      let tongue = 0, dash = 0;
      const P = pointer(stage, () => { tongue = 1; dash = 1; });
      const MAX = 28, SEG = 12;
      const xs = new Float32Array(MAX), ys = new Float32Array(MAX), hd = new Float32Array(MAX);
      const s = { x: 240, y: 180, a: 0, v: 0 };
      for (let i = 0; i < MAX; i++) { xs[i] = s.x - i * SEG; ys[i] = s.y; }
      const width = i => (i === 0 ? 6 : i === 1 ? 10 : i === 2 ? 8 : i === 3 ? 11 : i === 4 ? 13 : i === 5 ? 13 : i === 6 ? 11 : 0);
      // legs: joint index, side, front or rear
      const legs = [[3, -1, 1], [3, 1, 1], [6, -1, 0], [6, 1, 0]].map(([j, sd, fr]) => ({ j, sd, fr, fx: 0, fy: 0, ox: 0, oy: 0, nx: 0, ny: 0, k: 1, init: false }));
      const L1 = 20, L2 = 19;
      const out = new Float32Array(2 * (2 * MAX + 2));
      const home = (lg, lead) => {
        const a = hd[lg.j], c = Math.cos(a), sn = Math.sin(a);
        const fw = lg.fr ? 10 : -4;
        return [xs[lg.j] + c * (fw + lead) - sn * lg.sd * 30, ys[lg.j] + sn * (fw + lead) + c * lg.sd * 30];
      };
      let wx = 0;
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        const n = 7 + L.p.tail;
        // head target: the pointer, or a slow wander when nobody plays
        let tx, ty;
        if (live(P)) { tx = P.x; ty = P.y; } else { wx += d; tx = 320 + 230 * Math.sin(wx * 0.37) * Math.cos(wx * 0.13); ty = 175 + 110 * Math.sin(wx * 0.53 + 1); }
        dash = Math.max(0, dash - d * 1.6);
        steer(s, tx, ty, L.p.speed * (1 + dash * 1.5), 3.2 + dash * 3, d);
        s.x = Math.max(10, Math.min(W - 10, s.x)); s.y = Math.max(10, Math.min(H - 10, s.y));
        xs[0] = s.x; ys[0] = s.y;
        follow(xs, ys, MAX, SEG, s.a, 0.42);
        hd[0] = s.a;
        for (let i = 1; i < MAX; i++) hd[i] = Math.atan2(ys[i - 1] - ys[i], xs[i - 1] - xs[i]);
        // feet: plant, and step in diagonal pairs when the body drifts too far from a foot
        const stride = L.p.stride, stepT = Math.max(0.07, Math.min(0.2, 0.9 * stride / Math.max(60, s.v + 60)));
        let moving0 = 0, moving1 = 0;
        for (let k = 0; k < 4; k++) if (legs[k].k < 1) { if (k === 0 || k === 3) moving0++; else moving1++; }
        for (let k = 0; k < 4; k++) {
          const lg = legs[k];
          if (!lg.init) { const h = home(lg, 0); lg.fx = h[0]; lg.fy = h[1]; lg.init = true; }
          if (lg.k < 1) {
            lg.k = Math.min(1, lg.k + d / stepT);
            const e = EX.ease.inOut(lg.k);
            lg.fx = lg.ox + (lg.nx - lg.ox) * e; lg.fy = lg.oy + (lg.ny - lg.oy) * e;
            continue;
          }
          const h = home(lg, 0), err = Math.hypot(lg.fx - h[0], lg.fy - h[1]);
          const other = (k === 0 || k === 3) ? moving1 : moving0;
          if ((err > stride && other === 0) || err > stride * 2.6) {
            const tgt = home(lg, Math.min(stride * 0.55, s.v * 0.12));
            lg.ox = lg.fx; lg.oy = lg.fy; lg.nx = tgt[0]; lg.ny = tgt[1]; lg.k = 0;
            if (k === 0 || k === 3) moving0++; else moving1++;
          }
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // faint ground grid so the planted feet read as planted
        g.strokeStyle = 'rgba(244,239,230,0.05)'; g.lineWidth = 1; g.beginPath();
        for (let x = 0; x <= W; x += 40) { g.moveTo(x, 0); g.lineTo(x, H); }
        for (let y = 0; y <= H; y += 40) { g.moveTo(0, y); g.lineTo(W, y); }
        g.stroke();
        // target marker
        g.strokeStyle = C.cream; g.globalAlpha = live(P) ? 0.35 : 0.12; g.lineWidth = 1.5;
        g.beginPath(); g.arc(tx, ty, 7, 0, TAU); g.stroke(); g.globalAlpha = 1;
        // legs (two-bone IK; the elbow bends toward the tail for front legs and toward the head for rear legs)
        g.lineCap = 'round'; g.lineJoin = 'round';
        for (const lg of legs) {
          const a = hd[lg.j], c = Math.cos(a), sn = Math.sin(a);
          const sx = xs[lg.j] - sn * lg.sd * 9, sy = ys[lg.j] + c * lg.sd * 9;
          let dx = lg.fx - sx, dy = lg.fy - sy; let dd = Math.hypot(dx, dy) || 1e-3;
          const reach = (L1 + L2) * 0.999;
          if (dd > reach) { dx *= reach / dd; dy *= reach / dd; dd = reach; }
          const base = Math.atan2(dy, dx), cosA = Math.max(-1, Math.min(1, (L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd))), A = Math.acos(cosA);
          const e1x = sx + Math.cos(base + A) * L1, e1y = sy + Math.sin(base + A) * L1, e2x = sx + Math.cos(base - A) * L1, e2y = sy + Math.sin(base - A) * L1;
          const dot1 = (e1x - sx) * c + (e1y - sy) * sn, dot2 = (e2x - sx) * c + (e2y - sy) * sn;
          const useFirst = lg.fr ? dot1 < dot2 : dot1 > dot2;
          const ex = useFirst ? e1x : e2x, ey = useFirst ? e1y : e2y, fx = sx + dx, fy = sy + dy;
          const lift = lg.k < 1 ? Math.sin(Math.PI * lg.k) : 0;
          g.strokeStyle = '#3a9a62'; g.lineWidth = 7;
          g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.lineTo(fx, fy); g.stroke();
          // toes spread around the foot direction
          const fa = Math.atan2(fy - ey, fx - ex), tl = 7 + lift * 3;
          g.strokeStyle = lift > 0 ? C.amber : C.green; g.lineWidth = 2.5;
          g.beginPath();
          for (let q = -2; q <= 2; q++) { const ta = fa + q * 0.45; g.moveTo(fx, fy); g.lineTo(fx + Math.cos(ta) * tl, fy + Math.sin(ta) * tl); }
          g.stroke();
          g.fillStyle = lift > 0 ? C.amber : C.green; g.beginPath(); g.arc(fx, fy, 3.5 + lift * 2.5, 0, TAU); g.fill();
        }
        // body outline: left side head to tail, then right side back, smoothed through midpoints
        let m = 0;
        out[m++] = xs[0] + Math.cos(s.a) * 9; out[m++] = ys[0] + Math.sin(s.a) * 9;
        for (let i = 0; i < n; i++) { const w = i < 7 ? width(i) : 9 * (1 - (i - 7) / (n - 6)) + 0.8; out[m++] = xs[i] + Math.sin(hd[i]) * w; out[m++] = ys[i] - Math.cos(hd[i]) * w; }
        for (let i = n - 1; i >= 0; i--) { const w = i < 7 ? width(i) : 9 * (1 - (i - 7) / (n - 6)) + 0.8; out[m++] = xs[i] - Math.sin(hd[i]) * w; out[m++] = ys[i] + Math.cos(hd[i]) * w; }
        const cnt = m / 2;
        g.beginPath();
        g.moveTo((out[0] + out[2]) / 2, (out[1] + out[3]) / 2);
        for (let i = 1; i <= cnt; i++) { const a = i % cnt, b = (i + 1) % cnt; g.quadraticCurveTo(out[a * 2], out[a * 2 + 1], (out[a * 2] + out[b * 2]) / 2, (out[a * 2 + 1] + out[b * 2 + 1]) / 2); }
        g.closePath();
        g.fillStyle = C.green; g.fill(); g.strokeStyle = '#2b7a4b'; g.lineWidth = 2; g.stroke();
        // amber spots along the spine
        g.fillStyle = C.amber;
        for (let i = 3; i < n - 2; i += 2) { const r = i < 7 ? 3.4 : Math.max(1, 3 * (1 - (i - 7) / (n - 6))); g.beginPath(); g.arc(xs[i], ys[i], r, 0, TAU); g.fill(); }
        // tongue
        if (tongue > 0) {
          tongue = Math.max(0, tongue - d * 3.2);
          const tl = Math.sin(Math.PI * (1 - tongue)) * 34, c = Math.cos(s.a), sn = Math.sin(s.a);
          const bx = xs[0] + c * 8, by = ys[0] + sn * 8, ex = bx + c * tl, ey = by + sn * tl;
          g.strokeStyle = C.coral; g.lineWidth = 3; g.beginPath(); g.moveTo(bx, by); g.lineTo(ex, ey); g.stroke();
          g.lineWidth = 2; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + Math.cos(s.a + 0.5) * 5, ey + Math.sin(s.a + 0.5) * 5); g.moveTo(ex, ey); g.lineTo(ex + Math.cos(s.a - 0.5) * 5, ey + Math.sin(s.a - 0.5) * 5); g.stroke();
        }
        // eyes
        for (const sd of [-1, 1]) {
          const a = hd[1], ex = xs[1] - Math.sin(a) * sd * 8 + Math.cos(a) * 2, ey = ys[1] + Math.cos(a) * sd * 8 + Math.sin(a) * 2;
          g.fillStyle = C.bg; g.beginPath(); g.arc(ex, ey, 3.6, 0, TAU); g.fill();
          g.fillStyle = C.cream; g.beginPath(); g.arc(ex + Math.cos(a) * 1.2, ey + Math.sin(a) * 1.2, 1.3, 0, TAU); g.fill();
        }
        hint(g, 'move the pointer to lead it, click to flick its tongue');
      };
    },
  });

  // ---------------------------------------------------------------- centipede
  EX.add({
    cat: 'play', id: 'crit-centipede', title: 'Hungry centipede', aka: 'metachronal leg wave, segmented creature, follow the leader chain, procedural crawl, snake game creature',
    tool: 'Canvas 2D + chain constraints', runs: 'CPU',
    notice: 'A centipede crawls after your pointer, every body plate following the one in front of it. Each pair of legs swings a little later than the pair ahead, so a wave runs down the body, and the wave only moves while the animal does. Click to drop crumbs: it hunts the nearest one, and each bite travels down its body as a bulge.',
    use: 'game enemies, procedural animation explainers, creepy-cute loading screens',
    params: [
      { key: 'speed', label: 'Crawl speed', min: 40, max: 300, step: 10, value: 140, unit: ' px/s' },
      { key: 'segs', label: 'Body plates', min: 8, max: 48, step: 1, value: 26 },
      { key: 'wave', label: 'Leg wave lag', min: 0.15, max: 1.4, step: 0.05, value: 0.6, unit: ' rad' },
    ],
    prompt: 'A top-down procedural centipede crawling after the cursor at {speed}: {segs} body plates in a follow-the-leader chain, one pair of legs per plate swinging in a metachronal wave with {wave} of phase lag per plate, waving antennae and pincers, clicks drop crumbs that it hunts and swallows as a bulge running down its body, coral and amber on a dark background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const crumbs = [];
      const P = pointer(stage, p => { if (crumbs.length < 12) crumbs.push({ x: p.x, y: p.y, r: 0 }); else { crumbs[0].x = p.x; crumbs[0].y = p.y; crumbs[0].r = 0; } });
      const MAX = 49, SEG = 11;
      const xs = new Float32Array(MAX), ys = new Float32Array(MAX), hd = new Float32Array(MAX);
      const s = { x: 300, y: 200, a: Math.PI, v: 0 };
      for (let i = 0; i < MAX; i++) { xs[i] = s.x + i * SEG; ys[i] = s.y; }
      const bulges = [];
      let walk = 0, wx = 0, auto = 0;
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        const n = L.p.segs + 1;
        // target: nearest crumb, then the pointer, then a wander path
        let tx, ty, best = -1, bd = 1e9;
        for (let i = 0; i < crumbs.length; i++) { const q = Math.hypot(crumbs[i].x - s.x, crumbs[i].y - s.y); if (q < bd) { bd = q; best = i; } }
        if (best >= 0) { tx = crumbs[best].x; ty = crumbs[best].y; }
        else if (live(P)) { tx = P.x; ty = P.y; }
        else { wx += d; tx = 320 + 240 * Math.sin(wx * 0.29) * Math.cos(wx * 0.11); ty = 180 + 120 * Math.sin(wx * 0.41 + 2); }
        // with nobody playing, drop a crumb now and then so the hunt shows by itself
        if (!live(P)) { auto += d; if (auto > 4 && crumbs.length < 2) { auto = 0; crumbs.push({ x: 60 + Math.random() * 520, y: 50 + Math.random() * 250, r: 0 }); } }
        if (best >= 0 && bd < 12) { crumbs.splice(best, 1); bulges.push(0); }
        const wig = Math.sin(t * 7) * 0.9 * d * Math.min(1, s.v / 60);
        s.a += wig;
        steer(s, tx, ty, L.p.speed, 3.6, d);
        s.x = Math.max(8, Math.min(W - 8, s.x)); s.y = Math.max(8, Math.min(H - 8, s.y));
        xs[0] = s.x; ys[0] = s.y;
        follow(xs, ys, MAX, SEG, s.a, 0.34);
        hd[0] = s.a;
        for (let i = 1; i < MAX; i++) hd[i] = Math.atan2(ys[i - 1] - ys[i], xs[i - 1] - xs[i]);
        walk += s.v * d * 0.16 + d * 0.3;
        for (let i = bulges.length - 1; i >= 0; i--) { bulges[i] += d * 9; if (bulges[i] > n + 2) bulges.splice(i, 1); }
        const fat = i => { let f = 0; for (const b of bulges) { const q = i - b; f += Math.exp(-q * q * 0.5); } return f; };

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // crumbs
        for (const c of crumbs) { c.r = Math.min(1, c.r + d * 5); g.fillStyle = C.cream; g.globalAlpha = 0.85; g.beginPath(); g.arc(c.x, c.y, 4.5 * c.r, 0, TAU); g.fill(); g.globalAlpha = 0.18; g.beginPath(); g.arc(c.x, c.y, 11 * c.r, 0, TAU); g.fill(); }
        g.globalAlpha = 1;
        // legs: two bones per leg, swing angle runs as a wave down the body
        g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = C.amber; g.lineWidth = 2;
        const lag = L.p.wave;
        g.beginPath();
        for (let i = 1; i < n; i++) {
          const a = hd[i], c = Math.cos(a), sn = Math.sin(a), w = 6 + fat(i) * 4;
          for (const sd of [-1, 1]) {
            const ph = walk - i * lag + (sd > 0 ? Math.PI : 0);
            const sw = Math.sin(ph) * 0.55, lift = Math.cos(ph) > 0 ? 0.8 : 1;
            const la = a + sd * Math.PI / 2 - sw, fa = la + sd * 0.6;
            const bx = xs[i] - sn * sd * w, by = ys[i] + c * sd * w;
            const kx = bx + Math.cos(la) * 9 * lift, ky = by + Math.sin(la) * 9 * lift;
            g.moveTo(bx, by); g.lineTo(kx, ky); g.lineTo(kx + Math.cos(fa) * 9 * lift, ky + Math.sin(fa) * 9 * lift);
          }
        }
        g.stroke();
        // plates from tail to head so the front ones overlap
        for (let i = n - 1; i >= 1; i--) {
          const a = hd[i], tail = i / n, w = (7.5 - tail * 2.5) + fat(i) * 4;
          g.save(); g.translate(xs[i], ys[i]); g.rotate(a);
          g.fillStyle = i % 2 ? C.coral : '#d9472a';
          g.beginPath(); g.ellipse(0, 0, 7.5, w, 0, 0, TAU); g.fill();
          g.strokeStyle = 'rgba(11,11,16,0.45)'; g.lineWidth = 1.5; g.stroke();
          g.restore();
        }
        // tail feelers
        { const a = hd[n - 1], x = xs[n - 1], y = ys[n - 1]; g.strokeStyle = C.amber; g.lineWidth = 1.5; g.beginPath();
          for (const sd of [-1, 1]) { const aa = a + Math.PI + sd * 0.35 + Math.sin(t * 3 + sd) * 0.15; g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(aa) * 10, y + Math.sin(aa) * 10, x + Math.cos(aa + sd * 0.3) * 20, y + Math.sin(aa + sd * 0.3) * 20); }
          g.stroke(); }
        // head with antennae and pincers
        g.save(); g.translate(xs[0], ys[0]); g.rotate(s.a);
        g.strokeStyle = C.amber; g.lineWidth = 1.8; g.beginPath();
        for (const sd of [-1, 1]) {
          const aw = Math.sin(t * 5 + sd * 1.3) * 0.25;
          g.moveTo(4, sd * 4); g.quadraticCurveTo(16, sd * (9 + aw * 20), 28, sd * (16 + aw * 30));
        }
        g.stroke();
        const pinch = 0.3 + 0.3 * Math.sin(t * 9) * (best >= 0 && bd < 50 ? 1 : 0.2);
        g.strokeStyle = C.cream; g.lineWidth = 2.5; g.beginPath();
        for (const sd of [-1, 1]) { g.moveTo(5, sd * 5); g.quadraticCurveTo(12, sd * (8 + pinch * 6), 13, sd * (2 - pinch * 3)); }
        g.stroke();
        g.fillStyle = '#b83a22'; g.beginPath(); g.ellipse(0, 0, 9, 8, 0, 0, TAU); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.arc(3, -4, 1.7, 0, TAU); g.arc(3, 4, 1.7, 0, TAU); g.fill();
        g.restore();
        hint(g, 'move the pointer to lead it, click to drop crumbs');
      };
    },
  });

  // ---------------------------------------------------------------- jellyfish
  EX.add({
    cat: 'play', id: 'crit-jelly', title: 'Pointer-chasing jellyfish', aka: 'jet propulsion swim, verlet tentacles, pulse and glide, follow-through, drag in water',
    tool: 'Canvas 2D + Verlet rope tentacles', runs: 'CPU',
    notice: 'A jellyfish swims toward your pointer one pulse at a time: the bell squeezes, gets a push in the swim direction, then glides and slows in the water. The tentacles are Verlet ropes pinned to the rim, so they trail, swing and bunch up after each stroke. Click to make it pulse hard right now.',
    use: 'underwater scenes, follow-through and drag explainers, calm ambient backgrounds',
    params: [
      { key: 'rate', label: 'Pulses per second', min: 0.3, max: 2.5, step: 0.05, value: 0.9, unit: ' /s' },
      { key: 'len', label: 'Tentacle length', min: 6, max: 30, step: 1, value: 18 },
      { key: 'count', label: 'Tentacles', min: 3, max: 14, step: 1, value: 8 },
    ],
    prompt: 'A Canvas 2D jellyfish that swims toward the cursor by jet propulsion, the bell squeezing at {rate} and gliding between strokes with water drag, {count} trailing Verlet rope tentacles of {len} links each that swing and bunch after every stroke, click for a hard pulse, translucent violet and cyan glow with drifting marine snow on a dark background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      let kick = 0;
      const P = pointer(stage, () => { kick = 1; });
      const NT = 14, NL = 31, SEGL = 6.5;
      const px = new Float32Array(NT * NL), py = new Float32Array(NT * NL), qx = new Float32Array(NT * NL), qy = new Float32Array(NT * NL);
      const j = { x: 320, y: 200, vx: 0, vy: 0, a: -Math.PI / 2, ph: 0, sq: 0 };
      for (let k = 0; k < NT * NL; k++) { px[k] = qx[k] = j.x; py[k] = qy[k] = j.y + (k % NL) * SEGL; }
      const snow = [];
      const rnd = EX.rng(11);
      for (let i = 0; i < 70; i++) snow.push({ x: rnd() * W, y: rnd() * H, z: 0.3 + rnd() * 0.7 });
      let wx = 0;
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        const nt = L.p.count, nl = L.p.len + 1;
        let tx, ty;
        if (live(P)) { tx = P.x; ty = P.y; } else { wx += d; tx = 320 + 220 * Math.sin(wx * 0.23); ty = 170 + 100 * Math.sin(wx * 0.37 + 0.6); }
        // turn the bell top toward the target, slowly
        const dx = tx - j.x, dy = ty - j.y, dist = Math.hypot(dx, dy);
        const want = Math.atan2(dy, dx);
        j.a += wrap(want - j.a) * Math.min(1, d * 1.8);
        // pulse cycle: fast squeeze, slow refill
        j.ph += d * L.p.rate;
        let fire = false;
        if (j.ph >= 1) { j.ph -= 1; fire = true; }
        if (kick > 0) { j.ph = 0; fire = true; }
        if (fire) {
          const push = (dist > 20 ? Math.min(1, dist / 160) * 120 + 30 : 15) * (kick > 0 ? 2.2 : 1);
          j.vx += Math.cos(j.a) * push; j.vy += Math.sin(j.a) * push;
          kick = 0;
        }
        const p = j.ph, sq = p < 0.22 ? Math.sin(p / 0.22 * Math.PI / 2) : Math.max(0, 1 - (p - 0.22) / 0.55);
        j.sq += (sq - j.sq) * Math.min(1, d * 20);
        const drag = Math.exp(-1.7 * d);
        j.vx *= drag; j.vy *= drag;
        j.x += j.vx * d; j.y += j.vy * d;
        if (j.x < 30) { j.x = 30; j.vx = Math.abs(j.vx) * 0.5; } if (j.x > W - 30) { j.x = W - 30; j.vx = -Math.abs(j.vx) * 0.5; }
        if (j.y < 30) { j.y = 30; j.vy = Math.abs(j.vy) * 0.5; } if (j.y > H - 30) { j.y = H - 30; j.vy = -Math.abs(j.vy) * 0.5; }
        const ca = Math.cos(j.a), sa = Math.sin(j.a);
        const bw = 44 * (1 - 0.28 * j.sq), bh = 38 * (1 + 0.22 * j.sq);
        // tentacles: Verlet ropes pinned around the rim
        for (let k = 0; k < nt; k++) {
          const o = k * NL, u = nt > 1 ? (k / (nt - 1)) * 2 - 1 : 0;
          const rx = -sa * u * bw * 0.85, ry = ca * u * bw * 0.85;
          px[o] = j.x + rx; py[o] = j.y + ry; qx[o] = px[o]; qy[o] = py[o];
          for (let i = 1; i < nl; i++) {
            const m = o + i;
            const vx = (px[m] - qx[m]) * 0.93, vy = (py[m] - qy[m]) * 0.93;
            qx[m] = px[m]; qy[m] = py[m];
            const wv = Math.sin(t * 2.2 - i * 0.45 + k * 1.7) * 10 * d;
            px[m] += vx - ca * 6 * d - sa * wv;
            py[m] += vy - sa * 6 * d + ca * wv + 9 * d;
          }
          for (let it = 0; it < 3; it++) for (let i = 1; i < nl; i++) {
            const a = o + i - 1, b = o + i, ex = px[b] - px[a], ey = py[b] - py[a], q = Math.hypot(ex, ey) || 1e-6, f = (q - SEGL) / q;
            if (i === 1) { px[b] -= ex * f; py[b] -= ey * f; } else { px[a] += ex * f * 0.5; py[a] += ey * f * 0.5; px[b] -= ex * f * 0.5; py[b] -= ey * f * 0.5; }
          }
        }
        // tentacles that are not drawn sit at the root, so they look fresh when the sliders grow them
        for (let k = 0; k < NT; k++) for (let i = (k < nt ? nl : 0); i < NL; i++) { const m = k * NL + i, r = k * NL + Math.max(0, Math.min(nl, NL) - 1); if (k < nt) { px[m] = qx[m] = px[r]; py[m] = qy[m] = py[r]; } else { px[m] = qx[m] = j.x; py[m] = qy[m] = j.y; } }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // marine snow drifts, and the strokes push it a little
        g.fillStyle = C.cream;
        for (const f of snow) {
          f.y += (6 * f.z) * d; f.x += Math.sin(t * 0.5 + f.z * 9) * 3 * d;
          const ox = f.x - j.x, oy = f.y - j.y, q = ox * ox + oy * oy;
          if (q < 6400) { const k = j.sq * 40 * d / (Math.sqrt(q) + 10); f.x -= ca * k * 20; f.y -= sa * k * 20; }
          if (f.y > H + 2) { f.y = -2; } if (f.y < -2) f.y = H + 2; if (f.x < -2) f.x = W + 2; if (f.x > W + 2) f.x = -2;
          g.globalAlpha = 0.12 + 0.25 * f.z; g.fillRect(f.x, f.y, 1.6 * f.z + 0.6, 1.6 * f.z + 0.6);
        }
        g.globalAlpha = 1;
        // tentacles
        g.lineCap = 'round'; g.lineJoin = 'round';
        for (let k = 0; k < nt; k++) {
          const o = k * NL;
          g.strokeStyle = k % 3 === 0 ? C.violet : C.cyan; g.globalAlpha = 0.55; g.lineWidth = 2;
          g.beginPath(); g.moveTo(px[o], py[o]);
          for (let i = 1; i < nl - 1; i++) g.quadraticCurveTo(px[o + i], py[o + i], (px[o + i] + px[o + i + 1]) / 2, (py[o + i] + py[o + i + 1]) / 2);
          g.lineTo(px[o + nl - 1], py[o + nl - 1]);
          g.stroke();
        }
        g.globalAlpha = 1;
        // bell, drawn in its own frame: the dome points along the swim direction
        g.save(); g.translate(j.x, j.y); g.rotate(j.a + Math.PI / 2);
        const grd = g.createRadialGradient(0, -bh * 0.5, 4, 0, -bh * 0.3, bw * 1.3);
        grd.addColorStop(0, 'rgba(244,239,230,0.85)'); grd.addColorStop(0.35, 'rgba(122,92,255,0.75)'); grd.addColorStop(1, 'rgba(43,196,230,0.25)');
        g.shadowColor = C.violet; g.shadowBlur = 24;
        g.fillStyle = grd;
        g.beginPath(); g.moveTo(-bw, 0);
        g.bezierCurveTo(-bw, -bh * 1.35, bw, -bh * 1.35, bw, 0);
        for (let i = 6; i > 0; i--) { const x0 = bw - (2 * bw * i) / 6 + 2 * bw / 6; const x1 = x0 - 2 * bw / 6; g.quadraticCurveTo((x0 + x1) / 2, 7 - j.sq * 3, x1, 0); }
        g.closePath(); g.fill();
        g.shadowBlur = 0;
        // inner gonads glow and rim line
        g.strokeStyle = 'rgba(244,239,230,0.55)'; g.lineWidth = 1.5;
        g.beginPath(); g.ellipse(0, -bh * 0.45, bw * 0.45, bh * 0.22, 0, 0, TAU); g.stroke();
        g.fillStyle = 'rgba(255,176,32,0.35)';
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + t * 0.3; g.beginPath(); g.ellipse(Math.cos(a) * bw * 0.22, -bh * 0.45 + Math.sin(a) * bh * 0.1, 6, 4, a, 0, TAU); g.fill(); }
        // oral arms: short frilly ribbons under the bell
        g.strokeStyle = 'rgba(255,90,54,0.6)'; g.lineWidth = 3;
        g.beginPath();
        for (const sd of [-1, 1]) {
          g.moveTo(sd * 6, 2);
          for (let i = 1; i <= 8; i++) g.lineTo(sd * 6 + Math.sin(t * 3 + i * 0.9 + sd) * (3 + i * 0.6) + sd * j.sq * 4, 2 + i * 5.5 * (1 - 0.3 * j.sq));
        }
        g.stroke();
        g.restore();
        hint(g, 'move the pointer to call it, click for a hard pulse');
      };
    },
  });

  // ---------------------------------------------------------------- pill bug
  EX.add({
    cat: 'play', id: 'crit-pillbug', title: 'Pill bug that rolls up', aka: 'roly-poly, woodlouse, curl into a ball, constant curvature body, morph from walk to roll, throwable creature',
    tool: 'Canvas 2D + constant-curvature body', runs: 'CPU',
    notice: 'A pill bug walks along the ground after your pointer on many small legs. Its body is one bend of constant curvature, so when you click it the bend grows until the plates close into a ball. Drag the ball and throw it: it rolls, bounces, and opens up again when it comes to rest.',
    use: 'playful mascots, game creatures, shape morph explainers',
    params: [
      { key: 'speed', label: 'Walk speed', min: 20, max: 160, step: 5, value: 70, unit: ' px/s' },
      { key: 'curl', label: 'Curl speed', min: 0.5, max: 8, step: 0.1, value: 3, unit: ' /s' },
      { key: 'plates', label: 'Body plates', min: 5, max: 12, step: 1, value: 8 },
    ],
    prompt: 'A side-view pill bug walking on a ground line toward the cursor at {speed} on many small legs; click it and its body bends with constant curvature until {plates} armor plates close into a ball at a curl rate of {curl}, then the ball can be dragged and thrown, rolls and bounces, and opens up again when it rests, violet plates on a dark background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const GY = 300, LB = 136, HMAX = 17, KF = TAU / LB, R = 1 / KF + HMAX, K0 = 0.006;
      const b = { x: 200, y: GY - 12, vx: 0, vy: 0, dir: 1, c: 0, want: 0, phi: 0, phi0: 0, rest: 0, walk: 0, auto: 0, grab: false, tx: 450 };
      const P = pointer(stage, p => {
        if (Math.hypot(p.x - b.x, p.y - b.y) < 75) {
          if (b.c < 0.5 && b.want === 0) { b.want = 1; b.phi = 0; b.vx = 0; b.auto = 0; }
          else if (b.c > 0.9) { b.grab = true; b.want = 1; b.rest = 0; }
        }
      });
      // a ventral line point and its outward normal at arc length s, for curvature k
      const tmp = new Float32Array(4);
      const pt = (s, k) => { const a = k * s; tmp[0] = Math.sin(a) / k; tmp[1] = (1 - Math.cos(a)) / k; tmp[2] = Math.sin(a); tmp[3] = -Math.cos(a); };
      const hAt = s => HMAX * (0.45 + 0.55 * Math.cos(s / (LB / 2) * Math.PI / 2.3));
      const lim = v => Math.max(-1400, Math.min(1400, v));
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        b.c += Math.sign(b.want - b.c) * Math.min(Math.abs(b.want - b.c), d * L.p.curl);
        const c = EX.ease.inOut(b.c);
        if (b.want === 1 && b.c > 0.95) {
          // a ball: drag it, throw it, let it roll and bounce
          if (b.grab && P.down) {
            const nx = b.x + (P.x - b.x) * Math.min(1, d * 18), ny = Math.min(GY - R, b.y + (P.y - b.y) * Math.min(1, d * 18));
            b.vx = lim((nx - b.x) / Math.max(d, 1e-3)); b.vy = lim((ny - b.y) / Math.max(d, 1e-3)); b.x = nx; b.y = ny; b.rest = 0;
          } else {
            b.grab = false;
            b.vy += 900 * d; b.x += b.vx * d; b.y += b.vy * d;
            if (b.y > GY - R) { b.y = GY - R; b.vy = Math.abs(b.vy) < 60 ? 0 : -b.vy * 0.45; b.vx *= Math.exp(-0.9 * d); }
            if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy) * 0.5; }
            if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * 0.7; }
            if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx) * 0.7; }
            const still = b.y >= GY - R - 0.5 && Math.abs(b.vx) < 25;
            b.rest = still ? b.rest + d : 0;
            // a resting ball rocks a little, as if the bug inside is checking whether it is safe
            if (still) b.phi += Math.sin(b.rest * 9) * 0.5 * d;
            if (b.rest > 1.6) { b.want = 0; b.phi0 = wrap(b.phi); b.vx = 0; b.rest = 0; }
          }
          b.phi += b.vx / R * d;
        } else if (b.want === 0) {
          // walking, or opening up: the spin unwinds as the body opens
          b.phi = b.phi0 * b.c;
          let tx = b.tx;
          if (live(P)) tx = P.x; else if (Math.abs(b.tx - b.x) < 8) b.tx = 100 + Math.random() * 440;
          const dx = tx - b.x;
          if (Math.abs(dx) > 6 && b.c < 0.05) { b.dir = dx > 0 ? 1 : -1; const v = Math.min(L.p.speed, Math.abs(dx) * 3); b.x += b.dir * v * d; b.walk += v * d * 0.2; }
          b.x = Math.max(80, Math.min(W - 80, b.x));
          b.y = GY - 12 - b.c * (R - 12);
          // with nobody playing it rolls up now and then by itself
          if (!live(P) && b.c === 0) { b.auto += d; if (b.auto > 5) { b.auto = 0; b.want = 1; b.phi = 0; b.vx = 0; } }
        } else {
          // curling up: settle onto the ground as a ball
          b.y = GY - 12 - b.c * (R - 12); b.vy = 0;
          if (b.c > 0.94 && !live(P) && b.vx === 0) b.vx = (b.x < W / 2 ? 1 : -1) * 300;
        }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.strokeStyle = 'rgba(244,239,230,0.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, GY); g.lineTo(W, GY); g.stroke();
        g.fillStyle = 'rgba(244,239,230,0.1)';
        for (let i = 0; i < 24; i++) g.fillRect((i * 173) % W, GY + 10 + (i * 37) % 44, 3, 2);
        const air = Math.max(0, GY - R - b.y);
        g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.ellipse(b.x, GY + 3, Math.max(8, (48 - c * 14) - air * 0.08), 4, 0, 0, TAU); g.fill();

        const k = K0 + (KF - K0) * c, np = L.p.plates;
        g.save(); g.translate(b.x, b.y); g.rotate(b.phi); g.scale(b.dir, 1); g.translate(0, -(1 - c) * 4 - c / KF);
        g.lineCap = 'round'; g.lineJoin = 'round';
        // legs: feet reach for the ground and tuck in as it curls
        const legS = 1 - c;
        if (legS > 0.02) {
          g.strokeStyle = C.cream; g.globalAlpha = 0.75; g.lineWidth = 1.8; g.beginPath();
          for (let i = 0; i < 7; i++) {
            const s = -LB * 0.36 + i * LB * 0.72 / 6;
            pt(s, k);
            const ph = b.walk - i * 0.9, sw = Math.sin(ph) * 6, up = Math.max(0, Math.cos(ph)) * 3;
            const fx = tmp[0] + sw * legS, fy = tmp[1] + (16 - up - tmp[1]) * legS;
            g.moveTo(tmp[0], tmp[1]); g.lineTo((tmp[0] + fx) / 2 + 3 * legS, (tmp[1] + fy) / 2); g.lineTo(fx, fy);
          }
          g.stroke(); g.globalAlpha = 1;
        }
        // antennae at the front, tail prongs at the back
        g.strokeStyle = C.cream; g.lineWidth = 1.6; g.beginPath();
        pt(LB / 2, k);
        { const hx = tmp[0], hy = tmp[1], a = k * LB / 2, ln = 30 * (1 - c * 0.7);
          for (const o of [0.35, 0.85]) {
            const e = o + Math.sin(t * 4 + o * 5) * 0.2 - c * 0.8;
            const dx = Math.cos(a) * Math.cos(e) + Math.sin(a) * Math.sin(e), dy = Math.sin(a) * Math.cos(e) - Math.cos(a) * Math.sin(e);
            g.moveTo(hx, hy - 4); g.quadraticCurveTo(hx + dx * ln * 0.6, hy - 4 + dy * ln * 0.6 - 6, hx + dx * ln, hy - 4 + dy * ln);
          } }
        pt(-LB / 2, k);
        { const a = k * -LB / 2; for (const o of [0.2, 0.6]) { const dx = -Math.cos(a + o), dy = -Math.sin(a + o); g.moveTo(tmp[0], tmp[1] - 3); g.lineTo(tmp[0] + dx * 10, tmp[1] - 3 + dy * 10); } }
        g.stroke();
        // the belly: closes into a solid core when the bug is a ball
        g.fillStyle = '#2a2260'; g.beginPath();
        for (let q = 0; q <= 40; q++) { pt(-LB / 2 + LB * q / 40, k); if (q) g.lineTo(tmp[0], tmp[1]); else g.moveTo(tmp[0], tmp[1]); }
        g.closePath(); g.fill();
        // armor plates: each one a slice of the bent body
        for (let p = 0; p < np; p++) {
          const s0 = -LB / 2 + p * LB / np, s1 = s0 + LB / np;
          g.beginPath();
          for (let q = 0; q <= 6; q++) { const s = s0 - 1.5 + (s1 - s0 + 3) * q / 6; pt(s, k); const h = hAt(s), x = tmp[0] + tmp[2] * h, y = tmp[1] + tmp[3] * h; if (q) g.lineTo(x, y); else g.moveTo(x, y); }
          for (let q = 6; q >= 0; q--) { pt(s0 + (s1 - s0) * q / 6, k); g.lineTo(tmp[0], tmp[1]); }
          g.closePath();
          g.fillStyle = p % 2 ? C.violet : '#6548e0'; g.fill();
          g.strokeStyle = C.navy; g.lineWidth = 2; g.stroke();
        }
        // a soft highlight along the back
        g.strokeStyle = 'rgba(244,239,230,0.3)'; g.lineWidth = 2.5; g.beginPath();
        for (let q = 0; q <= 24; q++) { const s = -LB * 0.42 + LB * 0.84 * q / 24; pt(s, k); const h = hAt(s) * 0.72, x = tmp[0] + tmp[2] * h, y = tmp[1] + tmp[3] * h; if (q) g.lineTo(x, y); else g.moveTo(x, y); }
        g.stroke();
        // head and eye
        pt(LB / 2 + 2, k);
        g.fillStyle = '#4b3aa8'; g.beginPath(); g.arc(tmp[0] + tmp[2] * 5, tmp[1] + tmp[3] * 5, 7.5, 0, TAU); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.arc(tmp[0] + tmp[2] * 7 + 2, tmp[1] + tmp[3] * 7, 1.8, 0, TAU); g.fill();
        g.restore();
        hint(g, b.c > 0.9 ? 'drag the ball and throw it' : 'click the bug to curl it up');
      };
    },
  });
})();
