/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground: over-the-top UI micro-interaction toys with springs, squash and stretch (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to 640 x 360 stage pixels. */
  const pt = (el, e) => { const r = el.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '16px Segoe UI, sans-serif'; g.textAlign = 'center'; g.fillText(s, W / 2, H - 14); g.globalAlpha = 1; };
  const rrect = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

  EX.add({
    cat: 'play', id: 'micro-jelly-toggle', title: 'Jelly toggle switches', aka: 'squash and stretch switch, soft knob toggle, elastic on off switch, gooey toggle',
    tool: 'Canvas 2D + spring physics (squash and stretch)', runs: 'CPU',
    notice: 'Three toggle switches whose knobs are made of jelly: they stretch along their speed, splat flat when they hit the end of the track and wobble until they settle, while two little eyes look where they are going. Each knob is a 2D spring, and the squash keeps its area the same. Click a switch to flip it, or drag on a switch to pull its knob far out of the track, then let go.',
    use: 'playful settings screens, onboarding, game menus, any switch that should feel alive',
    params: [
      { key: 'stiff', label: 'Spring stiffness', min: 60, max: 700, step: 10, value: 260 },
      { key: 'damp', label: 'Spring damping', min: 4, max: 40, step: 1, value: 11 },
      { key: 'squash', label: 'Squash and stretch', min: 0, max: 2, step: 0.1, value: 1 }],
    prompt: 'Three oversized toggle switches with jelly knobs on a dark background: each knob is a 2D spring (stiffness {stiff}, damping {damp}) that stretches along its velocity and splats flat on impact at the end of the track, keeping its area constant (squash amount {squash}), then wobbles to rest. The track color fills from navy to green as the knob travels, the knob has two eyes that look in the direction of motion, and tiny droplets spray on impact. Clicking flips the switch; the knob can be dragged out of the track and springs back.',
    controls: [{ label: 'Flip all', group: false, fn: L => L.state.flipAll() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const TW = 260, TH = 76, R = 30, X0 = W / 2 - TW / 2 + TH / 2, TRAV = TW - TH;
      const cols = [C.green, C.cyan, C.amber];
      const sw = [0, 1, 2].map(i => ({ on: i === 1, y: 74 + i * 100, x: X0 + (i === 1 ? TRAV : 0), ky: 74 + i * 100, vx: 0, vy: 0, w: 0, wv: 0, ang: 0, blink: 2 + i, stretch: 1 }));
      const drops = Array.from({ length: 120 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, c: C.green }));
      let di = 0, drag = null, lastUser = -10, auto = 1, now = 0;
      const spray = (s, dir, n, c) => {
        for (let k = 0; k < n; k++) {
          const d = drops[di++ % drops.length], a = (dir > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 2.2;
          const sp = 80 + Math.random() * 220;
          d.x = s.x + Math.cos(a) * R; d.y = s.y + Math.sin(a) * R; d.vx = Math.cos(a) * sp; d.vy = Math.sin(a) * sp - 60; d.life = 1; d.c = c;
        }
      };
      L.state = { flipAll: () => { sw.forEach(s => { s.on = !s.on; }); lastUser = now; } };
      const hit = (p) => sw.findIndex(s => Math.abs(p.y - s.y) < TH / 2 + 6 && p.x > X0 - TH / 2 - 6 && p.x < X0 + TRAV + TH / 2 + 6);
      stage.style.touchAction = 'none';
      stage.addEventListener('pointerdown', e => {
        const p = pt(stage, e), i = hit(p); lastUser = now;
        if (i < 0) return;
        const s = sw[i];
        stage.setPointerCapture(e.pointerId);
        const near = Math.hypot(p.x - s.x, p.y - s.y) < R + 12;
        drag = { s, sx: p.x, sy: p.y, px: p.x, py: p.y, moved: false, ox: near ? s.x - p.x : 0, oy: near ? s.y - p.y : 0 };
      });
      stage.addEventListener('pointermove', e => {
        if (!drag) return;
        const p = pt(stage, e); lastUser = now;
        if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 6) drag.moved = true;
        drag.px = p.x; drag.py = p.y;
      });
      const up = () => {
        if (!drag) return;
        const s = drag.s;
        if (!drag.moved) s.on = !s.on;
        else s.on = s.x + s.vx * 0.08 > X0 + TRAV / 2;
        drag = null; lastUser = now;
      };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      return (t, dt) => {
        const d = Math.min(dt, 0.05); now = t;
        const k = L.p.stiff, c = L.p.damp, sq = L.p.squash;
        if (t - lastUser > 3) { auto -= d; if (auto < 0) { auto = 0.7 + Math.random() * 0.9; const s = sw[Math.floor(Math.random() * 3)]; s.on = !s.on; } }
        const n = Math.max(1, Math.ceil(d / 0.004)), h = d / n;
        sw.forEach((s, i) => {
          const tx = X0 + (s.on ? TRAV : 0);
          for (let j = 0; j < n; j++) {
            let fx, fy;
            if (drag && drag.s === s && drag.moved) {
              // Follow the pointer through a stiff spring, with rubber-band resistance outside the track.
              const gx = drag.px + drag.ox, gy = drag.py + drag.oy;
              const cx = Math.min(X0 + TRAV, Math.max(X0, gx)), ox = gx - cx, oy = gy - s.ky;
              const rx = cx + Math.sign(ox) * 60 * (1 - Math.exp(-Math.abs(ox) / 60)), ry = s.ky + Math.sign(oy) * 70 * (1 - Math.exp(-Math.abs(oy) / 70));
              fx = (rx - s.x) * 900 - s.vx * 40; fy = (ry - s.y) * 900 - s.vy * 40;
            } else {
              fx = (tx - s.x) * k - s.vx * c; fy = (s.ky - s.y) * k - s.vy * c;
            }
            const before = tx - s.x;
            s.vx += fx * h; s.vy += fy * h; s.x += s.vx * h; s.y += s.vy * h;
            if (!drag || drag.s !== s) {
              // Impact: the knob crossed its rest point fast, so it splats.
              if (Math.sign(before) !== Math.sign(tx - s.x) && Math.abs(s.vx) > 120) {
                s.wv -= Math.abs(s.vx) * 0.012 * sq;
                spray(s, Math.sign(s.vx), Math.min(14, Math.floor(Math.abs(s.vx) / 60)), cols[i]);
              }
            }
            s.wv += (-500 * s.w - 9 * s.wv) * h; s.w += s.wv * h;
          }
          const sp = Math.hypot(s.vx, s.vy);
          if (sp > 25) s.ang = Math.atan2(s.vy, s.vx);
          s.blink -= d; if (s.blink < -0.12) s.blink = 2 + Math.random() * 3;
          s.stretch = Math.max(0.45, Math.min(2.2, 1 + Math.min(0.9, sp * 0.0018) * sq + s.w));
        });
        drops.forEach(p => { if (p.life <= 0) return; p.vy += 600 * d; p.x += p.vx * d; p.y += p.vy * d; p.life -= d * 1.6; });

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        sw.forEach((s, i) => {
          const f = Math.min(1, Math.max(0, (s.x - X0) / TRAV));
          const left = X0 - TH / 2, top = s.ky - TH / 2;
          rrect(g, left, top, TW, TH, TH / 2); g.fillStyle = C.navy; g.fill();
          g.save(); rrect(g, left, top, TW, TH, TH / 2); g.clip();
          g.fillStyle = cols[i]; g.globalAlpha = 0.2 + 0.65 * f; g.fillRect(left, top, Math.max(0, s.x - left), TH); g.globalAlpha = 1;
          g.restore();
          g.lineWidth = 2; g.strokeStyle = 'rgba(244,239,230,0.12)'; rrect(g, left, top, TW, TH, TH / 2); g.stroke();
          g.fillStyle = C.cream; g.font = '600 15px Segoe UI, sans-serif';
          g.globalAlpha = 0.3 + 0.6 * (1 - f); g.textAlign = 'right'; g.fillText('OFF', left - 16, s.ky + 5);
          g.globalAlpha = 0.3 + 0.6 * f; g.textAlign = 'left'; g.fillText('ON', left + TW + 16, s.ky + 5); g.globalAlpha = 1;
          // Knob: an ellipse stretched along the motion, with the same area.
          const a = s.stretch, b = 1 / a;
          g.save(); g.translate(s.x, s.y); g.rotate(s.ang);
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(0, 6, R * a, R * b, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = C.cream; g.beginPath(); g.ellipse(0, 0, R * a, R * b, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(-R * a * 0.3, -R * b * 0.4, R * a * 0.28, R * b * 0.16, -0.3, 0, Math.PI * 2); g.fill();
          g.restore();
          // Eyes look toward the velocity.
          const lx = Math.max(-1, Math.min(1, s.vx / 400)), ly = Math.max(-1, Math.min(1, s.vy / 400));
          const eh = s.blink < 0 ? 0.8 : 6;
          g.fillStyle = C.navy;
          for (const ex of [-9, 9]) { g.beginPath(); g.ellipse(s.x + ex * b + lx * 6, s.y - 4 * a + ly * 5, 4.5, eh, 0, 0, Math.PI * 2); g.fill(); }
        });
        drops.forEach(p => { if (p.life <= 0) return; g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 2 + 3 * p.life, 0, Math.PI * 2); g.fill(); });
        g.globalAlpha = 1;
        hint(g, 'click a switch, or drag its knob out of the track');
      };
    }
  });

  EX.add({
    cat: 'play', id: 'micro-hold-inflate', title: 'Hold to inflate button', aka: 'press and hold to confirm, charge button, balloon button, hold to pop',
    tool: 'Canvas 2D + springs and a confetti particle pool', runs: 'CPU',
    notice: 'A button that you must hold down: while you hold, it swells like a balloon on a spring, fills with a sloshing liquid, starts to shake and begs you to stop. Let go early and it deflates with a wobble; hold to the end and it pops into confetti, then a new button springs back in. Press and hold anywhere on the stage.',
    use: 'hold to confirm for destructive actions, charge-up buttons in games, playful call to action buttons',
    params: [
      { key: 'hold', label: 'Hold time', min: 0.5, max: 4, step: 0.1, value: 1.6, unit: ' s' },
      { key: 'inflate', label: 'Inflate amount', min: 0.2, max: 1.6, step: 0.05, value: 1 },
      { key: 'bits', label: 'Confetti pieces', min: 20, max: 400, step: 10, value: 160 }],
    prompt: 'A hold-to-confirm button that inflates: a 200 x 64 px pill on a dark background; while pressed it fills over {hold} with a sloshing coral to amber liquid, swells to 1 + {inflate} times its size along a spring, and shakes harder near the end with a pleading label. Released early it deflates with an elastic wobble; held to the end it pops into {bits} confetti pieces with gravity and spin, then a new button springs in from zero scale with overshoot.',
    controls: [{ label: 'Pop it', group: false, fn: L => L.state.pop() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const CX = W / 2, CY = 168, BW = 200, BH = 64;
      const pal = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream];
      const bits = Array.from({ length: 400 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, life: 0, c: C.coral, w: 6 }));
      let held = false, pressing = false, hp = 0, sc = 1, scv = 0, slosh = 0, sv = 0, popped = 0, born = 1, lastUser = -10, auto = 0.2, autoHold = 0, ghost = 0, now = 0;
      const pop = () => {
        const n = Math.min(400, L.p.bits);
        for (let i = 0; i < n; i++) {
          const b = bits[i], a = Math.random() * Math.PI * 2, s = 150 + Math.random() * 520;
          b.x = CX + Math.cos(a) * BW * 0.4 * sc; b.y = CY + Math.sin(a) * BH * 0.4 * sc; b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s - 180;
          b.a = Math.random() * 6; b.va = (Math.random() - 0.5) * 20; b.life = 1.4 + Math.random() * 0.8; b.c = pal[i % pal.length]; b.w = 4 + Math.random() * 6;
        }
        popped++; hp = 0; held = false; sc = 0; scv = 0; born = 0;
      };
      L.state = { pop: () => { lastUser = now; pop(); } };
      stage.style.touchAction = 'none';
      stage.addEventListener('pointerdown', e => { lastUser = now; autoHold = 0; pressing = true; held = born >= 1; stage.setPointerCapture(e.pointerId); });
      const up = () => { held = false; pressing = false; lastUser = now; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const labels = ['Hold me', 'Keep holding', 'Getting big', 'Please stop', 'I will pop'];

      return (t, dt) => {
        const d = Math.min(dt, 0.05); now = t;
        if (!pressing && t - lastUser > 3) {
          if (autoHold > 0) { autoHold -= d; if (autoHold <= 0) held = false; }
          else { auto -= d; if (auto < 0 && born >= 1) { auto = 1.2 + Math.random(); autoHold = L.p.hold * (Math.random() < 0.5 ? 0.4 + Math.random() * 0.4 : 1.2); held = true; } }
        }
        ghost += ((held && t - lastUser > 3 ? 1 : 0) - ghost) * Math.min(1, d * 10);
        born = Math.min(1, born + d * 1.5);
        if (held) { hp += d / L.p.hold; if (hp >= 1) pop(); } else hp = Math.max(0, hp - d * 1.8);
        // Scale rides a spring toward the inflated size, so release gives an elastic wobble.
        const target = born < 1 ? 1 : 1 + hp * hp * L.p.inflate + 0.03 * Math.sin(t * 3) * (1 - hp);
        const n = Math.max(1, Math.ceil(d / 0.004)), h = d / n;
        for (let j = 0; j < n; j++) {
          const k = born < 1 ? 260 : 320, c = born < 1 ? 9 : 10;
          scv += ((target - sc) * k - scv * c) * h; sc += scv * h;
          sv += (-60 * slosh - 1.5 * sv - scv * 4) * h; slosh += sv * h;
        }
        bits.forEach(b => { if (b.life <= 0) return; b.vx *= 1 - 1.2 * d; b.vy += 520 * d; b.vy *= 1 - 0.8 * d; b.x += b.vx * d; b.y += b.vy * d; b.a += b.va * d; b.life -= d; });

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // Pressure ring behind the button.
        g.strokeStyle = C.violet; g.globalAlpha = 0.25 + hp * 0.5; g.lineWidth = 3;
        g.beginPath(); g.arc(CX, CY, 70 + hp * 110, -Math.PI / 2, -Math.PI / 2 + hp * Math.PI * 2); g.stroke(); g.globalAlpha = 1;
        const shake = hp * hp * hp * 7 * L.p.inflate;
        const jx = Math.sin(t * 71) * shake, jy = Math.cos(t * 59) * shake * 0.6;
        const sx = Math.max(0.001, sc * (1 + 0.15 * Math.sin(t * 9) * hp * hp)), sy = Math.max(0.001, sc * (1 - 0.1 * Math.sin(t * 9) * hp * hp));
        g.save(); g.translate(CX + jx, CY + jy); g.scale(sx, sy);
        const rad = BH / 2 + hp * 10;
        g.fillStyle = 'rgba(0,0,0,0.4)'; rrect(g, -BW / 2, -BH / 2 + 8, BW, BH, rad); g.fill();
        rrect(g, -BW / 2, -BH / 2, BW, BH, rad); g.fillStyle = C.navy; g.fill();
        g.save(); rrect(g, -BW / 2, -BH / 2, BW, BH, rad); g.clip();
        // Liquid with a sloshing surface.
        const lev = BH / 2 - hp * BH * 1.05;
        g.beginPath(); g.moveTo(-BW / 2, BH / 2);
        for (let x = -BW / 2; x <= BW / 2 + 1; x += 8) g.lineTo(x, lev + Math.sin(x * 0.06 + t * 7) * 3 * (0.3 + hp) + x * slosh * 0.08);
        g.lineTo(BW / 2, BH / 2); g.closePath();
        const gr = g.createLinearGradient(0, BH / 2, 0, -BH / 2); gr.addColorStop(0, C.coral); gr.addColorStop(1, C.amber);
        g.fillStyle = gr; g.fill();
        g.restore();
        g.lineWidth = 2 / Math.max(0.3, sc); g.strokeStyle = 'rgba(244,239,230,0.25)'; rrect(g, -BW / 2, -BH / 2, BW, BH, rad); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(-BW * 0.25, -BH * 0.22, BW * 0.14, BH * 0.09, -0.15, 0, Math.PI * 2); g.fill();
        g.fillStyle = C.cream; g.font = '700 20px Segoe UI, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(labels[Math.min(labels.length - 1, Math.floor(hp * labels.length))], 0, 1);
        g.restore();
        g.textBaseline = 'alphabetic';
        // Confetti.
        bits.forEach(b => {
          if (b.life <= 0) return;
          g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.scale(1, Math.cos(b.a * 1.7));
          g.globalAlpha = Math.min(1, b.life); g.fillStyle = b.c; g.fillRect(-b.w / 2, -b.w / 4, b.w, b.w / 2); g.restore();
        });
        g.globalAlpha = 1;
        if (ghost > 0.02) { g.globalAlpha = ghost * 0.7; g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.arc(CX + 30, CY + 18, 16 - ghost * 4, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
        g.fillStyle = C.cream; g.globalAlpha = 0.7; g.font = '600 15px Segoe UI, sans-serif'; g.textAlign = 'left'; g.fillText('popped: ' + popped, 18, 30); g.globalAlpha = 1;
        hint(g, 'press and hold anywhere, let go to deflate');
      };
    }
  });

  EX.add({
    cat: 'play', id: 'micro-badge-goo', title: 'Drag to clear badges', aka: 'sticky notification badge, pull to dismiss badge, gooey unread count, rubber badge',
    tool: 'Canvas 2D + spring physics and a Bezier goo bridge', runs: 'CPU',
    notice: 'The red unread counts on four app icons are sticky: pull one away and a gooey bridge stretches between the badge and its home, getting thinner as you pull. Past the break distance the bridge snaps; let go far away and the badge bursts into droplets, let go close and it springs home with a wobble. Drag a badge or its icon.',
    use: 'clearing notifications, dismissing chips and tags, playful inboxes and launchers',
    params: [
      { key: 'brk', label: 'Break distance', min: 50, max: 200, step: 5, value: 110, unit: ' px' },
      { key: 'stiff', label: 'Spring back stiffness', min: 60, max: 700, step: 10, value: 300 },
      { key: 'drops', label: 'Burst droplets', min: 4, max: 60, step: 1, value: 22 }],
    prompt: 'iOS style app icons with red unread badges that can be dragged off: while dragging, a gooey bridge drawn with two quadratic Bezier curves joins the badge to a home blob that shrinks with distance; past {brk} the bridge snaps with a few droplets. Released beyond the break distance the badge bursts into {drops} droplets and the count clears, released closer it springs home (stiffness {stiff}, light damping) with a squash wobble. Cleared badges pop back in with a new count after a moment.',
    controls: [{ label: 'Refill badges', group: false, fn: L => L.state.refill() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const R = 17, ICON = 88;
      const icol = [C.violet, C.cyan, C.green, C.amber];
      const bs = [0, 1, 2, 3].map(i => {
        const ix = 152 + i * 112, iy = 160;
        return { ix, iy, ax: ix + ICON / 2 - 8, ay: iy - ICON / 2 + 8, x: ix + ICON / 2 - 8, y: iy - ICON / 2 + 8, vx: 0, vy: 0, mode: 'home', n: 3 + i * 7, sc: 1, scv: 0, wait: 0 };
      });
      const drops = Array.from({ length: 240 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, r: 3, life: 0 }));
      let di = 0, drag = null, ghost = null, lastUser = -10, auto = 0.4, now = 0;
      const spray = (x, y, n, sp) => {
        for (let k = 0; k < n; k++) {
          const p = drops[di++ % drops.length], a = Math.random() * Math.PI * 2, s = sp * (0.3 + Math.random());
          p.x = x; p.y = y; p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s - 80; p.r = 2 + Math.random() * 5; p.life = 0.8 + Math.random() * 0.6;
        }
      };
      const dist = b => Math.hypot(b.x - b.ax, b.y - b.ay);
      const grab = b => { b.mode = 'drag'; b.vx = 0; b.vy = 0; };
      const release = b => {
        const D = dist(b);
        if (b.mode === 'free' && D > L.p.brk * 0.6) { b.mode = 'gone'; b.wait = 1.6; spray(b.x, b.y, L.p.drops, 320); b.x = b.ax; b.y = b.ay; }
        else { if (b.mode === 'free') b.scv -= 4; b.mode = 'back'; }
      };
      const move = (b, x, y) => {
        b.vx = (x - b.x) / Math.max(0.008, 1 / 60); b.vy = (y - b.y) / Math.max(0.008, 1 / 60);
        b.x = x; b.y = y;
        if (b.mode === 'drag' && dist(b) > L.p.brk) { b.mode = 'free'; spray(b.ax, b.ay, 6, 120); b.scv += 5; }
      };
      L.state = { refill: () => { lastUser = now; bs.forEach(b => { if (b.mode === 'gone') b.wait = 0; else { b.n += 1 + Math.floor(Math.random() * 9); b.scv += 6; } }); } };
      const pick = p => bs.findIndex(b => (b.mode !== 'gone' && Math.hypot(p.x - b.x, p.y - b.y) < R + 10) || (Math.abs(p.x - b.ix) < ICON / 2 && Math.abs(p.y - b.iy) < ICON / 2));
      stage.style.touchAction = 'none';
      stage.addEventListener('pointerdown', e => {
        const p = pt(stage, e), i = pick(p); lastUser = now;
        if (i < 0) return;
        if (ghost) { release(ghost.b); ghost = null; }
        const b = bs[i];
        if (b.mode === 'gone') { b.n = 1 + Math.floor(Math.random() * 40); b.sc = 0.3; b.scv = 0; b.x = b.ax; b.y = b.ay; }
        drag = { b }; grab(b); stage.setPointerCapture(e.pointerId); move(drag.b, p.x, p.y);
      });
      stage.addEventListener('pointermove', e => { if (!drag) return; const p = pt(stage, e); lastUser = now; move(drag.b, p.x, p.y); });
      const up = () => { if (!drag) return; release(drag.b); drag = null; lastUser = now; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      /** Two circles joined by a goo bridge whose waist narrows with distance. */
      const goo = (x0, y0, r0, x1, y1, r1) => {
        const dx = x1 - x0, dy = y1 - y0, D = Math.hypot(dx, dy) || 1, nx = -dy / D, ny = dx / D;
        const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, waist = Math.min(r0, r1) * 0.35;
        g.beginPath();
        g.moveTo(x0 + nx * r0, y0 + ny * r0);
        g.quadraticCurveTo(mx + nx * waist, my + ny * waist, x1 + nx * r1, y1 + ny * r1);
        g.lineTo(x1 - nx * r1, y1 - ny * r1);
        g.quadraticCurveTo(mx - nx * waist, my - ny * waist, x0 - nx * r0, y0 - ny * r0);
        g.closePath(); g.fill();
        g.beginPath(); g.arc(x0, y0, r0, 0, Math.PI * 2); g.fill();
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05); now = t;
        // A ghost finger demonstrates while nobody touches the card.
        if (!drag && t - lastUser > 3) {
          if (ghost) {
            ghost.t += d; const b = ghost.b, u = Math.min(1, ghost.t / 0.9), e = 1 - Math.pow(1 - u, 3);
            move(b, b.ax + ghost.dx * ghost.len * e, b.ay + ghost.dy * ghost.len * e);
            if (u >= 1) { release(b); ghost = null; }
          } else {
            auto -= d;
            const home = bs.filter(b => b.mode === 'home');
            if (auto < 0 && home.length) {
              auto = 1 + Math.random() * 0.8;
              const b = home[Math.floor(Math.random() * home.length)], a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
              ghost = { b, t: 0, dx: Math.cos(a), dy: Math.sin(a), len: L.p.brk * (Math.random() < 0.5 ? 0.75 : 1.7) };
              grab(b);
            }
          }
        }
        const k = L.p.stiff, c = 2 * Math.sqrt(k) * 0.22;
        bs.forEach(b => {
          if (b.mode === 'gone') { b.wait -= d; if (b.wait <= 0) { b.mode = 'home'; b.n = 1 + Math.floor(Math.random() * 40); b.sc = 0; b.scv = 0; } }
          if (b.mode === 'back' || b.mode === 'home') {
            const n = Math.max(1, Math.ceil(d / 0.004)), h = d / n;
            for (let j = 0; j < n; j++) { b.vx += ((b.ax - b.x) * k - b.vx * c) * h; b.vy += ((b.ay - b.y) * k - b.vy * c) * h; b.x += b.vx * h; b.y += b.vy * h; }
            if (b.mode === 'back' && dist(b) < 1 && Math.hypot(b.vx, b.vy) < 20) b.mode = 'home';
          }
          if (b.mode === 'drag' || b.mode === 'free') { const fd = Math.exp(-d * 14); b.vx *= fd; b.vy *= fd; }
          b.scv += ((1 - b.sc) * 400 - b.scv * 12) * d; b.sc += b.scv * d;
        });
        drops.forEach(p => { if (p.life <= 0) return; p.vy += 700 * d; p.x += p.vx * d; p.y += p.vy * d; p.life -= d; });

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        bs.forEach((b, i) => {
          const x = b.ix - ICON / 2, y = b.iy - ICON / 2;
          g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.roundRect(x, y + 6, ICON, ICON, 22); g.fill();
          g.fillStyle = icol[i]; g.beginPath(); g.roundRect(x, y, ICON, ICON, 22); g.fill();
          g.fillStyle = 'rgba(11,11,16,0.55)';
          if (i === 0) { g.beginPath(); g.roundRect(b.ix - 24, b.iy - 16, 48, 32, 6); g.fill(); }
          else if (i === 1) { g.beginPath(); g.arc(b.ix, b.iy, 22, 0, Math.PI * 2); g.fill(); }
          else if (i === 2) { g.beginPath(); g.moveTo(b.ix - 22, b.iy + 18); g.lineTo(b.ix, b.iy - 22); g.lineTo(b.ix + 22, b.iy + 18); g.closePath(); g.fill(); }
          else { for (let r = 0; r < 3; r++) { g.beginPath(); g.roundRect(b.ix - 22, b.iy - 18 + r * 14, 44 - r * 10, 8, 4); g.fill(); } }
          g.fillStyle = C.cream; g.globalAlpha = 0.6; g.font = '13px Segoe UI, sans-serif'; g.textAlign = 'center';
          g.fillText(['Mail', 'Chat', 'Photos', 'Notes'][i], b.ix, b.iy + ICON / 2 + 22); g.globalAlpha = 1;
        });
        g.fillStyle = C.coral;
        bs.forEach(b => {
          if (b.mode === 'gone') return;
          const D = dist(b), f = Math.min(1, D / L.p.brk);
          if (b.mode === 'drag' && D > 2) goo(b.ax, b.ay, R * (1 - 0.7 * f), b.x, b.y, R);
        });
        drops.forEach(p => { if (p.life <= 0) return; g.globalAlpha = Math.min(1, p.life * 1.5); g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill(); });
        g.globalAlpha = 1;
        bs.forEach(b => {
          if (b.mode === 'gone') return;
          const sp = Math.min(0.5, Math.hypot(b.vx, b.vy) * 0.0006), a = Math.atan2(b.vy, b.vx), s = Math.max(0.01, b.sc);
          g.save(); g.translate(b.x, b.y); g.rotate(a); g.scale(s * (1 + sp), s / (1 + sp));
          g.fillStyle = C.coral; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
          g.lineWidth = 3; g.strokeStyle = C.bg; g.stroke();
          g.restore();
          g.save(); g.translate(b.x, b.y); g.scale(s, s);
          g.fillStyle = '#fff'; g.font = '700 15px Segoe UI, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(String(b.n), 0, 1); g.textBaseline = 'alphabetic';
          g.restore();
        });
        if (ghost) { const b = ghost.b; g.globalAlpha = 0.7; g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, 26, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
        const total = bs.reduce((s, b) => s + (b.mode === 'gone' ? 0 : b.n), 0);
        g.fillStyle = C.cream; g.globalAlpha = 0.7; g.font = '600 15px Segoe UI, sans-serif'; g.textAlign = 'left'; g.fillText('unread: ' + total, 18, 30); g.globalAlpha = 1;
        hint(g, 'drag a red badge away from its icon, far to clear it');
      };
    }
  });

  EX.add({
    cat: 'play', id: 'micro-crumple-todo', title: 'Crumple and toss to-do list', aka: 'task complete animation, paper ball into bin, satisfying checkbox, done and dusted',
    tool: 'Canvas 2D + ballistic physics, rim collisions and list springs', runs: 'CPU',
    notice: 'Tick a task and it gets the ending it deserves: the check mark draws, the line is struck through, the row crumples into a paper ball and is thrown at the bin, where it can bounce off the rim and miss. The rows below slide up on springs and a new task drops in. Click a task to finish it, or grab a paper ball and throw it yourself.',
    use: 'to-do apps, completion feedback, inbox zero moments, gamified checklists',
    params: [
      { key: 'grav', label: 'Gravity', min: 400, max: 2200, step: 50, value: 1200 },
      { key: 'aim', label: 'Aim error', min: 0, max: 1, step: 0.05, value: 0.35 },
      { key: 'crumple', label: 'Crumple time', min: 0.15, max: 1.2, step: 0.05, value: 0.4, unit: ' s' }],
    prompt: 'A to-do list where completing a task is a small show: the checkbox fills and draws a check mark, a strike-through line sweeps across the text, then the 300 x 46 px row crumples over {crumple} into a jagged paper ball and is thrown on a ballistic arc (gravity {grav}) at a trash bin with an aim error of {aim}; the ball bounces off the bin rim and walls or lands on the floor. Remaining rows slide up with springs and a new task drops in at the bottom. Paper balls can be grabbed and thrown by hand.',
    controls: [{ label: 'Finish all', group: false, fn: L => L.state.all() }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      const LX = 36, RW = 300, RH = 46, GAP = 56, TOP = 40, NR = 5, BR = 15;
      const BL = 470, BRx = 580, BT = 186, BB = 312, FLOOR = 318;
      const TASKS = ['Reply to Sam', 'Water the plants', 'Fix the login bug', 'Buy oat milk', 'Book the dentist', 'Back up photos', 'Call grandma', 'Renew passport', 'Clean the inbox', 'Pay rent', 'Stretch for 5 min', 'Ship the release'];
      let ti = 0, made = 0, missed = 0, lastUser = -10, auto = 0.6, now = 0, hover = -1, grab = null;
      const mk = (slot) => ({ text: TASKS[ti++ % TASKS.length], y: TOP + slot * GAP + 40, vy: 0, a: 0, state: 'list', tt: 0, x: 0, bx: 0, by: 0, vx: 0, bvy: 0, rot: 0, vr: 0, life: 0, inBin: false, seed: Math.random() * 10 });
      const rows = Array.from({ length: NR }, (_, i) => { const r = mk(i); r.y = TOP + i * GAP; r.a = 1; return r; });
      const balls = [];
      const shape = Array.from({ length: 11 }, (_, i) => 0.78 + 0.3 * Math.abs(Math.sin(i * 2.3 + 1.1)));
      const finish = r => { if (r.state === 'list') { r.state = 'check'; r.tt = 0; } };
      L.state = { all: () => { lastUser = now; rows.forEach(finish); } };
      const launch = r => {
        r.state = 'fly'; r.bx = LX + RW / 2; r.by = r.y + RH / 2;
        const T = 0.75, tx = (BL + BRx) / 2 + (Math.random() - 0.5) * L.p.aim * 220, ty = BT + 30;
        r.vx = (tx - r.bx) / T; r.bvy = (ty - r.by) / T - 0.5 * L.p.grav * T; r.vr = (Math.random() - 0.5) * 14; r.life = 0; r.inBin = false;
        balls.push(r);
      };
      const local = e => pt(stage, e);
      stage.style.touchAction = 'none';
      const rowAt = p => rows.findIndex(r => r.state === 'list' && p.x > LX && p.x < LX + RW && p.y > r.y && p.y < r.y + RH);
      stage.addEventListener('pointerdown', e => {
        const p = local(e); lastUser = now;
        const b = balls.find(o => Math.hypot(o.bx - p.x, o.by - p.y) < BR + 14);
        if (b) { grab = { b, lx: p.x, ly: p.y }; b.state = 'held'; stage.setPointerCapture(e.pointerId); return; }
        const i = rowAt(p); if (i >= 0) finish(rows[i]);
      });
      stage.addEventListener('pointermove', e => {
        const p = local(e); hover = rowAt(p);
        if (!grab) return;
        lastUser = now; const b = grab.b;
        b.vx = (p.x - grab.lx) * 60; b.bvy = (p.y - grab.ly) * 60; b.bx = p.x; b.by = p.y; grab.lx = p.x; grab.ly = p.y;
      });
      const up = () => { if (!grab) return; const b = grab.b; b.state = 'fly'; b.life = 0; b.inBin = false; b.vx = Math.max(-1400, Math.min(1400, b.vx)); b.bvy = Math.max(-1400, Math.min(1400, b.bvy)); grab = null; lastUser = now; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('pointerleave', () => { hover = -1; });
      /** Bounces ball b off a fixed point (a bin rim) of radius 4. */
      const rim = (b, x, y) => {
        const dx = b.bx - x, dy = b.by - y, D = Math.hypot(dx, dy);
        if (D < BR + 4 && D > 0) { const nx = dx / D, ny = dy / D, vn = b.vx * nx + b.bvy * ny; b.bx = x + nx * (BR + 4); b.by = y + ny * (BR + 4); if (vn < 0) { b.vx -= 1.6 * vn * nx; b.bvy -= 1.6 * vn * ny; b.vr += vn * 0.02; } }
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05); now = t;
        if (t - lastUser > 3) { auto -= d; if (auto < 0) { auto = 1.1 + Math.random() * 0.8; const open = rows.filter(r => r.state === 'list'); if (open.length) finish(open[Math.floor(Math.random() * open.length)]); } }
        // Row life cycle: check, crumple, then throw; rows below slide up on springs.
        for (let i = rows.length - 1; i >= 0; i--) {
          const r = rows[i];
          r.tt += d;
          if (r.state === 'check' && r.tt > 0.45) { r.state = 'crumple'; r.tt = 0; }
          if (r.state === 'crumple' && r.tt > L.p.crumple) { launch(r); rows.splice(i, 1); rows.push(mk(NR - 1)); }
        }
        rows.forEach((r, i) => { r.vy += ((TOP + i * GAP - r.y) * 220 - r.vy * 16) * d; r.y += r.vy * d; r.a = Math.min(1, r.a + d * 3); });
        const n = 3, h = d / n;
        for (let s = 0; s < n; s++) balls.forEach(b => {
          if (b.state !== 'fly') return;
          b.bvy += L.p.grav * h; b.bx += b.vx * h; b.by += b.bvy * h; b.rot += b.vr * h;
          rim(b, BL, BT); rim(b, BRx, BT);
          const inside = b.bx > BL && b.bx < BRx && b.by > BT;
          if (inside) {
            if (!b.inBin) { b.inBin = true; made++; }
            if (b.bx < BL + 6 + BR) { b.bx = BL + 6 + BR; b.vx = Math.abs(b.vx) * 0.5; }
            if (b.bx > BRx - 6 - BR) { b.bx = BRx - 6 - BR; b.vx = -Math.abs(b.vx) * 0.5; }
            if (b.by > BB - BR) { b.by = BB - BR; b.bvy = -Math.abs(b.bvy) * 0.3; b.vx *= 0.8; b.vr *= 0.8; }
          } else {
            // The bin walls from outside.
            if (b.by > BT && Math.abs(b.bx - BL) < BR + 4 && b.bx < BL) { b.bx = BL - BR - 4; b.vx = -Math.abs(b.vx) * 0.5; }
            if (b.by > BT && Math.abs(b.bx - BRx) < BR + 4 && b.bx > BRx) { b.bx = BRx + BR + 4; b.vx = Math.abs(b.vx) * 0.5; }
            if (b.by > FLOOR - BR) { b.by = FLOOR - BR; b.bvy = -Math.abs(b.bvy) * 0.45; b.vx *= 0.85; b.vr = b.vx / BR; }
            if (b.bx < BR) { b.bx = BR; b.vx = Math.abs(b.vx) * 0.6; }
            if (b.bx > W - BR) { b.bx = W - BR; b.vx = -Math.abs(b.vx) * 0.6; }
          }
        });
        for (let i = balls.length - 1; i >= 0; i--) {
          const b = balls[i]; if (b.state === 'held') continue; b.life += d;
          if (b.life > 2.2 && !b.inBin && b.by > FLOOR - BR - 2 && Math.abs(b.bvy) < 60) { missed++; b.life = -100; }
          if (b.life < -98 || b.life > 4.5) { b.state = 'fade'; b.a -= d * 2; if (b.a <= 0) balls.splice(i, 1); }
        }

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.textBaseline = 'middle';
        rows.forEach((r, i) => {
          if (r.state === 'crumple') return;
          const hv = i === hover && r.state === 'list' ? 1 : 0, x = LX + hv * 6;
          g.globalAlpha = r.a;
          g.fillStyle = hv ? '#25224a' : C.navy; g.beginPath(); g.roundRect(x, r.y, RW, RH, 10); g.fill();
          const ck = r.state === 'check' ? Math.min(1, r.tt / 0.25) : 0;
          g.lineWidth = 2.5; g.strokeStyle = C.green; g.beginPath(); g.roundRect(x + 14, r.y + 13, 20, 20, 6); g.stroke();
          if (ck > 0) {
            g.fillStyle = C.green; g.globalAlpha = r.a * ck; g.beginPath(); g.roundRect(x + 14, r.y + 13, 20, 20, 6); g.fill(); g.globalAlpha = r.a;
            g.strokeStyle = C.bg; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 18, r.y + 23);
            const u = Math.min(1, r.tt / 0.3);
            if (u < 0.4) g.lineTo(x + 18 + 5 * u / 0.4, r.y + 23 + 5 * u / 0.4); else { g.lineTo(x + 23, r.y + 28); g.lineTo(x + 23 + 8 * (u - 0.4) / 0.6, r.y + 28 - 11 * (u - 0.4) / 0.6); }
            g.stroke();
          }
          g.fillStyle = C.cream; g.globalAlpha = r.a * (r.state === 'check' ? 0.55 : 1); g.font = '600 17px Segoe UI, sans-serif'; g.textAlign = 'left';
          g.fillText(r.text, x + 48, r.y + RH / 2 + 1);
          if (r.state === 'check') { const sw = g.measureText(r.text).width * Math.min(1, Math.max(0, (r.tt - 0.15) / 0.25)); g.strokeStyle = C.coral; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + 46, r.y + RH / 2 + 1); g.lineTo(x + 48 + sw, r.y + RH / 2 + 1); g.stroke(); }
          g.globalAlpha = 1;
        });
        g.textBaseline = 'alphabetic';
        // Rows mid crumple morph from a flat row into a ball.
        rows.forEach(r => {
          if (r.state !== 'crumple') return;
          const u = Math.min(1, r.tt / L.p.crumple), e = u * u * (3 - 2 * u), cx = LX + RW / 2, cy = r.y + RH / 2;
          const w = RW + (BR * 2 - RW) * e, hh = RH + (BR * 2 - RH) * e, j = Math.sin(t * 60 + r.seed) * 3 * e;
          g.save(); g.translate(cx + j, cy - e * 10); g.rotate(e * 0.9);
          g.fillStyle = C.paper; g.beginPath(); g.roundRect(-w / 2, -hh / 2, w, hh, 10 + e * 5); g.fill();
          g.strokeStyle = 'rgba(29,27,58,0.35)'; g.lineWidth = 1.5;
          for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-w / 2 + w * (k + 0.5) / 4, -hh / 2); g.lineTo(-w / 2 + w * (k + 1) / 4 * (1 - e * 0.5), hh / 2); g.stroke(); }
          g.restore();
        });
        // Bin back, balls, then bin front so balls sit inside.
        g.fillStyle = '#16142c'; g.beginPath(); g.moveTo(BL, BT); g.lineTo(BRx, BT); g.lineTo(BRx - 8, BB + 4); g.lineTo(BL + 8, BB + 4); g.closePath(); g.fill();
        balls.forEach(b => {
          g.save(); g.translate(b.bx, b.by); g.rotate(b.rot); g.globalAlpha = Math.max(0, b.a);
          g.fillStyle = C.paper; g.beginPath();
          shape.forEach((s, k) => { const a = k / shape.length * Math.PI * 2; const rr = BR * s; if (k) g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); });
          g.closePath(); g.fill();
          g.strokeStyle = 'rgba(29,27,58,0.4)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-8, -3); g.lineTo(2, 4); g.lineTo(8, -5); g.moveTo(-4, 8); g.lineTo(3, -9); g.stroke();
          g.restore();
        });
        g.globalAlpha = 1;
        g.strokeStyle = C.cyan; g.lineWidth = 4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(BL, BT); g.lineTo(BL + 8, BB + 4); g.lineTo(BRx - 8, BB + 4); g.lineTo(BRx, BT); g.stroke();
        g.strokeStyle = C.cream; g.lineWidth = 5; g.beginPath(); g.moveTo(BL - 6, BT); g.lineTo(BRx + 6, BT); g.stroke(); g.lineCap = 'butt';
        g.fillStyle = C.cream; g.globalAlpha = 0.75; g.font = '600 16px Segoe UI, sans-serif'; g.textAlign = 'center';
        g.fillText('in the bin: ' + made + '   missed: ' + missed, (BL + BRx) / 2, 60); g.globalAlpha = 1;
        hint(g, 'click a task to finish it, drag a paper ball to throw it');
      };
    }
  });
})();
