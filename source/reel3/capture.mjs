/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Renders Playground toys frame by frame in headless Chrome (see runtime.js).
// Usage (from source/reel3):
//   node capture.mjs list --out DIR                                 writes toys.json for make_reel3.py
//   node capture.mjs sheet --ids a,b --out DIR [--gestures FILE]   contact sheet and motion report per toy
//   node capture.mjs clips --out DIR [--ids a,b] [--scale 1|3] [--seconds 6] [--fps 60] [--jobs 12]
//   node capture.mjs fidelity --out DIR [--ids a,b] [--jobs 8]      compares the 3x redraw with the 1x render
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const CATALOG = path.join(ROOT, 'site', 'catalog');
const CHROME = process.env.CHROME_PATH || ({ win32: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })[process.platform] || '/usr/bin/google-chrome';
const ANGLE = process.platform === 'win32' ? ['--use-angle=d3d11'] : [];

const [mode, ...argv] = process.argv.slice(2);
const opt = (name, dflt) => { const i = argv.indexOf('--' + name); return i < 0 ? dflt : argv[i + 1]; };
const OUT = path.resolve(opt('out', path.join(ROOT, '_work', 'reel3', mode || 'out')));
const JOBS = +opt('jobs', 8);

// The Playground files in the order index.html loads them.
export function playFiles() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  return [...html.matchAll(/<script src="site\/catalog\/(set[4-9]-[\w-]+\.js)"><\/script>/g)].map(m => m[1]);
}

export function loadGestures(file) {
  const files = file ? [path.resolve(file)] : fs.readdirSync(path.join(HERE, 'gestures')).filter(f => f.endsWith('.json')).sort().map(f => path.join(HERE, 'gestures', f));
  return Object.assign({}, ...files.map(f => JSON.parse(fs.readFileSync(f, 'utf8'))));
}

// A harness page with the card runtime and the Playground files only.
function harness() {
  fs.mkdirSync(OUT, { recursive: true });
  const src = f => `<script src="${pathToFileURL(path.join(CATALOG, f)).href}"></script>`;
  const file = path.join(OUT, '_harness.html');
  fs.writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#0b0b10}</style><body></body>\n${['core.js', ...playFiles()].map(src).join('\n')}\n`);
  return pathToFileURL(file).href;
}

async function openPage(browser, url, errors) {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  await page.addInitScript({ path: path.join(HERE, 'runtime.js') });
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url);
  return page;
}

const bytes = url => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');

async function sheet(page, id, g, errors) {
  const seconds = 6, fps = 60, n = seconds * fps;
  const pick = Array.from({ length: 12 }, (_, i) => Math.round((i + 0.5) * n / 12));
  const before = errors.length;
  const frames = await page.evaluate(([id, a]) => { window.RT.mount(id, { scale: 1 }); return window.RT.record(a); },
    [id, { ops: g.ops || [], warmup: g.warmup || 0, fps, frames: n, pick }]);
  const dir = path.join(OUT, id); fs.mkdirSync(dir, { recursive: true });
  frames.forEach((f, i) => fs.writeFileSync(path.join(dir, `f${String(i).padStart(2, '0')}.jpg`), bytes(f)));
  // 4 x 3 grid, read left to right then down; frame i is at (i + 0.5) / 2 seconds.
  execFileSync('ffmpeg', ['-nostdin', '-y', '-v', 'error', '-i', path.join(dir, 'f%02d.jpg'), '-vf', 'scale=480:270,tile=4x3:padding=4:color=white', '-frames:v', '1', '-q:v', '3', path.join(OUT, id + '.jpg')]);
  fs.rmSync(dir, { recursive: true, force: true });
  const errs = errors.slice(before);
  console.log(`${id}\t${path.join(OUT, id + '.jpg')}${errs.length ? '\tERRORS: ' + errs.join(' | ') : ''}`);
  return errs.length === 0;
}

async function clip(page, id, g, { scale, seconds, fps }) {
  const total = Math.round(seconds * fps), chunk = scale > 1 ? 15 : 60;
  const file = path.join(OUT, id + '.mp4');
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '12', '-pix_fmt', 'yuv420p', '-threads', '2', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = once(ff, 'close');
  await page.evaluate(([id, scale]) => window.RT.mount(id, { scale }), [id, scale]);
  for (let start = 0; start < total; start += chunk) {
    const frames = await page.evaluate(a => window.RT.record(a),
      { ops: g.ops || [], warmup: g.warmup || 0, fps, start, frames: Math.min(chunk, total - start), quality: 0.96 });
    for (const f of frames) if (!ff.stdin.write(bytes(f))) await once(ff.stdin, 'drain');
  }
  ff.stdin.end();
  const [code] = await done;
  if (code !== 0) throw new Error('ffmpeg failed for ' + id);
}

// Mean absolute difference (0 to 255) between the 1x render and the 3x render scaled down to 1x.
async function fidelity(page, id, g) {
  const pick = [10, 90, 180, 270];
  const run = scale => page.evaluate(([id, scale, a]) => { window.RT.mount(id, { scale }); return window.RT.record(a); },
    [id, scale, { ops: g.ops || [], warmup: g.warmup || 0, fps: 60, frames: 271, pick, quality: 0.98 }]);
  const a = await run(1), b = await run(3);
  return page.evaluate(async ([a, b]) => {
    const load = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
    const px = img => { const c = document.createElement('canvas'); c.__plain = true; c.width = 160; c.height = 90; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, 160, 90); return x.getImageData(0, 0, 160, 90).data; };
    let worst = 0;
    for (let i = 0; i < a.length; i++) {
      const p = px(await load(a[i])), q = px(await load(b[i]));
      let s = 0; for (let k = 0; k < p.length; k += 4) s += Math.abs(p[k] - q[k]) + Math.abs(p[k + 1] - q[k + 1]) + Math.abs(p[k + 2] - q[k + 2]);
      worst = Math.max(worst, s / (160 * 90 * 3));
    }
    return worst;
  }, [a, b]);
}

async function main() {
  const gestures = loadGestures(opt('gestures'));
  const url = harness();
  const launch = () => chromium.launch({ executablePath: CHROME, args: [...ANGLE, '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const first = await launch();
  const probe = await openPage(first, url, []);
  const toys = await probe.evaluate(() => window.EX.cards.filter(c => c.cat === 'play').map(c => ({ id: c.id, title: c.title })));
  await first.close();
  const all = toys.map(t => t.id);
  if (mode === 'list') {
    // toys.json is what make_reel3.py reads: every toy with its title and the start of its best 2 s.
    fs.writeFileSync(path.join(OUT, 'toys.json'), JSON.stringify(toys.map(t => ({ ...t, peak: gestures[t.id]?.peak ?? 2, hero: gestures[t.id]?.hero ?? 0 })), null, 1));
    console.log(`${toys.length} toys -> ${path.join(OUT, 'toys.json')}`);
    return;
  }
  const ids = opt('ids') ? opt('ids').split(',') : all;
  const queue = [...ids], failed = [], report = {};
  await Promise.all(Array.from({ length: Math.min(JOBS, ids.length) }, async () => {
    const browser = await launch();
    const errors = [];
    let page = await openPage(browser, url, errors);
    for (let id = queue.shift(); id; id = queue.shift()) {
      const g = structuredClone(gestures[id] || {});
      try {
        await page.reload(); // toys keep file-level state, so each one starts from a fresh page
        if (mode === 'sheet') { if (!await sheet(page, id, g, errors)) failed.push(id); }
        else if (mode === 'clips') {
          const before = errors.length;
          await clip(page, id, g, { scale: +opt('scale', 1), seconds: +opt('seconds', 6), fps: +opt('fps', 60) });
          if (errors.length > before) { failed.push(id); console.log(id, errors.slice(before).join(' | ')); }
        } else if (mode === 'fidelity') { report[id] = await fidelity(page, id, g); }
        else throw new Error('unknown mode ' + mode);
      } catch (e) {
        failed.push(id); console.log(id, String(e).split('\n')[0]);
        await page.close().catch(() => {}); page = await openPage(browser, url, errors);
      }
    }
    await browser.close();
  }));
  if (mode === 'fidelity') fs.writeFileSync(path.join(OUT, 'fidelity.json'), JSON.stringify(report, null, 1));
  console.log(`${mode}: ${ids.length - failed.length} of ${ids.length} ok${failed.length ? '; failed: ' + failed.join(',') : ''}`);
  process.exitCode = failed.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
