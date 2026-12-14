/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Combo cards on light and type: a pendant lamp that casts soft letter shadows, god rays through flipping letters, and pool caustics that focus into a word.
(function () {
  const W = 640, H = 360, CX = 320, CY = 180, FONT = 'Bahnschrift, "Segoe UI", sans-serif';
  const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctx2d = c => /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const toStage = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * stage.width / r.width, (e.clientY - r.top) * stage.height / r.height]; };
  const smooth = (a, b, x) => { const u = EX.clamp01((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const noGL = stage => {
    const g = ctx2d(stage); g.fillStyle = EX.C.bg; g.fillRect(0, 0, W, H);
    g.fillStyle = EX.C.cream; g.font = `600 16px ${FONT}`; g.textAlign = 'center'; g.fillText('This card needs WebGL2.', CX, CY);
    return () => {};
  };
  const glTexture = (gl, src) => {
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (src) glUpload(gl, tex, src);
    return tex;
  };
  const glUpload = (gl, tex, src) => {
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  };

  const LAMP = { cam: 900, tan: 1.05, samples: 8, cable: 700, word: 'SHADOW', ambient: '#25223d' };

  function letterSprites(ch, size) {
    const m = ctx2d(canvas2d(2, 2)); m.font = `700 ${size}px ${FONT}`; const t = m.measureText(ch);
    const pad = 18, w = Math.ceil(t.actualBoundingBoxLeft + t.actualBoundingBoxRight) + pad * 2, h = Math.ceil(t.actualBoundingBoxAscent + t.actualBoundingBoxDescent) + pad * 2;
    const paint = (fill, blur) => {
      const c = canvas2d(w, h), g = ctx2d(c); g.font = m.font; g.fillStyle = fill; if (blur) g.filter = `blur(${blur}px)`;
      g.fillText(ch, pad + t.actualBoundingBoxLeft, pad + t.actualBoundingBoxAscent); return c;
    };
    return { w, h, ink: w - pad * 2, inkH: h - pad * 2, white: paint('#fff', 0), top: paint(EX.C.cream, 0), low: paint('#4a3f3a', 0), high: paint('#c9b79c', 0), ao: paint('rgba(14,10,24,.9)', 9) };
  }

  function lampLetters() {
    const chars = [...LAMP.word], track = 18, probe = chars.map(ch => letterSprites(ch, 100));
    const wide = probe.reduce((s, q) => s + q.ink, 0) + track * (chars.length - 1);
    const size = Math.min(130, Math.floor(100 * 470 / wide));
    const sp = chars.map(ch => letterSprites(ch, size));
    const total = sp.reduce((s, q) => s + q.ink, 0) + track * (sp.length - 1);
    let x = CX - total / 2;
    return sp.map(s => { const l = { s, x: x + s.ink / 2, y: 196, z: 0, vz: 0, a: 0, va: 0, wave: -1, hopAt: -1, kick: 0 }; x += s.ink + track; return l; });
  }

  function lampTable() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(5);
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#d9ccb4'); bg.addColorStop(1, '#c4b498');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let x = 0; x <= W; x += 16) { g.fillStyle = x % 80 ? 'rgba(90,72,58,.07)' : 'rgba(90,72,58,.16)'; g.fillRect(x, 0, 1, H); }
    for (let y = 4; y <= H; y += 16) { g.fillStyle = (y - 4) % 80 ? 'rgba(90,72,58,.07)' : 'rgba(90,72,58,.16)'; g.fillRect(0, y, W, 1); }
    for (let i = 0; i < 3200; i++) { g.fillStyle = `rgba(70,50,36,${(r() * 0.07).toFixed(3)})`; g.fillRect(r() * W, r() * H, 1 + r() * 1.5, 1); }
    g.fillStyle = 'rgba(70,56,48,.75)'; g.font = `600 11px ${FONT}`; g.letterSpacing = '3px';
    g.fillText('FIG. 07   SHADOW STUDY', 32, 40); g.fillText('POINT LIGHT  /  2700 K', 32, 330);
    g.textAlign = 'right'; g.fillText('SHEET 3 OF 9', 608, 40); g.fillText('SCALE 1 : 1', 608, 330);
    g.strokeStyle = 'rgba(70,56,48,.6)'; g.lineWidth = 1;
    for (const [x, y] of [[20, 20], [620, 20], [20, 340], [620, 340]]) { g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 7, y); g.moveTo(x, y - 7); g.lineTo(x, y + 7); g.stroke(); g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.stroke(); }
    return c;
  }

  function softDot(rgb) {
    const c = canvas2d(32, 32), g = ctx2d(c), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},.45)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return c;
  }

  function hop(l, v, spin) { l.vz = Math.max(l.vz, v); l.va += spin; }

  function stepLetters(ls, t, dt) {
    const n = Math.min(8, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < ls.length; i++) {
      const l = ls[i], w = Math.floor((t - 1.2 - i * 0.1) / 6);
      if (w > l.wave) { l.wave = w; if (w >= 0) hop(l, 260, i % 2 ? 1.9 : -1.9); }
      if (l.hopAt >= 0 && t >= l.hopAt) { l.hopAt = -1; hop(l, l.kick, (i % 2 ? 1 : -1) * l.kick / 120); }
      for (let k = 0; k < n; k++) {
        l.vz -= 1100 * h; l.z += l.vz * h;
        if (l.z < 0) { l.z = 0; l.vz = l.vz < -90 ? -l.vz * 0.3 : 0; }
        l.va += (-60 * l.a - 7 * l.va) * h; l.a += l.va * h;
      }
    }
  }

  function stepLamp(lp, ptr, t, dt, height) {
    const ax = CX + 150 * Math.sin(0.37 * t + 0.4) + 30 * Math.sin(0.93 * t + 0.5), ay = CY + 50 * Math.sin(0.51 * t + 1.1) + 16 * Math.sin(1.3 * t);
    lp.wgt += ((ptr.on ? 1 : 0) - lp.wgt) * Math.min(1, dt * 3);
    const tx = EX.lerp(ax, ptr.x, lp.wgt), ty = EX.lerp(ay, ptr.y, lp.wgt);
    if (lp.z === 0) { lp.x = tx; lp.y = ty; }
    const n = Math.min(8, Math.ceil(dt / 0.008)), h = dt / n;
    for (let k = 0; k < n; k++) {
      lp.vx += (12 * (tx - lp.x) - 2.4 * lp.vx) * h; lp.vy += (12 * (ty - lp.y) - 2.4 * lp.vy) * h;
      lp.x += lp.vx * h; lp.y += lp.vy * h;
    }
    const d2 = (lp.x - CX) ** 2 + (lp.y - CY) ** 2;
    lp.z = height + d2 / (2 * LAMP.cable);
  }

  const slicesFor = depth => Math.max(4, Math.min(16, Math.ceil(depth / 3)));

  function shadowPass(st, ls, lp, p) {
    const tg = st.tg, ag = st.ag, K = LAMP.samples, N = slicesFor(p.depth);
    ag.globalCompositeOperation = 'source-over'; ag.clearRect(0, 0, W / 2, H / 2);
    for (let k = 0; k < K; k++) {
      const ang = k * 2.39996 + 0.7, rr = p.bulb * Math.sqrt((k + 0.5) / K);
      const sx = lp.x + Math.cos(ang) * rr, sy = lp.y + Math.sin(ang) * rr;
      tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, W / 2, H / 2);
      for (let i = 0; i < ls.length; i++) {
        const l = ls[i];
        for (let j = 0; j <= N; j++) {
          const z = l.z + p.depth * j / N, s = lp.z / Math.max(lp.z - z, 12);
          tg.setTransform(0.5 * s, 0, 0, 0.5 * s, 0.5 * sx * (1 - s), 0.5 * sy * (1 - s)); tg.translate(l.x, l.y); tg.rotate(l.a);
          tg.drawImage(l.s.white, -l.s.w / 2, -l.s.h / 2);
        }
      }
      ag.globalCompositeOperation = 'lighter'; ag.globalAlpha = 1 / K; ag.drawImage(st.tmp, 0, 0); ag.globalAlpha = 1;
    }
  }

  function poolGradient(g, x, y, lz, k, color) {
    const R = lz * LAMP.tan * 1.1, gr = g.createRadialGradient(x * k, y * k, 0, x * k, y * k, R * k);
    for (let i = 0; i <= 12; i++) {
      const r = R * i / 12, I = Math.pow(lz * lz / (r * r + lz * lz), 1.5) * (1 - smooth(R * 0.66, R * 0.98, r));
      gr.addColorStop(i / 12, color(I));
    }
    return gr;
  }

  function lightPass(st, lp) {
    const g = st.lg;
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W / 2, H / 2);
    g.fillStyle = poolGradient(g, lp.x, lp.y, lp.z, 0.5, I => `rgba(255,${(214 + 34 * I) | 0},${(160 + 70 * I) | 0},${I.toFixed(3)})`);
    g.fillRect(0, 0, W / 2, H / 2);
    g.globalCompositeOperation = 'destination-out'; g.drawImage(st.acc, 0, 0);
    g.globalCompositeOperation = 'destination-over'; g.fillStyle = LAMP.ambient; g.fillRect(0, 0, W / 2, H / 2);
    g.globalCompositeOperation = 'source-over';
  }

  function letterPass(st, ls, lp, p) {
    const g = st.yg, N = slicesFor(p.depth);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    for (let i = 0; i < ls.length; i++) {
      const l = ls[i];
      for (let j = 0; j <= N; j++) {
        const z = l.z + p.depth * j / N, s = LAMP.cam / (LAMP.cam - z);
        g.setTransform(s, 0, 0, s, CX * (1 - s), CY * (1 - s)); g.translate(l.x, l.y); g.rotate(l.a);
        if (j === N) { g.drawImage(l.s.top, -l.s.w / 2, -l.s.h / 2); continue; }
        g.globalAlpha = 1; g.drawImage(l.s.low, -l.s.w / 2, -l.s.h / 2);
        g.globalAlpha = j / N; g.drawImage(l.s.high, -l.s.w / 2, -l.s.h / 2); g.globalAlpha = 1;
      }
    }
    const k = LAMP.cam / (LAMP.cam - p.depth);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = poolGradient(g, CX + (lp.x - CX) * k, CY + (lp.y - CY) * k, lp.z - p.depth, 1, I => `rgba(${(20 + 60 * I) | 0},${(18 + 40 * I) | 0},${(40 + 10 * I) | 0},${(0.72 * (1 - I)).toFixed(3)})`);
    g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  }

  function initMotes(n) {
    const r = EX.rng(31), m = { x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), ph: new Float32Array(n) };
    for (let i = 0; i < n; i++) { m.x[i] = r() * 720; m.y[i] = r() * 440; m.z[i] = 0.08 + r() * 0.75; m.ph[i] = r() * 50; }
    return m;
  }

  function drawMotes(g, m, lp, t, count, dot) {
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i++) {
      const ph = m.ph[i];
      const x = ((m.x[i] + 7 * t + 60 * EX.noise(ph, t * 0.06, 1.3)) % 720 + 720) % 720 - 40;
      const y = ((m.y[i] - 4 * t + 60 * EX.noise(ph + 9, t * 0.06, 4.1)) % 440 + 440) % 440 - 40;
      const z = lp.z * (m.z[i] + 0.06 * Math.sin(t * 0.35 + ph));
      const rc = (lp.z - z) * LAMP.tan, dx = x - lp.x, dy = y - lp.y;
      if (rc <= 4) continue;
      const q = (dx * dx + dy * dy) / (rc * rc);
      if (q >= 1) continue;
      const b = (1 - q) * (0.55 + 0.45 * Math.sin(t * 2.1 + ph * 7));
      const s = LAMP.cam / (LAMP.cam - z), sz = 2.2 + z * 0.028;
      g.globalAlpha = b * 0.85; g.drawImage(dot, CX + (x - CX) * s - sz, CY + (y - CY) * s - sz, sz * 2, sz * 2);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  function drawShade(g, lp) {
    const s = LAMP.cam / (LAMP.cam - lp.z), sx = CX + (lp.x - CX) * s, sy = CY + (lp.y - CY) * s, r = 19 * s;
    const f = 0.45, z2 = lp.z + LAMP.cable * f, s2 = LAMP.cam / (LAMP.cam - z2);
    const cx = lp.x + (CX - lp.x) * f, cy = lp.y + (CY - lp.y) * f;
    g.strokeStyle = '#17131d'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(CX + (cx - CX) * s2, CY + (cy - CY) * s2); g.stroke();
    g.globalCompositeOperation = 'lighter';
    const glow = g.createRadialGradient(sx, sy, r * 0.8, sx, sy, r * 1.9);
    glow.addColorStop(0, 'rgba(255,196,120,.5)'); glow.addColorStop(1, 'rgba(255,196,120,0)');
    g.fillStyle = glow; g.fillRect(sx - r * 2, sy - r * 2, r * 4, r * 4);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(10,8,16,.35)'; g.beginPath(); g.arc(sx + 3, sy + 4, r * 1.02, 0, 7); g.fill();
    const body = g.createRadialGradient(sx - r * 0.4, sy - r * 0.45, r * 0.05, sx, sy, r);
    body.addColorStop(0, '#ffb08f'); body.addColorStop(0.35, '#ff6a45'); body.addColorStop(0.8, '#c23a1e'); body.addColorStop(1, '#6e1c0e');
    g.fillStyle = body; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill();
    g.strokeStyle = 'rgba(60,14,8,.8)'; g.lineWidth = 1.5; g.beginPath(); g.arc(sx, sy, r * 0.62, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(255,225,200,.55)'; g.lineWidth = 1.4; g.beginPath(); g.arc(sx, sy, r * 0.86, 3.5, 4.6); g.stroke();
    const cap = g.createRadialGradient(sx - r * 0.06, sy - r * 0.08, 0, sx, sy, r * 0.2);
    cap.addColorStop(0, '#f6dba0'); cap.addColorStop(0.6, '#b98d4a'); cap.addColorStop(1, '#5e4320');
    g.fillStyle = cap; g.beginPath(); g.arc(sx, sy, r * 0.2, 0, 7); g.fill();
  }

  function lampFrame(g, st, t, dt, p) {
    stepLetters(st.ls, t, dt); stepLamp(st.lp, st.ptr, t, dt, p.height);
    const ls = st.ls, lp = st.lp;
    shadowPass(st, ls, lp, p); lightPass(st, lp); letterPass(st, ls, lp, p);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.drawImage(st.table, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.drawImage(st.lc, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < ls.length; i++) {
      const l = ls[i], k = 1 + l.z * 0.006;
      g.globalAlpha = 0.7 * Math.exp(-l.z / 24);
      g.setTransform(k, 0, 0, k, l.x * (1 - k), l.y * (1 - k)); g.translate(l.x, l.y + 3); g.rotate(l.a);
      g.drawImage(l.s.ao, -l.s.w / 2, -l.s.h / 2);
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    g.drawImage(st.layer, 0, 0);
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = poolGradient(g, lp.x, lp.y, lp.z, 1, I => `rgba(255,180,96,${(0.08 * I * I).toFixed(3)})`); g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
    drawMotes(g, st.motes, lp, t, p.dust, st.dot);
    drawShade(g, lp);
    g.fillStyle = st.vig; g.fillRect(0, 0, W, H);
  }

  EX.add({
    cat: 'combo', id: 'combo-light-lamp', title: 'Pendant lamp over block letters', aka: 'soft shadows, point light, penumbra, dust in light, product lighting, desk lamp',
    tool: 'Canvas 2D (projected shadow slices, multi-sample penumbra, light map multiply, 3D dust motes)', runs: 'CPU',
    notice: 'A coral pendant lamp swings over the word SHADOW, set as thick cream letters on drafting paper, and every shadow is the letter projected from the lamp through a stack of height slices. The shadow stack is drawn from eight points on the bulb and averaged, so shadows are sharp at the letter and soft at the tip, and the jelly-letter springs make the letters hop so their shadows grow and blur in the air. Dust motes live in 3D and glow only inside the light cone, the way they do in a sunbeam. Move the pointer to pull the lamp; click a letter to make it jump, or click the paper to send a wave.',
    use: 'product and logo reveals, moody title cards, explainers about light, "under the spotlight" metaphors',
    mix: ['t2-sundial', 'jellytype', 'w4dust-sunbeam'],
    params: [
      { key: 'height', label: 'Lamp height', min: 140, max: 320, step: 5, value: 175, unit: ' px' },
      { key: 'bulb', label: 'Bulb size', min: 0, max: 26, step: 1, value: 12, unit: ' px' },
      { key: 'depth', label: 'Letter thickness', min: 10, max: 60, step: 1, value: 34, unit: ' px' },
      { key: 'dust', label: 'Dust motes', min: 0, max: 160, step: 5, value: 90 },
    ],
    prompt: 'Top-down desk shot: the word SHADOW as {depth} thick cream block letters on drafting paper, under a coral pendant lamp {height} above the table that swings on a spring (k 12, damping 2.4) and follows the pointer. Shadows: project each letter from the lamp through one slice per 3 px of height, render that from 8 points on a {bulb} bulb disc and average for a soft penumbra; the light pool is a cone with inverse-cube falloff, warm 2700 K over a navy ambient, multiplied onto the paper. {dust} dust motes drift in 3D and show only inside the cone. Every 6 s the letters hop in a wave with a spin spring; a click makes them jump.',
    setup(stage, L) {
      const g = ctx2d(stage), tmp = canvas2d(W / 2, H / 2), acc = canvas2d(W / 2, H / 2), lc = canvas2d(W / 2, H / 2), layer = canvas2d(W, H);
      const vig = g.createRadialGradient(CX, CY, 160, CX, CY, 420); vig.addColorStop(0, 'rgba(8,7,16,0)'); vig.addColorStop(1, 'rgba(8,7,16,.55)');
      const st = { tmp, acc, lc, layer, tg: ctx2d(tmp), ag: ctx2d(acc), lg: ctx2d(lc), yg: ctx2d(layer), table: lampTable(), dot: softDot('255,226,180'), vig,
        ls: lampLetters(), lp: { x: CX, y: CY, z: 0, vx: 0, vy: 0, wgt: 0 }, ptr: { x: CX, y: CY, on: false, last: -9, inside: false }, motes: initMotes(160), now: 0 };
      stage.onpointermove = e => { const q = toStage(stage, e); st.ptr.x = q[0]; st.ptr.y = q[1]; st.ptr.last = st.now; st.ptr.inside = true; };
      stage.onpointerleave = () => { st.ptr.inside = false; };
      stage.onpointerdown = e => {
        const q = toStage(stage, e), hit = st.ls.find(l => Math.abs(q[0] - l.x) < l.s.ink / 2 && Math.abs(q[1] - l.y) < l.s.inkH / 2);
        if (hit) { hit.hopAt = st.now; hit.kick = 380; return; }
        st.ls.forEach(l => { l.hopAt = st.now + Math.hypot(l.x - q[0], l.y - q[1]) / 650; l.kick = 300; });
      };
      return (t, dt) => {
        st.now = t; st.ptr.on = st.ptr.inside && t - st.ptr.last < 3;
        lampFrame(g, st, t, Math.min(dt, 0.05), L.p);
      };
    },
  });

  const RAYS = { words: ['LIGHT', 'LEAKS', 'INTO', 'EVERY', 'CRACK'], slots: 5, size: 112, base: 228, track: 12, thick: 16 };

  const RAY_FS = `uniform sampler2D uOcc; uniform vec2 uL; uniform float uDecay,uGain,uHaze,uPulse;
  void main(){vec2 asp=vec2(uRes.x/uRes.y,1.); vec2 d=vUv-uL; float r=length(d*asp);
    vec2 st=d*(.94/64.); vec2 p=vUv-st*hash21(gl_FragCoord.xy+fract(uT*7.)*91.);
    float acc=0.,w=1.;
    for(int i=0;i<64;i++){acc+=texture(uOcc,p).r*w; w*=uDecay; p-=st;}
    acc*=(1.-uDecay)*1.6;
    vec2 dir=d*asp/max(r,1e-4);
    float streak=fbm(dir*4.2+vec2(uT*.03,-uT*.02));
    float smoke=fbm(vUv*asp*2.6+vec2(uT*.05,-uT*.025));
    float haze=mix(1.,streak*smoke*4.,uHaze);
    vec3 sky=mix(vec3(.10,.06,.16),vec3(.025,.022,.05),smoothstep(0.,1.,vUv.y));
    sky+=vec3(1.,.42,.16)*exp(-r*3.2)*.35;
    vec3 col=sky+vec3(1.,.70,.34)*acc*uGain*haze*(1.+uPulse);
    col+=vec3(1.,.93,.8)*smoothstep(.055,.0,r)*1.4+vec3(1.,.6,.25)*exp(-r*9.)*(.6+uPulse);
    float vis=texture(uOcc,uL).r;
    vec2 c=vec2(.5);
    for(int i=0;i<4;i++){float f=float(i);vec2 gp=c+(c-uL)*(.45+f*.42);float gd=length((vUv-gp)*asp);float sz=.03+f*.022;
      vec3 tint=i==0?vec3(.48,.36,1.):i==1?vec3(.17,.77,.9):i==2?vec3(1.,.69,.13):vec3(1.,.35,.21);
      col+=tint*(smoothstep(sz,sz*.55,gd)*.10+smoothstep(sz*1.02,sz*.96,gd)*.08)*vis;}
    col=1.-exp(-col*1.25);
    col*=1.-.55*pow(length((vUv-.5)*vec2(1.2,1.5)),2.2);
    col+=(hash21(gl_FragCoord.xy+uT)-.5)/64.;
    o=vec4(col,1);}`;

  function rayLayouts() {
    const g = ctx2d(canvas2d(2, 2)); g.font = `700 ${RAYS.size}px ${FONT}`;
    return RAYS.words.map(word => {
      const ws = [...word].map(ch => g.measureText(ch).width), total = ws.reduce((s, w) => s + w, 0) + RAYS.track * (ws.length - 1);
      let x = CX - total / 2; const xs = [];
      for (let i = 0; i < RAYS.slots; i++) { const w = ws[i] || 0; xs.push(i < ws.length ? x + w / 2 : x); x += w + RAYS.track; }
      return xs;
    });
  }

  function raySlots(st, t) {
    const n = RAYS.words.length, k = st.k, tau = t - st.t0, from = RAYS.words[(k + n - 1) % n], to = RAYS.words[k % n];
    const ax = st.lay[(k + n - 1) % n], bx = st.lay[k % n], mv = EX.ease.inOut(EX.seg(tau, 0.1, 0.95));
    for (let i = 0; i < RAYS.slots; i++) {
      const a = EX.seg(tau, i * 0.085, i * 0.085 + 0.8), th = Math.PI * (k === 0 && st.first ? 0.5 + 0.5 * EX.ease.back(a) : EX.ease.back(a));
      const c = Math.cos(th), s = st.slot[i];
      s.ch = c > 0 ? (k === 0 && st.first ? '' : from[i] || '') : to[i] || '';
      s.sx = Math.abs(c); s.sy = 1 + 0.07 * Math.abs(Math.sin(th)); s.side = Math.sin(th) * (c > 0 ? 1 : -1);
      s.x = EX.lerp(ax[i], bx[i], mv);
    }
  }

  function drawRayWord(g, slots, k, mode, lx, ly, face) {
    g.font = `700 ${RAYS.size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    for (let i = 0; i < RAYS.slots; i++) {
      const s = slots[i]; if (!s.ch || s.sx < 0.015) continue;
      const lit = (lx - s.x) * s.side > 0;
      for (let j = 1; j <= 5; j++) {
        g.setTransform(k * s.sx, 0, 0, k * s.sy, k * (s.x + s.side * RAYS.thick * j / 5), k * RAYS.base);
        g.fillStyle = mode ? (lit ? `rgba(214,128,46,${(0.35 + j * 0.1).toFixed(2)})` : '#120f1c') : '#000'; g.fillText(s.ch, 0, 0);
      }
      if (mode) {
        const dx = lx - s.x, dy = ly - (RAYS.base - 42), dl = Math.hypot(dx, dy) || 1, rim = EX.clamp01(1.5 - dl / 320);
        g.setTransform(s.sx, 0, 0, s.sy, s.x + dx / dl * 2.4, RAYS.base + dy / dl * 2.4);
        g.globalAlpha = rim; g.fillStyle = '#ffc861'; g.fillText(s.ch, 0, 0); g.globalAlpha = 1;
        g.setTransform(s.sx, 0, 0, s.sy, s.x, RAYS.base); g.fillStyle = face;
      } else g.setTransform(k * s.sx, 0, 0, k * s.sy, k * s.x, k * RAYS.base);
      g.fillText(s.ch, 0, 0);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  function rayOcc(g, slots, lx, ly, pulse) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W / 2, H / 2);
    const R = 72 * (1 + 0.5 * pulse), gr = g.createRadialGradient(lx / 2, ly / 2, 0, lx / 2, ly / 2, R);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.1, 'rgba(255,255,255,.95)'); gr.addColorStop(0.3, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W / 2, H / 2);
    drawRayWord(g, slots, 0.5, 0, lx, ly, '');
  }

  function stepRayLight(st, t, dt) {
    const ax = CX + 200 * Math.sin(0.29 * t + 0.3) + 30 * Math.sin(0.81 * t), ay = 176 + 34 * Math.sin(0.47 * t + 0.6) + 10 * Math.sin(1.21 * t);
    st.wgt += ((st.ptr.on ? 1 : 0) - st.wgt) * Math.min(1, dt * 2.5);
    const tx = EX.lerp(ax, st.ptr.x, st.wgt), ty = EX.lerp(ay, st.ptr.y, st.wgt);
    if (st.t === -1) { st.lx = tx; st.ly = ty; }
    const n = Math.min(8, Math.ceil(dt / 0.008)), h = dt / n;
    for (let k = 0; k < n; k++) {
      st.vx += (18 * (tx - st.lx) - 6.5 * st.vx) * h; st.vy += (18 * (ty - st.ly) - 6.5 * st.vy) * h;
      st.lx += st.vx * h; st.ly += st.vy * h;
    }
    st.t = t; st.pulse *= Math.exp(-dt * 2.2);
  }

  EX.add({
    cat: 'combo', id: 'combo-light-rays', title: 'God rays through flipping letters', aka: 'light shafts, crepuscular rays, volumetric light, radial blur, kinetic type, flip text',
    tool: 'Canvas 2D letter flips + WebGL2 fragment shader (64-sample radial blur of an occlusion mask, fbm haze, lens ghosts)', runs: 'GPU',
    notice: 'A warm light drifts behind a headline whose letters flip one by one to the next word, like flip-dots, with lit extruded sides. Each frame the letters are drawn black over a white light disc into a small mask, and the GPU blurs that mask toward the light, so the rays are cut by the letters and burst through every gap while a letter is edge-on. Haze noise breaks the rays into streaks, the letter rims catch the light, and the lens ghosts fade whenever the letters cover the source. Move the pointer to steer the light; click for a flare and the next word.',
    use: 'title sequences, cinematic intros, trailer cards, hero sections with drama',
    mix: ['t2-flipdot', 'clip-god-rays'],
    params: [
      { key: 'decay', label: 'Ray length', min: 0.9, max: 0.99, step: 0.002, value: 0.976, dec: 3 },
      { key: 'gain', label: 'Ray strength', min: 0.2, max: 2.2, step: 0.05, value: 1.1 },
      { key: 'haze', label: 'Haze', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'hold', label: 'Word hold', min: 1.5, max: 6, step: 0.1, value: 3.2, unit: ' s' },
    ],
    prompt: 'Screen-space god rays through kinetic type: the words LIGHT, LEAKS, INTO, EVERY, CRACK in 112 px Bahnschrift Bold flip letter by letter around their vertical axis (cosine squash, 85 ms stagger, back easing, extruded sides) every {hold}, in front of a warm light that drifts behind them and follows the pointer. Draw an occlusion mask at half resolution (light disc white, letters black), blur it toward the light with 64 samples and decay {decay}, gain {gain}, and break the rays into streaks with fbm haze {haze}. Letter faces stay dark with an amber rim toward the light; four lens ghosts fade when the letters cover the light. Click for a flare and the next word.',
    setup(stage, L) {
      const G = EX.G; if (!G.gl) return noGL(stage);
      const g = ctx2d(stage), occ = canvas2d(W / 2, H / 2), og = ctx2d(occ), prog = G.prog(RAY_FS), tex = glTexture(G.gl, null);
      const face = g.createLinearGradient(0, -90, 0, 0); face.addColorStop(0, '#2a2342'); face.addColorStop(1, '#0d0b16');
      const st = { lay: rayLayouts(), k: 0, t0: 0, first: true, slot: Array.from({ length: RAYS.slots }, () => ({ ch: '', x: CX, sx: 0, sy: 1, side: 0 })),
        lx: CX, ly: 176, vx: 0, vy: 0, wgt: 0, pulse: 0, t: -1, ptr: { x: CX, y: CY, on: false, inside: false, last: -9 } };
      stage.onpointermove = e => { const q = toStage(stage, e); st.ptr.x = q[0]; st.ptr.y = q[1]; st.ptr.last = Math.max(0, st.t); st.ptr.inside = true; };
      stage.onpointerleave = () => { st.ptr.inside = false; };
      stage.onpointerdown = () => { st.pulse = 1; st.k++; st.first = false; st.t0 = Math.max(0, st.t); };
      return (t, dt) => {
        dt = Math.min(dt, 0.05); st.ptr.on = st.ptr.inside && t - st.ptr.last < 3;
        if (t - st.t0 >= L.p.hold + 1.2) { st.k++; st.first = false; st.t0 = t; }
        stepRayLight(st, t, dt); raySlots(st, t); rayOcc(og, st.slot, st.lx, st.ly, st.pulse);
        glUpload(G.gl, tex, occ);
        G.draw(prog, null, { uT: t, uOcc: tex, uL: [st.lx / W, 1 - st.ly / H], uDecay: L.p.decay, uGain: L.p.gain, uHaze: L.p.haze, uPulse: st.pulse }, W, H);
        G.copy(g, W, H);
        drawRayWord(g, st.slot, 1, 1, st.lx, st.ly, face);
      };
    },
  });

  const POOL = { sw: 320, sh: 180, words: ['LIGHT', 'CALM', 'FOCUS', 'DRIFT'], cycle: 10 };

  const POOL_STEP = `uniform sampler2D uS; uniform vec4 uD1,uD2;
  float h(ivec2 p){return texelFetch(uS,clamp(p,ivec2(0),ivec2(uRes)-1),0).r;}
  void main(){ivec2 p=ivec2(gl_FragCoord.xy); vec2 s=texelFetch(uS,p,0).rg; vec2 q=gl_FragCoord.xy;
    float lap=h(p+ivec2(1,0))+h(p-ivec2(1,0))+h(p+ivec2(0,1))+h(p-ivec2(0,1))-4.*s.r;
    float u=(2.*s.r-s.g+.3*lap)*.993;
    u+=uD1.w*exp(-dot(q-uD1.xy,q-uD1.xy)/(uD1.z*uD1.z))+uD2.w*exp(-dot(q-uD2.xy,q-uD2.xy)/(uD2.z*uD2.z));
    o=vec4(u,s.r*.993,0,1);}`;

  const POOL_HEIGHT = `uniform sampler2D uS,uLens; uniform float uLensK,uAmb;
  void main(){vec2 q=gl_FragCoord.xy; float t=uT; float a=0.;
    a+=sin(dot(q,vec2(.19,.07))+t*1.3+2.*vnoise(q*.03+t*.15));
    a+=sin(dot(q,vec2(-.11,.17))+t*1.1);
    a+=sin(dot(q,vec2(.05,-.21))+t*1.7+1.7*vnoise(q*.025-t*.1));
    a+=sin(dot(q,vec2(-.16,-.12))+t*.9);
    o=vec4(a*1.1*uAmb+texture(uS,vUv).r+uLensK*texture(uLens,vUv).r,0,0,1);}`;

  const POOL_SHOW = `uniform sampler2D uH,uFloor; uniform float uFocus,uDisp;
  float Hh(vec2 uv){return texture(uH,uv).r;}
  vec2 grad(vec2 uv,vec2 e){return vec2(Hh(uv+vec2(e.x,0))-Hh(uv-vec2(e.x,0)),Hh(uv+vec2(0,e.y))-Hh(uv-vec2(0,e.y)))*.5;}
  vec3 hess(vec2 uv,vec2 e){float c=Hh(uv);
    return vec3(Hh(uv+vec2(e.x,0))-2.*c+Hh(uv-vec2(e.x,0)),Hh(uv+vec2(0,e.y))-2.*c+Hh(uv-vec2(0,e.y)),(Hh(uv+e)-Hh(uv+vec2(e.x,-e.y))-Hh(uv+vec2(-e.x,e.y))+Hh(uv-e))*.25);}
  void main(){vec2 e=1./vec2(320.,180.); vec2 g=grad(vUv,e);
    vec2 src=vUv-g*e*uFocus; vec3 hs=hess(src,e);
    vec3 Dk=uFocus*vec3(1.-uDisp,1.,1.+uDisp); vec3 caus;
    for(int i=0;i<3;i++){float D=Dk[i]; float det=(1.+D*hs.x)*(1.+D*hs.y)-D*D*hs.z*hs.z; caus[i]=min(1./max(abs(det),.07),9.);}
    vec3 fl=texture(uFloor,vUv+g*e*uFocus*.45).rgb;
    vec3 water=vec3(.56,.86,.88);
    vec3 col=fl*water*(.24+.52*caus)+vec3(1.,.93,.78)*max(caus-1.2,0.)*.1;
    vec3 n=normalize(vec3(-g*9.,1.)); vec3 hv=normalize(vec3(.35,.55,1.)+vec3(0,0,1.));
    col+=vec3(1.,.98,.92)*pow(max(dot(n,hv),0.),900.)*.7;
    col=1.-exp(-col*1.15);
    col*=1.-.5*pow(length((vUv-.5)*vec2(1.1,1.4)),2.4);
    col+=(hash21(gl_FragCoord.xy+uT)-.5)/80.;
    o=vec4(col,1);}`;

  const MARK = ['010000111010001', '110000001011011', '010000111010101', '010000100010001', '111010111010001'];

  function poolFloor() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(17), T = 16;
    g.fillStyle = '#a9cccf'; g.fillRect(0, 0, W, H);
    for (let ty = 0; ty < 23; ty++) for (let tx = 0; tx < 40; tx++) {
      const x = tx * T, y = ty * T, lane = ty >= 17 && ty <= 18 && tx >= 3 && tx <= 36 || tx >= 35 && tx <= 36 && ty >= 15 && ty <= 20;
      const row = MARK[ty - 2], inMark = !!row && row[tx - 3] === '1';
      const v = r() * 0.08;
      g.fillStyle = lane || inMark ? `rgb(${(29 + v * 80) | 0},${(27 + v * 80) | 0},${(58 + v * 90) | 0})` : `rgb(${(226 + v * 200) | 0},${(238 + v * 140) | 0},${(236 + v * 120) | 0})`;
      g.fillRect(x + 1, y + 1, T - 1, T - 1);
    }
    return c;
  }

  function poolLens(word) {
    const c = canvas2d(POOL.sw, POOL.sh), g = ctx2d(c);
    g.fillStyle = '#000'; g.fillRect(0, 0, POOL.sw, POOL.sh);
    g.font = `700 64px ${FONT}`; g.letterSpacing = '4px'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const s = Math.min(1, 270 / g.measureText(word).width);
    g.filter = 'blur(3px)'; g.fillStyle = '#fff'; g.setTransform(s, 0, 0, s, POOL.sw / 2, 84); g.fillText(word, 0, 0);
    return c;
  }

  function poolDrops(st, t, rate, env) {
    const d = st.d1; d[3] = 0;
    if (st.click) { d[0] = st.click[0]; d[1] = st.click[1]; d[2] = 5; d[3] = 3; st.click = null; return; }
    const rr = rate * (0.35 + 1.65 * (1 - env));
    if (rr <= 0) { st.next = t + 0.5; return; }
    if (t < st.next) return;
    d[0] = 10 + st.rng() * 300; d[1] = 10 + st.rng() * 160; d[2] = 2 + st.rng() * 1.5; d[3] = 0.6 + st.rng() * 0.8;
    st.next = t - Math.log(1 - st.rng() * 0.98) / rr;
  }

  function poolFrame(st, t, dt, p) {
    const G = EX.G, tau = t % POOL.cycle, wi = Math.floor(t / POOL.cycle) % POOL.words.length;
    const env = smooth(0.2, 1.6, tau) * (1 - smooth(6.6, 8.6, tau));
    st.acc = Math.min(st.acc + dt * 120, 4);
    for (let i = 0; i < 4 && st.acc >= 1; i++) {
      st.acc -= 1; poolDrops(st, t, p.rain, env);
      const w = st.wake; st.d2[0] = w.x; st.d2[1] = w.y; st.d2[2] = 2.2; st.d2[3] = Math.min(0.45, w.v * 0.0015); w.v *= 0.6;
      G.draw(st.step, st.pp.write, { uS: st.pp.read, uD1: st.d1, uD2: st.d2 }); st.pp.swap();
    }
    G.draw(st.height, st.ht, { uT: t, uS: st.pp.read, uLens: st.lens[wi], uLensK: 1.6 * p.word * env, uAmb: 1 - 0.7 * env * Math.min(1, p.word) });
    G.draw(st.show, null, { uT: t, uH: st.ht, uFloor: st.floor, uFocus: p.focus, uDisp: p.disp }, W, H);
  }

  EX.add({
    cat: 'combo', id: 'combo-light-caustics', title: 'Caustics that focus into a word', aka: 'caustic lettering, light focusing, pool floor, refraction, swimming pool light, caustic lens',
    tool: 'WebGL2 fragment shaders (wave equation on ping-pong float textures, Jacobian caustics with dispersion, text height field)', runs: 'GPU',
    notice: 'Sunlight crosses a pool and lands on the tiled floor as a moving web of caustics, and every 10 s the water calms and the light gathers into a word. The water surface is a GPU wave equation for rain and your pointer, plus slow swells, plus a height field made from blurred text, like a letterpress plate. The brightness of each floor point is how much the surface squeezes the light there (one over the determinant of the refraction map), computed per color channel, so the letters glow with rainbow edges and rain drops break them into rings. Move the pointer for a wake; click to drop a stone.',
    use: 'summer and travel titles, calm hero backgrounds, reveals that resolve out of noise, water and light brands',
    mix: ['caustics', 'h2-ripple', 't2-letterpress'],
    params: [
      { key: 'focus', label: 'Water depth (focus)', min: 6, max: 24, step: 0.5, value: 14 },
      { key: 'rain', label: 'Rain', min: 0, max: 4, step: 0.1, value: 1.2 },
      { key: 'word', label: 'Word lens', min: 0, max: 2, step: 0.05, value: 1 },
      { key: 'disp', label: 'Dispersion', min: 0, max: 0.25, step: 0.01, value: 0.1 },
    ],
    prompt: 'Caustic type on a pool floor: a 320 x 180 GPU wave-equation height field (rain drops at {rain} per second, a pointer wake, a click drops a stone) plus four drifting sine swells, plus a lens made from the blurred word mask (LIGHT, CALM, FOCUS, DRIFT) at {word}x strength that fades in every 10 s so the sunlight focuses into the word. Caustic brightness is 1 / |det(I + {focus} * Hessian of the height)| per color channel with {disp} dispersion; the tiled floor with a navy lane line and a 1.2 M mosaic marker is sampled through the same refraction, then sun glints from the surface normals.',
    setup(stage, L) {
      const G = EX.G; if (!G.gl) return noGL(stage);
      const g = ctx2d(stage), clear = G.prog('void main(){o=vec4(0);}');
      const st = { pp: G.pingpong(POOL.sw, POOL.sh, true, true), ht: G.target(POOL.sw, POOL.sh, true, true), step: G.prog(POOL_STEP), height: G.prog(POOL_HEIGHT), show: G.prog(POOL_SHOW),
        floor: glTexture(G.gl, poolFloor()), lens: POOL.words.map(w => glTexture(G.gl, poolLens(w))), d1: [0, 0, 1, 0], d2: [0, 0, 1, 0],
        wake: { x: 0, y: 0, v: 0, px: -1, py: -1 }, click: null, rng: EX.rng(23), next: 0.4, acc: 0 };
      G.draw(clear, st.pp.write); st.pp.swap(); G.draw(clear, st.pp.write); st.pp.swap();
      const sim = e => { const q = toStage(stage, e); return [q[0] / 2, POOL.sh - q[1] / 2]; };
      stage.onpointermove = e => {
        const q = sim(e), w = st.wake;
        if (w.px >= 0) w.v = Math.min(400, w.v + Math.hypot(q[0] - w.px, q[1] - w.py) * 30);
        w.x = q[0]; w.y = q[1]; w.px = q[0]; w.py = q[1];
      };
      stage.onpointerleave = () => { st.wake.px = -1; };
      stage.onpointerdown = e => { st.click = sim(e); };
      return (t, dt) => { poolFrame(st, t, Math.min(dt, 0.05), L.p); G.copy(g, W, H); };
    },
  });
})();
