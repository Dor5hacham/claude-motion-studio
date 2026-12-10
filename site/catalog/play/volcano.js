/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground volcano toys: a volcano you tap to erupt, with lava bombs, an ash plume and cooling lava flows, and a geyser you cap to build pressure (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4volcano-tap-eruption', title: 'Tap the volcano', aka: 'volcano eruption toy, lava bombs, ash plume, cooling lava flow, magma particles',
    tool: 'Canvas 2D + particle pool', runs: 'CPU',
    notice: 'A cone volcano rumbles and erupts now and then, throwing glowing lava bombs, a rising ash plume that drifts with the wind, and lava that runs down the slopes and cools from bright amber to dark rock. Every speck is one slot in a fixed ring of particles: bombs fly on gravity, land on the slope and turn into flow that slides downhill while it cools. Tap or hold anywhere to make it erupt, and the bombs lean toward where you point.',
    use: 'game juice, nature explainers, playful loading screens',
    params: [
      { key: 'power', label: 'Blast power', min: 0.3, max: 1.6, step: 0.05, value: 1 },
      { key: 'ash', label: 'Ash', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'cool', label: 'Cooling speed', min: 0.05, max: 1, step: 0.05, value: 0.3 },
      { key: 'wind', label: 'Wind', min: -1, max: 1, step: 0.05, value: 0.35 },
    ],
    prompt: 'A cone volcano erupting with blast power {power}, glowing lava bombs arcing out, an ash plume of amount {ash} bending in wind {wind}, lava running down the slopes and cooling to dark rock at speed {cool}, flat vector style in amber, coral and cream on a near-black night sky.',
    controls: [{ label: 'Big eruption', fn: L => { if (L.erupt) L.erupt(2.5); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const CX = 320, TOP = 150, BASE = 336, HALF = 270, CR = 26;
      const ground = x => { const u = Math.max(0, Math.min(1, (HALF - Math.abs(x - CX)) / (HALF - CR))); return BASE - (BASE - TOP) * u; };
      const N = 2400;
      const px = new Float32Array(N), py = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
      const temp = new Float32Array(N), life = new Float32Array(N), sz = new Float32Array(N), kind = new Uint8Array(N); // 0 off, 1 bomb, 2 flow, 3 ash
      let head = 0, down = false, aimX = CX, auto = 1.5, rumble = 0, glow = 0, time = 0;
      const spawn = (k, x, y, ux, uy, t, s) => {
        const i = head; head = (head + 1) % N;
        kind[i] = k; px[i] = x; py[i] = y; vx[i] = ux; vy[i] = uy; temp[i] = t; life[i] = 0; sz[i] = s;
      };
      const erupt = amt => {
        const p = L.p.power * amt, lean = (aimX - CX) / 320;
        const nb = Math.round(40 * amt);
        for (let j = 0; j < nb; j++) {
          const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.1 + lean * 0.9;
          const s = (160 + Math.random() * 260) * p;
          spawn(1, CX + (Math.random() - 0.5) * CR * 1.4, TOP - 2, Math.cos(a) * s, Math.sin(a) * s, 1, 2 + Math.random() * 3);
        }
        for (let j = 0; j < nb; j++) { const s = Math.random() < 0.5 ? -1 : 1; spawn(2, CX + s * (CR + 2 + Math.random() * 6), TOP, s, 0, 1, 3 + Math.random() * 3); }
        const na = Math.round(60 * amt * L.p.ash);
        for (let j = 0; j < na; j++) spawn(3, CX + (Math.random() - 0.5) * 30, TOP - 6, (Math.random() - 0.5) * 50, -60 - Math.random() * 90 * p, 0, 6 + Math.random() * 10);
        rumble = Math.min(1, rumble + 0.4 * amt); glow = 1;
      };
      L.erupt = erupt;
      stage.addEventListener('pointerdown', e => { const [x] = at(stage, e); aimX = x; down = true; stage.setPointerCapture(e.pointerId); erupt(1); });
      stage.addEventListener('pointermove', e => { const [x] = at(stage, e); aimX = x; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const flowCol = [C.cream, C.amber, C.coral, '#9a4028', '#5a3a32', '#463634'];
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        auto -= d;
        if (auto <= 0) { aimX = down ? aimX : CX + (Math.random() - 0.5) * 200; erupt(0.6 + Math.random() * 0.8); auto = 2.5 + Math.random() * 2.5; }
        if (down) { if (Math.random() < d * 14) erupt(0.25); }
        if (Math.random() < d * 6) spawn(3, CX + (Math.random() - 0.5) * 20, TOP - 4, 0, -30 - Math.random() * 20, 0, 4 + Math.random() * 5);
        const wind = L.p.wind * 60, cool = L.p.cool;
        for (let i = 0; i < N; i++) {
          const k = kind[i]; if (!k) continue;
          life[i] += d;
          if (k === 1) {
            vy[i] += 380 * d; px[i] += vx[i] * d; py[i] += vy[i] * d;
            if (px[i] < -20 || px[i] > W + 20) { kind[i] = 0; continue; }
            const gy = ground(px[i]);
            if (py[i] >= gy && vy[i] > 0) {
              py[i] = gy; kind[i] = 2; sz[i] *= 1.4;
              vx[i] = px[i] < CX ? -1 : 1;
            }
          } else if (k === 2) {
            const slope = Math.abs(px[i] - CX) < HALF && Math.abs(px[i] - CX) > CR ? 1 : 0.1;
            const sp = (10 + 60 * temp[i]) * slope;
            px[i] += vx[i] * sp * d; py[i] = ground(px[i]) - sz[i] * 0.3;
            temp[i] = Math.max(0, temp[i] - cool * d * (0.4 + Math.random() * 0.4));
            if (temp[i] <= 0 && life[i] > 40) kind[i] = 0;
          } else {
            vx[i] += (wind - vx[i]) * d * 0.6; vy[i] *= 1 - d * 0.35; vy[i] -= 4 * d;
            px[i] += vx[i] * d; py[i] += vy[i] * d; sz[i] += d * 9;
            if (life[i] > 7 || py[i] < -60) kind[i] = 0;
          }
        }
        rumble = Math.max(0, rumble - d * 0.8); glow = Math.max(0, glow - d * 0.7);
        const sh = rumble * 4;
        g.save();
        g.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
        g.fillStyle = C.bg; g.fillRect(-10, -10, W + 20, H + 20);
        // sky glow
        const sky = g.createRadialGradient(CX, TOP, 10, CX, TOP, 300);
        sky.addColorStop(0, 'rgba(255,140,60,' + (0.12 + glow * 0.3).toFixed(3) + ')'); sky.addColorStop(1, 'rgba(255,140,60,0)');
        g.fillStyle = sky; g.fillRect(-10, -10, W + 20, H + 20);
        // ash behind the cone
        g.fillStyle = '#6f6a72';
        for (let i = 0; i < N; i++) if (kind[i] === 3) {
          const a = Math.max(0, 0.32 * (1 - life[i] / 7)); g.globalAlpha = a;
          g.beginPath(); g.arc(px[i], py[i], sz[i], 0, 6.283); g.fill();
        }
        g.globalAlpha = 1;
        // cone
        g.fillStyle = C.navy;
        g.beginPath(); g.moveTo(CX - HALF - 20, H + 10); g.lineTo(CX - HALF, BASE); g.lineTo(CX - CR, TOP); g.lineTo(CX - CR * 0.5, TOP + 8); g.lineTo(CX + CR * 0.5, TOP + 8); g.lineTo(CX + CR, TOP); g.lineTo(CX + HALF, BASE); g.lineTo(CX + HALF + 20, H + 10); g.closePath(); g.fill();
        g.fillStyle = '#141220'; g.fillRect(-10, BASE, W + 20, 40);
        // crater glow
        g.fillStyle = C.amber; g.globalAlpha = 0.5 + glow * 0.5 + Math.sin(time * 5) * 0.1;
        g.beginPath(); g.ellipse(CX, TOP + 5, CR * 0.75, 4, 0, 0, 6.283); g.fill(); g.globalAlpha = 1;
        // flows by temperature band
        for (let b = 0; b < flowCol.length; b++) {
          g.fillStyle = flowCol[b];
          g.beginPath();
          for (let i = 0; i < N; i++) if (kind[i] === 2) {
            const band = Math.min(flowCol.length - 1, Math.floor((1 - temp[i]) * flowCol.length));
            if (band === b) { g.moveTo(px[i] + sz[i], py[i]); g.arc(px[i], py[i], sz[i], 0, 6.283); }
          }
          g.fill();
        }
        // bombs with glow
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = C.coral; g.globalAlpha = 0.35;
        g.beginPath();
        for (let i = 0; i < N; i++) if (kind[i] === 1) { g.moveTo(px[i] + sz[i] * 2.4, py[i]); g.arc(px[i], py[i], sz[i] * 2.4, 0, 6.283); }
        g.fill();
        g.globalAlpha = 1; g.fillStyle = C.amber;
        g.beginPath();
        for (let i = 0; i < N; i++) if (kind[i] === 1) { g.moveTo(px[i] + sz[i], py[i]); g.arc(px[i], py[i], sz[i], 0, 6.283); }
        g.fill();
        g.globalCompositeOperation = 'source-over';
        g.restore();
        hint(g, 'tap or hold to erupt, point to aim');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4volcano-geyser-cap', title: 'Cap the geyser', aka: 'geyser pressure toy, steam blast, pressure gauge, water fountain eruption, old faithful timer',
    tool: 'Canvas 2D + particle pool', runs: 'CPU',
    notice: 'A cutaway shows a hot water chamber under the ground that fills and heats up while a gauge climbs, then the geyser blasts a column of water and steam on the timer you set. Pressure grows each second and the blast height and drop count scale with the pressure at release, while drops fall on gravity and steam puffs drift and fade. Press and hold the vent to cap it, watch the gauge go red and the ground shake, then let go for a much bigger blast.',
    use: 'game juice, timers and cooldown feedback, nature explainers',
    params: [
      { key: 'every', label: 'Seconds between blasts', min: 2, max: 12, step: 0.5, value: 5 },
      { key: 'power', label: 'Blast power', min: 0.4, max: 1.6, step: 0.05, value: 1 },
      { key: 'steam', label: 'Steam', min: 0, max: 1, step: 0.05, value: 0.6 },
    ],
    prompt: 'A geyser in cutaway, an underground chamber filling with heating water and a pressure gauge climbing, blasting a tall water column every {every} seconds with power {power} and steam amount {steam}, one hand capping the vent to build extra pressure, flat vector style in cyan, cream and coral on a near-black background.',
    controls: [{ label: 'Blast now', fn: L => { if (L.blast) L.blast(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const VX = 300, GY = 250, N = 1800;
      const px = new Float32Array(N), py = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), life = new Float32Array(N), sz = new Float32Array(N), kind = new Uint8Array(N); // 1 drop, 2 steam
      let head = 0, pressure = 0, capped = false, gush = 0, gushP = 0, time = 0, shake = 0;
      const spawn = (k, x, y, ux, uy, s) => { const i = head; head = (head + 1) % N; kind[i] = k; px[i] = x; py[i] = y; vx[i] = ux; vy[i] = uy; life[i] = 0; sz[i] = s; };
      const blast = () => { gushP = Math.max(0.35, pressure); gush = 0.6 + gushP * 0.9; pressure = 0; shake = gushP; };
      L.blast = blast;
      const nearVent = (x, y) => Math.abs(x - VX) < 70 && y > GY - 80 && y < GY + 40;
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); stage.setPointerCapture(e.pointerId);
        if (nearVent(x, y)) { capped = true; gush = 0; } else blast();
      });
      const up = () => { if (capped) { capped = false; blast(); } };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        const rate = 1 / L.p.every;
        pressure += d * rate * (capped ? 2.2 : 1);
        if (!capped && pressure >= 1 && gush <= 0) blast();
        if (capped) pressure = Math.min(pressure, 2.5);
        if (gush > 0) {
          gush -= d;
          const v = (300 + 160 * gushP) * L.p.power;
          const n = Math.round(d * 900);
          for (let j = 0; j < n; j++) spawn(1, VX + (Math.random() - 0.5) * 12, GY - 4, (Math.random() - 0.5) * 70 * (0.6 + gushP), -v * (0.75 + Math.random() * 0.3), 1.5 + Math.random() * 2.5);
          const ns = Math.round(d * 120 * L.p.steam);
          for (let j = 0; j < ns; j++) spawn(2, VX + (Math.random() - 0.5) * 30, GY - 10 - Math.random() * v * 0.5, (Math.random() - 0.5) * 40, -30 - Math.random() * 40, 8 + Math.random() * 10);
        } else if (Math.random() < d * 4 * L.p.steam) spawn(2, VX + (Math.random() - 0.5) * 10, GY - 6, (Math.random() - 0.5) * 10, -25, 5 + pressure * 6);
        for (let i = 0; i < N; i++) {
          const k = kind[i]; if (!k) continue;
          life[i] += d;
          if (k === 1) {
            vy[i] += 520 * d; px[i] += vx[i] * d; py[i] += vy[i] * d;
            if (py[i] > GY && vy[i] > 0) { kind[i] = 0; if (Math.random() < 0.06 * L.p.steam) spawn(2, px[i], GY - 4, vx[i] * 0.2, -15, 4 + Math.random() * 4); }
          } else {
            vx[i] += (14 - vx[i]) * d * 0.4; py[i] += vy[i] * d; px[i] += vx[i] * d; vy[i] *= 1 - d * 0.5; sz[i] += d * 14;
            if (life[i] > 3.5) kind[i] = 0;
          }
        }
        if (capped) shake = Math.max(shake, (pressure - 0.8) * 0.8);
        shake = Math.max(0, shake - d * 1.5);
        const sh = Math.max(0, shake) * 5;
        g.save();
        g.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
        g.fillStyle = C.bg; g.fillRect(-10, -10, W + 20, H + 20);
        // ground cutaway
        g.fillStyle = '#1c1a2a'; g.fillRect(-10, GY, W + 20, H - GY + 10);
        g.fillStyle = C.navy; g.fillRect(-10, GY, W + 20, 8);
        // chamber
        const cx = VX, cy = 318, rw = 120, rh = 30;
        g.fillStyle = '#0c0b14'; g.beginPath(); g.ellipse(cx, cy, rw, rh, 0, 0, 6.283); g.fill();
        g.fillRect(VX - 6, GY, 12, cy - GY);
        const heat = Math.min(1, pressure * 0.8);
        const lvl = Math.min(1, 0.15 + pressure * 0.45);
        g.save(); g.beginPath(); g.ellipse(cx, cy, rw - 4, rh - 4, 0, 0, 6.283); g.rect(VX - 4, GY, 8, cy - GY); g.clip();
        g.fillStyle = pressure > 1 ? C.coral : pressure > 0.7 ? C.amber : C.cyan;
        g.globalAlpha = 0.85;
        const top = cy + rh - (rh * 2 + (cy - GY)) * lvl;
        g.fillRect(cx - rw, top, rw * 2, cy + rh - top);
        g.globalAlpha = 1; g.fillStyle = C.cream;
        for (let j = 0; j < 14; j++) {
          const bxp = cx - rw + ((j * 53 + time * 30 * (1 + j % 3)) % (rw * 2));
          const byp = cy + rh - ((time * (20 + heat * 60) + j * 17) % (rh * 2));
          if (byp > top) { g.globalAlpha = 0.3 + heat * 0.4; g.beginPath(); g.arc(bxp, byp, 1.5 + heat * 2, 0, 6.283); g.fill(); }
        }
        g.restore(); g.globalAlpha = 1;
        // mound
        g.fillStyle = '#3a3646'; g.beginPath(); g.moveTo(VX - 60, GY + 1); g.quadraticCurveTo(VX - 20, GY - 18, VX - 8, GY - 12); g.lineTo(VX + 8, GY - 12); g.quadraticCurveTo(VX + 20, GY - 18, VX + 60, GY + 1); g.closePath(); g.fill();
        // steam
        g.fillStyle = C.cream;
        for (let i = 0; i < N; i++) if (kind[i] === 2) { g.globalAlpha = Math.max(0, 0.12 * (1 - life[i] / 3.5)); g.beginPath(); g.arc(px[i], py[i], sz[i], 0, 6.283); g.fill(); }
        g.globalAlpha = 1;
        // drops
        g.fillStyle = C.cyan; g.beginPath();
        for (let i = 0; i < N; i++) if (kind[i] === 1) { g.moveTo(px[i] + sz[i], py[i]); g.arc(px[i], py[i], sz[i], 0, 6.283); }
        g.fill();
        // cap
        if (capped) { g.fillStyle = C.violet; g.fillRect(VX - 22, GY - 22, 44, 10); }
        // gauge
        const gx = 540, gyc = 120, gr = 50;
        g.lineWidth = 8; g.lineCap = 'round';
        g.strokeStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.arc(gx, gyc, gr, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
        const frac = Math.min(1, pressure / 2.5);
        g.strokeStyle = pressure > 1 ? C.coral : C.cyan; g.beginPath(); g.arc(gx, gyc, gr, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * frac); g.stroke();
        g.strokeStyle = C.amber; g.lineWidth = 2; const ma = Math.PI * 0.75 + Math.PI * 1.5 * 0.4;
        g.beginPath(); g.moveTo(gx + Math.cos(ma) * (gr - 10), gyc + Math.sin(ma) * (gr - 10)); g.lineTo(gx + Math.cos(ma) * (gr + 10), gyc + Math.sin(ma) * (gr + 10)); g.stroke();
        g.fillStyle = C.cream; g.font = 'bold 22px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(Math.round(pressure * 100) + '%', gx, gyc);
        g.font = '14px system-ui, sans-serif'; g.globalAlpha = 0.7; g.fillText(capped ? 'capped' : 'pressure', gx, gyc + 30); g.globalAlpha = 1;
        g.restore();
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('hold the vent to cap it, let go to blast', 14, 30); g.globalAlpha = 1;
      };
    },
  });
})();
