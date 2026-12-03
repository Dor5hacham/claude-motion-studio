/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground character faces drawn with simple shapes: a face that follows the pointer and gets dizzy, a crowd of blob faces that look and blink in a wave, and a mood face you shape with sliders (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  EX.add({
    cat: 'play', id: 'w4face-dizzy-watcher', title: 'Face that gets dizzy', aka: 'eyes follow the cursor, pupil tracking, dizzy face, spiral eyes, character look-at', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'A round face watches the pointer with its eyes and turns its head a little toward it. The card measures how fast the pointer circles the face, and that spin fills a dizzy meter; past the limit the eyes turn into spirals, stars orbit the head and the face sways until it recovers. Move the pointer around the face, then circle it fast to make it dizzy.',
    use: 'mascots, loading screens, playful empty states, character rigs',
    params: [
      { key: 'eye', label: 'Eye size', min: 14, max: 40, step: 1, value: 26 },
      { key: 'limit', label: 'Dizzy limit', min: 2, max: 14, step: 0.5, value: 6 },
      { key: 'head', label: 'Head turn', min: 0, max: 1, step: 0.05, value: 0.6 },
    ],
    prompt: 'A round cartoon face whose eyes of size {eye} follow the cursor, head turn {head}; circling the cursor fast fills a dizzy meter with limit {limit}, then the eyes become spirals, little stars orbit the head and it sways, flat vector style in amber, cream and coral on a near-black background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const cx = 320, cy = 175, R = 110;
      let mx = 320, my = 175, idle = 0, lastAng = 0, dizzy = 0, spin = 0, time = 0, lx = 0, ly = 0, blink = 0, nextBlink = 2;
      stage.addEventListener('pointermove', e => { const p = at(stage, e); mx = p[0]; my = p[1]; idle = 0; });
      stage.addEventListener('pointerdown', e => { const p = at(stage, e); mx = p[0]; my = p[1]; idle = 0; stage.setPointerCapture(e.pointerId); });
      lastAng = Math.atan2(my - cy, mx - cx);
      const spiral = (x, y, r, rot) => {
        g.beginPath();
        for (let i = 0; i <= 60; i++) { const a = i * 0.32 + rot, rr = r * i / 60; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
        g.stroke();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; idle += d;
        const p = L.p;
        let tx = mx, ty = my;
        if (idle > 2.5) { tx = cx + Math.cos(time * 0.9) * 230; ty = cy + Math.sin(time * 1.3) * 120; }
        const ang = Math.atan2(ty - cy, tx - cx);
        let da = ang - lastAng; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; lastAng = ang;
        const speed = d > 0 ? Math.abs(da) / d : 0;
        if (idle < 0.3 && Math.hypot(tx - cx, ty - cy) > 30) spin += Math.max(0, speed - 3) * d * 0.6;
        spin = Math.max(0, spin - d * 0.8);
        if (spin > p.limit && dizzy <= 0) dizzy = 3.5;
        if (dizzy > 0) { dizzy -= d; if (dizzy <= 0) spin = 0; }
        const dz = dizzy > 0 ? Math.min(1, dizzy) : 0;
        nextBlink -= d; if (nextBlink < 0) { blink = 0.18; nextBlink = 2 + Math.random() * 3; }
        blink = Math.max(0, blink - d);
        const k = 1 - Math.exp(-d * 10);
        lx += ((tx - cx) / 640 - lx) * k; ly += ((ty - cy) / 360 - ly) * k;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const sway = dz * Math.sin(time * 5) * 0.25;
        const hx = cx + lx * 60 * p.head + Math.sin(time * 5) * 14 * dz, hy = cy + ly * 40 * p.head + Math.sin(time * 1.6) * 4;
        g.save(); g.translate(hx, hy); g.rotate(sway + lx * 0.2 * p.head);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(0, R + 30, R * 0.8, 12, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = C.amber; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
        const ox = lx * 50 * p.head, oy = ly * 40 * p.head;
        g.globalAlpha = 0.45; g.fillStyle = C.coral;
        g.beginPath(); g.arc(-62 + ox, 32 + oy, 16, 0, Math.PI * 2); g.arc(62 + ox, 32 + oy, 16, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
        const er = p.eye;
        for (let s = -1; s <= 1; s += 2) {
          const ex = s * 40 + ox, ey = -18 + oy;
          g.fillStyle = C.cream; g.beginPath(); g.ellipse(ex, ey, er, er * (blink > 0 ? 0.12 : 1.1), 0, 0, Math.PI * 2); g.fill();
          if (blink > 0) continue;
          if (dz > 0) { g.strokeStyle = C.navy; g.lineWidth = 3; spiral(ex, ey, er * 0.85, time * 9 * s); continue; }
          const wx = hx + ex, wy = hy + ey, va = Math.atan2(ty - wy, tx - wx), vd = Math.min(er * 0.5, Math.hypot(tx - wx, ty - wy) * 0.2);
          const pr = er * 0.45;
          g.fillStyle = C.navy; g.beginPath(); g.arc(ex + Math.cos(va - sway) * vd, ey + Math.sin(va - sway) * vd, pr, 0, Math.PI * 2); g.fill();
          g.fillStyle = C.cream; g.beginPath(); g.arc(ex + Math.cos(va - sway) * vd - pr * 0.35, ey + Math.sin(va - sway) * vd - pr * 0.35, pr * 0.3, 0, Math.PI * 2); g.fill();
        }
        g.strokeStyle = C.navy; g.lineWidth = 6; g.lineCap = 'round';
        const meter = clamp(spin / p.limit, 0, 1);
        g.beginPath();
        if (dz > 0) { for (let i = 0; i <= 20; i++) { const x = -34 + i * 3.4 + ox, y = 48 + oy + Math.sin(i * 1.2 + time * 12) * 5; if (i) g.lineTo(x, y); else g.moveTo(x, y); } }
        else { const curve = 22 - meter * 34; g.moveTo(-34 + ox, 44 + oy); g.quadraticCurveTo(ox, 44 + oy + curve, 34 + ox, 44 + oy); }
        g.stroke();
        g.restore();
        if (dz > 0) {
          for (let i = 0; i < 5; i++) {
            const a = time * 3 + i * Math.PI * 2 / 5, sx = hx + Math.cos(a) * 120, sy = hy - R - 10 + Math.sin(a) * 22;
            g.fillStyle = i % 2 ? C.cream : C.cyan; g.beginPath();
            for (let j = 0; j < 10; j++) { const rr = j % 2 ? 4 : 10, aa = j * Math.PI / 5 + time * 4; g.lineTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr); }
            g.closePath(); g.fill();
          }
        }
        g.fillStyle = 'rgba(244,236,220,0.15)'; g.fillRect(20, 20, 120, 10);
        g.fillStyle = dz > 0 ? C.coral : C.violet; g.fillRect(20, 20, 120 * (dz > 0 ? 1 : meter), 10);
        g.globalAlpha = 0.6; g.fillStyle = C.cream; g.font = '15px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(dz > 0 ? 'dizzy' : 'dizzy meter', 20, 36); g.globalAlpha = 1;
        hint(g, 'move the pointer, then circle the face fast');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4face-blob-crowd', title: 'Blob crowd that turns to look', aka: 'crowd of faces, look-at wave, blink wave, audience reaction, staggered heads', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'A crowd of squishy blob faces sits in rows and watches a wandering spot. Each blob turns its eyes and leans toward the target with its own small delay, and a tap sends a ring outward so the blobs jump and blink in a wave as it passes them. Tap or drag anywhere to make the whole crowd look and ripple.',
    use: 'audience reactions, onboarding mascots, stagger timing demos, team pages',
    params: [
      { key: 'cols', label: 'Blobs per row', min: 5, max: 14, step: 1, value: 9 },
      { key: 'wave', label: 'Wave speed', min: 100, max: 900, step: 10, value: 380, unit: 'px/s' },
      { key: 'jump', label: 'Jump height', min: 0, max: 40, step: 1, value: 18 },
      { key: 'lag', label: 'Look delay', min: 0, max: 1, step: 0.05, value: 0.4 },
    ],
    prompt: 'A crowd of squishy blob faces in rows, {cols} per row, all turning their eyes toward a tap with look delay {lag}; each tap sends a ring outward at {wave} px/s so the blobs jump up to {jump} px and blink in a wave, flat vector style in coral, amber, cyan and violet on a near-black background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAX = 4 * 14, ROWS = 4;
      const bx = new Float32Array(MAX), by = new Float32Array(MAX), lx = new Float32Array(MAX), ly = new Float32Array(MAX), jy = new Float32Array(MAX), jv = new Float32Array(MAX), bl = new Float32Array(MAX), hit = new Float32Array(MAX), hue = new Uint8Array(MAX);
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.green];
      for (let i = 0; i < MAX; i++) hue[i] = (i * 7 + (i >> 2)) % cols.length;
      let n = 0, nc = 0, rad = 20, tx = 320, ty = 120, time = 0, idle = 99, ringX = 320, ringY = 100, ringT = -1, autoT = 1.2;
      const layout = () => {
        nc = L.p.cols | 0; n = nc * ROWS; const sp = 600 / nc; rad = Math.min(sp * 0.42, 25);
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < nc; c++) {
          const i = r * nc + c; bx[i] = 20 + sp * (c + 0.5) + (r % 2 ? sp * 0.25 : -sp * 0.25); by[i] = 128 + r * 50; hit[i] = 0;
        }
      };
      layout();
      const tap = (x, y) => { ringX = x; ringY = y; ringT = 0; for (let i = 0; i < n; i++) hit[i] = 0; };
      stage.addEventListener('pointerdown', e => { const p = at(stage, e); tx = p[0]; ty = p[1]; idle = 0; tap(tx, ty); stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { const p = at(stage, e); tx = p[0]; ty = p[1]; idle = 0; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; idle += d;
        const p = L.p;
        if ((p.cols | 0) !== nc) layout();
        if (idle > 3) {
          tx = 320 + Math.cos(time * 0.7) * 260; ty = 70 + Math.sin(time * 1.1) * 50;
          autoT -= d; if (autoT < 0) { autoT = 2.6; tap(tx, ty); }
        }
        if (ringT >= 0) { ringT += d; if (ringT * p.wave > 900) ringT = -1; }
        const rr = ringT * p.wave;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        if (ringT >= 0) { g.strokeStyle = C.cream; g.globalAlpha = Math.max(0, 0.4 - rr / 2400); g.lineWidth = 3; g.beginPath(); g.arc(ringX, ringY, rr, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
        g.fillStyle = C.cream; g.globalAlpha = 0.8; g.beginPath(); g.arc(tx, ty, 6, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
        const k = 1 - Math.exp(-d * (2 + (1 - p.lag) * 14));
        for (let i = 0; i < n; i++) {
          if (ringT >= 0 && !hit[i] && Math.hypot(bx[i] - ringX, by[i] - ringY) < rr) { hit[i] = 1; jv[i] = -Math.sqrt(2 * 900 * p.jump); bl[i] = 0.2; }
          jv[i] += 900 * d; jy[i] += jv[i] * d; if (jy[i] > 0) { jy[i] = 0; jv[i] = 0; }
          if (bl[i] > 0) bl[i] -= d; else if (Math.random() < d * 0.08) bl[i] = 0.15;
          const kk = k * (0.6 + 0.4 * ((i * 37) % 10) / 10);
          const dx = tx - bx[i], dy = ty - by[i], dl = Math.hypot(dx, dy) || 1;
          lx[i] += (dx / dl - lx[i]) * kk; ly[i] += (dy / dl - ly[i]) * kk;
        }
        for (let i = 0; i < n; i++) {
          const squash = clamp(-jv[i] / 900, -0.3, 0.3), breathe = Math.sin(time * 2 + i) * 0.03;
          const x = bx[i] + lx[i] * rad * 0.25, y = by[i] + jy[i] + Math.sin(time * 2 + i) * 1.5, rx = rad * (1 - squash * 0.5 - breathe), ry = rad * (1 + squash + breathe);
          g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(bx[i], by[i] + rad, rad * 0.8, 5, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = cols[hue[i]]; g.beginPath(); g.ellipse(x, y, rx, ry, lx[i] * 0.15, 0, Math.PI * 2); g.fill();
          const fx = x + lx[i] * rad * 0.3, fy = y + ly[i] * rad * 0.25 - rad * 0.1, er = rad * 0.26;
          for (let s = -1; s <= 1; s += 2) {
            const ex = fx + s * rad * 0.34;
            g.fillStyle = C.cream; g.beginPath(); g.ellipse(ex, fy, er, bl[i] > 0 ? er * 0.15 : er, 0, 0, Math.PI * 2); g.fill();
            if (bl[i] <= 0) { g.fillStyle = C.navy; g.beginPath(); g.arc(ex + lx[i] * er * 0.5, fy + ly[i] * er * 0.5, er * 0.5, 0, Math.PI * 2); g.fill(); }
          }
          g.strokeStyle = C.navy; g.lineWidth = Math.max(1.5, rad * 0.08); g.beginPath();
          if (jv[i] < -50) g.arc(fx, fy + rad * 0.45, rad * 0.14, 0, Math.PI * 2);
          else { g.moveTo(fx - rad * 0.2, fy + rad * 0.4); g.quadraticCurveTo(fx, fy + rad * 0.55, fx + rad * 0.2, fy + rad * 0.4); }
          g.stroke();
        }
        hint(g, 'tap or drag to make the crowd look');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4face-mood-sculptor', title: 'Mood face you sculpt', aka: 'facial expression rig, emotion sliders, brow and mouth blend, surprise reaction, character emotion', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'A big cartoon face shows a mood built from three numbers: brow angle, mouth curve and eye openness, each eased toward its slider so the face slides between moods. A click sets off a surprise: the brows shoot up, the eyes go wide, the mouth makes an O and the head pops, then it settles back. Move the sliders to sculpt the mood, drag to make the face look around, and click it for surprise.',
    use: 'avatar builders, feedback widgets, emotion explainers, character animation rigs',
    params: [
      { key: 'brow', label: 'Brows (angry to sad)', min: -1, max: 1, step: 0.05, value: 0.1 },
      { key: 'mouth', label: 'Mouth (frown to smile)', min: -1, max: 1, step: 0.05, value: 0.6 },
      { key: 'open', label: 'Eye openness', min: 0.1, max: 1, step: 0.05, value: 0.8 },
      { key: 'blush', label: 'Blush', min: 0, max: 1, step: 0.05, value: 0.4 },
    ],
    prompt: 'A big cartoon face whose expression is built from brow angle {brow}, mouth curve {mouth}, eye openness {open} and blush {blush}, the features easing smoothly between moods, a click makes it gasp in surprise with raised brows, wide eyes and an O mouth, flat vector style in cream, coral and cyan on a near-black background.',
    controls: [{ label: 'Surprise', fn: L => { if (L.surprise) L.surprise(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const cx = 320, cy = 170, R = 120;
      let brow = 0, mouth = 0, open = 1, sur = 0, pop = 0, popV = 0, tx = 320, ty = 170, lx = 0, ly = 0, idle = 99, time = 0, blink = 0, nextBlink = 1.5;
      L.surprise = () => { sur = 1.6; popV = -260; };
      stage.addEventListener('pointerdown', e => { const p = at(stage, e); tx = p[0]; ty = p[1]; idle = 0; L.surprise(); stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { const p = at(stage, e); tx = p[0]; ty = p[1]; idle = 0; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d; idle += d;
        const p = L.p;
        if (idle > 2.5) { tx = cx + Math.sin(time * 0.6) * 200; ty = cy + Math.sin(time * 0.9) * 90; }
        sur = Math.max(0, sur - d); const s = clamp(sur / 0.6, 0, 1);
        const k = 1 - Math.exp(-d * 8);
        brow += ((p.brow * (1 - s) + 0.35 * s) - brow) * k;
        mouth += (p.mouth * (1 - s) - mouth) * k;
        open += ((p.open * (1 - s) + 1.25 * s) - open) * k * 1.5;
        popV += (-pop * 300 - popV * 10) * d; pop += popV * d;
        nextBlink -= d; if (nextBlink < 0) { blink = 0.16; nextBlink = 2 + Math.random() * 3; }
        blink = Math.max(0, blink - d);
        lx += (clamp((tx - cx) / 300, -1, 1) - lx) * k; ly += (clamp((ty - cy) / 180, -1, 1) - ly) * k;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const sc = 1 + pop * 0.004 + Math.sin(time * 2) * 0.01;
        g.save(); g.translate(cx + lx * 14, cy + ly * 8 + pop * 0.3); g.scale(sc, sc);
        g.fillStyle = C.cream; g.beginPath(); g.ellipse(0, 0, R, R * 1.05, 0, 0, Math.PI * 2); g.fill();
        const ox = lx * 30, oy = ly * 20;
        if (p.blush > 0) { g.globalAlpha = p.blush * 0.6; g.fillStyle = C.coral; g.beginPath(); g.ellipse(-70 + ox, 30 + oy, 22, 13, 0, 0, Math.PI * 2); g.ellipse(70 + ox, 30 + oy, 22, 13, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
        const op = blink > 0 ? 0.08 : open;
        for (let sd = -1; sd <= 1; sd += 2) {
          const ex = sd * 44 + ox, ey = -20 + oy;
          g.fillStyle = C.bg; g.beginPath(); g.ellipse(ex, ey, 22, Math.max(2, 26 * op), 0, 0, Math.PI * 2); g.fill();
          if (op > 0.2) {
            g.save(); g.beginPath(); g.ellipse(ex, ey, 22, 26 * op, 0, 0, Math.PI * 2); g.clip();
            g.fillStyle = C.cyan; g.beginPath(); g.arc(ex + lx * 8, ey + ly * 8, 12 - s * 4, 0, Math.PI * 2); g.fill();
            g.fillStyle = C.cream; g.beginPath(); g.arc(ex + lx * 8 - 4, ey + ly * 8 - 5, 4, 0, Math.PI * 2); g.fill();
            g.restore();
          }
          const by = ey - 26 * Math.max(op, 0.4) - 16 - s * 22;
          g.strokeStyle = C.bg; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath();
          g.moveTo(ex - sd * 24, by - brow * 12); g.lineTo(ex + sd * 24, by + brow * 12);
          g.stroke();
        }
        const my = 52 + oy, mw = 46 - s * 22;
        g.strokeStyle = C.bg; g.lineWidth = 8;
        if (s > 0.05) {
          g.fillStyle = C.navy; g.beginPath(); g.ellipse(ox, my + 4, mw * 0.7, 10 + s * 18, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        } else {
          g.beginPath(); g.moveTo(ox - mw, my - mouth * 6); g.quadraticCurveTo(ox, my + mouth * 40, ox + mw, my - mouth * 6); g.stroke();
        }
        g.restore();
        if (s > 0.05) {
          g.globalAlpha = s; g.strokeStyle = C.amber; g.lineWidth = 4; g.lineCap = 'round';
          for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.28, r0 = 150 + (1 - s) * 30; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * (r0 + 22), cy + Math.sin(a) * (r0 + 22)); g.stroke(); }
          g.globalAlpha = 1;
        }
        hint(g, 'move the sliders, drag to look, click for surprise');
      };
    },
  });
})();
