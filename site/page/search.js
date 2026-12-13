/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Search, catalog filters and folding: matching cards and index rows, counts, the empty state, the / and Esc keys and the search state in the address.
(function () {
  const S = /** @type {any} */ (window).Site;
  const FOLD = 6, URL_KEYS = { q: 'q', kind: 'show', runs: 'runs' }, URL_GAP_MS = 100, SAY_MS = 700;
  const q = S.q = /** @type {HTMLInputElement} */ (document.getElementById('q')), hint = document.getElementById('qhint'), fcount = document.getElementById('fcount');
  const filt = S.filt = { kind: '', runs: '' };
  const noRes = document.createElement('div'); noRes.className = 'noresults'; noRes.id = 'noresults'; noRes.hidden = true;
  noRes.innerHTML = '<p></p><button type="button"></button>';
  document.getElementById('part-catalog').after(noRes);
  const announce = document.getElementById('announce'); let sayT = 0;
  EX.cards.forEach(c => { const a = document.getElementById('ex-' + c.id); if (!a) return; a.dataset.kind = c.kind === 'video' ? 'clip' : 'live'; a.dataset.sliders = c.params ? '1' : ''; a.dataset.runs = c.runs; });
  const cats = /** @type {HTMLElement[]} */ ([...document.querySelectorAll('section.cat')]);
  const heads = /** @type {[HTMLElement, HTMLElement[]][]} */ ([...document.querySelectorAll('.group-head')].map(h => {
    const s = []; for (let e = h.nextElementSibling; e && e.matches('section.cat'); e = e.nextElementSibling) s.push(e); return [h, s];
  }));
  const arts = /** @type {HTMLElement[]} */ ([...document.querySelectorAll('article.ex')]);
  const segs = S.segs = /** @type {HTMLElement[]} */ ([...document.querySelectorAll('#filters .seg')]);
  const fits = (a, f, v) => f === 'runs' ? a.dataset.runs === v : v === 'sliders' ? a.dataset.sliders === '1' : a.dataset.kind === v;
  const match = (a, s) => (!s || a.dataset.search.includes(s)) && (!filt.kind || fits(a, 'kind', filt.kind)) && (!filt.runs || a.dataset.runs === filt.runs);
  const matches = n => n === 1 ? '1 card matches' : `${n} cards match`;
  const setSeg = S.setSeg = (seg, b) => { seg.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); filt[seg.dataset.f] = b.dataset.v; };
  segs.forEach(seg => setSeg(seg, seg.querySelector('button.on')));
  segs.forEach(seg => seg.querySelectorAll('button').forEach(b => { const n = document.createElement('span'); n.className = 'n'; b.append(' ', n); }));

  function segCounts(s) {
    segs.forEach(seg => {
      const other = segs.find(x => x !== seg), of = other.dataset.f, ov = filt[of];
      const base = arts.filter(a => (!s || a.dataset.search.includes(s)) && (!ov || fits(a, of, ov)));
      seg.querySelectorAll('button').forEach(b => { b.querySelector('.n').textContent = String(b.dataset.v ? base.filter(a => fits(a, seg.dataset.f, b.dataset.v)).length : base.length); });
    });
  }
  function showCards(s, narrowed) {
    let shown = 0;
    cats.forEach(sec => {
      let k = 0; const cards = /** @type {NodeListOf<HTMLElement>} */ (sec.querySelectorAll('article.ex'));
      cards.forEach(a => { const hit = match(a, s); a.classList.toggle('hide', !hit); a.classList.toggle('fold', hit && !narrowed && ++k > FOLD); if (hit) shown++; });
      sec.style.display = narrowed && !sec.querySelector('article.ex:not(.hide)') ? 'none' : '';
      const b = /** @type {HTMLButtonElement} */ (sec.querySelector('button.more'));
      if (b) { b.hidden = narrowed; b.textContent = sec.classList.contains('open') ? 'Show fewer' : `Show all ${cards.length} examples (${cards.length - FOLD} more)`; }
    });
    heads.forEach(([h, list]) => { h.style.display = list.every(x => x.style.display === 'none') ? 'none' : ''; });
    return shown;
  }
  function showRows(s, narrowed) {
    S.learnRows.forEach(tr => tr.classList.toggle('hide', !((!s || tr.dataset.search.includes(s)) && (!filt.kind || filt.kind === 'live') && (!filt.runs || tr.dataset.runs === filt.runs))));
    S.counts.forEach(([c, sec, total]) => { const n = narrowed ? sec.querySelectorAll('article.ex:not(.hide)').length : 0; c.textContent = narrowed ? String(n) : total; c.parentElement.classList.toggle('none', narrowed && !n); });
    S.cardRows.forEach(([tr, a]) => tr.classList.toggle('hide', !a || a.classList.contains('hide')));
    S.indexGroups.forEach(b => { const rows = [...b.rows].slice(1), n = rows.filter(tr => !tr.classList.contains('hide')).length; b.classList.toggle('hide', !n); b.rows[0].querySelector('span').textContent = narrowed ? n + ' of ' + rows.length : String(rows.length); });
  }
  let wasNarrowed = false, preY = 0;
  const view = S.view = () => {
    const s = q.value.trim().toLowerCase(), filtered = !!(filt.kind || filt.runs), narrowed = !!s || filtered;
    if (narrowed && !wasNarrowed) preY = scrollY;
    const back = !narrowed && wasNarrowed && S.views && S.views.isViews();
    wasNarrowed = narrowed;
    const shown = showCards(s, narrowed); showRows(s, narrowed);
    const onIndex = document.body.classList.contains('views') && document.body.classList.contains('on-index');
    const rows = S.learnRows.concat(S.cardRows.map(x => x[0])).filter(tr => !tr.classList.contains('hide')).length;
    const found = onIndex ? rows : shown, say = onIndex ? (rows === 1 ? '1 entry matches' : `${rows} entries match`) : matches(shown);
    noRes.hidden = !(narrowed && !found);
    const home = onIndex ? document.getElementById('tech-index') : document.getElementById('part-catalog');
    if (noRes.previousElementSibling !== home) home.after(noRes);
    const what = s && filtered ? ['this search and these filters', 'search and filters'] : s ? ['this search', 'search'] : ['these filters', 'filters'];
    noRes.querySelector('p').textContent = 'No ' + (onIndex ? 'entry' : 'card') + ' matches ' + what[0] + '.'; noRes.querySelector('button').textContent = 'Clear ' + what[1];
    segCounts(s);
    hint.textContent = s ? (onIndex ? say : matches(shown)) + (filtered ? ' with the filters' : '') : '';
    fcount.textContent = filtered && !s ? matches(shown) + ' the filters' : '';
    document.body.classList.toggle('narrowed', narrowed);
    clearTimeout(sayT); sayT = setTimeout(() => { announce.textContent = narrowed ? say : ''; }, SAY_MS);
    if (back) window.scrollTo({ top: preY, behavior: 'instant' });
    return { s, shown };
  };

  cats.forEach(sec => {
    const gal = sec.querySelector('.gal'); if (gal.querySelectorAll('article.ex').length <= FOLD) return;
    const b = document.createElement('button'); b.className = 'more'; gal.after(b);
    b.onclick = () => { const open = sec.classList.toggle('open'); view(); if (!open) sec.scrollIntoView({ block: 'start', behavior: 'instant' }); };
  });

  let urlT = 0, urlAt = 0;
  const writeURL = () => {
    const u = new URL(location.href), v = { q: q.value.trim(), kind: filt.kind, runs: filt.runs };
    Object.keys(URL_KEYS).forEach(k => { if (v[k]) u.searchParams.set(URL_KEYS[k], v[k]); else u.searchParams.delete(URL_KEYS[k]); });
    if (u.href !== location.href) history.replaceState(history.state, '', u);
  };
  S.syncURL = (now = false) => {
    clearTimeout(urlT);
    const wait = now ? 0 : urlAt + URL_GAP_MS - performance.now();
    if (wait <= 0) { urlAt = performance.now(); writeURL(); } else urlT = setTimeout(() => { urlAt = performance.now(); writeURL(); }, wait);
  };
  S.dropURLWrite = () => clearTimeout(urlT);
  S.readURL = () => {
    const p = new URLSearchParams(location.search);
    q.value = p.get('q') || '';
    segs.forEach(seg => { const b = /** @type {HTMLElement} */ ([...seg.querySelectorAll('button')].find(x => x.dataset.v === (p.get(URL_KEYS[seg.dataset.f]) || ''))); if (b) setSeg(seg, b); });
  };
  S.clearSearch = () => { q.value = ''; segs.forEach(seg => setSeg(seg, seg.querySelector('button[data-v=""]'))); view(); S.syncURL(true); };

  const cardInView = () => arts.some(a => { const r = a.getBoundingClientRect(); return r.height > 0 && r.bottom > S.below() && r.top < innerHeight; });
  const toFirst = () => {
    const first = document.querySelector('article.ex:not(.hide)'); if (!first || !first.getClientRects().length) return;
    const top = first.getBoundingClientRect().top; if (top >= S.below() && top < innerHeight) return;
    S.pad(); window.scrollBy({ top: top - S.padTop });
  };
  q.addEventListener('input', () => { const { s, shown } = view(); S.syncURL(); if (s && shown) toFirst(); });
  q.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    if (q.value) { q.value = ''; view(); S.syncURL(); } else q.blur();
  });
  document.addEventListener('keydown', e => {
    const t = /** @type {HTMLElement} */ (e.target);
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (t.closest('[role="listbox"]') || document.querySelector('nav.side.open') || document.body.classList.contains('galley-modal')) return;
    e.preventDefault(); q.focus(); q.select();
  });
  segs.forEach(seg => seg.addEventListener('click', e => {
    const b = e.target instanceof Element ? /** @type {HTMLElement} */ (e.target.closest('button')) : null; if (!b) return;
    const saw = cardInView(); setSeg(seg, b); view(); S.syncURL(); if (saw && !cardInView()) toFirst();
  }));
  noRes.querySelector('button').addEventListener('click', () => {
    S.clearSearch();
    const top = document.getElementById('part-catalog');
    /** @type {HTMLElement} */ (top.getClientRects().length ? top : document.querySelector('main > section.sec.on') || top).scrollIntoView({ block: 'start', behavior: 'instant' }); q.focus({ preventScroll: true });
  });
  S.readURL();
  view();
})();
