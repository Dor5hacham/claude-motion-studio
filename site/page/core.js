/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Page setup: builds the catalog cards, the sidebar counts and the header metrics that the other page modules share through window.Site.
(function () {
  EX.build();
  const S = /** @type {any} */ ({});
  /** @type {any} */ (window).Site = S;
  S.SECTION = { reel: 'The reel, scene by scene', play: 'Playground', combo: 'Combos', style: 'Art styles', type: 'Text in motion', mg: '2D motion graphics', ui: 'App and web UI', sim: 'Simulation and generative', gpu: 'GPU shaders', audio: 'Sound and motion', libs: 'Animation libraries', engine: '3D engines (Blender, Unreal)', tools: 'Code-to-video tools', edit: 'Editing tricks', scratch: 'Built from scratch' };
  S.RUNS = { CPU: 'cpu', GPU: 'gpu', WEB: 'web', ENGINE: 'engine' };
  S.nav = document.getElementById('sidenav');
  S.links = /** @type {HTMLAnchorElement[]} */ ([...S.nav.querySelectorAll('a')]);

  let total = 0;
  /** @type {NodeListOf<HTMLAnchorElement>} */ (document.querySelectorAll('nav.side a[data-cat]')).forEach(a => { const n = EX.cards.filter(c => c.cat === a.dataset.cat).length; total += n; const c = document.createElement('span'); c.className = 'c'; c.textContent = String(n); a.appendChild(c); });
  const hub = document.getElementById('hub-count'); if (hub) hub.textContent = total.toLocaleString('en-US');

  S.head = /** @type {HTMLElement} */ (document.querySelector('header.top'));
  S.frow = document.getElementById('filters');
  S.padTop = 0;
  let rowH = 0, rowOld = true, vars = '';
  const setPad = () => {
    const h = S.head.offsetHeight, shown = S.frow.offsetHeight;
    if (shown) { rowH = shown; rowOld = false; }
    S.padTop = h + rowH + 14;
    const next = [h + shown, h + 14, S.padTop].join(); if (next === vars) return; vars = next;
    const r = document.documentElement.style; r.setProperty('--hdr', h + shown + 'px'); r.setProperty('--pad0', h + 14 + 'px'); r.setProperty('--pad', S.padTop + 'px');
  };
  S.pad = () => {
    if (rowOld && !S.frow.offsetHeight) { const d = S.frow.style.display; S.frow.style.display = 'flex'; rowH = S.frow.offsetHeight; S.frow.style.display = d; rowOld = false; }
    setPad();
  };
  const ro = new ResizeObserver(() => { if (!S.frow.offsetHeight) rowOld = true; setPad(); }); ro.observe(S.head); ro.observe(S.frow);
  S.below = () => (S.frow.offsetHeight ? S.frow : S.head).getBoundingClientRect().bottom;
})();
