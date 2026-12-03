/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground water toys: an overshot water wheel that drives a trip hammer, and a toy cargo boat on waves you push with the pointer (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4water-mill-wheel', title: 'Water wheel and trip hammer', aka: 'overshot water wheel, bucket wheel, watermill, trip hammer, cam drive, falling water toy', tool: 'Canvas 2D + particles', runs: 'CPU',
    notice: 'A stream falls from a wooden chute into the buckets of a water wheel. Full buckets on the left side pull the wheel round by gravity and tip out near the bottom, and three cams on the axle lift a hammer that drops onto an anvil and throws sparks. Drag the wheel to spin it or hold it still, and hold the pointer above the wheel to pour extra water from there.',
    use: 'mechanism explainers, energy and flow diagrams, playful hero sections',
    params: [
      { key: 'flow', label: 'Stream flow', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'buckets', label: 'Buckets', min: 6, max: 16, step: 1, value: 10 },
      { key: 'hammer', label: 'Hammer weight', min: 0, max: 1, step: 0.05, value: 0.4 },
    ],
    prompt: 'An overshot water wheel with {buckets} buckets turned by a falling stream at flow {flow}, full buckets on one side pulling it around, cams on the axle lifting a trip hammer of weight {hammer} that slams an anvil and throws sparks, flat vector style in cyan water, amber wood and coral sparks on a near-black background.',
    controls: [{ label: 'Kick the wheel', fn: L => { if (L.kick) L.kick(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const CX = 250, CY = 190, R = 100, MP = 1400, MS = 60;
      const px = new Float32Array(MP), py = new Float32Array(MP), vx = new Float32Array(MP), vy = new Float32Array(MP), on = new Uint8Array(MP);
      const sx = new Float32Array(MS), sy = new Float32Array(MS), svx = new Float32Array(MS), svy = new Float32Array(MS), sl = new Float32Array(MS);
      const fill = new Float32Array(16);
      let th = 0, om = -0.4, emit = 0, pour = 0, cursor = 0, scur = 0, grab = false, grabA = 0, mx = 0, my = 0, hover = false;
      let ham = 0, hamV = 0, shake = 0;
      const spawn = (x, y, ux, uy) => { const i = cursor; cursor = (cursor + 1) % MP; px[i] = x; py[i] = y; vx[i] = ux; vy[i] = uy; on[i] = 1; };
      L.kick = () => { om -= 2.5; };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y; hover = true;
        stage.setPointerCapture(e.pointerId);
        const d = Math.hypot(x - CX, y - CY);
        if (d < R + 20 && y > 70) { grab = true; grabA = Math.atan2(y - CY, x - CX); }
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e); hover = true;
        if (grab) {
          const a = Math.atan2(y - CY, x - CX); let da = a - grabA;
          if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
          th += da; om = om * 0.5 + da * 30; grabA = a;
        }
        mx = x; my = y;
      });
      const up = () => { grab = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { hover = false; up(); });
      return (t, dt) => {
        const d = Math.min(dt, 0.05), n = L.p.buckets | 0, flow = L.p.flow, hw = L.p.hammer;
        // stream from the chute
        emit += d * flow * 420;
        while (emit >= 1) { emit -= 1; spawn(150 + Math.random() * 10, 64 + Math.random() * 5, 95 + Math.random() * 25, Math.random() * 10); }
        // pouring from the pointer when it is above the wheel and not grabbing
        if (hover && !grab && my < CY - 20) {
          pour += d * 260;
          while (pour >= 1) { pour -= 1; spawn(mx + (Math.random() - 0.5) * 10, my, (Math.random() - 0.5) * 20, 20); }
        }
        // wheel dynamics
        let torque = 0;
        for (let i = 0; i < n; i++) {
          const a = th + i * TAU / n, bx = Math.cos(a) * R;
          torque += fill[i] * bx;
        }
        const phase = ((-th * 3 / TAU) % 1 + 1) % 1;
        const lifting = phase < 0.6;
        if (!grab) {
          om += d * (torque * 0.03 - om * 0.9 + (lifting && om < 0 ? hw * 1.4 : 0));
          th += om * d;
        }
        // trip hammer: cams lift it, it falls when the cam lets go
        const target = lifting ? phase / 0.6 : 0;
        if (target > ham) { ham = target; hamV = 0; } else if (ham > 0) {
          hamV += d * 80; ham -= hamV * d;
          if (ham <= 0) {
            ham = 0;
            if (hamV > 3) {
              shake = 0.25 + hw * 0.4;
              for (let k = 0; k < 14; k++) { const i = scur; scur = (scur + 1) % MS; sx[i] = 520; sy[i] = 262; const a = -Math.PI * (0.1 + Math.random() * 0.8); const s = 120 + Math.random() * 220; svx[i] = Math.cos(a) * s; svy[i] = Math.sin(a) * s; sl[i] = 0.5 + Math.random() * 0.4; }
            }
            hamV = 0;
          }
        }
        shake = Math.max(0, shake - d);
        // buckets spill when they hang low
        for (let i = 0; i < n; i++) {
          const a = th + i * TAU / n, s = Math.sin(a), c = Math.cos(a);
          if (fill[i] > 0 && (s > 0.55 || (s > 0.1 && c < 0))) {
            const out = Math.min(fill[i], d * 2.2);
            fill[i] -= out;
            if (Math.random() < out * 30) spawn(CX + c * R, CY + s * R + 6, -s * om * R * 0.5, 30);
          }
        }
        // particles
        for (let i = 0; i < MP; i++) {
          if (!on[i]) continue;
          vy[i] += 600 * d; px[i] += vx[i] * d; py[i] += vy[i] * d;
          if (py[i] > 318) { on[i] = 0; continue; }
          for (let k = 0; k < n; k++) {
            const a = th + k * TAU / n, s = Math.sin(a);
            if (s > 0.35) continue;
            const bx = CX + Math.cos(a) * R, by = CY + s * R;
            if (Math.abs(px[i] - bx) < 15 && py[i] > by - 12 && py[i] < by + 6 && fill[k] < 1) { fill[k] = Math.min(1, fill[k] + 0.012); on[i] = 0; break; }
          }
        }
        for (let i = 0; i < MS; i++) if (sl[i] > 0) { sl[i] -= d; svy[i] += 700 * d; sx[i] += svx[i] * d; sy[i] += svy[i] * d; }
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.save();
        if (shake > 0) g.translate((Math.random() - 0.5) * shake * 14, (Math.random() - 0.5) * shake * 14);
        // tail race water
        g.fillStyle = C.navy; g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 16) g.lineTo(x, 318 + Math.sin(x * 0.05 - t * 3) * 3 + Math.sin(x * 0.11 + t * 2) * 2);
        g.lineTo(W, H); g.closePath(); g.fill();
        g.strokeStyle = C.cyan; g.globalAlpha = 0.5; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1;
        // chute
        g.fillStyle = C.amber; g.globalAlpha = 0.85;
        g.beginPath(); g.moveTo(0, 50); g.lineTo(158, 60); g.lineTo(158, 70); g.lineTo(0, 62); g.closePath(); g.fill();
        g.globalAlpha = 1;
        // wheel
        g.strokeStyle = C.amber; g.lineWidth = 3;
        g.beginPath(); g.arc(CX, CY, R - 14, 0, TAU); g.stroke();
        g.lineWidth = 2;
        for (let i = 0; i < n; i++) {
          const a = th + i * TAU / n + Math.PI / n;
          g.beginPath(); g.moveTo(CX, CY); g.lineTo(CX + Math.cos(a) * (R - 14), CY + Math.sin(a) * (R - 14)); g.stroke();
        }
        for (let i = 0; i < n; i++) {
          const a = th + i * TAU / n, bx = CX + Math.cos(a) * R, by = CY + Math.sin(a) * R;
          g.save(); g.translate(bx, by);
          const tilt = Math.max(-1.2, Math.min(1.2, Math.sin(a) > 0.1 ? (Math.cos(a) < 0 ? -1.2 : 1.2) * Math.sin(a) : 0));
          g.rotate(tilt);
          if (fill[i] > 0.02) { g.fillStyle = C.cyan; g.fillRect(-11, 8 - 16 * fill[i], 22, 16 * fill[i]); }
          g.strokeStyle = C.cream; g.lineWidth = 2.5;
          g.beginPath(); g.moveTo(-12, -9); g.lineTo(-12, 9); g.lineTo(12, 9); g.lineTo(12, -9); g.stroke();
          g.restore();
        }
        g.fillStyle = C.coral; g.beginPath(); g.arc(CX, CY, 10, 0, TAU); g.fill();
        // axle to hammer
        g.strokeStyle = C.cream; g.globalAlpha = 0.6; g.lineWidth = 6;
        g.beginPath(); g.moveTo(CX, CY); g.lineTo(430, CY); g.stroke(); g.globalAlpha = 1;
        for (let k = 0; k < 3; k++) {
          const a = th + k * TAU / 3;
          g.fillStyle = C.amber; g.beginPath(); g.arc(430 + Math.cos(a) * 16, CY + Math.sin(a) * 16, 6, 0, TAU); g.fill();
        }
        g.fillStyle = C.coral; g.beginPath(); g.arc(430, CY, 9, 0, TAU); g.fill();
        // hammer arm pivots at 600, 190; at rest the head sits on the anvil top (y 262), the cams raise it
        const hs = 22 + hw * 16, hh = 30 + hw * 20, ang = Math.asin((hh - 78) / 85) + ham * 0.5;
        g.save(); g.translate(600, 190); g.rotate(ang);
        g.strokeStyle = C.amber; g.lineWidth = 6; g.beginPath(); g.moveTo(-150, 0); g.lineTo(20, 0); g.stroke();
        g.restore();
        g.fillStyle = C.cream; g.fillRect(600 - 85 * Math.cos(ang) - hs / 2, 184 - 85 * Math.sin(ang), hs, hh);
        g.fillStyle = C.violet; g.beginPath(); g.arc(600, 190, 7, 0, TAU); g.fill();
        // anvil
        g.fillStyle = C.violet; g.fillRect(492, 262, 60, 14); g.fillRect(508, 276, 28, 40);
        g.fillStyle = C.coral;
        for (let i = 0; i < MS; i++) if (sl[i] > 0) { g.globalAlpha = Math.min(1, sl[i] * 2); g.fillRect(sx[i] - 1.5, sy[i] - 1.5, 3, 3); }
        g.globalAlpha = 1;
        // water
        g.fillStyle = C.cyan;
        for (let i = 0; i < MP; i++) if (on[i]) g.fillRect(px[i] - 1.5, py[i] - 1.5, 3, 3);
        g.restore();
        hint(g, 'drag the wheel, hold above it to pour');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4water-toy-boat', title: 'Toy cargo boat on waves', aka: 'wave tank, bathtub boat, buoyancy toy, 1D wave equation, cargo spill, rocking boat', tool: 'Canvas 2D + 1D wave equation', runs: 'CPU',
    notice: 'A little cargo boat rides a wave tank while a paddle on the left keeps pushing swells across. The water is a 1D wave equation and the hull floats on the water height sampled at five points, so it rocks, slides down slopes and lets the crates on deck slip off when it tilts too far. Drag the water surface up and down to make your own waves and try to tip the cargo overboard.',
    use: 'physics explainers, game feel prototypes, playful loading screens',
    params: [
      { key: 'paddle', label: 'Wave machine', min: 0, max: 1, step: 0.05, value: 0.4 },
      { key: 'calm', label: 'Water damping', min: 0, max: 1, step: 0.05, value: 0.2 },
      { key: 'size', label: 'Boat size', min: 0.6, max: 1.5, step: 0.05, value: 1 },
    ],
    prompt: 'A small toy cargo boat of size {size} with three crates on deck rocking on a wave tank, a paddle at the left making swells at strength {paddle}, water damping {calm}, 1D wave equation surface sampled at several hull points so the boat tilts and crates slide overboard and float away, flat vector style in cyan water, coral hull and amber crates on a near-black background.',
    controls: [{ label: 'Load new crates', fn: L => { if (L.reload) L.reload(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const N = 129, DX = W / (N - 1), Y0 = 225;
      const h = new Float32Array(N), v = new Float32Array(N);
      const b = { x: 330, y: Y0 - 6, a: 0, vx: 0, vy: 0, va: 0 };
      /** @type {{u:number,du:number,free:boolean,x:number,y:number,vx:number,vy:number,a:number,col:string}[]} */
      const crates = [];
      let down = false, mx = 0, my = 0, lost = 0, emptyT = 0, pt = 0, acc = 0;
      const surf = x => { const f = Math.max(0, Math.min(N - 1.001, x / DX)), i = f | 0, k = f - i; return h[i] * (1 - k) + h[i + 1] * k; };
      const reload = () => {
        crates.length = 0;
        const cols = [C.amber, C.cream, C.green];
        for (let k = 0; k < 3; k++) crates.push({ u: (k - 1) * 22, du: 0, free: false, x: 0, y: 0, vx: 0, vy: 0, a: 0, col: cols[k] });
        emptyT = 0;
      };
      L.reload = reload;
      reload();
      stage.addEventListener('pointerdown', e => { const [x, y] = at(stage, e); mx = x; my = y; down = true; stage.setPointerCapture(e.pointerId); });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); mx = x; my = y; });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05), sz = L.p.size, damp = 0.0005 + L.p.calm * 0.01;
        pt += d;
        // wave machine paddle on the left; fixed 240 steps per second so waves look the same at any refresh rate
        acc += d;
        while (acc >= 1 / 240) {
          acc -= 1 / 240;
          h[0] = (Math.sin(pt * 5.5) + 0.5 * Math.sin(pt * 8.3)) * 40 * L.p.paddle;
          if (down) {
            const ci = Math.round(mx / DX), target = Math.max(-90, Math.min(90, my - Y0));
            for (let i = Math.max(1, ci - 4); i <= Math.min(N - 2, ci + 4); i++) {
              const w = 1 - Math.abs(i - ci) / 5;
              h[i] += (target - h[i]) * 0.2 * w;
            }
          }
          for (let i = 1; i < N - 1; i++) v[i] += 0.28 * (h[i - 1] + h[i + 1] - 2 * h[i]);
          v[N - 1] += 0.28 * (h[N - 2] - h[N - 1]) * 2;
          for (let i = 1; i < N; i++) { v[i] *= 1 - damp; h[i] += v[i]; }
        }
        // boat buoyancy
        const hw = 48 * sz, ca = Math.cos(b.a), sa = Math.sin(b.a);
        let sy = 0, fx = 0;
        for (let k = 0; k < 5; k++) {
          const wx = b.x + (k / 4 - 0.5) * 2 * hw * ca;
          sy += surf(wx); fx += -(surf(wx + 4) - surf(wx - 4)) * 22;
        }
        const ty = Y0 + sy / 5 - 11 * sz, ta = Math.atan2(surf(b.x + hw * ca) - surf(b.x - hw * ca), 2 * hw * ca);
        b.vy += (ty - b.y) * 160 * d; b.vx += fx * d; b.va += (ta - b.a) * 70 * d / sz;
        b.vy *= 1 - 7 * d; b.vx *= 1 - 0.6 * d; b.va *= 1 - 4 * d;
        b.x += b.vx * d; b.y += b.vy * d; b.a += b.va * d;
        b.a = Math.max(-1.1, Math.min(1.1, b.a));
        if (b.x < 70) { b.x = 70; b.vx = Math.abs(b.vx) * 0.5; }
        if (b.x > 570) { b.x = 570; b.vx = -Math.abs(b.vx) * 0.5; }
        b.y = Math.max(40, Math.min(330, b.y));
        // crates
        let onDeck = 0;
        for (const c of crates) {
          if (!c.free) {
            onDeck++;
            c.du += 1300 * Math.sin(b.a) * d * (Math.abs(b.a) > 0.2 ? 1 : 0.2);
            c.du *= 1 - 1.5 * d; c.u += c.du * d;
            if (Math.abs(c.u) > hw + 4) {
              c.free = true; lost++;
              const ly = -18 * sz;
              c.x = b.x + c.u * ca - ly * sa; c.y = b.y + c.u * sa + ly * ca; c.vx = b.vx + c.du * ca; c.vy = b.vy - 40; c.a = b.a;
            }
          } else {
            const s = Y0 + surf(c.x) - 6;
            c.vy += (c.y < s ? 500 : -(c.y - s) * 30) * d; c.vy *= 1 - (c.y > s ? 3 : 0.2) * d;
            c.vx += -(surf(c.x + 4) - surf(c.x - 4)) * 18 * d; c.vx *= 1 - 0.5 * d;
            c.x += c.vx * d; c.y += c.vy * d;
            if (c.x < 10) { c.x = 10; c.vx = Math.abs(c.vx); }
            if (c.x > 630) { c.x = 630; c.vx = -Math.abs(c.vx); }
            c.a += (Math.atan(surf(c.x + 6) - surf(c.x - 6)) / 3 - c.a) * 3 * d;
          }
        }
        if (onDeck === 0) { emptyT += d; if (emptyT > 4) reload(); }
        // draw
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.cream; g.globalAlpha = 0.85; g.beginPath(); g.arc(540, 70, 22, 0, TAU); g.fill(); g.globalAlpha = 1;
        g.fillStyle = C.cream; g.font = '600 18px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'top';
        g.globalAlpha = 0.7; g.fillText('crates overboard ' + lost, W - 14, 14); g.globalAlpha = 1;
        // paddle
        g.fillStyle = C.violet; g.fillRect(0, Y0 + h[0] - 40, 10, 80);
        // crates in water drawn behind the front water
        const drawCrate = (x, y, a, col, s) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.fillRect(-9 * s, -9 * s, 18 * s, 18 * s); g.strokeStyle = C.bg; g.lineWidth = 1.5; g.strokeRect(-9 * s + 3, -9 * s + 3, 18 * s - 6, 18 * s - 6); g.restore(); };
        for (const c of crates) if (c.free) drawCrate(c.x, c.y, c.a, c.col, sz);
        // boat
        g.save(); g.translate(b.x, b.y); g.rotate(b.a);
        g.fillStyle = C.coral; g.beginPath();
        g.moveTo(-hw - 10 * sz, -8 * sz); g.lineTo(hw + 14 * sz, -8 * sz); g.lineTo(hw - 6 * sz, 16 * sz); g.lineTo(-hw + 4 * sz, 16 * sz); g.closePath(); g.fill();
        g.fillStyle = C.cream; g.fillRect(-hw + 2, -2 * sz, hw * 2 - 4, 3 * sz);
        g.strokeStyle = C.cream; g.lineWidth = 2.5; g.beginPath(); g.moveTo(hw * 0.55, -8 * sz); g.lineTo(hw * 0.55, -58 * sz); g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.moveTo(hw * 0.55, -58 * sz); g.lineTo(hw * 0.55 + 18 * sz + Math.sin(t * 6) * 3, -51 * sz); g.lineTo(hw * 0.55, -45 * sz); g.closePath(); g.fill();
        for (const c of crates) if (!c.free) drawCrate(c.u, -17 * sz, 0, c.col, sz);
        g.restore();
        // water surface
        g.fillStyle = C.navy; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(0, H);
        for (let i = 0; i < N; i++) g.lineTo(i * DX, Y0 + h[i]);
        g.lineTo(W, H); g.closePath(); g.fill(); g.globalAlpha = 1;
        g.strokeStyle = C.cyan; g.lineWidth = 3; g.beginPath();
        for (let i = 0; i < N; i++) { const y = Y0 + h[i]; if (i) g.lineTo(i * DX, y); else g.moveTo(0, y); }
        g.stroke();
        if (down) { g.strokeStyle = C.cream; g.globalAlpha = 0.5; g.lineWidth = 2; g.beginPath(); g.arc(mx, my, 14, 0, TAU); g.stroke(); g.globalAlpha = 1; }
        hint(g, 'drag the water up and down to make waves');
      };
    },
  });
})();
