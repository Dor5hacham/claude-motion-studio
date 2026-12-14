/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

/* Motion workbench: spring designer that turns stiffness, damping and mass, or duration and bounce, into a CSS linear() easing, a Motion config and a prompt. */
whenShown(document.getElementById('wb-spring'), () => {
  const TOL = 0.001, FIT_TOL = 0.0018, CAP = 10, MAXN = 6000, HOLD = 1.6, FADE = 0.25, GAP = 0.3, PEAK_MIN = 0.005, CRIT_U = 9.2335;
  const TAU = Math.PI * 2;
  const P = new Float64Array(MAXN + 1);
  const rnd = (x, d) => Math.round(x * d) / d;
  const num = (x, d) => String(+x.toFixed(d));

  function spring(k, c, m, v) {
    const w = Math.sqrt(k / m), z = c / (2 * Math.sqrt(k * m));
    const s = { k, c, m, v, w, z, wd: 0, a: 0, b: 0, r1: 0, r2: 0 };
    if (z < 1) { s.wd = w * Math.sqrt(1 - z * z); s.b = (v - z * w) / s.wd; }
    else if (z > 1) { const q = w * Math.sqrt(z * z - 1); s.r1 = -z * w + q; s.r2 = -z * w - q; s.a = (v + s.r2) / (s.r1 - s.r2); s.b = -1 - s.a; }
    else s.b = v - w;
    return s;
  }

  function pos(s, t) {
    if (s.z < 1) return 1 + Math.exp(-s.z * s.w * t) * (s.b * Math.sin(s.wd * t) - Math.cos(s.wd * t));
    if (s.z > 1) return 1 + s.a * Math.exp(s.r1 * t) + s.b * Math.exp(s.r2 * t);
    return 1 + (s.b * t - 1) * Math.exp(-s.w * t);
  }

  function settle(s) {
    const h = Math.min(0.001, TAU / s.w / 80), n = Math.ceil(CAP / h);
    let last = 0;
    for (let i = 0; i <= n; i++) if (Math.abs(pos(s, i * h) - 1) > TOL) last = i * h;
    let lo = last, hi = last + h;
    for (let i = 0; i < 48; i++) { const mid = (lo + hi) / 2; if (Math.abs(pos(s, mid) - 1) > TOL) lo = mid; else hi = mid; }
    return { T: Math.min(hi, CAP), capped: hi > CAP };
  }

  function vx(i, n) { return i === 0 ? 0 : i === n ? 1 : rnd(i / n, 1e4); }
  const FIT = { s: spring(1, 2, 1, 0), T: 1 };
  function vy(i, n) { return i === 0 ? 0 : i === n ? 1 : rnd(pos(FIT.s, vx(i, n) * FIT.T), 1e4); }

  function fits(a, b, n) {
    const pa = vx(a, n), va = vy(a, n), pb = vx(b, n), vb = vy(b, n);
    for (let i = a; i <= b; i++) if (Math.abs(va + (vb - va) * (i / n - pa) / (pb - pa) - P[i]) > FIT_TOL) return false;
    return true;
  }

  function reach(a, n) {
    let ok = a + 1, bad = n + 1;
    for (let i = 1; i < 16; i++) {
      const b = Math.min(n, a + (1 << i));
      if (!fits(a, b, n)) { bad = b; break; }
      ok = b; if (b === n) return n;
    }
    for (let i = 0; i < 16 && bad - ok > 1; i++) { const mid = (ok + bad) >> 1; if (fits(a, mid, n)) ok = mid; else bad = mid; }
    return ok;
  }

  function easing(s, T) {
    const n = Math.min(MAXN, Math.max(600, Math.ceil(T * s.w * 40)));
    for (let i = 0; i <= n; i++) P[i] = pos(s, i / n * T);
    FIT.s = s; FIT.T = T;
    const at = [0];
    let a = 0;
    for (let i = 0; i < n && a < n; i++) { a = reach(a, n); at.push(a); }
    const parts = at.map(i => i === 0 ? '0' : i === n ? '1' : `${num(vy(i, n), 4)} ${num(vx(i, n) * 100, 2)}%`);
    let err = 0;
    for (let j = 1; j < at.length; j++) {
      const a0 = at[j - 1], b0 = at[j], pa = vx(a0, n), va = vy(a0, n), pb = vx(b0, n), vb = vy(b0, n);
      for (let i = a0; i <= b0; i++) err = Math.max(err, Math.abs(va + (vb - va) * (i / n - pa) / (pb - pa) - P[i]));
    }
    return { css: `linear(${parts.join(', ')})`, n, at, px: at.map(i => vx(i, n) * T), py: at.map(i => vy(i, n)), err };
  }

  function analyse(n, T) {
    let hi = 1, lo = 0, cnt = 0, tp = -1, xp = 1, crossed = false;
    for (let i = 1; i < n; i++) {
      const y0 = P[i - 1] - 1, y1 = P[i] - 1, y2 = P[i + 1] - 1;
      if (y1 >= 0) crossed = true;
      const ext = (y1 > y0 && y1 >= y2) || (y1 < y0 && y1 <= y2);
      if (crossed && ext && Math.abs(y1) > PEAK_MIN) { cnt++; if (tp < 0 && y1 > 0) { tp = i / n * T; xp = P[i]; } }
      hi = Math.max(hi, P[i]); lo = Math.min(lo, P[i]);
    }
    return { hi, lo, cnt, tp, xp };
  }

  function design(k, c, m, v) {
    const s = spring(k, c, m, v), se = settle(s), Tms = Math.ceil(se.T * 1000), T = Tms / 1000;
    const e = easing(s, T), an = analyse(e.n, T);
    return { s, T, Tms, capped: se.capped, e, an };
  }

  function perceptual(d, b, m) {
    const z = b >= 0 ? 1 - b : 1 / (1 + b);
    return { k: rnd((TAU / d) ** 2 * m, 100), c: rnd(4 * Math.PI * m * z / d, 100) };
  }

  function physical(k, c, m) {
    const z = c / (2 * Math.sqrt(k * m));
    return { d: TAU * Math.sqrt(m / k), z, b: z <= 1 ? 1 - z : 1 / z - 1 };
  }

  function fromHandle(t, x, m) {
    const o = x - 1;
    let w = CRIT_U / t, z = 1;
    if (o >= 2 * PEAK_MIN) { const l = Math.log(Math.min(o, 0.9)); z = -l / Math.sqrt(Math.PI * Math.PI + l * l); w = Math.PI / t / Math.sqrt(1 - z * z); }
    return { k: rnd(w * w * m, 100), c: rnd(2 * z * w * m, 100) };
  }

  const root = document.getElementById('wb-spring');
  if (!root) return;

  const DEFS = [
    { key: 'k', label: 'Stiffness', min: 10, max: 1000, step: 1, dec: 2, unit: '', mode: 'phys' },
    { key: 'c', label: 'Damping', min: 1, max: 100, step: 0.5, dec: 2, unit: '', mode: 'phys' },
    { key: 'd', label: 'Duration', min: 0.15, max: 2, step: 0.01, dec: 2, unit: ' s', mode: 'perc' },
    { key: 'b', label: 'Bounce', min: -0.6, max: 0.9, step: 0.01, dec: 2, unit: '', mode: 'perc' },
    { key: 'm', label: 'Mass', min: 0.1, max: 5, step: 0.1, dec: 2, unit: '', mode: '' },
    { key: 'v', label: 'Initial velocity', min: -10, max: 10, step: 0.5, dec: 2, unit: ' /s', mode: '' },
  ];
  /** @type {[string, number, number][]} */
  const PRESETS = [['Smooth', 0.5, 0], ['Snappy', 0.32, 0.12], ['Bouncy', 0.55, 0.38], ['Wobbly', 0.8, 0.62]];
  const st = { mode: 'phys', k: 260, c: 20, m: 1, v: 0, d: 0, b: 0, drag: false, dragged: false };
  let R = design(st.k, st.c, st.m, st.v);
  const COL = { bg: '#09090e', ink: '#ece7de', dim: '#8d8894', faint: '#2a2a38', coral: '#ff5a36', amber: '#ffb020', cyan: '#2bc4e6', violet: '#7a5cff' };
  const DISPLAY = 'Bahnschrift, "Segoe UI", sans-serif', MONO = '"Cascadia Mono", Consolas, monospace', UI = '"Segoe UI", system-ui, sans-serif';

  root.classList.add('wb-spring');
  root.innerHTML = `<div class="head"><h3>Spring designer</h3><p class="dim">A spring has no duration, only physics: stiffness pulls toward the target, damping brakes, mass resists. Shape it with the sliders, a preset, or by dragging the first bounce on the graph, then copy it as a CSS <code>linear()</code> easing, a Motion config or a prompt. Velocity is in move lengths per second; positive points at the target.</p>
    <div class="btns wb-spring-modes"><button data-mode="phys" class="on">Stiffness and damping</button><button data-mode="perc">Duration and bounce</button><span class="wb-spring-sep"></span><span class="wb-spring-presets"></span><button class="wb-spring-replay">Replay</button></div></div>
    <div class="wb-spring-ctl"></div><p class="wb-spring-math"></p>
    <div class="stage"><div class="wb-spring-view"><canvas id="wb-spring-curve" width="640" height="380"></canvas><canvas id="wb-spring-drop" width="360" height="380"></canvas></div></div>
    <div class="foot"><div class="wb-spring-out">
      <div class="wb-spring-box full wb-spring-css"><div class="wb-spring-bar"><span>CSS: linear() sampled from the spring</span><button class="wb-spring-copy">Copy</button></div><pre></pre></div>
      <div class="wb-spring-box wb-spring-motion"><div class="wb-spring-bar"><span>Motion / Framer Motion</span><button class="wb-spring-copy">Copy</button></div><pre></pre><p class="wb-spring-note"></p></div>
      <div class="wb-spring-box wb-spring-say"><div class="wb-spring-bar"><span>Prompt</span><button class="wb-spring-copy">Copy</button></div><pre></pre></div></div></div>`;
  const q = sel => /** @type {HTMLElement} */ (root.querySelector(sel));
  const ctl = q('.wb-spring-ctl'), mathEl = q('.wb-spring-math'), cssEl = q('.wb-spring-css pre'), motEl = q('.wb-spring-motion pre');
  const noteEl = q('.wb-spring-note'), sayEl = q('.wb-spring-say pre');
  /** @type {Record<string, {row: HTMLElement, input: HTMLInputElement, val: HTMLElement}>} */
  const rows = {};

  function buildRows() {
    for (const d of DEFS) {
      const row = document.createElement('label'); row.className = 'wb-spring-row';
      row.innerHTML = `<span>${d.label}</span><input type="range" min="${d.min}" max="${d.max}" step="${d.step}"><b></b>`;
      const input = /** @type {HTMLInputElement} */ (row.querySelector('input')), val = /** @type {HTMLElement} */ (row.querySelector('b'));
      input.addEventListener('input', () => onSlider(d.key, Number(input.value)));
      input.addEventListener('change', replay);
      rows[d.key] = { row, input, val }; ctl.appendChild(row);
    }
    const pre = q('.wb-spring-presets');
    for (const [name, d, b] of PRESETS) {
      const btn = document.createElement('button'); btn.textContent = name;
      btn.onclick = () => { st.d = d; st.b = b; Object.assign(st, perceptual(st.d, st.b, st.m)); update(); replay(); };
      pre.appendChild(btn);
    }
  }

  function onSlider(key, value) {
    st[key] = value;
    if (key === 'd' || key === 'b' || (key === 'm' && st.mode === 'perc')) Object.assign(st, perceptual(st.d, st.b, st.m));
    if (key !== 'd' && key !== 'b') { const ph = physical(st.k, st.c, st.m); if (key !== 'm' || st.mode === 'phys') { st.d = ph.d; st.b = ph.b; } }
    update();
  }

  function syncRows() {
    for (const d of DEFS) {
      const r = rows[d.key];
      r.row.hidden = d.mode !== '' && d.mode !== st.mode;
      if (document.activeElement !== r.input) r.input.value = String(st[d.key]);
      r.val.textContent = num(st[d.key], d.dec) + d.unit;
    }
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', /** @type {HTMLElement} */ (b).dataset.mode === st.mode));
  }

  function mathText(z) {
    const f = x => num(x, 2), k = f(st.k), c = f(st.c), m = f(st.m);
    if (st.mode === 'phys') {
      return `Damping ratio ζ = damping / (2√(stiffness × mass)) = ${c} / (2√(${k} × ${m})) = ${num(z, 3)}. Under 1 it bounces, 1 is critical, over 1 it creeps in. ` +
        `As duration and bounce: duration = 2π√(mass / stiffness) = ${num(st.d, 3)} s, bounce = ${z <= 1 ? '1 - ζ' : '1/ζ - 1'} = ${num(st.b, 3)}.`;
    }
    const dmp = st.b >= 0 ? `4π × mass × (1 - bounce) / duration = 4π × ${m} × ${f(1 - st.b)} / ${f(st.d)}` : `4π × mass / (duration × (1 + bounce)) = 4π × ${m} / (${f(st.d)} × ${f(1 + st.b)})`;
    return `Stiffness = (2π / duration)² × mass = (2π / ${f(st.d)})² × ${m} = ${k}. Damping = ${dmp} = ${c}. ` +
      'Duration is the period of one bounce and bounce 0 is critical damping, as in SwiftUI Spring(duration:bounce:); a negative bounce is overdamped.';
  }

  function outputs() {
    const s = R.s, an = R.an, f = x => num(x, 2);
    cssEl.textContent = `transition: transform ${R.Tms}ms ${R.e.css};${R.capped ? ' /* cut at 10 s: add damping */' : ''}`;
    const vel = st.v ? `, velocity: ${f(st.v)} * distance` : '';
    motEl.textContent = `{ type: "spring", stiffness: ${f(st.k)}, damping: ${f(st.c)}, mass: ${f(st.m)}${vel} }`;
    noteEl.textContent = st.v ? 'distance is the length of the move in the units you animate (px for x and y); flip the sign when the value goes down.' : '';
    const over = an.hi - 1 > TOL ? `overshoots ${num((an.hi - 1) * 100, 1)}% and swings ${an.cnt} ${an.cnt === 1 ? 'time' : 'times'}` : 'has no overshoot';
    const v = st.v ? `, starting at ${f(st.v)} move lengths per second toward the target` : '';
    const end = R.capped ? 'takes more than 10 s to settle, so add damping' : `settles within 0.1% in ${R.Tms} ms`;
    sayEl.textContent = `Bring the card in with a spring: stiffness ${f(st.k)}, damping ${f(st.c)}, mass ${f(st.m)}${v}. Damping ratio ${num(s.z, 2)}; it ${over} and ${end}.`;
  }

  function update() {
    R = design(st.k, st.c, st.m, st.v);
    syncRows(); mathEl.textContent = mathText(R.s.z); outputs();
  }

  /** @param {HTMLButtonElement} b @param {() => string} get */
  function copier(b, get) {
    b.onclick = () => navigator.clipboard.writeText(get()).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1200); }, () => { b.textContent = 'Copy failed'; });
  }

  const cvG = /** @type {HTMLCanvasElement} */ (document.getElementById('wb-spring-curve'));
  const cvP = /** @type {HTMLCanvasElement} */ (document.getElementById('wb-spring-drop'));
  const stacked = () => matchMedia('(max-width: 700px)').matches;
  const vw = { t: 1, lo: -0.1, hi: 1.3, last: 0, init: false };
  const G = { W: 640, x0: 0, x1: 1, y0: 0, y1: 1 };
  const cycle = () => R.T + HOLD + FADE + GAP;
  const X = t => G.x0 + t / vw.t * (G.x1 - G.x0);
  const Y = v => G.y1 - (v - vw.lo) / (vw.hi - vw.lo) * (G.y1 - G.y0);

  function aim(t) {
    const dt = Math.min(0.1, Math.max(0, t - vw.last)); vw.last = t;
    if (st.drag) return;
    const tt = Math.max(0.2, R.T * 1.08), lo = Math.min(0, R.an.lo) - 0.12, hi = Math.max(1, R.an.hi) + 0.16;
    const a = vw.init && !guideMotionOff() ? 1 - Math.exp(-dt * 8) : 1; vw.init = true;
    vw.t += (tt - vw.t) * a; vw.lo += (lo - vw.lo) * a; vw.hi += (hi - vw.hi) * a;
  }

  function ticks(g, fs) {
    const steps = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2], span = vw.t;
    let step = 2;
    for (const s of steps) if (span / s <= 6) { step = s; break; }
    g.font = `${fs}px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'top';
    for (let i = 0; i <= 40 && i * step <= span; i++) {
      const x = X(i * step);
      g.fillStyle = COL.faint; g.fillRect(x, G.y0, 1, G.y1 - G.y0);
      g.fillStyle = COL.dim; g.fillText(i === 0 ? '0' : String(Math.round(i * step * 1000)), x, G.y1 + 8);
    }
    g.textAlign = 'right'; g.textBaseline = 'middle';
    for (const v of [0, 1]) {
      g.strokeStyle = v ? 'rgba(255,176,32,0.45)' : '#3a3a4c'; g.setLineDash(v ? [5, 5] : []); g.lineWidth = 1;
      g.beginPath(); g.moveTo(G.x0, Y(v)); g.lineTo(G.x1, Y(v)); g.stroke();
      g.fillStyle = v ? COL.amber : COL.dim; g.fillText(v ? 'target' : 'start', G.x0 - 8, Y(v));
    }
    g.setLineDash([]);
  }

  function curvePath(g, t1) {
    const n = 240;
    g.beginPath();
    for (let i = 0; i <= n; i++) { const t = t1 * i / n, x = X(t), y = Y(pos(R.s, Math.min(t, R.T))); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  }

  function curve(g, tc) {
    g.save(); g.beginPath(); g.rect(G.x0, 0, G.x1 - G.x0, Y(1)); g.clip();
    curvePath(g, vw.t); g.lineTo(G.x1, Y(1)); g.lineTo(G.x0, Y(1)); g.closePath();
    g.fillStyle = 'rgba(255,176,32,0.13)'; g.fill(); g.restore();
    g.lineJoin = 'round'; g.lineCap = 'round';
    curvePath(g, vw.t); g.strokeStyle = '#3d3a48'; g.lineWidth = 2.5; g.stroke();
    const tp = Math.min(tc, vw.t);
    if (tp > 0) {
      const gr = g.createLinearGradient(G.x0, 0, G.x1, 0); gr.addColorStop(0, COL.coral); gr.addColorStop(1, COL.amber);
      curvePath(g, tp); g.strokeStyle = gr; g.lineWidth = 3.5; g.stroke();
    }
    g.fillStyle = COL.cyan;
    const px = R.e.px, py = R.e.py;
    for (let i = 0; i < px.length && i < 400; i++) { g.beginPath(); g.arc(X(px[i]), Y(py[i]), 2.6, 0, TAU); g.fill(); }
    if (tc < R.T) {
      const x = X(tc), y = Y(pos(R.s, tc));
      g.fillStyle = 'rgba(236,231,222,0.18)'; g.fillRect(x - 0.5, G.y0, 1, G.y1 - G.y0);
      g.fillStyle = COL.ink; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill();
    }
  }

  function marks(g, t, fs) {
    const xs = X(R.T);
    g.strokeStyle = COL.amber; g.lineWidth = 1.5; g.setLineDash([3, 4]);
    g.beginPath(); g.moveTo(xs, G.y0 - 4); g.lineTo(xs, G.y1); g.stroke(); g.setLineDash([]);
    const hx = R.an.tp >= 0 ? X(R.an.tp) : xs, hy = R.an.tp >= 0 ? Y(R.an.xp) : Y(1);
    const pulse = (t * 0.9) % 1;
    g.strokeStyle = `rgba(255,90,54,${(1 - pulse) * 0.7})`; g.lineWidth = 2;
    g.beginPath(); g.arc(hx, hy, 9 + pulse * 14, 0, TAU); g.stroke();
    g.fillStyle = st.drag ? COL.amber : COL.coral; g.strokeStyle = COL.ink; g.lineWidth = 2.5;
    g.beginPath(); g.arc(hx, hy, 8, 0, TAU); g.fill(); g.stroke();
    if (!st.dragged) {
      g.font = `600 ${fs}px ${MONO}`; g.fillStyle = COL.ink; g.textAlign = hx > G.x1 - 90 ? 'right' : 'left'; g.textBaseline = 'bottom';
      g.fillText('drag me', hx + (g.textAlign === 'right' ? -14 : 14), hy - 10);
    }
  }

  function header(g, W, H, fs, phone) {
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.font = `600 ${fs}px ${DISPLAY}`; g.fillStyle = COL.dim; g.fillText('RESPONSE  x(t)', G.x0 - (phone ? 30 : 40), 26);
    const an = R.an, over = an.hi - 1 > TOL ? `overshoot ${num((an.hi - 1) * 100, 1)}%` : 'no overshoot';
    g.font = `${fs}px ${MONO}`; g.fillStyle = COL.ink;
    g.fillText(`ζ ${num(R.s.z, 2)}   ${over}   ${an.cnt} ${an.cnt === 1 ? 'swing' : 'swings'}`, G.x0 - (phone ? 30 : 40), phone ? 66 : 48);
    g.textAlign = 'right';
    g.font = `600 ${Math.round(fs * 1.9)}px ${DISPLAY}`; g.fillStyle = COL.amber;
    g.fillText(R.capped ? '> 10 s' : `${R.Tms} ms`, W - 22, 34);
    g.font = `${fs - 1}px ${UI}`; g.fillStyle = COL.dim; g.fillText('settles within 0.1%', W - 22, phone ? 46 : 52);
    g.textAlign = 'left'; g.font = `${fs - 1}px ${MONO}`; g.fillStyle = COL.cyan;
    g.fillText(`● linear(): ${R.e.px.length} points, max error ${num(R.e.err, 4)}`, G.x0 - (phone ? 30 : 40), H - 12);
    g.textAlign = 'right'; g.fillStyle = COL.dim; g.fillText('ms', W - 22, H - 12);
  }

  function drawGraph(g, t, W, H) {
    const phone = W < 600, fs = phone ? 14 : 13;
    aim(t);
    G.W = W; G.x0 = phone ? 64 : 76; G.x1 = W - 26; G.y0 = phone ? 92 : 74; G.y1 = H - 54;
    g.fillStyle = COL.bg; g.fillRect(0, 0, W, H);
    const tc = st.drag ? 1e9 : t % cycle();
    ticks(g, fs - 1); curve(g, tc); marks(g, t, fs - 1); header(g, W, H, fs, phone);
  }

  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

  function scene(g, W, H, cy, cw, ch, push) {
    g.fillStyle = COL.bg; g.fillRect(0, 0, W, H);
    const bgr = g.createRadialGradient(W / 2, cy, 10, W / 2, cy, W * 0.8);
    bgr.addColorStop(0, 'rgba(122,92,255,0.10)'); bgr.addColorStop(1, 'rgba(122,92,255,0)');
    g.fillStyle = bgr; g.fillRect(0, 0, W, H);
    const x = (W - cw) / 2;
    for (let i = 0; i < 2; i++) {
      const y = cy + ch + 14 + i * 50 + push * (1 - i * 0.08);
      if (y + 40 > H - 50) break;
      g.fillStyle = '#15151f'; rr(g, x, y, cw, 40, 10); g.fill();
      g.fillStyle = '#242432'; g.beginPath(); g.arc(x + 22, y + 20, 9, 0, TAU); g.fill();
      g.fillRect(x + 40, y + 13, cw * 0.42, 6); g.fillRect(x + 40, y + 24, cw * 0.26, 5);
    }
    g.font = `600 13px ${DISPLAY}`; g.fillStyle = COL.dim; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText('NOTIFICATIONS', x, 30);
    g.fillStyle = COL.faint; g.fillRect(x, 40, cw, 1);
  }

  function card(g, x, y, w, h, alpha) {
    g.globalAlpha = alpha;
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
    g.fillStyle = '#1d1d29'; rr(g, x, y, w, h, 14); g.fill();
    g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
    g.strokeStyle = 'rgba(236,231,222,0.08)'; g.lineWidth = 1; g.stroke();
    const acc = g.createLinearGradient(0, y, 0, y + h); acc.addColorStop(0, COL.coral); acc.addColorStop(1, COL.amber);
    g.fillStyle = acc; rr(g, x, y + 14, 4, h - 28, 2); g.fill();
    const av = g.createLinearGradient(x + 18, y + 22, x + 58, y + 62); av.addColorStop(0, COL.violet); av.addColorStop(1, COL.cyan);
    g.fillStyle = av; g.beginPath(); g.arc(x + 40, y + h / 2, 19, 0, TAU); g.fill();
    g.fillStyle = COL.ink; g.font = `700 13px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MS', x + 40, y + h / 2 + 1);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.font = `600 17px ${DISPLAY}`; g.fillText('Spring settled', x + 70, y + h / 2 - 4);
    g.font = `13px ${UI}`; g.fillStyle = COL.dim;
    g.fillText(R.capped ? 'over 10 s, add damping' : `${R.Tms} ms, ζ ${num(R.s.z, 2)}`, x + 70, y + h / 2 + 16);
    g.font = `11px ${MONO}`; g.textAlign = 'right'; g.fillText('now', x + w - 14, y + 22);
    g.globalAlpha = 1;
  }

  function drawDrop(g, t, W, H) {
    const cw = Math.min(280, W - 64), ch = 84, cy = Math.round(H * (H < 340 ? 0.36 : 0.34)), D = cy + ch + 24;
    const tc = st.drag ? R.T : t % cycle(), ts = Math.min(tc, R.T), x = pos(R.s, ts);
    scene(g, W, H, cy, cw, ch, Math.max(0, x - 1) * D * 0.9);
    const left = (W - cw) / 2, fadeAt = R.T + HOLD, fade = tc > fadeAt ? Math.max(0, 1 - (tc - fadeAt) / FADE) : 1;
    const near = clamp01(1 - Math.abs(x - 1) * 6);
    g.strokeStyle = `rgba(255,176,32,${0.15 + 0.5 * (1 - near) * fade})`; g.setLineDash([6, 6]); g.lineWidth = 1.5;
    rr(g, left, cy, cw, ch, 14); g.stroke(); g.setLineDash([]);
    const vel = (pos(R.s, ts + 0.004) - pos(R.s, Math.max(0, ts - 0.004))) / 0.008 * (tc < R.T ? 1 : 0);
    for (let i = 3; i >= 1; i--) {
      const te = Math.max(0, ts - i * 0.014), ye = cy - (1 - pos(R.s, te)) * D, a = Math.min(0.16, Math.abs(vel) * 0.012) / i;
      if (a > 0.01) { g.fillStyle = `rgba(255,90,54,${a})`; rr(g, left, ye, cw, ch, 14); g.fill(); }
    }
    const yc = cy - (1 - x) * D - (1 - fade) * 18;
    card(g, left, yc, cw, ch, fade);
    g.fillStyle = COL.faint; g.fillRect(left, H - 40, cw, 3);
    const bar = g.createLinearGradient(left, 0, left + cw, 0); bar.addColorStop(0, COL.coral); bar.addColorStop(1, COL.amber);
    g.fillStyle = bar; g.fillRect(left, H - 40, cw * ts / R.T, 3);
    g.beginPath(); g.arc(left + cw * ts / R.T, H - 38.5, 4, 0, TAU); g.fill();
    g.font = `12px ${MONO}`; g.fillStyle = COL.dim; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText(`t ${num(ts, 3)} s   x ${x.toFixed(3)}   v ${vel.toFixed(2)}/s`, left, H - 14);
  }

  function pointer(e) {
    const r = cvG.getBoundingClientRect();
    return [(e.clientX - r.left) * G.W / r.width, (e.clientY - r.top) * G.W / r.width];
  }

  function bindDrag() {
    let ox = 0, oy = 0;
    cvG.addEventListener('pointerdown', e => {
      const [px, py] = pointer(e), hx = R.an.tp >= 0 ? X(R.an.tp) : X(R.T), hy = R.an.tp >= 0 ? Y(R.an.xp) : Y(1);
      ox = px - hx; oy = py - hy; st.drag = true; st.dragged = true; cvG.setPointerCapture(e.pointerId);
    });
    cvG.addEventListener('pointermove', e => {
      if (!st.drag) return;
      const [px, py] = pointer(e);
      const t = Math.min(vw.t, Math.max(0.03, (px - ox - G.x0) / (G.x1 - G.x0) * vw.t));
      const x = Math.min(vw.hi, Math.max(1, vw.lo + (G.y1 - (py - oy)) / (G.y1 - G.y0) * (vw.hi - vw.lo)));
      const h = fromHandle(t, x, st.m);
      st.k = Math.min(5000, Math.max(1, h.k)); st.c = Math.min(500, Math.max(0.1, h.c));
      const ph = physical(st.k, st.c, st.m); st.d = ph.d; st.b = ph.b;
      update();
    });
    const end = () => { if (st.drag) { st.drag = false; replay(); } };
    cvG.addEventListener('pointerup', end); cvG.addEventListener('pointercancel', end);
  }

  buildRows();
  const ph0 = physical(st.k, st.c, st.m); st.d = ph0.d; st.b = ph0.b;
  root.querySelectorAll('[data-mode]').forEach(b => { /** @type {HTMLElement} */ (b).onclick = () => { st.mode = /** @type {HTMLElement} */ (b).dataset.mode; update(); }; });
  const btns = /** @type {NodeListOf<HTMLButtonElement>} */ (root.querySelectorAll('.wb-spring-copy'));
  copier(btns[0], () => cssEl.textContent); copier(btns[1], () => motEl.textContent); copier(btns[2], () => sayEl.textContent);
  const LG = addDemo(cvG, () => stacked() ? [440, 330] : [640, 380], drawGraph);
  const LP = addDemo(cvP, () => stacked() ? [440, 300] : [360, 380], drawDrop);
  function replay() { LG.t0 = LP.t0 = performance.now(); }
  q('.wb-spring-replay').onclick = replay;
  bindDrag(); update();
});
