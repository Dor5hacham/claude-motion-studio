/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Page setup: builds the catalog cards, the sidebar counts and the header metrics that the other page modules share through window.Site.
(function () {
  EX.build();
  const S = /** @type {any} */ ({});
  /** @type {any} */ (window).Site = S;
  S.SECTION = { reel: 'The reel', play: 'Playground', combo: 'Combos', style: 'Art styles', type: 'Text in motion', mg: '2D motion graphics', ui: 'App and web UI', sim: 'Simulation and generative', gpu: 'GPU shaders', audio: 'Sound and motion', libs: 'Animation libraries', engine: '3D engine', tools: 'Code-to-video tools', edit: 'Editing tricks', scratch: 'Built from scratch' };
  S.RUNS = { CPU: 'cpu', GPU: 'gpu', WEB: 'web', ENGINE: 'engine' };
  S.nav = document.getElementById('sidenav');
  S.links = /** @type {HTMLAnchorElement[]} */ ([...S.nav.querySelectorAll('a')]);

  let total = 0;
  /** @type {NodeListOf<HTMLAnchorElement>} */ (document.querySelectorAll('nav.side a[data-cat]')).forEach(a => { const n = EX.cards.filter(c => c.cat === a.dataset.cat).length; total += n; const c = document.createElement('span'); c.className = 'c'; c.textContent = String(n); a.appendChild(c); });
  const hub = document.getElementById('hub-count'); if (hub) hub.textContent = total.toLocaleString('en-US');

  S.head = /** @type {HTMLElement} */ (document.querySelector('header.top'));
  S.frow = document.getElementById('filters');
  S.padTop = 0;
  S.pad = () => {
    const r = document.documentElement.style, d = S.frow.style.display, h = S.head.offsetHeight; r.setProperty('--hdr', (S.frow.offsetHeight ? h + S.frow.offsetHeight : h) + 'px');
    S.frow.style.display = 'flex'; const pad0 = h + 14; S.padTop = h + S.frow.offsetHeight + 14; S.frow.style.display = d;
    r.setProperty('--pad0', pad0 + 'px'); r.setProperty('--pad', S.padTop + 'px');
  };
  const ro = new ResizeObserver(S.pad); ro.observe(S.head); ro.observe(S.frow);
  S.below = () => (S.frow.offsetHeight ? S.frow : S.head).getBoundingClientRect().bottom;
})();
