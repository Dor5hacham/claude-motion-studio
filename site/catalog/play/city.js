/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground tiny city toys: a crossroads where you switch the traffic lights and an apartment block that lives through day and night (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mixA = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const css = a => 'rgb(' + (a[0] | 0) + ',' + (a[1] | 0) + ',' + (a[2] | 0) + ')';
  const smooth = (a, b, x) => { const u = EX.clamp01((x - a) / (b - a)); return u * u * (3 - 2 * u); };

  EX.add({
    cat: 'play', id: 'w4city-crossroads', title: 'Crossroads with lights you switch', aka: 'traffic light junction, intersection toy, cars queue at a red light, tap to change the signal, stop and go', tool: 'Canvas 2D + car-following rule', runs: 'CPU',
    notice: 'Little cars drive through a crossroads seen from above and queue at the red lights. Each car picks the fastest speed from which it can still stop behind the car ahead or the stop line, so it brakes on a smooth curve, noses down and shows its brake lights. Tap anywhere to switch the lights and watch one queue drain while the other builds.',
    use: 'game feel prototypes, traffic explainers, playful hero sections',
    params: [
      { key: 'traffic', label: 'Cars per minute', min: 6, max: 60, step: 1, value: 28 },
      { key: 'speed', label: 'Car speed', min: 40, max: 170, step: 5, value: 100 },
      { key: 'cycle', label: 'Green time', min: 2, max: 20, step: 0.5, value: 7 },
    ],
    prompt: 'A top-down view of a tiny crossroads at night with {traffic} cars per minute in each lane driving at speed {speed}, traffic lights that stay green for {cycle} seconds, cars braking smoothly into queues at the red light with glowing brake lights and soft headlight beams, flat vector style in coral, amber, cyan and cream on a near-black background.',
    controls: [{ label: 'Switch lights', fn: L => { if (L.flip) L.flip(); } }, { label: 'Rush hour', fn: L => { if (L.rush) L.rush(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(41);
      const COL = [C.coral, C.amber, C.cyan, C.violet, C.cream, C.green];
      const LAMP = [C.coral, C.amber, C.green];
      const BR = 190, AC = 120;
      /** @type {{x:number,y:number,dx:number,dy:number,len:number,stop:number,axis:number,cars:any[],t:number}[]} */
      const lanes = [
        { x: -40, y: 195, dx: 1, dy: 0, len: 720, stop: 324, axis: 0, cars: [], t: 0.2 },
        { x: 680, y: 165, dx: -1, dy: 0, len: 720, stop: 324, axis: 0, cars: [], t: 0.7 },
        { x: 305, y: -40, dx: 0, dy: 1, len: 440, stop: 184, axis: 1, cars: [], t: 0.4 },
        { x: 335, y: 400, dx: 0, dy: -1, len: 440, stop: 184, axis: 1, cars: [], t: 0.9 },
      ];
      const mk = s => ({ s, v: L.p.speed, k: 0.85 + rnd() * 0.3, col: COL[(rnd() * COL.length) | 0], br: 0 });
      for (const ln of lanes) { ln.cars.push(mk(150 + rnd() * 20), mk(90 + rnd() * 20), mk(20 + rnd() * 20)); }
      const deco = [];
      for (let q = 0; q < 4; q++) {
        const bx = q % 2 ? 350 : 0, by = q > 1 ? 210 : 0;
        for (let i = 0; i < 5; i++) {
          const w = 34 + rnd() * 50, h = 26 + rnd() * 40;
          deco.push({ x: bx + 14 + rnd() * (262 - w), y: by + 12 + rnd() * (126 - h), w, h, col: COL[(rnd() * 4) | 0], tree: i > 3 });
        }
      }
      let phase = 0, pt = 0, through = 0, rush = 0, ripT = 9, ripX = 0, ripY = 0;
      const light = axis => (axis === 0 ? (phase === 0 ? 2 : phase === 1 ? 1 : 0) : (phase === 3 ? 2 : phase === 4 ? 1 : 0));
      const flip = () => { if (phase === 0 || phase === 3) { phase++; pt = 0; } };
      L.flip = flip;
      L.rush = () => { rush = 7; };
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); ripX = x; ripY = y; ripT = 0; flip(); });

      const lampBox = (x, y, vert, st, rev) => {
        g.globalAlpha = 1; g.fillStyle = C.bg; g.strokeStyle = C.cream; g.lineWidth = 1;
        rr(g, x - (vert ? 7 : 16), y - (vert ? 16 : 7), vert ? 14 : 32, vert ? 32 : 14, 5); g.fill(); g.globalAlpha = 0.3; g.stroke();
        for (let i = 0; i < 3; i++) {
          const o = (i - 1) * 9.5 * (rev ? -1 : 1), lx = x + (vert ? 0 : o), ly = y + (vert ? o : 0), on = st === i;
          g.fillStyle = LAMP[i];
          if (on) { g.globalAlpha = 0.2; g.beginPath(); g.arc(lx, ly, 11, 0, 6.2832); g.fill(); }
          g.globalAlpha = on ? 1 : 0.16; g.beginPath(); g.arc(lx, ly, 3.8, 0, 6.2832); g.fill();
        }
        g.globalAlpha = 1;
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        pt += d; ripT += d; rush = Math.max(0, rush - d);
        const dur = phase % 3 === 0 ? L.p.cycle : phase % 3 === 1 ? 1 : 1.15;
        if (pt >= dur) { phase = (phase + 1) % 6; pt = 0; }
        const rate = L.p.traffic / 60 * (rush > 0 ? 3 : 1);
        let waiting = 0, busy0 = false, busy1 = false;
        for (const ln of lanes) for (const c of ln.cars) if (c.s + 11 > ln.stop + 1 && c.s - 11 < ln.stop + 66) { if (ln.axis) busy1 = true; else busy0 = true; }
        for (const ln of lanes) {
          const a = ln.cars, st = light(ln.axis);
          ln.t -= d * rate;
          if (ln.t <= 0) {
            if (a.length < 18 && (!a.length || a[a.length - 1].s > 34)) { a.push(mk(0)); ln.t = 0.55 + rnd() * 0.9; } else ln.t = 0;
          }
          for (let i = 0; i < a.length; i++) {
            const c = a[i], front = c.s + 11;
            let gap = 1e9;
            if (i > 0) gap = a[i - 1].s - 11 - front - 7;
            if (st !== 2 && front <= ln.stop + 1) {
              const gl = ln.stop - front;
              if (st === 0 || gl > c.v * c.v / (2 * BR) * 0.9) gap = Math.min(gap, gl);
            } else if (st === 2 && front <= ln.stop + 1 && (ln.axis ? busy0 : busy1)) gap = Math.min(gap, ln.stop - front);
            const des = gap <= 0 ? 0 : Math.min(L.p.speed * c.k, Math.sqrt(2 * BR * gap) * 0.8);
            let braking = 0;
            if (des < c.v) { braking = c.v - des > 0.5 ? 1 : 0; c.v = Math.max(des, c.v - BR * 2.5 * d); }
            else c.v = Math.min(des, c.v + AC * d);
            if (c.v < 3 && gap < 12) braking = 1;
            c.br += (braking - c.br) * Math.min(1, d * 9);
            c.s += c.v * d;
            if (i > 0) c.s = Math.min(c.s, a[i - 1].s - 26);
            if (c.v < 4) waiting++;
          }
          if (a.length && a[0].s > ln.len) { a.shift(); through++; }
        }

        g.globalAlpha = 1; g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.8; g.fillStyle = C.navy; g.fillRect(0, 150, W, 60); g.fillRect(290, 0, 60, H);
        g.globalAlpha = 1;
        for (const b of deco) {
          g.fillStyle = b.tree ? C.green : b.col; g.globalAlpha = b.tree ? 0.3 : 0.09;
          if (b.tree) { g.beginPath(); g.arc(b.x + 14, b.y + 14, 12, 0, 6.2832); g.fill(); }
          else { rr(g, b.x, b.y, b.w, b.h, 5); g.fill(); }
        }
        g.globalAlpha = 0.16; g.strokeStyle = C.cream; g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(0, 150); g.lineTo(290, 150); g.lineTo(290, 0); g.moveTo(350, 0); g.lineTo(350, 150); g.lineTo(W, 150);
        g.moveTo(0, 210); g.lineTo(290, 210); g.lineTo(290, H); g.moveTo(350, H); g.lineTo(350, 210); g.lineTo(W, 210);
        g.stroke();
        g.globalAlpha = 0.28; g.setLineDash([10, 12]); g.beginPath();
        g.moveTo(0, 180); g.lineTo(284, 180); g.moveTo(W, 180); g.lineTo(356, 180);
        g.moveTo(320, 0); g.lineTo(320, 144); g.moveTo(320, H); g.lineTo(320, 216);
        g.stroke(); g.setLineDash([]);

        const sE = light(0), sN = light(1);
        g.globalAlpha = 0.9; g.lineWidth = 3;
        g.strokeStyle = LAMP[sE]; g.beginPath(); g.moveTo(286, 182); g.lineTo(286, 208); g.moveTo(354, 152); g.lineTo(354, 178); g.stroke();
        g.strokeStyle = LAMP[sN]; g.beginPath(); g.moveTo(292, 146); g.lineTo(318, 146); g.moveTo(322, 214); g.lineTo(348, 214); g.stroke();
        g.globalAlpha = 0.35; g.strokeStyle = C.cream; g.lineWidth = 2.5;
        g.beginPath(); g.arc(320, 180, 9, -1.5708, -1.5708 + 6.2832 * Math.min(1, pt / dur)); g.stroke();
        g.globalAlpha = 1;

        for (const ln of lanes) {
          const ang = Math.atan2(ln.dy, ln.dx);
          for (const c of ln.cars) {
            g.save(); g.translate(ln.x + ln.dx * c.s, ln.y + ln.dy * c.s); g.rotate(ang); g.scale(1 - 0.07 * c.br, 1 + 0.05 * c.br);
            g.globalAlpha = 0.07; g.fillStyle = C.cream; g.beginPath(); g.moveTo(11, -5); g.lineTo(48, -13); g.lineTo(48, 13); g.lineTo(11, 5); g.fill();
            if (c.br > 0.05) { g.globalAlpha = 0.3 * c.br; g.fillStyle = C.coral; g.beginPath(); g.arc(-12, 0, 9, 0, 6.2832); g.fill(); }
            g.globalAlpha = 1; g.fillStyle = c.col; rr(g, -11, -6, 22, 12, 3.5); g.fill();
            g.globalAlpha = 0.6; g.fillStyle = C.bg; g.fillRect(1, -4.5, 5, 9); g.fillRect(-8, -4, 3, 8);
            g.globalAlpha = 1; g.fillStyle = C.cream; g.fillRect(9.5, -5, 1.6, 2.6); g.fillRect(9.5, 2.4, 1.6, 2.6);
            g.globalAlpha = 0.3 + 0.7 * c.br; g.fillStyle = C.coral; g.fillRect(-11.4, -5.2, 2, 3); g.fillRect(-11.4, 2.2, 2, 3);
            g.restore();
          }
        }
        g.globalAlpha = 1;
        lampBox(268, 228, false, sE, true); lampBox(372, 132, false, sE, false);
        lampBox(272, 128, true, sN, true); lampBox(368, 232, true, sN, false);
        if (ripT < 0.6) {
          const u = EX.ease.out(ripT / 0.6);
          g.globalAlpha = 0.6 * (1 - u); g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.arc(ripX, ripY, 8 + u * 34, 0, 6.2832); g.stroke();
        }
        g.globalAlpha = 0.7; g.fillStyle = C.cream; g.font = '18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('waiting ' + waiting + '   through ' + through + (rush > 0 ? '   rush hour' : ''), 14, 24);
        hint(g, 'tap to switch the lights');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4city-night-block', title: 'Apartment block, day to night', aka: 'windows light up at dusk, people in lit windows, day and night clock scrub, building at night, city evening', tool: 'Canvas 2D + per-window schedules', runs: 'CPU',
    notice: 'A small apartment block lives through a full day: the sun crosses the sky, windows light up at dusk, neighbours pace or watch television, and the lights go out one by one. Every window has its own evening and morning schedule, and the sky colours come from the height of the sun. Drag sideways to turn the clock by hand, or tap a window to flip its light.',
    use: 'ambient hero scenes, loading screens, day and night explainers',
    params: [
      { key: 'daylen', label: 'Seconds per day', min: 6, max: 60, step: 1, value: 24 },
      { key: 'floors', label: 'Floors', min: 3, max: 7, step: 1, value: 6 },
      { key: 'owls', label: 'Night owls', min: 0, max: 1, step: 0.05, value: 0.25 },
    ],
    prompt: 'A flat vector apartment block with {floors} floors seen from the street through a time lapse where one day lasts {daylen} seconds, the sun and moon crossing the sky, windows lighting up amber at dusk with small silhouettes of people moving inside, a share of {owls} of the windows staying lit deep into the night, stars, street lamps, cream, amber, coral and cyan on a near-black background.',
    controls: [{ label: 'Jump to dusk', fn: L => { if (L.jump) L.jump(); } }, { label: 'Wake everyone', fn: L => { if (L.wake) L.wake(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(77);
      const NAVY = rgb(C.navy), BG = rgb(C.bg), CY = rgb(C.cyan), CR = rgb(C.cream), CO = rgb(C.coral);
      const COLS = 5, MAXF = 7, BX = 200, BW = 240, GY = 326, FH = 38, WW = 30, WH = 24;
      const wins = [];
      for (let i = 0; i < COLS * MAXF; i++) wins.push({ on: 17 + rnd() * 3.5, off: 21.5 + rnd() * 3.5, owl: rnd(), mOn: rnd() < 0.6 ? 5.3 + rnd() * 1.5 : -1, mLen: 0.6 + rnd() * 1.2, empty: rnd() < 0.08, tv: rnd() < 0.25, ph: rnd() * 6.28, sp: 0.5 + rnd() * 1.1, lit: 0, man: 0, manT: 0, tone: rnd() });
      const stars = [];
      for (let i = 0; i < 70; i++) stars.push({ x: rnd() * W, y: rnd() * 250, p: rnd() * 6.28 });
      const sky = [];
      for (let i = 0; i < 9; i++) {
        const left = i < 5, w = 34 + rnd() * 30, h = 60 + rnd() * 120, x = left ? -10 + (i * 42) : 440 + (i - 5) * 52;
        const ws = [];
        for (let k = 0; k < 7; k++) ws.push({ x: 5 + rnd() * (w - 12), y: 8 + rnd() * (h - 20), thr: 0.35 + rnd() * 0.6 });
        sky.push({ x, w, h, ws });
      }
      let hour = 17.2, drag = false, lx = 0, moved = 0, downX = 0, downY = 0;
      const within = (h, a, b) => (h >= a && h < b) || (h + 24 >= a && h + 24 < b);
      const wantLit = (w, h) => {
        if (w.man) return w.man > 0;
        if (w.empty) return false;
        return within(h, w.on, w.owl < L.p.owls ? w.off + 5.5 : w.off) || (w.mOn >= 0 && within(h, w.mOn, w.mOn + w.mLen));
      };
      const winX = c => BX + 17 + c * 44, winY = f => GY - (f + 1) * FH + 6;
      L.jump = () => { hour = 17.3; };
      L.wake = () => { for (const w of wins) { w.man = 1; w.manT = 4 + rnd() * 5; } };
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); drag = true; lx = downX = x; downY = y; moved = 0; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => {
        if (!drag) return;
        const [x] = at(stage, e);
        hour = (hour + (x - lx) * 24 / W + 48) % 24; moved += Math.abs(x - lx); lx = x;
      });
      const up = () => {
        if (drag && moved < 6) {
          const floors = L.p.floors | 0;
          for (let f = 0; f < floors; f++) for (let c = 0; c < COLS; c++) {
            if (f === 0 && c === 2) continue;
            const x = winX(c), y = winY(f);
            if (downX >= x - 6 && downX <= x + WW + 6 && downY >= y - 6 && downY <= y + WH + 6) { const w = wins[f * COLS + c]; w.man = w.lit > 0.5 ? -1 : 1; w.manT = 10; }
          }
        }
        drag = false;
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        const dh = drag ? 0 : d * 24 / L.p.daylen;
        hour = (hour + dh) % 24;
        const sunAlt = Math.sin((hour - 6) / 12 * Math.PI);
        const day = smooth(-0.18, 0.3, sunAlt), night = 1 - day;
        const dusk = Math.exp(-sunAlt * sunAlt / 0.07);

        const top = mixA(BG, CY, day * 0.75), bot = mixA(mixA(NAVY, CR, day * 0.75), CO, dusk * 0.7);
        const gr = g.createLinearGradient(0, 0, 0, GY);
        gr.addColorStop(0, css(top)); gr.addColorStop(1, css(bot));
        g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(0, 0, W, H);
        if (night > 0.03) {
          g.fillStyle = C.cream;
          for (const s of stars) { g.globalAlpha = night * (0.35 + 0.35 * Math.sin(t * 2 + s.p)); g.fillRect(s.x, s.y, 1.6, 1.6); }
        }
        if (sunAlt > -0.2) {
          const sx = 60 + (hour - 6) / 12 * 520, sy = 300 - sunAlt * 250;
          g.fillStyle = C.amber; g.globalAlpha = 0.16; g.beginPath(); g.arc(sx, sy, 34, 0, 6.2832); g.fill();
          g.globalAlpha = 1; g.beginPath(); g.arc(sx, sy, 17, 0, 6.2832); g.fill();
        }
        if (sunAlt < 0.2) {
          const u = ((hour - 18 + 24) % 24) / 12, mx = 60 + u * 520, my = 300 - Math.sin(u * Math.PI) * 235;
          if (u <= 1) {
            g.fillStyle = C.cream; g.globalAlpha = Math.max(0.25, night); g.beginPath(); g.arc(mx, my, 13, 0, 6.2832); g.fill();
            g.fillStyle = css(mixA(top, bot, my / GY)); g.globalAlpha = 1; g.beginPath(); g.arc(mx + 6, my - 4, 11, 0, 6.2832); g.fill();
            g.fillStyle = C.cream; g.globalAlpha = 0.1 * night; g.beginPath(); g.arc(mx, my, 28, 0, 6.2832); g.fill();
          }
        }
        const far = css(mixA(mixA(BG, NAVY, 0.7), CY, day * 0.3));
        for (const b of sky) {
          g.globalAlpha = 1; g.fillStyle = far; g.fillRect(b.x, GY - b.h, b.w, b.h);
          g.fillStyle = C.amber;
          for (const w of b.ws) if (night > w.thr) { g.globalAlpha = 0.55; g.fillRect(b.x + w.x, GY - b.h + w.y, 4, 5); }
        }
        g.globalAlpha = 1; g.fillStyle = css(mixA(BG, NAVY, 0.35 + 0.4 * day)); g.fillRect(0, GY, W, H - GY);
        g.globalAlpha = 0.12; g.fillStyle = C.cream; g.fillRect(0, GY, W, 1.5);

        const floors = L.p.floors | 0, topY = GY - floors * FH - 10;
        const wall = mixA(mixA(BG, NAVY, 0.85), CR, day * 0.3);
        g.globalAlpha = 1; g.fillStyle = css(wall); g.fillRect(BX, topY, BW, GY - topY);
        g.fillStyle = css(mixA(wall, BG, 0.35)); g.fillRect(BX - 6, topY - 6, BW + 12, 7);
        g.fillRect(BX + 28, topY - 28, 28, 18); g.fillRect(BX + 32, topY - 10, 3, 5); g.fillRect(BX + 49, topY - 10, 3, 5);
        g.fillRect(BX + BW - 42, topY - 40, 2, 34);
        g.fillStyle = C.coral; g.globalAlpha = (0.25 + 0.75 * night) * (Math.sin(t * 4) > 0 ? 1 : 0.2); g.beginPath(); g.arc(BX + BW - 41, topY - 41, 2.6, 0, 6.2832); g.fill();
        const glass = css(mixA(BG, CY, 0.08 + day * 0.42));
        let count = 0;
        for (let f = 0; f < floors; f++) for (let c = 0; c < COLS; c++) {
          if (f === 0 && c === 2) continue;
          const w = wins[f * COLS + c], x = winX(c), y = winY(f);
          if (w.man && dh > 0) { w.manT -= dh; if (w.manT <= 0) w.man = 0; }
          const want = wantLit(w, hour) ? 1 : 0;
          w.lit += (want - w.lit) * Math.min(1, d * 6);
          if (want) count++;
          g.globalAlpha = 1; g.fillStyle = glass; g.fillRect(x, y, WW, WH);
          if (w.lit > 0.02) {
            const warm = w.tone < 0.3 ? C.cream : C.amber;
            g.fillStyle = C.amber; g.globalAlpha = w.lit * 0.16 * (1 - day * 0.7); g.fillRect(x - 5, y - 5, WW + 10, WH + 10);
            g.fillStyle = warm; g.globalAlpha = w.lit * (0.92 - day * 0.3); g.fillRect(x, y, WW, WH);
            if (w.tv) { g.fillStyle = C.cyan; g.globalAlpha = w.lit * (0.35 + 0.65 * EX.noise(t * 7, w.ph)); g.fillRect(x + WW - 10, y + WH - 10, 8, 6); }
            const u = w.tv ? 0.22 : 0.5 + 0.5 * Math.sin(t * w.sp + w.ph), px = x + 5 + u * (WW - 10 - (w.tv ? 10 : 0));
            const bob = w.tv ? 0 : Math.abs(Math.sin(t * w.sp * 5 + w.ph)) * 1.3;
            g.fillStyle = C.bg; g.globalAlpha = w.lit * 0.88;
            g.beginPath(); g.arc(px, y + WH - 13.5 - bob, 3.3, 0, 6.2832); g.fill();
            g.fillRect(px - 3.3, y + WH - 9.5 - bob, 6.6, 9.5 + bob);
          }
          g.globalAlpha = 0.5; g.fillStyle = C.bg; g.fillRect(x + WW / 2 - 0.75, y, 1.5, WH);
          g.globalAlpha = 0.25; g.fillStyle = C.cream; g.fillRect(x - 2, y + WH, WW + 4, 2);
        }
        const dx = BX + BW / 2 - 11;
        g.globalAlpha = 1; g.fillStyle = C.bg; g.fillRect(dx, GY - 28, 22, 28);
        g.fillStyle = C.amber; g.globalAlpha = 0.3 + 0.7 * night; g.fillRect(dx + 6, GY - 34, 10, 3);
        g.globalAlpha = 0.14 * night; g.beginPath(); g.moveTo(dx + 11, GY - 32); g.lineTo(dx - 12, GY + 6); g.lineTo(dx + 34, GY + 6); g.fill();
        for (let k = 0; k < 2; k++) {
          const lxp = k ? 506 : 134, s = k ? -1 : 1;
          g.globalAlpha = 1; g.fillStyle = css(mixA(BG, NAVY, 0.6)); g.fillRect(lxp - 1.5, GY - 64, 3, 64); g.fillRect(s > 0 ? lxp : lxp - 16, GY - 66, 16, 3);
          g.fillStyle = C.amber; g.globalAlpha = 0.12 * night; g.beginPath(); g.moveTo(lxp + s * 14, GY - 62); g.lineTo(lxp + s * 14 - 30, GY + 8); g.lineTo(lxp + s * 14 + 30, GY + 8); g.fill();
          g.globalAlpha = 0.25 + 0.75 * night; g.beginPath(); g.arc(lxp + s * 14, GY - 62, 3.6, 0, 6.2832); g.fill();
        }
        const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 6) * 10;
        g.globalAlpha = 0.85; g.fillStyle = C.cream; g.font = '600 20px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText((hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm, 14, 30);
        g.globalAlpha = 0.6; g.font = '17px system-ui, sans-serif'; g.fillText(count + ' lights on', 14, 52);
        hint(g, 'drag sideways to turn the clock, tap a window');
      };
    },
  });
})();
