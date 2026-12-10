/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// App and web UI motion, set 3: View Transitions API morphs, an interactive navigation stack and a dust delete.
(function () {
  const { C, clamp01, lerp } = EX;
  const W = 640, H = 360;
  const toStage = (st, e) => { const r = st.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
  const spring = (s, k, c, dt) => { const n = Math.min(24, Math.ceil(dt / 0.006)); const h = n ? dt / n : 0; for (let i = 0; i < n; i++) { s.v += ((s.to - s.x) * k - s.v * c) * h; s.x += s.v * h; } return s.x; };
  const sp = x => ({ x, v: 0, to: x });
  const FINGER = '<div class="u3-f" style="position:absolute;left:0;top:0;z-index:20;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:#ffffff40;border:2px solid #fff;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.4);opacity:0"></div>';
  const CHEV = '<svg viewBox="0 0 10 18" width="10" height="18"><path d="M8 2 2 9l6 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const TRIPS = [
    ['Lofoten', 'Norway', 420, '#253a86', '#9fdcec', '#fff6e0', '#41508f', '#1d1b3a', 'Fjords, fishing huts and a sun that does not set in June.'],
    ['Atacama', 'Chile', 610, '#ff5a36', '#ffd58a', '#fff4dc', '#b9472c', '#6a2216', 'The driest desert on earth under the clearest night sky.'],
    ['Kyoto', 'Japan', 540, '#6f52f0', '#ffa3b5', '#fff0ea', '#5a3fb0', '#2b1d5c', 'Temples at dawn, moss gardens and quiet tea houses.'],
    ['Patagonia', 'Argentina', 720, '#1f6f6b', '#c4ecd6', '#fffbe8', '#3f8f7a', '#123d3a', 'Granite towers, glacier lakes and wind that never stops.'],
    ['Merzouga', 'Morocco', 380, '#2a1f5c', '#ff9a5a', '#ffe9c8', '#d0743e', '#7a3418', 'Orange dunes, camel trails and a night in a desert camp.'],
    ['Vik', 'Iceland', 490, '#0d1830', '#2b8fb0', '#c9f5dd', '#2a3a5a', '#0b0b14', 'Black sand beaches, sea stacks and the northern lights.'],
  ];
  const RID = ['polygon(0 100%,0 64%,14% 46%,27% 60%,41% 32%,55% 58%,68% 42%,83% 60%,100% 48%,100% 100%)', 'polygon(0 100%,0 72%,19% 54%,34% 66%,52% 38%,70% 64%,86% 50%,100% 62%,100% 100%)', 'polygon(0 100%,0 56%,11% 66%,29% 36%,44% 58%,61% 44%,78% 28%,91% 56%,100% 46%,100% 100%)'];
  const ICON = {
    shuffle: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h3c5 0 7 10 12 10h3M18 14l3 3-3 3M3 17h3c2 0 3-1 4-3M21 7h-3c-2 0-3 1-4 3M18 4l3 3-3 3"/></svg>',
    moon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/></svg>',
  };
  const vtn = (nm, cls, i) => `view-transition-name:ui3v-${nm}${i};view-transition-class:ui3v-${cls} ui3v-x ui3v-k${i};`;
  const SEL = (p, x = '') => `.ui3v-app${x}${p},:root.ui3v-doc${x}${p}`;
  const springAt = (t, w, z) => { if (z > 0.999) return 1 - (1 + w * t) * Math.exp(-w * t); const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t)); };

  function springCurve(resp, bounce) {
    const z = 1 - bounce, w = 2 * Math.PI / resp, T = Math.min(3, 6.9 / (z * w)), pts = [];
    for (let i = 0; i <= 40; i++) pts.push(i === 40 ? '1' : springAt(i / 40 * T, w, z).toFixed(4));
    return { ms: Math.round(T * 1000), lin: `linear(${pts.join(',')})` };
  }

  function vtCssBase() {
    return `.ui3v-app{position:absolute;inset:0;overflow:hidden;background:var(--bg);color:var(--ink);font:13px Segoe UI;--bg:#efe8dc;--surf:#fbf8f2;--ink:#1d1b3a;--mut:#7a748a;--acc:#ff5a36;--on:#fff;--line:rgba(29,27,58,.08);--sh:rgba(29,27,58,.22);--thumb:#fff}
.ui3v-app.dark{--bg:#100f1c;--surf:#1d1b33;--ink:#f4efe6;--mut:#9490ad;--acc:#ffb020;--on:#1d1b3a;--line:rgba(244,239,230,.09);--sh:rgba(0,0,0,.55);--thumb:#3b3866}
.ui3v-app button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}
.ui3v-top{position:absolute;left:24px;right:24px;top:12px;height:36px;display:flex;align-items:center;gap:8px}
.ui3v-head{font:700 24px Bahnschrift;white-space:nowrap}
.ui3v-app button.ui3v-back{display:flex;align-items:center;gap:6px;font:600 16px Bahnschrift;color:var(--acc)}
.ui3v-cnt{margin:6px auto 0 4px;color:var(--mut);font-size:12px;white-space:nowrap}
.ui3v-sp{margin-left:auto}
.ui3v-seg{position:relative;display:flex;padding:3px;border-radius:11px;background:var(--line)}
.ui3v-app .ui3v-seg button{position:relative;width:54px;height:26px;font:600 12px Segoe UI;color:var(--mut)}
.ui3v-app .ui3v-seg button.on{color:var(--ink)}
.ui3v-thumb{position:absolute;left:3px;top:3px;width:54px;height:26px;border-radius:8px;background:var(--thumb);box-shadow:0 1px 4px var(--sh)}
.ui3v-app .ui3v-ib{width:32px;height:32px;border-radius:10px;background:var(--line);display:grid;place-items:center}
.ui3v-mode svg+svg,.dark .ui3v-mode svg:first-child{display:none}.dark .ui3v-mode svg+svg{display:block}
.ui3v-grid{position:absolute;left:24px;right:24px;top:60px;display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.ui3v-list{position:absolute;left:24px;right:24px;top:58px;display:flex;flex-direction:column;gap:6px}
.ui3v-tile,.ui3v-sheet{position:relative;border-radius:14px;background:var(--surf);box-shadow:0 1px 2px var(--line),0 10px 24px -12px var(--sh);cursor:pointer;transition:transform .35s cubic-bezier(.2,.8,.2,1)}
.ui3v-tile:hover{transform:translateY(-3px)}
.ui3v-grid .ui3v-tile{height:136px}.ui3v-list .ui3v-tile{height:42px;border-radius:12px}
.ui3v-hero{position:absolute;overflow:hidden;background:linear-gradient(var(--s1),var(--s2))}
.ui3v-hero:before{content:'';position:absolute;left:60%;top:16%;height:44%;aspect-ratio:1;border-radius:50%;background:var(--sun);box-shadow:0 0 22px var(--sun)}
.ui3v-hero i{position:absolute;inset:0;background:var(--m1);clip-path:var(--r1)}
.ui3v-hero b{position:absolute;inset:34% 0 0;background:var(--m2);clip-path:var(--r2)}
.ui3v-grid .ui3v-hero{left:8px;right:8px;top:8px;height:78px;border-radius:10px}
.ui3v-list .ui3v-hero{left:5px;top:5px;width:58px;height:32px;border-radius:8px}
.ui3v-tt,.ui3v-st,.ui3v-pr{position:absolute;white-space:nowrap}
.ui3v-tt{font:700 15px Bahnschrift}.ui3v-st{color:var(--mut);font-size:12px}
.ui3v-pr{font:700 12px Bahnschrift;font-style:normal;padding:4px 9px;border-radius:99px;background:var(--ink);color:var(--bg)}
.ui3v-grid .ui3v-tt{left:12px;top:95px}.ui3v-grid .ui3v-st{left:12px;top:115px}.ui3v-grid .ui3v-pr{right:10px;top:103px}
.ui3v-list .ui3v-tt{left:76px;top:5px;font-size:14px}.ui3v-list .ui3v-st{left:76px;top:22px;font-size:11.5px}.ui3v-list .ui3v-pr{right:10px;top:10px}
.ui3v-sheet{position:absolute;left:24px;right:24px;top:58px;height:290px;border-radius:18px;cursor:zoom-out}
.ui3v-sheet .ui3v-hero{left:10px;right:10px;top:10px;height:146px;border-radius:12px}
.ui3v-sheet .ui3v-tt{left:20px;top:166px;font-size:32px}.ui3v-sheet .ui3v-st{left:22px;top:208px;font-size:13px}
.ui3v-sheet .ui3v-pr{right:18px;top:174px;font-size:15px;padding:9px 18px;background:var(--acc);color:var(--on)}
.ui3v-ln{position:absolute;left:20px;width:310px;top:234px;margin:0;color:var(--mut);line-height:1.4;text-wrap:balance}
.ui3v-chips{position:absolute;right:18px;top:240px;display:flex;gap:6px}
.ui3v-chips span{padding:4px 10px;border-radius:99px;background:var(--line);font-size:11.5px;white-space:nowrap}`;
  }

  function vtCssVT() {
    const s = SEL;
    return `${s('::view-transition')}{pointer-events:none}
${s('::view-transition-old(root)')},${s('::view-transition-new(root)')}{animation:none}
${s('::view-transition-old(*.ui3v-card)')},${s('::view-transition-new(*.ui3v-card)')},${s('::view-transition-old(*.ui3v-hero)')},${s('::view-transition-new(*.ui3v-hero)')}{height:100%}
${s('::view-transition-old(*.ui3v-hero)')},${s('::view-transition-new(*.ui3v-hero)')}{object-fit:cover}
${s('::view-transition-old(*.ui3v-x):only-child')}{animation:ui3v-out .32s cubic-bezier(.4,0,1,1) both}
${s('::view-transition-new(*.ui3v-x):only-child')}{animation:ui3v-in .5s cubic-bezier(.2,.8,.2,1) both}
${s('::view-transition-new(*.ui3v-line):only-child')}{animation:ui3v-up .55s cubic-bezier(.2,.8,.2,1) both}
.ui3v-flat *{view-transition-name:none!important}
@keyframes ui3v-out{to{opacity:0;transform:scale(.86);filter:blur(4px)}}
@keyframes ui3v-in{from{opacity:0;transform:scale(.9)}}
@keyframes ui3v-up{from{opacity:0;transform:translateY(14px)}}`;
  }

  function vtDyn(V, focus, origin) {
    const L = V.L, sc = springCurve(L.p.resp, L.p.bounce), fade = Math.round(Math.min(sc.ms, L.p.resp * 700)), fp = V.order.indexOf(focus);
    let css = `${SEL('::view-transition-group(*)')}{animation-duration:${sc.ms}ms;animation-timing-function:${sc.lin}}${SEL('::view-transition-old(*)')},${SEL('::view-transition-new(*)')}{animation-duration:${fade}ms}`;
    V.order.forEach((id, k) => {
      const d = Math.round(L.p.stagger * (fp >= 0 ? Math.abs(k - fp) : k)), nm = `(*.ui3v-k${id})`;
      css += `${SEL('::view-transition-group' + nm)},${SEL('::view-transition-old' + nm)},${SEL('::view-transition-new' + nm)}{animation-delay:${d}ms!important}`;
    });
    const b = Math.round(sc.ms * 0.25);
    css += `${SEL('::view-transition-new(ui3v-l0)')}{animation-delay:${b}ms!important}${SEL('::view-transition-new(ui3v-l1)')}{animation-delay:${b + 2 * L.p.stagger}ms!important}`;
    if (origin) css += `${SEL('::view-transition-new(root)', '.ui3v-theme')}{animation:ui3v-rev ${L.p.reveal}ms cubic-bezier(.7,0,.25,1) both}@keyframes ui3v-rev{from{clip-path:circle(0 at ${origin})}to{clip-path:circle(150% at ${origin})}}`;
    return css;
  }

  function vtHero(i, nm) { const T = TRIPS[i]; return `<div class="ui3v-hero" style="${nm}--s1:${T[3]};--s2:${T[4]};--sun:${T[5]};--m1:${T[6]};--m2:${T[7]};--r1:${RID[i % 3]};--r2:${RID[(i + 1) % 3]}"><i></i><b></b></div>`; }
  function vtParts(i, price) { const T = TRIPS[i]; return `${vtHero(i, vtn('h', 'hero', i))}<b class="ui3v-tt" style="${vtn('t', 'txt', i)}">${T[0]}</b><span class="ui3v-st" style="${vtn('s', 'txt', i)}">${T[1]}</span><em class="ui3v-pr" style="${vtn('p', 'txt', i)}">${price}$${T[2]}</em>`; }
  function vtTile(i) { return `<div class="ui3v-tile" data-act="open:${i}" style="${vtn('c', 'card', i)}">${vtParts(i, '')}</div>`; }
  function vtDetail(i) {
    return `<div class="ui3v-sheet" data-act="back" style="${vtn('c', 'card', i)}">${vtParts(i, 'Book ')}<p class="ui3v-ln" style="view-transition-name:ui3v-l0;view-transition-class:ui3v-line">${TRIPS[i][8]}</p><div class="ui3v-chips" style="view-transition-name:ui3v-l1;view-transition-class:ui3v-line"><span>6 nights</span><span>Aug to Sep</span><span>Rated 4.9</span></div></div>`;
  }
  function vtDraw(V) {
    const mode = `<button class="ui3v-ib ui3v-mode" data-act="theme" style="view-transition-name:ui3v-mode" aria-label="Theme">${ICON.moon}${ICON.sun}</button>`;
    if (V.view === 'detail') { V.app.innerHTML = `<div class="ui3v-top"><button class="ui3v-back" data-act="back" style="view-transition-name:ui3v-head">${CHEV}Trips</button><span class="ui3v-sp"></span>${mode}</div>${vtDetail(V.sel)}`; return; }
    const on = V.view === 'list' ? 1 : 0;
    const seg = `<div class="ui3v-seg" style="view-transition-name:ui3v-seg"><i class="ui3v-thumb" style="view-transition-name:ui3v-thumb;transform:translateX(${on * 54}px)"></i><button data-act="grid" class="${on ? '' : 'on'}" style="view-transition-name:ui3v-g0">Grid</button><button data-act="list" class="${on ? 'on' : ''}" style="view-transition-name:ui3v-g1">List</button></div>`;
    V.app.innerHTML = `<div class="ui3v-top"><b class="ui3v-head" style="view-transition-name:ui3v-head">Trips</b><span class="ui3v-cnt" style="view-transition-name:ui3v-cnt">6 places for 2027</span>${seg}<button class="ui3v-ib" data-act="shuffle" style="view-transition-name:ui3v-shuf" aria-label="Shuffle">${ICON.shuffle}</button>${mode}</div><div class="ui3v-${V.view}">${V.order.map(vtTile).join('')}</div>`;
  }

  function vtRun(V, focus, theme, apply) {
    const app = V.app, root = document.documentElement, el = /** @type {any} */ (app), doc = /** @type {any} */ (document);
    const go = () => { apply(); vtDraw(V); };
    const scoped = typeof el.startViewTransition === 'function';
    if (!scoped && typeof doc.startViewTransition !== 'function') { go(); return; }
    app.classList.remove('ui3v-theme', 'ui3v-flat'); root.classList.remove('ui3v-doc', 'ui3v-theme');
    const host = scoped ? app : root, cls = scoped ? ['ui3v-on'] : ['ui3v-doc'];
    if (theme) cls.push('ui3v-theme');
    let origin = null;
    if (theme) {
      const b = app.querySelector('[data-act=theme]').getBoundingClientRect(), a = scoped ? app.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
      origin = `${((b.left + b.width / 2 - a.left) / a.width * 100).toFixed(1)}% ${((b.top + b.height / 2 - a.top) / a.height * 100).toFixed(1)}%`;
    }
    V.dyn.textContent = vtDyn(V, focus, origin);
    const id = ++V.seq; host.classList.add(...cls); app.classList.toggle('ui3v-flat', theme);
    const vt = (scoped ? el : doc).startViewTransition(go);
    const done = () => { if (id !== V.seq) return; host.classList.remove(...cls); app.classList.remove('ui3v-flat'); };
    vt.ready.catch(() => {}); vt.updateCallbackDone.catch(() => {}); vt.finished.then(done, done);
  }

  function vtAct(V, a) {
    if (a === 'theme') { vtRun(V, -1, true, () => V.app.classList.toggle('dark')); return; }
    if (a === 'back') { if (V.view === 'detail') vtRun(V, V.sel, false, () => { V.view = V.prev; }); return; }
    if (a === 'grid' || a === 'list') { if (V.view !== a) vtRun(V, -1, false, () => { V.view = a; }); return; }
    if (a === 'shuffle') {
      vtRun(V, -1, false, () => {
        const b = V.order.slice();
        for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(V.rnd() * (i + 1)); const t = b[i]; b[i] = b[j]; b[j] = t; }
        V.order = b.join() === V.order.join() ? b.reverse() : b;
      });
      return;
    }
    const i = +a.split(':')[1];
    if (V.view !== 'detail') vtRun(V, i, false, () => { V.prev = V.view; V.view = 'detail'; V.sel = i; });
  }

  const VT_STEPS = [[1, '.ui3v-tile:nth-child(2)'], [3, '[data-act=back]'], [4.6, '[data-act=list]'], [6.2, '[data-act=shuffle]'], [7.8, '[data-act=theme]'], [9.6, '[data-act=grid]'], [11.2, '.ui3v-tile:nth-child(6)'], [13.2, '[data-act=back]'], [14.8, '[data-act=shuffle]'], [16.4, '[data-act=theme]']];
  const VT_LOOP = 18;

  function vtFrame(V, t, dt) {
    V.now = t;
    if (t - V.userAt < 5) { V.finger.style.opacity = '0'; V.auto = 0; V.lastLt = 0; return; }
    V.auto += dt; const lt = V.auto % VT_LOOP, last = V.lastLt; V.lastLt = lt;
    let ni = 0, press = false;
    for (let i = VT_STEPS.length - 1; i >= 0; i--) {
      const s0 = +VT_STEPS[i][0];
      if (s0 > lt) ni = i;
      if (lt >= s0 && lt < s0 + 0.16) press = true;
      if ((last < s0 && s0 <= lt) || (lt < last && (s0 > last || s0 <= lt))) { const el = /** @type {HTMLElement} */ (V.st.querySelector(String(VT_STEPS[i][1]))); if (el) el.click(); }
    }
    const tg = (ni !== V.ni || t - V.tq > 0.3) ? V.st.querySelector(String(VT_STEPS[ni][1])) : null;
    if (tg) { const r = tg.getBoundingClientRect(), s = V.st.getBoundingClientRect(); V.tx = (r.left + r.width / 2 - s.left) * W / s.width; V.ty = (r.top + r.height / 2 - s.top) * H / s.height; V.ni = ni; V.tq = t; }
    const k = 1 - Math.exp(-dt * 6); V.fx += (V.tx - V.fx) * k; V.fy += (V.ty - V.fy) * k;
    V.finger.style.opacity = String(Math.min(1, V.auto * 2)); V.finger.style.transform = `translate(${V.fx.toFixed(1)}px,${V.fy.toFixed(1)}px) scale(${press ? 0.8 : 1})`;
  }

  EX.add({
    cat: 'ui', id: 'ui3-viewtx', kind: 'dom', title: 'View Transitions API', aka: 'startViewTransition, view-transition-name, shared element transition, magic move, circular theme reveal, spring easing with CSS linear()', tool: 'View Transitions API (element-scoped, document fallback) + CSS linear() spring easing', runs: 'WEB',
    notice: 'Every photo, title and price has its own view-transition-name. A click changes the DOM inside one callback; the browser takes snapshots of the old and new states and morphs each named pair, so the grid, the list and the detail page are three plain layouts with no animation code. The spring is a CSS linear() curve sampled from a damped spring, the stagger is an animation-delay per view-transition-class, and the theme switch clips the new snapshot with a circle that grows from the button. Click a trip, Grid or List, shuffle, or the moon.',
    use: 'route and page changes, master to detail, layout switches, filters and sorting, theme switches, any state change that should morph instead of cut',
    params: [
      { key: 'resp', label: 'Spring response', min: 0.2, max: 1.2, step: 0.05, value: 0.5, unit: ' s', dec: 2 },
      { key: 'bounce', label: 'Bounce', min: 0, max: 0.6, step: 0.05, value: 0.2, dec: 2 },
      { key: 'stagger', label: 'Stagger', min: 0, max: 60, step: 2, value: 18, unit: ' ms' },
      { key: 'reveal', label: 'Theme reveal', min: 300, max: 1500, step: 50, value: 750, unit: ' ms' },
    ],
    prompt: 'Morph a trips app between grid, list and detail with the View Transitions API: give each card, photo, title, country and price a unique view-transition-name plus a view-transition-class, and change the DOM inside element.startViewTransition() (fall back to document.startViewTransition(), then to an instant swap). Animate ::view-transition-group(*) with a spring written as CSS linear(): sample a damped spring with a response of {resp} and a bounce of {bounce} at 40 points and use its settle time as the duration. Delay each trip by {stagger} per step away from the clicked card, fade cards that leave with ::view-transition-old(*.card):only-child to scale 0.86 and blur 4 px, and slide new text up 14 px. For the theme switch drop the names, keep the old snapshot still and grow clip-path: circle() on ::view-transition-new(root) from the button centre to 150% in {reveal}.',
    setup(st, L) {
      st.innerHTML = `<style>${vtCssBase()}\n${vtCssVT()}</style><style></style><div class="ui3v-app"></div>${FINGER}`;
      const V = { st, L, app: /** @type {HTMLElement} */ (st.querySelector('.ui3v-app')), dyn: st.querySelectorAll('style')[1], finger: /** @type {HTMLElement} */ (st.querySelector('.u3-f')), view: 'grid', prev: 'grid', sel: 0, order: [0, 1, 2, 3, 4, 5], rnd: EX.rng(11), seq: 0, now: 0, userAt: -99, auto: 0, lastLt: 0, fx: 700, fy: 420, tx: 700, ty: 420, ni: -1, tq: -9 };
      vtDraw(V);
      V.app.onclick = e => { const b = /** @type {Element} */ (e.target).closest('[data-act]'); if (b) vtAct(V, /** @type {HTMLElement} */ (b).dataset.act); };
      st.onpointerdown = st.onpointermove = () => { V.userAt = V.now; };
      return (t, dt) => vtFrame(V, t, dt);
    },
  });

  const NAVP = /** @type {[string, any[][]][]} */ ([
    ['Settings', [['Wi-Fi', 'Home 5G', C.cyan, 'W', 1], ['Bluetooth', 'On', C.violet, 'B'], ['Cellular', '', C.green, 'C'], ['Notifications', '', C.coral, 'N'], ['Focus', '', C.violet, 'F'], ['Battery', '82%', C.green, 'B']]],
    ['Wi-Fi', [['Home 5G', 'Connected', C.green, '', 2], ['Studio', '', '#8a86a0', ''], ['Cafe Lumen', '', '#8a86a0', ''], ['Guest', '', '#8a86a0', ''], ['Lab', '', '#8a86a0', '']]],
    ['Home 5G', [['Auto-join', 'On'], ['IP address', '192.168.1.24'], ['Router', '192.168.1.1'], ['Signal', 'Excellent'], ['Band', '5 GHz']]],
  ]);
  const NV = { SW: 192 };
  const WIFI = '<svg viewBox="0 0 20 16" width="14" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2 6a11 11 0 0 1 16 0M5 9.5a6.5 6.5 0 0 1 10 0"/><circle cx="10" cy="13" r="1.7" fill="currentColor" stroke="none"/></svg>';
  const CHEVR = '<svg class="c" viewBox="0 0 8 14" width="7" height="12"><path d="M1.5 1.5 6.5 7l-5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function navCss() {
    return `.u3n-bg{position:absolute;inset:0;background:radial-gradient(120% 100% at 18% 30%,#2b2652,#12101f 72%)}
.u3n-phone{position:absolute;left:34px;top:10px;width:206px;height:340px;border-radius:34px;background:#07060c;box-shadow:0 0 0 1.5px #3a3658,0 24px 50px rgba(0,0,0,.55)}
.u3n-scr{position:absolute;left:7px;top:7px;width:192px;height:326px;border-radius:27px;overflow:hidden;background:#d9d4ca;touch-action:none;cursor:grab;font:13px Segoe UI;color:#1d1b3a;user-select:none}
.u3n-pg{position:absolute;inset:0;background:#f2efe8;box-shadow:-12px 0 24px rgba(13,11,30,.28)}
.u3n-lt{position:absolute;left:14px;top:46px;font:600 26px Bahnschrift;line-height:1.2;white-space:nowrap}
.u3n-grp{position:absolute;left:8px;right:8px;top:88px;border-radius:12px;background:#fff;overflow:hidden;box-shadow:0 1px 2px rgba(29,27,58,.06)}
.u3n-row{display:flex;align-items:center;gap:8px;height:34px;padding:0 10px;border-top:1px solid #eeeaf3}
.u3n-row:first-child{border-top:0}
.u3n-row[data-go]{cursor:pointer}.u3n-row[data-go]:hover{background:#f6f3ff}
.u3n-row i{width:20px;height:20px;border-radius:6px;display:grid;place-items:center;font:700 11px Bahnschrift;font-style:normal;flex:none}
.u3n-row span{flex:1;white-space:nowrap}
.u3n-row em{font-style:normal;color:#8a86a0;font-size:11.5px;white-space:nowrap}
.u3n-row .c{flex:none;color:#b9b4c8}
.u3n-dim{position:absolute;inset:0;background:#0b0a16;opacity:0;pointer-events:none}
.u3n-nav{position:absolute;left:0;top:0;right:0;height:60px;z-index:10;pointer-events:none}
.u3n-bk,.u3n-bl{position:absolute;left:0;top:0;color:#7a5cff;pointer-events:auto;cursor:pointer;visibility:hidden;transform-origin:0 0;white-space:nowrap}
.u3n-bl{font:600 14px Bahnschrift;line-height:1.2}
.u3n-sb{position:absolute;left:0;right:0;top:0;height:24px;display:flex;justify-content:space-between;align-items:center;padding:0 22px 0 26px;font:700 11px Bahnschrift;z-index:11;pointer-events:none}
.u3n-sb span{width:19px;height:9px;border-radius:3px;border:1.5px solid #1d1b3a;box-sizing:border-box;background:linear-gradient(90deg,#1d1b3a 70%,transparent 70%) content-box;padding:1px}
.u3n-pn{position:absolute;left:272px;top:16px;width:346px;color:#f4efe6;font:12px Segoe UI}
.u3n-pn h4{margin:0;font:700 19px Bahnschrift}
.u3n-pn p{margin:5px 0 0;color:#a29ebf;line-height:1.4}
.u3n-pn canvas{position:absolute;left:0;top:70px;width:346px;height:170px}
.u3n-st{position:absolute;left:0;top:256px;display:flex;gap:8px}
.u3n-st div{width:110px;height:60px;border-radius:12px;background:rgba(255,255,255,.06);padding:9px 11px;box-sizing:border-box}
.u3n-st small{display:block;color:#a29ebf;font-size:11px}
.u3n-st b{display:block;margin-top:3px;font:700 20px Bahnschrift}`;
  }

  function navRow(r) {
    const [lb, de, col, gl, go] = r;
    const icon = col ? `<i style="background:${gl ? col : 'none'};color:${gl ? '#fff' : col}">${gl || WIFI}</i>` : '';
    return `<div class="u3n-row"${go ? ` data-go="${go}"` : ''}>${icon}<span>${lb}</span><em>${de}</em>${go ? CHEVR : ''}</div>`;
  }

  function navHtml() {
    const pages = NAVP.map((p, k) => `<div class="u3n-pg" style="z-index:${k + 1}"><div class="u3n-lt">${p[0]}</div><div class="u3n-grp">${p[1].map(navRow).join('')}</div><div class="u3n-dim"></div></div>`).join('');
    const nav = `<div class="u3n-bk" data-back="1">${CHEV}</div>` + [1, 2].map(k => `<div class="u3n-bl" data-back="1">${NAVP[k - 1][0]}</div>`).join('');
    const stats = [['Finger speed', '0 px/s'], ['Projected drag', '0%'], ['Decision', 'Idle']].map(s => `<div><small>${s[0]}</small><b>${s[1]}</b></div>`).join('');
    return `<style>${navCss()}</style><div class="u3n-bg"></div><div class="u3n-phone"><div class="u3n-scr">${pages}<div class="u3n-nav">${nav}</div><div class="u3n-sb"><b>9:41</b><span></span></div></div></div><div class="u3n-pn"><h4>Interactive back swipe</h4><p>Drag the page to the right. On release, its speed is projected forward to choose between pop and stay.</p><canvas width="692" height="340"></canvas><div class="u3n-st">${stats}</div></div>${FINGER}`;
  }

  function navPush(N) { if (N.n >= 3) return; const s = N.s[N.n]; if (s.x < 0.002) { s.x = 0; s.v = 0; } s.to = 1; N.n++; }
  function navPop(N, v) { if (N.n <= 1) return; N.n--; const s = N.s[N.n]; s.to = 0; s.v = v; }
  function navPress(N, x, tgt) { N.drag = { x0: x, s0: N.s[N.n - 1].x, lx: x, lt: N.now, v: 0, on: false, tgt }; }
  function navMove(N, x) {
    const d = N.drag; if (!d) return;
    if (!d.on && Math.abs(x - d.x0) > 6 && N.n > 1) d.on = true;
    if (!d.on) return;
    if (N.now - d.lt >= 0.012) { d.v = lerp(d.v, (x - d.lx) / (N.now - d.lt), 0.6); d.lx = x; d.lt = N.now; }
    const top = N.s[N.n - 1], p = d.s0 - (x - d.x0) / NV.SW;
    top.x = p > 1 ? 1 + (p - 1) * 0.2 : Math.max(0, p); top.v = 0; top.to = top.x;
  }
  function navRelease(N, L) {
    const d = N.drag; N.drag = null; if (!d) return;
    if (!d.on) { if (d.tgt === 'back') navPop(N, 0); else if (d.tgt === 'go') navPush(N); return; }
    const vx = N.now - d.lt > 0.1 ? 0 : d.v, top = N.s[N.n - 1], vp = -vx / NV.SW, proj = top.x + vp * L.p.proj, pop = 1 - proj > L.p.thr;
    const m = N.marks[N.mi++ % 4]; m.t = N.now; m.D = N.n - 2 + top.x; m.Dp = N.n - 2 + proj; m.pop = pop;
    N.stats[0].textContent = Math.round(vx) + ' px/s'; N.stats[1].textContent = Math.round((1 - proj) * 100) + '%';
    N.stats[2].textContent = pop ? 'Pop' : 'Stay'; N.stats[2].style.color = pop ? C.coral : C.green;
    if (pop) navPop(N, vp); else { top.to = 1; top.v = vp; }
  }

  function navLayout(N, L) {
    const SW = NV.SW, par = L.p.par;
    for (let k = 0; k < 3; k++) {
      const pk = k ? N.s[k].x : 1, q = k < 2 ? N.s[k + 1].x : 0, on = k === 0 || k < N.n || pk > 0.002, upOn = k < 2 && (k + 1 < N.n || q > 0.002);
      N.pages[k].style.visibility = on ? 'visible' : 'hidden';
      N.pages[k].style.transform = `translate3d(${((1 - pk) * SW - par * SW * clamp01(q)).toFixed(2)}px,0,0)`;
      N.dims[k].style.opacity = (0.22 * clamp01(q)).toFixed(3);
      N.lts[k].style.opacity = upOn ? '0' : '1';
      if (!k) continue;
      const lb = N.lab[k - 1], m = clamp01(pk), u = clamp01(q);
      lb.style.visibility = on ? 'visible' : 'hidden';
      if (k === 1) { N.chev.style.visibility = lb.style.visibility; N.chev.style.transform = `translate(${(10 + (1 - m) * 26).toFixed(2)}px,26px)`; N.chev.style.opacity = clamp01(m * 1.6 - 0.4).toFixed(3); }
      if (!on) continue;
      const c = [lerp(29, 122, m), lerp(27, 92, m), lerp(58, 255, m)].map(Math.round);
      lb.style.transform = `translate(${(lerp(14, 27, m) - 64 * u).toFixed(2)}px,${lerp(46, 25, m).toFixed(2)}px) scale(${lerp(26 / 14, 1, m).toFixed(3)})`;
      lb.style.color = `rgb(${c})`; lb.style.opacity = clamp01(1 - u * 2.2).toFixed(3);
    }
  }

  function navPlot(N, L) {
    const g = N.pg, X0 = 66, X1 = 336, Y0 = 16, Y1 = 146, w = X1 - X0, yOf = D => Y1 - Math.max(-0.15, Math.min(2.15, D)) / 2 * (Y1 - Y0);
    g.clearRect(0, 0, 346, 170); g.font = '600 11px Segoe UI'; g.textAlign = 'right'; g.textBaseline = 'middle';
    const D = N.s[1].x + N.s[2].x;
    for (let k = 0; k < 3; k++) { const y = yOf(k); g.fillStyle = Math.abs(D - k) < 0.5 ? '#f4efe6' : '#6f6b8c'; g.fillText(NAVP[k][0], X0 - 10, y); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(X0, y, w, 1); }
    g.textAlign = 'left';
    if (N.n > 1) { const y = yOf(N.n - 1 - L.p.thr); g.strokeStyle = 'rgba(255,176,32,.75)'; g.lineWidth = 1; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X0, y); g.lineTo(X1, y); g.stroke(); g.setLineDash([]); g.fillStyle = C.amber; g.fillText('pop line', X0 + 4, y - 8); }
    g.lineWidth = 2.5; g.lineJoin = 'round'; g.lineCap = 'round';
    let md = -1;
    for (let j = 0; j < 240; j++) {
      const i = (N.head + 1 + j) % 240, x = X0 + j / 239 * w, y = yOf(N.buf[i]), m = N.mode[i];
      if (m !== md) { if (md >= 0) { g.lineTo(x, y); g.stroke(); } g.strokeStyle = m ? C.coral : C.cyan; g.beginPath(); g.moveTo(x, y); md = m; } else g.lineTo(x, y);
    }
    g.stroke(); g.fillStyle = md ? C.coral : C.cyan; g.beginPath(); g.arc(X1, yOf(N.buf[N.head]), 4, 0, 7); g.fill();
    for (const mk of N.marks) {
      const age = N.now - mk.t; if (age > 3.9) continue;
      const x = X1 - age / 4 * w, x2 = x + L.p.proj / 4 * w, col = mk.pop ? C.coral : C.green;
      g.strokeStyle = col; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x, yOf(mk.D)); g.lineTo(x2, yOf(mk.Dp)); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.arc(x2, yOf(mk.Dp), 4, 0, 7); g.stroke(); g.fillStyle = col; g.textAlign = x2 > X1 - 30 ? 'right' : 'left'; g.fillText(mk.pop ? 'pop' : 'stay', x2 + (x2 > X1 - 30 ? -8 : 7), yOf(mk.Dp) + (x2 > X1 - 30 ? 12 : 0)); g.textAlign = 'left';
    }
    g.fillStyle = '#6f6b8c'; g.fillText('last 4 s', X0, 162); g.fillStyle = C.coral; g.fillText('finger', X1 - 104, 162); g.fillStyle = C.cyan; g.fillText('spring', X1 - 52, 162);
  }

  const NAV_KEYS = [[0, 330, 400, 0], [0.8, 137, 122, 0], [0.95, 137, 122, 1, 'go'], [1.1, 137, 122, 0], [2.3, 150, 124, 0], [2.45, 150, 124, 1, 'go'], [2.6, 150, 124, 0], [3.6, 66, 214, 0], [3.75, 66, 214, 1], [4.85, 150, 220, 1], [5.15, 150, 220, 1], [5.2, 150, 220, 0], [6.1, 64, 200, 0], [6.25, 64, 200, 1], [6.45, 132, 196, 0, 'in'], [7.5, 92, 51, 0], [7.65, 92, 51, 1, 'back'], [7.8, 92, 51, 0], [8.8, 330, 400, 0]];
  function navGhost(N, L, dt) {
    N.auto += dt; const lt = N.auto % 8.8;
    let i = 0; for (let j = 0; j < NAV_KEYS.length - 1; j++) if (+NAV_KEYS[j][0] <= lt) i = j;
    const a = NAV_KEYS[i], b = NAV_KEYS[i + 1], u = clamp01((lt - +a[0]) / (+b[0] - +a[0])), e = b[4] === 'in' ? u * u : EX.ease.inOut(u);
    const x = lerp(+a[1], +b[1], e), y = lerp(+a[2], +b[2], e), d0 = +a[3];
    if (d0 && !N.fDown) navPress(N, x, a[4] || null); else if (!d0 && N.fDown) navRelease(N, L);
    N.fDown = d0; if (d0) navMove(N, x);
    N.finger.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${d0 ? 0.82 : 1})`;
    N.finger.style.opacity = String(clamp01(Math.min(lt * 3, (8.7 - lt) * 3)));
  }

  function navFrame(N, t, dt) {
    N.now = t; const L = N.L;
    if (!N.user && t - N.userAt > 4) navGhost(N, L, dt);
    else { if (N.fDown) { N.fDown = 0; if (!N.user) navRelease(N, L); } N.auto = 0; N.finger.style.opacity = '0'; }
    const k = Math.pow(2 * Math.PI / L.p.resp, 2), c = 2 * Math.sqrt(k), live = N.drag && N.drag.on;
    for (let i = 1; i < 3; i++) { const s = N.s[i]; if (live && i === N.n - 1) continue; spring(s, k, c, dt); if (s.x < 0) { s.x = 0; s.v = 0; } }
    if (live) N.stats[0].textContent = Math.round(N.drag.v) + ' px/s';
    navLayout(N, L);
    N.acc += dt;
    for (let i = 0; i < 4 && N.acc >= 1 / 60; i++) { N.acc -= 1 / 60; N.head = (N.head + 1) % 240; N.buf[N.head] = N.s[1].x + N.s[2].x; N.mode[N.head] = live ? 1 : 0; }
    if (N.acc > 0.1) N.acc = 0;
    navPlot(N, L);
  }

  EX.add({
    cat: 'ui', id: 'ui3-navstack', kind: 'dom', title: 'Navigation stack with interactive back swipe', aka: 'push and pop transition, swipe back gesture, UINavigationController, interruptible transition, large title to back button', tool: 'Pointer events + JavaScript (progress-driven transition, velocity projection, springs)', runs: 'WEB',
    notice: 'Tap a row to push the next page: it slides in over the old one, which moves left at a slower speed and dims, and the old large title flies up into the back button. Drag a page to the right to go back: the finger drives the whole transition, and on release the page projects its speed forward to choose between pop and cancel, then a spring carries on at the finger speed. The graph plots the stack position over time, coral while the finger drives it and cyan while the spring does.',
    use: 'mobile app navigation, drill-down settings, master to detail on phones, any screen change that the user can scrub and cancel halfway',
    params: [
      { key: 'par', label: 'Parallax', min: 0, max: 0.6, step: 0.05, value: 0.3, dec: 2 },
      { key: 'thr', label: 'Pop past', min: 0.2, max: 0.8, step: 0.05, value: 0.5, dec: 2 },
      { key: 'proj', label: 'Velocity projection', min: 0, max: 0.4, step: 0.02, value: 0.18, unit: ' s', dec: 2 },
      { key: 'resp', label: 'Spring response', min: 0.2, max: 0.8, step: 0.02, value: 0.38, unit: ' s', dec: 2 },
    ],
    prompt: 'iOS style navigation stack with an interactive back swipe: on push the new page slides in from the right edge while the page under it moves left by {par} of its width and dims to 22% black, and the old large title flies into the back button (translate, scale from 26 px to 14 px, colour to the accent) while the chevron fades in. Dragging the top page right sets the transition progress directly (1 minus drag over width, rubber band past the start). On release project the finger velocity {proj} ahead and pop if the projected drag passes {thr} of the width, else spring back. Hand the finger velocity to a critically damped spring with a response of {resp}, so push, pop and cancel can be interrupted at any point. Plot the stack position over time next to the phone.',
    setup(st, L) {
      st.innerHTML = navHtml();
      const q = s => /** @type {HTMLElement[]} */ (Array.from(st.querySelectorAll(s)));
      const N = { st, L, scr: q('.u3n-scr')[0], pages: q('.u3n-pg'), lts: q('.u3n-lt'), dims: q('.u3n-dim'), chev: q('.u3n-bk')[0], lab: q('.u3n-bl'), finger: q('.u3-f')[0], stats: q('.u3n-st b'), s: [sp(1), sp(0), sp(0)], n: 1, drag: null, now: 0, userAt: -99, user: false, auto: 0, fDown: 0, buf: new Float32Array(240), mode: new Uint8Array(240), head: 0, acc: 0, marks: [0, 1, 2, 3].map(() => ({ t: -99, D: 0, Dp: 0, pop: false })), mi: 0, pg: /** @type {HTMLCanvasElement} */ (st.querySelector('.u3n-pn canvas')).getContext('2d') };
      N.pg.setTransform(2, 0, 0, 2, 0, 0);
      N.scr.onpointerdown = e => {
        const el = /** @type {Element} */ (e.target);
        N.userAt = N.now; N.user = true; N.fDown = 0; N.scr.setPointerCapture(e.pointerId); N.scr.style.cursor = 'grabbing';
        navPress(N, toStage(st, e).x, el.closest('[data-go]') ? 'go' : el.closest('[data-back]') ? 'back' : null);
      };
      N.scr.onpointermove = e => { if (N.user) navMove(N, toStage(st, e).x); };
      N.scr.onpointerup = N.scr.onpointercancel = () => { if (N.user) { N.user = false; N.userAt = N.now; navRelease(N, L); } N.scr.style.cursor = ''; };
      st.onpointermove = () => { N.userAt = N.now; };
      return (t, dt) => navFrame(N, t, dt);
    },
  });

  const NX = 296, NTOP = 20, NW = 320, NH = 58, NG = 8;
  const NOTES = [
    ['Calendar', C.coral, '10', 'Design review', 'Motion pass for the onboarding, room 4', 'now'],
    ['Messages', C.green, 'M', 'Maya', 'The new easing feels so much better', '2m'],
    ['Weather', C.cyan, 'W', 'Clear tonight', 'Low of 4 degrees, wind from the west', '9m'],
    ['Music', C.violet, 'Q', 'Now playing', 'Slow honey, Amber Lane', '14m'],
    ['Fitness', C.amber, 'F', 'Close your rings', 'You are 12 minutes from your goal', '21m'],
    ['Mail', '#4a7dff', '@', 'Render finished', 'reel_v3_final_final.mp4 is ready', '32m'],
    ['Bank', C.green, '$', 'Payment received', 'Studio rent, 1,200.00', '1h'],
    ['Photos', C.coral, 'P', 'Memories', 'Summer in Lofoten, 48 photos', '2h'],
  ];
  const dustInside = (x, y) => { const r = 16, cx = Math.min(Math.max(x, r), NW - r), cy = Math.min(Math.max(y, r), NH - r); return (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r; };
  const dustPool = n => ({ n, cur: 0, x: new Float32Array(n), y: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n), age: new Float32Array(n), del: new Float32Array(n), life: new Float32Array(n), col: new Uint32Array(n), st: new Uint8Array(n), own: new Uint8Array(n), sz: new Uint8Array(n), lx: new Uint16Array(n), ly: new Uint16Array(n) });

  function dustWall() {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), lg = g.createLinearGradient(0, 0, W, H);
    lg.addColorStop(0, '#16142e'); lg.addColorStop(0.5, '#43297e'); lg.addColorStop(1, '#e8553a');
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
    const blob = (x, y, r, c) => { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); };
    blob(600, 400, 320, 'rgba(255,176,32,.55)'); blob(40, 20, 280, 'rgba(43,196,230,.32)'); blob(250, 260, 220, 'rgba(122,92,255,.35)');
    const id = g.getImageData(0, 0, W, H), d = id.data, r = EX.rng(5);
    for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 10; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(id, 0, 0);
    dustLockFace(g);
    return cv;
  }

  function dustLockFace(g) {
    g.fillStyle = 'rgba(244,239,230,.95)'; g.strokeStyle = g.fillStyle; g.lineWidth = 2; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.beginPath(); g.arc(48, 31, 5, Math.PI, 0); g.stroke(); g.beginPath(); g.roundRect(41, 31, 14, 10, 2); g.fill();
    g.font = '600 15px Segoe UI'; g.fillText('Thursday, 10 December', 40, 76);
    g.font = '300 112px Bahnschrift'; g.fillText('9:41', 30, 180);
    const WG = [[C.green, 0.82, '82', 'battery'], [C.cyan, 0.4, '4\u00b0', 'tonight'], [C.amber, 0.7, '70', 'move']];
    g.textAlign = 'center';
    WG.forEach(([col, v, txt, lab], i) => {
      const x = 64 + i * 62, y = 232;
      g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(x, y, 24, 0, 7); g.fill();
      g.lineCap = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(x, y, 19, 0, 7); g.stroke();
      g.strokeStyle = String(col); g.beginPath(); g.arc(x, y, 19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * +v); g.stroke();
      g.fillStyle = '#f4efe6'; g.font = '700 14px Bahnschrift'; g.fillText(String(txt), x, y + 5);
      g.fillStyle = 'rgba(244,239,230,.65)'; g.font = '600 10px Segoe UI'; g.fillText(String(lab), x, y + 40);
    });
    g.textAlign = 'left'; g.lineCap = 'butt';
  }

  function dustNote(g, k) {
    const [app, col, glyph, title, body, when] = NOTES[k];
    g.clearRect(0, 0, NW, NH); g.textBaseline = 'alphabetic';
    g.fillStyle = 'rgba(250,247,242,0.88)'; g.beginPath(); g.roundRect(0, 0, NW, NH, 16); g.fill();
    g.fillStyle = col; g.beginPath(); g.roundRect(12, 13, 32, 32, 8); g.fill();
    g.fillStyle = '#fff'; g.font = '700 14px Bahnschrift'; g.textAlign = 'center'; g.fillText(glyph, 28, 34);
    g.fillStyle = '#7a748a'; g.font = '600 10px Segoe UI'; g.textAlign = 'right'; g.fillText(when, NW - 14, 19);
    g.textAlign = 'left'; g.fillText(app.toUpperCase(), 56, 19);
    g.fillStyle = '#1d1b3a'; g.font = '700 13px Segoe UI'; g.fillText(title, 56, 35);
    g.fillStyle = '#4a4660'; g.font = '12px Segoe UI'; g.fillText(body, 56, 50);
  }

  function dustRetarget(D, from, d0, step, instant) {
    for (let j = from; j < D.list.length; j++) { const s = D.slots[D.list[j]]; s.ty = NTOP + j * (NH + NG); s.tAt = D.now + d0 + (j - from) * step; if (instant) s.y.x = s.y.to = s.ty; }
  }

  function dustSpawn(D, instant) {
    const si = D.slots.findIndex(s => !s.inList && !s.dying); if (si < 0) return;
    const s = D.slots[si]; s.note = D.next++ % NOTES.length; dustNote(s.g, s.note);
    s.inList = true; s.h.x = s.h.to = 0; D.list.unshift(si);
    s.ty = NTOP; s.y.x = instant ? NTOP : NTOP - 26; s.y.to = NTOP; s.y.v = 0; s.a.x = instant ? 1 : 0; s.a.to = 1; s.tAt = 0;
    dustRetarget(D, 1, instant ? 0 : 0.02, 0.03, instant);
    D.lastSpawn = D.now;
  }

  function dustShatter(D, si, cx, cy, L) {
    const s = D.slots[si], P = D.P, gr = L.p.grain, y0 = s.y.x, rnd = D.rnd;
    D.tg.clearRect(0, 0, NW, NH); D.tg.drawImage(D.wall, NX, y0, NW, NH, 0, 0, NW, NH); D.tg.drawImage(s.cv, 0, 0);
    const px = new Uint32Array(D.tg.getImageData(0, 0, NW, NH).data.buffer), lx0 = cx - NX, ly0 = cy - y0;
    let made = 0, cur = P.cur, full = false;
    for (let y = 0; y < NH && !full; y += gr) {
      for (let x = 0; x < NW; x += gr) {
        if (!dustInside(x + gr / 2, y + gr / 2)) continue;
        let i = -1; for (let k = 0; k < P.n && i < 0; k++) { const j = (cur + k) % P.n; if (!P.st[j]) i = j; }
        if (i < 0) { full = true; break; }
        const dx = x - lx0, dy = y - ly0, dd = Math.hypot(dx, dy) || 1;
        P.st[i] = 1; P.own[i] = si; P.lx[i] = x; P.ly[i] = y; P.x[i] = NX + x; P.y[i] = y0 + y; P.sz[i] = gr; P.age[i] = 0;
        P.del[i] = L.p.sweep * dd / NW + rnd() * 0.12; P.life[i] = 0.7 + rnd() * 1.1;
        P.vx[i] = dx / dd * 40 + 15 + rnd() * 50; P.vy[i] = dy / dd * 40 - 25 - rnd() * 60;
        P.col[i] = px[y * NW + x] & 0xffffff; made++; cur = (i + 1) % P.n;
      }
    }
    P.cur = cur; s.left = made; s.gr = gr; s.dying = made > 0;
  }

  function dustDelete(D, si, x, y, L) {
    const j = D.list.indexOf(si); if (j < 0) return;
    D.list.splice(j, 1); const s = D.slots[si]; s.inList = false; s.y.v = 0; s.y.to = s.y.x; s.h.x = 0;
    dustShatter(D, si, x, y, L); dustRetarget(D, j, L.p.sweep * 0.75 + 0.1, 0.045, false); D.lastDel = D.now;
  }

  function dustHit(D, x, y) {
    if (x < NX || x > NX + NW) return -1;
    for (const si of D.list) { const s = D.slots[si]; if (y >= s.y.x && y <= s.y.x + NH) return si; }
    return -1;
  }

  function dustStep(D, L, dt) {
    const P = D.P, f = D.field, damp = Math.exp(-1.2 * dt), tb = L.p.turb * 260, dr = L.p.drift * 1.2;
    let live = 0;
    for (let i = 0; i < P.n; i++) {
      const s = P.st[i]; if (!s) continue;
      P.age[i] += dt; live++;
      if (s === 1) { if (P.age[i] >= P.del[i]) { const o = D.slots[P.own[i]]; P.st[i] = 2; P.age[i] = 0; o.g.clearRect(P.lx[i], P.ly[i], o.gr, o.gr); if (--o.left <= 0) o.dying = false; } continue; }
      if (P.age[i] >= P.life[i]) { P.st[i] = 0; continue; }
      const x = P.x[i], y = P.y[i], c = (Math.min(17, Math.max(0, y / 20 | 0)) * 32 + Math.min(31, Math.max(0, x / 20 | 0))) * 2;
      const rk = 0.55 + (i * 2654435761 % 1000) / 1000 * 0.9;
      let ax = f[c] * tb + dr * 0.75 * rk, ay = f[c + 1] * tb - dr * rk;
      const wx = x - D.px, wy = y - D.py, w2 = wx * wx + wy * wy;
      if (w2 < 4900) { const k = (1 - Math.sqrt(w2) / 70) * 6; ax += D.pvx * k; ay += D.pvy * k; }
      P.vx[i] = (P.vx[i] + ax * dt) * damp; P.vy[i] = (P.vy[i] + ay * dt) * damp;
      P.x[i] = x + P.vx[i] * dt; P.y[i] = y + P.vy[i] * dt;
    }
    D.live = live;
  }

  function dustRender(D) {
    if (!D.live) return;
    const P = D.P, b = D.buf; b.fill(0);
    for (let i = 0; i < P.n; i++) {
      if (P.st[i] !== 2) continue;
      const u = 1 - P.age[i] / P.life[i], a = (u * u * (3 - 2 * u) * 255) | 0, s = u > 0.45 ? P.sz[i] : Math.max(1, P.sz[i] - 1);
      const x = P.x[i] | 0, y = P.y[i] | 0; if (x < 0 || y < 0 || x > W - s || y > H - s) continue;
      const c = ((a << 24) | P.col[i]) >>> 0;
      for (let yy = 0; yy < s; yy++) for (let xx = 0; xx < s; xx++) b[(y + yy) * W + x + xx] = c;
    }
    D.pg.putImageData(D.img, 0, 0); D.g.drawImage(D.pcv, 0, 0);
  }

  function dustScene(D) {
    const g = D.g, n = D.list.length; g.globalAlpha = 1; g.drawImage(D.wall, 0, 0); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = 'rgba(244,239,230,.82)'; g.font = '600 13px Segoe UI'; g.fillText(n + (n === 1 ? ' notification' : ' notifications'), 40, 302);
    g.fillStyle = 'rgba(244,239,230,.6)'; g.font = '12px Segoe UI'; g.fillText('Tap one to clear it, then stir the dust', 40, 322);
    for (const s of D.slots) {
      if (!s.inList && !s.dying) continue;
      const a = s.dying ? 1 : clamp01(s.a.x), k = s.dying ? 1 : (0.94 + 0.06 * s.a.x) * (1 + 0.018 * s.h.x), w = NW * k, h = NH * k;
      g.globalAlpha = a; g.drawImage(s.cv, NX + NW / 2 - w / 2, s.y.x + NH / 2 - h / 2, w, h);
    }
    g.globalAlpha = 1;
  }

  function dustAuto(D, L, dt) {
    D.auto += dt; const ph = D.auto % 2.6, cyc = Math.floor(D.auto / 2.6);
    if (cyc !== D.cycle) { D.cycle = cyc; const k = D.list.length; D.tgt = k > 1 ? D.list[1 + Math.floor(D.rnd() * (k - 1))] : -1; D.ox = 30 + D.rnd() * 260; D.oy = 12 + D.rnd() * 34; D.fired = false; }
    const s = D.tgt >= 0 ? D.slots[D.tgt] : null;
    let tx = 560, ty = 390;
    if (D.fired) { tx = D.fx0 + 80; ty = D.fy0 - 60; } else if (s && s.inList) { tx = NX + D.ox; ty = s.y.x + D.oy; }
    const k = 1 - Math.exp(-dt * (D.fired ? 2.5 : 7)), ox = D.fx, oy = D.fy;
    D.fx += (tx - D.fx) * k; D.fy += (ty - D.fy) * k;
    if (dt > 0) { D.px = D.fx; D.py = D.fy; D.pvx = (D.fx - ox) / dt; D.pvy = (D.fy - oy) / dt; }
    D.fDown = ph > 1.1 && ph < 1.26;
    if (!D.fired && ph >= 1.1 && s && s.inList) { D.fired = true; D.fx0 = D.fx; D.fy0 = D.fy; dustDelete(D, D.tgt, D.fx, D.fy, L); }
  }

  function dustFrame(D, t, dt) {
    D.now = t; const L = D.L, autoOn = t - D.userAt > 4, g = D.g;
    if (autoOn) dustAuto(D, L, dt); else { D.auto = 0; D.cycle = -1; }
    const dec = Math.exp(-dt * 5); D.pvx *= dec; D.pvy *= dec;
    if (D.list.length < 5 && t - D.lastDel > L.p.sweep + 0.5 && t - D.lastSpawn > 1.2) dustSpawn(D, false);
    const hov = autoOn ? -1 : dustHit(D, D.px, D.py);
    for (const si of D.list) { const s = D.slots[si]; if (t >= s.tAt) s.y.to = s.ty; spring(s.y, 260, 24, dt); spring(s.a, 160, 18, dt); s.h.to = si === hov ? 1 : 0; spring(s.h, 300, 22, dt); }
    g.canvas.style.cursor = hov >= 0 ? 'pointer' : '';
    if (D.live) { const f = D.field, z = t * 0.35; for (let j = 0; j < 18; j++) for (let i = 0; i < 32; i++) { const c = (j * 32 + i) * 2; f[c] = EX.noise(i * 0.21, j * 0.21, z) - 0.5; f[c + 1] = EX.noise(i * 0.21 + 40, j * 0.21, z) - 0.5; } }
    dustStep(D, L, dt); dustScene(D); dustRender(D);
    if (autoOn) { g.globalAlpha = Math.min(1, D.auto * 2); g.fillStyle = 'rgba(255,255,255,.25)'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(D.fx, D.fy, D.fDown ? 12 : 15, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1; }
  }

  EX.add({
    cat: 'ui', id: 'ui3-dust', title: 'Dust delete', aka: 'Thanos snap delete, Telegram dust effect, disintegrate to particles, pixel dissolve, clear notification', tool: 'Canvas 2D (getImageData pixel sampling, particle pool written into one ImageData, noise flow field)', runs: 'CPU',
    notice: 'Tap a notification and it turns to dust from the point you touched. At that moment its pixels are copied into a particle pool; each particle waits for a delay set by its distance from the tap, then erases its own pixel from the card and drifts away on a noise flow field, so the card erodes in a wave. The cards below close the gap with staggered springs, new ones drop in from the top, and the pointer stirs the dust as it moves through it.',
    use: 'delete and dismiss feedback, clearing notifications or messages, archive actions, any destructive action that should feel final but soft',
    params: [
      { key: 'grain', label: 'Grain', min: 1, max: 4, step: 1, value: 1, unit: ' px' },
      { key: 'sweep', label: 'Sweep time', min: 0.2, max: 1.5, step: 0.05, value: 0.7, unit: ' s', dec: 2 },
      { key: 'drift', label: 'Drift', min: 0, max: 160, step: 5, value: 70, unit: ' px/s' },
      { key: 'turb', label: 'Turbulence', min: 0, max: 3, step: 0.1, value: 1.2 },
    ],
    prompt: 'Telegram style dust delete for a notification card: on tap copy the card pixels with getImageData every {grain} into a fixed particle pool. Give each particle a delay of {sweep} times its distance from the tap point over the card width, plus up to 0.12 s of jitter; when the delay runs out erase that pixel from the card with clearRect and set the particle free with a 25 px/s push away from the tap, an up and right drift of {drift}, a noise flow field of strength {turb}, damping of 1.2 per second and a 0.8 to 1.7 s fade. Write all particles into one ImageData per frame. Use springs (stiffness 260, damping 24) staggered by 45 ms per card; once 75% of the sweep has passed close the gap with those springs, drop new cards in from the top, and push the dust with the pointer velocity within 70 px.',
    setup(st, L) {
      const tmp = document.createElement('canvas'), pcv = document.createElement('canvas'); tmp.width = NW; tmp.height = NH; pcv.width = W; pcv.height = H;
      const pg = pcv.getContext('2d'), img = pg.createImageData(W, H);
      const D = { g: st.getContext('2d'), L, wall: dustWall(), tg: tmp.getContext('2d', { willReadFrequently: true }), pg, pcv, img, buf: new Uint32Array(img.data.buffer), P: dustPool(48000), field: new Float32Array(32 * 18 * 2), slots: [], list: [], rnd: EX.rng(29), now: 0, userAt: -99, auto: 0, cycle: -1, tgt: -1, ox: 0, oy: 0, fired: false, fx: 600, fy: 390, fx0: 0, fy0: 0, fDown: false, px: -999, py: -999, pvx: 0, pvy: 0, lastTs: 0, lastDel: -9, lastSpawn: -9, next: 0, live: 0 };
      for (let i = 0; i < 8; i++) { const cv = document.createElement('canvas'); cv.width = NW; cv.height = NH; D.slots.push({ cv, g: cv.getContext('2d'), note: 0, y: sp(0), a: sp(1), h: sp(0), ty: 0, tAt: 0, dying: false, inList: false, left: 0, gr: 2 }); }
      for (let i = 0; i < 5; i++) dustSpawn(D, true);
      st.onpointermove = e => {
        const p = toStage(st, e), dtm = Math.max(0.008, (e.timeStamp - D.lastTs) / 1000);
        if (D.px > -900) { D.pvx = lerp(D.pvx, (p.x - D.px) / dtm, 0.5); D.pvy = lerp(D.pvy, (p.y - D.py) / dtm, 0.5); }
        D.px = p.x; D.py = p.y; D.lastTs = e.timeStamp; D.userAt = D.now;
      };
      st.onpointerdown = e => { const p = toStage(st, e), si = dustHit(D, p.x, p.y); D.userAt = D.now; if (si >= 0) dustDelete(D, si, p.x, p.y, L); };
      st.onpointerleave = () => { D.px = D.py = -999; };
      return (t, dt) => dustFrame(D, t, dt);
    },
  });
})();
