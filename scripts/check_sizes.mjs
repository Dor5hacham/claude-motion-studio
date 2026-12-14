/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Storage budgets for the tracked media: fails when a folder grows past its budget, a file is too large, or a GIF comes back where WebP or video is used. Usage: node scripts/check_sizes.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MB = 1048576;
const BUDGETS = [
  { dir: 'readme/assets/', maxMb: 155, maxFileMb: 4, noExt: ['.gif'] },
  { dir: 'readme/assets/stills/', maxMb: 6, maxFileMb: 0.05, noExt: ['.gif'] },
  { dir: 'media/highlights/', maxMb: 4, maxFileMb: 1, noExt: ['.gif'] },
  { dir: 'media/', maxMb: 230, maxFileMb: 45, noExt: [] },
  { dir: 'site/', maxMb: 12, maxFileMb: 1.2, noExt: ['.gif'] },
];

const files = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean);
const problems = [];
for (const b of BUDGETS) {
  const mine = files.filter(f => f.startsWith(b.dir) && fs.existsSync(path.join(ROOT, f)));
  let total = 0;
  for (const f of mine) {
    const size = fs.statSync(path.join(ROOT, f)).size / MB; total += size;
    if (size > b.maxFileMb) problems.push(`${f} is ${size.toFixed(2)} MB, the limit in ${b.dir} is ${b.maxFileMb} MB`);
    if (b.noExt.includes(path.extname(f).toLowerCase())) problems.push(`${f}: use WebP or video in ${b.dir}, not ${path.extname(f)}`);
  }
  console.log(`${b.dir.padEnd(18)} ${total.toFixed(1).padStart(7)} MB of ${b.maxMb} MB (${mine.length} files)`);
  if (total > b.maxMb) problems.push(`${b.dir} is ${total.toFixed(1)} MB, budget ${b.maxMb} MB`);
}
console.log(problems.length ? 'PROBLEMS:\n  ' + problems.join('\n  ') : 'ALL SIZES WITHIN BUDGET');
process.exitCode = problems.length ? 1 : 0;
