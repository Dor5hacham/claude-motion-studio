/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Chain reactions you trigger: blasts that catch dots, a branching domino run, a tiny Rube Goldberg machine and a mousetrap floor (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  const PAL = [C.coral, C.amber, C.cyan, C.violet, C.green];
  /** Maps a pointer event to stage pixels. */
  const toStage = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  // 1. Chain blast: one click sets off a blast, every dot it touches becomes a blast too.
  EX.add({
    cat: 'play', id: 'chain-blast', title: 'Chain blast', aka: 'chain reaction game, explosion cascade, catch the dots, popping chain, blast radius', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'Colored dots drift and bounce around the stage. A click sets off a blast that grows, holds and fades, and any dot it touches bursts into a new blast of its own, so one click can clear the whole field. Click anywhere to start a chain, and watch the counter to see how far it went.',
    use: 'game feel studies, cause and effect explainers, playful loading screens, viral spread visuals',
    params: [
      { key: 'dots', label: 'Dots', min: 30, max: 300, step: 1, value: 140 },
      { key: 'size', label: 'Blast size', min: 14, max: 70, step: 1, value: 34 },
      { key: 'drift', label: 'Drift speed', min: 0, max: 140, step: 1, value: 45 },
    ],
    prompt: 'A chain reaction toy on a dark background: {dots} small colored dots (coral, amber, cyan, violet, green) drift and bounce at {drift} pixels per second. A click sets off a blast that grows to radius {size} with an ease-out, holds for a moment and shrinks away; every dot it touches becomes a new blast in its own color, so the reaction spreads across the field. Show a live chain counter and the best chain.',
    controls: [{ label: 'New round', group: false, fn: L => L.state && L.state.reset() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const N = 300, MB = 400;
      const x = new Float32Array(N), y = new Float32Array(N), ux = new Float32Array(N), uy = new Float32Array(N), fa = new Float32Array(N);
      const st = new Uint8Array(N), col = new Uint8Array(N);
      const bx = new Float32Array(MB), by = new Float32Array(MB), ba = new Float32Array(MB), bc = new Uint8Array(MB), bon = new Uint8Array(MB);
      const GROW = 0.35, HOLD = 0.9, SHRINK = 0.45, LIFE = GROW + HOLD + SHRINK;
      let rnd = EX.rng(11), chain = 0, best = 0, live = 0, idle = 0, quiet = 0, lastChain = 0, msg = 0, px = -99, py = -99, hover = 0;
      const spawn = i => {
        x[i] = 20 + rnd() * (W - 40); y[i] = 20 + rnd() * (H - 40);
        const a = rnd() * Math.PI * 2, s = 0.5 + rnd() * 0.8; ux[i] = Math.cos(a) * s; uy[i] = Math.sin(a) * s;
        col[i] = (rnd() * PAL.length) | 0; st[i] = 0; fa[i] = 0;
      };
      for (let i = 0; i < N; i++) spawn(i);
      const radius = age => {
        if (age < GROW) return EX.ease.out(age / GROW);
        if (age < GROW + HOLD) return 1;
        return Math.max(0, 1 - EX.ease.inOut((age - GROW - HOLD) / SHRINK));
      };
      const blast = (X, Y, c) => {
        for (let k = 0; k < MB; k++) if (!bon[k]) { bon[k] = 1; bx[k] = X; by[k] = Y; ba[k] = 0; bc[k] = c; live++; return; }
      };
      const fire = (X, Y) => { if (live === 0) chain = 0; blast(X, Y, 4); quiet = 0; };
      L.state = {
        reset() { for (let k = 0; k < MB; k++) bon[k] = 0; live = 0; chain = 0; msg = 0; for (let i = 0; i < N; i++) spawn(i); },
      };
      stage.style.touchAction = 'none';
      stage.addEventListener('pointerdown', e => { const [X, Y] = toStage(stage, e); fire(X, Y); idle = 0; });
      stage.addEventListener('pointermove', e => { [px, py] = toStage(stage, e); hover = 1; idle = 0; });
      stage.addEventListener('pointerleave', () => { hover = 0; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05), n = L.p.dots | 0, R = L.p.size, sp = L.p.drift;
        idle += d;
        // move dots and fade in respawned ones
        for (let i = 0; i < n; i++) {
          if (st[i] !== 0) continue;
          fa[i] = Math.min(1, fa[i] + d * 2);
          x[i] += ux[i] * sp * d; y[i] += uy[i] * sp * d;
          if (x[i] < 6) { x[i] = 6; ux[i] = Math.abs(ux[i]); } else if (x[i] > W - 6) { x[i] = W - 6; ux[i] = -Math.abs(ux[i]); }
          if (y[i] < 6) { y[i] = 6; uy[i] = Math.abs(uy[i]); } else if (y[i] > H - 6) { y[i] = H - 6; uy[i] = -Math.abs(uy[i]); }
        }
        // age blasts and catch dots
        for (let k = 0; k < MB; k++) {
          if (!bon[k]) continue;
          ba[k] += d;
          if (ba[k] >= LIFE) { bon[k] = 0; live--; continue; }
          const r = radius(ba[k]) * R, r2 = (r + 4) * (r + 4);
          for (let i = 0; i < n; i++) {
            if (st[i] !== 0 || fa[i] < 0.6) continue;
            const dx = x[i] - bx[k], dy = y[i] - by[k];
            if (dx * dx + dy * dy < r2) { st[i] = 1; chain++; blast(x[i], y[i], col[i]); }
          }
        }
        if (chain > best) best = chain;
        // round end: report, then respawn the caught dots
        if (live === 0) {
          if (chain > 0) { lastChain = chain; msg = 2.2; chain = 0; }
          quiet += d;
          if (quiet > 1.2) for (let i = 0; i < n; i++) if (st[i] === 1) spawn(i);
          // demo mode: fire by itself when nobody plays
          if (idle > 3 && quiet > 2.2) {
            let i = (rnd() * n) | 0; for (let k = 0; k < n && st[i] !== 0; k++) i = (i + 1) % n;
            fire(x[i] + 12, y[i] - 8); idle = 1.5;
          }
        }
        msg = Math.max(0, msg - d);

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        for (let k = 0; k < MB; k++) {
          if (!bon[k]) continue;
          const r = radius(ba[k]) * R; if (r < 0.5) continue;
          const c = PAL[bc[k]];
          g.globalAlpha = 0.22; g.fillStyle = c; g.beginPath(); g.arc(bx[k], by[k], r, 0, 7); g.fill();
          g.globalAlpha = 0.9; g.strokeStyle = c; g.lineWidth = 2; g.stroke();
        }
        g.globalAlpha = 1;
        for (let i = 0; i < n; i++) {
          if (st[i] !== 0) continue;
          g.globalAlpha = fa[i]; g.fillStyle = PAL[col[i]];
          g.beginPath(); g.arc(x[i], y[i], 4, 0, 7); g.fill();
        }
        g.globalAlpha = 1;
        if (hover && live === 0) { g.strokeStyle = 'rgba(244,239,230,0.35)'; g.setLineDash([4, 5]); g.lineWidth = 1.5; g.beginPath(); g.arc(px, py, R, 0, 7); g.stroke(); g.setLineDash([]); }
        g.font = '600 18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top';
        g.fillStyle = C.cream; g.fillText('chain ' + (live ? chain : 0), 16, 14);
        g.font = '13px system-ui, sans-serif'; g.globalAlpha = 0.6; g.fillText('best ' + best, 16, 38);
        if (msg > 0) {
          g.globalAlpha = Math.min(1, msg * 2); g.font = '600 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillStyle = C.amber; g.fillText('caught ' + lastChain + ' of ' + n, W / 2, H / 2);
        }
        g.globalAlpha = 0.45; g.fillStyle = C.cream; g.font = '15px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'bottom';
        g.fillText('click to set off a blast', W - 14, H - 12);
        g.globalAlpha = 1;
      };
    },
  });

  // 2. Branching domino run seen from above: swipe through it and waves race both ways down every fork.
  EX.add({
    cat: 'play', id: 'chain-domino-tree', title: 'Branching domino run', aka: 'domino tree, top-down dominoes, toppling wave, fork race, chain reaction map', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'Hundreds of dominoes stand on a winding run that forks again and again, seen from straight above. A falling domino lengthens as it tips, and once it leans far enough it pushes the next one, so the wave splits at every fork and races down each branch. Click a domino to send waves both ways, or swipe across the run to knock dominoes over in the swipe direction.',
    use: 'cause and effect explainers, spreading processes, network and contagion visuals, satisfying loops',
    params: [
      { key: 'speed', label: 'Topple speed', min: 0.3, max: 3, step: 0.05, value: 1.2 },
      { key: 'branch', label: 'Branching', min: 0, max: 10, step: 0.5, value: 5, unit: ' %' },
      { key: 'gap', label: 'Domino gap', min: 7, max: 14, step: 0.5, value: 9, unit: ' px' },
    ],
    prompt: 'A top-down view of a branching domino run on a dark background: a winding line of thin dominoes {gap} apart that forks with a {branch} chance per domino, colored in bands of coral, amber, cyan, violet and green. A tipped domino grows longer as it falls toward the next and pushes it, so the toppling wave runs at speed {speed} and splits at every fork. Click a domino to send waves both ways, swipe to knock dominoes over, and the run stands itself back up in a ripple.',
    controls: [{ label: 'Push the first', group: false, fn: L => L.state && L.state.push() }, { label: 'Stand up', group: false, fn: L => L.state && L.state.stand() }, { label: 'New layout', group: false, fn: L => L.state && L.state.layout() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const MAX = 900, TH = 3, HT = 16, WD = 11, TILT = 1.2, HIT = 0.3;
      const x = new Float32Array(MAX), y = new Float32Array(MAX), a = new Float32Array(MAX), f = new Float32Array(MAX), v = new Float32Array(MAX), del = new Float32Array(MAX);
      const par = new Int32Array(MAX), dep = new Int32Array(MAX), st = new Uint8Array(MAX), dir = new Int8Array(MAX), sent = new Uint8Array(MAX);
      /** @type {number[][]} */
      let kids = [];
      let n = 0, seed = 5, key = '', idle = 0, quiet = 0, down = false, lx = 0, ly = 0, fallen = 0;
      const build = () => {
        const rnd = EX.rng(seed), s = L.p.gap, bp = L.p.branch / 100;
        n = 0; kids = [];
        const add = (X, Y, A, p) => { x[n] = X; y[n] = Y; a[n] = A; par[n] = p; dep[n] = p < 0 ? 0 : dep[p] + 1; f[n] = 0; v[n] = 0; st[n] = 0; dir[n] = 1; sent[n] = 0; kids.push([]); if (p >= 0) kids[p].push(n); return n++; };
        const ok = (X, Y, p) => {
          if (X < 14 || X > W - 14 || Y < 56 || Y > H - 30) return false;
          const skip = [p, p >= 0 ? par[p] : -1, p >= 0 && par[p] >= 0 ? par[par[p]] : -1];
          const lim = s * 0.75 * s * 0.75;
          for (let j = 0; j < n; j++) { if (j === skip[0] || j === skip[1] || j === skip[2]) continue; const dx = x[j] - X, dy = y[j] - Y; if (dx * dx + dy * dy < lim) return false; }
          return true;
        };
        let tips = [{ i: add(30, 200, 0, -1), turn: 0 }];
        while (tips.length && n < MAX - 2) {
          const next = [];
          for (const tp of tips) {
            const i = tp.i;
            let A = a[i] + tp.turn;
            tp.turn = Math.max(-0.06, Math.min(0.06, tp.turn * 0.96 + (rnd() - 0.5) * 0.03));
            // steer away from the walls
            const cx = W / 2 - x[i], cy = (H + 26) / 2 - y[i];
            if (x[i] < 70 || x[i] > W - 70 || y[i] < 96 || y[i] > H - 70) { const want = Math.atan2(cy, cx); let da = want - A; da = Math.atan2(Math.sin(da), Math.cos(da)); A += Math.sign(da) * 0.12; }
            const split = rnd() < bp && n < MAX - 40;
            const A1 = split ? A - 0.42 : A;
            const X = x[i] + Math.cos(A1) * s, Y = y[i] + Math.sin(A1) * s;
            if (ok(X, Y, i)) next.push({ i: add(X, Y, A1, i), turn: tp.turn });
            if (split) { const A2 = A + 0.5, X2 = x[i] + Math.cos(A2) * s, Y2 = y[i] + Math.sin(A2) * s; if (ok(X2, Y2, i)) next.push({ i: add(X2, Y2, A2, i), turn: -tp.turn }); }
          }
          tips = next;
        }
        idle = 1; quiet = 0;
      };
      const tip = (i, d0) => { if (st[i] !== 0) return; st[i] = 1; dir[i] = d0; v[i] = 0.6; sent[i] = 0; };
      const stand = () => { for (let i = 0; i < n; i++) if (st[i] !== 0) { st[i] = 3; del[i] = dep[i] * 0.004; } quiet = 0; };
      L.state = {
        push() { if (st[0] === 0) tip(0, 1); else { stand(); idle = 1.6; } },
        stand,
        layout() { seed++; key = ''; },
      };
      const nearest = (X, Y, lim) => { let b = -1, bd = lim * lim; for (let i = 0; i < n; i++) { const dx = x[i] - X, dy = y[i] - Y, dd = dx * dx + dy * dy; if (dd < bd && st[i] === 0) { bd = dd; b = i; } } return b; };
      stage.style.touchAction = 'none';
      stage.addEventListener('pointerdown', e => {
        const [X, Y] = toStage(stage, e); down = true; lx = X; ly = Y; idle = 0;
        try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
        const i = nearest(X, Y, 26);
        if (i >= 0) { tip(i, 1); if (par[i] >= 0) tip(par[i], -1); }
      });
      stage.addEventListener('pointermove', e => {
        idle = 0; if (!down) return;
        const [X, Y] = toStage(stage, e), mx = X - lx, my = Y - ly, ml = Math.hypot(mx, my);
        if (ml < 2) return;
        // tip every standing domino near the swipe segment, in the swipe direction
        for (let i = 0; i < n; i++) {
          if (st[i] !== 0) continue;
          const tt = Math.max(0, Math.min(1, ((x[i] - lx) * mx + (y[i] - ly) * my) / (ml * ml))), dx = x[i] - lx - mx * tt, dy = y[i] - ly - my * tt;
          if (dx * dx + dy * dy < 100) tip(i, mx * Math.cos(a[i]) + my * Math.sin(a[i]) >= 0 ? 1 : -1);
        }
        lx = X; ly = Y;
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05), sp = L.p.speed;
        const k = L.p.gap + '|' + L.p.branch + '|' + seed;
        if (k !== key) { key = k; build(); }
        idle += d;
        let falling = 0; fallen = 0;
        for (let i = 0; i < n; i++) {
          const s0 = st[i];
          if (s0 === 1) {
            falling++;
            v[i] += d * 9 * sp * (0.3 + f[i]);
            f[i] = Math.min(1, f[i] + v[i] * d * sp);
            if (f[i] >= 1) st[i] = 2;
            if (!sent[i] && f[i] > HIT) {
              sent[i] = 1;
              if (dir[i] > 0) { const kk = kids[i]; for (let j = 0; j < kk.length; j++) tip(kk[j], 1); } else if (par[i] >= 0) tip(par[i], -1);
            }
          } else if (s0 === 3) {
            if (del[i] > 0) del[i] -= d; else { f[i] -= d * 3.5; if (f[i] <= 0) { f[i] = 0; st[i] = 0; } }
          }
          if (st[i] === 2 || st[i] === 1) fallen++;
        }
        if (falling === 0 && fallen > 0) { quiet += d; if (quiet > 1.8) stand(); } else quiet = 0;
        if (falling === 0 && fallen === 0 && idle > 2.5 && st[0] === 0) { let busy = false; for (let i = 0; i < n; i++) if (st[i] === 3) { busy = true; break; } if (!busy) tip(0, 1); }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.lineWidth = 1;
        for (let i = 0; i < n; i++) {
          const th = f[i] * TILT, sn = Math.sin(th), cs = Math.cos(th), A = a[i];
          const ux = Math.cos(A) * dir[i], uy = Math.sin(A) * dir[i], nx = -Math.sin(A) * WD / 2, ny = Math.cos(A) * WD / 2;
          const bx = x[i] - ux * TH / 2, by = y[i] - uy * TH / 2, len = TH * cs + HT * sn, ex = bx + ux * len, ey = by + uy * len;
          const c = PAL[((dep[i] / 22) | 0) % PAL.length];
          g.globalAlpha = 0.35 + 0.65 * (sn / Math.sin(TILT));
          g.fillStyle = c;
          g.beginPath(); g.moveTo(bx + nx, by + ny); g.lineTo(ex + nx, ey + ny); g.lineTo(ex - nx, ey - ny); g.lineTo(bx - nx, by - ny); g.closePath(); g.fill(); if (f[i] > 0.2) { g.strokeStyle = C.bg; g.stroke(); }
          // the top edge, bright while standing
          g.globalAlpha = 0.9 - 0.5 * f[i]; g.strokeStyle = C.cream;
          g.beginPath(); g.moveTo(ex + nx, ey + ny); g.lineTo(ex - nx, ey - ny); g.stroke();
        }
        g.globalAlpha = 1;
        g.font = '600 18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = C.cream;
        g.fillText('down ' + fallen + ' of ' + n, 16, 14);
        g.globalAlpha = 0.45; g.font = '15px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'bottom';
        g.fillText('click a domino or swipe across the run', W - 14, H - 8);
        g.globalAlpha = 1;
      };
    },
  });

  // 3. A tiny Rube Goldberg machine: ramp, lever, flying ball, bell, and it resets itself.
  EX.add({
    cat: 'play', id: 'chain-goldberg', title: 'Tiny Rube Goldberg machine', aka: 'contraption, chain of events, catapult lever, ball and bell, cause and effect machine', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'A coral ball rolls down a ramp and drops onto a lever, the lever flicks a cyan ball into the air, and the cyan ball rings the bell before the machine resets and runs again. The balls are simple circles that collide with line segments under gravity, and the lever fires when something lands hard on its left end. Drag and throw any ball, or click empty space to drop a new ball onto the machine; turn the lever power down and the cyan ball falls short of the bell.',
    use: 'cause and effect explainers, onboarding sequences, playful process diagrams, chain of events storytelling',
    params: [
      { key: 'grav', label: 'Gravity', min: 0.4, max: 2, step: 0.05, value: 1, unit: ' g' },
      { key: 'power', label: 'Lever power', min: 60, max: 140, step: 1, value: 100, unit: ' %' },
      { key: 'bounce', label: 'Bounce', min: 0, max: 0.85, step: 0.05, value: 0.35 },
    ],
    prompt: 'A tiny Rube Goldberg machine drawn as clean line art on a dark background: a coral ball rolls down a ramp, drops onto a seesaw lever, and the lever flicks a cyan ball out of its cup into a swinging brass bell that rings with expanding arcs, then everything resets and runs again. Simple 2D ball physics against line segments with gravity {grav}, lever power {power} and bounce {bounce}; the viewer can drag and throw any ball or drop new ones.',
    controls: [{ label: 'Run again', group: false, fn: L => L.state && L.state.reset() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const R = 10, PX = 400, PY = 250, HALF = 90, BELLX = 560, BELLY = 74, BR = 20, MAXB = 9;
      const ramp = [16, 46, 200, 110];
      const segs = [ramp, [16, 20, 16, 46], [0, 346, W, 346], [0, 0, 0, H], [W, 0, W, H]];
      const balls = [];
      let phi = 0.25, om = 0, target = 0.25, loaded = true, run = 0, rang = -1, rings = 0, swing = 0, swv = 0, grab = null, gx = 0, gy = 0, gvx = 0, gvy = 0;
      const waves = [];
      const lever = () => { const ux = Math.cos(phi), uy = Math.sin(phi); return [PX - ux * HALF, PY - uy * HALF, PX + ux * HALF, PY + uy * HALF]; };
      const cupPos = () => { const s = lever(), ux = Math.cos(phi), uy = Math.sin(phi); return [s[2] - ux * 10 + uy * (R + 3), s[3] - uy * 10 - ux * (R + 3)]; };
      const A = { x: 0, y: 0, vx: 0, vy: 0, c: C.coral }, B = { x: 0, y: 0, vx: 0, vy: 0, c: C.cyan };
      const reset = () => {
        balls.length = 0; balls.push(A, B);
        A.x = 30; A.y = 40; A.vx = 0; A.vy = 0; B.vx = 0; B.vy = 0;
        loaded = true; target = 0.25; run = 0; rang = -1; grab = null;
        [B.x, B.y] = cupPos();
      };
      reset();
      L.state = { reset };
      const fire = () => {
        loaded = false; target = -0.32; om = -9;
        // aim the flick so that at 100 % power the ball flies into the bell
        const G = 600 * L.p.grav, T = 0.62 / Math.sqrt(L.p.grav), k = L.p.power / 100;
        B.vx = (BELLX - 6 - B.x) / T * k; B.vy = ((BELLY + 8 - B.y) / T - 0.5 * G * T) * k;
      };
      /** Pushes ball b out of segment s; returns the normal speed of the hit (0 if no contact). */
      const hitSeg = (b, s, e) => {
        const dx = s[2] - s[0], dy = s[3] - s[1], l2 = dx * dx + dy * dy;
        const tt = Math.max(0, Math.min(1, ((b.x - s[0]) * dx + (b.y - s[1]) * dy) / l2));
        const qx = s[0] + dx * tt, qy = s[1] + dy * tt; let nx = b.x - qx, ny = b.y - qy; const dd = Math.hypot(nx, ny);
        if (dd >= R || dd < 1e-6) return 0;
        nx /= dd; ny /= dd; b.x += nx * (R - dd); b.y += ny * (R - dd);
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; return -vn; }
        return 0;
      };
      stage.style.touchAction = 'none';
      stage.addEventListener('pointerdown', e => {
        const [X, Y] = toStage(stage, e);
        try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
        let best = null, bd = 28 * 28;
        for (const b of balls) { const dd = (b.x - X) ** 2 + (b.y - Y) ** 2; if (dd < bd) { bd = dd; best = b; } }
        if (best) { grab = best; if (best === B) loaded = false; gx = X; gy = Y; gvx = 0; gvy = 0; return; }
        if (balls.length >= MAXB) balls.splice(2, 1);
        balls.push({ x: X, y: Y, vx: 0, vy: 0, c: balls.length % 2 ? C.violet : C.green });
      });
      stage.addEventListener('pointermove', e => { if (!grab) return; const [X, Y] = toStage(stage, e); gvx = gvx * 0.5 + (X - gx) * 30; gvy = gvy * 0.5 + (Y - gy) * 30; gx = X; gy = Y; });
      const up = () => { if (grab) { grab.vx = gvx; grab.vy = gvy; grab = null; } };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05), G = 600 * L.p.grav, e = L.p.bounce, SUB = 5, h = d / SUB;
        if (!grab) run += d;
        if ((rang >= 0 && run - rang > 2.6) || run > 14) reset();
        for (let s = 0; s < SUB; s++) {
          // lever: a damped spring toward its target angle
          om += (-(phi - target) * 160 - om * 9) * h; phi += om * h;
          const lv = lever();
          if (loaded) [B.x, B.y] = cupPos();
          for (const b of balls) {
            if (b === grab) { b.x = gx; b.y = gy; b.vx = 0; b.vy = 0; continue; }
            if (b === B && loaded) continue;
            b.vy += G * h; b.x += b.vx * h; b.y += b.vy * h;
            for (const sg of segs) hitSeg(b, sg, e);
            const hit = hitSeg(b, lv, e);
            if (hit > 90 * Math.sqrt(L.p.grav) && loaded && b.x < PX - 10) fire();
            // the bell is a round obstacle that rings when struck
            const bx = b.x - BELLX, by = b.y - BELLY, bd = Math.hypot(bx, by);
            if (bd < R + BR && bd > 1e-6) {
              const nx = bx / bd, ny = by / bd, vn = b.vx * nx + b.vy * ny;
              b.x = BELLX + nx * (R + BR); b.y = BELLY + ny * (R + BR);
              if (vn < 0) {
                b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny;
                if (-vn > 60) { swv += Math.sign(-nx || 1) * Math.min(6, -vn / 80); waves.push(0); if (rang < 0) { rang = run; rings++; } }
              }
            }
          }
          // ball against ball, equal masses
          for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
            const p = balls[i], q = balls[j];
            if ((p === B || q === B) && loaded) continue;
            const dx = q.x - p.x, dy = q.y - p.y, dd = Math.hypot(dx, dy);
            if (dd >= 2 * R || dd < 1e-6) continue;
            const nx = dx / dd, ny = dy / dd, o = (2 * R - dd) / 2;
            p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o;
            const rv = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
            if (rv < 0) { const j2 = -(1 + e) * rv / 2; p.vx -= j2 * nx; p.vy -= j2 * ny; q.vx += j2 * nx; q.vy += j2 * ny; }
          }
        }
        swv += (-swing * 40 - swv * 2.2) * d; swing += swv * d;
        for (let i = waves.length - 1; i >= 0; i--) { waves[i] += d; if (waves[i] > 1.4) waves.splice(i, 1); }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.lineCap = 'round';
        // ramp, floor and supports
        g.strokeStyle = C.cream; g.lineWidth = 4;
        g.beginPath(); g.moveTo(16, 20); g.lineTo(16, 46); g.lineTo(200, 110); g.stroke();
        g.lineWidth = 2; g.globalAlpha = 0.4;
        g.beginPath(); g.moveTo(40, 54); g.lineTo(40, 346); g.moveTo(180, 103); g.lineTo(180, 346); g.moveTo(0, 347); g.lineTo(W, 347); g.stroke();
        g.globalAlpha = 1;
        // lever
        const lv = lever();
        g.fillStyle = C.navy; g.strokeStyle = C.cyan; g.lineWidth = 2;
        g.beginPath(); g.moveTo(PX, PY); g.lineTo(PX - 22, 346); g.lineTo(PX + 22, 346); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = C.amber; g.lineWidth = 6; g.beginPath(); g.moveTo(lv[0], lv[1]); g.lineTo(lv[2], lv[3]); g.stroke();
        const ux = Math.cos(phi), uy = Math.sin(phi);
        g.lineWidth = 3; g.beginPath(); g.moveTo(lv[2], lv[3]); g.lineTo(lv[2] + uy * 16, lv[3] - ux * 16); g.moveTo(lv[2] - ux * 22, lv[3] - uy * 22); g.lineTo(lv[2] - ux * 22 + uy * 9, lv[3] - uy * 22 - ux * 9); g.stroke();
        g.fillStyle = C.cream; g.beginPath(); g.arc(PX, PY, 4, 0, 7); g.fill();
        // bell on its bracket
        g.strokeStyle = C.cream; g.lineWidth = 3; g.beginPath(); g.moveTo(BELLX + 60, 16); g.lineTo(BELLX, 16); g.lineTo(BELLX, 40); g.stroke();
        g.save(); g.translate(BELLX, 40); g.rotate(swing * 0.25);
        g.fillStyle = C.amber; g.beginPath(); g.moveTo(-6, 4); g.quadraticCurveTo(-16, 6, -17, 34); g.lineTo(-24, 52); g.lineTo(24, 52); g.lineTo(17, 34); g.quadraticCurveTo(16, 6, 6, 4); g.closePath(); g.fill();
        g.fillStyle = C.coral; g.beginPath(); g.arc(Math.sin(swing) * 6, 56, 5, 0, 7); g.fill();
        g.restore();
        for (const w of waves) {
          g.globalAlpha = Math.max(0, 1 - w / 1.4) * 0.8; g.strokeStyle = C.amber; g.lineWidth = 2;
          for (let k = 0; k < 2; k++) { g.beginPath(); g.arc(BELLX, BELLY, 34 + w * 120 + k * 16, k ? -0.6 : Math.PI - 0.6, k ? 0.6 : Math.PI + 0.6); g.stroke(); }
        }
        g.globalAlpha = 1;
        // balls
        for (const b of balls) {
          g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, R, 0, 7); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(b.x - 3, b.y - 3, 3, 0, 7); g.fill();
        }
        g.font = '600 18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = C.cream;
        g.fillText('rings ' + rings, 240, 14);
        g.globalAlpha = 0.45; g.font = '15px system-ui, sans-serif';
        g.fillText('drag a ball, or click to drop one', 240, 40);
        g.globalAlpha = 1;
      };
    },
  });

  // 4. A floor of armed mousetraps, each loaded with balls: one dropped ball sets the whole room off.
  EX.add({
    cat: 'play', id: 'chain-mousetraps', title: 'Mousetrap chain reaction', aka: 'mousetrap fission demo, ping pong balls on traps, runaway reaction, critical mass, popping floor', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'A floor of armed mousetraps, each one loaded with balls, seen at a slant so every ball casts a shadow. A ball that lands on an armed trap snaps it and throws that trap\'s balls in random directions, so one dropped ball can set off the whole room. Click anywhere on the floor to drop a ball onto the nearest trap, and change the balls per trap to see the reaction fizzle out or run away.',
    use: 'chain reaction and critical mass explainers, viral growth visuals, satisfying loops, physics teaching',
    params: [
      { key: 'rows', label: 'Rows of traps', min: 3, max: 8, step: 1, value: 6 },
      { key: 'balls', label: 'Balls per trap', min: 1, max: 4, step: 1, value: 3 },
      { key: 'power', label: 'Snap power', min: 0.4, max: 1.6, step: 0.05, value: 1 },
    ],
    prompt: 'A floor of armed mousetraps in {rows} rows on a dark background, seen at a slant, each trap loaded with {balls} small cream balls. One ball dropped from above lands on a trap, the bar snaps over with a flash and throws its balls in random directions at power {power}; every ball that lands on an armed trap snaps it too, so the reaction spreads across the floor. Balls cast soft shadows, bounce and settle, then the traps rearm in a ripple and the next ball drops.',
    controls: [{ label: 'Drop a ball', group: false, fn: L => L.state && L.state.drop() }, { label: 'Rearm', group: false, fn: L => L.state && L.state.rearm() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const MAXB = 700, X0 = 44, X1 = 596, Y0 = 92, Y1 = 330, GR = 900;
      const bx = new Float32Array(MAXB), by = new Float32Array(MAXB), bz = new Float32Array(MAXB), vx = new Float32Array(MAXB), vy = new Float32Array(MAXB), vz = new Float32Array(MAXB), rest = new Float32Array(MAXB);
      const on = new Uint8Array(MAXB);
      const MT = 8 * 18;
      const tx = new Float32Array(MT), ty = new Float32Array(MT), snap = new Float32Array(MT), wait = new Float32Array(MT);
      const armed = new Uint8Array(MT);
      let rows = 0, cols = 0, nt = 0, dx = 0, dy = 0, rnd = EX.rng(3), idle = 0, quiet = 0, air = 0, sprung = 0;
      const build = () => {
        rows = L.p.rows | 0; cols = Math.round(rows * 2.25); nt = rows * cols;
        dx = (X1 - X0) / (cols - 1); dy = (Y1 - Y0) / (rows - 1);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c; tx[i] = X0 + c * dx; ty[i] = Y0 + r * dy; armed[i] = 1; snap[i] = 0; wait[i] = 0; }
        for (let k = 0; k < MAXB; k++) on[k] = 0;
        idle = 1.5;
      };
      const ball = (X, Y, Z, VX, VY, VZ) => {
        for (let k = 0; k < MAXB; k++) if (!on[k]) { on[k] = 1; bx[k] = X; by[k] = Y; bz[k] = Z; vx[k] = VX; vy[k] = VY; vz[k] = VZ; rest[k] = 0; return; }
      };
      const drop = (X, Y) => { ball(X, Y, 150, 0, 0, -40); idle = 0; quiet = 0; };
      const rearm = () => { const cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2; for (let i = 0; i < nt; i++) if (!armed[i]) wait[i] = 0.05 + Math.hypot(tx[i] - cx, ty[i] - cy) * 0.0022; };
      L.state = {
        drop() { const i = (rnd() * nt) | 0; drop(tx[i], ty[i]); },
        rearm,
      };
      stage.style.touchAction = 'none';
      stage.addEventListener('pointerdown', e => {
        // aim the ball at the trap nearest the click, so every click lands on one
        const [X, Y] = toStage(stage, e); if (!nt) return;
        const c = Math.max(0, Math.min(cols - 1, Math.round((X - X0) / dx))), r = Math.max(0, Math.min(rows - 1, Math.round((Y - Y0) / dy))), i = r * cols + c;
        drop(tx[i] + (rnd() - 0.5) * 8, ty[i] + (rnd() - 0.5) * 6);
      });
      stage.addEventListener('pointermove', () => { idle = 0; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05), pw = L.p.power, nb = L.p.balls | 0;
        if ((L.p.rows | 0) !== rows) build();
        idle += d;
        air = 0;
        for (let k = 0; k < MAXB; k++) {
          if (!on[k]) continue;
          if (rest[k] > 0) { rest[k] += d; vx[k] *= 1 - Math.min(1, d * 4); vy[k] *= 1 - Math.min(1, d * 4); bx[k] += vx[k] * d; by[k] += vy[k] * d; if (rest[k] > 1.6) on[k] = 0; continue; }
          air++;
          vz[k] -= GR * d; bx[k] += vx[k] * d; by[k] += vy[k] * d; bz[k] += vz[k] * d;
          if (bx[k] < 16) { bx[k] = 16; vx[k] = Math.abs(vx[k]) * 0.7; } else if (bx[k] > W - 16) { bx[k] = W - 16; vx[k] = -Math.abs(vx[k]) * 0.7; }
          if (by[k] < 64) { by[k] = 64; vy[k] = Math.abs(vy[k]) * 0.7; } else if (by[k] > H - 12) { by[k] = H - 12; vy[k] = -Math.abs(vy[k]) * 0.7; }
          if (bz[k] <= 0 && vz[k] < 0) {
            bz[k] = 0;
            const c = Math.round((bx[k] - X0) / dx), r = Math.round((by[k] - Y0) / dy);
            if (c >= 0 && c < cols && r >= 0 && r < rows) {
              const i = r * cols + c;
              if (armed[i] && Math.abs(bx[k] - tx[i]) < 17 && Math.abs(by[k] - ty[i]) < 13) {
                armed[i] = 0; snap[i] = 1; wait[i] = 0;
                for (let m = 0; m < nb; m++) { const a = rnd() * Math.PI * 2, s = (50 + rnd() * 130) * pw * dx / 42; ball(tx[i], ty[i], 4, Math.cos(a) * s, Math.sin(a) * s * 0.8, (300 + rnd() * 160) * Math.sqrt(pw)); }
              }
            }
            vz[k] = -vz[k] * 0.42; vx[k] *= 0.7; vy[k] *= 0.7;
            if (vz[k] < 70) { vz[k] = 0; rest[k] = 0.001; }
          }
        }
        sprung = 0;
        for (let i = 0; i < nt; i++) {
          snap[i] = Math.max(0, snap[i] - d * 2.5);
          if (!armed[i]) { sprung++; if (wait[i] > 0) { wait[i] -= d; if (wait[i] <= 0) { armed[i] = 1; wait[i] = 0; } } }
        }
        if (air === 0 && sprung > 0) { quiet += d; if (quiet > 1.4) { rearm(); quiet = -3; } } else if (air > 0) quiet = 0;
        if (air === 0 && sprung === 0 && idle > 2.2) L.state.drop();

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.globalAlpha = 0.5; g.fillRect(10, 60, W - 20, H - 66); g.globalAlpha = 1;
        // traps: a wooden base and a spring bar that flips over when the trap snaps
        g.lineCap = 'round';
        for (let i = 0; i < nt; i++) {
          const X = tx[i], Y = ty[i];
          g.globalAlpha = armed[i] ? 0.4 : 0.14; g.fillStyle = C.amber; g.fillRect(X - 15, Y - 9, 30, 18); g.globalAlpha = 1;
          if (snap[i] > 0) { g.globalAlpha = snap[i]; g.fillStyle = C.amber; g.beginPath(); g.arc(X, Y, 10 + (1 - snap[i]) * 18, 0, 7); g.fill(); g.globalAlpha = 1; }
          g.strokeStyle = armed[i] ? C.cream : C.coral; g.lineWidth = 2;
          const bxo = armed[i] ? -12 : 12, lift = armed[i] ? 0 : -6 * snap[i];
          g.beginPath(); g.moveTo(X + bxo, Y - 6 + lift); g.lineTo(X + bxo, Y + 6 + lift); g.stroke();
          if (armed[i]) { g.fillStyle = C.cream; for (let m = 0; m < nb; m++) { g.beginPath(); g.arc(X - 3 + m * 5, Y - 2, 2.6, 0, 7); g.fill(); } }
        }
        // shadows, then balls in the air
        g.fillStyle = 'rgba(0,0,0,0.45)';
        for (let k = 0; k < MAXB; k++) { if (!on[k] || bz[k] < 1) continue; const s = Math.max(1.2, 4 - bz[k] * 0.012); g.beginPath(); g.ellipse(bx[k], by[k] + 2, s * 1.4, s * 0.7, 0, 0, 7); g.fill(); }
        for (let k = 0; k < MAXB; k++) {
          if (!on[k]) continue;
          g.globalAlpha = rest[k] > 0 ? Math.max(0, 1 - rest[k] / 1.6) : 1;
          g.fillStyle = rest[k] > 0 ? C.cyan : C.cream; g.beginPath(); g.arc(bx[k], by[k] - bz[k], 3.8 + bz[k] * 0.012, 0, 7); g.fill();
        }
        g.globalAlpha = 1;
        g.font = '600 18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = C.cream;
        g.fillText('snapped ' + sprung + ' of ' + nt, 16, 16);
        g.globalAlpha = 0.6; g.font = '15px system-ui, sans-serif'; g.fillText('in the air ' + air, 210, 18);
        g.globalAlpha = 0.45; g.textAlign = 'right'; g.fillText('click the floor to drop a ball', W - 14, 18);
        g.globalAlpha = 1;
      };
    },
  });
})();
