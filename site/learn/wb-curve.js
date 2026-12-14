/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

/* Motion workbench: easing curve editor that writes CSS, Web Animations API, prompt and After Effects easing values. */
whenShown(document.getElementById('wb-curve'), () => {
  const root = /** @type {HTMLElement} */ (document.getElementById('wb-curve')); if (!root) return;
  const PAL = { coral: '#ff5a36', amber: '#ffb020', cyan: '#2bc4e6', violet: '#a993ff', green: '#5fd38d', cream: '#ece7de', dim: '#6d6a76', line: '#2a2a38', bg: '#08080c' };
  /** @type {[string, string, number[]][]} */
  const PRESETS = [
    ['CSS', 'linear', [0, 0, 1, 1]], ['CSS', 'ease', [0.25, 0.1, 0.25, 1]], ['CSS', 'ease-in', [0.42, 0, 1, 1]],
    ['CSS', 'ease-out', [0, 0, 0.58, 1]], ['CSS', 'ease-in-out', [0.42, 0, 0.58, 1]],
    ['Named', 'easeInCubic', [0.32, 0, 0.67, 0]], ['Named', 'easeOutCubic', [0.33, 1, 0.68, 1]], ['Named', 'easeInOutCubic', [0.65, 0, 0.35, 1]],
    ['Named', 'easeOutQuint', [0.22, 1, 0.36, 1]], ['Named', 'easeOutExpo', [0.16, 1, 0.3, 1]], ['Named', 'easeInOutQuart', [0.76, 0, 0.24, 1]],
    ['Named', 'easeInBack', [0.36, 0, 0.66, -0.56]], ['Named', 'easeOutBack', [0.34, 1.56, 0.64, 1]], ['Named', 'easeInOutBack', [0.68, -0.6, 0.32, 1.6]],
    ['Material', 'standard', [0.2, 0, 0, 1]], ['Material', 'emphasized-decelerate', [0.05, 0.7, 0.1, 1]], ['Material', 'emphasized-accelerate', [0.3, 0, 0.8, 0.15]],
  ];
  const Y_MIN = -1, Y_MAX = 2, GH = 8, SAMPLES = 96, MORPH = 0.42, HOLD0 = 0.4, HOLD1 = 0.7;
  const S = { p: [0.34, 1.56, 0.64, 1], from: [0, 0, 0, 0], to: [0.34, 1.56, 0.64, 1], m0: -1, dur: 600, lo: -0.3, hi: 1.8, vlo: -0.2, vhi: 3, drag: -1, hover: -1, K: 1, last: 0 };
  const curveX = new Float32Array(SAMPLES + 1), curveY = new Float32Array(SAMPLES + 1), curveV = new Float32Array(SAMPLES + 1);

  const bz = (a, b, t) => { const u = 1 - t; return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t; };
  const dbz = (a, b, t) => { const u = 1 - t; return 3 * u * u * a + 6 * u * t * (b - a) + 3 * t * t * (1 - b); };
  function solveT(x1, x2, x) {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = bz(x1, x2, t) - x, d = dbz(x1, x2, t);
      if (Math.abs(e) < 1e-9) return t;
      if (Math.abs(d) < 1e-6) break;
      t -= e / d; if (t < 0 || t > 1) break;
    }
    let lo = 0, hi = 1; t = x;
    for (let i = 0; i < 60; i++) { const v = bz(x1, x2, t); if (Math.abs(v - x) < 1e-9) return t; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    return t;
  }
  const easeAt = (p, x) => bz(p[1], p[3], solveT(p[0], p[2], Math.min(1, Math.max(0, x))));
  const slopeAt = (p, t) => dbz(p[1], p[3], t) / Math.max(dbz(p[0], p[2], t), 1e-9);
  function extremes(y1, y2) {
    const A = 3 * y1 - 3 * y2 + 1, B = 2 * y2 - 4 * y1, C = y1;
    let lo = 0, hi = 1;
    const test = t => { if (t > 0 && t < 1) { const v = bz(y1, y2, t); lo = Math.min(lo, v); hi = Math.max(hi, v); } };
    if (Math.abs(A) < 1e-12) { if (Math.abs(B) > 1e-12) test(-C / B); }
    else { const D = B * B - 4 * A * C; if (D >= 0) { const r = Math.sqrt(D); test((-B + r) / (2 * A)); test((-B - r) / (2 * A)); } }
    return { over: hi - 1, under: -lo };
  }
  function peak(p) {
    let best = 0, at = 0;
    for (let i = 1; i < 400; i++) { const t = i / 400, v = Math.abs(slopeAt(p, t)); if (v > best) { best = v; at = bz(p[0], p[2], t); } }
    return { v: Math.min(best, 99), at };
  }
  const fmt = v => String(+v.toFixed(3));
  const pct = v => String(+(v * 100).toFixed(1)) + '%';
  const bezierText = p => `cubic-bezier(${p.map(fmt).join(', ')})`;
  function describe(p, dur) {
    const ex = extremes(p[1], p[3]), s0 = slopeAt(p, 1e-4), s1 = slopeAt(p, 1 - 1e-4), pk = peak(p);
    const over = ex.over * 100 >= 0.05, under = ex.under * 100 >= 0.05;
    const st = under ? `a ${pct(ex.under)} pull-back` : s0 >= 1.5 ? 'a fast start' : s0 <= 0.6 ? 'a slow start' : 'an even start';
    const en = over ? `${pct(ex.over)} overshoot` : s1 <= 0.6 ? 'a soft landing' : s1 >= 1.5 ? 'a hard stop' : 'an even finish';
    const flat = !over && !under && Math.abs(pk.v - 1) < 0.02;
    const body = flat ? 'constant speed' : `${st} ${over ? 'with' : 'and'} ${en}, peak speed ${+pk.v.toFixed(1)}x the average ${pk.at < 0.02 ? 'at the start' : pk.at > 0.98 ? 'at the end' : `at ${Math.round(pk.at * 100)}% of the time`}`;
    return `Ease with ${bezierText(p)} over ${dur} ms: ${body}.`;
  }
  function aeText(p, dur) {
    const inf1 = Math.max(p[0] * 100, 0.1), inf2 = Math.max((1 - p[2]) * 100, 0.1), avg = 100 / (dur / 1000);
    const sp1 = p[1] / (inf1 / 100) * avg, sp2 = (1 - p[3]) / (inf2 / 100) * avg;
    const n = v => String(+v.toFixed(1));
    return [`Two keyframes ${dur} ms apart, a 100 px move (average speed ${n(avg)} px/s):`,
      `First key, outgoing:  speed ${n(sp1)} px/s, influence ${n(inf1)}%`,
      `Second key, incoming: speed ${n(sp2)} px/s, influence ${n(inf2)}%`,
      'Same curve for one-value properties (opacity, rotation, separated X). For 2D position it is an approximation.'].join('\n');
  }

  function h(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function icon(v) {
    const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
    s.setAttribute('viewBox', '-2 -9 24 28'); s.setAttribute('aria-hidden', 'true');
    const Y = y => (15 - y * 15).toFixed(2), X = x => (x * 20).toFixed(2);
    path.setAttribute('d', `M0 15C${X(v[0])} ${Y(v[1])} ${X(v[2])} ${Y(v[3])} 20 0`); s.appendChild(path); return s;
  }
  const outs = {}, inputs = [], presetBtns = [];
  function copyBtn(get) {
    const b = h('button', 'wb-curve-copy', 'Copy');
    b.onclick = () => navigator.clipboard.writeText(get()).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1200); }, () => { b.textContent = 'Copy failed'; });
    return b;
  }
  function outBox(key, label, cls) {
    const box = h('div', 'wb-curve-box' + (cls ? ' ' + cls : '')), bar = h('div', 'wb-curve-bar'), code = h('pre', 'wb-curve-code');
    bar.append(h('span', '', label), copyBtn(() => code.textContent)); box.append(bar, code); outs[key] = code; return box;
  }
  function buildHead() {
    const head = h('div', 'head'), wrap = h('div', 'wb-curve-presets');
    head.append(h('h3', '', 'Easing curve editor'), h('p', 'dim', 'Drag the two handles. Pull a handle below 0 for anticipation or above 1 for overshoot. The speed graph under the curve shows how fast the value changes, and the preview plays the same curve on position, scale and opacity, with ghost frames at equal time steps.'));
    let group = null, row = null;
    for (const [g, name, v] of PRESETS) {
      if (g !== group) { group = g; row = h('div', 'wb-curve-group'); row.append(h('span', 'wb-curve-gl', g)); wrap.append(row); }
      const b = h('button', ''); b.append(icon(v), document.createTextNode(name)); b.title = bezierText(v);
      b.onclick = () => setCurve(v, true); presetBtns.push([b, v]); row.append(b);
    }
    head.append(wrap); return head;
  }
  function numField(i) {
    const lab = h('label', 'wb-curve-num'), inp = /** @type {HTMLInputElement} */ (h('input', ''));
    inp.type = 'number'; inp.step = '0.01'; inp.min = String(i % 2 ? Y_MIN : 0); inp.max = String(i % 2 ? Y_MAX : 1);
    inp.oninput = () => { const v = parseFloat(inp.value); if (!Number.isFinite(v)) return; const q = S.to.slice(); q[i] = v; setCurve(q, false, inp); };
    inp.onchange = () => { inp.value = fmt(S.to[i]); };
    lab.append(h('span', i < 2 ? 'h1' : 'h2', ['x1', 'y1', 'x2', 'y2'][i]), inp); inputs.push(inp); return lab;
  }
  function buildFoot() {
    const foot = h('div', 'foot'), ctl = h('div', 'wb-curve-ctl'), dur = h('label', 'wb-curve-dur'), rng = /** @type {HTMLInputElement} */ (h('input', '')), val = h('b', '', '600 ms');
    rng.type = 'range'; rng.min = '100'; rng.max = '2000'; rng.step = '10'; rng.value = '600';
    rng.oninput = () => { S.dur = +rng.value; val.textContent = S.dur + ' ms'; writeOutputs(); };
    dur.append(h('span', '', 'Duration'), rng, val);
    const nums = h('div', 'wb-curve-nums'); for (let i = 0; i < 4; i++) nums.append(numField(i));
    const mirror = h('button', 'wb-curve-mirror', 'Mirror'); mirror.title = 'Turn the curve around: an ease-in becomes the matching ease-out';
    mirror.onclick = () => { const q = S.to; setCurve([1 - q[2], 1 - q[3], 1 - q[0], 1 - q[1]], true); };
    ctl.append(dur, nums, mirror);
    const grid = h('div', 'wb-curve-out');
    grid.append(outBox('css', 'CSS transition'), outBox('prompt', 'Prompt', 'wb-curve-say'), outBox('waapi', 'Web Animations API'), outBox('ae', 'After Effects (approximation)'));
    foot.append(ctl, grid); return foot;
  }
  function writeOutputs() {
    const p = S.to, d = S.dur, bt = bezierText(p);
    outs.css.textContent = `transition: transform ${d}ms ${bt};`;
    outs.waapi.textContent = `el.animate(\n  [{ transform: 'translateX(0)' }, { transform: 'translateX(240px)' }],\n  { duration: ${d}, easing: '${bt}', fill: 'both' }\n);`;
    outs.prompt.textContent = describe(p, d);
    outs.ae.textContent = aeText(p, d);
    const key = p.map(fmt).join();
    for (const [b, v] of presetBtns) b.classList.toggle('on', v.map(fmt).join() === key);
  }
  function setCurve(v, morph, skip) {
    const q = [Math.min(1, Math.max(0, v[0])), Math.min(Y_MAX, Math.max(Y_MIN, v[1])), Math.min(1, Math.max(0, v[2])), Math.min(Y_MAX, Math.max(Y_MIN, v[3]))].map(x => +x.toFixed(3));
    S.from = S.p.slice(); S.to = q; S.m0 = morph ? performance.now() : -1; if (!morph) S.p = q.slice();
    inputs.forEach((inp, i) => { if (inp !== skip) inp.value = fmt(q[i]); });
    writeOutputs();
  }
  function step(now) {
    const dt = Math.min(0.1, Math.max(0, (now - S.last) / 1000)); S.last = now;
    if (S.m0 >= 0) {
      const k = guideMotionOff() ? 1 : Math.min(1, (now - S.m0) / 1000 / MORPH), e = 1 - Math.pow(1 - k, 3);
      for (let i = 0; i < 4; i++) S.p[i] = S.from[i] + (S.to[i] - S.from[i]) * e;
      if (k >= 1) S.m0 = -1;
    }
    const p = S.p; let vlo = 0, vhi = 1;
    for (let i = 0; i <= SAMPLES; i++) {
      const t = Math.min(0.999, Math.max(0.001, i / SAMPLES)); curveX[i] = bz(p[0], p[2], i / SAMPLES); curveY[i] = bz(p[1], p[3], i / SAMPLES);
      const s = Math.max(-12, Math.min(12, slopeAt(p, t))); curveV[i] = s; vlo = Math.min(vlo, s); vhi = Math.max(vhi, s);
    }
    const lo = Math.min(0, p[1], p[3]), hi = Math.max(1, p[1], p[3]), pad = (hi - lo) * 0.16;
    const a = guideMotionOff() ? 1 : 1 - Math.exp(-dt * 9);
    S.lo += (lo - pad - S.lo) * a; S.hi += (hi + pad - S.hi) * a;
    S.vlo += (vlo * 1.15 - S.vlo) * a; S.vhi += (vhi * 1.15 - S.vhi) * a;
  }

  root.classList.add('wb-curve'); root.append(buildHead());
  const stage = h('div', 'stage wb-curve-stage');
  const cvG = /** @type {HTMLCanvasElement} */ (h('canvas', '')), cvP = /** @type {HTMLCanvasElement} */ (h('canvas', ''));
  cvG.id = 'wb-curve-graph'; cvP.id = 'wb-curve-preview'; cvG.width = cvP.width = 520; cvG.height = cvP.height = 560;
  cvG.setAttribute('aria-label', 'Cubic bezier graph with two draggable handles and a speed graph'); cvP.setAttribute('aria-label', 'Preview of the curve on position, scale and opacity');
  stage.append(cvG, cvP); root.append(stage, buildFoot());

  const GEO = { x: 58, y: 66, w: 438, h: 300, vy: 404, vh: 112 };
  const tx = x => GEO.x + x * GEO.w, ty = y => GEO.y + GEO.h - (y - S.lo) / (S.hi - S.lo) * GEO.h;
  const vy = v => GEO.vy + GEO.vh - (v - S.vlo) / (S.vhi - S.vlo) * GEO.vh;
  const font = (px, fam, w) => `${w || ''} ${Math.round(px * S.K)}px ${fam === 'd' ? 'Bahnschrift, "Segoe UI", sans-serif' : '"Cascadia Mono", Consolas, monospace'}`;
  function playhead(t) {
    const cyc = HOLD0 + S.dur / 1000 + HOLD1, ph = t % cyc;
    return Math.min(1, Math.max(0, (ph - HOLD0) / (S.dur / 1000)));
  }
  function drawTitle(g, W) {
    const p = S.p; let x = 22; const y = 36;
    g.font = font(16, 'm', '600'); g.textBaseline = 'alphabetic';
    const parts = [['cubic-bezier(', PAL.cream], [fmt(p[0]), PAL.cyan], [', ', PAL.dim], [fmt(p[1]), PAL.cyan], [', ', PAL.dim], [fmt(p[2]), PAL.violet], [', ', PAL.dim], [fmt(p[3]), PAL.violet], [')', PAL.cream]];
    for (const [s, c] of parts) { g.fillStyle = c; g.fillText(s, x, y); x += g.measureText(s).width; }
    const ex = extremes(p[1], p[3]), tag = ex.over > 0.0005 ? pct(ex.over) + ' overshoot' : ex.under > 0.0005 ? pct(ex.under) + ' pull-back' : 'no overshoot';
    g.font = font(12, 'm', '600'); const tw = g.measureText(tag).width + 18, bx = W - 22 - tw;
    if (bx > x + 8) {
      g.fillStyle = ex.over > 0.0005 ? 'rgba(255,176,32,.16)' : 'rgba(255,255,255,.05)'; g.beginPath(); g.roundRect(bx, y - 17, tw, 24, 12); g.fill();
      g.fillStyle = ex.over > 0.0005 ? PAL.amber : ex.under > 0.0005 ? PAL.cyan : PAL.dim; g.fillText(tag, bx + 9, y);
    }
  }
  function drawGrid(g) {
    const { x, y, w, h: ht } = GEO;
    g.save(); g.beginPath(); g.rect(x, y, w, ht); g.clip();
    g.fillStyle = 'rgba(255,176,32,.06)'; g.fillRect(x, y, w, ty(1) - y);
    g.fillStyle = 'rgba(43,196,230,.06)'; g.fillRect(x, ty(0), w, y + ht - ty(0));
    g.lineWidth = 1;
    for (let k = -8; k <= 12; k++) {
      const v = k / 4; if (v < S.lo || v > S.hi) continue;
      g.strokeStyle = k === 0 || k === 4 ? '#3b3b4e' : '#1a1a24'; g.beginPath(); g.moveTo(x, ty(v)); g.lineTo(x + w, ty(v)); g.stroke();
    }
    for (let k = 1; k < 10; k++) { g.strokeStyle = k === 5 ? '#22222e' : '#16161f'; g.beginPath(); g.moveTo(tx(k / 10), y); g.lineTo(tx(k / 10), y + ht); g.stroke(); }
    g.restore();
    g.strokeStyle = PAL.line; g.strokeRect(x + 0.5, y + 0.5, w - 1, ht - 1);
    g.font = font(11, 'm'); g.fillStyle = PAL.dim; g.textAlign = 'right'; g.textBaseline = 'middle';
    for (let k = -2; k <= 4; k++) { const v = k / 2; if (v >= S.lo + 0.05 && v <= S.hi - 0.05) g.fillText(String(v), x - 8, ty(v)); }
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  }
  function drawHandles(g) {
    const p = S.p, pts = [[0, 0, p[0], p[1], PAL.cyan], [1, 1, p[2], p[3], PAL.violet]];
    for (let i = 0; i < 2; i++) {
      const [ax, ay, hx, hy, c] = pts[i], X = tx(hx), Y = ty(hy), on = S.drag === i || S.hover === i;
      g.strokeStyle = c; g.lineWidth = 2; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(tx(ax), ty(ay)); g.lineTo(X, Y); g.stroke(); g.globalAlpha = 1;
      g.fillStyle = PAL.bg; g.lineWidth = 2.5; g.beginPath(); g.arc(X, Y, on ? 11 : 8, 0, 7); g.fill(); g.stroke();
      g.fillStyle = c; g.beginPath(); g.arc(X, Y, on ? 4.5 : 3, 0, 7); g.fill();
      if (on) {
        const s = `${fmt(hx)}, ${fmt(hy)}`; g.font = font(12, 'm', '600'); const w = g.measureText(s).width + 14;
        const bx = Math.min(GEO.x + GEO.w - w, Math.max(GEO.x, X - w / 2)), by = Y < GEO.y + 40 ? Y + 18 : Y - 40;
        g.fillStyle = 'rgba(8,8,12,.9)'; g.beginPath(); g.roundRect(bx, by, w, 24, 6); g.fill(); g.strokeStyle = c; g.lineWidth = 1; g.stroke();
        g.fillStyle = c; g.fillText(s, bx + 7, by + 17);
      }
    }
  }
  function drawCurve(g, u) {
    const grad = g.createLinearGradient(GEO.x, 0, GEO.x + GEO.w, 0); grad.addColorStop(0, PAL.coral); grad.addColorStop(1, PAL.amber);
    g.save(); g.beginPath(); g.rect(GEO.x - 12, GEO.y - 12, GEO.w + 24, GEO.h + 24); g.clip();
    g.strokeStyle = grad; g.lineWidth = 3.5; g.lineJoin = 'round'; g.shadowColor = 'rgba(255,90,54,.55)'; g.shadowBlur = 14; g.beginPath();
    for (let i = 0; i <= SAMPLES; i++) { const X = tx(curveX[i]), Y = ty(curveY[i]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }
    g.stroke(); g.shadowBlur = 0;
    for (let i = 0; i <= GH; i++) { const v = easeAt(S.p, i / GH); g.fillStyle = 'rgba(236,231,222,.75)'; g.beginPath(); g.arc(tx(i / GH), ty(v), 3.2, 0, 7); g.fill(); }
    const v = easeAt(S.p, u), X = tx(u), Y = ty(v);
    g.strokeStyle = 'rgba(236,231,222,.22)'; g.lineWidth = 1; g.setLineDash([3, 5]);
    g.beginPath(); g.moveTo(X, GEO.y + GEO.h); g.lineTo(X, Y); g.lineTo(GEO.x, Y); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(X, Y, 6, 0, 7); g.fill(); g.restore();
  }
  function drawSpeed(g, u) {
    const { x, w, vy: y0, vh } = GEO, z = vy(0);
    g.fillStyle = '#0d0d14'; g.beginPath(); g.roundRect(x, y0 - 6, w, vh + 12, 8); g.fill();
    g.save(); g.beginPath(); g.rect(x, y0 - 6, w, vh + 12); g.clip();
    const grad = g.createLinearGradient(0, vy(S.vhi), 0, z); grad.addColorStop(0, 'rgba(169,147,255,.55)'); grad.addColorStop(1, 'rgba(169,147,255,.05)');
    g.beginPath(); g.moveTo(tx(curveX[0]), z);
    for (let i = 0; i <= SAMPLES; i++) g.lineTo(tx(curveX[i]), vy(curveV[i]));
    g.lineTo(tx(curveX[SAMPLES]), z); g.closePath();
    g.save(); g.clip(); g.fillStyle = grad; g.fillRect(x, y0 - 6, w, z - y0 + 6); g.fillStyle = 'rgba(43,196,230,.3)'; g.fillRect(x, z, w, y0 + vh + 6 - z); g.restore();
    g.strokeStyle = PAL.violet; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i <= SAMPLES; i++) { const X = tx(curveX[i]), Y = vy(curveV[i]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }
    g.stroke();
    g.strokeStyle = '#3b3b4e'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, z); g.lineTo(x + w, z); g.stroke();
    g.setLineDash([4, 5]); g.strokeStyle = 'rgba(236,231,222,.3)'; g.beginPath(); g.moveTo(x, vy(1)); g.lineTo(x + w, vy(1)); g.stroke(); g.setLineDash([]);
    const t = solveT(S.p[0], S.p[2], u), sv = Math.max(-12, Math.min(12, slopeAt(S.p, Math.min(0.999, Math.max(0.001, t)))));
    g.fillStyle = '#fff'; g.beginPath(); g.arc(tx(u), vy(sv), 4.5, 0, 7); g.fill(); g.restore();
    const pk = peak(S.p);
    g.font = font(11, 'm', '600'); g.fillStyle = PAL.violet; g.fillText('SPEED', x + 10, y0 + 12);
    g.textAlign = 'right'; g.fillStyle = PAL.cream; g.fillText(`now ${Math.abs(sv) < 0.05 ? '0.0' : sv.toFixed(1)}x   peak ${pk.v.toFixed(1)}x avg`, x + w - 10, y0 + 12);
    g.fillStyle = PAL.dim; g.fillText('avg', x - 6, vy(1) + 4); g.textAlign = 'left';
    g.font = font(11, 'm'); g.fillStyle = PAL.dim;
    g.fillText('0', x, GEO.vy + vh + 26); g.textAlign = 'center'; g.fillText(`${S.dur / 2} ms`, x + w / 2, GEO.vy + vh + 26);
    g.textAlign = 'right'; g.fillText(`${S.dur} ms`, x + w, GEO.vy + vh + 26); g.textAlign = 'left';
  }
  addDemo(cvG, (n, cw) => { S.K = Math.min(1.45, Math.max(1, 470 / cw)); return [520, 560]; }, (g, t, W, H) => {
    step(performance.now());
    g.fillStyle = PAL.bg; g.fillRect(0, 0, W, H);
    const u = playhead(t);
    drawTitle(g, W); drawGrid(g); drawCurve(g, u); drawHandles(g); drawSpeed(g, u);
  });

  function lane(g, i, W, name, color, read) {
    const y0 = 54 + i * 168;
    if (i) { g.strokeStyle = '#1a1a24'; g.lineWidth = 1; g.beginPath(); g.moveTo(20, y0); g.lineTo(W - 20, y0); g.stroke(); }
    g.font = font(15, 'd', '700'); g.fillStyle = color; g.fillText(name, 22, y0 + 28);
    g.font = font(12, 'm'); g.fillStyle = PAL.cream; g.textAlign = 'right'; g.fillText(read, W - 22, y0 + 28); g.textAlign = 'left';
    return y0;
  }
  function laneMove(g, W, u, v, sv) {
    const y0 = lane(g, 0, W, 'Position', PAL.coral, `translateX ${(v * 100).toFixed(1)}%`), A = 70, B = W - 130, cy = y0 + 96, X = q => A + q * (B - A);
    g.save(); g.beginPath(); g.rect(10, y0 + 36, W - 20, 130); g.clip();
    g.strokeStyle = '#2a2a38'; g.lineWidth = 2; g.beginPath(); g.moveTo(24, cy + 34); g.lineTo(W - 24, cy + 34); g.stroke();
    g.setLineDash([3, 5]); g.strokeStyle = '#3b3b4e'; g.lineWidth = 1;
    for (const q of [0, 1]) { g.beginPath(); g.moveTo(X(q), cy - 34); g.lineTo(X(q), cy + 42); g.stroke(); }
    g.setLineDash([]); g.font = font(11, 'm'); g.fillStyle = PAL.dim; g.textAlign = 'center'; g.fillText('from', X(0), cy + 60); g.fillText('to', X(1), cy + 60); g.textAlign = 'left';
    for (let i = 0; i <= GH; i++) {
      const q = easeAt(S.p, i / GH), x = X(q);
      g.strokeStyle = 'rgba(255,90,54,.5)'; g.fillStyle = 'rgba(255,90,54,.07)'; g.lineWidth = 1.5;
      g.beginPath(); g.roundRect(x - 17, cy - 17, 34, 34, 8); g.fill(); g.stroke();
      g.fillStyle = PAL.coral; g.fillRect(x - 1, cy + 29, 2, 10);
    }
    const run = u > 0 && u < 1, px = run ? Math.abs(sv) * (B - A) * 16.7 / S.dur : 0, st = 1 + Math.min(0.55, px / 70), x = X(v);
    if (px > 2) { const tr = g.createLinearGradient(x - Math.sign(sv) * px * 2.4, 0, x, 0); tr.addColorStop(0, 'rgba(255,90,54,0)'); tr.addColorStop(1, 'rgba(255,90,54,.45)'); g.fillStyle = tr; g.fillRect(Math.min(x, x - Math.sign(sv) * px * 2.4), cy - 12, px * 2.4, 24); }
    g.shadowColor = 'rgba(255,90,54,.6)'; g.shadowBlur = 18; g.fillStyle = PAL.coral;
    g.beginPath(); g.roundRect(x - 21 * st, cy - 21 / Math.sqrt(st), 42 * st, 42 / Math.sqrt(st), 10); g.fill(); g.shadowBlur = 0; g.restore();
  }
  function film(g, y0, W, u, draw) {
    const x0 = 170, cw = (W - 20 - x0) / (GH + 1), cy = y0 + 98;
    for (let i = 0; i <= GH; i++) {
      const cx = x0 + cw * (i + 0.5), q = easeAt(S.p, i / GH);
      g.fillStyle = '#101018'; g.strokeStyle = '#22222e'; g.lineWidth = 1; g.beginPath(); g.roundRect(cx - cw / 2 + 2, cy - 30, cw - 4, 60, 6); g.fill(); g.stroke();
      draw(cx, cy, Math.min(cw - 10, 30), q);
      if (q > 1.0005 || q < -0.0005) { g.fillStyle = PAL.amber; g.beginPath(); g.moveTo(cx - 4, cy - 30); g.lineTo(cx + 4, cy - 30); g.lineTo(cx, cy - 24); g.fill(); }
    }
    const px = x0 + (W - 20 - x0) * (u * GH + 0.5) / (GH + 1);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, cy - 38); g.lineTo(px, cy + 38); g.stroke();
    return { x0, cw, cy };
  }
  function laneScale(g, W, u, v) {
    const y0 = lane(g, 1, W, 'Scale', PAL.amber, `scale ${v.toFixed(3)}`), s = Math.max(0, v), cy = y0 + 98;
    g.setLineDash([4, 4]); g.strokeStyle = 'rgba(255,176,32,.45)'; g.lineWidth = 1.5; g.strokeRect(85 - 34, cy - 34, 68, 68); g.setLineDash([]);
    g.fillStyle = PAL.amber; g.shadowColor = 'rgba(255,176,32,.5)'; g.shadowBlur = 16; g.beginPath(); g.roundRect(85 - 34 * s, cy - 34 * s, 68 * s, 68 * s, 12 * s); g.fill(); g.shadowBlur = 0;
    film(g, y0, W, u, (cx, ccy, m, q) => {
      const k = Math.max(0, q) * m * 0.8;
      g.setLineDash([2, 3]); g.strokeStyle = 'rgba(255,176,32,.35)'; g.lineWidth = 1; g.strokeRect(cx - m * 0.4, ccy - m * 0.4, m * 0.8, m * 0.8); g.setLineDash([]);
      g.fillStyle = PAL.amber; g.beginPath(); g.roundRect(cx - k / 2, ccy - k / 2, k, k, k * 0.18); g.fill();
    });
  }
  function checker(g, cx, cy, r, n) {
    const s = r * 2 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#1c1c26' : '#2a2a36'; g.fillRect(cx - r + i * s, cy - r + j * s, s, s); }
  }
  function laneFade(g, W, u, v) {
    const y0 = lane(g, 2, W, 'Opacity', PAL.green, `opacity ${Math.min(1, Math.max(0, v)).toFixed(3)}${v > 1.0005 || v < -0.0005 ? ' (clipped)' : ''}`), cy = y0 + 98;
    g.save(); g.beginPath(); g.roundRect(85 - 34, cy - 34, 68, 68, 12); g.clip(); checker(g, 85, cy, 34, 6);
    g.globalAlpha = Math.min(1, Math.max(0, v)); g.fillStyle = PAL.green; g.fillRect(85 - 34, cy - 34, 68, 68); g.restore(); g.globalAlpha = 1;
    const f = film(g, y0, W, u, (cx, ccy, m, q) => {
      checker(g, cx, ccy, m * 0.4, 4); g.globalAlpha = Math.min(1, Math.max(0, q)); g.fillStyle = PAL.green; g.fillRect(cx - m * 0.4, ccy - m * 0.4, m * 0.8, m * 0.8); g.globalAlpha = 1;
    });
    g.font = font(11, 'm'); g.fillStyle = PAL.dim; g.textAlign = 'center';
    g.fillText('0', f.x0 + f.cw / 2, f.cy + 50); g.fillText(`${S.dur} ms`, f.x0 + f.cw * (GH + 0.5) - 6, f.cy + 50); g.textAlign = 'left';
  }
  addDemo(cvP, () => [520, 560], (g, t, W, H) => {
    step(performance.now());
    g.fillStyle = PAL.bg; g.fillRect(0, 0, W, H);
    const u = playhead(t), v = easeAt(S.p, u), sv = slopeAt(S.p, Math.min(0.999, Math.max(0.001, solveT(S.p[0], S.p[2], u))));
    g.font = font(12, 'm', '600'); g.fillStyle = PAL.dim; g.fillText(`GHOSTS EVERY ${+(S.dur / GH).toFixed(1)} MS`, 22, 30);
    g.textAlign = 'right'; g.fillStyle = PAL.cream; g.fillText(`${Math.round(u * S.dur)} / ${S.dur} ms`, W - 22, 30); g.textAlign = 'left';
    g.fillStyle = '#1a1a24'; g.fillRect(22, 40, W - 44, 3); g.fillStyle = PAL.cream; g.fillRect(22, 40, (W - 44) * u, 3);
    laneMove(g, W, u, v, sv); laneScale(g, W, u, v); laneFade(g, W, u, v);
  });

  function toDesign(e) { const r = cvG.getBoundingClientRect(); return [(e.clientX - r.left) * 520 / r.width, (e.clientY - r.top) * 560 / r.height]; }
  function nearest(e) {
    const [x, y] = toDesign(e), reach = e.pointerType === 'touch' ? 40 : 24; let best = -1, bd = reach;
    for (let i = 0; i < 2; i++) { const d = Math.hypot(tx(S.p[i * 2]) - x, ty(S.p[i * 2 + 1]) - y); if (d < bd) { bd = d; best = i; } }
    return best;
  }
  cvG.addEventListener('pointerdown', e => { const i = nearest(e); if (i < 0) return; S.drag = i; S.m0 = -1; S.p = S.to.slice(); cvG.setPointerCapture(e.pointerId); e.preventDefault(); });
  cvG.addEventListener('pointermove', e => {
    if (S.drag < 0) { S.hover = nearest(e); cvG.style.cursor = S.hover >= 0 ? 'grab' : 'default'; return; }
    const [x, y] = toDesign(e), q = S.to.slice(), snap = v => Math.round(v * 100) / 100;
    q[S.drag * 2] = snap((x - GEO.x) / GEO.w); q[S.drag * 2 + 1] = snap(S.lo + (GEO.y + GEO.h - y) / GEO.h * (S.hi - S.lo));
    cvG.style.cursor = 'grabbing'; setCurve(q, false);
  });
  const end = () => { S.drag = -1; cvG.style.cursor = 'default'; };
  cvG.addEventListener('pointerup', end); cvG.addEventListener('pointercancel', end); cvG.addEventListener('pointerleave', () => { if (S.drag < 0) S.hover = -1; });
  setCurve(S.to, false);
});
