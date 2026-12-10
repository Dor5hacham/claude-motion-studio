/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground dance toys with no sound: a stick figure that dances to a visual metronome, a line of dancers in canon and a string puppet you dance by its hands (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360, TAU = Math.PI * 2;
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 14); g.globalAlpha = 1; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Pose channels: 0 hip shift, 1 spine lean, 2 head tilt, 3 left upper arm, 4 left forearm, 5 right upper arm, 6 right forearm,
  // 7 left thigh, 8 left shin, 9 right thigh, 10 right shin, 11 jump. Limb angles are absolute: 0 points down, positive swings to screen right.
  const NEUTRAL = [0, 0, 0, -0.25, -0.15, 0.25, 0.15, -0.08, -0.04, 0.08, 0.04, 0];
  const MOVES = [
    { name: 'Disco point', poses: [
      [-0.2, -0.12, 0.15, -0.8, 0.5, 2.5, 2.7, -0.3, -0.05, 0.35, 0.2, 0],
      [0.2, 0.12, -0.15, -0.8, 0.5, -0.3, -0.9, -0.35, -0.2, 0.3, 0.05, 0],
      [-0.2, -0.12, 0.15, -0.8, 0.5, 2.5, 2.7, -0.3, -0.05, 0.35, 0.2, 0],
      [0.1, 0.05, 0, -2.5, -2.7, 2.5, 2.7, -0.3, -0.2, 0.3, 0.2, 0.2]] },
    { name: 'Jumping jack', poses: [
      [0, 0, 0, -0.25, -0.15, 0.25, 0.15, -0.08, -0.04, 0.08, 0.04, 0],
      [0, 0, 0, -2.6, -2.9, 2.6, 2.9, -0.5, -0.45, 0.5, 0.45, 0.35]] },
    { name: 'Arm wave', poses: [
      [-0.15, -0.08, 0.2, -1.57, -2.6, 1.57, 0.5, -0.2, 0.1, 0.25, 0.1, 0],
      [0.15, 0.08, -0.2, -1.57, -0.5, 1.57, 2.6, -0.25, -0.1, 0.2, -0.1, 0]] },
    { name: 'Twist', poses: [
      [0.1, 0.1, 0.1, -0.4, -1.9, 1.2, 2.2, 0.55, -0.45, 0.55, -0.45, 0],
      [-0.1, -0.1, -0.1, -1.2, -2.2, 0.4, 1.9, -0.55, 0.45, -0.55, 0.45, 0]] },
    { name: 'High kick', poses: [
      [0, -0.1, 0, -1.2, -1.9, 1.2, 1.9, 0, 0, 1.3, 1.2, 0.1],
      [0, 0, 0, -0.5, -1.0, 0.5, 1.0, -0.05, 0.1, 0.1, -0.1, 0],
      [0, 0.1, 0, -1.2, -1.9, 1.2, 1.9, -1.3, -1.2, 0, 0, 0.1],
      [0, 0, 0, -0.5, -1.0, 0.5, 1.0, -0.1, 0.1, 0.05, -0.1, 0]] },
  ];
  // How late each channel runs, as a share of the lag slider. Forearms and head trail the most (overlap).
  const LAGW = [0, 0.2, 1, 0.4, 1, 0.4, 1, 0, 0.3, 0, 0.3, 0];
  /** Fills out with the pose at beat b. The pose is hit on the beat and the move from one pose to the next uses an ease with overshoot. */
  const pose = (out, b, en, lag, cur, prev, chg) => {
    const amp = 0.45 + 0.55 * en, c1 = 1.7 * en;
    for (let j = 0; j < 12; j++) {
      const bj = b - lag * LAGW[j], k = Math.floor(bj), f = bj - k;
      const A = MOVES[k >= chg ? cur : prev].poses, B = MOVES[k + 1 >= chg ? cur : prev].poses;
      const a = A[((k % A.length) + A.length) % A.length][j], c = B[(((k + 1) % B.length) + B.length) % B.length][j];
      const u = Math.max(0, (f - 0.4) / 0.6), s = u * u * (3 - 2 * u), q = s - 1;
      const e = 1 + (c1 + 1) * q * q * q + c1 * q * q;
      out[j] = NEUTRAL[j] + (a + (c - a) * e - NEUTRAL[j]) * amp;
    }
    const pulse = 0.5 + 0.5 * Math.cos(TAU * b), kb = 0.22 * en * pulse * pulse;
    out[7] -= kb; out[8] += kb * 1.2; out[9] += kb; out[10] -= kb * 1.2;
  };
  // Positions that the last fig call produced: left hand, right hand, head.
  const FO = new Float32Array(6);
  /** Draws a stick figure from a pose. The lower foot always stands on the ground line. */
  const fig = (g, x, ground, s, p, col, lw) => {
    const sn = Math.sin, cs = Math.cos;
    const lkx = -7 * s + 30 * s * sn(p[7]), lky = 30 * s * cs(p[7]), lfx = lkx + 30 * s * sn(p[8]), lfy = lky + 30 * s * cs(p[8]);
    const rkx = 7 * s + 30 * s * sn(p[9]), rky = 30 * s * cs(p[9]), rfx = rkx + 30 * s * sn(p[10]), rfy = rky + 30 * s * cs(p[10]);
    const ox = x + p[0] * 40 * s, oy = ground - Math.max(lfy, rfy) - Math.max(0, p[11]) * 50 * s;
    const le = p[1], nx = 46 * s * sn(le), ny = -46 * s * cs(le), qx = cs(le) * 12 * s, qy = sn(le) * 12 * s;
    const lsx = nx - qx, lsy = ny - qy, rsx = nx + qx, rsy = ny + qy;
    const lex = lsx + 26 * s * sn(p[3]), ley = lsy + 26 * s * cs(p[3]), lhx = lex + 24 * s * sn(p[4]), lhy = ley + 24 * s * cs(p[4]);
    const rex = rsx + 26 * s * sn(p[5]), rey = rsy + 26 * s * cs(p[5]), rhx = rex + 24 * s * sn(p[6]), rhy = rey + 24 * s * cs(p[6]);
    const hx = nx + 18 * s * sn(le + p[2]), hy = ny - 18 * s * cs(le + p[2]);
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(ox + lfx - 8 * s, oy + lfy); g.lineTo(ox + lfx, oy + lfy); g.lineTo(ox + lkx, oy + lky); g.lineTo(ox - 7 * s, oy);
    g.lineTo(ox + 7 * s, oy); g.lineTo(ox + rkx, oy + rky); g.lineTo(ox + rfx, oy + rfy); g.lineTo(ox + rfx + 8 * s, oy + rfy);
    g.moveTo(ox, oy); g.lineTo(ox + nx, oy + ny);
    g.moveTo(ox + lhx, oy + lhy); g.lineTo(ox + lex, oy + ley); g.lineTo(ox + lsx, oy + lsy); g.lineTo(ox + rsx, oy + rsy); g.lineTo(ox + rex, oy + rey); g.lineTo(ox + rhx, oy + rhy);
    g.stroke();
    g.beginPath(); g.arc(ox + hx, oy + hy, 10 * s, 0, TAU); g.fill();
    FO[0] = ox + lhx; FO[1] = oy + lhy; FO[2] = ox + rhx; FO[3] = oy + rhy; FO[4] = ox + hx; FO[5] = oy + hy;
  };

  EX.add({
    cat: 'play', id: 'w4dance-metronome', title: 'Stick figure and the silent metronome', aka: 'pose to pose dance, keyframe dancer, visual metronome, overlap and follow-through, beat synced character', tool: 'Canvas 2D + pose keyframes + springs', runs: 'CPU',
    notice: 'A stick figure hits one key pose on every tick of a silent metronome. Each joint moves between poses with an overshoot ease, the forearms and head start a little late (overlap) and then ride on springs (follow-through), and the knees dip on the beat. Tap the stage to change the move.',
    use: 'character animation lessons, loading mascots, rhythm game prototypes',
    params: [
      { key: 'tempo', label: 'Tempo (beats per minute)', min: 60, max: 180, step: 1, value: 112 },
      { key: 'energy', label: 'Energy', min: 0.2, max: 1.5, step: 0.05, value: 1 },
      { key: 'lag', label: 'Overlap lag (beats)', min: 0, max: 0.3, step: 0.01, value: 0.12 },
    ],
    prompt: 'A cream stick figure dancing pose to pose beside a swinging metronome at {tempo} beats per minute, energy {energy}, one key pose per beat with an overshoot ease, forearms and head running {lag} of a beat late with springy follow-through, coral and cyan hand trails, flat vector style on a near-black background.',
    controls: [{ label: 'Next move', fn: L => { if (L.next) L.next(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const tgt = new Float32Array(12), cur = new Float32Array(12), vel = new Float32Array(12);
      const TR = 20, trail = new Float32Array(TR * 4);
      let ti = 0, tn = 0, b = 0, mv = 0, prev = 0, chg = 0, flash = 0, first = true;
      const next = () => { prev = mv; mv = (mv + 1) % MOVES.length; chg = Math.ceil(b); flash = 1; };
      L.next = next;
      stage.addEventListener('pointerdown', next);
      return (t, dt) => {
        const d = Math.min(dt, 0.05), en = L.p.energy;
        b += d * L.p.tempo / 60; flash = Math.max(0, flash - d * 2.5);
        if (b - chg > 16) next();
        pose(tgt, b, en, L.p.lag, mv, prev, chg);
        for (let j = 0; j < 12; j++) {
          if (first || (j !== 2 && j !== 4 && j !== 6)) { cur[j] = tgt[j]; continue; }
          vel[j] += ((tgt[j] - cur[j]) * 260 - vel[j] * 13) * d; cur[j] += vel[j] * d;
        }
        first = false;
        const f = b - Math.floor(b), beat = Math.floor(b) % 4, GY = 300, FX = 270;
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        // Floor and beat ring.
        g.strokeStyle = C.cream; g.globalAlpha = 0.25; g.lineWidth = 2; g.beginPath(); g.moveTo(30, GY); g.lineTo(610, GY); g.stroke();
        g.globalAlpha = 0.35 * (1 - f); g.strokeStyle = C.amber; g.lineWidth = 3;
        g.beginPath(); g.ellipse(FX, GY + 4, 30 + f * 150, 4 + f * 14, 0, 0, TAU); g.stroke();
        // Metronome.
        const MX = 540, ang = 0.5 * Math.cos(Math.PI * b), ax = MX + 124 * Math.sin(ang), ay = 284 - 124 * Math.cos(ang);
        g.globalAlpha = 0.45; g.strokeStyle = C.cream; g.lineWidth = 3; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(MX - 40, GY); g.lineTo(MX + 40, GY); g.lineTo(MX + 13, 150); g.lineTo(MX - 13, 150); g.closePath(); g.stroke();
        g.globalAlpha = 1; g.strokeStyle = C.cream; g.lineWidth = 4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(MX, 284); g.lineTo(ax, ay); g.stroke();
        const tick = (1 - f) * (1 - f) * (1 - f);
        g.fillStyle = C.coral; g.beginPath(); g.arc(MX + 84 * Math.sin(ang), 284 - 84 * Math.cos(ang), 8 + 6 * tick, 0, TAU); g.fill();
        g.fillStyle = C.cream; g.beginPath(); g.arc(MX, 284, 5, 0, TAU); g.fill();
        for (let i = 0; i < 4; i++) {
          const on = i === beat;
          g.globalAlpha = on ? 0.35 + 0.65 * (1 - f) : 0.25; g.fillStyle = on ? (i === 0 ? C.coral : C.amber) : C.cream;
          g.beginPath(); g.arc(MX - 36 + i * 24, 126, on ? 6 + 3 * tick : 5, 0, TAU); g.fill();
        }
        g.globalAlpha = 1;
        // Shadow, figure and hand trails.
        g.fillStyle = C.navy; g.globalAlpha = 0.9; g.beginPath(); g.ellipse(FX + cur[0] * 58, GY + 5, 52 - 14 * Math.max(0, cur[11]), 6, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
        fig(g, FX, GY, 1.45, cur, C.cream, 7);
        trail[ti * 4] = FO[0]; trail[ti * 4 + 1] = FO[1]; trail[ti * 4 + 2] = FO[2]; trail[ti * 4 + 3] = FO[3];
        ti = (ti + 1) % TR; if (tn < TR) tn++;
        g.lineWidth = 4;
        for (let s = 0; s < 2; s++) {
          g.strokeStyle = s ? C.cyan : C.coral;
          for (let i = 1; i < tn; i++) {
            const a = ((ti - 1 - i + 1 + TR * 2) % TR) * 4 + s * 2, c = ((ti - 1 - i + TR * 2) % TR) * 4 + s * 2;
            g.globalAlpha = 0.6 * (1 - i / tn);
            g.beginPath(); g.moveTo(trail[a], trail[a + 1]); g.lineTo(trail[c], trail[c + 1]); g.stroke();
          }
        }
        g.globalAlpha = 1;
        g.fillStyle = C.coral; g.beginPath(); g.arc(FO[0], FO[1], 6, 0, TAU); g.fill();
        g.fillStyle = C.cyan; g.beginPath(); g.arc(FO[2], FO[3], 6, 0, TAU); g.fill();
        g.fillStyle = flash > 0 ? C.amber : C.cream; g.globalAlpha = 0.75 + 0.25 * flash; g.font = '600 22px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText(MOVES[mv].name, 14, 32);
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '15px system-ui, sans-serif'; g.fillText('move ' + (mv + 1) + ' of ' + MOVES.length, 14, 52); g.globalAlpha = 1;
        hint(g, 'tap to change the move');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4dance-canon', title: 'Dance line in canon', aka: 'canon choreography, time offset dancers, follow the leader, staggered animation, ripple dance line', tool: 'Canvas 2D + pose keyframes with a time offset', runs: 'CPU',
    notice: 'A line of stick figures does the same move, but each dancer starts a little later than the one next to the leader, so the move rolls down the line like a wave. All dancers read the same keyframes at their own delayed beat, and the floor tile under each one lights on that beat. Click a dancer to make it the leader and send a new move rippling out from it.',
    use: 'stagger and offset lessons, team or crowd illustrations, playful loaders',
    params: [
      { key: 'count', label: 'Dancers', min: 3, max: 9, step: 1, value: 6 },
      { key: 'offset', label: 'Offset (beats)', min: 0, max: 2, step: 0.05, value: 0.5 },
      { key: 'tempo', label: 'Tempo (beats per minute)', min: 60, max: 180, step: 1, value: 108 },
      { key: 'energy', label: 'Energy', min: 0.2, max: 1.5, step: 0.05, value: 1 },
    ],
    prompt: 'A line of {count} colorful stick figures dancing in canon: the same pose to pose move, each dancer {offset} beats later than its neighbor so the move rolls along the line as a wave, {tempo} beats per minute, energy {energy}, floor tiles lighting on each dancer\'s own beat, flat vector style in coral, amber, cyan, violet and green on a near-black background.',
    controls: [{ label: 'Next move', fn: L => { if (L.next) L.next(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const COL = [C.coral, C.amber, C.cyan, C.violet, C.green];
      const p = new Float32Array(12), del = new Float32Array(9);
      let b = 0, mv = 0, prev = 0, chg = 0, leader = 0, hover = -1, first = true;
      const next = () => { prev = mv; mv = (mv + 1) % MOVES.length; chg = Math.ceil(b); };
      L.next = next;
      const pick = e => { const n = L.p.count | 0, sp = 580 / n; return clamp(Math.floor((at(stage, e)[0] - 30) / sp), 0, n - 1); };
      stage.addEventListener('pointerdown', e => { leader = pick(e); hover = leader; next(); });
      stage.addEventListener('pointermove', e => { hover = pick(e); });
      stage.addEventListener('pointerleave', () => { hover = -1; });
      return (t, dt) => {
        const d = Math.min(dt, 0.05), n = L.p.count | 0, sp = 580 / n, s = Math.min(1.15, sp / 84, (sp * 0.5 + 26) / 78), GY = 292;
        b += d * L.p.tempo / 60;
        if (leader >= n) leader = n - 1;
        if (b - chg > 8 + n * L.p.offset) next();
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        for (let i = 0; i < n; i++) {
          const want = Math.abs(i - leader) * L.p.offset;
          del[i] = first ? want : del[i] + (want - del[i]) * Math.min(1, d * 3);
          const bi = b - del[i], f = bi - Math.floor(bi), x = 30 + sp * (i + 0.5), col = COL[i % COL.length];
          g.globalAlpha = 0.12 + 0.5 * (1 - f) * (1 - f); g.fillStyle = col;
          g.fillRect(x - sp * 0.5 + 3, GY + 4, sp - 6, 10);
          if (i === hover) { g.globalAlpha = 0.5; g.strokeStyle = C.cream; g.lineWidth = 2; g.strokeRect(x - sp * 0.5 + 3, GY + 4, sp - 6, 10); }
          g.globalAlpha = 1;
          pose(p, bi, L.p.energy, 0.1, mv, prev, chg);
          fig(g, x, GY, s, p, col, Math.max(3.5, 5.5 * s));
          if (i === leader) {
            g.fillStyle = C.cream; g.beginPath(); g.moveTo(FO[4] - 8, FO[5] - 14 * s - 20); g.lineTo(FO[4] + 8, FO[5] - 14 * s - 20); g.lineTo(FO[4], FO[5] - 14 * s - 8); g.closePath(); g.fill();
          }
        }
        first = false;
        g.fillStyle = C.cream; g.globalAlpha = 0.8; g.font = '600 22px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText(MOVES[mv].name, 14, 32); g.globalAlpha = 1;
        hint(g, 'click a dancer to make it the leader');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4dance-puppet', title: 'String puppet you dance by the hands', aka: 'marionette, two-bone IK, inverse kinematics arms, drag the hands, puppet on strings', tool: 'Canvas 2D + two-bone inverse kinematics + springs', runs: 'CPU',
    notice: 'A puppet on strings bounces to a beat and waves its arms by itself. Each arm and leg is a two-bone chain solved with the law of cosines: the code only knows where the hand or foot must be and works out the elbow or knee. Drag a hand (or both hands with two fingers) and the body leans, the eyes follow, and the hand swings back on a spring when you let go.',
    use: 'inverse kinematics explainers, mascot rigs, interactive characters',
    params: [
      { key: 'tempo', label: 'Tempo (beats per minute)', min: 50, max: 170, step: 1, value: 100 },
      { key: 'bounce', label: 'Bounce', min: 0, max: 1.5, step: 0.05, value: 0.8 },
      { key: 'arm', label: 'Arm bone length', min: 30, max: 64, step: 1, value: 46 },
      { key: 'loose', label: 'Looseness', min: 0, max: 1, step: 0.05, value: 0.55 },
    ],
    prompt: 'A cream string puppet with a round head, a coral left hand and a cyan right hand, dancing at {tempo} beats per minute with bounce {bounce}, arms and legs posed by two-bone inverse kinematics with arm bones {arm} pixels long, hands swinging on springs with looseness {loose}, thin strings up to a wooden bar, flat vector style on a near-black background.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const hx = [250, 390], hy = [200, 200], vx = [0, 0], vy = [0, 0], gx = [250, 390], gy = [200, 200], hold = [0, 0], gid = [-1, -1], dx = [250, 390], dy = [200, 200];
      const IK = new Float32Array(4), GY = 318, LEG = 54;
      let b = 0, bodyX = 320, lean = 0, ex = 0, ey = 0;
      /** Two-bone IK: writes the middle joint and the reachable end point into IK. */
      const ik = (sx, sy, tx, ty, a, c, sign) => {
        const ddx = tx - sx, ddy = ty - sy, dist = Math.hypot(ddx, ddy) || 1e-4, dd = clamp(dist, Math.abs(a - c) + 0.5, a + c - 0.5);
        const base = Math.atan2(ddy, ddx), A = Math.acos(clamp((a * a + dd * dd - c * c) / (2 * a * dd), -1, 1));
        IK[0] = sx + a * Math.cos(base + sign * A); IK[1] = sy + a * Math.sin(base + sign * A);
        IK[2] = sx + ddx / dist * dd; IK[3] = sy + ddy / dist * dd;
      };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e);
        let k = Math.hypot(dx[0] - x, dy[0] - y) < Math.hypot(dx[1] - x, dy[1] - y) ? 0 : 1;
        if (gid[k] >= 0) k = 1 - k;
        if (gid[k] >= 0) return;
        gid[k] = e.pointerId; gx[k] = x; gy[k] = y;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', e => {
        const [x, y] = at(stage, e);
        for (let k = 0; k < 2; k++) if (gid[k] === e.pointerId) { gx[k] = x; gy[k] = y; }
      });
      const up = e => { for (let k = 0; k < 2; k++) if (gid[k] === e.pointerId) { gid[k] = -1; hold[k] = 0.9; } };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05), bn = L.p.bounce, A = L.p.arm, lo = L.p.loose;
        b += d * L.p.tempo / 60;
        const pulse = Math.pow(0.5 + 0.5 * Math.cos(TAU * b), 2);
        const pull = ((gid[0] >= 0 ? gx[0] - 320 : 0) + (gid[1] >= 0 ? gx[1] - 320 : 0)) * 0.14;
        bodyX += (320 + Math.sin(b * Math.PI * 0.5) * 16 * bn + clamp(pull, -38, 38) - bodyX) * Math.min(1, d * 8);
        const hipY = GY - 94 + pulse * 16 * bn;
        const wantLean = clamp((bodyX - 320) / 160 + ((hx[0] + hx[1]) * 0.5 - bodyX) / 380, -0.45, 0.45);
        lean += (wantLean - lean) * Math.min(1, d * 8);
        const nx = bodyX + 72 * Math.sin(lean), ny = hipY - 72 * Math.cos(lean), qx = Math.cos(lean) * 20, qy = Math.sin(lean) * 20;
        const kk = 420 - 350 * lo, cc = 2 * Math.sqrt(kk) * (0.9 - 0.68 * lo);
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.strokeStyle = C.cream; g.globalAlpha = 0.25; g.lineWidth = 2; g.beginPath(); g.moveTo(60, GY); g.lineTo(580, GY); g.stroke();
        g.fillStyle = C.navy; g.globalAlpha = 0.9; g.beginPath(); g.ellipse(bodyX, GY + 6, 70 - pulse * 8 * bn, 7, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
        // Hands: grabbed, held for a moment after release, or dancing by themselves. The spring gives the follow-through.
        for (let k = 0; k < 2; k++) {
          const sg = k ? 1 : -1, sx = nx + sg * qx, sy = ny + sg * qy;
          let tx = gx[k], ty = gy[k];
          if (gid[k] < 0) {
            if (hold[k] > 0) hold[k] -= d;
            else {
              const ph = Math.PI * b + k * Math.PI;
              tx = sx + sg * A * (1.15 + 0.35 * Math.cos(ph * 2)); ty = sy - A * 0.25 - A * (0.3 + 0.8 * bn) * Math.sin(ph);
              gx[k] = tx; gy[k] = ty;
            }
          }
          vx[k] += ((tx - hx[k]) * kk - vx[k] * cc) * d; vy[k] += ((ty - hy[k]) * kk - vy[k] * cc) * d;
          hx[k] += vx[k] * d; hy[k] += vy[k] * d;
          ik(sx, sy, hx[k], hy[k], A, A, sg);
          dx[k] = IK[2]; dy[k] = IK[3];
          // String from the bar to the hand.
          g.strokeStyle = C.cream; g.globalAlpha = 0.22; g.lineWidth = 1.5; g.beginPath(); g.moveTo(dx[k], 16); g.lineTo(dx[k], dy[k]); g.stroke();
          g.globalAlpha = 1; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
          g.beginPath(); g.moveTo(sx, sy); g.lineTo(IK[0], IK[1]); g.lineTo(dx[k], dy[k]); g.stroke();
          // Leg: the foot stays on the floor and the knee is solved.
          const fx = 320 + sg * 30, px = bodyX + sg * 11;
          ik(px, hipY, fx, GY, LEG, LEG, -sg);
          g.beginPath(); g.moveTo(px, hipY); g.lineTo(IK[0], IK[1]); g.lineTo(IK[2], IK[3]); g.lineTo(IK[2] + sg * 13, IK[3]); g.stroke();
        }
        // Torso, shoulders and hips.
        g.strokeStyle = C.cream; g.lineWidth = 8;
        g.beginPath(); g.moveTo(bodyX - 11, hipY); g.lineTo(bodyX + 11, hipY); g.moveTo(bodyX, hipY); g.lineTo(nx, ny); g.moveTo(nx - qx, ny - qy); g.lineTo(nx + qx, ny + qy); g.stroke();
        // Head with eyes that follow the grabbed hand.
        const hdx = nx + 27 * Math.sin(lean * 1.5), hdy = ny - 27 * Math.cos(lean * 1.5);
        const fk = gid[0] >= 0 ? 0 : gid[1] >= 0 ? 1 : dy[0] < dy[1] ? 0 : 1, lx = dx[fk] - hdx, ly = dy[fk] - hdy, ll = Math.hypot(lx, ly) || 1;
        ex += (lx / ll * 4.5 - ex) * Math.min(1, d * 10); ey += (ly / ll * 4.5 - ey) * Math.min(1, d * 10);
        g.globalAlpha = 0.22; g.lineWidth = 1.5; g.beginPath(); g.moveTo(hdx, 16); g.lineTo(hdx, hdy - 18); g.stroke(); g.globalAlpha = 1;
        g.fillStyle = C.cream; g.beginPath(); g.arc(hdx, hdy, 18, 0, TAU); g.fill();
        g.fillStyle = C.bg; g.beginPath(); g.arc(hdx - 6.5 + ex, hdy - 2 + ey, 3, 0, TAU); g.arc(hdx + 6.5 + ex, hdy - 2 + ey, 3, 0, TAU); g.fill();
        g.strokeStyle = C.bg; g.lineWidth = 2.2; g.beginPath(); g.arc(hdx + ex * 0.6, hdy + 4 + ey * 0.5, 6, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
        // Wooden bar and hands.
        const x0 = Math.min(dx[0], dx[1], hdx) - 14, x1 = Math.max(dx[0], dx[1], hdx) + 14;
        g.strokeStyle = C.amber; g.globalAlpha = 0.8; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, 16); g.lineTo(x1, 16); g.stroke(); g.globalAlpha = 1;
        for (let k = 0; k < 2; k++) {
          g.fillStyle = k ? C.cyan : C.coral; g.beginPath(); g.arc(dx[k], dy[k], 10, 0, TAU); g.fill();
          g.strokeStyle = k ? C.cyan : C.coral; g.lineWidth = 2; g.globalAlpha = gid[k] >= 0 ? 0.9 : 0.25 + 0.25 * pulse;
          g.beginPath(); g.arc(dx[k], dy[k], gid[k] >= 0 ? 17 : 15 + 3 * pulse, 0, TAU); g.stroke(); g.globalAlpha = 1;
        }
        hint(g, 'drag the hands');
      };
    },
  });
})();
