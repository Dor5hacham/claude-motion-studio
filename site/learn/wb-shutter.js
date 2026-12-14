/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

/* Motion workbench: shutter and motion blur lab. Averages sub-frames over the open shutter at a chosen frame rate and writes Blender, After Effects, Canvas and prompt settings. */
whenShown(document.getElementById('wb-shutter'), () => {
  const FPS_LIST = [12, 24, 25, 30, 48, 60], MAX_N = 32, PX_PER_SAMPLE = 2, SPOKES = 8, WR = 80, BALL_R = 26, GAP = 48, PICKET = 18;
  const SW = 640, SH = 300, AW = 384, AH = 180, STRIP = 6, SLOW = 0.25, MAX_SPEED = 4000, EPS = 1e-9, TAU = Math.PI * 2;
  /** @type {[string, string, number, number, number][]} */
  const PRESETS = [['Film look', 'ball', 24, 180, 960], ['Strobe', 'ball', 24, 30, 1600], ['Smear', 'ball', 24, 360, 1600], ['Wagon wheel', 'wheel', 24, 90, 1450], ['Fence judder', 'fence', 24, 180, 1050]];
  const num = (x, d) => String(+x.toFixed(d));
  const sgn = (x, d) => (+x.toFixed(d) > 0 ? '+' : '') + num(x, d);
  const mod = (a, m) => ((a % m) + m) % m;
  const alias = p => p - Math.round(p);
  const half = a => Math.abs(Math.abs(a) - 0.5) < EPS;

  function calc(s) {
    const T = 1 / s.fps, e = s.angle / 360 * T, blur = s.speed * e, step = s.speed * T;
    const n = Math.min(MAX_N, Math.max(1, Math.ceil(blur / PX_PER_SAMPLE - EPS)));
    const rps = s.speed / (TAU * WR), wg = rps * T * SPOKES, wa = alias(wg), fg = step / GAP, fa = alias(fg);
    return {
      T, e, inv: 360 * s.fps / s.angle, blur, step, n, duty: s.angle / 360, rps, rpm: rps * 60,
      wg, wa, arpm: wa / SPOKES * s.fps * 60, wstill: s.fps / SPOKES * TAU * WR,
      fg, fa, apan: fa * GAP * s.fps, fstill: GAP * s.fps,
    };
  }
  const sampleTime = (f, i, c, fps) => f / fps - c.e / 2 + (i + 0.5) / c.n * c.e;

  function seen(p, a) {
    if (p < 0.5 - EPS) return 'true';
    if (half(a)) return 'flicker';
    if (Math.abs(a) < EPS) return 'still';
    return a > 0 ? 'forward' : 'backward';
  }

  function wheelText(c) {
    const k = seen(c.wg, c.wa);
    if (k === 'true') return `${num(c.rpm, 1)} rpm, reads right`;
    if (k === 'flicker') return `${num(Math.abs(c.arpm), 1)} rpm, direction flickers`;
    if (k === 'still') return '0 rpm, spokes stand still';
    return `${sgn(c.arpm, 1)} rpm, ${k}`;
  }

  function fenceText(c) {
    const k = seen(c.fg, c.fa);
    if (k === 'true') return `${num(c.apan, 0)} px/s, reads right`;
    if (k === 'flicker') return `${num(Math.abs(c.apan), 0)} px/s, direction flickers`;
    if (k === 'still') return '0 px/s, fence stands still';
    return `${num(Math.abs(c.apan), 0)} px/s ${k}`;
  }

  function mathText(s, c) {
    const head = `Exposure = angle / 360 / fps = ${s.angle} / 360 / ${s.fps} = 1/${num(c.inv, 2)} s (${num(c.e * 1000, 3)} ms). ` +
      `Step = speed / fps = ${s.speed} / ${s.fps} = ${num(c.step, 2)} px; blur = speed × exposure = ${num(c.blur, 2)} px, so the blur fills ${num(c.duty * 100, 1)}% of the step` +
      (s.angle >= 360 ? ' and the smears touch. ' : ` and leaves a ${num(c.step - c.blur, 2)} px gap. `);
    if (s.subj === 'ball') return head + 'The ball has no repeating pattern, so it cannot alias: small angles give sharp, strobing steps, 360° gives one continuous smear.';
    if (s.subj === 'wheel') {
      return head + `Rim speed ${s.speed} px/s on an ${WR} px radius = ${num(c.rpm, 1)} rpm. Each frame the wheel turns ${num(c.wg, 3)} spoke gaps (${SPOKES} spokes, ${360 / SPOKES}° apart); ` +
        `the eye takes the nearest match, ${sgn(c.wa, 3)} gaps, so it looks like ${wheelText(c)}. The spokes stand still at ${num(c.wstill, 1)} px/s and every multiple.`;
    }
    return head + `Pickets repeat every ${GAP} px. Each frame the fence moves ${num(c.fg, 3)} gaps; the eye takes the nearest match, ${sgn(c.fa, 3)} gaps, so it looks like ${fenceText(c)}. ` +
      `It stands still at ${num(c.fstill, 0)} px/s and every multiple${c.blur >= GAP ? '; the blur covers a whole gap, so the pattern washes out' : ''}.`;
  }

  function blenderText(s, c) {
    const preset = [24, 25, 30, 60].includes(s.fps) ? `${s.fps} fps` : `Custom, FPS ${s.fps}, Base 1`;
    return [`Output > Format > Frame Rate: ${preset}`, 'Render > Motion Blur: on', '  Position: Center on Frame', `  Shutter: ${num(c.duty, 6)} (${s.angle}° / 360, in frames)`, '',
      'import bpy', 'r = bpy.context.scene.render', `r.fps, r.fps_base = ${s.fps}, 1`, 'r.use_motion_blur = True', "r.motion_blur_position = 'CENTER'", `r.motion_blur_shutter = ${num(c.duty, 6)}`].join('\n');
  }

  function aeText(s, c) {
    const adapt = Math.min(256, Math.max(16, Math.ceil(c.blur - EPS))), odd = s.angle % 2 === 1;
    return ['Composition > Composition Settings', `  Basic: Frame Rate ${s.fps}`, `  Advanced: Shutter Angle ${s.angle}°, Shutter Phase ${num(-Math.floor(s.angle / 2), 0)}°`,
      `  Samples Per Frame ${Math.max(2, c.n)} (3D layers), Adaptive Sample Limit ${adapt} (2D layers)`, 'Switch on Motion Blur for each layer and for the composition.',
      odd ? `A phase of minus half the angle centers the exposure on the frame, as in this lab; After Effects takes whole degrees, so ${num(-s.angle / 2, 1)}° becomes ${num(-Math.floor(s.angle / 2), 0)}°.` : 'A phase of minus half the angle centers the exposure on the frame, as in this lab.'].join('\n');
  }

  function canvasText(s, c) {
    const steps = c.n > 1 ? c.blur / c.n : 0;
    return [`const FPS = ${s.fps}, EXPOSURE = ${s.angle} / 360 / ${s.fps}, SAMPLES = ${c.n};`, '', 'function renderFrame(g, frame, drawScene) {', '  const start = frame / FPS - EXPOSURE / 2;',
      '  for (let i = 0; i < SAMPLES; i++) {', '    g.globalAlpha = 1 / (i + 1);', '    drawScene(g, start + (i + 0.5) / SAMPLES * EXPOSURE);', '  }', '  g.globalAlpha = 1;', '}', '',
      `drawScene(g, seconds) paints every pixel, background included; each pass at alpha 1 / (i + 1) keeps a running average of the ${c.n} ${c.n === 1 ? 'sample' : 'samples'}. ` +
      `Render a new frame only when Math.floor(seconds * ${s.fps}) changes, and hold it. One sample per ${PX_PER_SAMPLE} px of blur, at most ${MAX_N}` +
      (c.n >= MAX_N && steps > PX_PER_SAMPLE ? `: here the samples are ${num(steps, 1)} px apart and can show as steps.` : '.')].join('\n');
  }

  function ruleText(s, c) {
    const r = s.angle / 180;
    const now = s.angle === 180 ? 'on the rule' : r < 1 ? `${num(r * 100, 1)}% of the rule's blur: crisper and more staccato, like action and sports footage` : `${num(r, 2)}× the rule's blur: softer and smeared, like dreamy or low-light footage`;
    return `The 180 degree rule: keep the shutter open for half of each frame (1/${2 * s.fps} s at ${s.fps} fps), so each frame holds a blur half as long as the step to the next frame and motion looks natural; smaller angles look choppy, larger angles look smeared.\nNow: ${s.angle}°, 1/${num(c.inv, 2)} s, ${now}.`;
  }

  function promptText(s, c) {
    const base = `Render at ${s.fps} fps with a ${s.angle} degree shutter (1/${num(c.inv, 2)} s exposure, centered on each frame), with real motion blur from ${c.n} ${c.n === 1 ? 'sample' : 'sub-frame samples'} per frame. `;
    if (s.subj === 'ball') return base + `The ball moves at ${s.speed} px/s: ${num(c.step, 1)} px per frame, with a ${num(c.blur, 1)} px smear.`;
    if (s.subj === 'wheel') {
      const k = seen(c.wg, c.wa), look = k === 'true' ? 'so the spokes read correctly' : k === 'still' ? 'so the spokes seem to stand still (wagon-wheel effect)' : k === 'flicker' ? 'so the spokes flicker between directions (wagon-wheel effect)' : `so the spokes seem to turn ${k} at ${num(Math.abs(c.arpm), 1)} rpm (wagon-wheel effect)`;
      return base + `An ${SPOKES}-spoke wheel spins at ${num(c.rpm, 1)} rpm (${s.speed} px/s at an ${WR} px rim), ${look}.`;
    }
    const k = seen(c.fg, c.fa), look = k === 'true' ? 'and the fence reads correctly' : k === 'still' ? 'so the fence seems to stand still' : k === 'flicker' ? 'so the fence judders and flickers in direction' : `so the fence judders and seems to crawl ${k} at ${num(Math.abs(c.apan), 0)} px/s`;
    return base + `The camera pans across a picket fence (pickets ${GAP} px apart) at ${s.speed} px/s: ${num(c.step, 1)} px per frame, ${look}.`;
  }

  const LIN = new Float32Array(256), SRGB = new Uint8ClampedArray(4096);
  for (let i = 0; i < 256; i++) { const v = i / 255; LIN[i] = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }
  for (let j = 0; j < 4096; j++) { const v = j / 4095; SRGB[j] = Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); }
  function accumulate(acc, d) {
    for (let p = 0, q = 0; p < d.length; p += 4, q += 3) { acc[q] += LIN[d[p]]; acc[q + 1] += LIN[d[p + 1]]; acc[q + 2] += LIN[d[p + 2]]; }
  }
  function resolve(acc, o, n) {
    const k = 4095 / n;
    for (let p = 0, q = 0; p < o.length; p += 4, q += 3) {
      o[p] = SRGB[Math.min(4095, Math.round(acc[q] * k))]; o[p + 1] = SRGB[Math.min(4095, Math.round(acc[q + 1] * k))]; o[p + 2] = SRGB[Math.min(4095, Math.round(acc[q + 2] * k))]; o[p + 3] = 255;
    }
  }

  const root = document.getElementById('wb-shutter');
  if (!root) return;

  const COL = { bg: '#09090e', ink: '#ece7de', dim: '#8d8894', faint: '#2a2a38', coral: '#ff5a36', amber: '#ffb020', cyan: '#2bc4e6', green: '#5fd38d' };
  const DISPLAY = 'Bahnschrift, "Segoe UI", sans-serif', MONO = '"Cascadia Mono", Consolas, monospace', UI = '"Segoe UI", system-ui, sans-serif';
  const LAYOUT = {
    wide: { W: 1000, H: 520, fs: 13, pane: [22, 64, 640, 300], time: [686, 64, 292, 128], alias: [686, 212, 292, 152], strip: [22, 398, 956], cols: 6 },
    phone: { W: 440, H: 800, fs: 15, pane: [12, 76, 416, 195], time: [12, 292, 416, 120], alias: [12, 430, 416, 150], strip: [12, 604, 416], cols: 3 },
  };
  const st = { subj: 'ball', fps: 24, angle: 180, speed: 960, slow: false, drag: false };
  let C = calc(st);

  root.classList.add('wb-shutter');
  root.innerHTML = `<div class="head"><h3>Shutter and motion blur lab</h3><p class="dim">A camera does not see time as a flow. It takes a fixed number of frames per second, and its shutter is open for only part of each frame: the shutter angle, where 360° means open all the time. Pick a subject, set the frame rate, drag the shutter disc or the sliders, and see what the camera records. Every frame is the average of up to ${MAX_N} sub-frames inside the exposure, held on screen until the next frame.</p>
    <div class="btns wb-shutter-subj"><button data-subj="ball">Ball</button><button data-subj="wheel">Spinning wheel</button><button data-subj="fence">Fence pan</button><span class="wb-shutter-sep"></span><span class="wb-shutter-presets"></span><button class="wb-shutter-slow" aria-pressed="false">Slow motion 1/4</button></div></div>
    <div class="wb-shutter-ctl"><canvas id="wb-shutter-disc" width="180" height="180" aria-label="Rotary shutter: drag the edge of the opening to set the shutter angle"></canvas><div class="wb-shutter-rows">
      <div class="wb-shutter-row"><span>Frame rate</span><div class="wb-shutter-fps"></div></div>
      <label class="wb-shutter-row"><span>Shutter angle</span><input type="range" min="1" max="360" step="1" data-k="angle"><b></b></label>
      <label class="wb-shutter-row"><span>Speed</span><input type="range" min="0" max="${MAX_SPEED}" step="1" data-k="speed"><b></b></label></div></div>
    <div class="wb-shutter-read"><div><span>Exposure</span><b data-r="exp"></b><i data-r="expn"></i></div><div><span>Blur length</span><b data-r="blur"></b><i data-r="blurn"></i></div>
      <div><span>Step per frame</span><b data-r="step"></b><i data-r="stepn"></i></div><div><span>Apparent wheel speed</span><b data-r="wheel"></b><i data-r="wheeln"></i></div></div>
    <p class="wb-shutter-math"></p>
    <div class="stage"><canvas id="wb-shutter-view" width="1000" height="520" aria-label="The subject as the camera records it, an exposure timeline, the aliasing dial and a strip of six frames"></canvas></div>
    <div class="foot"><div class="wb-shutter-out">
      <div class="wb-shutter-box"><div class="wb-shutter-bar"><span>Blender</span><button class="wb-shutter-copy">Copy</button></div><pre data-o="blender"></pre></div>
      <div class="wb-shutter-box"><div class="wb-shutter-bar"><span>After Effects</span><button class="wb-shutter-copy">Copy</button></div><pre data-o="ae"></pre></div>
      <div class="wb-shutter-box full"><div class="wb-shutter-bar"><span>Canvas: accumulation motion blur</span><button class="wb-shutter-copy">Copy</button></div><pre data-o="canvas"></pre></div>
      <div class="wb-shutter-box wb-shutter-rule"><div class="wb-shutter-bar"><span>The 180 degree rule</span><button class="wb-shutter-copy">Copy</button></div><pre data-o="rule"></pre></div>
      <div class="wb-shutter-box wb-shutter-say"><div class="wb-shutter-bar"><span>Prompt</span><button class="wb-shutter-copy">Copy</button></div><pre data-o="say"></pre></div></div></div>`;
  const q = sel => /** @type {HTMLElement} */ (root.querySelector(sel));
  const mathEl = q('.wb-shutter-math'), slowBtn = q('.wb-shutter-slow');
  /** @type {HTMLButtonElement[]} */
  const fpsBtns = [], presetBtns = [];
  const ranges = /** @type {HTMLInputElement[]} */ ([...root.querySelectorAll('.wb-shutter-row input')]);

  function sync() {
    for (const r of ranges) { const k = r.dataset.k; if (document.activeElement !== r) r.value = String(st[k]); /** @type {HTMLElement} */ (r.nextElementSibling).textContent = k === 'angle' ? `${st.angle}°` : `${st.speed} px/s`; }
    fpsBtns.forEach((b, i) => b.classList.toggle('on', FPS_LIST[i] === st.fps));
    root.querySelectorAll('[data-subj]').forEach(b => b.classList.toggle('on', /** @type {HTMLElement} */ (b).dataset.subj === st.subj));
    presetBtns.forEach((b, i) => { const p = PRESETS[i]; b.classList.toggle('on', p[1] === st.subj && p[2] === st.fps && p[3] === st.angle && p[4] === st.speed); });
    slowBtn.classList.toggle('on', st.slow); slowBtn.setAttribute('aria-pressed', String(st.slow));
  }

  function readouts() {
    const set = (k, v) => { q(`[data-r="${k}"]`).textContent = v; };
    set('exp', `1/${num(C.inv, 2)} s`); set('expn', `${num(C.e * 1000, 3)} ms, ${num(C.duty * 100, 1)}% of a frame`);
    set('blur', `${num(C.blur, 1)} px`); set('blurn', `${C.n} ${C.n === 1 ? 'sample' : 'samples'} per frame`);
    set('step', `${num(C.step, 1)} px`); set('stepn', `${num(C.T * 1000, 2)} ms per frame`);
    set('wheel', `${sgn(seen(C.wg, C.wa) === 'true' ? C.rpm : C.arpm, 1)} rpm`); set('wheeln', `true ${num(C.rpm, 1)} rpm; ${wheelText(C)}`);
  }

  function update() {
    C = calc(st); sync(); readouts(); mathEl.textContent = mathText(st, C);
    const out = { blender: blenderText(st, C), ae: aeText(st, C), canvas: canvasText(st, C), rule: ruleText(st, C), say: promptText(st, C) };
    for (const k of Object.keys(out)) q(`[data-o="${k}"]`).textContent = out[k];
    V.dirty = true; V.strip = 0;
  }

  function buildButtons() {
    const fpsRow = q('.wb-shutter-fps'), pre = q('.wb-shutter-presets');
    for (const f of FPS_LIST) { const b = document.createElement('button'); b.textContent = String(f); b.onclick = () => { st.fps = f; update(); }; fpsBtns.push(b); fpsRow.appendChild(b); }
    PRESETS.forEach(([name, subj, fps, angle, speed]) => {
      const b = document.createElement('button'); b.textContent = name;
      b.onclick = () => { Object.assign(st, { subj, fps, angle, speed }); update(); };
      presetBtns.push(b); pre.appendChild(b);
    });
    root.querySelectorAll('[data-subj]').forEach(b => { /** @type {HTMLElement} */ (b).onclick = () => { st.subj = /** @type {HTMLElement} */ (b).dataset.subj; update(); }; });
    for (const r of ranges) r.addEventListener('input', () => { st[r.dataset.k] = Number(r.value); update(); });
    slowBtn.onclick = () => { st.slow = !st.slow; sync(); };
    const copy = /** @type {NodeListOf<HTMLButtonElement>} */ (root.querySelectorAll('.wb-shutter-copy'));
    copy.forEach(b => { const pre2 = /** @type {HTMLElement} */ (b.parentElement.nextElementSibling); copier(b, () => pre2.textContent); });
  }

  /** @param {HTMLButtonElement} b @param {() => string} get */
  function copier(b, get) {
    b.onclick = () => navigator.clipboard.writeText(get()).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1200); }, () => { b.textContent = 'Copy failed'; });
  }

  function circle(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }

  function drawBall(g, tau) {
    g.fillStyle = '#0b0b12'; g.fillRect(0, 0, SW, SH);
    g.fillStyle = '#1c1c28'; for (let x = 40; x < SW; x += 40) g.fillRect(x, 0, 2, SH);
    g.fillStyle = '#34344a'; g.fillRect(0, 214, SW, 3);
    const x = mod(SW / 2 + st.speed * tau + BALL_R, SW + 2 * BALL_R) - BALL_R;
    g.fillStyle = COL.coral; circle(g, x, 186, BALL_R);
    g.fillStyle = '#ffd9cc'; circle(g, x - 9, 177, 7);
  }

  function drawWheel(g, tau) {
    g.fillStyle = '#0b0b12'; g.fillRect(0, 0, SW, SH);
    g.fillStyle = '#34344a'; g.fillRect(0, 242, SW, 3);
    const cx = SW / 2, cy = 144, a = mod(C.rps * tau, 1) * TAU;
    g.strokeStyle = '#30303f'; g.lineWidth = 14; g.beginPath(); g.arc(cx, cy, WR + 9, 0, TAU); g.stroke();
    g.strokeStyle = COL.ink; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, WR, 0, TAU); g.stroke();
    g.strokeStyle = COL.amber; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath();
    for (let k = 0; k < SPOKES; k++) { const b = a + k * TAU / SPOKES; g.moveTo(cx + Math.sin(b) * 12, cy - Math.cos(b) * 12); g.lineTo(cx + Math.sin(b) * (WR - 3), cy - Math.cos(b) * (WR - 3)); }
    g.stroke(); g.lineCap = 'butt';
    g.fillStyle = COL.cyan; circle(g, cx, cy, 13);
  }

  function drawFence(g, tau) {
    const sky = g.createLinearGradient(0, 0, 0, 220); sky.addColorStop(0, '#191433'); sky.addColorStop(1, '#0b0b12');
    g.fillStyle = sky; g.fillRect(0, 0, SW, SH);
    const far = mod(st.speed * tau * 0.3, SW);
    g.fillStyle = '#221d3d'; g.beginPath(); g.moveTo(0, SH);
    for (let i = 0; i <= 64; i++) { const x = i * SW / 64, u = (x + far) / SW * TAU; g.lineTo(x, 120 - 22 * Math.sin(u * 2) - 10 * Math.sin(u * 5 + 1)); }
    g.lineTo(SW, SH); g.fill();
    g.fillStyle = '#6d6a76'; g.fillRect(0, 156, SW, 9); g.fillRect(0, 226, SW, 9);
    const off = mod(-st.speed * tau, GAP);
    g.fillStyle = COL.ink;
    for (let k = 0; k < SW / GAP + 2; k++) {
      const x = off + (k - 1) * GAP;
      g.beginPath(); g.moveTo(x, 262); g.lineTo(x, 118); g.lineTo(x + PICKET / 2, 104); g.lineTo(x + PICKET, 118); g.lineTo(x + PICKET, 262); g.fill();
    }
    g.fillStyle = '#16161f'; g.fillRect(0, 262, SW, SH - 262);
  }

  const SCENES = { ball: drawBall, wheel: drawWheel, fence: drawFence };
  const V = { clock: 0, last: -1, f: -1, dirty: true, strip: 0 };
  const sc = document.createElement('canvas'); sc.width = AW; sc.height = AH;
  const sg = sc.getContext('2d', { willReadFrequently: true });
  const acc = new Float32Array(AW * AH * 3), img = new ImageData(AW, AH);
  const mk = () => { const c = document.createElement('canvas'); c.width = AW; c.height = AH; return c; };
  const frameCv = mk(), stripCv = Array.from({ length: STRIP }, mk);

  function capture(f, target) {
    acc.fill(0);
    const draw = SCENES[st.subj];
    for (let i = 0; i < C.n; i++) {
      sg.setTransform(AW / SW, 0, 0, AH / SH, 0, 0); draw(sg, sampleTime(f, i, C, st.fps));
      accumulate(acc, sg.getImageData(0, 0, AW, AH).data);
    }
    resolve(acc, img.data, C.n); target.getContext('2d').putImageData(img, 0, 0);
  }

  function tick(t) {
    const dt = V.last < 0 ? 0 : Math.min(0.1, Math.max(0, t - V.last)); V.last = t;
    V.clock += dt * (st.slow ? SLOW : 1);
    const f = Math.floor(V.clock * st.fps + EPS);
    if (f !== V.f || V.dirty) { capture(f, frameCv); V.f = f; V.dirty = false; }
    for (let i = 0, k = guideMotionOff() ? STRIP : 1; i < k && V.strip < STRIP; i++) { capture(V.strip, stripCv[V.strip]); V.strip++; }
  }

  function chip(g, x, y, text, color, fs, right) {
    g.font = `600 ${fs}px ${MONO}`; const w = g.measureText(text).width + 16, bx = right ? x - w : x;
    g.fillStyle = 'rgba(8,8,12,0.78)'; g.beginPath(); g.roundRect(bx, y, w, fs + 12, 7); g.fill();
    g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, bx + 8, y + (fs + 12) / 2 + 1); g.textBaseline = 'alphabetic';
  }

  function header(g, L) {
    const fs = L.fs, phone = L.W < 600, x0 = L.pane[0];
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.font = `600 ${fs}px ${DISPLAY}`; g.fillStyle = COL.dim; g.fillText('WHAT THE CAMERA RECORDS', x0, 26);
    g.font = `${fs}px ${MONO}`; g.fillStyle = COL.ink;
    g.fillText(`${st.fps} fps   ${st.angle}°   ${C.n} ${C.n === 1 ? 'sample' : 'samples'}${phone ? '' : ' per frame'}${st.slow ? '   slow 1/4' : ''}`, x0, phone ? 58 : 48);
    g.textAlign = 'right'; g.font = `600 ${Math.round(fs * 1.9)}px ${DISPLAY}`; g.fillStyle = COL.amber;
    g.fillText(`1/${num(C.inv, 1)} s`, L.W - 12 - (phone ? 0 : 10), 34);
    if (!phone) { g.font = `${fs - 1}px ${UI}`; g.fillStyle = COL.dim; g.fillText(`exposure, ${num(C.duty * 100, 1)}% of each frame`, L.W - 22, 52); }
    g.textAlign = 'left';
  }

  function pane(g, L) {
    const [x, y, w, h] = L.pane, fs = L.fs - 1;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(frameCv, x, y, w, h);
    g.strokeStyle = COL.faint; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    chip(g, x + 10, y + 10, `FRAME ${V.f}`, COL.ink, fs, false);
    const look = st.subj === 'wheel' ? `looks ${sgn(seen(C.wg, C.wa) === 'true' ? C.rpm : C.arpm, 1)} rpm` : st.subj === 'fence' ? `looks ${fenceText(C).split(',')[0]}` : `blur ${num(C.blur, 1)} px`;
    chip(g, x + w - 10, y + 10, look, COL.amber, fs, true);
  }

  function panelBox(g, R, title, fs) {
    const [x, y, w, h] = R;
    g.fillStyle = '#0f0f16'; g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill();
    g.strokeStyle = COL.faint; g.lineWidth = 1; g.stroke();
    g.font = `600 ${fs - 2}px ${MONO}`; g.fillStyle = COL.dim; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(title, x + 12, y + 20);
  }

  function timeline(g, R, fs) {
    const [x, y, w, h] = R, x0 = x + 12, aw = w - 24, fw = aw / 3, ay = y + h - 34, ph = Math.min(1, Math.max(0, V.clock * st.fps - V.f));
    panelBox(g, R, 'EXPOSURE TIMELINE', fs);
    g.textAlign = 'right'; g.fillStyle = COL.ink; g.fillText(`${num(C.T * 1000, 1)} ms per frame`, x + w - 12, y + 20);
    g.save(); g.beginPath(); g.rect(x0, y + 26, aw, h - 30); g.clip();
    for (let k = 0; k < 4; k++) {
      const cx = x0 + k * fw, bw = Math.max(1.5, C.duty * fw);
      g.fillStyle = k === 1 ? COL.amber : 'rgba(255,176,32,0.25)'; g.fillRect(cx - bw / 2, ay - 18, bw, 16);
      g.fillStyle = '#4a4a5e'; g.fillRect(cx - 0.5, ay - 26, 1, 34);
    }
    g.fillStyle = COL.ink;
    for (let i = 0; i < C.n; i++) circle(g, x0 + fw + (-C.duty / 2 + (i + 0.5) / C.n * C.duty) * fw, ay - 10, 1.8);
    g.fillStyle = 'rgba(43,196,230,0.45)'; g.fillRect(x0 + fw, ay + 4, fw, 5);
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + fw * (1 + ph), ay - 32); g.lineTo(x0 + fw * (1 + ph), ay + 12); g.stroke();
    g.restore();
    g.font = `${fs - 2}px ${MONO}`; g.textAlign = 'left'; g.fillStyle = COL.amber;
    g.fillText(`open ${num(C.e * 1000, 2)} ms`, x0, y + 40);
    g.fillStyle = COL.cyan; g.fillText(`frame ${V.f} held`, x0 + fw, ay + 24);
  }

  function stepPanel(g, R, fs) {
    const [x, y, w, h] = R, x0 = x + 24, cy = y + h / 2 + 4, span = 3 * C.step + C.blur, k = span > 0 ? Math.min(1, (w - 48) / span) : 1;
    panelBox(g, R, 'STEP AND BLUR PER FRAME', fs);
    g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const cx = x0 + (C.blur / 2 + i * C.step) * k;
      g.strokeStyle = i === 1 ? COL.coral : 'rgba(255,90,54,0.45)'; g.lineWidth = 12; g.beginPath(); g.moveTo(cx - C.blur / 2 * k, cy); g.lineTo(cx + C.blur / 2 * k + 0.01, cy); g.stroke();
      g.fillStyle = COL.ink; g.fillRect(cx - 0.5, cy - 12, 1, 24);
    }
    g.lineCap = 'butt';
    g.font = `${fs - 1}px ${MONO}`; g.fillStyle = COL.ink; g.textAlign = 'left';
    g.fillText(`step ${num(C.step, 1)} px   blur ${num(C.blur, 1)} px`, x + 12, y + h - 34);
    g.fillStyle = COL.dim; g.fillText(st.angle >= 360 ? 'the smears touch: no gap' : `gap ${num(C.step - C.blur, 1)} px, blur ${num(C.duty * 100, 1)}% of the step`, x + 12, y + h - 14);
    if (k < 1) { g.textAlign = 'right'; g.fillText(`scale 1:${num(1 / k, 1)}`, x + w - 12, y + 20); g.textAlign = 'left'; }
  }

  function dial(g, R, fs) {
    const wheel = st.subj === 'wheel', p = wheel ? C.wg : C.fg, a = wheel ? C.wa : C.fa, [x, y, w, h] = R;
    panelBox(g, R, wheel ? 'SPOKE GAPS PER FRAME' : 'PICKET GAPS PER FRAME', fs);
    const r = Math.min((h - 70) / 2, 46), cx = x + 20 + r, cy = y + 44 + r, top = -Math.PI / 2;
    g.lineWidth = 9;
    g.strokeStyle = 'rgba(95,211,141,0.35)'; g.beginPath(); g.arc(cx, cy, r, top, top + Math.PI); g.stroke();
    g.strokeStyle = 'rgba(255,90,54,0.35)'; g.beginPath(); g.arc(cx, cy, r, top + Math.PI, top + TAU); g.stroke();
    g.strokeStyle = COL.amber; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, r, top, top + a * TAU, a < 0); g.stroke();
    g.fillStyle = COL.amber; circle(g, cx + Math.cos(top + a * TAU) * r, cy + Math.sin(top + a * TAU) * r, 6);
    g.font = `${fs - 3}px ${MONO}`; g.fillStyle = COL.dim; g.textAlign = 'center';
    g.fillText('still', cx, cy - r - 8); g.fillText('flicker', cx, cy + r + 17);
    const tx = cx + r + 22, val = wheel ? wheelText(C) : fenceText(C), lines = [[`true  ${num(p, 3)} gaps`, COL.ink], [`seen  ${sgn(a, 3)} gaps`, COL.amber], [val, seen(p, a) === 'true' ? COL.green : COL.coral], ['ring = 1 gap, right half forward', COL.dim]];
    g.textAlign = 'left';
    lines.forEach(([s, col], i) => { g.font = `${i === 3 ? fs - 3 : fs - 1}px ${MONO}`; g.fillStyle = col; g.fillText(s, tx, cy - 22 + i * (fs + 6), x + w - tx - 10); });
  }

  function strip(g, L) {
    const [x0, y0, sw] = L.strip, cols = L.cols, gap = 10, w = (sw - gap * (cols - 1)) / cols, h = w * SH / SW, fs = L.fs - 2;
    g.font = `600 ${fs}px ${MONO}`; g.fillStyle = COL.dim; g.textAlign = 'left'; g.fillText(`REFERENCE STRIP: FRAMES 0 TO ${STRIP - 1}, ONE EXPOSURE EACH`, x0, y0);
    for (let i = 0; i < STRIP; i++) {
      const cx = x0 + (i % cols) * (w + gap), cy = y0 + 12 + Math.floor(i / cols) * (h + 34);
      g.drawImage(stripCv[i], cx, cy, w, h);
      g.strokeStyle = COL.faint; g.lineWidth = 1; g.strokeRect(cx + 0.5, cy + 0.5, w - 1, h - 1);
      g.font = `${fs}px ${MONO}`; g.fillStyle = COL.ink; g.fillText(`F${i}`, cx, cy + h + 18);
      g.fillStyle = COL.dim; g.textAlign = 'right'; g.fillText(`${num(i * C.T * 1000, 1)} ms`, cx + w, cy + h + 18); g.textAlign = 'left';
    }
  }

  function drawView(g, t, W, H, narrow) {
    const L = narrow ? LAYOUT.phone : LAYOUT.wide;
    tick(t);
    g.fillStyle = COL.bg; g.fillRect(0, 0, W, H);
    header(g, L); pane(g, L); timeline(g, L.time, L.fs);
    if (st.subj === 'ball') stepPanel(g, L.alias, L.fs); else dial(g, L.alias, L.fs);
    strip(g, L);
  }

  function drawDisc(g, t, W, H) {
    const cx = W / 2, cy = H / 2, r = W / 2 - 12, a0 = -Math.PI / 2, a1 = a0 + st.angle / 360 * TAU;
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#1d1d29'; circle(g, cx, cy, r);
    const glow = g.createRadialGradient(cx, cy, r * 0.3, cx, cy, r); glow.addColorStop(0, 'rgba(255,176,32,0.35)'); glow.addColorStop(1, 'rgba(255,176,32,0.9)');
    g.fillStyle = glow; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a0, a1); g.closePath(); g.fill();
    g.strokeStyle = '#3a3a4c'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    for (let k = 0; k < 8; k++) { const b = a0 + k * TAU / 8, l = k === 4 ? 14 : 7; g.strokeStyle = k === 4 ? COL.ink : '#4a4a5e'; g.lineWidth = k === 4 ? 2 : 1.5; g.beginPath(); g.moveTo(cx + Math.cos(b) * (r + 2), cy + Math.sin(b) * (r + 2)); g.lineTo(cx + Math.cos(b) * (r + 2 + l * 0.6), cy + Math.sin(b) * (r + 2 + l * 0.6)); g.stroke(); }
    g.fillStyle = COL.bg; circle(g, cx, cy, r * 0.5);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 26px ${DISPLAY}`; g.fillStyle = COL.amber; g.fillText(`${st.angle}°`, cx, cy - 7);
    g.font = `12px ${MONO}`; g.fillStyle = COL.dim; g.fillText(`1/${num(C.inv, 1)} s`, cx, cy + 15);
    const hx = cx + Math.cos(a1) * (r - 8), hy = cy + Math.sin(a1) * (r - 8), pulse = (t * 0.9) % 1;
    if (!st.drag) { g.strokeStyle = `rgba(255,90,54,${(1 - pulse) * 0.7})`; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 8 + pulse * 10, 0, TAU); g.stroke(); }
    g.fillStyle = st.drag ? COL.amber : COL.coral; g.strokeStyle = COL.ink; g.lineWidth = 2.5; g.beginPath(); g.arc(hx, hy, 8, 0, TAU); g.fill(); g.stroke();
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  }

  function bindDisc(disc) {
    const at = e => { const r = disc.getBoundingClientRect(), d = Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) * 180 / Math.PI; return d < 0 ? d + 360 : d; };
    const set = e => {
      let d = Math.round(at(e));
      if (st.angle > 270 && d < 90) d = 360; else if (st.angle < 90 && d > 270) d = 1;
      d = Math.min(360, Math.max(1, d)); if (d !== st.angle) { st.angle = d; update(); }
    };
    disc.addEventListener('pointerdown', e => { st.drag = true; disc.setPointerCapture(e.pointerId); set(e); e.preventDefault(); });
    disc.addEventListener('pointermove', e => { if (st.drag) set(e); });
    const end = () => { st.drag = false; };
    disc.addEventListener('pointerup', end); disc.addEventListener('pointercancel', end);
  }

  const view = /** @type {HTMLCanvasElement} */ (document.getElementById('wb-shutter-view'));
  const disc = /** @type {HTMLCanvasElement} */ (document.getElementById('wb-shutter-disc'));
  buildButtons(); update();
  addDemo(view, narrow => narrow ? [LAYOUT.phone.W, LAYOUT.phone.H] : [LAYOUT.wide.W, LAYOUT.wide.H], drawView);
  addDemo(disc, () => [180, 180], drawDisc);
  bindDisc(disc);
});
