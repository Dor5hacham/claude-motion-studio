/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Measures the page on its real workloads (open, idle, browse the Playground, type a search) and prints the medians as JSON. Usage: node scripts/bench.mjs [runs] [--out file.json] [--budget scripts/bench-budget.json]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchChrome } from './chrome.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(ROOT, 'scripts', 'package.json'));
const { chromium } = require('playwright-core');
const args = process.argv.slice(2);
for (const flag of ['--out', '--budget']) {
  const v = args.includes(flag) ? args[args.indexOf(flag) + 1] : '';
  if (args.includes(flag) && (!v || v.startsWith('--'))) { console.error(`${flag} needs a file. Usage: node scripts/bench.mjs [runs] [--out file.json] [--budget scripts/bench-budget.json]`); process.exit(2); }
}
const RUNS = Number(args.find(a => /^\d+$/.test(a)) || 3);
const OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : null;
const BUDGET = args.includes('--budget') ? args[args.indexOf('--budget') + 1] : null;
const IDLE_MS = 3000, PLAY_MS = 3000, SETTLE_MS = 1500, FRAMES = 120, WORD = 'spring';
const URL = pathToFileURL(path.join(ROOT, 'index.html')).href;

const median = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
async function metrics(cdp) { const { metrics: m } = await cdp.send('Performance.getMetrics'); return Object.fromEntries(m.map(x => [x.name, x.value])); }
const frameTime = page => page.evaluate(n => new Promise(res => { const ts = []; const f = t => { ts.push(t); if (ts.length <= n) requestAnimationFrame(f); else res((ts[n] - ts[0]) / n); }; requestAnimationFrame(f); }), FRAMES);
const typeSearch = page => page.evaluate(word => {
  const q = /** @type {HTMLInputElement} */ (document.getElementById('q')), ts = [];
  for (let i = 1; i <= word.length; i++) { const a = performance.now(); q.value = word.slice(0, i); q.dispatchEvent(new Event('input')); ts.push(performance.now() - a); }
  q.value = ''; q.dispatchEvent(new Event('input'));
  return ts.reduce((x, y) => x + y, 0) / ts.length;
}, WORD);

async function run(browser) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable'); await cdp.send('Network.enable');
  let bytes = 0, requests = 0;
  cdp.on('Network.dataReceived', e => { bytes += e.dataLength; });
  cdp.on('Network.requestWillBeSent', () => { requests++; });
  await page.goto(URL, { waitUntil: 'load' });
  const nav = await page.evaluate(() => { const n = /** @type {PerformanceNavigationTiming} */ (performance.getEntriesByType('navigation')[0]); return { load: n.loadEventEnd, dcl: n.domContentLoadedEventEnd }; });
  await page.waitForTimeout(SETTLE_MS);
  let m = await metrics(cdp);
  const r = { requests, mbRead: bytes / 1048576, loadMs: nav.load, scriptMs: m.ScriptDuration * 1000, mainThreadMs: m.TaskDuration * 1000, heapMb: m.JSHeapUsedSize / 1048576, domNodes: m.Nodes };
  const idle0 = m.TaskDuration; await page.waitForTimeout(IDLE_MS); m = await metrics(cdp);
  r.idleCpuPct = (m.TaskDuration - idle0) / (IDLE_MS / 1000) * 100;
  await page.evaluate(() => { location.hash = '#play'; }); await page.waitForTimeout(SETTLE_MS);
  m = await metrics(cdp); const play0 = m.TaskDuration; await page.waitForTimeout(PLAY_MS); m = await metrics(cdp);
  r.playCpuPct = (m.TaskDuration - play0) / (PLAY_MS / 1000) * 100; r.playFrameMs = await frameTime(page);
  r.searchKeyMs = await typeSearch(page);
  await page.close();
  return r;
}

const browser = await launchChrome(chromium, ['--enable-gpu', '--ignore-gpu-blocklist']);
const runs = [];
for (let i = 0; i < RUNS; i++) runs.push(await run(browser));
await browser.close();
const out = Object.fromEntries(Object.keys(runs[0]).map(k => [k, Number(median(runs.map(x => x[k])).toFixed(2))]));
console.log(JSON.stringify(out));
if (OUT) fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
if (BUDGET) {
  const budget = JSON.parse(fs.readFileSync(BUDGET, 'utf8'));
  const over = Object.entries(budget).filter(([k, max]) => k in out && out[k] > max).map(([k, max]) => `${k} ${out[k]} > budget ${max}`);
  console.log(over.length ? 'OVER BUDGET:\n  ' + over.join('\n  ') : 'ALL WITHIN BUDGET');
  process.exitCode = over.length ? 1 : 0;
}
