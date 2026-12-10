/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Finds font files by role on Windows, macOS and Linux, like source/common/fonts.py, and formats them for the FFmpeg drawtext filter.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const ROLES = {
  sans: { fallback: 'Sans', files: ['segoeui.ttf', 'DejaVuSans.ttf', 'LiberationSans-Regular.ttf', 'Arial.ttf', 'Helvetica.ttc', 'NotoSans-Regular.ttf'] },
  display: { fallback: 'Sans', files: ['bahnschrift.ttf', 'DejaVuSans.ttf', 'LiberationSans-Regular.ttf', 'Arial.ttf', 'Helvetica.ttc', 'NotoSans-Regular.ttf'] },
  mono: { fallback: 'Monospace', files: ['consola.ttf', 'DejaVuSansMono.ttf', 'LiberationMono-Regular.ttf', 'Menlo.ttc', 'NotoSansMono-Regular.ttf'] },
};
const MAX_DIRS = 4096;
let cachedTiers = null;

function systemDirs() {
  const env = process.env;
  const home = os.homedir();
  if (process.platform === 'win32') {
    return [path.join(env.WINDIR || env.SystemRoot || 'C:\\Windows', 'Fonts'), path.join(env.LOCALAPPDATA || path.join(home, 'AppData', 'Local'), 'Microsoft', 'Windows', 'Fonts')];
  }
  return ['/System/Library/Fonts', '/Library/Fonts', path.join(home, 'Library', 'Fonts'), '/usr/share/fonts', '/usr/local/share/fonts',
    path.join(home, '.local', 'share', 'fonts'), path.join(home, '.fonts')];
}

function scan(roots) {
  const index = new Map();
  const queue = [...roots];
  for (let n = 0; n < MAX_DIRS && queue.length; n++) {
    const dir = queue.shift();
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      const file = path.join(dir, e.name);
      if (e.isDirectory()) queue.push(file);
      else if (!index.has(e.name.toLowerCase())) index.set(e.name.toLowerCase(), file);
    }
  }
  return index;
}

function tiers() {
  if (!cachedTiers) {
    const override = process.env.MOTION_FONT_DIR;
    cachedTiers = [...(override ? [scan([override])] : []), scan(systemDirs())];
  }
  return cachedTiers;
}

export function findFont(names) {
  if (!Array.isArray(names) || !names.length) throw new Error('findFont needs a list of font file names');
  for (const index of tiers()) {
    const file = names.map(n => index.get(n.toLowerCase())).find(Boolean);
    if (file) return process.platform === 'win32' ? file.replace(/\\/g, '/') : file;
  }
  return null;
}

export function drawtextFont(role) {
  const spec = ROLES[role];
  if (!spec) throw new Error(`unknown font role "${role}", use one of: ${Object.keys(ROLES).join(', ')}`);
  const file = findFont(spec.files);
  if (!file) {
    console.warn(`fonts: no ${role} font found (${spec.files.join(', ')}); using FFmpeg's default ${spec.fallback} font. Set MOTION_FONT_DIR to a folder with one of these files.`);
    return `font=${spec.fallback}`;
  }
  const value = file.replace(/[\\':]/g, c => '\\' + c);
  return `fontfile='${value.replace(/'/g, "'\\''")}'`;
}
