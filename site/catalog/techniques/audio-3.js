/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Sound and motion, set 3: a wavetable you can see, Euclidean rhythm rings and an ADSR envelope you play.
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  const FB = 'Bahnschrift, Segoe UI', FM = 'Cascadia Mono, Consolas';
  const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const noteName = m => NOTE[m % 12] + (Math.floor(m / 12) - 1);
  const RGB = new Map();
  const rgbOf = s => { if (!RGB.has(s)) RGB.set(s, [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]); return RGB.get(s); };
  const rgba = (s, a) => { const c = rgbOf(s); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
  const mixCol = (stops, x, a) => {
    const n = stops.length - 1, u = EX.clamp01(x) * n, k = Math.min(n - 1, Math.floor(u)), f = u - k, p = rgbOf(stops[k]), q = rgbOf(stops[k + 1]);
    return `rgba(${Math.round(p[0] + (q[0] - p[0]) * f)},${Math.round(p[1] + (q[1] - p[1]) * f)},${Math.round(p[2] + (q[2] - p[2]) * f)},${a})`;
  };
  const toStage = (cv, e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };

  function setParam(cv, L, key, v) {
    const i = L.d.params.findIndex(q => q.key === key), card = cv.closest('article');
    const inp = card ? /** @type {HTMLInputElement} */ (card.querySelectorAll('.tweakpanel input')[i]) : null;
    if (!inp) { L.p[key] = v; return; }
    inp.value = String(v);
    inp.dispatchEvent(new Event('input'));
  }

  function rig(L, queue) {
    let timer = 0, t0 = 0, done = 0;
    const A = {
      ac: null, out: null, live: false, onstart: null, noise: null,
      at: T => T + t0,
      time: t => (A.live ? Math.max(0, A.ac.currentTime - t0 - (A.ac.outputLatency || 0)) : t),
      now: () => (A.live ? A.ac.currentTime - t0 + 0.01 : L.t),
      start() {
        if (A.ac) return;
        const ac = (A.ac = new AudioContext()), comp = ac.createDynamicsCompressor();
        A.out = ac.createGain(); A.out.gain.value = 0.7; A.out.connect(comp); comp.connect(ac.destination);
        if (A.onstart) A.onstart(A);
        timer = setInterval(() => tick(ac), 25);
      },
      stop(keep) {
        if (!A.ac) return;
        if (keep) L.t = A.time(L.t);
        clearInterval(timer); A.ac.close(); A.ac = null; A.live = false;
      },
    };
    function tick(ac) {
      if (!L.vis || L.paused) { if (ac.state === 'running') ac.suspend(); return; }
      if (ac.state === 'suspended') ac.resume();
      if (!A.live) {
        if (ac.state !== 'running' || ac.currentTime === 0) return;
        t0 = ac.currentTime - L.t; done = L.t + 0.03; A.live = true;
      }
      const now = ac.currentTime - t0, to = now + 0.15;
      if (done < now) done = now;
      if (to > done) { queue(A, done, to); done = to; }
    }
    if (L.state && L.state.kill) L.state.kill();
    L.state = { play: () => A.start(), stop: () => A.stop(true), kill: () => A.stop(false) };
    return A;
  }
  const soundControls = () => [{ label: 'Play sound', group: false, fn: L => L.state.play() }, { label: 'Stop', group: false, fn: L => L.state.stop() }];
  const status = (g, A, x, y, col) => { g.font = `500 10px ${FM}`; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(A.live ? 'LIVE AUDIO' : 'PREVIEW  press Play sound', x, y); };

  const NK = 8, NH = 40, NS = 160, WM = 512, WT_STEP = 0.3;
  const WT_NAMES = ['SINE', 'FOLD', 'TRI', 'SQUARE', 'PULSE', 'SAW', 'SYNC', 'FORMANT'];
  const WT_SHAPES = [
    u => Math.sin(TAU * u),
    u => Math.sin(3.2 * Math.sin(TAU * u)),
    u => (u < 0.25 ? 4 * u : u < 0.75 ? 2 - 4 * u : 4 * u - 4),
    u => (u < 0.5 ? 1 : -1),
    u => (u < 0.18 ? 1 : -0.4),
    u => 2 * ((u + 0.5) % 1) - 1,
    u => Math.sin(TAU * 3.4 * u),
    u => Math.exp(-Math.pow((u - 0.3) / 0.13, 2)) * Math.cos(TAU * 6 * (u - 0.3)),
  ];
  const WT_SEQ = [45, 52, 57, 60, 41, 48, 53, 57, 48, 55, 60, 64, 43, 50, 55, 59];
  const WT_RAMP = [C.cyan, C.violet, C.coral, C.amber];
  const WX = { ox: 80, oy: 266, ws: 248, hs: 30, dx: 104, dy: -148 };
  const WT_SCOPE = [452, 40, 174, 118], WT_HARM = [452, 170, 174, 132];
  let wtTable = null;

  const harm = (a, b, u) => { let s = 0; for (let n = 1; n <= NH; n++) s += a[n] * Math.cos(TAU * n * u) + b[n] * Math.sin(TAU * n * u); return s; };

  function wtFrame(v) {
    const a = new Float32Array(NH + 1), b = new Float32Array(NH + 1);
    for (let n = 1; n <= NH; n++) {
      let sa = 0, sb = 0;
      for (let i = 0; i < WM; i++) { const w = TAU * n * i / WM; sa += v[i] * Math.cos(w); sb += v[i] * Math.sin(w); }
      const x = Math.PI * n / (NH + 1), sg = Math.sin(x) / x;
      a[n] = 2 * sa / WM * sg; b[n] = 2 * sb / WM * sg;
    }
    let pk = 1e-6;
    for (let i = 0; i < WM; i++) pk = Math.max(pk, Math.abs(harm(a, b, i / WM)));
    for (let n = 1; n <= NH; n++) { a[n] /= pk; b[n] /= pk; }
    const s = new Float32Array(NS + 1);
    for (let i = 0; i <= NS; i++) s[i] = harm(a, b, i / NS);
    return { a, b, s };
  }

  function wtBuild() {
    if (wtTable) return wtTable;
    const T = { a: [], b: [], s: [] }, v = new Float32Array(WM);
    for (let k = 0; k < NK; k++) {
      for (let i = 0; i < WM; i++) v[i] = WT_SHAPES[k](i / WM);
      const f = wtFrame(v);
      T.a.push(f.a); T.b.push(f.b); T.s.push(f.s);
    }
    wtTable = T;
    return T;
  }

  const wtMix = (z, blend, o) => {
    const p = EX.clamp01(z) * (NK - 1), k = Math.min(NK - 2, Math.floor(p)), f = p - k;
    o.k = k; o.f = blend >= 0.99 ? f : EX.clamp01((f - 0.5) / Math.max(0.01, blend) + 0.5);
  };

  function wtPath(g, line, b) {
    const n = NS * b.n;
    g.beginPath();
    for (let i = 0; i <= n; i++) { const x = b.x + i / n * b.w, y = b.y - line[i % NS] * b.h; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  }

  function wtFloor(g) {
    const { ox, oy, ws, dx, dy } = WX;
    g.strokeStyle = 'rgba(244,239,230,0.08)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + ws, oy); g.lineTo(ox + ws + dx, oy + dy); g.lineTo(ox + dx, oy + dy); g.closePath(); g.stroke();
  }

  function wtLabels(g, z) {
    const { ox, oy, dx, dy } = WX;
    g.font = `600 9px ${FM}`; g.textAlign = 'right'; g.textBaseline = 'middle';
    for (let k = 0; k < NK; k++) {
      const zk = k / (NK - 1), near = Math.exp(-Math.pow((zk - z) * (NK - 1) / 0.7, 2)), x = ox + zk * dx, y = oy + zk * dy;
      g.fillStyle = near > 0.2 ? mixCol(WT_RAMP, zk, 0.45 + 0.55 * near) : 'rgba(244,239,230,0.3)';
      g.fillText(WT_NAMES[k], x - 14, y);
      g.fillRect(x - 9, y - 0.5, 5, 1);
    }
  }

  function wtStack(g, T, z, n, blend, mx) {
    g.globalCompositeOperation = 'lighter'; g.lineWidth = 1.1; g.lineJoin = 'round';
    for (let j = n - 1; j >= 0; j--) {
      const zj = j / (n - 1), near = Math.exp(-Math.pow((zj - z) / 0.07, 2)), ox = WX.ox + zj * WX.dx, oy = WX.oy + zj * WX.dy;
      wtMix(zj, blend, mx);
      const s0 = T.s[mx.k], s1 = T.s[mx.k + 1], f = mx.f;
      g.strokeStyle = mixCol(WT_RAMP, zj, 0.16 + 0.4 * near);
      g.beginPath();
      for (let i = 0; i <= NS; i++) { const x = ox + i / NS * WX.ws, y = oy - (s0[i] + (s1[i] - s0[i]) * f) * WX.hs; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  }

  function wtSlice(g, T, z, st, env) {
    const ox = WX.ox + z * WX.dx, oy = WX.oy + z * WX.dy, hs = WX.hs, ws = WX.ws, s0 = T.s[st.mx.k], s1 = T.s[st.mx.k + 1], line = st.line;
    for (let i = 0; i <= NS; i++) line[i] = s0[i] + (s1[i] - s0[i]) * st.mx.f;
    g.fillStyle = 'rgba(244,239,230,0.045)'; g.strokeStyle = 'rgba(244,239,230,0.3)'; g.lineWidth = 1;
    g.beginPath(); g.roundRect(ox - 10, oy - hs * 1.4, ws + 20, hs * 2.8, 6); g.fill(); g.stroke();
    const gr = g.createLinearGradient(0, oy - hs, 0, oy + hs);
    gr.addColorStop(0, 'rgba(255,176,32,0.34)'); gr.addColorStop(0.5, 'rgba(255,176,32,0.02)'); gr.addColorStop(1, 'rgba(255,176,32,0.34)');
    const b = st.box; b.x = ox; b.y = oy; b.w = ws; b.h = hs; b.n = 1;
    wtPath(g, line, b); g.lineTo(ox + ws, oy); g.lineTo(ox, oy); g.closePath(); g.fillStyle = gr; g.fill();
    g.lineJoin = 'round'; g.lineCap = 'round';
    wtPath(g, line, b); g.strokeStyle = `rgba(255,176,32,${0.2 + 0.35 * env})`; g.lineWidth = 7; g.stroke();
    g.strokeStyle = C.cream; g.lineWidth = 2.2; g.stroke();
    g.font = `600 10px ${FM}`; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = C.amber;
    g.fillText(`POS ${(z * (NK - 1)).toFixed(2)}`, ox + ws + 10, oy - hs * 1.4 - 5);
  }

  function wtPanel(g, r, title, sub) {
    g.fillStyle = 'rgba(29,27,58,0.55)'; g.strokeStyle = 'rgba(244,239,230,0.14)'; g.lineWidth = 1;
    g.beginPath(); g.roundRect(r[0], r[1], r[2], r[3], 8); g.fill(); g.stroke();
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `700 11px ${FB}`; g.fillStyle = C.cream; g.fillText(title, r[0] + 10, r[1] + 17);
    g.font = `500 9px ${FM}`; g.fillStyle = 'rgba(244,239,230,0.5)'; g.fillText(sub, r[0] + 10, r[1] + 30);
  }

  function wtScope(g, st) {
    const k = st.mx.k, f = st.mx.f, r = WT_SCOPE, b = st.box, cy = r[1] + 78;
    const sub = f < 0.01 ? WT_NAMES[k] : f > 0.99 ? WT_NAMES[k + 1] : `${WT_NAMES[k]} ${Math.round((1 - f) * 100)}% + ${WT_NAMES[k + 1]} ${Math.round(f * 100)}%`;
    wtPanel(g, r, 'FRAME AT THE POSITION', sub);
    g.strokeStyle = 'rgba(244,239,230,0.1)'; g.lineWidth = 1; g.beginPath(); g.moveTo(r[0] + 10, cy); g.lineTo(r[0] + r[2] - 10, cy); g.stroke();
    b.x = r[0] + 10; b.y = cy; b.w = r[2] - 20; b.h = 32; b.n = 2;
    wtPath(g, st.line, b); g.strokeStyle = 'rgba(255,176,32,0.3)'; g.lineWidth = 5; g.stroke();
    g.strokeStyle = C.cream; g.lineWidth = 1.7; g.stroke();
  }

  function wtHarm(g, T, mx) {
    const r = WT_HARM, a0 = T.a[mx.k], a1 = T.a[mx.k + 1], b0 = T.b[mx.k], b1 = T.b[mx.k + 1], f = mx.f, bw = (r[2] - 20) / NH, by = r[1] + r[3] - 12;
    wtPanel(g, r, 'HARMONICS 1 TO 40', 'height = partial amplitude');
    g.fillStyle = 'rgba(244,239,230,0.1)'; g.fillRect(r[0] + 10, by, r[2] - 20, 1);
    for (let n = 1; n <= NH; n++) {
      const m = Math.hypot(a0[n] + (a1[n] - a0[n]) * f, b0[n] + (b1[n] - b0[n]) * f), h = Math.min(1, Math.sqrt(m)) * (r[3] - 52);
      g.fillStyle = mixCol(WT_RAMP, (n - 1) / (NH - 1), 0.92);
      g.fillRect(r[0] + 10 + (n - 1) * bw, by - h, Math.max(1, bw - 1.2), h);
    }
  }

  function wtRail(g, z, auto) {
    const x0 = WX.ox, x1 = WX.ox + WX.ws + WX.dx, y = 336, x = x0 + (x1 - x0) * z;
    g.lineCap = 'round'; g.lineWidth = 2;
    g.strokeStyle = 'rgba(244,239,230,0.16)'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
    g.strokeStyle = C.amber; g.beginPath(); g.moveTo(x0, y); g.lineTo(x, y); g.stroke();
    g.fillStyle = 'rgba(244,239,230,0.4)';
    for (let k = 0; k < NK; k++) g.fillRect(x0 + (x1 - x0) * k / (NK - 1) - 0.5, y + 5, 1, 4);
    g.fillStyle = C.cream; g.beginPath(); g.arc(x, y, 5.5, 0, TAU); g.fill();
    g.font = `600 9px ${FM}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = 'rgba(244,239,230,0.5)';
    g.fillText('TABLE POSITION', x0, y - 10);
    g.textAlign = 'right'; g.fillStyle = auto ? 'rgba(244,239,230,0.5)' : C.amber; g.fillText(auto ? 'AUTO SWEEP' : 'POINTER', x1, y - 10);
  }

  function wtText(g, A, m, env) {
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.font = `700 12px ${FB}`; g.fillStyle = C.cream; g.fillText('WAVETABLE', 16, 24);
    const w = g.measureText('WAVETABLE').width;
    g.font = `500 10px ${FM}`; g.fillStyle = 'rgba(244,239,230,0.45)'; g.fillText('8 frames, 40 harmonics each', 26 + w, 24);
    status(g, A, W - 14, 24, 'rgba(244,239,230,0.55)');
    g.textAlign = 'left'; g.font = `700 26px ${FB}`; g.fillStyle = rgba(C.amber, 0.55 + 0.45 * env); g.fillText(noteName(m), 454, 342);
    const nw = g.measureText(noteName(m)).width;
    g.font = `500 10px ${FM}`; g.fillStyle = 'rgba(244,239,230,0.55)'; g.fillText(`${mtof(m).toFixed(1)} Hz`, 462 + nw, 330);
    g.fillText('A minor, 100 BPM', 462 + nw, 343);
  }

  function wtStart(A, V, T) {
    const ac = A.ac, t = ac.currentTime + 0.05;
    V.vca = ac.createGain(); V.vca.gain.value = 0; V.vca.connect(A.out);
    for (let k = 0; k < NK; k++) {
      const o = ac.createOscillator(), gk = ac.createGain();
      o.setPeriodicWave(ac.createPeriodicWave(T.a[k], T.b[k], { disableNormalization: true }));
      o.frequency.value = mtof(WT_SEQ[0]); gk.gain.value = 0;
      o.connect(gk); gk.connect(V.vca); o.start(t);
      V.osc[k] = o; V.gain[k] = gk;
    }
  }

  function wtQueue(A, a, b, V, L) {
    if (!V.vca) return;
    const k0 = Math.ceil(a / WT_STEP), gl = Math.max(0.002, L.p.glide / 3000);
    for (let k = k0; k * WT_STEP < b && k < k0 + 4; k++) {
      const t = A.at(k * WT_STEP), f = mtof(WT_SEQ[k % 16]);
      for (let j = 0; j < NK; j++) V.osc[j].frequency.setTargetAtTime(f, t, gl);
      V.vca.gain.setTargetAtTime(0.2, t, 0.004); V.vca.gain.setTargetAtTime(0.1, t + 0.03, 0.14);
    }
  }

  EX.add({
    cat: 'audio', id: 'au3-wavetable', title: 'Wavetable morph', aka: 'wavetable synthesis, wavetable position, morphing oscillator, Serum and Vital style 3D table, table scanning', tool: 'Web Audio API (8 phase-locked PeriodicWave oscillators, crossfaded) + Canvas 2D', runs: 'CPU',
    notice: 'A wavetable is a stack of single-cycle waves, and the table position picks where in the stack the oscillator reads. Eight frames are stacked front to back, and every line between them is the exact blend you would hear there; the bright slice is the current position, with its scope and its harmonics on the right. The sound is eight phase-locked oscillators, one per frame, crossfaded by the same position. Point at the stack to scan it yourself.',
    use: 'synth and plugin promos, sound design explainers, music-reactive title cards',
    params: [
      { key: 'sweep', label: 'Sweep time', min: 2, max: 20, step: 1, value: 8, unit: ' s' },
      { key: 'blend', label: 'Frame blend', min: 0, max: 1, step: 0.05, value: 1 },
      { key: 'glide', label: 'Glide', min: 0, max: 300, step: 10, value: 40, unit: ' ms' },
      { key: 'lines', label: 'Lines drawn', min: 16, max: 64, step: 4, value: 40 },
    ],
    prompt: 'A wavetable synth you can see: eight single-cycle frames (sine, fold, triangle, square, pulse, saw, sync, formant), each measured into 40 harmonics and stacked in 3D with {lines} lines, like the Serum or Vital wavetable view. The table position sweeps front to back and back every {sweep} and follows the pointer when it points at the stack; the frame at the position is a bright slice with its own scope and harmonic bars. Sound: eight phase-locked oscillators, one PeriodicWave per frame, crossfaded by the same position with a frame blend of {blend} (1 smooth, 0 stepped), playing an A minor arpeggio at 100 BPM with {glide} of glide. Dark background, cyan to violet to coral to amber depth ramp, cream slice.',
    controls: soundControls(),
    setup(cv, L) {
      const g = cv.getContext('2d'), T = wtBuild(), V = { osc: [], gain: [], vca: null };
      const st = { z: -1, ptr: 0, over: false, idle: 9, mx: { k: 0, f: 0 }, mx2: { k: 0, f: 0 }, line: new Float32Array(NS + 1), box: { x: 0, y: 0, w: 0, h: 0, n: 1 } };
      const A = rig(L, (A, a, b) => wtQueue(A, a, b, V, L));
      A.onstart = A => wtStart(A, V, T);
      const glow = g.createRadialGradient(250, 190, 10, 250, 190, 340);
      glow.addColorStop(0, 'rgba(122,92,255,0.13)'); glow.addColorStop(1, 'rgba(122,92,255,0)');
      const point = e => {
        const [x, y] = toStage(cv, e), cx = WX.ox + WX.ws / 2;
        st.ptr = EX.clamp01(((x - cx) * WX.dx + (y - WX.oy) * WX.dy) / (WX.dx * WX.dx + WX.dy * WX.dy)); st.over = true; st.idle = 0;
      };
      cv.style.touchAction = 'none'; cv.onpointermove = point;
      cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); point(e); };
      cv.onpointerup = e => { if (e.pointerType !== 'mouse') st.over = false; };
      cv.onpointerleave = () => { st.over = false; };
      return (t, dt) => {
        const Tm = A.time(t), p = L.p, auto = !st.over && st.idle > 1.2;
        st.idle += dt;
        const target = auto ? 0.5 - 0.5 * Math.cos(TAU * Tm / p.sweep) : st.ptr;
        st.z = st.z < 0 ? target : st.z + (target - st.z) * (1 - Math.exp(-dt * (auto ? 3 : 12)));
        const k = Math.floor(Tm / WT_STEP), u = Tm - k * WT_STEP, m = WT_SEQ[((k % 16) + 16) % 16], env = Math.exp(-u / 0.18);
        wtMix(st.z, p.blend, st.mx);
        if (A.ac && V.vca) { const now = A.ac.currentTime; for (let j = 0; j < NK; j++) V.gain[j].gain.setTargetAtTime(j === st.mx.k ? 1 - st.mx.f : j === st.mx.k + 1 ? st.mx.f : 0, now, 0.012); }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H); g.fillStyle = glow; g.fillRect(0, 0, W, H);
        wtFloor(g);
        wtStack(g, T, st.z, Math.round(p.lines), p.blend, st.mx2);
        wtSlice(g, T, st.z, st, env);
        wtLabels(g, st.z); wtScope(g, st); wtHarm(g, T, st.mx); wtRail(g, st.z, auto); wtText(g, A, m, env);
      };
    },
  });

  const EU_RINGS = [
    { key: 'kick', n: 8, r: 56, col: C.coral, name: 'KICK' },
    { key: 'bell', n: 12, r: 96, col: C.violet, name: 'BELL' },
    { key: 'hat', n: 16, r: 136, col: '#138fa8', name: 'HAT' },
  ];
  const EU_CX = 186, EU_CY = 194, INK = C.navy, EU_PX = 378, EU_PW = 246;
  const EU_NAMES = { '3,8': 'Cuban tresillo', '5,8': 'Cuban cinquillo', '7,8': 'Tuareg rhythm', '4,8': 'four on the floor', '5,12': 'Venda clapping', '7,12': 'West African bell', '5,16': 'bossa nova', '7,16': 'samba necklace', '9,16': 'Central African necklace' };
  const EU_BELL = [69, 72, 74, 76, 79, 81];
  const euName = (k, n) => EU_NAMES[k + ',' + n] || (k === n ? 'every step' : k === 1 ? 'one hit per bar' : n % k === 0 ? 'even pulse' : 'maximally even');
  const euHit = (k, n, s, rot) => { const j = (((s - rot) % n) + n) % n; return (j * k) % n < k; };
  let euGrainTile = null;

  function euGrain(g) {
    if (euGrainTile) return euGrainTile;
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const x = c.getContext('2d'), r = EX.rng(11);
    for (let i = 0; i < 1400; i++) { x.fillStyle = r() < 0.55 ? 'rgba(29,27,58,0.06)' : 'rgba(255,255,255,0.35)'; x.fillRect(r() * 128, r() * 128, 1 + r(), 1 + r()); }
    euGrainTile = g.createPattern(c, 'repeat');
    return euGrainTile;
  }

  function euSound(A, i, t, s) {
    const ac = A.ac, g = ac.createGain(), p = ac.createStereoPanner(), at = Math.max(t, ac.currentTime);
    p.pan.value = [0, 0.35, -0.35][i]; g.connect(p); p.connect(A.out);
    if (i === 0) {
      const o = ac.createOscillator();
      o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.14);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.9, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.42);
      o.connect(g); o.start(at); o.stop(at + 0.45);
      return;
    }
    if (i === 1) {
      const f = mtof(EU_BELL[Math.floor((s % 12) / 2)]);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.22, at + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.7);
      for (let j = 0; j < 2; j++) { const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = f * (j ? 2.76 : 1); og.gain.value = j ? 0.18 : 1; o.connect(og); og.connect(g); o.start(at); o.stop(at + (j ? 0.25 : 0.75)); }
      return;
    }
    const src = ac.createBufferSource(), hp = ac.createBiquadFilter();
    src.buffer = A.noise; hp.type = 'highpass'; hp.frequency.value = 7000;
    g.gain.setValueAtTime(s % 4 === 0 ? 0.3 : 0.16, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.06);
    src.connect(hp); hp.connect(g); src.start(at); src.stop(at + 0.08);
  }

  function euStart(A) {
    const ac = A.ac, n = Math.floor(ac.sampleRate * 0.1), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    A.noise = b;
  }

  function euQueue(A, a, b, st, L) {
    const ba = st.bars(a), bb = st.bars(b);
    for (let i = 0; i < 3; i++) {
      const R = EU_RINGS[i], n = R.n, k = Math.round(L.p[R.key]), s0 = Math.ceil(ba * n);
      for (let s = s0; s < bb * n && s < s0 + 8; s++) if (euHit(k, n, s, st.rot[i])) euSound(A, i, A.at(st.timeOf(s / n)), s);
    }
  }

  function euRing(g, st, i, k, ph) {
    const R = EU_RINGS[i], n = R.n, rd = st.rd[i], rot = st.rot[i], spb = 240 / st.bpm, hov = st.hover === i || (st.drag && st.drag.i === i);
    g.strokeStyle = rgba(INK, hov ? 0.45 : 0.16); g.lineWidth = hov ? 2 : 1;
    g.beginPath(); g.arc(EU_CX, EU_CY, R.r, 0, TAU); g.stroke();
    g.strokeStyle = rgba(INK, 0.4); g.lineWidth = 1.3; g.beginPath();
    for (let s = 0; s < n; s++) {
      const a = -Math.PI / 2 + TAU * s / n, c = Math.cos(a), sn = Math.sin(a);
      g.moveTo(EU_CX + c * (R.r - 4), EU_CY + sn * (R.r - 4)); g.lineTo(EU_CX + c * (R.r + 4), EU_CY + sn * (R.r + 4));
    }
    g.stroke();
    let pk = 0, first = true;
    g.beginPath();
    for (let j = 0; j < n; j++) {
      if ((j * k) % n >= k) continue;
      const a = -Math.PI / 2 + TAU * (j + rd) / n, x = EU_CX + Math.cos(a) * R.r, y = EU_CY + Math.sin(a) * R.r;
      const age = (((ph - ((j + rot) % n + n) % n / n) % 1) + 1) % 1 * spb, pop = Math.exp(-age / 0.16);
      st.pop[j] = pop; pk = Math.max(pk, pop);
      if (first) g.moveTo(x, y); else g.lineTo(x, y);
      first = false;
    }
    g.closePath();
    if (k > 2) { g.fillStyle = rgba(R.col, 0.1 + 0.16 * pk); g.fill(); }
    g.strokeStyle = rgba(R.col, 0.85); g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke();
    euBeads(g, st, i, k, rd);
    return pk;
  }

  function euBeads(g, st, i, k, rd) {
    const R = EU_RINGS[i], n = R.n;
    for (let j = 0; j < n; j++) {
      if ((j * k) % n >= k) continue;
      const a = -Math.PI / 2 + TAU * (j + rd) / n, x = EU_CX + Math.cos(a) * R.r, y = EU_CY + Math.sin(a) * R.r, pop = st.pop[j];
      if (pop > 0.03) { g.strokeStyle = rgba(R.col, 0.7 * pop); g.lineWidth = 2; g.beginPath(); g.arc(x, y, 8 + 20 * (1 - pop), 0, TAU); g.stroke(); }
      g.fillStyle = R.col; g.beginPath(); g.arc(x, y, 6 + 4 * pop, 0, TAU); g.fill();
      if (j === 0) { g.fillStyle = C.paper; g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); }
    }
  }

  function euHand(g, ph) {
    const a = -Math.PI / 2 + TAU * ph, cg = g.createConicGradient(a, EU_CX, EU_CY);
    cg.addColorStop(0, 'rgba(29,27,58,0)'); cg.addColorStop(0.8, 'rgba(29,27,58,0)'); cg.addColorStop(1, 'rgba(29,27,58,0.14)');
    g.fillStyle = cg; g.beginPath(); g.arc(EU_CX, EU_CY, 154, 0, TAU); g.fill();
    const c = Math.cos(a), s = Math.sin(a);
    g.strokeStyle = INK; g.lineWidth = 2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(EU_CX + c * 30, EU_CY + s * 30); g.lineTo(EU_CX + c * 154, EU_CY + s * 154); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(EU_CX + c * 154, EU_CY + s * 154, 3.5, 0, TAU); g.fill();
  }

  function euRow(g, st, i, k, ph, y) {
    const R = EU_RINGS[i], n = R.n, rot = ((st.rot[i] % n) + n) % n, bw = EU_PW / n, cur = Math.floor(ph * n);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.fillStyle = R.col; g.fillRect(EU_PX, y - 9, 9, 9);
    g.font = `700 11px ${FB}`; g.fillStyle = rgba(INK, 0.75); g.fillText(R.name, EU_PX + 15, y);
    g.font = `700 22px ${FB}`; g.fillStyle = INK; const label = `E(${k},${n})`; g.fillText(label, EU_PX, y + 27);
    const lw = g.measureText(label).width;
    g.font = `italic 500 12px ${FB}`; g.fillStyle = rgba(INK, 0.6); g.fillText(euName(k, n), EU_PX + lw + 10, y + 26);
    if (rot) { g.font = `500 9px ${FM}`; g.textAlign = 'right'; g.fillText(`rotated ${rot}`, EU_PX + EU_PW, y); }
    for (let s = 0; s < n; s++) {
      const x = EU_PX + s * bw, on = s === cur, lift = on ? 3 : 0;
      g.beginPath(); g.roundRect(x + 1, y + 38 - lift, bw - 3, 16, 3);
      if (euHit(k, n, s, st.rot[i])) { g.fillStyle = on ? INK : R.col; g.fill(); }
      else { g.strokeStyle = rgba(INK, on ? 0.6 : 0.2); g.lineWidth = 1; g.stroke(); }
    }
  }

  function euPanel(g, st, L, ph, A) {
    for (let i = 0; i < 3; i++) euRow(g, st, i, Math.round(L.p[EU_RINGS[i].key]), ph, 66 + i * 88);
    const x = EU_PX + ph * EU_PW;
    g.strokeStyle = rgba(INK, 0.55); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 96); g.lineTo(x, 66 + 2 * 88 + 60); g.stroke();
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `700 12px ${FB}`; g.fillStyle = INK; g.fillText('EUCLIDEAN RHYTHMS', 16, 24);
    g.font = `500 10px ${FM}`; g.fillStyle = rgba(INK, 0.55); g.fillText('k hits over n steps, as evenly as possible', 16, 38);
    g.fillText('click a ring: add a hit', EU_PX, 334); g.fillText('drag a ring: rotate it', EU_PX, 348);
    status(g, A, W - 16, 24, rgba(INK, 0.6));
    g.textAlign = 'right'; g.font = `700 13px ${FB}`; g.fillStyle = INK; g.fillText(`${Math.round(st.bpm)} BPM`, W - 16, 348);
  }

  function euInput(cv, st, L) {
    const ringAt = (x, y) => { const d = Math.hypot(x - EU_CX, y - EU_CY); for (let i = 0; i < 3; i++) if (Math.abs(d - EU_RINGS[i].r) < 19) return i; return -1; };
    const ang = (x, y) => Math.atan2(y - EU_CY, x - EU_CX);
    cv.style.touchAction = 'none';
    cv.onpointerdown = e => {
      const [x, y] = toStage(cv, e), i = ringAt(x, y);
      st.touch = L.t;
      if (i < 0) return;
      cv.setPointerCapture(e.pointerId); st.drag = { i, a: ang(x, y), acc: 0, r0: st.rot[i], moved: false };
    };
    cv.onpointermove = e => {
      const [x, y] = toStage(cv, e), d = st.drag;
      st.hover = ringAt(x, y); cv.style.cursor = d ? 'grabbing' : st.hover >= 0 ? 'grab' : '';
      if (!d) return;
      const a = ang(x, y), n = EU_RINGS[d.i].n;
      let da = a - d.a; da -= TAU * Math.round(da / TAU);
      d.a = a; d.acc += da; st.touch = L.t;
      if (Math.abs(d.acc) > 0.12) d.moved = true;
      st.rot[d.i] = d.r0 + Math.round(d.acc / (TAU / n));
    };
    cv.onpointerup = cv.onpointercancel = () => {
      const d = st.drag; st.drag = null;
      if (d && !d.moved) { const R = EU_RINGS[d.i]; setParam(cv, L, R.key, Math.round(L.p[R.key]) % R.n + 1); }
    };
    cv.onpointerleave = () => { st.hover = -1; };
  }

  EX.add({
    cat: 'audio', id: 'au3-euclid', title: 'Euclidean rhythm rings', aka: 'Euclidean rhythms, Bjorklund algorithm, rhythm necklaces, maximally even rhythms, generative drum patterns', tool: 'Web Audio API (scheduled synth kick, bell and hat) + Canvas 2D', runs: 'CPU',
    notice: 'A Euclidean rhythm spreads k hits over n steps as evenly as possible (the Bjorklund algorithm), and that one rule rebuilds rhythms heard around the world: E(3,8) is the Cuban tresillo, E(5,16) the bossa nova. Three rings of 8, 12 and 16 steps share one bar, each ring\'s hits form a polygon, and the hand sweeps once per bar so every bead pops as it sounds. Click a ring to add a hit, drag it around to rotate its pattern.',
    use: 'music visuals and loops, generative beat makers, teaching rhythm and polyrhythm',
    params: [
      { key: 'kick', label: 'Kick hits (of 8)', min: 1, max: 8, step: 1, value: 3 },
      { key: 'bell', label: 'Bell hits (of 12)', min: 1, max: 12, step: 1, value: 5 },
      { key: 'hat', label: 'Hat hits (of 16)', min: 1, max: 16, step: 1, value: 9 },
      { key: 'bpm', label: 'Tempo', min: 70, max: 160, step: 2, value: 112, unit: ' BPM' },
    ],
    prompt: 'A Euclidean rhythm machine: three concentric rings of 8, 12 and 16 steps, all one bar long at {bpm}. Spread {kick} kick hits over 8 steps, {bell} bell hits over 12 and {hat} hat hits over 16 as evenly as possible (Bjorklund), join each ring\'s hits into a polygon, and sweep a clock hand once per bar that pops every bead as it plays. Click a ring to add a hit, drag around it to rotate its pattern, and name the famous ones: E(3,8) tresillo, E(5,16) bossa nova, E(7,12) West African bell. Warm paper, navy ink, coral kick, violet bell, teal hat, unrolled step strips beside the rings, Bahnschrift labels.',
    controls: soundControls(),
    setup(cv, L) {
      const g = cv.getContext('2d'), grain = euGrain(g);
      const st = { rot: [0, 0, 0], rd: [0, 0, 0], pop: new Float32Array(16), bpm: L.p.bpm, off: 0, drag: null, hover: -1, touch: -99, lastBar: -1, bars: null, timeOf: null };
      st.bars = T => T * st.bpm / 240 + st.off;
      st.timeOf = b => (b - st.off) * 240 / st.bpm;
      const A = rig(L, (A, a, b) => euQueue(A, a, b, st, L));
      A.onstart = euStart;
      euInput(cv, st, L);
      return (t, dt) => {
        const T = A.time(t);
        if (st.bpm !== L.p.bpm) { const b = st.bars(T); st.bpm = L.p.bpm; st.off = b - T * st.bpm / 240; }
        const bars = st.bars(T), bar = Math.floor(bars), ph = bars - bar;
        if (bar !== st.lastBar) { if (st.lastBar >= 0 && L.t - st.touch > 8 && bar % 2 === 0) st.rot[1] += 1; st.lastBar = bar; }
        for (let i = 0; i < 3; i++) st.rd[i] += (st.rot[i] - st.rd[i]) * (1 - Math.exp(-dt * 12));
        g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
        if (grain) { g.fillStyle = grain; g.fillRect(0, 0, W, H); }
        euHand(g, ph);
        let kp = 0;
        for (let i = 2; i >= 0; i--) { const p = euRing(g, st, i, Math.round(L.p[EU_RINGS[i].key]), ph); if (i === 0) kp = p; }
        g.fillStyle = INK; g.beginPath(); g.arc(EU_CX, EU_CY, 22 + 7 * kp, 0, TAU); g.fill();
        g.fillStyle = C.paper; g.font = `700 17px ${FB}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(Math.floor(ph * 4) + 1), EU_CX, EU_CY + 1);
        euPanel(g, st, L, ph, A);
      };
    },
  });

  const AD_NOTES = [60, 62, 64, 67, 69], AD_COLS = [C.coral, C.amber, C.green, C.cyan, C.violet];
  const AD_BEAT = 0.6, AD_LOOP = 8 * AD_BEAT, AD_NV = 12, AD_SPAN = 3;
  const AD_SCORE = [[0, 0, 0.3], [0.5, 2, 0.3], [1, 4, 1.6], [3, 3, 0.4], [4, 1, 0.2], [4.5, 2, 0.2], [5, 0, 2.2], [7.5, 4, 0.25]];
  const AD_STAGE = [C.coral, C.amber, C.cyan, C.violet], AD_LET = ['A', 'D', 'S', 'R'];
  const AD_P = { x: 16, y: 36, w: 608, h: 160 }, AD_HOLD = 110;
  const AD_K = (AD_P.w - AD_HOLD - 64) / (Math.log10(201) + Math.log10(301) + Math.log10(401));
  const PADS = { x: 16, y: 216, w: 30, h: 112, gap: 14 }, LANE = { x: 248, y: 212, w: 376, h: 138 };
  const adW = ms => AD_K * Math.log10(1 + ms / 5);
  const adMs = w => 5 * (Math.pow(10, Math.max(0, w) / AD_K) - 1);
  const adGate = (v, te) => (te <= 0 ? 0 : te < v.A ? te / v.A : v.S + (1 - v.S) * Math.exp(-(te - v.A) / (v.D / 4)));
  const adEnv = (v, te) => { const g = v.off - v.on; return te < g ? adGate(v, te) : adGate(v, g) * Math.exp(-(te - g) / (v.R / 4)); };
  const adStage = (v, te) => (te >= v.off - v.on ? 4 : te < v.A ? 1 : te < v.A + v.D ? 2 : 3);

  function adLayout(p, X) {
    X.x0 = AD_P.x + 22; X.xA = X.x0 + adW(p.attack); X.xD = X.xA + adW(p.decay); X.xS = X.xD + AD_HOLD; X.xR = X.xS + adW(p.release);
    X.yt = AD_P.y + 38; X.yb = AD_P.y + AD_P.h - 16; X.ys = X.yb - p.sustain * (X.yb - X.yt);
  }

  function adVx(v, te, X) {
    const gt = Math.min(te, v.off - v.on);
    let x = gt < v.A ? X.x0 + (X.xA - X.x0) * gt / v.A
      : gt < v.A + v.D ? X.xA + (X.xD - X.xA) * (gt - v.A) / v.D
        : X.xD + (X.xS - X.xD) * (1 - Math.exp(-(gt - v.A - v.D) / 0.5));
    if (te > v.off - v.on) x += (X.xR - X.xS) * Math.min(1, (te - (v.off - v.on)) / v.R);
    return x;
  }

  function adSound(A, v) {
    const ac = A.ac, on = Math.max(ac.currentTime, A.at(v.on)), f = mtof(AD_NOTES[v.key]);
    const g = ac.createGain(), lp = ac.createBiquadFilter(), o1 = ac.createOscillator(), o2 = ac.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'triangle'; o1.frequency.value = f; o2.frequency.value = f * 2.003;
    lp.type = 'lowpass'; lp.frequency.value = 2000; lp.Q.value = 0.8;
    o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(A.out);
    g.gain.setValueAtTime(0, on); g.gain.linearRampToValueAtTime(v.peak, on + v.A); g.gain.setTargetAtTime(v.peak * v.S, on + v.A, v.D / 4);
    o1.start(on); o2.start(on);
    v.g = g; v.o1 = o1; v.o2 = o2;
    if (v.off < Infinity) adRelease(A, v);
  }

  function adRelease(A, v) {
    const off = Math.max(A.ac.currentTime, A.at(v.off)), te = v.off - v.on, lv = adGate(v, te) * v.peak, p = v.g.gain;
    p.cancelScheduledValues(off);
    if (te < v.A) p.linearRampToValueAtTime(lv, off); else p.setValueAtTime(lv, off);
    p.setTargetAtTime(0, off, v.R / 4);
    const end = off + v.R * 1.6 + 0.05;
    v.o1.stop(end); v.o2.stop(end); v.g = null;
  }

  function adOff(A, v, T) {
    v.off = Math.max(T, v.on + 0.001);
    if (v.g && A.ac && v.g.context === A.ac) adRelease(A, v);
  }

  function adNote(st, A, key, on, off, p) {
    let v = st.v[0], best = Infinity;
    for (let j = 0; j < AD_NV; j++) { const u = st.v[j], end = u.key < 0 ? -Infinity : u.off + u.R * 1.6; if (end < best) { best = end; v = u; } }
    if (v.g && A) adOff(A, v, on);
    v.key = key; v.on = on; v.off = off; v.g = null;
    v.A = Math.max(0.001, p.attack / 1000); v.D = Math.max(0.01, p.decay / 1000); v.S = p.sustain; v.R = Math.max(0.01, p.release / 1000);
    if (A && A.live) adSound(A, v);
    return v;
  }

  function adSpawn(st, A, a, b, p) {
    if (!st.auto) return;
    const c0 = Math.floor(a / AD_LOOP);
    for (let c = c0; c * AD_LOOP < b && c < c0 + 3; c++) {
      for (let i = 0; i < AD_SCORE.length; i++) {
        const nt = AD_SCORE[i], on = c * AD_LOOP + nt[0] * AD_BEAT;
        if (on >= a && on < b) adNote(st, A, nt[1], on, on + nt[2] * AD_BEAT, p);
      }
    }
  }

  function adCols(st, T) {
    const N = LANE.w, dtc = AD_SPAN / N, n = Math.floor((T - st.ct) / dtc);
    if (n < 0 || n > N) { st.cl.fill(0); st.cs.fill(0); st.ct = T; return; }
    for (let i = 0; i < n; i++) {
      st.ct += dtc;
      let sum = 0, best = 0, sg = 0;
      for (let j = 0; j < AD_NV; j++) {
        const v = st.v[j], te = st.ct - v.on;
        if (v.key < 0 || te < 0) continue;
        const e = adEnv(v, te); sum += e;
        if (e > best) { best = e; sg = adStage(v, te); }
      }
      st.cl[st.head] = Math.min(1.2, sum * 0.85); st.cs[st.head] = best > 0.004 ? sg : 0;
      st.head = (st.head + 1) % N; st.cn++;
    }
  }

  function adLevels(st, T) {
    st.lev.fill(0); st.stg.fill(0); st.age.fill(99);
    for (let j = 0; j < AD_NV; j++) {
      const v = st.v[j], te = T - v.on;
      if (v.key < 0 || te < 0) continue;
      const e = adEnv(v, te);
      st.age[v.key] = Math.min(st.age[v.key], te);
      if (e >= st.lev[v.key]) { st.lev[v.key] = e; st.stg[v.key] = e > 0.004 ? adStage(v, te) : 0; }
    }
  }

  function adSeg(g, X, s, S, fill) {
    const a = [X.x0, X.xA, X.xD, X.xS][s], b = [X.xA, X.xD, X.xS, X.xR][s], dy = X.yb - X.yt;
    g.beginPath();
    for (let i = 0; i <= 24; i++) {
      const u = i / 24, v = s === 0 ? u : s === 1 ? S + (1 - S) * Math.exp(-4 * u) : s === 2 ? S : S * Math.exp(-4 * u), x = a + (b - a) * u, y = X.yb - v * dy;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    if (fill) { g.lineTo(b, X.yb); g.lineTo(a, X.yb); g.closePath(); }
    return (a + b) / 2;
  }

  function adEditor(g, st, p) {
    const X = st.X, S = p.sustain;
    g.fillStyle = 'rgba(29,27,58,0.5)'; g.strokeStyle = 'rgba(244,239,230,0.12)'; g.lineWidth = 1;
    g.beginPath(); g.roundRect(AD_P.x, AD_P.y, AD_P.w, AD_P.h, 10); g.fill(); g.stroke();
    g.fillStyle = 'rgba(244,239,230,0.06)';
    for (let i = 0; i <= 4; i++) g.fillRect(X.x0, X.yb - i / 4 * (X.yb - X.yt), AD_P.w - 44, 1);
    g.font = `700 11px ${FB}`; g.textBaseline = 'middle';
    for (let s = 0; s < 4; s++) {
      const act = st.act === s + 1;
      adSeg(g, X, s, S, true); g.fillStyle = rgba(AD_STAGE[s], act ? 0.26 : 0.12); g.fill();
      const mid = adSeg(g, X, s, S, false); g.strokeStyle = AD_STAGE[s]; g.lineWidth = act ? 3 : 2.2; g.lineJoin = 'round'; g.stroke();
      const wseg = [X.xA - X.x0, X.xD - X.xA, X.xS - X.xD, X.xR - X.xS][s];
      if (wseg > 14) { g.textAlign = 'center'; g.fillStyle = rgba(AD_STAGE[s], act ? 1 : 0.7); g.fillText(AD_LET[s], mid, X.yb - 9); }
    }
    const hs = [[X.xA, X.yt], [X.xD, X.ys], [X.xS, X.ys], [X.xR, X.yb]];
    for (let h = 0; h < 4; h++) {
      const on = st.hov === h || st.drag === h, col = AD_STAGE[h];
      g.fillStyle = on ? col : C.bg; g.strokeStyle = col; g.lineWidth = 2;
      g.beginPath(); g.arc(hs[h][0], hs[h][1], on ? 7 : 5.5, 0, TAU); g.fill(); g.stroke();
    }
    adLegend(g, p);
  }

  function adLegend(g, p) {
    const vals = [`${Math.round(p.attack)} ms`, `${Math.round(p.decay)} ms`, p.sustain.toFixed(2), `${Math.round(p.release)} ms`], names = ['ATTACK', 'DECAY', 'SUSTAIN', 'RELEASE'];
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.font = `700 12px ${FB}`; g.fillStyle = C.cream; g.fillText('CURVE', AD_P.x + 12, AD_P.y + 20);
    g.font = `500 9px ${FM}`; g.fillStyle = 'rgba(244,239,230,0.45)'; g.fillText('drag the handles', AD_P.x + 58, AD_P.y + 20);
    for (let s = 0; s < 4; s++) {
      const x = AD_P.x + AD_P.w - 300 + s * 76;
      g.font = `700 9px ${FB}`; g.fillStyle = AD_STAGE[s]; g.fillText(names[s], x, AD_P.y + 16);
      g.font = `600 12px ${FM}`; g.fillStyle = C.cream; g.fillText(vals[s], x, AD_P.y + 30);
    }
  }

  function adVoices(g, st, T) {
    const X = st.X, dy = X.yb - X.yt;
    for (let j = 0; j < AD_NV; j++) {
      const v = st.v[j], te = T - v.on;
      if (v.key < 0 || te < 0 || te > v.off - v.on + v.R * 1.3) continue;
      const col = AD_COLS[v.key];
      g.strokeStyle = rgba(col, 0.55); g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath();
      for (let i = 0; i <= 12; i++) { const tt = Math.max(0, te - 0.3 + 0.3 * i / 12), x = adVx(v, tt, X), y = X.yb - adEnv(v, tt) * dy; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
      const x = adVx(v, te, X), y = X.yb - adEnv(v, te) * dy;
      g.fillStyle = col; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill();
      g.strokeStyle = C.cream; g.lineWidth = 1.5; g.stroke();
    }
  }

  function adPads(g, st, p) {
    g.font = `600 10px ${FB}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    for (let k = 0; k < 5; k++) {
      const x = PADS.x + k * (PADS.w + PADS.gap), lv = Math.min(1, st.lev[k]), held = st.held && st.held.key === k, y = PADS.y + (held ? 2 : 0), col = AD_COLS[k], h = PADS.h;
      g.beginPath(); g.roundRect(x, y, PADS.w, h, PADS.w / 2);
      g.fillStyle = 'rgba(29,27,58,0.85)'; g.fill();
      if (lv > 0.003) {
        g.save(); g.clip();
        const fy = y + h * (1 - lv), gr = g.createLinearGradient(0, fy, 0, y + h);
        gr.addColorStop(0, col); gr.addColorStop(1, rgba(col, 0.35));
        g.fillStyle = gr; g.fillRect(x, fy, PADS.w, h * lv); g.fillStyle = C.cream; g.fillRect(x, fy, PADS.w, 1.5);
        g.restore();
      }
      const ag = st.age[k] / 0.45;
      if (ag < 1) { const e = EX.ease.out(ag), d = 3 + 12 * e; g.save(); g.strokeStyle = rgba(col, 0.7 * (1 - ag)); g.lineWidth = 2; g.beginPath(); g.roundRect(x - d, y - d, PADS.w + 2 * d, h + 2 * d, PADS.w / 2 + d); g.stroke(); g.restore(); g.beginPath(); g.roundRect(x, y, PADS.w, h, PADS.w / 2); }
      g.shadowColor = col; g.shadowBlur = 18 * lv; g.strokeStyle = held ? C.cream : rgba(col, 0.3 + 0.6 * lv); g.lineWidth = held ? 2 : 1.2; g.stroke(); g.shadowBlur = 0;
      g.fillStyle = rgba(C.cyan, 0.8); g.fillRect(x - 5, y + h * (1 - p.sustain) - 0.75, 4, 1.5);
      if (st.stg[k]) { g.fillStyle = C.cream; g.font = `700 10px ${FB}`; g.fillText(AD_LET[st.stg[k] - 1], x + PADS.w / 2, y + 16); }
      g.font = `600 10px ${FB}`; g.fillStyle = rgba(C.cream, held ? 1 : 0.55); g.fillText(noteName(AD_NOTES[k]), x + PADS.w / 2, PADS.y + h + 16);
    }
  }

  function adLane(g, st) {
    const { x, y, w, h } = LANE, gy = y + 24, cy = y + 98, hh = 30, N = w;
    g.fillStyle = 'rgba(29,27,58,0.5)'; g.strokeStyle = 'rgba(244,239,230,0.12)'; g.lineWidth = 1;
    g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill(); g.stroke();
    g.font = `600 9px ${FM}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(244,239,230,0.5)';
    g.fillText('GATE  key held', x + 10, gy - 6); g.fillText('OUTPUT  tone x envelope', x + 10, cy - hh - 10);
    g.fillStyle = 'rgba(244,239,230,0.05)';
    for (let k = 0; k < 5; k++) g.fillRect(x + 10, gy + k * 5 + 1, w - 20, 1);
    for (let j = 0; j < AD_NV; j++) {
      const v = st.v[j];
      if (v.key < 0 || v.on > st.T) continue;
      const x1 = x + w - (st.T - Math.min(v.off, st.T)) / AD_SPAN * w, x0 = Math.max(x, x + w - (st.T - v.on) / AD_SPAN * w);
      if (x1 <= x) continue;
      g.fillStyle = AD_COLS[v.key]; g.fillRect(x0, gy + v.key * 5, Math.max(1.5, x1 - x0), 3);
    }
    for (let s = 1; s <= 4; s++) {
      g.strokeStyle = rgba(AD_STAGE[s - 1], 0.85); g.lineWidth = 1.2; g.beginPath();
      for (let c = 0; c < N; c++) {
        const idx = (st.head + c) % N, ab = st.cn - N + c;
        if (st.cs[idx] !== s || (ab & 1)) continue;
        const a = st.cl[idx] * hh * st.tex[ab & 63];
        g.moveTo(x + c + 0.5, cy - a); g.lineTo(x + c + 0.5, cy + a);
      }
      g.stroke();
    }
    g.strokeStyle = 'rgba(244,239,230,0.7)'; g.lineWidth = 1.2; g.beginPath();
    for (let c = 0; c < N; c++) { const v = st.cl[(st.head + c) % N] * hh; if (c) g.lineTo(x + c, cy - v); else g.moveTo(x + c, cy - v); }
    for (let c = N - 1; c >= 0; c--) g.lineTo(x + c, cy + st.cl[(st.head + c) % N] * hh);
    g.stroke();
    g.fillStyle = 'rgba(244,239,230,0.35)'; g.fillRect(x + w - 1, y + 14, 1, h - 22);
  }

  function adInput(cv, st, A, L) {
    const padAt = (x, y) => { const k = Math.floor((x - PADS.x) / (PADS.w + PADS.gap)); return y >= PADS.y && y <= PADS.y + PADS.h && k >= 0 && k < 5 && x - PADS.x - k * (PADS.w + PADS.gap) <= PADS.w ? k : -1; };
    cv.style.touchAction = 'none';
    const handleAt = (x, y) => { const X = st.X, hx = [X.xA, X.xD, X.xS, X.xR], hy = [X.yt, X.ys, X.ys, X.yb]; for (let h = 3; h >= 0; h--) if (Math.hypot(x - hx[h], y - hy[h]) < 13) return h; return -1; };
    cv.onpointerdown = e => {
      const [x, y] = toStage(cv, e), h = handleAt(x, y), k = padAt(x, y);
      if (h < 0 && k < 0) return;
      cv.setPointerCapture(e.pointerId);
      if (h >= 0) { st.drag = h; return; }
      st.held = adNote(st, A, k, A.now(), Infinity, L.p); st.user = L.t;
    };
    cv.onpointermove = e => {
      const [x, y] = toStage(cv, e);
      st.hov = st.drag >= 0 ? st.drag : handleAt(x, y);
      cv.style.cursor = st.drag >= 0 ? 'grabbing' : st.hov >= 0 ? 'grab' : padAt(x, y) >= 0 ? 'pointer' : '';
      if (st.drag >= 0) { adDrag(cv, st, L, x, y); return; }
      if (!st.held) return;
      const k = padAt(x, y); st.user = L.t;
      if (k >= 0 && k !== st.held.key) { adOff(A, st.held, A.now()); st.held = adNote(st, A, k, A.now(), Infinity, L.p); }
    };
    cv.onpointerup = cv.onpointercancel = () => { if (st.held) adOff(A, st.held, A.now()); st.held = null; st.drag = -1; st.user = L.t; };
    cv.onpointerleave = () => { if (st.drag < 0) st.hov = -1; };
  }

  function adDrag(cv, st, L, x, y) {
    const X = st.X, cl = (v, a, b) => Math.round(Math.min(b, Math.max(a, v)));
    if (st.drag === 0) setParam(cv, L, 'attack', cl(adMs(x - X.x0), 1, 1000));
    if (st.drag === 1) setParam(cv, L, 'decay', cl(adMs(x - X.xA), 10, 1500));
    if (st.drag === 1 || st.drag === 2) setParam(cv, L, 'sustain', EX.clamp01((X.yb - y) / (X.yb - X.yt)).toFixed(2));
    if (st.drag === 3) setParam(cv, L, 'release', cl(adMs(x - X.xS), 10, 2000));
  }

  EX.add({
    cat: 'audio', id: 'au3-adsr', title: 'ADSR envelope you play', aka: 'ADSR, attack decay sustain release, amplitude envelope, envelope generator, gate and note off', tool: 'Web Audio API (gain automation: linear ramp, setTargetAtTime, cancelScheduledValues) + Canvas 2D', runs: 'CPU',
    notice: 'An envelope is the easing curve of a sound: attack rises to full, decay falls to the sustain level, sustain holds while the key is down, and release fades out after you let go. Hold a pad to play a note and drag the handles to reshape the curve; a short tap lets go before the note ever reaches sustain, so its release starts from wherever the level is. The pads, the dots on the curve, the lane below and the Web Audio gain all use the same numbers.',
    use: 'teaching synths and sound design, mapping sound to animation curves, music app UI',
    params: [
      { key: 'attack', label: 'Attack', min: 1, max: 1000, step: 1, value: 30, unit: ' ms' },
      { key: 'decay', label: 'Decay', min: 10, max: 1500, step: 10, value: 280, unit: ' ms' },
      { key: 'sustain', label: 'Sustain level', min: 0, max: 1, step: 0.01, value: 0.55 },
      { key: 'release', label: 'Release', min: 10, max: 2000, step: 10, value: 650, unit: ' ms' },
    ],
    prompt: 'Teach the ADSR envelope with a live editor: attack {attack}, decay {decay} down to a sustain level of {sustain}, release {release}, drawn on a log time axis as four colored stages with drag handles. Five pads play a pentatonic scale: hold one and its fill rises with the attack, settles at the sustain level while held and falls with the release when you let go, from wherever the level is; each playing note rides the curve as a dot. A lane below scrolls the gate of each note above the output it makes. Drive the Web Audio gain (linear ramp, then setTargetAtTime) and the drawing from the same numbers. Dark navy panels, coral attack, amber decay, cyan sustain, violet release.',
    controls: soundControls(),
    setup(cv, L) {
      const g = cv.getContext('2d'), r = EX.rng(5), v = [];
      for (let j = 0; j < AD_NV; j++) v.push({ key: -1, on: 0, off: 0, A: 0.03, D: 0.3, S: 0.5, R: 0.6, peak: 0.13, g: null, o1: null, o2: null });
      const st = { v, X: { x0: 0, xA: 0, xD: 0, xS: 0, xR: 0, yt: 0, yb: 0, ys: 0 }, T: 0, last: 0, auto: true, held: null, user: -99, drag: -1, hov: -1, act: 0,
        lev: new Float32Array(5), stg: new Uint8Array(5), age: new Float32Array(5), cl: new Float32Array(LANE.w), cs: new Uint8Array(LANE.w), tex: new Float32Array(64), head: 0, cn: 0, ct: 0 };
      for (let i = 0; i < 64; i++) st.tex[i] = 0.55 + 0.45 * r();
      const A = rig(L, (A, a, b) => adSpawn(st, A, a, b, L.p));
      adInput(cv, st, A, L);
      return t => {
        const T = A.time(t), p = L.p;
        st.T = T; st.auto = !st.held && L.t - st.user > 3;
        if (T < st.last) st.last = T;
        if (!A.live) adSpawn(st, null, st.last, T, p);
        st.last = T;
        adLayout(p, st.X); adCols(st, T); adLevels(st, T);
        st.act = 0;
        for (let k = 0; k < 5; k++) if (st.lev[k] > 0.01 && st.stg[k]) st.act = st.stg[k];
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        adEditor(g, st, p); adVoices(g, st, T); adPads(g, st, p); adLane(g, st);
        g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.font = `700 12px ${FB}`; g.fillStyle = C.cream; g.fillText('ADSR ENVELOPE', 16, 24);
        g.font = `500 10px ${FM}`; g.fillStyle = 'rgba(244,239,230,0.45)'; g.fillText('hold a pad to play a note', 122, 24);
        status(g, A, W - 16, 24, 'rgba(244,239,230,0.55)');
      };
    },
  });
})();
