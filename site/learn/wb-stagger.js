/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

/* Motion workbench: stagger choreographer. Previews a 14 x 8 grid stagger and writes it as GSAP, CSS, Web Animations API and a prompt. */
whenShown(document.getElementById('wb-stagger'), () => {
  const COLS = 14, ROWS = 8, N = COLS * ROWS, HOLD = 600, OUT = 300, REST = 300, GOLD = 0.618034;
  const PERSP = 400, RISE = 24, TILE_PX = 48, GAP_PX = 8, PING = 380, EXIT_CSS = 'cubic-bezier(0.3333, 0, 0.6667, 0)';
  const PAL = [[255, 90, 54], [255, 176, 32], [43, 196, 230], [122, 92, 255]];
  const num = (x, d = 4) => String(+x.toFixed(d));
  const back = c => p => p ? (p - 1) * (p - 1) * ((c + 1) * (p - 1) + c) + 1 : 0;
  const elastic = p => p === 1 ? 1 : Math.pow(2, -10 * p) * Math.sin((p - 0.1) * 5 * Math.PI) + 1;
  const sampled = (f, n) => 'linear(' + Array.from({ length: n + 1 }, (_, j) => num(f(j / n))).join(', ') + ')';
  const SPREAD = {
    'none': { label: 'linear', f: t => t, js: 't', css: t => t, say: 'evenly spaced' },
    'power2.in': { label: 'power2.in', f: t => t ** 3, js: 't ** 3', css: t => `pow(${t}, 3)`, say: 'eased with power2.in, so the wave starts slow and speeds up' },
    'power2.out': { label: 'power2.out', f: t => 1 - (1 - t) ** 3, js: '1 - (1 - t) ** 3', css: t => `(1 - pow(1 - ${t}, 3))`, say: 'eased with power2.out, so the wave bursts out and slows down' },
    'power2.inOut': { label: 'power2.inOut', f: t => t < 0.5 ? (t * 2) ** 3 / 2 : 1 - ((1 - t) * 2) ** 3 / 2, js: 't < 0.5 ? (t * 2) ** 3 / 2 : 1 - ((1 - t) * 2) ** 3 / 2', css: t => `min(pow(${t} * 2, 3) / 2, max(1 - pow((1 - ${t}) * 2, 3) / 2, 0.5))`, say: 'eased with power2.inOut, so the wave is slow, fast, then slow' },
  };
  const EASE = {
    'none': { label: 'linear', f: p => p, css: 'linear', say: 'linear easing' },
    'power1.out': { label: 'power1.out', f: p => 1 - (1 - p) ** 2, css: 'cubic-bezier(0.3333, 0.6667, 0.6667, 1)', say: 'a soft power1.out' },
    'power2.out': { label: 'power2.out', f: p => 1 - (1 - p) ** 3, css: 'cubic-bezier(0.3333, 1, 0.6667, 1)', say: 'a power2.out ease-out' },
    'back.out(1.7)': { label: 'back.out(1.7)', f: back(1.7), css: 'cubic-bezier(0.3333, 1.5667, 0.6667, 1)', say: 'a back.out(1.7) overshoot' },
    'back.out(3)': { label: 'back.out(3)', f: back(3), css: 'cubic-bezier(0.3333, 2, 0.6667, 1)', say: 'a strong back.out(3) overshoot' },
    'elastic.out(1, 0.4)': { label: 'elastic.out', f: elastic, css: sampled(elastic, 60), say: 'an elastic.out(1, 0.4) wobble' },
  };
  const tf = v => [['transform', v]], persp = a => `perspective(${PERSP}px) rotateY(${a}deg)`;
  const MOVES = {
    pop: { from: tf('scale(0)'), to: tf('scale(1)'), exit: tf('scale(0)'), gFrom: 'scale: 0', gTo: 'scale: 0', say: 'pops in from scale 0', out: 'shrinks back to 0' },
    flip: { from: tf(persp(-90)), to: tf(persp(0)), exit: tf(persp(90)), gFrom: `rotationY: -90, transformPerspective: ${PERSP}`, gTo: 'rotationY: 90', say: `flips in from rotateY -90 degrees (${PERSP} px perspective)`, out: 'flips on through to 90 degrees' },
    rise: { from: [['transform', `translateY(${RISE}px)`], ['opacity', '0']], to: [['transform', 'translateY(0px)'], ['opacity', '1']], exit: [['transform', `translateY(-${RISE}px)`], ['opacity', '0']], gFrom: `y: ${RISE}, opacity: 0`, gTo: `y: -${RISE}, opacity: 0`, say: `rises ${RISE} px as it fades in`, out: `keeps rising ${RISE} px as it fades out` },
    fade: { from: [['opacity', '0']], to: [['opacity', '1']], exit: [['opacity', '0']], gFrom: 'opacity: 0', gTo: 'opacity: 0', say: 'fades in', out: 'fades out' },
  };
  const D = new Float64Array(N), L = new Float64Array(N), F = { lo: 0, range: 1 }, TS = { f: 1, sign: 1, local: 0 };
  const period = s => 2 * s.amount + s.dur + HOLD + OUT + REST;

  function originOf(s) {
    if (typeof s.from === 'number') return [s.from % COLS, Math.floor(s.from / COLS)];
    const r = s.from === 'end' ? 1 : s.from === 'start' ? 0 : 0.5;
    return [COLS * r - 0.5, ROWS * r - 0.5];
  }

  function distOf(i, ox, oy, axis) {
    const x = i % COLS - ox, y = Math.floor(i / COLS) - oy;
    return axis === 'x' ? Math.abs(x) : axis === 'y' ? Math.abs(y) : Math.hypot(x, y);
  }

  function computeDelays(s) {
    const e = SPREAD[s.spread].f, [ox, oy] = originOf(s); let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < N; i++) { const d = s.from === 'random' ? (i * GOLD) % 1 : distOf(i, ox, oy, s.axis); L[i] = d; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    F.lo = lo; F.range = hi - lo;
    for (let i = 0; i < N; i++) { const t = (L[i] - lo) / F.range; L[i] = t; D[i] = s.amount * e(s.from === 'edges' ? 1 - t : t); }
  }

  function tileAt(i, g, s) {
    const outAt = s.amount + s.dur + HOLD;
    let local = g - D[i]; if (local < 0) local += period(s);
    TS.local = local; TS.sign = 1;
    if (local < s.dur) { TS.f = 1 - EASE[s.ease].f(local / s.dur); TS.sign = -1; }
    else if (local < outAt) TS.f = 0;
    else if (local < outAt + OUT) TS.f = ((local - outAt) / OUT) ** 3;
    else TS.f = 1;
  }

  const offs = v => v === 0 ? '' : v < 0 ? ` + ${num(-v)}` : ` - ${num(v)}`;
  const css = props => props.map(([k, v]) => `${k}: ${v}`).join('; ');
  const kf = props => props.map(([k, v]) => `${k}: ${/^[\d.]+$/.test(v) ? v : `'${v}'`}`).join(', ');
  const originSay = s => typeof s.from === 'number' ? `outward from the tile in column ${s.from % COLS + 1}, row ${Math.floor(s.from / COLS) + 1}` :
    { start: 'from the top-left corner', end: 'from the bottom-right corner', center: 'from the center outward', edges: 'from the outer edges inward', random: 'in a scattered order' }[s.from];
  const axisSay = s => s.from === 'random' ? '' : { both: ', by straight-line distance', x: ', by column distance only, so whole columns move together', y: ', by row distance only, so whole rows move together' }[s.axis];

  function gsapCode(s) {
    const sec = ms => num(ms / 1000, 3), mv = MOVES[s.move], sp = s.spread !== 'none';
    let stag;
    if (s.from === 'random') {
      stag = [`const scatter = i => (i * ${GOLD}) % 1;`, `const TOP = Math.max(...Array.from({ length: ${N} }, (_, i) => scatter(i)));`,
        `const ease = ${sp ? `gsap.parseEase("${s.spread}")` : 't => t'};`, `const stagger = i => ${sec(s.amount)} * ease(scatter(i) / TOP);`, '// stagger: { from: "random" } also works, with a new order on every run.'];
    } else {
      const parts = [`grid: [${ROWS}, ${COLS}]`, `from: ${typeof s.from === 'number' ? s.from : `"${s.from}"`}`];
      if (s.axis !== 'both') parts.push(`axis: "${s.axis}"`);
      parts.push(`amount: ${sec(s.amount)}`); if (sp) parts.push(`ease: "${s.spread}"`);
      stag = [`const stagger = gsap.utils.distribute({ ${parts.join(', ')} });`, ...(sp ? ['// distribute() eases only the start times. An ease inside a stagger object also replaces the ease of every tile.'] : [])];
    }
    return [`// A .grid with ${N} .tile children. GSAP grid is [rows, columns].`, ...stag, '',
      "if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {",
      `  gsap.timeline({ repeat: -1, repeatDelay: ${sec(REST)} })`,
      `    .from(".tile", { ${mv.gFrom}, duration: ${sec(s.dur)}, ease: "${s.ease}", stagger })`,
      `    .to(".tile", { ${mv.gTo}, duration: ${sec(OUT)}, ease: "power2.in", stagger }, "+=${sec(HOLD)}");`, '}'].join('\n');
  }

  function cssDelay(s) {
    const sp = SPREAD[s.spread].css('var(--t)');
    const [ox, oy] = originOf(s), out = [];
    const cx = `mod(var(--i), ${COLS})`, cy = `round(down, var(--i) / ${COLS})`;
    if (s.axis !== 'y' && s.from !== 'random') out.push(`--x: ${ox ? `calc(${cx}${offs(ox)})` : cx};`);
    if (s.axis !== 'x' && s.from !== 'random') out.push(`--y: ${oy ? `calc(${cy}${offs(oy)})` : cy};`);
    const d = s.from === 'random' ? `mod(var(--i) * ${GOLD}, 1)` : s.axis === 'both' ? 'hypot(var(--x), var(--y))' : `max(var(--${s.axis}), -1 * var(--${s.axis}))`;
    const t = `${F.lo ? `(${d} - ${num(F.lo, 7)})` : d} / ${num(F.range, 7)}`;
    out.push(`--t: calc(${s.from === 'edges' ? `1 - ${t}` : t});`, `--d: calc(${sp} * ${s.amount}ms);`);
    return out;
  }

  function cssCode(s) {
    const mv = MOVES[s.move], P = period(s), pct = ms => num(ms / P * 100, 3) + '%', outAt = s.amount + s.dur + HOLD;
    return [`/* ${COLS} x ${ROWS} tiles. Give each tile its index: style="--i: 0" up to "--i: ${N - 1}". */`,
      `.grid { display: grid; grid-template-columns: repeat(${COLS}, ${TILE_PX}px); gap: ${GAP_PX}px; }`,
      '.tile {', ...cssDelay(s).map(x => '  ' + x),
      `  animation: tile-move ${P}ms linear var(--d) infinite both;`, '}',
      '@keyframes tile-move {',
      `  0% { ${css(mv.from)}; animation-timing-function: ${EASE[s.ease].css}; }`,
      `  ${pct(s.dur)} { ${css(mv.to)}; }`,
      `  ${pct(outAt)} { ${css(mv.to)}; animation-timing-function: ${EXIT_CSS}; }`,
      `  ${pct(outAt + OUT)}, 100% { ${css(mv.exit)}; }`, '}',
      '@media (prefers-reduced-motion: reduce) { .tile { animation: none; } }'].join('\n');
  }

  function waapiDelay(s) {
    const [ox, oy] = originOf(s), x = `i % COLS${offs(ox)}`, y = `Math.floor(i / COLS)${offs(oy)}`;
    const d = s.from === 'random' ? `(i * ${GOLD}) % 1` : s.axis === 'both' ? `Math.hypot(${x}, ${y})` : `Math.abs(${s.axis === 'x' ? x : y})`;
    return [`const COLS = ${COLS}, ROWS = ${ROWS};`, `const dist = i => ${d};`,
      'const all = Array.from({ length: COLS * ROWS }, (_, i) => dist(i));',
      'const MIN = Math.min(...all), RANGE = Math.max(...all) - MIN;',
      `const delay = i => AMOUNT * ease(${s.from === 'edges' ? '1 - ' : ''}(dist(i) - MIN) / RANGE);`];
  }

  function waapiCode(s) {
    const mv = MOVES[s.move];
    return [`const AMOUNT = ${s.amount}, DURATION = ${s.dur}, HOLD = ${HOLD}, OUT = ${OUT}, REST = ${REST};`,
      'const PERIOD = 2 * AMOUNT + DURATION + HOLD + OUT + REST;',
      `const ease = t => ${SPREAD[s.spread].js};`, ...waapiDelay(s), '',
      'const at = ms => ms / PERIOD;',
      "if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {",
      "  document.querySelectorAll('.tile').forEach((tile, i) => tile.animate([",
      `    { offset: 0, ${kf(mv.from)}, easing: '${EASE[s.ease].css}' },`,
      `    { offset: at(DURATION), ${kf(mv.to)} },`,
      `    { offset: at(AMOUNT + DURATION + HOLD), ${kf(mv.to)}, easing: '${EXIT_CSS}' },`,
      `    { offset: at(AMOUNT + DURATION + HOLD + OUT), ${kf(mv.exit)} },`,
      `    { offset: 1, ${kf(mv.exit)} },`,
      "  ], { duration: PERIOD, delay: delay(i), iterations: Infinity, fill: 'backwards' }));", '}'].join('\n');
  }

  function promptText(s) {
    const mv = MOVES[s.move];
    return `Stagger a ${COLS} x ${ROWS} grid of tiles ${originSay(s)}${axisSay(s)}. Spread the start times over ${s.amount} ms, ${SPREAD[s.spread].say}. ` +
      `Each tile ${mv.say} over ${s.dur} ms with ${EASE[s.ease].say}. Hold ${HOLD} ms after the last tile lands, then each tile ${mv.out} over ${OUT} ms with power2.in, in the same order. ` +
      `Rest ${REST} ms and loop.`;
  }

  const host = document.getElementById('wb-stagger'); if (!host) return;
  const S = { from: /** @type {string | number} */ ('center'), axis: 'both', spread: 'power2.in', move: 'pop', ease: 'back.out(1.7)', amount: 800, dur: 600 };
  const COL = new Array(N).fill('#ff5a36'), STACK = new Int16Array(N), BUCKET = new Int16Array(512);
  const MONO = '"Cascadia Mono", Consolas, monospace', DISPLAY = 'Bahnschrift, "Segoe UI", sans-serif';
  const LAY = {
    wide: { W: 1000, H: 560, f: 1, gx: 40, gy: 44, pitch: 44, size: 36, graph: { x: 704, y: 70, w: 256, h: 170 }, read: { x: 704, y: 300 }, tl: { x: 40, y: 448, w: 920, h: 58 } },
    narrow: { W: 500, H: 640, f: 1.3, gx: 22, gy: 26, pitch: 33, size: 27, graph: { x: 22, y: 392, w: 456, h: 96 }, read: { x: 22, y: 316 }, tl: { x: 22, y: 536, w: 456, h: 52 } },
  };
  const V = { gms: 0, lastT: 0, playing: true, mode: '', hover: -1, lay: LAY.wide, stackKey: '', ver: 0, onStage: 0, maxStack: 1, lastStart: 0, prompt: '', hint: /** @type {HTMLElement} */ (null), sayText: /** @type {HTMLElement} */ (null) };
  const mk = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (parent) parent.appendChild(e); return e; };
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const hl = t => esc(t).replace(/(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("[^"\n]*"|'[^'\n]*')|(\b\d+(?:\.\d+)?(?:ms|px|deg|s|%)?)/g, (m, c, q) => `<span class="tk-${c ? 'c' : q ? 's' : 'n'}">${m}</span>`);
  const mix = u => { const s = Math.min(2.999, Math.max(0, u * 3)), j = Math.floor(s), k = s - j, a = PAL[j], b = PAL[j + 1]; return `rgb(${a.map((v, n) => Math.round(v + (b[n] - v) * k)).join(',')})`; };
  const copyBtn = (parent, get) => { const b = mk('button', 'wb-stagger-copy', parent, 'Copy'); b.onclick = () => navigator.clipboard.writeText(get()).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1200); }, () => { b.textContent = 'Copy failed'; }); return b; };
  const groups = [], ranges = [], OUTS = {};

  function group(parent, label, key, values, labels) {
    const row = mk('div', 'wb-stagger-row', parent); mk('span', '', row, label);
    const box = mk('div', 'btns', row);
    for (const v of values) {
      const b = mk('button', '', box, labels ? labels[v].label : v); b.dataset.v = v;
      b.onclick = () => { S[key] = v; refresh(true); };
    }
    groups.push({ key, box });
    return box;
  }

  function range(parent, label, key, min, max) {
    const row = mk('label', 'wb-stagger-range', parent); mk('span', '', row, label);
    const inp = /** @type {HTMLInputElement} */ (mk('input', '', row)); Object.assign(inp, { type: 'range', min, max, step: 50, value: S[key] });
    const out = mk('b', '', row);
    inp.oninput = () => { S[key] = Number(inp.value); refresh(false); };
    ranges.push({ key, out });
  }

  function buildControls(head) {
    const ctl = mk('div', 'wb-stagger-ctl', head), a = mk('div', '', ctl), b = mk('div', '', ctl);
    const ob = group(a, 'Origin', 'from', ['start', 'center', 'end', 'edges', 'random']);
    V.hint = mk('span', 'wb-stagger-hint', ob, 'or tap a tile');
    group(a, 'Axis', 'axis', ['both', 'x', 'y']);
    group(a, 'Spread', 'spread', Object.keys(SPREAD), SPREAD);
    group(b, 'Move', 'move', Object.keys(MOVES));
    group(b, 'Ease', 'ease', Object.keys(EASE), EASE);
    range(b, 'Amount', 'amount', 0, 2000);
    range(b, 'Duration', 'dur', 150, 1500);
    const tr = mk('div', 'wb-stagger-row', a); mk('span', '', tr, 'Play'); const tb = mk('div', 'btns', tr);
    const pp = mk('button', '', tb, 'Pause');
    pp.onclick = () => { V.playing = !V.playing; pp.textContent = V.playing ? 'Pause' : 'Play'; pp.classList.toggle('on', !V.playing); };
    mk('button', '', tb, 'Replay').onclick = () => { V.gms = 0; };
  }

  function buildOutputs(foot) {
    const grid = mk('div', 'wb-stagger-out', foot);
    for (const [k, label] of [['gsap', 'GSAP'], ['css', 'CSS'], ['waapi', 'Web Animations API']]) {
      const box = mk('div', 'wb-stagger-box' + (k === 'gsap' ? ' full' : ''), grid), bar = mk('div', 'wb-stagger-bar', box);
      mk('span', '', bar, label);
      const o = OUTS[k] = { text: '', code: /** @type {HTMLElement} */ (null) };
      copyBtn(bar, () => o.text); o.code = mk('pre', '', box);
    }
    mk('p', 'wb-stagger-note', foot, 'All three compute the same start times as the preview. The CSS uses mod(), round(), hypot() and pow(), which every current browser supports. Tiles are 48 px with an 8 px gap.');
    const say = mk('div', 'say', foot); copyBtn(say, () => V.prompt); V.sayText = mk('span', '', say);
  }

  function refresh(restart) {
    computeDelays(S); V.ver++; V.lastStart = Math.round(Math.max(...D));
    for (let i = 0; i < N; i++) COL[i] = mix(S.amount > 0 ? D[i] / S.amount : 0);
    for (const { key, box } of groups) for (const b of /** @type {HTMLElement[]} */ ([...box.children])) if (b.dataset.v) b.classList.toggle('on', String(S[key]) === b.dataset.v);
    const tile = typeof S.from === 'number';
    const k = Number(S.from);
    V.hint.textContent = tile ? `tile ${k}: column ${k % COLS + 1}, row ${Math.floor(k / COLS) + 1}` : 'or tap a tile';
    V.hint.classList.toggle('on', tile);
    for (const { key, out } of ranges) out.textContent = S[key] + ' ms';
    const texts = { gsap: gsapCode(S), css: cssCode(S), waapi: waapiCode(S) };
    for (const k of Object.keys(texts)) { OUTS[k].text = texts[k]; OUTS[k].code.innerHTML = hl(texts[k]); }
    V.prompt = promptText(S); V.sayText.textContent = V.prompt;
    if (restart) V.gms = 0; else V.gms %= period(S);
  }

  function pinStacks(Y) {
    const key = V.ver + '|' + Y.W; if (key === V.stackKey) return;
    V.stackKey = key; BUCKET.fill(0); let mx = 1; const P = period(S), dw = 5 * Y.f;
    for (let i = 0; i < N; i++) { const b = Math.min(511, Math.floor(D[i] / P * Y.tl.w / dw)); STACK[i] = BUCKET[b]++; mx = Math.max(mx, BUCKET[b]); }
    V.maxStack = mx;
  }

  function invSpread(v) {
    const f = SPREAD[S.spread].f; let a = 0, b = 1;
    for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (f(m) < v) a = m; else b = m; }
    return (a + b) / 2;
  }

  function drawFront(g, Y, ox, oy, local, color) {
    if (S.from === 'random' || S.amount <= 0 || local < 0 || local > S.amount) return;
    const l = invSpread(local / S.amount), r = (F.lo + (S.from === 'edges' ? 1 - l : l) * F.range) * Y.pitch;
    const px = Y.gx + ox * Y.pitch + Y.size / 2, py = Y.gy + oy * Y.pitch + Y.size / 2;
    g.save(); g.beginPath(); g.rect(Y.gx - 8, Y.gy - 8, COLS * Y.pitch + 8, ROWS * Y.pitch + 8); g.clip();
    g.strokeStyle = color; g.lineWidth = 1.5 * Y.f; g.setLineDash([5 * Y.f, 6 * Y.f]); g.beginPath();
    if (S.axis === 'both') g.arc(px, py, Math.max(0.5, r), 0, Math.PI * 2);
    if (S.axis === 'x') { g.moveTo(px - r, Y.gy - 8); g.lineTo(px - r, Y.gy + ROWS * Y.pitch); g.moveTo(px + r, Y.gy - 8); g.lineTo(px + r, Y.gy + ROWS * Y.pitch); }
    if (S.axis === 'y') { g.moveTo(Y.gx - 8, py - r); g.lineTo(Y.gx + COLS * Y.pitch, py - r); g.moveTo(Y.gx - 8, py + r); g.lineTo(Y.gx + COLS * Y.pitch, py + r); }
    g.stroke(); g.restore();
  }

  function drawTile(g, Y, i, cx, cy) {
    const f = TS.f, sz = Y.size, rad = 6 * Y.size / 36;
    if (f >= 0.999 && S.move !== 'pop') return;
    g.fillStyle = COL[i];
    if (S.move === 'flip') {
      const th = TS.sign * f * Math.PI / 2, c = Math.cos(th), sn = Math.sin(th), P = PERSP * sz / TILE_PX, h = sz / 2;
      if (Math.abs(c) < 0.02) return;
      const kl = P / (P - h * sn), kr = P / (P + h * sn);
      g.beginPath(); g.moveTo(cx - h * c * kl, cy - h * kl); g.lineTo(cx + h * c * kr, cy - h * kr); g.lineTo(cx + h * c * kr, cy + h * kr); g.lineTo(cx - h * c * kl, cy + h * kl); g.closePath(); g.fill();
      g.fillStyle = `rgba(8,8,12,${(0.6 * Math.abs(sn)).toFixed(3)})`; g.fill(); return;
    }
    const sc = S.move === 'pop' ? 1 - f : 1, w = sz * sc;
    if (w < 0.3) return;
    const dy = S.move === 'rise' ? -TS.sign * RISE * f * sz / TILE_PX : 0;
    g.globalAlpha = S.move === 'pop' ? 1 : Math.min(1, Math.max(0, 1 - f));
    g.beginPath(); g.roundRect(cx - w / 2, cy - w / 2 + dy, w, w, rad * Math.max(0, sc)); g.fill(); g.globalAlpha = 1;
  }

  function drawGrid(g, Y) {
    const sz = Y.size, gms = V.gms; let on = 0;
    g.fillStyle = '#12121a'; g.beginPath();
    for (let i = 0; i < N; i++) g.roundRect(Y.gx + (i % COLS) * Y.pitch, Y.gy + Math.floor(i / COLS) * Y.pitch, sz, sz, 6 * sz / 36);
    g.fill();
    const [ox, oy] = originOf(S);
    if (S.from !== 'random' && S.axis !== 'both') {
      g.strokeStyle = 'rgba(236,231,222,0.16)'; g.lineWidth = 1; g.beginPath();
      const px = Y.gx + ox * Y.pitch + sz / 2, py = Y.gy + oy * Y.pitch + sz / 2;
      if (S.axis === 'x') { g.moveTo(px, Y.gy - 10); g.lineTo(px, Y.gy + ROWS * Y.pitch); } else { g.moveTo(Y.gx - 10, py); g.lineTo(Y.gx + COLS * Y.pitch, py); }
      g.stroke();
    }
    for (let i = 0; i < N; i++) {
      tileAt(i, gms, S); const cx = Y.gx + (i % COLS) * Y.pitch + sz / 2, cy = Y.gy + Math.floor(i / COLS) * Y.pitch + sz / 2;
      if (TS.f < 1) on++;
      drawTile(g, Y, i, cx, cy);
      if (TS.sign < 0 && TS.local < PING && V.mode !== 'origin') {
        const u = TS.local / PING, e = 4 + 10 * u * Y.f;
        g.strokeStyle = COL[i]; g.globalAlpha = 0.85 * (1 - u) * (1 - u); g.lineWidth = 1.5 * Y.f;
        g.beginPath(); g.roundRect(cx - sz / 2 - e, cy - sz / 2 - e, sz + 2 * e, sz + 2 * e, 8 * Y.f + e); g.stroke(); g.globalAlpha = 1;
      }
    }
    V.onStage = on;
    if (V.mode !== 'origin') { drawFront(g, Y, ox, oy, gms, 'rgba(236,231,222,0.6)'); drawFront(g, Y, ox, oy, gms - S.amount - S.dur - HOLD, 'rgba(255,90,54,0.55)'); }
    drawOrigin(g, Y, ox, oy);
    drawHover(g, Y);
  }

  function drawOrigin(g, Y, ox, oy) {
    if (S.from === 'random') return;
    const px = Y.gx + ox * Y.pitch + Y.size / 2, py = Y.gy + oy * Y.pitch + Y.size / 2, f = Y.f, pulse = 1 + 0.15 * Math.sin(V.lastT * 4);
    g.fillStyle = '#ece7de'; g.strokeStyle = '#ece7de'; g.lineWidth = 2 * f;
    g.beginPath(); g.arc(px, py, 4 * f, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(px, py, 11 * f * pulse, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#08080c'; g.beginPath(); g.arc(px, py, 1.6 * f, 0, Math.PI * 2); g.fill();
    g.font = `600 ${11 * f}px ${MONO}`; g.textAlign = px > Y.gx + COLS * Y.pitch / 2 ? 'right' : 'left'; g.fillStyle = '#ece7de';
    const lx = px + (g.textAlign === 'right' ? -16 : 16) * f, ly = py < Y.gy + 8 ? py + 22 * f : py - 14 * f;
    g.fillText(S.from === 'edges' ? 'EDGES IN' : 'ORIGIN', lx, ly); g.textAlign = 'left';
  }

  function drawHover(g, Y) {
    const i = V.hover; if (i < 0 || V.mode === 'scrub') return;
    const sz = Y.size, x = Y.gx + (i % COLS) * Y.pitch, y = Y.gy + Math.floor(i / COLS) * Y.pitch, f = Y.f;
    g.strokeStyle = '#ece7de'; g.lineWidth = 2 * f; g.beginPath(); g.roundRect(x - 3, y - 3, sz + 6, sz + 6, 8 * f); g.stroke();
    const txt = `tile ${i} · col ${i % COLS + 1} row ${Math.floor(i / COLS) + 1} · ${Math.round(D[i])} ms`;
    g.font = `600 ${12 * f}px ${MONO}`; const w = g.measureText(txt).width + 18 * f, h = 26 * f;
    const bx = Math.min(Math.max(Y.gx, x + sz / 2 - w / 2), Y.gx + COLS * Y.pitch - w), by = y > Y.gy + 2 * Y.pitch ? y - h - 8 : y + sz + 8;
    g.fillStyle = 'rgba(14,14,21,0.94)'; g.beginPath(); g.roundRect(bx, by, w, h, 6 * f); g.fill();
    g.strokeStyle = COL[i]; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#ece7de'; g.fillText(txt, bx + 9 * f, by + 17.5 * f);
  }

  function drawGraph(g, Y) {
    const R = Y.graph, f = Y.f, A = S.amount, edges = S.from === 'edges', sp = SPREAD[S.spread].f;
    g.font = `600 ${11 * f}px ${MONO}`; g.fillStyle = '#8a8794';
    g.fillText(S.from === 'random' ? 'DELAY BY SCATTER VALUE' : 'DELAY BY DISTANCE', R.x, R.y - 10 * f);
    g.textAlign = 'right'; g.fillText(SPREAD[S.spread].label, R.x + R.w, R.y - 10 * f); g.textAlign = 'left';
    g.fillStyle = '#0e0e15'; g.strokeStyle = '#22222e'; g.lineWidth = 1; g.beginPath(); g.roundRect(R.x, R.y, R.w, R.h, 8); g.fill(); g.stroke();
    g.beginPath(); for (let k = 1; k < 4; k++) { const yy = R.y + R.h * k / 4; g.moveTo(R.x + 6, yy); g.lineTo(R.x + R.w - 6, yy); } g.stroke();
    const px = l => R.x + 10 * f + l * (R.w - 20 * f), py = v => R.y + R.h - 10 * f - v * (R.h - 20 * f);
    g.strokeStyle = 'rgba(236,231,222,0.5)'; g.lineWidth = 1.5 * f; g.beginPath();
    for (let k = 0; k <= 64; k++) { const l = k / 64, v = sp(edges ? 1 - l : l); if (k) g.lineTo(px(l), py(v)); else g.moveTo(px(l), py(v)); }
    g.stroke();
    const outAt = A + S.dur + HOLD;
    for (let i = 0; i < N; i++) {
      const local = V.gms - D[i], live = local >= 0 && local < outAt + OUT;
      g.fillStyle = live ? COL[i] : '#3a3a4a'; g.beginPath(); g.arc(px(L[i]), py(A > 0 ? D[i] / A : 0), (live ? 3.2 : 2.4) * f, 0, Math.PI * 2); g.fill();
    }
    if (A > 0 && V.gms <= A) {
      const yy = py(V.gms / A); g.strokeStyle = 'rgba(255,90,54,0.8)'; g.lineWidth = 1.2 * f; g.beginPath(); g.moveTo(R.x + 4, yy); g.lineTo(R.x + R.w - 4, yy); g.stroke();
    }
    g.fillStyle = '#6d6a76'; g.font = `${10.5 * f}px ${MONO}`;
    g.fillText(S.from === 'random' ? '0' : 'near', R.x + 10 * f, R.y + R.h + 14 * f);
    g.textAlign = 'right'; g.fillText(S.from === 'random' ? '1' : 'far', R.x + R.w - 10 * f, R.y + R.h + 14 * f);
    g.fillText(`${A} ms`, R.x + R.w - 10 * f, R.y + 18 * f); g.textAlign = 'left';
  }

  function drawRead(g, Y) {
    const R = Y.read, f = Y.f, P = period(S), right = Y === LAY.narrow ? Y.gx + COLS * Y.pitch - (Y.pitch - Y.size) : R.x + Y.graph.w;
    g.fillStyle = '#ece7de'; g.font = `600 ${40 * f}px ${DISPLAY}`;
    const t = (V.gms / 1000).toFixed(2); g.fillText(t, R.x, R.y + 28 * f);
    const tw = g.measureText(t).width; g.font = `${15 * f}px ${DISPLAY}`; g.fillStyle = '#8a8794'; g.fillText(`s of ${(P / 1000).toFixed(2)} s`, R.x + tw + 8 * f, R.y + 28 * f);
    g.font = `600 ${11 * f}px ${MONO}`; g.textAlign = Y === LAY.narrow ? 'right' : 'left';
    const lx = Y === LAY.narrow ? right : R.x, l1 = Y === LAY.narrow ? R.y + 6 * f : R.y + 56 * f;
    g.fillStyle = '#ffb020'; g.fillText(`${V.onStage} / ${N} TILES ON STAGE`, lx, l1);
    g.fillStyle = '#8a8794'; g.fillText(`LAST START ${V.lastStart} MS`, lx, l1 + 18 * f);
    g.textAlign = 'left';
  }

  function drawBands(g, Y, x, base) {
    const A = S.amount, Du = S.dur, f = Y.f, P = period(S);
    const bands = [['in', 0, A + Du, 'rgba(255,90,54,0.75)'], ['hold', A + Du, A + Du + HOLD, '#34344a'], ['out', A + Du + HOLD, 2 * A + Du + HOLD + OUT, 'rgba(122,92,255,0.8)'], ['rest', 2 * A + Du + HOLD + OUT, P, '#22222e']];
    g.font = `${10.5 * f}px ${MONO}`;
    for (const [name, a, b, c] of bands) {
      g.fillStyle = /** @type {string} */ (c); g.fillRect(x(+a) + 1, base + 6 * f, Math.max(1, x(+b) - x(+a) - 2), 4 * f);
      if (x(+b) - x(+a) > 34 * f) { g.fillStyle = '#6d6a76'; g.fillText(String(name), x(+a) + 2, base + 24 * f); }
    }
  }

  function drawTimeline(g, Y) {
    const T = Y.tl, f = Y.f, P = period(S), x = ms => T.x + ms / P * T.w, base = T.y + T.h, ds = 5 * f;
    pinStacks(Y);
    g.font = `600 ${11 * f}px ${MONO}`; g.fillStyle = '#8a8794'; g.fillText('TIMELINE · ONE DOT PER TILE START', T.x, T.y - 12 * f);
    g.textAlign = 'right'; g.fillText('DRAG TO SCRUB', T.x + T.w, T.y - 12 * f); g.textAlign = 'left';
    g.strokeStyle = '#22222e'; g.lineWidth = 1; g.beginPath();
    for (let k = 0; k <= 20 && k * 500 <= P; k++) { g.moveTo(x(k * 500), T.y); g.lineTo(x(k * 500), base); }
    g.stroke(); g.strokeStyle = '#3a3a4a'; g.beginPath(); g.moveTo(T.x, base); g.lineTo(T.x + T.w, base); g.stroke();
    const step = Math.min(ds + 1, (T.h - 4) / V.maxStack), h = Math.max(1, step - 1), outAt = S.amount + S.dur + HOLD;
    for (let i = 0; i < N; i++) {
      const y = base - (STACK[i] + 1) * step; g.fillStyle = COL[i];
      g.globalAlpha = V.gms >= D[i] ? 1 : 0.35; g.fillRect(x(D[i]) - ds / 2, y, ds, h);
      g.globalAlpha = V.gms >= outAt + D[i] ? 0.6 : 0.18; g.fillRect(x(outAt + D[i]) - ds / 2, y, ds, h);
    }
    g.globalAlpha = 1; drawBands(g, Y, x, base);
    const hx = x(V.gms); g.strokeStyle = '#ff5a36'; g.lineWidth = 2 * f; g.beginPath(); g.moveTo(hx, T.y - 4 * f); g.lineTo(hx, base + 12 * f); g.stroke();
    g.fillStyle = '#ff5a36'; g.beginPath(); g.arc(hx, T.y - 4 * f, 4.5 * f, 0, Math.PI * 2); g.fill();
  }

  function draw(g, t, W, H, narrow) {
    const Y = V.lay = narrow ? LAY.narrow : LAY.wide, dt = Math.min(100, Math.max(0, (t - V.lastT) * 1000));
    V.lastT = t;
    if (V.playing && !V.mode) V.gms = (V.gms + dt) % period(S);
    if (V.mode === 'origin') V.gms = S.amount + S.dur;
    g.fillStyle = '#08080c'; g.fillRect(0, 0, W, H);
    drawGrid(g, Y); drawGraph(g, Y); drawRead(g, Y); drawTimeline(g, Y);
  }

  function pointer(cv) {
    const at = e => { const r = cv.getBoundingClientRect(), Y = V.lay; return [(e.clientX - r.left) * Y.W / r.width, (e.clientY - r.top) * Y.W / r.width]; };
    const tileOf = (x, y) => { const Y = V.lay, m = (Y.pitch - Y.size) / 2, c = Math.floor((x - Y.gx + m) / Y.pitch), r = Math.floor((y - Y.gy + m) / Y.pitch); return c >= 0 && c < COLS && r >= 0 && r < ROWS ? r * COLS + c : -1; };
    const onTl = (x, y) => { const T = V.lay.tl; return x > T.x - 12 && x < T.x + T.w + 12 && y > T.y - 22 * V.lay.f && y < T.y + T.h + 30 * V.lay.f; };
    const scrub = x => { const T = V.lay.tl; V.gms = Math.min(1, Math.max(0, (x - T.x) / T.w)) * (period(S) - 1); };
    cv.addEventListener('pointerdown', e => {
      const [x, y] = at(e), i = tileOf(x, y);
      if (i >= 0) { V.mode = 'origin'; V.hover = i; S.from = i; refresh(false); }
      else if (onTl(x, y)) { V.mode = 'scrub'; scrub(x); }
      else return;
      cv.setPointerCapture(e.pointerId); e.preventDefault();
    });
    cv.addEventListener('pointermove', e => {
      const [x, y] = at(e), i = tileOf(x, y);
      if (V.mode === 'scrub') scrub(x);
      else if (V.mode === 'origin' && i >= 0 && i !== S.from) { S.from = i; refresh(false); }
      if (V.mode !== 'scrub') V.hover = i;
      cv.style.cursor = i >= 0 ? 'pointer' : onTl(x, y) ? 'ew-resize' : 'default';
    });
    const end = () => { if (V.mode === 'origin') V.gms = 0; V.mode = ''; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('pointerleave', () => { if (!V.mode) V.hover = -1; });
  }

  host.classList.add('wb-stagger');
  const head = mk('div', 'head', host);
  mk('h3', '', head, 'Stagger choreographer');
  mk('p', 'dim', head, 'One move, 112 tiles, and a rule for who goes first. Pick an origin or tap a tile, ease the spread of start times, and read the timeline: every dot is one tile starting. The dashed wavefront shows the distance that is moving now. The code below writes the exact same delays.');
  buildControls(head);
  const cv = /** @type {HTMLCanvasElement} */ (mk('canvas', '', mk('div', 'stage', host)));
  cv.id = 'wb-stagger-stage'; cv.width = 1000; cv.height = 560;
  buildOutputs(mk('div', 'foot', host));
  refresh(true);
  pointer(cv);
  addDemo(cv, narrow => narrow ? [LAY.narrow.W, LAY.narrow.H] : [LAY.wide.W, LAY.wide.H], draw);
});
