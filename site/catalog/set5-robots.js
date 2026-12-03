/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground robot toys: a FABRIK arm that stacks blocks you can steal, and a self-balancing robot with live PID gains you push (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  const rnd = EX.rng(4242);
  /** Maps a pointer event to stage pixels. @returns {number[]} */
  const at = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, s) => { g.globalAlpha = 0.5; g.fillStyle = C.cream; g.font = '17px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, 14, H - 12); g.globalAlpha = 1; };

  EX.add({
    cat: 'play', id: 'w4robot-stacker-arm', title: 'Robot arm that stacks blocks', aka: 'FABRIK inverse kinematics arm, pick and place robot, block stacker, claw arm toy, gripper reach',
    tool: 'Canvas 2D + FABRIK inverse kinematics', runs: 'CPU',
    notice: 'A three joint robot arm keeps picking up blocks and stacking them on its pad, then moves the pad and starts again. Each frame FABRIK solves the shoulder and elbow so the wrist hangs above the target, and the gripper link stays vertical. Drag a block away (even out of its claw) and throw it, or click empty floor to move the pad.',
    use: 'robotics explainers, IK demos, playful loading screens',
    params: [
      { key: 'speed', label: 'Arm speed', min: 80, max: 900, step: 10, value: 320, unit: 'px/s' },
      { key: 'reach', label: 'Arm reach', min: 0.7, max: 1.3, step: 0.01, value: 1 },
      { key: 'blocks', label: 'Blocks', min: 2, max: 7, step: 1, value: 4 },
      { key: 'grav', label: 'Gravity', min: 200, max: 2000, step: 50, value: 1000 },
    ],
    prompt: 'A three joint robot arm on a dark floor solving FABRIK inverse kinematics, picking up {blocks} colored blocks with a claw and stacking them on a pad, arm speed {speed} px per second, reach scale {reach}, block gravity {grav}, flat vector style in cream, cyan, amber and coral on a near-black background.',
    controls: [{ label: 'Scatter blocks', fn: L => { if (L.scatter) L.scatter(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const FLOOR = 330, BS = 30, MB = 7, BX = 320, BY = 300;
      const cols = [C.coral, C.amber, C.cyan, C.violet, C.green, C.cream, C.coral];
      const bx = new Float32Array(MB), by = new Float32Array(MB), bvx = new Float32Array(MB), bvy = new Float32Array(MB);
      const jx = new Float32Array(3), jy = new Float32Array(3);
      let nb = 0, padX = 520, tipX = 320, tipY = 150, held = -1, target = -1, state = 0, wait = 0, grip = 0;
      let drag = -1, mx = 0, my = 0, time = 0;
      const scatter = () => {
        nb = L.p.blocks | 0; held = -1; target = -1; state = 0;
        for (let i = 0; i < nb; i++) { bx[i] = dropX(); by[i] = 40 + rnd() * 120; bvx[i] = 0; bvy[i] = 0; }
      };
      // Reach checks use the gripper tip goal; the wrist sits 46 px above it.
      const maxR = () => 280 * L.p.reach - 2;
      const padRange = () => Math.sqrt(Math.max(0, maxR() * maxR() - 86 * 86)) - 6;
      const dropX = () => BX + (rnd() < 0.5 ? -1 : 1) * (55 + rnd() * (padRange() - 60));
      L.scatter = scatter;
      scatter();
      jx[0] = BX; jy[0] = BY; jx[1] = BX; jy[1] = BY - 100; jx[2] = BX + 60; jy[2] = BY - 150;
      // Top surface y below x for block i (floor or the highest other block it overlaps).
      const support = (i) => {
        let s = FLOOR;
        for (let k = 0; k < nb; k++) if (k !== i && k !== held && k !== drag && Math.abs(bx[k] - bx[i]) < BS - 2 && by[k] > by[i] - 1 && by[k] - BS < s) s = by[k] - BS;
        return s;
      };
      const onPad = (i) => Math.abs(bx[i] - padX) < 12 && Math.abs(bvy[i]) < 1;
      const canReach = (x, y) => Math.hypot(x - BX, y - 46 - BY) < maxR() - 1;
      const covered = (i) => { for (let k = 0; k < nb; k++) if (k !== i && k !== held && k !== drag && Math.abs(bx[k] - bx[i]) < BS - 2 && by[k] < by[i] - 1) return true; return false; };
      const grabbable = (i) => !covered(i) && canReach(bx[i], by[i] - BS - 2) && canReach(bx[i], by[i] - BS - 42);
      const clampPad = (x) => { const r = padRange(); x = Math.max(BX - r, Math.min(BX + r, x)); if (Math.abs(x - BX) < 60) x = BX + (x < BX ? -60 : 60); return x; };
      const padSide = (s) => BX + s * Math.max(70, Math.min(200, Math.sqrt(Math.max(0, maxR() * maxR() - 176 * 176)) - 12));
      const pickBlock = () => {
        let best = -1, bd = 1e9;
        for (let i = 0; i < nb; i++) {
          if (i === drag || onPad(i) || !grabbable(i)) continue;
          const d = Math.abs(bx[i] - BX) + Math.abs(by[i] - FLOOR) * 0.5;
          if (d < bd) { bd = d; best = i; }
        }
        return best;
      };
      const stackTop = () => { let s = FLOOR; for (let i = 0; i < nb; i++) if (i !== held && Math.abs(bx[i] - padX) < BS && by[i] - BS < s) s = by[i] - BS; return s; };
      const hitBlock = (x, y) => { for (let i = nb - 1; i >= 0; i--) if (x > bx[i] - BS / 2 - 4 && x < bx[i] + BS / 2 + 4 && y > by[i] - BS - 4 && y < by[i] + 4) return i; return -1; };
      stage.addEventListener('pointerdown', e => {
        const [x, y] = at(stage, e); mx = x; my = y;
        stage.setPointerCapture(e.pointerId);
        const i = hitBlock(x, y);
        if (i >= 0) { drag = i; if (held === i) { held = -1; state = 0; } if (target === i) target = -1; }
        else { padX = clampPad(x); if (state === 2) state = 1; }
      });
      stage.addEventListener('pointermove', e => { const [x, y] = at(stage, e); mx = x; my = y; });
      const up = () => { if (drag >= 0) { bvx[drag] = Math.max(-900, Math.min(900, bvx[drag])); bvy[drag] = Math.max(-900, Math.min(900, bvy[drag])); } drag = -1; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);

      const fabrik = (tx, ty, l1, l2) => {
        const dx = tx - BX, dy = ty - BY, dist = Math.hypot(dx, dy);
        if (dist >= l1 + l2 - 0.5) { const ux = dx / dist, uy = dy / dist; jx[1] = BX + ux * l1; jy[1] = BY + uy * l1; jx[2] = BX + ux * (l1 + l2); jy[2] = BY + uy * (l1 + l2); return; }
        jx[1] = (BX + tx) * 0.5; jy[1] = Math.min(BY, ty) - l1; // seed above so FABRIK settles elbow-up
        for (let it = 0; it < 12; it++) {
          jx[2] = tx; jy[2] = ty;
          let ax = jx[1] - jx[2], ay = jy[1] - jy[2], m = Math.hypot(ax, ay) || 1;
          jx[1] = jx[2] + ax / m * l2; jy[1] = jy[2] + ay / m * l2;
          ax = jx[1] - BX; ay = jy[1] - BY; m = Math.hypot(ax, ay) || 1;
          jx[1] = BX + ax / m * l1; jy[1] = BY + ay / m * l1;
          ax = jx[2] - jx[1]; ay = jy[2] - jy[1]; m = Math.hypot(ax, ay) || 1;
          jx[2] = jx[1] + ax / m * l2; jy[2] = jy[1] + ay / m * l2;
          if (Math.hypot(jx[2] - tx, jy[2] - ty) < 0.3) break;
        }
        if (jy[1] > BY - 10) { jy[1] = BY - 10; } // keep the elbow up
      };

      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        if ((L.p.blocks | 0) !== nb) scatter();
        const rs = L.p.reach, l1 = 150 * rs, l2 = 130 * rs, l3 = 46;
        // Blocks: drag or fall.
        for (let i = 0; i < nb; i++) {
          if (i === held) continue;
          if (i === drag) {
            const nx = mx, ny = my + BS / 2;
            bvx[i] = (nx - bx[i]) / Math.max(d, 1e-3); bvy[i] = (ny - by[i]) / Math.max(d, 1e-3);
            bx[i] = nx; by[i] = ny; continue;
          }
          bvy[i] += L.p.grav * d; bvx[i] *= Math.pow(0.6, d);
          bx[i] += bvx[i] * d; by[i] += bvy[i] * d;
          if (bx[i] < BS / 2) { bx[i] = BS / 2; bvx[i] = -bvx[i] * 0.5; }
          if (bx[i] > W - BS / 2) { bx[i] = W - BS / 2; bvx[i] = -bvx[i] * 0.5; }
          if (by[i] < BS) { by[i] = BS; bvy[i] = Math.abs(bvy[i]) * 0.4; }
          const s = support(i);
          if (by[i] >= s && bvy[i] >= 0) { by[i] = s; bvy[i] = bvy[i] > 200 ? -bvy[i] * 0.25 : 0; bvx[i] *= 0.8; }
        }
        // Arm brain.
        let gx = BX + 90 * Math.cos(time * 0.8), gy = 150 + 30 * Math.sin(time * 1.3);
        if (wait > 0) wait -= d;
        padX = clampPad(padX);
        if (state === 0) {
          grip = Math.max(0, grip - d * 4);
          if (target < 0 || target === drag || onPad(target) || !grabbable(target)) target = pickBlock();
          if (target < 0 && wait <= 0) {
            // A block out of reach drops back in from the sky; with none left, the arm moves the pad and restacks.
            let lost = -1;
            for (let i = 0; i < nb; i++) if (i !== drag && i !== held && !onPad(i) && Math.abs(bvy[i]) < 1) lost = i;
            if (lost >= 0) { bx[lost] = dropX(); by[lost] = BS; bvx[lost] = 0; bvy[lost] = 0; wait = 0.6; }
            else { padX = padSide(padX > BX ? -1 : 1); wait = 1.2; }
          }
          if (target >= 0 && wait <= 0) {
            gx = bx[target]; gy = by[target] - BS - 2;
            if (Math.abs(tipX - gx) > 6 || Math.abs(tipY - gy) > 40) gy -= 40;
            if (Math.hypot(tipX - gx, tipY - gy) < 4) { state = 1; held = target; wait = 0.2; }
          }
        } else if (state === 1) {
          grip = Math.min(1, grip + d * 5);
          // Stack too tall to reach: start a new stack on the other side.
          if (!canReach(padX, stackTop() - BS - 40)) padX = padSide(padX > BX ? -1 : 1);
          const top = stackTop();
          gx = padX; gy = top - BS - 40;
          if (Math.hypot(tipX - gx, tipY - gy) < 3) { gy = top - BS - 6; state = 2; }
        } else {
          const top = stackTop(); gx = padX; gy = top - BS - 6;
          if (!canReach(gx, gy)) { held = -1; target = -1; state = 0; wait = 0.35; }
          else if (Math.hypot(tipX - gx, tipY - gy) < 3) { held = -1; target = -1; state = 0; wait = 0.35; }
        }
        // Stay inside reach.
        let ddx = gx - BX, ddy = gy - l3 - BY; const rr = Math.hypot(ddx, ddy), maxr = l1 + l2 - 2;
        if (rr > maxr) { gx = BX + ddx / rr * maxr; gy = BY + ddy / rr * maxr + l3; }
        ddx = gx - tipX; ddy = gy - tipY;
        const dist = Math.hypot(ddx, ddy), step = L.p.speed * d;
        if (dist > step) { tipX += ddx / dist * step; tipY += ddy / dist * step; } else { tipX = gx; tipY = gy; }
        fabrik(tipX, tipY - l3, l1, l2);
        if (held >= 0) { bx[held] = jx[2]; by[held] = jy[2] + l3 + BS; bvx[held] = 0; bvy[held] = 0; }
        if (state === 1 && held < 0) state = 0;

        // Draw.
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, FLOOR, W, H - FLOOR);
        g.fillStyle = C.green; g.globalAlpha = 0.6; g.fillRect(padX - 26, FLOOR - 4, 52, 6); g.globalAlpha = 1;
        for (let i = 0; i < nb; i++) {
          g.fillStyle = cols[i]; g.fillRect(bx[i] - BS / 2, by[i] - BS, BS, BS);
          g.strokeStyle = C.bg; g.lineWidth = 2; g.strokeRect(bx[i] - BS / 2 + 4, by[i] - BS + 4, BS - 8, BS - 8);
        }
        // Base.
        g.fillStyle = C.navy; g.beginPath(); g.moveTo(BX - 40, FLOOR); g.lineTo(BX - 24, BY - 6); g.lineTo(BX + 24, BY - 6); g.lineTo(BX + 40, FLOOR); g.fill();
        g.lineCap = 'round';
        g.strokeStyle = C.cream; g.lineWidth = 16; g.beginPath(); g.moveTo(BX, BY); g.lineTo(jx[1], jy[1]); g.stroke();
        g.strokeStyle = C.amber; g.lineWidth = 12; g.beginPath(); g.moveTo(jx[1], jy[1]); g.lineTo(jx[2], jy[2]); g.stroke();
        g.strokeStyle = C.cyan; g.lineWidth = 7; g.beginPath(); g.moveTo(jx[2], jy[2]); g.lineTo(jx[2], jy[2] + l3 - 8); g.stroke();
        // Gripper fingers.
        const open = BS / 2 + 8 - grip * 8, fy = jy[2] + l3 - 10;
        g.lineWidth = 5; g.beginPath();
        g.moveTo(jx[2] - open, fy); g.lineTo(jx[2] + open, fy);
        g.moveTo(jx[2] - open, fy); g.lineTo(jx[2] - open + 2, fy + 18);
        g.moveTo(jx[2] + open, fy); g.lineTo(jx[2] + open - 2, fy + 18); g.stroke();
        for (let k = 0; k < 3; k++) { g.fillStyle = C.bg; g.beginPath(); g.arc(jx[k], jy[k], 7, 0, 6.283); g.fill(); g.strokeStyle = C.coral; g.lineWidth = 3; g.stroke(); }
        // FABRIK target marker.
        g.strokeStyle = C.coral; g.globalAlpha = 0.5; g.lineWidth = 1.5; g.beginPath(); g.arc(gx, gy, 6 + 2 * Math.sin(time * 6), 0, 6.283); g.stroke(); g.globalAlpha = 1;
        hint(g, 'drag a block away, click the floor to move the pad');
      };
    },
  });

  EX.add({
    cat: 'play', id: 'w4robot-balance-bot', title: 'Self-balancing robot you can shove', aka: 'inverted pendulum on wheels, PID balance controller, segway robot, cart pole control, tune the gains',
    tool: 'Canvas 2D + PID control', runs: 'CPU',
    notice: 'A tall robot balances on two wheels and wanders to a new spot every few seconds, while a strip at the top plots its tilt. A PID controller turns the lean angle and its rate into wheel acceleration, and an outer loop leans it on purpose to drive to its goal. Click to shove it away from the pointer, or drag its head to pull it, then turn the gains down and watch it wobble or fall.',
    use: 'control theory explainers, robotics lessons, tuning toy for students',
    params: [
      { key: 'kp', label: 'P gain', min: 0, max: 80, step: 1, value: 40 },
      { key: 'kd', label: 'D gain', min: 0, max: 20, step: 0.5, value: 9 },
      { key: 'ki', label: 'I gain', min: 0, max: 20, step: 0.5, value: 2 },
      { key: 'height', label: 'Body height', min: 0.5, max: 1.6, step: 0.05, value: 1, unit: 'm' },
    ],
    prompt: 'A cute two wheeled self-balancing robot with a tall body and round head on a dark floor, PID controller with P gain {kp}, D gain {kd}, I gain {ki}, body height {height} meters, it gets shoved and recovers with a wobble, a live tilt graph at the top, flat vector style in cream, cyan, amber and coral on a near-black background.',
    controls: [{ label: 'Shove it', fn: L => { if (L.shove) L.shove(); } }],
    setup(stage, L) {
      const g = stage.getContext('2d');
      stage.style.touchAction = 'none';
      const S = 100, GY = 318, GR = 9.8, WR = 22, NH = 240;
      const hist = new Float32Array(NH);
      let x = 0, v = 0, th = 0.05, w = 0, ie = 0, xt = 0, fallen = 0, hi = 0, hacc = 0, wheelA = 0, nextGoal = 3, time = 0, flash = 0;
      let pull = false, mx = 0, my = 0;
      const reset = () => { x = 0; v = 0; th = 0.04; w = 0; ie = 0; fallen = 0; };
      L.shove = () => { w += (rnd() < 0.5 ? -1 : 1) * 2.2; flash = 0.3; };
      const headPos = () => { const l = L.p.height; return [W / 2 + x * S + Math.sin(th) * l * S, GY - WR - Math.cos(th) * l * S]; };
      stage.addEventListener('pointerdown', e => {
        const [px, py] = at(stage, e); mx = px; my = py;
        stage.setPointerCapture(e.pointerId);
        if (fallen > 0) { reset(); return; }
        const [hx, hy] = headPos();
        if (Math.hypot(px - hx, py - hy) < 50) pull = true;
        else { w += (px < hx ? 1 : -1) * 2.4 / L.p.height; flash = 0.3; }
      });
      stage.addEventListener('pointermove', e => { const [px, py] = at(stage, e); mx = px; my = py; });
      const up = () => { pull = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return (t, dt) => {
        const d = Math.min(dt, 0.05); time += d;
        const l = L.p.height;
        if (time > nextGoal) { xt = (rnd() * 2 - 1) * 2; nextGoal = time + 3 + rnd() * 2; }
        if (fallen > 0) { fallen += d; if (fallen > 2.5) reset(); }
        const n = 8, h = d / n;
        for (let s = 0; s < n; s++) {
          let a = 0;
          if (fallen === 0) {
            const thd = Math.max(-0.2, Math.min(0.2, 0.04 * (xt - x) - 0.08 * v));
            const e = th - thd;
            ie = Math.max(-0.5, Math.min(0.5, ie + e * h));
            a = (L.p.kp * e + L.p.kd * w + L.p.ki * ie) * 1.0;
            a = Math.max(-40, Math.min(40, a));
          } else a = -v * 4;
          let ext = 0;
          if (pull && fallen === 0) { const [hx] = headPos(); ext = Math.max(-30, Math.min(30, (mx - hx) / S * 25)); }
          v += a * h; x += v * h;
          if (x < -2.9) { x = -2.9; v = Math.abs(v) * 0.3; }
          if (x > 2.9) { x = 2.9; v = -Math.abs(v) * 0.3; }
          if (fallen === 0 || Math.abs(th) < 1.5) {
            w += ((GR * Math.sin(th) - a * Math.cos(th)) / l + ext * Math.cos(th) / l) * h;
            w *= 1 - 0.2 * h;
            th += w * h;
          }
          if (Math.abs(th) > 1.0 && fallen === 0) { fallen = 0.001; pull = false; }
          if (Math.abs(th) > 1.5) { th = Math.sign(th) * 1.5; w = 0; }
        }
        wheelA += v * d * S / WR;
        hacc += d; if (hacc > 1 / 30) { hacc = 0; hist[hi] = th; hi = (hi + 1) % NH; }
        if (flash > 0) flash -= d;

        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(0, GY, W, H - GY);
        // Tilt graph.
        const gx0 = 200, gy0 = 34, gw = 420;
        g.strokeStyle = C.cream; g.globalAlpha = 0.2; g.lineWidth = 1; g.beginPath(); g.moveTo(gx0, gy0); g.lineTo(gx0 + gw, gy0); g.stroke(); g.globalAlpha = 1;
        g.strokeStyle = C.cyan; g.lineWidth = 2; g.beginPath();
        for (let k = 0; k < NH; k++) { const v2 = hist[(hi + k) % NH]; const yy = gy0 - Math.max(-1, Math.min(1, v2 * 2)) * 22; if (k) g.lineTo(gx0 + k * gw / NH, yy); else g.moveTo(gx0, yy); }
        g.stroke();
        g.fillStyle = C.cream; g.globalAlpha = 0.6; g.font = '17px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
        g.fillText('tilt ' + (th * 57.3).toFixed(1) + ' deg', 14, gy0); g.globalAlpha = 1;
        // Goal flag.
        const fx = W / 2 + xt * S;
        g.strokeStyle = C.green; g.lineWidth = 2; g.beginPath(); g.moveTo(fx, GY); g.lineTo(fx, GY - 30); g.stroke();
        g.fillStyle = C.green; g.beginPath(); g.moveTo(fx, GY - 30); g.lineTo(fx + 14, GY - 25); g.lineTo(fx, GY - 20); g.fill();
        // Robot.
        const cx = W / 2 + x * S, cy = GY - WR;
        const [hx, hy] = headPos();
        if (pull) { g.strokeStyle = C.coral; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(hx, hy); g.lineTo(mx, my); g.stroke(); g.setLineDash([]); }
        g.lineCap = 'round';
        g.strokeStyle = fallen > 0 ? C.coral : C.cream; g.lineWidth = 18; g.beginPath(); g.moveTo(cx, cy); g.lineTo(hx, hy); g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.arc(hx, hy, 22, 0, 6.283); g.fill();
        const ex = Math.cos(th), ey = Math.sin(th), look = Math.max(-1, Math.min(1, v * 0.5));
        g.fillStyle = C.bg;
        for (const sd of [-1, 1]) {
          const ox = hx + ex * sd * 8 + look * 4, oy = hy + ey * sd * 8;
          if (fallen > 0) { g.strokeStyle = C.bg; g.lineWidth = 2.5; g.beginPath(); g.moveTo(ox - 4, oy - 4); g.lineTo(ox + 4, oy + 4); g.moveTo(ox + 4, oy - 4); g.lineTo(ox - 4, oy + 4); g.stroke(); }
          else { g.beginPath(); g.arc(ox, oy, flash > 0 ? 5 : 3.5, 0, 6.283); g.fill(); }
        }
        g.fillStyle = C.navy; g.beginPath(); g.arc(cx, cy, WR, 0, 6.283); g.fill();
        g.strokeStyle = C.cyan; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, WR - 2, 0, 6.283); g.stroke();
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(wheelA) * (WR - 3), cy + Math.sin(wheelA) * (WR - 3)); g.stroke();
        if (fallen > 0) { g.fillStyle = C.coral; g.font = '18px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('fell over, click to stand it up', W / 2, 90); }
        hint(g, 'click to shove, drag the head to pull');
      };
    },
  });
})();
