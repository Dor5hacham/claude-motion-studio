/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Runs every check of the project in order and stops at the first failure. Usage: npm run check, npm run check:fast (--fast) to skip the browser site check, or npm run check:quick (--quick) for only the site check without the one-by-one card renders
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PYTHONS = process.platform === 'win32' ? ['python', 'py', 'python3'] : ['python3', 'python'];

function run(cmd, args) {
  const r = spawnSync([cmd, ...args].join(' '), { cwd: ROOT, stdio: 'inherit', shell: true });
  return r.error ? 1 : r.status ?? 1;
}

function findPython() {
  const found = PYTHONS.find(p => spawnSync(`${p} --version`, { stdio: 'ignore', shell: true }).status === 0);
  if (!found) throw new Error('No Python found. Install Python 3 and put it on PATH.');
  return found;
}

function siteDeps() {
  if (fs.existsSync(path.join(ROOT, 'scripts', 'node_modules', 'playwright-core'))) return 0;
  return run('npm', ['i', '--prefix', 'scripts']);
}

const FAST = process.argv.includes('--fast');
const QUICK = process.argv.includes('--quick');

function steps(py) {
  const all = [
    ['catalog', () => run(py, ['scripts/build_catalog.py'])],
    ['catalog is current', () => run('git', ['diff', '--exit-code', '--', 'site/catalog/clips.js'])],
    ['card index', () => run('node', ['scripts/build_cards_index.mjs'])],
    ['card index is current', () => run('git', ['diff', '--exit-code', '--', 'site/catalog/cards-index.js'])],
    ['ruff', () => run('uvx', ['ruff', 'check', '--select', 'F,E9', '--ignore', 'F403,F405', 'source', 'scripts'])],
    ['typescript', () => run('npx', ['-y', '-p', 'typescript@7', 'tsc', '-p', 'site'])],
    ['links', () => run(py, ['scripts/check_links.py'])],
    ['sizes', () => run('node', ['scripts/check_sizes.mjs'])],
    ['site dependencies', siteDeps],
    ['site', () => run('node', QUICK ? ['scripts/check_site.mjs', '--quick'] : ['scripts/check_site.mjs'])],
  ];
  if (QUICK && FAST) throw new Error('--quick runs only the site check and --fast skips it: use one of them.');
  if (QUICK) return all.filter(([name]) => name.startsWith('site'));
  return FAST ? all.filter(([name]) => !name.startsWith('site')) : all;
}

function main() {
  const done = [];
  const list = steps(findPython());
  for (const [name, step] of list) {
    console.log(`\n== ${name} ==`);
    const t0 = Date.now();
    const code = step();
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    if (code !== 0) {
      console.error(`\nFAILED: ${name} (exit ${code}, ${secs} s). Passed before it: ${done.join(', ') || 'none'}.`);
      if (name === 'catalog is current') console.error('site/catalog/clips.js changed. Run python scripts/build_catalog.py and commit the result.');
      if (name === 'card index is current') console.error('site/catalog/cards-index.js changed. Run node scripts/build_cards_index.mjs and commit the result.');
      return 1;
    }
    done.push(`${name} (${secs} s)`);
  }
  console.log(`\nAll ${list.length} checks passed: ${done.join(', ')}.`);
  return 0;
}

process.exitCode = main();
