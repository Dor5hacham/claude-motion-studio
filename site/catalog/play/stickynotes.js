/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground sticky note toys: a wall of notes you peel by the corner, drop and stick back, with a breeze that makes loose paper flap, and a tear-off pad whose sheets play a cartoon (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4note-peel-wall', title: 'Sticky note wall you can peel', aka: 'Post-it wall, page curl fold, peel a note, paper flutter, tumbling paper, falling notes', tool: 'Canvas 2D + fold line reflection', runs: 'CPU',
    notice: 'A wall of sticky notes rustles in a breeze, and now and then one curls up, lets go and tumbles to the floor before it flies back. The curl is a fold along the line halfway between the corner and the pointer: the part past that line is mirrored and drawn as the pale back of the paper. Drag a note by its bottom corner to peel it, release past the glue limit to let it flutter down, and click a loose note to stick it back.',
    use: 'playful empty states, kanban and retro board intros, paper style UI feedback',
    params: [
      { key: 'breeze', label: 'Breeze', min: 0, max: 1, step: 0.05, value: 0.35 },
      { key: 'glue', label: 'Glue strength', min: 0.15, max: 0.85, step: 0.05, value: 0.4 },
      { key: 'fall', label: 'Fall speed', min: 0.4, max: 2, step: 0.1, value: 1 },
    ],
    prompt: 'A wall of colorful square sticky notes on a dark board, breeze strength {breeze} lifting their bottom corners, one note peeled by its corner with a clean page curl that shows the pale back of the paper, glue strength {glue}, loose notes tumbling and fluttering to the floor at fall speed {fall}, flat vector style in amber, coral, cyan, green and violet on a near-black background.',
    controls: [
      { label: 'Peel them all', fn: L => { if (L.peelAll) L.peelAll(); } },
      { label: 'Stick them back', fn: L => { if (L.stickAll) L.stickAll(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const COLS = 7, ROWS = 3, S = 62, GAP = 14, X0 = 61, Y0 = 24, FLOOR = 298, PI = Math.PI;
      const cols = [C.amber, C.coral, C.cyan, C.green, C.violet, C.cream];
      const rnd = EX.rng(41);
      const SQ = [0, 0, S, 0, S, S, 0, S];
      const PA = new Float32Array(12), PB = new Float32Array(12);
      const notes = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const cor = rnd() < 0.5 ? 0 : 1;
        notes.push({ sx: X0 + c * (S + GAP) + S / 2, sy: Y0 + r * (S + GAP) + S / 2, rot: (rnd() - 0.5) * 0.14, col: cols[(c + r * 2 + (rnd() * 2 | 0)) % 6], seed: rnd() * 10, st: 0, cor, px: cor ? S : 0, py: S, fr: 0, X: 0, Y: 0, vx: 0, vy: 0, ang: 0, av: 0, flip: 0, fv: 0, dir: 1, land: 0, sq: 1, rest: 0, k: 0, fx: 0, fy: 0, fa: 0, ff: 0, fs: 1 });
      }
      let drag = null, hx = -99, hy = -99, lx = 0, ly = 0, lt = 0, pvx = 0, pvy = 0, autoT = 1.2, time = 0;
      const sm = u => u * u * (3 - 2 * u);
      /** Stage point to note-local coordinates (0..S). @returns {number[]} */
      const local = (n, x, y) => { const dx = x - n.sx, dy = y - n.sy, c = Math.cos(-n.rot), s = Math.sin(-n.rot); return [dx * c - dy * s + S / 2, dx * s + dy * c + S / 2]; };
      const limit = (n, ax, ay, len) => { const dx = n.px - ax, dy = n.py - ay, dl = Math.hypot(dx, dy); if (dl > len) { n.px = ax + dx / dl * len; n.py = ay + dy / dl * len; } };
      // The paper does not stretch: the pulled corner stays within reach of the two glued top corners.
      const constrain = n => { for (let i = 0; i < 2; i++) { limit(n, n.cor ? S : 0, 0, S); limit(n, n.cor ? 0 : S, 0, S * Math.SQRT2); } };
      const release = (n, vx, vy) => {
        const cx = n.cor ? S : 0;
        n.st = 3; n.land = 0; n.sq = 1; n.rest = 0;
        n.X = n.sx + (n.px - cx) * 0.4; n.Y = n.sy + (n.py - S) * 0.4;
        n.vx = vx; n.vy = vy; n.ang = n.rot; n.av = (rnd() - 0.5) * 3; n.flip = 0.3;
        n.fv = (3.5 + rnd() * 3) * (rnd() < 0.5 ? -1 : 1); n.dir = rnd() < 0.5 ? -1 : 1;
        n.px = cx; n.py = S; n.fr = 0;
      };
      const comeBack = n => { n.st = 4; n.k = 0; n.fx = n.X; n.fy = n.Y; n.fa = n.ang; n.fs = n.sq; n.ff = Math.atan2(Math.sin(n.flip), Math.cos(n.flip)); };
      L.peelAll = () => { for (const n of notes) if (n.st < 3) release(n, (rnd() - 0.5) * 300, -rnd() * 160); drag = null; autoT = -3; };
      L.stickAll = () => { for (const n of notes) if (n.st === 3) comeBack(n); autoT = -2; };
      const clip = (mx, my, nx, ny, sign, out) => {
        let k = 0;
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4, ax = SQ[i * 2], ay = SQ[i * 2 + 1], bx = SQ[j * 2], by = SQ[j * 2 + 1];
          const fa = ((ax - mx) * nx + (ay - my) * ny) * sign, fb = ((bx - mx) * nx + (by - my) * ny) * sign;
          if (fa >= 0) { out[k++] = ax; out[k++] = ay; }
          if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) { const u = fa / (fa - fb); out[k++] = ax + (bx - ax) * u; out[k++] = ay + (by - ay) * u; }
        }
        return k >> 1;
      };
      const poly = (p, k, ox, oy) => { g.beginPath(); for (let i = 0; i < k; i++) { if (i) g.lineTo(p[i * 2] + ox, p[i * 2 + 1] + oy); else g.moveTo(p[0] + ox, p[1] + oy); } g.closePath(); };
      const scribble = n => {
        g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect(0, 0, S, 9);
        g.globalAlpha = 0.5; g.fillStyle = C.bg;
        for (let i = 0; i < 3; i++) { const q = Math.sin(n.seed * (i + 1) * 12.9) * 43758.5; g.fillRect(9, 20 + i * 12, (S - 18) * (0.45 + 0.55 * (q - Math.floor(q))), 3); }
        g.globalAlpha = 1;
      };
      const drawStuck = n => {
        g.save(); g.translate(n.sx, n.sy); g.rotate(n.rot); g.translate(-S / 2, -S / 2);
        const cx = n.cor ? S : 0, dx = n.px - cx, dy = n.py - S, dl = Math.hypot(dx, dy);
        if (dl < 1) {
          n.fr = 0;
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(3, 4, S, S);
          g.fillStyle = n.col; g.fillRect(0, 0, S, S); scribble(n);
        } else {
          const nx = dx / dl, ny = dy / dl, mx = (cx + n.px) / 2, my = (S + n.py) / 2;
          const ka = clip(mx, my, nx, ny, 1, PA), kb = clip(mx, my, nx, ny, -1, PB);
          if (ka > 2) {
            g.fillStyle = 'rgba(0,0,0,0.35)'; poly(PA, ka, 3, 4); g.fill();
            g.fillStyle = n.col; poly(PA, ka, 0, 0); g.fill();
            g.save(); g.clip(); scribble(n); g.restore();
          }
          let area = 0;
          for (let i = 0; i < kb; i++) { const f = (PB[i * 2] - mx) * nx + (PB[i * 2 + 1] - my) * ny; PB[i * 2] -= 2 * f * nx; PB[i * 2 + 1] -= 2 * f * ny; }
          for (let i = 0; i < kb; i++) { const j = (i + 1) % kb; area += PB[i * 2] * PB[j * 2 + 1] - PB[j * 2] * PB[i * 2 + 1]; }
          n.fr = Math.abs(area) / (2 * S * S);
          if (kb > 2) {
            g.fillStyle = 'rgba(0,0,0,0.3)'; poly(PB, kb, 3, 5); g.fill();
            g.fillStyle = n.col; poly(PB, kb, 0, 0); g.fill();
            g.globalAlpha = 0.5; g.fillStyle = C.cream; g.fill(); g.globalAlpha = 1;
            g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.stroke();
          }
        }
        g.restore();
      };
      const drawLoose = n => {
        const cf = Math.cos(n.flip);
        let sy = cf * n.sq; if (Math.abs(sy) < 0.05) sy = sy < 0 ? -0.05 : 0.05;
        g.save(); g.translate(n.X, n.Y); g.rotate(n.ang); g.scale(1, sy); g.translate(-S / 2, -S / 2);
        g.fillStyle = n.col; g.fillRect(0, 0, S, S);
        if (cf < 0) { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.fillRect(0, 0, S, S); g.globalAlpha = 1; } else scribble(n);
        g.restore();
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); hx = x; hy = y; lx = x; ly = y; lt = performance.now(); pvx = pvy = 0; autoT = -4;
        stage.setPointerCapture(e.pointerId);
        for (let i = notes.length - 1; i >= 0; i--) { const n = notes[i]; if (n.st === 3 && Math.hypot(n.X - x, n.Y - y) < S * 0.62) { comeBack(n); return; } }
        for (const n of notes) {
          if (n.st > 2) continue;
          const [u, v] = local(n, x, y);
          if (u > -6 && u < S + 6 && v > -6 && v < S + 6) { drag = n; n.st = 1; n.cor = u > S / 2 ? 1 : 0; n.px = u; n.py = v; constrain(n); return; }
        }
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e), now = performance.now(), el = Math.max(8, now - lt) / 1000;
        pvx += ((x - lx) / el - pvx) * 0.5; pvy += ((y - ly) / el - pvy) * 0.5; lx = x; ly = y; lt = now; hx = x; hy = y;
        if (drag) { const [u, v] = local(drag, x, y); drag.px = u; drag.py = v; constrain(drag); }
      });
      const up = () => {
        if (drag) {
          if (drag.fr > L.p.glue) release(drag, Math.max(-500, Math.min(500, pvx)), Math.max(-500, Math.min(300, pvy)));
          else drag.st = 0;
        }
        drag = null;
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { hx = hy = -99; });

      return (t, dt) => {
        const d = Math.min(dt, 0.05), br = L.p.breeze, fall = L.p.fall;
        time += d;
        const wind = br * (Math.sin(time * 0.7) * 0.6 + Math.sin(time * 1.9 + 1) * 0.4) * 170;
        autoT += d;
        if (!drag && autoT > 2.6) {
          autoT = 0;
          for (let i = 0; i < 6; i++) { const n = notes[rnd() * notes.length | 0]; if (n.st === 0) { n.st = 2; n.k = 0; n.cor = rnd() < 0.5 ? 0 : 1; break; } }
        }
        for (const n of notes) {
          const cx = n.cor ? S : 0, sg = n.cor ? -1 : 1;
          if (n.st === 0) {
            let lift = S * 0.55 * br * Math.max(0, Math.sin(time * 2.3 + n.seed * 7) * 0.6 + Math.sin(time * 5.1 + n.seed * 3) * 0.4 + br * 0.35 - 0.15);
            const [u, v] = local(n, hx, hy);
            if (!drag && u > 0 && u < S && v > 0 && v < S) lift += 12;
            const k = Math.min(1, d * 12);
            n.px += (cx + sg * lift * 0.7 - n.px) * k; n.py += (S - lift - n.py) * k;
            if (br > 0 && rnd() < d * br * 0.05 * (1 - L.p.glue)) release(n, wind + sg * 40, -40);
          } else if (n.st === 2) {
            n.k += d / 1.1; const u = sm(Math.min(1, n.k));
            n.px = cx + sg * S * 1.2 * u; n.py = S - S * 1.5 * u; constrain(n);
            if (n.k >= 1) release(n, sg * 70 + wind, -50);
          } else if (n.st === 3) {
            if (!n.land) {
              n.flip += n.fv * d;
              const cf = Math.abs(Math.cos(n.flip)), sf = Math.abs(Math.sin(n.flip));
              n.vy += (720 * fall * (0.3 + 0.7 * sf) - n.vy * (0.8 + 3 * cf)) * d;
              n.vx += (wind + Math.sin(n.flip) * 150 * n.dir - n.vx) * 2.5 * d;
              n.ang += (n.vx * 0.006 + n.av) * d; n.av *= 1 - 1.5 * d;
              n.X += n.vx * d; n.Y += n.vy * d;
              if (n.X < 24) { n.X = 24; n.vx = Math.abs(n.vx); } else if (n.X > W - 24) { n.X = W - 24; n.vx = -Math.abs(n.vx); }
              if (n.Y > FLOOR + n.seed * 1.4 && n.vy > 0) { n.land = 1; n.rest = 0; n.vy = 0; n.fa = Math.max(-0.25, Math.min(0.25, n.ang % PI)); }
            } else {
              const k = Math.min(1, d * 8);
              n.flip += (Math.round(n.flip / PI) * PI - n.flip) * k; n.sq += (0.26 - n.sq) * k; n.ang += (n.fa - n.ang) * k;
              n.vx += (wind * 0.5 - n.vx) * 3 * d; n.X = Math.max(24, Math.min(W - 24, n.X + n.vx * d));
              n.rest += d;
              if (br > 0.2 && rnd() < d * br * 0.5) { n.land = 0; n.sq = 1; n.vy = -(240 + rnd() * 200) * Math.sqrt(fall); n.fv = (4 + rnd() * 4) * (rnd() < 0.5 ? -1 : 1); } else if (n.rest > 3 + n.seed * 0.25) comeBack(n);
            }
          } else if (n.st === 4) {
            n.k += d / 0.6; const u = sm(Math.min(1, n.k));
            n.X = n.fx + (n.sx - n.fx) * u; n.Y = n.fy + (n.sy - n.fy) * u - Math.sin(u * PI) * 26;
            n.ang = n.fa + (n.rot - n.fa) * u; n.flip = n.ff * (1 - u); n.sq = n.fs + (1 - n.fs) * u;
            if (n.k >= 1) { n.st = 0; n.px = cx + sg * 12; n.py = S - 17; }
          }
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.globalAlpha = 0.55; g.fillRect(40, 8, W - 80, 250); g.globalAlpha = 1;
        g.fillStyle = 'rgba(244,239,230,0.08)'; g.fillRect(0, FLOOR + 16, W, 2);
        g.strokeStyle = 'rgba(244,239,230,0.14)'; g.lineWidth = 1; g.setLineDash([4, 4]);
        for (const n of notes) if (n.st > 2) g.strokeRect(n.sx - S / 2 + 2, n.sy - S / 2 + 2, S - 4, S - 4);
        g.setLineDash([]);
        for (const n of notes) if (n.st < 3 && n !== drag) drawStuck(n);
        if (drag) drawStuck(drag);
        for (const n of notes) if (n.st > 2) drawLoose(n);
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('drag a corner to peel, click a loose note to stick it back', 14, H - 10); g.globalAlpha = 1;
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4note-tear-pad', title: 'Tear-off pad that plays a cartoon', aka: 'note pad flip animation, rip off sheets, tear away pages, paper sheets flying, bouncing ball frames', tool: 'Canvas 2D + paper flutter', runs: 'CPU',
    notice: 'A fat pad of notes tears off its top sheet again and again, and each sheet under it holds the next drawing of a bouncing ball, so the pad plays a cartoon while the used sheets tumble away. Each loose sheet falls fast when it is edge-on and slow when it is flat, which gives the flutter. Click the pad to rip one sheet, or drag across it to rip a whole stream of sheets in the direction of your swipe.',
    use: 'loading states, countdown and calendar reveals, playful page transitions',
    params: [
      { key: 'rate', label: 'Sheets per second', min: 0.5, max: 10, step: 0.5, value: 3 },
      { key: 'breeze', label: 'Breeze', min: 0, max: 1, step: 0.05, value: 0.3 },
      { key: 'fall', label: 'Fall speed', min: 0.4, max: 2, step: 0.1, value: 1 },
    ],
    prompt: 'A thick square pad of sticky notes in the center of a dark frame, the top sheet tearing off {rate} times per second, each sheet showing the next frame of a bouncing ball cartoon, torn sheets tumbling and fluttering away in a breeze of strength {breeze} at fall speed {fall}, flat vector style in amber, coral and cyan on a near-black background.',
    controls: [{ label: 'Rip twenty sheets', fn: L => { if (L.burst) L.burst(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const S = 124, PX = 320, PY = 132, MAX = 48, PI = Math.PI;
      const cols = [C.amber, C.cyan, C.coral, C.green, C.violet, C.cream];
      const rnd = EX.rng(77);
      const sheets = [];
      for (let i = 0; i < MAX; i++) sheets.push({ on: 0, X: 0, Y: 0, vx: 0, vy: 0, ang: 0, av: 0, flip: 0, fv: 0, dir: 1, f: 0, age: 0 });
      let frame = 0, acc = 0, time = 0, down = false, lx = 0, ly = 0, dist = 0, next = 0, kick = 0;
      const tear = (vx, vy) => {
        const s = sheets[next]; next = (next + 1) % MAX;
        s.on = 1; s.X = PX; s.Y = PY; s.vx = vx; s.vy = vy; s.ang = 0; s.av = (rnd() - 0.5) * 5; s.flip = 0.2;
        s.fv = (3 + rnd() * 3) * (rnd() < 0.5 ? -1 : 1); s.dir = rnd() < 0.5 ? -1 : 1; s.f = frame; s.age = 0;
        frame++; kick = 1;
      };
      L.burst = () => { for (let i = 0; i < 20; i++) tear((rnd() - 0.5) * 700, -100 - rnd() * 350); };
      // One cartoon frame, drawn in sheet-local coordinates with the sheet centre at 0,0.
      const art = f => {
        const u = (f % 12) / 12, hop = Math.abs(Math.sin(u * PI)), bx = Math.sin(f / 24 * PI * 2) * S * 0.27, gy = S * 0.3;
        const sq = hop < 0.25 ? 0.7 + hop * 1.2 : 1, r = 15;
        g.fillStyle = C.bg; g.globalAlpha = 0.75;
        g.fillRect(-S * 0.4, gy, S * 0.8, 3);
        g.beginPath(); g.ellipse(bx, gy - r * sq - hop * S * 0.46, r / sq, r * sq, 0, 0, PI * 2); g.fill();
        g.globalAlpha = 0.3; g.beginPath(); g.ellipse(bx, gy + 8, r * (1.2 - hop * 0.6), 3, 0, 0, PI * 2); g.fill();
        g.globalAlpha = 0.6; g.font = '13px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
        g.fillText(String(f % 24 + 1), S * 0.44, S * 0.45);
        g.globalAlpha = 1;
      };
      const colOf = f => cols[(f / 24 | 0) % cols.length];
      const step = (s, d, wind, fall) => {
        s.age += d; s.flip += s.fv * d;
        const ac = Math.abs(Math.cos(s.flip)), sf = Math.abs(Math.sin(s.flip));
        s.vy += (720 * fall * (0.3 + 0.7 * sf) - s.vy * (0.8 + 3 * ac)) * d;
        s.vx += (wind + Math.sin(s.flip) * 170 * s.dir - s.vx) * 2.2 * d;
        s.ang += (s.vx * 0.004 + s.av) * d; s.av *= 1 - 1.2 * d;
        s.X += s.vx * d; s.Y += s.vy * d;
        if (s.Y > H + S || s.Y < -S * 2 || s.X < -S || s.X > W + S) s.on = 0;
      };
      const drawSheet = s => {
        const cf = Math.cos(s.flip);
        g.save(); g.translate(s.X, s.Y); g.rotate(s.ang); g.scale(1, Math.abs(cf) < 0.05 ? 0.05 : cf);
        g.fillStyle = colOf(s.f); g.fillRect(-S / 2, -S / 2, S, S);
        if (cf < 0) { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.fillRect(-S / 2, -S / 2, S, S); g.globalAlpha = 1; } else { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(-S / 2, -S / 2, S, 16); art(s.f); }
        g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1; g.strokeRect(-S / 2, -S / 2, S, S);
        g.restore();
      };
      const onPad = (x, y) => Math.abs(x - PX) < S / 2 + 10 && Math.abs(y - PY) < S / 2 + 10;
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); lx = x; ly = y; dist = 0; down = true;
        stage.setPointerCapture(e.pointerId);
        if (onPad(x, y)) tear((rnd() - 0.5) * 300, -220 - rnd() * 120);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e), dx = x - lx, dy = y - ly, dl = Math.hypot(dx, dy);
        lx = x; ly = y;
        if (!down || !onPad(x, y) || dl < 0.01) return;
        dist += dl;
        while (dist > 22) { dist -= 22; tear(dx / dl * (260 + rnd() * 200), dy / dl * (260 + rnd() * 200) - 120); }
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        const d = Math.min(dt, 0.05), br = L.p.breeze, fall = L.p.fall;
        time += d; kick = Math.max(0, kick - d * 7);
        const wind = br * (Math.sin(time * 0.7) * 0.6 + Math.sin(time * 1.9 + 1) * 0.4 + 0.3) * 220;
        if (!down) { acc += d * L.p.rate; while (acc >= 1) { acc -= 1; tear((rnd() - 0.5) * 260 + wind, -160 - rnd() * 120); } }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        for (const s of sheets) if (s.on) step(s, d, wind, fall);
        for (const s of sheets) if (s.on && s.age >= 0.1) drawSheet(s);
        // The pad: a stack of edges, the top sheet with the current frame, and the glued strip.
        for (let i = 7; i > 0; i--) { g.fillStyle = i % 2 ? 'rgba(244,239,230,0.3)' : 'rgba(244,239,230,0.16)'; g.fillRect(PX - S / 2 + i * 1.5, PY - S / 2 + i * 2.5, S, S); }
        g.save(); g.translate(PX, PY + kick * 3);
        g.fillStyle = colOf(frame); g.fillRect(-S / 2, -S / 2, S, S);
        g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(-S / 2, -S / 2, S, 16);
        art(frame);
        g.restore();
        for (const s of sheets) if (s.on && s.age < 0.1) drawSheet(s);
        g.fillStyle = C.bg; g.globalAlpha = 0.75; g.fillRect(0, H - 34, W, 34); g.globalAlpha = 1;
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('click the pad to rip a sheet, drag across it to rip a stream', 14, H - 10); g.globalAlpha = 1;
      };
    },
  });
})();
