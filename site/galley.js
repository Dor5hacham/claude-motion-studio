/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// The galley proof sheet: one catalog card's notes and its full prompt, every number marked, slider values live.
(function () {
  const WIDE = '(min-width:1380px)', MAX_FIXED = 6, COPIED_MS = 1200;
  const NUM = /(?<![\w#.])-?\d+(?:[.,]\d+)*(?:\s?(?:x\s?\d+(?:\.\d+)?|x|BPM|fps|px|ms|seconds?|s|degrees|deg|%|k|K|p|cm|m|frames))?(?!\w)/g;
  const KINDS = [{ re: /BPM/, kind: 'tempo' }, { re: /fps/, kind: 'frame rate' }, { re: /x\s?\d/, kind: 'size or count' }, { re: /\dx$/, kind: 'multiplier' }, { re: /\d(p|K)$/, kind: 'size' }, { re: /deg/, kind: 'angle' }, { re: /px|cm|\dm$|\sm$/, kind: 'size' }, { re: /%/, kind: 'amount' }, { re: /(k|frames)$/, kind: 'count' }, { re: /^\d{4}s$/, kind: 'decade' }, { re: /(ms|seconds?|\ds|\ss)$/, kind: 'duration' }];
  const wide = matchMedia(WIDE);
  /** @type {{ card: HTMLElement, d: any, L: any, marks: { key: string, text: HTMLElement, val: HTMLElement, inp: HTMLInputElement }[] } | null} */
  let cur = null;
  /** @type {HTMLElement | null} */
  let opener = null;
  /** @type {HTMLElement | null} */
  let openedCard = null;

  const scrim = document.createElement('div');
  const sheet = document.createElement('aside');
  scrim.className = 'galley-scrim'; scrim.hidden = true;
  sheet.className = 'galley'; sheet.id = 'galley'; sheet.hidden = true; sheet.tabIndex = -1;
  sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-labelledby', 'galley-title');
  sheet.innerHTML = `<div class="galley-bar"><span class="galley-no"></span><span class="galley-nav"><button type="button" class="galley-prev" aria-label="Previous card">Prev</button><button type="button" class="galley-next" aria-label="Next card">Next</button><button type="button" class="galley-link">Copy link</button><button type="button" class="galley-close">Close</button></span></div>
    <div class="galley-body"><div class="galley-title" id="galley-title" role="heading" aria-level="2"></div><div class="galley-aka"></div><div class="tags galley-tags"></div>
      <div class="galley-notes"></div>
      <div class="galley-proof"><div class="galley-text"></div><div class="galley-margin"><div class="galley-mh">In the margin</div><ol class="galley-list"></ol></div></div></div>
    <div class="galley-foot"><button type="button" class="galley-copy">Copy the proof</button><span>Change a marked value before you paste it to tune the shot.<small class="galley-keys"><kbd>Left</kbd> <kbd>Right</kbd> step through the cards, <kbd>Esc</kbd> closes</small></span></div>`;
  document.body.append(scrim, sheet);
  const $ = sel => /** @type {HTMLElement} */ (sheet.querySelector(sel));
  const closeB = $('.galley-close'), copyB = $('.galley-copy'), textEl = $('.galley-text'), listEl = $('.galley-list');

  function kindOf(v) {
    const k = KINDS.find(x => x.re.test(v));
    return k ? k.kind : 'value';
  }

  function fixedMarks(lit, frag, fixed) {
    let at = 0;
    for (const m of lit.matchAll(NUM)) {
      frag.append(lit.slice(at, m.index));
      const s = document.createElement('span'); s.className = 'gmark fixed'; s.textContent = m[0]; frag.append(s);
      if (fixed.length < MAX_FIXED) { fixed.push(m[0]); const sup = document.createElement('sup'); sup.textContent = 'f' + fixed.length; frag.append(sup); }
      at = m.index + m[0].length;
    }
    frag.append(lit.slice(at));
  }

  function sliderRow(q, i, L) {
    const li = document.createElement('li'); li.className = 'tunable';
    li.innerHTML = `<b>${i}</b> <span class="gm-label"></span> <span class="gm-val"></span><input type="range" min="${q.min}" max="${q.max}" step="${q.step}"><i>tunable</i>`;
    /** @type {HTMLElement} */ (li.querySelector('.gm-label')).textContent = q.label;
    const inp = /** @type {HTMLInputElement} */ (li.querySelector('input'));
    inp.value = String(L.p[q.key]); inp.setAttribute('aria-label', q.label);
    inp.addEventListener('input', () => setSlider(q.key, inp.value));
    listEl.append(li);
    return { val: /** @type {HTMLElement} */ (li.querySelector('.gm-val')), inp };
  }

  function fixedRows(fixed) {
    fixed.forEach((v, i) => {
      const li = document.createElement('li'); li.className = 'fixed';
      li.innerHTML = `<b>f${i + 1}</b> <span class="gm-val"></span><i>${kindOf(v)}</i>`;
      /** @type {HTMLElement} */ (li.querySelector('.gm-val')).textContent = v;
      listEl.append(li);
    });
  }

  function renderProof(d, L) {
    const frag = document.createDocumentFragment(), fixed = [], marks = [], byKey = {};
    textEl.textContent = ''; listEl.textContent = '';
    const parts = String(d.prompt || '').split(/(\{\w+\})/);
    for (const part of parts) {
      const key = (part.match(/^\{(\w+)\}$/) || [])[1], q = key && (d.params || []).find(x => x.key === key);
      if (!q) { fixedMarks(part, frag, fixed); continue; }
      if (!byKey[key]) { byKey[key] = { n: Object.keys(byKey).length + 1, row: sliderRow(q, Object.keys(byKey).length + 1, L) }; }
      const s = document.createElement('span'); s.className = 'gmark live'; frag.append(s);
      const sup = document.createElement('sup'); sup.textContent = String(byKey[key].n); frag.append(sup);
      marks.push({ key, text: s, val: byKey[key].row.val, inp: byKey[key].row.inp });
    }
    textEl.append(frag); fixedRows(fixed);
    return marks;
  }

  function refresh() {
    if (!cur) return;
    for (const m of cur.marks) {
      const v = EX.fill('{' + m.key + '}', cur.d, cur.L.p);
      m.text.textContent = v; m.val.textContent = v;
      if (document.activeElement !== m.inp) m.inp.value = String(cur.L.p[m.key]);
    }
  }

  function setSlider(key, value) {
    if (!cur) return;
    const i = cur.d.params.findIndex(q => q.key === key);
    const inp = /** @type {HTMLInputElement | null} */ (cur.card.querySelectorAll('.tweakpanel input')[i] || null);
    if (i < 0 || !inp) return;
    inp.value = value;
    inp.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function fillNotes(d) {
    const notes = $('.galley-notes');
    notes.innerHTML = `<p>${d.notice}</p>${d.use ? `<p class="use"><b>Good for:</b> ${d.use}</p>` : ''}${EX.mixOf(d)}`;
  }

  function show(card, scroll = true) {
    const d = EX.cards.find(c => 'ex-' + c.id === card.id), L = EX.loops.find(l => l.card === card);
    if (!d || !L) return;
    const had = sheet.contains(document.activeElement);
    if (cur) { cur.card.removeEventListener('tweak', refresh); cur.card.classList.remove('proofing'); }
    $('.galley-no').innerHTML = '<span class="galley-pre">Galley proof · </span>No. ' + card.dataset.no;
    $('.galley-title').innerHTML = d.title;
    $('.galley-aka').innerHTML = d.aka ? 'Also called: ' + d.aka : '';
    $('.galley-tags').innerHTML = /** @type {HTMLElement} */ (card.querySelector('.info .tags')).innerHTML;
    fillNotes(d);
    cur = { card, d, L, marks: renderProof(d, L) };
    card.addEventListener('tweak', refresh); card.classList.add('proofing');
    refresh();
    $('.galley-body').scrollTop = 0; copyB.textContent = 'Copy the proof';
    keep(scroll ? card : opener || card, () => { sheet.hidden = false; scrim.hidden = false; document.body.classList.add('galley-open'); setModal(); });
    if (scroll) bringIntoView(card);
    if (had && !sheet.contains(document.activeElement)) sheet.focus({ preventScroll: true });
    setProof(d.id);
  }

  function setProof(id) {
    const u = new URL(location.href);
    if (id) u.searchParams.set('proof', id); else u.searchParams.delete('proof');
    if (u.href !== location.href) history.replaceState(history.state, '', u);
  }

  function proofURL() {
    const u = new URL(location.href), styles = /** @type {any} */ (window).MotionStyle;
    u.hash = '';
    if (styles && styles.get() !== styles.list()[0].id) u.searchParams.set('style', styles.get()); else u.searchParams.delete('style');
    return u.href;
  }

  function keep(el, change) {
    const before = el && el.getClientRects().length ? el.getBoundingClientRect().top : null;
    change();
    if (before !== null) window.scrollBy({ top: el.getBoundingClientRect().top - before, behavior: 'instant' });
  }

  function setModal() {
    const modal = !sheet.hidden && !wide.matches;
    if (modal) sheet.setAttribute('aria-modal', 'true'); else sheet.removeAttribute('aria-modal');
    document.body.classList.toggle('galley-modal', modal);
    document.querySelectorAll('.skip, main, nav.side, header.top, .totop').forEach(el => { /** @type {HTMLElement} */ (el).inert = modal; });
    if (modal && !sheet.contains(document.activeElement)) closeB.focus({ preventScroll: true });
  }

  function bringIntoView(card) {
    const r = card.getBoundingClientRect(), top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pad')) || 110;
    if (r.top >= top && r.bottom <= innerHeight) return;
    window.scrollBy({ top: r.top - top, behavior: 'instant' });
  }

  function open(card, from, scroll) {
    if (!card) return;
    if (cur && cur.card === card && !sheet.hidden) { opener = from; openedCard = card; close(); return; }
    opener = from; openedCard = card;
    show(card, scroll);
    closeB.focus();
  }

  function close() {
    if (!cur) return;
    const card = cur.card, own = /** @type {HTMLElement | null} */ (card.querySelector('.proofopen'));
    card.removeEventListener('tweak', refresh); card.classList.remove('proofing');
    const seen = el => !!el && el.isConnected && el.getClientRects().length > 0;
    const back = [card === openedCard ? opener : own, card === openedCard ? own : opener].find(seen) || null;
    cur = null; setProof('');
    keep(back, () => { sheet.hidden = true; scrim.hidden = true; document.body.classList.remove('galley-open'); setModal(); });
    if (back) back.focus({ preventScroll: true });
    else { const sec = /** @type {HTMLElement | null} */ (document.querySelector('main section.sec.on') || document.querySelector('main')); if (sec) { sec.tabIndex = -1; sec.focus({ preventScroll: true }); } }
    opener = null; openedCard = null;
  }

  function step(dir) {
    if (!cur) return;
    const all = /** @type {HTMLElement[]} */ ([...document.querySelectorAll('article.ex')]), at = all.indexOf(cur.card), n = all.length;
    const seen = a => a.getClientRects().length > 0, listed = a => !a.classList.contains('hide') && !a.classList.contains('fold');
    const fits = all.some(seen) ? seen : listed;
    for (let k = 1; k <= n; k++) {
      const next = all[(at + dir * k + n * k) % n];
      if (fits(next)) { show(next, next.getClientRects().length > 0); return; }
    }
  }

  document.addEventListener('click', e => {
    const b = e.target instanceof Element ? e.target.closest('article.ex .proofopen, .proofopen[data-proof]') : null;
    if (!(b instanceof HTMLElement)) return;
    if (b.dataset.proof) open(document.getElementById(b.dataset.proof), b, false);
    else open(/** @type {HTMLElement} */ (b.closest('article.ex')), b, true);
  });
  closeB.addEventListener('click', close);
  scrim.addEventListener('click', () => { if (!wide.matches) close(); });
  $('.galley-prev').addEventListener('click', () => step(-1));
  $('.galley-next').addEventListener('click', () => step(1));
  copyB.addEventListener('click', () => {
    if (!cur) return;
    navigator.clipboard.writeText(EX.fill(cur.d.prompt, cur.d, cur.L.p)).then(() => { copyB.textContent = 'Copied'; setTimeout(() => { copyB.textContent = 'Copy the proof'; }, COPIED_MS); }, err => console.warn('copy failed', err));
  });
  $('.galley-notes').addEventListener('click', e => {
    const a = e.target instanceof Element ? e.target.closest('a[href^="#ex-"]') : null;
    const card = a && document.getElementById(a.getAttribute('href').slice(1));
    if (!card || !card.getClientRects().length) return;
    e.preventDefault(); e.stopPropagation(); show(card); sheet.focus({ preventScroll: true });
  });
  wide.addEventListener('change', setModal);
  function revealAndOpen(id) {
    const card = document.getElementById('ex-' + id);
    if (!card) return false;
    const a = document.createElement('a'); a.href = '#ex-' + id; a.hidden = true; a.addEventListener('click', e => e.preventDefault());
    document.querySelector('main').appendChild(a); a.click(); a.remove();
    requestAnimationFrame(() => open(card, null, true));
    return true;
  }
  window.addEventListener('popstate', () => {
    const id = new URLSearchParams(location.search).get('proof'), card = id && document.getElementById('ex-' + id);
    if (card && (!cur || cur.card !== card)) open(card, null, false);
    else if (!card && cur) close();
  });
  const linkB = $('.galley-link');
  linkB.addEventListener('click', () => {
    navigator.clipboard.writeText(proofURL()).then(() => { linkB.textContent = 'Link copied'; setTimeout(() => { linkB.textContent = 'Copy link'; }, COPIED_MS); }, err => console.warn('copy failed', err));
  });
  const wanted = new URLSearchParams(location.search).get('proof');
  if (wanted && !revealAndOpen(wanted)) setProof('');
  document.addEventListener('keydown', e => {
    if (sheet.hidden || e.defaultPrevented) return;
    const menuOpen = document.querySelector('nav.side.open');
    const inSheet = sheet.contains(document.activeElement), act = document.activeElement;
    const mine = inSheet || act === document.body || (cur && cur.card.contains(act)) || !wide.matches;
    if (e.key === 'Escape' && !menuOpen && mine) { close(); return; }
    const inRange = act instanceof HTMLInputElement;
    if (inSheet && !inRange && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); }
  });
})();
