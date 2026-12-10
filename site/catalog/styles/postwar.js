/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Art style cards for the postwar era: a Memphis totem that stacks itself, cut-paper film titles on a beat, and a psychedelic poster with liquid lettering.
(function () {
  const W = 640, H = 360, TAU = Math.PI * 2, FONT = 'Bahnschrift, "Segoe UI", "Helvetica Neue", Arial, sans-serif';
  const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctx2d = c => /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const bounceOut = x => {
    const n = 7.5625, d = 2.75;
    if (x < 1 / d) return n * x * x;
    if (x < 2 / d) { x -= 1.5 / d; return n * x * x + 0.75; }
    if (x < 2.5 / d) { x -= 2.25 / d; return n * x * x + 0.9375; }
    x -= 2.625 / d; return n * x * x + 0.984375;
  };

  function pointer(stage) {
    const p = { x: W / 2, y: H / 2, on: false, down: 0 };
    const at = e => { const r = stage.getBoundingClientRect(); p.x = (e.clientX - r.left) * stage.width / r.width; p.y = (e.clientY - r.top) * stage.height / r.height; p.on = true; };
    stage.addEventListener('pointermove', at);
    stage.addEventListener('pointerdown', e => { at(e); p.down++; });
    stage.addEventListener('pointerleave', () => { p.on = false; });
    return p;
  }

  function grain(seed, count, light, dark) {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(seed);
    for (let i = 0; i < count; i++) {
      g.fillStyle = i % 2 ? `rgba(255,255,255,${(r() * light).toFixed(3)})` : `rgba(0,0,0,${(r() * dark).toFixed(3)})`;
      g.fillRect(r() * W, r() * H, 1 + r() * 1.6, 1);
    }
    return c;
  }

  const MEM = { ink: ['#E63B2E', '#F6D21A', '#2FA05A', '#2B6CD4', '#F39BBF', '#111111', '#FFFFFF'], wall: [4, 1, 3], cycle: 12, floor: 318, tile: 32, wallTile: 128, stacks: [200, 462], reach: 90, durs: [0.8, 0.45, 0.9, 0.7, 0.6] };

  function memMarks(g, r, count, S, size, inks) {
    g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = size * 0.55;
    for (let i = 0; i < count; i++) {
      const x = r() * S, y = r() * S, a = r() * TAU, k = i % 3;
      for (let j = 0; j < 9; j++) {
        g.save(); g.translate(x + (j % 3 - 1) * S, y + (Math.floor(j / 3) - 1) * S); g.rotate(a);
        g.fillStyle = g.strokeStyle = inks[i % inks.length]; g.beginPath();
        if (k === 0) { g.moveTo(-size, 0); g.lineTo(size, 0); g.stroke(); }
        else if (k === 1) { g.moveTo(-size, size * 0.8); g.lineTo(size, size * 0.8); g.lineTo(0, -size); g.closePath(); g.fill(); }
        else { g.moveTo(-size * 1.5, -size * 0.6); g.lineTo(-size * 0.5, size * 0.6); g.lineTo(size * 0.5, -size * 0.6); g.lineTo(size * 1.5, size * 0.6); g.stroke(); }
        g.restore();
      }
    }
  }

  function memTile(kind, ink) {
    const S = MEM.tile, c = canvas2d(S, S), g = ctx2d(c);
    g.fillStyle = g.strokeStyle = ink;
    if (kind === 0) {
      g.lineWidth = 5; g.lineCap = 'square';
      for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 16 - 8, S + 8); g.lineTo(i * 16 + S + 8, -8); g.stroke(); }
    } else if (kind === 1) {
      for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(8 + i * 16, 8 + i * 16, 4.2, 0, TAU); g.fill(); }
    } else if (kind === 2) {
      for (let i = 0; i < 2; i++) { g.fillRect(0, i * 16 + 6, S, 3); g.fillRect(i * 16 + 6, 0, 3, S); }
    } else if (kind === 3) {
      memMarks(g, EX.rng(43), 6, S, 3.6, [ink]);
    } else {
      g.lineWidth = 3; g.lineJoin = 'miter';
      for (let row = 0; row < 2; row++) {
        g.beginPath();
        for (let i = -1; i <= 5; i++) g.lineTo(i * 8, row * 16 + (i % 2 ? 4 : 12));
        g.stroke();
      }
    }
    return c;
  }

  function memPatterns(g) {
    const pats = [];
    for (let k = 0; k < 5; k++) pats.push([g.createPattern(memTile(k, MEM.ink[5]), 'repeat'), g.createPattern(memTile(k, MEM.ink[6]), 'repeat')]);
    const wt = canvas2d(MEM.wallTile, MEM.wallTile);
    memMarks(ctx2d(wt), EX.rng(77), 8, MEM.wallTile, 6.5, [MEM.ink[5], MEM.ink[6]]);
    return { pats, wall: g.createPattern(wt, 'repeat') };
  }

  function memPart(r, shape, j, tilt) {
    let w = 90 + r() * 100, h = 26 + r() * 34, rot = 0;
    if (j === 0) { w = 150 + r() * 50; h = 26 + r() * 16; }
    else if (shape === 1) { w = 36 + r() * 22; h = 74 + r() * 44; }
    else if (shape === 2) { w = 56 + r() * 26; h = w; }
    else if (shape === 3) { w = 78 + r() * 46; h = w * 0.866; }
    else if (shape === 4) { w = 96 + r() * 56; h = w / 2; }
    else if (shape === 5) { w = 78 + r() * 56; h = 50 + r() * 34; }
    else if (tilt > 0 && r() < 0.6) { w = 90 + r() * 44; h = 18 + r() * 9; rot = (r() < 0.5 ? -1 : 1) * tilt * Math.PI / 180; }
    const eh = Math.abs(w * Math.sin(rot)) + Math.abs(h * Math.cos(rot));
    return { shape, w, h, eh, rot, flip: r() < 0.5, x: 0, y: 0, c0: (j * 3 + Math.floor(r() * 2)) % 7, k: Math.floor(r() * 5), mode: 0, dir: r() * TAU, side: r() < 0.5 ? -1 : 1, t0: 0, te: 0, stack: 0, ox: 0, vx: 0, oa: 0, va: 0, landed: false };
  }

  function memBuild(cyc, n, tilt) {
    const r = EX.rng(900 + cyc * 31), parts = [], nB = Math.round(n * 0.38), counts = [n - nB, nB];
    for (let s = 0; s < 2; s++) {
      const first = parts.length; let total = 0;
      for (let j = 0; j < counts[s]; j++) {
        const q = memPart(r, j === 0 ? 0 : Math.floor(r() * 6), j, tilt);
        q.stack = s; q.mode = (j * 2 + s + Math.floor(r() * 2)) % 5;
        q.t0 = 0.3 + j * (s ? 0.83 : 0.52) + s * 0.31 + (j % 2) * 0.13;
        q.te = MEM.cycle - 1.4 + (counts[s] - 1 - j) * 0.12 + s * 0.06;
        total += q.eh; parts.push(q);
      }
      const k = Math.min(1, 264 / Math.max(1, total)), kw = Math.sqrt(k); let y = MEM.floor;
      for (let i = first; i < parts.length; i++) {
        const q = parts[i]; q.w *= q.rot ? k : kw; q.h *= k; q.eh *= k;
        q.y = y - q.eh / 2; y -= q.eh; q.x = MEM.stacks[s] + (i === first ? 0 : (r() - 0.5) * 52);
      }
    }
    return parts;
  }

  function memPath(g, s, w, h) {
    const a = w / 2, b = h / 2; g.beginPath();
    if (s === 2) g.arc(0, 0, b, 0, TAU);
    else if (s === 3) { g.moveTo(-a, b); g.lineTo(a, b); g.lineTo(0, -b); }
    else if (s === 4) g.arc(0, b, a, Math.PI, TAU);
    else if (s === 5) { g.moveTo(-a, b); g.lineTo(a, b); g.lineTo(-a, -b); }
    else g.rect(-a, -b, w, h);
    g.closePath();
  }

  function memPose(q, loc, B, o) {
    const u = EX.clamp01((loc - q.t0) / MEM.durs[q.mode]), out = EX.ease.out(u), back = out + (EX.ease.back(u) - out) * B;
    o.x = 0; o.y = 0; o.r = 0; o.s = 1; o.on = loc >= q.t0;
    if (q.mode === 0) o.y = -380 * (1 - (out + (bounceOut(u) - out) * B));
    else if (q.mode === 1) o.s = Math.max(0, back);
    else if (q.mode === 2) o.x = u < 1 ? q.side * 460 * Math.pow(2, -9 * u) * Math.cos(u * 14 * B) : 0;
    else if (q.mode === 3) { o.y = -380 * (1 - out); o.r = q.side * 2.6 * (1 - back); }
    else o.y = u < 1 ? -260 * (1 - Math.floor(u * 4) / 4) : 0;
    if (loc >= q.te) { const v = (loc - q.te) / 0.12; o.s *= 1 + 0.25 * v; if (v >= 1) o.on = false; }
  }

  function memStep(parts, i, ptr, loc, dt, B) {
    const q = parts[i];
    if (!q.landed && loc >= q.t0 + MEM.durs[q.mode] * 0.4) {
      q.landed = true;
      if (loc < q.t0 + MEM.durs[q.mode]) {
        for (let k = 0; k < i; k++) if (parts[k].stack === q.stack) { parts[k].va += (hash(i * 3 + k) - 0.5) * 2.4 * B; parts[k].vx += (hash(i * 5 + k) - 0.5) * 60 * B; }
      }
    }
    const dx = q.x + q.ox - ptr.x, dy = q.y - ptr.y, d = Math.hypot(dx, dy);
    if (ptr.on && d < MEM.reach) { const f = 1 - d / MEM.reach, s = dx < 0 ? -1 : 1; q.vx += s * f * 1400 * dt; q.va += s * f * 9 * dt; }
    q.vx += (-140 * q.ox - 9 * q.vx) * dt; q.ox += q.vx * dt;
    q.va += (-160 * q.oa - 8 * q.va) * dt; q.oa += q.va * dt;
  }

  function memPlace(g, q, o, dx, dy) {
    g.translate(q.x + q.ox + o.x + dx, q.y + o.y + dy); g.rotate(q.rot + q.oa + o.r); g.scale(o.s * (q.flip ? -1 : 1), o.s);
    memPath(g, q.shape, q.w, q.h);
  }

  function memDraw(g, st, q, i, loc, sp, o) {
    let ci = (q.c0 + Math.floor((loc + i * 0.53) / (2.3 + (i % 3) * 0.7)) + st.ptr.down) % 7;
    if (ci === st.wall) ci = (ci + 1) % 7;
    const kind = (q.k + Math.floor((loc + i * 0.31) / (3.1 + (i % 2) * 1.3))) % 5, ink = ci === 0 || ci === 3 || ci === 5 ? 1 : 0, S = MEM.tile;
    g.save(); memPlace(g, q, o, 6, 6); g.fillStyle = MEM.ink[5]; g.fill(); g.restore();
    g.save(); memPlace(g, q, o, 0, 0); g.fillStyle = MEM.ink[ci]; g.fill(); g.clip();
    g.translate((Math.cos(q.dir) * sp) % S, (Math.sin(q.dir) * sp) % S);
    g.fillStyle = st.tex.pats[kind][ink]; g.fillRect(-q.w / 2 - S, -q.h / 2 - S, q.w + 2 * S, q.h + 2 * S);
    g.restore();
  }

  function memRoom(g, st, t) {
    const S = MEM.wallTile;
    g.fillStyle = MEM.ink[st.wall]; g.fillRect(0, 0, W, H);
    g.save(); g.translate(-(t * 7) % S, (t * 4) % S); g.fillStyle = st.tex.wall; g.fillRect(-S, -S, W + 2 * S, H + 2 * S); g.restore();
    g.fillStyle = MEM.ink[5]; g.fillRect(0, MEM.floor, W, H - MEM.floor);
    g.fillStyle = MEM.ink[6];
    for (let i = 0; i < 22; i++) g.fillRect(i * 32 - (t * 18) % 32, MEM.floor + 5, 16, H);
  }

  EX.add({
    cat: 'style', id: 'style-postwar-memphis', title: 'Memphis design: totems that stack themselves', aka: 'Memphis Group, Memphis Milano, 1981 to about 1988, Milan, Italy; postmodern furniture, laminate patterns', tool: 'Canvas 2D (clipped pattern fills, a different easing for each part)', runs: 'CPU',
    notice: 'Memphis was a Milan collective of the 1980s that made furniture in bright plastic laminate, with loud printed patterns and stacked parts that do not match on purpose. Here each block drops, pops, slides or steps into two totems with its own easing and off the beat, while its pattern scrolls like a laminate skin and its colour swaps with a hard cut. Move the pointer to push the blocks, and press to swap every colour.',
    use: 'playful brand idents, event and festival graphics, retail displays, sticker sets, loading screens with attitude',
    params: [
      { key: 'parts', label: 'Parts', min: 3, max: 9, step: 1, value: 8 },
      { key: 'bounce', label: 'Bounce', min: 0, max: 1.5, step: 0.05, value: 1 },
      { key: 'scroll', label: 'Pattern scroll', min: 0, max: 80, step: 1, value: 22 },
      { key: 'tilt', label: 'Tilt', min: 0, max: 60, step: 30, value: 30, unit: ' deg' },
    ],
    prompt: 'STYLE RECIPE, Memphis design (Milan, 1981 to about 1988). Palette: tomato red #E63B2E, yellow #F6D21A, green #2FA05A, blue #2B6CD4, pink #F39BBF, black #111111, white #FFFFFF, all flat laminate colours. Shapes: {parts} solid blocks (slabs, columns, balls, triangles, half discs, wedges) stacked into two uneven totems on a striped floor, some slabs tilted by {tilt}. Texture: flat wipe-clean laminate with a hard flat offset shadow; every block has a different printed pattern (diagonal stripes, dots, grid, confetti marks, zigzag) in black or white; a wall of scattered confetti marks. Composition: asymmetric, nothing matches, pattern covers every surface. Motion: each part arrives one by one with a different rule (drop and bounce, pop with overshoot, elastic slide, spin, held steps), bounce amount {bounce}, staggered off the beat; patterns scroll inside the shapes at {scroll} px per second, independent of the shapes; colours and patterns swap with hard cuts. No gradients, no fades, no realistic materials, no single easing for all parts. Draw new patterns and forms, do not copy a named design.',
    setup(stage, L) {
      const g = ctx2d(stage), st = { key: -1, parts: [], wall: 4, ptr: pointer(stage), tex: memPatterns(g), grain: grain(11, 2600, 0.1, 0.06) }, o = { x: 0, y: 0, r: 0, s: 1, on: false };
      return (t, dt) => {
        const p = L.p, cyc = Math.floor(t / MEM.cycle), loc = t - cyc * MEM.cycle, key = cyc * 1000 + p.parts * 100 + p.tilt;
        if (key !== st.key) { st.key = key; st.parts = memBuild(cyc, p.parts, p.tilt); st.wall = MEM.wall[cyc % 3]; }
        memRoom(g, st, t);
        for (let i = 0; i < st.parts.length; i++) {
          const q = st.parts[i];
          memStep(st.parts, i, st.ptr, loc, dt, p.bounce); memPose(q, loc, p.bounce, o);
          if (o.on) memDraw(g, st, q, i, loc, t * p.scroll, o);
        }
        g.drawImage(st.grain, 0, 0);
      };
    },
  });

  const TTL = { ground: ['#000000', '#E03A1E', '#8C8C8C'], bar: ['#FFFFFF', '#000000', '#000000'], accent: ['#F28C28', '#FFFFFF', '#E03A1E'], beats: 16, cx: 222, top: 34, span: 292, move: 0.5, textX: 408, textW: 204, words: [['SOMEONE', 'WATCHES'], ['THE MISSING', 'STEP'], ['THE BROKEN', 'RUNG']] };

  function ttlSymbol(sym, i, n, o, late) {
    const u = (i + 0.5) / n * 2 - 1, hit = late && i === Math.floor(n / 2);
    o.acc = hit; o.rot = 0;
    if (sym === 0) { o.c = TTL.cx; o.len = hit ? 46 : 30 + 290 * (1 - u * u); }
    else if (sym === 1) { o.len = 84; o.c = 112 + (i / (n - 1)) * 240 + (hit ? 118 : 0); }
    else { o.len = hit ? 76 : 104; o.c = TTL.cx; o.rot = hit ? 0.42 : 0; }
  }

  function ttlTarget(seq, i, b, n, o) {
    const h1 = hash(seq * 131 + i * 17 + b * 7), h2 = hash(seq * 57 + i * 29 + b * 13 + 5), mode = (b + seq) % 3;
    o.acc = false; o.rot = 0;
    if (b < 0 || b >= 14 || (b < 6 && h2 < 0.18)) { o.len = 240; o.c = i % 2 ? W + 160 : -160; return; }
    if (b >= 6) { ttlSymbol(seq % 3, i, n, o, b >= 8); return; }
    o.len = 50 + 380 * h1 * h1;
    if (mode === 0) o.c = 24 + o.len / 2;
    else if (mode === 1) o.c = W - 24 - o.len / 2;
    else { o.len = 30 + 200 * h1; o.c = 90 + h2 * 460; }
  }

  function ttlBar(g, cx, cy, len, th, rot, seed, rough) {
    const a = len / 2, b = th / 2, j = k => (hash(seed * 7.3 + k) - 0.5) * 2.6 * rough;
    g.save(); g.translate(cx, cy); g.rotate(rot + (hash(seed + 0.5) - 0.5) * 0.03 * rough);
    g.beginPath(); g.moveTo(-a + j(1), -b + j(2)); g.lineTo(-a * 0.2 + j(9), -b + j(10) * 0.5); g.lineTo(a + j(3), -b + j(4));
    g.lineTo(a + j(5), b + j(6)); g.lineTo(a * 0.3 + j(11), b + j(12) * 0.5); g.lineTo(-a + j(7), b + j(8));
    g.closePath(); g.fill(); g.restore();
  }

  function ttlText(sym) {
    const c = canvas2d(TTL.textW + 16, 150), g = ctx2d(c), lines = TTL.words[sym];
    g.fillStyle = TTL.bar[sym]; g.textBaseline = 'alphabetic';
    let y = 6;
    for (let i = 0; i < lines.length; i++) {
      g.font = `700 100px ${FONT}`;
      const size = Math.min(58, 100 * TTL.textW / g.measureText(lines[i]).width); g.font = `700 ${size.toFixed(1)}px ${FONT}`;
      let x = 6; y += size * 0.86;
      for (let k = 0; k < lines[i].length; k++) {
        const ch = lines[i][k], s = sym * 40 + i * 20 + k;
        g.save(); g.translate(x, y + (hash(s) - 0.5) * 3); g.rotate((hash(s + 0.3) - 0.5) * 0.07); g.fillText(ch, 0, 0); g.restore();
        x += g.measureText(ch).width;
      }
      y += 6;
    }
    g.font = `600 10px ${FONT}`; g.letterSpacing = '2.4px'; g.fillText('TITLES CUT FROM PAPER', 7, y + 16);
    return c;
  }

  function ttlBars(g, st, seq, b, u, p) {
    const n = p.bars, lh = TTL.span / n, sym = seq % 3, A = st.a, B = st.b, ptr = st.ptr;
    for (let i = 0; i < n; i++) {
      ttlTarget(seq, i, b - 1, n, A); ttlTarget(seq, i, b, n, B);
      const y = TTL.top + (i + 0.5) * lh, len = EX.lerp(A.len, B.len, u), dy = Math.abs(y - ptr.y);
      let c = EX.lerp(A.c, B.c, u);
      if (ptr.on && dy < 46) c += (c >= ptr.x ? 1 : -1) * (1 - dy / 46) * 70;
      g.fillStyle = B.acc ? TTL.accent[sym] : TTL.bar[sym];
      ttlBar(g, c, y, len, lh * (0.56 + 0.3 * hash(i * 3.7 + 1)), EX.lerp(A.rot, B.rot, u), i + 1, p.rough);
    }
    if (sym !== 2) return;
    const was = b - 1 >= 6 && b - 1 < 14 ? 0 : 1, now = b >= 6 && b < 14 ? 0 : 1, off = EX.lerp(was, now, u) * 430;
    g.fillStyle = TTL.bar[sym];
    for (let k = 0; k < 2; k++) {
      g.save(); g.translate(TTL.cx + (k ? 61 : -61), H / 2 + (k ? off : -off)); g.rotate(Math.PI / 2);
      ttlBar(g, 0, 0, TTL.span + 16, 13, 0, 40 + k, p.rough); g.restore();
    }
  }

  function ttlCredits(g, st, sym, b, u) {
    const was = b - 1 >= 9 && b - 1 < 14 ? 0 : 1, now = b >= 9 && b < 14 ? 0 : 1, off = EX.lerp(was, now, u);
    if (off >= 1) return;
    const img = st.text[sym], sh = img.height / 5;
    g.save(); g.translate(TTL.textX, 112); g.rotate(-0.035);
    for (let k = 0; k < 5; k++) g.drawImage(img, 0, k * sh, img.width, sh, (k % 2 ? 1 : -1) * 560 * off, k * sh, img.width, sh);
    g.restore();
  }

  EX.add({
    cat: 'style', id: 'style-postwar-titles', title: 'Saul Bass style film titles: paper bars that find one symbol', aka: 'graphic film title design, cut-paper titles, kinetic typography, 1955 to 1966, Hollywood, United States', tool: 'Canvas 2D (beat grid, linear moves, time held on frames)', runs: 'CPU',
    notice: 'In Hollywood from the mid 1950s, the film title became a short graphic film that reduces a story to one symbol made of cut-paper bars on a flat ground. Here every bar stays in its own lane, starts on a beat, moves at linear speed and stops dead on held frames, first as abstract fragments and then as one new symbol with split credits that race together. Move the pointer to push bars along their lanes, and press to cut to the next title.',
    use: 'title sequences, podcast and book trailers, conference openers, logo stings with one clear idea',
    params: [
      { key: 'bars', label: 'Bars', min: 6, max: 14, step: 1, value: 11 },
      { key: 'bpm', label: 'Tempo', min: 60, max: 160, step: 1, value: 104, unit: ' bpm' },
      { key: 'fps', label: 'Frame rate', min: 6, max: 60, step: 6, value: 12, unit: ' fps' },
      { key: 'rough', label: 'Cut roughness', min: 0, max: 3, step: 0.1, value: 1.2 },
    ],
    prompt: 'STYLE RECIPE, graphic film titles in the Saul Bass tradition (Hollywood, 1955 to 1966), as an influence only. Palette: black #000000, white #FFFFFF, grey #8C8C8C, red-orange #E03A1E, orange #F28C28; one flat ground, one bar colour and one accent for each sequence. Shapes: {bars} cut-paper bars in horizontal lanes, edges straight but not perfect and a little off-axis (roughness {rough}); one accent piece. Texture: flat paper with fibre grain, film dust and a small gate weave; no gradients, no blur, no 3D depth. Composition: few elements, bars never cross, credits in bold sans serif capitals next to the symbol, set off-kilter. Motion: design to the beat at {bpm}; each move starts on a beat, runs at linear speed for half a beat and stops dead; bars slide only along their own lane; time is held at {fps} like paper shot under a camera; abstract fragments first, then one new symbol, then the credits arrive in slices that race together; hard cut to the next ground. One idea in each sequence. Invent a new symbol, do not copy an existing title or poster.',
    setup(stage, L) {
      const g = ctx2d(stage), mk = () => ({ c: 0, len: 0, rot: 0, acc: false });
      const st = { ptr: pointer(stage), a: mk(), b: mk(), text: [ttlText(0), ttlText(1), ttlText(2)], grain: grain(23, 5200, 0.09, 0.12), skip: 0, pos: 0, seen: 0 };
      return t => {
        const p = L.p, frame = Math.floor(t * p.fps), base = frame / p.fps * p.bpm / 60;
        if (st.ptr.down !== st.seen) { st.seen = st.ptr.down; st.skip += TTL.beats - (st.pos % TTL.beats); }
        st.pos = base + st.skip;
        const seq = Math.floor(st.pos / TTL.beats), bf = st.pos - seq * TTL.beats, b = Math.floor(bf), u = Math.min(1, (bf - b) / TTL.move), sym = seq % 3;
        g.setTransform(1, 0, 0, 1, (hash(frame * 1.3) - 0.5) * 1.2, (hash(frame * 2.1) - 0.5) * 1.2);
        g.fillStyle = TTL.ground[sym]; g.fillRect(-4, -4, W + 8, H + 8);
        ttlBars(g, st, seq, b, u, p); ttlCredits(g, st, sym, b, u);
        g.fillStyle = TTL.bar[sym]; g.globalAlpha = 0.5;
        for (let k = 0; k < 3; k++) if (hash(frame * 3.1 + k) < 0.5) g.fillRect(hash(frame + k * 9.7) * W, hash(frame * 1.7 + k * 4.1) * H, 1.6, 1.6);
        g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(st.grain, 0, 0);
      };
    },
  });

  const PSY = { words: ['TAKE', 'YOUR', 'TIME'], tw: 512, th: 384, font: '900 100px "Cooper Black", "Rockwell Extra Bold", "Arial Black", Impact, sans-serif' };

  function psyText() {
    const c = canvas2d(PSY.tw, PSY.th), g = ctx2d(c), rows = PSY.words.length, rh = (PSY.th - 24) / rows;
    g.fillStyle = '#000'; g.fillRect(0, 0, PSY.tw, PSY.th); g.fillStyle = '#fff'; g.font = PSY.font;
    for (let i = 0; i < rows; i++) {
      const m = g.measureText(PSY.words[i]), sx = (PSY.tw - 36) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), sy = (rh - 5) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
      g.setTransform(sx, 0, 0, sy, 18 + m.actualBoundingBoxLeft * sx, 14 + i * rh + m.actualBoundingBoxAscent * sy); g.fillText(PSY.words[i], 0, 0);
    }
    const out = canvas2d(PSY.tw, PSY.th), o = ctx2d(out);
    o.fillStyle = '#000'; o.fillRect(0, 0, PSY.tw, PSY.th); o.filter = 'blur(5px)'; o.drawImage(c, 0, 0);
    return out;
  }

  function psyTexture(gl, src) {
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    return tex;
  }

  const PSY_FS = `uniform sampler2D uText; uniform vec3 uMouse; uniform float uSwell,uRings,uShimmer;
const vec3 RED=vec3(.890,.141,.169),GRN=vec3(.122,.635,.290),PNK=vec3(.949,.361,.659),BLU=vec3(.122,.373,.749),ORG=vec3(1.,.478,.102),PAP=vec3(.953,.933,.867);
vec3 inkA(float s){return s<.5?RED:s<1.5?GRN:s<2.5?BLU:PNK;}
vec3 inkB(float s){return s<.5?GRN:s<2.5?RED:BLU;}
vec3 lettering(vec2 e,vec2 p,float s,float t){
  float hw=max(mix(1.,sqrt(max(1.-e.y*e.y,0.)),.8),.3);
  vec2 uv=vec2(e.x/hw*.5+.5,e.y*.5+.5);
  uv.y+=.03*uSwell*sin(uv.y*9.42+t*.7); uv.x+=.02*uSwell*sin(uv.y*12.+t*.5);
  float d=texture(uText,clamp(uv,0.,1.)).r,dw=fwidth(d)+.002;
  float thr=.42+.035*uShimmer*sin(t*2.2+p.x*4.+p.y*3.);
  vec3 c=mix(inkB(s),inkA(s),smoothstep(thr-dw,thr+dw,d));
  return mix(c,ORG,1.-smoothstep(.028-dw,.028+dw,abs(d-.15)));
}
vec3 rings(vec2 q,float rad,float ang,float t){
  float b=(rad-1.)*uRings*.6+.12*sin(ang*6.+t*.7)+.5*fbm(q*1.4+vec2(0.,t*.05))-t*.1;
  float bw=fwidth(b)+.001,tri=abs(fract(b*.5)-.5)*2.;
  vec3 c=mix(BLU,PNK,smoothstep(.5-bw,.5+bw,tri));
  return mix(c,ORG,1.-smoothstep(.08-bw,.08+bw,tri));
}
void main(){
  float asp=uRes.x/uRes.y,t=uT; vec2 px=vUv*uRes,p=(vUv-.5)*vec2(asp,1.)*2.;
  vec2 dm=p-(uMouse.xy-.5)*vec2(asp,1.)*2.; p-=dm*uMouse.z*.5*exp(-dot(dm,dm)*2.5);
  vec2 q=p+uSwell*.05*vec2(sin(p.y*3.1+t*.9)+.5*sin(p.y*7.3-t*.6),sin(p.x*2.7-t*.7)+.5*sin(p.x*5.9+t*.5));
  vec2 e=q/vec2(1.3,.82); float ang=atan(e.y,e.x);
  float rad=length(e)/(1.+.06*uSwell*sin(ang*5.+t*.8)+.03*uSwell*sin(ang*9.-t*1.1)),w=fwidth(rad)*1.2+.0005;
  float cyc=t*.09,st=floor(cyc),front=smoothstep(.6,1.,fract(cyc))*1.3-.15;
  float field=.55*fbm(p*1.3+st*3.7)+.45*(p.x/(2.*asp)+.5);
  float s=mod(st+step(field,front),4.);
  float outer=smoothstep(1.-w,1.+w,rad);
  vec3 col=mix(lettering(e,p,s,t),rings(q,rad,ang,t),outer);
  col=mix(col,ORG,outer*(1.-smoothstep(1.075-w,1.075+w,rad)));
  col=mix(col,PAP,outer*(1.-smoothstep(1.022-w,1.022+w,rad)));
  float ed=min(min(px.x,uRes.x-px.x),min(px.y,uRes.y-px.y))+1.6*sin((px.x-px.y)*.09+t);
  col=mix(col,PNK,1.-smoothstep(16.,17.,ed)); col=mix(col,ORG,1.-smoothstep(11.,12.,ed)); col=mix(col,PAP,1.-smoothstep(4.,5.,ed));
  col*=.93+.1*fbm(px*.035);
  col=mix(col,PAP,.3*step(.99,hash21(floor(px*.7))));
  col+=(hash21(floor(px))-.5)*.03;
  o=vec4(col,1.);
}`;

  EX.add({
    cat: 'style', id: 'style-postwar-psychedelic', title: 'Psychedelic poster: lettering that swells and swaps colour', aka: '1960s psychedelic poster art, rock dance poster, San Francisco Bay Area, 1965 to about 1971; slow poster, vibrating colours', tool: 'WebGL2 fragment shader (warped lettering texture, contour bands)', runs: 'GPU',
    notice: 'The psychedelic concert posters of San Francisco in the late 1960s gave up legibility on purpose: hand-drawn letters swell to fill a shape, and colours of equal value make the edges vibrate. Here three words stretch to fill a breathing egg inside flowing bands, and the only transition is a slow colour swap that floods across the sheet, so that figure and ground change places. Move the pointer to swell the letters under it.',
    use: 'music and festival posters, album loops, stage visuals, slow ambient screens where reading may take time',
    params: [
      { key: 'swell', label: 'Swell', min: 0, max: 2, step: 0.05, value: 1 },
      { key: 'flow', label: 'Flow speed', min: 0, max: 3, step: 0.1, value: 1 },
      { key: 'rings', label: 'Band density', min: 4, max: 20, step: 1, value: 11 },
      { key: 'shimmer', label: 'Edge shimmer', min: 0, max: 1, step: 0.05, value: 0.5 },
    ],
    prompt: 'STYLE RECIPE, 1960s psychedelic poster art (San Francisco Bay Area, 1965 to about 1971). Palette: red #E3242B, green #1FA24A, pink #F25CA8, blue #1F5FBF, orange #FF7A1A on off-white tag paper #F3EEDD; pair colours of equal value (red with green, pink with blue) so that the edges vibrate. Shapes: heavy hand-drawn lettering that stretches and swells to fill an egg shape with no space between the lines (swell {swell}); a thin orange echo line around the letters; undulating bands like smoke or hair around the shape (density {rings}); an orange and pink border. Texture: flat offset ink with hard edges, a little mottling and missed specks of paper; no gradients. Composition: the full sheet is filled, the lettering is the image, legibility comes second. Motion: slow, continuous and liquid at flow speed {flow}, sine waves only, no hard stop; the main transition is a figure and ground colour swap that floods across the sheet and then holds for a long time; letter edges shimmer by {shimmer}, well below 3 flashes per second. No grid, no hard cuts, no white space, no band names or portraits, do not trace an existing poster.',
    setup(stage, L) {
      const g = ctx2d(stage), G = EX.G;
      if (!G.gl) { g.fillStyle = '#F3EEDD'; g.fillRect(0, 0, W, H); g.fillStyle = '#1F5FBF'; g.font = `600 16px ${FONT}`; g.textAlign = 'center'; g.fillText('This card needs WebGL2.', W / 2, H / 2); return () => {}; }
      const prog = G.prog(PSY_FS), tex = psyTexture(G.gl, psyText()), ptr = pointer(stage), st = { ph: 0, x: 0.5, y: 0.5, z: 0.6 }, mouse = [0.5, 0.5, 0.6];
      return (t, dt) => {
        const p = L.p, k = Math.min(1, dt * 4), tx = ptr.on ? ptr.x / W : 0.5 + 0.3 * Math.sin(t * 0.23), ty = ptr.on ? 1 - ptr.y / H : 0.5 + 0.24 * Math.sin(t * 0.31 + 1);
        st.ph += dt * p.flow; st.x += (tx - st.x) * k; st.y += (ty - st.y) * k; st.z += ((ptr.on ? 1 : 0.6) - st.z) * k;
        mouse[0] = st.x; mouse[1] = st.y; mouse[2] = st.z * p.swell;
        G.draw(prog, null, { uT: st.ph, uText: tex, uMouse: mouse, uSwell: p.swell, uRings: p.rings, uShimmer: p.shimmer }, W, H);
        G.copy(g, W, H);
      };
    },
  });
})();
