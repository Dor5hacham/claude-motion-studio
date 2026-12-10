/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground spring toys: a jack-in-the-box you wind with a crank until it pops, and bobbleheads that nod on a bumpy road (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4spring-jack-box', title: 'Jack-in-the-box you crank', aka: 'jack in the box, wind-up toy, crank handle, pop-up spring, damped spring overshoot, surprise toy', tool: 'Canvas 2D + damped spring', runs: 'CPU',
    notice: 'A toy box shakes more and more while its crank turns, then the lid flips open and a jester shoots out on a coil spring and wobbles until it settles. The jester is one damped spring for height and one for sway, so low damping gives a big overshoot and a long wobble. Drag in circles around the crank to wind it yourself, then grab the head, pull it and let go, or click to bounce it.',
    use: 'spring and overshoot explainers, playful loading states, game feel prototypes',
    params: [
      { key: 'turns', label: 'Turns to pop', min: 1, max: 6, step: 0.5, value: 2 },
      { key: 'stiff', label: 'Spring stiffness', min: 40, max: 400, step: 10, value: 160 },
      { key: 'damp', label: 'Damping', min: 1, max: 14, step: 0.5, value: 3 },
      { key: 'len', label: 'Spring length', min: 60, max: 150, step: 5, value: 115 },
    ],
    prompt: 'A toy jack-in-the-box on a near-black background: a coral box shakes while its crank handle makes {turns} full turns, then the lid flips open and a jester head on a coil spring shoots up {len} pixels and wobbles with a big overshoot, spring stiffness {stiff}, damping {damp}, a burst of confetti, flat vector style in cream, coral, amber and cyan.',
    controls: [{ label: 'Pop now', fn: L => { if (L.pop) L.pop(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const BX = 300, TOP = 252, BW = 150, BH = 84, KX = BX + BW / 2 + 46, KY = TOP + 42, KR = 28, NP = 80;
      const cx = new Float32Array(NP), cy = new Float32Array(NP), cvx = new Float32Array(NP), cvy = new Float32Array(NP), cl = new Float32Array(NP);
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream];
      const rnd = EX.rng(11);
      let wind = 0, crank = -1, popped = false, closing = false, e = 0, ve = 0, a = 0, va = 0, lid = 0, vl = 0;
      let idle = 9, sincePop = 0, down = false, grab = false, pa = 0, mx = 0, hx = BX, hy = TOP;
      const pop = () => {
        sincePop = 0; closing = false;
        if (popped) { ve += 5; va += (rnd() - 0.5) * 8; return; }
        popped = true; wind = 0; ve = 3; va = (rnd() - 0.5) * 5; vl = -14;
        for (let i = 0; i < NP; i++) { cx[i] = BX + (rnd() - 0.5) * 60; cy[i] = TOP; cvx[i] = (rnd() - 0.5) * 520; cvy[i] = -180 - rnd() * 420; cl[i] = 1 + rnd() * 1.2; }
      };
      L.pop = pop;
      stage.addEventListener('pointerdown', ev => {
        const [x, y] = at(stage, ev); mx = x; down = true; idle = 0;
        stage.setPointerCapture(ev.pointerId);
        if (popped && !closing && Math.hypot(x - hx, y - hy) < 46) grab = true;
        else { pa = Math.atan2(y - KY, x - KX); if (popped) pop(); }
      });
      stage.addEventListener('pointermove', ev => {
        const [x, y] = at(stage, ev);
        if (down && grab) {
          const len = L.p.len;
          a = Math.max(-1.3, Math.min(1.3, Math.atan2(x - BX, TOP - y)));
          e = Math.max(0.15, Math.min(200 / len, Math.hypot(x - BX, TOP - y) / len));
          ve = 0; va = 0; sincePop = 0;
        } else if (down) {
          const na = Math.atan2(y - KY, x - KX);
          let dl = na - pa; if (dl > Math.PI) dl -= TAU; if (dl < -Math.PI) dl += TAU;
          pa = na; crank += dl; idle = 0;
          if (!popped) wind += Math.abs(dl) / (TAU * L.p.turns); else va += dl * 0.6;
        } else if (popped && !closing && Math.hypot(x - hx, y - hy) < 36) { va += (x - mx) * 0.05; sincePop = Math.min(sincePop, 2.5); }
        mx = x;
      });
      const up = () => { down = false; grab = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const star = (x, y, r) => {
        g.beginPath();
        for (let i = 0; i < 10; i++) { const q = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); }
        g.closePath(); g.fill();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), len = L.p.len, k = L.p.stiff, c = L.p.damp;
        idle += d;
        if (!popped) {
          if (!down && idle > 1.2) { crank += 5 * d; wind += 5 * d / (TAU * L.p.turns); }
          if (wind >= 1) pop();
        }
        if (popped && !grab) {
          sincePop += d;
          if (sincePop > 4.5) closing = true;
          if (closing) {
            e = Math.max(0, e - d * 2.4); ve = 0; va = 0; a *= 1 - Math.min(1, d * 8);
            if (e <= 0) { popped = false; closing = false; wind = 0; idle = 0.5; }
          } else {
            const h = d / 3, eMax = 200 / len;
            for (let s = 0; s < 3; s++) {
              ve += (k * (1 - e) - c * ve) * h; e += ve * h;
              va += (-k * 0.5 * a - c * 0.6 * va) * h; a += va * h;
              if (e > eMax) { e = eMax; ve = -ve * 0.4; }
              if (e < 0.1) { e = 0.1; ve = Math.abs(ve) * 0.4; }
              if (a > 1.3) { a = 1.3; va = -va * 0.4; }
              if (a < -1.3) { a = -1.3; va = -va * 0.4; }
            }
          }
        }
        const lidT = popped && e > 0.2 ? -2.1 : 0;
        vl += (260 * (lidT - lid) - 11 * vl) * d; lid += vl * d;
        if (lid > 0) { lid = 0; vl = -vl * 0.3; }
        if (lid < -2.7) { lid = -2.7; vl = -vl * 0.3; }
        const Lp = e * len;
        hx = BX + Math.sin(a) * Lp; hy = TOP - Math.cos(a) * Lp;

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, TOP + BH, W, H - TOP - BH);
        const sh = popped ? 0 : Math.sin(t * 47) * wind * wind * 3;
        g.save(); g.translate(sh, 0);
        g.lineCap = 'round'; g.lineJoin = 'round';
        if (popped && Lp > 3) {
          const ux = Math.sin(a), uy = -Math.cos(a), n = 14;
          g.strokeStyle = C.cream; g.lineWidth = 3; g.beginPath(); g.moveTo(BX, TOP);
          for (let i = 1; i < n; i++) { const u = i / n * (Lp - 20), o = (i % 2 ? 11 : -11); g.lineTo(BX + ux * u - uy * o, TOP + uy * u + ux * o); }
          g.lineTo(hx - ux * 20, hy - uy * 20); g.stroke();
          g.save(); g.translate(hx, hy); g.rotate(a + va * 0.03);
          const lag = Math.max(-14, Math.min(14, -va * 3)), sq = Math.max(-0.18, Math.min(0.18, ve * 0.03));
          g.fillStyle = C.coral; g.beginPath();
          for (let i = 0; i <= 6; i++) { g.lineTo(-27 + i * 9, 20); if (i < 6) g.lineTo(-22.5 + i * 9, 32); }
          g.closePath(); g.fill();
          g.fillStyle = C.violet; g.beginPath(); g.moveTo(-22, -10); g.lineTo(-40 + lag, -44); g.lineTo(0, -22); g.closePath(); g.fill();
          g.fillStyle = C.cyan; g.beginPath(); g.moveTo(22, -10); g.lineTo(40 + lag, -44); g.lineTo(0, -22); g.closePath(); g.fill();
          g.fillStyle = C.amber; g.beginPath(); g.arc(-40 + lag, -44, 5, 0, TAU); g.arc(40 + lag, -44, 5, 0, TAU); g.fill();
          g.fillStyle = C.cream; g.beginPath(); g.ellipse(0, 0, 25 * (1 - sq), 25 * (1 + sq), 0, 0, TAU); g.fill();
          g.fillStyle = C.coral; g.globalAlpha = 0.55; g.beginPath(); g.arc(-15, 6, 5, 0, TAU); g.arc(15, 6, 5, 0, TAU); g.fill(); g.globalAlpha = 1;
          g.fillStyle = C.bg; g.beginPath(); g.arc(-9, -4, 3.4, 0, TAU); g.arc(9, -4, 3.4, 0, TAU); g.fill();
          g.strokeStyle = C.bg; g.lineWidth = 2.5; g.beginPath();
          if (Math.abs(ve) > 1.2 || grab) g.ellipse(0, 10, 4, 5, 0, 0, TAU); else g.arc(0, 5, 9, 0.15 * Math.PI, 0.85 * Math.PI);
          g.stroke();
          g.restore();
        }
        g.fillStyle = C.coral; g.beginPath(); g.roundRect(BX - BW / 2, TOP, BW, BH, 6); g.fill();
        g.strokeStyle = C.cream; g.globalAlpha = 0.7; g.lineWidth = 2; g.beginPath(); g.roundRect(BX - BW / 2 + 10, TOP + 10, BW - 20, BH - 20, 4); g.stroke(); g.globalAlpha = 1;
        g.fillStyle = C.amber; star(BX, TOP + BH / 2 + 1, 20);
        g.save(); g.translate(BX - BW / 2, TOP); g.rotate(lid);
        g.fillStyle = C.amber; g.beginPath(); g.roundRect(-4, -12, BW + 8, 12, 4); g.fill();
        g.restore();
        g.globalAlpha = 0.18; g.strokeStyle = C.cream; g.lineWidth = 4; g.beginPath(); g.arc(KX, KY, KR + 13, 0, TAU); g.stroke(); g.globalAlpha = 1;
        if (wind > 0.001) { g.strokeStyle = C.amber; g.beginPath(); g.arc(KX, KY, KR + 13, -Math.PI / 2, -Math.PI / 2 + Math.min(1, wind) * TAU); g.stroke(); }
        g.strokeStyle = C.cream; g.lineWidth = 6; g.beginPath(); g.moveTo(BX + BW / 2, KY); g.lineTo(KX, KY); g.stroke();
        const kx = KX + Math.cos(crank) * KR, ky = KY + Math.sin(crank) * KR;
        g.strokeStyle = C.cream; g.lineWidth = 6; g.beginPath(); g.moveTo(KX, KY); g.lineTo(kx, ky); g.stroke();
        g.fillStyle = C.cream; g.beginPath(); g.arc(KX, KY, 7, 0, TAU); g.fill();
        g.fillStyle = C.cyan; g.beginPath(); g.arc(kx, ky, 9, 0, TAU); g.fill();
        g.restore();
        for (let i = 0; i < NP; i++) {
          if (cl[i] <= 0) continue;
          cl[i] -= d; cvy[i] += 620 * d; cvx[i] *= 1 - d; cx[i] += cvx[i] * d; cy[i] += cvy[i] * d;
          g.globalAlpha = Math.max(0, Math.min(1, cl[i] * 2)); g.fillStyle = cols[i % 6];
          g.fillRect(cx[i] - 3, cy[i] - 3, 6, 4 + 3 * Math.sin(t * 9 + i));
        }
        g.globalAlpha = 1;
        hint(g, popped ? 'grab the head, pull and let go' : 'drag in circles around the crank');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4spring-bobbleheads', title: 'Bobbleheads on a bumpy road', aka: 'bobblehead, nodding dashboard toy, wobble head, spring neck, damped 2D spring', tool: 'Canvas 2D + damped spring', runs: 'CPU',
    notice: 'A row of big-headed toys rides on a shelf, and each road bump sends the heads nodding and swaying until they settle. Each head hangs on a two-axis damped spring and tilts with its sideways offset, so stiffness sets the nod speed and damping sets how long it lasts. Swipe across the heads to flick them, drag one and let go, or click the empty space for a bump.',
    use: 'spring and damping explainers, mascot idle motion, playful reactions in UI',
    params: [
      { key: 'heads', label: 'Heads', min: 1, max: 5, step: 1, value: 3 },
      { key: 'stiff', label: 'Neck stiffness', min: 30, max: 400, step: 10, value: 140 },
      { key: 'damp', label: 'Damping', min: 0.5, max: 12, step: 0.5, value: 2 },
      { key: 'bump', label: 'Bump strength', min: 0, max: 2, step: 0.1, value: 1 },
    ],
    prompt: 'A row of {heads} bobblehead toys with big cream heads on coil spring necks, standing on a shelf that jolts on road bumps of strength {bump}, the heads nodding and swaying on damped springs with stiffness {stiff} and damping {damp}, flat vector style in cream, coral, amber, cyan and violet on a near-black background.',
    controls: [{ label: 'Hit a bump', fn: L => { if (L.bump) L.bump(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAXN = 5, BY = 150;
      const ox = new Float32Array(MAXN), oy = new Float32Array(MAXN), vx = new Float32Array(MAXN), vy = new Float32Array(MAXN);
      const cols = [C.coral, C.cyan, C.amber, C.violet, C.green];
      const rnd = EX.rng(23);
      let grab = -1, mx = 0, my = 0, next = 0.5, shake = 0;
      const count = () => Math.max(1, Math.min(MAXN, L.p.heads | 0));
      const rad = n => n <= 3 ? 44 : n === 4 ? 38 : 32;
      const bump = () => {
        const s = L.p.bump; shake = 1;
        for (let i = 0; i < MAXN; i++) { vy[i] -= s * (240 + rnd() * 200); vx[i] += (rnd() - 0.5) * s * 520; }
      };
      L.bump = bump;
      stage.addEventListener('pointerdown', ev => {
        const [x, y] = at(stage, ev); mx = x; my = y;
        stage.setPointerCapture(ev.pointerId);
        const n = count(), R = rad(n);
        grab = -1;
        for (let i = 0; i < n; i++) if (Math.hypot(x - W * (i + 1) / (n + 1) - ox[i], y - BY - oy[i]) < R + 8) grab = i;
        if (grab < 0) bump();
      });
      stage.addEventListener('pointermove', ev => {
        const [x, y] = at(stage, ev), n = count(), R = rad(n);
        if (grab >= 0 && grab < n) {
          ox[grab] = Math.max(-90, Math.min(90, x - W * (grab + 1) / (n + 1))); oy[grab] = Math.max(-70, Math.min(70, y - BY)); vx[grab] = 0; vy[grab] = 0;
        } else for (let i = 0; i < n; i++) {
          if (Math.hypot(x - W * (i + 1) / (n + 1) - ox[i], y - BY - oy[i]) < R + 6) { vx[i] += (x - mx) * 9; vy[i] += (y - my) * 9; }
        }
        mx = x; my = y;
      });
      const up = () => { grab = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05), n = count(), R = rad(n), k = L.p.stiff, c = L.p.damp, h = d / 3;
        next -= d;
        if (next <= 0) { if (grab < 0) bump(); next = 2.3 + rnd() * 1.3; }
        shake *= Math.exp(-5 * d);
        for (let i = 0; i < n; i++) {
          if (i === grab) continue;
          for (let s = 0; s < 3; s++) {
            vx[i] += (-k * ox[i] - c * vx[i]) * h; ox[i] += vx[i] * h;
            vy[i] += (-k * 1.6 * oy[i] - c * vy[i]) * h; oy[i] += vy[i] * h;
            if (ox[i] > 90 || ox[i] < -90) { ox[i] = Math.max(-90, Math.min(90, ox[i])); vx[i] *= -0.4; }
            if (oy[i] > 40 || oy[i] < -70) { oy[i] = Math.max(-70, Math.min(40, oy[i])); vy[i] *= -0.4; }
          }
        }
        const sy = shake * Math.sin(t * 42) * 4 * L.p.bump;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, 300 + sy, W, H);
        g.lineCap = 'round'; g.lineJoin = 'round';
        for (let i = 0; i < n; i++) {
          const bx = W * (i + 1) / (n + 1), hx = bx + ox[i], hy = BY + oy[i], tl = ox[i] * 0.011, col = cols[i];
          g.fillStyle = col; g.beginPath(); g.roundRect(bx - R * 0.55, 238 + sy, R * 1.1, 64, 10); g.fill();
          g.fillStyle = C.bg; g.globalAlpha = 0.35; g.beginPath(); g.arc(bx, 262 + sy, 5, 0, TAU); g.arc(bx, 282 + sy, 5, 0, TAU); g.fill(); g.globalAlpha = 1;
          const ex = hx - Math.sin(tl) * R * 0.9, ey = hy + Math.cos(tl) * R * 0.9;
          g.strokeStyle = C.cream; g.lineWidth = 3; g.beginPath(); g.moveTo(bx, 240 + sy);
          for (let j = 1; j < 8; j++) { const u = j / 8; g.lineTo(bx + (ex - bx) * u + (j % 2 ? 9 : -9), 240 + sy + (ey - 240 - sy) * u); }
          g.lineTo(ex, ey); g.stroke();
          g.save(); g.translate(hx, hy); g.rotate(tl);
          g.fillStyle = col;
          if (i % 3 === 0) { g.beginPath(); g.moveTo(-R * 0.85, -R * 0.4); g.lineTo(-R * 0.7, -R * 1.25); g.lineTo(-R * 0.15, -R * 0.85); g.closePath(); g.fill(); g.beginPath(); g.moveTo(R * 0.85, -R * 0.4); g.lineTo(R * 0.7, -R * 1.25); g.lineTo(R * 0.15, -R * 0.85); g.closePath(); g.fill(); }
          else if (i % 3 === 1) { g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -R * 0.9); g.lineTo(-vx[i] * 0.03, -R * 1.35); g.stroke(); g.beginPath(); g.arc(-vx[i] * 0.03, -R * 1.35, 6, 0, TAU); g.fill(); }
          g.fillStyle = C.cream; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
          if (i % 3 === 2) { g.fillStyle = col; g.beginPath(); g.arc(0, -R * 0.15, R * 1.02, Math.PI, TAU); g.closePath(); g.fill(); g.fillRect(0, -R * 0.3, R * 1.35, R * 0.16); }
          const lx = Math.max(-4, Math.min(4, vx[i] * 0.02)), ly = Math.max(-3, Math.min(3, vy[i] * 0.02));
          g.fillStyle = C.bg; g.beginPath(); g.arc(-R * 0.35 + lx, R * 0.05 + ly, R * 0.1, 0, TAU); g.arc(R * 0.35 + lx, R * 0.05 + ly, R * 0.1, 0, TAU); g.fill();
          g.fillStyle = col; g.globalAlpha = 0.5; g.beginPath(); g.arc(-R * 0.6, R * 0.35, R * 0.13, 0, TAU); g.arc(R * 0.6, R * 0.35, R * 0.13, 0, TAU); g.fill(); g.globalAlpha = 1;
          g.strokeStyle = C.bg; g.lineWidth = 2.5; g.beginPath(); g.arc(0, R * 0.28, R * 0.28, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
          g.restore();
        }
        hint(g, 'swipe across the heads to flick them');
      };
    },
  });
})();
