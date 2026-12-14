/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Finds the installed Chrome (CHROME_PATH first) and starts it for the scripts, with a seeded temporary profile that is deleted on close.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const EPOCH_1601_MS = 11644473600000;

function candidates() {
  const env = process.env;
  const pf = env.ProgramFiles || 'C:\\Program Files';
  const pf86 = env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
  const local = env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const chrome = path.join('Google', 'Chrome', 'Application', 'chrome.exe');
  const edge = path.join('Microsoft', 'Edge', 'Application', 'msedge.exe');
  if (process.platform === 'win32') return [path.join(pf, chrome), path.join(pf86, chrome), path.join(local, chrome), path.join(pf86, edge), path.join(pf, edge)];
  if (process.platform === 'darwin') {
    return ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'];
  }
  const dirs = (env.PATH || '').split(path.delimiter).filter(Boolean);
  const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', '/snap/bin/chromium', 'microsoft-edge'];
  return names.flatMap(n => path.isAbsolute(n) ? [n] : dirs.map(d => path.join(d, n)));
}

function findChrome() {
  const found = candidates().find(p => fs.existsSync(p));
  if (!found) return '';
  return process.platform === 'win32' ? found.replace(/\\/g, '/') : found;
}

export const CHROME = process.env.CHROME_PATH || findChrome();
export const ANGLE = process.platform === 'win32' ? ['--use-angle=d3d11'] : [];
export const NO_CHROME = 'No Chrome, Chromium or Edge found. Set CHROME_PATH to the browser executable.';

export function seededProfile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-studio-chrome-'));
  const changed = String((Date.now() + EPOCH_1601_MS) * 1000);
  fs.writeFileSync(path.join(dir, 'Local State'), JSON.stringify({ password_manager: { os_password_blank: false, os_password_last_changed: changed } }));
  return dir;
}

export function removeProfile(dir) {
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

export async function launchChrome(chromium, args, contextOptions = {}) {
  if (!CHROME) throw new Error(NO_CHROME);
  const dir = seededProfile();
  const context = await chromium.launchPersistentContext(dir, { executablePath: CHROME, args: [...ANGLE, ...args], viewport: { width: 1280, height: 720 }, ...contextOptions })
    .catch(e => { removeProfile(dir); throw e; });
  return {
    context,
    async newPage(options = {}) {
      const page = await context.newPage();
      if (options.viewport) await page.setViewportSize(options.viewport);
      return page;
    },
    async close() {
      await context.close();
      removeProfile(dir);
    },
  };
}
