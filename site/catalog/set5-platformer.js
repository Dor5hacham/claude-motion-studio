/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground platformer feel lab: an auto-running blob jumps gaps while sliders tune gravity, jump height, coyote time and jump buffering (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '17px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 12); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4jump-feel-lab', title: 'Jump feel lab', aka: 'platformer jump feel, coyote time, jump buffering, variable jump height, game feel tuning, jump arc trail', tool: 'Canvas 2D + plain JavaScript', runs: 'CPU',
    notice: 'A small blob runs by itself over ground with gaps, and every jump leaves a ghost trail: cyan while it rises, amber while it falls, and a dashed line previews the full jump from where it stands now. Coyote time lets a late jump still work just after the edge, buffering keeps an early press until the blob lands, and letting go early cuts the jump short. Press and hold on the stage to jump (a short tap makes a small hop); if you stop, an autopilot takes over.',
    use: 'game feel prototypes, teaching platformer controls, tuning jump settings before you build a level',
    params: [
      { key: 'grav', label: 'Gravity', min: 900, max: 4000, step: 50, value: 2200 },
      { key: 'jump', label: 'Jump height', min: 40, max: 160, step: 5, value: 90 },
      { key: 'coyote', label: 'Coyote time (ms)', min: 0, max: 250, step: 10, value: 100 },
      { key: 'buffer', label: 'Jump buffer (ms)', min: 0, max: 250, step: 10, value: 120 },
    ],
    prompt: 'A platformer jump feel lab in Canvas 2D: a small round blob auto-runs over ground with gaps, gravity {grav} px per second squared, jump height {jump} px, coyote time {coyote} ms, jump buffer {buffer} ms, variable jump height when the button is released early, the jump arc drawn as a ghost trail of dots in cyan while rising and amber while falling, a dashed preview of the full jump, squash on landing and stretch on take-off, small popups that say coyote save and buffered, flat vector style on a near-black background.',
    controls: [
      { label: 'Variable jump on or off', fn: L => { L.varJump = !L.varJump; } },
      { label: 'Clear trail', fn: L => { if (L.clear) L.clear(); } },
    ],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      L.varJump = true;
      const GY = 270, PX = 170, PW = 22, PH = 24, RUN = 230;
      const NS = 24, sx0 = new Float32Array(NS), sx1 = new Float32Array(NS);
      let ns = 0;
      const NT = 360, tx = new Float32Array(NT), ty = new Float32Array(NT), tc = new Uint8Array(NT);
      let tn = 0, th = 0;
      const NP = 6, pt = new Float32Array(NP), pxp = new Float32Array(NP), pyp = new Float32Array(NP);
      /** @type {string[]} */
      const ptxt = ['', '', '', '', '', ''];
      let pi = 0;
      let wx = 0, y = GY, vy = 0, grounded = true, lastGround = 0, pressT = -9, holding = false, time = 0;
      let sqx = 1, sqy = 1, svx = 0, svy = 0, userT = -9, aiHold = 0, aiPlan = 0, deaths = 0, jumps = 0, dead = 0, viaCoyote = false, airJump = false;
      const v0 = () => Math.sqrt(2 * L.p.grav * L.p.jump);
      const gapMax = () => Math.max(40, Math.min(150, 0.75 * RUN * 2 * v0() / L.p.grav));
      const gen = () => {
        while (ns < NS) {
          const last = ns ? sx1[ns - 1] : wx - 300;
          const gap = ns ? 34 + Math.random() * (gapMax() - 34) : 0;
          sx0[ns] = last + gap; sx1[ns] = sx0[ns] + 70 + Math.random() * 190; ns++;
        }
      };
      const drop = () => {
        let k = 0;
        while (k < ns && sx1[k] < wx - PX - 40) k++;
        if (!k) return;
        for (let i = k; i < ns; i++) { sx0[i - k] = sx0[i]; sx1[i - k] = sx1[i]; }
        ns -= k;
      };
      const reset = () => { ns = 0; sx0[0] = wx - 300; sx1[0] = wx + 260; ns = 1; gen(); y = GY; vy = 0; grounded = true; airJump = false; };
      reset();
      L.clear = () => { tn = 0; th = 0; };
      const pop = (s, x, yy) => { ptxt[pi] = s; pt[pi] = 1; pxp[pi] = x; pyp[pi] = yy; pi = (pi + 1) % NP; };
      const over = (x) => { for (let i = 0; i < ns; i++) if (x + PW / 2 > sx0[i] + 2 && x - PW / 2 < sx1[i] - 2) return true; return false; };
      const doJump = (buffered) => {
        vy = -v0(); grounded = false; airJump = true; jumps++; svy += 9; svx -= 6;
        if (buffered) pop('buffered', PX, y - 50);
        else if (viaCoyote) pop('coyote save', PX, y - 50);
        pressT = -9;
      };
      const press = () => {
        pressT = time; holding = true;
        const coy = !grounded && !airJump && vy >= 0 && time - lastGround <= L.p.coyote / 1000;
        if (grounded || coy) { viaCoyote = coy; doJump(false); }
      };
      const release = () => { holding = false; if (L.varJump && vy < 0) vy *= 0.45; };
      stage.addEventListener('pointerdown', e => { at(stage, e); stage.setPointerCapture(e.pointerId); userT = time; aiHold = 0; press(); });
      const up = () => { if (holding) release(); };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      const nextEdge = () => { for (let i = 0; i < ns; i++) if (sx1[i] > wx) return sx1[i]; return wx + 999; };
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        // autopilot after 2.5 s of no input
        if (time - userT > 2.5) {
          if (aiHold > 0) { aiHold -= d; if (aiHold <= 0) release(); }
          else if (grounded || time - lastGround < 0.4) {
            const edge = nextEdge(), dist = edge - wx;
            if (!aiPlan) aiPlan = -14 + Math.random() * 34;
            if (dist < aiPlan + PW / 2 || (!grounded && vy >= 0)) {
              press(); aiHold = 0.06 + Math.random() * 0.3; aiPlan = 0;
            }
          }
        }
        if (dead > 0) {
          dead -= d;
          if (dead <= 0) reset();
        } else {
          wx += RUN * d;
          const prevY = y;
          if (!grounded) {
            vy += L.p.grav * d * (vy > 0 ? 1.15 : 1);
            y += vy * d;
            if (vy > 0 && prevY <= GY && y >= GY && over(wx)) {
              y = GY; vy = 0; grounded = true; airJump = false; lastGround = time; svy -= 10; svx += 8;
              if (time - pressT <= L.p.buffer / 1000) { doJump(true); if (!holding && L.varJump) vy *= 0.6; }
            } else if (y > GY + 4 && over(wx)) { dead = 0.7; deaths++; pop('bonk', PX, GY - 30); }
            else if (y > H + 40) { dead = 0.4; deaths++; }
          } else if (!over(wx)) { grounded = false; lastGround = time; vy = 0; }
          else lastGround = time;
          if (!grounded) {
            th = (th + 1) % NT; tx[th] = wx; ty[th] = y; tc[th] = vy < 0 ? 1 : 2; if (tn < NT) tn++;
          }
        }
        drop(); gen();
        // squash spring
        svx += (-(sqx - 1) * 260 - svx * 14) * d; svy += (-(sqy - 1) * 260 - svy * 14) * d;
        sqx += svx * d; sqy += svy * d;
        const sxv = grounded ? sqx : sqx * (1 - Math.min(0.2, Math.abs(vy) / 4000)), syv = grounded ? sqy : sqy * (1 + Math.min(0.25, Math.abs(vy) / 3000));

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // ground
        const ox = wx - PX;
        for (let i = 0; i < ns; i++) {
          const a = sx0[i] - ox, b = sx1[i] - ox;
          if (b < 0 || a > W) continue;
          g.fillStyle = C.navy; g.fillRect(a, GY + PH / 2, b - a, H - GY);
          g.fillStyle = C.green; g.fillRect(a, GY + PH / 2, b - a, 5);
        }
        // trail
        for (let k = 0; k < tn; k++) {
          const i = (th - k + NT) % NT, sx = tx[i] - ox;
          if (sx < -4) continue;
          g.globalAlpha = 0.85 * (1 - k / NT);
          g.fillStyle = tc[i] === 1 ? C.cyan : C.amber;
          g.fillRect(sx - 1.5, ty[i] - 1.5, 3, 3);
        }
        g.globalAlpha = 1;
        // full jump preview
        if (dead <= 0) {
          let qx = PX, qy = y, qv = grounded ? -v0() : vy;
          g.strokeStyle = C.cream; g.globalAlpha = 0.35; g.setLineDash([4, 5]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(qx, qy);
          for (let s = 0; s < 60; s++) { qv += L.p.grav * (1 / 60) * (qv > 0 ? 1.15 : 1); qx += RUN / 60; qy += qv / 60; g.lineTo(qx, qy); if (qy > GY + 10) break; }
          g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        }
        // coyote window bar
        if (!grounded && dead <= 0 && vy >= 0 && L.p.coyote > 0) {
          const left = 1 - (time - lastGround) / (L.p.coyote / 1000);
          if (left > 0) { g.fillStyle = C.coral; g.fillRect(PX - 18, y - 36, 36 * left, 4); }
        }
        // buffer ring
        if (!grounded && L.p.buffer > 0 && time - pressT < L.p.buffer / 1000) {
          const left = 1 - (time - pressT) / (L.p.buffer / 1000);
          g.strokeStyle = C.violet; g.lineWidth = 2; g.beginPath(); g.arc(PX, y + PH / 2, 6 + 14 * left, 0, Math.PI * 2); g.stroke();
        }
        // blob
        if (dead <= 0 || ((dead * 12) | 0) % 2) {
          const w = PW * sxv, h = PH * syv;
          g.fillStyle = dead > 0 ? C.coral : C.cream;
          g.beginPath(); g.roundRect(PX - w / 2, y + PH / 2 - h, w, h, 8); g.fill();
          g.fillStyle = C.bg; g.beginPath(); g.arc(PX + w * 0.2, y + PH / 2 - h * 0.65, 2.6, 0, Math.PI * 2); g.fill();
          g.fillStyle = C.coral; g.fillRect(PX - w / 2 - 6, y + PH / 2 - h * 0.6, 7, 3);
        }
        // popups
        g.font = '15px system-ui, sans-serif'; g.textAlign = 'center';
        for (let k = 0; k < NP; k++) {
          if (pt[k] <= 0) continue;
          pt[k] -= d * 1.2; pyp[k] -= 30 * d;
          g.globalAlpha = Math.max(0, pt[k]); g.fillStyle = ptxt[k] === 'bonk' ? C.coral : C.violet; g.fillText(ptxt[k], pxp[k], pyp[k]);
        }
        g.globalAlpha = 1;
        // HUD
        g.font = '14px system-ui, sans-serif'; g.textAlign = 'left'; g.fillStyle = C.cream; g.globalAlpha = 0.75;
        g.fillText('jumps ' + jumps + '   falls ' + deaths + '   variable jump ' + (L.varJump ? 'on' : 'off') + (time - userT > 2.5 ? '   autopilot' : ''), 14, 24);
        g.globalAlpha = 1;
        hint(g, 'press and hold to jump, tap for a hop');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4jump-wall-dash', title: 'Wall jump and dash', aka: 'wall slide, wall jump, air dash, dash afterimage, squash and stretch, platformer movement', tool: 'Canvas 2D + plain JavaScript', runs: 'CPU',
    notice: 'A blob bounces between two walls by itself: it slides down a wall slowly, kicks off to the other side and stretches along every dash, leaving afterimages behind. A dash turns gravity off for a split second and moves at a fixed speed, then the blob squashes as it stops. Click or tap anywhere to dash toward that spot and grab the star.',
    use: 'game feel prototypes, movement tech demos, teaching squash and stretch',
    params: [
      { key: 'slide', label: 'Wall slide speed', min: 20, max: 400, step: 10, value: 90 },
      { key: 'push', label: 'Wall jump push', min: 150, max: 600, step: 10, value: 340 },
      { key: 'dash', label: 'Dash distance', min: 60, max: 260, step: 10, value: 150 },
      { key: 'squash', label: 'Squash amount', min: 0, max: 1, step: 0.05, value: 0.6 },
    ],
    prompt: 'A platformer movement demo in Canvas 2D: a small round blob in a room between two walls, it wall slides down at {slide} px per second, wall jumps off with a sideways push of {push} px per second, and air dashes {dash} px toward a clicked point with gravity off during the dash, coral afterimages along the dash path, stretch along the dash direction and squash of {squash} on landing and on stopping, a star to collect that moves after each grab, flat vector style on a near-black background.',
    controls: [{ label: 'Random dash', fn: L => { if (L.rdash) L.rdash(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const X0 = 60, X1 = 580, FY = 316, R = 13, GR = 2000, JV = 760;
      let x = 320, y = FY - R, vx = 260, vy = 0, face = 1, onG = true, onW = 0, wallT = 0, dashT = 0, dvx = 0, dvy = 0, ang = 0;
      let sq = 0, sqv = 0, time = 0, userT = -9, nextAI = 1.5, stars = 0, starX = 320, starY = 120, starP = 0;
      const NA = 16, ax = new Float32Array(NA), ay = new Float32Array(NA), aa = new Float32Array(NA);
      let ah = 0;
      const kick = (k) => { sqv += k * L.p.squash * 9; };
      const dashTo = (tx, ty) => {
        const dx = tx - x, dy = ty - y, l = Math.hypot(dx, dy) || 1;
        const sp = L.p.dash / 0.15;
        dvx = dx / l * sp; dvy = dy / l * sp; dashT = 0.15; ang = Math.atan2(dy, dx); onW = 0;
        if (dx) face = dx > 0 ? 1 : -1;
        kick(-1);
      };
      L.rdash = () => dashTo(X0 + 40 + Math.random() * (X1 - X0 - 80), 60 + Math.random() * 200);
      const newStar = () => { starX = X0 + 40 + Math.random() * (X1 - X0 - 80); starY = 50 + Math.random() * 200; starP = 1; };
      stage.addEventListener('pointerdown', e => { const [px, py] = at(stage, e); userT = time; dashTo(px, py); });
      return (t, dt) => {
        const d = Math.min(dt, 0.05);
        time += d;
        if (time - userT > 3 && time > nextAI) { nextAI = time + 1.2 + Math.random() * 1.6; if (Math.random() < 0.6) dashTo(starX, starY); else L.rdash(); }
        if (dashT > 0) {
          dashT -= d; x += dvx * d; y += dvy * d;
          ah = (ah + 1) % NA; ax[ah] = x; ay[ah] = y; aa[ah] = 1;
          if (dashT <= 0) { vx = dvx * 0.35; vy = dvy * 0.35; kick(1); }
        } else {
          if (onW) {
            vy = Math.min(vy + GR * d, L.p.slide); if (vy > 0) wallT += d;
            if (wallT > 0.45) { vy = -JV * 0.85; vx = -onW * L.p.push; face = -onW; onW = 0; kick(-0.8); }
          } else {
            vy += GR * d;
            if (onG) vx += (face * 260 - vx) * Math.min(1, d * 8);
          }
          x += vx * d; y += vy * d;
        }
        // collisions
        onG = false;
        if (y > FY - R) { if (vy > 300 || dashT > 0) kick(Math.min(1.2, (Math.max(vy, 300)) / 900)); y = FY - R; vy = 0; onG = true; onW = 0; dashT = 0; }
        if (y < 20 + R) { y = 20 + R; vy = Math.max(vy, 0); dvy = Math.abs(dvy); }
        if (x < X0 + R || x > X1 - R) {
          const s = x < X0 + R ? -1 : 1;
          x = s < 0 ? X0 + R : X1 - R; dashT = 0;
          if (onG) { vy = -JV; onG = false; onW = s; wallT = 0; vx = 0; kick(-0.6); }
          else if (!onW) { onW = s; wallT = 0; vx = 0; kick(0.5); }
        }
        // star
        if (starP < 1) starP += d * 2;
        if (Math.hypot(starX - x, starY - y) < R + 14) { stars++; newStar(); starP = 0; }
        // squash spring
        sqv += (-sq * 200 - sqv * 12) * d; sq += sqv * d;
        for (let k = 0; k < NA; k++) aa[k] = Math.max(0, aa[k] - d * 3);

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, 0, X0, H); g.fillRect(X1, 0, W - X1, H); g.fillRect(0, FY, W, H - FY);
        g.fillStyle = C.green; g.fillRect(X0, FY, X1 - X0, 4);
        g.fillStyle = C.violet; g.fillRect(X0 - 4, 0, 4, FY); g.fillRect(X1, 0, 4, FY);
        // star
        const ss = 10 * Math.min(1, starP) * (1 + 0.1 * Math.sin(time * 6));
        g.fillStyle = C.amber; g.beginPath();
        for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5 + time, rr = k % 2 ? ss * 0.45 : ss; g.lineTo(starX + Math.cos(a) * rr, starY + Math.sin(a) * rr); }
        g.closePath(); g.fill();
        // afterimages
        for (let k = 0; k < NA; k++) {
          if (aa[k] <= 0) continue;
          g.globalAlpha = aa[k] * 0.45; g.fillStyle = C.coral; g.beginPath(); g.arc(ax[k], ay[k], R * 0.9, 0, Math.PI * 2); g.fill();
        }
        g.globalAlpha = 1;
        // wall slide dust
        if (onW) { g.fillStyle = C.cream; g.globalAlpha = 0.5; for (let k = 0; k < 3; k++) g.fillRect(x + onW * R - 2, y - 8 + ((time * 120 + k * 9) % 26), 3, 3); g.globalAlpha = 1; }
        // blob
        g.save(); g.translate(x, y);
        if (dashT > 0) { g.rotate(ang); g.scale(1 + 0.6 * L.p.squash, 1 - 0.35 * L.p.squash); }
        else if (onW) { g.scale(1 - 0.15 * L.p.squash, 1 + 0.15 * L.p.squash); }
        else { const s = Math.max(-0.5, Math.min(0.6, sq)); g.translate(0, R * s * 0.5); g.scale(1 + s, 1 - s * 0.8); }
        g.fillStyle = dashT > 0 ? C.coral : C.cream; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
        g.fillStyle = C.bg; g.beginPath(); g.arc(dashT > 0 ? R * 0.4 : face * R * 0.4, -R * 0.2, 2.6, 0, Math.PI * 2); g.fill();
        g.restore();
        g.font = '14px system-ui, sans-serif'; g.textAlign = 'left'; g.fillStyle = C.cream; g.globalAlpha = 0.75;
        g.fillText('stars ' + stars + (time - userT > 3 ? '   autopilot' : ''), X0 + 10, 24); g.globalAlpha = 1;
        hint(g, 'click to dash there');
      };
    },
  });
})();
