/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Page wiring for index.html: builds catalog cards, the technique index, search and catalog filters,
// folded catalog sections, sidebar counts, chapter tabs and banners, the current-section highlight,
// the mobile menu, back-to-top and the prompt-anatomy hover.
(function () {
  EX.build();
  const SECTION = { reel: 'The reel', play: 'Playground', combo: 'Combos', style: 'Art styles', type: 'Text in motion', mg: '2D motion graphics', ui: 'App and web UI', sim: 'Simulation and generative', gpu: 'GPU shaders', audio: 'Sound and motion', libs: 'Animation libraries', engine: '3D engine', tools: 'Code-to-video tools', edit: 'Editing tricks', scratch: 'Built from scratch' };
  const RUNS = { CPU: 'cpu', GPU: 'gpu', WEB: 'web', ENGINE: 'engine' };

  // Sidebar counts and the hub total.
  let total = 0;
  /** @type {NodeListOf<HTMLAnchorElement>} */ (document.querySelectorAll('nav.side a[data-cat]')).forEach(a => { const n = EX.cards.filter(c => c.cat === a.dataset.cat).length; total += n; const c = document.createElement('span'); c.className = 'c'; c.textContent = n; a.appendChild(c); });
  const hub = document.getElementById('hub-count'); if (hub) hub.textContent = total.toLocaleString('en-US');

  // Technique index: learning demos first, then every catalog card. A card's row shows exactly when its card shows.
  const LEARN =[['Easing', 'easing', 'Canvas 2D', 'CPU'], ['Easing race', 'easing', 'Canvas 2D', 'CPU'], ['Stagger', 'stagger', 'Canvas 2D', 'CPU'], ['Squash and stretch', 'vocabulary', 'Canvas 2D', 'CPU'], ['Anticipation and overshoot', 'vocabulary', 'Canvas 2D', 'CPU'],
    ['Timing', 'compare', 'Canvas 2D', 'CPU'], ['Hold', 'compare', 'Canvas 2D', 'CPU'], ['Follow-through and overlap', 'compare', 'Canvas 2D', 'CPU'], ['Secondary motion', 'compare', 'Canvas 2D', 'CPU'], ['Arcs', 'compare', 'Canvas 2D', 'CPU'], ['Rhythm and beat sync', 'compare', 'Canvas 2D + Web Audio', 'CPU'], ['Seamless loop', 'compare', 'Canvas 2D', 'CPU'], ['Parallax (comparison)', 'compare', 'Canvas 2D', 'CPU'],
    ['Frames and frame rate', 'pipeline', 'Canvas 2D', 'CPU'], ['Camera moves (11)', 'camera', 'Canvas 2D 3D projection', 'CPU'], ['Transitions (11)', 'transitions', 'Canvas 2D compositing', 'CPU'], ['Post effects stack', 'post', 'WebGL2 fragment shader', 'GPU'], ['Mood recipes (6)', 'prompting', 'Canvas 2D', 'CPU'], ['Prompt playground', 'words', 'Canvas 2D', 'CPU'], ['Logo reveal, played live', 'examples', 'Canvas 2D', 'CPU']];
  const table = /** @type {HTMLTableElement} */ (document.getElementById('tech-index'));
  const group = name => { const body = document.createElement('tbody'); body.innerHTML = `<tr class="grp"><th colspan="4">${name}<span></span></th></tr>`; table.appendChild(body); return body; };
  const row = (body, r) => {
    const tr = document.createElement('tr'); tr.dataset.runs = r.runs;
    tr.innerHTML = `<td><a href="#${r.href}">${r.name}</a></td><td>${r.tool}</td><td><span class="tag ${RUNS[r.runs] || 'cpu'}">${r.runs}</span></td><td class="dim">${r.type}${r.proof ? `<button type="button" class="proofopen" data-proof="${r.href}">Galley proof</button>` : ''}</td>`;
    body.appendChild(tr); return tr;
  };
  const WORKBENCH = [['Easing curve editor', 'wb-curve'], ['Spring designer', 'wb-spring'], ['Stagger choreographer', 'wb-stagger'], ['Motion path maker', 'wb-path'], ['Beat and cut planner', 'wb-beat'], ['Shutter and motion blur lab', 'wb-shutter'], ['Recipe mixer', 'wb-mixer']];
  const MAKE = [['Director', 'director', 'Canvas 2D + Web Audio + MediaRecorder', 'live tool, records a reel'], ['Brand motion kit', 'brandkit', 'Canvas 2D + MediaRecorder', 'live tool, writes motion tokens']];
  const learnRow = (body, r) => { const tr = row(body, r); tr.dataset.sec = r.sec; tr.dataset.search = (r.name + ' ' + r.words + ' ' + r.tool).toLowerCase(); return tr; };
  const gLearn = group('Learn'), gBench = group('Motion workbench'), gMake = group('Make');
  const learnRows = LEARN.map(([name, href, tool, runs]) => learnRow(gLearn, { sec: 'Learn', name, href, tool, runs, type: 'live lesson', words: 'learn' }))
    .concat(WORKBENCH.map(([name, href]) => learnRow(gBench, { sec: 'Motion workbench', name, href, tool: 'Canvas 2D + JS', runs: 'CPU', type: 'live instrument, writes code', words: 'workbench code ' + href })))
    .concat(MAKE.map(([name, href, tool, type]) => learnRow(gMake, { sec: 'Make', name, href, tool, runs: 'CPU', type, words: 'make' })));
  const cardRows = [];
  document.querySelectorAll('section.cat').forEach(sec => {
    const arts = /** @type {HTMLElement[]} */ ([...sec.querySelectorAll('article.ex')]); if (!arts.length) return;
    const cat = sec.querySelector('.gal').id.slice(4), body = group(SECTION[cat] || cat);
    arts.forEach(a => { const c = EX.cards.find(x => 'ex-' + x.id === a.id); if (c) cardRows.push([row(body, { name: c.title, href: a.id, tool: c.tool, runs: c.runs, type: c.kind === 'video' ? 'rendered clip' : (c.params ? 'live, with sliders' : 'live'), proof: true }), a]); });
  });
  const groupsOf = /** @type {HTMLTableSectionElement[]} */ ([...table.tBodies]);
  const indexRows = learnRows.length + cardRows.length;
  const ih = document.querySelector('#index h2'); if (ih) { const s = document.createElement('span'); s.className = 'count'; s.textContent = indexRows + ' entries'; ih.appendChild(s); }

  document.querySelectorAll('div.hl > a[href^="#ex-"]').forEach(a => {
    const card = document.getElementById(a.getAttribute('href').slice(1)), c = card && EX.cards.find(x => 'ex-' + x.id === card.id), label = a.querySelector('span'), img = a.querySelector('img');
    if (!c || !label || !img) { console.error('highlight without a card: ' + a.getAttribute('href')); return; }
    const stage = document.createElement('span'); stage.className = 'hl-stage'; img.replaceWith(stage); stage.appendChild(img); img.alt = '';
    label.className = 'tags'; label.innerHTML = `<span class="tag ${RUNS[c.runs] || 'cpu'}">${c.runs}</span><span class="tool">${label.textContent}</span><span class="no">No. ${card.dataset.no}</span>`;
    const go = document.createElement('span'); go.className = 'open'; go.textContent = 'Open the card'; a.appendChild(go);
  });

  // Chapters: the sidebar's groups (START, LEARN, ...). Each gets a header tab, and its banner (.part)
  // gets one link per section with the section's card count.
  const nav = document.getElementById('sidenav'), links = /** @type {HTMLAnchorElement[]} */ ([...nav.querySelectorAll('a')]);
  /** @type {{ name: string, el: HTMLElement, tab: HTMLAnchorElement, links: HTMLAnchorElement[] }[]} */ const groups = [];
  [...nav.children].forEach(el => {
    if (el.classList.contains('grp')) groups.push({ name: el.textContent.trim(), el: /** @type {HTMLElement} */ (el), tab: null, links: [] });
    else if (el.tagName === 'A' && groups.length) groups[groups.length - 1].links.push(/** @type {HTMLAnchorElement} */ (el));
  });
  const groupOf = id => groups.find(g => g.links.some(a => a.getAttribute('href') === '#' + id));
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
  // Section counts in the sidebar and the banners: [count span, section, total]. While a search or filter is on,
  // view() shows how many cards of each section match instead of the total.
  const counts = /** @type {[HTMLElement, HTMLElement, string][]} */ ([...document.querySelectorAll('nav.side a[data-cat] .c, .part .jump a span')].map(c => {
    const sec = /** @type {HTMLElement} */ (document.querySelector(c.parentElement.getAttribute('href'))); return [/** @type {HTMLElement} */ (c), sec, c.textContent];
  }).filter(x => x[1]));

  // Search, catalog filters and folding. Catalog sections show their first FOLD cards and a "Show all"
  // button; while a search or filter is on, every match shows. Cards carry data-kind, data-sliders and data-runs.
  const FOLD = 6;
  const q = /** @type {HTMLInputElement} */ (document.getElementById('q')), hint = document.getElementById('qhint'), fcount = document.getElementById('fcount');
  const filt = { kind: '', runs: '' };
  const noRes = document.createElement('div'); noRes.className = 'noresults'; noRes.id = 'noresults'; noRes.hidden = true;
  noRes.innerHTML = '<p></p><button type="button"></button>';
  const announce = document.getElementById('announce'); let sayT = 0;
  document.getElementById('part-catalog').after(noRes);
  EX.cards.forEach(c => { const a = document.getElementById('ex-' + c.id); if (!a) return; a.dataset.kind = c.kind === 'video' ? 'clip' : 'live'; a.dataset.sliders = c.params ? '1' : ''; a.dataset.runs = c.runs; });
  const cats = /** @type {HTMLElement[]} */ ([...document.querySelectorAll('section.cat')]);
  const heads = /** @type {[HTMLElement, HTMLElement[]][]} */ ([...document.querySelectorAll('.group-head')].map(h => {
    const s = []; for (let e = h.nextElementSibling; e && e.matches('section.cat'); e = e.nextElementSibling) s.push(e); return [h, s];
  }));
  cats.forEach(sec => {
    const gal = sec.querySelector('.gal'); if (gal.querySelectorAll('article.ex').length <= FOLD) return;
    const b = document.createElement('button'); b.className = 'more'; gal.after(b);
    // Show fewer jumps back to the section top. A smooth scroll would pass, and start, every card below it.
    b.onclick = () => { const open = sec.classList.toggle('open'); view(); if (!open) sec.scrollIntoView({ block: 'start', behavior: 'instant' }); };
  });
  function segCounts(s) {
    if (!segs) return;
    segs.forEach(seg => {
      const other = segs.find(x => x !== seg), of = other.dataset.f, ov = filt[of];
      const base = arts.filter(a => (!s || a.dataset.search.includes(s)) && (!ov || fits(a, of, ov)));
      seg.querySelectorAll('button').forEach(b => { b.querySelector('.n').textContent = String(b.dataset.v ? base.filter(a => fits(a, seg.dataset.f, b.dataset.v)).length : base.length); });
    });
  }
  const match = (a, s) => (!s || a.dataset.search.includes(s))
    && (!filt.kind || (filt.kind === 'sliders' ? a.dataset.sliders === '1' : a.dataset.kind === filt.kind))
    && (!filt.runs || a.dataset.runs === filt.runs);
  const matches = n => n === 1 ? '1 card matches' : `${n} cards match`;
  // Shows the matching cards and index rows and updates the counts. body.narrowed keeps the filter row in the header.
  function view() {
    const s = q.value.trim().toLowerCase(), filtered = !!(filt.kind || filt.runs), narrowed = !!s || filtered; let shown = 0;
    cats.forEach(sec => {
      let k = 0; const cards = /** @type {NodeListOf<HTMLElement>} */ (sec.querySelectorAll('article.ex'));
      cards.forEach(a => { const hit = match(a, s); a.classList.toggle('hide', !hit); a.classList.toggle('fold', hit && !narrowed && ++k > FOLD); if (hit) shown++; });
      sec.style.display = narrowed && !sec.querySelector('article.ex:not(.hide)') ? 'none' : '';
      const b = /** @type {HTMLButtonElement} */ (sec.querySelector('button.more'));
      if (b) { b.hidden = narrowed; b.textContent = sec.classList.contains('open') ? 'Show fewer' : `Show all ${cards.length} examples (${cards.length - FOLD} more)`; }
    });
    heads.forEach(([h, s]) => { h.style.display = s.every(x => x.style.display === 'none') ? 'none' : ''; });
    // Learn rows are live lessons without tweak sliders, so Clips and With sliders hide them; Runs on matches their runs column.
    learnRows.forEach(tr => tr.classList.toggle('hide', !((!s || tr.dataset.search.includes(s)) && (!filt.kind || filt.kind === 'live') && (!filt.runs || tr.dataset.runs === filt.runs))));
    counts.forEach(([c, sec, total]) => { const n = narrowed ? sec.querySelectorAll('article.ex:not(.hide)').length : 0; c.textContent = narrowed ? String(n) : total; c.parentElement.classList.toggle('none', narrowed && !n); });
    cardRows.forEach(([tr, a]) => tr.classList.toggle('hide', !a || a.classList.contains('hide')));
    groupsOf.forEach(b => { const rows = [...b.rows].slice(1), n = rows.filter(tr => !tr.classList.contains('hide')).length; b.classList.toggle('hide', !n); b.rows[0].querySelector('span').textContent = narrowed ? n + ' of ' + rows.length : String(rows.length); });
    noRes.hidden = !(narrowed && !shown);
    const what = s && filtered ? ['this search and these filters', 'search and filters'] : s ? ['this search', 'search'] : ['these filters', 'filters'];
    noRes.querySelector('p').textContent = 'No card matches ' + what[0] + '.'; noRes.querySelector('button').textContent = 'Clear ' + what[1];
    segCounts(s);
    hint.textContent = s ? matches(shown) + (filtered ? ' with the filters' : '') : '';
    fcount.textContent = filtered && !s ? matches(shown) + ' the filters' : '';
    document.body.classList.toggle('narrowed', narrowed);
    clearTimeout(sayT); sayT = setTimeout(() => { announce.textContent = narrowed ? matches(shown) : ''; }, 700);
    return { s, shown };
  }

  // Scroll targets land below the sticky header. Its height changes with the width, so --pad (the scroll-margin-top
  // of everything in main, see site.css) is measured with the filter row shown, as it is in the catalog.
  // --hdr (its height, plus the filter row while it shows) places the sticky table headings and the mobile drawer under it.
  const head = /** @type {HTMLElement} */ (document.querySelector('header.top')), frow = document.getElementById('filters');
  let padTop = 0;
  // --pad0 is the offset without the filter row, --pad with it; site.css uses --pad where the row shows on arrival.
  const pad = () => {
    const r = document.documentElement.style, d = frow.style.display, h = head.offsetHeight; r.setProperty('--hdr', (frow.offsetHeight ? h + frow.offsetHeight : h) + 'px');
    frow.style.display = 'flex'; const pad0 = h + 14; padTop = h + frow.offsetHeight + 14; frow.style.display = d;
    r.setProperty('--pad0', pad0 + 'px'); r.setProperty('--pad', padTop + 'px');
  };
  const ro = new ResizeObserver(pad); ro.observe(head); ro.observe(frow);
  const below = () => (frow.offsetHeight ? frow : head).getBoundingClientRect().bottom;
  const cardInView = () => [...document.querySelectorAll('article.ex')].some(a => { const r = a.getBoundingClientRect(); return r.height > 0 && r.bottom > below() && r.top < innerHeight; });
  const toFirst = () => {
    const first = document.querySelector('article.ex:not(.hide)'); if (!first) return;
    const top = first.getBoundingClientRect().top; if (top >= below() && top < innerHeight) return;
    pad(); window.scrollBy({ top: top - padTop });
  };
  const URL_KEYS = { q: 'q', kind: 'show', runs: 'runs' }, URL_GAP_MS = 100;
  let urlT = 0;
  const writeURL = () => {
    const u = new URL(location.href), v = { q: q.value.trim(), kind: filt.kind, runs: filt.runs };
    Object.keys(URL_KEYS).forEach(k => { if (v[k]) u.searchParams.set(URL_KEYS[k], v[k]); else u.searchParams.delete(URL_KEYS[k]); });
    if (u.href !== location.href) history.replaceState(history.state, '', u);
  };
  let urlAt = 0;
  const syncURL = (now = false) => {
    clearTimeout(urlT);
    const wait = now ? 0 : urlAt + URL_GAP_MS - performance.now();
    if (wait <= 0) { urlAt = performance.now(); writeURL(); } else urlT = setTimeout(() => { urlAt = performance.now(); writeURL(); }, wait);
  };
  q.addEventListener('input', () => { const { s, shown } = view(); syncURL(); if (s && shown) toFirst(); });
  q.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    if (q.value) { q.value = ''; view(); syncURL(); } else q.blur();
  });
  document.addEventListener('keydown', e => {
    const t = /** @type {HTMLElement} */ (e.target);
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (t.closest('[role="listbox"]') || document.querySelector('nav.side.open')) return;
    if (document.body.classList.contains('galley-modal')) return;
    e.preventDefault(); q.focus(); q.select();
  });
  // A filter change that leaves no card in view (the catalog shrank above it) scrolls to the first match.
  const segs = /** @type {HTMLElement[]} */ ([...document.querySelectorAll('#filters .seg')]);
  const setSeg = (seg, b) => { seg.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); filt[seg.dataset.f] = b.dataset.v; };
  segs.forEach(seg => setSeg(seg, seg.querySelector('button.on')));
  const arts = /** @type {HTMLElement[]} */ ([...document.querySelectorAll('article.ex')]);
  const fits = (a, f, v) => f === 'runs' ? a.dataset.runs === v : v === 'sliders' ? a.dataset.sliders === '1' : a.dataset.kind === v;
  segs.forEach(seg => seg.querySelectorAll('button').forEach(b => { const n = document.createElement('span'); n.className = 'n'; b.append(' ', n); }));
  segs.forEach(seg => seg.addEventListener('click', e => {
    const b = e.target instanceof Element ? /** @type {HTMLElement} */ (e.target.closest('button')) : null; if (!b) return;
    const saw = cardInView(); setSeg(seg, b); view(); syncURL(); if (saw && !cardInView()) toFirst();
  }));
  noRes.querySelector('button').addEventListener('click', () => {
    q.value = ''; segs.forEach(seg => setSeg(seg, seg.querySelector('button[data-v=""]'))); view(); syncURL(true);
    document.getElementById('part-catalog').scrollIntoView({ block: 'start', behavior: 'instant' }); q.focus({ preventScroll: true });
  });
  const readURL = () => {
    const p = new URLSearchParams(location.search);
    q.value = p.get('q') || '';
    segs.forEach(seg => { const b = /** @type {HTMLElement} */ ([...seg.querySelectorAll('button')].find(x => x.dataset.v === (p.get(URL_KEYS[seg.dataset.f]) || ''))); if (b) setSeg(seg, b); });
  };
  readURL();
  view();

  const motionB = document.createElement('button'); motionB.type = 'button'; motionB.className = 'motionpick';
  const showMotion = () => { const on = !EX.reducedMotion; motionB.textContent = 'Motion: ' + (on ? 'on' : 'off'); motionB.setAttribute('aria-pressed', String(on)); };
  motionB.onclick = () => EX.setMotion(EX.reducedMotion);
  EX.onMotion(showMotion); showMotion();
  (nav.querySelector('.stylepick') || nav.querySelector('.sub') || nav.firstElementChild).after(motionB);

  // Mobile menu, reading progress and back to top.
  const menuBtn = document.getElementById('menu-btn'), prog = document.getElementById('progress'), toTop = document.getElementById('totop');
  // Menu and Escape open and close the drawer. Opened from the keyboard, focus moves into it; Escape brings it back.
  const setMenu = open => { nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
  menuBtn.onclick = e => { const open = !nav.classList.contains('open'); setMenu(open); if (open && !e.detail) /** @type {HTMLElement} */ (nav.querySelector('a.cur') || nav.querySelector('a')).focus(); };
  document.addEventListener('keydown', e => { if (e.key !== 'Escape' || !nav.classList.contains('open')) return; const back = nav.contains(document.activeElement); setMenu(false); if (back) menuBtn.focus(); });
  toTop.onclick = () => window.scrollTo({ top: 0 });
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false; const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
      prog.style.width = (max > 0 ? h.scrollTop / max * 100 : 0) + '%'; toTop.classList.toggle('show', h.scrollTop > h.clientHeight);
    });
  }, { passive: true });

  // A link to a card, or to a catalog section, clears a search or filter that hides it, and a link to a card opens
  // its folded section first, so the browser can scroll to it. Any in-page link closes the mobile menu.
  const reveal = hash => {
    const el = hash.length > 1 ? document.getElementById(hash.slice(1)) : null; const sec = /** @type {HTMLElement} */ (el && el.closest('section.cat')); if (!sec) return;
    if (el.classList.contains('hide') || sec.style.display === 'none') { q.value = ''; segs.forEach(seg => setSeg(seg, seg.querySelector('button[data-v=""]'))); view(); syncURL(true); }
    if (el.classList.contains('fold')) { sec.classList.add('open'); view(); }
  };
  let linkNav = false;
  document.addEventListener('click', e => {
    const t = /** @type {HTMLElement} */ (e.target), a = t.closest('a[href^="#"]');
    if (a) { mark(); reveal(a.getAttribute('href')); syncURL(true); linkNav = true; setTimeout(() => { linkNav = false; }); }
    if (nav.classList.contains('open') && (a || (!nav.contains(t) && t !== menuBtn))) setMenu(false);
  }, true);
  window.addEventListener('hashchange', () => reveal(location.hash));

  // Back, Forward and reload return to the element that was under the header, not to the old scroll offset:
  // a section opened since then moves everything below it. Each history entry keeps that [id, top] in its state,
  // saved when a scroll ends and just before a link leaves the entry. A followed link also fires popstate, in the
  // same task as its click (linkNav): that one only reveals, so the browser's smooth scroll runs.
  history.scrollRestoration = 'manual';
  function mark() {
    const y = below(); let m = null, top = 0;
    document.querySelectorAll('section.sec, .part, article.ex').forEach(el => { const r = el.getBoundingClientRect(); if (r.height && r.top <= y) { m = el; top = r.top; } });
    if (m) history.replaceState({ at: [m.id, top] }, '');
  }
  const restore = () => {
    const at = history.state && history.state.at, el = at && document.getElementById(at[0]), t = document.getElementById(location.hash.slice(1));
    if (el && el.getClientRects().length) window.scrollBy({ top: el.getBoundingClientRect().top - at[1], behavior: 'instant' });
    else if (t) t.scrollIntoView({ block: 'start', behavior: 'instant' });
    else if (!location.hash) window.scrollTo({ top: 0, behavior: 'instant' });
  };
  let markT = 0;
  window.addEventListener('scroll', () => { clearTimeout(markT); markT = setTimeout(mark, 150); }, { passive: true });
  window.addEventListener('popstate', () => { clearTimeout(urlT); readURL(); view(); reveal(location.hash); if (linkNav) linkNav = false; else restore(); });

  // Current section: sidebar link, chapter tab, header crumb, and the filter row while in the catalog.
  // A chapter banner (.part, data-grp) counts as its chapter, with no current sidebar link.
  // The band can hold the end of one section and the start of the next: all sections in it are kept, and the
  // current one is the lowest of them, so it falls back to the one above when the lower one leaves.
  const crumb = document.getElementById('crumb'), secs = [...document.querySelectorAll('section.sec, .part')], inBand = new Set();
  const secIO = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) inBand.add(e.target); else inBand.delete(e.target); });
    const s = secs.filter(x => inBand.has(x)).pop(); if (!s) return;
    const id = s.id, grp = /** @type {HTMLElement} */ (s).dataset.grp;
    links.forEach(a => { const on = a.getAttribute('href') === '#' + id; a.classList.toggle('cur', on); if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    const a = links.find(l => l.getAttribute('href') === '#' + id), g = grp ? groups.find(x => x.name === grp) : groupOf(id);
    if (crumb && (a || g)) crumb.textContent = 'MOTION STUDIO / ' + (a ? a.firstChild.textContent : g.name).toUpperCase();
    if (!g) return;
    groups.forEach(x => { x.el.classList.toggle('cur', x === g); x.tab.classList.toggle('cur', x === g); if (x === g) x.tab.setAttribute('aria-current', 'location'); else x.tab.removeAttribute('aria-current'); });
    if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = g.tab.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - g.tab.offsetWidth) / 2;
    document.body.classList.toggle('in-catalog', g.name === 'CATALOG');
  }, { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => secIO.observe(s));

  // Prompt anatomy: hovering a part lights it up in the example prompt.
  const parts = /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('#anatomy div')), spans = /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('#annot span'));
  parts.forEach(p => {
    p.addEventListener('mouseenter', () => { spans.forEach(s => s.classList.toggle('lit', s.dataset.part === p.dataset.part)); p.classList.add('lit'); });
    p.addEventListener('mouseleave', () => { spans.forEach(s => s.classList.remove('lit')); p.classList.remove('lit'); });
  });

  // A reload goes back to its saved spot. Opening a link to a card that is far away: make sure it is visible
  // and outlined, its top below the header.
  if (location.hash.startsWith('#ex-')) reveal(location.hash);
  const proofOnLoad = !!new URLSearchParams(location.search).get('proof');
  if (!proofOnLoad && history.state && history.state.at) setTimeout(() => { pad(); restore(); }, 300);
  else if (!proofOnLoad && location.hash.startsWith('#ex-')) { setTimeout(() => { const el = document.querySelector(location.hash); if (el) { pad(); el.scrollIntoView({ block: 'start' }); } }, 300); }
})();
