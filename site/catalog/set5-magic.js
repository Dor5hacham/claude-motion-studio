/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground magic toys: runes you draw that are recognized and cast a matching particle spell, a wand that leaves a sparkle trail and bursts on click, and a summoning circle that draws itself (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  const COLS = [C.cream, C.coral, C.amber, C.cyan, C.violet, C.green];
  /** A fixed-size particle pool with swap removal, so no frame allocates. */
  const pool = max => {
    const p = {
      max, n: 0,
      x: new Float32Array(max), y: new Float32Array(max), vx: new Float32Array(max), vy: new Float32Array(max),
      life: new Float32Array(max), span: new Float32Array(max), size: new Float32Array(max), col: new Uint8Array(max), kind: new Uint8Array(max),
      add(x, y, vx, vy, span, size, col, kind) {
        if (p.n >= max) return;
        const i = p.n++;
        p.x[i] = x; p.y[i] = y; p.vx[i] = vx; p.vy[i] = vy; p.life[i] = span; p.span[i] = span; p.size[i] = size; p.col[i] = col; p.kind[i] = kind;
      },
      kill(i) {
        const j = --p.n;
        p.x[i] = p.x[j]; p.y[i] = p.y[j]; p.vx[i] = p.vx[j]; p.vy[i] = p.vy[j]; p.life[i] = p.life[j]; p.span[i] = p.span[j]; p.size[i] = p.size[j]; p.col[i] = p.col[j]; p.kind[i] = p.kind[j];
      },
    };
    return p;
  };

  EX.add({
    cat: 'play', id: 'w4magic-rune-caster', title: 'Rune caster', aka: 'gesture spell casting, draw a rune, stroke recognizer, magic glyph gestures, shape recognition toy', tool: 'Canvas 2D + stroke recognition', runs: 'CPU',
    notice: 'A glowing stroke is drawn, then it turns into a spell: a circle becomes a spinning ward, a straight line becomes a fire bolt and a zigzag becomes lightning. The stroke is classified from three numbers: its length, the gap between its two ends and the size of its box. Draw a circle, a line or a zigzag with the pointer to cast your own.',
    use: 'gesture input demos, game spell systems, playful onboarding',
    params: [
      { key: 'power', label: 'Spell power', min: 0.3, max: 2.5, step: 0.1, value: 1 },
      { key: 'life', label: 'Spell life', min: 0.4, max: 3, step: 0.1, value: 1.4 },
      { key: 'glow', label: 'Streak length', min: 0, max: 0.9, step: 0.05, value: 0.7 },
    ],
    prompt: 'A hand-drawn glowing rune on a near-black background turns into a particle spell: a circle becomes a spinning cyan ward, a straight line becomes a coral and amber fire bolt, a zigzag becomes violet lightning with falling sparks. Spell power {power}, spell life {life}, streak length {glow}. Additive glowing particles, flat vector style.',
    controls: [{ label: 'Cast a random rune', fn: L => { if (L.auto) L.auto(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const P = pool(2600), rnd = EX.rng(11);
      const NAMES = ['circle: spinning ward', 'line: fire bolt', 'zigzag: lightning', 'tap: a puff of dust'];
      /** @type {number[][]} */
      let pts = [];
      /** @type {number[][] | null} */
      let ghost = null;
      /** @type {{ s: number[][], t: number }[]} */
      const bolts = [];
      /** @type {{ x: number, y: number, r: number, t: number }[]} */
      const rings = [];
      let down = false, time = 0, idle = 1, label = -1, labelT = -9, ghostK = 0, next = 0;
      const classify = s => {
        let len = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (let i = 0; i < s.length; i++) {
          if (i) len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
          x0 = Math.min(x0, s[i][0]); x1 = Math.max(x1, s[i][0]); y0 = Math.min(y0, s[i][1]); y1 = Math.max(y1, s[i][1]);
        }
        const a = s[0], b = s[s.length - 1], gap = Math.hypot(b[0] - a[0], b[1] - a[1]), diag = Math.hypot(x1 - x0, y1 - y0);
        if (len < 24) return 3;
        if (gap > len * 0.86) return 1;
        if (gap < diag * 0.4 && len > diag * 1.7) return 0;
        return 2;
      };
      const cast = s => {
        if (!s.length) return;
        const kind = classify(s), pw = L.p.power, life = L.p.life;
        label = kind; labelT = time;
        let cx = 0, cy = 0;
        for (const q of s) { cx += q[0]; cy += q[1]; }
        cx /= s.length; cy /= s.length;
        if (kind === 0) {
          let r = 0;
          for (const q of s) r += Math.hypot(q[0] - cx, q[1] - cy);
          r /= s.length;
          rings.push({ x: cx, y: cy, r, t: time });
          const n = Math.round(420 * pw);
          for (let i = 0; i < n; i++) {
            const a = rnd() * TAU, rr = r + (rnd() - 0.5) * 8, sp = 70 + rnd() * 110, out = (rnd() - 0.3) * 50;
            P.add(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, -Math.sin(a) * sp + Math.cos(a) * out, Math.cos(a) * sp + Math.sin(a) * out, life * (0.5 + rnd() * 0.7), 1.5 + rnd() * 2.5, rnd() < 0.7 ? 3 : 0, 0);
          }
        } else if (kind === 1) {
          const a = s[0], b = s[s.length - 1], gap = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / gap, uy = (b[1] - a[1]) / gap;
          const n = Math.round(480 * pw);
          for (let i = 0; i < n; i++) {
            const u = rnd(), sp = 180 + rnd() * 520 * (0.4 + u * 0.6), sd = (rnd() - 0.5) * 90;
            P.add(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, ux * sp - uy * sd, uy * sp + ux * sd, life * (0.35 + rnd() * 0.65), 1.5 + rnd() * 3.5, rnd() < 0.55 ? 1 : 2, 1);
          }
        } else if (kind === 2) {
          bolts.push({ s: s.filter((_, i) => i % 3 === 0 || i === s.length - 1), t: time });
          const n = Math.round(420 * pw);
          for (let i = 0; i < n; i++) {
            const q = s[(rnd() * s.length) | 0], a = rnd() * TAU, sp = 40 + rnd() * 260;
            P.add(q[0], q[1], Math.cos(a) * sp, Math.sin(a) * sp - 60, life * (0.3 + rnd() * 0.7), 1.2 + rnd() * 2.6, rnd() < 0.6 ? 4 : 0, 2);
          }
        } else {
          for (let i = 0; i < 40 * pw; i++) { const a = rnd() * TAU, sp = 20 + rnd() * 90; P.add(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, 0.3 + rnd() * 0.5, 1.5 + rnd() * 2, 0, 2); }
        }
      };
      const makeGhost = () => {
        const k = next++ % 3, s = [];
        if (k === 0) {
          const cx = 130 + rnd() * 380, cy = 110 + rnd() * 130, r = 42 + rnd() * 40, a0 = rnd() * TAU;
          for (let i = 0; i <= 44; i++) { const a = a0 + i / 44 * TAU * 1.02; s.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.92]); }
        } else if (k === 1) {
          const x0 = 70 + rnd() * 200, y0 = 70 + rnd() * 220, x1 = x0 + 180 + rnd() * 140, y1 = Math.max(50, Math.min(300, y0 + (rnd() - 0.5) * 240));
          const flip = rnd() < 0.5;
          for (let i = 0; i <= 30; i++) { const u = flip ? 1 - i / 30 : i / 30; s.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]); }
        } else {
          const x0 = 110 + rnd() * 160, y0 = 80 + rnd() * 60, w = 40 + rnd() * 18, h = 110 + rnd() * 70;
          for (let i = 0; i <= 48; i++) { const u = i / 48 * 6, seg = Math.floor(u), f = u - seg; s.push([x0 + u * w, y0 + (seg % 2 ? 1 - f : f) * h]); }
        }
        ghost = s; ghostK = 0;
      };
      L.auto = () => { if (!down) makeGhost(); };
      makeGhost();
      stage.addEventListener('pointerdown', e => {
        const q = at(stage, e);
        down = true; pts = [q]; ghost = null; idle = 0;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        if (!down) return;
        const q = at(stage, e), l = pts[pts.length - 1];
        if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 3 && pts.length < 600) pts.push(q);
      });
      const up = () => { if (!down) return; down = false; cast(pts); pts = []; idle = 0; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const path = (s, n) => { g.beginPath(); for (let i = 0; i < n; i++) { if (i) g.lineTo(s[i][0], s[i][1]); else g.moveTo(s[i][0], s[i][1]); } };
      const glowStroke = (s, n, col) => {
        if (n < 2) return;
        g.lineCap = 'round'; g.lineJoin = 'round';
        path(s, n); g.strokeStyle = col; g.globalAlpha = 0.25; g.lineWidth = 12; g.stroke();
        g.globalAlpha = 1; g.strokeStyle = C.cream; g.lineWidth = 3; g.stroke();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if (!down && !ghost) { idle += d; if (idle > 0.45) makeGhost(); }
        if (ghost) {
          ghostK += d * ghost.length / 0.75;
          if (ghostK >= ghost.length) { cast(ghost); ghost = null; idle = 0; }
        }
        for (let i = P.n - 1; i >= 0; i--) {
          P.life[i] -= d;
          if (P.life[i] <= 0 || P.x[i] < -30 || P.x[i] > W + 30 || P.y[i] > H + 30 || P.y[i] < -60) { P.kill(i); continue; }
          const k = P.kind[i];
          if (k === 0) {
            const c = Math.cos(2.4 * d), s = Math.sin(2.4 * d), vx = P.vx[i] * c - P.vy[i] * s;
            P.vy[i] = P.vx[i] * s + P.vy[i] * c; P.vx[i] = vx;
          } else if (k === 1) {
            const f = Math.exp(-1.6 * d); P.vx[i] *= f; P.vy[i] = P.vy[i] * f - 70 * d;
          } else {
            const f = Math.exp(-2.2 * d); P.vx[i] *= f; P.vy[i] = P.vy[i] * f + 330 * d;
          }
          P.x[i] += P.vx[i] * d; P.y[i] += P.vy[i] * d;
        }
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1; g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = 'lighter';
        for (let i = rings.length - 1; i >= 0; i--) {
          const q = rings[i], a = (time - q.t) / 0.9;
          if (a >= 1) { rings.splice(i, 1); continue; }
          g.strokeStyle = C.cyan; g.globalAlpha = (1 - a) * 0.8; g.lineWidth = 2 + 6 * (1 - a);
          g.beginPath(); g.arc(q.x, q.y, q.r * (1 + (1 - (1 - a) ** 3) * 0.9), 0, TAU); g.stroke();
          g.globalAlpha = (1 - a) * 0.5; g.lineWidth = 2; g.beginPath();
          for (let j = 0; j < 6; j++) { const an = time * 2 + j * TAU / 6 * 2; const x = q.x + Math.cos(an) * q.r, y = q.y + Math.sin(an) * q.r; if (j) g.lineTo(x, y); else g.moveTo(x, y); }
          g.closePath(); g.stroke();
        }
        for (let i = bolts.length - 1; i >= 0; i--) {
          const q = bolts[i], a = (time - q.t) / 0.45;
          if (a >= 1) { bolts.splice(i, 1); continue; }
          g.lineJoin = 'miter';
          for (let pass = 0; pass < 2; pass++) {
            g.strokeStyle = pass ? C.cream : C.violet; g.globalAlpha = (1 - a) * (pass ? 0.9 : 0.6); g.lineWidth = pass ? 2 : 7;
            g.beginPath();
            for (let j = 0; j < q.s.length; j++) {
              const jx = (rnd() - 0.5) * 16 * (1 - a), jy = (rnd() - 0.5) * 16 * (1 - a);
              if (j) g.lineTo(q.s[j][0] + jx, q.s[j][1] + jy); else g.moveTo(q.s[j][0], q.s[j][1]);
            }
            g.stroke();
          }
        }
        const tail = L.p.glow * 0.09;
        g.lineCap = 'round';
        for (let i = 0; i < P.n; i++) {
          const a = P.life[i] / P.span[i], s = P.size[i] * (0.4 + a * 0.8), col = COLS[P.col[i]];
          g.globalAlpha = Math.min(1, a * 1.6); g.fillStyle = col;
          g.fillRect(P.x[i] - s * 0.5, P.y[i] - s * 0.5, s, s);
          if (tail > 0) {
            g.globalAlpha *= 0.55; g.strokeStyle = col; g.lineWidth = s;
            g.beginPath(); g.moveTo(P.x[i] - P.vx[i] * tail, P.y[i] - P.vy[i] * tail); g.lineTo(P.x[i], P.y[i]); g.stroke();
          }
        }
        g.globalAlpha = 1;
        if (down) glowStroke(pts, pts.length, C.amber);
        if (ghost) {
          const n = Math.min(ghost.length, Math.floor(ghostK) + 1);
          glowStroke(ghost, n, C.violet);
          const q = ghost[n - 1];
          g.fillStyle = C.cream; g.beginPath(); g.arc(q[0], q[1], 5, 0, TAU); g.fill();
        }
        g.globalCompositeOperation = 'source-over';
        const la = Math.max(0, 1 - (time - labelT) / 2.2);
        if (label >= 0 && la > 0) {
          g.globalAlpha = Math.min(1, la * 2); g.fillStyle = [C.cyan, C.amber, C.violet, C.cream][label];
          g.font = '600 19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
          g.fillText(NAMES[label], 14, 25); g.globalAlpha = 1;
        }
        hint(g, 'draw a circle, a line or a zigzag');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4magic-wand-trail', title: 'Sparkle wand', aka: 'magic wand trail, fairy dust cursor, pointer sparkle trail, twinkle stars, click burst', tool: 'Canvas 2D particles', runs: 'CPU',
    notice: 'A wand sweeps across the dark and sheds twinkling four-point stars that drift down and fade, with a soft ribbon behind the tip. Each star is a pooled particle with gravity, drag and a sine twinkle, and the wand tip chases its target on a spring. Move the pointer to wave the wand and click or tap to fire a burst of stars.',
    use: 'cursor effects, celebration moments, magical hero sections',
    params: [
      { key: 'rate', label: 'Sparkles per second', min: 20, max: 500, step: 10, value: 200 },
      { key: 'gravity', label: 'Gravity', min: -150, max: 400, step: 10, value: 110 },
      { key: 'burst', label: 'Burst size', min: 20, max: 400, step: 10, value: 160 },
      { key: 'size', label: 'Star size', min: 2, max: 14, step: 0.5, value: 7 },
    ],
    prompt: 'A magic wand sweeps across a near-black background and leaves a trail of twinkling four-point stars, {rate} sparkles per second, falling with gravity {gravity} and fading, star size {size}. On each click the tip fires a round burst of {burst} stars. A soft violet ribbon follows the wand tip. Colors: cream, amber, cyan, violet and coral, additive glow.',
    controls: [{ label: 'Big burst', fn: L => { if (L.burst) L.burst(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const P = pool(2400), rnd = EX.rng(5), RN = 26;
      const rx = new Float32Array(RN), ry = new Float32Array(RN);
      let x = 320, y = 180, vx = 0, vy = 0, tx = 320, ty = 180, time = 0, lastMove = -9, acc = 0, autoB = 1.2, flash = 0, tilt = 0.6;
      rx.fill(x); ry.fill(y);
      const burst = (bx, by, n) => {
        const c1 = 1 + ((rnd() * 5) | 0), c2 = rnd() < 0.5 ? 0 : 1 + ((rnd() * 5) | 0);
        for (let i = 0; i < n; i++) {
          const a = rnd() * TAU, sp = 60 + 300 * Math.sqrt(rnd());
          P.add(bx, by, Math.cos(a) * sp, Math.sin(a) * sp, 0.6 + rnd() * 1.1, 0.6 + rnd() * 0.9, rnd() < 0.6 ? c1 : c2, 1);
        }
        flash = 1;
      };
      L.burst = () => burst(x, y, Math.round(L.p.burst * 2));
      stage.addEventListener('pointermove', e => { const q = at(stage, e); tx = q[0]; ty = q[1]; lastMove = time; });
      stage.addEventListener('pointerdown', e => { const q = at(stage, e); tx = q[0]; ty = q[1]; lastMove = time; burst(q[0], q[1], Math.round(L.p.burst)); });
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const idle = time - lastMove > 2.5;
        if (idle) {
          tx = 320 + 230 * Math.sin(time * 0.9) + 30 * Math.sin(time * 2.3);
          ty = 165 + 105 * Math.sin(time * 1.7 + 1) + 20 * Math.cos(time * 3.1);
          autoB -= d;
          if (autoB <= 0) { autoB = 2.2 + rnd() * 1.5; burst(x, y, Math.round(L.p.burst)); }
        }
        const px = x, py = y;
        vx += ((tx - x) * 160 - vx * 22) * d; vy += ((ty - y) * 160 - vy * 22) * d;
        x += vx * d; y += vy * d;
        tilt += (0.6 + Math.max(-0.7, Math.min(0.7, vx * 0.0016)) - tilt) * Math.min(1, d * 8);
        for (let i = RN - 1; i > 0; i--) { rx[i] = rx[i - 1]; ry[i] = ry[i - 1]; }
        rx[0] = x; ry[0] = y;
        acc += L.p.rate * d;
        while (acc >= 1) {
          acc -= 1;
          const u = rnd(), a = rnd() * TAU, sp = rnd() * 45, r = rnd();
          P.add(px + (x - px) * u, py + (y - py) * u, vx * 0.12 + Math.cos(a) * sp, vy * 0.12 + Math.sin(a) * sp, 0.5 + rnd() * 1.1, 0.4 + rnd() * 0.8, r < 0.4 ? 0 : r < 0.65 ? 2 : r < 0.85 ? 3 : 4, 0);
        }
        const grav = L.p.gravity, f = Math.exp(-1.8 * d);
        for (let i = P.n - 1; i >= 0; i--) {
          P.life[i] -= d;
          if (P.life[i] <= 0 || P.y[i] > H + 20 || P.y[i] < -40) { P.kill(i); continue; }
          P.vx[i] *= f; P.vy[i] = P.vy[i] * f + grav * d;
          P.x[i] += P.vx[i] * d; P.y[i] += P.vy[i] * d;
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = 'lighter';
        g.lineCap = 'round'; g.strokeStyle = C.violet;
        for (let i = 1; i < RN; i++) {
          const a = 1 - i / RN;
          g.globalAlpha = a * 0.55; g.lineWidth = 1 + a * 9;
          g.beginPath(); g.moveTo(rx[i - 1], ry[i - 1]); g.lineTo(rx[i], ry[i]); g.stroke();
        }
        const S = L.p.size;
        for (let i = 0; i < P.n; i++) {
          const a = P.life[i] / P.span[i], tw = 0.55 + 0.45 * Math.sin(time * 17 + i * 1.7);
          const s = S * P.size[i] * (0.3 + a * 0.9) * tw * (P.kind[i] ? 1.25 : 1), w = Math.max(1, s * 0.22);
          g.globalAlpha = Math.min(1, a * 1.8); g.fillStyle = COLS[P.col[i]];
          g.fillRect(P.x[i] - s, P.y[i] - w * 0.5, s * 2, w);
          g.fillRect(P.x[i] - w * 0.5, P.y[i] - s, w, s * 2);
        }
        flash = Math.max(0, flash - d * 3.5);
        const glowR = 9 + 3 * Math.sin(time * 9) + flash * 34;
        g.globalAlpha = 0.28 + flash * 0.3; g.fillStyle = C.amber; g.beginPath(); g.arc(x, y, glowR, 0, TAU); g.fill();
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        const ex = x + Math.sin(tilt) * 74, ey = y + Math.cos(tilt) * 74;
        g.strokeStyle = C.cream; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
        g.strokeStyle = C.coral; g.lineWidth = 7; g.beginPath(); g.moveTo(x + (ex - x) * 0.72, y + (ey - y) * 0.72); g.lineTo(ex, ey); g.stroke();
        g.fillStyle = C.cream; g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.fill();
        hint(g, 'move to wave the wand, click to burst');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4magic-summoning-circle', title: 'Summoning circle', aka: 'magic circle, ritual seal, self-drawing glyph, arcane ring, line draw-on', tool: 'Canvas 2D line draw-on', runs: 'CPU',
    notice: 'A magic circle draws itself line by line: two rings, a star and a ring of tick marks. Then it pulses, turns and sheds rising embers. Each part is a path that is revealed by its own share of one progress value, and the pulse is a sine on the glow width. Click or drag anywhere to summon the circle again at that place.',
    use: 'game ability effects, loading rituals, logo reveals',
    params: [
      { key: 'points', label: 'Star points', min: 3, max: 12, step: 1, value: 5 },
      { key: 'draw', label: 'Draw time', min: 0.5, max: 5, step: 0.1, value: 2 },
      { key: 'pulse', label: 'Pulse', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'spin', label: 'Spin', min: -1.5, max: 1.5, step: 0.05, value: 0.25 },
    ],
    prompt: 'A magic summoning circle draws itself on a near-black background: a double ring, a star with {points} points and a ring of tick marks appear line by line in {draw} seconds. Then the circle pulses with strength {pulse}, turns at spin {spin} and sheds rising embers. Glowing violet, cyan, cream and amber lines, additive glow, flat vector style.',
    controls: [{ label: 'Summon again', fn: L => { if (L.summon) L.summon(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const P = pool(900), rnd = EX.rng(3), R = 112;
      let cx = 320, cy = 176, start = 0, time = 0, rot = 0, down = false, shock = -9, acc = 0, glow = 0;
      const summon = (x, y) => { cx = x; cy = y; start = time; shock = time; };
      L.summon = () => summon(cx, cy);
      stage.addEventListener('pointerdown', e => { const q = at(stage, e); down = true; summon(q[0], q[1]); stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { if (!down) return; const q = at(stage, e); cx = q[0]; cy = q[1]; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const ink = (col, w) => {
        g.strokeStyle = col; g.globalAlpha = 0.16 + glow * 0.3; g.lineWidth = w * 4 + glow * 9; g.stroke();
        g.globalAlpha = 0.95; g.lineWidth = w; g.stroke();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; rot += L.p.spin * d;
        const age = time - start, p = Math.min(1, age / L.p.draw);
        if (age > L.p.draw + 5 && !down) summon(320 + (rnd() - 0.5) * 220, 176 + (rnd() - 0.5) * 50);
        const seg = (a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
        const beat = p >= 1 ? 0.5 - 0.5 * Math.cos((age - L.p.draw) * 3.2) : 0;
        glow = L.p.pulse * beat;
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
        const sa = (time - shock) / 0.6;
        if (sa < 1) { g.strokeStyle = C.cream; g.globalAlpha = (1 - sa) * 0.6; g.lineWidth = 1 + 5 * (1 - sa); g.beginPath(); g.arc(cx, cy, 12 + sa * R * 1.7, 0, TAU); g.stroke(); }
        let u = seg(0, 0.35), penX = cx, penY = cy;
        if (u > 0) {
          const a1 = rot - Math.PI / 2 + TAU * u;
          g.beginPath(); g.arc(cx, cy, R, rot - Math.PI / 2, a1); ink(C.violet, 2.5);
          penX = cx + Math.cos(a1) * R; penY = cy + Math.sin(a1) * R;
        }
        u = seg(0.1, 0.45);
        if (u > 0) { g.beginPath(); g.arc(cx, cy, R * 0.86, -rot, -rot - TAU * u, true); ink(C.cyan, 1.5); }
        const n = L.p.points | 0, k = n < 5 ? 1 : n < 8 ? 2 : 3, r = R * 0.86;
        for (let i = 0; i < n; i++) {
          u = seg(0.35 + 0.4 * i / n, 0.35 + 0.4 * (i + 1) / n);
          if (u <= 0) break;
          const a0 = rot + i * TAU / n - Math.PI / 2, a1 = rot + (i + k) * TAU / n - Math.PI / 2;
          const x0 = cx + Math.cos(a0) * r, y0 = cy + Math.sin(a0) * r, x1 = cx + Math.cos(a1) * r, y1 = cy + Math.sin(a1) * r;
          g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u); ink(C.cream, 2);
          if (u < 1) { penX = x0 + (x1 - x0) * u; penY = y0 + (y1 - y0) * u; }
        }
        const m = Math.floor(seg(0.75, 1) * 24);
        if (m > 0) {
          g.beginPath();
          for (let j = 0; j < m; j++) {
            const a = -rot * 2 + j * TAU / 24, r0 = R * 1.07, r1 = R * (j % 3 ? 1.13 : 1.22);
            g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
          }
          ink(C.amber, 1.6);
        }
        u = seg(0.85, 1);
        if (u > 0) { g.beginPath(); g.arc(cx, cy, R * 0.2 * u * (1 + 0.2 * glow), 0, TAU); ink(C.coral, 2); }
        acc += d * (p < 1 ? 110 : 40 + 160 * glow);
        while (acc >= 1) {
          acc -= 1;
          if (p < 1) { const a = rnd() * TAU, sp = 20 + rnd() * 90; P.add(penX, penY, Math.cos(a) * sp, Math.sin(a) * sp, 0.25 + rnd() * 0.45, 1.5 + rnd() * 2, rnd() < 0.5 ? 0 : 2, 0); }
          else { const a = rnd() * TAU, rr = R * (rnd() < 0.6 ? 1 : 0.86 * Math.sqrt(rnd())); P.add(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, (rnd() - 0.5) * 24, -20 - rnd() * 60, 0.8 + rnd() * 1.2, 1.5 + rnd() * 2.2, rnd() < 0.45 ? 4 : rnd() < 0.5 ? 3 : 2, 1); }
        }
        for (let i = P.n - 1; i >= 0; i--) {
          P.life[i] -= d;
          if (P.life[i] <= 0) { P.kill(i); continue; }
          if (P.kind[i]) { P.vy[i] -= 30 * d; P.vx[i] += Math.sin(time * 3 + i) * 40 * d; }
          P.x[i] += P.vx[i] * d; P.y[i] += P.vy[i] * d;
          const a = P.life[i] / P.span[i], s = P.size[i] * (0.4 + a * 0.8);
          g.globalAlpha = Math.min(1, a * 1.6); g.fillStyle = COLS[P.col[i]];
          g.fillRect(P.x[i] - s * 0.5, P.y[i] - s * 0.5, s, s);
        }
        if (p < 1) { g.globalAlpha = 1; g.fillStyle = C.cream; g.beginPath(); g.arc(penX, penY, 4, 0, TAU); g.fill(); }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        hint(g, 'click or drag to summon the circle');
      };
    },
  });
})();
