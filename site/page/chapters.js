/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Chapters and navigation chrome: header tabs, chapter banner links, the current-section highlight, the mobile menu, reading progress and back to top.
(function () {
  const S = /** @type {any} */ (window).Site;
  const nav = S.nav;
  /** @type {{ name: string, el: HTMLElement, tab: HTMLAnchorElement, links: HTMLAnchorElement[] }[]} */ const groups = S.groups = [];
  [...nav.children].forEach(el => {
    if (el.classList.contains('grp')) groups.push({ name: el.textContent.trim(), el: /** @type {HTMLElement} */ (el), tab: null, links: [] });
    else if (el.tagName === 'A' && groups.length) groups[groups.length - 1].links.push(/** @type {HTMLAnchorElement} */ (el));
  });
  S.groupOf = id => groups.find(g => g.links.some(a => a.getAttribute('href') === '#' + id));
  const tabs = document.getElementById('chapters');
  groups.forEach(g => {
    const part = document.querySelector(`.part[data-grp="${g.name}"]`);
    g.tab = document.createElement('a'); g.tab.textContent = g.name[0] + g.name.slice(1).toLowerCase(); g.tab.href = part ? '#' + part.id : g.links[0].getAttribute('href'); tabs.appendChild(g.tab);
    if (part) g.links.forEach(a => {
      const j = document.createElement('a'); j.href = a.getAttribute('href'); j.textContent = a.firstChild.textContent;
      const c = a.querySelector('.c'); if (c) { const n = document.createElement('span'); n.textContent = c.textContent; j.appendChild(n); }
      part.querySelector('.jump').appendChild(j);
    });
  });
  S.counts = /** @type {[HTMLElement, HTMLElement, string][]} */ ([...document.querySelectorAll('nav.side a[data-cat] .c, .part .jump a span')].map(c => {
    const sec = /** @type {HTMLElement} */ (document.querySelector(c.parentElement.getAttribute('href'))); return [/** @type {HTMLElement} */ (c), sec, c.textContent];
  }).filter(x => x[1]));

  const crumb = document.getElementById('crumb');
  S.setCurrent = (id, grp) => {
    S.currentId = id;
    S.links.forEach(a => { const on = a.getAttribute('href') === '#' + id; a.classList.toggle('cur', on); if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    const a = S.links.find(l => l.getAttribute('href') === '#' + id), g = grp ? groups.find(x => x.name === grp) : S.groupOf(id);
    if (crumb && (a || g)) crumb.textContent = 'MOTION STUDIO / ' + (a ? a.firstChild.textContent : g.name).toUpperCase();
    if (!g) return;
    groups.forEach(x => { x.el.classList.toggle('cur', x === g); x.tab.classList.toggle('cur', x === g); if (x === g) x.tab.setAttribute('aria-current', 'location'); else x.tab.removeAttribute('aria-current'); });
    if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = g.tab.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - g.tab.offsetWidth) / 2;
    document.body.classList.toggle('in-catalog', g.name === 'CATALOG');
  };
  const secs = [...document.querySelectorAll('section.sec, .part')], inBand = new Set();
  const secIO = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) inBand.add(e.target); else inBand.delete(e.target); });
    const s = /** @type {HTMLElement} */ (secs.filter(x => inBand.has(x)).pop()); if (!s) return;
    S.setCurrent(s.id, s.dataset.grp);
  }, { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => secIO.observe(s));

  const menuBtn = S.menuBtn = document.getElementById('menu-btn'), prog = document.getElementById('progress'), toTop = document.getElementById('totop');
  S.setMenu = open => { nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
  menuBtn.onclick = e => { const open = !nav.classList.contains('open'); S.setMenu(open); if (open && !e.detail) /** @type {HTMLElement} */ (nav.querySelector('a.cur') || nav.querySelector('a')).focus(); };
  document.addEventListener('keydown', e => { if (e.key !== 'Escape' || !nav.classList.contains('open')) return; const back = nav.contains(document.activeElement); S.setMenu(false); if (back) menuBtn.focus(); });
  toTop.onclick = () => window.scrollTo({ top: 0 });
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false; const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
      prog.style.width = (max > 0 ? h.scrollTop / max * 100 : 0) + '%'; toTop.classList.toggle('show', h.scrollTop > h.clientHeight);
    });
  }, { passive: true });
})();
