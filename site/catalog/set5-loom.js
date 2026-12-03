/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground textile toys: a hand loom that weaves a pattern row by row and a knitted scarf that grows and stretches (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '17px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 12, 22); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4loom-hand-loom', title: 'Hand loom you weave on', aka: 'weaving loom, shuttle and heddles, plain weave, twill, satin, diamond weave, textile pattern toy', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'A hand loom weaves cloth one row at a time: the heddles lift some warp threads, the shuttle flies through the gap, and the reed beats the new row down onto the cloth. The pattern slider picks which threads lift on each row (plain, twill, satin or diamond), so the same threads make very different cloth. Drag sideways to throw the shuttle yourself, and click a thread at the top to dye it a new color.',
    use: 'craft and making explainers, pattern generators, cozy loading screens',
    params: [
      { key: 'pattern', label: 'Pattern (plain, twill, satin, diamond)', min: 0, max: 3, step: 1, value: 1 },
      { key: 'threads', label: 'Warp threads', min: 16, max: 56, step: 1, value: 32 },
      { key: 'speed', label: 'Rows per second', min: 0.5, max: 8, step: 0.1, value: 2.5 },
      { key: 'stripe', label: 'Weft stripe width', min: 1, max: 12, step: 1, value: 4 },
    ],
    prompt: 'A wooden hand loom weaving cloth row by row, pattern {pattern} of plain, twill, satin and diamond, {threads} warp threads, {speed} rows per second, weft stripes {stripe} rows wide, heddles lifting and the shuttle flying through the shed, flat vector style in cream, coral, amber and cyan on a near-black background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const PAL = [C.cream, C.coral, C.amber, C.cyan, C.violet, C.green];
      const MAXN = 56, MAXR = 64;
      const X0 = 100, X1 = 540, TOP = 52, HED = 112, FELL = 190;
      const warpCol = new Uint8Array(MAXN);
      const cells = new Uint8Array(MAXR * MAXN);
      const rowN = new Uint8Array(MAXR);
      for (let i = 0; i < MAXN; i++) warpCol[i] = ((i / 4) | 0) % 3 === 2 ? 1 : 0;
      let row = 0, dir = 1, sx = 0, beat = 0, lift = 0, drag = false, px = 0, flash = -1, flashT = 0;
      const lifted = (i, r, p) => {
        if (p === 0) return (i + r) % 2 === 0;
        if (p === 1) return (i + r) % 4 < 2;
        if (p === 2) return (i * 2 + r) % 5 === 0;
        const a = Math.abs((i % 12) - 6), b = Math.abs((r % 12) - 6);
        return (a + b) % 6 < 3;
      };
      const weftOf = r => [2, 3, 1, 4, 5][((r / Math.max(1, L.p.stripe | 0)) | 0) % 5];
      const commit = () => {
        const N = L.p.threads | 0, p = L.p.pattern | 0, k = row % MAXR, wc = weftOf(row);
        rowN[k] = N;
        for (let i = 0; i < N; i++) cells[k * MAXN + i] = lifted(i, row, p) ? 8 | warpCol[i] : wc;
        row++; dir = -dir; sx = 0; beat = 1; lift = 0;
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e);
        stage.setPointerCapture(e.pointerId);
        const N = L.p.threads | 0, cw = (X1 - X0) / N;
        if (y < HED - 10 && x > X0 && x < X1) {
          const i = Math.min(N - 1, ((x - X0) / cw) | 0);
          warpCol[i] = (warpCol[i] + 1) % PAL.length; flash = i; flashT = 0.5;
          return;
        }
        drag = true; px = x;
      });
      stage.addEventListener('pointermove', e => { if (drag) px = at(stage, e)[0]; });
      const up = () => { drag = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        const N = L.p.threads | 0, p = L.p.pattern | 0, cw = (X1 - X0) / N, rh = Math.max(4, cw * 0.6);
        lift = Math.min(1, lift + d * 6);
        beat = Math.max(0, beat - d * 5);
        flashT = Math.max(0, flashT - d);
        if (drag) {
          const u = Math.max(0, Math.min(1, (px - X0) / (X1 - X0)));
          const target = dir > 0 ? u : 1 - u;
          if (target > sx) sx = target;
        } else if (lift >= 1 && beat < 0.3) {
          sx += d * L.p.speed * 1.3;
        }
        if (sx >= 1) commit();

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // frame
        g.fillStyle = '#3a2a1e';
        g.fillRect(X0 - 46, TOP - 16, 18, H - TOP + 16); g.fillRect(X1 + 28, TOP - 16, 18, H - TOP + 16);
        g.fillStyle = '#5a4030';
        g.fillRect(X0 - 50, TOP - 12, X1 - X0 + 100, 12);
        // woven cloth, newest row at the fell, older rows roll down toward the cloth beam
        const sh = 1 - beat;
        for (let r = row - 1, y = FELL + rh * (1 - sh) * 0.5; r >= 0 && y < H; r--, y += rh) {
          const k = r % MAXR, n = rowN[k], w = (X1 - X0) / n;
          for (let i = 0; i < n; i++) {
            const v = cells[k * MAXN + i], x = X0 + i * w;
            g.fillStyle = PAL[v & 7];
            if (v & 8) g.fillRect(x + w * 0.12, y, w * 0.76, rh);
            else g.fillRect(x, y + rh * 0.1, w, rh * 0.8);
          }
          g.globalAlpha = 0.25; g.fillStyle = '#000'; g.fillRect(X0, y + rh - 1, X1 - X0, 1); g.globalAlpha = 1;
        }
        // warp threads through the heddles
        const beatY = FELL - 30 + beat * 26;
        g.lineWidth = Math.max(1.2, cw * 0.4);
        for (let i = 0; i < N; i++) {
          const x = X0 + (i + 0.5) * cw, up = lifted(i, row, p);
          const hy = HED + (up ? -10 : 8) * lift;
          const fy = FELL - 6 + (up ? -10 : 6) * lift;
          g.strokeStyle = PAL[warpCol[i]];
          g.globalAlpha = up ? 1 : 0.55;
          g.beginPath(); g.moveTo(x, TOP); g.lineTo(x, hy); g.lineTo(x, fy); g.lineTo(x, FELL); g.stroke();
          if (flash === i && flashT > 0) { g.globalAlpha = flashT; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(x, TOP); g.lineTo(x, FELL); g.stroke(); }
        }
        g.globalAlpha = 1;
        // heddle shafts
        g.fillStyle = C.navy;
        g.fillRect(X0 - 20, HED - 14 - 10 * lift, X1 - X0 + 40, 5);
        g.fillRect(X0 - 20, HED + 12 + 8 * lift, X1 - X0 + 40, 5);
        // reed / beater
        g.fillStyle = '#6b4e38';
        g.fillRect(X0 - 24, beatY - 3, X1 - X0 + 48, 6);
        g.globalAlpha = 0.3; g.fillStyle = C.cream;
        for (let x = X0; x < X1; x += 6) g.fillRect(x, beatY - 8, 1, 5);
        g.globalAlpha = 1;
        // current weft in the shed and the shuttle
        const sxPix = dir > 0 ? X0 + sx * (X1 - X0) : X1 - sx * (X1 - X0);
        const wy = FELL - 6;
        g.strokeStyle = PAL[weftOf(row)]; g.lineWidth = Math.max(2, rh * 0.6);
        g.beginPath(); g.moveTo(dir > 0 ? X0 - 20 : X1 + 20, wy); g.lineTo(sxPix, wy); g.stroke();
        g.save(); g.translate(sxPix, wy); g.scale(dir, 1);
        g.fillStyle = C.amber;
        g.beginPath(); g.moveTo(26, 0); g.quadraticCurveTo(6, -9, -26, -5); g.lineTo(-26, 5); g.quadraticCurveTo(6, 9, 26, 0); g.fill();
        g.fillStyle = PAL[weftOf(row)]; g.fillRect(-12, -3, 18, 6);
        g.restore();
        // labels
        g.globalAlpha = 0.7; g.fillStyle = C.cream; g.font = '14px system-ui, sans-serif'; g.textAlign = 'right';
        g.fillText(['plain weave', 'twill', 'satin', 'diamond'][p] + '  row ' + row, W - 12, 22);
        g.globalAlpha = 1;
        hint(g, drag ? 'throwing the shuttle' : 'drag sideways to throw, click a top thread to dye it');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4loom-stretchy-scarf', title: 'Stretchy knitted scarf', aka: 'knitting, knit stitches, growing scarf, stretchy fabric, yarn toy, elastic mesh', tool: 'Canvas 2D + Verlet integration', runs: 'CPU',
    notice: 'A striped scarf hangs from a bar and grows one knit stitch at a time while the needle works along the bottom row. Every stitch corner is a Verlet point tied to its neighbors by soft springs, so the knit stretches, sways and springs back; stitches turn warm where they are pulled tight. Grab any part of the scarf and pull it to stretch the stitches open.',
    use: 'cozy brand sections, craft explainers, playful loading states',
    params: [
      { key: 'width', label: 'Stitches per row', min: 6, max: 18, step: 1, value: 12 },
      { key: 'speed', label: 'Stitches per second', min: 2, max: 40, step: 1, value: 14 },
      { key: 'stretch', label: 'Stretchiness', min: 0, max: 1, step: 0.05, value: 0.6 },
    ],
    prompt: 'A striped knitted scarf {width} stitches wide hanging from a wooden bar and growing at {speed} stitches per second, stretchiness {stretch}, chunky V shaped knit stitches that stretch open when pulled, flat vector style in coral, amber, cream and cyan on a near-black background.',
    controls: [{ label: 'Cast off and restart', fn: L => { if (L.restart) L.restart(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MC = 19, MR = 23, CS = 14, TOPY = 34;
      const M = MC * MR;
      const px = new Float32Array(M), py = new Float32Array(M), ox = new Float32Array(M), oy = new Float32Array(M);
      const STR = [C.coral, C.amber, C.cream, C.cyan, C.violet, C.green];
      let N = 0, rows = 0, k = 0, acc = 0, grab = -1, mx = 0, my = 0, hold = 0, hue = 0, x0 = 0;
      const id = (i, j) => j * MC + i;
      const placeRow = j => {
        for (let i = 0; i <= N; i++) {
          const a = id(i, j), u = id(i, j - 1);
          px[a] = j ? px[u] : x0 + i * CS; py[a] = j ? py[u] + CS : TOPY;
          ox[a] = px[a]; oy[a] = py[a];
        }
      };
      const restart = () => {
        N = L.p.width | 0; x0 = W / 2 - N * CS / 2; rows = 0; k = 0; acc = 0; grab = -1; hold = 0; hue = (hue + 2) % STR.length;
        placeRow(0); placeRow(1);
      };
      L.restart = restart;
      restart();
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y;
        stage.setPointerCapture(e.pointerId);
        let best = 40 * 40; grab = -1;
        for (let j = 1; j <= rows + 1; j++) for (let i = 0; i <= N; i++) {
          const a = id(i, j), d2 = (px[a] - x) ** 2 + (py[a] - y) ** 2;
          if (d2 < best) { best = d2; grab = a; }
        }
      });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); mx = x; my = y; });
      const up = () => { grab = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const solve = (a, b, rest, s) => {
        const dx = px[b] - px[a], dy = py[b] - py[a], l = Math.hypot(dx, dy) || 1;
        const f = (l - rest) / l * 0.5 * s, ia = Math.floor(a / MC) === 0 ? 0 : 1, ib = Math.floor(b / MC) === 0 ? 0 : 1;
        const sum = ia + ib; if (!sum) return;
        px[a] += dx * f * ia * 2 / sum; py[a] += dy * f * ia * 2 / sum;
        px[b] -= dx * f * ib * 2 / sum; py[b] -= dy * f * ib * 2 / sum;
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        if ((L.p.width | 0) !== N) restart();
        // knit new stitches
        if (hold > 0) { hold -= d; if (hold <= 0) restart(); }
        else {
          acc += d * L.p.speed;
          while (acc >= 1) {
            acc -= 1; k++;
            if (k > N - 1) { k = 0; rows++; if (rows >= MR - 2) { hold = 1.2; break; } placeRow(rows + 1); }
          }
        }
        const last = Math.min(rows + 1, MR - 1);
        // Verlet step
        const s = 1 - L.p.stretch * 0.85, gy = 700 * d * d, DG = CS * Math.SQRT2;
        for (let j = 1; j <= last; j++) for (let i = 0; i <= N; i++) {
          const a = id(i, j), vx = (px[a] - ox[a]) * 0.98, vy = (py[a] - oy[a]) * 0.98;
          ox[a] = px[a]; oy[a] = py[a];
          px[a] += vx + Math.sin(t * 1.3 + j * 0.3) * 0.004; py[a] += vy + gy;
        }
        for (let it = 0; it < 6; it++) {
          for (let j = 0; j <= last; j++) for (let i = 0; i <= N; i++) {
            if (i < N) solve(id(i, j), id(i + 1, j), CS, s);
            if (j < last) { solve(id(i, j), id(i, j + 1), CS, s); if (i < N) { solve(id(i, j), id(i + 1, j + 1), DG, s * 0.5); solve(id(i + 1, j), id(i, j + 1), DG, s * 0.5); } }
          }
          // each row stays below the row above it, so a hard pull cannot fold the knit over itself or over the bar
          for (let j = 1; j <= last; j++) for (let i = 0; i <= N; i++) { const a = id(i, j), lim = py[id(i, j - 1)] + 3; if (py[a] < lim) py[a] = lim; }
          if (grab >= 0) { px[grab] = mx; py[grab] = my; ox[grab] = mx; oy[grab] = my; }
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = '#6b4e38'; g.fillRect(x0 - 30, TOPY - 8, N * CS + 60, 9);
        // stitches: each is a V from the two top corners to the bottom middle
        g.lineCap = 'round'; g.lineWidth = 5.5;
        for (let j = 0; j <= rows && j < MR - 1; j++) {
          const n = j < rows ? N : k;
          const col = STR[(((j / 3) | 0) + hue) % STR.length];
          for (let i = 0; i < n; i++) {
            const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), e = id(i + 1, j + 1);
            const bmx = (px[c] + px[e]) / 2, bmy = (py[c] + py[e]) / 2;
            const strain = Math.min(1, Math.max(0, (Math.hypot(px[b] - px[a], py[b] - py[a]) + Math.hypot(px[c] - px[a], py[c] - py[a])) / (2 * CS) - 1) * 2);
            g.strokeStyle = strain > 0.15 ? C.coral : col; g.globalAlpha = 1;
            g.beginPath(); g.moveTo(px[a] + 1, py[a]); g.lineTo(bmx, bmy); g.stroke();
            g.globalAlpha = 0.78;
            g.beginPath(); g.moveTo(px[b] - 1, py[b]); g.lineTo(bmx, bmy); g.stroke();
          }
        }
        g.globalAlpha = 1;
        // needles and yarn at the working stitch
        if (hold <= 0) {
          const j = Math.min(rows, MR - 2), a = id(Math.min(k, N), j + 1);
          const nx = px[a], ny = py[a];
          g.strokeStyle = C.cream; g.lineWidth = 3;
          g.beginPath(); g.moveTo(nx - 46, ny + 18); g.lineTo(nx + 10, ny - 4); g.stroke();
          g.beginPath(); g.moveTo(nx + 46, ny + 18); g.lineTo(nx - 10, ny - 4); g.stroke();
          g.strokeStyle = STR[(((j / 3) | 0) + hue) % STR.length]; g.lineWidth = 2;
          g.beginPath(); g.moveTo(nx, ny); g.quadraticCurveTo(nx + 60, ny + 40, W - 60, H - 10); g.stroke();
          g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(W - 60, H - 30, 22, 0, Math.PI * 2); g.fill();
        } else {
          g.globalAlpha = 0.8; g.fillStyle = C.cream; g.font = '18px system-ui, sans-serif'; g.textAlign = 'center';
          g.fillText('cast off', W / 2, H - 20); g.globalAlpha = 1;
        }
        hint(g, grab >= 0 ? 'stretching the knit' : 'grab the scarf and pull');
      };
    },
  });
})();
