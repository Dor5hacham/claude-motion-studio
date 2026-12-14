/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Motion Studio: sets the page style before first paint and adds the style picker to the sidebar.
(function () {
  const DEFAULT_STYLE = 'proof-reel';
  const STORE_KEY = 'motion-studio-style';
  const URL_PARAM = 'style';
  const STYLES = [
    { id: 'proof-reel', name: 'Proof Reel', lineage: 'House style: a printer\'s proof of a reel', swatches: ['#f2ecdf', '#fbf8f0', '#1b1a19', '#b83218', '#1d4e89'] },
    { id: 'classic', name: 'Classic', lineage: 'The first dark studio look', swatches: ['#0b0b10', '#14141c', '#ece7de', '#ff5a36', '#2bc4e6'] },
    { id: 'attic-vase', name: 'Attic vase', lineage: 'Athens, red-figure pottery', swatches: ['#17120f', '#1f1814', '#f1e9d8', '#c8602c', '#e6cf9a'] },
    { id: 'ink-wash', name: 'Ink wash', lineage: 'China, shan shui landscape', swatches: ['#e6dcc3', '#efe7d3', '#1a1917', '#6e6c66', '#2f5f8f'] },
    { id: 'ukiyo-e', name: 'Ukiyo-e print', lineage: 'Japan, woodblock print', swatches: ['#ece0c4', '#f4ebd6', '#1b1a19', '#1d4273', '#a33a12'] },
    { id: 'art-deco', name: 'Deco lacquer', lineage: 'Paris, 1920s Art Deco', swatches: ['#0d0d0f', '#15151a', '#f1e8d2', '#c8a232', '#52b08d'] },
    { id: 'swiss-grid', name: 'Swiss grid', lineage: 'Zurich and Basel, 1950s type', swatches: ['#ffffff', '#f0f0f0', '#111111', '#e2231a', '#1d4e9e'] },
    { id: 'ansi-terminal', name: 'ANSI terminal', lineage: 'Bulletin boards, ANSI art', swatches: ['#000000', '#0000aa', '#aaaaaa', '#55ffff', '#ffff55'] },
    { id: 'riso-print', name: 'Riso print', lineage: 'Small press, spot inks', swatches: ['#f6f2e7', '#fffdf6', '#000000', '#ff48b0', '#0075bf'] }
  ];
  const root = document.documentElement;
  let button = null;
  let listbox = null;

  function isStyle(id) {
    return typeof id === 'string' && STYLES.some(s => s.id === id);
  }

  function readStored() {
    try {
      return window.localStorage.getItem(STORE_KEY);
    } catch (err) {
      return null;
    }
  }

  function writeStored(id) {
    if (!isStyle(id)) return false;
    try {
      window.localStorage.setItem(STORE_KEY, id);
      return true;
    } catch (err) {
      return false;
    }
  }

  function initialStyle() {
    const fromUrl = new URLSearchParams(window.location.search).get(URL_PARAM);
    if (isStyle(fromUrl)) return fromUrl;
    const stored = readStored();
    return isStyle(stored) ? stored : DEFAULT_STYLE;
  }

  function get() {
    return isStyle(root.dataset.style) ? root.dataset.style : DEFAULT_STYLE;
  }

  function list() {
    return STYLES.map(s => ({ id: s.id, name: s.name, lineage: s.lineage, swatches: s.swatches.slice() }));
  }

  function refresh() {
    if (!button || !listbox) return;
    const current = get();
    button.textContent = STYLES.find(s => s.id === current).name;
    listbox.querySelectorAll('li').forEach(o => o.setAttribute('aria-selected', String(o.dataset.id === current)));
  }

  function set(id) {
    if (!isStyle(id)) return false;
    const swap = () => { root.dataset.style = id; refresh(); };
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('motion-off');
    if (id !== get() && !calm && typeof document.startViewTransition === 'function') document.startViewTransition(swap);
    else swap();
    writeStored(id);
    const u = new URL(window.location.href);
    if (u.searchParams.has(URL_PARAM)) { u.searchParams.set(URL_PARAM, id); window.history.replaceState(window.history.state, '', u); }
    return true;
  }

  function options() {
    return [...listbox.querySelectorAll('li')];
  }

  function setOpen(open) {
    if (!button || !listbox) return;
    listbox.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (!open) return;
    const current = options().find(o => o.dataset.id === get()) || options()[0];
    current.focus();
  }

  function choose(id) {
    if (!set(id)) return;
    setOpen(false);
    button.focus();
  }

  function onListKey(e) {
    const all = options(), at = all.findIndex(o => o === document.activeElement);
    const moves = { ArrowDown: Math.min(at + 1, all.length - 1), ArrowUp: Math.max(at - 1, 0), Home: 0, End: all.length - 1 };
    if (e.key in moves) { e.preventDefault(); all[moves[e.key]].focus(); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (at >= 0) choose(all[at].dataset.id); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false); button.focus(); return; }
    if (e.key === 'Tab') setOpen(false);
  }

  function onButtonKey(e) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    setOpen(true);
  }

  function makeOption(style) {
    const li = document.createElement('li'), name = document.createElement('b'), sw = document.createElement('span'), note = document.createElement('small');
    li.className = 'stylepick-opt'; li.id = 'stylepick-opt-' + style.id; li.dataset.id = style.id; li.tabIndex = -1;
    li.setAttribute('role', 'option');
    name.textContent = style.name; note.textContent = style.lineage;
    sw.className = 'stylepick-sw'; sw.setAttribute('aria-hidden', 'true');
    style.swatches.forEach(c => { const i = document.createElement('i'); i.style.background = c; sw.appendChild(i); });
    li.append(name, sw, note);
    li.addEventListener('click', () => choose(style.id));
    return li;
  }

  function buildPicker() {
    const nav = document.querySelector('nav.side');
    if (!nav || button) return false;
    const row = document.createElement('div'), label = document.createElement('span');
    button = document.createElement('button'); listbox = document.createElement('ul');
    row.className = 'stylepick'; label.className = 'stylepick-label'; label.id = 'stylepick-label'; label.textContent = 'Style';
    button.type = 'button'; button.className = 'stylepick-btn'; button.id = 'stylepick-btn';
    button.setAttribute('aria-haspopup', 'listbox'); button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', 'stylepick-list'); button.setAttribute('aria-labelledby', 'stylepick-label stylepick-btn');
    listbox.className = 'stylepick-list'; listbox.id = 'stylepick-list'; listbox.hidden = true;
    listbox.setAttribute('role', 'listbox'); listbox.setAttribute('aria-labelledby', 'stylepick-label');
    STYLES.forEach(s => listbox.appendChild(makeOption(s)));
    row.append(label, button, listbox);
    const sub = nav.querySelector('.sub');
    if (sub) sub.after(row); else nav.prepend(row);
    button.addEventListener('click', () => setOpen(listbox.hidden));
    button.addEventListener('keydown', onButtonKey);
    listbox.addEventListener('keydown', onListKey);
    document.addEventListener('pointerdown', e => { if (!listbox.hidden && !(e.target instanceof Node && row.contains(e.target))) setOpen(false); });
    refresh();
    return true;
  }

  root.dataset.style = initialStyle();
  Object.assign(window, { MotionStyle: { list, get, set } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildPicker);
  else buildPicker();
})();
