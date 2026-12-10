/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground: motion illusions that trick the eye, each with a drag or a toggle that shows the trick (Canvas 2D, CPU).
(function () {
  const { C } = EX;
  const W = 640, H = 360;
  /** Pointer position in stage design pixels. @returns {number[]} */
  const pt = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const hint = (g, txt, x, y, align) => { g.globalAlpha = 0.6; g.fillStyle = C.cream; g.font = '17px system-ui, sans-serif'; g.textAlign = align || 'left'; g.fillText(txt, x, y); g.globalAlpha = 1; g.textAlign = 'left'; };
  /** The control button with this label on the card that holds el. @returns {HTMLButtonElement | null} */
  const btn = (el, label) => {
    const card = el.closest('.ex'); let hit = null;
    if (card) card.querySelectorAll('.ctl button').forEach(b => { if (b.textContent === label) hit = b; });
    return hit;
  };
  // state follows the highlighted buttons, so Replay keeps what the buttons show
  const isOn = (el, label) => { const b = btn(el, label); return !!b && b.classList.contains('on'); };

  // ---------- 1. Wagon wheel stroboscope ----------
  EX.add({
    cat: 'play', id: 'illus-wagon', title: 'Wagon wheel stroboscope', aka: 'wagon wheel effect, stroboscopic effect, temporal aliasing, backwards spinning wheel, helicopter blades on camera',
    tool: 'Canvas 2D + sampled time', runs: 'CPU',
    notice: 'The left wheel is what your eye sees; the right wheel is the same wheel filmed by a camera that takes a set number of still frames each second. When the spokes move almost one spoke gap between two frames, the camera cannot tell this from a small step backwards, so the wheel seems to stop or spin the wrong way. Drag either wheel to spin it, and press Mark one spoke to see the true rotation.',
    use: 'explaining frame rates and aliasing, car and helicopter shots, motion blur and shutter angle lessons',
    params: [
      { key: 'fps', label: 'Camera frame rate', min: 6, max: 30, step: 1, value: 24, unit: ' fps' },
      { key: 'shutter', label: 'Shutter open', min: 0.02, max: 1, step: 0.02, value: 0.1 },
      { key: 'spokes', label: 'Spokes', min: 3, max: 12, step: 1, value: 8 },
    ],
    prompt: 'Split-screen explainer of the wagon wheel effect: a spoked wheel with {spokes} spokes spins smoothly on the left, and on the right the same wheel is filmed at {fps} with the shutter open for {shutter} of each frame, so it seems to stop and spin backwards as it speeds up, cream line art on a dark background with live speed readouts.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const st = { mark: isOn(stage, 'Mark one spoke') };
      const WX = [165, 475], WY = 190, R = 118;
      let th = 0, w = 0, auto = true, autoT = 0, idle = 0, drag = -1, lastA = 0, lastT = 0, dragW = 0;
      let camK = -1, camTh = 0, camW = 0;
      const ang = (x, y, i) => Math.atan2(y - WY, x - WX[i]);
      stage.onpointerdown = e => {
        const [x, y] = pt(stage, e);
        const i = Math.hypot(x - WX[0], y - WY) < Math.hypot(x - WX[1], y - WY) ? 0 : 1;
        drag = i; lastA = ang(x, y, i); lastT = performance.now(); dragW = 0; auto = false;
        stage.setPointerCapture(e.pointerId);
      };
      stage.onpointermove = e => {
        if (drag < 0) return;
        const [x, y] = pt(stage, e), a = ang(x, y, drag), now = performance.now();
        let da = a - lastA; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
        const dts = Math.max(1, now - lastT) / 1000;
        th += da; dragW = EX.lerp(dragW, da / dts / (2 * Math.PI), 0.5); lastA = a; lastT = now;
      };
      stage.onpointerup = stage.onpointercancel = () => { if (drag >= 0) { w = Math.max(-20, Math.min(40, dragW)); drag = -1; } };
      L.state = st;
      /** Draws a wheel at angle a, smeared over span radians. */
      const wheel = (cx, a, span, n, mark, samples) => {
        g.strokeStyle = C.cream; g.lineWidth = 4; g.globalAlpha = 1;
        g.beginPath(); g.arc(cx, WY, R, 0, 7); g.stroke();
        g.beginPath(); g.arc(cx, WY, R - 9, 0, 7); g.lineWidth = 1.5; g.stroke();
        g.lineCap = 'round';
        for (let s = 0; s < samples; s++) {
          const b = a + span * (samples > 1 ? s / (samples - 1) : 0);
          g.globalAlpha = samples > 1 ? Math.min(1, 2.2 / samples) : 1;
          for (let k = 0; k < n; k++) {
            const q = b + k * 2 * Math.PI / n;
            g.strokeStyle = mark && k === 0 ? C.coral : C.cream; g.lineWidth = mark && k === 0 ? 7 : 5;
            g.beginPath(); g.moveTo(cx + Math.cos(q) * 16, WY + Math.sin(q) * 16); g.lineTo(cx + Math.cos(q) * (R - 9), WY + Math.sin(q) * (R - 9)); g.stroke();
          }
        }
        g.globalAlpha = 1;
        g.fillStyle = C.amber; g.beginPath(); g.arc(cx, WY, 14, 0, 7); g.fill();
      };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), n = L.p.spokes | 0, fps = L.p.fps;
        // a wheel left at rest starts its slow speed-up again after a moment
        if (!auto && drag < 0 && Math.abs(w) < 0.2) { idle += d; if (idle > 1.5) { auto = true; autoT = 0; } } else idle = 0;
        if (auto) { autoT += d; w = 6 * (0.5 - 0.5 * Math.cos(autoT * 0.35)); }
        if (drag < 0) th += w * 2 * Math.PI * d;
        const wNow = drag >= 0 ? dragW : w;
        // camera: one still per 1/fps s, taken at the exact frame time
        const k = Math.floor(t * fps);
        if (k !== camK) { camK = k; camTh = th - wNow * 2 * Math.PI * (t - k / fps); camW = wNow; }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.fillStyle = C.navy; g.fillRect(W / 2, 0, W / 2, H);
        // the eye blurs over one display frame, so the left wheel does not alias on the screen itself
        const eye = wNow * 2 * Math.PI * d;
        wheel(WX[0], th - eye, eye, n, st.mark, Math.min(14, 1 + Math.ceil(Math.abs(eye) * 30)));
        const span = camW * 2 * Math.PI * L.p.shutter / fps;
        wheel(WX[1], camTh, span, n, st.mark, Math.min(14, 1 + Math.ceil(Math.abs(span) * 30)));
        // apparent speed: the step per frame, folded into one spoke gap
        const gap = 2 * Math.PI / n;
        let step = (camW * 2 * Math.PI / fps) % gap; if (step > gap / 2) step -= gap; if (step < -gap / 2) step += gap;
        const seen = step * fps / (2 * Math.PI);
        g.font = 'bold 19px system-ui, sans-serif'; g.textAlign = 'center';
        g.fillStyle = C.cyan; g.fillText('your eye: ' + wNow.toFixed(1) + ' rev/s', WX[0], 34);
        g.fillStyle = Math.abs(seen) < 0.05 ? C.green : (seen * camW < 0 ? C.coral : C.amber);
        g.fillText('camera ' + fps + ' fps: looks like ' + seen.toFixed(1), WX[1], 34);
        g.textAlign = 'left';
        hint(g, auto ? 'speeding up and slowing down; drag a wheel to spin it' : 'drag a wheel to spin it', 12, H - 10);
      };
    },
    controls: [
      { label: 'All spokes alike', on: true, fn: L => { L.state.mark = false; } },
      { label: 'Mark one spoke', fn: L => { L.state.mark = true; } },
    ],
  });

  // ---------- 2. Stepping feet ----------
  EX.add({
    cat: 'play', id: 'illus-feet', title: 'Stepping feet', aka: 'stepping feet illusion, Anstis footsteps, contrast-dependent speed, stop-and-go blocks',
    tool: 'Canvas 2D', runs: 'CPU',
    notice: 'Two blocks glide at exactly the same steady speed, yet over the stripes they seem to take turns stepping, like two feet. Your eye judges speed from the contrast at the front and back edges: when an edge almost matches the stripe under it, the block seems to slow down, and the light and dark blocks lose their edges on different stripes. Drag across the stage to wipe the stripes away and watch the blocks move smoothly.',
    use: 'perception explainers, teaching contrast and edges, hypnotic loops for title cards',
    params: [
      { key: 'stripe', label: 'Stripe width', min: 6, max: 40, step: 1, value: 16, unit: ' px' },
      { key: 'speed', label: 'Block speed', min: 10, max: 160, step: 5, value: 50, unit: ' px/s' },
      { key: 'contrast', label: 'Stripe contrast', min: 0, max: 1, step: 0.05, value: 1 },
    ],
    prompt: 'The stepping feet illusion: a light amber block and a dark navy block glide side by side at {speed} over vertical stripes {stripe} wide at contrast {contrast}, so they seem to step in turns, then a wipe removes the stripes and they move smoothly, flat graphic style.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const st = { hide: isOn(stage, 'Hide stripes') };
      L.state = st;
      let x = 0, wipe = 0, target = 0, down = false;
      const setWipe = e => { target = Math.max(0, Math.min(W, pt(stage, e)[0])); };
      stage.onpointerdown = e => { down = true; setWipe(e); stage.setPointerCapture(e.pointerId); };
      stage.onpointermove = e => { if (down) setWipe(e); };
      stage.onpointerup = stage.onpointercancel = () => { down = false; };
      const BH = 34, Y1 = 128, Y2 = 198;
      return (t, dt) => {
        const d = Math.min(dt, 0.05), sw = L.p.stripe, c = L.p.contrast;
        // block length is a whole number of stripe pairs, so both edges meet the same stripe color at once
        const BW = 2 * sw * Math.max(1, Math.round(68 / (2 * sw)));
        x = (x + L.p.speed * d) % (W + BW);
        if (!down) target = st.hide ? W : Math.max(0, target - 260 * d);
        wipe += (target - wipe) * Math.min(1, d * 14);
        // mid grey everywhere, then stripes pushed toward dark and light
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.5; g.fillStyle = C.cream; g.fillRect(0, 0, W, H);
        for (let sx = 0, i = 0; sx < W; sx += sw, i++) {
          const x0 = Math.max(sx, wipe), x1 = sx + sw;
          if (x1 <= x0) continue;
          g.globalAlpha = (i & 1 ? 0.5 : 1) * c; g.fillStyle = i & 1 ? C.cream : C.bg;
          g.fillRect(x0, 40, x1 - x0, 280);
        }
        g.globalAlpha = 1;
        const bx = x - BW;
        g.fillStyle = C.amber; g.fillRect(bx, Y1, BW, BH);
        g.fillStyle = C.navy; g.fillRect(bx, Y2, BW, BH);
        if (wipe > 2) { g.strokeStyle = C.coral; g.lineWidth = 3; g.beginPath(); g.moveTo(wipe, 40); g.lineTo(wipe, 320); g.stroke(); }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, 40); g.fillRect(0, 320, W, 40);
        hint(g, 'drag across to wipe the stripes away', 12, 26);
        hint(g, 'both blocks always move at ' + L.p.speed + ' px/s', 12, 346);
      };
    },
    controls: [
      { label: 'Stripes', on: true, fn: L => { L.state.hide = false; } },
      { label: 'Hide stripes', fn: L => { L.state.hide = true; } },
    ],
  });

  // ---------- 3. Motion binding ----------
  EX.add({
    cat: 'play', id: 'illus-binding', title: 'Hidden diamond', aka: 'motion binding, aperture problem, Lorenceau diamond, occluded shape motion, amodal completion',
    tool: 'Canvas 2D', runs: 'CPU',
    notice: 'Four short lines slide up and down out of step, and they look like four separate things. They are the sides of one diamond moving in a circle, with its corners hidden behind patches the same color as the background. Click to paint the patches and your brain suddenly binds the lines into one moving diamond; drag to move the diamond yourself.',
    use: 'perception and gestalt explainers, reveal transitions, puzzles and teasers',
    params: [
      { key: 'speed', label: 'Circle speed', min: 0.1, max: 1.5, step: 0.05, value: 0.5, unit: ' rev/s' },
      { key: 'orbit', label: 'Circle size', min: 4, max: 40, step: 1, value: 24, unit: ' px' },
      { key: 'patch', label: 'Patch size', min: 60, max: 120, step: 2, value: 92, unit: ' px' },
    ],
    prompt: 'The hidden diamond motion binding illusion: a cream diamond outline moves in a circle {orbit} wide at {speed}, its four corners hidden behind square patches {patch} wide that match the dark background, so only four sliding lines show, then the patches fade in as violet squares and the lines suddenly read as one diamond, minimal flat style.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const st = { show: isOn(stage, 'Show patches') };
      L.state = st;
      const CX = W / 2, CY = 180, D = 120;
      let ph = 0, vis = 0, down = false, moved = 0, sx = 0, sy = 0, ox = 0, oy = 0, hold = 0;
      stage.onpointerdown = e => { down = true; moved = 0; [sx, sy] = pt(stage, e); stage.setPointerCapture(e.pointerId); };
      stage.onpointermove = e => {
        if (!down) return;
        const [x, y] = pt(stage, e);
        moved = Math.max(moved, Math.hypot(x - sx, y - sy));
        if (moved > 6) { ox = x - CX; oy = y - CY; hold = 1; }
      };
      stage.onpointerup = stage.onpointercancel = () => {
        if (down && moved <= 6) {
          st.show = !st.show;
          const a = btn(stage, 'Hide patches'), b = btn(stage, 'Show patches');
          if (a) a.classList.toggle('on', !st.show);
          if (b) b.classList.toggle('on', st.show);
        }
        down = false;
      };
      const V = [[CX - D, CY], [CX, CY - D], [CX + D, CY], [CX, CY + D]];
      return (t, dt) => {
        const d = Math.min(dt, 0.05), half = L.p.patch / 2, lim = Math.max(2, half - 8);
        ph += d * L.p.speed * 2 * Math.PI;
        vis += ((st.show ? 1 : 0) - vis) * Math.min(1, d * 6);
        if (!down) hold = Math.max(0, hold - d * 1.5);
        let dx = Math.cos(ph) * Math.min(L.p.orbit, lim), dy = Math.sin(ph) * Math.min(L.p.orbit, lim);
        if (hold > 0) {
          const m = Math.hypot(ox, oy), k = m > lim ? lim / m : 1;
          dx = EX.lerp(dx, ox * k, hold); dy = EX.lerp(dy, oy * k, hold);
        }
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.strokeStyle = C.cream; g.lineWidth = 6; g.lineJoin = 'miter';
        g.beginPath();
        V.forEach((p, i) => (i ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy)));
        g.closePath(); g.stroke();
        for (const p of V) {
          g.fillStyle = C.bg; g.globalAlpha = 1; g.fillRect(p[0] - half, p[1] - half, half * 2, half * 2);
          g.globalAlpha = vis; g.fillStyle = C.violet; g.fillRect(p[0] - half, p[1] - half, half * 2, half * 2);
        }
        g.globalAlpha = 1;
        hint(g, vis > 0.5 ? 'click to hide the patches again' : 'click to show what hides the corners', 12, 24);
        hint(g, 'drag to move it', W - 12, 24, 'right');
      };
    },
    controls: [
      { label: 'Hide patches', on: true, fn: L => { L.state.show = false; } },
      { label: 'Show patches', fn: L => { L.state.show = true; } },
    ],
  });

  // ---------- 4. Lilac chaser ----------
  EX.add({
    cat: 'play', id: 'illus-lilac', title: 'Lilac chaser', aka: 'Pac-Man illusion, green afterimage, Troxler fading, negative afterimage ring',
    tool: 'Canvas 2D', runs: 'CPU',
    notice: 'A ring of soft lilac dots blinks out one at a time. Stare at the cross for about 15 seconds: a green dot seems to run around the ring and the lilac dots fade away. Each gap leaves a green afterimage, the opposite color of lilac, and blurry dots that never move on your eye fade from view. Drag the cross to move the ring, and press Show the ghost to see the dot your eye invents.',
    use: 'perception explainers, attention hooks, science channel intros',
    params: [
      { key: 'rate', label: 'Steps per second', min: 2, max: 16, step: 0.5, value: 8 },
      { key: 'blur', label: 'Dot softness', min: 0, max: 1, step: 0.05, value: 0.7 },
      { key: 'count', label: 'Dots', min: 6, max: 16, step: 1, value: 12 },
    ],
    prompt: 'The lilac chaser illusion: {count} soft lilac dots with softness {blur} in a ring on a light grey field around a black fixation cross, one dot vanishing in turn at {rate} steps per second, so a green afterimage dot seems to chase around the ring, clean and minimal.',
    setup(stage, L) {
      const g = stage.getContext('2d');
      const st = { ghost: isOn(stage, 'Show the ghost'), dir: isOn(stage, 'Reverse') ? -1 : 1 };
      L.state = st;
      const S = 96;
      const spr = document.createElement('canvas'); spr.width = S; spr.height = S;
      const sg = spr.getContext('2d');
      let soft = -1;
      const bake = b => {
        soft = b; sg.clearRect(0, 0, S, S);
        const gr = sg.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
        // solid core that shrinks as the soft edge grows; the edge fades out over a wider ring
        const s0 = 0.42 * (1 - b), s1 = 0.44 + 0.5 * b;
        gr.addColorStop(0, C.violet); gr.addColorStop(s0, C.violet); gr.addColorStop((s0 + s1) / 2, 'rgba(122,92,255,0.55)'); gr.addColorStop(s1, 'rgba(122,92,255,0)'); gr.addColorStop(1, 'rgba(122,92,255,0)');
        sg.fillStyle = gr; sg.fillRect(0, 0, S, S);
        sg.globalCompositeOperation = 'source-atop'; sg.globalAlpha = 0.42; sg.fillStyle = C.coral; sg.fillRect(0, 0, S, S);
        sg.globalCompositeOperation = 'source-over'; sg.globalAlpha = 1;
      };
      let cx = W / 2, cy = H / 2, down = false, acc = 0, idx = 0;
      stage.onpointerdown = e => { down = true; [cx, cy] = pt(stage, e); stage.setPointerCapture(e.pointerId); };
      stage.onpointermove = e => { if (down) [cx, cy] = pt(stage, e); };
      stage.onpointerup = stage.onpointercancel = () => { down = false; };
      return (t, dt) => {
        const d = Math.min(dt, 0.05), n = L.p.count | 0, R = 110;
        if (L.p.blur !== soft) bake(L.p.blur);
        acc += d * L.p.rate;
        while (acc >= 1) { acc -= 1; idx = (idx + st.dir + n) % n; }
        idx %= n;
        cx = Math.max(R, Math.min(W - R, cx)); cy = Math.max(R + 38, Math.min(H - R + 10, cy));
        g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.72; g.fillStyle = C.cream; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
        for (let k = 0; k < n; k++) {
          const a = k / n * 2 * Math.PI - Math.PI / 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
          if (k === idx) {
            if (st.ghost) { g.globalAlpha = 0.85; g.fillStyle = C.green; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); g.globalAlpha = 1; }
            continue;
          }
          g.drawImage(spr, x - S / 2, y - S / 2);
        }
        g.strokeStyle = C.bg; g.lineWidth = 3;
        g.beginPath(); g.moveTo(cx - 10, cy); g.lineTo(cx + 10, cy); g.moveTo(cx, cy - 10); g.lineTo(cx, cy + 10); g.stroke();
        g.globalAlpha = 0.85; g.fillStyle = C.bg; g.font = '17px system-ui, sans-serif';
        g.fillText('stare at the cross; drag it to move the ring', 12, 24);
        g.globalAlpha = 1;
      };
    },
    controls: [
      { label: 'Just the dots', on: true, fn: L => { L.state.ghost = false; } },
      { label: 'Show the ghost', fn: L => { L.state.ghost = true; } },
      { label: 'Reverse', group: false, fn: L => { L.state.dir = -L.state.dir; const b = btn(L.el, 'Reverse'); if (b) b.classList.toggle('on', L.state.dir < 0); } },
    ],
  });
})();
