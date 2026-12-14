/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground sound toys: the motion and the sound come from the same numbers (Web Audio + Canvas 2D, CPU).
(function () {
  const { C, PAL } = EX;
  const W = 640, H = 360;
  const HINT = 'rgba(244,239,230,0.6)';
  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const noteName = f => { const m = Math.round(69 + 12 * Math.log2(f / 440)); return NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); };

  // One shared audio graph for the file. It is made only inside a click or tap handler.
  // If the browser blocks audio, AC stays null and the cards run silent.
  let AC = null, OUT = null;
  const audio = () => {
    try {
      if (!AC) {
        const A = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
        if (!A) return null;
        AC = new A(); OUT = AC.createGain(); OUT.gain.value = 0.22;
        const comp = AC.createDynamicsCompressor(); OUT.connect(comp); comp.connect(AC.destination);
      }
      if (AC.state === 'suspended') AC.resume().catch(() => {});
    } catch (e) { AC = null; }
    return AC;
  };
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const pt = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, text, y) => { g.font = '500 16px Segoe UI, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = HINT; g.fillText(text, W / 2, y); g.textAlign = 'left'; };

  // ---------- 1. Strum harp ----------
  EX.add({
    cat: 'play', id: 'sound-harp', title: 'Strum harp', aka: 'Karplus-Strong harp, string vibration modes, standing waves, strummed strings, physical modeling instrument',
    tool: 'Web Audio API (Karplus-Strong buffers) + Canvas 2D', runs: 'CPU',
    notice: 'A row of strings that you strum by dragging across them. Each pluck is a Karplus-Strong string in Web Audio, and on screen the same pluck point bends the string into a triangle that rings out as a sum of its standing-wave modes. Drag across the strings to strum, or tap one string; the first touch turns the sound on.',
    use: 'music toys, physics of sound explainers, playful instrument UI',
    params: [
      { key: 'strings', label: 'Strings', min: 5, max: 14, step: 1, value: 10 },
      { key: 'sustain', label: 'Sustain', min: 0.5, max: 1, step: 0.01, value: 0.85 },
      { key: 'root', label: 'Root shift', min: -12, max: 12, step: 1, value: 0, unit: ' st' },
    ],
    prompt: 'An interactive harp of {strings} glowing vertical strings tuned to a pentatonic scale with a root shift of {root}, strummed by dragging across them; each pluck bends the string into a triangle that rings out as standing-wave modes with sustain {sustain}, Karplus-Strong sound, dark background, neon string colors.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const MAX = 14, PENTA = [0, 2, 4, 7, 9];
      const amp = new Float32Array(MAX), at = new Float32Array(MAX).fill(0.5), age = new Float32Array(MAX).fill(99);
      const rings = []; for (let i = 0; i < 24; i++) rings.push({ x: 0, y: 0, a: 0, c: C.cream });
      let ri = 0, last = null, idle = 1.6, gPrev = -1, gCycle = -1;
      const count = () => Math.round(L.p.strings);
      const geo = i => { const n = count(); return { x: 80 + i * (480 / (n - 1)), top: 52 + i / (n - 1) * 118, bot: 312 }; };
      const freq = i => 130.81 * Math.pow(2, (PENTA[i % 5] + 12 * Math.floor(i / 5) + L.p.root) / 12);
      const playString = (f, a, x) => {
        const sr = AC.sampleRate, N = Math.max(2, Math.round(sr / f)), n = Math.floor(sr * 2.2);
        const buf = AC.createBuffer(1, n, sr), d = buf.getChannelData(0), line = new Float32Array(N);
        const k = 0.985 + 0.0145 * (L.p.sustain - 0.5) * 2;
        for (let j = 0; j < N; j++) line[j] = Math.random() * 2 - 1;
        for (let j = 0, p = 0; j < n; j++) { const nx = p + 1 === N ? 0 : p + 1, v = line[p]; d[j] = v; line[p] = k * 0.5 * (v + line[nx]); p = nx; }
        const fade = Math.floor(sr * 0.25); for (let j = 0; j < fade; j++) d[n - 1 - j] *= j / fade;
        const s = AC.createBufferSource(), gn = AC.createGain(), pan = AC.createStereoPanner();
        s.buffer = buf; gn.gain.value = 0.2 + 0.45 * Math.min(1, a); pan.pan.value = x / W * 1.6 - 0.8;
        s.connect(gn); gn.connect(pan); pan.connect(OUT); s.start();
      };
      const pluck = (i, u, a, sound) => {
        const q = geo(i), r = rings[ri++ % rings.length];
        amp[i] = Math.min(1, Math.max(amp[i] * Math.exp(-age[i]), a)); at[i] = Math.min(0.92, Math.max(0.08, u)); age[i] = 0;
        r.x = q.x; r.y = q.top + u * (q.bot - q.top); r.a = 1; r.c = PAL[i % 4];
        if (sound && AC) playString(freq(i), a, q.x);
      };
      const cross = (x0, y0, x1, y1, sound) => {
        const n = count(), sp = Math.hypot(x1 - x0, y1 - y0);
        if (x0 === x1) return;
        for (let i = 0; i < n; i++) {
          const q = geo(i);
          if ((x0 < q.x) === (x1 < q.x)) continue;
          const y = y0 + (y1 - y0) * (q.x - x0) / (x1 - x0);
          if (y > q.top && y < q.bot) pluck(i, (y - q.top) / (q.bot - q.top), 0.55 + sp / 40, sound);
        }
      };
      stage.style.touchAction = 'none';
      stage.onpointerdown = e => {
        audio(); stage.setPointerCapture(e.pointerId); idle = 0;
        const [x, y] = pt(stage, e); last = [x, y];
        for (let i = 0; i < count(); i++) { const q = geo(i); if (Math.abs(x - q.x) < 16 && y > q.top && y < q.bot) pluck(i, (y - q.top) / (q.bot - q.top), 0.8, true); }
      };
      stage.onpointermove = e => { if (!last) return; const [x, y] = pt(stage, e); idle = 0; cross(last[0], last[1], x, y, true); last = [x, y]; };
      stage.onpointerup = stage.onpointercancel = () => { last = null; };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), n = count(), decay = 0.35 + 5 * (1 - L.p.sustain);
        idle += d;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // neck and soundboard
        g.strokeStyle = C.navy; g.lineWidth = 10; g.lineCap = 'round';
        g.beginPath(); g.moveTo(58, 46); g.quadraticCurveTo(330, 60, 584, 166); g.stroke();
        g.fillStyle = C.navy; g.fillRect(54, 312, 532, 14); g.fillStyle = C.amber; g.fillRect(54, 312, 532, 2);
        // a ghost hand strums back and forth while nobody plays (silent)
        if (idle > 2) {
          const p = idle - 2, cyc = Math.floor(p / 2.6), ph = p - cyc * 2.6, e = Math.min(1, ph / 1.1), dir = cyc % 2 ? -1 : 1;
          const gx = dir > 0 ? 50 + e * 540 : 590 - e * 540, gy = 250 + 36 * Math.sin(idle * 1.7);
          if (cyc !== gCycle) { gCycle = cyc; gPrev = gx; }
          if (ph < 1.15) { cross(gPrev, gy, gx, gy, false); g.fillStyle = 'rgba(244,239,230,0.18)'; g.beginPath(); g.arc(gx, gy, 12, 0, 7); g.fill(); }
          gPrev = gx;
        }
        for (let i = 0; i < n; i++) {
          const q = geo(i), len = q.bot - q.top; age[i] += d;
          const e = amp[i] * Math.exp(-age[i] * decay), fv = 7 + i * 0.6, u = at[i], col = PAL[i % 4];
          const shape = s => {
            g.beginPath();
            for (let k = 0; k <= 36; k++) {
              const v = k / 36; let off = 0;
              if (e > 0.003) for (let m = 1; m <= 5; m++) off += Math.sin(m * Math.PI * u) / (m * m) * Math.sin(m * Math.PI * v) * Math.cos(2 * Math.PI * fv * m * age[i]) * Math.exp(-age[i] * (m - 1) * 0.6);
              const x = q.x + off * e * 40 * s, y = q.top + v * len;
              if (k) g.lineTo(x, y); else g.moveTo(x, y);
            }
            g.stroke();
          };
          if (e > 0.02) { g.strokeStyle = col; g.globalAlpha = 0.18 * Math.min(1, e * 2); g.lineWidth = 9; shape(1); }
          g.globalAlpha = 0.5 + 0.5 * Math.min(1, e * 3); g.strokeStyle = col; g.lineWidth = 2 + e * 1.5; shape(1);
          g.globalAlpha = 1; g.fillStyle = C.cream;
          g.beginPath(); g.arc(q.x, q.top, 3.5, 0, 7); g.arc(q.x, q.bot, 3.5, 0, 7); g.fill();
          g.font = '600 13px Cascadia Mono, Consolas, monospace'; g.textAlign = 'center'; g.fillStyle = col; g.globalAlpha = 0.6 + 0.4 * Math.min(1, e * 3);
          g.fillText(noteName(freq(i)), q.x, 342); g.globalAlpha = 1; g.textAlign = 'left';
        }
        for (const r of rings) {
          if (r.a <= 0) continue;
          r.a -= d * 1.6; const rad = 6 + (1 - r.a) * 40;
          g.strokeStyle = r.c; g.globalAlpha = Math.max(0, r.a) * 0.8; g.lineWidth = 2; g.beginPath(); g.arc(r.x, r.y, rad, 0, 7); g.stroke();
        }
        g.globalAlpha = 1;
        hint(g, AC ? 'drag across the strings to strum' : 'drag across the strings to strum (touch turns on sound)', 22);
      };
    },
  });

  // ---------- 2. Pointer theremin ----------
  EX.add({
    cat: 'play', id: 'sound-theremin', title: 'Pointer theremin', aka: 'theremin, continuous pitch, glissando, vibrato, oscilloscope trace, two-antenna instrument',
    tool: 'Web Audio API (oscillators, LFO vibrato, low-pass) + Canvas 2D', runs: 'CPU',
    notice: 'Hold the pointer down and move it: closer to the right antenna is higher, over three octaves, and higher on the stage is louder, like the two antennas of a theremin. The trace in the middle is the same wave you hear, drawn from the live pitch, volume, vibrato and timbre. When nobody plays, a ghost hand glides through a slow tune in silence.',
    use: 'music toys, sound design explainers, playful pointer interaction',
    params: [
      { key: 'glide', label: 'Glide', min: 0.01, max: 0.5, step: 0.01, value: 0.1, unit: ' s' },
      { key: 'vibrato', label: 'Vibrato', min: 0, max: 1, step: 0.01, value: 0.35 },
      { key: 'timbre', label: 'Timbre', min: 0, max: 1, step: 0.01, value: 0.3 },
    ],
    prompt: 'A pointer-played theremin: horizontal position sets pitch over three octaves with a glide of {glide}, height sets volume, vibrato depth {vibrato}, timbre {timbre} from pure sine to buzzy saw; a live oscilloscope trace of the exact wave, field rings around the pitch antenna, dark background, cyan and coral glow.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const TUNE = [12, 15, 19, 17, 15, 12, 10, 12, 24, 22, 19, 15, 17, 14, 12, 7];
      const TR = 40, tx = new Float32Array(TR), ty = new Float32Array(TR);
      let nodes = null, down = false, hover = false, px = 320, py = 140, hx = 320, hy = 140, idle = 3, f = 220, vol = 0, ph = 0, ring = 0;
      const pitchAt = x => 110 * Math.pow(2, 3 * Math.min(1, Math.max(0, (x - 40) / 540)));
      const volAt = y => Math.min(1, Math.max(0, (300 - y) / 250));
      const build = ac => {
        const o1 = ac.createOscillator(), o2 = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), g1 = ac.createGain(), g2 = ac.createGain(), lp = ac.createBiquadFilter(), out = ac.createGain();
        o2.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 2400; lfo.frequency.value = 5.6; out.gain.value = 0; lg.gain.value = 0;
        o1.frequency.value = o2.frequency.value = f;
        lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
        o1.connect(g1); o2.connect(lp); lp.connect(g2); g1.connect(out); g2.connect(out); out.connect(OUT);
        o1.start(); o2.start(); lfo.start();
        return { o1, o2, lg, g1, g2, out };
      };
      stage.style.touchAction = 'none';
      stage.onpointerdown = e => {
        const ac = audio(); if (ac && !nodes) nodes = build(ac);
        stage.setPointerCapture(e.pointerId); down = true; idle = 0; [px, py] = pt(stage, e);
      };
      stage.onpointermove = e => { [px, py] = pt(stage, e); idle = 0; hover = true; };
      stage.onpointerup = stage.onpointercancel = () => { down = false; };
      stage.onpointerleave = () => { hover = false; };
      for (let i = 0; i < TR; i++) { tx[i] = hx; ty[i] = hy; }
      return (t, dt) => {
        const d = Math.min(dt, 0.05); idle += d;
        let gx = px, gy = py;
        const ghost = !down && !hover && idle > 3;
        if (ghost) { const k = Math.floor(t / 0.8) % TUNE.length; gx = 40 + TUNE[k] / 36 * 540; gy = 110 + 50 * Math.sin(t * 0.6); }
        const follow = 1 - Math.exp(-d * (ghost ? 7 : 30));
        hx += (gx - hx) * follow; hy += (gy - hy) * follow;
        const ft = pitchAt(hx), vt = down || ghost ? volAt(hy) : 0.04;
        f += (ft - f) * (1 - Math.exp(-d / L.p.glide * 3)); vol += (vt - vol) * (1 - Math.exp(-d * 18));
        if (nodes) {
          const now = AC.currentTime, a = nodes.out.gain;
          nodes.o1.frequency.setTargetAtTime(ft, now, L.p.glide / 3); nodes.o2.frequency.setTargetAtTime(ft, now, L.p.glide / 3);
          nodes.lg.gain.setTargetAtTime(ft * 0.03 * L.p.vibrato, now, 0.05);
          nodes.g1.gain.setTargetAtTime(1 - L.p.timbre, now, 0.03); nodes.g2.gain.setTargetAtTime(L.p.timbre * 0.55, now, 0.03);
          // the volume falls to zero by itself if frames stop (card scrolled away)
          a.cancelScheduledValues(now); a.setTargetAtTime(down ? volAt(hy) * 0.55 : 0, now, 0.03); a.setTargetAtTime(0, now + 0.3, 0.05);
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // field rings around the pitch antenna, spaced by the wavelength
        const sp = 9000 / f; ring = (ring + d * 60) % sp;
        g.lineWidth = 1.5; g.strokeStyle = C.cyan;
        for (let r = ring + 8; r < 620; r += sp) { g.globalAlpha = 0.22 * (1 - r / 620); g.beginPath(); g.arc(612, 175, r, Math.PI * 0.55, Math.PI * 1.45); g.stroke(); }
        g.globalAlpha = 1;
        // antennas: pitch rod on the right, volume loop at the bottom left
        g.strokeStyle = C.amber; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(612, 50); g.lineTo(612, 300); g.stroke();
        g.lineWidth = 4; g.beginPath(); g.ellipse(36, 318, 22, 8, 0, 0, 7); g.stroke();
        g.fillStyle = C.navy; g.fillRect(52, 300, 576, 10);
        // pitch scale: a tick for every C
        g.font = '600 13px Cascadia Mono, Consolas, monospace'; g.textAlign = 'center';
        for (let o = 0; o <= 3; o++) { const x = 40 + (Math.log2(130.81 * Math.pow(2, o) / 110) / 3) * 540; if (x > 600) continue; g.fillStyle = 'rgba(244,239,230,0.35)'; g.fillRect(x - 1, 290, 2, 10); g.fillText('C' + (3 + o), x, 342); }
        // the wave you hear: sine plus a saw, vibrato in its spacing, height from volume
        const A = 8 + vol * 70, cyc = f / 40, vib = 1 + 0.03 * L.p.vibrato * Math.sin(t * 2 * Math.PI * 5.6), tb = L.p.timbre;
        ph += d * 1.5;
        for (let pass = 0; pass < 2; pass++) {
          g.strokeStyle = pass ? C.cyan : 'rgba(43,196,230,0.2)'; g.lineWidth = pass ? 2.5 : 9; g.beginPath();
          for (let k = 0; k <= 300; k++) {
            const u = k / 300, th = (u * cyc * vib + ph) * 2 * Math.PI, saw = 2 * (th / (2 * Math.PI) - Math.floor(th / (2 * Math.PI) + 0.5));
            const y = 175 - A * ((1 - tb) * Math.sin(th) + tb * 0.8 * saw) * Math.sin(u * Math.PI);
            if (k) g.lineTo(40 + u * 540, y); else g.moveTo(40, y);
          }
          g.stroke();
        }
        // hand and its trail
        for (let i = TR - 1; i > 0; i--) { tx[i] = tx[i - 1]; ty[i] = ty[i - 1]; }
        tx[0] = hx; ty[0] = hy;
        g.strokeStyle = C.coral; g.lineWidth = 3; g.globalAlpha = 0.35; g.beginPath(); g.moveTo(tx[0], ty[0]); for (let i = 1; i < TR; i++) g.lineTo(tx[i], ty[i]); g.stroke();
        g.globalAlpha = ghost ? 0.45 : 1; g.fillStyle = C.coral; g.beginPath(); g.arc(hx, hy, 9 + vol * 10, 0, 7); g.fill();
        g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 14 + vol * 14 + 4 * Math.sin(t * 30) * vol, 0, 7); g.stroke();
        g.globalAlpha = 1;
        g.font = '700 20px Bahnschrift, Segoe UI, sans-serif'; g.textAlign = 'left'; g.fillStyle = C.cream;
        g.fillText(noteName(f) + '  ' + Math.round(f) + ' Hz', 24, 34);
        g.font = '500 14px Cascadia Mono, Consolas, monospace'; g.fillStyle = C.amber; g.fillText('volume ' + Math.round(vol * 100) + '%', 24, 58);
        hint(g, down ? 'left-right is pitch, up-down is volume' : 'hold and drag anywhere to play', 22);
      };
    },
  });

  // ---------- 3. Swipe wind chimes ----------
  EX.add({
    cat: 'play', id: 'sound-chimes', title: 'Swipe wind chimes', aka: 'wind chimes, hanging tubes, pendulum collisions, inharmonic bell partials, tubular bells',
    tool: 'Web Audio API (inharmonic partials) + Canvas 2D pendulums', runs: 'CPU',
    notice: 'Metal tubes hang from a bar as real pendulums, a noise wind pushes them, and when two neighbors touch they bounce apart and both ring. Each ring is a tube sound built from inharmonic partials at 1, 2.76, 5.4 and 8.9 times the base pitch, and the tube shimmers while it rings. Swipe the pointer through the tubes to knock them; a click turns the sound on.',
    use: 'ambient music toys, calm loading screens, physics plus sound demos',
    params: [
      { key: 'wind', label: 'Wind', min: 0, max: 1, step: 0.01, value: 0.35 },
      { key: 'tubes', label: 'Tubes', min: 4, max: 9, step: 1, value: 7 },
      { key: 'ring', label: 'Ring time', min: 0.5, max: 6, step: 0.1, value: 2.5, unit: ' s' },
    ],
    prompt: 'A set of {tubes} metal wind chimes hanging from a bar as pendulums, pushed by wind of strength {wind}; neighbors collide, bounce apart and ring with inharmonic bell partials for {ring}, each ringing tube shimmers and sends out rings, swiping the pointer knocks them, dark background, cream tubes with amber, cyan and violet glow.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const MAX = 9, PIV = 54, TW = 16, GRAV = 2600;
      const th = new Float32Array(MAX), om = new Float32Array(MAX), ring = new Float32Array(MAX), cool = new Float32Array(MAX);
      const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98], PART = [1, 2.76, 5.4, 8.93], PAMP = [1, 0.45, 0.22, 0.1];
      const waves = []; for (let i = 0; i < 30; i++) waves.push({ x: 0, y: 0, a: 0, c: C.cream });
      let wi = 0, last = null, idle = 0;
      const count = () => Math.round(L.p.tubes);
      const px = i => { const n = count(); return 320 + (i - (n - 1) / 2) * 52; };
      const len = i => 230 - i * 13;
      const strike = (i, s) => {
        if (cool[i] > 0 || s < 0.05) return;
        cool[i] = 0.07; ring[i] = Math.min(1, ring[i] + s);
        const b = len(i), w = waves[wi++ % waves.length]; w.x = px(i) + Math.sin(th[i]) * b; w.y = PIV + Math.cos(th[i]) * b; w.a = 1; w.c = PAL[i % 4];
        if (!AC) return;
        const now = AC.currentTime, f = NOTES[i], pan = AC.createStereoPanner(); pan.pan.value = (px(i) - 320) / 320; pan.connect(OUT);
        for (let k = 0; k < 4; k++) {
          const o = AC.createOscillator(), gn = AC.createGain(), T = L.p.ring / (1 + k * 1.2);
          o.frequency.value = f * PART[k];
          gn.gain.setValueAtTime(0.0001, now); gn.gain.exponentialRampToValueAtTime(0.12 * PAMP[k] * Math.min(1, s), now + 0.004); gn.gain.exponentialRampToValueAtTime(0.0001, now + T);
          o.connect(gn); gn.connect(pan); o.start(now); o.stop(now + T + 0.05);
        }
      };
      stage.style.touchAction = 'none';
      stage.onpointerdown = e => {
        audio(); stage.setPointerCapture(e.pointerId);
        const [x, y] = pt(stage, e); last = [x, y]; idle = 0;
        for (let i = 0; i < count(); i++) { const b = len(i), bx = px(i) + Math.sin(th[i]) * (y - PIV); if (y > PIV + 20 && y < PIV + b && Math.abs(x - bx) < 18) { strike(i, 0.7); om[i] += (x < bx ? 1 : -1) * 1.5; } }
      };
      stage.onpointermove = e => {
        const [x, y] = pt(stage, e);
        if (last) {
          const dx = x - last[0]; idle = 0;
          for (let i = 0; i < count(); i++) {
            const b = len(i), bx = px(i) + Math.sin(th[i]) * (y - PIV);
            if (y > PIV + 20 && y < PIV + b && (last[0] < bx) !== (x < bx)) { om[i] += Math.max(-6, Math.min(6, dx * 0.12)); strike(i, Math.min(1, Math.abs(dx) / 25)); }
          }
        }
        last = [x, y];
      };
      stage.onpointerup = stage.onpointercancel = stage.onpointerleave = () => { last = null; };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), n = count(), h = d / 4;
        idle += d;
        // wind: smooth noise per tube plus a slow gust; a gentle breeze always blows so the card is alive
        const gust = 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.45)) * EX.noise(t * 0.3, 5.1), wind = L.p.wind * (idle > 2 ? 1 : 0.4) + 0.08;
        for (let sub = 0; sub < 4; sub++) {
          for (let i = 0; i < n; i++) {
            const b = len(i), f = wind * gust * (EX.noise(t * 0.8, i * 0.7) - 0.42) * 26;
            om[i] += (-GRAV / b * Math.sin(th[i]) - 0.5 * om[i] + f) * h; th[i] += om[i] * h;
          }
          // neighbors touch at the depth of the shorter tube
          for (let i = 0; i < n - 1; i++) {
            const y = Math.min(len(i), len(i + 1)), gap = (px(i + 1) + Math.sin(th[i + 1]) * y) - (px(i) + Math.sin(th[i]) * y) - TW;
            const vi = om[i] * y, vj = om[i + 1] * y, close = vi - vj;
            if (gap < 0 && close > 0) {
              const nvi = vj * 0.85, nvj = vi * 0.85; om[i] = nvi / y; om[i + 1] = nvj / y;
              th[i] += gap / 2 / y; th[i + 1] -= gap / 2 / y;
              strike(i, close / 260); strike(i + 1, close / 260);
            }
          }
        }
        for (let i = 0; i < MAX; i++) { ring[i] *= Math.exp(-d * 2.6 / L.p.ring * 2); cool[i] = Math.max(0, cool[i] - d); }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(320 - n * 28 - 10, PIV - 14, n * 56 + 20, 12); g.fillStyle = C.amber; g.fillRect(320 - n * 28 - 10, PIV - 3, n * 56 + 20, 2);
        for (const w of waves) {
          if (w.a <= 0) continue;
          w.a -= d * 1.1; g.strokeStyle = w.c; g.globalAlpha = Math.max(0, w.a) * 0.6; g.lineWidth = 2;
          g.beginPath(); g.arc(w.x, w.y, 10 + (1 - w.a) * 70, 0, 7); g.stroke();
        }
        g.globalAlpha = 1;
        for (let i = 0; i < n; i++) {
          const b = len(i), r = ring[i], col = PAL[i % 4];
          g.save(); g.translate(px(i), PIV); g.rotate(-th[i]);
          g.strokeStyle = 'rgba(244,239,230,0.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, 20); g.stroke();
          const jx = Math.sin(t * 90 + i) * r * 1.8;
          if (r > 0.03) { g.fillStyle = col; g.globalAlpha = 0.35 * r; g.beginPath(); g.roundRect(-TW / 2 - 7 + jx, 13, TW + 14, b - 6, 12); g.fill(); }
          g.globalAlpha = 1; g.fillStyle = C.cream; g.beginPath(); g.roundRect(-TW / 2 + jx, 20, TW, b - 20, 6); g.fill();
          g.fillStyle = col; g.globalAlpha = 0.35 + 0.65 * r; g.fillRect(-TW / 2 + 3 + jx, 26, 4, b - 32);
          g.globalAlpha = 1; g.restore();
        }
        hint(g, AC ? 'swipe through the tubes to knock them' : 'swipe through the tubes (click turns on sound)', 22);
      };
    },
  });
})();
