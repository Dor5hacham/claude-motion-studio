/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Starts the installed Chrome for the site scripts, with a seeded temporary profile that is deleted on close.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const CHROME = process.env.CHROME_PATH || ({ win32: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })[process.platform] || '/usr/bin/google-chrome';
export const ANGLE = process.platform === 'win32' ? ['--use-angle=d3d11'] : [];
const EPOCH_1601_MS = 11644473600000;

function seededProfile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-studio-chrome-'));
  const changed = String((Date.now() + EPOCH_1601_MS) * 1000);
  fs.writeFileSync(path.join(dir, 'Local State'), JSON.stringify({ password_manager: { os_password_blank: false, os_password_last_changed: changed } }));
  return dir;
}

export async function launchChrome(chromium, args, contextOptions = {}) {
  const dir = seededProfile();
  const context = await chromium.launchPersistentContext(dir, { executablePath: CHROME, args: [...ANGLE, ...args], viewport: { width: 1280, height: 720 }, ...contextOptions });
  return {
    context,
    async newPage(options = {}) {
      const page = await context.newPage();
      if (options.viewport) await page.setViewportSize(options.viewport);
      return page;
    },
    async close() {
      await context.close();
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
