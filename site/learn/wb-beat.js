/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

/* Motion workbench: beat and cut planner. Lays a shot list on a bar and beat grid, plays it with a click track, and writes the cut list, an FFmpeg command and a prompt. */
whenShown(document.getElementById('wb-beat'), () => {
  const MB = 1000, MIN_MB = 250, MAX_MB = 64000, MAX_SHOTS = 24, MAX_BARS = 32, MIN_BPM = 60, MAX_BPM = 180, FPS = [24, 30, 60];
  const LOOK = 0.15, TICK = 25, LEAD = 0.1, FLASH = 0.18, MAX_LOOP = 4096;
  const SIG = { '4/4': { n: 4, acc: [0] }, '3/4': { n: 3, acc: [0] }, '6/8': { n: 6, acc: [0, 3] } };
  const SNAP = { beat: { label: 'Beat', word: 'beat' }, half: { label: 'Half beat', word: 'half-beat' }, bar: { label: 'Bar', word: 'bar' } };
  /** @type {[string, number][]} */
  const DEFAULT = [['Logo sting', 4], ['Wide', 8], ['Close-up', 4], ['Push-in', 8], ['Detail', 4], ['Reveal', 12], ['Hero', 16], ['End card', 8]];
  const HUES = ['#ff5a36', '#ffb020', '#2bc4e6', '#a993ff', '#5fd38d', '#ff7eb6', '#6aa7ff', '#e8d35a'];
  const COL = { bg: '#08080c', ink: '#ece7de', dim: '#8d8894', faint: '#2a2a38', coral: '#ff5a36', amber: '#ffb020', cyan: '#2bc4e6', green: '#5fd38d' };
  const DISPLAY = 'Bahnschrift, "Segoe UI", sans-serif', MONO = '"Cascadia Mono", Consolas, monospace';
  const S = { bpm: 120, sig: '4/4', bars: 16, snap: 'beat', fps: 30, shots: [], P: null, playing: false, pos: 0, ctx: null, t0: 0, next: 0, timer: 0, drag: -1, hover: -1 };

  const num = (x, d) => String(+x.toFixed(d));
  const beats = mb => num(mb / MB, 3);
  function gcd(a, b) { for (let i = 0; i < 64 && b; i++) [a, b] = [b, a % b]; return a; }
  function decimal(n, d, max) {
    const k = gcd(n, d), q = d / k;
    for (let i = 0, p = 1; i <= max; i++, p *= 10) if (p % q === 0) return num(n / d, i);
    return '';
  }
  function secText(mb, bpm) { const n = mb * 3, d = 50 * bpm, ex = decimal(n, d, 6); return ex || '~' + (n / d).toFixed(4); }
  function frameAt(mb, bpm, fps) { const n = mb * 3 * fps, d = 50 * bpm; return { f: Math.floor((2 * n + d) / (2 * d)), whole: n % d === 0 }; }
  function unitOf(snap, n) { return snap === 'half' ? MB / 2 : snap === 'bar' ? n * MB : MB; }
  function barBeat(mb, n) { const bar = n * MB; return `${Math.floor(mb / bar) + 1}:${num((mb % bar) / MB + 1, 3)}`; }

  function plan(st) {
    const n = SIG[st.sig].n, starts = [], ends = []; let at = 0;
    for (let i = 0; i < st.shots.length && i < MAX_SHOTS; i++) { starts.push(at); at += st.shots[i].mb; ends.push(at); }
    const bar = n * MB, barsMb = st.bars * bar;
    return { n, starts, ends, total: at, barsMb, span: Math.max(barsMb, Math.ceil(at / bar) * bar), u: unitOf(st.snap, n) };
  }

  function pad(rows) {
    const w = rows[0].map((_, c) => Math.max(...rows.map(r => r[c].length)));
    return rows.map(r => r.map((s, c) => c === 1 ? s.padEnd(w[c]) : s.padStart(w[c])).join('  ').trimEnd()).join('\n');
  }

  function cutTable(st, P) {
    const rows = [['#', 'shot', 'beat', 'bar:beat', 'seconds', ...FPS.map(f => f + ' fps')]];
    let between = 0, off = 0;
    for (let i = 0; i <= P.starts.length && i <= MAX_SHOTS; i++) {
      const end = i === P.starts.length, mb = end ? P.total : P.starts[i], bad = mb % P.u !== 0;
      const fr = FPS.map(f => { const q = frameAt(mb, st.bpm, f); if (!q.whole) between++; return q.f + (q.whole ? '' : '*'); });
      if (bad) off++;
      rows.push([end ? 'end' : String(i + 1), end ? '' : st.shots[i].name || `Shot ${i + 1}`, beats(mb + MB) + (bad ? '!' : ''), barBeat(mb, P.n), secText(mb, st.bpm), ...fr]);
    }
    const notes = [];
    if (off) notes.push(`! not on the ${SNAP[st.snap].word} grid`);
    if (between) notes.push(`* between two frames: rounded to the nearest frame, at most ${num(500 / FPS[0], 1)} ms off at 24 fps`);
    return pad(rows) + (notes.length ? '\n\n' + notes.join('\n') : '');
  }

  function ffmpegCmd(st, P) {
    const ins = [], parts = [], labels = [], n = P.starts.length;
    let prev = 0;
    for (let i = 0; i < n && i < MAX_SHOTS; i++) {
      const end = frameAt(P.ends[i], st.bpm, st.fps).f;
      ins.push(`-i shot${i + 1}.mp4`);
      parts.push(`[${i}:v]fps=${st.fps},trim=end_frame=${end - prev},setpts=PTS-STARTPTS[v${i}]`);
      labels.push(`[v${i}]`); prev = end;
    }
    const cmd = `ffmpeg ${ins.join(' ')} -filter_complex "${parts.join(';')};${labels.join('')}concat=n=${n}:v=1:a=0[edit]" -map "[edit]" -c:v libx264 -crf 18 -pix_fmt yuv420p edit.mp4`;
    return { cmd, frames: prev };
  }

  function fitText(st, P) {
    const d = P.total - P.barsMb, bars = `${st.bars} ${st.bars === 1 ? 'bar' : 'bars'}`;
    if (d === 0) return `The shots fill the ${bars} exactly.`;
    return d > 0 ? `The shots run ${beats(d)} beats past the end of the ${bars}.` : `The shots end ${beats(-d)} beats before the end of the ${bars}.`;
  }

  function promptText(st, P) {
    const n = P.starts.length, on = P.starts.concat([P.total]).filter(mb => mb % MB !== 0);
    const list = st.shots.slice(0, n).map((s, i) => `${s.name || 'Shot ' + (i + 1)} ${beats(s.mb)}`).join(', ');
    const sync = on.length ? `${on.length} ${on.length === 1 ? 'cut falls' : 'cuts fall'} between beats (${on.length === 1 ? 'beat' : 'beats'} ${on.map(mb => beats(mb + MB)).join(', ')}); keep ${on.length === 1 ? 'it' : 'them'} there on purpose.` : 'Every cut lands on the beat.';
    return `${st.bpm} BPM, ${st.sig}, ${st.bars} ${st.bars === 1 ? 'bar' : 'bars'} (${secText(P.barsMb, st.bpm)} s), ${n} ${n === 1 ? 'shot' : 'shots'}, cuts on beats ${P.starts.map(mb => beats(mb + MB)).join(', ')}. ` +
      `Shot lengths in beats: ${list}. ${sync} ${fitText(st, P)} Edit at ${st.fps} fps and flash one white frame on each cut so I can check the sync against a click track.`;
  }

  function snapCuts(shots, u) {
    let prev = 0, at = 0;
    for (let i = 0; i < shots.length && i < MAX_SHOTS; i++) {
      at += shots[i].mb;
      const c = Math.max(prev + u, Math.round(at / u) * u);
      shots[i].mb = Math.min(MAX_MB, c - prev); prev += shots[i].mb;
    }
  }

  const root = /** @type {HTMLElement} */ (document.getElementById('wb-beat')); if (!root) return;
  const seg = (k, label, opts) => `<span class="wb-beat-seg" data-k="${k}"><span>${label}</span>${opts.map(([v, t]) => `<button data-v="${v}">${t}</button>`).join('')}</span>`;
  const box = (cls, label, extra) => `<div class="wb-beat-box ${cls}"><div class="wb-beat-bar"><span>${label}</span><button class="wb-beat-copy">Copy</button></div><pre></pre>${extra || ''}</div>`;
  function buildDom() {
    root.classList.add('wb-beat');
    root.innerHTML = `<div class="head"><h3>Beat and cut planner</h3><p class="dim">Plan an edit to music. Set the tempo, meter and length, list your shots with their length in beats, and press Play: a click track counts the beats (the high click is the downbeat) and the monitor flashes white on every cut, so you can hear and see whether the cuts land on the beat. Drag a cut handle on the timeline to move it; it snaps to the grid you choose, and a cut off that grid turns red. In 6/8 the BPM counts eighth notes, six to a bar.</p>
      <div class="btns wb-beat-tools"><button class="wb-beat-play">Play</button>${seg('sig', 'Meter', Object.keys(SIG).map(k => [k, k]))}${seg('snap', 'Snap to', Object.keys(SNAP).map(k => [k, SNAP[k].label]))}${seg('fps', 'FPS', FPS.map(f => [f, f]))}</div></div>
      <div class="wb-beat-ctl"><label class="wb-beat-row"><span>Tempo</span><input type="range" data-k="bpm" min="${MIN_BPM}" max="${MAX_BPM}" step="1"><b></b></label><label class="wb-beat-row"><span>Bars</span><input type="range" data-k="bars" min="1" max="${MAX_BARS}" step="1"><b></b></label></div>
      <div class="stage"><div class="wb-beat-view"><canvas id="wb-beat-monitor" width="360" height="300"></canvas><canvas id="wb-beat-timeline" width="700" height="300"></canvas></div></div>
      <div class="foot"><div class="wb-beat-shead"><span>Shot list</span><b class="wb-beat-sum"></b><button class="wb-beat-add">Add shot</button><button class="wb-beat-snapall">Snap cuts to grid</button><button class="wb-beat-reset">Reset</button></div><ol class="wb-beat-list"></ol>
      <div class="wb-beat-out">${box('wb-beat-cuts', 'Cut list: seconds and frames')}${box('wb-beat-ff', 'FFmpeg', '<p class="wb-beat-note"></p>')}${box('wb-beat-say', 'Prompt')}</div></div>`;
  }
  buildDom();
  const q = sel => /** @type {HTMLElement} */ (root.querySelector(sel));
  const list = q('.wb-beat-list'), sumEl = q('.wb-beat-sum'), playBtn = q('.wb-beat-play'), addBtn = /** @type {HTMLButtonElement} */ (q('.wb-beat-add'));
  const cutsEl = q('.wb-beat-cuts pre'), ffEl = q('.wb-beat-ff pre'), ffBar = q('.wb-beat-ff .wb-beat-bar span'), ffNote = q('.wb-beat-note'), sayEl = q('.wb-beat-say pre');
  const cvM = /** @type {HTMLCanvasElement} */ (document.getElementById('wb-beat-monitor'));
  const cvT = /** @type {HTMLCanvasElement} */ (document.getElementById('wb-beat-timeline'));
  cutsEl.classList.add('wb-beat-table');

  function shotRow(s, i, n) {
    const li = document.createElement('li'); li.className = 'wb-beat-shot';
    li.innerHTML = `<span class="wb-beat-chip">${i + 1}</span><input class="wb-beat-name" type="text" maxlength="28" aria-label="Shot ${i + 1} name"><label class="wb-beat-len"><input type="number" min="0" max="${MAX_MB / MB}" aria-label="Shot ${i + 1} length in beats"><span>beats</span></label><b class="wb-beat-sec"></b>` +
      `<span class="wb-beat-acts"><button data-a="up" aria-label="Move shot ${i + 1} up">&uarr;</button><button data-a="down" aria-label="Move shot ${i + 1} down">&darr;</button><button data-a="del" aria-label="Remove shot ${i + 1}">&times;</button></span>`;
    const chip = /** @type {HTMLElement} */ (li.querySelector('.wb-beat-chip')), name = /** @type {HTMLInputElement} */ (li.querySelector('.wb-beat-name'));
    const len = /** @type {HTMLInputElement} */ (li.querySelector('.wb-beat-len input')), acts = /** @type {NodeListOf<HTMLButtonElement>} */ (li.querySelectorAll('.wb-beat-acts button'));
    chip.style.background = HUES[i % HUES.length]; name.value = s.name; len.value = beats(s.mb);
    name.addEventListener('input', () => { s.name = name.value; update(); });
    len.addEventListener('input', () => { const v = parseFloat(len.value); if (!Number.isFinite(v)) return; s.mb = Math.min(MAX_MB, Math.max(MIN_MB, Math.round(v * MB))); update(); });
    len.addEventListener('change', () => { len.value = beats(s.mb); });
    acts[0].disabled = i === 0; acts[1].disabled = i === n - 1; acts[2].disabled = n === 1;
    acts[0].onclick = () => move(i, -1); acts[1].onclick = () => move(i, 1);
    acts[2].onclick = () => { S.shots.splice(i, 1); buildList(); update(); };
    return li;
  }
  function move(i, d) { const j = i + d; if (j < 0 || j >= S.shots.length) return; [S.shots[i], S.shots[j]] = [S.shots[j], S.shots[i]]; buildList(); update(); }
  function buildList() {
    list.textContent = '';
    for (let i = 0; i < S.shots.length && i < MAX_SHOTS; i++) list.appendChild(shotRow(S.shots[i], i, S.shots.length));
    addBtn.disabled = S.shots.length >= MAX_SHOTS;
  }

  function syncDom(P) {
    const rows = list.children, step = String(P.u / MB);
    for (let i = 0; i < rows.length && i < MAX_SHOTS; i++) {
      const li = /** @type {HTMLElement} */ (rows[i]), len = /** @type {HTMLInputElement} */ (li.querySelector('.wb-beat-len input')), s = S.shots[i];
      len.step = step; if (document.activeElement !== len) len.value = beats(s.mb);
      /** @type {HTMLElement} */ (li.querySelector('.wb-beat-sec')).textContent = secText(s.mb, S.bpm) + ' s';
      li.classList.toggle('wb-beat-off', P.ends[i] % P.u !== 0);
    }
    root.querySelectorAll('.wb-beat-seg').forEach(sg => sg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === String(S[/** @type {HTMLElement} */ (sg).dataset.k]))));
    root.querySelectorAll('.wb-beat-row').forEach(r => {
      const inp = /** @type {HTMLInputElement} */ (r.querySelector('input')), k = inp.dataset.k;
      inp.value = String(S[k]); /** @type {HTMLElement} */ (r.querySelector('b')).textContent = k === 'bpm' ? `${S.bpm} BPM` : `${S.bars} (${secText(P.barsMb, S.bpm)} s)`;
    });
    sumEl.textContent = `${P.starts.length} ${P.starts.length === 1 ? 'shot' : 'shots'}, ${beats(P.total)} beats, ${secText(P.total, S.bpm)} s. ${fitText(S, P)}`;
    sumEl.classList.toggle('bad', P.total !== P.barsMb);
  }

  function update() {
    const P = plan(S); S.P = P;
    syncDom(P);
    const ff = ffmpegCmd(S, P);
    cutsEl.textContent = cutTable(S, P);
    ffEl.textContent = ff.cmd;
    ffBar.textContent = `FFmpeg: ${P.starts.length} inputs, ${ff.frames} frames at ${S.fps} fps`;
    ffNote.textContent = `Each shot is converted to ${S.fps} fps and trimmed to a whole number of frames, so every cut sits on its rounded frame and the edit does not drift. Every shot file must be at least as long as its shot, and all must have the same frame size.`;
    sayEl.textContent = promptText(S, P);
  }

  function click(at, level) {
    const ctx = S.ctx, o = ctx.createOscillator(), g = ctx.createGain(), peak = [0.18, 0.3, 0.5][level];
    o.type = 'triangle'; o.frequency.value = [1000, 1320, 1760][level];
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.06);
    o.connect(g); g.connect(ctx.destination); o.start(at); o.stop(at + 0.07);
  }
  function schedule() {
    if (!S.playing || !S.ctx) return;
    const spb = 60 / S.bpm, now = S.ctx.currentTime, span = S.P.span / MB, sig = SIG[S.sig];
    if (S.t0 + S.next * spb < now - 0.05) S.next = Math.ceil((now - S.t0) / spb);
    for (let i = 0; i < 64 && S.t0 + S.next * spb < now + LOOK; i++) {
      const k = S.next % span, inBar = k % sig.n;
      click(S.t0 + S.next * spb, inBar === 0 ? 2 : sig.acc.includes(inBar) ? 1 : 0); S.next++;
    }
  }
  function posNow() {
    if (!S.playing || !S.ctx) return Math.min(S.pos, S.P.span - 1);
    const b = Math.max(0, (S.ctx.currentTime - S.t0) * S.bpm / 60 * MB);
    return b % S.P.span;
  }
  function anchor(mb, lead) { S.pos = mb; if (!S.playing) return; S.t0 = S.ctx.currentTime + lead - mb / MB * 60 / S.bpm; S.next = Math.ceil(mb / MB - 1e-9); }
  function halt() { if (!S.playing) return; S.pos = posNow(); S.playing = false; clearInterval(S.timer); playBtn.textContent = 'Play'; playBtn.classList.remove('on'); }
  function play() {
    if (S.playing) { halt(); return; }
    S.ctx = S.ctx || new AudioContext(); S.ctx.resume().catch(() => {});
    S.playing = true; anchor(S.pos, LEAD); S.timer = setInterval(schedule, TICK); schedule();
    playBtn.textContent = 'Stop'; playBtn.classList.add('on');
  }

  const TL = { W: 700, H: 300, rows: 1, rowMb: MB, x0: 20, x1: 680, top: 50, rowH: 220, K: 1 };
  const rowY = r => TL.top + r * TL.rowH, trackT = r => rowY(r) + 20, trackB = r => rowY(r) + TL.rowH - 30;
  const bx = mb => TL.x0 + mb / TL.rowMb * (TL.x1 - TL.x0);
  const font = (px, fam, w) => `${w || ''} ${Math.round(px * TL.K)}px ${fam === 'd' ? DISPLAY : MONO}`;
  function spots(mb) {
    const r = Math.min(TL.rows - 1, Math.floor(mb / TL.rowMb)), out = [[r, bx(mb - r * TL.rowMb)]];
    if (r > 0 && mb === r * TL.rowMb) out.push([r - 1, TL.x1]);
    return out;
  }
  function layout(W, H, phone, cw) {
    const P = S.P, bar = P.n * MB, bars = P.span / bar, rows = phone && bars > 1 ? 2 : 1;
    TL.W = W; TL.H = H; TL.rows = rows; TL.rowMb = Math.ceil(bars / rows) * bar; TL.x0 = 20; TL.x1 = W - 20;
    TL.K = Math.min(1.6, Math.max(1, W / cw)); TL.top = phone ? 62 : 52; TL.rowH = (H - TL.top - 28) / rows;
  }

  function block(g, i, xa, xb, T, B, head) {
    const c = HUES[i % HUES.length], s = S.shots[i];
    g.fillStyle = c; g.globalAlpha = 0.82; g.beginPath(); g.roundRect(xa + 1, T, Math.max(1, xb - xa - 2), B - T, 4); g.fill(); g.globalAlpha = 1;
    if (!head || xb - xa < 22) return;
    g.save(); g.beginPath(); g.rect(xa + 1, T, xb - xa - 4, B - T); g.clip();
    g.fillStyle = '#140806'; g.font = font(12, 'd', '700'); g.textBaseline = 'top'; g.fillText(s.name || `Shot ${i + 1}`, xa + 7, T + 7);
    g.font = font(11, 'm'); g.globalAlpha = 0.75; g.fillText(`${beats(s.mb)} b`, xa + 7, T + 9 + 13 * TL.K); g.globalAlpha = 1; g.restore();
    g.textBaseline = 'alphabetic';
  }
  function gridLines(g, r, a, b) {
    const P = S.P, T = trackT(r), B = trackB(r), y0 = rowY(r), per = (TL.x1 - TL.x0) / (TL.rowMb / MB), sub = S.snap === 'half' && per >= 10 ? 2 : 1;
    const barPx = per * P.n, every = Math.max(1, Math.ceil(30 * TL.K / barPx));
    g.font = font(10, 'm'); g.textBaseline = 'alphabetic';
    for (let k = Math.ceil(a / MB * sub), i = 0; k <= b / MB * sub && i < MAX_LOOP; k++, i++) {
      const mb = k * MB / sub, x = bx(mb - a), isBar = mb % (P.n * MB) === 0, isBeat = mb % MB === 0;
      g.fillStyle = isBar ? 'rgba(236,231,222,.55)' : isBeat ? 'rgba(236,231,222,.22)' : 'rgba(236,231,222,.1)';
      g.fillRect(x - 0.5, isBar ? y0 + 4 : y0 + (isBeat ? 12 : 15), 1, (isBar ? 14 : isBeat ? 6 : 3));
      g.fillStyle = isBar ? 'rgba(8,8,12,.55)' : isBeat ? 'rgba(8,8,12,.3)' : 'rgba(8,8,12,.16)';
      if (per >= 3 || isBar) g.fillRect(x - 0.5, T, isBar ? 1.5 : 1, B - T);
      const bn = mb / (P.n * MB);
      if (isBar && mb < b && bn % every === 0) { g.fillStyle = COL.dim; g.fillText(String(bn + 1), x + 4, y0 + 12); }
    }
  }
  function drawRow(g, r) {
    const P = S.P, a = r * TL.rowMb, b = Math.min(P.span, a + TL.rowMb), T = trackT(r), B = trackB(r);
    if (b <= a) return;
    g.fillStyle = '#0f0f17'; g.fillRect(TL.x0, T, bx(b - a) - TL.x0, B - T);
    for (let i = 0; i < P.starts.length && i < MAX_SHOTS; i++) {
      const s = Math.max(a, P.starts[i]), e = Math.min(b, P.ends[i]);
      if (e > s) block(g, i, bx(s - a), bx(e - a), T, B, P.starts[i] >= a || s === a);
    }
    const oa = Math.max(a, P.barsMb), ob = Math.min(b, P.total);
    if (ob > oa) {
      g.save(); g.beginPath(); g.rect(bx(oa - a), T, bx(ob - a) - bx(oa - a), B - T); g.clip(); g.strokeStyle = 'rgba(255,90,54,.85)'; g.lineWidth = 2;
      for (let x = bx(oa - a) - (B - T), i = 0; x < bx(ob - a) && i < MAX_LOOP; x += 9, i++) { g.beginPath(); g.moveTo(x, B); g.lineTo(x + B - T, T); g.stroke(); }
      g.restore();
    }
    if (S.playing) { const p = posNow(), k = Math.floor(p / MB) * MB; if (k >= a && k < b) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(bx(k - a), T, bx(Math.min(b, k + MB) - a) - bx(k - a), B - T); } }
    gridLines(g, r, a, b);
    g.strokeStyle = COL.faint; g.lineWidth = 1; g.strokeRect(TL.x0 + 0.5, T - 0.5, bx(b - a) - TL.x0, B - T + 1);
  }

  function drawCuts(g) {
    const P = S.P;
    for (let i = 0; i < P.ends.length && i < MAX_SHOTS; i++) {
      const mb = P.ends[i], off = mb % P.u !== 0, on = S.drag === i || S.hover === i, end = i === P.ends.length - 1;
      for (const [r, x] of spots(mb)) {
        const T = trackT(r), B = trackB(r), c = on ? COL.amber : off ? COL.coral : end ? COL.cyan : COL.ink;
        g.fillStyle = c; g.fillRect(x - (on ? 1.5 : 1), T - 6, on ? 3 : 2, B - T + 10);
        g.beginPath(); g.roundRect(x - (on ? 8 : 6), B + 5, on ? 16 : 12, 17, 4); g.fill();
        g.fillStyle = COL.bg; g.fillRect(x - 2.5, B + 10, 1, 7); g.fillRect(x + 1.5, B + 10, 1, 7);
        if (off) { g.fillStyle = COL.coral; g.beginPath(); g.moveTo(x - 5, T - 12); g.lineTo(x + 5, T - 12); g.lineTo(x, T - 5); g.fill(); }
      }
    }
    const [r, x] = spots(posNow())[0], y0 = rowY(r);
    g.fillStyle = '#fff'; g.fillRect(x - 1, y0 + 2, 2, trackB(r) - y0 + 2);
    g.beginPath(); g.moveTo(x - 6, y0); g.lineTo(x + 6, y0); g.lineTo(x, y0 + 8); g.fill();
  }

  function drawTimeline(g, t, W, H) {
    const phone = W < 600, P = S.P;
    layout(W, H, phone, cvT.clientWidth || W);
    g.fillStyle = COL.bg; g.fillRect(0, 0, W, H);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.font = font(12, 'd', '600'); g.fillStyle = COL.dim; g.fillText('TIMELINE', 20, 24);
    g.font = font(12, 'm'); g.fillStyle = COL.ink;
    const info = `${S.bpm} BPM  ${S.sig}  ${S.bars} ${S.bars === 1 ? 'bar' : 'bars'}  ${secText(P.barsMb, S.bpm)} s`;
    if (phone) g.fillText(info, 20, 44); else { g.textAlign = 'right'; g.fillText(info, W - 20, 24); g.textAlign = 'left'; }
    for (let r = 0; r < TL.rows; r++) drawRow(g, r);
    drawCuts(g);
    const off = P.ends.filter(mb => mb % P.u !== 0).length;
    const left = off ? `${off} ${off === 1 ? 'cut is' : 'cuts are'} off the ${SNAP[S.snap].word} grid` : `all cuts on the ${SNAP[S.snap].word} grid`, hint = 'drag a handle to move a cut, tap the grid to move the playhead';
    g.font = font(11, 'm'); g.fillStyle = off ? COL.coral : COL.dim; g.fillText(left, 20, H - 9);
    if (g.measureText(left).width + g.measureText(hint).width + 64 <= W) { g.textAlign = 'right'; g.fillStyle = COL.dim; g.fillText(hint, W - 20, H - 9); g.textAlign = 'left'; }
  }

  const MON = { K: 1 };
  const mfont = (px, fam, w) => `${w || ''} ${Math.round(px * MON.K)}px ${fam === 'd' ? DISPLAY : MONO}`;
  function monGeo(W, K) {
    const tc = 10 + 22 * K, fy = tc + 18, fh = (W - 40) * 9 / 16, ly = fy + fh + 10 + 12 * K, ry = ly + 14 + 14 * K;
    return { tc, fy, fh, ly, ry, H: Math.round(ry + 12) };
  }
  function shotAt(P, mb) {
    for (let i = 0; i < P.starts.length && i < MAX_SHOTS; i++) if (mb >= P.starts[i] && mb < P.ends[i]) return i;
    return -1;
  }
  function lastCut(P, mb) {
    let c = -1, k = -1;
    for (let i = 0; i < P.starts.length && i < MAX_SHOTS; i++) if (P.starts[i] <= mb) { c = P.starts[i]; k = i; }
    if (P.total <= mb) { c = P.total; k = P.starts.length; }
    return { c, k };
  }
  function timecode(mb) {
    const f = Math.floor(mb / MB * 60 / S.bpm * S.fps + 1e-6), ff = f % S.fps, s = Math.floor(f / S.fps), two = v => String(v).padStart(2, '0');
    return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}:${two(ff)}`;
  }

  function frame(g, x, y, w, h, P, mb) {
    const i = shotAt(P, mb);
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, 8); g.clip();
    if (i < 0) { g.fillStyle = '#000'; g.fillRect(x, y, w, h); g.fillStyle = COL.dim; g.font = mfont(14, 'm', '600'); g.textAlign = 'center'; g.fillText('no shot', x + w / 2, y + h / 2 + 5); }
    else {
      const c = HUES[i % HUES.length], gr = g.createLinearGradient(x, y, x + w, y + h), s = S.shots[i], k = (mb - P.starts[i]) / s.mb;
      gr.addColorStop(0, c); gr.addColorStop(1, '#14141c'); g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(8,8,12,.35)'; g.fillRect(x, y + h - 6, w, 6); g.fillStyle = '#fff'; g.fillRect(x, y + h - 6, w * k, 6);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${Math.round(h * 0.15)}px ${DISPLAY}`; g.fillText(s.name || `Shot ${i + 1}`, x + w / 2, y + h * 0.56, w - 24);
      g.textAlign = 'left'; g.font = mfont(12, 'm', '600'); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(`SHOT ${i + 1} / ${P.starts.length}`, x + 12, y + 10 + 12 * MON.K);
      g.textAlign = 'right'; g.fillText(`${beats(s.mb)} beats  ${secText(s.mb, S.bpm)} s`, x + w - 12, y + 10 + 12 * MON.K);
    }
    const lc = lastCut(P, mb), dt = (mb - lc.c) / MB * 60 / S.bpm, one = 1 / S.fps;
    if (S.playing && lc.k >= 0 && dt < FLASH) { g.globalAlpha = dt < one ? 1 : Math.max(0, 1 - (dt - one) / (FLASH - one)); g.fillStyle = '#fff'; g.fillRect(x, y, w, h); g.globalAlpha = 1; }
    g.restore(); g.textAlign = 'left';
    g.strokeStyle = COL.faint; g.lineWidth = 1; g.beginPath(); g.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, 8); g.stroke();
  }

  function lights(g, x, y, w, mb, P) {
    const sig = SIG[S.sig], cur = Math.floor(mb / MB) % P.n, fr = (mb / MB) % 1, gap = w / P.n;
    for (let i = 0; i < P.n; i++) {
      const cx = x + gap * (i + 0.5), acc = sig.acc.includes(i), r = (acc ? 9 : 6) * MON.K, lit = i === cur ? (S.playing ? 1 - fr * 0.7 : 0.6) : 0;
      g.fillStyle = '#1b1b26'; g.beginPath(); g.arc(cx, y, r, 0, 7); g.fill();
      if (lit > 0) { g.globalAlpha = lit; g.fillStyle = i === 0 ? COL.coral : acc ? COL.amber : COL.ink; g.beginPath(); g.arc(cx, y, r, 0, 7); g.fill(); g.globalAlpha = 1; }
    }
  }
  function readout(g, x, y, P, mb) {
    const lc = lastCut(P, mb);
    g.font = mfont(12, 'm'); g.textAlign = 'left';
    if (lc.k < 1) { g.fillStyle = COL.dim; g.fillText(S.playing ? 'first shot' : 'press Play to hear the clicks', x, y); return; }
    const d = lc.c - Math.round(lc.c / MB) * MB, ms = Math.abs(d) * 60 / S.bpm, name = lc.k >= P.starts.length ? 'end' : `cut ${lc.k}`;
    g.fillStyle = d === 0 ? COL.green : COL.coral;
    g.fillText(d === 0 ? `${name} on beat ${beats(lc.c + MB)}` : `${name} ${num(ms, 1)} ms ${d > 0 ? 'after' : 'before'} beat ${beats(Math.round(lc.c / MB) * MB + MB)}`, x, y);
  }
  function drawMonitor(g, t, W, H) {
    const P = S.P, mb = posNow(), m = monGeo(W, MON.K), fw = W - 40, K = MON.K;
    g.fillStyle = COL.bg; g.fillRect(0, 0, W, H);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.font = mfont(22, 'm', '600'); g.fillStyle = COL.ink; g.fillText(timecode(mb), 20, m.tc);
    const bb = barBeat(Math.floor(mb / MB) * MB, P.n), tw = g.measureText(timecode(mb)).width;
    g.textAlign = 'right'; g.font = mfont(12, 'd', '600'); g.fillStyle = COL.dim; g.fillText(`${S.fps} FPS`, W - 20, m.tc - 16 * K);
    g.font = mfont(14, 'm', '600'); g.fillStyle = COL.amber;
    const full = `bar ${bb.replace(':', '  beat ')}`; g.fillText(tw + g.measureText(full).width + 56 <= W ? full : bb, W - 20, m.tc);
    frame(g, 20, m.fy, fw, m.fh, P, mb);
    lights(g, 20, m.ly, Math.min(fw, P.n * 34 * K), mb, P);
    readout(g, 20, m.ry, P, mb);
  }

  function toDesign(e) { const r = cvT.getBoundingClientRect(); return [(e.clientX - r.left) * TL.W / r.width, (e.clientY - r.top) * TL.H / r.height]; }
  const rowAt = y => Math.min(TL.rows - 1, Math.max(0, Math.floor((y - TL.top) / TL.rowH)));
  const mbAt = (x, r) => r * TL.rowMb + (x - TL.x0) / (TL.x1 - TL.x0) * TL.rowMb;
  function cutAt(e) {
    const [x, y] = toDesign(e), r = rowAt(y), P = S.P; let best = -1, bd = e.pointerType === 'touch' ? 22 : 12;
    for (let i = 0; i < P.ends.length && i < MAX_SHOTS; i++) for (const [rr, X] of spots(P.ends[i])) if (rr === r && Math.abs(X - x) < bd) { bd = Math.abs(X - x); best = i; }
    return best;
  }
  function moveCut(i, mb) {
    const P = S.P, s = P.starts[i], last = i + 1 >= P.starts.length, nx = last ? 0 : P.ends[i + 1];
    const lo = Math.max(s + MIN_MB, last ? 0 : nx - MAX_MB), hi = Math.min(s + MAX_MB, last ? MAX_BARS * P.n * MB : nx - MIN_MB);
    const p = Math.min(hi, Math.max(lo, Math.round(mb / P.u) * P.u));
    if (!last) S.shots[i + 1].mb = nx - p;
    S.shots[i].mb = p - s; update();
  }
  function bindPointer() {
    cvT.addEventListener('pointerdown', e => {
      const i = cutAt(e);
      if (i >= 0) { S.drag = i; cvT.setPointerCapture(e.pointerId); e.preventDefault(); return; }
      const [x, y] = toDesign(e), mb = mbAt(x, rowAt(y));
      if (mb >= 0 && mb < S.P.span) anchor(mb, 0);
    });
    cvT.addEventListener('pointermove', e => {
      if (S.drag < 0) { S.hover = cutAt(e); cvT.style.cursor = S.hover >= 0 ? 'ew-resize' : 'pointer'; return; }
      const [x, y] = toDesign(e); moveCut(S.drag, mbAt(x, rowAt(y)));
    });
    const end = () => { S.drag = -1; };
    cvT.addEventListener('pointerup', end); cvT.addEventListener('pointercancel', end);
    cvT.addEventListener('pointerleave', () => { if (S.drag < 0) S.hover = -1; });
  }

  function reset() {
    Object.assign(S, { bpm: 120, sig: '4/4', bars: 16, snap: 'beat', fps: 30, pos: 0 });
    S.shots = DEFAULT.map(([name, b]) => ({ name, mb: b * MB }));
    buildList(); update(); anchor(0, LEAD);
  }
  function bindControls() {
    root.querySelectorAll('.wb-beat-seg button').forEach(b => {
      const btn = /** @type {HTMLButtonElement} */ (b), k = /** @type {HTMLElement} */ (btn.parentElement).dataset.k;
      btn.onclick = () => { S[k] = k === 'fps' ? Number(btn.dataset.v) : btn.dataset.v; update(); };
    });
    root.querySelectorAll('.wb-beat-row input').forEach(n => {
      const inp = /** @type {HTMLInputElement} */ (n), k = inp.dataset.k;
      inp.addEventListener('input', () => { const p = posNow(); S[k] = Number(inp.value); update(); anchor(Math.min(p, S.P.span - 1), 0); });
    });
    playBtn.onclick = play;
    addBtn.onclick = () => { if (S.shots.length >= MAX_SHOTS) return; S.shots.push({ name: `Shot ${S.shots.length + 1}`, mb: SIG[S.sig].n * MB }); buildList(); update(); };
    q('.wb-beat-snapall').onclick = () => { snapCuts(S.shots, S.P.u); update(); };
    q('.wb-beat-reset').onclick = reset;
    const btns = /** @type {NodeListOf<HTMLButtonElement>} */ (root.querySelectorAll('.wb-beat-copy'));
    [cutsEl, ffEl, sayEl].forEach((el, i) => {
      const b = btns[i];
      b.onclick = () => navigator.clipboard.writeText(el.textContent).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1200); }, () => { b.textContent = 'Copy failed'; });
    });
  }

  const stacked = () => matchMedia('(max-width: 700px)').matches;
  reset(); bindControls(); bindPointer();
  new IntersectionObserver(es => { if (!es[es.length - 1].isIntersecting) halt(); }).observe(root);
  document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); });
  addDemo(cvM, (n, cw) => { const W = stacked() ? 440 : 360; MON.K = Math.min(1.6, Math.max(1, W / cw)); return [W, monGeo(W, MON.K).H]; }, drawMonitor);
  addDemo(cvT, () => stacked() ? [440, 380] : [700, 300], drawTimeline);
});
