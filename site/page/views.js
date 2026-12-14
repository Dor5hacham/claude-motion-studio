/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// One section at a time: each sidebar entry is its own view with Previous and Next links; a search shows its matches across the catalog; ?view=all shows the whole page as one scroll.
(function () {
  const S = /** @type {any} */ (window).Site;
  const TITLE = document.title, BRAND = 'Motion Studio';
  const order = /** @type {HTMLElement[]} */ (S.links.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(el => el && el.matches('section.sec')));
  const nameOf = sec => { const a = S.links.find(l => l.getAttribute('href') === '#' + sec.id); return a ? a.firstChild.textContent.trim() : sec.id; };
  let cur = null;
  const pager = document.createElement('nav'); pager.className = 'pager'; pager.setAttribute('aria-label', 'Previous and next section');
  const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'viewpick';

  function sectionOf(el) {
    if (!el) return null;
    if (el.classList.contains('part')) { for (let e = el.nextElementSibling, k = 0; e && k < 8; e = e.nextElementSibling, k++) if (e.matches('section.sec')) return e; return null; }
    return /** @type {HTMLElement} */ (el.closest('main section.sec'));
  }
  function fillPager(sec) {
    const i = order.indexOf(sec), prev = order[i - 1], next = order[i + 1];
    pager.innerHTML = (prev ? `<a class="prev" href="#${prev.id}"><small>Previous</small><b></b></a>` : '') + (next ? `<a class="next" href="#${next.id}"><small>Next</small><b></b></a>` : '');
    if (prev) pager.querySelector('.prev b').textContent = nameOf(prev);
    if (next) pager.querySelector('.next b').textContent = nameOf(next);
    sec.appendChild(pager);
  }
  function show(sec) {
    if (!sec || sec === cur) return;
    buildShown(sec); tabsOf(sec);
    if (cur) cur.classList.remove('on');
    sec.classList.add('on'); cur = sec; fillPager(sec);
    document.body.classList.toggle('on-index', sec.id === 'index');
    if (document.body.classList.contains('narrowed')) S.view();
    document.title = sec.id === order[0].id ? TITLE : nameOf(sec) + ': ' + BRAND;
    S.setCurrent(sec.id); syncNear();
  }
  function syncNear() { if (window.EX && EX.nearIn) EX.nearIn(isViews() && !document.body.classList.contains('narrowed') ? cur : null); }
  const isViews = () => document.body.classList.contains('views');
  function setMode(views) {
    document.body.classList.toggle('views', views);
    toggle.textContent = views ? 'Show all on one page' : 'Show one section at a time';
    const u = new URL(location.href);
    if (views) u.searchParams.delete('view'); else u.searchParams.set('view', 'all');
    if (u.href !== location.href) history.replaceState(history.state, '', u);
    syncNear();
  }
  toggle.addEventListener('click', () => {
    const views = !isViews(), at = cur;
    if (views) show(sectionOf(document.getElementById(S.currentId || '')) || cur || order[0]);
    setMode(views);
    if (views && cur) { const u = new URL(location.href); u.hash = cur.id; history.replaceState(history.state, '', u); }
    const target = views ? cur : at;
    if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' });
    if (S.nav.classList.contains('open')) S.setMenu(false);
  });
  window.addEventListener('popstate', () => setMode(isViews()));
  (S.nav.querySelector('.motionpick') || S.nav.querySelector('.stylepick') || S.nav.firstElementChild).after(toggle);

  const tabbed = [];
  function tabsOf(sec) {
    const had = tabbed.find(x => x.sec === sec); if (had || !sec.matches('[data-tabs]')) return had;
    const panes = /** @type {HTMLElement[]} */ ([...sec.querySelectorAll(':scope > .demo')]);
    const bar = document.createElement('div'); bar.className = 'tabbar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Show one tool');
    const pick = p => panes.forEach((x, i) => { x.classList.toggle('tab-on', x === p); bar.children[i].classList.toggle('on', x === p); bar.children[i].setAttribute('aria-pressed', String(x === p)); });
    panes.forEach(p => { const b = document.createElement('button'); b.type = 'button'; const h = p.querySelector('h3'); b.textContent = h ? h.textContent.trim() : p.id; b.addEventListener('click', () => pick(p)); bar.appendChild(b); });
    if (panes.length) { panes[0].before(bar); pick(panes[0]); }
    const t = { sec, panes, pick }; tabbed.push(t); return t;
  }
  S.views = {
    showFor: el => {
      const sec = sectionOf(el) || (el ? null : order[0]); if (!sec) return;
      show(sec);
      if (el && el.classList.contains('part')) window.scrollTo({ top: 0, behavior: 'instant' });
      const t = tabsOf(sec), p = t && t.panes.find(x => x.contains(el));
      if (p) t.pick(p);
    },
    isViews,
    syncNear,
  };
  setMode(new URLSearchParams(location.search).get('view') !== 'all');
  show(sectionOf(location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null) || order[0]);
})();
