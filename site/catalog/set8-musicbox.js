/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// A lamp-lit open music box you crank by hand: pinned brass drum, ringing steel comb and a spinning dancer (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  /** '#rrggbb' and alpha to an rgba() string. */
  const rgba = (hex, a) => 'rgba(' + parseInt(hex.slice(1, 3), 16) + ',' + parseInt(hex.slice(3, 5), 16) + ',' + parseInt(hex.slice(5, 7), 16) + ',' + a + ')';
  /** Closed polygon path from a flat [x0, y0, x1, y1, ...] list. */
  const poly = (c, p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
  /** Wavy wood-grain lines: they run along (ux, uy) for len and are spread across (vx, vy) over wid. */
  const grain = (c, ox, oy, ux, uy, vx, vy, len, wid, n, col, a) => {
    c.strokeStyle = col; c.lineWidth = 0.7;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n * wid;
      c.globalAlpha = a * (0.3 + 0.7 * EX.noise(i * 0.71, 3.1));
      c.beginPath();
      for (let s = 0; s <= len; s += 6) {
        const w = (EX.noise(s * 0.015, i * 0.37) - 0.5) * 7, x = ox + ux * s + vx * (t + w), y = oy + uy * s + vy * (t + w);
        if (s) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.stroke();
    }
    c.globalAlpha = 1;
  };
  /** Small soft glow sprite in one color, drawn with 'lighter'. */
  const glowSprite = (hex) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 48;
    const c = cv.getContext('2d'), gr = c.createRadialGradient(24, 24, 0, 24, 24, 24);
    gr.addColorStop(0, rgba(C.cream, 0.95)); gr.addColorStop(0.25, rgba(hex, 0.6)); gr.addColorStop(1, rgba(hex, 0));
    c.fillStyle = gr; c.fillRect(0, 0, 48, 48);
    return cv;
  };

  EX.add({
    cat: 'play', id: 'w4musicbox-crank', title: 'Hand-cranked music box', aka: 'wind-up ballerina box, pinned cylinder, steel comb, clockwork automaton',
    tool: 'Canvas 2D + oblique projection + damped oscillators', runs: 'CPU',
    notice: 'An open music box sits under a lamp: a brass drum full of pins turns, and each pin bends one tooth of the steel comb and lets it go, so the tooth rings with a fading wobble and a shimmer while a tiny dancer spins in front of the mirror. Everything is driven by the crank, so the drum, the notes and the dancer all follow how fast it turns. Drag in circles around the crank handle on the right, tap or swipe across the comb teeth to pluck them, and tap the dancer for a pirouette.',
    use: 'toy and product showcases, cozy holiday scenes, storybook props, mechanical explainers',
    params: [
      { key: 'speed', label: 'Spring speed', min: 0, max: 30, step: 1, value: 8, unit: ' rpm' },
      { key: 'pins', label: 'Pins per turn', min: 8, max: 48, step: 1, value: 28 },
      { key: 'teeth', label: 'Comb teeth', min: 8, max: 22, step: 1, value: 15 },
      { key: 'ring', label: 'Ring time', min: 0.2, max: 3, step: 0.1, value: 1.2, unit: ' s' },
    ],
    prompt: 'An open wooden music box on a lamp-lit table seen at a three-quarter angle, a brass pinned drum with {pins} pins per turn plucking a steel comb with {teeth} teeth, each tooth flicking and ringing for {ring} with a cyan shimmer and drifting note sparks, the spring turning the drum at {speed}, a side crank the viewer drags to speed it up, a tiny ballerina spinning on a brass platform in front of the oval mirror in the lid, red velvet inside, warm wallpaper and wood grain, Canvas 2D.',
    controls: [{ label: 'Wind up', fn: L => L.wind && L.wind() }, { label: 'New tune', fn: L => L.retune && L.retune() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const sc = stage.width / W;
      // Oblique projection: x right, y up, z into the box (drawn up and to the right).
      const OX = 280, OY = 332, KX = 0.42, KY = 0.5;
      const PX = (x, z) => OX + x + KX * z, PY = (y, z) => OY - y - KY * z;
      const CY = 66, CZ = 86, R = 19.5, X0 = -180, X1 = 40, AP = -0.1, LW = 0.45, MAXL = 6, TIPZ = 64.5, COMBY = 64;
      const CYS = PY(CY, CZ), EXT = R * Math.sqrt(1 + KY * KY);
      const HUBX = PX(192, 70), HUBY = PY(34, 70), CR = 40;
      const DX = PX(95, 68), DY = PY(64, 68);
      const MX = 413, MY = 124, MRX = 44, MRY = 50;
      const TY = 236;

      // ---------- static layer: wall, table, box, lid, mirror ----------
      const bg = document.createElement('canvas'); bg.width = stage.width; bg.height = stage.height;
      const b = bg.getContext('2d'); b.scale(sc, sc);
      b.fillStyle = C.navy; b.fillRect(0, 0, W, TY);
      let gr = b.createLinearGradient(0, 0, 0, TY); gr.addColorStop(0, rgba(C.bg, 0.6)); gr.addColorStop(1, rgba(C.bg, 0.1));
      b.fillStyle = gr; b.fillRect(0, 0, W, TY);
      b.fillStyle = rgba(C.cream, 0.025); for (let x = 0; x < W; x += 26) b.fillRect(x, 0, 13, TY);
      b.fillStyle = rgba(C.amber, 0.09);
      for (let row = 0, y = 16; y < TY - 14; y += 34, row++) for (let x = (row % 2) * 26 + 6; x < W; x += 52) { poly(b, [x, y - 5, x + 3.5, y, x, y + 5, x - 3.5, y]); b.fill(); }
      b.fillStyle = rgba(C.bg, 0.6); b.fillRect(0, TY - 10, W, 10);
      b.fillStyle = rgba(C.amber, 0.14); b.fillRect(0, TY - 10, W, 1.5);
      b.fillStyle = C.bg; b.fillRect(0, TY, W, H - TY);
      b.fillStyle = rgba(C.coral, 0.22); b.fillRect(0, TY, W, H - TY);
      b.fillStyle = rgba(C.amber, 0.1); b.fillRect(0, TY, W, H - TY);
      grain(b, 0, TY + 2, 1, 0, 0, 1, W, H - TY, 46, C.bg, 0.55);
      b.strokeStyle = rgba(C.bg, 0.6); b.lineWidth = 1.2;
      for (const y of [TY + 30, TY + 70, TY + 116]) { b.beginPath(); b.moveTo(0, y); b.lineTo(W, y); b.stroke(); }
      gr = b.createLinearGradient(0, TY, 0, H); gr.addColorStop(0, rgba(C.bg, 0.4)); gr.addColorStop(1, rgba(C.bg, 0));
      b.fillStyle = gr; b.fillRect(0, TY, W, H - TY);
      gr = b.createRadialGradient(110, 20, 10, 110, 20, 540); gr.addColorStop(0, rgba(C.amber, 0.32)); gr.addColorStop(0.45, rgba(C.amber, 0.08)); gr.addColorStop(1, rgba(C.amber, 0));
      b.fillStyle = gr; b.fillRect(0, 0, W, H);
      // box shadow on the table, thrown away from the lamp
      b.save(); b.filter = 'blur(12px)'; b.fillStyle = rgba(C.bg, 0.8);
      poly(b, [PX(-190, 0) + 24, PY(0, 0) + 5, PX(160, 0) + 44, PY(0, 0) + 5, PX(170, 140) + 50, PY(0, 140) - 2, PX(-180, 140) + 34, PY(0, 140) - 2]); b.fill(); b.restore();
      // lid, open past upright, with velvet, an inlaid rosette and an oval mirror
      const la = 102 * Math.PI / 180, LZ = 130 - 130 * Math.cos(la), LYY = 60 + 130 * Math.sin(la);
      const lid = [PX(-200, 130), PY(60, 130), PX(150, 130), PY(60, 130), PX(150, LZ), PY(LYY, LZ), PX(-200, LZ), PY(LYY, LZ)];
      const wood = (p, light) => {
        poly(b, p); b.fillStyle = C.bg; b.fill(); b.fillStyle = rgba(C.coral, 0.34); b.fill(); b.fillStyle = rgba(C.amber, 0.12 + light); b.fill();
      };
      poly(b, [lid[6], lid[7], lid[4], lid[5], lid[4] + 3, lid[5] - 7, lid[6] + 3, lid[7] - 7]); b.fillStyle = C.bg; b.fill(); b.fillStyle = rgba(C.amber, 0.4); b.fill();
      wood(lid, 0.04);
      b.save(); poly(b, lid); b.clip(); grain(b, lid[0], lid[1], 1, 0, 0.081, -0.997, 360, 141, 40, C.bg, 0.45); b.restore();
      const vel = [lid[0] + 13, lid[1] - 10, lid[2] - 13, lid[3] - 10, lid[4] - 12, lid[5] + 11, lid[6] + 12, lid[7] + 11];
      poly(b, vel); b.fillStyle = C.bg; b.fill(); b.fillStyle = rgba(C.coral, 0.3); b.fill(); b.fillStyle = rgba(C.violet, 0.1); b.fill();
      gr = b.createLinearGradient(140, 0, 500, 0); gr.addColorStop(0, rgba(C.amber, 0.12)); gr.addColorStop(1, rgba(C.bg, 0.35));
      b.fillStyle = gr; b.fill();
      b.strokeStyle = rgba(C.amber, 0.55); b.lineWidth = 1.2; b.stroke();
      b.save(); b.translate(262, 136); b.strokeStyle = rgba(C.amber, 0.4); b.lineWidth = 1;
      for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, r = k % 2 ? 18 : 34; b.beginPath(); b.moveTo(0, 0); b.lineTo(Math.cos(a) * r, Math.sin(a) * r); b.stroke(); }
      b.beginPath(); b.arc(0, 0, 10, 0, TAU); b.stroke(); b.beginPath(); b.arc(0, 0, 40, 0, TAU); b.globalAlpha = 0.5; b.stroke(); b.restore();
      gr = b.createLinearGradient(MX - MRX, MY - MRY, MX + MRX, MY + MRY); gr.addColorStop(0, rgba(C.cyan, 0.22)); gr.addColorStop(0.5, C.navy); gr.addColorStop(1, C.bg);
      b.beginPath(); b.ellipse(MX, MY, MRX, MRY, 0, 0, TAU); b.fillStyle = gr; b.fill();
      // box feet, front, side, top rim
      b.fillStyle = rgba(C.amber, 0.55);
      for (const [fx, fy] of [[88, 334], [422, 334], [478, 269]]) { b.beginPath(); b.ellipse(fx, fy, 7, 3.5, 0, 0, TAU); b.fill(); }
      const f0x = PX(-200, 0), f0y = PY(60, 0), f1x = PX(150, 0), f2y = PY(0, 0), s1x = PX(150, 130), s1y = PY(60, 130), s2y = PY(0, 130), bkx = PX(-200, 130);
      const front = [f0x, f0y, f1x, f0y, f1x, f2y, f0x, f2y];
      wood(front, 0.02);
      b.save(); poly(b, front); b.clip(); grain(b, f0x, f0y, 1, 0, 0, 1, 350, 60, 22, C.bg, 0.5);
      gr = b.createLinearGradient(f0x, 0, f1x, 0); gr.addColorStop(0, rgba(C.amber, 0.16)); gr.addColorStop(1, rgba(C.bg, 0.3)); b.fillStyle = gr; b.fillRect(f0x, f0y, 350, 60); b.restore();
      b.strokeStyle = rgba(C.amber, 0.45); b.lineWidth = 1; b.strokeRect(f0x + 8, f0y + 8, 334, 44);
      b.fillStyle = rgba(C.amber, 0.7); b.beginPath(); b.ellipse(255, 302, 7, 10, 0, 0, TAU); b.fill();
      b.fillStyle = C.bg; b.beginPath(); b.arc(255, 299, 2.3, 0, TAU); b.fill(); b.fillRect(254, 300, 2, 6);
      const side = [f1x, f0y, s1x, s1y, s1x, s2y, f1x, f2y];
      wood(side, 0);
      b.save(); poly(b, side); b.clip(); grain(b, f1x, f0y, 0.643, -0.766, 0, 1, 86, 60, 18, C.bg, 0.5);
      b.fillStyle = rgba(C.bg, 0.38); b.fillRect(f1x, s1y, 60, 130); b.restore();
      const top = [f0x, f0y, f1x, f0y, s1x, s1y, bkx, s1y];
      wood(top, 0.12);
      b.save(); poly(b, top); b.clip(); grain(b, f0x, f0y, 1, 0, 0.643, -0.766, 360, 86, 26, C.bg, 0.4); b.restore();
      // the open interior: velvet floor, back and left walls, brass bedplate
      const open = [PX(-192, 8), PY(60, 8), PX(142, 8), PY(60, 8), PX(142, 122), PY(60, 122), PX(-192, 122), PY(60, 122)];
      b.save(); poly(b, open); b.clip();
      b.fillStyle = C.bg; b.fillRect(0, 0, W, H); b.fillStyle = rgba(C.coral, 0.22); b.fillRect(0, 0, W, H);
      poly(b, [PX(-192, 122), PY(60, 122), PX(142, 122), PY(60, 122), PX(142, 122), PY(16, 122), PX(-192, 122), PY(16, 122)]);
      b.fillStyle = rgba(C.coral, 0.14); b.fill();
      poly(b, [PX(-192, 8), PY(60, 8), PX(-192, 122), PY(60, 122), PX(-192, 122), PY(16, 122), PX(-192, 8), PY(16, 8)]);
      b.fillStyle = rgba(C.bg, 0.5); b.fill();
      const bed = [PX(-190, 10), PY(54, 10), PX(58, 10), PY(54, 10), PX(58, 120), PY(54, 120), PX(-190, 120), PY(54, 120)];
      poly(b, bed); b.fillStyle = rgba(C.amber, 0.35); b.fill();
      gr = b.createLinearGradient(0, PY(54, 120), 0, PY(54, 10)); gr.addColorStop(0, rgba(C.bg, 0.4)); gr.addColorStop(1, rgba(C.cream, 0.08)); b.fillStyle = gr; b.fill();
      b.fillStyle = rgba(C.bg, 0.5);
      for (const [x, z] of [[-182, 112], [50, 112], [-182, 16], [50, 16]]) { b.beginPath(); b.arc(PX(x, z), PY(54, z), 2.4, 0, TAU); b.fill(); }
      gr = b.createLinearGradient(0, PY(60, 8) - 12, 0, PY(60, 8)); gr.addColorStop(0, rgba(C.bg, 0)); gr.addColorStop(1, rgba(C.bg, 0.6)); b.fillStyle = gr; b.fillRect(0, PY(60, 8) - 12, W, 12);
      b.restore();
      b.strokeStyle = rgba(C.amber, 0.4); b.lineWidth = 1.2;
      b.beginPath(); b.moveTo(f0x, f0y); b.lineTo(f1x, f0y); b.lineTo(s1x, s1y); b.stroke();
      // vignette
      gr = b.createRadialGradient(330, 190, 140, 330, 190, 430); gr.addColorStop(0, rgba(C.bg, 0)); gr.addColorStop(1, rgba(C.bg, 0.6));
      b.fillStyle = gr; b.fillRect(0, 0, W, H);

      // ---------- prepared paths and gradients ----------
      const capX = new Float32Array(24), capY = new Float32Array(24);
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; capX[i] = -KX * R * Math.cos(a); capY[i] = -R * Math.sin(a) + KY * R * Math.cos(a); }
      const band = new Path2D(), aTop = Math.PI - Math.atan(1 / KY), aBot = -Math.atan(1 / KY);
      for (let i = 0; i <= 12; i++) { const a = aTop + (aBot - aTop) * i / 12, x = PX(X0, CZ) - KX * R * Math.cos(a), y = CYS - R * Math.sin(a) + KY * R * Math.cos(a); if (i) band.lineTo(x, y); else band.moveTo(x, y); }
      for (let i = 0; i <= 12; i++) { const a = aBot + (aTop - TAU - aBot) * i / 12; band.lineTo(PX(X1, CZ) - KX * R * Math.cos(a), CYS - R * Math.sin(a) + KY * R * Math.cos(a)); }
      band.closePath();
      const brass = g.createLinearGradient(0, CYS - EXT, 0, CYS + EXT);
      brass.addColorStop(0, rgba(C.amber, 0.35)); brass.addColorStop(0.2, rgba(C.amber, 0.9)); brass.addColorStop(0.3, rgba(C.cream, 0.9));
      brass.addColorStop(0.4, rgba(C.amber, 0.85)); brass.addColorStop(0.78, rgba(C.amber, 0.42)); brass.addColorStop(1, rgba(C.amber, 0.15));
      const crankPath = new Path2D();
      for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, r = CR + 16, x = HUBX + 9 + KX * r * Math.sin(a), y = HUBY - r * Math.cos(a) - KY * r * Math.sin(a); if (i) crankPath.lineTo(x, y); else crankPath.moveTo(x, y); }
      const disc = g.createLinearGradient(DX - 26, 0, DX + 26, 0);
      disc.addColorStop(0, rgba(C.amber, 0.95)); disc.addColorStop(0.35, rgba(C.cream, 0.9)); disc.addColorStop(1, rgba(C.amber, 0.4));
      const ringG = g.createLinearGradient(MX - MRX, MY - MRY, MX + MRX, MY + MRY);
      ringG.addColorStop(0, rgba(C.cream, 0.9)); ringG.addColorStop(0.4, C.amber); ringG.addColorStop(1, rgba(C.amber, 0.4));
      const glows = [glowSprite(C.amber), glowSprite(C.cream), glowSprite(C.cyan)];
      const toneCol = [C.amber, C.cream, C.cyan];

      // ---------- state ----------
      const amp = new Float32Array(24), ph = new Float32Array(24), lift = new Float32Array(24);
      const MAXP = 160, pinT = new Int16Array(MAXP), pinA = new Float32Array(MAXP), pinPrev = new Float32Array(MAXP);
      let nPins = 0, seed = 3, tuneKey = -1;
      let th = 0, gam = 0, cv = 0, boost = 0, psi = 0, kick = 0, dragAcc = 0, mode = 0, lastA = 0, lastTooth = -1, idle = 0;
      const NS = 240, sx = new Float32Array(NS), sy = new Float32Array(NS), svx = new Float32Array(NS), svy = new Float32Array(NS), sl = new Float32Array(NS), sm = new Float32Array(NS), sc2 = new Uint8Array(NS);
      let sHead = 0;
      const NN = 24, nx = new Float32Array(NN), ny = new Float32Array(NN), nl = new Float32Array(NN), nm = new Float32Array(NN), nc = new Uint8Array(NN), nph = new Float32Array(NN);
      let nHead = 0;
      const ND = 50, dxs = new Float32Array(ND), dys = new Float32Array(ND), dph = new Float32Array(ND);
      const rr = EX.rng(11);
      for (let i = 0; i < ND; i++) { dxs[i] = rr() * 360; dys[i] = rr() * 230; dph[i] = rr() * TAU; }
      const wrap = w => w - TAU * Math.floor((w + Math.PI) / TAU);
      const nT = () => L.p.teeth | 0;
      const toothX = k => -176 + (k + 0.5) * 212 / nT();
      const baseZ = k => 22 + 22 * k / Math.max(1, nT() - 1);

      const retune = () => {
        const N = nT(), S = L.p.pins | 0, r = EX.rng(seed * 7919 + S * 31 + N);
        const steps = [-2, -1, 1, 2, -3, 3, 0, 4, -4, 1, -1];
        let note = Math.floor(N * 0.6);
        nPins = 0;
        const add = (k, a) => { if (nPins < MAXP) { pinT[nPins] = Math.max(0, Math.min(N - 1, k)); pinA[nPins] = a; pinPrev[nPins] = wrap(a - th - AP); nPins++; } };
        for (let i = 0; i < S; i++) {
          note += steps[Math.floor(r() * steps.length)];
          if (note < 2) note = 4 - note; if (note > N - 1) note = 2 * (N - 1) - note;
          const a = i / S * TAU;
          add(note, a);
          if (r() < 0.25) add(note - 2, a);
          if (i % 4 === 0 && r() < 0.7) add(Math.floor(r() * 3), a);
        }
        tuneKey = seed * 100000 + N * 1000 + S;
      };
      const emit = (k, strength) => {
        const N = nT(), z = TIPZ, x = PX(toothX(k), z), y = PY(COMBY, z), col = k < N / 3 ? 0 : k < 2 * N / 3 ? 1 : 2;
        const n = 3 + Math.round(4 * strength);
        for (let j = 0; j < n; j++) {
          const i = sHead; sHead = (sHead + 1) % NS;
          sx[i] = x + (Math.random() - 0.5) * 6; sy[i] = y; svx[i] = (Math.random() - 0.5) * 50; svy[i] = -30 - Math.random() * 60;
          sm[i] = sl[i] = (0.5 + Math.random() * 0.5) * (0.4 + L.p.ring * 0.6); sc2[i] = col;
        }
        if (Math.random() < 0.55) {
          const i = nHead; nHead = (nHead + 1) % NN;
          nx[i] = x; ny[i] = y - 6; nm[i] = nl[i] = 1.6 + L.p.ring * 0.6; nc[i] = col; nph[i] = Math.random() * TAU;
        }
      };
      const pluck = (k, strength) => { amp[k] = MAXL * strength; ph[k] = 0; emit(k, strength); };
      L.wind = () => { boost = 1; };
      L.retune = () => { seed++; retune(); };

      // ---------- pointer ----------
      const pos = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
      const angleAt = (mx, my) => { const dz = (mx - HUBX - 9) / KX, dy = -(my - HUBY) - KY * dz; return Math.atan2(dz, dy); };
      const toothAt = (mx, my) => {
        const N = nT(); let best = -1, bd = 15;
        for (let k = 0; k < N; k++) {
          const x = toothX(k), zb = baseZ(k), ax = PX(x, zb), ay = PY(COMBY, zb), bx = PX(x, TIPZ), by = PY(COMBY, TIPZ);
          const vx = bx - ax, vy = by - ay, u = Math.max(0, Math.min(1, ((mx - ax) * vx + (my - ay) * vy) / (vx * vx + vy * vy)));
          const dd = Math.hypot(mx - ax - u * vx, my - ay - u * vy);
          if (dd < bd) { bd = dd; best = k; }
        }
        return best;
      };
      stage.style.touchAction = 'none';
      stage.onpointerdown = e => {
        const [mx, my] = pos(e); idle = 0;
        if (Math.hypot(mx - HUBX - 9, (my - HUBY) * 0.7) < 66) { mode = 1; lastA = angleAt(mx, my); }
        else if (Math.abs(mx - DX) < 30 && my > DY - 105 && my < DY + 10) { kick += 14; emit(nT() - 1, 0.6); mode = 0; return; }
        else { mode = 2; lastTooth = toothAt(mx, my); if (lastTooth >= 0) pluck(lastTooth, 1.2); }
        stage.setPointerCapture(e.pointerId);
      };
      stage.onpointermove = e => {
        if (!mode) return;
        const [mx, my] = pos(e);
        if (mode === 1) { const a = angleAt(mx, my), da = wrap(a - lastA); lastA = a; gam += da; dragAcc += da; }
        else { const k = toothAt(mx, my); if (k >= 0 && k !== lastTooth) { pluck(k, 1); lastTooth = k; } }
      };
      stage.onpointerup = stage.onpointercancel = () => { mode = 0; };

      // ---------- dancer ----------
      const P3 = (x, y, z, c, s, sx0, flip, out, o) => { out[o] = sx0 + x * c + z * s; out[o + 1] = y; out[o + 2] = flip * (-x * s + z * c); };
      const pts = new Float32Array(30);
      const limb = (o0, o1, o2, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(pts[o0], pts[o0 + 1]); g.lineTo(pts[o1], pts[o1 + 1]); g.lineTo(pts[o2], pts[o2 + 1]); g.stroke(); };
      const drawDancer = (cx, cy, s, a, flip, alpha, rate) => {
        const c = Math.cos(a), sn = Math.sin(a);
        g.save(); g.translate(cx, cy); g.scale(s, s); g.globalAlpha = alpha; g.lineCap = 'round'; g.lineJoin = 'round';
        // 0 hip, 1 knee, 2 foot, 3 shoulder up, 4 elbow up, 5 hand up, 6 shoulder side, 7 elbow side, 8 hand side, 9 bun
        P3(1.5, -34, 0, c, sn, 0, flip, pts, 0); P3(11, -25, 1, c, sn, 0, flip, pts, 3); P3(1, -20, 1, c, sn, 0, flip, pts, 6);
        P3(4, -51, 0, c, sn, 0, flip, pts, 9); P3(8, -61, 1.5, c, sn, 0, flip, pts, 12); P3(1.5, -69, 1, c, sn, 0, flip, pts, 15);
        P3(-4, -51, 0, c, sn, 0, flip, pts, 18); P3(-13, -52, 2.5, c, sn, 0, flip, pts, 21); P3(-22, -55, 3, c, sn, 0, flip, pts, 24);
        P3(0, -60, -3.6, c, sn, 0, flip, pts, 27);
        const backUp = pts[14] < 0, backSide = pts[23] < 0;
        g.strokeStyle = C.cream;
        g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, -34); g.lineTo(0, -1); g.stroke();
        limb(0, 3, 6, 2.2);
        if (backUp) limb(9, 12, 15, 1.7);
        if (backSide) limb(18, 21, 24, 1.7);
        // tutu with rotating pleats
        g.fillStyle = rgba(C.coral, 0.85); g.beginPath(); g.ellipse(0, -34, 20, 5, 0, 0, TAU); g.fill();
        g.fillStyle = rgba(C.cream, 0.3); g.beginPath(); g.ellipse(0, -35.5, 15, 3.2, 0, 0, TAU); g.fill();
        g.strokeStyle = rgba(C.cream, 0.55); g.lineWidth = 0.8;
        for (let k = 0; k < 14; k++) {
          const bb = k / 14 * TAU + a * flip, cb = Math.cos(bb), sb = Math.sin(bb);
          if (sb < 0) continue;
          g.beginPath(); g.moveTo(6 * cb, -34 + 1.5 * sb); g.lineTo(20 * cb, -34 + 5 * sb); g.stroke();
        }
        if (Math.abs(rate) > 5) {
          g.strokeStyle = rgba(C.cream, Math.min(0.5, (Math.abs(rate) - 5) * 0.05)); g.lineWidth = 1;
          g.beginPath(); g.ellipse(0, -34, 26, 7, 0, 0.2, 2.6); g.stroke(); g.beginPath(); g.ellipse(0, -52, 24, 6, 0, 0.4, 2.4); g.stroke();
        }
        // bodice and head
        const hw = 2.8 + 2.4 * Math.abs(c);
        g.fillStyle = C.coral; poly(g, [-2.6, -34, 2.6, -34, hw, -50, -hw, -50]); g.fill();
        g.strokeStyle = C.cream; g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, -50); g.lineTo(0, -54); g.stroke();
        if (pts[29] < 0) { g.fillStyle = C.violet; g.beginPath(); g.arc(pts[27], -60, 2.6, 0, TAU); g.fill(); }
        g.fillStyle = C.cream; g.beginPath(); g.arc(0, -58.5, 4.3, 0, TAU); g.fill();
        if (pts[29] >= 0) { g.fillStyle = C.violet; g.beginPath(); g.arc(pts[27], -60, 2.6, 0, TAU); g.fill(); }
        g.strokeStyle = C.cream;
        if (!backUp) limb(9, 12, 15, 1.7);
        if (!backSide) limb(18, 21, 24, 1.7);
        g.restore();
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05), N = nT(), ring = L.p.ring;
        if (tuneKey !== seed * 100000 + N * 1000 + (L.p.pins | 0)) retune();
        // crank: the pointer turns it while dragging, otherwise the spring drives it
        if (mode === 1) { cv += (dragAcc / Math.max(d, 1e-3) - cv) * Math.min(1, d * 14); dragAcc = 0; }
        else {
          const target = L.p.speed / 60 * TAU * 3 * (1 + 3 * boost);
          cv += (target - cv) * (1 - Math.exp(-d * 1.6));
          gam += cv * d;
        }
        boost *= Math.exp(-d * 0.35);
        idle += d;
        th += cv / 3 * d;
        psi += (cv * 0.9 + kick) * d; kick *= Math.exp(-d * 1.4);
        // pins push teeth down, then let go
        for (let k = 0; k < N; k++) lift[k] = 0;
        for (let i = 0; i < nPins; i++) {
          const w = wrap(pinA[i] - th - AP), pv = pinPrev[i], k = pinT[i];
          if (w > 0 && w < LW) lift[k] = Math.max(lift[k], 1 - w / LW);
          if (((pv > 0 && w <= 0) || (pv < 0 && w >= 0)) && Math.abs(w - pv) < 1) pluck(k, 1);
          pinPrev[i] = w;
        }
        for (let k = 0; k < N; k++) { ph[k] += (30 + 34 * k / N) * d; amp[k] *= Math.exp(-d / ring); }

        g.setTransform(sc, 0, 0, sc, 0, 0);
        g.drawImage(bg, 0, 0, W, H);

        // dust in the lamp light
        g.fillStyle = C.cream;
        for (let i = 0; i < ND; i++) {
          const x = (dxs[i] + t * 6 + Math.sin(t * 0.3 + dph[i]) * 10) % 360, y = (dys[i] + Math.sin(t * 0.21 + dph[i] * 2) * 14 + 230) % 230;
          g.globalAlpha = 0.12 + 0.2 * (0.5 + 0.5 * Math.sin(t * 1.3 + dph[i])) * (1 - x / 360);
          g.fillRect(x, y, 1.6, 1.6);
        }
        g.globalAlpha = 1;

        // mirror: reflection of the dancer, sheen, brass ring
        g.save(); g.beginPath(); g.ellipse(MX, MY, MRX, MRY, 0, 0, TAU); g.clip();
        drawDancer(MX + 2, MY + 84, 1.1, psi, -1, 0.42, 0);
        g.fillStyle = rgba(C.cream, 0.07); poly(g, [MX - 30, MY + 60, MX - 6, MY + 60, MX + 26, MY - 60, MX + 2, MY - 60]); g.fill();
        poly(g, [MX + 2, MY + 60, MX + 10, MY + 60, MX + 42, MY - 60, MX + 34, MY - 60]); g.fill();
        g.restore();
        g.strokeStyle = ringG; g.lineWidth = 5; g.beginPath(); g.ellipse(MX, MY, MRX, MRY, 0, 0, TAU); g.stroke();

        // left bearing, drum, seams, right gear and bearing
        g.fillStyle = rgba(C.amber, 0.6);
        poly(g, [PX(-188, CZ - 12), PY(54, CZ - 12), PX(-188, CZ + 12), PY(54, CZ + 12), PX(-188, CZ + 5), PY(CY + 4, CZ + 5), PX(-188, CZ - 5), PY(CY + 4, CZ - 5)]); g.fill();
        g.fillStyle = C.bg; g.fill(band); g.fillStyle = brass; g.fill(band);
        g.strokeStyle = C.bg; g.lineWidth = 1;
        for (let k = 0; k < 10; k++) {
          const a = k / 10 * TAU - th, v = KY * Math.sin(a) + Math.cos(a);
          if (v <= 0) continue;
          const ox = -KX * R * Math.cos(a), oy = -R * Math.sin(a) + KY * R * Math.cos(a);
          g.globalAlpha = 0.28 * Math.min(1, v * 2); g.beginPath(); g.moveTo(PX(X0, CZ) + ox, CYS + oy); g.lineTo(PX(X1, CZ) + ox, CYS + oy); g.stroke();
        }
        g.globalAlpha = 1;
        const capCx = PX(X1, CZ);
        g.beginPath();
        for (let i = 0; i < 24; i++) { if (i) g.lineTo(capCx + capX[i], CYS + capY[i]); else g.moveTo(capCx + capX[i], CYS + capY[i]); }
        g.closePath(); g.fillStyle = rgba(C.amber, 0.75); g.fill();
        g.beginPath();
        for (let i = 0; i < 40; i++) {
          const a = i / 40 * TAU - th * 1, r = (i % 2 ? 0.95 : 0.72) * R;
          const x = PX(X1 + 3, CZ - r * Math.cos(a)), y = PY(CY + r * Math.sin(a), CZ - r * Math.cos(a));
          if (i) g.lineTo(x, y); else g.moveTo(x, y);
        }
        g.closePath(); g.fillStyle = rgba(C.amber, 0.9); g.fill(); g.strokeStyle = rgba(C.bg, 0.6); g.lineWidth = 0.8; g.stroke();
        g.fillStyle = C.bg; g.beginPath(); g.arc(PX(X1 + 3, CZ), CYS, 2.5, 0, TAU); g.fill();
        g.fillStyle = rgba(C.amber, 0.7);
        poly(g, [PX(50, CZ - 12), PY(54, CZ - 12), PX(50, CZ + 12), PY(54, CZ + 12), PX(50, CZ + 5), PY(CY - 6, CZ + 5), PX(50, CZ - 5), PY(CY - 6, CZ - 5)]); g.fill();

        // pins on the visible half of the drum
        g.lineCap = 'round';
        for (let i = 0; i < nPins; i++) {
          const a = pinA[i] - th, v = KY * Math.sin(a) + Math.cos(a);
          if (v <= 0.02) continue;
          const x = toothX(pinT[i]), ca = Math.cos(a), sa = Math.sin(a);
          const z0 = CZ - R * ca, z1 = CZ - (R + 2.6) * ca;
          g.globalAlpha = Math.min(1, v * 2.5);
          g.strokeStyle = C.cream; g.lineWidth = 1.6;
          g.beginPath(); g.moveTo(PX(x, z0), PY(CY + R * sa, z0)); g.lineTo(PX(x, z1), PY(CY + (R + 2.6) * sa, z1)); g.stroke();
        }
        g.globalAlpha = 1;

        // comb plate and teeth
        const zb0 = baseZ(0), zbN = baseZ(N - 1);
        poly(g, [PX(-186, 8), PY(COMBY, 8) + 4, PX(46, 8), PY(COMBY, 8) + 4, PX(46, 8), PY(COMBY, 8), PX(-186, 8), PY(COMBY, 8)]);
        g.fillStyle = rgba(C.cream, 0.3); g.fill();
        poly(g, [PX(-186, 8), PY(COMBY, 8), PX(46, 8), PY(COMBY, 8), PX(46, zbN), PY(COMBY, zbN), PX(-186, zb0), PY(COMBY, zb0)]);
        g.fillStyle = C.bg; g.fill(); g.fillStyle = rgba(C.cream, 0.55); g.fill(); g.fillStyle = rgba(C.cyan, 0.08); g.fill();
        g.fillStyle = rgba(C.amber, 0.8);
        for (const x of [-150, -60, 25]) { g.beginPath(); g.arc(PX(x, 14), PY(COMBY, 14), 2.6, 0, TAU); g.fill(); }
        const hw = 0.36 * 212 / N;
        for (let k = 0; k < N; k++) {
          const x = toothX(k), zb = baseZ(k), down = lift[k] * MAXL + amp[k] * Math.cos(ph[k]);
          const blx = PX(x - hw, zb), brx = PX(x + hw, zb), by = PY(COMBY, zb), tlx = PX(x - hw, TIPZ), trx = PX(x + hw, TIPZ), ty = PY(COMBY, TIPZ) + down;
          const e = amp[k] / MAXL;
          if (e > 0.05) {
            g.fillStyle = rgba(C.cyan, Math.min(0.35, 0.3 * e));
            poly(g, [PX(x, zb), by, PX(x, TIPZ) + 1.5, PY(COMBY, TIPZ) - amp[k] - 1, PX(x, TIPZ) + 1.5, PY(COMBY, TIPZ) + amp[k] + 1]); g.fill();
          }
          g.fillStyle = C.bg; poly(g, [blx, by, brx, by, trx, ty, tlx, ty]); g.fill();
          g.fillStyle = rgba(C.cream, 0.82); g.fill();
          if (e > 0.05) { g.fillStyle = rgba(C.cyan, Math.min(0.7, 0.6 * e)); g.fill(); }
        }
        g.globalCompositeOperation = 'lighter';
        for (let k = 0; k < N; k++) {
          const e = amp[k] / MAXL;
          if (e < 0.08) continue;
          const x = PX(toothX(k), TIPZ), y = PY(COMBY, TIPZ) + lift[k] * MAXL + amp[k] * Math.cos(ph[k]), s = 10 + 16 * Math.min(1.3, e);
          g.globalAlpha = Math.min(1, e * 0.9);
          g.drawImage(glows[k < N / 3 ? 0 : k < 2 * N / 3 ? 1 : 2], x - s, y - s, 2 * s, 2 * s);
          g.strokeStyle = C.cream; g.lineWidth = 0.8; const q = 6 * e, r0 = ph[k] * 0.15;
          g.beginPath(); g.moveTo(x - q * Math.cos(r0), y - q * Math.sin(r0)); g.lineTo(x + q * Math.cos(r0), y + q * Math.sin(r0));
          g.moveTo(x + q * Math.sin(r0), y - q * Math.cos(r0)); g.lineTo(x - q * Math.sin(r0), y + q * Math.cos(r0)); g.stroke();
        }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';

        // dancer on her turning platform
        g.fillStyle = rgba(C.amber, 0.6); g.fillRect(DX - 4, DY, 8, 10);
        g.beginPath(); g.ellipse(DX, DY, 26, 9, 0, 0, TAU); g.fillStyle = C.bg; g.fill(); g.fillStyle = disc; g.fill();
        g.fillStyle = C.bg;
        for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + psi, s = Math.sin(a); if (s < 0) continue; g.globalAlpha = 0.5 * s; g.fillRect(DX + 23 * Math.cos(a) - 1, DY + 7.5 * s - 1, 2, 2); }
        g.globalAlpha = 1;
        drawDancer(DX, DY - 1, 1.4, psi, 1, 1, cv * 0.9 + kick);

        // crank on the side of the box
        const sa = Math.sin(gam), ca = Math.cos(gam), ex = HUBX + KX * CR * sa, ey = HUBY - CR * ca - KY * CR * sa;
        g.setLineDash([4, 6]); g.lineDashOffset = -t * 12;
        g.strokeStyle = rgba(C.cream, mode === 1 ? 0.35 : 0.14 + 0.1 * Math.max(0, Math.sin(t * 2.5)) * Math.max(0, 1 - idle / 30)); g.lineWidth = 1.2; g.stroke(crankPath);
        g.setLineDash([]);
        g.fillStyle = rgba(C.amber, 0.8); g.beginPath(); g.ellipse(PX(150, 70), HUBY, 4, 10, -0.4, 0, TAU); g.fill();
        g.strokeStyle = rgba(C.amber, 0.9); g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(PX(150, 70), HUBY); g.lineTo(HUBX, HUBY); g.stroke();
        g.strokeStyle = C.amber; g.lineWidth = 6.5; g.beginPath(); g.moveTo(HUBX, HUBY); g.lineTo(ex, ey); g.stroke();
        g.strokeStyle = rgba(C.cream, 0.6); g.lineWidth = 1.5; g.beginPath(); g.moveTo(HUBX, HUBY - 1.5); g.lineTo(ex, ey - 1.5); g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.arc(HUBX, HUBY, 5.5, 0, TAU); g.fill();
        g.strokeStyle = C.bg; g.lineWidth = 12; g.beginPath(); g.moveTo(ex + 2, ey); g.lineTo(ex + 20, ey); g.stroke();
        g.strokeStyle = rgba(C.coral, 0.85); g.lineWidth = 11; g.stroke();
        g.strokeStyle = rgba(C.cream, 0.45); g.lineWidth = 2.5; g.beginPath(); g.moveTo(ex + 3, ey - 3); g.lineTo(ex + 19, ey - 3); g.stroke();

        // sparks and drifting notes
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < NS; i++) {
          if (sl[i] <= 0) continue;
          sl[i] -= d; svy[i] += 25 * d; svx[i] *= 1 - d; sx[i] += svx[i] * d; sy[i] += svy[i] * d;
          const f = Math.max(0, sl[i] / sm[i]), s = 3 + 5 * f;
          g.globalAlpha = f; g.drawImage(glows[sc2[i]], sx[i] - s, sy[i] - s, 2 * s, 2 * s);
        }
        g.globalCompositeOperation = 'source-over';
        for (let i = 0; i < NN; i++) {
          if (nl[i] <= 0) continue;
          nl[i] -= d; ny[i] -= 26 * d;
          const f = nl[i] / nm[i], x = nx[i] + Math.sin(t * 2.2 + nph[i]) * 8, y = ny[i];
          g.globalAlpha = Math.min(1, f * 1.5) * 0.85; g.fillStyle = g.strokeStyle = toneCol[nc[i]]; g.lineWidth = 1.3;
          g.beginPath(); g.ellipse(x, y, 3.4, 2.4, -0.4, 0, TAU); g.fill();
          g.beginPath(); g.moveTo(x + 3, y - 1); g.lineTo(x + 3, y - 13); g.quadraticCurveTo(x + 8, y - 10, x + 8, y - 6); g.stroke();
        }
        g.globalAlpha = 1;

        // hint and readout
        g.font = '600 20px system-ui, sans-serif'; g.textBaseline = 'alphabetic';
        g.fillStyle = rgba(C.cream, 0.6); g.textAlign = 'left';
        g.fillText('drag around the crank, tap the teeth or dancer', 14, 28);
        g.fillStyle = rgba(C.cream, 0.45); g.textAlign = 'right';
        g.fillText('drum ' + (Math.abs(cv) / 3 / TAU * 60).toFixed(1) + ' rpm', 626, 54);
        g.textAlign = 'left';
      };
    },
  });
})();
