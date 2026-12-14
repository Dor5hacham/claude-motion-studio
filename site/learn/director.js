/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

/* Director: cuts a reel from the live catalog cards on the beat, with transitions, kinetic title and end cards, a synthesized score, recording and a prompt. */
(() => {
  const W = 1280, H = 720, OPEN = 4, CLOSE = 4, MIN_BPM = 80, MAX_BPM = 160, BARS = [8, 12, 16, 24], MAX_SHOTS = 32, MAX_LOOP = 4096;
  const LOOK = 0.2, TICK = 25, LEAD = 0.15, PICK_MIN = 8, PICK_MAX = 12, BANDS = 14, FIRST_SEED = 2026, REC_BPS = 10e6, SLOW_MS = 50, WARM_EVERY = 20;
  const STILL_T = 1.5, STILL_DT = 1 / 60, STILL_MAX = 120, REC_MS = 1000 / 60, STALL_MS = 100;
  const C = { bg: '#0b0b10', deep: '#08080c', ink: '#ece7de', cream: '#f4efe6', paper: '#efe8dc', dim: '#8d8894', faint: '#2a2a38', coral: '#ff5a36', amber: '#ffb020', cyan: '#2bc4e6', violet: '#a993ff', green: '#5fd38d', dark: '#140806' };
  const SEC = { gpu: ['GPU shaders', C.cyan], sim: ['Simulation', C.green], type: ['Text in motion', C.coral], combo: ['Combos', C.violet], play: ['Playground', C.amber], mg: ['2D motion graphics', C.cream], ui: ['App and web UI', '#ff7eb6'], audio: ['Sound and motion', '#6aa7ff'], scratch: ['Built from scratch', '#e8d35a'] };
  const FILTERS = [['all', 'All'], ['gpu', 'GPU'], ['sim', 'Simulation'], ['type', 'Type'], ['combo', 'Combos'], ['play', 'Playground'], ['mg', '2D'], ['ui', 'UI'], ['audio', 'Sound'], ['scratch', 'Scratch']];
  const TR = {
    cut: { label: 'Cut', half: 0, plural: 'hard cuts' }, fade: { label: 'Crossfade', half: 0.5, plural: 'crossfades' },
    wipe: { label: 'Wipe', half: 0.375, plural: 'wipes' }, iris: { label: 'Iris', half: 0.5, plural: 'iris wipes' },
    push: { label: 'Push', half: 0.25, plural: 'pushes' }, zoom: { label: 'Zoom punch', half: 0.25, plural: 'zoom punches' },
    glitch: { label: 'Glitch slice', half: 0.25, plural: 'glitch slices' },
  };
  const STYLES = ['mixed', 'cut', 'fade', 'wipe', 'iris', 'push', 'zoom', 'glitch'];
  const POOL = {
    gpu: [['fluid', 'tunnel', 'voronoi', 'kaleido', 'repeat', 'fire', 'liveparticles', 'g2-city', 'h2-feedback', 'sdfmorph', 'metaballs'],
      ['blackhole', 'aurora', 'ocean', 'caustics', 'synthwave', 'g2-planet', 'g2-clouds', 'g2-jelly', 'g2-snowglobe', 'h2-grass', 'g2-mandelbulb', 'g2-gem', 'chrome']],
    sim: [['fireworks', 's2-spirals', 'hexballs', 'packing', 'flowfield', 'physarum'], ['s2-attractors', 's2-galaxies', 'a2-topo', 'a2-stipple', 'orrery', 's2-erosion', 's2-sph', 'cloth2d']],
    type: [['particletext', 'jellytype', 't2-swissbands', 't2-timedisp', 't2-shatter', 't2-ransom', 't2-sdfmorph'], ['t2-neon', 't2-hello', 't2-crawl', 't2-flag', 't2-typescape', 't2-inkbleed', 't2-melt', 't2-chrome', 'liquidtype', 'splitflap']],
    combo: [['combo-beat-wordcut', 'combo-shatter-glass', 'combo-shatter-flood', 'combo-shatter-banner', 'combo-glitch-mosh', 'combo-glitch-sort', 'combo-beat-ripples'],
      ['combo-light-lamp', 'combo-light-rays', 'combo-typesim-banner', 'combo-growth-coral', 'combo-retro-smoke', 'combo-flow-logo', 'combo-worlds-bokeh', 'combo-typesim-murmur', 'combo-worlds-vertigo']],
    play: [['w4flip-magnet-wall', 'w4bead-curtain', 'w4pit-lottery-drum', 'spin-letters', 'tile-hex-ripple', 'crowd-stadium-wave', 'w4mosaic-fly-in'],
      ['w4tank-fish-tank', 'w4ferris-dusk-wheel', 'w4aurora-curtain', 'w4glass-chapel', 'w4musicbox-crank', 'w4kinetic-dusk-moire', 'w4lavaflow-stepping-stones', 'fire-campfire', 'w4zoe-zoetrope']],
    mg: [['mg2-bauhaus', 'mg2-halftone', 'mg2-droste', 'mg2-opart'], ['isocity', 'mg2-ribbons', 'parallax', 'mg2-girih', 'mg2-colorcycle']],
  };
  const BASS = [55, 43.65, 65.41, 49], PENTA = [440, 523.25, 587.33, 659.25, 783.99, 880];
  const DISPLAY = 'Bahnschrift, "Segoe UI", sans-serif', MONO = '"Cascadia Mono", Consolas, monospace';
  const S = /** @type {any} */ ({ bpm: 120, bars: 16, style: 'mixed', title: 'MOTION', seed: FIRST_SEED, auto: true, filter: 'all', picks: [], E: null, mode: 'preview', pos: 0, vis: false, ac: null, master: null, out: null, noise: null, t0: 0, next: 0, timer: 0, watch: 0, rec: null, chunks: [], dest: null, url: '', frameNo: 0, drag: false });
  const BAD = new Set(), cache = new Map(), TL = { W: 1280, H: 132, narrow: false };
  const UI = /** @type {any} */ ({});
  let CARDS = new Map(), ENERGY = new Map(), BY = [], BH = [], BT = [], VIG = null, GRAIN = null;

  const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const seg = (t, a, b) => clamp01((t - a) / (b - a));
  const eOut = x => 1 - Math.pow(1 - x, 3);
  const eInOut = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const eQuint = x => x < 0.5 ? 16 * Math.pow(x, 5) : 1 - Math.pow(-2 * x + 2, 5) / 2;
  const eExpo = x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
  const eInExpo = x => x <= 0 ? 0 : Math.pow(2, 10 * x - 10);
  const eBack = x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const secOf = d => SEC[d.cat] || [d.cat, C.cream];
  const two = v => String(v).padStart(2, '0');
  const clock = s => `${two(Math.floor(s / 60))}:${two(Math.floor(s % 60))}.${Math.floor((s % 1) * 10)}`;
  const secs = b => b * 60 / S.bpm;
  const num = s => String(+s.toFixed(2));

  function usable(d) { return d && d.kind !== 'dom' && d.kind !== 'video' && d.cat !== 'libs' && !/^WebGPU/.test(d.tool || '') && typeof d.setup === 'function' && !BAD.has(d.id); }
  function pickFrom(sec, e, r, used) {
    for (const k of [e, 1 - e]) {
      const ok = POOL[sec][k].filter(id => CARDS.has(id) && !used.has(id) && !BAD.has(id));
      if (ok.length) return CARDS.get(ok[Math.floor(r() * ok.length)]);
    }
    return null;
  }
  function autoPicks(r, n) {
    const used = new Set(), count = {}, out = [], keys = Object.keys(POOL); let prev = '';
    for (let i = 0; i < n * 4 && out.length < n; i++) {
      const free = keys.filter(s => s !== prev), min = Math.min(...free.map(s => count[s] || 0));
      const opts = free.filter(s => (count[s] || 0) === min), sec = opts[Math.floor(r() * opts.length)];
      const d = pickFrom(sec, out.length % 2, r, used);
      count[sec] = (count[sec] || 0) + 1; prev = sec;
      if (d) { used.add(d.id); out.push(d); }
    }
    return out;
  }
  function autoCount(r) {
    const A = S.bars * 4 - OPEN - CLOSE, lo = Math.max(PICK_MIN, Math.ceil(A / 8)), hi = Math.min(PICK_MAX, A / 2);
    return Math.max(lo, Math.min(hi, Math.round(A / 5) + Math.floor(r() * 3) - 1));
  }
  function autoEdit() { const r = EX.rng(S.seed); S.picks = autoPicks(r, autoCount(r)); S.auto = true; }

  function fitLengths(energy, A) {
    const n = energy.length, len = energy.map(() => 4), order = energy.map((_, i) => i); let d = A - 4 * n;
    if (d > 0) { order.sort((a, b) => energy[a] - energy[b] || a - b); for (let i = 0; i < n && d > 0; i++) { len[order[i]] = 8; d -= 4; } }
    if (d < 0) { order.sort((a, b) => energy[b] - energy[a] || a - b); for (let i = 0; i < n && d < 0; i++) { len[order[i]] = 2; d += 2; } }
    return len;
  }
  function chooseTr(items, i, r) {
    if (S.style !== 'mixed') return S.style;
    const a = items[i - 1], b = items[i];
    if (b.kind === 'end') return 'fade';
    if (a.kind === 'title') return 'zoom';
    if (b.start % 16 === 0) return 'iris';
    const opts = a.e === 3 ? (b.e === 3 ? ['glitch', 'zoom'] : ['zoom', 'glitch', 'push']) : b.e === 1 ? ['fade', 'push', 'wipe'] : ['cut', 'push', 'wipe'];
    const used = o => items.slice(1, i).filter(x => x.tr === o).length + (o === a.tr ? 9 : 0);
    const low = Math.min(...opts.map(used)), best = opts.filter(o => used(o) === low);
    return best[Math.floor(r() * best.length)];
  }
  function shotList(A) {
    let list = S.picks.slice(0, MAX_SHOTS), dropped = 0;
    if (list.length * 2 > A) { dropped = list.length - A / 2; list = list.slice(0, A / 2); }
    const base = list.slice(), looped = base.length > 0 && base.length * 8 < A;
    for (let i = base.length; looped && i < Math.ceil(A / 8) && i < MAX_SHOTS; i++) list.push(base[i % base.length]);
    return { list, dropped, looped };
  }
  function buildEdit() {
    const A = S.bars * 4 - OPEN - CLOSE, { list, dropped, looped } = shotList(A);
    const energy = list.map(d => ENERGY.get(d.id) || 2), len = list.length ? fitLengths(energy, A) : [];
    const items = [{ kind: 'title', beats: OPEN, e: 3 }];
    list.forEach((d, i) => items.push({ kind: 'card', d, beats: len[i], e: energy[i] }));
    items.push({ kind: 'end', beats: CLOSE, e: 1 });
    const r = EX.rng(S.seed * 31 + 7), cuts = new Map(); let at = 0;
    items.forEach(it => { it.start = at; at += it.beats; });
    items.forEach((it, i) => { it.tr = i ? chooseTr(items, i, r) : 'cut'; it.half = TR[it.tr].half; if (i) cuts.set(it.start, i); });
    S.E = { items, total: at, bars: at / 4, dropped, looped, shots: list.length, cuts, credits: list.map(d => d.title.toUpperCase()).join('   /   ') + '   /   ' };
    for (const id of [...cache.keys()]) if (!list.some(d => d.id === id)) cache.delete(id);
  }

  function makeSource(d) {
    const cv = document.createElement('canvas'); cv.width = d.w || 640; cv.height = d.h || 360;
    const L = { el: cv, vis: true, t: 0, started: true, d, frame: null, speed: 1, paused: false, acc: 0, p: {}, state: {} };
    (d.params || []).forEach(q => { L.p[q.key] = q.value; });
    const proto = /** @type {any} */ (HTMLCanvasElement.prototype), get = proto.getContext; let gpu = false;
    proto.getContext = function (type, o) { if (type !== '2d') gpu = true; return get.call(this, type, o); };
    try { L.frame = d.setup(cv, L); } catch { L.frame = null; }
    proto.getContext = get;
    if (gpu || typeof L.frame !== 'function') { markBad(d.id); return null; }
    return { d, cv, L, slow: 0 };
  }
  function markBad(id) {
    BAD.add(id); cache.delete(id);
    const b = UI.cards && UI.cards.querySelector(`[data-id="${id}"]`); if (b) b.hidden = true;
  }
  function source(d) {
    if (BAD.has(d.id)) return null;
    if (!cache.has(d.id)) { const s = makeSource(d); if (!s) return null; cache.set(d.id, s); }
    return cache.get(d.id);
  }
  function itemAt(p) {
    const it = S.E.items; let i = 0;
    for (let k = 1; k < it.length && k < MAX_LOOP; k++) if (it[k].start <= p) i = k;
    return i;
  }
  function stepSources(p, dt) {
    const i = itemAt(p), it = S.E.items[i], into = i > 0 && p < it.start + it.half, warm = p >= it.start + it.half + 0.5;
    const run = into ? [i - 1, i] : warm ? [i, i + 1] : [i]; let prev = null;
    for (const k of run) {
      const x = S.E.items[k]; if (!x || x.kind !== 'card') continue;
      const src = source(x.d); if (!src || src === prev) continue; prev = src;
      if (!dt) { try { settle(src.L); } catch { markBad(x.d.id); } continue; }
      const t0 = performance.now();
      try { src.L.t += dt; src.L.frame(src.L.t, dt); } catch { markBad(x.d.id); continue; }
      if (performance.now() - t0 > SLOW_MS && ++src.slow > 3) markBad(x.d.id);
    }
  }
  function settle(L) { for (let k = 0; k < STILL_MAX && L.t < STILL_T; k++) { L.t += STILL_DT; L.frame(L.t, STILL_DT); } }
  function prewarm() {
    const it = S.E.items.find(x => x.kind === 'card' && !BAD.has(x.d.id) && !cache.has(x.d.id));
    if (it) source(it.d);
  }

  function accent(it) { return it.kind === 'card' ? secOf(it.d)[1] : C.coral; }
  function drawSlate(g, it) {
    const [name, col] = secOf(it.d), gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, col); gr.addColorStop(1, C.bg); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = C.dark; g.font = `700 64px ${DISPLAY}`; g.textAlign = 'left'; g.fillText(it.d.title, 80, H / 2, W - 160);
    g.font = `600 22px ${MONO}`; g.fillText(name.toUpperCase(), 84, H / 2 + 46);
  }
  function drawItem(g, i, p) {
    const it = S.E.items[i]; if (!it) return;
    const q = p - it.start;
    if (it.kind === 'title') { drawTitle(g, q); return; }
    if (it.kind === 'end') { drawEnd(g, q, it.beats); return; }
    const src = source(it.d);
    if (!src) { drawSlate(g, it); return; }
    const cv = src.cv, push = (it.d.cat === 'play' ? 1.12 : 1) + 0.045 * clamp01(q / it.beats), bump = it.e === 3 && q > 0 ? 0.012 * Math.exp(-(p % 1) * 9) : 0;
    const k = Math.max(W / cv.width, H / cv.height) * (push + bump), w = cv.width * k, h = cv.height * k;
    g.drawImage(cv, (W - w) / 2, (H - h) / 2, w, h);
  }
  function scaled(g, i, p, s, a) {
    g.save(); g.globalAlpha = a; g.translate(W / 2, H / 2); g.scale(s, s); g.translate(-W / 2, -H / 2); drawItem(g, i, p); g.restore();
  }
  function compose(g, p) {
    const E = S.E, i = itemAt(p), a = E.items[i], b = E.items[i + 1];
    if (i > 0 && a.half > 0 && p < a.start + a.half) { transition(g, a.tr, i - 1, i, (p - a.start + a.half) / (2 * a.half), p); return; }
    if (b && b.half > 0 && p >= b.start - b.half) { transition(g, b.tr, i, i + 1, (p - b.start + b.half) / (2 * b.half), p); return; }
    drawItem(g, i, p);
  }
  function transition(g, type, i, j, u, p) {
    if (type === 'fade') { drawItem(g, i, p); g.globalAlpha = eInOut(u); drawItem(g, j, p); g.globalAlpha = 1; return; }
    if (type === 'push') { pushTr(g, i, j, u, p); return; }
    if (type === 'wipe') { wipeTr(g, i, j, u, p); return; }
    if (type === 'iris') { irisTr(g, i, j, u, p); return; }
    if (type === 'zoom') { zoomTr(g, i, j, u, p); return; }
    if (type === 'glitch') { glitchTr(g, i, j, u, p); return; }
    drawItem(g, u < 0.5 ? i : j, p);
  }
  function pushTr(g, i, j, u, p) {
    const x = -W * eQuint(u);
    g.save(); g.translate(x, 0); drawItem(g, i, p); g.translate(W, 0); drawItem(g, j, p); g.restore();
    g.fillStyle = accent(S.E.items[j]); g.fillRect(x + W - 4, 0, 8, H);
  }
  function wipeTr(g, i, j, u, p) {
    const sk = 220, x = -sk + (W + sk * 2) * eInOut(u);
    drawItem(g, i, p);
    g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(x + sk / 2, 0); g.lineTo(x - sk / 2, H); g.lineTo(0, H); g.closePath(); g.clip(); drawItem(g, j, p); g.restore();
    g.fillStyle = accent(S.E.items[j]); g.beginPath(); g.moveTo(x + sk / 2, 0); g.lineTo(x + sk / 2 + 18, 0); g.lineTo(x - sk / 2 + 18, H); g.lineTo(x - sk / 2, H); g.fill();
  }
  function irisTr(g, i, j, u, p) {
    const R = Math.hypot(W, H) / 2 + 24, r = R * eInOut(u), col = accent(S.E.items[j]);
    drawItem(g, i, p);
    if (r < 1) return;
    g.save(); g.beginPath(); g.arc(W / 2, H / 2, r, 0, Math.PI * 2); g.clip(); drawItem(g, j, p); g.restore();
    g.strokeStyle = col; g.lineWidth = 4 + 18 * (1 - u); g.beginPath(); g.arc(W / 2, H / 2, r, 0, Math.PI * 2); g.stroke();
    g.globalAlpha = 0.6 * (1 - u); g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.arc(W / 2, H / 2, r * 0.9, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
  }
  function zoomTr(g, i, j, u, p) {
    if (u < 0.5) {
      const k = eInExpo(u * 2), s = 1 + 0.9 * k;
      scaled(g, i, p, s, 1); scaled(g, i, p, s * 1.06, 0.3 * k); scaled(g, i, p, s * 1.13, 0.2 * k);
      return;
    }
    const k = eExpo((u - 0.5) * 2), s = 1.4 - 0.4 * k;
    scaled(g, j, p, s, 1); scaled(g, j, p, s * 1.05, 0.25 * (1 - k));
    g.globalAlpha = 0.85 * Math.pow(1 - k, 2); g.fillStyle = C.cream; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  }
  function glitchTr(g, i, j, u, p) {
    const env = 1 - Math.abs(u - 0.5) * 2, f = S.frameNo;
    for (let b = 0; b < BANDS; b++) {
      const jit = (hash(b * 13 + f * 7) - 0.5) * 160 * env * env;
      g.save(); g.beginPath(); g.rect(0, BY[b], W, BH[b]); g.clip(); g.translate(jit, 0); drawItem(g, u > BT[b] ? j : i, p); g.restore();
    }
    g.globalCompositeOperation = 'screen';
    for (let k = 0; k < 5; k++) {
      g.globalAlpha = 0.7 * env; g.fillStyle = k % 2 ? C.cyan : C.coral;
      g.fillRect(0, hash(k * 7 + f * 3) * H, W, 2 + hash(k + f * 5) * 14);
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  function fitText(g, text, size, max, weight) {
    g.font = `${weight} ${size}px ${DISPLAY}`; const w = g.measureText(text).width;
    if (w <= max) return { size, w };
    const s = Math.floor(size * max / w); g.font = `${weight} ${s}px ${DISPLAY}`;
    return { size: s, w: g.measureText(text).width };
  }
  function titleSweep(g, q) {
    const cols = [C.coral, C.amber, C.cyan];
    for (let k = 0; k < 3; k++) {
      const v = eInOut(seg(q, k * 0.09, 0.8 + k * 0.09)); if (v <= 0 || v >= 1) continue;
      const x = -560 + (W + 1120) * v, bw = 150 + k * 40;
      g.fillStyle = cols[k]; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + bw, 0); g.lineTo(x + bw - 300, H); g.lineTo(x - 300, H); g.fill();
    }
  }
  function titleFrame(g, q) {
    const a = seg(q, 0.25, 0.7), E = S.E;
    g.globalAlpha = a; g.font = `600 17px ${MONO}`; g.fillStyle = C.dim; g.textAlign = 'left';
    g.fillText('MOTION STUDIO  /  DIRECTOR', 56, 64);
    g.textAlign = 'right'; g.fillText(`${E.bars} BARS  ${S.bpm} BPM  ${E.shots} SHOTS`, W - 56, 64);
    g.fillStyle = C.faint; g.fillRect(56, 82, (W - 112) * eExpo(seg(q, 0.2, 1.2)), 1);
    g.textAlign = 'center'; g.globalAlpha = 1;
    for (let k = 0; k < 4; k++) {
      const on = q >= k, hit = on ? Math.exp(-(q - k) * 5) : 0, x = W / 2 + (k - 1.5) * 34, s = 10 + 6 * hit;
      g.fillStyle = on ? (k === 0 ? C.coral : C.amber) : C.faint; g.globalAlpha = on ? 0.55 + 0.45 * hit : a;
      g.fillRect(x - s / 2, H - 78 - s / 2, s, s);
    }
    g.globalAlpha = 1; g.textAlign = 'left';
  }
  function titleWord(g, q) {
    const text = S.title, n = Math.min(text.length, 24), f = fitText(g, text, 230, W - 200, 700), x0 = (W - f.w) / 2, base = H / 2 + f.size * 0.3;
    const pulse = q >= 1 ? 1 + 0.03 * Math.exp(-(q % 1) * 7) : 1, step = Math.min(0.24, 1.5 / Math.max(1, n));
    for (let k = 0; k < n; k++) {
      const a = 0.45 + k * step, v = seg(q, a, a + 0.34); if (v <= 0) continue;
      const xa = x0 + g.measureText(text.slice(0, k)).width, cw = g.measureText(text[k]).width, sc = (1.35 - 0.35 * eOut(v)) * pulse;
      g.save(); g.translate(xa + cw / 2, base + (1 - eBack(v)) * -f.size * 0.5); g.scale(sc, sc);
      g.globalAlpha = Math.min(1, v * 4); g.fillStyle = v < 0.45 ? C.coral : C.cream; g.fillText(text[k], -cw / 2, 0); g.restore();
    }
    const bw = (f.w + 40) * eExpo(seg(q, 1.1, 1.8)), by = base + 34;
    if (bw > 1) {
      g.fillStyle = C.coral; g.fillRect(W / 2 - bw / 2, by, bw, 44);
      g.save(); g.beginPath(); g.rect(W / 2 - bw / 2, by, bw, 44); g.clip();
      g.fillStyle = C.dark; g.font = `700 20px ${MONO}`; g.textAlign = 'center'; g.fillText('A REEL CUT LIVE BY THE PAGE', W / 2, by + 29, f.w); g.restore();
      g.textAlign = 'left';
    }
  }
  function drawTitle(g, q) {
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
    titleFrame(g, q); titleWord(g, q); titleSweep(g, q);
  }
  function drawEnd(g, q, dur) {
    const E = S.E; g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
    g.textAlign = 'left'; g.font = `600 18px ${MONO}`; g.fillStyle = '#6b655c'; g.globalAlpha = seg(q, 0.1, 0.5);
    g.fillText('CUT LIVE BY THE PAGE', 72, 150); g.globalAlpha = 1;
    const text = S.title, f = fitText(g, text, 200, W - 144, 700), base = 340;
    g.save(); g.beginPath(); g.rect(0, base - f.size, W, f.size + 24); g.clip(); g.fillStyle = C.bg;
    for (let k = 0, n = Math.min(text.length, 24); k < n; k++) {
      const v = eExpo(seg(q, 0.15 + k * 0.07, 0.75 + k * 0.07)), xa = 72 + g.measureText(text.slice(0, k)).width;
      g.fillText(text[k], xa, base + (1 - v) * f.size * 1.1);
    }
    g.restore();
    g.font = `600 22px ${MONO}`; g.fillStyle = C.bg; g.globalAlpha = seg(q, 0.7, 1.1);
    g.fillText(`${E.shots} SHOTS   ${E.bars} BARS   ${S.bpm} BPM   ${num(secs(E.total))} S`, 76, base + 62); g.globalAlpha = 1;
    endStrip(g, q, base + 100);
    endBand(g, q);
    const c = eInExpo(seg(q, dur - 0.75, dur - 0.05));
    if (c > 0) { g.fillStyle = C.bg; g.fillRect(0, 0, W, H * c); g.fillStyle = C.coral; g.fillRect(0, H * c - 6, W, 6 * (1 - c)); }
  }
  function endStrip(g, q, y) {
    const E = S.E, span = W - 152;
    for (let i = 0; i < E.items.length && i < MAX_LOOP; i++) {
      const it = E.items[i], v = eExpo(seg(q, 0.5 + i * 0.04, 1.0 + i * 0.04)); if (v <= 0) continue;
      const xa = 76 + span * it.start / E.total, w = Math.max(1, span * it.beats / E.total - 3);
      g.fillStyle = it.kind === 'card' ? secOf(it.d)[1] : C.bg; g.fillRect(xa, y + 14 * (1 - v), w * v, 14);
    }
  }
  function endBand(g, q) {
    const bw = W * eExpo(seg(q, 0.3, 1.0)), y = 500, bh = 70; if (bw < 1) return;
    g.fillStyle = C.coral; g.fillRect(0, y, bw, bh);
    g.save(); g.beginPath(); g.rect(0, y, bw, bh); g.clip(); g.font = `700 26px ${MONO}`; g.fillStyle = C.dark;
    const t = S.E.credits, tw = Math.max(1, g.measureText(t).width), x = -((q * 260) % tw);
    for (let k = 0; k < 4 && x + k * tw < W; k++) g.fillText(t, x + k * tw + 20, y + 45);
    g.restore();
  }
  function lowerThird(g, p) {
    const E = S.E, i = itemAt(p), it = E.items[i]; if (it.kind !== 'card') return;
    const q = p - it.start, inn = eExpo(seg(q, 0.3, 1.0)), out = eInExpo(seg(q, it.beats - 0.85, it.beats - 0.35));
    if (inn <= 0 || out >= 1) return;
    const [name, col] = secOf(it.d), idx = i, x = 56, y = 606;
    g.font = `600 36px ${DISPLAY}`; const tw = Math.min(W - 220, g.measureText(it.d.title).width), pw = tw + 56;
    const tag = `${two(idx)} / ${two(E.shots)}   ${name.toUpperCase()}`;
    g.font = `700 14px ${MONO}`; const gw = g.measureText(tag).width + 28;
    g.save(); g.beginPath(); g.rect(x + (pw + 20) * out, y - 60, (pw + 20) * (inn - out), 124); g.clip();
    g.fillStyle = 'rgba(11,11,16,.8)'; g.fillRect(x, y - 6, pw, 58);
    g.fillStyle = col; g.fillRect(x, y - 6, 6, 58); g.fillRect(x, y - 38, gw * eExpo(seg(q, 0.45, 1.1)), 26);
    g.fillStyle = C.dark; g.fillText(tag, x + 14, y - 20);
    g.font = `600 36px ${DISPLAY}`; g.fillStyle = C.cream; g.fillText(it.d.title, x + 26, y + 36 + 18 * (1 - inn), tw);
    g.restore();
  }
  function badge(g, p) {
    const hit = Math.exp(-(p % 1) * 6);
    const x = W - 372, y = H - 70;
    g.fillStyle = 'rgba(11,11,16,.72)'; g.beginPath(); g.roundRect(x, y, 344, 42, 21); g.fill();
    g.fillStyle = C.coral; g.globalAlpha = 0.5 + 0.5 * hit; g.beginPath(); g.arc(x + 24, y + 21, 6 + 2 * hit, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    g.font = `600 17px ${MONO}`; g.fillStyle = C.ink; g.textAlign = 'left'; g.fillText('MUTED PREVIEW  PRESS PLAY', x + 42, y + 27);
  }
  function finish(g) {
    g.drawImage(VIG, 0, 0, W, H);
    g.save(); g.globalAlpha = 0.07; g.globalCompositeOperation = 'overlay';
    const f = EX.reducedMotion && S.mode !== 'rec' ? 0 : S.frameNo;
    g.translate(-hash(f) * 128, -hash(f + 0.5) * 128); g.fillStyle = GRAIN; g.fillRect(0, 0, W + 128, H + 128); g.restore();
  }
  function drawProgram(g, p) {
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    compose(g, p); lowerThird(g, p); finish(g);
    if (S.mode === 'preview') badge(g, p);
  }

  function ruler(g, bx, T, nar) {
    const E = S.E, bars = E.total / 4, per = (bx(4) - bx(0)), every = Math.max(1, Math.ceil((nar ? 26 : 30) / per));
    g.font = `${nar ? 12 : 11}px ${MONO}`; g.textAlign = 'left';
    for (let b = 0; b <= bars && b < MAX_LOOP; b++) {
      const x = bx(b * 4); g.fillStyle = 'rgba(236,231,222,.4)'; g.fillRect(x - 0.5, T - 12, 1, 8);
      if (b < bars && b % every === 0) { g.fillStyle = C.dim; g.fillText(String(b + 1), x + 4, T - 6); }
    }
  }
  function blocks(g, bx, T, B, nar) {
    const E = S.E;
    for (let i = 0; i < E.items.length && i < MAX_LOOP; i++) {
      const it = E.items[i], xa = bx(it.start), xb = bx(it.start + it.beats);
      g.fillStyle = it.kind === 'card' ? secOf(it.d)[1] : it.kind === 'title' ? C.cream : C.paper;
      g.globalAlpha = it.kind === 'card' ? 0.86 : 0.95; g.beginPath(); g.roundRect(xa + 1, T, Math.max(1, xb - xa - 2), B - T, 4); g.fill(); g.globalAlpha = 1;
      if (xb - xa < 26) continue;
      g.save(); g.beginPath(); g.rect(xa + 2, T, xb - xa - 6, B - T); g.clip(); g.fillStyle = C.dark;
      g.font = `700 13px ${DISPLAY}`; g.fillText(it.kind === 'card' ? it.d.title : it.kind === 'title' ? `TITLE  ${S.title}` : 'END CARD', xa + 7, T + 18);
      g.font = `${nar ? 12 : 11}px ${MONO}`; g.globalAlpha = 0.7; g.fillText(`${it.beats} b`, xa + 7, T + 34); g.globalAlpha = 1; g.restore();
    }
    for (let k = 1; k < E.total && k < MAX_LOOP; k++) { g.fillStyle = k % 4 ? 'rgba(8,8,12,.16)' : 'rgba(8,8,12,.4)'; g.fillRect(bx(k) - 0.5, B - (k % 4 ? 8 : 14), 1, k % 4 ? 8 : 14); }
    for (let i = 1; i < E.items.length && i < MAX_LOOP; i++) {
      const it = E.items[i], xc = bx(it.start);
      if (!it.half) { g.fillStyle = C.bg; g.fillRect(xc - 1, T - 2, 2, B - T + 4); continue; }
      const xl = bx(it.start - it.half), xr = bx(it.start + it.half);
      g.fillStyle = 'rgba(8,8,12,.55)'; g.strokeStyle = 'rgba(244,239,230,.85)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(xl, T); g.lineTo(xr, B); g.lineTo(xr, T); g.lineTo(xl, B); g.closePath(); g.fill(); g.stroke();
    }
  }
  function lane(g, bx, p, T, B) {
    const E = S.E;
    for (let k = 0; k < E.total && k < MAX_LOOP; k++) {
      const x = bx(k), cut = E.cuts.has(k), past = k <= p, s = cut ? 7 : k % 4 ? 3 : 5;
      g.fillStyle = cut ? C.amber : k % 4 ? C.dim : C.ink; g.globalAlpha = past ? 1 : 0.35;
      g.fillRect(x - s / 2, (T + B) / 2 - s / 2, s, s);
    }
    g.globalAlpha = 1;
  }
  function timelineFoot(g, p, w, h, nar) {
    const E = S.E, b = Math.min(p, E.total - 0.001), bar = Math.floor(b / 4) + 1, beat = Math.floor(b % 4) + 1;
    const st = S.mode === 'rec' ? ['RECORDING', C.coral] : S.mode === 'play' ? ['PLAYING', C.green] : ['PREVIEW, MUTED', C.dim];
    g.font = `600 ${nar ? 13 : 12}px ${MONO}`; g.textAlign = 'left'; g.fillStyle = st[1]; g.fillText(st[0], 14, h - 12);
    const sx = 14 + g.measureText(st[0] + '  ').width; g.fillStyle = C.ink; g.fillText(`${clock(secs(b))}  bar ${bar} beat ${beat}`, sx, h - 12);
    if (!nar) { g.textAlign = 'right'; g.fillStyle = C.dim; g.fillText(`${E.shots} shots  ${E.bars} bars  ${S.bpm} BPM  ${num(secs(E.total))} s`, w - 14, h - 12); g.textAlign = 'left'; }
  }
  function drawTimeline(g, p) {
    const E = S.E, w = TL.W, h = TL.H, nar = TL.narrow, x0 = 14, span = w - 28, bx = b => x0 + span * b / E.total;
    const T = 30, B = nar ? 80 : 84, LT = B + 6, LB = LT + 16;
    g.fillStyle = C.deep; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0f0f17'; g.fillRect(x0, T, span, B - T);
    ruler(g, bx, T, nar); blocks(g, bx, T, B, nar); lane(g, bx, p, LT, LB);
    const x = bx(Math.min(p, E.total));
    g.fillStyle = '#fff'; g.fillRect(x - 1, T - 14, 2, LB - T + 16);
    g.beginPath(); g.moveTo(x - 7, T - 18); g.lineTo(x + 7, T - 18); g.lineTo(x, T - 9); g.fill();
    timelineFoot(g, p, w, h, nar);
  }

  function audio() {
    if (S.ac) return S.ac;
    const ac = new AudioContext(), comp = ac.createDynamicsCompressor(), master = ac.createGain();
    comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 5; master.gain.value = 0;
    master.connect(comp); comp.connect(ac.destination);
    const n = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = n.getChannelData(0), r = EX.rng(3);
    for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    Object.assign(S, { ac, master, out: comp, noise: n });
    return ac;
  }
  function env(g, at, peak, dec) { g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + dec); }
  function tone(at, type, f0, f1, peak, dec) {
    const ac = S.ac, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, at); if (f1) o.frequency.exponentialRampToValueAtTime(f1, at + 0.14);
    env(g, at, peak, dec); o.connect(g); g.connect(S.master); o.start(at); o.stop(at + dec + 0.02);
  }
  function hiss(at, type, freq, peak, dec) {
    const ac = S.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = S.noise; f.type = type; f.frequency.value = freq; f.Q.value = 0.9; env(g, at, peak, dec);
    s.connect(f); f.connect(g); g.connect(S.master); s.start(at, hash(at) * 0.5); s.stop(at + dec + 0.02);
  }
  function bass(at, f, dur) {
    const ac = S.ac, o = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, at); lp.frequency.exponentialRampToValueAtTime(220, at + dur * 0.6);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.28, at + 0.02); g.gain.setValueAtTime(0.28, at + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(lp); lp.connect(g); g.connect(S.master); o.start(at); o.stop(at + dur + 0.02);
  }
  function mallet(at, f) { tone(at, 'sine', f, 0, 0.26, 0.7); tone(at, 'sine', f * 4, 0, 0.06, 0.18); }
  function voices(s, at, spb) {
    const E = S.E, beat = s / 2, b = beat % 4, closing = beat >= E.total - CLOSE;
    if (beat >= E.total) return;
    if (s % 2) { if (!closing) hiss(at, 'highpass', 7600, 0.12, 0.05); return; }
    if (beat === 0 || beat === E.total - CLOSE) { hiss(at, 'lowpass', 1200, 0.5, 1.4); tone(at, 'sine', 90, 30, 0.6, 1.0); }
    if (!closing || b === 0) tone(at, 'sine', 160, 42, 0.95, 0.38);
    if (!closing && (b === 1 || b === 3)) { hiss(at, 'bandpass', 1500, 0.3, 0.03); hiss(at + 0.012, 'bandpass', 1500, 0.3, 0.03); hiss(at + 0.024, 'bandpass', 1400, 0.34, 0.17); }
    if (b === 0) bass(at, BASS[Math.floor(beat / 4) % 4], spb * (closing ? 4 : 3.6));
    const ci = E.cuts.get(beat);
    if (ci !== undefined) mallet(at, PENTA[(ci * 3) % PENTA.length]);
    if (ci !== undefined && E.items[ci].kind === 'end') { mallet(at, PENTA[0] / 2); mallet(at + 0.01, PENTA[2] / 2); }
  }
  function schedule() {
    if (S.mode === 'preview' || !S.ac) return;
    const spb = 60 / S.bpm, now = S.ac.currentTime, end = S.E.total * 2;
    for (let k = 0; k < 64 && S.next < end && S.t0 + S.next * spb / 2 < now + LOOK; k++) { voices(S.next, S.t0 + S.next * spb / 2, spb); S.next++; }
  }

  function position(dt) {
    if (S.mode === 'preview') { if (!S.drag) S.pos = (S.pos + dt * S.bpm / 60) % S.E.total; return S.pos; }
    const lat = S.mode === 'rec' ? 0 : S.ac.outputLatency || 0, p = (S.ac.currentTime - lat - S.t0) * S.bpm / 60;
    if (p >= S.E.total + 0.25) { stop(); return S.pos; }
    return Math.max(0, p);
  }
  function warmAll() { S.E.items.forEach(it => { if (it.kind === 'card') source(it.d); }); }
  function start(mode) {
    warmAll();
    const ac = audio(); ac.resume().catch(() => {});
    S.mode = mode; S.t0 = ac.currentTime + LEAD; S.next = 0;
    S.master.gain.cancelScheduledValues(ac.currentTime); S.master.gain.setValueAtTime(0.55, ac.currentTime);
    clearInterval(S.timer); S.timer = setInterval(schedule, TICK); schedule(); syncTransport(); wake();
  }
  function stop() {
    if (S.mode === 'preview') return;
    clearInterval(S.timer); S.timer = 0;
    const now = S.ac.currentTime; S.master.gain.cancelScheduledValues(now); S.master.gain.setValueAtTime(S.master.gain.value, now); S.master.gain.linearRampToValueAtTime(0, now + 0.06);
    if (S.mode === 'rec') endRecording();
    S.mode = 'preview'; S.pos = 0; fitProgram(); syncTransport();
  }
  function recNote(text, bad) { UI.note.textContent = text; UI.note.classList.toggle('bad', !!bad); }
  function record() {
    if (S.mode === 'rec') { stop(); return; }
    if (S.rec) return;
    if (typeof MediaRecorder === 'undefined' || !UI.cvP.captureStream) { recNote('This browser has no MediaRecorder, so it cannot record the program. Use a current Chrome, Edge or Firefox, or capture the screen instead.', true); return; }
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    if (!mime) { recNote('This browser cannot record WebM video, so the program cannot be saved here.', true); return; }
    stop(); warmAll();
    const ac = audio(); S.dest = ac.createMediaStreamDestination(); S.out.connect(S.dest);
    S.mode = 'rec'; fitProgram();
    const stream = UI.cvP.captureStream(60); S.dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: REC_BPS });
    S.chunks = []; S.rec = rec;
    rec.ondataavailable = e => { if (e.data && e.data.size) S.chunks.push(e.data); };
    rec.onstop = () => saved(mime, stream);
    rec.start(500); S.watch = setInterval(watch, REC_MS);
    recNote(`Recording ${num(secs(S.E.total))} s at 1280x720, ${mime.replace('video/webm;codecs=', 'WebM ').replace(',', ' + ')}. The file appears here when the reel ends.`);
    start('rec');
  }
  function endRecording() {
    clearInterval(S.watch); S.watch = 0;
    if (S.rec && S.rec.state !== 'inactive') S.rec.stop();
    if (S.dest) { try { S.out.disconnect(S.dest); } catch { S.dest = null; } }
    S.dest = null;
  }
  function saved(mime, stream) {
    stream.getTracks().forEach(t => t.stop());
    const blob = new Blob(S.chunks, { type: 'video/webm' }); S.chunks = []; S.rec = null;
    if (S.url) URL.revokeObjectURL(S.url);
    S.url = URL.createObjectURL(blob);
    const a = UI.dl, mb = (blob.size / 1e6).toFixed(1), codec = mime.includes('vp9') ? 'VP9' : mime.includes('vp8') ? 'VP8' : 'WebM';
    a.href = S.url; a.download = `director-${S.bpm}bpm-${S.E.bars}bars.webm`; a.dataset.bytes = String(blob.size);
    a.textContent = `Download the reel (${mb} MB, ${codec}, 1280x720)`; a.hidden = false;
    recNote(`Saved ${num(secs(S.E.total))} s of video with its sound. The file stays in this tab until you reload.`);
  }

  function fitProgram() {
    const cv = UI.cvP, cw = cv.clientWidth; if (!cw && S.mode !== 'rec') return;
    const w = S.mode === 'rec' ? W : Math.round(cw * devicePixelRatio), h = S.mode === 'rec' ? H : Math.round(w * H / W);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }
  function fitTimeline() {
    const cv = UI.cvT, cw = cv.clientWidth; if (!cw) return;
    TL.narrow = cw < 720; TL.W = Math.round(Math.min(1280, Math.max(480, cw * 1.25))); TL.H = TL.narrow ? 140 : 132;
    const w = Math.round(cw * devicePixelRatio), h = Math.round(w * TL.H / TL.W);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }
  let last = 0, raf = 0, lastRaf = 0;
  const held = () => S.mode === 'preview' && EX.reducedMotion;
  function wake() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }
  function watch() { const now = performance.now(); if (S.mode === 'rec' && now - lastRaf > STALL_MS) draw(now); }
  function tick(now) {
    raf = 0; lastRaf = now;
    if (!S.vis && S.mode !== 'rec') return;
    if (!held()) raf = requestAnimationFrame(tick);
    draw(now);
  }
  function draw(now) {
    const dt = held() ? 0 : Math.min(0.05, last ? (now - last) / 1000 : 1 / 60); last = now;
    S.frameNo++;
    const p = position(dt), gP = UI.gP, gT = UI.gT;
    if (S.mode === 'preview' && S.frameNo % WARM_EVERY === 0) prewarm();
    stepSources(p, dt);
    gP.setTransform(UI.cvP.width / W, 0, 0, UI.cvP.width / W, 0, 0); gP.globalAlpha = 1; gP.globalCompositeOperation = 'source-over';
    drawProgram(gP, p);
    gT.setTransform(UI.cvT.width / TL.W, 0, 0, UI.cvT.width / TL.W, 0, 0);
    drawTimeline(gT, p);
  }

  function pad(rows) {
    const w = rows[0].map((_, c) => Math.max(...rows.map(r => r[c].length)));
    return rows.map(r => r.map((s, c) => c === r.length - 1 ? s : s.padEnd(w[c])).join('  ').trimEnd()).join('\n');
  }
  function shotText() {
    const rows = [['#', 'start', 'bar.beat', 'beats', 'transition in', 'shot']];
    S.E.items.forEach((it, i) => {
      const id = it.kind === 'title' ? 'T' : it.kind === 'end' ? 'E' : String(i), bb = `${Math.floor(it.start / 4) + 1}.${it.start % 4 + 1}`;
      const what = it.kind === 'title' ? `Title card: ${S.title}` : it.kind === 'end' ? 'End card with credits' : `${it.d.title} (${secOf(it.d)[0]})`;
      rows.push([id, num(secs(it.start)) + ' s', bb, String(it.beats), i ? TR[it.tr].label.toLowerCase() : '-', what]);
    });
    return pad(rows);
  }
  function trText() {
    const E = S.E, used = {}; E.items.forEach((it, i) => { if (i) used[it.tr] = (used[it.tr] || 0) + 1; });
    const list = Object.keys(used).map(k => `${used[k]} ${used[k] === 1 ? TR[k].label.toLowerCase() : TR[k].plural}`);
    const sum = list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1] : list[0];
    if (S.style !== 'mixed') return `Use a ${TR[S.style].label.toLowerCase()} on every cut (${sum}), with its midpoint on the beat.`;
    const order = E.items.slice(1).map(it => TR[it.tr].label.toLowerCase()).join(', ');
    return `Pick each transition by energy: an iris on every 4-bar phrase, glitch slices and zoom punches out of high-energy shots, crossfades and pushes into calm ones (${sum}; in order: ${order}). Land the midpoint of every transition on the beat.`;
  }
  function promptText() {
    const E = S.E, cards = E.items.filter(it => it.kind === 'card');
    const names = cards.length ? cards.map(it => `${it.d.title} (${it.beats})`).join(', ') : 'no shots yet';
    return `Cut a ${E.bars}-bar ${S.bpm} BPM reel (${num(secs(E.total))} s, 1280x720 at 60 fps) from live canvas demos, with shot lengths in beats: ${names}. ` +
      `Open on a title card "${S.title}" in Bahnschrift with the letters slamming in on the eighth notes and a beat counter, and close on a paper end card with a scrolling credits band. ` +
      `${trText()} Give every shot a lower third with its title and section that slides in after the cut and out before the next one, and a slow push-in. ` +
      `Score it with a synthesized ${S.bpm} BPM beat in WebAudio: kick on every beat, hats on the off-beats, claps on 2 and 4, one bass note per bar, a mallet hit on every cut and an impact on the title and the end card. Drive the visuals from the audio clock so every cut lands on the beat, and record the canvas and the sound to WebM.`;
  }
  function summary() {
    const E = S.E, notes = [];
    if (E.dropped) notes.push(`${E.dropped} ${E.dropped === 1 ? 'card does' : 'cards do'} not fit in ${S.bars} bars`);
    if (E.looped) notes.push('the cards repeat to fill the bars');
    if (!E.shots) notes.push('pick cards below or press Auto-direct');
    return { text: `${E.shots} shots, ${E.bars} bars, ${num(secs(E.total))} s at ${S.bpm} BPM${notes.length ? '. ' + notes.join('; ') : ''}`, bad: notes.length > 0 };
  }
  function outputs() {
    UI.say.textContent = promptText(); UI.shots.textContent = shotText();
    const s = summary(); UI.sum.textContent = s.text; UI.sum.classList.toggle('bad', s.bad);
    UI.seed.textContent = S.auto ? `seed ${S.seed}` : 'your picks';
  }

  function shotRow(d, i, it) {
    const li = document.createElement('li'), [name, col] = secOf(d);
    li.className = 'director-shot' + (it ? '' : ' director-off');
    li.innerHTML = `<span class="director-chip"></span><button class="director-seek"></button><span class="director-sec"></span><b class="director-len"></b>` +
      `<span class="director-acts"><button data-a="up" aria-label="Move up">&uarr;</button><button data-a="down" aria-label="Move down">&darr;</button><button data-a="del" aria-label="Remove">&times;</button></span>`;
    const chip = /** @type {HTMLElement} */ (li.querySelector('.director-chip')), seek = /** @type {HTMLButtonElement} */ (li.querySelector('.director-seek'));
    chip.textContent = two(i + 1); chip.style.background = col; seek.textContent = d.title; seek.title = 'Jump the preview to this shot';
    /** @type {HTMLElement} */ (li.querySelector('.director-sec')).textContent = name;
    /** @type {HTMLElement} */ (li.querySelector('.director-len')).textContent = it ? `${it.beats} beats, ${TR[it.tr].label.toLowerCase()} in` : 'does not fit';
    seek.onclick = () => { if (!it) return; stop(); S.pos = it.start; wake(); };
    const acts = /** @type {NodeListOf<HTMLButtonElement>} */ (li.querySelectorAll('.director-acts button'));
    acts[0].disabled = i === 0; acts[1].disabled = i === S.picks.length - 1;
    acts[0].onclick = () => movePick(i, -1); acts[1].onclick = () => movePick(i, 1);
    acts[2].onclick = () => { S.picks.splice(i, 1); S.auto = false; changed(); };
    return li;
  }
  function movePick(i, d) { const j = i + d; if (j < 0 || j >= S.picks.length) return; [S.picks[i], S.picks[j]] = [S.picks[j], S.picks[i]]; S.auto = false; changed(); }
  function renderList() {
    const first = new Map(); S.E.items.forEach(it => { if (it.kind === 'card' && !first.has(it.d.id)) first.set(it.d.id, it); });
    UI.list.textContent = '';
    for (let i = 0; i < S.picks.length && i < MAX_SHOTS; i++) UI.list.appendChild(shotRow(S.picks[i], i, i < S.E.shots ? first.get(S.picks[i].id) : null));
  }
  function changed() {
    if (S.mode === 'play') stop();
    buildEdit(); renderList(); outputs(); syncControls();
    S.pos = Math.min(S.pos, S.E.total - 0.01); wake();
  }
  function addPick(d) {
    if (S.mode === 'rec' || S.picks.length >= MAX_SHOTS) return;
    S.picks = S.picks.concat([d]); S.auto = false; changed();
  }

  function buildDom(root) {
    const seg = (k, label, opts) => `<span class="director-seg" data-k="${k}"><span>${label}</span>${opts.map(([v, t]) => `<button data-v="${v}">${t}</button>`).join('')}</span>`;
    const box = (cls, label, copy) => `<div class="director-box ${cls}"><div class="director-bar"><span>${label}</span>${copy ? '<button class="director-copy">Copy</button>' : ''}</div><pre></pre></div>`;
    root.classList.add('director');
    root.innerHTML = `<div class="head"><h3>Director</h3><p class="dim">The page cuts its own reel from the live cards in the catalog. The program below runs a muted preview of the current edit. Press Auto-direct or Shuffle for a new edit, or pick cards yourself, then set the tempo, the length, the transitions and the title. Play starts a synthesized beat, and the cuts, transitions and lower thirds follow its clock. Record saves the program with its sound as a WebM file.</p>
      <div class="btns director-tools"><button class="director-play">Play</button><button class="director-rec">Record</button><button class="director-auto">Auto-direct</button><button class="director-shuffle">Shuffle</button><span class="director-seed"></span></div></div>
      <div class="director-ctl"><label class="director-row"><span>Tempo</span><input type="range" class="director-bpm" min="${MIN_BPM}" max="${MAX_BPM}" step="1"><b></b></label>
      <label class="director-row"><span>Title</span><input type="text" class="director-title" maxlength="14" spellcheck="false" autocomplete="off"></label>
      ${seg('bars', 'Bars', BARS.map(b => [b, b]))}${seg('style', 'Transitions', STYLES.map(s => [s, s === 'mixed' ? 'Mixed' : TR[s].label]))}</div>
      <div class="stage director-stage"><canvas id="director-program" width="${W}" height="${H}" aria-label="Director program monitor"></canvas><canvas id="director-timeline" width="1280" height="132" aria-label="Director timeline"></canvas></div>
      <div class="foot"><div class="director-shead"><span>Shots</span><b class="director-sum"></b><button class="director-clear">Clear</button></div><ol class="director-list"></ol>
      <div class="director-pick"><div class="director-pickbar"><span>Add cards</span><input type="search" class="director-find" placeholder="Search live cards" aria-label="Search live cards">${seg('filter', 'Show', FILTERS)}</div><div class="director-cards"></div></div>
      <div class="director-out"><div class="director-box director-recbox"><div class="director-bar"><span>Recording</span></div><p class="director-note">Record plays the edit once with sound and saves it as a WebM file. The program renders at 1280x720 while it records.</p><a class="director-dl" hidden></a></div>
      ${box('director-say', 'Prompt', true)}${box('director-shots', 'Shot list', true)}</div></div>`;
  }
  function buildPicker() {
    const frag = document.createDocumentFragment();
    for (const d of CARDS.values()) {
      const b = document.createElement('button'), [name, col] = secOf(d);
      b.className = 'director-card'; b.dataset.id = d.id; b.dataset.cat = d.cat; b.dataset.find = (d.title + ' ' + (d.aka || '') + ' ' + name).toLowerCase();
      b.innerHTML = '<i></i><span></span>'; /** @type {HTMLElement} */ (b.firstElementChild).style.background = col; /** @type {HTMLElement} */ (b.lastElementChild).textContent = d.title;
      b.title = `Add ${d.title} (${name})`; b.onclick = () => addPick(d); frag.appendChild(b);
    }
    UI.cards.appendChild(frag);
  }
  function filterPicker() {
    const t = UI.find.value.trim().toLowerCase();
    UI.cards.querySelectorAll('.director-card').forEach(n => {
      const b = /** @type {HTMLElement} */ (n);
      b.hidden = BAD.has(b.dataset.id) || (S.filter !== 'all' && b.dataset.cat !== S.filter) || (t !== '' && !b.dataset.find.includes(t));
    });
  }
  function syncControls() {
    UI.root.querySelectorAll('.director-seg').forEach(sg => sg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === String(S[/** @type {HTMLElement} */ (sg).dataset.k]))));
    UI.bpm.value = String(S.bpm); UI.bpmOut.textContent = `${S.bpm} BPM`;
  }
  function syncTransport() {
    const rec = S.mode === 'rec';
    UI.play.textContent = S.mode === 'play' ? 'Stop' : 'Play'; UI.play.classList.toggle('on', S.mode === 'play'); UI.play.disabled = rec;
    UI.rec.textContent = rec ? 'Stop recording' : 'Record'; UI.rec.classList.toggle('on', rec);
    UI.root.classList.toggle('director-busy', rec);
    UI.root.querySelectorAll('.director-ctl input, .director-ctl button, .director-auto, .director-shuffle, .director-clear, .director-list button, .director-card').forEach(n => { /** @type {HTMLButtonElement} */ (n).disabled = rec; });
  }
  function copyBtn(btn, el) {
    btn.onclick = () => navigator.clipboard.writeText(el.textContent).then(() => { btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = 'Copy'; }, 1200); }, () => { btn.textContent = 'Copy failed'; });
  }
  function bindSegs() {
    UI.root.querySelectorAll('.director-seg button').forEach(n => {
      const b = /** @type {HTMLButtonElement} */ (n), k = /** @type {HTMLElement} */ (b.parentElement).dataset.k;
      b.onclick = () => {
        if (k === 'filter') { S.filter = b.dataset.v; syncControls(); filterPicker(); return; }
        S[k] = k === 'bars' ? Number(b.dataset.v) : b.dataset.v;
        if (k === 'bars' && S.auto) autoEdit();
        changed();
      };
    });
  }
  function bindControls() {
    UI.play.onclick = () => { if (S.mode === 'play') stop(); else start('play'); };
    UI.rec.onclick = record;
    UI.auto.onclick = () => { autoEdit(); changed(); };
    UI.shuffle.onclick = () => { S.seed = 1 + Math.floor(EX.rng(S.seed * 7 + 13)() * 99998); autoEdit(); changed(); };
    UI.clear.onclick = () => { S.picks = []; S.auto = false; changed(); };
    UI.bpm.addEventListener('input', () => { S.bpm = Math.min(MAX_BPM, Math.max(MIN_BPM, Number(UI.bpm.value) || 120)); changed(); });
    UI.title.addEventListener('input', () => { S.title = UI.title.value.trim().toUpperCase() || 'MOTION'; outputs(); wake(); });
    UI.find.addEventListener('input', filterPicker);
    UI.cvP.addEventListener('click', () => { if (S.mode !== 'rec') UI.play.click(); });
    bindSegs(); bindTimeline();
    const btns = UI.root.querySelectorAll('.director-copy'); copyBtn(btns[0], UI.say); copyBtn(btns[1], UI.shots);
  }
  function bindTimeline() {
    const cv = UI.cvT;
    const seek = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * TL.W / r.width; S.pos = Math.min(S.E.total - 0.01, Math.max(0, (x - 14) / (TL.W - 28) * S.E.total)); wake(); };
    cv.addEventListener('pointerdown', e => { if (S.mode !== 'preview') return; S.drag = true; cv.setPointerCapture(e.pointerId); seek(e); });
    cv.addEventListener('pointermove', e => { if (S.drag) seek(e); });
    const end = () => { S.drag = false; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  }
  function assets() {
    VIG = document.createElement('canvas'); VIG.width = 320; VIG.height = 180;
    const v = VIG.getContext('2d'), gr = v.createRadialGradient(160, 90, 40, 160, 90, 190);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.5)'); v.fillStyle = gr; v.fillRect(0, 0, 320, 180);
    const n = document.createElement('canvas'); n.width = n.height = 128; const ng = n.getContext('2d'), img = ng.createImageData(128, 128), r = EX.rng(9);
    for (let i = 0; i < img.data.length; i += 4) { const c = Math.floor(r() * 255); img.data[i] = img.data[i + 1] = img.data[i + 2] = c; img.data[i + 3] = 255; }
    ng.putImageData(img, 0, 0); GRAIN = UI.gP.createPattern(n, 'repeat');
    const rb = EX.rng(11), hs = []; let tot = 0;
    for (let b = 0; b < BANDS; b++) { hs.push(0.4 + rb()); tot += hs[b]; }
    let y = 0; BY = []; BH = []; BT = [];
    for (let b = 0; b < BANDS; b++) { const h = hs[b] / tot * H; BY.push(y); BH.push(h + 1); BT.push(0.3 + 0.4 * rb()); y += h; }
  }
  function grab(root) {
    const q = sel => /** @type {any} */ (root.querySelector(sel));
    Object.assign(UI, { root, play: q('.director-play'), rec: q('.director-rec'), auto: q('.director-auto'), shuffle: q('.director-shuffle'), seed: q('.director-seed'), clear: q('.director-clear'),
      bpm: q('.director-bpm'), bpmOut: q('.director-row b'), title: q('.director-title'), list: q('.director-list'), sum: q('.director-sum'), cards: q('.director-cards'), find: q('.director-find'),
      note: q('.director-note'), dl: q('.director-dl'), say: q('.director-say pre'), shots: q('.director-shots pre'),
      cvP: /** @type {HTMLCanvasElement} */ (document.getElementById('director-program')), cvT: /** @type {HTMLCanvasElement} */ (document.getElementById('director-timeline')) });
    UI.gP = UI.cvP.getContext('2d'); UI.gT = UI.cvT.getContext('2d');
  }
  function init() {
    const root = document.getElementById('director-root');
    if (!root || !window.EX || !EX.cards || !EX.rng) return;
    CARDS = new Map(EX.cards.filter(usable).map(d => [d.id, d]));
    Object.keys(POOL).forEach(k => { POOL[k][0].forEach(id => ENERGY.set(id, 3)); POOL[k][1].forEach(id => ENERGY.set(id, 1)); });
    buildDom(root); grab(root); assets(); buildPicker();
    UI.title.value = S.title;
    autoEdit(); buildEdit(); renderList(); outputs(); syncControls(); syncTransport(); bindControls();
    const ro = new ResizeObserver(() => { fitProgram(); fitTimeline(); wake(); }); ro.observe(UI.cvP); ro.observe(UI.cvT);
    fitProgram(); fitTimeline();
    new IntersectionObserver(es => es.forEach(e => { S.vis = e.isIntersecting; if (S.vis) wake(); else if (S.mode === 'play') stop(); }), { threshold: 0.02 }).observe(UI.root);
    EX.onMotion(wake);
    document.addEventListener('visibilitychange', () => { if (document.hidden && S.mode === 'play') stop(); });
    wake();
  }
  whenShown(document.getElementById('director-root'), init);
})();
