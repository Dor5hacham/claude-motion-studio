/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground machine toy: a pen plotter that copies your doodles (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };


  EX.add({
    cat: 'play', id: 'w4print-pen-plotter', title: 'Pen plotter that copies your doodle', aka: 'XY plotter, pen plotter toy, drawing robot, gantry plotter, doodle replay, CNC drawing machine', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'A pen plotter rides its gantry over a sheet of paper and inks rose patterns on its own while it waits. Everything you draw goes into a queue of points that the machine replays at its own pace, so your doodle shows as a faint ghost first and then gets inked stroke by stroke, with the pen lifting between strokes. Drag on the paper to draw a doodle and watch the plotter copy it.',
    use: 'maker and hardware product pages, drawing robot explainers, playful queue and job visualizations',
    params: [
      { key: 'speed', label: 'Pen speed', min: 80, max: 1600, step: 20, value: 420 },
      { key: 'width', label: 'Pen width', min: 1, max: 7, step: 0.5, value: 2.5 },
      { key: 'lobes', label: 'Pattern lobes', min: 2, max: 9, step: 1, value: 5 },
    ],
    prompt: 'A pen plotter with an XY gantry inking a rose pattern with {lobes} lobes on cream paper, pen speed {speed} px per second, pen width {width} px, a faint ghost of a hand drawn doodle waiting in the queue, the pen lifting between strokes, flat vector style in navy, coral and violet ink on a near-black background.',
    controls: [{ label: 'Clear paper', fn: L => { if (L.clearPaper) L.clearPaper(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const PX0 = 70, PY0 = 44, PX1 = 570, PY1 = 300, Q = 4096, INKS = [C.navy, C.coral, C.violet, C.cyan];
      const ink = document.createElement('canvas'); ink.width = W; ink.height = H;
      const ig = ink.getContext('2d');
      const qx = new Float32Array(Q), qy = new Float32Array(Q), qd = new Uint8Array(Q);
      let head = 0, tail = 0, penX = 320, penY = 180, penDown = 0, lift = 1, idle = 0, autos = 0, color = 0, drawing = false, time = 0;
      const push = (x, y, dn) => { if (tail - head >= Q - 1) return; const i = tail % Q; qx[i] = x; qy[i] = y; qd[i] = dn; tail++; };
      L.clearPaper = () => { ig.clearRect(0, 0, W, H); autos = 0; };
      const rose = () => {
        const k = L.p.lobes | 0, cx = PX0 + 90 + Math.random() * (PX1 - PX0 - 180), cy = PY0 + 80 + Math.random() * (PY1 - PY0 - 160);
        const R = 50 + Math.random() * 25, rot = Math.random() * 6.28, steps = 240;
        for (let s = 0; s <= steps; s++) {
          const a = s / steps * Math.PI * 2, r = R * (0.25 + 0.75 * Math.abs(Math.cos(k * a / 2)));
          push(cx + r * Math.cos(a + rot), cy + r * Math.sin(a + rot), s ? 1 : 0);
        }
        autos++;
      };
      const clampP = (x, y) => [Math.max(PX0 + 4, Math.min(PX1 - 4, x)), Math.max(PY0 + 4, Math.min(PY1 - 4, y))];
      stage.addEventListener('pointerdown', e => {
        const [x, y] = clampP(...at(stage, e)); drawing = true; push(x, y, 0);
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        if (!drawing) return;
        const [x, y] = clampP(...at(stage, e)), j = (tail - 1) % Q;
        if (tail > head && Math.hypot(x - qx[j], y - qy[j]) < 3) return;
        push(x, y, 1);
      });
      const up = () => { drawing = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if (head === tail && !drawing) { idle += d; if (idle > 1.2) { idle = 0; if (autos >= 8) L.clearPaper(); color = (color + 1) % INKS.length; rose(); } } else idle = 0;
        let budget = L.p.speed * d;
        ig.lineCap = 'round'; ig.lineJoin = 'round'; ig.lineWidth = L.p.width; ig.strokeStyle = INKS[color];
        while (budget > 0 && head < tail) {
          const i = head % Q, tx = qx[i], ty = qy[i], dn = qd[i];
          if (dn !== penDown) penDown = dn;
          const dx = tx - penX, dy = ty - penY, dist = Math.hypot(dx, dy);
          const stepLen = Math.min(dist, budget), nx = dist > 0 ? penX + dx / dist * stepLen : tx, ny = dist > 0 ? penY + dy / dist * stepLen : ty;
          if (penDown && lift < 0.2) { ig.beginPath(); ig.moveTo(penX, penY); ig.lineTo(nx, ny); ig.stroke(); }
          if (penDown && lift >= 0.2) break;
          penX = nx; penY = ny; budget -= stepLen;
          if (stepLen >= dist) head++;
          else break;
        }
        if (head === tail) penDown = 0;
        lift += ((penDown ? 0 : 1) - lift) * Math.min(1, d * 18);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.paper; g.fillRect(PX0, PY0, PX1 - PX0, PY1 - PY0);
        g.drawImage(ink, 0, 0, W, H);
        // queued ghost path
        if (tail - head > 1) {
          g.strokeStyle = 'rgba(255,90,54,0.35)'; g.lineWidth = 2; g.setLineDash([3, 4]); g.beginPath();
          g.moveTo(penX, penY);
          for (let s = head; s < tail; s++) { const i = s % Q; if (qd[i]) g.lineTo(qx[i], qy[i]); else g.moveTo(qx[i], qy[i]); }
          g.stroke(); g.setLineDash([]);
        }
        // gantry: rails top and bottom, a bridge that moves in x, a carriage that moves in y
        g.fillStyle = C.navy; g.fillRect(PX0 - 30, PY0 - 22, PX1 - PX0 + 60, 12); g.fillRect(PX0 - 30, PY1 + 10, PX1 - PX0 + 60, 12);
        g.fillStyle = 'rgba(42,40,80,0.6)'; g.fillRect(penX - 9, PY0 - 26, 18, PY1 - PY0 + 52);
        g.fillStyle = '#3a3870'; g.fillRect(penX - 16, PY0 - 30, 32, 20); g.fillRect(penX - 16, PY1 + 6, 32, 20);
        const sh = lift * 7;
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(penX + sh, penY + sh, 13, 0, Math.PI * 2); g.fill();
        g.fillStyle = C.amber; g.fillRect(penX - 15, penY - 15 - sh, 30, 30);
        g.fillStyle = INKS[color]; g.beginPath(); g.arc(penX, penY - sh, 6 + lift * 2, 0, Math.PI * 2); g.fill();
        g.strokeStyle = C.cream; g.lineWidth = 2; g.stroke();
        // labels
        g.textBaseline = 'alphabetic'; g.textAlign = 'right'; g.fillStyle = C.cream; g.font = '600 17px system-ui, sans-serif';
        g.globalAlpha = 0.75; g.fillText('queue ' + (tail - head), W - 10, 32);
        g.textAlign = 'left'; g.fillText(penDown && lift < 0.2 ? 'pen down' : 'pen up', 10, 32);
        g.globalAlpha = 0.5; g.font = '18px system-ui, sans-serif';
        g.fillText('drag on the paper to draw, the plotter copies it', 14, H - 12);
        g.globalAlpha = 1;
      };
    },
  });
})();
