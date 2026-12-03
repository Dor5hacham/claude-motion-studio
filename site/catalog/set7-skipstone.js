/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground stone skipping: flick flat stones across a moonlit lake with depth, perspective ripple rings and a skip counter (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, HOR = 140, NEAR = 325, CX = 320, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  EX.add({
    cat: 'play', id: 'w4skip-stones', title: 'Skipping stones on a lake', aka: 'stone skipping, skimming stones, ducks and drakes, ricochet on water, perspective ripple rings, flick to throw', tool: 'Canvas 2D + ballistic bounces', runs: 'CPU',
    notice: 'Flat stones fly across a moonlit lake, skip with shrinking hops and leave ripple rings that are wide near you and small and flat far away. A stone skips only when it meets the water fast and shallow, and each touch takes away some speed and some bounce until it sinks. Press, flick sideways low and fast and release to throw your own stone, or move the pointer over the water to stir small ripples.',
    use: 'game feel prototypes, calm hero sections, physics explainers, score counters',
    params: [
      { key: 'gravity', label: 'Gravity', min: 500, max: 2600, step: 50, value: 1400 },
      { key: 'bounce', label: 'Skip bounce', min: 0.4, max: 0.9, step: 0.01, value: 0.7 },
      { key: 'drag', label: 'Speed lost per touch', min: 0.04, max: 0.4, step: 0.01, value: 0.16 },
      { key: 'ripple', label: 'Ripple speed', min: 15, max: 120, step: 1, value: 50 },
    ],
    prompt: 'A flat spinning stone skipping across a calm moonlit lake seen side-on with depth, gravity {gravity}, each skip keeping {bounce} of its bounce and losing {drag} of its speed so the hops shrink, elliptical ripple rings spreading in perspective at speed {ripple} from every touch, small splashes, a skip counter in the corner, flat vector style in cream, cyan and coral on a near-black background.',
    controls: [
      { label: 'Throw five stones', fn: L => { if (L.volley) L.volley(); } },
      { label: 'Reset best', fn: L => { if (L.resetBest) L.resetBest(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(41);
      const MS = 6, TR = 18, MR = 64, MD = 180, NS = 36;
      const sx = new Float32Array(MS), sz = new Float32Array(MS), sh = new Float32Array(MS), svx = new Float32Array(MS), svz = new Float32Array(MS), svh = new Float32Array(MS), sspin = new Float32Array(MS);
      const scount = new Int16Array(MS), son = new Uint8Array(MS), tn = new Uint8Array(MS), trail = new Float32Array(MS * TR * 2);
      const rx = new Float32Array(MR), rz = new Float32Array(MR), rage = new Float32Array(MR), rstr = new Float32Array(MR), rnum = new Int16Array(MR), ron = new Uint8Array(MR);
      const qx = new Float32Array(MD), qz = new Float32Array(MD), qh = new Float32Array(MD), qvx = new Float32Array(MD), qvh = new Float32Array(MD), qon = new Uint8Array(MD);
      const stars = new Float32Array(NS * 3), hills = new Float32Array(41), dash = new Float32Array(72);
      for (let i = 0; i < NS; i++) { stars[i * 3] = rnd() * W; stars[i * 3 + 1] = 6 + rnd() * (HOR - 50); stars[i * 3 + 2] = rnd() * TAU; }
      for (let i = 0; i < 41; i++) hills[i] = 5 + EX.noise(i * 0.33, 9.2) * 34;
      for (let i = 0; i < 72; i++) dash[i] = rnd();
      let nextS = 0, nextR = 0, nextD = 0, time = 0, idle = 99, autoT = 0.15, queue = 0, queueT = 0, shown = 0, best = 0, pop = 0;
      let held = false, mx = 0, my = 0, lx = 0, ly = 0, fvx = 0, fvy = 0, lastT = 0, stir = 0;

      const ripple = (x, z, str, num) => { const i = nextR; nextR = (nextR + 1) % MR; rx[i] = x; rz[i] = z; rage[i] = 0; rstr[i] = str; rnum[i] = num; ron[i] = 1; };
      const drops = (x, z, n, power, vx) => {
        for (let j = 0; j < n; j++) { const i = nextD; nextD = (nextD + 1) % MD; qx[i] = x; qz[i] = z; qh[i] = 0.5; qvx[i] = vx + (rnd() - 0.5) * power * 1.3; qvh[i] = power * (0.45 + rnd()); qon[i] = 1; }
      };
      const launch = (x, z, h, vx, vh) => {
        const k = nextS; nextS = (nextS + 1) % MS;
        sx[k] = x; sz[k] = z; sh[k] = h; svx[k] = vx; svh[k] = vh; svz[k] = Math.abs(vx) * 0.0006; sspin[k] = 0; scount[k] = 0; son[k] = 1; tn[k] = 0; shown = 0;
      };
      const auto = () => launch(-90 + rnd() * 40, 0.04 + rnd() * 0.22, 28 + rnd() * 30, 560 + rnd() * 340, rnd() * 70);
      L.volley = () => { queue = 5; queueT = 0; };
      L.resetBest = () => { best = 0; shown = 0; };

      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = lx = x; my = ly = y; held = true; fvx = 0; fvy = 0; lastT = e.timeStamp; idle = 0;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e); mx = x; my = y;
        if (held) {
          const dtm = (e.timeStamp - lastT) / 1000; idle = 0;
          if (dtm > 0.004) { fvx = fvx * 0.4 + (x - lx) / dtm * 0.6; fvy = fvy * 0.4 + (y - ly) / dtm * 0.6; lx = x; ly = y; lastT = e.timeStamp; }
        } else if (y > HOR + 34 && time - stir > 0.07) {
          stir = time; const dd = (NEAR - HOR) / (y - HOR);
          ripple(CX + (x - CX) * dd, (dd - 1) / 2, 0.32, 0);
        }
      });
      const up = e => {
        if (!held) return;
        held = false; idle = 0;
        if (e.timeStamp - lastT > 140) { fvx = 0; fvy = 0; }
        let d0 = 1.2, h = (HOR + (NEAR - HOR) / d0 - my) * d0;
        if (h < 5) { d0 = Math.max(0.85, (NEAR - HOR) / (my + 5 - HOR)); h = 5 * d0; }
        launch(CX + (mx - CX) * d0, (d0 - 1) / 2, h, clamp(fvx * d0 * 0.55, -1000, 1000), clamp(-fvy * d0 * 0.55, -500, 600));
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', () => { held = false; });

      const stone = (X, Y, s, spin, tilt) => {
        g.save(); g.translate(X, Y); g.rotate(tilt);
        g.fillStyle = C.cream; g.beginPath(); g.ellipse(0, 0, 14 * s, 4.8 * s, 0, 0, TAU); g.fill();
        g.fillStyle = C.coral; g.beginPath(); g.ellipse(Math.cos(spin) * 8 * s, 0, Math.abs(Math.sin(spin)) * 4 * s + 0.6, 2.8 * s, 0, 0, TAU); g.fill();
        g.restore();
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05), G = L.p.gravity, RS = L.p.ripple;
        time += d; idle += d; pop *= Math.exp(-6 * d);
        let flying = 0;
        for (let k = 0; k < MS; k++) flying += son[k];
        if (queue > 0) { queueT -= d; if (queueT <= 0) { queue--; queueT = 0.24; auto(); } }
        else if (idle > 3 && !held && flying === 0) { autoT -= d; if (autoT <= 0) { autoT = 0.9; auto(); } }

        for (let k = 0; k < MS; k++) {
          if (!son[k]) continue;
          svh[k] -= G * d; sx[k] += svx[k] * d; sz[k] = Math.min(1.2, sz[k] + svz[k] * d); sh[k] += svh[k] * d; sspin[k] += svx[k] * 0.035 * d;
          if (sh[k] <= 0) {
            const sp = Math.abs(svx[k]), rise = -svh[k] * L.p.bounce;
            if (sp > 110 && -svh[k] < sp * 1.1 && rise > 24) {
              sh[k] = 0; svh[k] = rise; svx[k] *= 1 - L.p.drag; svz[k] *= 1 - L.p.drag; scount[k]++;
              shown = scount[k]; pop = 1; if (shown > best) best = shown;
              ripple(sx[k], sz[k], 0.45 + Math.min(0.5, rise / 400), scount[k]);
              drops(sx[k], sz[k], 5, rise * 0.7, svx[k] * 0.35);
            } else {
              son[k] = 0; shown = scount[k];
              ripple(sx[k], sz[k], 1, scount[k] === 0 ? -1 : 0);
              drops(sx[k], sz[k], 12, 230, svx[k] * 0.2);
            }
          }
          const dd = 1 + 2 * sz[k], X = CX + (sx[k] - CX) / dd, Y = HOR + (NEAR - HOR) / dd - sh[k] / dd, b = k * TR * 2;
          if (X < -70 || X > W + 70) son[k] = 0;
          if (tn[k] < TR) tn[k]++; else trail.copyWithin(b, b + 2, b + TR * 2);
          trail[b + tn[k] * 2 - 2] = X; trail[b + tn[k] * 2 - 1] = Y;
        }
        for (let i = 0; i < MD; i++) {
          if (!qon[i]) continue;
          qvh[i] -= G * d; qx[i] += qvx[i] * d; qh[i] += qvh[i] * d;
          if (qh[i] < 0) qon[i] = 0;
        }

        // sky
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.cream;
        for (let i = 0; i < NS; i++) { g.globalAlpha = 0.25 + 0.25 * Math.sin(time * 1.3 + stars[i * 3 + 2]); g.fillRect(stars[i * 3], stars[i * 3 + 1], 2, 2); }
        g.globalAlpha = 0.08; g.beginPath(); g.arc(520, 60, 36, 0, TAU); g.fill();
        g.globalAlpha = 0.92; g.beginPath(); g.arc(520, 60, 20, 0, TAU); g.fill();
        // water and far hills
        g.globalAlpha = 0.5; g.fillStyle = C.navy; g.fillRect(0, HOR, W, H - HOR);
        g.globalAlpha = 1; g.beginPath(); g.moveTo(0, HOR);
        for (let i = 0; i < 41; i++) g.lineTo(i * 16, HOR - hills[i]);
        g.lineTo(W, HOR); g.fill();
        g.strokeStyle = C.cyan; g.lineWidth = 1.5;
        for (let i = 0; i < 24; i++) {
          const dd = 1 + 2 * (1 - i / 24) * 1.1, Y = HOR + (NEAR + 30 - HOR) / dd, len = 46 / dd;
          g.globalAlpha = 0.1 + 0.07 * Math.sin(time * 1.4 + i * 2.1);
          g.beginPath();
          for (let j = 0; j < 3; j++) { const x = ((dash[i * 3 + j] * (W + 120) + time * (i % 2 ? 14 : -10) / dd) % (W + 120) + W + 120) % (W + 120) - 60; g.moveTo(x, Y); g.lineTo(x + len, Y); }
          g.stroke();
        }
        g.strokeStyle = C.cream; g.lineWidth = 2;
        for (let Y = HOR + 5; Y < 336; Y += 9) {
          const u = (Y - HOR) / 190, x = 520 + Math.sin(time * 2 + Y * 0.31) * 9 * u, w = 8 + u * 22;
          g.globalAlpha = 0.3 - u * 0.18; g.beginPath(); g.moveTo(x - w, Y); g.lineTo(x + w, Y); g.stroke();
        }
        // ripple rings
        g.strokeStyle = C.cyan;
        for (let i = 0; i < MR; i++) {
          if (!ron[i]) continue;
          rage[i] += d;
          const life = 1.4 + rstr[i] * 2.2, a = rage[i] / life;
          if (a >= 1) { ron[i] = 0; continue; }
          const s = 1 / (1 + 2 * rz[i]), X = CX + (rx[i] - CX) * s, Y = HOR + (NEAR - HOR) * s;
          g.lineWidth = Math.max(0.8, 2.4 * s);
          for (let j = 0; j < 3; j++) {
            const r = (rage[i] - j * 0.32) * RS * (0.6 + rstr[i] * 0.6);
            if (r <= 0.5) break;
            g.globalAlpha = rstr[i] * (1 - a) * (1 - j * 0.28);
            g.beginPath(); g.ellipse(X, Y, r * s, r * s * 0.3, 0, 0, TAU); g.stroke();
          }
        }
        // stones with shadow and trail
        for (let k = 0; k < MS; k++) {
          const b = k * TR * 2;
          if (!son[k]) { if (tn[k] > 0) { tn[k]--; trail.copyWithin(b, b + 2, b + TR * 2); } }
          if (tn[k] > 1) {
            g.strokeStyle = C.cream; g.lineWidth = 1.5;
            for (let i = 1; i < tn[k]; i++) { g.globalAlpha = 0.3 * i / tn[k]; g.beginPath(); g.moveTo(trail[b + i * 2 - 2], trail[b + i * 2 - 1]); g.lineTo(trail[b + i * 2], trail[b + i * 2 + 1]); g.stroke(); }
          }
          if (!son[k]) continue;
          const s = 1 / (1 + 2 * sz[k]), X = CX + (sx[k] - CX) * s, Yw = HOR + (NEAR - HOR) * s, near = 1 - Math.min(1, sh[k] / 90);
          g.globalAlpha = 0.25 + 0.35 * near; g.fillStyle = C.bg;
          g.beginPath(); g.ellipse(X, Yw, (6 + 7 * near) * s, (2 + 2 * near) * s, 0, 0, TAU); g.fill();
          g.globalAlpha = 1;
          stone(X, Yw - sh[k] * s, s, sspin[k], clamp(-svh[k] / 2400, -0.3, 0.3) * Math.sign(svx[k] || 1));
        }
        // splash drops
        g.fillStyle = C.cyan; g.globalAlpha = 0.85;
        for (let i = 0; i < MD; i++) {
          if (!qon[i]) continue;
          const s = 1 / (1 + 2 * qz[i]), z = Math.max(1.5, 3.4 * s);
          g.fillRect(CX + (qx[i] - CX) * s - z / 2, HOR + (NEAR - HOR) * s - qh[i] * s - z / 2, z, z);
        }
        // skip numbers that float up from each touch
        g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        for (let i = 0; i < MR; i++) {
          if (!ron[i] || !rnum[i] || rage[i] > 1.3) continue;
          const s = 1 / (1 + 2 * rz[i]);
          g.globalAlpha = 1 - rage[i] / 1.3; g.fillStyle = rnum[i] < 0 ? C.coral : C.amber;
          g.font = 'bold ' + Math.round(13 + 12 * s) + 'px system-ui, sans-serif';
          g.fillText(rnum[i] < 0 ? 'plop' : String(rnum[i]), CX + (rx[i] - CX) * s, HOR + (NEAR - HOR) * s - 12 * s - rage[i] * 26);
        }
        // stone in the hand
        if (held) { g.globalAlpha = 1; stone(mx, my, 0.9, time * 6, -0.15); }
        // counter and hint
        g.textAlign = 'left'; g.globalAlpha = 1; g.fillStyle = C.amber;
        g.font = 'bold ' + Math.round(40 * (1 + pop * 0.35)) + 'px system-ui, sans-serif';
        const num = String(shown); g.fillText(num, 16, 52);
        const nw = g.measureText(num).width;
        g.fillStyle = C.cream; g.globalAlpha = 0.8; g.font = '19px system-ui, sans-serif';
        g.fillText(shown === 1 ? 'skip' : 'skips', 24 + nw, 52);
        g.fillText('best ' + best, 16, 78);
        g.globalAlpha = 0.5; g.fillText('flick a stone low and fast across the lake', 14, H - 14);
        g.globalAlpha = 1;
      };
    },
  });
})();
