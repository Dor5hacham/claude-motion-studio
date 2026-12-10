/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground cuckoo clock: a driven pendulum, hands you drag to set the time and a bird that pops out once per chime (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4cuckoo-clock', title: 'Cuckoo clock you can set', aka: 'Cuckoo clock, bird in a clock, drag the clock hands, hourly chime bird, anticipation and overshoot pop', tool: 'Canvas 2D + pendulum physics', runs: 'CPU',
    notice: 'A cuckoo clock ticks with a real swinging pendulum, and on each hour the little doors open and the bird pops out once for each chime. Each pop pulls back first, then shoots out past its target and settles, which is the anticipation and overshoot rule from classic animation. Drag the hands to set the time and cross an hour, drag the pendulum and let go, or tap the door for one cuckoo.',
    use: 'character pop-in timing, playful loaders and countdowns, anticipation and overshoot explainers',
    params: [
      { key: 'speed', label: 'Clock minutes per second', min: 0, max: 30, step: 0.5, value: 6 },
      { key: 'swing', label: 'Pendulum swing (degrees)', min: 4, max: 45, step: 1, value: 18 },
      { key: 'pop', label: 'Bird overshoot', min: 0, max: 1.5, step: 0.05, value: 0.8 },
      { key: 'pace', label: 'Chimes per second', min: 0.8, max: 4, step: 0.1, value: 1.8 },
    ],
    prompt: 'A flat vector cuckoo clock on a near-black background: navy house, coral roof, cream dial, an amber pendulum swinging {swing} degrees to each side, and the hands turning at {speed} clock minutes per second. On each hour two small doors swing open and a cyan bird pops out once per chime, {pace} chimes per second, each pop with a pull-back for anticipation and a springy overshoot of strength {pop} before it settles. The word cuckoo drifts away from the bird on each chime.',
    controls: [
      { label: 'Cuckoo now', fn: L => { if (L.ring) L.ring(0); } },
      { label: 'Skip to the next hour', fn: L => { if (L.skip) L.skip(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const CX = 440, DCY = 190, DR = 50, DOY = 104, PVY = 240, PL = 95, W0 = 5.7, REST = 0.5;
      let tm = 2 * 60 + 53, time = 0, th = 0.3, om = 0, shake = 0;
      let st = 0, door = 0, left = 0, total = 0, u = 0, b = 0, pb = 0, sq = 0, beak = 0;
      let dragH = false, dragP = false, prevA = 0, coneF = 0.9;
      const NN = 8, nx = new Float32Array(NN), ny = new Float32Array(NN), nl = new Float32Array(NN);
      let ni = 0;
      const hourOf = h => ((h % 12) + 12) % 12 || 12;
      const ring = n => {
        total = n > 0 ? n : 1; left = total;
        if (st === 0 || st === 3) { st = 1; u = 0; }
      };
      const advance = dm => {
        const h0 = Math.floor(tm / 60);
        tm = (((tm + dm) % 720) + 720) % 720;
        const h1 = Math.floor(tm / 60);
        if (h1 !== h0) ring(hourOf(dm > 0 ? h1 : h0));
      };
      L.ring = ring;
      L.skip = () => advance(60 - (tm % 60) + 0.01);
      const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e);
        stage.setPointerCapture(e.pointerId);
        const bx = CX + Math.sin(th) * PL, by = PVY + Math.cos(th) * PL;
        if (Math.hypot(x - CX, y - DCY) < DR + 12) {
          dragH = true; prevA = Math.atan2(y - DCY, x - CX);
          let dm = ((prevA + Math.PI / 2) / TAU * 60 - (tm % 60)) % 60;
          if (dm > 30) dm -= 60; if (dm < -30) dm += 60;
          advance(dm);
        } else if (Math.hypot(x - bx, y - by) < 30 || (y > 268 && Math.abs(x - CX) < 120)) {
          dragP = true; th = Math.max(-1.4, Math.min(1.4, Math.atan2(x - CX, Math.max(20, y - PVY)))); om = 0;
        } else if (Math.hypot(x - CX, y - DOY) < 34) ring(0);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e);
        if (dragH) { const a = Math.atan2(y - DCY, x - CX); advance(wrap(a - prevA) / TAU * 60); prevA = a; }
        else if (dragP) { th = Math.max(-1.4, Math.min(1.4, Math.atan2(x - CX, Math.max(20, y - PVY)))); om = 0; }
      });
      const up = () => { dragH = false; dragP = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const io = EX.ease.inOut;
      const curve = v => {
        if (v < 0.2) return REST - 0.22 * io(v / 0.2);
        if (v < 0.55) { const x = (v - 0.2) / 0.35 - 1, c = L.p.pop * 3; return REST - 0.22 + (1.22 - REST) * (1 + (c + 1) * x * x * x + c * x * x); }
        return 1 + (REST - 1) * io((v - 0.55) / 0.45);
      };
      const arch = () => { g.beginPath(); g.moveTo(CX - 18, 124); g.lineTo(CX - 18, 102); g.arc(CX, 102, 18, Math.PI, 0); g.lineTo(CX + 18, 124); g.closePath(); };
      const leaves = () => {
        const w = 18 * Math.cos(door * 1.95);
        for (let s = -1; s <= 1; s += 2) {
          const hx = CX + s * 18;
          g.save();
          if (w > 0) { arch(); g.clip(); }
          g.fillStyle = C.amber; g.globalAlpha = w > 0 ? 1 : 0.75;
          g.fillRect(Math.min(hx, hx - s * w), 86, Math.abs(w), 38);
          g.restore();
        }
        if (w > 4) { g.strokeStyle = C.bg; g.lineWidth = 1.5; g.beginPath(); g.moveTo(CX, 86); g.lineTo(CX, 124); g.stroke(); }
      };
      const bird = () => {
        const s = 0.3 + 0.8 * b;
        g.save(); g.translate(CX, DOY + b * 9); g.scale(s * (1 - sq * 0.3), s * (1 + sq * 0.3));
        g.fillStyle = C.violet;
        for (let k = -1; k <= 1; k += 2) { g.beginPath(); g.ellipse(k * 14, 3, 6, 11, k * (0.35 + beak * 0.9), 0, TAU); g.fill(); }
        g.fillStyle = C.coral; g.beginPath(); g.moveTo(-4, -13); g.lineTo(0, -23); g.lineTo(2, -15); g.lineTo(7, -20); g.lineTo(5, -12); g.fill();
        g.fillStyle = C.cyan; g.beginPath(); g.arc(0, 0, 15, 0, TAU); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.ellipse(0, 8, 9, 6, 0, 0, TAU); g.fill();
        for (let k = -1; k <= 1; k += 2) {
          g.fillStyle = C.cream; g.beginPath(); g.arc(k * 6, -5, 4, 0, TAU); g.fill();
          g.fillStyle = C.bg; g.beginPath(); g.arc(k * 6, -4.5 + beak, 2, 0, TAU); g.fill();
        }
        const o = beak * 5;
        if (o > 0.3) { g.fillStyle = C.coral; g.beginPath(); g.ellipse(0, 3, 5, o, 0, 0, TAU); g.fill(); }
        g.fillStyle = C.amber;
        g.beginPath(); g.moveTo(-6, 3 - o * 0.6); g.lineTo(0, -2 - o); g.lineTo(6, 3 - o * 0.6); g.fill();
        g.beginPath(); g.moveTo(-6, 3 + o * 0.6); g.lineTo(0, 8 + o); g.lineTo(6, 3 + o * 0.6); g.fill();
        g.restore();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        // clock time: slows down while the bird sings so the hour stays readable
        if (!dragH) advance(d * L.p.speed * (st ? 0.15 : 1));
        // pendulum: gravity plus an escapement that feeds or drains energy toward the chosen swing
        if (!dragP) {
          const A = L.p.swing * Math.PI / 180, Et = W0 * W0 * (1 - Math.cos(A));
          for (let k = 0; k < 2; k++) {
            const h = d / 2, E = 0.5 * om * om + W0 * W0 * (1 - Math.cos(th));
            if (E < 0.02) om += 0.6 * h;
            om *= 1 + Math.max(-1, Math.min(1, (Et - E) / Et)) * 1.2 * h;
            om -= W0 * W0 * Math.sin(th) * h; th += om * h;
          }
        }
        // bird and door state machine: 1 opening, 2 chiming, 3 closing
        pb = b; beak = 0;
        if (st === 1) {
          door = Math.min(1, door + d * 4.5);
          b = REST * EX.ease.out(EX.clamp01((door - 0.5) * 2));
          if (door >= 1) { st = 2; u = 0; }
        } else if (st === 2) {
          const pu = u; u += d * L.p.pace;
          if (pu < 0.22 && u >= 0.22) { shake = 1; nx[ni] = CX - 34; ny[ni] = DOY - 4; nl[ni] = 1; ni = (ni + 1) % NN; }
          if (u >= 1) { left--; if (left <= 0) { st = 3; u = 0; } else u -= 1; }
          if (st === 2) { b = curve(u); beak = Math.sin(Math.PI * EX.seg(u, 0.2, 0.7)); }
        } else if (st === 3) {
          u = Math.min(1, u + d * 2.6); b = REST * (1 - io(u));
          if (u >= 1) { door = Math.max(0, door - d * 4.5); if (door <= 0) st = 0; }
        } else b = 0;
        sq += (Math.max(-0.6, Math.min(0.6, (b - pb) / Math.max(d, 0.004) * 0.07)) - sq) * Math.min(1, d * 30);
        shake *= Math.exp(-d * 7);
        const frac = (tm % 60) / 60;
        coneF += (frac - coneF) * Math.min(1, d * 5);

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // readout on the left
        const hr = hourOf(Math.floor(tm / 60)), mn = Math.floor(tm % 60);
        g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillStyle = C.cream; g.font = '600 76px system-ui, sans-serif';
        g.fillText(hr + ':' + (mn < 10 ? '0' : '') + mn, 30, 118);
        g.font = '20px system-ui, sans-serif';
        if (st === 2) { g.fillStyle = C.amber; g.fillText('cuckoo ' + (total - left + 1) + ' of ' + total, 34, 152); }
        else { g.globalAlpha = 0.6; g.fillText('next cuckoo in ' + (60 - mn) + ' min', 34, 152); g.globalAlpha = 1; }
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif';
        g.fillText('drag the hands or the pendulum', 14, H - 14); g.globalAlpha = 1;

        // the whole clock rocks a little on its nail
        g.save(); g.translate(CX, 16); g.rotate(shake * 0.014 * Math.sin(time * 38) - th * 0.012); g.translate(-CX, -16);
        // weights on chains: one sinks through the hour while the other rises
        g.lineCap = 'round';
        for (let s = -1; s <= 1; s += 2) {
          const x = CX + s * 58, y = s < 0 ? 288 + coneF * 34 : 322 - coneF * 34;
          g.strokeStyle = C.cream; g.globalAlpha = 0.45; g.lineWidth = 1.5; g.setLineDash([3, 3]);
          g.beginPath(); g.moveTo(x, 262); g.lineTo(x, y - 10); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
          g.fillStyle = C.coral; g.beginPath(); g.ellipse(x, y, 6, 11, 0, 0, TAU); g.fill();
          g.strokeStyle = C.bg; g.lineWidth = 1.2; g.beginPath();
          for (let k = -1; k <= 1; k++) { g.moveTo(x - 5, y + k * 5 - 2); g.lineTo(x, y + k * 5 + 1); g.lineTo(x + 5, y + k * 5 - 2); }
          g.stroke();
        }
        // pendulum
        const bx = CX + Math.sin(th) * PL, by = PVY + Math.cos(th) * PL;
        g.strokeStyle = C.amber; g.lineWidth = 3.5; g.beginPath(); g.moveTo(CX, PVY); g.lineTo(bx, by); g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.arc(bx, by, 14, 0, TAU); g.fill();
        g.strokeStyle = C.cream; g.lineWidth = 2; g.globalAlpha = dragP ? 1 : 0.7; g.beginPath(); g.arc(bx, by, 8.5, 0, TAU); g.stroke(); g.globalAlpha = 1;
        // house body
        g.fillStyle = C.navy; g.strokeStyle = C.violet; g.lineWidth = 2;
        g.beginPath(); g.roundRect(CX - 80, 64, 160, 202, 8); g.fill(); g.stroke();
        // carved leaves on both sides
        g.fillStyle = C.green;
        for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 4; k++) {
          g.beginPath(); g.ellipse(CX + s * (82 + (k % 2) * 5), 122 + k * 40, 6, 15, s * (0.5 - (k % 2) * 1.1), 0, TAU); g.fill();
        }
        // roof
        g.fillStyle = C.coral; g.beginPath(); g.moveTo(CX, 14); g.lineTo(CX - 104, 80); g.lineTo(CX + 104, 80); g.closePath(); g.fill();
        g.strokeStyle = C.amber; g.lineWidth = 7; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(CX - 108, 82); g.lineTo(CX, 13); g.lineTo(CX + 108, 82); g.stroke();
        // doorway, bird and doors
        arch(); g.fillStyle = C.bg; g.fill();
        if (door < 0.6) { if (door > 0.02) bird(); leaves(); } else leaves();
        g.strokeStyle = C.amber; g.lineWidth = 4; g.beginPath(); g.moveTo(CX - 24, 126); g.lineTo(CX + 24, 126); g.stroke();
        // dial
        g.fillStyle = C.cream; g.beginPath(); g.arc(CX, DCY, DR, 0, TAU); g.fill();
        g.strokeStyle = C.amber; g.lineWidth = 4; g.stroke();
        g.strokeStyle = C.bg; g.fillStyle = C.bg; g.font = '700 13px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (let k = 0; k < 12; k++) {
          const a = k / 12 * TAU - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
          if (k % 3 === 0) g.fillText(String(k || 12), CX + ca * (DR - 12), DCY + sa * (DR - 12) + 1);
          else { g.lineWidth = 2; g.beginPath(); g.moveTo(CX + ca * (DR - 9), DCY + sa * (DR - 9)); g.lineTo(CX + ca * (DR - 15), DCY + sa * (DR - 15)); g.stroke(); }
        }
        const ha = tm / 720 * TAU - Math.PI / 2, ma = frac * TAU - Math.PI / 2;
        g.strokeStyle = C.navy; g.lineWidth = 6; g.beginPath(); g.moveTo(CX, DCY); g.lineTo(CX + Math.cos(ha) * 24, DCY + Math.sin(ha) * 24); g.stroke();
        g.strokeStyle = C.coral; g.lineWidth = 4; g.beginPath(); g.moveTo(CX, DCY); g.lineTo(CX + Math.cos(ma) * 36, DCY + Math.sin(ma) * 36); g.stroke();
        g.fillStyle = C.coral; g.beginPath(); g.arc(CX + Math.cos(ma) * 38, DCY + Math.sin(ma) * 38, dragH ? 6.5 : 4.5, 0, TAU); g.fill();
        g.fillStyle = C.amber; g.beginPath(); g.arc(CX, DCY, 4.5, 0, TAU); g.fill();
        if (door >= 0.6) bird();
        g.restore();

        // cuckoo words and sound rings drift away from the bird
        g.textAlign = 'right'; g.textBaseline = 'middle'; g.font = '600 22px system-ui, sans-serif';
        for (let k = 0; k < NN; k++) {
          if (nl[k] <= 0) continue;
          nl[k] -= d * 0.75; nx[k] -= d * 70 * nl[k]; ny[k] -= d * 26;
          const a = Math.max(0, nl[k]);
          g.globalAlpha = a; g.fillStyle = C.amber; g.fillText('cuckoo', nx[k], ny[k]);
          g.strokeStyle = C.cyan; g.lineWidth = 2; g.globalAlpha = a * a * 0.8;
          g.beginPath(); g.arc(CX, DOY + 4, 24 + (1 - a) * 90, Math.PI * 0.75, Math.PI * 1.25); g.stroke();
          g.beginPath(); g.arc(CX, DOY + 4, 24 + (1 - a) * 90, -Math.PI * 0.25, Math.PI * 0.25); g.stroke();
        }
        g.globalAlpha = 1;
      };
    },
  });
})();
