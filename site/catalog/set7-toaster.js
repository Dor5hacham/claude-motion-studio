/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground toaster toy: press the lever, watch the coils glow and the toaster shake, then the toast pops, flips and lands on a plate (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 12); g.globalAlpha = 1; };
  /** @param {string} h @returns {number[]} */
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const lerpA = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const mixc = (a, b, t) => 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')';

  EX.add({
    cat: 'play', id: 'w4toast-pop-up-toaster', title: 'Pop-up toaster', aka: 'retro toaster toy, toast pop, anticipation and overshoot, flipping toast, squash and stretch landing, breakfast machine', tool: 'Canvas 2D + springs and ballistic arcs', runs: 'CPU',
    notice: 'A retro toaster waits with two slices of bread. Press the lever and the coils glow, the timer ticks and the toaster shakes harder and harder, then both slices pop out with a big overshoot, flip through the air with squash and stretch and stack up on the plate. Drag the lever down (or click the toaster), and click again while it heats to pop the toast early.',
    use: 'anticipation and follow-through practice, success and loading moments, playful hero sections',
    params: [
      { key: 'darkness', label: 'Toast darkness', min: 0, max: 1, step: 0.05, value: 0.55 },
      { key: 'power', label: 'Pop power', min: 0.6, max: 1.8, step: 0.05, value: 1.1 },
      { key: 'time', label: 'Toast time (s)', min: 1, max: 6, step: 0.5, value: 2.5 },
    ],
    prompt: 'A retro coral toaster on a dark kitchen counter: the lever is pressed down, the coils glow amber, the timer ticks and the toaster shakes with anticipation for {time} seconds, then two slices toasted to darkness {darkness} pop up with power {power}, overshoot, flip in the air with squash and stretch and land in a stack on a cream plate, flat vector style in coral, cream and amber on a near-black background.',
    controls: [{ label: 'Toast now', fn: L => { if (L.go) L.go(); } }, { label: 'Clear plate', fn: L => { if (L.clear) L.clear(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const TX = 220, TY = 306, PX = 492, PY = 314, GR = 1500, MAXS = 9;
      const CR = rgb(C.cream), CA = rgb(C.amber), CB = rgb(C.bg), CN = rgb(C.navy), CO = rgb(C.coral);
      const BROWN = lerpA(CA, CB, 0.5), BURNT = lerpA(CA, CB, 0.86);
      const toastCol = b => b < 0.4 ? mixc(CR, CA, b / 0.4) : b < 0.75 ? mixc(CA, BROWN, (b - 0.4) / 0.35) : mixc(BROWN, BURNT, Math.min(1, (b - 0.75) / 0.25));
      const crustCol = b => toastCol(Math.min(1, b * 0.8 + 0.35));
      // two slices: st 0 in slot, 1 flying, 2 landed, 3 dropping into the slot
      const T = [0, 1].map(i => ({ i, slot: i ? 38 : -38, st: 0, b: 0, x: 0, y: 0, x0: 0, y0: 0, vx: 0, vy: 0, ft: 0, fT: 1, om: 0, pom: 0, tx: 0, ty: 0 }));
      /** @type {{x:number,y:number,b:number,sq:number,sqv:number}[]} */
      const stack = [];
      const NP = 260;
      const qx = new Float32Array(NP), qy = new Float32Array(NP), qvx = new Float32Array(NP), qvy = new Float32Array(NP), ql = new Float32Array(NP), qk = new Uint8Array(NP), qs = new Float32Array(NP);
      let qi = 0;
      const emit = (k, x, y, vx, vy, s) => { qx[qi] = x; qy[qi] = y; qvx[qi] = vx; qvy[qi] = vy; ql[qi] = 1; qk[qi] = k; qs[qi] = s; qi = (qi + 1) % NP; };
      const ticks = new Float32Array(6).fill(9);
      let tickI = 0, tickN = 0;
      let ph = 'idle', pt = 0, idleT = 0, lv = 0, lvV = 0, lvS = 0, ts = 0, tsV = 0, coil = 0, shake = 0, prog = 0, ding = 9, time = 0;
      let grab = false, moved = false, pressY = 0, lv0 = 0, hov = false, pw = 0, pwV = 0, smokeAcc = 0;

      const press = () => { if (ph === 'idle') { ph = 'press'; pt = 0; lvS = lv; grab = false; } };
      const pop = () => {
        if (ph !== 'heat') return;
        ph = 'fly'; pt = 0; lvV = -16; tsV += 4.2; ding = 0;
        for (const t of T) {
          const p = L.p.power * (t.i ? 0.9 : 1.04);
          const n = stack.length + t.i;
          t.st = 1; t.ft = 0;
          t.x0 = TX + t.slot; t.y0 = TY - 104;
          t.vy = -560 * p;
          t.tx = PX + (t.i ? 12 : -12) + (Math.random() - 0.5) * 10;
          t.ty = PY - 9 - Math.min(n, MAXS) * 12;
          const dy = t.ty - t.y0;
          t.fT = (-t.vy + Math.sqrt(Math.max(1, t.vy * t.vy + 2 * GR * dy))) / GR;
          t.vx = (t.tx - t.x0) / t.fT;
          const k = Math.max(1, Math.round(t.fT * 1.8));
          t.pom = (k * Math.PI + Math.PI / 2) / t.fT;
          t.om = (t.fT > 0.85 ? (t.i ? -1 : 1) * 2 * Math.PI : 0) / t.fT;
        }
      };
      const reload = () => {
        if (stack.length >= MAXS) clearPlate();
        for (const t of T) { t.st = 3; t.b = 0; t.y = -70 - t.i * 70; t.vy = 0; }
        ph = 'reload'; pt = 0;
      };
      const clearPlate = () => {
        for (const s of stack) for (let k = 0; k < 6; k++) emit(0, s.x + (Math.random() - 0.5) * 60, s.y, (Math.random() - 0.5) * 260, -120 - Math.random() * 200, 2 + Math.random() * 2);
        stack.length = 0; pwV += 3;
      };
      L.go = () => { if (ph === 'heat') pop(); else press(); };
      L.clear = clearPlate;

      stage.addEventListener('pointerdown', e => {
        const [, y] = at(stage, e);
        idleT = 0;
        if (ph === 'heat') { pop(); return; }
        if (ph !== 'idle') return;
        grab = true; moved = false; pressY = y; lv0 = lv;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e);
        hov = x > TX - 120 && x < TX + 160 && y > TY - 190 && y < TY + 10;
        if (!grab) return;
        if (Math.abs(y - pressY) > 6) moved = true;
        lv = Math.max(0, Math.min(1, lv0 + (y - pressY) / 80)); lvV = 0;
      });
      const up = () => { if (!grab) return; grab = false; if (!moved || lv > 0.55) press(); };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { hov = false; });

      // slice of bread centred on 0,0, about 64 x 76
      const slice = (b, back) => {
        g.beginPath();
        g.moveTo(-28, 37); g.lineTo(-28, -16);
        g.bezierCurveTo(-40, -22, -38, -42, -18, -38);
        g.bezierCurveTo(-8, -45, 8, -45, 18, -38);
        g.bezierCurveTo(38, -42, 40, -22, 28, -16);
        g.lineTo(28, 37); g.closePath();
        g.fillStyle = crustCol(b); g.fill();
        g.save(); g.translate(0, 3); g.scale(0.8, 0.84);
        g.fillStyle = back ? toastCol(b * 0.9 + 0.05) : toastCol(b); g.fill();
        g.restore();
        if (b > 0.25) {
          g.strokeStyle = crustCol(b); g.globalAlpha = Math.min(0.6, (b - 0.25) * 1.5); g.lineWidth = 3;
          g.beginPath(); g.moveTo(-14, -10); g.lineTo(14, 18); g.moveTo(-14, 10); g.lineTo(6, 30); g.moveTo(-4, -22); g.lineTo(18, 0); g.stroke();
          g.globalAlpha = 1;
        }
      };
      const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

      // flying toast with squash and stretch along the velocity; rising toast is drawn behind the toaster so it leaves through the slot
      const drawFly = rising => {
        for (const s of T) {
          if (s.st !== 1) continue;
          const ft = s.ft, x = s.x0 + s.vx * ft, y = s.y0 + s.vy * ft + 0.5 * GR * ft * ft;
          const vy = s.vy + GR * ft;
          if ((vy < 0) !== rising) continue;
          const sp = Math.hypot(s.vx, vy), va = Math.atan2(vy, s.vx);
          const st = 1 + Math.min(0.45, sp / 1800), phi = s.pom * ft, flat = Math.max(0.2, Math.abs(Math.cos(phi)));
          const late = Math.min(1, ft / 0.12);
          g.save(); g.translate(x, y); g.rotate(va); g.scale(st, 1 / st); g.rotate(s.om * ft - va); g.scale(1 + (1 - late) * -0.25, flat * (1 + (1 - late) * 0.3));
          slice(s.b, Math.cos(phi) < 0); g.restore();
        }
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; pt += d;
        const P = L.p;
        // phases
        if (ph === 'idle') {
          if (!grab) { idleT += d; if (idleT > 2.2) press(); }
        } else if (ph === 'press') {
          const u = Math.min(1, pt / 0.24);
          lv = lvS + (1 - lvS) * u * u;
          if (u >= 1) { ph = 'heat'; pt = 0; tickN = 0; }
        } else if (ph === 'heat') {
          prog = Math.min(1, pt / P.time);
          lv = 1;
          for (const s of T) if (s.st === 0) s.b = P.darkness * prog;
          if (pt > tickN * 0.5) { ticks[tickI] = 0; tickI = (tickI + 1) % ticks.length; tickN++; }
          if (P.darkness * prog > 0.62) {
            smokeAcc += d * 40 * (P.darkness * prog - 0.55);
            while (smokeAcc > 1) { smokeAcc--; const s = T[Math.random() < 0.5 ? 0 : 1]; emit(1, TX + s.slot + (Math.random() - 0.5) * 50, TY - 136, (Math.random() - 0.5) * 20, -40 - Math.random() * 40, 8 + Math.random() * 8); }
          }
          if (pt >= P.time) pop();
        } else if (ph === 'fly') {
          let done = 0;
          for (const s of T) {
            if (s.st !== 1) { done++; continue; }
            s.ft += d;
            if (s.ft >= s.fT) {
              s.st = 2; done++;
              stack.push({ x: s.tx, y: s.ty, b: s.b, sq: 0, sqv: 7 + P.power * 3 });
              pwV += 1.6;
              for (let k = 0; k < 12; k++) emit(0, s.tx + (Math.random() - 0.5) * 50, s.ty, (Math.random() - 0.5) * 300, -80 - Math.random() * 220, 1.5 + Math.random() * 2.5);
            }
          }
          if (done === 2) { ph = 'rest'; pt = 0; }
        } else if (ph === 'rest') {
          if (pt > 0.8) reload();
        } else if (ph === 'reload') {
          let ok = 0;
          for (const s of T) {
            if (s.st !== 3) { ok++; continue; }
            s.vy += GR * d; s.y += s.vy * d;
            const rest = TY - 142;
            if (s.y >= rest) { s.y = rest; s.vy = -s.vy * 0.38; if (Math.abs(s.vy) < 70) { s.st = 0; s.vy = 0; } }
          }
          if (ok === 2) { ph = 'idle'; idleT = 0; }
        }
        if (ph !== 'heat') prog = Math.max(0, prog - d * 2);
        // springs
        if (ph !== 'press' && ph !== 'heat' && !grab) { lvV += (-lv * 320 - lvV * 11) * d; lv += lvV * d; }
        const tsT = ph === 'heat' ? -0.07 * prog : 0;
        tsV += ((tsT - ts) * 280 - tsV * 9) * d; ts += tsV * d;
        pwV += (-pw * 300 - pwV * 10) * d; pw += pwV * d;
        for (const s of stack) { s.sqv += (-320 * s.sq - 13 * s.sqv) * d; s.sq += s.sqv * d; }
        coil += ((ph === 'heat' ? 1 : 0) - coil) * Math.min(1, d * (ph === 'heat' ? 3 : 1.5));
        shake = ph === 'heat' ? 0.4 + 4.2 * prog * prog : 0;

        // background and counter
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, 318, W, 42);
        g.fillStyle = C.cream; g.globalAlpha = 0.12; g.fillRect(0, 318, W, 2); g.globalAlpha = 1;

        // plate
        const py = PY + 4 + pw * 3;
        g.fillStyle = C.cream; g.beginPath(); g.ellipse(PX, py, 96 * (1 + pw * 0.03), 13, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = C.cyan; g.lineWidth = 2.5; g.beginPath(); g.ellipse(PX, py - 1, 80, 8, 0, 0, Math.PI * 2); g.stroke();
        for (const s of stack) {
          g.save(); g.translate(s.x, s.y + pw * 3 + 6); g.scale(1 + s.sq * 0.06, 1 - s.sq * 0.08); g.translate(0, -6); g.scale(1.05, 0.2); slice(s.b, false); g.restore();
        }

        // rising toast, drawn behind the toaster body
        drawFly(true);

        // toaster
        const sx = Math.sin(time * 53) * shake, sr = Math.sin(time * 37) * shake * 0.005;
        g.save();
        g.translate(TX + sx, TY); g.rotate(sr); g.scale(1 - ts * 0.6, 1 + ts);
        const lc = Math.max(0, Math.min(1, lv));
        for (const s of T) {
          if (s.st === 0) { g.save(); g.translate(s.slot, -142 + 40 * lc); slice(s.b, false); g.restore(); }
          else if (s.st === 3) { g.save(); g.translate(s.slot, s.y - TY); slice(0, false); g.restore(); }
        }
        // body
        rr(-110, -132, 220, 132, [36, 36, 14, 14]); g.fillStyle = C.coral; g.fill();
        g.fillStyle = C.cream; g.globalAlpha = 0.18; rr(-96, -120, 18, 104, 9); g.fill(); g.globalAlpha = 1;
        g.fillStyle = C.cream; g.fillRect(-110, -64, 220, 14);
        g.fillStyle = C.bg; g.globalAlpha = 0.25; g.fillRect(-110, -52, 220, 2); g.globalAlpha = 1;
        // vents glow with the coils
        const ventC = coil < 0.5 ? mixc(CN, CO, coil * 2) : mixc(CO, CA, (coil - 0.5) * 2);
        g.strokeStyle = ventC; g.lineCap = 'round'; g.lineWidth = 6;
        g.beginPath(); for (let k = 0; k < 3; k++) { g.moveTo(-56, -108 + k * 14); g.lineTo(56, -108 + k * 14); } g.stroke();
        // slot lips
        g.strokeStyle = C.navy; g.lineWidth = 6;
        g.beginPath(); g.moveTo(-74, -131); g.lineTo(-2, -131); g.moveTo(2, -131); g.lineTo(74, -131); g.stroke();
        if (coil > 0.02) {
          g.strokeStyle = C.amber; g.globalAlpha = coil; g.lineWidth = 3;
          g.beginPath(); g.moveTo(-70, -131); g.lineTo(-6, -131); g.moveTo(6, -131); g.lineTo(70, -131); g.stroke();
          g.globalAlpha = 1;
        }
        // timer dial
        g.fillStyle = C.cream; g.beginPath(); g.arc(-58, -26, 17, 0, Math.PI * 2); g.fill();
        g.strokeStyle = C.navy; g.lineWidth = 1.5; g.beginPath();
        for (let k = 0; k < 9; k++) { const a = -2.4 + k * 0.6; g.moveTo(-58 + Math.sin(a) * 12, -26 - Math.cos(a) * 12); g.lineTo(-58 + Math.sin(a) * 15, -26 - Math.cos(a) * 15); }
        g.stroke();
        const rem = ph === 'heat' ? (1 - prog) * P.time / 6 : ph === 'press' ? Math.min(1, pt / 0.24) * P.time / 6 : 0;
        const na = -2.4 + 4.8 * rem;
        g.strokeStyle = C.coral; g.lineWidth = 3; g.beginPath(); g.moveTo(-58, -26); g.lineTo(-58 + Math.sin(na) * 13, -26 - Math.cos(na) * 13); g.stroke();
        // darkness knob
        for (let k = 0; k < 5; k++) { const a = -2.2 + k * 1.1; g.fillStyle = toastCol(k / 4); g.beginPath(); g.arc(58 + Math.sin(a) * 19, -26 - Math.cos(a) * 19, 2.6, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = C.amber; g.beginPath(); g.arc(58, -26, 13, 0, Math.PI * 2); g.fill();
        const da = -2.2 + 4.4 * P.darkness;
        g.strokeStyle = C.bg; g.lineWidth = 3; g.beginPath(); g.moveTo(58, -26); g.lineTo(58 + Math.sin(da) * 11, -26 - Math.cos(da) * 11); g.stroke();
        // feet
        g.fillStyle = C.navy; g.fillRect(-86, -1, 26, 7); g.fillRect(60, -1, 26, 7);
        // lever
        g.fillStyle = C.navy; rr(110, -116, 8, 98, 4); g.fill();
        const ly = -112 + 82 * Math.max(-0.25, Math.min(1, lv));
        g.fillStyle = hov || grab ? C.amber : C.cream; rr(106, ly - 8, 46, 16, 7); g.fill();
        if (ph === 'idle' && !grab) {
          g.strokeStyle = C.amber; g.globalAlpha = 0.35 + 0.3 * Math.sin(time * 5); g.lineWidth = 2; rr(102, ly - 12, 54, 24, 10); g.stroke(); g.globalAlpha = 1;
        }
        // coil glow
        if (coil > 0.02) {
          g.globalCompositeOperation = 'lighter';
          const gr = g.createRadialGradient(0, -132, 10, 0, -132, 150);
          gr.addColorStop(0, 'rgba(255,176,32,' + (0.4 * coil).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,90,54,0)');
          g.fillStyle = gr; g.fillRect(-160, -282, 320, 300);
          g.globalCompositeOperation = 'source-over';
        }
        g.restore();

        // falling toast, drawn in front of the toaster
        drawFly(false);

        // particles: crumbs fall, smoke rises
        for (let i = 0; i < NP; i++) {
          if (ql[i] <= 0) continue;
          if (qk[i] === 0) {
            qvy[i] += 900 * d; qx[i] += qvx[i] * d; qy[i] += qvy[i] * d; ql[i] -= d * 0.9;
            if (qy[i] > 330) { qy[i] = 330; qvy[i] *= -0.3; qvx[i] *= 0.6; }
            g.globalAlpha = Math.min(1, ql[i] * 2); g.fillStyle = C.amber; g.fillRect(qx[i] - qs[i] / 2, qy[i] - qs[i] / 2, qs[i], qs[i]);
          } else {
            qx[i] += qvx[i] * d + Math.sin(time * 2 + i) * 10 * d; qy[i] += qvy[i] * d; ql[i] -= d * 0.45; qs[i] += d * 14;
            g.globalAlpha = ql[i] * 0.22; g.fillStyle = C.cream; g.beginPath(); g.arc(qx[i], qy[i], qs[i], 0, Math.PI * 2); g.fill();
          }
        }
        g.globalAlpha = 1;

        // tick and tock text from the timer
        g.font = '600 15px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (let k = 0; k < ticks.length; k++) {
          if (ticks[k] > 1) continue;
          ticks[k] += d * 1.3;
          g.globalAlpha = (1 - ticks[k]) * 0.8; g.fillStyle = C.cream;
          g.fillText(k % 2 ? 'tock' : 'tick', TX - 142 - (k % 2) * 20, TY - 40 - ticks[k] * 50);
        }
        g.globalAlpha = 1;
        // ding with an elastic pop
        if (ding < 1.4) {
          ding += d;
          const s = 1 - Math.exp(-7 * ding) * Math.cos(16 * ding);
          g.save(); g.translate(TX + 150, TY - 214); g.rotate(-0.12); g.scale(s, s);
          g.globalAlpha = Math.min(1, (1.4 - ding) * 3); g.fillStyle = C.amber; g.font = '800 40px system-ui, sans-serif';
          g.fillText('ding!', 0, 0); g.restore(); g.globalAlpha = 1;
        }
        hint(g, ph === 'heat' ? 'click to pop it early' : 'drag the lever down, or click the toaster');
      };
    },
  });
})();
