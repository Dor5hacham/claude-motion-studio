/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// A lamp-lit Victorian zoetrope whose eyepiece shows only what each passing slit reveals (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  const wrap = a => a - TAU * Math.round(a / TAU);
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  EX.add({
    cat: 'play', id: 'w4zoe-zoetrope', title: 'Zoetrope with a true strobe', aka: 'zoetrope, wheel of life, daedalum, persistence of vision, slotted drum animation, flicker fusion',
    tool: 'Canvas 2D + per-pixel persistence of vision', runs: 'CPU',
    notice: 'A painted drum spins around a strip of twelve hand-drawn running poses, and the brass eyepiece shows only the thin slice that each passing slit reveals, held for a moment by a model of persistence of vision. Near 12 to 40 pictures a second the runner comes alive; slower, the picture flickers between slits, and faster, several poses blend into a blur. Drag the drum to spin it, and set a slit count other than 12 to make the runner drift.',
    use: 'explaining persistence of vision, frame rate and shutter lessons, early cinema history, museum and toy explainers',
    params: [
      { key: 'speed', label: 'Crank speed', min: 0, max: 4, step: 0.05, value: 1.5, unit: ' rev/s' },
      { key: 'slits', label: 'Slit count', min: 8, max: 16, step: 1, value: 12 },
      { key: 'slitw', label: 'Slit width', min: 0.03, max: 0.4, step: 0.01, value: 0.05 },
      { key: 'persist', label: 'Persistence of vision', min: 0.02, max: 0.4, step: 0.01, value: 0.1, unit: ' s' },
    ],
    prompt: 'A Victorian zoetrope on a lamp-lit wooden table against dark striped wallpaper: a painted tin drum with {slits} vertical slits spins at {speed} around a strip of twelve hand-drawn frames of a running figure. Beside it a brass eyepiece shows only what each slit reveals (slit width {slitw} of the gap), held by a persistence of vision of {persist}, so the runner animates at the right speed, flickers when too slow and blurs when too fast.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const NF = 12, FW = 300, FH = 160, SW = NF * FW, R = SW / TAU;
      const EW = 150, EH = FH, EX0 = 458, EY0 = 58;
      const cx = 212, y0 = 104, Rd = 150, ey = 26, HD = 124;
      let seed = 11;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const jit = () => (rnd() - 0.5) * 1.6;

      // ---- the paper strip: twelve poses, drawn twice as wide as they look through a slit
      const strip = mk(SW, FH), sg = strip.getContext('2d');
      sg.lineCap = 'round'; sg.lineJoin = 'round';
      const ink = (pts, wid, col) => {
        sg.beginPath(); sg.moveTo(pts[0], pts[1]);
        for (let k = 2; k < pts.length; k += 2) sg.lineTo(pts[k], pts[k + 1]);
        sg.strokeStyle = C.navy; sg.lineWidth = wid + 4; sg.stroke();
        sg.strokeStyle = col; sg.lineWidth = wid; sg.stroke();
      };
      const limb = (ax, ay, a1, l1, a2, l2) => {
        const kx = ax + l1 * Math.sin(a1) + jit(), ky = ay + l1 * Math.cos(a1) + jit();
        return [ax, ay, kx, ky, kx + l2 * Math.sin(a2) + jit(), ky + l2 * Math.cos(a2) + jit()];
      };
      for (let j = 0; j < NF; j++) {
        sg.save(); sg.translate(j * FW, 0);
        sg.fillStyle = C.paper; sg.fillRect(0, 0, FW, FH);
        sg.fillStyle = 'rgba(29,27,58,0.07)';
        for (let k = 0; k < 160; k++) sg.fillRect(rnd() * FW, rnd() * FH, 2, 2);
        sg.fillStyle = 'rgba(255,176,32,0.10)'; sg.fillRect(0, 0, FW, 18);
        sg.fillStyle = C.navy; sg.fillRect(0, 0, 4, FH);
        sg.scale(2, 1);
        const p = j / NF * TAU, gy = 136;
        sg.fillStyle = C.amber; sg.beginPath(); sg.arc(124, 38, 12, 0, TAU); sg.fill();
        sg.strokeStyle = C.navy; sg.lineWidth = 2; sg.stroke();
        sg.strokeStyle = C.navy; sg.lineWidth = 2.5;
        sg.beginPath(); sg.moveTo(5, gy + jit()); sg.lineTo(145, gy + jit()); sg.stroke();
        sg.lineWidth = 2;
        for (let k = 0; k < 6; k++) {
          const gx = ((k * 28 - j * 9) % 168 + 168) % 168 - 10;
          sg.beginPath(); sg.moveTo(gx, gy + 9); sg.lineTo(gx + 10, gy + 9); sg.stroke();
        }
        const hx = 70, hy = 84 + 4 * Math.cos(2 * p), lean = 0.28;
        const sx = hx + 30 * Math.sin(lean), sy = hy - 30 * Math.cos(lean);
        // dust kicked up behind the runner
        sg.fillStyle = 'rgba(29,27,58,0.16)';
        for (let k = 0; k < 3; k++) { const ph = ((j + k * 4) % NF) / NF; sg.beginPath(); sg.arc(40 - ph * 30, gy - 4 - ph * 8, 2 + ph * 6, 0, TAU); sg.fill(); }
        const legs = [], arms = [];
        for (let s = 0; s < 2; s++) {
          const q = p + s * Math.PI, th = 0.78 * Math.sin(q), bend = 0.12 + 1.5 * Math.max(0, Math.cos(q - 0.3));
          legs.push(limb(hx, hy, th, 25, th - bend, 25));
          const ua = -0.95 * Math.sin(q);
          arms.push(limb(sx, sy, ua, 16, ua + 1.6, 15));
        }
        ink(arms[1], 5, '#c94a33'); ink(legs[1], 6, '#c94a33');
        // scarf trailing behind the neck
        ink([sx - 1, sy + 2, sx - 14, sy + 1 + 3 * Math.sin(p * 2), sx - 26, sy + 4 + 4 * Math.sin(p * 2 + 1)], 4, C.amber);
        ink([hx, hy, sx, sy], 9, C.coral);
        ink(legs[0], 6, C.coral);
        sg.fillStyle = C.coral; sg.strokeStyle = C.navy; sg.lineWidth = 2.5;
        sg.beginPath(); sg.arc(sx + 5, sy - 14, 10, 0, TAU); sg.fill(); sg.stroke();
        sg.fillStyle = C.navy; sg.beginPath(); sg.arc(sx + 10, sy - 16, 1.8, 0, TAU); sg.fill();
        ink(arms[0], 5, C.coral);
        sg.font = 'bold 12px sans-serif'; sg.fillStyle = 'rgba(29,27,58,0.55)'; sg.fillText(String(j + 1), 8, 152);
        sg.restore();
      }
      const px = sg.getImageData(0, 0, SW, FH).data;

      // ---- the room: wallpaper, hanging lamp, wooden table, vignette (drawn once)
      const room = mk(W, H), rg = room.getContext('2d');
      rg.fillStyle = C.bg; rg.fillRect(0, 0, W, H);
      rg.fillStyle = C.navy; rg.fillRect(0, 0, W, 274);
      rg.fillStyle = 'rgba(122,92,255,0.08)';
      for (let x = 0; x < W; x += 30) rg.fillRect(x, 0, 12, 274);
      rg.fillStyle = 'rgba(255,176,32,0.09)';
      for (let y = 22, r = 0; y < 270; y += 36, r++) for (let x = (r % 2) * 15 + 21; x < W; x += 30) {
        rg.beginPath(); rg.moveTo(x, y - 5); rg.lineTo(x + 4, y); rg.lineTo(x, y + 5); rg.lineTo(x - 4, y); rg.fill();
      }
      rg.fillStyle = 'rgba(11,11,16,0.55)'; rg.fillRect(0, 258, W, 16);
      rg.fillStyle = 'rgba(255,176,32,0.20)'; rg.fillRect(0, 274, W, 86);
      rg.fillStyle = 'rgba(255,90,54,0.07)'; rg.fillRect(0, 274, W, 86);
      rg.strokeStyle = 'rgba(255,176,32,0.07)'; rg.lineWidth = 1;
      for (let k = 0; k < 16; k++) {
        rg.beginPath();
        for (let x = 0; x <= W; x += 16) { const y = 282 + k * 5.2 + 2 * Math.sin(x * 0.012 + k * 1.7) + 1.2 * Math.sin(x * 0.05 + k); x ? rg.lineTo(x, y) : rg.moveTo(x, y); }
        rg.stroke();
      }
      rg.fillStyle = 'rgba(255,176,32,0.38)'; rg.fillRect(0, 274, W, 2);
      let gr = rg.createRadialGradient(80, 6, 4, 80, 6, 460);
      gr.addColorStop(0, 'rgba(255,176,32,0.38)'); gr.addColorStop(0.45, 'rgba(255,176,32,0.08)'); gr.addColorStop(1, 'rgba(255,176,32,0)');
      rg.fillStyle = gr; rg.fillRect(0, 0, W, H);
      gr = rg.createRadialGradient(cx, 306, 10, cx, 306, 260);
      gr.addColorStop(0, 'rgba(255,176,32,0.16)'); gr.addColorStop(1, 'rgba(255,176,32,0)');
      rg.fillStyle = gr; rg.fillRect(0, 274, W, 86);
      rg.strokeStyle = 'rgba(244,239,230,0.25)'; rg.lineWidth = 1.5;
      rg.beginPath(); rg.moveTo(80, 0); rg.lineTo(80, 10); rg.stroke();
      rg.fillStyle = '#3a2a1a'; rg.beginPath(); rg.moveTo(58, 24); rg.lineTo(102, 24); rg.lineTo(90, 8); rg.lineTo(70, 8); rg.closePath(); rg.fill();
      rg.fillStyle = C.amber; rg.beginPath(); rg.ellipse(80, 24, 22, 4, 0, 0, TAU); rg.fill();
      rg.fillStyle = C.cream; rg.beginPath(); rg.arc(80, 26, 5, 0, TAU); rg.fill();
      gr = rg.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 420);
      gr.addColorStop(0, 'rgba(11,11,16,0)'); gr.addColorStop(1, 'rgba(11,11,16,0.75)');
      rg.fillStyle = gr; rg.fillRect(0, 0, W, H);

      // ---- persistence of vision buffer for the eyepiece
      const N = EW * EH;
      const Ar = new Float32Array(N), Ag = new Float32Array(N), Ab = new Float32Array(N), Ec = new Float32Array(N), Eb = new Float32Array(N);
      const eye = mk(EW, EH), eg = eye.getContext('2d'), img = eg.createImageData(EW, EH), od = img.data;
      const reveal = (rk, ns, s, w) => {
        const i0 = Math.round(-rk * ns / TAU);
        for (let i = i0 - 1; i <= i0 + 1; i++) {
          const xs = R * wrap(rk + TAU * i / ns);
          const c0 = Math.max(0, Math.ceil(xs - s / 2 + EW / 2 - 0.5)), c1 = Math.min(EW - 1, Math.floor(xs + s / 2 + EW / 2 - 0.5));
          for (let c = c0; c <= c1; c++) {
            const u = c + 0.5 - EW / 2 + R * rk + FW / 2, uc = ((Math.floor(u) % SW) + SW) % SW;
            for (let row = 0, si = uc * 4, pi = c; row < EH; row++, si += SW * 4, pi += EW) {
              Ar[pi] += px[si] * w; Ag[pi] += px[si + 1] * w; Ab[pi] += px[si + 2] * w; Ec[pi] += w; Eb[pi] += w;
            }
          }
        }
      };

      // ---- drag to spin
      let rho = 0, om = TAU * L.p.speed, drag = false, lx = 0, pend = 0;
      const sx = e => { const r = stage.getBoundingClientRect(); return (e.clientX - r.left) * W / r.width; };
      stage.addEventListener('pointerdown', e => { drag = true; lx = sx(e); pend = 0; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { if (!drag) return; const x = sx(e); pend += (x - lx) / Rd; lx = x; });
      const up = () => { drag = false; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        const d = Math.min(dt, 0.05), ns = L.p.slits, f = L.p.slitw, tau = L.p.persist;
        let dr;
        if (drag) { dr = pend; pend = 0; if (d > 0) om += (Math.max(-TAU * 10, Math.min(TAU * 10, dr / d)) - om) * 0.35; }
        else { om += (TAU * L.p.speed - om) * (1 - Math.exp(-d / 2.5)); dr = om * d; }
        const r0 = rho;
        rho = (rho + dr) % TAU;

        // eyepiece: fade, then add what the slits reveal during this frame
        const kc = Math.exp(-d / 0.025), kb = Math.exp(-d / tau);
        for (let i = 0; i < N; i++) { Ar[i] *= kc; Ag[i] *= kc; Ab[i] *= kc; Ec[i] *= kc; Eb[i] *= kb; }
        const s = f * TAU * R / ns, K = Math.max(1, Math.min(64, Math.ceil(R * Math.abs(dr) / Math.max(2, s * 0.5))));
        for (let k = 1; k <= K; k++) reveal(r0 + dr * k / K, ns, s, d / K);
        const eref = 0.7 * f * tau;
        for (let i = 0, o = 0; i < N; i++, o += 4) {
          const e = Ec[i], b = Math.min(1, Eb[i] / eref);
          const cr = e > 1e-30 ? Ar[i] / e : 0, cg = e > 1e-30 ? Ag[i] / e : 0, cb = e > 1e-30 ? Ab[i] / e : 0;
          od[o] = 11 + (cr - 11) * b; od[o + 1] = 11 + (cg - 11) * b; od[o + 2] = 16 + (cb - 16) * b; od[o + 3] = 255;
        }
        eg.putImageData(img, 0, 0);

        g.drawImage(room, 0, 0);

        // shadow and stand
        g.fillStyle = 'rgba(11,11,16,0.5)'; g.beginPath(); g.ellipse(cx + 46, 312, 175, 17, 0, 0, TAU); g.fill();
        g.fillStyle = '#4a321c'; g.fillRect(cx - 6, y0 + HD + ey - 4, 12, 50);
        g.fillStyle = 'rgba(255,176,32,0.35)'; g.fillRect(cx - 5, y0 + HD + ey - 4, 3, 50);
        g.fillStyle = '#3a2716'; g.beginPath(); g.ellipse(cx, 306, 56, 12, 0, 0, TAU); g.fill();
        g.fillStyle = '#5a3d22'; g.beginPath(); g.ellipse(cx, 300, 50, 10, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,176,32,0.3)'; g.beginPath(); g.ellipse(cx - 12, 298, 26, 4, 0, 0, TAU); g.fill();

        // drum interior seen through the open top, with lamp light leaking through the far slits
        g.save();
        g.beginPath(); g.ellipse(cx, y0, Rd, ey, 0, 0, TAU);
        gr = g.createLinearGradient(0, y0 - ey, 0, y0 + ey);
        gr.addColorStop(0, '#2a2350'); gr.addColorStop(1, C.bg);
        g.fillStyle = gr; g.fill(); g.clip();
        const slitD = f * TAU * Rd / ns;
        for (let i = 0; i < ns; i++) {
          const a = wrap(rho + TAU * i / ns), c = Math.cos(a);
          if (c > -0.05) continue;
          const w = Math.max(1, slitD * -c);
          g.fillStyle = 'rgba(255,176,32,' + (0.15 + 0.4 * -c).toFixed(3) + ')';
          g.fillRect(cx + Rd * Math.sin(a) - w / 2, y0 + ey * c + 10, w, 52);
        }
        g.restore();

        // drum body (front half)
        const body = () => { g.beginPath(); g.ellipse(cx, y0, Rd, ey, 0, Math.PI, 0, true); g.lineTo(cx + Rd, y0 + HD); g.ellipse(cx, y0 + HD, Rd, ey, 0, 0, Math.PI); g.closePath(); };
        body(); g.fillStyle = C.violet; g.fill();
        g.save(); body(); g.clip();
        g.fillStyle = 'rgba(29,27,58,0.55)'; g.fillRect(cx - Rd, y0 + 66, 2 * Rd, HD);
        g.lineWidth = 3; g.strokeStyle = C.coral;
        for (const hh of [72, 114]) { g.beginPath(); g.ellipse(cx, y0 + hh, Rd, ey, 0, 0, Math.PI); g.stroke(); }
        g.fillStyle = C.amber;
        for (let k = 0; k < 24; k++) {
          const a = wrap(rho + TAU * (k + 0.5) / 24), c = Math.cos(a);
          if (c < 0.05) continue;
          const x = cx + Rd * Math.sin(a), y = y0 + ey * c + 93;
          g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 6 * c, y); g.lineTo(x, y + 9); g.lineTo(x - 6 * c, y); g.fill();
        }
        // front slits: each one shows the slice of the far wall that lies right behind it
        for (let i = 0; i < ns; i++) {
          const a = wrap(rho + TAU * i / ns), c = Math.cos(a);
          if (c < 0.06) continue;
          const x = cx + Rd * Math.sin(a), w = Math.max(1, slitD * c), yt = y0 + ey * c + 10;
          g.fillStyle = C.bg; g.fillRect(x - w / 2, yt, w, 52);
          const du = R * slitD / Rd;
          let uu = (((FW / 2 + R * (rho + a) - du / 2) % SW) + SW) % SW;
          if (uu + du > SW) uu = SW - du;
          g.globalAlpha = 0.45 + 0.45 * c;
          g.drawImage(strip, uu, 0, du, FH, x - w / 2, yt + 2, w, 48);
          g.globalAlpha = 1;
          g.fillStyle = 'rgba(244,239,230,0.25)'; g.fillRect(x - w / 2 - 1, yt, 1, 52);
        }
        // lamp light from the upper left
        gr = g.createLinearGradient(cx - Rd, 0, cx + Rd, 0);
        gr.addColorStop(0, 'rgba(11,11,16,0.25)'); gr.addColorStop(0.22, 'rgba(244,239,230,0.16)'); gr.addColorStop(0.4, 'rgba(11,11,16,0)');
        gr.addColorStop(0.8, 'rgba(11,11,16,0.55)'); gr.addColorStop(1, 'rgba(11,11,16,0.8)');
        g.fillStyle = gr; g.fillRect(cx - Rd, y0 - ey, 2 * Rd, HD + 2 * ey + 4);
        g.restore();
        g.lineWidth = 3; g.strokeStyle = C.amber; g.beginPath(); g.ellipse(cx, y0, Rd, ey, 0, 0, TAU); g.stroke();
        g.lineWidth = 1.5; g.strokeStyle = 'rgba(244,239,230,0.5)'; g.beginPath(); g.ellipse(cx, y0 + 1.5, Rd, ey, 0, 0.15, Math.PI - 0.15); g.stroke();
        g.lineWidth = 2; g.strokeStyle = 'rgba(11,11,16,0.8)'; g.beginPath(); g.ellipse(cx, y0 + HD, Rd, ey, 0, 0, Math.PI); g.stroke();

        // the eye window on the drum and the sight line to the eyepiece
        const wE = 75 * Rd / R, by = y0 + ey + 68;
        g.strokeStyle = C.amber; g.lineWidth = 2;
        g.beginPath(); g.moveTo(cx - wE, by - 5); g.lineTo(cx - wE, by); g.lineTo(cx + wE, by); g.lineTo(cx + wE, by - 5); g.stroke();
        g.setLineDash([4, 5]); g.strokeStyle = 'rgba(255,176,32,0.55)';
        g.beginPath(); g.moveTo(cx + wE, by); g.quadraticCurveTo(400, by + 4, EX0 - 8, EY0 + EH / 2 + 30); g.stroke();
        g.setLineDash([]);

        // eyepiece
        g.fillStyle = '#2a1d10'; g.beginPath(); g.roundRect(EX0 - 10, EY0 - 10, EW + 20, EH + 20, 14); g.fill();
        g.strokeStyle = C.amber; g.lineWidth = 3; g.stroke();
        g.save(); g.beginPath(); g.roundRect(EX0, EY0, EW, EH, 8); g.clip();
        g.drawImage(eye, EX0, EY0);
        gr = g.createRadialGradient(EX0 + EW / 2, EY0 + EH / 2, 50, EX0 + EW / 2, EY0 + EH / 2, 110);
        gr.addColorStop(0, 'rgba(11,11,16,0)'); gr.addColorStop(1, 'rgba(11,11,16,0.6)');
        g.fillStyle = gr; g.fillRect(EX0, EY0, EW, EH);
        g.restore();
        g.fillStyle = 'rgba(244,239,230,0.8)'; g.font = '16px sans-serif'; g.textAlign = 'center';
        g.fillText('through the slits', EX0 + EW / 2, EY0 - 18);

        // speed readout and meter
        const pps = Math.abs(om) / TAU * ns;
        const state = pps < 0.3 ? 'still' : pps < 12 ? 'flicker' : pps <= 40 ? 'smooth' : 'blur';
        const sc = state === 'smooth' ? C.green : state === 'blur' ? C.coral : C.amber;
        g.font = 'bold 20px sans-serif'; g.fillStyle = sc; g.fillText(state, EX0 + EW / 2, EY0 + EH + 34);
        g.font = '15px sans-serif'; g.fillStyle = 'rgba(244,239,230,0.75)';
        g.fillText(pps.toFixed(0) + ' pictures a second', EX0 + EW / 2, EY0 + EH + 54);
        const mx = EX0, mw = EW, my = EY0 + EH + 64, vmax = 80;
        g.fillStyle = 'rgba(255,176,32,0.55)'; g.fillRect(mx, my, mw * 12 / vmax, 6);
        g.fillStyle = 'rgba(95,211,141,0.7)'; g.fillRect(mx + mw * 12 / vmax, my, mw * 28 / vmax, 6);
        g.fillStyle = 'rgba(255,90,54,0.6)'; g.fillRect(mx + mw * 40 / vmax, my, mw * 40 / vmax, 6);
        const nx = mx + mw * Math.min(pps, vmax) / vmax;
        g.fillStyle = C.cream; g.beginPath(); g.moveTo(nx, my - 1); g.lineTo(nx - 5, my - 9); g.lineTo(nx + 5, my - 9); g.fill();

        g.textAlign = 'left'; g.font = '16px sans-serif'; g.fillStyle = 'rgba(244,239,230,0.5)';
        g.fillText('drag the drum to spin it', 14, 348);
      };
    },
  });
})();
