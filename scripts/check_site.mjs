/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Checks index.html end to end in headless Chrome on the GPU:
//  - every script file in site/catalog and site/learn is loaded by the page (nothing created but hidden),
//    every vendor file is used and every file the page references exists
//  - card ids are unique, every internal #link has a target and every card has a section
//  - every prompt {placeholder} has a slider with that key, and no slider unit is written twice next to it
//  - cards load as light shells and build their body when they come near the screen; every card and every
//    learning demo renders while on screen at 1700 px, with no console or page errors
//  - narrow layouts at 820 and 390 px: no sideways scroll, DOM stages scaled to the card width (--k), split
//    demos stacked, learning demos drawn at their phone design size, tweak panels inside their card, the mobile menu
//  - search, filters, folded sections (Show all, Show fewer), links to folded or filtered cards and sections,
//    sidebar and banner counts, opening a #ex- link, and the scroll position kept on reload and Back
//  - the WebGPU card's CPU preview, with no WebGPU adapter and with no navigator.gpu
//  - optional: saves a screenshot of every card and learning demo, at every width, for reading by eye
// Usage: node scripts/check_site.mjs [--shots <dir>] [--filter <text>] [--quick]
// --filter limits the cards rendered one by one to ids containing <text>; every other check still runs.
// --quick skips the cards rendered one by one (about 3 minutes instead of 8 on the reference machine); every other check still runs.
import { chromium } from 'playwright-core';
import { launchChrome } from './chrome.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const URL = pathToFileURL(path.join(ROOT, 'index.html')).href;
const args = process.argv.slice(2);
for (const flag of ['--shots', '--filter']) {
  const v = args.includes(flag) ? args[args.indexOf(flag) + 1] : '';
  if (args.includes(flag) && (!v || v.startsWith('--'))) { console.error(`${flag} needs a value. Usage: node scripts/check_site.mjs [--shots <dir>] [--filter <text>] [--quick]`); process.exit(2); }
}
const shots =args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const filter = args.includes('--filter') ? args[args.indexOf('--filter') + 1] : null;
const quick = args.includes('--quick');
const problems = [];
const FOLD = 6;
const EVALUATE_MS = 120000;
// A scroll target lands this close under the sticky header (and its filter row when shown), at most: --pad0 and --pad put it 14 px below.
const NEAR = 24;
// Learning demos that must exist, and the design [W, H] each one switches to on a phone (addDemo narrow).
const SPLIT = ['cmp-hold', 'cmp-follow', 'cmp-secondary', 'cmp-arcs', 'cmp-beat', 'cmp-loop', 'cmp-parallax'];
const PHONE = { 'fps-demo': [480, 380], 'c-ease': [500, 430], 'ease-race': [480, 300], 'cmp-timing': [480, 240], 'cam-rig': [480, 420], 'tr-player': [480, 420], 'logo-live': [480, 400] };
SPLIT.forEach(id => { PHONE[id] = [480, 480]; });
const LEARN = [...Object.keys(PHONE), 'c-stagger', 'c-squash', 'c-antic', 'fx-stack', 'pg-preview',
  ...['premium', 'energetic', 'playful', 'technical', 'dreamy', 'cinematic'].map(m => 'mood-' + m),
  'wb-curve-graph', 'wb-curve-preview', 'wb-spring-curve', 'wb-spring-drop', 'wb-stagger-stage', 'wb-path-canvas', 'wb-beat-timeline', 'wb-beat-monitor', 'wb-shutter-view', 'wb-shutter-disc', 'wb-mixer-view',
  'director-program', 'brandkit-sting', 'brandkit-lower', 'brandkit-wipe', 'brandkit-loop'];

// 1. every script is referenced
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
// Card files load on demand from the list in site/catalog/cards-index.js (scripts/build_cards_index.mjs).
const cardFiles = JSON.parse(fs.readFileSync(path.join(ROOT, 'site/catalog/cards-index.js'), 'utf8').match(/EX\.index\((\[[^\]]*\])/)[1]).map(f => 'site/catalog/' + f);
for (const dir of ['site/catalog', 'site/catalog/techniques', 'site/catalog/play', 'site/catalog/combo', 'site/catalog/styles', 'site/learn']) {
  if (!fs.existsSync(path.join(ROOT, dir))) continue;
  for (const f of fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.js'))) {
    if (!html.includes(`${dir}/${f}`) && !cardFiles.includes(`${dir}/${f}`)) problems.push(`script not loaded by index.html or site/catalog/cards-index.js: ${dir}/${f}`);
  }
}
// vendor scripts: loaded by the page, or loaded on demand by name with EX.lib([...]) or EX.need([...]) (site/catalog/vendor.js) in a page script or card file
const pageSrc = [...[...html.matchAll(/src="(site\/[^"]+\.js)"/g)].map(m => m[1]), ...cardFiles].filter(f => fs.existsSync(path.join(ROOT, f))).map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
const onDemand = new Set([...pageSrc.matchAll(/EX\.(?:lib|need)\(\[([^\]]*)\]/g)].flatMap(m => [...m[1].matchAll(/'([^']+)'/g)].map(q => q[1])));
for (const f of fs.readdirSync(path.join(ROOT, 'site/vendor')).filter(f => f.endsWith('.js'))) {
  if (!html.includes(`site/vendor/${f}`) && !onDemand.has(f)) problems.push(`vendor script never used: site/vendor/${f}`);
}
for (const f of onDemand) if (!fs.existsSync(path.join(ROOT, 'site/vendor', f))) problems.push('a page script loads a missing vendor file: ' + f);
for (const m of html.matchAll(/src="([^"]+)"/g)) if (!m[1].startsWith('http') && !fs.existsSync(path.join(ROOT, decodeURIComponent(m[1])))) problems.push('missing file referenced by index.html: ' + m[1]);

const browser = await launchChrome(chromium, ['--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']);
// Opens index.html in a new page of the given width. Console and page errors become problems, tagged with the label. With ?view=all it builds every deferred section (whenShown) at once, unless lazy is set.
let lazy = false;
async function open(width, label, init, hash = '', views = false) {
  const page = await browser.newPage({ viewport: { width, height: 1000 } });
  const evaluate = page.evaluate.bind(page);
  page.evaluate = (fn, arg) => {
    let timer;
    const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`page.evaluate on the ${label} page did not return in ${EVALUATE_MS / 1000} s: the page hangs`)), EVALUATE_MS); });
    return Promise.race([evaluate(fn, arg), late]).finally(() => clearTimeout(timer));
  };
  page.on('console', m => { if (m.type() === 'error') problems.push(`console (${label}): ` + m.text().slice(0, 300)); });
  page.on('pageerror', e => problems.push(`pageerror (${label}): ` + e.message));
  if (init) await page.addInitScript(init);
  await page.goto(URL + (views ? hash : hash.startsWith('?') ? hash + '&view=all' : '?view=all' + hash));
  await page.waitForTimeout(800);
  if (!views && !lazy) await page.evaluate(() => buildShown(document.body));
  return page;
}
const shot = async (el, name) => { if (shots) await el.screenshot({ path: path.join(shots, name + '.png') }); };
if (shots) fs.mkdirSync(shots, { recursive: true });

// Reads a 2D canvas back: how many sampled pixels differ from the top-left one, in the whole canvas and in its
// lower half. null when the canvas has no 2D context (WebGL, WebGPU).
const inkOf = id => {
  const cv = /** @type {HTMLCanvasElement} */ (document.getElementById(id)); const g = cv && cv.getContext('2d'); if (!g || !cv.width) return null;
  const d = g.getImageData(0, 0, cv.width, cv.height).data, bg = [d[0], d[1], d[2]]; let all = 0, low = 0;
  for (let y = 0; y < cv.height; y += 3) for (let x = 0; x < cv.width; x += 3) {
    const i = (y * cv.width + x) * 4; if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 30) { all++; if (y > cv.height / 2) low++; }
  }
  return { all, low, ratio: cv.height / cv.width, css: cv.clientHeight / Math.max(1, cv.clientWidth), w: cv.width, cw: cv.clientWidth };
};

// ---------- 1700 px: every card and learning demo ----------
const page = await open(1700, '1700 px');

// 2. ids, links, prompts
const info = await page.evaluate(() => {
  const ids = [...document.querySelectorAll('[id]')].map(e => e.id);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  const broken = [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href').slice(1)).filter(h => h && !document.getElementById(h));
  const cards = [...document.querySelectorAll('article.ex')].map(a => a.id);
  const unplaced = (window.EX ? EX.cards : []).filter(c => !document.getElementById('cat-' + c.cat)).map(c => c.id + ' (cat ' + c.cat + ')');
  // A unit next to its placeholder reads twice once filled: "{a} degrees" with unit "deg" gives "30deg degrees".
  const SAME = { s: ['s', 'sec', 'secs', 'second', 'seconds'], ms: ['ms', 'millisecond', 'milliseconds'], deg: ['deg', 'degree', 'degrees', '°'], '°': ['°', 'deg', 'degree', 'degrees'], px: ['px', 'pixel', 'pixels'], '%': ['%', 'percent'], x: ['x', 'times'], k: ['k', 'thousand'], hz: ['hz', 'hertz'] };
  const prompts = [];
  for (const c of EX.cards) for (const m of c.prompt.matchAll(/\{(\w+)\}/g)) {
    const q = (c.params || []).find(x => x.key === m[1]);
    if (!q) { prompts.push(`${c.id}: prompt has {${m[1]}} but no slider with that key`); continue; }
    const u = (q.unit || '').trim().toLowerCase(); if (!u) continue;
    const next = c.prompt.slice(m.index + m[0].length).match(/^\s*([a-z%°]+)/i); if (!next) continue;
    const w = next[1].toLowerCase();
    if ((SAME[u] || [u]).includes(w) || (u.length > 1 && w.startsWith(u))) prompts.push(`${c.id}: unit "${q.unit}" of {${m[1]}} is followed by "${next[1]}" in the prompt`);
  }
  EX.cards.forEach(c => (c.mix || []).filter(id => !EX.cards.some(x => x.id === id)).forEach(id => prompts.push(`${c.id}: mix names ${id}, which is not a card`)));
  return { dup, broken: [...new Set(broken)], cards, unplaced, prompts, indexRows: document.querySelectorAll('#tech-index tbody tr:not(.grp)').length };
});
info.dup.forEach(d => problems.push('duplicate id: ' + d));
info.broken.forEach(b => problems.push('broken link: #' + b));
info.unplaced.forEach(u => problems.push('card has no section: ' + u));
info.prompts.forEach(p => problems.push('prompt: ' + p));

// 3. render every card while on screen (catalog sections fold to their first cards, so open them all first)
await page.evaluate(() => document.querySelectorAll('section.cat').forEach(s => s.classList.add('open')));
let n = 0;
for (const id of info.cards) {
  if (quick || (filter && !id.includes(filter))) continue;
  const el = await page.$('#' + id); await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(shots ? 1800 : 400);
  const st = await page.evaluate(a => { const v = a.querySelector('video'), built = !!a.querySelector('.stagewrap > *') && !!a.querySelector('.info h3'); return v ? { built, video: true, ready: v.readyState, err: v.error ? v.error.code : 0, w: v.videoWidth } : { built, video: false }; }, el);
  if (!st.built) problems.push(`${id} has no body after it scrolled into view`);
  if (st.video && (st.err || st.w === 0)) problems.push(`video not playing in ${id} (readyState ${st.ready}, error ${st.err})`);
  await shot(el, id);
  n++;
}
// learning demos: every canvas outside the catalog, plus the required list
const learnIds = await page.evaluate(() => [...document.querySelectorAll('main canvas[id]')].filter(c => !c.closest('article.ex')).map(c => c.id));
LEARN.filter(id => !learnIds.includes(id)).forEach(id => problems.push('missing learning demo #' + id));
const wide = {};
for (const id of learnIds) {
  const el = await page.$('#' + id); await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(shots ? 1500 : 400);
  let ink = wide[id] = await page.evaluate(inkOf, id);
  // Some scenes loop through an empty frame (the mood titles), so look again before calling it blank.
  for (let k = 0; k < 4 && ink && ink.all < 20; k++) { await page.waitForTimeout(500); ink = wide[id] = await page.evaluate(inkOf, id); }
  if (ink && ink.all < 20) problems.push(`learning demo #${id} draws nothing at 1700 px`);
  await shot(el, 'learn-' + id);
}
await page.close();

// ---------- narrow layouts ----------
for (const W of [820, 390]) {
  const p = await open(W, W + ' px');
  await p.evaluate(() => { document.querySelectorAll('section.cat').forEach(s => s.classList.add('open')); document.querySelectorAll('article.ex').forEach(a => EX.ensure(a)); });
  await p.waitForTimeout(300);
  const lay = await p.evaluate(() => {
    const out = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`page scrolls sideways: ${document.documentElement.scrollWidth} px wide`);
    document.querySelectorAll('article.ex').forEach(a => { const r = a.getBoundingClientRect(); if (r.right > innerWidth + 1) out.push(`${a.id} sticks out to ${Math.round(r.right)} px`); });
    // DOM stages: laid out at 640 x 360 and scaled by --k to the card width.
    document.querySelectorAll('.stagewrap > .domstage').forEach(st => {
      const wrap = st.parentElement.getBoundingClientRect(), r = st.getBoundingClientRect(), id = st.closest('article').id;
      const k = parseFloat(getComputedStyle(st).getPropertyValue('--k')) || 1, want = wrap.width / 640;
      if (Math.abs(k - want) > 0.01) out.push(`${id}: DOM stage --k is ${k.toFixed(3)}, card needs ${want.toFixed(3)}`);
      if (r.width > wrap.width + 2 || r.height > wrap.height + 2) out.push(`${id}: DOM stage ${Math.round(r.width)}x${Math.round(r.height)} does not fit its ${Math.round(wrap.width)}x${Math.round(wrap.height)} frame`);
    });
    // Tweak panels: every row inside its card.
    document.querySelectorAll('.tweakpanel').forEach(pn => {
      const panel = /** @type {HTMLElement} */ (pn), a = panel.closest('article'), cr = a.getBoundingClientRect(); panel.hidden = false;
      panel.querySelectorAll('label, label > *, button').forEach(x => { const r = x.getBoundingClientRect(); if (r.width && (r.left < cr.left - 1 || r.right > cr.right + 1)) out.push(`${a.id}: tweak panel row sticks out of the card`); });
      if (panel.scrollWidth > panel.clientWidth + 1) out.push(`${a.id}: tweak panel scrolls sideways`);
      panel.hidden = true;
    });
    return [...new Set(out)];
  });
  lay.forEach(x => problems.push(`${W} px: ${x}`));

  // Learning demos at their phone design size; split demos stacked (WITHOUT on top, WITH below).
  for (const id of learnIds) {
    const el = await p.$('#' + id); await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(shots ? 1200 : 400);
    let ink = await p.evaluate(inkOf, id);
    for (let k = 0; k < 4 && ink && ink.all < 20; k++) { await p.waitForTimeout(500); ink = await p.evaluate(inkOf, id); }
    await shot(el, `w${W}-learn-${id}`);
    if (!ink) continue;
    if (ink.all < 20) problems.push(`${W} px: learning demo #${id} draws nothing`);
    if (Math.abs(ink.ratio - ink.css) > 0.02) problems.push(`${W} px: #${id} bitmap ${ink.ratio.toFixed(3)} does not match its shown shape ${ink.css.toFixed(3)} (stretched)`);
    if (Math.abs(ink.w - ink.cw * (await p.evaluate(() => devicePixelRatio))) > 2) problems.push(`${W} px: #${id} bitmap is ${ink.w} px wide for ${ink.cw} css px`);
    const phone = PHONE[id], narrow = ink.cw < 720 && !(id === 'logo-live' && ink.cw >= 580);
    if (phone && narrow && Math.abs(ink.ratio - phone[1] / phone[0]) > 0.02) problems.push(`${W} px: #${id} is not in its phone layout (${phone.join('x')})`);
    if (phone && !narrow && wide[id] && Math.abs(ink.ratio - wide[id].ratio) > 0.02) problems.push(`${W} px: #${id} switched layout above the phone width`);
    if (SPLIT.includes(id) && narrow && ink.low < 20) problems.push(`${W} px: split demo #${id} has an empty lower (WITH) half`);
  }
  // DOM cards render at this width with no errors.
  for (const id of info.cards) {
    if (quick || (filter && !id.includes(filter))) continue;
    const el = await p.$(`#${id}:has(.domstage)`); if (!el) continue;
    await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(shots ? 1200 : 300); await shot(el, `w${W}-${id}`);
  }

  // Mobile menu: opens under the header, a link closes it; from the keyboard focus moves in, Escape brings it back.
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200);
  await p.click('#menu-btn'); await p.waitForTimeout(400);
  const menu = await p.evaluate(() => {
    const nav = document.getElementById('sidenav'), r = nav.getBoundingClientRect(), hb = (f => (f.getClientRects().length ? f : document.querySelector('header.top')).getBoundingClientRect().bottom)(document.getElementById('filters'));
    return { open: nav.classList.contains('open'), left: Math.round(r.left), top: Math.round(r.top), hb: Math.round(hb), vis: getComputedStyle(nav).visibility, exp: document.getElementById('menu-btn').getAttribute('aria-expanded') };
  });
  if (!menu.open || menu.vis !== 'visible' || menu.left < -1 || menu.exp !== 'true') problems.push(`${W} px: Menu does not open the drawer (${JSON.stringify(menu)})`);
  if (Math.abs(menu.top - menu.hb) > 2) problems.push(`${W} px: drawer top ${menu.top} is not under the header (${menu.hb})`);
  await p.click('#sidenav a[href="#glossary"]'); await p.waitForTimeout(600);
  if (await p.evaluate(() => document.getElementById('sidenav').classList.contains('open'))) problems.push(`${W} px: a drawer link does not close the drawer`);
  await p.focus('#menu-btn'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  if (!await p.evaluate(() => document.getElementById('sidenav').contains(document.activeElement))) problems.push(`${W} px: opening the drawer from the keyboard does not move focus into it`);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  const esc = await p.evaluate(() => ({ open: document.getElementById('sidenav').classList.contains('open'), focus: document.activeElement.id }));
  if (esc.open || esc.focus !== 'menu-btn') problems.push(`${W} px: Escape does not close the drawer and return focus (${JSON.stringify(esc)})`);
  await p.close();
}

// ---------- search, filters, folding, links, scroll restore (1700 px) ----------
{
  const p = await open(1700, 'ui 1700 px');
  const state = () => p.evaluate(() => {
    const vis = el => el.getClientRects().length > 0, hb = (f => (f.getClientRects().length ? f : document.querySelector('header.top')).getBoundingClientRect().bottom)(document.getElementById('filters'));
    const secs = [...document.querySelectorAll('section.cat')].map(s => {
      const cards = [...s.querySelectorAll('article.ex')];
      const b = /** @type {HTMLButtonElement} */ (s.querySelector('button.more'));
      return { id: s.id, total: cards.length, shown: cards.filter(vis).length, hidden: !vis(s), more: b && !b.hidden ? b.textContent : null, top: Math.round(s.getBoundingClientRect().top - hb) };
    });
    const shownCards = [...document.querySelectorAll('article.ex')].filter(vis);
    const rows = [...document.querySelectorAll('#tech-index tbody tr:not(.grp)')].filter(vis).map(tr => ({ learn: !!tr.dataset.sec, runs: tr.dataset.runs }));
    const counts = [...document.querySelectorAll('nav.side a[data-cat]')].map(a => {
      const s = document.querySelector(a.getAttribute('href')); return { href: a.getAttribute('href'), c: a.querySelector('.c').textContent, n: [...s.querySelectorAll('article.ex')].filter(vis).length };
    });
    const pressed = [...document.querySelectorAll('#filters button')].map(b => ({ v: b.closest('.seg').dataset.f + '=' + b.dataset.v, on: b.classList.contains('on'), aria: b.getAttribute('aria-pressed') }));
    return { secs, shown: shownCards.map(a => ({ id: a.id, search: a.dataset.search, kind: a.dataset.kind, sliders: a.dataset.sliders, runs: a.dataset.runs })), rows, counts, pressed, hint: document.getElementById('qhint').textContent, fcount: document.getElementById('fcount').textContent, firstTop: shownCards.length ? Math.round(shownCards[0].getBoundingClientRect().top - hb) : null };
  });
  const ui = msg => problems.push('ui: ' + msg);

  // Folding: every long section shows FOLD cards and a Show all button; Show all opens it, Show fewer folds it.
  let s = await state();
  for (const x of s.secs) {
    const want = Math.min(FOLD, x.total); if (x.shown !== want) ui(`${x.id} shows ${x.shown} of ${x.total} cards folded, expected ${want}`);
    if (x.total > FOLD && x.more !== `Show all ${x.total} cards (${x.total - FOLD} more)`) ui(`${x.id} Show all button reads "${x.more}"`);
  }
  const long = s.secs.find(x => x.total > FOLD);
  if (long) {
    await p.click(`#${long.id} button.more`); await p.waitForTimeout(400);
    let y = (await state()).secs.find(x => x.id === long.id);
    if (y.shown !== y.total || y.more !== 'Show fewer') ui(`Show all on ${long.id} shows ${y.shown} of ${y.total}, button "${y.more}"`);
    await p.click(`#${long.id} button.more`); await p.waitForTimeout(400);
    y = (await state()).secs.find(x => x.id === long.id);
    if (y.shown !== FOLD) ui(`Show fewer on ${long.id} leaves ${y.shown} cards`);
    if (y.top < -2 || y.top > NEAR) ui(`Show fewer on ${long.id} leaves the section top ${y.top} px from the header`);
  }

  // Search: every match shows, nothing else, rows and hint follow, and the first match is in view.
  const allCards = await p.evaluate(() => [...document.querySelectorAll('article.ex')].map(a => ({ id: a.id, search: a.dataset.search, kind: a.dataset.kind, sliders: a.dataset.sliders, runs: a.dataset.runs })));
  for (const term of ['gsap', 'zzqqxx']) {
    await p.evaluate(() => window.scrollTo(0, 9000)); await p.click('#q'); await p.fill('#q', term); await p.waitForTimeout(2500);
    s = await state();
    const want = allCards.filter(a => a.search.includes(term)).length;
    if (s.shown.length !== want || s.shown.some(a => !a.search.includes(term))) ui(`search "${term}" shows ${s.shown.length} cards, ${want} match`);
    if (!s.hint.startsWith(want === 1 ? '1 card' : `${want} cards`)) ui(`search "${term}" hint reads "${s.hint}"`);
    if (s.rows.filter(r => !r.learn).length !== want) ui(`search "${term}" leaves ${s.rows.filter(r => !r.learn).length} card rows in the index, ${want} match`);
    if (s.secs.some(x => !x.hidden && x.shown === 0)) ui(`search "${term}" leaves an empty section on screen`);
    if (want && (s.firstTop < -2 || s.firstTop > 1000)) ui(`search "${term}" does not bring the first match into view (${s.firstTop} px below the header)`);
  }
  await p.fill('#q', ''); await p.waitForTimeout(300);
  if ((await state()).secs.some(x => x.shown !== Math.min(FOLD, x.total))) ui('clearing the search does not fold the sections again');

  // Focusing the search box from far down does not move the page.
  await p.evaluate(() => { /** @type {HTMLElement} */ (document.activeElement).blur(); window.scrollTo({ top: 8000, behavior: 'instant' }); }); await p.waitForTimeout(300);
  const y0 = await p.evaluate(() => scrollY); await p.evaluate(() => document.getElementById('q').focus()); await p.waitForTimeout(600);
  if (Math.abs(await p.evaluate(() => scrollY) - y0) > 2) ui('focusing the search box scrolls the page');
  await p.evaluate(() => /** @type {HTMLElement} */ (document.activeElement).blur());

  // Filters: matching cards only, learn rows follow Show and Runs on, counts follow, aria-pressed marks the choice.
  const fits = (a, f, v) => f === 'runs' ? a.runs === v : v === 'sliders' ? a.sliders === '1' : a.kind === v;
  const LEARN_RUNS = { CPU: 28, GPU: 1 };
  // The filter row shows in the header while the catalog is on screen.
  const toCatalog = async () => { await p.evaluate(() => document.getElementById('type').scrollIntoView({ behavior: 'instant' })); await p.waitForTimeout(600); };
  await toCatalog();
  for (const [f, v] of [['kind', 'live'], ['kind', 'sliders'], ['kind', 'clip'], ['runs', 'CPU'], ['runs', 'GPU'], ['runs', 'WEB'], ['runs', 'ENGINE']]) {
    await p.click(`#filters .seg[data-f="${f}"] button[data-v="${v}"]`); await p.waitForTimeout(500);
    s = await state();
    const want = allCards.filter(a => fits(a, f, v)).length, tag = `filter ${f}=${v}`;
    if (s.shown.length !== want || s.shown.some(a => !fits(a, f, v))) ui(`${tag} shows ${s.shown.length} cards, ${want} match`);
    const learn = s.rows.filter(r => r.learn), wantLearn = f === 'kind' ? (v === 'live' ? 29 : 0) : (LEARN_RUNS[v] || 0);
    if (learn.length !== wantLearn || (f === 'runs' && learn.some(r => r.runs !== v))) ui(`${tag} leaves ${learn.length} Learn rows in the index, expected ${wantLearn}`);
    s.counts.filter(c => c.c !== String(c.n)).forEach(c => ui(`${tag}: sidebar count for ${c.href} reads ${c.c}, ${c.n} cards show`));
    s.pressed.filter(b => (b.v.startsWith(f + '=')) && (b.on !== (b.v === `${f}=${v}`) || b.aria !== String(b.on))).forEach(b => ui(`${tag}: button ${b.v} on=${b.on} aria-pressed=${b.aria}`));
    if (!s.fcount) ui(`${tag}: no match count in the filter row`);
    await p.click(`#filters .seg[data-f="${f}"] button[data-v=""]`); await p.waitForTimeout(300);
  }
  // A sidebar link to a section that a filter hides clears the filter and lands on the section.
  await toCatalog(); await p.click('#filters .seg[data-f="runs"] button[data-v="ENGINE"]'); await p.waitForTimeout(500);
  s = await state(); const gone = s.secs.find(x => x.hidden);
  if (!gone) ui('filter runs=ENGINE hides no section');
  else {
    await p.click(`nav.side a[href="#${gone.id}"]`); await p.waitForTimeout(2500);
    s = await state(); const back = s.secs.find(x => x.id === gone.id);
    if (back.hidden || s.pressed.some(b => b.v.endsWith('=') !== b.on)) ui(`a sidebar link to ${gone.id}, hidden by a filter, does not clear the filter`);
    else if (back.top < -2 || back.top > NEAR) ui(`a sidebar link to ${gone.id} lands ${back.top} px from the header`);
  }

  // A link to a folded card opens its section and lands the card under the header; also when a search hides it.
  const hb = () => p.evaluate(() => (f => (f.getClientRects().length ? f : document.querySelector('header.top')).getBoundingClientRect().bottom)(document.getElementById('filters')));
  const follow = async (id, label) => {
    await p.evaluate(id => { const a = document.createElement('a'); a.href = '#' + id; a.textContent = 'x'; document.querySelector('main').prepend(a); a.click(); a.remove(); }, id);
    await p.waitForTimeout(2500);
    // html has scroll-behavior: smooth, and a long smooth scroll can outlast 2.5 s on a busy machine: wait until it stops (max 10 s).
    for (let i = 0, last = NaN, still = 0; i < 100 && still < 4; i++) { const y = await p.evaluate(() => scrollY); still = y === last ? still + 1 : 0; last = y; await p.waitForTimeout(100); }
    const r = await p.evaluate(id => { const el = document.getElementById(id); return { vis: el.getClientRects().length > 0, top: el.getBoundingClientRect().top }; }, id);
    const gap = Math.round(r.top - await hb());
    if (!r.vis || gap < -2 || gap > NEAR) ui(`${label}: #${id} visible=${r.vis}, ${gap} px below the header`);
  };
  const lastGpu = await p.evaluate(() => [...document.querySelectorAll('#gpu article.ex')].pop().id);
  await p.evaluate(() => window.scrollTo(0, 0)); await follow(lastGpu, 'link to a folded card');
  const lastSim = await p.evaluate(() => [...document.querySelectorAll('#sim article.ex')].pop().id);
  await p.fill('#q', 'gsap'); await p.waitForTimeout(2500); await follow(lastSim, 'link to a card hidden by a search');
  if (await p.inputValue('#q')) ui('a link to a card hidden by a search does not clear the search');

  // Reload and Back return to the element that was under the header.
  await p.evaluate(() => { document.getElementById('gpu').scrollIntoView({ behavior: 'instant' }); window.scrollBy(0, 300); }); await p.waitForTimeout(700);
  const at = await p.evaluate(() => history.state && history.state.at);
  if (!at) ui('scrolling does not save the spot in history.state');
  else {
    const where = () => p.evaluate(id => { const el = document.getElementById(id); return el && el.getClientRects().length ? Math.round(el.getBoundingClientRect().top) : null; }, at[0]);
    await p.reload(); await p.waitForTimeout(1500);
    let top = await where(); if (top === null || Math.abs(top - at[1]) > 4) ui(`reload puts #${at[0]} at ${top}, it was at ${Math.round(at[1])}`);
    await p.click('nav.side a[href="#glossary"]'); await p.waitForTimeout(2500); await p.goBack(); await p.waitForTimeout(1200);
    top = await where(); if (top === null || Math.abs(top - at[1]) > 4) ui(`Back puts #${at[0]} at ${top}, it was at ${Math.round(at[1])}`);
  }
  await p.close();

  // Opening the page with a #ex- link to a folded card shows the card under the header.
  const q = await open(1700, 'hash load', null, '#ex-l2-d3-globe'); await q.waitForTimeout(2000);
  const land = await q.evaluate(() => { const el = document.getElementById('ex-l2-d3-globe'); return { vis: el.getClientRects().length > 0, gap: Math.round(el.getBoundingClientRect().top - (f => (f.getClientRects().length ? f : document.querySelector('header.top')).getBoundingClientRect().bottom)(document.getElementById('filters'))) }; });
  if (!land.vis || land.gap < -2 || land.gap > NEAR) ui(`opening index.html#ex-l2-d3-globe: visible=${land.vis}, ${land.gap} px below the header`);
  await q.close();
}

// ---------- one section at a time ----------
{
  const vw = msg => problems.push('views: ' + msg);
  const p = await open(1700, 'views 1700 px', null, '', true);
  const state = () => p.evaluate(() => ({ on: [...document.querySelectorAll('main > section.sec')].filter(x => x.getClientRects().length).map(x => x.id), hash: location.hash, title: document.title, cur: (document.querySelector('nav.side a.cur') || { getAttribute: () => '' }).getAttribute('href'), foot: document.querySelector('footer').getClientRects().length > 0, h: document.documentElement.scrollHeight, search: location.search }));
  let st = await state();
  const early = await p.evaluate(() => ({ cards: document.querySelectorAll('article.ex').length, built: document.querySelectorAll('article.ex .info').length, loops: EX.loops.length }));
  if (!early.cards || early.built || early.loops) vw(`the overview opens with ${early.built} of ${early.cards} card bodies built and ${early.loops} card loops, expected none`);
  if (st.on.join() !== 'overview' || !st.foot) vw(`the page opens with ${st.on.join(', ')} (footer shown=${st.foot}), expected only the overview`);
  await p.click('nav.side a[href="#vocabulary"]'); await p.waitForTimeout(500);
  st = await state();
  if (st.on.join() !== 'vocabulary' || st.cur !== '#vocabulary' || !st.title.startsWith('Motion vocabulary')) vw(`a sidebar link shows ${JSON.stringify(st.on)} (current ${st.cur}, title ${st.title})`);
  await p.click('.pager .next'); await p.waitForTimeout(500);
  st = await state();
  if (st.on.join() !== 'compare' || st.hash !== '#compare') vw(`Next shows ${st.on.join(', ')} at ${st.hash}, expected compare`);
  await p.goBack(); await p.waitForTimeout(600);
  st = await state();
  if (st.on.join() !== 'vocabulary') vw(`Back shows ${st.on.join(', ')}, expected vocabulary`);
  await p.goBack(); await p.waitForTimeout(600);
  st = await state();
  if (st.on.join() !== 'overview' || st.hash) vw(`Back to the first page shows ${st.on.join(', ')} at "${st.hash}", expected the overview`);
  await p.goForward(); await p.waitForTimeout(600);
  st = await state();
  if (st.on.join() !== 'vocabulary' || st.hash !== '#vocabulary') vw(`Forward shows ${st.on.join(', ')} at ${st.hash}, expected vocabulary`);
  await p.click('#chapters a:has-text("Reference")'); await p.waitForTimeout(500);
  await p.click('#tech-index tbody:nth-of-type(4) .grp-toggle'); await p.waitForTimeout(200);
  await p.click('#tech-index tbody:nth-of-type(4) .proofopen'); await p.waitForTimeout(300);
  const c0 = await p.evaluate(() => (document.querySelector('article.ex.proofing') || { id: '' }).id);
  await p.click('#galley .galley-next'); await p.waitForTimeout(300);
  const c1 = await p.evaluate(() => (document.querySelector('article.ex.proofing') || { id: '' }).id);
  if (!c0 || !c1 || c0 === c1) vw(`Next in a proof opened from the technique index stays on ${c0} (now ${c1})`);
  await p.click('#galley .galley-close'); await p.waitForTimeout(300);
  await p.fill('#q', 'spring'); await p.waitForTimeout(500);
  st = await state();
  const idx = await p.evaluate(() => { const rows = [...document.querySelectorAll('#tech-index tbody tr:not(.grp)')], vis = rows.filter(r => r.getClientRects().length); return { vis: vis.length, all: rows.length, off: vis.filter(r => !r.textContent.toLowerCase().includes('spring') && !(r.dataset.search || '').includes('spring') && !(() => { const a = r.querySelector('a'), card = a && document.getElementById(a.getAttribute('href').slice(1)); return card && (card.dataset.search || '').includes('spring'); })()).length }; });
  const idxRows = idx.vis;
  if (!idx.vis || idx.vis >= idx.all || idx.off) vw(`the technique index search shows ${idx.vis} of ${idx.all} rows, ${idx.off} of them without the search word`);
  if (st.on.join() !== 'index' || !idxRows) vw(`a search on the technique index shows ${st.on.join(', ')} with ${idxRows} rows, expected the filtered index`);
  await p.focus('#q'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.click('#chapters a:has-text("Catalog")'); await p.waitForTimeout(500);
  st = await state();
  if (st.on.join() !== 'play') vw(`the Catalog tab shows ${st.on.join(', ')}, expected play`);
  await p.fill('#q', 'spring'); await p.waitForTimeout(500);
  st = await state();
  const cats = await p.evaluate(() => [...document.querySelectorAll('main > section.sec.cat')].map(x => x.id));
  if (st.on.length < 2 || st.on.some(id => !cats.includes(id))) vw(`a search shows ${st.on.join(', ')}, expected the catalog sections with matches`);
  await p.focus('#q'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  st = await state();
  if (st.on.join() !== 'play') vw(`clearing the search shows ${st.on.join(', ')}, expected play again`);
  await p.click('.viewpick'); await p.waitForTimeout(400);
  st = await state();
  if (st.on.length < 20 || !/view=all/.test(st.search)) vw(`Layout: one page shows ${st.on.length} sections (${st.search})`);
  await p.click('.viewpick'); await p.waitForTimeout(400);
  st = await state();
  if (st.on.length !== 1 || /view=all/.test(st.search)) vw(`Layout: one section shows ${st.on.length} sections (${st.search})`);
  await p.close();
  const ph = await open(390, 'views 390 px', null, '#vocabulary', true); await ph.waitForTimeout(600);
  const phone = await ph.evaluate(() => ({ wide: document.documentElement.scrollWidth, on: [...document.querySelectorAll('main > section.sec')].filter(x => x.getClientRects().length).map(x => x.id).join(), pager: (n => !!n && n.getClientRects().length > 0)(document.querySelector('#vocabulary .pager a.next')) }));
  if (phone.wide > 391 || phone.on !== 'vocabulary' || !phone.pager) vw(`390 px one-section view: ${JSON.stringify(phone)}`);
  await ph.click('#menu-btn'); await ph.waitForTimeout(400); await ph.click('#sidenav a[href="#glossary"]'); await ph.waitForTimeout(600);
  const viaMenu = await ph.evaluate(() => ({ on: [...document.querySelectorAll('main > section.sec')].filter(x => x.getClientRects().length).map(x => x.id).join(), open: document.getElementById('sidenav').classList.contains('open') }));
  if (viaMenu.on !== 'glossary' || viaMenu.open) vw(`390 px: a drawer link shows ${viaMenu.on} (drawer open=${viaMenu.open})`);
  await ph.close();
  const w = await open(1700, 'views tabs', null, '#wb-spring', true); await w.waitForTimeout(800);
  const tabs = await w.evaluate(() => ({ on: [...document.querySelectorAll('#workbench > .demo')].filter(x => x.getClientRects().length).map(x => x.id), pressed: (document.querySelector('#workbench .tabbar button.on') || { textContent: '' }).textContent }));
  if (tabs.on.join() !== 'wb-spring') vw(`#wb-spring shows the workbench tools ${tabs.on.join(', ')} (tab ${tabs.pressed}), expected only the spring designer`);
  if (!tabs.pressed || tabs.pressed === 'wb-spring') vw(`the spring designer tab is named "${tabs.pressed}", expected the title of the instrument`);
  if (await w.evaluate(() => document.getElementById('brandkit-root').children.length + document.querySelectorAll('#tech-index tbody').length)) vw('the brand motion kit or the technique index was built before its section was shown');
  await w.click('#workbench .tabbar button:first-child'); await w.waitForTimeout(300);
  if ((await w.evaluate(() => [...document.querySelectorAll('#workbench > .demo')].filter(x => x.getClientRects().length).map(x => x.id).join())) !== 'wb-curve') vw('the first workbench tab does not show the easing curve editor');
  await w.close();
  const beat = await open(1700, 'beat planner tabs', null, '#wb-beat', true); await beat.waitForTimeout(500);
  await beat.click('.wb-beat-play'); await beat.waitForTimeout(300); await beat.click('#workbench .tabbar button:first-child'); await beat.waitForTimeout(300);
  const clicks = await beat.evaluate(() => document.querySelector('.wb-beat-play').textContent);
  if (clicks !== 'Play') vw(`the beat planner click track keeps playing in another workbench tab (its button shows ${clicks})`);
  await beat.close();
  const still = await open(1700, 'Director with Motion off', () => localStorage.setItem('motion-studio-motion', 'off'), '#director', true); await still.waitForTimeout(1000);
  const program = () => still.evaluate(() => { const c = /** @type {HTMLCanvasElement} */ (document.getElementById('director-program')), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0; return h; });
  const a0 = await program(); await still.waitForTimeout(800); const a1 = await program();
  await still.click('.director-play'); await still.waitForTimeout(400); const b0 = await program(); await still.waitForTimeout(400); const b1 = await program(); await still.click('.director-play');
  if (a0 !== a1 || b0 === b1) vw(`with Motion off the Director preview ${a0 !== a1 ? 'keeps moving' : 'stays still'}${b0 === b1 ? ' and Play does not start it' : ''}`);
  await still.close();
  lazy = true; const z = await open(1700, 'all lazy'); lazy = false;
  const built = () => z.evaluate(() => [document.getElementById('wb-spring').children.length > 0, document.querySelectorAll('#tech-index tbody tr:not(.grp)').length > 0]);
  if ((await built()).some(Boolean)) vw('?view=all built the workbench or the technique index before it came near the viewport');
  for (const id of ['#workbench', '#index']) { await z.evaluate(sel => document.querySelector(sel).scrollIntoView({ behavior: 'instant' }), id); await z.waitForTimeout(300); }
  if (!(await built()).every(Boolean)) vw('?view=all did not build the workbench and the technique index when they scrolled into view');
  await z.close();
  const h = await open(1700, 'views hash', null, '#ex-l2-d3-globe', true); await h.waitForTimeout(1200);
  const land = await h.evaluate(() => { const a = document.getElementById('ex-l2-d3-globe'), r = a.getBoundingClientRect(); return { vis: a.getClientRects().length > 0, sec: a.closest('section.sec').classList.contains('on'), top: Math.round(r.top), n: [...document.querySelectorAll('main > section.sec')].filter(x => x.getClientRects().length).length }; });
  if (!land.vis || !land.sec || land.n !== 1 || land.top < 0 || land.top > 400) vw(`opening #ex-l2-d3-globe: ${JSON.stringify(land)}`);
  await h.close();
}

// ---------- search, address and keyboard ----------
{
  const ux = msg => problems.push('ux: ' + msg);
  const p = await open(1700, 'ux 1700 px', null, '?q=shader&show=live&runs=GPU');
  let st = await p.evaluate(() => ({ q: document.getElementById('q').value, on: [...document.querySelectorAll('#filters button.on')].map(b => b.dataset.v), shown: [...document.querySelectorAll('article.ex')].filter(a => a.getClientRects().length).map(a => [a.dataset.search.includes('shader'), a.dataset.runs]) }));
  if (st.q !== 'shader' || !st.on.includes('GPU') || !st.on.includes('live') || !st.shown.length || st.shown.some(([m, r]) => !m || r !== 'GPU')) ux(`?q=shader&show=live&runs=GPU does not open the same view (${JSON.stringify({ q: st.q, on: st.on, n: st.shown.length })})`);
  await p.evaluate(() => document.getElementById('type').scrollIntoView({ behavior: 'instant' })); await p.waitForTimeout(300);
  await p.click('#filters .seg[data-f="runs"] button[data-v=""]'); await p.waitForTimeout(500);
  let search = await p.evaluate(() => location.search);
  if (!/q=shader/.test(search) || !/show=live/.test(search) || /runs=/.test(search)) ux(`the address does not follow the filters: ${search}`);
  const counts = await p.evaluate(() => {
    const term = document.getElementById('q').value.trim().toLowerCase(), on = { kind: document.querySelector('#filters .seg[data-f="kind"] button.on').dataset.v, runs: document.querySelector('#filters .seg[data-f="runs"] button.on').dataset.v };
    const cards = EX.cards.filter(c => document.getElementById('ex-' + c.id)).map(c => ({ kind: c.kind === 'video' ? 'clip' : 'live', sliders: !!c.params, runs: c.runs, hit: !term || (c.title + ' ' + c.aka + ' ' + c.tool + ' ' + c.cat + ' ' + (c.mix || []).map(id => (EX.cards.find(x => x.id === id) || { title: '' }).title).join(' ')).toLowerCase().includes(term) }));
    const ok = (c, f, v) => !v || (f === 'runs' ? c.runs === v : v === 'sliders' ? c.sliders : c.kind === v);
    return [...document.querySelectorAll('#filters .seg button')].map(b => { const f = b.closest('.seg').dataset.f, o = f === 'runs' ? 'kind' : 'runs', v = b.dataset.v; return [f + '=' + v, b.querySelector('.n').textContent, String(cards.filter(c => c.hit && ok(c, o, on[o]) && ok(c, f, v)).length)]; });
  });
  counts.filter(([, got, want]) => got !== want).forEach(([k, got, want]) => ux(`filter ${k} shows the count ${got}, ${want} cards fit`));
  await p.evaluate(() => /** @type {HTMLElement} */ (document.activeElement).blur()); await p.keyboard.press('/'); await p.waitForTimeout(100);
  const slash = await p.evaluate(() => ({ focus: document.activeElement.id, q: document.getElementById('q').value }));
  if (slash.focus !== 'q' || slash.q !== 'shader') ux(`/ does not focus the search box, or types into it (${JSON.stringify(slash)})`);
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  st = await p.evaluate(() => ({ q: document.getElementById('q').value, search: location.search, focus: document.activeElement.id }));
  if (st.q || /q=/.test(st.search) || st.focus !== 'q') ux(`Escape in the search box does not clear it (${JSON.stringify(st)})`);
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  if (await p.evaluate(() => document.activeElement.id) === 'q') ux('Escape in an empty search box does not leave it');
  await p.click('#filters .seg[data-f="runs"] button[data-v="GPU"]'); await p.fill('#q', 'zzqqxx'); await p.waitForTimeout(400);
  if (!await p.evaluate(() => { const n = document.getElementById('noresults'); return !!n && !n.hidden && n.getClientRects().length > 0; })) ux('a search with no match shows no message');
  await p.waitForTimeout(600);
  const said = await p.evaluate(() => document.getElementById('announce').textContent);
  if (said !== '0 cards match') ux(`the screen reader announcement reads "${said}" for a search with no match`);
  await p.click('#noresults button'); await p.waitForTimeout(400);
  st = await p.evaluate(() => ({ q: document.getElementById('q').value, hidden: document.getElementById('noresults').hidden, on: [...document.querySelectorAll('#filters button.on')].map(b => b.dataset.v).join(','), focus: document.activeElement.id, search: location.search }));
  if (st.q || !st.hidden || st.on !== ',' || st.focus !== 'q' || /q=|show=|runs=/.test(st.search)) ux(`Clear search and filters leaves ${JSON.stringify(st)}`);
  await p.close();
  const k = await open(1700, 'skip link');
  await k.keyboard.press('Tab'); await k.waitForTimeout(100);
  const skip = await k.evaluate(() => { const a = document.activeElement; return { cls: a.className, top: Math.round(a.getBoundingClientRect().top) }; });
  if (skip.cls !== 'skip' || skip.top < 0) ux(`the first Tab does not show the Skip to content link (${JSON.stringify(skip)})`);
  await k.close();
  const d = await open(1700, 'proof link', null, '?proof=l2-d3-globe'); await d.waitForTimeout(800);
  st = await d.evaluate(() => { const g = document.getElementById('galley'), a = document.getElementById('ex-l2-d3-globe'); return { open: !g.hidden, card: (document.querySelector('article.ex.proofing') || { id: '' }).id, vis: a.getClientRects().length > 0 }; });
  if (!st.open || st.card !== 'ex-l2-d3-globe' || !st.vis) ux(`?proof=l2-d3-globe does not open that card's proof (${JSON.stringify(st)})`);
  await d.evaluate(() => { navigator.clipboard.writeText = t => { /** @type {any} */ (window).copied = t; return Promise.resolve(); }; });
  await d.click('#galley .galley-link'); await d.waitForTimeout(200);
  const link = await d.evaluate(() => /** @type {any} */ (window).copied || '');
  if (!/[?&]proof=l2-d3-globe(&|$)/.test(link) || link.includes('#') || /style=/.test(link)) ux(`Copy link copies "${link}"`);
  await d.click('#galley .galley-next'); await d.waitForTimeout(300);
  search = await d.evaluate(() => location.search);
  const nowCard = await d.evaluate(() => document.querySelector('article.ex.proofing').id.slice(3));
  if (!search.includes('proof=' + nowCard)) ux(`the address does not follow the open proof (${search}, card ${nowCard})`);
  await d.click('#galley .galley-close'); await d.waitForTimeout(300);
  if (/proof=/.test(await d.evaluate(() => location.search))) ux('closing the proof leaves ?proof= in the address');
  await d.click(`#ex-${nowCard} .proofopen`); await d.waitForTimeout(300);
  await d.click('nav.side a[href="#glossary"]'); await d.waitForTimeout(600);
  await d.click('#galley .galley-close'); await d.waitForTimeout(300);
  await d.goBack(); await d.waitForTimeout(800);
  st = await d.evaluate(() => ({ open: !document.getElementById('galley').hidden, card: (document.querySelector('article.ex.proofing') || { id: '' }).id, search: location.search }));
  if (!st.open || st.card !== 'ex-' + nowCard || !st.search.includes('proof=' + nowCard)) ux(`Back does not return to the open proof with its address (${JSON.stringify(st)})`);
  await d.close();
}

// ---------- galley proof sheet ----------
{
  const gal = msg => problems.push('galley: ' + msg);
  const all = await open(1700, 'galley cards 1700 px');
  const btns = await all.evaluate(() => [...document.querySelectorAll('article.ex')].filter(a => !EX.ensure(a) || a.querySelectorAll('.proofopen').length !== 1 || a.querySelectorAll('.info .copy').length !== 1).map(a => a.id));
  btns.forEach(id => gal(`${id} does not have one Pull a galley proof and one Copy prompt button`));
  await all.evaluate(() => document.querySelectorAll('section.cat').forEach(x => x.classList.add('open'))); await all.waitForTimeout(600);
  const kWide = await all.evaluate(() => [...document.querySelectorAll('.stagewrap > .domstage')].map(st => { const w = st.parentElement.getBoundingClientRect().width, k = parseFloat(getComputedStyle(st).getPropertyValue('--k')) || 1; return Math.abs(k - w / 640) > 0.01 ? st.closest('article').id + ' --k ' + k.toFixed(3) + ' for ' + Math.round(w) + ' px' : ''; }).filter(Boolean));
  kWide.slice(0, 5).forEach(x => gal('1700 px DOM stage does not fill its card: ' + x));
  await all.close();
  const p = await open(1700, 'galley 1700 px');
  await p.evaluate(() => { document.querySelectorAll('section.cat').forEach(x => x.classList.remove('open')); window.scrollTo({ top: 0, behavior: 'instant' }); }); await p.waitForTimeout(300);
  const mixPair = await p.evaluate(() => { for (const c of EX.cards) { const a = document.getElementById('ex-' + c.id), t = c.mix && document.getElementById('ex-' + c.mix[0]); if (a && t && a.getClientRects().length && t.classList.contains('fold')) return [c.id, c.mix[0]]; } return null; });
  if (mixPair) {
    await p.evaluate(id => document.getElementById('ex-' + id).scrollIntoView({ block: 'center', behavior: 'instant' }), mixPair[0]); await p.waitForTimeout(300);
    await p.click(`#ex-${mixPair[0]} .proofopen`); await p.waitForTimeout(300);
    await p.click(`#galley .galley-notes a[href="#ex-${mixPair[1]}"]`); await p.waitForTimeout(500);
    const shown = await p.evaluate(() => { const a = document.querySelector('article.ex.proofing'); return a && a.id; });
    if (shown !== 'ex-' + mixPair[1]) gal(`a Built from link to the folded card ${mixPair[1]} leaves the sheet on ${shown}`);
    await p.click(`#ex-${mixPair[0]} .proofopen`); await p.waitForTimeout(300);
    if (!await p.evaluate(() => !document.getElementById('galley').hidden && !!document.querySelector('#galley .galley-notes a'))) gal(`the sheet for ${mixPair[0]} shows no Built from link to test the arrow keys from`);
    else {
      const nextVis = await p.evaluate(() => { const all = [...document.querySelectorAll('article.ex')], at = all.indexOf(document.querySelector('article.ex.proofing')); for (let k = 1; k <= all.length; k++) { const c = all[(at + k) % all.length]; if (c.getClientRects().length) return c.id; } return null; });
      await p.focus('#galley .galley-notes a'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300);
      const now = await p.evaluate(() => ({ card: (document.querySelector('article.ex.proofing') || { id: '' }).id, inSheet: document.getElementById('galley').contains(document.activeElement) }));
      if (now.card !== nextVis) gal(`ArrowRight in the sheet goes to ${now.card}, expected ${nextVis}`);
      if (!now.inSheet) gal('an arrow key from a Built from link drops focus out of the sheet');
    }
    await p.click('#galley .galley-close'); await p.waitForTimeout(200);
    await p.evaluate(() => { document.querySelectorAll('section.cat').forEach(x => x.classList.remove('open')); window.scrollTo({ top: 0, behavior: 'instant' }); }); await p.waitForTimeout(300);
  } else gal('no combo card with a folded Built from target to test');
  const edge = () => p.evaluate(() => { const st = getComputedStyle(document.querySelector('article.ex .stagewrap'), '::before'); return { style: document.documentElement.dataset.style, shadow: st.boxShadow, content: st.content }; });
  const rest = await edge();
  await p.evaluate(() => document.documentElement.classList.add('capturing')); const capturing = await edge(); await p.evaluate(() => document.documentElement.classList.remove('capturing'));
  await p.hover('article.ex .stagewrap'); await p.waitForTimeout(700); const hovered = await edge(); await p.mouse.move(0, 0);
  await p.emulateMedia({ reducedMotion: 'reduce' }); const calm = await edge(); await p.emulateMedia({ reducedMotion: 'no-preference' });
  if (rest.style !== 'proof-reel' || rest.content === 'none' || !/rgba\(224, 52, 36, 0\.6\)/.test(rest.shadow)) gal(`Proof Reel stage has no ink edges at rest (${rest.style}: ${rest.shadow})`);
  if (/0\.6\)/.test(hovered.shadow)) gal(`ink edges do not come into register on hover (${hovered.shadow})`);
  if (capturing.content !== 'none' || calm.content !== 'none') gal(`ink edges show while capturing (${capturing.content}) or with reduced motion (${calm.content})`);
  const sheet = () => p.evaluate(() => {
    const g = document.getElementById('galley'), card = document.querySelector('article.ex.proofing');
    return { open: !!g && !g.hidden && g.getClientRects().length > 0, body: document.body.classList.contains('galley-open'), title: g ? g.querySelector('.galley-title').textContent : '', card: card ? card.id : '' };
  });
  await p.click('article.ex .proofopen'); await p.waitForTimeout(300);
  let g = await sheet();
  const first = await p.evaluate(() => { const a = document.querySelector('article.ex'), d = EX.cards.find(c => 'ex-' + c.id === a.id); return { id: a.id, title: a.querySelector('h3').textContent, keys: new Set([...d.prompt.matchAll(/\{(\w+)\}/g)].map(m => m[1])).size, ranges: document.querySelectorAll('#galley .galley-list input[type=range]').length }; });
  if (!g.open || g.title !== first.title || g.card !== first.id) gal(`Pull a galley proof on ${first.id} shows ${JSON.stringify(g)}`);
  if (first.ranges !== first.keys) gal(`${first.id}: ${first.ranges} margin sliders for ${first.keys} prompt placeholders`);
  const withParams = await p.evaluate(() => { const d = EX.cards.find(c => c.params && /\{\w+\}/.test(c.prompt) && document.getElementById('ex-' + c.id)); return d && d.id; });
  if (withParams) {
    await p.evaluate(id => { const a = document.getElementById('ex-' + id); a.closest('section.cat').classList.add('open'); a.scrollIntoView({ behavior: 'instant' }); }, withParams);
    await p.click(`#ex-${withParams} .proofopen`); await p.waitForTimeout(300);
    const sync = await p.evaluate(id => {
      const d = EX.cards.find(c => c.id === id), card = document.getElementById('ex-' + id), inp = /** @type {HTMLInputElement} */ (document.querySelector('#galley .galley-list input[type=range]'));
      const key = [...d.prompt.matchAll(/\{(\w+)\}/g)][0][1], q = d.params.find(x => x.key === key), i = d.params.indexOf(q);
      inp.value = String(q.max); inp.dispatchEvent(new Event('input', { bubbles: true }));
      const L0 = EX.loops.find(l => l.card === card), viaSheet = L0.p[key] === +q.max && card.querySelector('.say span').textContent === EX.fill(d.prompt, d, L0.p);
      const want = EX.fill('{' + key + '}', d, { [key]: q.max }), panel = /** @type {HTMLInputElement} */ (card.querySelectorAll('.tweakpanel input')[i]);
      panel.value = String(q.min); panel.oninput();
      const back = EX.fill('{' + key + '}', d, { [key]: q.min }), gmark = [...document.querySelectorAll('#galley .gmark.live')].some(m => m.textContent === back), ginp = /** @type {HTMLInputElement} */ (document.querySelector('#galley .galley-list input[type=range]'));
      const cardToSheet = gmark && +ginp.value === +q.min;
      panel.value = String(q.max); panel.oninput();
      return { viaSheet, cardToSheet, panel: +panel.value === +q.max, prompt: card.querySelector('.say span').textContent === EX.fill(d.prompt, d, EX.loops.find(l => l.card === card).p) && EX.loops.find(l => l.card === card).p[key] === +q.max, mark: document.querySelector('#galley .gmark.live').textContent === want || [...document.querySelectorAll('#galley .gmark.live')].some(m => m.textContent === want) };
    }, withParams);
    if (!sync.viaSheet) gal(`${withParams}: a margin slider does not change the card's value and prompt`);
    if (!sync.cardToSheet) gal(`${withParams}: a change made on the card (no input event) does not reach the sheet`);
    if (!sync.panel || !sync.prompt || !sync.mark) gal(`${withParams}: a margin slider does not reach the card (${JSON.stringify(sync)})`);
  }
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  g = await sheet(); if (g.open || g.body) gal(`Escape leaves the sheet open (${JSON.stringify(g)})`);
  await p.fill('#q', 'gsap'); await p.waitForTimeout(1500);
  const vis = await p.evaluate(() => [...document.querySelectorAll('article.ex')].filter(a => a.getClientRects().length > 0).map(a => a.id));
  if (vis.length > 1) {
    await p.click(`#${vis[0]} .proofopen`); await p.waitForTimeout(200);
    const seen = [];
    for (let i = 0; i < vis.length; i++) { await p.click('#galley .galley-next'); await p.waitForTimeout(100); seen.push((await sheet()).card); }
    if (seen.some(id => !vis.includes(id)) || seen[seen.length - 1] !== vis[0]) gal(`Next during a search leaves the matches: ${seen.join(', ')}`);
    await p.click('#galley .galley-prev'); await p.waitForTimeout(100);
    if ((await sheet()).card !== vis[vis.length - 1]) gal('Prev from the first match does not wrap to the last');
    await p.click('#galley .galley-close'); await p.waitForTimeout(200);
    await p.click(`#${vis[0]} .proofopen`); await p.waitForTimeout(200); await p.click('#galley .galley-next'); await p.waitForTimeout(200);
    const topOf = id => p.evaluate(i => Math.round(document.getElementById(i).getBoundingClientRect().top), id);
    const y0 = await topOf(vis[1]); await p.click('#galley .galley-close'); await p.waitForTimeout(300);
    const after = await p.evaluate(() => ({ focus: document.activeElement.closest('article.ex') ? document.activeElement.closest('article.ex').id : document.activeElement.tagName })), y1 = await topOf(vis[1]);
    if (Math.abs(y1 - y0) > 40 || after.focus !== vis[1]) gal(`Close after Next moves the current card (${y0} to ${y1} px) or leaves focus on ${after.focus}, expected ${vis[1]}`);
  }
  await p.fill('#q', ''); await p.waitForTimeout(500);
  const heads = await p.evaluate(() => [...document.querySelectorAll('#tech-index tr.grp th')].map(th => th.firstChild.textContent));
  const ids = await p.evaluate(() => [...document.querySelectorAll('section.sec')].map(x => x.id));
  heads.filter(h => ids.includes(h) || !h).forEach(h => gal(`technique index group heading reads "${h}"`));
  const grp = await p.evaluate(() => ({ cats: [...document.querySelectorAll('section.cat')].filter(x => x.querySelector('article.ex')).length, counts: [...document.querySelectorAll('#tech-index tbody')].map(b => [b.rows[0].querySelector('span').textContent, b.rows.length - 1]) }));
  if (heads.slice(0, 3).join('|') !== 'Learn|Motion workbench|Make' || heads.length !== 3 + grp.cats) gal(`technique index groups are ${heads.join(', ')}, expected Learn, Motion workbench, Make and one per catalog section (${grp.cats})`);
  grp.counts.filter(([t, n]) => t !== String(n)).forEach(([t, n]) => gal(`technique index group count reads ${t} for ${n} rows`));
  await p.fill('#q', 'gsap'); await p.waitForTimeout(800);
  const narrowed = await p.evaluate(() => [...document.querySelectorAll('#tech-index tbody:not(.hide)')].map(b => [b.rows[0].querySelector('span').textContent, [...b.rows].slice(1).filter(r => !r.classList.contains('hide')).length, b.rows.length - 1]));
  if (!narrowed.length) gal('a search for gsap leaves no technique index group');
  narrowed.filter(([t, v, n]) => t !== `${v} of ${n}` || !v).forEach(([t, v, n]) => gal(`during a search a technique index group count reads ${t}, ${v} of ${n} rows show`));
  await p.fill('#q', ''); await p.waitForTimeout(500);
  const folded = await p.evaluate(() => { const a = [...document.querySelectorAll('article.ex.fold')][3]; return a && a.id; });
  if (folded) {
    const closedFirst = await p.evaluate(id => { const b = document.querySelector(`#tech-index .proofopen[data-proof="${id}"]`); return b.closest('tbody').classList.contains('closed') && !b.getClientRects().length; }, folded);
    if (!closedFirst) gal('technique index groups are not folded at first');
    await p.evaluate(id => { /** @type {HTMLElement} */ (document.querySelector(`#tech-index .proofopen[data-proof="${id}"]`).closest('tbody').querySelector('.grp-toggle')).click(); document.querySelector(`#tech-index .proofopen[data-proof="${id}"]`).scrollIntoView({ block: 'center', behavior: 'instant' }); }, folded);
    const rowTop = () => p.evaluate(id => Math.round(document.querySelector(`#tech-index .proofopen[data-proof="${id}"]`).getBoundingClientRect().top), folded);
    const y0 = await rowTop(); await p.click(`#tech-index .proofopen[data-proof="${folded}"]`); await p.waitForTimeout(300);
    g = await sheet(); const y1 = await rowTop();
    if (!g.open || g.card !== folded || Math.abs(y1 - y0) > 40) gal(`index Galley proof for ${folded} shows ${JSON.stringify(g)} and moves its row ${y1 - y0} px`);
    await p.click('#galley .galley-next'); await p.waitForTimeout(200);
    const nextId = await p.evaluate(id => { const all = [...document.querySelectorAll('article.ex')]; for (let k = all.findIndex(a => a.id === id) + 1; k < all.length; k++) if (all[k].getClientRects().length) return all[k].id; return null; }, folded);
    if ((await sheet()).card !== nextId) gal(`Next from the folded card ${folded} goes to ${(await sheet()).card}, expected ${nextId}`);
    await p.focus('#q'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    if (!(await sheet()).open) gal('Escape in the search box closes the docked sheet');
    await p.click('#galley .galley-close'); await p.waitForTimeout(300);
    const fid = await p.evaluate(() => { const a = document.activeElement.closest('article.ex'); return a && document.activeElement.classList.contains('proofopen') ? a.id : document.activeElement.tagName; });
    if (fid !== nextId) gal(`Close after index, Next leaves focus on ${fid}, expected the button of ${nextId}`);
  }
  await p.close();
  for (const W of [820, 390]) {
    const m = await open(W, `galley ${W} px`);
    await m.evaluate(() => document.querySelector('article.ex').scrollIntoView({ behavior: 'instant' })); await m.waitForTimeout(300);
    await m.click('article.ex .proofopen'); await m.waitForTimeout(300);
    const r = await m.evaluate(() => { const g = document.getElementById('galley').getBoundingClientRect(), s = document.querySelector('.galley-scrim'); return { w: Math.round(g.width), scrim: !!s && s.getClientRects().length > 0, wide: document.documentElement.scrollWidth, gw: document.getElementById('galley').scrollWidth > document.getElementById('galley').clientWidth + 1 }; });
    if (r.w !== Math.min(660, W) || !r.scrim) gal(`${W} px: sheet is ${r.w} px wide, scrim shown=${r.scrim}`);
    if (r.wide > W + 1 || r.gw) gal(`${W} px: the page or the sheet scrolls sideways`);
    const modal = await m.evaluate(() => ({ aria: document.getElementById('galley').getAttribute('aria-modal'), inert: document.querySelector('main').inert && document.querySelector('header.top').inert && document.querySelector('.skip').inert }));
    await m.keyboard.press('Escape'); await m.waitForTimeout(200);
    const freed = await m.evaluate(() => ['main', 'nav.side', 'header.top', '.totop', '.skip'].every(sel => !document.querySelector(sel).inert) && !document.getElementById('galley').hasAttribute('aria-modal'));
    if (modal.aria !== 'true' || !modal.inert || !freed) gal(`${W} px: the sheet is not modal while open, or the page stays inert after Escape (${JSON.stringify(modal)}, freed=${freed})`);
    await m.close();
  }
}

// ---------- WebGPU CPU preview ----------
for (const [mode, init] of /** @type {[string, () => void][]} */ ([
  ['no adapter', () => { if (navigator.gpu) navigator.gpu.requestAdapter = async () => null; }],
  ['no navigator.gpu', () => { Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }); }],
])) {
  const p = await open(1700, 'WebGPU ' + mode, init, '#ex-w2-flow-silk'); await p.waitForTimeout(3000);
  const r = await p.evaluate(() => {
    const cv = /** @type {HTMLCanvasElement} */ (document.querySelector('#ex-w2-flow-silk canvas')), g = cv.getContext('2d'); if (!g) return null;
    const d = g.getImageData(0, 0, cv.width, cv.height).data; let lit = 0, amber = 0;
    for (let y = 0; y < cv.height; y += 2) for (let x = 0; x < cv.width; x += 2) {
      const i = (y * cv.width + x) * 4, sum = d[i] + d[i + 1] + d[i + 2];
      if (y < cv.height - 32 && sum > 120) lit++;
      if (y >= cv.height - 30 && d[i] > 180 && d[i + 1] > 110 && d[i + 2] < 90) amber++;
    }
    return { lit, amber };
  });
  if (!r) problems.push(`WebGPU ${mode}: the flow card has no 2D CPU preview`);
  else { if (r.lit < 300) problems.push(`WebGPU ${mode}: the CPU preview draws no particles (${r.lit} lit pixels)`); if (r.amber < 30) problems.push(`WebGPU ${mode}: the CPU preview shows no note on the stage`); }
  if (shots) await (await p.$('#ex-w2-flow-silk')).screenshot({ path: path.join(shots, `webgpu-${mode.replace(/\W+/g, '-')}.png`) });
  await p.close();
}

if (filter && !quick && n === 0) problems.push(`--filter ${filter} matches no card`);
console.log(`cards: ${info.cards.length} (checked ${n}), learning demos: ${learnIds.length}, index rows: ${info.indexRows}`);
console.log(problems.length ? 'PROBLEMS:\n  ' + [...new Set(problems)].join('\n  ') : 'ALL CHECKS PASSED');
await browser.close();
process.exit(problems.length ? 1 : 0);
