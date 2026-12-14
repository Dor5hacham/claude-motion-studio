/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground shadow toys: a shadow puppet theater where puppets grow and blur as they near the lamp, and a shadow that disagrees with its owner (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.55; g.fillStyle = C.cream; g.font = '18px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 12); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4shadow-puppet-theatre', title: 'Shadow puppet theater', aka: 'shadow play, wayang, lamp and screen, penumbra blur, cut-out puppets on sticks',
    tool: 'Canvas 2D + point-light projection', runs: 'CPU',
    notice: 'A bird, a rabbit and a fish dance as shadows on a paper screen lit by a lamp behind it. Each shadow is the puppet projected from the lamp, so a puppet near the lamp casts a big, soft shadow and a puppet near the screen casts a small, sharp one. Drag a shadow sideways to move it, drag it up to pull it toward the lamp, and drag the glowing lamp spot to swing every shadow at once.',
    use: 'storytelling intros, theater and lighting explainers, playful loading scenes',
    params: [
      { key: 'lamp', label: 'Lamp distance', min: 1.3, max: 4, step: 0.05, value: 2 },
      { key: 'soft', label: 'Lamp size', min: 0, max: 1, step: 0.05, value: 0.5 },
      { key: 'dance', label: 'Dance speed', min: 0, max: 2, step: 0.05, value: 1 },
    ],
    prompt: 'A shadow puppet theater: a warm paper screen lit from behind by a lamp {lamp} screen widths away, lamp size {soft}, cut-out bird, rabbit and fish puppets on sticks dancing at speed {dance}, shadows growing larger and blurrier as puppets move toward the lamp, deep navy shadows on amber and cream paper.',
    controls: [{ label: 'Reset puppets', fn: L => { if (L.reset) L.reset(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const SX = 40, SY = 24, SW = 560, SH = 300;
      // puppets: x, y (screen plane coords), z depth 0 (on screen) .. 1 (at lamp), home values
      const P = [
        { kind: 0, x: 170, y: 140, z: 0.2, hx: 170, hy: 140, hz: 0.2, ph: 0 },
        { kind: 1, x: 330, y: 210, z: 0.45, hx: 330, hy: 210, hz: 0.45, ph: 2 },
        { kind: 2, x: 480, y: 150, z: 0.1, hx: 480, hy: 150, hz: 0.1, ph: 4 },
      ];
      let lx = 320, ly = 120, grab = -1, gx = 0, gy = 0, gz = 0, time = 0, held = 0;
      const reset = () => { for (const p of P) { p.x = p.hx; p.y = p.hy; p.z = p.hz; } lx = 320; ly = 120; };
      L.reset = reset;
      // shadow magnification for depth z
      const mag = z => { const D = L.p.lamp; return D / (D - z * (D - 0.4) * 0.85); };
      const proj = (p, ox, oy) => { const m = mag(p.z); return [lx + (p.x + ox - lx) * m, ly + (p.y + oy - ly) * m, m]; };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e);
        stage.setPointerCapture(e.pointerId);
        if (Math.hypot(x - lx, y - ly) < 30) { grab = 9; return; }
        let best = 1e9;
        for (let i = 0; i < P.length; i++) { const [sx, sy, m] = proj(P[i], 0, 0); const d = Math.hypot(x - sx, y - sy) / m; if (d < 70 && d < best) { best = d; grab = i; } }
        if (grab >= 0 && grab < 9) { const p = P[grab]; gx = x; gy = y; gz = p.z; p.hx = p.x; }
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e);
        if (grab === 9) { lx = Math.max(SX + 20, Math.min(SX + SW - 20, x)); ly = Math.max(SY + 20, Math.min(SY + SH - 20, y)); return; }
        if (grab < 0) return;
        const p = P[grab];
        p.x = Math.max(60, Math.min(580, p.x + (x - gx) / mag(p.z)));
        p.z = Math.max(0, Math.min(1, gz + (gy - y) / 180));
        gx = x;
      });
      const up = () => { if (grab >= 0 && grab < 9) { const p = P[grab]; p.hx = p.x; p.hz = p.z; } grab = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      // shapes drawn in local coords around (0,0), size ~ 60 px
      const bird = (f) => {
        g.beginPath();
        g.ellipse(0, 0, 30, 12, -0.1, 0, Math.PI * 2);
        g.moveTo(26, -6); g.arc(34, -10, 9, 0, Math.PI * 2);
        g.moveTo(42, -12); g.lineTo(56, -8); g.lineTo(42, -6);
        g.moveTo(-26, -2); g.lineTo(-52, -14); g.lineTo(-46, 4); g.lineTo(-26, 6);
        const wy = -40 * f;
        g.moveTo(-8, -4); g.quadraticCurveTo(-14, wy * 0.7, -30, wy); g.quadraticCurveTo(0, wy * 0.6, 14, -6);
        g.fill();
      };
      const rabbit = (f) => {
        g.beginPath();
        g.ellipse(0, 10, 26, 22, 0, 0, Math.PI * 2);
        g.moveTo(30, -18); g.arc(18, -18, 14, 0, Math.PI * 2);
        g.moveTo(-24, 14); g.arc(-28, 10, 8, 0, Math.PI * 2);
        g.fill();
        for (let k = 0; k < 2; k++) {
          g.save(); g.translate(12 + k * 10, -28); g.rotate(-0.25 + k * 0.35 + f * 0.35 * (k ? 1 : -1));
          g.beginPath(); g.ellipse(0, -24, 6, 24, 0, 0, Math.PI * 2); g.fill(); g.restore();
        }
      };
      const fish = (f) => {
        g.beginPath();
        g.moveTo(40, 0); g.quadraticCurveTo(10, -26, -22, 0); g.quadraticCurveTo(10, 26, 40, 0);
        const tw = f * 10;
        g.moveTo(-18, 0); g.lineTo(-44, -18 + tw); g.lineTo(-38, 0); g.lineTo(-44, 18 + tw); g.closePath();
        g.moveTo(6, -14); g.lineTo(-4, -32); g.lineTo(18, -16);
        g.fill();
        g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(26, -4, 3.5, 0, Math.PI * 2); g.fill(); g.restore();
      };
      const shapes = [bird, rabbit, fish];

      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d * L.p.dance;
        held += d;
        // idle motion: puppets drift and breathe in depth when not held
        for (let i = 0; i < P.length; i++) {
          if (i === grab) continue;
          const p = P[i], s = time + p.ph;
          const tx = p.hx + Math.sin(s * 0.7) * 50, tz = Math.max(0, Math.min(1, p.hz + Math.sin(s * 0.45 + 1) * 0.25 + 0.1));
          const ty = p.hy + Math.sin(s * 1.3) * 14 + (i === 1 ? -Math.abs(Math.sin(s * 2.2)) * 40 : 0);
          p.x += (tx - p.x) * Math.min(1, d * 3); p.y += (ty - p.y) * Math.min(1, d * 3); p.z += (tz - p.z) * Math.min(1, d * 2);
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // paper screen with lamp hotspot
        g.save();
        g.beginPath(); g.rect(SX, SY, SW, SH); g.clip();
        const gr = g.createRadialGradient(lx, ly, 10, lx, ly, 420);
        gr.addColorStop(0, C.cream); gr.addColorStop(0.35, C.amber); gr.addColorStop(1, C.coral);
        g.fillStyle = gr; g.fillRect(SX, SY, SW, SH);
        g.globalAlpha = 0.08; g.fillStyle = C.navy;
        for (let k = 0; k < 14; k++) g.fillRect(SX, SY + k * 22 + 6, SW, 1);
        g.globalAlpha = 1;
        // shadows, far ones (big, soft) first
        const order = [0, 1, 2].sort((a, b) => P[b].z - P[a].z);
        for (const i of order) {
          const p = P[i];
          const [sx, sy, m] = proj(p, 0, 0);
          const blur = p.z * L.p.soft * 14 * m;
          g.filter = blur > 0.3 ? 'blur(' + blur.toFixed(1) + 'px)' : 'none';
          g.globalAlpha = 0.92 - p.z * 0.35 * L.p.soft;
          g.fillStyle = C.navy;
          // stick from below
          const [bx, by] = proj(p, 0, 260);
          g.lineWidth = 4 * m; g.strokeStyle = C.navy;
          g.beginPath(); g.moveTo(sx, sy + 10 * m); g.lineTo(bx, by); g.stroke();
          g.save(); g.translate(sx, sy); g.scale(m, m);
          const s = time * 3 + p.ph;
          if (i === 1) g.rotate(Math.sin(s) * 0.1);
          shapes[p.kind](Math.sin(s * (p.kind === 0 ? 2.2 : 1.4)));
          g.restore();
          g.filter = 'none'; g.globalAlpha = 1;
        }
        // lamp spot
        g.globalAlpha = 0.6 + Math.sin(held * 6) * 0.1; g.strokeStyle = C.cream; g.lineWidth = 2;
        g.beginPath(); g.arc(lx, ly, 12 + L.p.soft * 10, 0, Math.PI * 2); g.stroke();
        g.globalAlpha = 1;
        g.restore();
        // frame
        g.strokeStyle = C.violet; g.lineWidth = 6; g.strokeRect(SX - 3, SY - 3, SW + 6, SH + 6);
        hint(g, 'drag a shadow up to pull it to the lamp, or drag the lamp ring');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4shadow-rebel-shadow', title: 'The shadow that disagrees', aka: 'disobedient shadow, Peter Pan shadow, rebel silhouette, out-of-sync shadow, character with a mind of its own',
    tool: 'Canvas 2D + pose blending', runs: 'CPU',
    notice: 'A little stick figure walks in front of a lamp, and its big shadow on the wall copies it at first, then gets bored and dances, waves or wanders off. The figure and the shadow share one skeleton, and the shadow pose is a blend between a delayed copy of the owner and its own mood. Drag to make the owner walk to the pointer, and tap the figure to make it jump; the shadow may jump late, or not at all.',
    use: 'character animation demos, playful 404 pages, storytelling intros',
    params: [
      { key: 'rebel', label: 'Rebellion', min: 0, max: 1, step: 0.05, value: 0.7 },
      { key: 'lag', label: 'Shadow delay', min: 0, max: 1.5, step: 0.05, value: 0.4, unit: ' s' },
      { key: 'lampx', label: 'Lamp position', min: 60, max: 580, step: 10, value: 200 },
    ],
    prompt: 'A small cream stick figure walking in front of a floor lamp at x {lampx}, its huge navy shadow on the wall behind copying it {lag} late and then rebelling with strength {rebel}: dancing, waving and wandering off on its own, flat vector style on a dark wall.',
    controls: [{ label: 'Make the owner jump', fn: L => { if (L.jump) L.jump(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const FLOOR = 300, LY = 326, NP = 10;
      const own = new Float32Array(NP), sh = new Float32Array(NP), reb = new Float32Array(NP);
      let wander = 1.5, ox = 320, tx = 320, oy = 0, vy = 0, walk = 0, face = 1, sx = 320, sdx = 0, sy = 0, svy = 0, jumpAt = -9, time = 0, down = false, mood = 0, moodTimer = 3, act = 0;
      const jump = () => { if (oy === 0) { vy = -420; jumpAt = time; } };
      L.jump = jump;
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); down = true; stage.setPointerCapture(e.pointerId);
        if (Math.abs(x - ox) < 30 && y > FLOOR - 100 + oy && y < FLOOR + 10) jump(); else tx = x;
      });
      stage.addEventListener('pointermove', e => { if (down) { const [x] = at(stage, e); tx = x; } });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      // pose: 0 lean, 1 l shoulder, 2 l elbow, 3 r shoulder, 4 r elbow, 5 l hip, 6 l knee, 7 r hip, 8 r knee, 9 head tilt
      const limb = (x, y, a1, a2, l1, l2) => { const x1 = x + Math.sin(a1) * l1, y1 = y + Math.cos(a1) * l1; g.moveTo(x, y); g.lineTo(x1, y1); g.lineTo(x1 + Math.sin(a1 + a2) * l2, y1 + Math.cos(a1 + a2) * l2); };
      const figure = (pose, x, y, f) => {
        g.save(); g.translate(x, y); g.scale(f, 1); g.rotate(pose[0]);
        g.beginPath();
        // hip at 0,-36, neck at 0,-70
        limb(0, -36, pose[5], pose[6], 19, 18); limb(0, -36, pose[7], pose[8], 19, 18);
        g.moveTo(0, -36); g.lineTo(0, -70);
        limb(0, -68, pose[1], pose[2], 15, 15); limb(0, -68, pose[3], pose[4], 15, 15);
        g.stroke();
        g.beginPath(); g.arc(Math.sin(pose[9]) * 3, -82, 10, 0, Math.PI * 2); g.fill();
        g.restore();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        // owner: wander by itself when idle
        wander -= d;
        if (!down && wander < 0) { tx = 90 + Math.random() * 460; wander = 3 + Math.random() * 3; }
        const dx = tx - ox, sp = Math.min(Math.abs(dx), 110 * d);
        if (Math.abs(dx) > 1) { ox += Math.sign(dx) * sp; face = dx > 0 ? 1 : -1; walk += sp * 0.09; }
        const moving = Math.abs(dx) > 1 ? 1 : 0;
        vy += 1100 * d; oy = Math.min(0, oy + vy * d); if (oy === 0) vy = 0;
        const sw = Math.sin(walk) * 0.6 * moving;
        own[0] = 0.08 * moving * face; own[1] = -sw * 0.8 + 0.15; own[2] = -0.3; own[3] = sw * 0.8 - 0.15; own[4] = -0.3;
        own[5] = sw; own[6] = Math.max(0, -sw) * 0.8; own[7] = -sw; own[8] = Math.max(0, sw) * 0.8; own[9] = Math.sin(time * 1.7) * 0.5;
        own[2] -= Math.sin(time * 2.1) * 0.15 * (1 - moving); own[4] -= Math.sin(time * 2.1 + 1) * 0.15 * (1 - moving);
        if (oy < 0) { own[1] = 2.6; own[3] = -2.6; own[6] = 0.9; own[8] = 0.9; own[5] = 0.5; own[7] = -0.2; }
        // shadow mood: cycles between obeying and one of its own acts
        moodTimer -= d;
        if (moodTimer < 0) { act = (act + 1 + ((Math.random() * 3) | 0)) % 4; moodTimer = 2.5 + Math.random() * 3; }
        const want = act === 0 ? 0 : 1;
        mood += (want - mood) * Math.min(1, d * 2.5);
        const s = time * 6;
        if (act === 1) { // disco
          reb[0] = Math.sin(s * 0.5) * 0.15; reb[1] = 2.8 + Math.sin(s) * 0.3; reb[2] = 0.2; reb[3] = -0.6; reb[4] = -1.2;
          reb[5] = 0.4 + Math.sin(s) * 0.3; reb[6] = 0.3; reb[7] = -0.4 - Math.sin(s) * 0.3; reb[8] = 0.6; reb[9] = Math.sin(s);
        } else if (act === 2) { // wave at the viewer
          reb[0] = 0; reb[1] = 2.4 + Math.sin(s * 1.5) * 0.5; reb[2] = 0.6 + Math.sin(s * 1.5) * 0.4; reb[3] = -0.1; reb[4] = 0;
          reb[5] = 0.1; reb[6] = 0; reb[7] = -0.1; reb[8] = 0; reb[9] = 0.4;
        } else if (act === 3) { // stomp off
          const w2 = Math.sin(s * 1.4) * 0.7;
          reb[0] = -0.2; reb[1] = -w2; reb[2] = -0.5; reb[3] = w2; reb[4] = -0.5; reb[5] = w2; reb[6] = Math.max(0, -w2); reb[7] = -w2; reb[8] = Math.max(0, w2); reb[9] = -0.3;
        } else for (let k = 0; k < NP; k++) reb[k] = own[k];
        const R = L.p.rebel * mood, follow = Math.min(1, d / Math.max(0.02, L.p.lag * 0.5));
        for (let k = 0; k < NP; k++) sh[k] += (own[k] * (1 - R) + reb[k] * R - sh[k]) * Math.min(1, follow * 1.5 + 0.02);
        // shadow position: follows late, wanders off when stomping
        sdx += ((act === 3 ? 160 * Math.sign(Math.sin(time * 0.2) + 0.01) : 0) * R - sdx) * Math.min(1, d * 0.8);
        sx += (ox - sx) * follow;
        // shadow jump: late, and refuses when rebellious
        if (jumpAt > 0 && time - jumpAt > L.p.lag && sy === 0 && Math.random() > R * 0.9) { svy = -420; jumpAt = -9; }
        else if (jumpAt > 0 && time - jumpAt > L.p.lag) jumpAt = -9;
        svy += 1100 * d; sy = Math.min(0, sy + svy * d); if (sy === 0) svy = 0;
        // draw wall and floor
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const lx = L.p.lampx;
        const gr = g.createRadialGradient(lx, LY, 20, lx, LY - 120, 520);
        gr.addColorStop(0, C.amber); gr.addColorStop(0.45, C.coral); gr.addColorStop(1, C.bg);
        g.globalAlpha = 0.85; g.fillStyle = gr; g.fillRect(0, 0, W, FLOOR); g.globalAlpha = 1;
        g.fillStyle = C.navy; g.fillRect(0, FLOOR, W, H - FLOOR);
        // the shadow: projected from the lamp onto the wall, about 2.3 times larger
        const m = 2.2;
        g.save(); g.beginPath(); g.rect(0, 0, W, FLOOR); g.clip();
        g.fillStyle = C.bg; g.strokeStyle = C.bg; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = 0.82;
        const shx = sx + sdx;
        const fx = Math.max(-60, Math.min(W + 60, lx + (shx - lx) * 1.35));
        g.translate(fx, FLOOR); g.scale(m, m);
        figure(sh, 0, sy * 0.5, act === 3 && R > 0.3 ? Math.sign(sdx || 1) : face);
        g.restore(); g.globalAlpha = 1;
        // lamp
        g.fillStyle = C.cream; g.beginPath(); g.arc(lx, LY, 9, 0, Math.PI * 2); g.fill();
        g.strokeStyle = C.amber; g.lineWidth = 3; g.beginPath(); g.moveTo(lx - 14, LY + 12); g.lineTo(lx + 14, LY + 12); g.stroke();
        // owner
        g.strokeStyle = C.cream; g.fillStyle = C.cream; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';
        figure(own, ox, FLOOR + oy, face);
        if (R > 0.5 && act !== 0) { g.globalAlpha = 0.7; g.fillStyle = C.cream; g.font = '22px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('?', ox + 16 * face, FLOOR - 104 + oy); g.globalAlpha = 1; }
        g.globalAlpha = 0.6; g.fillStyle = C.cream; g.font = '18px system-ui, sans-serif'; g.textAlign = 'left'; g.fillText('drag to walk, tap the figure to jump', 14, 28); g.globalAlpha = 1;
      };
    },
  });
})();
