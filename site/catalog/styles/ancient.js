/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Art style cards for the ancient world: a cave painting herd by lamp light, Greek Geometric bands on a turning vase, and a Roman mosaic floor laid tile by tile.
(function () {
  const W = 640, H = 360, NODASH = [];
  const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctx2d = c => /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const track = stage => {
    const p = { x: W / 2, y: H / 2, on: false, moved: false };
    stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); p.x = (e.clientX - r.left) * stage.width / r.width; p.y = (e.clientY - r.top) * stage.height / r.height; p.on = true; p.moved = true; });
    stage.addEventListener('pointerleave', () => { p.on = false; });
    return p;
  };
  const softDot = (rgb, size) => {
    const c = canvas2d(size, size), g = ctx2d(c), h = size / 2, gr = g.createRadialGradient(h, h, 0, h, h, h);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.5, `rgba(${rgb},.8)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, size, size); return c;
  };
  const poly = (g, a) => { g.beginPath(); g.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); g.closePath(); g.fill(); };

  const CAVE = { red: '#A0402A', ochre: '#C99A3B', brown: '#6B4226', black: '#1E1B1A', coal: '#3A3836', wall: '#E4D9C3', poses: 3 };
  const BEASTS = {
    horse: {
      back: [[-48, -8], [-40, -20], [-10, -16], [18, -24], [34, -40], [44, -50], [52, -46], [62, -30]],
      belly: [[62, -30], [57, -25], [48, -30], [40, -20], [34, 2], [24, 14], [-5, 22], [-30, 14], [-46, 6], [-48, -8]],
      extra: [[[-48, -8], [-56, 2], [-58, 18]], [[44, -50], [46, -59], [49, -49]]],
      mane: [[18, -25], [34, -42], [44, -52]], front: [22, 12], hind: [-34, 10], leg: 17, field: CAVE.ochre, line: CAVE.black,
    },
    bull: {
      back: [[-52, -10], [-46, -22], [-12, -21], [18, -30], [38, -29], [48, -31], [58, -22], [66, -6]],
      belly: [[66, -6], [60, 1], [50, -6], [44, 10], [34, 26], [-4, 31], [-32, 20], [-51, 6], [-52, -10]],
      extra: [[[48, -31], [50, -45], [63, -51]], [[53, -29], [61, -41], [73, -43]], [[-52, -10], [-60, 4], [-58, 22]]],
      mane: [[42, -22], [54, -18], [61, -8]], front: [27, 24], hind: [-37, 17], leg: 21, field: null, line: CAVE.black,
    },
    stag: {
      back: [[-44, -10], [-38, -18], [-8, -16], [16, -20], [30, -40], [38, -56], [46, -56], [55, -46]],
      belly: [[55, -46], [49, -43], [41, -45], [35, -28], [29, 0], [20, 10], [-6, 12], [-28, 8], [-42, 2], [-44, -10]],
      extra: [[[38, -56], [30, -74], [20, -92]], [[30, -74], [38, -84]], [[26, -82], [16, -80]], [[41, -56], [41, -78], [35, -98]], [[41, -78], [49, -88]], [[-44, -10], [-50, -4]]],
      mane: null, front: [22, 8], hind: [-32, 6], leg: 23, field: CAVE.red, line: CAVE.brown,
    },
    bison: {
      back: [[-46, -4], [-42, -16], [-12, -20], [14, -40], [32, -36], [44, -22], [52, -8], [54, 6]],
      belly: [[54, 6], [48, 10], [42, 4], [38, 18], [30, 22], [-4, 16], [-28, 10], [-44, 4], [-46, -4]],
      extra: [[[44, -22], [52, -30], [50, -39]], [[-46, -4], [-54, -10], [-58, -2]]],
      mane: [[10, -34], [28, -32], [40, -20]], front: [30, 20], hind: [-32, 9], leg: 13, field: CAVE.brown, line: CAVE.black,
    },
  };
  /** @type {[string, number, number, number, number][]} */
  const HERD = [['bull', 255, 192, 1.7, 1], ['horse', 470, 208, 0.85, 1], ['stag', 108, 152, 0.9, 1], ['horse', 345, 268, 0.9, 1], ['bison', 585, 296, 0.9, -1], ['horse', 560, 128, 0.72, 1], ['horse', 165, 300, 0.8, 1], ['horse', 335, 98, 0.6, 1], ['bison', 58, 252, 0.75, 1]];
  const STROKES = /** @type {Record<string, { pts: number[][], len: number, w: number }[]>} */ ({});
  const lineLen = pts => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; };
  for (const k of Object.keys(BEASTS)) {
    const b = BEASTS[k];
    STROKES[k] = [{ pts: b.back, len: lineLen(b.back), w: 3.3 }, { pts: b.belly, len: lineLen(b.belly), w: 2.8 }].concat(b.extra.map(e => ({ pts: e, len: lineLen(e), w: 2.5 })));
  }

  function trace(g, pts, cont) {
    const n = pts.length;
    if (cont) g.lineTo(pts[0][0], pts[0][1]); else g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    g.lineTo(pts[n - 1][0], pts[n - 1][1]);
  }

  function beastField(b, s) {
    const c = canvas2d(Math.ceil(170 * s), Math.ceil(160 * s)), g = ctx2d(c);
    g.scale(s, s); g.translate(80, 110);
    if (b.field) { g.filter = `blur(${(5 * s).toFixed(1)}px)`; g.fillStyle = b.field; g.globalAlpha = 0.85; g.beginPath(); trace(g, b.back, false); trace(g, b.belly, true); g.fill(); }
    if (b.mane) { g.filter = `blur(${(1.8 * s).toFixed(1)}px)`; g.globalAlpha = 0.9; g.strokeStyle = CAVE.black; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); trace(g, b.mane, false); g.stroke(); }
    return c;
  }

  function caveHerd(n) {
    const herd = [];
    for (let i = 0; i < n && i < HERD.length; i++) {
      const h = HERD[i];
      herd.push({ kind: h[0], x: h[1], y: h[2], s: h[3], dir: h[4], i, start: (i - 3) * 3.2, period: 40 + i * 2.5, field: beastField(BEASTS[h[0]], h[3]) });
    }
    return herd;
  }

  function caveSprites() {
    const hand = canvas2d(90, 100), g = ctx2d(hand);
    g.filter = 'blur(8px)'; g.fillStyle = CAVE.red; g.globalAlpha = 0.8; g.beginPath(); g.ellipse(45, 50, 30, 34, 0, 0, 7); g.fill();
    g.filter = 'blur(0.8px)'; g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineWidth = 6.5;
    g.beginPath(); g.ellipse(45, 64, 13, 15, 0, 0, 7); g.fill();
    for (const [x, y] of [[21, 46], [32, 24], [43, 17], [54, 21], [64, 32]]) { g.beginPath(); g.moveTo(45 + (x - 45) * 0.35, 58); g.lineTo(x, y); g.stroke(); }
    return { hand, red: softDot('160,64,42', 12), black: softDot('30,27,26', 12) };
  }

  function handStroke(g, s, p) {
    if (p <= 0) return;
    const q = EX.clamp01(p + 0.07 * Math.sin(p * 11) * (1 - p));
    g.setLineDash(p < 1 ? [s.len * 1.1 * q + 0.01, 9999] : NODASH); g.lineWidth = s.w; g.beginPath(); trace(g, s.pts, false); g.stroke();
  }

  function legPath(g, ax, ay, len, a1, a2, gap) {
    const kx = ax + len * Math.sin(a1), ky = ay + len * Math.cos(a1), hx = kx + len * Math.sin(a1 + a2), hy = ky + len * Math.cos(a1 + a2);
    g.beginPath(); g.moveTo(ax + gap * Math.sin(a1), ay + gap * Math.cos(a1)); g.lineTo(kx, ky); g.lineTo(hx, hy); g.lineTo(hx + 2.5, hy + 1); g.stroke();
  }

  function drawLegs(g, b, pose, p, alpha) {
    if (p <= 0) return;
    const ph = pose / CAVE.poses * 6.2832;
    g.setLineDash(p < 1 ? [b.leg * 2.3 * p + 0.01, 9999] : NODASH);
    for (let k = 0; k < 4; k++) {
      const far = k & 1, hind = k > 1, an = hind ? b.hind : b.front, w = ph + k * 1.9;
      const a1 = (hind ? -0.3 : 0.15) + 0.55 * Math.sin(w), a2 = hind ? 0.5 + 0.25 * Math.cos(w) : -0.35 - 0.3 * Math.cos(w);
      g.globalAlpha = alpha * (far ? 0.7 : 1); g.lineWidth = far ? 2 : 2.9;
      legPath(g, an[0] + (far ? 6 : 0), an[1] - (far ? 2 : 0), b.leg * (far ? 0.92 : 1), a1, a2, far ? 5 : 0);
    }
  }

  function drawBeast(g, a, t, hold) {
    const life = t - a.start; if (life < 0) return;
    const b = BEASTS[a.kind], st = STROKES[a.kind], u = life % a.period, cyc = Math.floor(life / a.period);
    const out = 1 - EX.seg(u, a.period - 3, a.period), tick = Math.floor(u * hold), pose = tick % CAVE.poses;
    const x = a.x + ((cyc * 3 + a.i) % 5 - 2) * 12 * Math.min(1, cyc) + a.dir * tick / hold * 1.1, y = a.y + 9 * Math.sin(x * 0.021 + a.i);
    g.save(); g.translate(x, y); g.scale(a.dir * a.s, a.s);
    g.globalAlpha = out * EX.seg(u, 0, 2.4) * 0.9; g.drawImage(a.field, -80, -110, 170, 160);
    g.strokeStyle = b.line; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let k = 0; k < 2; k++) {
      g.globalAlpha = out * (k ? 0.4 : 0.92); g.translate(k * 0.9, k * 0.7);
      for (let i = 0; i < st.length; i++) handStroke(g, st[i], EX.seg(u, 1.4 + i * 0.7, 2.5 + i * 0.7));
    }
    const lp = EX.seg(u, 2.8, 4.4);
    drawLegs(g, b, pose, lp, out * 0.9);
    if (lp >= 1) drawLegs(g, b, (pose + 1) % CAVE.poses, 1, out * 0.24);
    g.setLineDash(NODASH); g.restore();
  }

  function drawSigns(g, sp, t) {
    for (let k = 0; k < 7; k++) { g.globalAlpha = 0.9 * EX.seg(t, 1 + k * 0.45, 1.2 + k * 0.45); g.drawImage(sp.red, 409 + k * 14, 311 - k * 1.5); }
    for (let k = 0; k < 5; k++) { g.globalAlpha = 0.85 * EX.seg(t, 12 + k * 0.5, 12.2 + k * 0.5); g.drawImage(sp.black, 205 + k * 13, 43 + k * 1.5); }
    g.strokeStyle = CAVE.coal; g.lineWidth = 3; g.lineCap = 'round'; g.globalAlpha = 0.85;
    for (let k = 0; k < 4; k++) {
      const q = EX.seg(t, 20 + k * 0.4, 20.3 + k * 0.4); if (q <= 0) continue;
      g.beginPath(); g.moveTo(452 + k * 9, 66 + k); g.lineTo(453 + k * 9, 66 + k + 17 * q); g.stroke();
    }
    g.globalAlpha = 0.8 * EX.seg(t, 6, 9); g.drawImage(sp.hand, 4, 12);
  }

  function lampStep(lp, ptr, t, dt) {
    lp.k += ((ptr.on ? 1 : 0) - lp.k) * Math.min(1, dt * 4);
    const ax = 320 + 215 * Math.sin(t * 0.23 + 0.5) + 45 * Math.sin(t * 0.61), ay = 185 + 75 * Math.sin(t * 0.37 + 2.1);
    lp.x = EX.lerp(ax, ptr.x, lp.k); lp.y = EX.lerp(ay, ptr.y, lp.k);
  }

  function flatWall(g, paint, lp, rad, fl) {
    g.globalCompositeOperation = 'source-over'; g.fillStyle = CAVE.wall; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'multiply'; g.drawImage(paint, 0, 0);
    const gr = g.createRadialGradient(lp.x, lp.y, 0, lp.x, lp.y, rad * 1.5), v = Math.round(255 * fl);
    gr.addColorStop(0, `rgb(${v},${Math.round(v * 0.8)},${Math.round(v * 0.55)})`); gr.addColorStop(1, '#0a0705');
    g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  }

  const CAVE_FS = `uniform sampler2D uPaint; uniform vec2 uLamp; uniform float uRad, uFlick;
float hgt(vec2 p){return fbm(p*vec2(2.1,2.9)+vec2(3.1,7.7))+.11*fbm(p*13.+1.7)+.02*vnoise(p*95.);}
void main(){
  vec2 p=vUv*uRes/uRes.y; float e=1.2/uRes.y, h=hgt(p);
  vec2 d=vec2(hgt(p+vec2(e,0.))-h,hgt(p+vec2(0.,e))-h)/e;
  vec3 n=normalize(vec3(-d*.17,1.));
  vec3 l=vec3(uLamp/uRes.y-p,.3);
  float diff=max(dot(n,normalize(l)),0.), pool=exp(-pow(length(l.xy)/(uRad/uRes.y),2.)*1.15);
  vec3 wall=mix(vec3(.6,.49,.38),vec3(.894,.851,.765),smoothstep(.22,.68,h));
  wall=mix(wall,vec3(.8,.62,.36),.4*smoothstep(.48,.75,fbm(p*5.+9.)));
  wall*=.8+.2*smoothstep(.2,.6,fbm(p*40.));
  vec3 pc=texture(uPaint,vUv).rgb; float amt=1.-dot(pc,vec3(.333));
  float grip=smoothstep(.3,.62,fbm(p*70.)*.9+amt*.8);
  vec3 col=wall*mix(vec3(1.),pc,grip*.95);
  col*=vec3(1.,.8,.55)*diff*pool*uFlick*1.75+vec3(.055,.043,.036);
  o=vec4(pow(col,vec3(.85)),1.);
}`;

  EX.add({
    cat: 'style', id: 'style-ancient-cave', title: 'Cave painting: a herd by lamp light',
    aka: 'Paleolithic parietal art, about 36,000 to 15,000 years ago, caves of France such as Lascaux and Chauvet; Upper Paleolithic wall painting',
    tool: 'Canvas 2D paint layer + GLSL rock wall (procedural relief lit by a moving point light)', runs: 'GPU',
    notice: 'Large animals in profile, painted with mineral reds, yellows and charcoal on bare rock, with no ground line, no frame and no landscape: the cave art of Ice Age Europe, about 36,000 to 15,000 years ago. Each animal builds in the order of the painters, first a soft sprayed field, then the contour drawn as slow hand strokes. The legs swap between three held poses, and a flickering lamp that follows your pointer reveals and hides the herd.',
    use: 'title sequences and brand films that need a hand-made, primal look; documentary openers; reveal-by-light transitions',
    params: [
      { key: 'lamp', label: 'Lamp pool', min: 90, max: 300, step: 10, value: 240, unit: ' px' },
      { key: 'flicker', label: 'Flicker', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'hold', label: 'Pose swaps per second', min: 2, max: 12, step: 1, value: 6 },
      { key: 'herd', label: 'Herd size', min: 3, max: 9, step: 1, value: 7, restart: true },
    ],
    prompt: "STYLE RECIPE, Paleolithic cave painting. Palette: haematite red #A0402A, goethite yellow #C99A3B, dark brown #6B4226, manganese black #1E1B1A, charcoal #3A3836, calcite wall #E4D9C3. Shapes: {herd} animals in profile (horse, aurochs, stag, bison), each with one strong contour for the back, hindquarters and belly and with horns seen from the front; rows of dots and short sticks as signs. Texture: pigment that catches on the high points of rough rock, soft grainy edges, no clean vector lines. Composition: no ground line, no frame, no landscape; the figures float, differ much in scale and overlap; a gap separates a far leg from the body. Motion: build each animal in the painters' order, a sprayed field that fades in, then contour strokes drawn by hand with small speed changes; swap three held leg poses {hold} times per second and never morph them; light the wall with one warm lamp pool {lamp} wide with irregular flicker {flicker}, which reveals and hides the figures. Forbidden: horizon, cast shadows, perspective camera moves.",
    setup(stage, L) {
      const g = ctx2d(stage), gl = EX.G.gl, paint = canvas2d(W, H), pg = ctx2d(paint), ptr = track(stage);
      const herd = caveHerd(L.p.herd), sp = caveSprites(), lamp = { x: W / 2, y: H / 2, k: 0 };
      const prog = gl ? EX.G.prog(CAVE_FS) : null, tex = gl ? gl.createTexture() : null;
      if (gl) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }
      return (t, dt) => {
        const p = L.p; lampStep(lamp, ptr, t, dt);
        pg.globalAlpha = 1; pg.fillStyle = '#fff'; pg.fillRect(0, 0, W, H);
        drawSigns(pg, sp, t);
        for (let i = 0; i < herd.length; i++) drawBeast(pg, herd[i], t, p.hold);
        const fl = 1 - p.flicker * (0.3 * EX.noise(t * 6.5, 3.1) + 0.22 * EX.noise(Math.floor(t * 13) * 1.7, 9.4));
        if (!gl) { flatWall(g, paint, lamp, p.lamp, fl); return; }
        gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paint); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        EX.G.draw(prog, null, { uPaint: tex, uLamp: [lamp.x, H - lamp.y], uRad: p.lamp, uFlick: fl }, W, H); EX.G.copy(g, W, H);
      };
    },
  });

  const GEO = { clay: [0xE3, 0xB7, 0x78], clay2: [0xC9, 0x8A, 0x4B], slip: '#2A1B12' };
  const GEO_BANDS = [
    { kind: 'rays', y: 330, h: 30, sep: 318, dir: 1, k: 1 }, { kind: 'circles', y: 288, h: 30, sep: 276, dir: -1, k: 0.7 },
    { kind: 'lozenge', y: 248, h: 28, sep: 236, dir: 1, k: 1.3 }, { kind: 'frieze', y: 114, h: 122, sep: 102, dir: 1, k: 1 },
    { kind: 'meander', y: 58, h: 44, sep: 46, dir: -1, k: 0.8 }, { kind: 'teeth', y: 24, h: 22, sep: 12, dir: 1, k: 1.2 },
    { kind: 'rim', y: 0, h: 12, sep: -1, dir: 1, k: 1 },
  ];
  const TORSO = [-14, -86, 14, -86, 0, -44], DRIVER = [-12, -90, 12, -90, 0, -56], SPEAR = [19, -116, 16.5, -108, 21.5, -108];
  const HORSE_BODY = [-34, -55, -10, -51, 14, -51, 30, -57, 35, -44, 20, -40, 0, -46, -20, -41, -37, -42];
  const HORSE_NECK = [22, -55, 35, -50, 47, -79, 38, -85], HORSE_HEAD = [38, -85, 46, -87, 59, -70, 55, -66, 44, -76], HORSE_EAR = [40, -85, 43, -94, 46, -86];
  const DEER_NECK = [24, -55, 35, -48, 51, -22, 44, -20], DEER_HEAD = [44, -21, 51, -23, 59, -8, 54, -5];

  function geoClay() {
    const c = canvas2d(W, H), g = ctx2d(c), im = g.createImageData(W, H), d = im.data, r = EX.rng(11), cs = new Float32Array(W), sn = new Float32Array(W);
    for (let x = 0; x < W; x++) { cs[x] = 4 + 1.3 * Math.cos(x / W * 6.2832); sn[x] = 4 + 1.3 * Math.sin(x / W * 6.2832); }
    for (let y = 0; y < H; y++) {
      const row = EX.noise(y * 0.7, 3.3) - 0.5;
      for (let x = 0; x < W; x++) {
        const k = EX.clamp01((EX.noise(cs[x], sn[x], y * 0.011) - 0.3) * 1.5 + row * 0.5 + (r() - 0.5) * 0.14), i = (y * W + x) * 4;
        d[i] = EX.lerp(GEO.clay[0], GEO.clay2[0], k); d[i + 1] = EX.lerp(GEO.clay[1], GEO.clay2[1], k); d[i + 2] = EX.lerp(GEO.clay[2], GEO.clay2[2], k); d[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0); return c;
  }

  function geoSlipTex() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(23);
    for (let i = 0; i < 280; i++) { const w = 80 + r() * 420; g.fillStyle = `rgba(74,46,28,${(r() * 0.5).toFixed(3)})`; g.fillRect(r() * W - w / 2, r() * H, w, 1 + r() * 2.5); }
    for (let i = 0; i < 5; i++) {
      const x = r() * W, y = r() * H, R = 40 + r() * 70, gr = g.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, 'rgba(142,58,31,.6)'); gr.addColorStop(1, 'rgba(142,58,31,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R);
    }
    const gloss = g.createLinearGradient(150, 0, 300, 0);
    gloss.addColorStop(0, 'rgba(255,236,200,0)'); gloss.addColorStop(0.5, 'rgba(255,236,200,.17)'); gloss.addColorStop(1, 'rgba(255,236,200,0)');
    g.fillStyle = gloss; g.fillRect(150, 0, 150, H);
    return c;
  }

  function geoWearTex() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(31);
    for (let i = 0; i < 3200; i++) { g.fillStyle = `rgba(0,0,0,${(0.3 + r() * 0.7).toFixed(2)})`; g.fillRect(r() * W, r() * H, 0.6 + r() * 1.8, 0.6 + r() * 1.4); }
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(0,0,0,${(0.2 + r() * 0.5).toFixed(2)})`; g.fillRect(r() * W, r() * H, 6 + r() * 40, 0.8); }
    return c;
  }

  function geoShade() {
    const c = canvas2d(W, H), g = ctx2d(c), gr = g.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0, 'rgba(34,14,4,.55)'); gr.addColorStop(0.2, 'rgba(34,14,4,0)'); gr.addColorStop(0.8, 'rgba(34,14,4,0)'); gr.addColorStop(1, 'rgba(34,14,4,.55)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H); return c;
  }

  function geoStrip(kind, h) {
    const c = canvas2d(W, h), g = ctx2d(c), m = h / 2;
    g.fillStyle = g.strokeStyle = GEO.slip;
    if (kind === 'rim') g.fillRect(0, 0, W, h);
    for (let x = 0; x < W && kind === 'rays'; x += 32) poly(g, [x + 2, h, x + 30, h, x + 16, 1]);
    for (let x = 0; x < W && kind === 'teeth'; x += 16) poly(g, [x, 0, x + 16, 0, x + 8, h - 3]);
    for (let x = 16; x < W && kind === 'lozenge'; x += 32) {
      g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 16, m); g.lineTo(x, m - 11); g.lineTo(x + 16, m); g.lineTo(x, m + 11); g.closePath(); g.stroke();
      poly(g, [x - 7, m, x, m - 5, x + 7, m, x, m + 5]);
    }
    for (let x = 20; x < W && kind === 'circles'; x += 40) {
      g.lineWidth = 2;
      for (const q of [11.5, 6.5]) { g.beginPath(); g.arc(x, m, q, 0, 7); g.stroke(); }
      g.beginPath(); g.arc(x, m, 2.4, 0, 7); g.fill();
      g.beginPath(); g.moveTo(x + 8, m - 8.3); g.lineTo(x + 32, m + 8.3); g.stroke();
    }
    return c;
  }

  function geoZig(g, x, y0, y1) { g.lineWidth = 1.8; g.beginPath(); g.moveTo(x - 3, y0); for (let y = y0 + 5, k = 1; y <= y1; y += 5, k++) g.lineTo(x + (k & 1 ? 3 : -3), y); g.stroke(); }
  function geoLoz(g, x, y, r) { g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y - r * 1.3); g.lineTo(x + r, y); g.lineTo(x, y + r * 1.3); g.lineTo(x - r, y); g.closePath(); g.stroke(); g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); }
  function geoRosette(g, x, y) { for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(x + 7 * Math.cos(k * 0.7854), y + 7 * Math.sin(k * 0.7854), 1.7, 0, 7); g.fill(); } g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
  function geoChev(g, x, y) { g.lineWidth = 1.8; g.beginPath(); for (let k = 0; k < 3; k++) { const q = y + k * 5; g.moveTo(x - 12, q); g.lineTo(x - 6, q - 6); g.lineTo(x, q); g.lineTo(x + 6, q - 6); g.lineTo(x + 12, q); } g.stroke(); }
  function geoBird(g, x, y) {
    poly(g, [x - 9, y - 11, x + 6, y - 13, x - 1, y - 4]);
    g.lineWidth = 2; g.beginPath(); g.moveTo(x + 5, y - 12); g.lineTo(x + 8, y - 21); g.lineTo(x + 13, y - 19); g.stroke();
    g.lineWidth = 1.3; g.beginPath(); g.moveTo(x - 2, y - 6); g.lineTo(x - 2, y); g.moveTo(x + 1, y - 7); g.lineTo(x + 1, y); g.stroke();
  }

  function geoFillers(g, r, kind, n, x, w, fill) {
    const c = x + w / 2, on = () => r() < fill;
    if (kind === 'warrior' || kind === 'shield') {
      if (on()) { if (n % 3 === 0) geoZig(g, x, 10, 114); else if (n % 3 === 1) for (let k = 0; k < 6; k++) geoLoz(g, x, 20 + k * 17, 3.4); else { geoZig(g, x, 34, 90); geoRosette(g, x, 18); geoRosette(g, x, 106); } }
      return;
    }
    if (on()) geoBird(g, c + (kind === 'chariot' ? 44 : 0) - 2, 120);
    if (kind === 'chariot') {
      if (on()) geoZig(g, x + 8, 10, 114);
      if (on()) geoLoz(g, x + 100, 22, 4.5);
      if (on()) geoRosette(g, x + 28, 20);
      if (on()) geoChev(g, x + 130, 28);
      if (on()) geoRosette(g, x + 96, 62);
      return;
    }
    if (on()) geoChev(g, c - 6, kind === 'deer' ? 30 : 46);
    if (on()) geoRosette(g, c - 30, kind === 'deer' ? 44 : 26);
    if (on()) geoLoz(g, c + (kind === 'deer' ? 22 : 8), kind === 'deer' ? 50 : 20, 4.5);
    if (on()) geoZig(g, x + 2, 12, 62);
    if (kind === 'deer' && on()) { geoRosette(g, c + 40, 22); geoBird(g, c - 4, 60); }
  }

  function geoFrieze(fill) {
    const figs = [], c = canvas2d(1012, 122), g = ctx2d(c), r = EX.rng(41);
    g.fillStyle = g.strokeStyle = GEO.slip; g.lineJoin = 'miter';
    let x = 0;
    for (const [kind, w, n] of /** @type {[string, number, number][]} */ ([['chariot', 196, 1], ['warrior', 56, 4], ['horse', 108, 2], ['shield', 56, 3], ['deer', 104, 2]])) {
      for (let i = 0; i < n; i++) { geoFillers(g, r, kind, figs.length, x, w, fill); figs.push({ kind, x: x + w / 2 }); x += w; }
    }
    return { figs, strip: c, w: x };
  }

  function geoLeg(g, x, y, a, len, w) {
    const kx = x + len * Math.sin(a), ky = y + len * Math.cos(a), b = a * 0.35, fx = kx + len * Math.sin(b), fy = ky + len * Math.cos(b);
    g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(kx, ky); g.stroke();
    g.lineWidth = w * 0.62; g.beginPath(); g.moveTo(kx, ky); g.lineTo(fx, fy); g.lineTo(fx + w * 0.9, fy); g.stroke();
  }

  function geoHead(g, y) {
    g.beginPath(); g.ellipse(1, y, 5, 6.5, 0, 0, 7); g.fill(); g.beginPath(); g.arc(6.5, y + 1, 2.2, 0, 7); g.fill(); g.fillRect(-1.5, y + 5, 3, 7);
  }

  function geoWarrior(g, sw, shield) {
    g.lineCap = 'round'; geoLeg(g, 0, -46, 0.3 * sw, 23, 7.5); geoLeg(g, 0, -46, -0.3 * sw, 23, 7.5);
    poly(g, TORSO); geoHead(g, -97); poly(g, SPEAR);
    g.lineCap = 'butt'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(13, -85); g.lineTo(19, -70); g.moveTo(19, -110); g.lineTo(19, -26); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.arc(-3, -99, 9, 3.3, 5.5); g.stroke();
    if (shield) { g.beginPath(); g.arc(-3, -64, 15, 0, 7); g.fill(); return; }
    g.lineWidth = 2.2; g.beginPath(); g.moveTo(-13, -85); g.lineTo(-19, -68); g.lineTo(-14, -56); g.stroke();
  }

  function geoHorse(g, sw, graze) {
    g.lineCap = 'round';
    geoLeg(g, 27, -44, 0.28 * sw, 22, 5); geoLeg(g, 31, -44, -0.28 * sw, 22, 5); geoLeg(g, -30, -44, -0.28 * sw, 22, 5.5); geoLeg(g, -26, -44, 0.28 * sw, 22, 5.5);
    poly(g, HORSE_BODY); poly(g, graze ? DEER_NECK : HORSE_NECK); poly(g, graze ? DEER_HEAD : HORSE_HEAD);
    g.lineWidth = 3; g.beginPath(); g.moveTo(-35, -53); g.quadraticCurveTo(-47, -46, -43, -18); g.stroke();
    if (!graze) { poly(g, HORSE_EAR); return; }
    g.lineCap = 'butt'; g.lineWidth = 2; g.beginPath(); g.moveTo(47, -24); g.lineTo(55, -36); g.lineTo(48, -42); g.lineTo(56, -50); g.moveTo(51, -30); g.lineTo(61, -34); g.stroke();
  }

  function geoChariot(g, turn) {
    g.lineCap = 'butt'; g.lineWidth = 3; g.beginPath(); g.arc(0, -17, 15.5, 0, 7);
    for (let k = 0; k < 2; k++) { const a = turn * 0.7854 + k * 1.5708, cx = 15 * Math.cos(a), cy = 15 * Math.sin(a); g.moveTo(-cx, -17 - cy); g.lineTo(cx, -17 + cy); }
    g.stroke();
    g.lineWidth = 4; g.beginPath(); g.moveTo(-20, -36); g.lineTo(22, -36); g.stroke();
    g.lineWidth = 2.2; g.beginPath(); g.moveTo(-19, -36); g.lineTo(-19, -53); g.lineTo(-10, -53); g.moveTo(21, -36); g.lineTo(21, -57); g.moveTo(22, -40); g.lineTo(54, -47); g.stroke();
    g.fillRect(-3.5, -58, 7, 22); poly(g, DRIVER); geoHead(g, -101);
    g.lineWidth = 2; g.beginPath(); g.moveTo(11, -88); g.lineTo(27, -75); g.stroke();
    g.lineWidth = 1.4; g.beginPath(); g.moveTo(27, -75); g.lineTo(134, -78); g.stroke();
  }

  function geoFigures(g, fr, off, ground, beat) {
    const bi = Math.floor(beat), snap = EX.clamp01((beat - bi) / 0.16);
    for (let i = 0; i < fr.figs.length; i++) {
      const f = fr.figs[i]; let x = (((f.x + off) % fr.w) + fr.w) % fr.w;
      if (x > fr.w - 140) x -= fr.w;
      if (x > W + 140) continue;
      const sw = ((bi + i) & 1 ? 1 : -1) * (2 * snap - 1);
      g.save(); g.translate(x, ground);
      if (f.kind === 'warrior' || f.kind === 'shield') geoWarrior(g, sw, f.kind === 'shield');
      else if (f.kind === 'chariot') { g.translate(-44, 0); geoChariot(g, bi + snap); g.translate(88, 0); geoHorse(g, sw, false); }
      else geoHorse(g, f.kind === 'deer' ? sw * 0.3 : sw, f.kind === 'deer');
      g.restore();
    }
  }

  function geoMeander(g, y, off, pr) {
    const x0 = ((off % 40) + 40) % 40 - 80, yB = y + 7, yF = yB + 10, yD = yF + 10, yH = yD + 10;
    g.lineWidth = 5; g.lineJoin = 'miter'; g.lineCap = 'butt'; g.setLineDash(pr < 1 ? [pr * 3040 + 0.01, 99999] : NODASH);
    g.beginPath(); g.moveTo(x0, yH);
    for (let k = 0; k < 19; k++) {
      const x = x0 + k * 40;
      g.lineTo(x, yB); g.lineTo(x + 30, yB); g.lineTo(x + 30, yD); g.lineTo(x + 20, yD); g.lineTo(x + 20, yF); g.lineTo(x + 10, yF); g.lineTo(x + 10, yH); g.lineTo(x + 40, yH);
    }
    g.stroke(); g.setLineDash(NODASH);
  }

  function wrapDraw(g, img, off, y) {
    const w = img.width; let x = ((off % w) + w) % w - w;
    for (let k = 0; k < 3 && x < W; k++, x += w) g.drawImage(img, x, y);
  }

  function geoBand(g, b, i, t, st, beat) {
    const pr = EX.seg(t, i * 0.32, i * 0.32 + 0.9); if (pr <= 0) return;
    const off = st.off * b.k * b.dir;
    g.save();
    if (pr < 1 && b.kind !== 'meander') { g.beginPath(); g.rect(0, b.sep >= 0 ? b.sep : b.y, W * pr, H); g.clip(); }
    for (let k = 0; k < 3 && b.sep >= 0; k++) g.fillRect(0, b.sep + 2.2 + k * 3, W, 1.6);
    if (b.kind === 'meander') geoMeander(g, b.y, off, pr);
    else if (b.kind === 'frieze') { wrapDraw(g, st.frieze.strip, off, b.y); geoFigures(g, st.frieze, off, b.y + b.h, beat); }
    else wrapDraw(g, st.strips[b.kind], off, b.y);
    g.restore();
  }

  EX.add({
    cat: 'style', id: 'style-ancient-geometric', title: 'Greek Geometric pottery: bands on a turning vase',
    aka: 'Geometric period, about 900 to 700 BC, Athens and Attica; meander or key pattern, silhouette figure style',
    tool: 'Canvas 2D (baked band strips, hinge-joint cut-outs, slip and clay textures)', runs: 'CPU',
    notice: 'Vases covered from foot to rim with bands of abstract pattern in dark slip on pale clay, with the meander in the main band and stiff silhouette people and horses built from triangles and lines: Athens, about 900 to 700 BC. The bands paint on from foot to rim, the meander draws as one continuous path, and every band then scrolls at constant speed like a vase on the wheel. The figures step on a strict beat as rigid cut-outs; move the pointer left or right to spin the vase.',
    use: 'looping borders and lower thirds, pattern-led idents, packaging and title cards that need rhythm without depth',
    params: [
      { key: 'turn', label: 'Turn speed', min: 0, max: 120, step: 5, value: 35, unit: ' px/s' },
      { key: 'beat', label: 'Beat', min: 40, max: 180, step: 5, value: 96, unit: ' bpm' },
      { key: 'fill', label: 'Filling ornament', min: 0, max: 1, step: 0.05, value: 0.85, restart: true },
      { key: 'wear', label: 'Slip wear', min: 0, max: 1, step: 0.05, value: 0.35 },
    ],
    prompt: 'STYLE RECIPE, Greek Geometric pottery. Palette: pale buff clay #E3B778, orange clay #C98A4B, dark slip #2A1B12, thin brown slip #4A2E1C, over-fired red-brown slip #8E3A1F. Shapes: meander, dog-tooth triangles, lozenge chain, concentric circles joined by tangents, rays at the foot; figures are solid silhouettes with a triangle torso, an oval head with a blob nose and long thighs and calves; horses have long thin bodies. Texture: glossy slip with brush streaks on wheel-turned clay, worn off by {wear}. Composition: horizontal bands from foot to rim divided by triple lines, the meander in the most important band and one figure frieze; figures never overlap, and filling ornaments (zigzag columns, lozenges, dot rosettes, birds) occupy the gaps at density {fill}. Motion: paint the bands on from foot to rim, draw the meander as one continuous path with right-angle turns, then scroll every band at a constant {turn}, with adjacent bands at different speeds or directions; figures are rigid cut-outs with hinge joints that step at {beat}, and the same figure repeats with a fixed offset. Forbidden: overlap, depth, gradients inside the pattern, organic curves, bounce or elastic easing, empty areas.',
    setup(stage, L) {
      const g = ctx2d(stage), slip = canvas2d(W, H), sg = ctx2d(slip), ptr = track(stage);
      const clay = geoClay(), slipTex = geoSlipTex(), wearTex = geoWearTex(), shade = geoShade();
      const st = { off: 0, spin: 1, frieze: geoFrieze(L.p.fill), strips: { rays: geoStrip('rays', 30), circles: geoStrip('circles', 30), lozenge: geoStrip('lozenge', 28), teeth: geoStrip('teeth', 22), rim: geoStrip('rim', 12) } };
      return (t, dt) => {
        const p = L.p;
        st.spin += ((ptr.on ? (ptr.x / W - 0.5) * 5 : 1) - st.spin) * Math.min(1, dt * 3); st.off += p.turn * st.spin * dt;
        wrapDraw(g, clay, st.off, 0);
        sg.globalCompositeOperation = 'source-over'; sg.globalAlpha = 1; sg.clearRect(0, 0, W, H); sg.fillStyle = sg.strokeStyle = GEO.slip;
        for (let i = 0; i < GEO_BANDS.length; i++) geoBand(sg, GEO_BANDS[i], i, t, st, t * p.beat / 60);
        sg.globalCompositeOperation = 'source-atop'; sg.drawImage(slipTex, 0, 0);
        sg.globalCompositeOperation = 'destination-out'; sg.globalAlpha = p.wear; wrapDraw(sg, wearTex, st.off, 0);
        g.drawImage(slip, 0, 0); g.drawImage(shade, 0, 0);
      };
    },
  });

  const MOS = { pal: ['#1E1E1E', '#EFE9DC', '#A6452E', '#D2A44A', '#5E7A8C', '#3F7F5F', '#C9793A'], joint: '#8b816f', bed: '#a59c8a', guide: 'rgba(166,69,46,.8)', fd: 10, build: 7 };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const WAVE = ['00001100', '00111110', '01110010', '11100110', '11110000'];
  const tint = (hex, f) => { const n = parseInt(hex.slice(1), 16); return `rgb(${Math.min(255, Math.round((n >> 16) * f))},${Math.min(255, Math.round((n >> 8 & 255) * f))},${Math.min(255, Math.round((n & 255) * f))})`; };

  function mosGrid(ts) {
    const C = Math.ceil(W / ts), R = Math.ceil(H / ts), N = C * R, r = EX.rng(77), tc = canvas2d(W, H);
    const m = { ts, C, R, N, cx: (C - 1) / 2, cy: (R - 1) / 2, er: Math.floor((R - 2 * MOS.fd) * 0.43), px: 0, rl: 0, spin: 0, g: ctx2d(tc), tc, cur: new Uint8Array(N).fill(255), laid: new Uint8Array(N), layAt: new Float32Array(N), tone: new Uint8Array(N), jit: new Float32Array(N * 8), dol: new Float32Array(12), fills: [] };
    m.px = m.er + (m.cx - MOS.fd - m.er) / 2 + 0.5; m.rl = m.er * 0.5;
    for (let i = 0; i < N; i++) m.tone[i] = Math.floor(r() * 4);
    for (let i = 0; i < N * 8; i++) m.jit[i] = (r() - 0.5) * 0.15 * ts;
    for (let k = 0; k < 28; k++) m.fills.push(tint(MOS.pal[k >> 2], 0.86 + 0.07 * (k & 3)));
    return m;
  }

  function mosPose(m, sa) {
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1, th = j ? sa + Math.PI : -sa, cs = Math.cos(th), sn = Math.sin(th), k = j * 6;
      m.dol[k] = side * m.px + m.rl * cs; m.dol[k + 1] = m.rl * sn; m.dol[k + 2] = -side * sn; m.dol[k + 3] = side * cs; m.dol[k + 4] = -cs; m.dol[k + 5] = -sn;
    }
  }

  const mosAlong = (m, c, r, d) => r === d ? c : c === m.C - 1 - d ? m.C + r : r === m.R - 1 - d ? 2 * m.C + m.R - c : 2 * m.C + 2 * m.R - r;

  function mosFrame(m, c, r, d, step) {
    if (d === 0 || d === 6 || d === 9) return 0;
    if (d === 7) return 1;
    const s = mosAlong(m, c, r, d);
    if (d === 8) return ((s + (step >> 2)) >> 1) & 1 ? 2 : 3;
    return WAVE[d - 1].charCodeAt((((s - (step >> 1)) % 8) + 8) % 8) === 49 ? 0 : 1;
  }

  function mosEmblem(m, dx, dy, rad) {
    const er = m.er, ang = Math.atan2(dy, dx) + Math.PI;
    if (rad > er - 1.2) return 0;
    if (rad > er - 3.2) return Math.floor(ang * 16 / Math.PI + 0.001) & 1 ? 4 : 1;
    if (rad > er - 4.2) return 0;
    if (rad < 1.6) return 3;
    if (rad < 2.8) return 0;
    const rh = (er - 7) / 3, ring = Math.min(2, Math.floor((rad - 2.8) / rh)), f = (rad - 2.8) / rh - ring;
    const v = ang * 6 / Math.PI + ring * 0.5 + rad * 0.09 - m.spin * 0.125, fv = v - Math.floor(v);
    return fv < 0.92 - 0.8 * f ? (ring === 1 ? 2 : 0) : 1;
  }

  function mosDolphin(u, v, c, r) {
    if (u < -20 || u > 10 || v < -7 || v > 26) return -1;
    const vb = v - 0.03 * u * u + 0.8, w = u > -7 && u < 7 ? 2.3 * Math.pow(Math.sin(Math.PI * (u + 7) / 14), 0.55) : 0;
    if (Math.abs(u - 4.6) < 0.75 && Math.abs(vb + 0.3) < 0.75) return 1;
    if (u > -4.5 && u < 3 && Math.abs(vb - 0.9) < 0.6) return 1;
    if (Math.abs(vb) < w) return 0;
    if (u >= 6.3 && u < 9 && Math.abs(vb - 0.3) < 0.7) return 0;
    if (u < -6 && u > -9 && Math.abs(vb) < 0.5 + (-6 - u) * 1.1) return 0;
    if (u > -1.5 && u < 2.5 && vb < 0 && vb > -w - 2.6 + Math.abs(u - 1) * 1.3) return 0;
    if (u > 1.5 && u < 3.8 && vb > 0 && vb < w + 1.4 - Math.abs(u - 2.6) * 1.1) return 0;
    if (u < -9.2 && Math.abs(v - 0.067 * u * u + 3.8) < 1.7 && BAYER[(c & 3) + (r & 3) * 4] < (u + 20) * 0.8) return 4;
    return -1;
  }

  function mosField(m, c, r, dx, dy) {
    const sc = m.er / 17;
    for (let j = 0; j < 2; j++) {
      const k = j * 6, X = dx - m.dol[k], Y = dy - m.dol[k + 1];
      const q = mosDolphin((X * m.dol[k + 2] + Y * m.dol[k + 3]) / sc, (X * m.dol[k + 4] + Y * m.dol[k + 5]) / sc, c, r);
      if (q >= 0) return q;
    }
    const q = Math.abs(Math.abs(dx) - (m.cx - MOS.fd - 4)) + Math.abs(Math.abs(dy) - (m.cy - MOS.fd - 4));
    return q < 0.6 ? 6 : q < 2.6 ? 5 : 1;
  }

  function mosTile(m, i, step) {
    const c = i % m.C, r = (i / m.C) | 0, d = Math.min(c, r, m.C - 1 - c, m.R - 1 - r);
    if (d < MOS.fd) return mosFrame(m, c, r, d, step);
    const dx = c - m.cx, dy = r - m.cy, rad = Math.hypot(dx, dy);
    return rad <= m.er ? mosEmblem(m, dx, dy, rad) : mosField(m, c, r, dx, dy);
  }

  function mosSchedule(m) {
    mosPose(m, 0);
    const per = 2 * (m.C + m.R);
    for (let i = 0; i < m.N; i++) {
      const c = i % m.C, r = (i / m.C) | 0, d = Math.min(c, r, m.C - 1 - c, m.R - 1 - r);
      if (d < MOS.fd) { m.layAt[i] = 0.2 + mosAlong(m, c, r, d) / per * 1.9 + d * 0.06; continue; }
      if (Math.hypot(c - m.cx, r - m.cy) <= m.er) { m.layAt[i] = MOS.build - 0.4; continue; }
      if (mosTile(m, i, 0) === 1) { m.layAt[i] = 2.4 + (r - MOS.fd) / (m.R - 2 * MOS.fd) * 3.6 + c / m.C * 0.4; continue; }
      const edge = mosTile(m, i - 1, 0) === 1 || mosTile(m, i + 1, 0) === 1 || mosTile(m, i - m.C, 0) === 1 || mosTile(m, i + m.C, 0) === 1;
      m.layAt[i] = 1 + c / m.C * 0.9 + (edge ? 0 : 0.45);
    }
  }

  function mosSet(m, i, idx) {
    const g = m.g, ts = m.ts, x = (i % m.C) * ts, y = ((i / m.C) | 0) * ts, j = m.jit, k = i * 8, a = 0.5, b = ts - 0.5;
    g.fillStyle = MOS.joint; g.fillRect(x, y, ts, ts);
    g.fillStyle = m.fills[idx * 4 + m.tone[i]];
    g.beginPath(); g.moveTo(x + a + j[k], y + a + j[k + 1]); g.lineTo(x + b + j[k + 2], y + a + j[k + 3]); g.lineTo(x + b + j[k + 4], y + b + j[k + 5]); g.lineTo(x + a + j[k + 6], y + b + j[k + 7]); g.fill();
    m.cur[i] = idx;
  }

  function mosStep(m, t, step, redraw) {
    for (let i = 0; i < m.N; i++) {
      if (!m.laid[i]) { if (t >= m.layAt[i]) { m.laid[i] = 1; mosSet(m, i, mosTile(m, i, step)); } }
      else if (redraw) { const k = mosTile(m, i, step); if (k !== m.cur[i]) mosSet(m, i, k); }
    }
  }

  function mosLift(m, ptr, t, rad) {
    const pc = Math.floor(ptr.x / m.ts), pr = Math.floor(ptr.y / m.ts), n = Math.min(8, Math.ceil(rad));
    for (let r = pr - n; r <= pr + n; r++) {
      for (let c = pc - n; c <= pc + n; c++) {
        const q = Math.hypot(c - pc, r - pr), i = r * m.C + c;
        if (q > rad || c < 0 || r < 0 || c >= m.C || r >= m.R || !m.laid[i]) continue;
        m.laid[i] = 0; m.cur[i] = 255; m.layAt[i] = t + 0.45 + q * 0.09; m.g.clearRect(c * m.ts, r * m.ts, m.ts, m.ts);
      }
    }
  }

  function mosBed() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(5);
    g.fillStyle = MOS.bed; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 6000; i++) { g.fillStyle = r() < 0.5 ? `rgba(60,50,38,${(r() * 0.16).toFixed(3)})` : `rgba(240,232,214,${(r() * 0.14).toFixed(3)})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r()); }
    g.strokeStyle = 'rgba(70,60,46,.1)'; g.lineWidth = 5;
    for (let i = 0; i < 40; i++) { const a = r() * 6.28; g.beginPath(); g.arc(r() * W, r() * H, 30 + r() * 60, a, a + 0.9); g.stroke(); }
    return c;
  }

  function mosOverlay() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(9), gr = g.createRadialGradient(W / 2, H / 2, 150, W / 2, H / 2, 400);
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? `rgba(20,16,10,${(r() * 0.1).toFixed(3)})` : `rgba(255,250,236,${(r() * 0.1).toFixed(3)})`; g.fillRect(r() * W, r() * H, 1, 1); }
    gr.addColorStop(0, 'rgba(24,16,8,0)'); gr.addColorStop(1, 'rgba(24,16,8,.42)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    return c;
  }

  function mosGuides(g, m, p) {
    if (p <= 0) return;
    const ts = m.ts, f = MOS.fd * ts, cx = (m.cx + 0.5) * ts, cy = (m.cy + 0.5) * ts, R = m.er * ts, q = m.rl * ts;
    g.strokeStyle = MOS.guide; g.lineWidth = 1.3; g.setLineDash(p < 1 ? [p * 1500 + 0.01, 99999] : NODASH);
    g.beginPath(); g.rect(f, f, m.C * ts - 2 * f, m.R * ts - 2 * f); g.moveTo(cx + R, cy); g.arc(cx, cy, R, 0, 6.2832);
    g.moveTo(f, cy); g.lineTo(m.C * ts - f, cy); g.moveTo(cx, f); g.lineTo(cx, m.R * ts - f);
    for (let s = -1; s <= 1; s += 2) { const x = cx + s * m.px * ts; g.moveTo(x + q, cy); g.arc(x, cy, q, 0, 6.2832); }
    g.stroke(); g.setLineDash(NODASH);
  }

  EX.add({
    cat: 'style', id: 'style-ancient-mosaic', title: 'Roman mosaic: a floor laid tile by tile',
    aka: 'Opus tessellatum, about 200 BC to AD 500, Roman Empire from Italy to North Africa and Syria; black-and-white style, tesserae',
    tool: 'Canvas 2D (tile grid state, per-tile pattern functions, ordered dithering)', runs: 'CPU',
    notice: 'Floors made from small cubes of stone, glass and brick set in mortar, with a central panel inside nested borders and flat black silhouettes with white inner lines: the Roman Empire, about 200 BC to AD 500. The floor builds in the order of the craft: guide lines, the borders, the contour of each figure, the background in straight courses, and the central panel last. Every move is one whole tile per step and tones change by dithering; the pointer lifts tiles, which are then laid again.',
    use: 'pixel-honest reveals, logo builds from tiles, looping frame borders, transitions that step and never blur',
    params: [
      { key: 'tile', label: 'Tessera size', min: 5, max: 8, step: 1, value: 5, unit: ' px', restart: true },
      { key: 'rate', label: 'Step rate', min: 2, max: 12, step: 1, value: 6, unit: ' steps/s' },
      { key: 'swim', label: 'Swim speed', min: 0, max: 2, step: 0.1, value: 1 },
      { key: 'lift', label: 'Pointer lift radius', min: 2, max: 8, step: 1, value: 4, unit: ' tiles' },
    ],
    prompt: 'STYLE RECIPE, Roman mosaic. Palette: black stone #1E1E1E, white limestone #EFE9DC, red brick #A6452E, yellow stone #D2A44A, blue-grey stone #5E7A8C, green glass #3F7F5F, orange glass #C9793A. Shapes: square tesserae {tile} wide with visible mortar joints; a wave border and a two-colour band around the frame; a round central panel with a dentil ring and curved triangles that swirl around a rosette; dolphins as flat black silhouettes with white inner lines. Texture: matte stone, each tile slightly irregular in shape and tone, stepped edges. Composition: straight-down view, the central panel in plain white tesserae inside nested borders, symmetric about the centre. Motion: quantise everything to one tessera at {rate}; lay the floor in craft order (guide lines, borders around the frame, figure contours, background in straight courses with a short stagger per tile, central panel last as one inserted piece); the borders travel around the frame at constant speed, the swirl turns in steps, and the dolphins swim in circles at speed {swim} and leave a dithered wake; tiles within {lift} of the pointer lift and are laid again. Forbidden: perspective, soft shadows, smooth colour blends, sub-tile motion.',
    setup(stage, L) {
      const g = ctx2d(stage), m = mosGrid(L.p.tile), bed = mosBed(), ov = mosOverlay(), ptr = track(stage), st = { step: -1 };
      mosSchedule(m);
      return t => {
        const p = L.p, step = Math.floor(t * p.rate), redraw = step !== st.step;
        if (redraw) { st.step = step; m.spin = Math.floor(Math.max(0, t - MOS.build) * p.rate); mosPose(m, m.spin * 0.085 * p.swim); }
        if (ptr.on && ptr.moved) mosLift(m, ptr, t, p.lift);
        ptr.moved = false;
        mosStep(m, t, step, redraw);
        g.drawImage(bed, 0, 0); mosGuides(g, m, EX.seg(t, 0, 1.1)); g.drawImage(m.tc, 0, 0); g.drawImage(ov, 0, 0);
      };
    },
  });
})();
