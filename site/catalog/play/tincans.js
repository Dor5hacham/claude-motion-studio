/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground fairground toy: a pyramid of tin cans on a fence that you knock down with thrown balls, and that restacks itself (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4cans-tin-can-alley', title: 'Tin can alley', aka: 'can knockdown, fairground ball toss, carnival throw game, knock the pyramid, tumbling rigid boxes, staggered restack', tool: 'Canvas 2D + simple rigid boxes', runs: 'CPU',
    notice: 'A pyramid of tin cans stands on a fence shelf and balls fly in to knock it apart. Each can is a small rigid box with a position, a spin and a bounce, and a can falls as soon as one of the two cans below it is gone. Tap or click a can to throw a ball at it, then watch the cans hop back into the pyramid one after the other.',
    use: 'game feel prototypes, physics explainers, playful hero sections, reward moments',
    params: [
      { key: 'rows', label: 'Pyramid rows', min: 2, max: 5, step: 1, value: 4 },
      { key: 'power', label: 'Throw power', min: 0.4, max: 2, step: 0.1, value: 1 },
      { key: 'gravity', label: 'Gravity', min: 300, max: 1800, step: 50, value: 1000, unit: ' px/s2' },
      { key: 'restack', label: 'Restack delay', min: 0.5, max: 5, step: 0.1, value: 2, unit: ' s' },
    ],
    prompt: 'A fairground tin can alley seen from the front: a pyramid of {rows} rows of striped tin cans on a wooden fence shelf under a string of warm bulbs, a ball thrown with power {power} smashes into the pyramid, cans spin, tumble and clatter down as simple rigid boxes under gravity {gravity}, then after {restack} the cans hop back into the pyramid one by one with a stagger, flat vector style in cream, amber, coral and cyan on a near-black background.',
    controls: [
      { label: 'Restack now', fn: L => { if (L.restack) L.restack(); } },
      { label: 'Throw three balls', fn: L => { if (L.volley) L.volley(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const CW = 30, CH = 38, HW = CW / 2, HH = CH / 2, SHELF = 232, SX0 = 216, SX1 = 424, GROUND = 322;
      const STACK = 0, FALL = 1, BACK = 2;
      const COLS = [C.coral, C.amber, C.cyan, C.violet, C.green];
      const rnd = EX.rng(41);
      /** @type {{hx:number,hy:number,row:number,col:number,x:number,y:number,vx:number,vy:number,a:number,w:number,st:number,sx:number,sy:number,sa:number,t0:number,pop:number,wait:number,rest:number,ci:number}[]} */
      const cans = [];
      const balls = [];
      for (let i = 0; i < 6; i++) balls.push({ on: 0, x: 0, y: 0, x0: 0, y0: 0, tx: 0, ty: 0, u: 0, vx: 0, vy: 0, r: 9, life: 0, a: 0 });
      const sparks = [];
      for (let i = 0; i < 48; i++) sparks.push({ life: 0, x: 0, y: 0, vx: 0, vy: 0 });
      let time = 0, rows = 0, lastHit = -9, lastInput = -9, nextAuto = 1.1, shake = 0, mx = -99, my = -99, hover = false, queue = 0, queueT = 0, knocked = 0, thrown = 0;
      const build = () => {
        rows = L.p.rows | 0; cans.length = 0; knocked = 0;
        let k = 0;
        for (let r = 0; r < rows; r++) {
          const n = rows - r;
          for (let i = 0; i < n; i++) {
            const hx = 320 + (i - (n - 1) / 2) * (CW + 5), hy = SHELF - HH - r * CH;
            cans.push({ hx, hy, row: r, col: i, x: hx, y: -40, vx: 0, vy: 0, a: 0, w: 0, st: BACK, sx: hx + (rnd() - 0.5) * 200, sy: -40 - rnd() * 40, sa: (rnd() - 0.5) * 6, t0: time + k * 0.07, pop: 0, wait: 0, rest: 0, ci: (i + r * 2) % COLS.length });
            k++;
          }
        }
      };
      const find = (r, i) => { for (let k = 0; k < cans.length; k++) if (cans[k].row === r && cans[k].col === i) return cans[k]; return null; };
      const restack = () => {
        let k = 0;
        for (let i = 0; i < cans.length; i++) {
          const c = cans[i];
          if (c.st !== FALL) continue;
          c.st = BACK; c.sx = c.x; c.sy = c.y; c.sa = c.a % (Math.PI * 2); c.t0 = time + k * 0.09; k++;
        }
        knocked = 0;
      };
      L.restack = restack;
      const spark = (x, y, n) => {
        for (let i = 0; i < sparks.length && n > 0; i++) {
          const s = sparks[i];
          if (s.life > 0) continue;
          const an = rnd() * Math.PI * 2, sp = 80 + rnd() * 220;
          s.x = x; s.y = y; s.vx = Math.cos(an) * sp; s.vy = Math.sin(an) * sp - 60; s.life = 0.25 + rnd() * 0.25; n--;
        }
      };
      const loose = (c, vx, vy, w) => { if (c.st === STACK) knocked++; c.st = FALL; c.vx = vx; c.vy = vy; c.w = w; c.rest = 0; lastHit = time; };
      const ext = a => Math.abs(Math.cos(a)) * HH + Math.abs(Math.sin(a)) * HW;
      const toss = (tx, ty) => {
        for (let i = 0; i < balls.length; i++) {
          const b = balls[i];
          if (b.on) continue;
          b.on = 1; b.u = 0; b.tx = tx; b.ty = ty; b.x0 = 320 + (tx - 320) * 0.35; b.y0 = H + 30; b.x = b.x0; b.y = b.y0; b.r = 26; b.a = 0; b.life = 1;
          thrown++;
          return;
        }
      };
      L.volley = () => { queue = 3; queueT = 0; lastInput = time; };
      const impact = b => {
        let hit = 0;
        const pw = L.p.power;
        for (let i = 0; i < cans.length; i++) {
          const c = cans[i];
          if (c.st === BACK) continue;
          const dx = c.x - b.tx, dy = c.y - b.ty;
          if (Math.abs(dx) > HW + 11 || Math.abs(dy) > HH + 11) continue;
          const dd = Math.hypot(dx, dy) || 1, sp = (300 + rnd() * 160) * pw;
          loose(c, dx / dd * sp + (rnd() - 0.5) * 120 * pw, dy / dd * sp * 0.6 - (160 + rnd() * 140) * pw, (dx / HW) * 9 * pw + (rnd() - 0.5) * 8);
          hit++;
        }
        if (hit) {
          spark(b.tx, b.ty, 10); shake = Math.min(1, 0.5 + pw * 0.3);
          b.on = 2; b.x = b.tx; b.y = b.ty; b.vx = (rnd() - 0.5) * 260; b.vy = -180 - rnd() * 120; b.life = 1.3;
        } else { b.on = 3; b.x = b.tx; b.y = b.ty; b.life = 0.35; }
      };
      const down = e => {
        const [x, y] = at(stage, e); mx = x; my = y; hover = true; lastInput = time;
        toss(x, Math.min(y, SHELF + 20));
      };
      stage.addEventListener('pointerdown', down);
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); mx = x; my = y; hover = true; });
      stage.addEventListener('pointerleave', () => { hover = false; });
      build();
      const drawCan = c => {
        g.save();
        g.translate(c.x, c.y); g.rotate(c.a);
        const s = 1 + c.pop * 0.22; g.scale(1 / s, s);
        g.fillStyle = COLS[c.ci];
        g.beginPath(); g.roundRect(-HW, -HH, CW, CH, 4); g.fill();
        g.fillStyle = C.cream; g.fillRect(-HW, -7, CW, 14);
        g.fillStyle = C.navy; g.fillRect(-HW + 5, -2.5, CW - 10, 5);
        g.fillStyle = 'rgba(11,11,16,0.28)'; g.fillRect(HW - 7, -HH + 1, 7, CH - 2);
        g.fillStyle = 'rgba(244,239,230,0.45)'; g.fillRect(-HW + 4, -HH + 3, 3, CH - 6);
        g.strokeStyle = 'rgba(11,11,16,0.55)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(-HW, -HH + 4.5); g.lineTo(HW, -HH + 4.5); g.moveTo(-HW, HH - 4.5); g.lineTo(HW, HH - 4.5); g.stroke();
        g.restore();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if ((L.p.rows | 0) !== rows) build();
        const GR = L.p.gravity;
        // throws: queued volley, then self play when nobody touches the stage
        if (queue > 0) {
          queueT -= d;
          if (queueT <= 0) {
            let pick = null, n = 0;
            for (let i = 0; i < cans.length; i++) if (cans[i].st === STACK && rnd() < 1 / ++n) pick = cans[i];
            if (pick) toss(pick.x + (rnd() - 0.5) * 16, pick.y + (rnd() - 0.5) * 14); else toss(320 + (rnd() - 0.5) * 120, SHELF - 60);
            queue--; queueT = 0.22;
          }
        }
        let stacked = 0, falling = 0, back = 0;
        for (let i = 0; i < cans.length; i++) { const s = cans[i].st; if (s === STACK) stacked++; else if (s === FALL) falling++; else back++; }
        if (time - lastInput > 3 && time > nextAuto && stacked === cans.length) {
          let c = cans[(rnd() * cans.length) | 0];
          if (c.row < rows - 2 && rnd() < 0.75) c = cans[cans.length - 1 - ((rnd() * 3) | 0)];
          toss(c.x + (rnd() - 0.5) * 22, c.y + (rnd() - 0.5) * 18);
          nextAuto = time + 1.3 + rnd() * 0.8;
        }
        if (falling && !back && time - lastHit > L.p.restack) { restack(); nextAuto = time + 1.6; }
        // balls
        for (let i = 0; i < balls.length; i++) {
          const b = balls[i];
          if (!b.on) continue;
          if (b.on === 1) {
            b.u += d / 0.3;
            const u = Math.min(1, b.u);
            b.x = b.x0 + (b.tx - b.x0) * u; b.y = b.y0 + (b.ty - b.y0) * u - Math.sin(u * Math.PI) * 46; b.r = 26 - 17 * u; b.a += d * 14;
            if (b.u >= 1) impact(b);
          } else if (b.on === 2) {
            b.vy += GR * d; b.x += b.vx * d; b.y += b.vy * d; b.r += d * 7; b.a += d * 9; b.life -= d;
            if (b.life <= 0 || b.y > H + 40) b.on = 0;
          } else { b.r -= d * 9; b.y += d * 30; b.life -= d; if (b.life <= 0) b.on = 0; }
        }
        // support rule: a stacked can falls a moment after it loses a can below it
        for (let i = 0; i < cans.length; i++) {
          const c = cans[i];
          if (c.st !== STACK || c.row === 0) { c.wait = 0; continue; }
          const l = find(c.row - 1, c.col), r = find(c.row - 1, c.col + 1);
          const lo = l && l.st === STACK, ro = r && r.st === STACK;
          if (lo && ro) { c.wait = 0; continue; }
          c.wait += d;
          if (c.wait > 0.07) { const dir = lo === ro ? rnd() - 0.5 : lo ? 1 : -1; loose(c, dir * (50 + rnd() * 60), -20, dir * (2 + rnd() * 4)); }
        }
        // loose cans: gravity, spin, shelf and ground, then can against can
        for (let i = 0; i < cans.length; i++) {
          const c = cans[i];
          if (c.pop > 0) c.pop = Math.max(0, c.pop - d * 5);
          if (c.st === BACK) {
            const u = (time - c.t0) / 0.5;
            if (u <= 0) continue;
            if (u >= 1) { c.st = STACK; c.x = c.hx; c.y = c.hy; c.a = 0; c.vx = c.vy = c.w = 0; c.pop = 1; c.wait = 0; continue; }
            const k = EX.ease.inOut(u);
            c.x = c.sx + (c.hx - c.sx) * k; c.y = c.sy + (c.hy - c.sy) * k - Math.sin(u * Math.PI) * 60; c.a = c.sa * (1 - EX.ease.out(u));
            continue;
          }
          if (c.st !== FALL) continue;
          c.vy += GR * d; c.x += c.vx * d; c.y += c.vy * d; c.a += c.w * d;
          const e = ext(c.a), onShelf = c.x > SX0 - 4 && c.x < SX1 + 4 && c.y < SHELF - 4, floor = onShelf ? SHELF : GROUND;
          if (c.y + e > floor) {
            c.y = floor - e;
            if (c.vy > 90) { spark(c.x, floor, 2); c.w += (rnd() - 0.5) * 5; }
            c.vy = c.vy > 60 ? -c.vy * 0.38 : 0;
            c.vx *= 1 - Math.min(1, d * 5);
            c.w += (ext(c.a - 0.03) - ext(c.a + 0.03)) * 9 * d * 60 * 0.12 + c.vx * 0.01 * d * 60 * 0.1;
            c.w *= 1 - Math.min(1, d * 6);
            c.rest += d;
          }
          if (c.x < HW) { c.x = HW; c.vx = Math.abs(c.vx) * 0.5; } else if (c.x > W - HW) { c.x = W - HW; c.vx = -Math.abs(c.vx) * 0.5; }
          for (let j = 0; j < cans.length; j++) {
            if (j === i) continue;
            const o = cans[j];
            if (o.st === BACK || (o.st === FALL && j < i)) continue;
            const dx = o.x - c.x, dy = o.y - c.y, dd = Math.hypot(dx, dy);
            if (dd >= 33 || dd < 1e-3) continue;
            const nx = dx / dd, ny = dy / dd, pen = 33 - dd;
            if (o.st === STACK) {
              const vn = c.vx * nx + c.vy * ny;
              if (vn > 240) { loose(o, c.vx * 0.6 + nx * 40, c.vy * 0.5 - 60, (rnd() - 0.5) * 10); spark((c.x + o.x) / 2, (c.y + o.y) / 2, 3); c.vx -= nx * vn * 0.7; c.vy -= ny * vn * 0.7; }
              else { c.x -= nx * pen; c.y -= ny * pen; if (vn > 0) { c.vx -= nx * vn * 1.3; c.vy -= ny * vn * 1.3; } }
            } else {
              c.x -= nx * pen * 0.5; c.y -= ny * pen * 0.5; o.x += nx * pen * 0.5; o.y += ny * pen * 0.5;
              const vn = (c.vx - o.vx) * nx + (c.vy - o.vy) * ny;
              if (vn > 0) { const k = vn * 0.75; c.vx -= nx * k; c.vy -= ny * k; o.vx += nx * k; o.vy += ny * k; c.w += (rnd() - 0.5) * vn * 0.02; o.w += (rnd() - 0.5) * vn * 0.02; if (vn > 160) spark((c.x + o.x) / 2, (c.y + o.y) / 2, 1); }
            }
          }
        }
        // draw
        shake = Math.max(0, shake - d * 4);
        g.save();
        g.translate((rnd() - 0.5) * shake * 7, (rnd() - 0.5) * shake * 7);
        g.fillStyle = C.bg; g.fillRect(-10, -10, W + 20, H + 20);
        // string of bulbs
        g.strokeStyle = 'rgba(244,239,230,0.25)'; g.lineWidth = 1.5; g.beginPath();
        for (let i = 0; i <= 32; i++) { const u = i / 32, x = u * W, y = 14 + Math.sin(u * Math.PI * 3) ** 2 * 16 + Math.sin(time * 1.3 + u * 9) * 1.2; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
        g.stroke();
        for (let i = 0; i < 13; i++) {
          const u = (i + 0.5) / 13, x = u * W, y = 20 + Math.sin(u * Math.PI * 3) ** 2 * 16 + Math.sin(time * 1.3 + u * 9) * 1.2, tw = 0.55 + 0.45 * Math.sin(time * 3 + i * 2.4);
          g.globalAlpha = 0.12 * tw; g.fillStyle = C.amber; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill();
          g.globalAlpha = 0.45 + 0.55 * tw; g.fillStyle = i % 3 === 0 ? C.coral : i % 3 === 1 ? C.amber : C.cyan; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
        }
        g.globalAlpha = 1;
        // fence
        for (let i = 0; i < 16; i++) {
          const x = i * 40, top = SHELF + 22 + (i % 2) * 5;
          g.fillStyle = C.navy; g.beginPath(); g.moveTo(x + 2, H); g.lineTo(x + 2, top + 10); g.lineTo(x + 20, top); g.lineTo(x + 38, top + 10); g.lineTo(x + 38, H); g.fill();
          g.fillStyle = 'rgba(122,92,255,0.16)'; g.fillRect(x + 4, top + 12, 3, H);
        }
        g.fillStyle = 'rgba(244,239,230,0.10)'; g.fillRect(0, SHELF + 50, W, 7);
        g.fillStyle = C.amber; g.beginPath(); g.roundRect(SX0, SHELF, SX1 - SX0, 9, 3); g.fill();
        g.fillStyle = 'rgba(11,11,16,0.35)'; g.fillRect(SX0, SHELF + 6, SX1 - SX0, 3);
        g.fillStyle = C.navy; g.fillRect(SX0 + 22, SHELF + 9, 10, 20); g.fillRect(SX1 - 32, SHELF + 9, 10, 20);
        // missed balls go behind the cans
        for (let i = 0; i < balls.length; i++) { const b = balls[i]; if (b.on === 3 && b.r > 0.5) { g.globalAlpha = Math.max(0, b.life / 0.35) * 0.7; g.fillStyle = C.cream; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); g.globalAlpha = 1; } }
        for (let i = 0; i < cans.length; i++) if (cans[i].st === STACK) drawCan(cans[i]);
        for (let i = 0; i < cans.length; i++) if (cans[i].st !== STACK) drawCan(cans[i]);
        // sparks
        g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath();
        for (let i = 0; i < sparks.length; i++) {
          const s = sparks[i];
          if (s.life <= 0) continue;
          s.life -= d; s.vy += 500 * d; s.x += s.vx * d; s.y += s.vy * d;
          g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
        }
        g.stroke();
        // aim ring and flying balls
        if (hover && my < SHELF + 40) {
          g.globalAlpha = 0.55; g.strokeStyle = C.cream; g.lineWidth = 1.5;
          g.beginPath(); g.arc(mx, my, 12 + Math.sin(time * 6) * 1.5, 0, 7); g.moveTo(mx - 18, my); g.lineTo(mx - 6, my); g.moveTo(mx + 6, my); g.lineTo(mx + 18, my); g.moveTo(mx, my - 18); g.lineTo(mx, my - 6); g.moveTo(mx, my + 6); g.lineTo(mx, my + 18); g.stroke();
          g.globalAlpha = 1;
        }
        for (let i = 0; i < balls.length; i++) {
          const b = balls[i];
          if (b.on !== 1 && b.on !== 2) continue;
          g.globalAlpha = b.on === 2 ? Math.min(1, b.life * 2) : 1;
          g.fillStyle = C.cream; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill();
          g.strokeStyle = C.coral; g.lineWidth = Math.max(1.5, b.r * 0.16);
          g.beginPath(); g.arc(b.x, b.y, b.r * 0.62, b.a, b.a + 2.2); g.stroke();
          g.beginPath(); g.arc(b.x, b.y, b.r * 0.62, b.a + Math.PI, b.a + Math.PI + 2.2); g.stroke();
          g.globalAlpha = 1;
        }
        g.restore();
        g.globalAlpha = 0.75; g.fillStyle = C.cream; g.font = '17px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
        g.fillText('down ' + Math.min(knocked, cans.length) + ' of ' + cans.length + '   balls ' + thrown, W - 14, H - 14);
        g.globalAlpha = 1;
        hint(g, 'tap a can to throw a ball');
      };
    },
  });
})();
