/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground pizza toy: a pizza you slice into polygon pieces with a cutting wheel (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };


  EX.add({
    cat: 'play', id: 'w4pizza-slice-cutter', title: 'Pizza cutter', aka: 'slice the pizza, cutting wheel, polygon split, convex clipping, pieces drift apart', tool: 'Canvas 2D + convex polygon clipping', runs: 'CPU',
    notice: 'A cutting wheel rolls across a pizza and every pass splits it into more pieces that slide apart. Each piece is a convex polygon, a cut is a straight line that clips every polygon into two halves, and each half moves away from the line. Drag across the pizza to make your own cuts, as many as you like.',
    use: 'food apps, playful share screens, geometry lessons on polygon clipping',
    params: [
      { key: 'gap', label: 'Gap between pieces', min: 2, max: 30, step: 1, value: 10 },
      { key: 'toppings', label: 'Toppings', min: 8, max: 60, step: 1, value: 30 },
      { key: 'cuts', label: 'Cuts per pizza', min: 2, max: 9, step: 1, value: 5 },
    ],
    prompt: 'A top view of a pizza with {toppings} toppings on a dark background, a cutting wheel rolls across it in straight lines, each cut splits the pizza into more convex pieces that slide {gap} pixels apart, after {cuts} cuts the pieces fly outward and a fresh pizza pops in',
    controls: [{ label: 'New pizza', fn: L => { if (L.serve) L.serve(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const CX = 320, CY = 186, RP = 124, MAXP = 48;
      /** @type {{pts: number[], ox: number, oy: number, tx: number, ty: number, mx: number, my: number}[]} */
      let pieces = [];
      /** @type {number[]} */
      const tops = [];
      let nTop = 0, cuts = 0, time = 0, born = 0, lastCut = 0, outT = -1, idle = 9, down = false;
      let dx0 = 0, dy0 = 0, px = 0, py = 0, wx = 80, wy = 60, sx = 0, sy = 0, ex = 0, ey = 0, sweep = -1, wait = 1;
      const mk = (pts, ox, oy, tx, ty) => {
        let mx = 0, my = 0; const n = pts.length / 2;
        for (let i = 0; i < n; i++) { mx += pts[i * 2]; my += pts[i * 2 + 1]; }
        return { pts, ox, oy, tx, ty, mx: mx / n, my: my / n };
      };
      const fill = () => {
        nTop = Math.round(L.p.toppings); tops.length = 0;
        for (let i = 0; i < nTop; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * RP * 0.78; tops.push(Math.cos(a) * r, Math.sin(a) * r, i % 4, Math.random() * TAU); }
      };
      const fresh = () => {
        const pts = [];
        for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; pts.push(Math.cos(a) * RP, Math.sin(a) * RP); }
        pieces = [mk(pts, 0, 0, 0, 0)]; cuts = 0; born = time; lastCut = time; outT = -1; sweep = -1; wait = 1; fill();
      };
      const split = (pts, ax, ay, nx, ny) => {
        const A = [], B = [], n = pts.length / 2;
        let pa = false, pb = false;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, x1 = pts[i * 2], y1 = pts[i * 2 + 1], x2 = pts[j * 2], y2 = pts[j * 2 + 1];
          const s1 = (x1 - ax) * nx + (y1 - ay) * ny, s2 = (x2 - ax) * nx + (y2 - ay) * ny;
          if (s1 >= 0) { A.push(x1, y1); if (s1 > 1) pa = true; }
          if (s1 <= 0) { B.push(x1, y1); if (s1 < -1) pb = true; }
          if ((s1 > 0 && s2 < 0) || (s1 < 0 && s2 > 0)) { const u = s1 / (s1 - s2), ix = x1 + (x2 - x1) * u, iy = y1 + (y2 - y1) * u; A.push(ix, iy); B.push(ix, iy); }
        }
        return pa && pb && A.length >= 6 && B.length >= 6 ? [A, B] : null;
      };
      const cut = (x1, y1, x2, y2) => {
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
        if (len < 12 || outT >= 0) return;
        const nx = -dy / len, ny = dx / len, gp = L.p.gap / 2, out = [];
        let hit = false;
        for (const p of pieces) {
          const ax = x1 - CX - p.tx, ay = y1 - CY - p.ty;
          const sp = pieces.length + out.length < MAXP * 2 && out.length < MAXP ? split(p.pts, ax, ay, nx, ny) : null;
          if (sp) {
            hit = true;
            out.push(mk(sp[0], p.ox, p.oy, p.tx + nx * gp, p.ty + ny * gp), mk(sp[1], p.ox, p.oy, p.tx - nx * gp, p.ty - ny * gp));
          } else {
            const s = (p.mx - ax) * nx + (p.my - ay) * ny > 0 ? 1 : -1;
            p.tx += nx * gp * s; p.ty += ny * gp * s; out.push(p);
          }
        }
        pieces = out;
        if (hit) { cuts++; lastCut = time; }
      };
      const serve = () => {
        if (outT >= 0) return;
        outT = 0; sweep = -1;
        for (const p of pieces) { const m = Math.hypot(p.mx + p.tx, p.my + p.ty) || 1; p.tx += (p.mx + p.tx) / m * 520; p.ty += (p.my + p.ty) / m * 520; if (pieces.length === 1) p.tx += 700; }
      };
      L.serve = serve;
      fresh();
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); idle = 0; down = true; dx0 = px = x; dy0 = py = y; sweep = -1; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); px = x; py = y; if (down) idle = 0; });
      const up = () => { if (down) { down = false; idle = 0; cut(dx0, dy0, px, py); } };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const wheel = (x, y, a) => {
        g.save(); g.translate(x, y); g.rotate(a);
        g.fillStyle = C.cream; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill();
        g.strokeStyle = C.navy; g.lineWidth = 2; g.beginPath();
        for (let i = 0; i < 3; i++) { const b = i * Math.PI / 3; g.moveTo(Math.cos(b) * 11, Math.sin(b) * 11); g.lineTo(-Math.cos(b) * 11, -Math.sin(b) * 11); }
        g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill();
        g.restore();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; idle += d;
        const auto = idle > 2.5;
        if (Math.round(L.p.toppings) !== nTop) fill();
        if (outT >= 0) { outT += d; if (outT > 0.75) fresh(); }
        else if (auto && !down) {
          if (sweep >= 0) {
            sweep += d / 0.5;
            const u = Math.min(1, sweep), e = u * u * (3 - 2 * u);
            wx = sx + (ex - sx) * e; wy = sy + (ey - sy) * e;
            if (sweep >= 1) { cut(sx, sy, ex, ey); sweep = -1; wait = 0.9; }
          } else if (cuts >= Math.round(L.p.cuts)) { if (time - lastCut > 1.5) serve(); }
          else {
            wait -= d;
            if (wait <= 0) {
              const a = Math.random() * TAU, off = (Math.random() - 0.5) * RP * 0.9, R2 = RP + 44;
              const mx = CX - Math.sin(a) * off, my = CY + Math.cos(a) * off;
              sx = mx - Math.cos(a) * R2; sy = my - Math.sin(a) * R2; ex = mx + Math.cos(a) * R2; ey = my + Math.sin(a) * R2;
              wx = sx; wy = sy; sweep = 0;
            }
          }
        }
        if (down) { wx = px; wy = py; }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.beginPath(); g.arc(CX, CY, RP + 30, 0, TAU); g.fill();
        const k = Math.min(1, d * 9), bs = Math.min(1, (time - born) / 0.35), sc = 1 - (1 - bs) * (1 - bs) * (1 - bs);
        for (let i = 0; i < pieces.length; i++) {
          const p = pieces[i];
          p.ox += (p.tx - p.ox) * k; p.oy += (p.ty - p.oy) * k;
          const br = 1 + 0.05 * Math.sin(time * 2.2 + i);
          g.save(); g.translate(CX + p.ox * br, CY + p.oy * br); g.scale(sc, sc);
          g.beginPath();
          for (let j = 0; j < p.pts.length; j += 2) { if (j) g.lineTo(p.pts[j], p.pts[j + 1]); else g.moveTo(p.pts[j], p.pts[j + 1]); }
          g.closePath(); g.clip();
          g.fillStyle = C.cream; g.fillRect(-RP, -RP, RP * 2, RP * 2);
          g.fillStyle = C.coral; g.beginPath(); g.arc(0, 0, RP * 0.88, 0, TAU); g.fill();
          for (let j = 0; j < tops.length; j += 4) {
            const kind = tops[j + 2], x = tops[j], y = tops[j + 1], pulse = 1 + 0.08 * Math.sin(time * 3 + j);
            if (kind === 0) { g.fillStyle = C.cream; g.beginPath(); g.arc(x, y, 11 * pulse, 0, TAU); g.fill(); }
            else if (kind === 1) { g.fillStyle = C.green; g.beginPath(); g.ellipse(x, y, 10, 4.5, tops[j + 3], 0, TAU); g.fill(); }
            else if (kind === 2) { g.strokeStyle = C.navy; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y, 5.5, 0, TAU); g.stroke(); }
            else { g.fillStyle = C.amber; g.beginPath(); g.ellipse(x, y, 8, 3.5, tops[j + 3], 0, TAU); g.fill(); }
          }
          g.restore();
        }
        if (down) {
          g.strokeStyle = C.cyan; g.lineWidth = 2; g.setLineDash([7, 6]);
          g.beginPath(); g.moveTo(dx0, dy0); g.lineTo(px, py); g.stroke(); g.setLineDash([]);
        } else if (sweep >= 0) {
          g.strokeStyle = C.cyan; g.globalAlpha = 0.6; g.lineWidth = 2;
          g.beginPath(); g.moveTo(sx, sy); g.lineTo(wx, wy); g.stroke(); g.globalAlpha = 1;
        }
        wheel(wx, wy, time * 5);
        g.font = '19px system-ui, sans-serif'; g.textBaseline = 'alphabetic'; g.fillStyle = C.cream;
        g.globalAlpha = 0.5; g.textAlign = 'left'; g.fillText('drag across the pizza to slice it', 14, H - 14);
        g.globalAlpha = 0.8; g.textAlign = 'right'; g.fillText(pieces.length + (pieces.length === 1 ? ' piece' : ' pieces'), W - 14, 28);
        g.globalAlpha = 1; g.textAlign = 'left';
      };
    },
  });
})();
