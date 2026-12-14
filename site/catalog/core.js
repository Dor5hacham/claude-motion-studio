/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// The card runtime of index.html. EX.index registers every card from the card index and
// loads a card file when one of its cards is first built; EX.add registers a card or gives
// an indexed card its real setup. EX.build makes the light card shells, and EX.ensure builds
// a card's body when it comes near the viewport. Each card's setup(stage, L) returns
// frame(t, dt), which the loop calls only while the card is on screen and its shader
// programs are linked. GPU cards share one WebGL2 context through EX.G and copy their
// result into their own 2D canvas.
(function () {
  const EX = (window.EX = /** @type {any} */ ({ cards: [] }));
  EX.C = { bg: '#0b0b10', cream: '#f4efe6', coral: '#ff5a36', amber: '#ffb020', cyan: '#2bc4e6', violet: '#7a5cff', navy: '#1d1b3a', paper: '#efe8dc', green: '#5fd38d' };
  EX.PAL = [EX.C.coral, EX.C.amber, EX.C.cyan, EX.C.violet, EX.C.cream];
  EX.clamp01 = x => Math.min(1, Math.max(0, x));
  EX.lerp = (a, b, t) => a + (b - a) * t;
  EX.seg = (t, a, b) => EX.clamp01((t - a) / (b - a));
  EX.ease = {
    out: x => 1 - Math.pow(1 - x, 3),
    inOut: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
    expo: x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x),
    back: x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
    inExpo: x => x <= 0 ? 0 : Math.pow(2, 10 * x - 10),
  };
  EX.rng = function (a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  // 3D value noise in [0,1], smooth enough for flow fields and terrain.
  const P = new Uint8Array(512); { const r = EX.rng(7); const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  function grad(h, x, y, z) { const u = h < 8 ? x : y, v = h < 4 ? y : (h === 12 || h === 14 ? x : z); return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); }
  EX.noise = function (x, y, z = 0) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
    x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
    const u = fade(x), v = fade(y), w = fade(z);
    const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
    const L = EX.lerp;
    return 0.5 + 0.5 * L(L(L(grad(P[AA] & 15, x, y, z), grad(P[BA] & 15, x - 1, y, z), u), L(grad(P[AB] & 15, x, y - 1, z), grad(P[BB] & 15, x - 1, y - 1, z), u), v),
      L(L(grad(P[AA + 1] & 15, x, y, z - 1), grad(P[BA + 1] & 15, x - 1, y, z - 1), u), L(grad(P[AB + 1] & 15, x, y - 1, z - 1), grad(P[BB + 1] & 15, x - 1, y - 1, z - 1), u), v), w);
  };

  // ---------- shared WebGL2 ----------
  const G = (EX.G = /** @type {any} */ ({}));
  G.canvas = document.createElement('canvas'); G.canvas.width = 960; G.canvas.height = 540;
  G.gl = G.canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false });
  const gl = G.gl;
  const realClock = performance.now === Performance.prototype.now;
  const KHR = gl && realClock && gl.getExtension('KHR_parallel_shader_compile');
  function check(r) {
    r.sh.forEach((s, i) => { if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s) + '\n' + (i ? r.fs : G.VS)); });
    if (!gl.getProgramParameter(r.p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(r.p));
  }
  if (gl) {
    G.floatOK = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    G.vao = gl.createVertexArray();
    G.VS = `#version 300 es
const vec2 Q[3]=vec2[](vec2(-1,-1),vec2(3,-1),vec2(-1,3));
out vec2 vUv; void main(){vec2 p=Q[gl_VertexID]; vUv=p*.5+.5; gl_Position=vec4(p,0,1);}`;
    G.HEAD = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform float uT; uniform vec2 uRes;
const float PI=3.14159265;
float hash21(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec2 hash22(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.xx+p3.yz)*p3.zy);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){s+=a*vnoise(p);p=m*p;a*=.5;}return s;}
vec3 pal(float t,vec3 a,vec3 b,vec3 c,vec3 d){return a+b*cos(6.28318*(c*t+d));}
`;
    G.prog = function (fsBody) {
      const p = gl.createProgram(), fs = G.HEAD + fsBody;
      const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; };
      const r = { p, fs, sh: [mk(gl.VERTEX_SHADER, G.VS), mk(gl.FRAGMENT_SHADER, fs)] };
      gl.linkProgram(p);
      if (KHR && building) building.wait.push(r); else check(r);
      const u = new Proxy(Object.create(null), { get: (c, k) => k in c ? c[k] : (c[k] = gl.getUniformLocation(p, String(k))) });
      return { p, u };
    };
    // Render target; float targets hold simulation state.
    G.target = function (w, h, float = false, linear = true) {
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      const f = float && G.floatOK;
      gl.texImage2D(gl.TEXTURE_2D, 0, f ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, f ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      const flt = linear ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, flt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, flt);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { tex, fb, w, h };
    };
    G.pingpong = function (w, h, float, linear) { const a = G.target(w, h, float, linear), b = G.target(w, h, float, linear); return { read: a, write: b, swap() { const t = this.read; this.read = this.write; this.write = t; } }; };
    // Draw a program into a target (or the shared canvas when target is null).
    G.draw = function (prog, target, uniforms = {}, w, h) {
      const tw = target ? target.w : w, th = target ? target.h : h;
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null); gl.viewport(0, 0, tw, th);
      gl.useProgram(prog.p); let unit = 0;
      for (const [k, v] of Object.entries(uniforms)) {
        const loc = prog.u[k]; if (loc == null) continue;
        if (v && v.tex) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(loc, unit++); }
        else if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(loc, unit++); }
        else if (typeof v === 'number') gl.uniform1f(loc, v);
        else if (v.length === 2) gl.uniform2fv(loc, v); else if (v.length === 3) gl.uniform3fv(loc, v); else if (v.length === 4) gl.uniform4fv(loc, v);
      }
      if (prog.u.uRes) gl.uniform2f(prog.u.uRes, tw, th);
      gl.bindVertexArray(G.vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    // Copy the bottom-left w x h of the shared canvas into a demo's 2D context.
    G.copy = function (ctx, w, h) { ctx.drawImage(G.canvas, 0, G.canvas.height - h, w, h, 0, 0, w, h); };
    // Simple full-screen shader demo: body defines mainImage-style code writing o.
    G.simple = function (fsBody) {
      return (stage, L) => {
        const ctx = stage.getContext('2d'); const prog = G.prog(fsBody); const st = { mode: 0 };
        if (L) L.state = st;
        // Tweak values become uniforms: L.p.size is sent as uSize.
        const asUniforms = () => { const u = {}; if (L) for (const k in L.p) u['u' + k[0].toUpperCase() + k.slice(1)] = L.p[k]; return u; };
        return t => { G.draw(prog, null, Object.assign({ uT: t, uMode: st.mode }, asUniforms()), stage.width, stage.height); G.copy(ctx, stage.width, stage.height); };
      };
    };
  }

  // ---------- cards ----------
  const TAG = { CPU: 'cpu', GPU: 'gpu', WEB: 'web', ENGINE: 'engine' };
  let building = null;
  const stageListeners = new WeakMap();
  function trackListeners(el) {
    if (stageListeners.has(el)) return stageListeners.get(el);
    const list = [], add = el.addEventListener, remove = el.removeEventListener;
    el.addEventListener = function (type, fn, opts) { list.push([type, fn, opts]); return add.call(el, type, fn, opts); };
    el.removeEventListener = function (type, fn, opts) { const i = list.findIndex(x => x[0] === type && x[1] === fn); if (i >= 0) list.splice(i, 1); return remove.call(el, type, fn, opts); };
    stageListeners.set(el, list); return list;
  }
  function runSetup(L) {
    const list = trackListeners(L.el);
    for (const [type, fn, opts] of list.splice(0)) L.el.removeEventListener(type, fn, opts);
    L.wait = []; building = L;
    try { L.frame = L.d.setup(L.el, L); } catch (err) { console.error(L.d.id, err); }
    building = null; L.still = L.paused;
  }

  // ---------- motion preference ----------
  const MOTION_KEY = 'motion-studio-motion', STILL_T = 1.5, STILL_DT = 1 / 60, STEP_HZ = 60, MAX_STEPS = 8, CARD_FRAME_MS = 1000 / 60, LAG_EASE = 0.1, IDLE_POLL_MS = 250;
  const osReduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const motionSubs = [];
  function storedMotion() { try { return localStorage.getItem(MOTION_KEY); } catch (err) { return null; } }
  function wantsReduced() { const s = storedMotion(); return s === 'off' || (s !== 'on' && !!(osReduce && osReduce.matches)); }
  function showPaused(L) {
    L.pauseB.textContent = L.paused ? 'Play' : 'Pause'; L.pauseB.classList.toggle('on', L.paused); L.card.classList.toggle('playing', !L.paused);
    if (L.d.kind === 'video' && L.started) { if (L.paused || !L.vis) L.el.pause(); else L.el.play().catch(() => {}); }
  }
  function applyMotion(reduced) {
    if (reduced === EX.reducedMotion) return;
    EX.reducedMotion = reduced; document.documentElement.classList.toggle('motion-off', reduced);
    for (const L of EX.loops) {
      if (reduced && !L.paused) { L.paused = L.held = true; showPaused(L); }
      else if (!reduced && L.held) { L.paused = L.held = false; showPaused(L); }
    }
    motionSubs.forEach(fn => fn(reduced));
  }
  EX.reducedMotion = wantsReduced();
  document.documentElement.classList.toggle('motion-off', EX.reducedMotion);
  EX.setMotion = function (on) { try { localStorage.setItem(MOTION_KEY, on ? 'on' : 'off'); } catch (err) { console.warn('motion choice not saved', err); } applyMotion(!on); };
  EX.onMotion = function (fn) { motionSubs.push(fn); };
  if (osReduce) osReduce.addEventListener('change', () => applyMotion(wantsReduced()));
  function drawStill(L) {
    L.still = false;
    try { for (let i = Math.round(STILL_T / STILL_DT); i > 0; i--) { L.t += STILL_DT; L.frame(L.t, STILL_DT); } }
    catch (err) { console.error(L.d.id, err); L.frame = null; }
  }

  const CARD_BASE = new URL('./', /** @type {HTMLScriptElement} */ (document.currentScript).src).href;
  const fileOf = new Map(), fileLoads = Object.create(null), waiting = new Map();
  function loadCardFile(file) {
    if (!fileLoads[file]) fileLoads[file] = new Promise(res => {
      const sc = document.createElement('script'); sc.src = CARD_BASE + file; sc.async = false;
      sc.onload = () => res(true);
      sc.onerror = () => { delete fileLoads[file]; console.error('card file did not load: ' + sc.src); res(false); };
      document.head.appendChild(sc);
    });
    return fileLoads[file];
  }
  EX.cardCode = function (d) { const f = d && fileOf.get(d); return f ? loadCardFile(f) : Promise.resolve(true); };
  function runLoaded(d, stub, stage, L, viaLoop) {
    if (d.setup === stub) { console.error(d.id + ': its card file did not define it'); return; }
    if (viaLoop) { L.wait = []; building = L; }
    try { L.frame = d.setup(stage, L); } catch (err) { L.frame = null; console.error(d.id, err); }
    if (viaLoop) building = null;
    if (!L.card && stage.getContext && !stage.getContext('2d')) L.frame = null;
    L.t = 0; L.still = L.paused;
  }
  function deferSetup(d) {
    const stub = function (stage, L) {
      const tok = L.codeTok = {}, viaLoop = building === L;
      EX.cardCode(d).then(ok => { if (ok && L.codeTok === tok) runLoaded(d, stub, stage, L, viaLoop); });
      return () => {};
    };
    return stub;
  }
  function deferControl(d, c) {
    const stub = L => EX.cardCode(d).then(ok => { if (ok && c.fn !== stub) c.fn(L); });
    return stub;
  }
  EX.index = function (files, rows) {
    if (!Array.isArray(files) || !Array.isArray(rows)) throw new TypeError('EX.index: needs a file array and a row array');
    for (const [fi, d, needsGL] of rows) {
      if (needsGL && !gl) continue;
      d.setup = deferSetup(d); (d.controls || []).forEach(c => { c.fn = deferControl(d, c); });
      fileOf.set(d, files[fi]); waiting.set(d.id, d); EX.cards.push(d);
    }
    if (!realClock) files.forEach(loadCardFile);
  };
  EX.add = function (d) {
    const s = waiting.get(d.id);
    if (!s) { EX.cards.push(d); return; }
    waiting.delete(d.id); s.setup = d.setup;
    (s.controls || []).forEach((c, i) => { c.fn = d.controls[i].fn; });
  };
  // Adds tweak sliders (and optionally a templated prompt) to a card registered elsewhere.
  EX.tweak = function (id, params, prompt) { const d = EX.cards.find(c => c.id === id); if (!d) { console.warn('EX.tweak: no card', id); return; } d.params = params; if (prompt) d.prompt = prompt; };
  // Fills {key} placeholders in a prompt with the current tweak values.
  const fill = (txt, d, p) => txt.replace(/\{(\w+)\}/g, (m, k) => { const q = (d.params || []).find(x => x.key === k); if (!q || p[k] === undefined) return m; const dec = q.dec !== undefined ? q.dec : (String(q.step).split('.')[1] || '').length; return (+p[k]).toFixed(dec) + (q.unit || ''); });
  // A combo card names the cards it is built from (d.mix: card ids) as links, joined by a plus.
  const mixOf = d => {
    if (!d.mix) return '';
    const parts = d.mix.map(id => { const c = EX.cards.find(x => x.id === id); if (!c) console.error('mix: no card ' + id + ' in ' + d.id); return `<a href="#ex-${id}">${c ? c.title : id}</a>`; });
    return `<p class="mix"><b>Built from:</b> ${parts.join(' <i>+</i> ')}</p>`;
  };
  EX.mixOf = mixOf;
  EX.fill = fill;
  // DOM stages are laid out at 640 x 360; --k scales one to its card width (site/css/cards.css).
  const fitDom = new ResizeObserver(es => es.forEach(e => /** @type {HTMLElement} */ (e.target.firstElementChild).style.setProperty('--k', String(e.contentRect.width / 640))));
  const shells = new Map(), built = new Map();
  let nearRoot = null;
  function makeShell(d, host, byId) {
    const card = document.createElement('article'); card.className = 'ex'; card.id = 'ex-' + d.id;
    card.dataset.search = (d.title + ' ' + d.aka + ' ' + d.tool + ' ' + d.cat + ' ' + (d.mix || []).map(id => (byId.get(id) || { title: '' }).title).join(' ')).toLowerCase();
    card.dataset.kind = d.kind === 'video' ? 'clip' : 'live'; card.dataset.sliders = d.params ? '1' : ''; card.dataset.runs = d.runs;
    const sw = document.createElement('div'); sw.className = 'stagewrap';
    const ph = document.createElement('div'); ph.className = d.controls ? 'ex-ph has-ctl' : 'ex-ph';
    card.append(sw, ph); host.appendChild(card);
    shells.set(card, d); if (!nearRoot || nearRoot.contains(card)) near.observe(card);
  }
  EX.nearIn = function (root) {
    nearRoot = root || null; near.disconnect();
    for (const card of shells.keys()) if (!nearRoot || nearRoot.contains(card)) near.observe(card);
  };
  EX.build = function () {
    const byId = new Map(EX.cards.map(d => [d.id, d]));
    for (const d of EX.cards) { const host = document.getElementById('cat-' + d.cat); if (host) makeShell(d, host, byId); }
    document.querySelectorAll('article.ex').forEach((a, i) => { /** @type {HTMLElement} */ (a).dataset.no = String(i + 1).padStart(3, '0'); });
    document.querySelectorAll('section.cat').forEach(sec => { const n = sec.querySelectorAll('article.ex').length; const h = sec.querySelector('h2'); if (h && n) { const c = document.createElement('span'); c.className = 'count'; c.textContent = n + (n === 1 ? ' card' : ' cards'); h.appendChild(c); } });
  };
  function makeStage(d) {
    let stage;
    if (d.kind === 'dom') { stage = document.createElement('div'); stage.className = 'domstage'; }
    else if (d.kind === 'video') { stage = document.createElement('video'); stage.muted = true; stage.loop = true; stage.playsInline = true; stage.dataset.src = d.src; }
    else { stage = document.createElement('canvas'); stage.width = d.w || 640; stage.height = d.h || 360; }
    return stage;
  }
  // Playback bar: pause, replay, speed; plus a Tweak toggle when the demo has its own parameters.
  function makeBar(L) {
    const d = L.d, stage = L.el, bar = document.createElement('div'); bar.className = 'tweakbar';
    bar.innerHTML = `<button class="tb-pause">Pause</button><button class="tb-replay">Replay</button><label class="tb-speed">Speed <input type="range" min="0.25" max="3" step="0.25" value="1"><b>1x</b></label>${d.params ? '<button class="tb-tweak">Tweak</button>' : ''}${d.kind === 'video' && d.audio ? '<button class="tb-sound">Sound</button>' : ''}`;
    const pauseB = L.pauseB = /** @type {HTMLButtonElement} */ (bar.querySelector('.tb-pause'));
    pauseB.onclick = () => { L.paused = !L.paused; L.held = false; showPaused(L); };
    showPaused(L);
    /** @type {HTMLButtonElement} */ (bar.querySelector('.tb-replay')).onclick = () => { L.t = 0; L.acc = 0; if (d.kind === 'video') { stage.currentTime = 0; return; } if (!L.started) return; if (d.kind === 'dom') stage.innerHTML = ''; runSetup(L); };
    const sp = /** @type {HTMLInputElement} */ (bar.querySelector('.tb-speed input')), spL = bar.querySelector('.tb-speed b');
    // Clips with a soundtrack start muted; the Sound button unmutes this one video.
    const soundB = /** @type {HTMLButtonElement} */ (bar.querySelector('.tb-sound'));
    if (soundB) soundB.onclick = () => { const v = /** @type {HTMLVideoElement} */ (stage); v.muted = !v.muted; soundB.classList.toggle('on', !v.muted); soundB.textContent = v.muted ? 'Sound' : 'Sound on'; };
    sp.oninput = () => { L.speed = +sp.value; spL.textContent = L.speed + 'x'; if (d.kind === 'video') stage.playbackRate = L.speed; };
    return bar;
  }
  function makePanel(L, bar, say) {
    const d = L.d, card = L.card, panel = document.createElement('div'); panel.className = 'tweakpanel'; panel.hidden = true;
    d.params.forEach(q => {
      const row = document.createElement('label'); row.innerHTML = `<span>${q.label}</span><input type="range" min="${q.min}" max="${q.max}" step="${q.step}" value="${q.value}"><b></b>`;
      const inp = row.querySelector('input'), out = row.querySelector('b');
      const show = () => { out.textContent = fill('{' + q.key + '}', d, L.p); };
      inp.oninput = () => { L.p[q.key] = +inp.value; show(); say.textContent = fill(d.prompt, d, L.p); card.dispatchEvent(new Event('tweak')); if (q.restart && L.started) /** @type {HTMLButtonElement} */ (bar.querySelector('.tb-replay')).click(); };
      show(); panel.appendChild(row);
    });
    const reset = document.createElement('button'); reset.textContent = 'Reset values'; reset.onclick = () => { panel.querySelectorAll('input').forEach((inp, i) => { inp.value = d.params[i].value; inp.dispatchEvent(new Event('input', { bubbles: true })); }); }; panel.appendChild(reset);
    /** @type {HTMLButtonElement} */ (bar.querySelector('.tb-tweak')).onclick = e => { panel.hidden = !panel.hidden; /** @type {HTMLElement} */ (e.target).classList.toggle('on', !panel.hidden); };
    return panel;
  }
  function makeControls(L) {
    const row = document.createElement('div'); row.className = 'ctl';
    L.d.controls.forEach(c => { const b = document.createElement('button'); b.textContent = c.label; if (c.on) b.classList.add('on'); b.onclick = () => { if (c.group !== false) row.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on'); c.fn(L); }; row.appendChild(b); });
    return row;
  }
  function makeInfo(L) {
    const d = L.d, info = document.createElement('div'); info.className = 'info';
    info.innerHTML = `<h3>${d.title}</h3><p class="lede">${d.notice}</p>
        <div class="tags"><span class="tag ${TAG[d.runs] || 'cpu'}">${d.runs}</span><span class="tool">${d.tool}</span><span class="no">No. ${L.card.dataset.no}</span></div>
        <div class="foot"><button type="button" class="proofopen" aria-haspopup="dialog">Pull a galley proof</button><button type="button" class="copy">Copy prompt</button></div>
        <div class="say" hidden><span></span></div>`;
    const say = info.querySelector('.say span'); say.textContent = fill(d.prompt, d, L.p);
    /** @type {HTMLButtonElement} */ (info.querySelector('.copy')).onclick = e => { navigator.clipboard.writeText(say.textContent).then(() => { /** @type {HTMLElement} */ (e.target).textContent = 'Copied'; setTimeout(() => /** @type {HTMLElement} */ (e.target).textContent = 'Copy prompt', 1200); }, err => console.warn('copy failed', err)); };
    return info;
  }
  function watchHot(L) {
    const on = () => { L.hot = true; wake(); }, off = () => { L.hot = false; };
    L.card.addEventListener('pointerenter', on); L.card.addEventListener('pointerleave', off);
    L.card.addEventListener('focusin', on); L.card.addEventListener('focusout', off);
    L.card.addEventListener('click', wake); L.card.addEventListener('input', wake);
  }
  EX.ensure = function (card) {
    if (!card) return null;
    const had = built.get(card); if (had) return had;
    const d = shells.get(card); if (!d) return null;
    shells.delete(card); near.unobserve(card); if (waiting.has(d.id)) EX.cardCode(d);
    const stage = makeStage(d), sw = card.querySelector('.stagewrap');
    const L = { el: stage, card, pauseB: null, vis: false, t: 0, started: false, d, frame: null, speed: 1, paused: EX.reducedMotion, held: EX.reducedMotion, still: false, acc: 0, p: {}, wait: [] };
    (d.params || []).forEach(q => { L.p[q.key] = q.value; });
    const info = makeInfo(L), bar = makeBar(L);
    sw.appendChild(stage); if (d.kind === 'dom') fitDom.observe(sw);
    card.querySelector('.ex-ph').replaceWith(bar);
    if (d.params) card.appendChild(makePanel(L, bar, info.querySelector('.say span')));
    if (d.controls) card.appendChild(makeControls(L));
    card.appendChild(info);
    built.set(card, L); EX.loops.push(L);
    io.observe(stage); watchHot(L);
    return L;
  };
  EX.loops = [];
  const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) EX.ensure(e.target); }), { rootMargin: '100% 0px' });
  const io = new IntersectionObserver(es => es.forEach(e => {
    const L = EX.loops.find(l => l.el === e.target); if (!L) return; L.vis = e.isIntersecting; wake();
    if (L.vis && !L.started) {
      L.started = true;
      if (L.d.kind === 'video') { L.el.src = L.el.dataset.src; L.el.playbackRate = L.speed; }
      else runSetup(L);
    }
    if (L.d.kind === 'video') { if (L.vis && !L.paused) L.el.play().catch(() => {}); else L.el.pause(); }
  }), { rootMargin: '100px', threshold: 0.01 });
  let last = performance.now(), raf = 0, timer = 0, firedAt = 0, lag = 0, due = 0;
  function wake() { if (raf) return; clearTimeout(timer); timer = 0; firedAt = 0; raf = requestAnimationFrame(tick); }
  function frameAgain() { timer = 0; firedAt = performance.now(); raf = requestAnimationFrame(tick); }
  function chain() { firedAt = 0; raf = requestAnimationFrame(tick); }
  function schedule(now, busy, hot) {
    if (!realClock || hot) { chain(); return; }
    if (!busy) { timer = setTimeout(frameAgain, IDLE_POLL_MS); return; }
    due = now - due > CARD_FRAME_MS ? now + CARD_FRAME_MS : due + CARD_FRAME_MS;
    const wait = due - performance.now() - lag;
    if (wait > 1) timer = setTimeout(frameAgain, wait); else chain();
  }
  // Demos marked stepped advance one simulation step per call, so speed changes how many calls run per frame.
  function tick(now) {
    raf = 0;
    if (firedAt) lag += (Math.max(0, now - firedAt) - lag) * LAG_EASE;
    const frameMs = now - last, dt = Math.min(0.05, frameMs / 1000); last = now; let stills = 1, busy = false, hot = false;
    for (const L of EX.loops) {
      while (L.wait.length && gl.getProgramParameter(L.wait[0].p, KHR.COMPLETION_STATUS_KHR)) check(L.wait.shift());
      if (L.wait.length) { busy = true; continue; }
      if (!L.vis || !L.frame) continue;
      if (L.paused) { if (L.still && stills-- > 0) drawStill(L); if (L.still) busy = true; continue; }
      busy = true; if (L.hot) hot = true;
      L.pend = (L.pend || 0) + dt;
      if (realClock && !L.hot && now - (L.drawnAt || 0) + frameMs / 2 < CARD_FRAME_MS) continue;
      const step = Math.min(0.05, L.pend); L.pend = 0; L.drawnAt = now;
      try {
        if (L.d.stepped) { L.acc += L.speed * step * STEP_HZ; for (let k = 0; L.acc >= 1 && k < MAX_STEPS; k++) { L.acc -= 1; L.t += 1 / STEP_HZ; L.frame(L.t, 1 / STEP_HZ); } L.acc = Math.min(L.acc, 1); }
        else { L.t += step * L.speed; L.frame(L.t, step * L.speed); }
      } catch (err) { console.error(L.d.id, err); L.frame = null; }
    }
    schedule(now, busy, hot);
  }
  wake();
})();
