/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Links and history: a link to a card shows it (clears a search that hides it, opens its folded section), and Back, Forward and reload return to the element that was under the header.
(function () {
  const S = /** @type {any} */ (window).Site;
  const RESTORE_MS = 300, MARK_MS = 150;
  const settle = el => {
    for (const a of document.querySelectorAll('article.ex')) { if (a === el) break; if (a.getClientRects().length) EX.ensure(a); }
    EX.ensure(el);
  };
  S.reveal = hash => {
    const el = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
    if (S.views) S.views.showFor(el);
    if (el) S.pad();
    const on = document.querySelector('main > section.sec.on');
    if (el && el.closest('main') && on && !on.matches('.cat, #index') && S.views && S.views.isViews() && document.body.classList.contains('narrowed')) S.clearSearch();
    const sec = /** @type {HTMLElement} */ (el && el.closest('section.cat')); if (!sec) return;
    if (el.classList.contains('hide') || sec.style.display === 'none') S.clearSearch();
    if (el.classList.contains('fold')) { sec.classList.add('open'); S.view(); }
    if (el.matches('article.ex')) settle(el);
  };
  function mark() {
    const y = S.below(); let m = null, top = 0;
    document.querySelectorAll('section.sec, .part, article.ex').forEach(el => { const r = el.getBoundingClientRect(); if (r.height && r.top <= y) { m = el; top = r.top; } });
    if (m) history.replaceState({ at: [m.id, top] }, '');
  }
  const restore = () => {
    const at = history.state && history.state.at, el = at && document.getElementById(at[0]), t = document.getElementById(location.hash.slice(1));
    if (el && el.getClientRects().length) window.scrollBy({ top: el.getBoundingClientRect().top - at[1], behavior: 'instant' });
    else if (t) t.scrollIntoView({ block: 'start', behavior: 'instant' });
    else if (!location.hash) window.scrollTo({ top: 0, behavior: 'instant' });
  };
  let linkNav = false;
  document.addEventListener('click', e => {
    const t = /** @type {HTMLElement} */ (e.target), a = t.closest('a[href^="#"]');
    if (a) { mark(); S.reveal(a.getAttribute('href')); S.syncURL(true); linkNav = true; setTimeout(() => { linkNav = false; }); }
    if (S.nav.classList.contains('open') && (a || (!S.nav.contains(t) && t !== S.menuBtn))) S.setMenu(false);
  }, true);
  window.addEventListener('hashchange', () => S.reveal(location.hash));
  history.scrollRestoration = 'manual';
  let markT = 0;
  window.addEventListener('scroll', () => { clearTimeout(markT); markT = setTimeout(mark, MARK_MS); }, { passive: true });
  window.addEventListener('popstate', () => { S.dropURLWrite(); S.readURL(); S.view(); S.reveal(location.hash); if (linkNav) linkNav = false; else restore(); });

  S.reveal(location.hash);
  const proofOnLoad = !!new URLSearchParams(location.search).get('proof');
  if (!proofOnLoad && history.state && history.state.at) setTimeout(() => { S.pad(); restore(); }, RESTORE_MS);
  else if (!proofOnLoad && location.hash.startsWith('#ex-')) setTimeout(() => { const el = document.querySelector(location.hash); if (el) { S.pad(); el.scrollIntoView({ block: 'start' }); } }, RESTORE_MS);
})();
