/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// In-page runtime of capture.mjs. Mounts one Playground toy on its own canvas, drives it on a
// virtual clock with a scripted pointer, and returns frames. It is injected before the page's
// own scripts, so the toys read virtual time and a seeded Math.random.
(function () {
  const W = 640, H = 360;

  // ---------- virtual time and seeded random ----------
  let vt = 0, timers = [], timerId = 1;
  const EPOCH = 1764000000000;
  performance.now = () => vt * 1000;
  const RealDate = Date;
  window.Date = /** @type {DateConstructor} */ (/** @type {unknown} */ (class extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(EPOCH + Math.round(vt * 1000)); }
    static now() { return EPOCH + Math.round(vt * 1000); }
  }));
  window.setTimeout = (fn, ms = 0, ...a) => { timers.push({ id: timerId, at: vt + ms / 1000, fn, a }); return timerId++; };
  window.setInterval = (fn, ms = 0, ...a) => { timers.push({ id: timerId, at: vt + ms / 1000, fn, a, every: Math.max(0.001, ms / 1000) }); return timerId++; };
  window.clearTimeout = window.clearInterval = id => { timers = timers.filter(t => t.id !== id); };
  function runTimers() {
    for (;;) {
      const due = timers.filter(t => t.at <= vt).sort((a, b) => a.at - b.at)[0];
      if (!due) return;
      if (due.every) due.at += due.every; else timers = timers.filter(t => t !== due);
      if (typeof due.fn === 'function') due.fn(...due.a);
    }
  }
  function seed(a) {
    Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  seed(1);

  // ---------- sharp redraw: give 2D canvases k times the pixels while the toy still sees 640x360 ----------
  let K = 1;
  const CP = HTMLCanvasElement.prototype, XP = CanvasRenderingContext2D.prototype;
  const wd = Object.getOwnPropertyDescriptor(CP, 'width'), hd = Object.getOwnPropertyDescriptor(CP, 'height');
  const rawGetContext = CP.getContext;
  const raw = { setTransform: XP.setTransform, getTransform: XP.getTransform, drawImage: XP.drawImage, createPattern: XP.createPattern };

  function shim(cv, k) {
    if (cv.__k) return;
    let lw = wd.get.call(cv), lh = hd.get.call(cv);
    cv.__k = k;
    const apply = () => { const c = rawGetContext.call(cv, '2d'); if (c) raw.setTransform.call(c, k, 0, 0, k, 0, 0); };
    wd.set.call(cv, lw * k); hd.set.call(cv, lh * k);
    Object.defineProperty(cv, 'width', { get: () => lw, set: v => { lw = Math.max(0, Math.floor(+v) || 0); wd.set.call(cv, lw * k); apply(); } });
    Object.defineProperty(cv, 'height', { get: () => lh, set: v => { lh = Math.max(0, Math.floor(+v) || 0); hd.set.call(cv, lh * k); apply(); } });
    apply();
  }
  CP.getContext = function (type, ...rest) {
    if (K > 1 && type === '2d' && !this.__k && !this.__plain) {
      const c = rawGetContext.call(this, type, ...rest);
      shim(this, K);
      return c;
    }
    return rawGetContext.call(this, type, ...rest);
  };
  const kOf = ctx => (ctx.canvas && ctx.canvas.__k) || 1;
  XP.setTransform = function (a, b, c, d, e, f) {
    const k = kOf(this);
    if (a === undefined) return raw.setTransform.call(this, k, 0, 0, k, 0, 0);
    if (typeof a === 'object') return raw.setTransform.call(this, k * a.a, k * a.b, k * a.c, k * a.d, k * a.e, k * a.f);
    return raw.setTransform.call(this, k * a, k * b, k * c, k * d, k * e, k * f);
  };
  XP.resetTransform = function () { const k = kOf(this); raw.setTransform.call(this, k, 0, 0, k, 0, 0); };
  XP.getTransform = function () {
    const m = raw.getTransform.call(this), k = kOf(this);
    return k === 1 ? m : new DOMMatrix([m.a / k, m.b / k, m.c / k, m.d / k, m.e / k, m.f / k]);
  };
  // Shadows and filter blur ignore the transform, so they are scaled by hand.
  for (const name of ['shadowBlur', 'shadowOffsetX', 'shadowOffsetY']) {
    const desc = Object.getOwnPropertyDescriptor(XP, name);
    Object.defineProperty(XP, name, { configurable: true, get() { return desc.get.call(this) / kOf(this); }, set(v) { desc.set.call(this, v * kOf(this)); } });
  }
  const fd = Object.getOwnPropertyDescriptor(XP, 'filter');
  Object.defineProperty(XP, 'filter', {
    configurable: true,
    get() { const k = kOf(this), v = fd.get.call(this); return k === 1 ? v : v.replace(/([\d.]+)px/g, (m, n) => n / k + 'px'); },
    set(v) { const k = kOf(this); fd.set.call(this, k === 1 ? v : String(v).replace(/([\d.]+)px/g, (m, n) => n * k + 'px')); },
  });
  XP.drawImage = function (img, ...a) {
    const k = img && img.__k;
    if (k) {
      if (a.length === 2) return raw.drawImage.call(this, img, a[0], a[1], img.width, img.height);
      if (a.length === 8) return raw.drawImage.call(this, img, a[0] * k, a[1] * k, a[2] * k, a[3] * k, a[4], a[5], a[6], a[7]);
    }
    return raw.drawImage.call(this, img, ...a);
  };
  XP.createPattern = function (img, rep) {
    const p = raw.createPattern.call(this, img, rep), k = img && img.__k;
    if (p && k) {
      const own = p.setTransform.bind(p), down = new DOMMatrix([1 / k, 0, 0, 1 / k, 0, 0]);
      own(down);
      p.setTransform = m => own(m ? new DOMMatrix([m.a, m.b, m.c, m.d, m.e, m.f]).multiply(down) : down);
    }
    return p;
  };

  // ---------- one toy ----------
  let L = null, stage = null, out = null, octx = null, ptr = null;

  function mount(id, opts = {}) {
    const d = window.EX.cards.find(c => c.id === id);
    if (!d) throw new Error('no card ' + id);
    vt = 0; timers = []; seed(opts.seed || [...id].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261));
    K = opts.scale || 1;
    document.body.innerHTML = '';
    stage = document.createElement('canvas');
    stage.width = d.w || W; stage.height = d.h || H;
    if (K > 1) shim(stage, K);
    stage.getBoundingClientRect = () => new DOMRect(0, 0, stage.width, stage.height);
    stage.setPointerCapture = stage.releasePointerCapture = () => {};
    stage.hasPointerCapture = () => false;
    document.body.appendChild(stage);
    L = { el: stage, vis: true, t: 0, started: true, d, frame: null, speed: 1, paused: false, acc: 0, p: {} };
    (d.params || []).forEach(q => { L.p[q.key] = q.value; });
    L.frame = d.setup(stage, L);
    out = document.createElement('canvas'); out.__plain = true;
    out.width = (d.w || W) * K; out.height = (d.h || H) * K;
    octx = rawGetContext.call(out, '2d', { alpha: false });
    ptr = { x: stage.width / 2, y: stage.height / 2, down: false, shown: false, pressAt: -9, from: null };
  }

  function send(type) {
    const e = new PointerEvent(type, { clientX: ptr.x, clientY: ptr.y, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: ptr.down ? 1 : 0, bubbles: true, cancelable: true });
    Object.defineProperty(e, 'timeStamp', { value: vt * 1000 }); // flick speeds must not depend on render speed
    stage.dispatchEvent(e);
  }

  const ease = u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const clamp = u => Math.min(1, Math.max(0, u));

  // Ops are the gesture script of one toy; t is seconds from the start of the recording.
  // See source/reel3/README.md for the format.
  function runOps(ops, t, prev) {
    let moved = false;
    for (const op of ops) {
      const starts = op.t > prev && op.t <= t;
      const dur = op.d || 0;
      if (op.move && starts) { [ptr.x, ptr.y] = op.move; ptr.shown = true; moved = true; }
      if (op.down && starts) { if (Array.isArray(op.down)) [ptr.x, ptr.y] = op.down; ptr.shown = true; ptr.down = true; ptr.pressAt = t; send('pointerdown'); }
      if (op.tap && starts) { [ptr.x, ptr.y] = op.tap; ptr.shown = true; send('pointermove'); ptr.down = true; ptr.pressAt = t; send('pointerdown'); op.release = t + 0.09; }
      if (op.release !== undefined && t >= op.release) { ptr.down = false; send('pointerup'); delete op.release; }
      if ((op.glide || op.orbit || op.wiggle) && t >= op.t && prev < op.t + dur) {
        const u = dur ? clamp((t - op.t) / dur) : 1;
        if (starts || !op.start) op.start = [ptr.x, ptr.y];
        if (op.glide) { const e = op.linear ? u : ease(u); ptr.x = op.start[0] + (op.glide[0] - op.start[0]) * e; ptr.y = op.start[1] + (op.glide[1] - op.start[1]) * e; }
        if (op.orbit) { const [cx, cy, rx, ry, turns] = op.orbit; const a = (op.a0 || 0) + u * turns * Math.PI * 2; ptr.x = cx + Math.cos(a) * rx; ptr.y = cy + Math.sin(a) * ry; }
        if (op.wiggle) { const [cx, cy, ax, ay, hz] = op.wiggle; const s = Math.sin((t - op.t) * hz * Math.PI * 2); ptr.x = cx + ax * s; ptr.y = cy + ay * s; }
        ptr.shown = true; moved = true;
      }
      if (op.up && starts) { ptr.down = false; send('pointerup'); }
      if (op.leave && starts) { send('pointerleave'); ptr.shown = false; }
      if (op.button && starts) {
        const c = (L.d.controls || []).find(x => x.label === op.button);
        if (!c) throw new Error(L.d.id + ': no button ' + op.button);
        c.fn(L);
      }
      if (op.param && starts) { L.p[op.param[0]] = op.param[1]; }
    }
    if (moved) send('pointermove');
  }

  function cursor(g, t) {
    if (!ptr.shown) return;
    const x = ptr.x, y = ptr.y, age = t - ptr.pressAt;
    g.save();
    g.lineJoin = 'round';
    if (age >= 0 && age < 0.45) {
      g.strokeStyle = `rgba(255,90,54,${1 - age / 0.45})`; g.lineWidth = 2;
      g.beginPath(); g.arc(x, y, 5 + age * 42, 0, Math.PI * 2); g.stroke();
    }
    if (ptr.down) { g.fillStyle = 'rgba(255,90,54,0.32)'; g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fill(); }
    const s = ptr.down ? 0.9 : 1;
    g.translate(x, y); g.scale(s, s);
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 6; g.shadowOffsetY = 2;
    g.beginPath();
    [[0, 0], [0, 19], [4.7, 14.8], [7.8, 21.6], [11, 20.2], [8, 13.6], [14, 13.2]].forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b));
    g.closePath();
    g.fillStyle = '#f4efe6'; g.fill();
    g.shadowColor = 'transparent';
    g.strokeStyle = '#ff5a36'; g.lineWidth = 1.6; g.stroke();
    g.restore();
  }

  // Runs the toy for `warmup` seconds without recording, then `frames` frames at `fps`.
  // pick: frame indexes to return (all when missing). The simulation always steps at 60 Hz or finer.
  function record({ ops = [], warmup = 0, fps = 60, frames = 60, pick = null, showCursor = true, quality = 0.95, start = 0 }) {
    const sub = Math.max(1, Math.round(60 / fps)), dt = 1 / fps / sub;
    const res = [];
    const step = () => { vt += dt; L.t += dt; runTimers(); L.frame(L.t, dt); };
    if (start === 0) {
      const n = Math.round(warmup / dt);
      for (let i = 0; i < n; i++) step();
      record.origin = vt;
      ops.forEach(o => { delete o.start; delete o.release; });
      record.ops = ops;
      record.prev = -1;
    }
    const wanted = pick && new Set(pick);
    const lw = stage.width, lh = stage.height;
    for (let i = start; i < start + frames; i++) {
      let t = 0;
      for (let s = 0; s < sub; s++) {
        t = vt + dt - record.origin;
        runOps(record.ops, t, record.prev);
        record.prev = t;
        step();
      }
      if (wanted && !wanted.has(i)) continue;
      raw.setTransform.call(octx, 1, 0, 0, 1, 0, 0);
      octx.fillStyle = '#0b0b10'; octx.fillRect(0, 0, out.width, out.height);
      raw.drawImage.call(octx, stage, 0, 0);
      raw.setTransform.call(octx, out.width / lw, 0, 0, out.height / lh, 0, 0);
      if (showCursor) cursor(octx, t);
      res.push(out.toDataURL('image/jpeg', quality));
    }
    return res;
  }

  window.RT = { mount, record };
})();
