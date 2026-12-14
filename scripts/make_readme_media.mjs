/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Makes the images the README and CATALOG.md use, all into readme/assets/, and the page's highlight videos and posters into media/highlights/:
//  - cards/<card id>.webp: one animated WebP for every catalog card, and stills/<card id>.webp: its frame at 1.8 s
//      (the last frame of a shorter preview), the still the catalog tables show (it links to the animated WebP)
//      Playground toys come from the frame-exact captures of source/reel3 (with the scripted cursor),
//      rendered clips are cut with FFmpeg, and the other live demos are recorded from index.html
//      on a virtual clock, so every frame is exactly 0.1 s of the animation
//  - learn-*.webp: the learning demos, and hero-reel*.webp: short loops of the reels
//  - one poster per catalog section: a labeled grid of every card
//  - page shots of the Playground section as a visitor sees it, on a desktop and on a phone
// Usage: node scripts/make_readme_media.mjs [--only name1,name2] [--live] [--jobs 8]   (needs ffmpeg on PATH)
// --only rebuilds just the named outputs, e.g. --only fluid,poster-ui,hero-reel
// --live records only the live demos and learning demos again
import { chromium } from 'playwright-core';
import { launchChrome } from './chrome.mjs';
import { drawtextFont } from './fonts.mjs';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'readme', 'assets');
const CARDS = path.join(OUT, 'cards');
const STILLS = path.join(OUT, 'stills');
const TMP = path.join(ROOT, '_work', 'readme-frames');
const TOYS = path.join(ROOT, '_work', 'reel3');
fs.mkdirSync(CARDS, { recursive: true }); fs.mkdirSync(STILLS, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
const run = promisify(execFile);
const ff = (...a) => run('ffmpeg', ['-nostdin', '-y', '-loglevel', 'error', ...a], { maxBuffer: 1 << 24 });
const arg = name => process.argv.includes('--' + name) ? process.argv[process.argv.indexOf('--' + name) + 1] : null;
const ONLY = arg('only') ? arg('only').split(',') : null;
const LIVE_ONLY = process.argv.includes('--live');
const want = name => !ONLY || ONLY.includes(name);
const JOBS = +(arg('jobs') || 8);
if (!Number.isInteger(JOBS) || JOBS < 1 || (process.argv.includes('--only') && !ONLY)) { console.error('Usage: node scripts/make_readme_media.mjs [--only name1,name2] [--live] [--jobs n], with n a whole number of 1 or more'); process.exit(2); }
const FFJOBS = Math.min(16, os.cpus().length);
const webpVf = width => `scale=${width}:-2:flags=lanczos,hqdn3d=3:3:6:6`;
const CARD_VF = webpVf(360);
const LEARN_VF = webpVf(400);
const HERO_VF = webpVf(560);
const WEBP = ['-c:v', 'libwebp_anim', '-lossless', '0', '-q:v', '75', '-compression_level', '6', '-loop', '0'];
const H264 = ['-an', '-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'animation', '-crf', '20', '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart'];
const TO_BT709 = 'scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p';
const STILL = ['-fps_mode', 'passthrough', '-c:v', 'libwebp', '-quality', '80', '-compression_level', '6', '-f', 'image2', '-update', '1'];
const POSTER = ['-frames:v', '1', '-c:v', 'libwebp', '-quality', '80', '-compression_level', '6'];
const HIGHLIGHTS = path.join(ROOT, 'media', 'highlights');
const HIGHLIGHT_IDS = new Set([...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/src="media\/highlights\/([\w-]+)\.mp4"/g)].map(m => m[1]));
async function preview(name, input, vf, out, stillOut) {
  await ff(...input, '-vf', vf, ...WEBP, out, ...(stillOut ? ['-vf', `${vf},select=lt(t\\,1.85)`, ...STILL, stillOut] : []));
  if (!HIGHLIGHT_IDS.has(name)) return;
  await ff(...input, '-vf', `${vf},${TO_BT709}`, ...H264, path.join(HIGHLIGHTS, name + '.mp4'));
  await ff(...input, '-vf', vf, ...POSTER, path.join(HIGHLIGHTS, name + '.webp'));
}

// Learning demos: canvas id -> output name.
const LEARN = [
  ['ease-race', 'learn-easing-race'], ['cmp-follow', 'learn-follow-through'], ['cmp-secondary', 'learn-secondary-motion'], ['cmp-arcs', 'learn-arcs'],
  ['cam-rig', 'learn-camera-orbit'], ['tr-player', 'learn-transition-iris'], ['pg-preview', 'learn-your-words'], ['mood-energetic', 'learn-mood-energetic'], ['logo-live', 'learn-logo-reveal'],
  ['wb-curve-preview', 'learn-wb-curve'], ['wb-spring-curve', 'learn-wb-spring'], ['wb-stagger-stage', 'learn-wb-stagger'], ['wb-path-canvas', 'learn-wb-path'],
  ['wb-beat-timeline', 'learn-wb-beat'], ['wb-shutter-view', 'learn-wb-shutter'], ['wb-mixer-view', 'learn-wb-mixer'],
  ['director-program', 'learn-director'], ['brandkit-sting', 'learn-brandkit'],
];

const GPU_ARGS = ['--enable-gpu', '--ignore-gpu-blocklist'];
const launch = () => launchChrome(chromium, GPU_ARGS);
const INDEX = pathToFileURL(path.join(ROOT, 'index.html')).href;

async function pool(items, n, worker) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(n, queue.length) }, async () => { for (let x = queue.shift(); x !== undefined; x = queue.shift()) await worker(x); }));
}

// Replaces the page clock: nothing moves until __step(ms), which runs the due timers and animation
// frames and advances CSS and Web Animations by the same time.
function virtualClock() {
  let vt = 0, frames = [], timers = [], id = 1;
  const epoch = Date.now();
  const seen = new WeakSet();
  performance.now = () => vt;
  Date.now = () => epoch + Math.round(vt);
  window.requestAnimationFrame = cb => { frames.push({ id, cb }); return id++; };
  window.cancelAnimationFrame = n => { frames = frames.filter(f => f.id !== n); };
  window.setTimeout = (fn, ms = 0, ...a) => { timers.push({ id, at: vt + ms, fn, a }); return id++; };
  window.setInterval = (fn, ms = 0, ...a) => { timers.push({ id, at: vt + ms, fn, a, every: Math.max(1, ms) }); return id++; };
  window.clearTimeout = window.clearInterval = n => { timers = timers.filter(t => t.id !== n); };
  window.__step = ms => {
    vt += ms;
    for (;;) {
      const due = timers.filter(t => t.at <= vt).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      if (due.every) due.at += due.every; else timers = timers.filter(t => t !== due);
      if (typeof due.fn === 'function') { try { due.fn(...due.a); } catch (e) { console.error(e); } }
    }
    const run = frames; frames = [];
    for (const f of run) { try { f.cb(vt); } catch (e) { console.error(e); } }
    for (const a of document.getAnimations()) {
      try {
        if (!seen.has(a)) { seen.add(a); a.pause(); }
        a.currentTime = Number(a.currentTime || 0) + ms;
      } catch { /* the animation was removed */ }
    }
  };
}
// Advances the page by n steps of 1/60 s.
const advance = (page, n) => page.evaluate(n => { for (let i = 0; i < n; i++) window.__step(1000 / 60); }, n);

async function openIndex(browser, clock) {
  const page = await browser.newPage({ viewport: { width: 1700, height: 1000 } });
  if (clock) await page.addInitScript(virtualClock);
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.documentElement.classList.add('capturing')));
  await page.goto(INDEX + '?view=all');
  await page.waitForTimeout(600);
  // Catalog sections show 6 cards until "Show all"; open them all so every card can be scrolled to.
  await page.evaluate(() => document.querySelectorAll('section.cat').forEach(s => s.classList.add('open')));
  return page;
}

const first = await launch();
const probe = await openIndex(first);
const cards = await probe.evaluate(() => EX.cards.filter(c => document.getElementById('cat-' + c.cat)).map(c => ({ id: c.id, cat: c.cat, title: c.title, video: c.kind === 'video', src: c.src || null })));
await first.close();
const webpOf = c => path.join(CARDS, c.id + '.webp');
const stillOf = c => path.join(STILLS, c.id + '.webp');

// ---------- rendered clips ----------
await pool(cards.filter(c => c.video && !LIVE_ONLY && want(c.id)), FFJOBS, async c => {
  const src = path.join(ROOT, c.src);
  const d = parseFloat((await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src])).stdout);
  await preview(c.id, ['-ss', String(Math.max(0, Math.min(d * 0.3, d - 3.5))), '-t', '3.5', '-i', src], 'fps=10,' + CARD_VF, webpOf(c), stillOf(c));
});
console.log('clip previews done');

// ---------- Playground toys ----------
const toys = cards.filter(c => c.cat === 'play' && !LIVE_ONLY && want(c.id));
if (toys.length) {
  const missing = toys.filter(c => !fs.existsSync(path.join(TOYS, 'sd', c.id + '.mp4')));
  if (missing.length) execFileSync('node', ['capture.mjs', 'clips', '--jobs', '12', '--out', path.join(TOYS, 'sd'), '--ids', missing.map(c => c.id).join(',')], { cwd: path.join(ROOT, 'source', 'reel3'), stdio: 'inherit' });
  const { loadGestures } = await import(pathToFileURL(path.join(ROOT, 'source', 'reel3', 'capture.mjs')).href);
  const gestures = loadGestures();
  await pool(toys, FFJOBS, async c => {
    const start = Math.max(0, Math.min(2.5, (gestures[c.id]?.peak ?? 2) - 0.5));
    await preview(c.id, ['-ss', String(start), '-t', '3.5', '-i', path.join(TOYS, 'sd', c.id + '.mp4')], 'fps=10,' + CARD_VF, webpOf(c), stillOf(c));
  });
  console.log('toy previews done', toys.length);
}

// ---------- live demos and learning demos, recorded from the page ----------
const live = [
  ...LEARN.filter(([, n]) => want(n)).map(([id, name]) => ({ el: id, name, out: path.join(OUT, name + '.webp'), card: false })),
  ...cards.filter(c => !c.video && c.cat !== 'play' && want(c.id)).map(c => ({ el: 'ex-' + c.id, name: c.id, out: webpOf(c), still: stillOf(c), card: true })),
];
const still = [];
async function record(page, item) {
  const el = await page.$('#' + item.el); if (!el) throw new Error(`#${item.el} is not on the page`);
  const target = item.card ? await el.$('.stagewrap') : el;
  await target.scrollIntoViewIfNeeded();
  await page.waitForTimeout(250); // real time, so the visibility observers start the demo
  await advance(page, 90);
  const buttons = item.card ? await el.$$('.ctl button') : [];
  const dir = path.join(TMP, item.name);
  const shoot = async poke => {
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
    const box = await target.boundingBox();
    const seen = new Set();
    for (let i = 0; i < 40; i++) {
      if (poke) {
        if (buttons.length > 1) {
          const k = Math.floor(i / 40 * Math.min(buttons.length, 8));
          if (k !== Math.floor((i - 1) / 40 * Math.min(buttons.length, 8))) await buttons[k].evaluate(b => b.click());
        } else {
          const a = i / 40 * Math.PI * 4;
          await page.mouse.move(box.x + box.width * (0.5 + 0.3 * Math.cos(a)), box.y + box.height * (0.5 + 0.25 * Math.sin(a)));
          if (i % 13 === 3) { await page.mouse.down(); await page.mouse.up(); }
        }
      }
      await advance(page, 6);
      const png = await target.screenshot({ path: path.join(dir, `f_${String(i).padStart(3, '0')}.png`) });
      seen.add(png.toString('base64'));
    }
    await page.mouse.move(0, 0);
    return seen.size;
  };
  // A demo that stands still on its own (a button, a card) is recorded again while its buttons or the mouse play with it.
  if (await shoot(false) < 4 && await shoot(true) < 4) still.push(item.name);
  await preview(item.card ? item.name : '', ['-framerate', '10', '-i', path.join(dir, 'f_%03d.png')], item.card ? CARD_VF : LEARN_VF, item.out, item.still);
  fs.rmSync(dir, { recursive: true, force: true });
}
if (live.length) {
  const queue = [...live];
  await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, async () => {
    const browser = await launch();
    let page = await openIndex(browser, true);
    for (let item = queue.shift(); item; item = queue.shift()) {
      try { await record(page, item); } catch (err) {
        console.log('retry', item.name, String(err).split(String.fromCharCode(10))[0]);
        await page.close(); page = await openIndex(browser, true);
        await record(page, item);
      }
    }
    await browser.close();
  }));
  console.log('live previews done', live.length, still.length ? 'still: ' + still.join(',') : '');
}

// ---------- page shots: the Playground section as a visitor sees it ----------
const SHOTS = [
  ['page-playground', { viewport: { width: 1700, height: 1000 } }],
  ['page-playground-phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
].filter(([n]) => want(n));
if (SHOTS.length) {
  for (const [name, opts] of SHOTS) {
    const ctx = await launchChrome(chromium, GPU_ARGS, opts);
    const sp = await ctx.newPage();
    await sp.goto(INDEX + '#play');
    await sp.waitForTimeout(600);
    await sp.evaluate(() => document.getElementById('play').scrollIntoView({ block: 'start', behavior: 'instant' }));
    await sp.waitForTimeout(3000);
    await sp.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 82 });
    await ctx.close();
    console.log('page shot', name);
  }
}

// ---------- posters: one labeled grid per catalog section, cut from the card previews ----------
async function webpFrame(page, file, ms, out) {
  const url = await page.evaluate(async ([data, ms]) => {
    const dec = new ImageDecoder({ data: Uint8Array.from(atob(data), ch => ch.charCodeAt(0)), type: 'image/webp' });
    await dec.tracks.ready;
    const count = dec.tracks.selectedTrack.frameCount;
    let image = null;
    for (let k = 0; k < count; k++) {
      if (image) image.close();
      ({ image } = await dec.decode({ frameIndex: k }));
      if (image.timestamp + (image.duration || 0) > ms * 1000) break;
    }
    const cv = new OffscreenCanvas(image.displayWidth, image.displayHeight);
    cv.getContext('2d').drawImage(image, 0, 0); image.close(); dec.close();
    const blob = await cv.convertToBlob({ type: 'image/png' });
    return new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
  }, [fs.readFileSync(file).toString('base64'), ms]);
  fs.writeFileSync(out, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
}
const POSTERS = [...new Set(cards.map(c => c.cat))].filter(c => want('poster-' + c));
const FONT = POSTERS.length ? drawtextFont('sans') : '';
const decoder = POSTERS.length ? await launch() : null;
const framePage = decoder ? await decoder.newPage() : null;
if (framePage) await framePage.goto(pathToFileURL(TMP).href);
for (const cat of POSTERS) {
  const list = cards.filter(c => c.cat === cat && fs.existsSync(webpOf(c)));
  const dir = path.join(TMP, 'poster-' + cat); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  const cols = list.length > 100 ? 8 : 4;
  await pool(list.map((c, i) => [c, i]), FFJOBS, async ([c, i]) => {
    const title = c.title.replace(/'/g, '').replace(/:/g, ' -').replace(/%/g, ' percent');
    const frame = path.join(dir, `f_${String(i).padStart(4, '0')}.png`);
    await webpFrame(framePage, webpOf(c), 1800, frame);
    await ff('-i', frame, '-vf', `scale=400:225,drawbox=y=ih-30:w=iw:h=30:color=black@0.65:t=fill,drawtext=text='${title}':fontcolor=white:fontsize=17:x=10:y=h-23:${FONT}`, '-frames:v', '1', path.join(dir, `t_${String(i).padStart(4, '0')}.png`));
  });
  const rows = Math.ceil(list.length / cols);
  await ff('-framerate', '1', '-i', path.join(dir, 't_%04d.png'), '-vf', `tile=${cols}x${rows}:color=black,scale=1600:-2:flags=lanczos`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '82', '-compression_level', '6', path.join(OUT, `poster-${cat}.webp`));
  console.log('poster', cat, list.length, 'cards');
}
if (decoder) await decoder.close();

// ---------- hero loops: short parts of each reel joined into one loop. Each part is [start, length] in seconds. ----------
async function heroLoop(file, parts, name) {
  const src = path.join(ROOT, 'media', 'reel', file);
  if (!fs.existsSync(src) || !want(name)) return;
  const files = [];
  for (const [i, [s, len]] of parts.entries()) { const f = path.join(TMP, `${name}${i}.mp4`); await ff('-ss', String(s), '-t', String(len), '-i', src, '-an', '-vf', 'fps=10,scale=560:-2', f); files.push(f); }
  fs.writeFileSync(path.join(TMP, name + '.txt'), files.map(p => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
  await ff('-f', 'concat', '-safe', '0', '-i', path.join(TMP, name + '.txt'), '-vf', HERO_VF, ...WEBP, path.join(OUT, name + '.webp'));
  console.log('hero', name);
}
await heroLoop('claude-motion-reel.mp4', [8, 16, 24.5, 33, 41, 48.5].map(s => [s, 1.4]), 'hero-reel');
await heroLoop('claude-motion-reel-2.mp4', [[5.4, 1.2], [9.4, 1.2], [13.4, 1.2], [15.4, 1.2], [19, 2], [23, 2], [29.4, 1.2], [31.4, 1.2], [35.6, 1.4]], 'hero-reel-2');
await heroLoop('claude-motion-reel-3.mp4', [[1.8, 1.4], [4.2, 1.2], [10.2, 1.2], [20.2, 1.6], [30.3, 1.2], [38.4, 1.2], [54.4, 1.2], [60.4, 1.2], [82, 2]], 'hero-reel-3');
fs.rmSync(TMP, { recursive: true, force: true });
console.log('done', cards.length, 'cards');
