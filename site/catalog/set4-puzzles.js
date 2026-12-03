/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Mini puzzles with rich motion: springy tiles, untangle graphs, lock rings and a snapping tangram (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  const PAL = [C.coral, C.amber, C.cyan, C.violet, C.green];

  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const toStage = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  /** Hooks pointer down, move and up on the stage with pointer capture. */
  const hookPointer = (stage, down, move, up) => {
    stage.style.touchAction = 'none';
    stage.addEventListener('pointerdown', e => { try { stage.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ } const p = toStage(stage, e); down(p[0], p[1]); });
    stage.addEventListener('pointermove', e => { const p = toStage(stage, e); move(p[0], p[1]); });
    const fin = () => up();
    stage.addEventListener('pointerup', fin); stage.addEventListener('pointercancel', fin);
  };
  /** A fixed pool of confetti bits. */
  const makeConfetti = (count) => {
    const x = new Float32Array(count), y = new Float32Array(count), vx = new Float32Array(count), vy = new Float32Array(count), life = new Float32Array(count), col = new Uint8Array(count), spin = new Float32Array(count);
    let next = 0;
    return {
      burst(cx, cy, n, power) {
        for (let i = 0; i < n; i++) {
          const k = next; next = (next + 1) % count;
          const a = Math.random() * Math.PI * 2, s = power * (0.3 + Math.random());
          x[k] = cx; y[k] = cy; vx[k] = Math.cos(a) * s; vy[k] = Math.sin(a) * s - power * 0.6; life[k] = 1.2 + Math.random(); col[k] = (Math.random() * 5) | 0; spin[k] = Math.random() * 6;
        }
      },
      draw(g, d) {
        for (let k = 0; k < count; k++) {
          if (life[k] <= 0) continue;
          life[k] -= d; vy[k] += 420 * d; vx[k] *= Math.exp(-1.2 * d); x[k] += vx[k] * d; y[k] += vy[k] * d; spin[k] += d * 9;
          g.globalAlpha = Math.min(1, life[k]); g.fillStyle = PAL[col[k]];
          g.fillRect(x[k] - 3, y[k] - 1.5 * Math.abs(Math.cos(spin[k])) - 0.5, 6, 3 * Math.abs(Math.cos(spin[k])) + 1);
        }
        g.globalAlpha = 1;
      },
    };
  };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '13px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  const rrect = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const wrapA = a => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };

  // 1. Sliding tile puzzle on springs
  EX.add({
    cat: 'play', id: 'puzz-slide', title: 'Springy sliding tile puzzle', aka: '15 puzzle, fifteen puzzle, slide puzzle, n-puzzle, spring tiles', tool: 'Canvas 2D + damped springs + move history', runs: 'CPU',
    notice: 'A sliding tile puzzle where every tile chases its cell on a damped spring, so moves overshoot and wobble, and the tiles lean as they fly. The game keeps the shuffle history and, while you do nothing, plays it back to solve itself, then the tiles do a wave and confetti bursts. Click any tile in the row or column of the gap to slide a whole line at once.',
    use: 'game feel studies, loading toys, spring tuning, puzzle UI',
    params: [{ key: 'n', label: 'Grid size', min: 3, max: 5, step: 1, value: 4 }, { key: 'stiff', label: 'Spring stiffness', min: 40, max: 600, step: 10, value: 220 }, { key: 'demo', label: 'Demo moves', min: 1, max: 12, step: 0.5, value: 4, unit: ' moves/s' }],
    prompt: 'A {n} by {n} sliding tile puzzle where each tile follows its cell on a bouncy damped spring of stiffness {stiff}, overshooting and leaning into its motion; when idle it replays its shuffle in reverse at {demo} to solve itself, then the tiles ripple in a diagonal wave and confetti bursts, warm coral, amber, cyan and violet tiles on a dark navy board.',
    controls: [{ label: 'Shuffle', fn: L => L.shuffle && L.shuffle() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const B = 290, X0 = W / 2 - B / 2, Y0 = 30;
      const fx = makeConfetti(220);
      let n = 0, N = 0, cell = new Int16Array(1), px = new Float32Array(1), py = new Float32Array(1), vx = new Float32Array(1), vy = new Float32Array(1);
      let blank = 0, hist = [], clock = 0, touched = -1.5, solvedAt = -1, auto = 0;
      const move = k => {
        const prev = blank;
        cell[prev] = cell[k]; cell[k] = N - 1; blank = k;
        if (hist.length && hist[hist.length - 1] === k) hist.pop(); else hist.push(prev);
      };
      const neighbors = b => { const r = (b / n) | 0, c = b % n, out = []; if (r > 0) out.push(b - n); if (r < n - 1) out.push(b + n); if (c > 0) out.push(b - 1); if (c < n - 1) out.push(b + 1); return out; };
      const shuffle = () => {
        let last = -1;
        for (let i = 0; i < n * n * 6; i++) { const nb = neighbors(blank).filter(k => k !== last); last = blank; move(nb[(Math.random() * nb.length) | 0]); }
        solvedAt = -1; auto = 0;
        for (let i = 0; i < N; i++) { vx[i] += (Math.random() - 0.5) * 500; vy[i] += (Math.random() - 0.5) * 500; }
      };
      const build = () => {
        n = L.p.n | 0; N = n * n;
        cell = new Int16Array(N); px = new Float32Array(N); py = new Float32Array(N); vx = new Float32Array(N); vy = new Float32Array(N);
        const s = B / n;
        for (let i = 0; i < N; i++) { cell[i] = i; px[i] = X0 + (i % n) * s; py[i] = Y0 + ((i / n) | 0) * s; }
        blank = N - 1; hist = []; shuffle();
      };
      const solved = () => { for (let i = 0; i < N; i++) if (cell[i] !== i) return false; return true; };
      L.shuffle = () => { shuffle(); touched = clock; };
      build();
      hookPointer(stage, (x, y) => {
        const s = B / n, c = Math.floor((x - X0) / s), r = Math.floor((y - Y0) / s);
        if (c < 0 || r < 0 || c >= n || r >= n) return;
        touched = clock;
        const k = r * n + c, br = (blank / n) | 0, bc = blank % n;
        if (r === br && c !== bc) { const st = c > bc ? 1 : -1; while (blank !== k) move(blank + st); }
        else if (c === bc && r !== br) { const st = r > br ? n : -n; while (blank !== k) move(blank + st); }
      }, () => {}, () => {});
      return (t, dt) => {
        const d = Math.min(dt, 0.05); clock += d;
        if ((L.p.n | 0) !== n) build();
        const isSolved = solved();
        if (!isSolved && clock - touched > 2.5 && hist.length) { auto += d * L.p.demo; while (auto >= 1 && hist.length) { auto -= 1; move(hist[hist.length - 1]); } }
        if (solved() && solvedAt < 0) { solvedAt = clock; fx.burst(W / 2, Y0 + B / 2, 120, 380); hist = []; }
        if (solvedAt >= 0 && clock - solvedAt > 3 && clock - touched > 3) shuffle();
        const s = B / n, k = L.p.stiff, damp = 2 * Math.sqrt(k) * 0.32;
        for (let h = 0; h < 2; h++) {
          const e = d / 2;
          for (let ci = 0; ci < N; ci++) {
            const id = cell[ci], tx = X0 + (ci % n) * s, ty = Y0 + ((ci / n) | 0) * s;
            vx[id] += ((tx - px[id]) * k - vx[id] * damp) * e; vy[id] += ((ty - py[id]) * k - vy[id] * damp) * e;
            px[id] += vx[id] * e; py[id] += vy[id] * e;
          }
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; rrect(g, X0 - 10, Y0 - 10, B + 20, B + 20, 14); g.fill();
        g.strokeStyle = 'rgba(244,239,230,0.06)'; g.lineWidth = 1;
        for (let i = 0; i < N; i++) { rrect(g, X0 + (i % n) * s + 4, Y0 + ((i / n) | 0) * s + 4, s - 8, s - 8, 8); g.stroke(); }
        const next = hist.length ? hist[hist.length - 1] : -1;
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(s * 0.36)}px system-ui, sans-serif`;
        for (let ci = 0; ci < N; ci++) {
          const id = cell[ci]; if (id === N - 1) continue;
          let sc = 1;
          if (solvedAt >= 0) { const w = clock - solvedAt - (((id / n) | 0) + (id % n)) * 0.08; if (w > 0 && w < 0.6) sc = 1 + 0.16 * Math.sin(w / 0.6 * Math.PI); }
          const cx = px[id] + s / 2, cy = py[id] + s / 2;
          g.save(); g.translate(cx, cy); g.rotate(Math.max(-0.35, Math.min(0.35, vx[id] * 0.0007 - vy[id] * 0.0002))); g.scale(sc, sc);
          g.fillStyle = PAL[((id / n) | 0) % 5]; rrect(g, -s / 2 + 4, -s / 2 + 4, s - 8, s - 8, 9); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.18)'; rrect(g, -s / 2 + 8, -s / 2 + 7, s - 16, (s - 8) * 0.3, 6); g.fill();
          if (ci === next) { g.strokeStyle = C.cream; g.globalAlpha = 0.5 + 0.5 * Math.sin(clock * 8); g.lineWidth = 3; rrect(g, -s / 2 + 4, -s / 2 + 4, s - 8, s - 8, 9); g.stroke(); g.globalAlpha = 1; }
          g.fillStyle = C.bg; g.fillText(String(id + 1), 0, 2);
          g.restore();
        }
        fx.draw(g, d);
        g.fillStyle = C.cream; g.font = '600 15px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.globalAlpha = 0.85; g.fillText(isSolved ? 'Solved' : `${hist.length} moves to go`, 14, 30);
        g.globalAlpha = 0.5; g.font = '13px system-ui, sans-serif'; g.fillText(clock - touched > 2.5 && !isSolved ? 'demo: undoing the shuffle' : 'your turn', 14, 50); g.globalAlpha = 1;
        hint(g, 'click a tile in the gap row or column');
      };
    },
  });

  // 2. Planarity untangle
  EX.add({
    cat: 'play', id: 'puzz-untangle', title: 'Untangle the springy graph', aka: 'planarity game, untangle, graph drawing puzzle, crossing number, planar graph', tool: 'Canvas 2D + segment intersection + springs', runs: 'CPU',
    notice: 'A planar graph is thrown into a circle so its edges cross everywhere; crossing edges glow coral and clean ones cyan. Every node chases its target on a spring and tugs its neighbours as you drag, and when you leave it alone the demo walks nodes home one at a time. Drag the dots until no lines cross, and the graph turns green and pulses.',
    use: 'puzzle games, graph layout explainers, interactive teaching',
    params: [{ key: 'size', label: 'Graph size', min: 3, max: 6, step: 1, value: 4 }, { key: 'spring', label: 'Node spring', min: 20, max: 300, step: 5, value: 90 }, { key: 'demo', label: 'Demo speed', min: 0.3, max: 4, step: 0.1, value: 1.2, unit: ' nodes/s' }],
    prompt: 'A planarity untangle puzzle with a {size} by {size} planar graph scrambled into a circle, nodes that follow their targets on springs of stiffness {spring} and tug their neighbours when dragged, crossing edges glowing coral and clean edges cyan, a demo that moves nodes home at {demo} when idle, and a green pulse when no edges cross.',
    controls: [{ label: 'Shuffle', fn: L => L.shuffle && L.shuffle() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const MAXN = 36;
      const x = new Float32Array(MAXN), y = new Float32Array(MAXN), vx = new Float32Array(MAXN), vy = new Float32Array(MAXN), tx = new Float32Array(MAXN), ty = new Float32Array(MAXN), hx = new Float32Array(MAXN), hy = new Float32Array(MAXN);
      let n = 0, sz = 0, ea = new Int16Array(1), eb = new Int16Array(1), ne = 0, hot = new Uint8Array(1);
      let drag = -1, clock = 0, touched = -1.5, auto = 0, solvedAt = -1, order = [];
      const scramble = () => {
        const perm = [...Array(n).keys()].sort(() => Math.random() - 0.5);
        for (let i = 0; i < n; i++) { const a = perm[i] / n * Math.PI * 2 + 0.3; tx[i] = W / 2 + Math.cos(a) * 150; ty[i] = H / 2 + Math.sin(a) * 145; }
        order = [...Array(n).keys()].sort(() => Math.random() - 0.5); solvedAt = -1; auto = 0;
      };
      const build = () => {
        sz = L.p.size | 0; n = sz * sz;
        const sx = 380 / (sz - 1), sy = 260 / (sz - 1);
        for (let i = 0; i < n; i++) { hx[i] = W / 2 - 190 + (i % sz) * sx + (Math.random() - 0.5) * sx * 0.3; hy[i] = H / 2 - 130 + ((i / sz) | 0) * sy + (Math.random() - 0.5) * sy * 0.3; x[i] = W / 2; y[i] = H / 2; vx[i] = vy[i] = 0; }
        const A = [], Bv = [];
        for (let r = 0; r < sz; r++) for (let c = 0; c < sz; c++) {
          const i = r * sz + c;
          if (c < sz - 1) { A.push(i); Bv.push(i + 1); }
          if (r < sz - 1) { A.push(i); Bv.push(i + sz); }
          if (c < sz - 1 && r < sz - 1) { if (Math.random() < 0.5) { A.push(i); Bv.push(i + sz + 1); } else { A.push(i + 1); Bv.push(i + sz); } }
        }
        ne = A.length; ea = Int16Array.from(A); eb = Int16Array.from(Bv); hot = new Uint8Array(ne);
        scramble();
      };
      const cross = (a, b, c, e) => {
        if (a === c || a === e || b === c || b === e) return false;
        const d1 = (x[b] - x[a]) * (y[c] - y[a]) - (y[b] - y[a]) * (x[c] - x[a]), d2 = (x[b] - x[a]) * (y[e] - y[a]) - (y[b] - y[a]) * (x[e] - x[a]);
        const d3 = (x[e] - x[c]) * (y[a] - y[c]) - (y[e] - y[c]) * (x[a] - x[c]), d4 = (x[e] - x[c]) * (y[b] - y[c]) - (y[e] - y[c]) * (x[b] - x[c]);
        return d1 * d2 < 0 && d3 * d4 < 0;
      };
      L.shuffle = () => { scramble(); touched = clock; };
      build();
      hookPointer(stage, (px, py) => {
        let best = 26 * 26; drag = -1;
        for (let i = 0; i < n; i++) { const dd = (x[i] - px) ** 2 + (y[i] - py) ** 2; if (dd < best) { best = dd; drag = i; } }
        if (drag >= 0) { touched = clock; tx[drag] = px; ty[drag] = py; }
      }, (px, py) => { if (drag >= 0) { tx[drag] = Math.max(10, Math.min(W - 10, px)); ty[drag] = Math.max(10, Math.min(H - 10, py)); touched = clock; } }, () => { drag = -1; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05); clock += d;
        if ((L.p.size | 0) !== sz) build();
        const k = L.p.spring, damp = 2 * Math.sqrt(k) * 0.3;
        for (let i = 0; i < n; i++) { vx[i] += ((tx[i] - x[i]) * k - vx[i] * damp) * d; vy[i] += ((ty[i] - y[i]) * k - vy[i] * damp) * d; }
        if (drag >= 0) for (let e = 0; e < ne; e++) {
          const o = ea[e] === drag ? eb[e] : eb[e] === drag ? ea[e] : -1;
          if (o >= 0) { vx[o] += (x[drag] - x[o]) * 6 * d; vy[o] += (y[drag] - y[o]) * 6 * d; }
        }
        for (let i = 0; i < n; i++) {
          x[i] += vx[i] * d; y[i] += vy[i] * d;
          if (x[i] < 10 || x[i] > W - 10) { x[i] = Math.max(10, Math.min(W - 10, x[i])); vx[i] *= -0.4; }
          if (y[i] < 10 || y[i] > H - 10) { y[i] = Math.max(10, Math.min(H - 10, y[i])); vy[i] *= -0.4; }
        }
        let crossings = 0; hot.fill(0);
        for (let e = 0; e < ne; e++) for (let f = e + 1; f < ne; f++) if (cross(ea[e], eb[e], ea[f], eb[f])) { crossings++; hot[e] = 1; hot[f] = 1; }
        const tgtCross = (() => { let c = 0; for (let e = 0; e < ne; e++) for (let f = e + 1; f < ne; f++) { const a = ea[e], b = eb[e], p = ea[f], q = eb[f]; if (a === p || a === q || b === p || b === q) continue; const d1 = (tx[b] - tx[a]) * (ty[p] - ty[a]) - (ty[b] - ty[a]) * (tx[p] - tx[a]), d2 = (tx[b] - tx[a]) * (ty[q] - ty[a]) - (ty[b] - ty[a]) * (tx[q] - tx[a]), d3 = (tx[q] - tx[p]) * (ty[a] - ty[p]) - (ty[q] - ty[p]) * (tx[a] - tx[p]), d4 = (tx[q] - tx[p]) * (ty[b] - ty[p]) - (ty[q] - ty[p]) * (tx[b] - tx[p]); if (d1 * d2 < 0 && d3 * d4 < 0) c++; } return c; })();
        const idle = clock - touched > 2.5;
        let nextNode = -1;
        if (tgtCross > 0) for (const i of order) if (Math.hypot(tx[i] - hx[i], ty[i] - hy[i]) > 1) { nextNode = i; break; }
        if (idle && nextNode >= 0) { auto += d * L.p.demo; if (auto >= 1) { auto = 0; tx[nextNode] = hx[nextNode]; ty[nextNode] = hy[nextNode]; } }
        const settled = crossings === 0 && tgtCross === 0 && drag < 0;
        if (settled && solvedAt < 0) solvedAt = clock;
        if (!settled && crossings > 0) solvedAt = -1;
        if (solvedAt >= 0 && clock - solvedAt > 3.5 && idle) scramble();
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const won = solvedAt >= 0;
        if (won) { const w = (clock - solvedAt) % 1.4; g.strokeStyle = C.green; g.globalAlpha = Math.max(0, 0.5 - w * 0.36); g.lineWidth = 2; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(x[i], y[i], 8 + w * 40, 0, 7); g.stroke(); } g.globalAlpha = 1; }
        if (idle && nextNode >= 0 && !won) { g.setLineDash([4, 6]); g.strokeStyle = C.amber; g.globalAlpha = 0.45; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x[nextNode], y[nextNode]); g.lineTo(hx[nextNode], hy[nextNode]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
        g.lineCap = 'round';
        for (let e = 0; e < ne; e++) {
          g.strokeStyle = won ? C.green : hot[e] ? C.coral : C.cyan; g.lineWidth = hot[e] ? 2.6 : 2; g.globalAlpha = hot[e] ? 0.95 : 0.7;
          g.beginPath(); g.moveTo(x[ea[e]], y[ea[e]]); g.lineTo(x[eb[e]], y[eb[e]]); g.stroke();
        }
        g.globalAlpha = 1;
        for (let i = 0; i < n; i++) {
          const sp = Math.min(4, Math.hypot(vx[i], vy[i]) * 0.01), r = (i === drag ? 11 : 8) + sp;
          g.fillStyle = i === drag ? C.amber : C.cream; g.beginPath(); g.arc(x[i], y[i], r, 0, 7); g.fill();
          g.fillStyle = C.bg; g.beginPath(); g.arc(x[i], y[i], r * 0.4, 0, 7); g.fill();
        }
        g.fillStyle = won ? C.green : C.cream; g.font = '600 15px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.globalAlpha = 0.85; g.fillText(won ? 'Untangled' : `${crossings} crossings`, 14, 26); g.globalAlpha = 1;
        hint(g, 'drag the dots until no lines cross');
      };
    },
  });

  // 3. Concentric lock rings
  EX.add({
    cat: 'play', id: 'puzz-rings', title: 'Concentric lock rings', aka: 'cryptex, combination lock, rotary puzzle, safe dial, ring alignment', tool: 'Canvas 2D + detent springs + coupled rotation', runs: 'CPU',
    notice: 'Nested rings each carry a gap and a coloured key, and the lock opens when every gap lines up at the top: a beam of light shoots through the channel and the shackle springs up. Rings spin with inertia and click into detents on a spring, and turning one ring drags the next ring out by the coupling amount. Drag a ring around the centre to turn it, or wait and the demo solves it ring by ring.',
    use: 'puzzle games, unlock animations, rotary input UI, safe and vault reveals',
    params: [{ key: 'rings', label: 'Rings', min: 2, max: 6, step: 1, value: 4 }, { key: 'detents', label: 'Detents', min: 6, max: 24, step: 1, value: 12 }, { key: 'couple', label: 'Coupling', min: 0, max: 1, step: 0.05, value: 0.35 }],
    prompt: 'A lock made of {rings} concentric rings, each with a gap and a coloured key, that spin with inertia and click into {detents} detents on a spring, where turning one ring also turns the next by a coupling of {couple}; when all gaps align at the top a light beam shoots through and the shackle springs open with overshoot, warm coral, amber, cyan and violet on a dark background.',
    controls: [{ label: 'Shuffle', fn: L => L.shuffle && L.shuffle() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const CX = W / 2, CY = 210, MAXR = 6;
      const ang = new Float32Array(MAXR), vel = new Float32Array(MAXR), held = new Uint8Array(MAXR);
      let clock = 0, touched = -1.5, drag = -1, lastA = 0, lastT = 0, openT = 0, solvedAt = -1;
      const geo = () => { const R = L.p.rings | 0, w = Math.min(22, 100 / R); return { R, w, r0: 26 }; };
      const step = () => Math.PI * 2 / (L.p.detents | 0);
      const shuffle = () => { const R = geo().R, s = step(); for (let i = 0; i < R; i++) { const k = 2 + ((Math.random() * ((L.p.detents | 0) - 3)) | 0); vel[i] = k * s * 1.5 * (Math.random() < 0.5 ? -1 : 1); } solvedAt = -1; };
      L.shuffle = () => { shuffle(); touched = clock; };
      shuffle();
      const turn = (i, da) => { ang[i] += da; const R = geo().R; if (i + 1 < R) ang[i + 1] += da * L.p.couple; };
      hookPointer(stage, (px, py) => {
        const { R, w, r0 } = geo(), rr = Math.hypot(px - CX, py - CY), i = Math.floor((rr - r0) / w);
        if (i < 0 || i >= R) return;
        drag = i; held[i] = 1; lastA = Math.atan2(py - CY, px - CX); lastT = clock; vel[i] = 0; touched = clock;
      }, (px, py) => {
        if (drag < 0) return;
        const a = Math.atan2(py - CY, px - CX), da = wrapA(a - lastA);
        turn(drag, da); const dtt = Math.max(0.008, clock - lastT); vel[drag] = vel[drag] * 0.5 + 0.5 * da / dtt; lastA = a; lastT = clock; touched = clock;
      }, () => { if (drag >= 0) held[drag] = 0; drag = -1; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05); clock += d;
        const { R, w, r0 } = geo(), s = step();
        const idle = clock - touched > 2.5;
        let target = -1;
        for (let i = 0; i < R; i++) if (Math.abs(wrapA(ang[i])) > 0.02) { target = i; break; }
        for (let i = 0; i < R; i++) {
          if (held[i]) continue;
          if (idle && i === target && Math.abs(vel[i]) < 4) {
            const e = wrapA(ang[i]), sp = Math.min(Math.abs(e), 2.4 * d) * -Math.sign(e);
            turn(i, sp); vel[i] = 0; continue;
          }
          vel[i] *= Math.exp(-1.5 * d); ang[i] += vel[i] * d;
          if (Math.abs(vel[i]) < 3) { const snap = Math.round(ang[i] / s) * s; vel[i] += ((snap - ang[i]) * 180 - vel[i] * 14) * d; }
        }
        let ok = drag < 0;
        for (let i = 0; i < R && ok; i++) if (Math.abs(wrapA(ang[i])) > 0.05) ok = false;
        if (ok && solvedAt < 0) solvedAt = clock;
        if (!ok) solvedAt = -1;
        openT = Math.max(0, Math.min(1, openT + (ok ? d * 2 : -d * 3)));
        if (solvedAt >= 0 && clock - solvedAt > 3 && idle) shuffle();
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const outer = r0 + R * w, op = EX.ease.back(openT);
        // shackle
        g.strokeStyle = C.cream; g.globalAlpha = 0.8; g.lineWidth = 9; g.lineCap = 'round';
        const sh = Math.min(40, outer * 0.4), lift = op * 18;
        g.beginPath(); g.moveTo(CX - sh, CY - outer * 0.8 - lift + 30); g.lineTo(CX - sh, CY - outer - 12 - lift); g.arc(CX, CY - outer - 12 - lift, sh, Math.PI, 0); g.lineTo(CX + sh, CY - outer * 0.8 + 30 - lift * (openT > 0.5 ? 1.6 : 1)); g.stroke(); g.globalAlpha = 1;
        g.fillStyle = C.navy; g.beginPath(); g.arc(CX, CY, outer + 8, 0, 7); g.fill();
        // beam
        if (openT > 0) { const gr = g.createLinearGradient(0, CY, 0, CY - outer - 10); gr.addColorStop(0, C.amber); gr.addColorStop(1, 'rgba(255,176,32,0)'); g.fillStyle = gr; g.globalAlpha = openT * (0.7 + 0.3 * Math.sin(clock * 7)); g.fillRect(CX - w * 0.35, CY - outer - 10, w * 0.7, outer + 10); g.globalAlpha = 1; }
        for (let i = 0; i < R; i++) {
          const rm = r0 + (i + 0.5) * w, a0 = ang[i] - Math.PI / 2, col = PAL[i % 5];
          const ga = Math.asin(Math.min(1, w * 0.42 / rm));
          g.lineCap = 'butt'; g.lineWidth = w - 5;
          g.strokeStyle = (idle && i === target) ? C.cream : '#2a2850'; g.globalAlpha = (idle && i === target) ? 0.25 + 0.1 * Math.sin(clock * 6) : 1;
          g.beginPath(); g.arc(CX, CY, rm, a0 + ga + 0.04, a0 + Math.PI * 2 - ga - 0.04); g.stroke(); g.globalAlpha = 1;
          if (!(idle && i === target)) { g.strokeStyle = 'rgba(244,239,230,0.07)'; g.beginPath(); g.arc(CX, CY, rm, a0 + ga + 0.04, a0 + Math.PI * 2 - ga - 0.04); g.stroke(); }
          g.strokeStyle = 'rgba(244,239,230,0.25)'; g.lineWidth = 1.5;
          for (let k = 1; k < (L.p.detents | 0); k++) { const a = a0 + k * s; g.beginPath(); g.moveTo(CX + Math.cos(a) * (rm - w * 0.3), CY + Math.sin(a) * (rm - w * 0.3)); g.lineTo(CX + Math.cos(a) * (rm + w * 0.3), CY + Math.sin(a) * (rm + w * 0.3)); g.stroke(); }
          // key marks on both sides of the gap
          g.fillStyle = col;
          for (const sd of [-1, 1]) { const a = a0 + sd * (ga + 0.1); g.beginPath(); g.arc(CX + Math.cos(a) * rm, CY + Math.sin(a) * rm, Math.max(3, w * 0.2), 0, 7); g.fill(); }
        }
        g.fillStyle = ok ? C.amber : C.coral; g.beginPath(); g.arc(CX, CY, r0 - 8 + op * 4 + (ok ? 1.5 * Math.sin(clock * 9) : 0), 0, 7); g.fill();
        g.fillStyle = C.bg; g.beginPath(); g.arc(CX, CY - 4, 5, 0, 7); g.fill(); g.fillRect(CX - 2.5, CY - 4, 5, 12);
        g.fillStyle = ok ? C.amber : C.cream; g.font = '600 15px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.globalAlpha = 0.85; g.fillText(ok ? 'Unlocked' : 'Line every gap up at the top', 14, 26); g.globalAlpha = 1;
        hint(g, 'drag a ring around the centre');
      };
    },
  });

  // 4. Tangram with ease-out-back snapping
  const TAN = [
    { p: [[0, 0], [4, 0], [2, 2]], c: 0 }, { p: [[0, 0], [2, 2], [0, 4]], c: 2 }, { p: [[2, 4], [4, 4], [4, 2]], c: 3 },
    { p: [[0, 4], [1, 3], [3, 3], [2, 4]], c: 1 }, { p: [[1, 3], [2, 2], [3, 3]], c: 4 }, { p: [[2, 2], [3, 1], [4, 2], [3, 3]], c: 1 }, { p: [[3, 1], [4, 0], [4, 2]], c: 4 },
  ];
  EX.add({
    cat: 'play', id: 'puzz-tangram', title: 'Snapping tangram', aka: 'tangram, seven pieces, shape puzzle, snap to target, magnetic snap', tool: 'Canvas 2D + ease-out-back tweens', runs: 'CPU',
    notice: 'The seven tangram pieces lie scattered around a square silhouette with faint slot outlines. Drop a piece near a free slot of its shape and it snaps in with an ease-out-back overshoot, turning to the right angle on the way, and when all seven are in the square glows and bursts. Drag pieces to place them, click a piece to turn it 45 degrees, or wait and the demo flies pieces home one by one.',
    use: 'drag and drop feedback, snap animations, puzzle and learning games',
    params: [{ key: 'snap', label: 'Snap radius', min: 10, max: 90, step: 5, value: 45, unit: ' px' }, { key: 'dur', label: 'Snap time', min: 0.15, max: 1.2, step: 0.05, value: 0.5, unit: ' s' }, { key: 'demo', label: 'Demo speed', min: 0.3, max: 3, step: 0.1, value: 1, unit: ' pieces/s' }],
    prompt: 'A seven piece tangram scattered around a square silhouette, where a piece dropped within {snap} of its home snaps in over {dur} with an ease-out-back overshoot and turns to the right angle, clicking a piece turns it 45 degrees, an idle demo flies pieces home at {demo}, and the finished square glows and bursts with confetti.',
    controls: [{ label: 'Shuffle', fn: L => L.shuffle && L.shuffle() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const S = 54, OX = W / 2 - 2 * S, OY = 186 - 2 * S;
      const fx = makeConfetti(200);
      // Slots are the home places; congruent pieces (the two big and the two small triangles) can fill each other's slots.
      const SL = TAN.map((q, i) => {
        const n = q.p.length, cx = q.p.reduce((s, v) => s + v[0], 0) / n, cy = q.p.reduce((s, v) => s + v[1], 0) / n;
        let area = 0, ra = 0;
        for (let k = 0; k < n; k++) { const a = q.p[k], b = q.p[(k + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
        if (n === 3) for (let k = 0; k < 3; k++) { const a = q.p[k], b = q.p[(k + 1) % 3], c = q.p[(k + 2) % 3]; if (Math.abs((b[0] - a[0]) * (c[0] - a[0]) + (b[1] - a[1]) * (c[1] - a[1])) < 1e-6) ra = Math.atan2(a[1] - cy, a[0] - cx); }
        return { v: q.p.map(v => [(v[0] - cx) * S, (v[1] - cy) * S]), hx: OX + cx * S, hy: OY + cy * S, ra, cls: n === 4 ? 100 + i : Math.round(Math.abs(area)) };
      });
      const P = TAN.map((q, i) => ({ v: SL[i].v, col: PAL[q.c], cls: SL[i].cls, ra: SL[i].ra, slot: -1, fx: 0, fy: 0, fr: 0, tx: 0, ty: 0, tr: 0, t0: -9, dur: 0.5 }));
      const taken = (j, q) => P.some(o => o !== q && o.slot === j);
      const freeSlot = q => { for (let j = 0; j < SL.length; j++) if (SL[j].cls === q.cls && !taken(j, q)) return j; return -1; };
      const snapTo = (q, j) => { const base = SL[j].ra - q.ra, r = base + Math.round((cur(q)[2] - base) / (Math.PI * 2)) * Math.PI * 2; tween(q, SL[j].hx, SL[j].hy, r, L.p.dur); q.slot = j; };
      const outline = (v, ox, oy) => { g.beginPath(); v.forEach((p, i) => (i ? g.lineTo(ox + p[0], oy + p[1]) : g.moveTo(ox + p[0], oy + p[1]))); g.closePath(); };
      let clock = 0, touched = -1.5, auto = 0, drag = /** @type {any} */ (null), dx = 0, dy = 0, downX = 0, downY = 0, moved = false, doneAt = -1;
      const tween = (q, x, y, r, dur) => { const c = cur(q); q.fx = c[0]; q.fy = c[1]; q.fr = c[2]; q.tx = x; q.ty = y; q.tr = r; q.t0 = clock; q.dur = dur; };
      const cur = q => { const u = Math.min(1, (clock - q.t0) / q.dur), e = EX.ease.back(u); return [q.fx + (q.tx - q.fx) * e, q.fy + (q.ty - q.fy) * e, q.fr + (q.tr - q.fr) * e]; };
      const spots = [[80, 95], [70, 190], [100, 272], [560, 80], [570, 180], [560, 290], [470, 318]];
      const shuffle = () => {
        const sp = spots.slice().sort(() => Math.random() - 0.5);
        P.forEach((q, i) => {
          const r = (((Math.random() * 8) | 0) - 4) * Math.PI / 4, co = Math.cos(r), si = Math.sin(r);
          let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
          for (const v of q.v) { const X = v[0] * co - v[1] * si, Y = v[0] * si + v[1] * co; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
          const x = Math.max(6 - x0, Math.min(W - 6 - x1, sp[i][0] + (Math.random() - 0.5) * 20)), y = Math.max(36 - y0, Math.min(H - 28 - y1, sp[i][1] + (Math.random() - 0.5) * 16));
          q.slot = -1; tween(q, x, y, r, 0.6 + i * 0.06);
        });
        doneAt = -1; auto = -0.5;
      };
      L.shuffle = () => { shuffle(); touched = clock; };
      P.forEach(q => { q.fx = q.tx = W / 2; q.fy = q.ty = H / 2; });
      shuffle();
      const inside = (q, px, py) => {
        const c = cur(q), co = Math.cos(-c[2]), si = Math.sin(-c[2]), lx = (px - c[0]) * co - (py - c[1]) * si, ly = (px - c[0]) * si + (py - c[1]) * co;
        let inn = false; const v = q.v;
        for (let i = 0, j = v.length - 1; i < v.length; j = i++) if ((v[i][1] > ly) !== (v[j][1] > ly) && lx < (v[j][0] - v[i][0]) * (ly - v[i][1]) / (v[j][1] - v[i][1]) + v[i][0]) inn = !inn;
        return inn;
      };
      hookPointer(stage, (px, py) => {
        drag = null;
        for (let i = P.length - 1; i >= 0; i--) if (inside(P[i], px, py)) { drag = P[i]; P.splice(i, 1); P.push(drag); break; }
        if (!drag) return;
        touched = clock; const c = cur(drag); drag.fx = drag.tx = c[0]; drag.fy = drag.ty = c[1]; drag.fr = drag.tr = c[2]; drag.t0 = clock - 9;
        dx = px - c[0]; dy = py - c[1]; downX = px; downY = py; moved = false; drag.slot = -1;
      }, (px, py) => {
        if (!drag) return;
        if (Math.hypot(px - downX, py - downY) > 5) moved = true;
        drag.fx = drag.tx = px - dx; drag.fy = drag.ty = py - dy; touched = clock;
      }, () => {
        if (!drag) return;
        const q = drag; drag = null; touched = clock;
        if (!moved) { tween(q, q.tx, q.ty, q.tr + Math.PI / 4, 0.35); return; }
        let best = -1, bd = L.p.snap;
        for (let j = 0; j < SL.length; j++) { const dd = Math.hypot(q.tx - SL[j].hx, q.ty - SL[j].hy); if (SL[j].cls === q.cls && dd < bd && !taken(j, q)) { bd = dd; best = j; } }
        if (best >= 0) snapTo(q, best);
      });
      return (t, dt) => {
        const d = Math.min(dt, 0.05); clock += d;
        const idle = clock - touched > 2.5;
        const left = P.filter(q => q.slot < 0), nextSlot = left.length ? freeSlot(left[0]) : -1;
        if (idle && nextSlot >= 0) { auto += d * L.p.demo; if (auto >= 1) { auto = 0; snapTo(left[0], nextSlot); } }
        const allHome = !left.length && P.every(q => clock - q.t0 > q.dur);
        if (allHome && doneAt < 0) { doneAt = clock; fx.burst(W / 2, 186, 140, 400); }
        if (doneAt >= 0 && clock - doneAt > 3 && idle) shuffle();
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const glow = doneAt >= 0 ? Math.max(0, 1 - (clock - doneAt) * 0.6) : 0;
        g.fillStyle = C.navy; g.fillRect(OX, OY, 4 * S, 4 * S);
        g.strokeStyle = glow > 0 ? C.amber : 'rgba(244,239,230,0.25)'; g.lineWidth = 2 + glow * 8; g.globalAlpha = glow > 0 ? 0.4 + glow * 0.6 : 1; g.strokeRect(OX, OY, 4 * S, 4 * S); g.globalAlpha = 1;
        g.strokeStyle = C.cream; g.globalAlpha = 0.14; g.lineWidth = 1.5; g.lineJoin = 'round';
        for (let j = 0; j < SL.length; j++) if (!taken(j, null)) { outline(SL[j].v, SL[j].hx, SL[j].hy); g.stroke(); }
        g.globalAlpha = 1;
        if (idle && nextSlot >= 0) { const sl = SL[nextSlot]; g.strokeStyle = C.amber; g.globalAlpha = 0.3 + 0.2 * Math.sin(clock * 6); g.lineWidth = 2; outline(sl.v, sl.hx, sl.hy); g.stroke(); g.globalAlpha = 1; }
        for (const q of P) {
          const c = cur(q), lifted = q === drag;
          g.save(); g.translate(c[0], c[1] - (lifted ? 4 : 0)); g.rotate(c[2]);
          if (lifted) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); q.v.forEach((v, i) => (i ? g.lineTo(v[0] + 5, v[1] + 8) : g.moveTo(v[0] + 5, v[1] + 8))); g.closePath(); g.fill(); }
          g.fillStyle = q.col; g.strokeStyle = C.bg; g.lineWidth = 2; g.lineJoin = 'round';
          g.beginPath(); q.v.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); g.fill(); g.stroke();
          g.restore();
        }
        fx.draw(g, d);
        g.fillStyle = doneAt >= 0 ? C.amber : C.cream; g.font = '600 15px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.globalAlpha = 0.85; g.fillText(doneAt >= 0 ? 'Square complete' : `${P.length - left.length} of 7 placed`, 14, 26); g.globalAlpha = 1;
        hint(g, 'drag pieces home, click to turn');
      };
    },
  });
})();
