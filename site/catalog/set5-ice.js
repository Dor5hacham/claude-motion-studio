/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground ice toys: a skater you steer who carves glowing grooves, a frozen lake that cracks in branching fractures where you tap, and an ice cube that melts under a lamp you drag (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  /** Paints a still sheet of ice once, so each frame only blits it. */
  const iceSheet = seed => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const q = cv.getContext('2d'), rnd = EX.rng(seed);
    q.fillStyle = C.bg; q.fillRect(0, 0, W, H);
    const gr = q.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 380);
    gr.addColorStop(0, C.navy); gr.addColorStop(1, C.bg);
    q.globalAlpha = 0.9; q.fillStyle = gr; q.fillRect(0, 0, W, H);
    q.strokeStyle = C.cyan; q.lineWidth = 1;
    for (let i = 0; i < 70; i++) {
      const x = rnd() * W, y = rnd() * H, a = -0.5 + rnd() * 0.3, l = 20 + rnd() * 90;
      q.globalAlpha = 0.03 + rnd() * 0.06;
      q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); q.stroke();
    }
    q.fillStyle = C.cream;
    for (let i = 0; i < 90; i++) { q.globalAlpha = 0.05 + rnd() * 0.12; q.beginPath(); q.arc(rnd() * W, rnd() * H, 0.6 + rnd() * 1.6, 0, 6.2832); q.fill(); }
    return cv;
  };

  EX.add({
    cat: 'play', id: 'w4ice-skater', title: 'Skater who carves glowing grooves', aka: 'ice skating toy, blade drift, low friction steering, carve trails, figure skating lines, edge spray', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'A skater glides over dark ice and leaves a glowing groove that fades slowly. The blade pushes only along its heading and slides sideways with little grip, so hard turns drift wide, cut a thicker groove and throw ice spray. Move or drag the pointer to steer the skater; leave it alone and it skates figure eights.',
    use: 'game feel prototypes, drift steering demos, playful hero sections',
    params: [
      { key: 'push', label: 'Push power', min: 200, max: 1000, step: 10, value: 560 },
      { key: 'grip', label: 'Edge grip', min: 0.3, max: 6, step: 0.1, value: 1.6 },
      { key: 'life', label: 'Groove life', min: 2, max: 20, step: 0.5, value: 9, unit: ' s' },
    ],
    prompt: 'Top-down view of a tiny skater gliding over dark ice and carving glowing cyan grooves, push power {push}, edge grip {grip} so the turns drift wide and spray ice, grooves fading after {life}, flat vector style in cyan, cream and coral on a near-black background.',
    controls: [{ label: 'Clear the ice', fn: L => { if (L.clear) L.clear(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const ice = iceSheet(11), rnd = EX.rng(5);
      const N = 1400, gx = new Float32Array(N), gy = new Float32Array(N), gt = new Float32Array(N), gw = new Float32Array(N);
      const MP = 240, qx = new Float32Array(MP), qy = new Float32Array(MP), qvx = new Float32Array(MP), qvy = new Float32Array(MP), ql = new Float32Array(MP);
      let head = 0, count = 0, qi = 0, time = 0, x = 200, y = 180, vx = 120, vy = 0, ang = 0, tx = 320, ty = 180, last = -9, down = false;
      L.clear = () => { count = 0; };
      stage.addEventListener('pointerdown', e => { [tx, ty] = at(stage, e); last = time; down = true; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { [tx, ty] = at(stage, e); last = time; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        const auto = time - last > 3 && !down;
        if (auto) { const a = time * 0.9; tx = 320 + 230 * Math.sin(a); ty = 180 + 115 * Math.sin(a * 2); }
        // steer the blade toward the target, then push along the blade only
        const dx = tx - x, dy = ty - y, dist = Math.hypot(dx, dy);
        let da = Math.atan2(dy, dx) - ang; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (dist > 6) ang += Math.max(-5.5 * d, Math.min(5.5 * d, da));
        const cx = Math.cos(ang), cy = Math.sin(ang);
        const push = L.p.push * Math.min(1, dist / 110) * (down ? 1.5 : 1);
        vx += cx * push * d; vy += cy * push * d;
        let f = vx * cx + vy * cy, s = -vx * cy + vy * cx;
        f *= Math.exp(-1.1 * d); s *= Math.exp(-L.p.grip * d);
        vx = cx * f - cy * s; vy = cy * f + cx * s;
        x += vx * d; y += vy * d;
        if (x < 12) { x = 12; vx = Math.abs(vx) * 0.7; } else if (x > W - 12) { x = W - 12; vx = -Math.abs(vx) * 0.7; }
        if (y < 12) { y = 12; vy = Math.abs(vy) * 0.7; } else if (y > H - 12) { y = H - 12; vy = -Math.abs(vy) * 0.7; }
        const slip = Math.abs(s), sp = Math.hypot(vx, vy);
        // groove ring buffer
        const pv = (head + N - 1) % N;
        if (!count || (x - gx[pv]) ** 2 + (y - gy[pv]) ** 2 > 16) {
          gx[head] = x; gy[head] = y; gt[head] = time; gw[head] = 1.2 + Math.min(5, slip * 0.03);
          head = (head + 1) % N; if (count < N) count++;
        }
        // ice spray on hard drifts
        if (slip > 70) {
          const n = Math.min(4, 1 + (slip / 90 | 0)), sg = s > 0 ? 1 : -1;
          for (let k = 0; k < n; k++) {
            const a = ang + sg * (1.57 + (rnd() - 0.5) * 0.9), v = 40 + rnd() * slip * 0.9;
            qx[qi] = x; qy[qi] = y; qvx[qi] = Math.cos(a) * v + vx * 0.2; qvy[qi] = Math.sin(a) * v + vy * 0.2; ql[qi] = 0.35 + rnd() * 0.4; qi = (qi + 1) % MP;
          }
        }

        g.drawImage(ice, 0, 0);
        const life = L.p.life;
        g.lineCap = 'butt'; g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
        for (let pass = 0; pass < 2; pass++) {
          g.strokeStyle = pass ? C.cream : C.cyan;
          // batches of 8 fade levels times 3 widths, each one a continuous path so joints do not bead
          for (let b = 0; b < 24; b++) {
            const fb = b / 3 | 0, wb = b % 3;
            let run = false, any = false;
            g.beginPath();
            for (let k = 1; k < count; k++) {
              const i = (head + N - count + k) % N, age = time - gt[i];
              if (age > life || Math.min(7, (1 - age / life) * 8 | 0) !== fb || (gw[i] < 2 ? 0 : gw[i] < 4 ? 1 : 2) !== wb) { run = false; continue; }
              if (!run) { const j = (i + N - 1) % N; g.moveTo(gx[j], gy[j]); run = true; any = true; }
              g.lineTo(gx[i], gy[i]);
            }
            if (!any) continue;
            const al = (fb + 1) / 8, wd = wb === 0 ? 1.5 : wb === 1 ? 3 : 5;
            g.globalAlpha = pass ? al * al * 0.8 : al * 0.38;
            g.lineWidth = pass ? wd * 0.45 : wd * 2.2 + 1.5;
            g.stroke();
          }
        }
        g.fillStyle = C.cream;
        for (let k = 0; k < MP; k++) {
          if (ql[k] <= 0) continue;
          ql[k] -= d; qx[k] += qvx[k] * d; qy[k] += qvy[k] * d; qvx[k] *= 0.94; qvy[k] *= 0.94;
          g.globalAlpha = Math.max(0, Math.min(1, ql[k] * 2.4));
          g.fillRect(qx[k] - 1, qy[k] - 1, 2.2, 2.2);
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        // target marker
        if (!auto) { g.strokeStyle = C.amber; g.globalAlpha = 0.6; g.lineWidth = 1.5; g.beginPath(); g.arc(tx, ty, 7 + Math.sin(time * 6) * 1.5, 0, 6.2832); g.stroke(); g.globalAlpha = 1; }
        // skater, seen from above
        const lean = Math.max(-0.5, Math.min(0.5, s * 0.004)), stride = Math.sin(time * (3 + sp * 0.012)) * 5;
        g.save(); g.translate(x, y); g.rotate(ang);
        g.strokeStyle = C.cream; g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(-9 + stride, -6); g.lineTo(7 + stride, -6); g.moveTo(-9 - stride, 6); g.lineTo(7 - stride, 6); g.stroke();
        g.rotate(lean);
        g.strokeStyle = C.amber; g.lineWidth = 3;
        g.beginPath(); g.moveTo(-4, 0); g.quadraticCurveTo(-12 - sp * 0.03, Math.sin(time * 9) * 4, -18 - sp * 0.05, Math.sin(time * 9 + 1) * 6); g.stroke();
        g.fillStyle = C.coral; g.beginPath(); g.ellipse(0, 0, 8, 11, 0, 0, 6.2832); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.arc(2, 0, 5, 0, 6.2832); g.fill();
        g.restore();
        hint(g, down ? 'hold to sprint' : 'move the pointer to steer the skater');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4ice-crack', title: 'Frozen lake that cracks where you tap', aka: 'ice fracture, branching cracks, crack propagation, shatter lines, tap to break, refreeze', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'A sheet of lake ice splits into jagged cracks that race out from a point, fork, and then slowly freeze shut again. Each crack tip walks forward in short steps with a random turn, spends energy as it goes, and now and then splits off a thinner branch. Tap or drag on the ice to crack it; harder cracks come from a longer press.',
    use: 'impact feedback, break and shatter transitions, winter themed interfaces',
    params: [
      { key: 'reach', label: 'Crack reach', min: 60, max: 420, step: 10, value: 210, unit: ' px' },
      { key: 'branch', label: 'Branching', min: 0, max: 1, step: 0.05, value: 0.5 },
      { key: 'jag', label: 'Jaggedness', min: 0, max: 1, step: 0.05, value: 0.45 },
      { key: 'heal', label: 'Refreeze time', min: 2, max: 20, step: 0.5, value: 7, unit: ' s' },
    ],
    prompt: 'Top-down view of dark lake ice that cracks from an impact point, jagged fractures racing out up to {reach} and forking with branching {branch} and jaggedness {jag}, bright fresh edges that dim and freeze shut after {heal}, flat vector style in cyan and cream on a near-black background.',
    controls: [
      { label: 'Big impact', fn: L => { if (L.hit) L.hit(60 + Math.random() * 520, 50 + Math.random() * 260, 1.8); } },
      { label: 'Refreeze now', fn: L => { if (L.clear) L.clear(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const ice = iceSheet(29), rnd = EX.rng(17);
      const N = 3600, ax = new Float32Array(N), ay = new Float32Array(N), bx = new Float32Array(N), by = new Float32Array(N), sb = new Float32Array(N), sw = new Float32Array(N);
      const MT = 140, px = new Float32Array(MT), py = new Float32Array(MT), pa = new Float32Array(MT), pe = new Float32Array(MT), pw = new Float32Array(MT), on = new Uint8Array(MT);
      const MR = 8, rx = new Float32Array(MR), ry = new Float32Array(MR), rt = new Float32Array(MR).fill(-9), rp = new Float32Array(MR);
      let head = 0, ri = 0, time = 0, last = -9, auto = 0.4, down = false, lx = 0, ly = 0, press = 0;
      const tip = (x, y, a, e, w) => { for (let k = 0; k < MT; k++) if (!on[k]) { on[k] = 1; px[k] = x; py[k] = y; pa[k] = a; pe[k] = e; pw[k] = w; return; } };
      const hit = (x, y, pow) => {
        const n = 4 + (rnd() * 3 | 0) + (pow > 1.2 ? 2 : 0), a0 = rnd() * 6.2832;
        for (let k = 0; k < n; k++) tip(x, y, a0 + (k + (rnd() - 0.5) * 0.7) * 6.2832 / n, L.p.reach * (0.45 + rnd() * 0.75) * pow, 1.6 + pow * 1.1);
        rx[ri] = x; ry[ri] = y; rt[ri] = time; rp[ri] = pow; ri = (ri + 1) % MR;
      };
      L.hit = hit;
      L.clear = () => { sb.fill(-99); on.fill(0); };
      sb.fill(-99);
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); down = true; lx = x; ly = y; press = time; last = time; stage.setPointerCapture(e.pointerId); hit(x, y, 1); });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e);
        if (!down) return;
        last = time;
        if ((x - lx) ** 2 + (y - ly) ** 2 > 46 * 46) { lx = x; ly = y; hit(x, y, 0.55); }
      });
      stage.addEventListener('pointerup', e => {
        if (!down) return;
        down = false;
        const [x, y] = at(stage, e), held = time - press;
        if (held > 0.35) hit(x, y, Math.min(2.2, 1 + held));
      });
      stage.addEventListener('pointercancel', () => { down = false; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if (time - last > 3.5) { auto -= d; if (auto <= 0) { auto = 1.3 + rnd() * 1.4; hit(70 + rnd() * 500, 50 + rnd() * 250, 0.7 + rnd() * 0.8); } }
        // grow the crack tips in short steps
        const jag = L.p.jag * 1.5, br = L.p.branch * 0.07, steps = Math.max(1, Math.round(900 * d / 6));
        for (let k = 0; k < MT; k++) {
          if (!on[k]) continue;
          for (let s = 0; s < steps && on[k]; s++) {
            pa[k] += (rnd() - 0.5) * jag;
            const len = 4 + rnd() * 5, nx = px[k] + Math.cos(pa[k]) * len, ny = py[k] + Math.sin(pa[k]) * len;
            ax[head] = px[k]; ay[head] = py[k]; bx[head] = nx; by[head] = ny; sb[head] = time; sw[head] = pw[k]; head = (head + 1) % N;
            px[k] = nx; py[k] = ny; pe[k] -= len; pw[k] = Math.max(0.5, pw[k] * 0.985);
            if (rnd() < br && pe[k] > 24) tip(nx, ny, pa[k] + (rnd() < 0.5 ? -1 : 1) * (0.45 + rnd() * 0.7), pe[k] * (0.35 + rnd() * 0.4), pw[k] * 0.7);
            if (pe[k] <= 0 || nx < -10 || nx > W + 10 || ny < -10 || ny > H + 10) on[k] = 0;
          }
        }

        g.drawImage(ice, 0, 0);
        // a slow sheen that slides over the ice
        const sx = ((time * 60) % (W + 400)) - 200, sh = g.createLinearGradient(sx - 90, 0, sx + 90, 60);
        sh.addColorStop(0, 'rgba(43,196,230,0)'); sh.addColorStop(0.5, 'rgba(43,196,230,0.10)'); sh.addColorStop(1, 'rgba(43,196,230,0)');
        g.fillStyle = sh; g.fillRect(0, 0, W, H);
        const heal = L.p.heal;
        g.lineCap = 'round';
        // batches: 5 fade levels times 3 widths, dark gap first and bright edge second
        for (let pass = 0; pass < 2; pass++) {
          for (let b = 0; b < 15; b++) {
            const fb = b / 3 | 0, wb = b % 3;
            g.beginPath();
            let any = false;
            for (let i = 0; i < N; i++) {
              const age = time - sb[i];
              if (age >= heal) continue;
              const al = Math.min(1, (1 - age / heal) * 2.2), w = sw[i];
              if (Math.min(4, al * 5 | 0) !== fb || (w < 1 ? 0 : w < 2 ? 1 : 2) !== wb) continue;
              g.moveTo(ax[i], ay[i]); g.lineTo(bx[i], by[i]); any = true;
            }
            if (!any) continue;
            const wd = wb === 0 ? 0.8 : wb === 1 ? 1.5 : 2.6;
            g.globalAlpha = (fb + 1) / 5 * (pass ? 0.85 : 0.8);
            g.strokeStyle = pass ? C.cyan : C.bg;
            g.lineWidth = pass ? wd : wd * 2.6 + 2;
            if (pass) { g.save(); g.translate(-0.8, -0.8); g.stroke(); g.restore(); } else g.stroke();
          }
        }
        // fresh segments flash in cream
        g.globalCompositeOperation = 'lighter'; g.strokeStyle = C.cream; g.lineWidth = 2.2;
        for (let b = 0; b < 3; b++) {
          g.beginPath();
          for (let i = 0; i < N; i++) { const age = time - sb[i]; if (age < 0.36 && (age / 0.12 | 0) === b) { g.moveTo(ax[i], ay[i]); g.lineTo(bx[i], by[i]); } }
          g.globalAlpha = 1 - b * 0.33; g.stroke();
        }
        // impact rings and glowing tips
        for (let k = 0; k < MR; k++) {
          const age = time - rt[k]; if (age > 0.6) continue;
          g.globalAlpha = (1 - age / 0.6) * 0.7; g.lineWidth = 2;
          g.beginPath(); g.arc(rx[k], ry[k], 4 + age * 150 * rp[k], 0, 6.2832); g.stroke();
        }
        g.fillStyle = C.cream; g.globalAlpha = 0.9;
        for (let k = 0; k < MT; k++) if (on[k]) { g.beginPath(); g.arc(px[k], py[k], 2.2, 0, 6.2832); g.fill(); }
        if (down && time - press > 0.35) { g.strokeStyle = C.amber; g.globalAlpha = 0.8; g.lineWidth = 2; g.beginPath(); g.arc(lx, ly, 10 + Math.min(1.2, time - press - 0.35) * 22, 0, 6.2832); g.stroke(); }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        hint(g, 'tap or drag to crack the ice');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4ice-melt', title: 'Ice cube that melts under a lamp you drag', aka: 'melting ice cube, heat lamp, thaw and refreeze, puddle growth, drips and steam, phase change toy', tool: 'Canvas 2D', runs: 'CPU',
    notice: 'An ice cube sits under a swinging heat lamp, rounds off, drips and shrinks into a puddle that steams where the light falls. One heat number, which falls off with the distance from the lamp, drives the melt rate, the drips and the warm glow on the cube. Drag the lamp close to melt the cube fast, or pull it away and the cold room freezes the puddle back into the cube.',
    use: 'cause and effect toys, loading and progress metaphors, science explainers',
    params: [
      { key: 'heat', label: 'Lamp power', min: 0.2, max: 3, step: 0.1, value: 1.2 },
      { key: 'size', label: 'Cube size', min: 60, max: 150, step: 2, value: 112, unit: ' px' },
      { key: 'cold', label: 'Room chill', min: 0, max: 1, step: 0.05, value: 0.5 },
    ],
    prompt: 'Side view of a {size} ice cube on a dark table under a warm heat lamp of power {heat}, the cube rounding off, dripping and shrinking into a spreading puddle with wisps of steam, room chill {cold} freezing the puddle back when the lamp moves away, flat vector style in cyan, cream and amber on a near-black background.',
    controls: [{ label: 'Drop a new cube', fn: L => { if (L.drop) L.drop(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const rnd = EX.rng(41), TY = 292, CX = 320;
      const MP = 200, qx = new Float32Array(MP), qy = new Float32Array(MP), qvx = new Float32Array(MP), qvy = new Float32Array(MP), ql = new Float32Array(MP), qk = new Uint8Array(MP);
      const MR = 10, rx = new Float32Array(MR), rt = new Float32Array(MR).fill(-9);
      let time = 0, mass = 1, puddle = 0, lx = 440, ly = 90, tx = 440, ty = 90, last = -9, down = false, fall = -260, fv = 0, gone = 0, qi = 0, ri = 0, acc = 0, sacc = 0;
      const spawn = (x, y, vx, vy, life, kind) => { qx[qi] = x; qy[qi] = y; qvx[qi] = vx; qvy[qi] = vy; ql[qi] = life; qk[qi] = kind; qi = (qi + 1) % MP; };
      L.drop = () => { mass = 1; fall = -260; fv = 0; gone = 0; };
      stage.addEventListener('pointerdown', e => { [tx, ty] = at(stage, e); down = true; last = time; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { if (!down) return; [tx, ty] = at(stage, e); last = time; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if (!down && time - last > 4) { tx = CX + 210 * Math.sin(time * 0.45); ty = 85 + 25 * Math.sin(time * 0.8); }
        const k = 1 - Math.exp(-(down ? 18 : 3) * d);
        const S = L.p.size, w = S * (0.3 + 0.7 * Math.sqrt(mass)), h = S * Math.pow(mass, 0.7);
        // the lamp stays above the top of the cube
        lx += (tx - lx) * k; ly += (Math.max(28, Math.min(215, TY - h - 34, ty)) - ly) * k;
        const pud = Math.min(1.4, puddle), prx = Math.min(300, 26 + 250 * Math.sqrt(pud)), pry = 3 + 7 * Math.sqrt(pud);
        // a new cube falls in, bounces once and splashes the puddle
        if (mass > 0 && (fall < 0 || fv !== 0)) {
          fv += 1800 * d; fall += fv * d;
          if (fall >= 0) {
            fall = 0;
            if (fv > 250) {
              if (puddle > 0.02) for (let i = 0; i < 16; i++) { const sd = i % 2 ? 1 : -1; spawn(CX + sd * w * 0.5, TY - 3, sd * (40 + rnd() * 160), -80 - rnd() * fv * 0.25, 2, 0); }
              fv = -fv * 0.3;
            } else fv = 0;
          }
        }
        const top = TY - h + fall, dxl = lx - CX, dyl = Math.max(20, TY - h / 2 + fall - ly);
        const heat = mass > 0 ? L.p.heat * Math.exp(-((dxl / 120) ** 2)) * 190 / (70 + dyl) : 0;
        if (mass > 0 && fall === 0 && fv === 0) {
          const dm = Math.min(mass, heat * 0.1 * d);
          mass -= dm; puddle += dm;
          acc += heat * 14 * d;
          while (acc >= 1) { acc -= 1; const sd = rnd() < 0.5 ? -1 : 1; spawn(CX + sd * w * 0.5 * (0.8 + rnd() * 0.2), TY - rnd() * h * 0.8, sd * 8, 0, 2, 0); }
          if (heat < 0.25 && mass < 1) { const a = Math.min(puddle, L.p.cold * 0.08 * d, 1 - mass); mass += a; puddle -= a; }
          if (mass < 0.015) { puddle += mass; mass = 0; gone = 1.6; }
        }
        if (mass === 0) { gone -= d; if (gone <= 0) L.drop(); }
        // the lamp boils a little of the puddle away as steam
        const hp = L.p.heat * 190 / (70 + TY - ly) * (Math.abs(dxl) < prx + 30 ? 1 : 0);
        puddle = Math.max(0, puddle - (0.012 + hp * 0.02) * puddle * d);
        if (puddle > 0.02) { sacc += hp * 9 * d; while (sacc >= 1) { sacc -= 1; spawn(Math.max(CX - prx, Math.min(CX + prx, lx + (rnd() - 0.5) * 90)), TY - 2, (rnd() - 0.5) * 12, -22 - rnd() * 20, 1.6, 1); } }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const cone = g.createLinearGradient(0, ly, 0, TY), ca = Math.min(0.34, 0.1 + L.p.heat * 0.09);
        cone.addColorStop(0, 'rgba(255,176,32,' + ca + ')'); cone.addColorStop(1, 'rgba(255,176,32,0.02)');
        g.fillStyle = cone; g.beginPath(); g.moveTo(lx - 18, ly); g.lineTo(lx + 18, ly); g.lineTo(lx + (TY - ly) * 0.62, TY); g.lineTo(lx - (TY - ly) * 0.62, TY); g.fill();
        g.fillStyle = C.navy; g.fillRect(0, TY, W, H - TY);
        g.strokeStyle = C.cream; g.globalAlpha = 0.25; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, TY); g.lineTo(W, TY); g.stroke();
        if (puddle > 0.004) {
          g.fillStyle = C.cyan; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(CX, TY + pry * 0.6, prx, pry, 0, 0, 6.2832); g.fill();
          const hx = Math.max(CX - prx * 0.75, Math.min(CX + prx * 0.75, lx));
          g.fillStyle = C.cream; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(hx, TY + pry * 0.5, Math.min(26, prx * 0.25), pry * 0.28, 0, 0, 6.2832); g.fill();
          g.strokeStyle = C.cream; g.lineWidth = 1.2;
          for (let i = 0; i < MR; i++) { const age = time - rt[i]; if (age > 0.7) continue; g.globalAlpha = (1 - age / 0.7) * 0.6; g.beginPath(); g.ellipse(rx[i], TY + pry * 0.6, 4 + age * 40, 1 + age * 5, 0, 0, 6.2832); g.stroke(); }
        }
        g.globalAlpha = 1;
        if (mass > 0) {
          const r = Math.min(w, h) * (0.1 + 0.4 * (1 - mass)), x0 = CX - w / 2, grd = g.createLinearGradient(x0, top, x0 + w, top + h);
          grd.addColorStop(0, 'rgba(244,239,230,0.8)'); grd.addColorStop(0.45, 'rgba(43,196,230,0.5)'); grd.addColorStop(1, 'rgba(43,196,230,0.22)');
          g.fillStyle = grd; g.beginPath(); g.roundRect(x0, top, w, h, r); g.fill();
          g.strokeStyle = C.cyan; g.lineWidth = 2; g.stroke();
          g.strokeStyle = C.cream; g.globalAlpha = 0.55; g.lineWidth = 2.5; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x0 + w * 0.2, top + h * 0.28); g.lineTo(x0 + w * 0.2, top + h * 0.62); g.moveTo(x0 + w * 0.33, top + h * 0.24); g.lineTo(x0 + w * 0.33, top + h * 0.38); g.stroke();
          g.globalAlpha = Math.min(0.7, heat * 0.45); g.strokeStyle = C.amber; g.lineWidth = 4;
          g.beginPath(); g.roundRect(x0 + 3, top + 3, Math.max(1, w - 6), Math.max(1, h - 6), Math.max(0, r - 3)); g.stroke();
          g.globalAlpha = 1;
        }
        // drips and steam
        for (let i = 0; i < MP; i++) {
          if (ql[i] <= 0) continue;
          ql[i] -= d; qx[i] += qvx[i] * d; qy[i] += qvy[i] * d;
          if (qk[i] === 0) {
            qvy[i] += 900 * d;
            if (qy[i] >= TY - 1 && qvy[i] > 0) { ql[i] = 0; rx[ri] = qx[i]; rt[ri] = time; ri = (ri + 1) % MR; continue; }
            g.globalAlpha = 0.9; g.fillStyle = C.cyan; g.beginPath(); g.arc(qx[i], qy[i], 2.4, 0, 6.2832); g.fill();
          } else {
            qx[i] += Math.sin(time * 3 + i) * 10 * d;
            g.globalAlpha = Math.max(0, ql[i] / 1.6) * 0.3; g.fillStyle = C.cream; g.beginPath(); g.arc(qx[i], qy[i], 3 + (1.6 - ql[i]) * 5, 0, 6.2832); g.fill();
          }
        }
        // lamp
        g.globalAlpha = 0.4; g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, ly - 16); g.stroke();
        g.globalAlpha = 0.25; g.fillStyle = C.amber; g.beginPath(); g.arc(lx, ly + 3, 17 + Math.sin(time * 5) * 1.5, 0, 6.2832); g.fill();
        g.globalAlpha = 1; g.beginPath(); g.arc(lx, ly + 2, 8, 0, 6.2832); g.fill();
        g.fillStyle = C.coral; g.beginPath(); g.moveTo(lx - 10, ly - 17); g.lineTo(lx + 10, ly - 17); g.lineTo(lx + 23, ly); g.lineTo(lx - 23, ly); g.fill();
        g.fillStyle = C.cream; g.globalAlpha = 0.75; g.font = '15px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('ice ' + Math.round(mass * 100) + '%   heat ' + heat.toFixed(1), 14, 24);
        g.globalAlpha = 1;
        hint(g, 'drag the lamp over the ice');
      };
    },
  });
})();
