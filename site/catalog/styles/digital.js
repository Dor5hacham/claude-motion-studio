/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Art style cards for the digital era: an 8-bit pixel art side-scroller, a three-ink risograph look poster and an algorist pen plotter sheet.
(function () {
  const W = 640, H = 360;
  const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctx2d = c => /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const toStage = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * stage.width / r.width, (e.clientY - r.top) * stage.height / r.height]; };
  const mod = (a, n) => ((a % n) + n) % n;
  const hex32 = h => { const n = parseInt(h.slice(1), 16); return (0xFF000000 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
  const track = (stage, ptr, click) => {
    stage.onpointermove = e => { const q = toStage(stage, e); ptr.x = q[0]; ptr.y = q[1]; ptr.on = true; };
    stage.onpointerleave = () => { ptr.on = false; };
    stage.onpointerdown = e => { const q = toStage(stage, e); ptr.x = q[0]; ptr.y = q[1]; ptr.on = true; click(); };
  };
  const speckle = (g, w, h, n, seed, rgb, amax) => {
    const r = EX.rng(seed);
    for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rgb},${(r() * amax).toFixed(3)})`; g.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1); }
  };

  const PX = { w: 160, h: 90, k: 4, ground: 72, shore: 60, tiles: 128, heroX: 60, jump: 0.8 };
  const PHASES = ['DAY', 'DUSK', 'NIGHT', 'DAWN'];
  const PXPAL = [
    ['#0078F8', '#3CBCFC', '#A4E4FC', '#6888FC', '#0058F8', '#008888', '#00A800', '#AC7C00', '#000000', '#FCFCFC', '#F83800', '#F8B800', '#F8D878', '#0078F8', '#7C7C7C', '#503000', '#0058F8', '#3CBCFC', '#FCFCFC'],
    ['#4428BC', '#F85898', '#FCA044', '#940084', '#4428BC', '#503000', '#007800', '#881400', '#000000', '#FCE0A8', '#F83800', '#F8B800', '#F83800', '#4428BC', '#F8B800', '#503000', '#4428BC', '#F85898', '#FCA044'],
    ['#000000', '#0000BC', '#0058F8', '#4428BC', '#000000', '#004058', '#005800', '#503000', '#000000', '#BCBCBC', '#E45C10', '#F8B800', '#FCFCFC', '#FCFCFC', '#F8B800', '#000000', '#0000BC', '#0058F8', '#3CBCFC'],
    ['#6844FC', '#F878F8', '#FCE0A8', '#9878F8', '#6844FC', '#008888', '#00A844', '#AC7C00', '#000000', '#FCFCFC', '#F83800', '#F8B800', '#F8D878', '#6844FC', '#7C7C7C', '#503000', '#6888FC', '#F8B8F8', '#FCFCFC'],
  ];
  const PXGROUP = [0, 0, 0, 1, 1, 2, 3, 3, 3, 3, 3, 3, 0, 0, 3, 3, 2, 2, 2];
  const WSEQ = [16, 16, 17, 16, 16, 18];
  const ROWK = [0, 5, 2, 7, 3, 9, 1, 6, 4, 8, 2, 5];
  const JUMP = [0, 4, 7, 9, 11, 12, 12, 11, 9, 7, 4, 0];
  const INK = { '.': 255, k: 8, w: 9, b: 10, a: 11, g: 6, d: 7, l: 14, s: 15, n: 5 };
  const FONT3 = {
    0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111',
    A: '111101111101101', D: '110101101101110', E: '111100111100111', G: '111100101101111', H: '101101111101101', I: '111010010010111', K: '101101110101101', N: '110101101101101', P: '111101111100100', S: '111100111001111', T: '111010010010010', U: '101101101101111', W: '101101111111101', Y: '101101010010010',
  };
  const sprite = rows => {
    const w = rows[0].length, h = rows.length, d = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = INK[rows[y][x]];
    return { w, h, d };
  };
  const POLE = '..k..';
  const SPR = {
    body: sprite(['....l.....', '....k.....', '..kkkkkk..', '.kbbbbbbk.', 'kbbwwbwwbk', 'kbbwkbwkbk', 'kbbbbbbbbk', 'kaaaaaaaak', '.kbbbbbbk.', '..kkkkkk..']),
    blink: sprite(['....l.....', '....k.....', '..kkkkkk..', '.kbbbbbbk.', 'kbbbbbbbbk', 'kbbkkbkkbk', 'kbbbbbbbbk', 'kaaaaaaaak', '.kbbbbbbk.', '..kkkkkk..']),
    legs: [sprite(['..kk..kk..', '..kk..kk..']), sprite(['..kk...kk.', '.kk.....kk']), sprite(['...kkkk...', '...kkkk...']), sprite(['.kk....kk.', '.kk...kk..'])],
    decor: [null, sprite(['g...g', '.g.g.', '.ggg.']), sprite(['.aaa.', '.awa.', '.aaa.', '..g..', '.gg..', '..g..']), sprite(['..kkk..', '.kwwsk.', 'kwwwssk', 'kwwsssk', 'kkkkkkk']),
      sprite(['.kkk.', 'klllk', 'klllk', '.kkk.', POLE, POLE, POLE, POLE, POLE, POLE, POLE, POLE, POLE, POLE, POLE, '.kkk.'])],
    cloud: sprite(['....wwww......', '..wwwwwwww.www', '.wwwwwwwwwwwww', 'wwwwwwwwwwwwww', '.wwwwwwwwwwww.']),
    bird: [sprite(['k...k', '.k.k.', '..k..']), sprite(['.....', '.k.k.', 'k.k.k'])],
  };

  function pxWorld() {
    const r = EX.rng(41), far = new Uint8Array(512), shade = new Uint8Array(512), near = new Uint8Array(512), decor = new Uint8Array(PX.tiles), stars = new Uint8Array(56), clouds = new Uint8Array(8);
    let y = 44, dir = -1, left = 0, slope = 1;
    for (let i = 0; i < 512; i++) {
      if (left <= 0 || y < 28 || y > 56) { dir = y < 28 ? 1 : y > 56 ? -1 : -dir; left = 8 + Math.floor(r() * 20); slope = r() < 0.5 ? 1 : 0.5; }
      y += dir * slope; left--; far[i] = Math.round(y); shade[i] = dir > 0 ? 1 : 0;
    }
    for (let i = 0; i < 512; i++) near[i] = 57 - Math.floor(6 * Math.abs(Math.sin(i * Math.PI * 6 / 512)) + 4 * Math.abs(Math.sin(i * Math.PI * 10 / 512 + 1)));
    for (let k = 0; k < 34; k++) {
      const c = 4 + Math.floor(r() * 500), base = near[c];
      for (let j = -2; j <= 2; j++) near[c + j] = Math.min(near[c + j], base - 8 + 3 * Math.abs(j));
    }
    for (let i = 0; i < PX.tiles; i++) {
      const q = r(); decor[i] = q < 0.16 ? 1 : q < 0.26 ? 2 : q < 0.34 ? 3 : q < 0.4 ? 4 : 0;
      if (decor[i] === 3 && (i < 14 || decor[i - 1] === 3 || decor[i - 2] === 3 || decor[i - 3] === 3 || decor[i - 4] === 3)) decor[i] = 1;
    }
    for (let i = 0; i < 28; i++) { stars[i * 2] = Math.floor(r() * PX.w); stars[i * 2 + 1] = 1 + Math.floor(r() * 20); }
    for (let i = 0; i < 4; i++) { clouds[i * 2] = Math.floor(r() * 220); clouds[i * 2 + 1] = 12 + Math.floor(r() * 16); }
    return { far, shade, near, decor, stars, clouds };
  }

  function blit(buf, s, x0, y0, flip) {
    for (let y = 0; y < s.h; y++) {
      const py = y0 + y; if (py < 0 || py >= PX.h) continue;
      for (let x = 0; x < s.w; x++) {
        const c = s.d[y * s.w + (flip ? s.w - 1 - x : x)], px = x0 + x;
        if (c !== 255 && px >= 0 && px < PX.w) buf[py * PX.w + px] = c;
      }
    }
  }

  function pxText(buf, s, x0, y0, c) {
    for (let i = 0; i < s.length && i < 16; i++) {
      const gl = FONT3[s[i]]; if (!gl) continue;
      for (let k = 0; k < 15; k++) if (gl[k] === '1') buf[(y0 + ((k / 3) | 0)) * PX.w + x0 + i * 4 + k % 3] = c;
    }
  }

  function pxSky(buf, wd, ph, u, cyc) {
    for (let y = 0; y < PX.shore; y++) {
      const band = y < 22 ? 0 : y < 28 ? 3 : y < 44 ? 1 : y < 50 ? 4 : 2, lvl = band === 3 ? (y - 22) >> 1 : band === 4 ? (y - 44) >> 1 : 0, lo = band === 3 ? 0 : 1;
      for (let x = 0; x < PX.w; x++) {
        let c = band;
        if (band > 2) { const on = lvl === 0 ? ((x + y * 2) & 3) === 0 : lvl === 1 ? ((x + y) & 1) === 0 : ((x + y * 2) & 3) !== 0; c = on ? lo + 1 : lo; }
        buf[y * PX.w + x] = c;
      }
    }
    for (let i = 0; i < 28; i++) if ((i + cyc) % 5) buf[wd.stars[i * 2 + 1] * PX.w + wd.stars[i * 2]] = 13;
    const sy = ph === 0 ? 12 + 2 * Math.floor(u * 4) : ph === 1 ? 20 + 2 * Math.floor(u * 16) : ph === 2 ? 14 + 2 * Math.floor(4 * Math.abs(2 * u - 1)) : 50 - 2 * Math.floor(u * 19);
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) {
      if (dx * dx + dy * dy > 52 || (ph === 2 && (dx - 4) * (dx - 4) + (dy + 2) * (dy + 2) <= 40)) continue;
      buf[(sy + dy) * PX.w + 118 + dx] = 12;
    }
  }

  function pxAir(buf, wd, sx, t, fi) {
    for (let i = 0; i < 4; i++) blit(buf, SPR.cloud, mod(wd.clouds[i * 2] - (sx >> 3) - Math.floor(t * 1.5), 220) - 30, wd.clouds[i * 2 + 1], false);
    for (let i = 0; i < 3; i++) { const flap = (fi + i) & 1; blit(buf, SPR.bird[flap], 180 - mod(Math.floor(t * 9) + i * 67 + (sx >> 2), 230), 30 + i * 5 + flap, false); }
  }

  function pxHills(buf, wd, sx) {
    for (let x = 0; x < PX.w; x++) {
      const i = mod(x + (sx >> 2), 512), top = wd.far[i], sh = wd.shade[i];
      for (let y = top; y < PX.shore; y++) buf[y * PX.w + x] = top < 38 && y - top < 3 + (i & 1) ? 9 : sh && ((i + y) & 1) ? 4 : 3;
      for (let y = wd.near[mod(x + (sx >> 1), 512)]; y < PX.shore; y++) buf[y * PX.w + x] = 5;
    }
  }

  function pxGround(buf, sx) {
    for (let y = PX.shore; y < PX.h; y++) for (let x = 0; x < PX.w; x++) {
      let c = 6;
      if (y < PX.ground) { const r = y - PX.shore, xw = x + (sx >> 1) + ROWK[r] * 5; c = 16 + mod((xw >> (r < 4 ? 1 : 2)) + ROWK[r], 6); }
      else if (y >= PX.ground + 2) { const xg = x + sx, ty = y - PX.ground - 2; c = ty === 0 ? ((xg & 3) < 2 ? 6 : 7) : ((xg * 5 + ty * 3) & 15) === 0 || ((xg + ty * 7) & 31) === 3 ? 15 : 7; }
      buf[y * PX.w + x] = c;
    }
  }

  function pxDecor(buf, wd, sx) {
    const first = Math.floor(sx / 8);
    for (let k = -1; k < 22; k++) {
      const s = SPR.decor[wd.decor[mod(first + k, PX.tiles)]];
      if (s) blit(buf, s, (first + k) * 8 - sx + ((8 - s.w) >> 1), PX.ground - s.h, false);
    }
  }

  function pxHero(buf, st, fi, ph) {
    const h = st.hero, moving = h.v > 0, up = h.jump >= 0 ? JUMP[Math.min(11, Math.floor(h.jump / PX.jump * 12))] : 0;
    const fr = h.jump >= 0 ? 1 : moving ? fi % 4 : 0, bob = moving && (fr & 1) ? 1 : 0, flip = h.dir < 0;
    blit(buf, fi % 24 === 23 ? SPR.blink : SPR.body, PX.heroX, PX.ground - 12 + bob - up, flip);
    blit(buf, SPR.legs[fr], PX.heroX, PX.ground - 2 - up, flip);
    const steps = String(Math.floor(h.steps) % 10000).padStart(4, '0');
    pxText(buf, PHASES[ph], 5, 5, 8); pxText(buf, PHASES[ph], 4, 4, 9);
    pxText(buf, 'STEP ' + steps, 121, 5, 8); pxText(buf, 'STEP ' + steps, 120, 4, 9);
  }

  function pxStep(st, dt, p) {
    const h = st.hero, ptr = st.ptr; let dir = 1, v = p.speed;
    if (ptr.on) { const d = ptr.x / PX.k - (PX.heroX + 5); if (Math.abs(d) < 12) v = 0; else { dir = d < 0 ? -1 : 1; if (Math.abs(d) > 50) v *= 2; } }
    if (v > 0) h.dir = dir;
    h.v = v; h.x += h.dir * v * dt; h.steps += v * dt / 8;
    if (h.jump >= 0) { h.jump += dt; if (h.jump >= PX.jump) h.jump = -1; return; }
    const c = h.x + PX.heroX + 5;
    for (let k = 0; k < 5 && v > 0; k++) {
      const tile = Math.floor(c / 8) + h.dir * k; if (st.wd.decor[mod(tile, PX.tiles)] !== 3) continue;
      const d = (tile * 8 + 4 - c) * h.dir; if (d > 0 && d <= v * PX.jump / 2 + 1) h.jump = 0;
    }
  }

  function pxPalette(st, t, p) {
    const dayT = t / p.day, ph = Math.floor(dayT) % 4, into = (dayT % 1) * p.day, k = Math.floor((into - (p.day - 0.8)) / 0.2), cyc = Math.floor(t * p.cycle);
    const cur = st.pal[ph], nxt = st.pal[(ph + 1) % 4], out = st.pal32;
    for (let i = 0; i < 19; i++) st.mix[i] = (PXGROUP[i] <= k ? nxt : cur)[i];
    for (let i = 0; i < 16; i++) out[i] = st.mix[i];
    for (let j = 0; j < 6; j++) out[16 + j] = st.mix[WSEQ[mod(j - cyc, 6)]];
    return ph;
  }

  function pxFrame(g, st, t, dt, p) {
    pxStep(st, dt, p);
    const fi = Math.floor(t * 60 / p.hold), sx = Math.floor(st.hero.x), cyc = Math.floor(t * p.cycle), ph = pxPalette(st, t, p), b = st.buf, o = st.out, pal = st.pal32;
    pxSky(b, st.wd, ph, (t / p.day) % 1, cyc); pxAir(b, st.wd, sx, t, fi); pxHills(b, st.wd, sx); pxGround(b, sx); pxDecor(b, st.wd, sx); pxHero(b, st, fi, ph);
    for (let i = 0; i < b.length; i++) o[i] = pal[b[i]];
    st.sg.putImageData(st.img, 0, 0);
    g.imageSmoothingEnabled = false; g.drawImage(st.small, 0, 0, W, H);
  }

  EX.add({
    cat: 'style', id: 'style-digital-pixel', title: 'Pixel art: 8-bit walk through day and night', aka: 'c. 1972 to 1995 as console and home-computer graphics in Japan, the United States and Europe, revived from the 2000s; 8-bit, 16-bit, sprite art, tile art', tool: 'Canvas 2D (indexed 160 x 90 buffer, 22-entry palette, 4x integer scale)', runs: 'CPU',
    notice: 'Pixel art builds a picture from single pixels placed on purpose: square pixels on a fixed grid, a small palette, stepped diagonals, dither patterns for tone and bitmap letters. It began as the hardware limit of 1970s to 1990s consoles and home computers in Japan, the United States and Europe, and stayed as a chosen medium. Here the tile map scrolls in whole pixels, the walk loop holds each drawing for several frames, the lake flows by color cycling and day turns to night by palette swaps in four hard steps; move the pointer to lead the walker (near it stops, far it runs) and click to jump.',
    use: 'game art, retro title cards, low-bandwidth loops, icons and stickers with a clear hand-made grid',
    params: [
      { key: 'speed', label: 'Walk speed', min: 8, max: 48, step: 1, value: 24, unit: ' px/s' },
      { key: 'hold', label: 'Frames per drawing', min: 2, max: 12, step: 1, value: 6 },
      { key: 'day', label: 'Time per palette', min: 3, max: 20, step: 1, value: 6, unit: ' s' },
      { key: 'cycle', label: 'Color cycle rate', min: 1, max: 12, step: 1, value: 5, unit: ' steps/s' },
    ],
    prompt: 'STYLE RECIPE, 8-bit pixel art. Palette: #000000, #FCFCFC, #7C7C7C, #0078F8, #F83800, #00A800, #F8B800 plus other entries of the same console master palette for swaps; one flat color per pixel. Canvas: a 160 x 90 indexed buffer shown at 4x with no smoothing. Shapes: 8 x 8 tiles, small sprites with a one-pixel black outline, stepped slopes of 1:1 and 1:2, checkerboard and 25 percent dither between sky bands, 3 x 5 bitmap letters. Composition: side view with three scroll layers (far peaks at 1/4 speed, pine hills at 1/2, shore tiles at full speed), a lake band, one small walker left of center, light from one side. Motion rules: scroll {speed} in whole pixels only; the 4-drawing walk loop holds each drawing for {hold} display frames; the walker hops stones on a stepped arc; water moves only by rotating 6 palette entries at {cycle}; every {day} the palette swaps to the next of day, dusk, night and dawn in four hard steps (sky, far hills, near hills and water, foreground). No fractional positions, no blur, no opacity fades, no rotation, no non-integer scale. Pointer leads the walker; click to jump.',
    setup(stage, L) {
      const g = ctx2d(stage), small = canvas2d(PX.w, PX.h), sg = ctx2d(small), img = sg.createImageData(PX.w, PX.h);
      const st = { small, sg, img, out: new Uint32Array(img.data.buffer), buf: new Uint8Array(PX.w * PX.h), wd: pxWorld(), pal: PXPAL.map(row => Uint32Array.from(row.map(hex32))), mix: new Uint32Array(19), pal32: new Uint32Array(22), hero: { x: 0, dir: 1, v: 0, jump: -1, steps: 0 }, ptr: { x: 0, y: 0, on: false } };
      track(stage, st.ptr, () => { if (st.hero.jump < 0) st.hero.jump = 0; });
      return (t, dt) => pxFrame(g, st, t, dt, L.p);
    },
  });

  const RISO = { paper: '#F3EDE0', inks: ['#FFB511', '#FF48B0', '#0075BF'], m: 22, sheet: 12, lead: 2.7, pass: 1, reg: [1, -1, 0.4], words: ['BLOOM', 'NOON', 'DUSK'], sun: [[440, 150, 104], [200, 150, 96], [330, 196, 118]], flower: [[236, 176], [430, 186], [150, 150]], font: '"Arial Black", Impact, Bahnschrift, "Segoe UI", sans-serif' };

  function risoTone(g, ink, cell, frac) {
    const c = canvas2d(cell, cell), q = ctx2d(c), rad = cell * Math.sqrt(frac / (2 * Math.PI));
    q.fillStyle = ink;
    for (const [x, y] of [[0, 0], [cell, 0], [0, cell], [cell, cell], [cell / 2, cell / 2]]) { q.beginPath(); q.arc(x, y, rad, 0, 7); q.fill(); }
    return g.createPattern(c, 'repeat');
  }

  function risoTextures(st) {
    const pg = ctx2d(st.paper); pg.fillStyle = RISO.paper; pg.fillRect(0, 0, W, H);
    speckle(pg, W, H, 9000, 11, '120,96,70', 0.09); speckle(pg, W, H, 5000, 12, '255,255,255', 0.35);
    const gr = canvas2d(256, 256), gg = ctx2d(gr), r = EX.rng(13);
    speckle(gg, 256, 256, 16000, 14, '0,0,0', 0.75);
    for (let i = 0; i < 46; i++) { gg.fillStyle = `rgba(0,0,0,${(0.05 + r() * 0.12).toFixed(3)})`; gg.fillRect(0, r() * 256, 256, 1 + r() * 2); }
    st.grain = st.lg.createPattern(gr, 'repeat');
  }

  function risoMark(g) {
    g.lineWidth = 1.2; g.beginPath(); g.arc(W / 2, 34, 5, 0, 7); g.moveTo(W / 2 - 9, 34); g.lineTo(W / 2 + 9, 34); g.moveTo(W / 2, 25); g.lineTo(W / 2, 43); g.stroke();
  }

  function risoDots(g, cx, cy, r0, r1, cell) {
    const nx = Math.min(64, Math.ceil(r1 / cell) + 1), ny = Math.min(128, Math.ceil(2 * r1 / cell) + 1);
    g.beginPath();
    for (let gy = -ny; gy <= ny; gy++) for (let gx = -nx; gx <= nx; gx++) {
      const x = (gx + (gy & 1) * 0.5) * cell, y = gy * cell * 0.5, d = Math.hypot(x, y);
      if (d < r0 - cell || d > r1) continue;
      const rad = 0.42 * cell * Math.sqrt(EX.clamp01(1 - (d - r0) / (r1 - r0)));
      g.moveTo(cx + x + rad, cy + y); g.arc(cx + x, cy + y, rad, 0, 7);
    }
    g.fill();
  }

  function risoYellow(g, st, k, f) {
    const [sx, sy, R] = RISO.sun[k], m = RISO.m, r1 = R * 1.14, r2 = R * 1.5;
    g.fillStyle = g.strokeStyle = RISO.inks[0];
    g.beginPath(); g.arc(sx, sy, R * 0.62, 0, 7); g.fill();
    risoDots(g, sx, sy, R * 0.62, R * (1 + 0.05 * Math.sin(f * 0.5)), st.cell);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6 + f * 0.03;
      g.beginPath(); g.moveTo(sx + Math.cos(a - 0.05) * r1, sy + Math.sin(a - 0.05) * r1); g.lineTo(sx + Math.cos(a + 0.05) * r1, sy + Math.sin(a + 0.05) * r1);
      g.lineTo(sx + Math.cos(a + 0.09) * r2, sy + Math.sin(a + 0.09) * r2); g.lineTo(sx + Math.cos(a - 0.09) * r2, sy + Math.sin(a - 0.09) * r2); g.fill();
    }
    g.fillStyle = st.tone[0][0]; g.fillRect(m, 262, W - 2 * m, H - m - 262);
    risoMark(g);
  }

  function risoPink(g, st, k, f) {
    const [fx, fy] = RISO.flower[k], rot = f * 0.03;
    g.fillStyle = g.strokeStyle = RISO.inks[1];
    for (let i = 0; i < 7; i++) { const a = rot + i * Math.PI * 2 / 7; g.beginPath(); g.ellipse(fx + Math.cos(a) * 58, fy + Math.sin(a) * 58, 60, 25, a, 0, 7); g.fill(); }
    for (let i = 0; i < 5; i++) { const a = 0.8 + i * 1.3 + Math.floor(f / 2) * 0.05; g.beginPath(); g.arc(W - fx + Math.cos(a) * (70 + i * 24), 120 + Math.sin(a) * 60, 5 + i * 2, 0, 7); g.fill(); }
    g.fillStyle = st.tone[1][1]; g.beginPath(); g.arc(W - fx, H - RISO.m, 124, Math.PI, 0); g.fill();
    risoMark(g);
  }

  function risoLeaf(g, x, y, ang, len) {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -len * 0.36, len, 0); g.quadraticCurveTo(len * 0.5, len * 0.36, 0, 0); g.fill();
    g.restore();
  }

  function risoBlue(g, st, k, f) {
    const [fx, fy] = RISO.flower[k], sway = Math.round(Math.sin(f * 0.4) * 3) * 0.04, base = H - RISO.m, left = fx < W / 2;
    g.strokeStyle = g.fillStyle = RISO.inks[2]; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(fx, fy); g.quadraticCurveTo(fx + 26, (fy + base) / 2, fx - 8, base); g.stroke();
    risoLeaf(g, fx + 12, fy + 92, -0.5 + sway, 78); risoLeaf(g, fx + 8, fy + 122, Math.PI + 0.45 - sway, 66);
    g.beginPath(); g.arc(fx, fy, 22, 0, 7); g.fill();
    g.fillStyle = st.tone[2][0]; g.fillRect(RISO.m, 306, W - 2 * RISO.m, base - 306);
    g.fillStyle = RISO.inks[2]; g.textAlign = left ? 'right' : 'left'; g.font = `900 62px ${RISO.font}`;
    g.fillText(RISO.words[k], left ? W - 36 : 36, 298);
    g.textAlign = left ? 'left' : 'right'; g.font = `700 10px ${RISO.font}`; g.letterSpacing = '2px';
    g.fillText('RISO LOOK  /  3 INKS  /  SHEET 0' + (k + 1), left ? 36 : W - 36, 42); g.letterSpacing = '0px';
    risoMark(g);
  }

  function risoPrint(g, st, t, p) {
    const tau = t + RISO.lead + st.shift, k = Math.floor(tau / RISO.sheet) % 3, loc = tau % RISO.sheet, r = EX.rng(900 + st.f * 7), m = RISO.m, lg = st.lg;
    const px = st.ptr.on ? (st.ptr.x - W / 2) * 0.02 : 0, py = st.ptr.on ? (st.ptr.y - H / 2) * 0.02 : 0;
    g.globalCompositeOperation = 'source-over'; g.drawImage(st.paper, 0, 0);
    for (let i = 0; i < 3; i++) {
      const prog = EX.clamp01((loc - 0.3 - i * 1.3) / RISO.pass), gx = Math.floor(r() * 256), gy = Math.floor(r() * 256), ox = (r() - 0.5) * 2 * p.misreg + px * RISO.reg[i], oy = (r() - 0.5) * 2 * p.misreg + py * RISO.reg[i];
      if (prog <= 0) continue;
      lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1; lg.clearRect(0, 0, W, H);
      lg.save(); lg.beginPath(); lg.rect(m, m, (W - 2 * m) * Math.ceil(prog * 12) / 12, H - 2 * m); lg.clip();
      st.draw[i](lg, st, k, st.f); lg.restore();
      lg.globalCompositeOperation = 'destination-out'; lg.globalAlpha = p.grain; lg.fillStyle = st.grain;
      lg.translate(gx, gy); lg.fillRect(-gx, -gy, W, H);
      g.globalCompositeOperation = 'multiply'; g.drawImage(st.layer, Math.round(ox * 2) / 2, Math.round(oy * 2) / 2);
    }
    g.globalCompositeOperation = 'source-over';
  }

  EX.add({
    cat: 'style', id: 'style-digital-riso', title: 'Risograph look: three-ink poster printed in passes', aka: 'stencil duplicator from Japan (brand introduced in 1980), used by artists and zine makers worldwide since the 2010s; riso print look, zine print, spot-color overprint', tool: 'Canvas 2D (one layer per ink, multiply overprint, halftone patterns, grain knocked out of each layer)', runs: 'CPU',
    notice: 'A risograph prints one spot color per pass through a stencil on uncoated paper, so the look is flat translucent inks that overlap into a third color, halftone dots for tints, uneven coverage and layers that sit slightly out of register. The machine comes from Japan, and zine makers and small presses around the world have used it since the 2010s. This simulated sheet builds the way the machine does: sunflower, then fluorescent pink, then blue, each stamped on in a hard-edged pass, and every held frame is a new copy with a new registration error and new grain; move the pointer to pull the inks out of register and click to feed the next sheet.',
    use: 'posters, zine covers, event graphics, packaging mockups and title cards that should feel printed by hand in a short run',
    params: [
      { key: 'misreg', label: 'Misregistration', min: 0, max: 6, step: 0.5, value: 1.5, unit: ' px' },
      { key: 'hold', label: 'Frames per copy', min: 2, max: 6, step: 1, value: 3 },
      { key: 'dot', label: 'Halftone cell', min: 4, max: 10, step: 1, value: 6, unit: ' px' },
      { key: 'grain', label: 'Uneven ink', min: 0, max: 1, step: 0.05, value: 0.5 },
    ],
    prompt: 'STYLE RECIPE, risograph look (a screen simulation, not a real print). Paper #F3EDE0, uncoated, with fiber grain and an unprinted margin of 22 px. Three inks only, one layer each, in print order: sunflower #FFB511, fluorescent pink #FF48B0, blue #0075BF; mix colors only by multiply overprint, and make tints only with a 45 degree halftone screen of {dot} cells, never with opacity. Shapes: bold flat spot shapes; a sun disc with a halftone fringe and wedge rays (sunflower), a seven-petal flower and a halftone hill (pink), stem, leaves, flower center, bold one-word title and small caps line (blue), and one registration mark printed by all three inks. Motion rules: animate at 24 fps and hold every copy for {hold} frames; each ink stamps on in its own hard-edged pass, left to right in 12 steps; on every held frame give each layer a new random offset up to {misreg}, a new position of the grain that knocks ink out at strength {grain}, and step the flower, the rays and the leaves by a small fixed amount. After 12 s cut to a fresh sheet with a new layout. No gradients, no glow, no motion blur, no fades, no fourth ink.',
    setup(stage, L) {
      const g = ctx2d(stage), layer = canvas2d(W, H);
      const st = { paper: canvas2d(W, H), layer, lg: ctx2d(layer), grain: null, tone: [], cell: 0, f: -1, shift: 0, t: 0, draw: [risoYellow, risoPink, risoBlue], ptr: { x: W / 2, y: H / 2, on: false } };
      risoTextures(st);
      track(stage, st.ptr, () => { const tau = st.t + RISO.lead + st.shift; st.shift += RISO.sheet - tau % RISO.sheet; st.f = -1; });
      return t => {
        const f = Math.floor(t * 24 / L.p.hold); st.t = t;
        if (f === st.f) return;
        st.f = f;
        if (st.cell !== L.p.dot) { st.cell = L.p.dot; st.tone = RISO.inks.map(ink => [risoTone(g, ink, st.cell, 0.25), risoTone(g, ink, st.cell, 0.5)]); }
        risoPrint(g, st, t, L.p);
      };
    },
  });

  const PLOT = { pens: ['#1A1A1A', '#1F3A93', '#C0392B'], paper: '#F4F0E6', x0: 40, y0: 30, w: 560, h: 252, rows: 3, cap: 128, ramp: 14, rest: 2.5, warm: 420, factor: [0.85, 1.2, 0.55, 1.4] };
  const SEG7 = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' };
  const SEGXY = { a: [0, 0, 1, 0], b: [1, 0, 1, 1], c: [1, 1, 1, 2], d: [1, 2, 0, 2], e: [0, 2, 0, 1], f: [0, 1, 0, 0], g: [0, 1, 1, 1] };
  const TURN = [1, 0, 0, 1, -1, 0, 0, -1];

  const plotPush = (st, x0, y0, x1, y1) => {
    if (st.n >= PLOT.cap) return;
    const o = st.n++ * 4, s = st.strokes; s[o] = x0; s[o + 1] = y0; s[o + 2] = x1; s[o + 3] = y1;
  };

  function plotLabel(st, p) {
    const yb = PLOT.y0 + PLOT.h + 12, cw = PLOT.w / st.cols;
    const txt = String(st.sheet + 1).padStart(3, '0') + '-' + String(Math.round(p.disorder * PLOT.factor[st.sheet % 4] * 100)).padStart(3, '0') + '-' + String(p.lines).padStart(2, '0');
    plotPush(st, PLOT.x0, yb, PLOT.x0 + PLOT.w, yb);
    for (let c = 0; c <= st.cols && c < 16; c++) { const x = PLOT.x0 + PLOT.w - c * cw; plotPush(st, x, yb, x, yb + 9 - 6 * c / st.cols); }
    for (let i = 0; i < txt.length && i < 12; i++) {
      const segs = SEG7[txt[i]], x = PLOT.x0 + i * 11, y = yb + 16;
      for (let j = 0; j < segs.length && j < 7; j++) { const q = SEGXY[segs[j]]; plotPush(st, x + q[0] * 6, y + q[1] * 5, x + q[2] * 6, y + q[3] * 5); }
    }
  }

  function plotQuad(st, col, row, d) {
    const r = EX.rng(700 + st.sheet * 131 + (row * 16 + col) * 17), cw = PLOT.w / st.cols, ch = PLOT.h / PLOT.rows, cx = PLOT.x0 + (col + 0.5) * cw, cy = PLOT.y0 + (row + 0.5) * ch;
    const hw = cw / 2 - 6, hh = ch / 2 - 6, a = (r() - 0.5) * 1.5 * d, ca = Math.cos(a), sa = Math.sin(a), q = st.q, fall = (r() - 0.5) * 22 * d * d;
    for (let i = 0; i < 4; i++) {
      const x = (i === 0 || i === 3 ? -hw : hw) + (r() - 0.5) * 26 * d, y = (i < 2 ? -hh : hh) + (r() - 0.5) * 26 * d;
      q[i * 2] = cx + x * ca - y * sa; q[i * 2 + 1] = cy + x * sa + y * ca + fall;
    }
    return r;
  }

  function plotSpiral(st, p, col, row, d) {
    const r = EX.rng(1300 + st.sheet * 71 + (row * 16 + col) * 23), cw = PLOT.w / st.cols, ch = PLOT.h / PLOT.rows, cx = PLOT.x0 + (col + 0.5) * cw, cy = PLOT.y0 + (row + 0.5) * ch;
    const hs = Math.min(cw, ch) / 2 - 10, gap = Math.max(3, 4 * hs / (p.lines + 2)), a = (r() - 0.5) * 1.2 * d, ca = Math.cos(a), sa = Math.sin(a);
    let x = -hs, y = -hs, len = 2 * hs, px = cx + x * ca - y * sa, py = cy + x * sa + y * ca;
    for (let j = 0; j < 60 && len > gap; j++) {
      x += TURN[(j & 3) * 2] * len; y += TURN[(j & 3) * 2 + 1] * len;
      const nx = cx + x * ca - y * sa + (r() - 0.5) * 7 * d, ny = cy + x * sa + y * ca + (r() - 0.5) * 7 * d;
      plotPush(st, px, py, nx, ny); px = nx; py = ny;
      if (j >= 2 && j % 2 === 0) len -= gap;
    }
  }

  function plotDisorder(st, p, col, row) {
    const cx = PLOT.x0 + (col + 0.5) * PLOT.w / st.cols, cy = PLOT.y0 + (row + 0.5) * PLOT.h / PLOT.rows;
    let d = p.disorder * PLOT.factor[st.sheet % 4] * Math.pow(col / Math.max(1, st.cols - 1), 1.3);
    if (st.ptr.on) d += 0.9 * Math.max(0, 1 - Math.hypot(cx - st.ptr.x, cy - st.ptr.y) / 170);
    return Math.min(1.4, d);
  }

  function plotCell(st, p, pen, col, row) {
    const i = row * st.cols + col, pick = EX.rng(300 + st.sheet * 53 + i * 29);
    if (pen === 0) { st.dcell[i] = plotDisorder(st, p, col, row); st.skip[i] = pick() < 0.09 + 0.2 * Math.min(1, st.dcell[i]) || i === (st.sheet * 5 + 9) % (st.cols * PLOT.rows) ? 1 : 0; } else pick();
    const d = st.dcell[i];
    if (pen === 2) { if (st.skip[i]) plotSpiral(st, p, col, row, d); return; }
    if (st.skip[i] || (pen === 1 && pick() < 0.56)) return;
    const r = plotQuad(st, col, row, d), q = st.q, horiz = ((col + row) & 1) !== pen, n = pen ? Math.max(3, p.lines >> 1) : p.lines, tw = Math.min(1, d * 1.1) * (0.3 + 0.7 * r());
    const ax = q[0], ay = q[1], bx = horiz ? q[6] : q[2], by = horiz ? q[7] : q[3], cx = horiz ? q[2] : q[6], cy = horiz ? q[3] : q[7], dx = q[4], dy = q[5];
    for (let j = 0; j < n && j < 32; j++) {
      const u = j / (n - 1), v = EX.lerp(u, 1 - u, tw), x0 = EX.lerp(ax, bx, u), y0 = EX.lerp(ay, by, u), x1 = EX.lerp(cx, dx, v), y1 = EX.lerp(cy, dy, v);
      if (j & 1) plotPush(st, x1, y1, x0, y0); else plotPush(st, x0, y0, x1, y1);
    }
  }

  function plotUnit(st, p) {
    const C = st.cols * PLOT.rows, u = st.unit++; st.n = 0; st.k = 0;
    if (u === 0) { st.pen = 0; plotLabel(st, p); return true; }
    if (u > 3 * C) return false;
    const pen = Math.floor((u - 1) / C), i = (u - 1) % C, row = Math.floor(i / st.cols), q = i % st.cols;
    st.pen = pen; plotCell(st, p, pen, row & 1 ? st.cols - 1 - q : q, row);
    return true;
  }

  function plotSheet(st, n) {
    st.sheet = n; st.unit = 0; st.n = 0; st.k = 0; st.done = false; st.down = false; st.hold = 0.4;
    st.ig.clearRect(0, 0, W, H);
  }

  function plotTravel(st, budget, p) {
    const o = st.k * 4, s = st.strokes, dx = s[o] - st.px, dy = s[o + 1] - st.py, d = Math.hypot(dx, dy), vt = p.speed * 2.5;
    if (d <= vt * budget) { st.px = s[o]; st.py = s[o + 1]; st.down = true; st.s = 0; st.hold = d > 0.5 ? 0.006 : 0.015; return budget - d / vt; }
    st.px += dx / d * vt * budget; st.py += dy / d * vt * budget;
    return 0;
  }

  function plotDraw(st, budget, p) {
    const o = st.k * 4, s = st.strokes, x0 = s[o], y0 = s[o + 1], x1 = s[o + 2], y1 = s[o + 3], len = Math.hypot(x1 - x0, y1 - y0) || 0.001, from = st.s, g = st.ig;
    for (let i = 0; i < 16 && budget > 0 && st.s < len; i++) {
      const h = Math.min(budget, 1 / 240), v = p.speed * Math.min(1, 0.3 + Math.min(st.s, len - st.s) / PLOT.ramp);
      st.s = Math.min(len, st.s + v * h); budget -= h;
    }
    st.px = EX.lerp(x0, x1, st.s / len); st.py = EX.lerp(y0, y1, st.s / len);
    g.strokeStyle = PLOT.pens[st.pen]; g.beginPath(); g.moveTo(EX.lerp(x0, x1, from / len), EX.lerp(y0, y1, from / len)); g.lineTo(st.px, st.py); g.stroke();
    if (st.s >= len) { st.k++; st.down = false; st.hold = 0.005; }
    return budget;
  }

  function plotStep(st, dt, p) {
    let budget = dt;
    for (let guard = 0; guard < 64 && budget > 1e-5; guard++) {
      if (st.hold > 0) { const u = Math.min(st.hold, budget); st.hold -= u; budget -= u; continue; }
      if (st.done) { plotSheet(st, st.sheet + 1); continue; }
      if (st.k >= st.n) { if (!plotUnit(st, p)) { st.done = true; st.hold = PLOT.rest; } continue; }
      budget = st.down ? plotDraw(st, budget, p) : plotTravel(st, budget, p);
    }
  }

  function plotShow(g, st) {
    const x = Math.round(st.px), y = st.py, lift = st.down ? 0 : 3;
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(st.paper, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.93; g.drawImage(st.ink, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = 'rgba(40,38,48,.05)'; g.fillRect(x - 8, 0, 16, H);
    g.fillStyle = 'rgba(40,38,48,.18)'; g.fillRect(x - 8, 0, 1, H); g.fillRect(x + 7, 0, 1, H);
    g.fillStyle = 'rgba(20,18,26,.22)'; g.fillRect(x - 8 + lift, y - 22 + lift, 18, 15);
    g.fillStyle = '#2c2a33'; g.fillRect(x - 9, y - 24 - lift, 18, 15);
    g.fillStyle = PLOT.pens[st.pen]; g.fillRect(x - 2.5, y - 9 - lift, 5, 7);
    g.beginPath(); g.moveTo(x - 2.5, y - 2 - lift); g.lineTo(x + 2.5, y - 2 - lift); g.lineTo(x, y - lift); g.fill();
  }

  function plotPaper() {
    const c = canvas2d(W, H), g = ctx2d(c);
    g.fillStyle = PLOT.paper; g.fillRect(0, 0, W, H);
    speckle(g, W, H, 7000, 21, '110,96,74', 0.08); speckle(g, W, H, 4000, 22, '255,255,255', 0.4);
    g.fillStyle = 'rgba(90,80,64,.5)';
    for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(14, 20 + i * 29, 3.2, 0, 7); g.arc(W - 14, 20 + i * 29, 3.2, 0, 7); g.fill(); }
    return c;
  }

  EX.add({
    cat: 'style', id: 'style-digital-plotter', title: 'Plotter art: woven grid from order to disorder', aka: 'first generation 1962 to the 1970s in Germany, the United States, France and the United Kingdom, named algorists in 1995, revived with pen plotters since the 2000s; computer art, algorithmic drawing, generative art', tool: 'Canvas 2D (stroke queue with pen-up travel, speed ramps, persistent ink layer)', runs: 'CPU',
    notice: 'The algorists wrote a rule with controlled chance and let a computer-driven pen plotter draw it: one line width, ink on paper, tone only from hatching, and a grid of units in which each unit is a variant. The practice began in the 1960s in Germany, the United States, France and the United Kingdom. Here the rule is a square hatched between two of its edges, and disorder grows from left to right until the squares tilt, drop and twist into fans; the pen draws one stroke at a time with a ramp at each end, travels with the pen up, and finishes black before the blue cross-hatching and the red spirals in the open units. Hold the pointer over the sheet to add disorder ahead of the pen; click to feed a new sheet.',
    use: 'generative posters and covers, data-driven patterns, pen plotter files, title sequences that draw themselves line by line',
    params: [
      { key: 'speed', label: 'Pen speed', min: 600, max: 8000, step: 100, value: 4000, unit: ' px/s' },
      { key: 'disorder', label: 'Disorder', min: 0, max: 1, step: 0.05, value: 0.7 },
      { key: 'lines', label: 'Hatch lines per unit', min: 6, max: 24, step: 1, value: 14 },
      { key: 'cols', label: 'Columns', min: 4, max: 9, step: 1, value: 7, restart: true },
    ],
    prompt: 'STYLE RECIPE, generative plotter art in the manner of the algorists. Palette: paper #F4F0E6, black pen #1A1A1A, blue pen #1F3A93, red pen #C0392B. Line: one continuous vector line of one width, no fills, no variable width; tone comes only from hatching. Composition: a grid of {cols} columns by 3 rows of square units on a sheet with open margins, a base line with tick marks and a seven-segment program number drawn by the same pen. Rule: each unit is a square hatched with {lines} straight lines from one edge to the opposite edge, alternating vertical and horizontal like a weave; a disorder value that rises from 0 at the left to {disorder} at the right jitters the corners, tilts and drops the square and twists the hatching until the lines cross; chance leaves some units open. Second pen: blue cross-hatching at half the line count on about 4 of 10 units. Third pen: a red square spiral in each open unit. Motion rules: the pen draws one stroke at a time at {speed} with a slow start and stop on every stroke and a short pause at every corner, hatches back and forth, travels with the pen up and leaves no mark, and finishes one pen color before the next. Ink never fades or erases; when a sheet is done, hold, then feed fresh paper and repeat the rule with only the disorder changed. No instant fills, no fades, no blur.',
    setup(stage, L) {
      const g = ctx2d(stage), ink = canvas2d(W, H), ig = ctx2d(ink), cols = L.p.cols, C = cols * PLOT.rows;
      const st = { paper: plotPaper(), ink, ig, cols, sheet: 0, unit: 0, n: 0, k: 0, s: 0, pen: 0, px: PLOT.x0, py: PLOT.y0 + PLOT.h + 12, down: false, done: false, hold: 0, strokes: new Float32Array(PLOT.cap * 4), q: new Float32Array(8), dcell: new Float32Array(C), skip: new Uint8Array(C), ptr: { x: 0, y: 0, on: false } };
      ig.lineWidth = 1.15; ig.lineCap = 'round';
      track(stage, st.ptr, () => plotSheet(st, st.sheet + 1));
      for (let i = 0; i < PLOT.warm; i++) plotStep(st, 1 / 60, L.p);
      return (t, dt) => { plotStep(st, dt, L.p); plotShow(g, st); };
    },
  });
})();
