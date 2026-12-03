/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground fish tank: side-view fish with bending spines that rise to food flakes and dart from a tap on the glass, and a pufferfish you can startle (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

  EX.add({
    cat: 'play', id: 'w4tank-fish-tank', title: 'Fish tank you can feed', aka: 'aquarium side view, swimming fish with bending spines, fish food flakes, tap the glass, air stone bubbles, steering agents', tool: 'Canvas 2D + steering agents', runs: 'CPU',
    notice: 'Fish cruise a side-view tank while an air stone sends up wobbling bubbles and the plants sway. Each fish is a steering agent, and its body is a spine bent by a sine wave that travels from head to tail and beats faster when the fish speeds up. Tap the strip above the water to sprinkle flakes and watch the fish race up to eat and grow, or tap the glass lower down to make them dart away.',
    use: 'playful hero sections, loading screens, pet and nature apps, steering behavior explainers',
    params: [
      { key: 'fish', label: 'Fish', min: 1, max: 24, step: 1, value: 11 },
      { key: 'calm', label: 'Water calm', min: 0, max: 1, step: 0.05, value: 0.65 },
      { key: 'bubbles', label: 'Bubbles per second', min: 0, max: 40, step: 1, value: 14 },
      { key: 'size', label: 'Fish size', min: 0.6, max: 1.6, step: 0.05, value: 1 },
    ],
    prompt: 'A side view of a fish tank with {fish} small fish at size {size}, bodies bending in a sine wave as they swim and turn, water calm {calm}, an air stone releasing {bubbles} wobbling bubbles per second, swaying plants, food flakes sinking from the surface and fish rising to eat them, flat vector style in coral, amber, cyan and violet on a near-black background.',
    controls: [
      { label: 'Sprinkle food', fn: L => { if (L.feed) L.feed(); } },
      { label: 'Tap the glass', fn: L => { if (L.knock) L.knock(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAXF = 24, MAXK = 90, MAXB = 160, MAXR = 4, S = 9, SURF = 58, SAND = 318, STX = 472;
      const rnd = EX.rng(41);
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.cream, C.green];
      const fish = [];
      for (let i = 0; i < MAXF; i++) {
        fish.push({
          x: 40 + rnd() * 560, y: SURF + 30 + rnd() * (SAND - SURF - 60), vx: (rnd() - 0.5) * 60, vy: 0, face: rnd() < 0.5 ? -1 : 1, pitch: 0,
          ph: rnd() * 6, len: 26 + rnd() * 26, col: cols[i % cols.length], tx: 40 + rnd() * 560, ty: SURF + 30 + rnd() * (SAND - SURF - 60), tw: 1 + rnd() * 4, panic: 0, fat: 0, spd: 0,
        });
      }
      const kx = new Float32Array(MAXK), ky = new Float32Array(MAXK), kp = new Float32Array(MAXK), kl = new Float32Array(MAXK), kon = new Uint8Array(MAXK);
      const bx = new Float32Array(MAXB), by = new Float32Array(MAXB), br = new Float32Array(MAXB), bp = new Float32Array(MAXB), bon = new Uint8Array(MAXB);
      const rx = new Float32Array(MAXR), ry = new Float32Array(MAXR), rt = new Float32Array(MAXR).fill(9);
      const sx = new Float32Array(S + 1), sy = new Float32Array(S + 1), sw = new Float32Array(S + 1);
      const plants = [[60, 92], [96, 60], [250, 74], [392, 108], [566, 86], [600, 54]];
      const grad = g.createLinearGradient(0, SURF, 0, H);
      grad.addColorStop(0, C.navy); grad.addColorStop(1, C.bg);
      let time = 0, bacc = 0, idle = 3, mx = -999, my = -999, hov = false, down = false, kn = 0, rn = 0, eaten = 0;

      const sprinkle = (x, n) => {
        for (let j = 0; j < n; j++) {
          let k = -1;
          for (let q = 0; q < MAXK; q++) { kn = (kn + 1) % MAXK; if (!kon[kn]) { k = kn; break; } }
          if (k < 0) return;
          kon[k] = 1; kx[k] = Math.max(20, Math.min(W - 20, x + (rnd() - 0.5) * 46)); ky[k] = SURF + 2 + rnd() * 8; kp[k] = rnd() * 6; kl[k] = 7;
        }
      };
      const knock = (x, y) => {
        rx[rn] = x; ry[rn] = y; rt[rn] = 0; rn = (rn + 1) % MAXR;
        for (let i = 0; i < MAXF; i++) {
          const f = fish[i], dx = f.x - x, dy = f.y - y, dd = Math.hypot(dx, dy) || 1;
          if (dd > 300) continue;
          const k = 460 * (1 - dd / 300) + 90;
          f.vx += dx / dd * k; f.vy += dy / dd * k * 0.6; f.panic = 1.3;
          f.tx = Math.max(40, Math.min(W - 40, f.x + dx / dd * 260)); f.ty = Math.max(SURF + 30, Math.min(SAND - 30, f.y + dy / dd * 120)); f.tw = 2.5;
        }
      };
      L.feed = () => { idle = 0; for (let j = 0; j < 5; j++) sprinkle(80 + rnd() * 480, 4); };
      L.knock = () => { idle = 0; knock(120 + rnd() * 400, 120 + rnd() * 140); };

      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y; down = true; hov = true; idle = 0;
        stage.setPointerCapture(e.pointerId);
        if (y < SURF + 26) sprinkle(x, 7); else knock(x, y);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e); mx = x; my = y; hov = true;
        if (down && y < SURF + 26) { sprinkle(x, 1); idle = 0; }
      });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { hov = false; });

      const surfY = (x, amp) => SURF + Math.sin(x * 0.03 + time * 1.6) * amp + Math.sin(x * 0.071 - time * 2.3) * amp * 0.5;

      const drawFish = f => {
        const ln = f.len * L.p.size * (1 + f.fat), hw = ln * 0.2 * (1 + f.fat * 0.8), amp = ln * (0.045 + Math.min(0.13, f.spd * 0.0013));
        const fc = Math.abs(f.face) < 0.18 ? (f.face < 0 ? -0.18 : 0.18) : f.face;
        g.save(); g.translate(f.x, f.y); g.scale(fc, 1); g.rotate(f.pitch);
        for (let i = 0; i <= S; i++) {
          const u = i / S;
          sx[i] = ln * (0.5 - u); sy[i] = Math.sin(f.ph - i * 0.7) * amp * (0.1 + 1.3 * u * u);
          sw[i] = hw * (0.14 * (1 - u) + Math.sin(Math.PI * Math.pow(u, 0.6)) * (1 - 0.35 * u)) + 0.6;
        }
        const xt = sx[S], yt = sy[S], y2 = Math.sin(f.ph - (S + 2) * 0.7) * amp * 2;
        g.fillStyle = f.col; g.globalAlpha = 0.7;
        g.beginPath(); g.moveTo(xt + ln * 0.04, yt); g.lineTo(xt - ln * 0.3, y2 - ln * 0.21); g.lineTo(xt - ln * 0.2, y2); g.lineTo(xt - ln * 0.3, y2 + ln * 0.21); g.fill();
        g.beginPath(); g.moveTo(sx[2], sy[2] - sw[2] * 0.8); g.lineTo(sx[4] - ln * 0.06, sy[4] - sw[4] - ln * 0.15); g.lineTo(sx[6], sy[6] - sw[6] * 0.8); g.fill();
        g.beginPath(); g.moveTo(sx[3], sy[3] + sw[3] * 0.8); g.lineTo(sx[4] - ln * 0.08, sy[4] + sw[4] + ln * 0.1); g.lineTo(sx[5], sy[5] + sw[5] * 0.8); g.fill();
        g.globalAlpha = 1;
        g.beginPath(); g.moveTo(sx[0] + ln * 0.03, sy[0]);
        for (let i = 0; i <= S; i++) g.lineTo(sx[i], sy[i] - sw[i]);
        for (let i = S; i >= 0; i--) g.lineTo(sx[i], sy[i] + sw[i]);
        g.closePath(); g.fill();
        g.strokeStyle = C.bg; g.globalAlpha = 0.3; g.lineWidth = Math.max(1.5, ln * 0.06);
        g.beginPath(); g.moveTo(sx[4], sy[4] - sw[4] * 0.8); g.lineTo(sx[4] - ln * 0.03, sy[4] + sw[4] * 0.8); g.moveTo(sx[6], sy[6] - sw[6] * 0.8); g.lineTo(sx[6] - ln * 0.03, sy[6] + sw[6] * 0.8); g.stroke();
        g.globalAlpha = 1;
        const er = Math.max(1.8, ln * 0.05);
        g.fillStyle = f.col === C.cream ? C.amber : C.cream; g.beginPath(); g.arc(ln * 0.33, sy[1] - hw * 0.2, er, 0, 6.2832); g.fill();
        g.fillStyle = C.bg; g.beginPath(); g.arc(ln * 0.34, sy[1] - hw * 0.2, er * 0.55, 0, 6.2832); g.fill();
        g.restore();
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; idle += d;
        const n = Math.max(1, Math.min(MAXF, L.p.fish | 0)), turb = 1 - L.p.calm, wamp = 1 + 8 * turb;
        if (idle > 6) { idle = 0; sprinkle(80 + rnd() * 480, 6); }

        // flakes sink and sway, then rest on the sand and fade
        for (let k = 0; k < MAXK; k++) {
          if (!kon[k]) continue;
          if (ky[k] < SAND - 4) { ky[k] += (18 + (k % 5) * 3) * d; kx[k] += Math.sin(time * 2 + kp[k]) * (10 + 40 * turb) * d; }
          else { kl[k] -= d; if (kl[k] <= 0) kon[k] = 0; }
        }
        // bubbles
        bacc += L.p.bubbles * d;
        while (bacc >= 1) {
          bacc -= 1;
          for (let q = 0; q < MAXB; q++) if (!bon[q]) { bon[q] = 1; bx[q] = STX + (rnd() - 0.5) * 22; by[q] = SAND - 12; br[q] = 1.4 + rnd() * rnd() * 4; bp[q] = rnd() * 6; break; }
        }
        for (let q = 0; q < MAXB; q++) {
          if (!bon[q]) continue;
          by[q] -= (34 + br[q] * 13) * d; br[q] += d * 0.25;
          bx[q] += (EX.noise(bx[q] * 0.01, by[q] * 0.01, time * 0.4) - 0.5) * turb * 70 * d;
          if (by[q] < surfY(bx[q], wamp) + br[q]) bon[q] = 0;
        }
        // fish
        for (let i = 0; i < n; i++) {
          const f = fish[i];
          f.panic = Math.max(0, f.panic - d); f.fat -= f.fat * d * 0.06;
          let gx = f.tx, gy = f.ty, sp = 30 + (i % 5) * 7, hungry = false;
          if (f.panic <= 0) {
            let best = 1e9, bk = -1;
            for (let k = 0; k < MAXK; k++) { if (!kon[k]) continue; const d2 = (kx[k] - f.x) ** 2 + (ky[k] - f.y) ** 2 * 1.5; if (d2 < best) { best = d2; bk = k; } }
            if (bk >= 0) {
              gx = kx[bk]; gy = ky[bk]; sp = 105; hungry = true;
              const ln = f.len * L.p.size * (1 + f.fat), mxm = f.x + (f.face < 0 ? -1 : 1) * ln * 0.42;
              if (Math.min(Math.hypot(gx - mxm, gy - f.y), Math.hypot(gx - f.x, gy - f.y)) < 9 + ln * 0.08) { kon[bk] = 0; f.fat = Math.min(0.55, f.fat + 0.14); eaten++; }
            }
          }
          if (!hungry) {
            f.tw -= d;
            if (f.tw <= 0 || Math.hypot(gx - f.x, gy - f.y) < 30) { f.tx = 40 + rnd() * 560; f.ty = SURF + 28 + rnd() * (SAND - SURF - 56); f.tw = 3 + rnd() * 5; }
          }
          const dx = gx - f.x, dy = gy - f.y, dd = Math.hypot(dx, dy) || 1, rate = f.panic > 0 ? 0.7 : 2.4;
          f.vx += (dx / dd * sp - f.vx) * d * rate; f.vy += (dy / dd * sp * 0.75 - f.vy) * d * rate;
          f.vx += (EX.noise(f.x * 0.006, f.y * 0.006, time * 0.35) - 0.5) * turb * 260 * d;
          f.vy += (EX.noise(f.x * 0.006 + 9, f.y * 0.006, time * 0.35) - 0.5) * turb * 190 * d;
          if (hov) { const hx = f.x - mx, hy = f.y - my, hd = Math.hypot(hx, hy) || 1; if (hd < 70) { f.vx += hx / hd * (70 - hd) * 9 * d; f.vy += hy / hd * (70 - hd) * 9 * d; } }
          for (let j = 0; j < n; j++) {
            if (j === i) continue;
            const o = fish[j], ex = f.x - o.x, ey = f.y - o.y, ed = Math.hypot(ex, ey) || 1;
            if (ed < 24) { f.vx += ex / ed * (24 - ed) * 5 * d; f.vy += ey / ed * (24 - ed) * 5 * d; }
          }
          f.x += f.vx * d; f.y += f.vy * d;
          if (f.x < 22) { f.x = 22; f.vx = Math.abs(f.vx) * 0.5; } else if (f.x > W - 22) { f.x = W - 22; f.vx = -Math.abs(f.vx) * 0.5; }
          if (f.y < SURF + 14) { f.y = SURF + 14; f.vy = Math.abs(f.vy) * 0.3; } else if (f.y > SAND - 12) { f.y = SAND - 12; f.vy = -Math.abs(f.vy) * 0.3; }
          f.spd = Math.hypot(f.vx, f.vy);
          const want = f.vx > 6 ? 1 : f.vx < -6 ? -1 : (f.face >= 0 ? 1 : -1);
          f.face += (want - f.face) * Math.min(1, d * 7);
          f.pitch += (Math.max(-0.6, Math.min(0.6, Math.atan2(f.vy, Math.abs(f.vx) + 14))) - f.pitch) * Math.min(1, d * 5);
          f.ph += d * (5 + f.spd * 0.14);
        }

        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = grad; g.beginPath(); g.moveTo(0, H); g.lineTo(0, surfY(0, wamp));
        for (let x = 16; x <= W; x += 16) g.lineTo(x, surfY(x, wamp));
        g.lineTo(W, H); g.fill();
        g.fillStyle = C.cyan; g.globalAlpha = 0.1; g.fill(); g.globalAlpha = 1;
        // light shafts
        g.fillStyle = C.cyan;
        for (let i = 0; i < 4; i++) {
          const x0 = 70 + i * 150 + Math.sin(time * 0.3 + i * 2) * 26;
          g.globalAlpha = 0.035 + 0.02 * Math.sin(time * 0.7 + i);
          g.beginPath(); g.moveTo(x0, SURF); g.lineTo(x0 + 46, SURF); g.lineTo(x0 - 30, SAND); g.lineTo(x0 - 110, SAND); g.fill();
        }
        g.globalAlpha = 1;
        // plants
        g.strokeStyle = C.green; g.lineCap = 'round';
        for (let p = 0; p < plants.length; p++) {
          const px = plants[p][0], ph = plants[p][1];
          for (let b = -1; b <= 1; b++) {
            g.globalAlpha = b ? 0.5 : 0.8; g.lineWidth = b ? 4 : 6; g.beginPath(); g.moveTo(px + b * 7, SAND + 4);
            for (let s = 1; s <= 6; s++) { const u = s / 6, hh = ph * (b ? 0.7 : 1); g.lineTo(px + b * 7 + Math.sin(time * (0.9 + turb) + p * 1.7 + b + u * 2.4) * (4 + 16 * turb) * u + b * 8 * u, SAND + 4 - hh * u); }
            g.stroke();
          }
        }
        g.globalAlpha = 1;
        // air stone
        g.fillStyle = C.violet; g.globalAlpha = 0.45; g.beginPath(); g.ellipse(STX, SAND - 4, 24, 11, 0, 0, 6.2832); g.fill(); g.globalAlpha = 1;
        // bubbles
        g.strokeStyle = C.cream; g.lineWidth = 1.2;
        for (let q = 0; q < MAXB; q++) {
          if (!bon[q]) continue;
          const wob = Math.sin(time * 4 + bp[q] + by[q] * 0.05) * (2 + 9 * turb) * Math.min(1, (SAND - by[q]) / 70);
          g.globalAlpha = 0.6; g.beginPath(); g.ellipse(bx[q] + wob, by[q], br[q] * (1 + 0.15 * Math.sin(time * 9 + bp[q])), br[q] * (1 - 0.15 * Math.sin(time * 9 + bp[q])), 0, 0, 6.2832); g.stroke();
        }
        g.globalAlpha = 1;
        // flakes
        for (let k = 0; k < MAXK; k++) {
          if (!kon[k]) continue;
          g.globalAlpha = Math.min(1, kl[k]); g.fillStyle = k % 3 ? C.amber : C.coral;
          const a = time * 3 + kp[k];
          g.beginPath(); g.ellipse(kx[k], ky[k], 3.2, 1.2 + Math.abs(Math.sin(a)) * 1.6, a * 0.5, 0, 6.2832); g.fill();
        }
        g.globalAlpha = 1;
        for (let i = 0; i < n; i++) drawFish(fish[i]);
        // sand
        g.fillStyle = C.bg; g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 20) g.lineTo(x, SAND + 3 + Math.sin(x * 0.021) * 4 + Math.sin(x * 0.057 + 1) * 2);
        g.lineTo(W, H); g.fill(); g.fillStyle = C.amber; g.globalAlpha = 0.28; g.fill(); g.globalAlpha = 1;
        // surface line
        g.strokeStyle = C.cyan; g.globalAlpha = 0.8; g.lineWidth = 2; g.beginPath(); g.moveTo(0, surfY(0, wamp));
        for (let x = 8; x <= W; x += 8) g.lineTo(x, surfY(x, wamp));
        g.stroke(); g.globalAlpha = 1;
        // knock rings on the glass
        g.strokeStyle = C.cream;
        for (let q = 0; q < MAXR; q++) {
          if (rt[q] > 0.8) continue;
          rt[q] += d;
          const u = rt[q] / 0.8;
          g.globalAlpha = (1 - u) * 0.8; g.lineWidth = 3 * (1 - u) + 0.5;
          g.beginPath(); g.arc(rx[q], ry[q], 8 + EX.ease.out(u) * 70, 0, 6.2832); g.stroke();
          g.beginPath(); g.arc(rx[q], ry[q], 4 + EX.ease.out(u) * 34, 0, 6.2832); g.stroke();
        }
        // feeding strip marker, glass frame and hint
        g.globalAlpha = hov && my < SURF + 26 ? 0.5 : 0.22; g.fillStyle = C.amber;
        for (let x = 20; x < W; x += 24) g.fillRect(x, 22, 10, 2);
        g.globalAlpha = 0.5; g.strokeStyle = C.cream; g.lineWidth = 3; g.strokeRect(1.5, 1.5, W - 3, H - 3);
        g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('tap up here to feed', 14, 44);
        g.fillText('tap the glass to scare the fish', 14, H - 14);
        g.textAlign = 'right'; g.fillText('eaten ' + eaten, W - 14, 44);
        g.globalAlpha = 1;
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4tank-pufferfish', title: 'Pufferfish you can startle', aka: 'blowfish, inflating fish, spring wobble puff, spikes pop out, scare the fish, squash and stretch', tool: 'Canvas 2D + spring', runs: 'CPU',
    notice: 'A small pufferfish paddles around its tank and looks at your pointer. Its size is one number on an underdamped spring, so when it is scared it balloons with a wobble, its spikes pop out and it bobs helplessly until it lets the air out as a stream of bubbles. Move the pointer close to sneak up on it, or tap near it to give it a real fright and knock it away.',
    use: 'mascots, reaction animations, squash and stretch lessons, playful empty states',
    params: [
      { key: 'puff', label: 'Puff size', min: 0.5, max: 2, step: 0.05, value: 1.3 },
      { key: 'spikes', label: 'Spikes', min: 8, max: 40, step: 1, value: 22 },
      { key: 'nerve', label: 'Scare distance', min: 30, max: 200, step: 5, value: 90 },
      { key: 'hold', label: 'Seconds puffed', min: 0.5, max: 6, step: 0.1, value: 2.2 },
    ],
    prompt: 'A cute amber pufferfish paddling in a dark fish tank, it balloons by a factor of {puff} with a springy wobble and {spikes} cream spikes pop out when anything comes within {nerve} pixels, it stays puffed for {hold} seconds and then deflates with a stream of bubbles from its mouth, big startled eye, flat vector style in amber, cream and cyan on a near-black background.',
    controls: [{ label: 'Scare the puffer', fn: L => { if (L.scare) L.scare(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const MAXB = 90, SURF = 40, SAND = 326, BASE = 24;
      const rnd = EX.rng(77);
      const bx = new Float32Array(MAXB), by = new Float32Array(MAXB), br = new Float32Array(MAXB), bp = new Float32Array(MAXB), bon = new Uint8Array(MAXB);
      const grad = g.createLinearGradient(0, SURF, 0, H);
      grad.addColorStop(0, C.navy); grad.addColorStop(1, C.bg);
      let time = 0, x = 320, y = 180, vx = 30, vy = 0, face = 1, puff = 0, pv = 0, hold = 0, idle = 3, mx = -999, my = -999, hov = false, bacc = 0, ringT = 9, ringX = 0, ringY = 0, frights = 0;
      const bubble = (px, py, r) => { for (let q = 0; q < MAXB; q++) if (!bon[q]) { bon[q] = 1; bx[q] = px; by[q] = py; br[q] = r; bp[q] = rnd() * 6; return; } };
      const scare = (sx, sy, kick) => {
        if (hold <= 0) { frights++; pv += 6; }
        hold = L.p.hold;
        const dx = x - sx, dy = y - sy, dd = Math.hypot(dx, dy) || 1;
        vx += dx / dd * kick; vy += dy / dd * kick;
      };
      L.scare = () => { idle = 0; ringT = 0; ringX = x - face * 70; ringY = y + 20; scare(ringX, ringY, 160); };
      stage.addEventListener('pointerdown', e => {
        const [px, py] = at(stage, e); mx = px; my = py; hov = true; idle = 0; ringT = 0; ringX = px; ringY = py;
        const dd = Math.hypot(x - px, y - py);
        if (dd < 320) scare(px, py, 420 * (1 - dd / 320) + 60);
      });
      stage.addEventListener('pointermove', e => { const [px, py] = at(stage, e); mx = px; my = py; hov = true; });
      stage.addEventListener('pointerleave', () => { hov = false; });

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d; idle += d;
        if (hov && Math.hypot(x - mx, y - my) < L.p.nerve + BASE) { scare(mx, my, 900 * d); idle = 0; }
        if (idle > 7) { idle = 0; scare(x - face * 60, y + 30, 90); }
        const was = hold > 0;
        hold = Math.max(0, hold - d);
        pv += (((hold > 0 ? 1 : 0) - puff) * 130 - pv * 7) * d; puff += pv * d;
        const pc = Math.max(-0.15, puff), big = Math.max(0, Math.min(1, puff));
        // swim: a calm fish follows a slow path, a puffed fish just drifts and bobs up
        const tx = 320 + Math.sin(time * 0.23) * 230 + Math.sin(time * 0.61) * 40, ty = 185 + Math.sin(time * 0.37 + 1) * 95;
        const dx = tx - x, dy = ty - y, dd = Math.hypot(dx, dy) || 1, sp = Math.min(60, dd), k = (1 - big * 0.85) * 2;
        vx += (dx / dd * sp - vx) * d * k; vy += (dy / dd * sp - vy) * d * k;
        vx -= vx * big * d * 1.6; vy += (-14 - vy) * big * d * 1.6;
        x += vx * d; y += vy * d;
        const R = BASE * (1 + pc * L.p.puff), rx = R * (1.3 - 0.3 * big), ry = R * (0.92 + 0.08 * big);
        if (x < rx + 6) { x = rx + 6; vx = Math.abs(vx) * 0.6; } else if (x > W - rx - 6) { x = W - rx - 6; vx = -Math.abs(vx) * 0.6; }
        if (y < SURF + ry + 4) { y = SURF + ry + 4; vy = Math.abs(vy) * 0.4; } else if (y > SAND - ry - 2) { y = SAND - ry - 2; vy = -Math.abs(vy) * 0.4; }
        { const want = big < 0.3 && vx > 5 ? 1 : big < 0.3 && vx < -5 ? -1 : (face >= 0 ? 1 : -1); face += (want - face) * Math.min(1, d * 6); }
        // deflating lets the air out of the mouth
        if (!was || hold > 0) bacc = 0;
        if (hold <= 0 && puff > 0.12) { bacc += d * 34; while (bacc >= 1) { bacc -= 1; bubble(x + (face < 0 ? -1 : 1) * rx, y + ry * 0.12, 1.5 + rnd() * 3); } }
        else if (rnd() < d * 1.2) bubble(x + (face < 0 ? -1 : 1) * rx, y + ry * 0.12, 1.2 + rnd() * 1.5);
        for (let q = 0; q < MAXB; q++) { if (!bon[q]) continue; by[q] -= (36 + br[q] * 12) * d; if (by[q] < SURF + 3) bon[q] = 0; }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = grad; g.fillRect(0, SURF, W, H - SURF);
        g.fillStyle = C.cyan; g.globalAlpha = 0.1; g.fillRect(0, SURF, W, H - SURF); g.globalAlpha = 1;
        g.fillStyle = C.cream;
        for (let i = 0; i < 36; i++) {
          const sx = (i * 97.3 + time * (6 + i % 5)) % W, sy = SURF + 14 + (i * 53.7) % (SAND - SURF - 24) + Math.sin(time * 0.8 + i) * 6;
          g.globalAlpha = 0.12 + 0.1 * Math.sin(time + i * 2); g.fillRect(sx, sy, 2, 2);
        }
        g.globalAlpha = 1;
        g.strokeStyle = C.green; g.lineCap = 'round'; g.lineWidth = 5;
        for (let p = 0; p < 5; p++) {
          const px = 50 + p * 135 + (p % 2) * 22, ph = 50 + (p * 37) % 50;
          g.globalAlpha = 0.6; g.beginPath(); g.moveTo(px, SAND + 4);
          for (let s = 1; s <= 6; s++) { const u = s / 6; g.lineTo(px + Math.sin(time * 1.1 + p * 1.7 + u * 2.4) * 10 * u, SAND + 4 - ph * u); }
          g.stroke();
        }
        g.globalAlpha = 1;
        g.fillStyle = C.bg; g.beginPath(); g.moveTo(0, H);
        for (let sx = 0; sx <= W; sx += 20) g.lineTo(sx, SAND + 3 + Math.sin(sx * 0.021) * 4 + Math.sin(sx * 0.057 + 1) * 2);
        g.lineTo(W, H); g.fill(); g.fillStyle = C.amber; g.globalAlpha = 0.28; g.fill(); g.globalAlpha = 1;
        g.strokeStyle = C.cyan; g.globalAlpha = 0.8; g.lineWidth = 2; g.beginPath(); g.moveTo(0, SURF);
        for (let sx = 8; sx <= W; sx += 8) g.lineTo(sx, SURF + Math.sin(sx * 0.03 + time * 1.6) * 2.5);
        g.stroke();
        g.strokeStyle = C.cream; g.lineWidth = 1.2; g.globalAlpha = 0.6;
        for (let q = 0; q < MAXB; q++) { if (!bon[q]) continue; g.beginPath(); g.arc(bx[q] + Math.sin(time * 4 + bp[q] + by[q] * 0.05) * 4, by[q], br[q], 0, 6.2832); g.stroke(); }
        g.globalAlpha = 1;

        // the puffer
        const fc = Math.abs(face) < 0.2 ? (face < 0 ? -0.2 : 0.2) : face, flap = Math.sin(time * (14 - big * 6));
        g.save(); g.translate(x, y + Math.sin(time * 2.2) * 2); g.rotate(Math.sin(time * 5) * 0.12 * big); g.scale(fc, 1);
        g.fillStyle = C.coral;
        g.beginPath(); g.moveTo(-rx * 0.9, 0); g.lineTo(-rx - 15, -9 + flap * 4); g.lineTo(-rx - 11, flap * 5); g.lineTo(-rx - 15, 9 + flap * 4); g.fill();
        g.beginPath(); g.moveTo(-rx * 0.2, -ry * 0.9); g.lineTo(-rx * 0.45, -ry - 9); g.lineTo(-rx * 0.6, -ry * 0.75); g.fill();
        const n = L.p.spikes | 0, sl = R * 0.34 * big;
        g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath();
        for (let i = 0; i < n; i++) {
          const a = (i + 0.5) / n * 6.2832, ca = Math.cos(a), sa = Math.sin(a);
          if (ca > 0.72 && Math.abs(sa) < 0.5) continue;
          g.moveTo(ca * rx * 0.96, sa * ry * 0.96); g.lineTo(ca * (rx + sl + 1.5), sa * (ry + sl + 1.5));
        }
        g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 6.2832); g.fill();
        g.fillStyle = C.cream; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(0, 0, rx * 0.97, ry * 0.97, 0, 0.5, 2.64); g.fill(); g.globalAlpha = 1;
        g.fillStyle = C.coral; g.globalAlpha = 0.6;
        for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.36, rr = 0.55 + (i % 2) * 0.2; g.beginPath(); g.arc(Math.cos(a) * rx * rr, Math.sin(a) * ry * rr, 1.2 + R * 0.04, 0, 6.2832); g.fill(); }
        g.globalAlpha = 1;
        g.beginPath(); g.moveTo(-rx * 0.05, ry * 0.15); g.lineTo(-rx * 0.05 - 13, ry * 0.15 + flap * 7 - 3); g.lineTo(-rx * 0.05 - 10, ry * 0.15 + 9 + flap * 4); g.fill();
        const er = 6.5 + big * 4, ex = rx * 0.5, ey = -ry * 0.22;
        g.fillStyle = C.cream; g.beginPath(); g.arc(ex, ey, er, 0, 6.2832); g.fill();
        let lx = (hov ? mx : tx) - x, ly = (hov ? my : ty) - y; const ll = Math.hypot(lx, ly) || 1; lx = lx / ll * (fc < 0 ? -1 : 1); ly /= ll;
        g.fillStyle = C.bg; g.beginPath(); g.arc(ex + lx * er * 0.4, ey + ly * er * 0.4, er * (0.52 - big * 0.14), 0, 6.2832); g.fill();
        g.strokeStyle = C.bg; g.lineWidth = 2; g.beginPath(); g.arc(rx * 0.93, ry * 0.14, 2.2 + big * 2.6, 0, 6.2832); g.stroke();
        g.restore();

        if (ringT < 0.7) {
          ringT += d; const u = ringT / 0.7;
          g.strokeStyle = C.cream; g.globalAlpha = (1 - u) * 0.8; g.lineWidth = 3 * (1 - u) + 0.5;
          g.beginPath(); g.arc(ringX, ringY, 8 + EX.ease.out(u) * 64, 0, 6.2832); g.stroke();
        }
        if (hov && hold <= 0) { g.strokeStyle = C.cream; g.globalAlpha = 0.14; g.lineWidth = 1.5; g.setLineDash([5, 7]); g.beginPath(); g.arc(x, y, L.p.nerve + BASE, 0, 6.2832); g.stroke(); g.setLineDash([]); }
        g.globalAlpha = 0.5; g.strokeStyle = C.cream; g.lineWidth = 3; g.strokeRect(1.5, 1.5, W - 3, H - 3);
        g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textBaseline = 'alphabetic';
        g.textAlign = 'left'; g.fillText('sneak up on the puffer, or tap near it', 14, H - 12);
        g.textAlign = 'right'; g.fillText('frights ' + frights, W - 14, 28);
        g.globalAlpha = 1;
      };
    },
  });
})();
