/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Writes the README art, animated SVGs, into readme/assets/art/:
//  - banner.svg: the project drawn as a motion editor: title, counts, a live viewer and a timeline
//  - track-*.svg: one 1280x96 header per README chapter, each moving with one named easing
//  - nav-*.svg: the navigation buttons under the banner
//  - pipeline.svg, prompt-anatomy.svg, catalog-overview.svg, footer.svg
//  - ease-*.svg: eight 120x96 easing glyphs for the vocabulary table
// The counts come from scripts/catalog.json, so export the catalog first.
// Usage: node scripts/export_catalog.mjs && node scripts/make_readme_art.mjs
// Every file is linted after writing (ASCII only, copyright on line 2, no script, foreignObject,
// href, external url or @import, no event handlers, byte budget, reduced-motion query).
// The script exits with code 1 if a check fails.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'readme', 'assets', 'art');
const CATALOG = path.join(ROOT, 'scripts', 'catalog.json');

if (!fs.existsSync(CATALOG)) {
  console.error('scripts/catalog.json is missing. Run node scripts/export_catalog.mjs first.');
  process.exit(1);
}
const cards = JSON.parse(fs.readFileSync(CATALOG, 'utf8'));

// ---------- palette, fonts and shared helpers ----------

const C = { bg: '#0b0b10', panel: '#14141c', line: '#2a2a38', text: '#ece7de', dim: '#a39e96',
  coral: '#ff5a36', amber: '#ffb020', cyan: '#2bc4e6', violet: '#7a5cff', green: '#5fd38d' };
const DISPLAY = "Bahnschrift, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "'Cascadia Mono', Consolas, 'SF Mono', Menlo, monospace";
const COPYRIGHT = '<!-- Copyright (c) 2026 Dor5hacham d5shacham@gmail.com SPDX-License-Identifier: MIT -->';
const RM = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}';

// Catalog sections in README order: key, full name, short label, color.
const SECTIONS = [
  ['reel', 'The reel, scene by scene', 'reel', C.text], ['play', 'Playground', 'play', C.amber],
  ['combo', 'Combos', 'combo', C.violet],
  ['type', 'Text in motion', 'type', C.coral],
  ['mg', '2D motion graphics', '2D', C.coral], ['ui', 'App and web UI motion', 'UI', C.coral],
  ['sim', 'Simulation and generative art', 'sim', C.cyan], ['gpu', 'GPU shaders', 'GPU', C.violet],
  ['audio', 'Sound and motion', 'sound', C.amber], ['libs', 'Animation libraries', 'libs', C.cyan],
  ['engine', '3D engines (Blender, Unreal)', '3D', C.green], ['tools', 'Code-to-video tools', 'tools', C.violet],
  ['edit', 'Editing and post-production', 'edit', C.amber], ['scratch', 'Built from scratch', 'scratch', C.green],
];
const count = (pred) => cards.filter(pred).length;
const TOTAL = cards.length, LIVE = count((c) => c.kind === 'live'), CLIPS = TOTAL - LIVE;
const REELS = fs.readdirSync(path.join(ROOT, 'media', 'reel')).filter((f) => /^claude-motion-reel(-\d+)?\.mp4$/.test(f)).length;
const perCat = (cat) => ({ n: count((c) => c.cat === cat), live: count((c) => c.cat === cat && c.kind === 'live'),
  clips: count((c) => c.cat === cat && c.kind === 'clip') });

// Bahnschrift advance widths in 1/100 em for ASCII 32..126, measured in Chrome on Windows (the same at every weight).
// Display text gets textLength from these, so a fallback font is stretched or squeezed to the same width.
const BAHN = [27, 27, 38, 62, 57, 69, 65, 18, 34, 34, 43, 53, 23, 48, 23, 38, 54, 33, 52, 53, 57, 54, 51, 50, 56, 51,
  23, 23, 42, 46, 43, 43, 88, 64, 65, 61, 65, 60, 57, 64, 68, 28, 50, 65, 57, 78, 70, 64, 61, 66, 65, 61, 54, 65, 61,
  87, 58, 53, 54, 29, 38, 29, 50, 44, 29, 53, 54, 50, 54, 54, 32, 54, 56, 25, 27, 53, 29, 86, 56, 54, 54, 54, 43, 52,
  33, 56, 50, 77, 52, 48, 49, 36, 28, 36, 51];

const f = (n) => String(Math.round(n * 10) / 10);
const f3 = (n) => String(Math.round(n * 1000) / 1000);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const textWidth = (s, size, ls = 0) => [...s].reduce((w, ch) => w + (BAHN[ch.charCodeAt(0) - 32] ?? 55), 0) * size / 100 + ls * s.length;

// Display text: always carries textLength so fallback fonts cannot overflow.
function dtext(x, y, s, size, o = {}) {
  const { weight = 600, ls = 0, anchor, fill = C.text, attrs = '' } = o;
  return `<text class="d" x="${f(x)}" y="${f(y)}" font-size="${size}" font-weight="${weight}"${ls ? ` letter-spacing="${ls}"` : ''}` +
    ` textLength="${f(textWidth(s, size, ls))}" lengthAdjust="spacingAndGlyphs"${anchor ? ` text-anchor="${anchor}"` : ''} fill="${fill}"${attrs}>${esc(s)}</text>`;
}
// Mono text (the default family of every file).
function mtext(x, y, s, size, o = {}) {
  const { weight, ls, anchor, fill = C.text, attrs = '' } = o;
  return `<text x="${f(x)}" y="${f(y)}" font-size="${size}"${weight ? ` font-weight="${weight}"` : ''}${ls ? ` letter-spacing="${ls}"` : ''}` +
    `${anchor ? ` text-anchor="${anchor}"` : ''} fill="${fill}"${attrs}>${esc(s)}</text>`;
}
// Whole file: XML declaration, copyright, svg root with title and desc, one style block with the reduced-motion rule.
function doc(w, h, title, desc, css, body) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n${COPYRIGHT}\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="t d">\n` +
    `<title id="t">${esc(title)}</title>\n<desc id="d">${esc(desc)}</desc>\n` +
    `<style>\ntext{font-family:${MONO}}.d{font-family:${DISPLAY}}\n${css}\n${RM}\n</style>\n${body}\n</svg>\n`;
}
// Dark rounded panel with a hairline; transparent outside the corners.
const panel = (w, h, rx = 14, fill = C.bg) => `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${rx}" fill="${fill}" stroke="${C.line}"/>`;
// Ruler ticks as one path: n steps from x0 to x1, a major tick every `major` steps, ticks rise from baseline yb.
function ruler(x0, x1, yb, n, major, hMinor = 3.5, hMajor = 8, color = C.dim, op = 0.55) {
  let d = '';
  for (let i = 0; i <= n; i++) d += `M${f(x0 + (x1 - x0) * i / n)},${yb}v-${i % major === 0 ? hMajor : hMinor}`;
  return `<path d="${d}" stroke="${color}" stroke-opacity="${op}"/>`;
}
// Keyframe diamond centered on (cx, cy).
const dpath = (cx, cy, r) => `M${f(cx)},${f(cy - r)}l${r},${r}-${r},${r}-${r},-${r}z`;
// Playhead drawn at x = 0: a head at y0 and a line down to y1. Position it with a translate.
function playhead(y0, y1, color = C.coral) {
  return `<line x1="0" y1="${y0 + 8}" x2="0" y2="${y1}" stroke="${color}" stroke-width="5" stroke-opacity=".22"/>` +
    `<line x1="0" y1="${y0 + 8}" x2="0" y2="${y1}" stroke="${color}" stroke-width="1.6"/>` +
    `<path d="M-6,${y0}h12v7l-6,6-6,-6z" fill="${color}"/>`;
}
// Hollow dots at equal time steps along a curve: their spacing shows speed.
const ghosts = (pts, r, stroke, fill = C.panel) =>
  pts.map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.1"/>`).join('');
const anim = (name, dur, timing = 'linear', delay = 0) => `animation:${name} ${f3(dur)}s ${timing}${delay ? ` ${f3(delay)}s` : ''} infinite both`;

// ---------- easing functions (the same function draws a curve and drives its keyframes) ----------

function cubic(x1, y1, x2, y2) {
  const bx = (s) => 3 * (1 - s) ** 2 * s * x1 + 3 * (1 - s) * s * s * x2 + s ** 3;
  const by = (s) => 3 * (1 - s) ** 2 * s * y1 + 3 * (1 - s) * s * s * y2 + s ** 3;
  const fn = (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0, hi = 1;
    for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (bx(m) < t) lo = m; else hi = m; }
    return by((lo + hi) / 2);
  };
  fn.css = `cubic-bezier(${x1},${y1},${x2},${y2})`;
  fn.bez = [x1, y1, x2, y2];
  return fn;
}
// Damped spring with damping ratio z and decay rate zw, pinned to exactly 1 at t = 1.
function makeSpring(z, zw) {
  const w = zw / z, wd = w * Math.sqrt(1 - z * z);
  const x = (u) => 1 - Math.exp(-z * w * u) * (Math.cos(wd * u) + (z * w / wd) * Math.sin(wd * u));
  return (t) => (t <= 0 ? 0 : t >= 1 ? 1 : x(t) + t * (1 - x(1)));
}
// About 8 percent overshoot: small enough for the chapter strip playhead to stay inside its panel.
const spring = makeSpring(0.62, 5);
const elastic = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1);
const linear = (t) => Math.min(1, Math.max(0, t));
linear.css = 'linear';
// Ease-out bounce: lands three times and never passes 1, so the playhead stays inside its panel.
const bounce = (t) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t - 1.5 / d) ** 2 + 0.75;
  if (t < 2.5 / d) return n * (t - 2.25 / d) ** 2 + 0.9375;
  return n * (t - 2.625 / d) ** 2 + 0.984375;
};
const steps7 = (t) => (t >= 1 ? 1 : Math.floor(t * 7 + 1e-9) / 7);
steps7.css = 'steps(7)';
const E = {
  linear, in: cubic(0.42, 0, 1, 1), out: cubic(0, 0, 0.58, 1), inOut: cubic(0.42, 0, 0.58, 1),
  expoOut: cubic(0.16, 1, 0.3, 1), back: cubic(0.34, 1.56, 0.64, 1), elastic, spring, bounce, steps7,
};

// Keyframes that move along one axis from a to b with an easing, arriving at endPct and holding to 100%.
// Easings without a CSS form (spring, elastic, bounce) get one keyframe per step of the generating function.
function moveKF(name, axis, a, b, endPct, ease, step = 1) {
  const tr = (v) => (axis === 'x' ? `translate(${f(v)}px,0)` : `translate(0,${f(v)}px)`);
  if (ease.css) return `@keyframes ${name}{0%{transform:${tr(a)};animation-timing-function:${ease.css}}${endPct}%,100%{transform:${tr(b)}}}`;
  let s = `@keyframes ${name}{`;
  for (let p = 0; p <= endPct + 1e-9; p += step) s += `${f3(p)}%{transform:${tr(a + (b - a) * ease(p / endPct))}}`;
  return s + `100%{transform:${tr(b)}}}`;
}
// First normalized time at which an easing reaches value v.
function cross(ease, v) {
  for (let t = 0; t <= 1; t += 0.0005) if (ease(t) >= v - 1e-9) return t;
  return 1;
}

const files = {}; // name -> [svg text, byte budget]
const put = (name, text, budget = 12 * 1024) => { files[name] = [text, budget]; };

// ---------- 1. banner ----------
{
  const W = 1280, H = 460, DUR = 8, STILL = 5.2;
  const T0 = 150, T1 = 1248, PPS = (T1 - T0) / DUR;
  const tx = (s) => +(T0 + s * PPS).toFixed(1);
  const RULER_Y = 292, LANE_Y = 318, LANE_H = 22, LANE_GAP = 5;
  const L = (i) => LANE_Y + i * (LANE_H + LANE_GAP);
  const BOTTOM = L(5) - LANE_GAP;
  const o = [];
  const p = (s) => o.push(s);
  const toys = perCat('play').n;

  let css = `.lab{font-size:12.5px;font-weight:700;letter-spacing:.14em}
.clip{font-size:12px;font-weight:600}
.ph{${anim('ph', DUR)}}@keyframes ph{from{transform:translate(${T0}px,0)}to{transform:translate(${T1}px,0)}}
.kf{transform-box:fill-box;transform-origin:center;${anim('kf', DUR, 'ease-out')}}@keyframes kf{0%{transform:scale(1.8)}9%,100%{transform:scale(1)}}
.word{${anim('word', DUR, E.expoOut.css)}}@keyframes word{0%{transform:translate(0,16px)}12%,100%{transform:translate(0,0)}}
.pop{transform-box:fill-box;transform-origin:50% 100%;${anim('pop', DUR, E.back.css)}}@keyframes pop{0%,6%{transform:scale(.9)}15%,100%{transform:scale(1)}}
.bx{${anim('bx', 4)}}@keyframes bx{0%,100%{transform:translate(0,0)}50%{transform:translate(380px,0)}}
.by{${anim('by', 1, 'cubic-bezier(.3,0,.7,.4)')}}@keyframes by{0%,100%{transform:translate(0,-96px);animation-timing-function:cubic-bezier(.4,0,1,1)}50%{transform:translate(0,0);animation-timing-function:cubic-bezier(0,0,.6,1)}}
.sq{transform-box:fill-box;transform-origin:50% 100%;${anim('sq', 1)}}@keyframes sq{0%,36%{transform:scale(1,1)}46%{transform:scale(.9,1.14)}50%{transform:scale(1.35,.66)}56%{transform:scale(.92,1.1)}70%,100%{transform:scale(1,1)}}
.sh{transform-box:fill-box;transform-origin:center;${anim('sh', 1, 'ease-in-out')}}@keyframes sh{0%,100%{transform:scale(.45);opacity:.2}50%{transform:scale(1);opacity:.7}}
.orb{${anim('orb', DUR)}}@keyframes orb{to{transform:rotate(360deg)}}
.orb2{${anim('orb2', 4)}}@keyframes orb2{to{transform:rotate(-360deg)}}
.eq{transform-box:fill-box;transform-origin:50% 100%;${anim('eq', 0.5, 'ease-out')}}@keyframes eq{0%{transform:scaleY(1)}70%,100%{transform:scaleY(.28)}}
`;

  p(`<defs>
<radialGradient id="glowA" cx=".14" cy=".16" r=".55"><stop offset="0" stop-color="${C.coral}" stop-opacity=".24"/><stop offset="1" stop-color="${C.coral}" stop-opacity="0"/></radialGradient>
<radialGradient id="glowB" cx=".8" cy=".3" r=".5"><stop offset="0" stop-color="${C.violet}" stop-opacity=".24"/><stop offset="1" stop-color="${C.violet}" stop-opacity="0"/></radialGradient>
<linearGradient id="trail" x1="0" x2="1"><stop offset="0" stop-color="${C.coral}" stop-opacity="0"/><stop offset="1" stop-color="${C.coral}" stop-opacity=".16"/></linearGradient>
<linearGradient id="titleFill" x1="0" x2="1"><stop offset="0" stop-color="${C.text}"/><stop offset=".6" stop-color="${C.text}"/><stop offset="1" stop-color="${C.amber}"/></linearGradient>
<clipPath id="panel"><rect width="${W}" height="${H}" rx="16"/></clipPath>
<clipPath id="wm"><rect x="32" y="62" width="660" height="108"/></clipPath>
<clipPath id="vw"><rect x="720" y="58" width="528" height="216" rx="10"/></clipPath>
<clipPath id="tc"><rect x="-6" y="-12" width="12" height="16"/></clipPath>
</defs>`);
  p(`<g clip-path="url(#panel)">`);
  p(`<rect width="${W}" height="${H}" fill="${C.bg}"/><rect width="${W}" height="${H}" fill="url(#glowA)"/><rect width="${W}" height="${H}" fill="url(#glowB)"/>`);

  // top bar
  p(`<rect width="${W}" height="40" fill="${C.panel}" fill-opacity=".85"/><path d="M0,40.5H${W}" stroke="${C.line}"/>`);
  p(`<path d="M30,13l7,7-7,7-7,-7z" fill="${C.coral}"/>`);
  p(`<text x="48" y="25" class="lab" fill="${C.text}">MOTION STUDIO</text>`);
  p(mtext(184, 25, '/ claude-motion.comp', 12, { fill: C.dim }));
  p(mtext(1100, 25, '60 fps  1920x1080', 12, { fill: C.dim }));
  {
    // timecode 00:0S:FF, one fixed slot per character
    const x0 = 1000, slot = 8.6, xs = [...Array(8)].map((_, i) => f(x0 + slot * i + slot / 2));
    const col = (n) => [...Array(n)].map(() => '0').join(' ');
    const ys = (n) => [...Array(n)].map((_, i) => i * 16).join(' ');
    const digits = (n) => [...Array(n)].map((_, i) => i).join('');
    const sIdx = Math.floor(STILL), fr = Math.round((STILL % 1) * 60);
    css += `.sec{${anim('sec', DUR, `steps(${DUR})`)}}@keyframes sec{from{transform:translate(0,0)}to{transform:translate(0,-${DUR * 16}px)}}
.fr1{${anim('fr1', 1, 'steps(6)')}}@keyframes fr1{from{transform:translate(0,0)}to{transform:translate(0,-96px)}}
.fr2{${anim('fr2', 1 / 6, 'steps(10)')}}@keyframes fr2{from{transform:translate(0,0)}to{transform:translate(0,-160px)}}
`;
    p(`<g font-size="12.5" font-weight="700" fill="${C.amber}" text-anchor="middle">`);
    p(`<text x="${xs.slice(0, 4).join(' ')}" y="25">00:0</text><text x="${xs[5]}" y="25">:</text>`);
    p(`<g transform="translate(${xs[4]},25)" clip-path="url(#tc)"><g class="sec" transform="translate(0,${-sIdx * 16})"><text x="${col(8)}" y="${ys(8)}">${digits(8)}</text></g></g>`);
    p(`<g transform="translate(${xs[6]},25)" clip-path="url(#tc)"><g class="fr1" transform="translate(0,${-Math.floor(fr / 10) * 16})"><text x="${col(6)}" y="${ys(6)}">${digits(6)}</text></g></g>`);
    p(`<g transform="translate(${xs[7]},25)" clip-path="url(#tc)"><g class="fr2" transform="translate(0,${-(fr % 10) * 16})"><text x="${col(10)}" y="${ys(10)}">${digits(10)}</text></g></g>`);
    p(`</g>`);
  }

  // title
  p(`<g clip-path="url(#wm)"><g class="word">${dtext(36, 152, 'Motion Studio', 104, { weight: 700, ls: -2, fill: 'url(#titleFill)' })}</g></g>`);
  p(mtext(40, 182, 'what Claude can animate, what it is called, how to ask for it', 15, { fill: C.dim }));

  // counts
  const stats = [[TOTAL, 'techniques', C.coral], [toys, 'toys to play', C.amber], [LIVE, 'run live', C.cyan], [REELS, 'code-made reels', C.violet]];
  stats.forEach(([n, label, color], i) => {
    const x = 40 + i * 164;
    p(`<g class="pop" style="animation-delay:${f3(i * 0.12)}s"><rect x="${x}" y="204" width="150" height="70" rx="10" fill="${C.panel}" stroke="${color}" stroke-opacity=".55"/>` +
      `<rect x="${x}" y="216" width="4" height="46" rx="2" fill="${color}"/>` +
      dtext(x + 16, 244, String(n), 34, { weight: 700, fill: color }) + mtext(x + 16, 263, label, 11.5, { fill: C.dim }) + `</g>`);
  });

  // viewer: squash and stretch, orbit, beat bars
  p(`<rect x="720" y="58" width="528" height="216" rx="10" fill="#08080c" stroke="${C.line}"/>`);
  p(`<g clip-path="url(#vw)">`);
  let grid = '';
  for (let i = 0; i <= 14; i++) grid += `M${984 + (i - 7) * 40},196L${984 + (i - 7) * 150},276`;
  for (const y of [196, 206, 220, 240, 266]) grid += `M720,${y}H1248`;
  p(`<path d="${grid}" stroke="${C.violet}" stroke-opacity=".28" fill="none"/>`);
  p(`<g transform="translate(1130,128)"><circle r="46" fill="none" stroke="${C.line}"/><circle r="28" fill="none" stroke="${C.line}"/>` +
    `<g class="orb"><circle cx="46" cy="0" r="8" fill="${C.cyan}"/><circle cx="-46" cy="0" r="4" fill="${C.cyan}" fill-opacity=".5"/></g>` +
    `<g class="orb2"><circle cx="0" cy="-28" r="6" fill="${C.amber}"/></g><path d="${dpath(0, 0, 12)}" fill="${C.violet}"/></g>`);
  for (let i = 0; i < 9; i++) {
    const h = 20 + Math.round(26 * Math.abs(Math.sin(i * 1.7 + 0.6)));
    p(`<rect class="eq" style="animation-delay:${f3(-0.5 * ((i * 3) % 9) / 9)}s" x="${1096 + i * 15}" y="${262 - h}" width="9" height="${h}" rx="2" fill="${[C.coral, C.amber, C.green][i % 3]}" fill-opacity=".85"/>`);
  }
  p(`<g transform="translate(772,230)"><g class="bx" transform="translate(150,0)"><ellipse class="sh" cx="0" cy="4" rx="24" ry="5" fill="#000"/><g class="by" transform="translate(0,-50)"><g class="sq"><circle cx="0" cy="-18" r="18" fill="${C.coral}"/><circle cx="-6" cy="-25" r="5" fill="${C.text}" fill-opacity=".55"/></g></g></g></g>`);
  p(`</g>`);
  p(mtext(734, 78, 'VIEWER  squash and stretch, orbit, beat', 11, { fill: C.dim, ls: '.06em' }));

  // ruler
  p(`<rect x="0" y="${RULER_Y - 6}" width="${W}" height="${H - RULER_Y + 6}" fill="${C.panel}" fill-opacity=".5"/><path d="M0,${RULER_Y - 5.5}H${W}M${T0 - 11.5},${RULER_Y - 5}V${H}" stroke="${C.line}"/>`);
  p(mtext(24, RULER_Y + 12, 'TRACKS', 12, { fill: C.dim, ls: '.14em' }));
  p(ruler(tx(0), tx(DUR), RULER_Y + 18, DUR * 10, 10, 3.5, 11));
  for (let i = 0; i < DUR; i++) p(mtext(tx(i) + 4, RULER_Y + 10, `00:0${i}`, 11, { fill: C.dim }));

  const diamond = (s, cy, color) => `<path class="kf" style="animation-delay:${f3(s - DUR)}s" d="${dpath(tx(s), cy, 5.5)}" fill="${color}" stroke="${C.bg}" stroke-width="1.5"/>`;
  const clip = (a, b, y, color, label) => {
    const x = tx(a), w = tx(b) - x;
    return `<rect x="${x}" y="${y + 1}" width="${f(w)}" height="${LANE_H - 2}" rx="5" fill="${color}" fill-opacity=".18" stroke="${color}" stroke-opacity=".6"/>` +
      `<rect x="${x}" y="${y + 1}" width="3" height="${LANE_H - 2}" rx="1.5" fill="${color}"/>` +
      `<text x="${f(x + 11)}" y="${y + LANE_H / 2 + 4.2}" class="clip" fill="${color}">${label}</text>` + diamond(a, y + LANE_H / 2, color) + diamond(b, y + LANE_H / 2, color);
  };
  const lanes = [
    ['PLAY', C.amber, [[0.1, 2.6, 'poke a jelly critter'], [2.8, 5.4, 'crank the music box'], [5.6, 7.9, 'break the ice']]],
    ['TYPE', C.coral, [[0.4, 2.2, 'scramble decode'], [2.5, 4.4, 'split-flap board'], [4.8, 7.6, 'particle text']]],
    ['GPU', C.violet, [[0.1, 3.9, '400,000 particles'], [4.1, 6.4, 'ray-marched blobs'], [6.6, 7.9, 'black hole']]],
    ['3D', C.green, [[0.3, 2.8, 'rigid-body smash'], [3.2, 5.8, 'Blender cloth'], [6.0, 7.8, 'Unreal Niagara']]],
  ];
  lanes.forEach(([name, color, clips], i) => {
    const y = L(i);
    p(`<rect x="24" y="${y + 5}" width="4" height="${LANE_H - 10}" rx="2" fill="${color}"/><text x="38" y="${y + LANE_H / 2 + 4.5}" class="lab" fill="${C.text}" fill-opacity=".85">${name}</text>`);
    for (const [a, b, label] of clips) p(clip(a, b, y, color, label));
  });
  {
    const y = L(4), mid = y + LANE_H / 2;
    p(`<rect x="24" y="${y + 5}" width="4" height="${LANE_H - 10}" rx="2" fill="${C.cyan}"/><text x="38" y="${y + LANE_H / 2 + 4.5}" class="lab" fill="${C.text}" fill-opacity=".85">AUDIO</text>`);
    let wf = '';
    for (let x = tx(0) + 1; x < tx(DUR); x += 4) {
      const s = (x - T0) / PPS, beat = Math.exp(-((s % 0.5) * 9));
      const n = 0.35 + 0.35 * Math.abs(Math.sin(s * 17.3) * Math.sin(s * 5.1 + 1)) + 0.5 * beat;
      const a = Math.round(Math.min(LANE_H / 2 - 2, (LANE_H / 2 - 2) * n));
      wf += `M${Math.round(x)},${mid - a}v${2 * a}`;
    }
    p(`<path d="${wf}" stroke="${C.cyan}" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>`);
  }

  // playhead
  p(`<g class="ph" transform="translate(${tx(STILL)},0)"><rect x="-130" y="${L(0)}" width="130" height="${BOTTOM - L(0)}" fill="url(#trail)"/>` +
    `<path d="M0,${RULER_Y + 8}V${BOTTOM + 6}" stroke="${C.coral}" stroke-width="5" stroke-opacity=".3"/><path d="M0,${RULER_Y + 8}V${BOTTOM + 6}" stroke="${C.coral}" stroke-width="1.6"/>` +
    `<path d="M-8,${RULER_Y - 3}h16v9l-8,8-8,-8z" fill="${C.coral}"/></g>`);
  p(`</g>`);
  p(`<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="16" fill="none" stroke="${C.line}"/>`);

  put('banner.svg', doc(W, H, 'Motion Studio',
    `Motion Studio drawn as a motion editor: ${TOTAL} techniques, ${toys} toys to play, ${LIVE} that run live and ${REELS} code-made reels, a viewer with a bouncing ball, an orbit and beat bars, and five tracks under a moving playhead.`,
    css.trim(), o.join('\n')), 40 * 1024);
}

// ---------- 2. chapter headers and navigation buttons ----------
// One header per chapter: a big track number, what the chapter holds, its easing as a graph and a
// playhead that crosses the header with that easing. Under 600 px only the number and easing show.
const CHAPTERS = [
  ['reels', 'Reels', C.coral, 'expo-out', E.expoOut, `${REELS} videos where every frame comes from code`],
  ['quick-start', 'Quick start', C.cyan, 'ease-out', E.out, 'Open one file. No install, no server'],
  ['playground', 'Playground', C.amber, 'bounce', E.bounce, `${perCat('play').n} toys to poke, drag, pluck and break`],
  ['combos', 'Combos', C.violet, 'ease-in-out', E.inOut, `${perCat('combo').n} shots that each combine two or three techniques`],
  ['workbench', 'Workbench', C.cyan, 'spring', E.spring, 'Seven instruments that write motion code'],
  ['tutorial', 'Tutorial', C.green, 'ease-in-out', E.inOut, 'How a video is made, the words, and how to ask'],
  ['cheat-sheet', 'Cheat sheet', C.violet, 'spring', E.spring, 'A prompt template and which tool to ask for'],
  ['catalog', 'Catalog', C.coral, 'back', E.back, `${TOTAL} techniques, each with a preview and its prompt`],
  ['tools', 'Tools', C.cyan, 'elastic', E.elastic, 'What made each part'],
  ['reproduce', 'Reproduce', C.green, 'steps(7)', E.steps7, 'Rebuild any clip, reel, image or check'],
  ['license', 'License', C.dim, 'linear', E.linear, 'MIT, credits and maintenance'],
];
CHAPTERS.forEach(([slug, , color, easeName, ease, line], idx) => {
  const W = 1280, H = 96, DUR = 8, RUN = 22, num = String(idx).padStart(2, '0');
  const GX = 1080, GW = 150, GY = 72, GH = 44;
  const curve = ease === E.linear ? `M${GX},${GY}L${GX + GW},${GY - GH}`
    : ease === E.steps7 ? 'M' + [...Array(8)].map((_, i) => `${f(GX + i / 8 * GW)},${f(GY - i / 7 * GH)}H${f(GX + (i + 1) / 8 * GW)}`).join('L')
      : 'M' + [...Array(61)].map((_, i) => `${f(GX + i / 60 * GW)},${f(GY - ease(i / 60) * GH)}`).join('L');
  const o = [panel(W, H, 14)];
  let css = `.nar{display:none}\n@media (max-width:600px){.wide{display:none}.nar{display:inline}}\n` +
    `.ph{${anim('ph', DUR)}}\n${moveKF('ph', 'x', 150, 1010, RUN, ease, 0.5)}\n` +
    `.gx{${anim('gx', DUR)}}\n${moveKF('gx', 'x', 0, GW, RUN, E.linear)}\n.gy{${anim('gy', DUR)}}\n${moveKF('gy', 'y', 0, -GH, RUN, ease, 0.5)}\n` +
    `.ln{${anim('ln', DUR, E.expoOut.css)}}@keyframes ln{0%{opacity:0;transform:translate(-26px,0)}12%,100%{opacity:1;transform:translate(0,0)}}\n`;
  o.push(`<g class="wide">`);
  o.push(`<rect x="14" y="14" width="6" height="68" rx="3" fill="${color}"/>`);
  o.push(dtext(36, 70, num, 62, { weight: 700, fill: color }));
  o.push(`<path d="M126.5,16V80" stroke="${C.line}"/>`);
  o.push(`<g class="ln">${dtext(150, 50, line, 30, { weight: 600 })}</g>`);
  o.push(ruler(150, 1010, 80, 43, 5, 3, 8, color, 0.6));
  o.push(`<g class="ph" transform="translate(1010,0)">${playhead(60, 84)}</g>`);
  o.push(`<rect x="${GX - 14}" y="10" width="${GW + 40}" height="76" rx="8" fill="${C.panel}" stroke="${C.line}"/>`);
  o.push(mtext(GX - 4, 24, easeName, 12, { fill: C.dim }));
  o.push(`<path d="${curve}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round"/>`);
  o.push(`<g transform="translate(${GX},${GY})"><g class="gx" transform="translate(${GW},0)"><g class="gy" transform="translate(0,${-GH})"><circle r="9" fill="${C.coral}" fill-opacity=".28"/><circle r="4.5" fill="${C.coral}"/></g></g></g>`);
  o.push(`</g><g class="nar">`);
  o.push(`<rect x="20" y="16" width="10" height="64" rx="5" fill="${color}"/>`);
  o.push(dtext(52, 74, num, 72, { weight: 700, fill: color }));
  o.push(mtext(200, 63, easeName, 48, { fill: C.dim }));
  o.push(`</g>`);
  put(`track-${slug}.svg`, doc(W, H, `Track ${num}: ${line}`,
    `Chapter header ${num}: ${line}. A playhead crosses it with ${easeName} motion.`, css.trim(), o.join('\n')));

  // navigation button
  const label = CHAPTERS[idx][1], NW = Math.round(textWidth(label, 17) + 62), NH = 40;
  const n = [panel(NW, NH, 9, C.panel)];
  n.push(mtext(12, 25, num, 13, { fill: color, weight: 700 }));
  n.push(dtext(38, 26, label, 17, { weight: 600 }));
  n.push(`<rect x="8" y="${NH - 6}" width="${NW - 16}" height="3" rx="1.5" fill="${color}" fill-opacity=".22"/>`);
  n.push(`<g transform="translate(8,${NH - 6})"><rect class="run" width="22" height="3" rx="1.5" fill="${color}"/></g>`);
  put(`nav-${slug}.svg`, doc(NW, NH, label, `Jump to ${label}.`,
    `.run{${anim('run', 4, 'ease-in-out', idx * 0.2)}}@keyframes run{0%,100%{transform:translate(0,0)}50%{transform:translate(${NW - 38}px,0)}}`, n.join('\n')));
});

// ---------- 3. pipeline ----------
{
  const W = 1280, H = 240, NW = 232, GAP = 88, NX = (W - 4 * NW - 3 * GAP) / 2, NY = 52, NH = 168, PORT = NY + 40, LOOP = 4;
  const nodes = [
    [C.coral, 'INPUT', 'You describe it'], [C.violet, 'CODE', 'Claude writes code'],
    [C.cyan, 'RENDER', 'A renderer draws every frame'], [C.amber, 'ENCODE', 'FFmpeg makes the MP4'],
  ];
  const o = [panel(W, H)];
  let css = '';
  o.push(mtext(24, 31, 'PIPELINE', 12, { fill: C.dim, ls: '.14em', weight: 700 }));
  o.push(mtext(1256, 31, 'prompt > code > frames > MP4', 12, { fill: C.dim, anchor: 'end' }));
  const chip = (x, y, s, color) => {
    const w = s.length * 7.4 + 12;
    return [`<rect x="${f(x)}" y="${y}" width="${f(w)}" height="20" rx="10" fill="${color}" fill-opacity=".12" stroke="${color}" stroke-opacity=".5"/>` +
      mtext(x + w / 2, y + 14, s, 12, { anchor: 'middle' }), w];
  };
  // wires with frame tiles
  for (let i = 0; i < 3; i++) {
    const a = NX + i * (NW + GAP) + NW, b = a + GAP, color = nodes[i][0];
    o.push(`<path d="M${f(a)},${PORT}H${f(b)}" stroke="${color}" stroke-opacity=".55" stroke-width="2"/>`);
    const len = GAP - 34;
    for (let j = 0; j < 3; j++) {
      const park = len * (0.15 + 0.35 * j), delay = -LOOP * (1 - j / 3) - i * 0.4;
      o.push(`<g transform="translate(${f(a + 10)},${PORT - 5})"><g class="tile" style="animation-delay:${f3(delay)}s" transform="translate(${f(park)},0)"><rect width="14" height="10" rx="2" fill="${C.panel}" stroke="${color}"/><rect x="3" y="3" width="8" height="4" rx="1" fill="${color}" fill-opacity=".8"/></g></g>`);
    }
    css = `.tile{${anim('tile', LOOP)}}@keyframes tile{0%{transform:translate(0,0);opacity:0}12%{opacity:1}85%{opacity:1}100%{transform:translate(${len}px,0);opacity:0}}\n`;
  }
  nodes.forEach(([color, kind, title], i) => {
    const x = NX + i * (NW + GAP), y = NY;
    o.push(`<rect x="${f(x)}" y="${y}" width="${NW}" height="${NH}" rx="10" fill="${C.panel}" stroke="${C.line}"/>`);
    o.push(`<path d="M${f(x + 10)},${y + 1.5}h${NW - 20}" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`);
    o.push(mtext(x + 14, y + 24, `0${i + 1}  ${kind}`, 12, { fill: color, weight: 700, ls: '.12em' }));
    o.push(dtext(x + 14, y + 47, title, 15));
    o.push(`<path d="M${f(x + 1)},${y + 60}h${NW - 2}" stroke="${C.line}"/>`);
    if (i > 0) o.push(`<circle cx="${f(x)}" cy="${PORT}" r="5" fill="${C.bg}" stroke="${nodes[i - 1][0]}" stroke-width="2"/>`);
    if (i < 3) o.push(`<circle cx="${f(x + NW)}" cy="${PORT}" r="5" fill="${color}"/>`);
    const cx = x + 14, cy = y + 72;
    if (i === 0) {
      [['length', '60 s'], ['look', 'dark, warm'], ['timing', 'on the beat']].forEach(([k, v], r) => {
        const yy = cy + 6 + r * 28;
        o.push(`<circle cx="${f(cx + 4)}" cy="${yy + 8}" r="4" fill="none" stroke="${color}" stroke-width="1.5"/>`);
        o.push(mtext(cx + 16, yy + 12, k, 12) + mtext(x + NW - 14, yy + 12, v, 12, { fill: C.dim, anchor: 'end' }));
      });
    } else if (i === 1) {
      let xx = cx, yy = cy;
      for (const s of ['shaders', 'Canvas', 'React', 'Python', 'Blender scripts']) {
        const w = s.length * 7.4 + 12;
        if (xx + w > x + NW - 12) { xx = cx; yy += 28; }
        o.push(chip(xx, yy, s, color)[0]);
        xx += w + 6;
      }
      o.push(mtext(cx, cy + 82, 'one file per shot', 12, { fill: C.dim }));
    } else if (i === 2) {
      let xx = cx;
      for (const s of ['Chrome on the GPU', 'Blender']) { const [c, w] = chip(xx, cy, s, color); o.push(c); xx += w + 6; }
      o.push(chip(cx, cy + 28, 'Remotion', color)[0]);
      // frame counter 0001 to 3600 in fixed digit slots
      const vals = [1, 450, 900, 1350, 1800, 2250, 2700, 3150, 3600].map((v) => String(v).padStart(4, '0'));
      const sx = [0, 1, 2, 3].map((k) => f(k * 8.6 + 4.3)).join(' ');
      const fx = x + NW - 14 - 4 * 8.6 - 46, fy = cy + 42;
      o.push(mtext(fx - 6, fy, 'frame', 12, { fill: C.dim, anchor: 'end' }));
      o.push(`<g transform="translate(${f(fx)},${fy})" clip-path="url(#fc)"><g class="cnt" transform="translate(0,-${8 * 16})" font-weight="700" fill="${C.text}" text-anchor="middle">` +
        vals.map((v, k) => `<text x="${sx}" y="${k * 16}">${v}</text>`).join('') + `</g></g>`);
      o.push(mtext(fx + 4 * 8.6 + 4, fy, '/3600', 12, { fill: C.dim }));
      o.push(`<rect x="${f(cx)}" y="${cy + 62}" width="${NW - 28}" height="4" rx="2" fill="${C.line}"/><rect class="bar" x="${f(cx)}" y="${cy + 62}" width="${NW - 28}" height="4" rx="2" fill="${color}"/>`);
      o.push(mtext(cx, cy + 86, '60 fps, 1920x1080', 12, { fill: C.dim }));
      css += `.cnt{${anim('cnt', LOOP, 'linear')}}@keyframes cnt{0%{transform:translate(0,0);animation-timing-function:steps(8,end)}90%,100%{transform:translate(0,-128px)}}\n`;
      css += `.bar{transform-box:fill-box;transform-origin:0 50%;${anim('bar', LOOP)}}@keyframes bar{0%{transform:scaleX(0)}90%,100%{transform:scaleX(1)}}\n`;
    } else {
      let xx = cx;
      ['H.264', 'WebM', 'GIF', 'ProRes'].forEach((s, k) => {
        const [c, w] = chip(xx, cy, s, color);
        o.push(`<g class="chip" style="animation-delay:${f3(k * 0.25)}s">${c}</g>`);
        xx += w + 6;
      });
      o.push(mtext(cx, cy + 42, 'ffmpeg -i f/%04d.png', 12, { fill: C.dim }));
      o.push(mtext(cx, cy + 62, '-c:v libx264 out.mp4', 12, { fill: C.dim }));
      o.push(mtext(cx, cy + 86, 'one command per format', 12, { fill: C.dim }));
      css += `.chip{${anim('chip', LOOP, 'ease-out')}}@keyframes chip{0%,70%{opacity:.25}78%,100%{opacity:1}}\n`;
    }
  });
  const body = `<defs><clipPath id="fc"><rect x="0" y="-12" width="${4 * 8.6}" height="16"/></clipPath></defs>\n` + o.join('\n');
  put('pipeline.svg', doc(W, H, 'How a video gets made',
    'A node graph: you describe it (length, look, timing), Claude writes code (shaders, Canvas, React, Python, Blender scripts), a renderer draws every frame (Chrome on the GPU, Blender, Remotion), and FFmpeg makes the MP4 (H.264, WebM, GIF, ProRes). Frame tiles flow along the wires.',
    css.trim(), body));
}

// ---------- 4. easing glyphs ----------
{
  // A nearly square plot (68 across, 48 up), so the curves differ at table size. The back and spring
  // glyphs exaggerate their overshoot (about 21 and 25 percent) so it shows at 96 px.
  const W = 120, H = 96, GX = 26, GW = 68, OY = 80, UNIT = 48, RUN = 70, LOOP = 2;
  const glyphs = [
    ['linear', 'Linear', E.linear], ['in', 'Ease-in', E.in], ['out', 'Ease-out', E.out], ['in-out', 'Ease-in-out', E.inOut],
    ['expo-out', 'Expo-out', E.expoOut], ['back', 'Back, overshoot', cubic(0.34, 1.9, 0.64, 1)], ['elastic', 'Elastic', E.elastic],
    ['spring', 'Spring', makeSpring(0.4, 4.5)],
  ];
  for (const [slug, name, ease] of glyphs) {
    const X = (t) => GX + t * GW, Y = (v) => OY - v * UNIT;
    let curve;
    if (ease === E.linear) {
      curve = `M${X(0)},${Y(0)}L${X(1)},${Y(1)}`;
    } else if (ease.bez) {
      const [a, b, c, d] = ease.bez;
      curve = `M${X(0)},${Y(0)}C${f(X(a))},${f(Y(b))} ${f(X(c))},${f(Y(d))} ${X(1)},${Y(1)}`;
    } else {
      curve = 'M' + [...Array(61)].map((_, i) => `${f(X(i / 60))},${f(Y(ease(i / 60)))}`).join('L');
    }
    const o = [panel(W, H, 8)];
    o.push(`<rect x="6" y="6" width="108" height="84" rx="5" fill="${C.panel}"/>`);
    o.push(`<path d="M${GX},${Y(0) + 0.5}h${GW}M${GX},${Y(1) + 0.5}h${GW}M${GX + 0.5},${Y(0)}V${Y(1)}" stroke="${C.line}" stroke-dasharray="2 3"/>`);
    o.push(`<path d="${curve}" fill="none" stroke="${C.amber}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`);
    o.push(ghosts([...Array(7)].map((_, i) => [X(i / 6), Y(ease(i / 6))]), 2.4, C.text));
    o.push(`<g transform="translate(${GX},${OY})"><g class="gx" transform="translate(${GW},0)"><g class="gy" transform="translate(0,${-UNIT})"><circle r="7" fill="${C.coral}" fill-opacity=".28"/><circle r="4" fill="${C.coral}"/></g></g></g>`);
    const css = `.gx{${anim('gx', LOOP)}}\n${moveKF('gx', 'x', 0, GW, RUN, E.linear)}\n.gy{${anim('gy', LOOP)}}\n${moveKF('gy', 'y', 0, -UNIT, RUN, ease)}`;
    put(`ease-${slug}.svg`, doc(W, H, `${name} curve`,
      `The ${name.toLowerCase()} easing curve with dots at equal time steps; a coral dot runs the curve.`, css, o.join('\n')));
  }
}

// ---------- 5. prompt anatomy ----------
{
  const W = 1280, H = 180, TY = 100, XA = 64, XB = 1224, DUR = 10, SWEEP = 6;
  const parts = ['Deliverable', 'Purpose', 'Look', 'Technique', 'Timeline', 'Motion feel', 'Camera', 'Text on screen', 'Sound', 'Checks'];
  const xs = parts.map((_, i) => 110 + i * ((1180 - 110) / 9));
  const o = [panel(W, H)];
  let css = `.ph{${anim('ph', DUR)}}@keyframes ph{0%{transform:translate(${XA}px,0)}${SWEEP * 10}%,100%{transform:translate(${XB}px,0)}}\n`;
  // bracket over parts 1 to 5
  const bx0 = xs[0] - 34, bx1 = xs[4] + 34, label = 'these five do most of the work', lw = label.length * 7.4 + 20, mid = (bx0 + bx1) / 2;
  o.push(`<path d="M${f(bx0)},34V26H${f(mid - lw / 2)}M${f(mid + lw / 2)},26H${f(bx1)}V34" fill="none" stroke="${C.coral}" stroke-opacity=".7"/>`);
  o.push(mtext(mid, 30, label, 12, { fill: C.coral, anchor: 'middle' }));
  o.push(mtext(1256, 30, '10 PARTS OF A BRIEF', 12, { fill: C.dim, anchor: 'end', ls: '.14em', weight: 700 }));
  // track
  o.push(`<rect x="${XA - 8}" y="${TY - 10}" width="${XB - XA + 16}" height="20" rx="5" fill="${C.panel}" stroke="${C.line}"/>`);
  o.push(`<rect x="${f(bx0)}" y="${TY - 10}" width="${f(bx1 - bx0)}" height="20" rx="5" fill="${C.coral}" fill-opacity=".14" stroke="${C.coral}" stroke-opacity=".5"/>`);
  o.push(ruler(XA, XB, TY + 9, 58, 1000, 3, 3, C.dim, 0.35));
  parts.forEach((name, i) => {
    const x = xs[i], big = i < 5, up = i % 2 === 0, color = big ? C.coral : C.dim;
    const pct = ((x - XA) / (XB - XA)) * SWEEP * 10;
    o.push(`<path d="M${f(x)},${up ? 74 : 112}v${up ? 14 : 14}" stroke="${color}" stroke-opacity=".6"/>`);
    o.push(`<path d="${dpath(x, TY, big ? 9 : 6)}" fill="${color}" stroke="${C.bg}" stroke-width="1.5"/>`);
    const num = String(i + 1).padStart(2, '0');
    o.push(`<g class="l${i}">` + (up
      ? mtext(x, 50, num, 12, { fill: color, anchor: 'middle', weight: 700 }) + dtext(x, 68, name, 13, { anchor: 'middle' })
      : dtext(x, 140, name, 13, { anchor: 'middle' }) + mtext(x, 158, num, 12, { fill: color, anchor: 'middle', weight: 700 })) + `</g>`);
    css += `.l${i}{${anim('l' + i, DUR)}}@keyframes l${i}{0%,${f3(Math.max(0, pct - 0.01))}%{opacity:.35}${f3(pct + 2)}%,100%{opacity:1}}\n`;
  });
  o.push(`<g class="ph" transform="translate(${XB},0)">${playhead(78, 124)}</g>`);
  put('prompt-anatomy.svg', doc(W, H, 'The ten parts of a motion brief',
    `Ten keyframes on one track: ${parts.join(', ')}. The first five do most of the work.`, css.trim(), o.join('\n')));
}

// ---------- 6. catalog overview ----------
{
  const W = 1280, H = 340, BX = 280, MAXW = 840, Y0 = 52, PITCH = 22, LOOP = 8; // about 30 px of padding above and below the rows
  const rows = SECTIONS.map(([cat, name, , color]) => ({ cat, name, color, ...perCat(cat) }));
  const max = Math.max(...rows.map((r) => r.n));
  const colors = [...new Set(rows.filter((r) => r.clips).map((r) => r.color))];
  const pid = (c) => 'h' + c.slice(1);
  let defs = '<defs>';
  for (const c of colors) defs += `<pattern id="${pid(c)}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="${c}" fill-opacity=".16"/><rect width="2.5" height="6" fill="${c}" fill-opacity=".9"/></pattern>`;
  defs += `<pattern id="hdim" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="${C.dim}" fill-opacity=".16"/><rect width="2.5" height="6" fill="${C.dim}"/></pattern></defs>`;
  const o = [defs, panel(W, H)];
  let css = `.bar{transform-box:fill-box;transform-origin:0 50%}\n`;
  css += `@keyframes grow{0%{transform:scaleX(0);animation-timing-function:${E.expoOut.css}}15%,100%{transform:scaleX(1)}}\n@keyframes fade{0%,8%{opacity:0}16%,100%{opacity:1}}\n`;
  o.push(mtext(24, 32, 'CATALOG', 12, { fill: C.dim, ls: '.14em', weight: 700 }));
  o.push(`<rect x="${BX}" y="22" width="18" height="12" rx="2" fill="${C.dim}"/>` + mtext(BX + 26, 32, 'live in the page', 12, { fill: C.dim }));
  o.push(`<rect x="${BX + 170}" y="22" width="18" height="12" rx="2" fill="url(#hdim)"/>` + mtext(BX + 196, 32, 'rendered clip', 12, { fill: C.dim }));
  o.push(`<text x="1256" y="32" font-size="12" font-weight="700" letter-spacing=".12em" text-anchor="end" fill="${C.dim}"><tspan fill="${C.text}">${TOTAL}</tspan> TECHNIQUES / <tspan fill="${C.text}">${LIVE}</tspan> LIVE / <tspan fill="${C.text}">${CLIPS}</tspan> CLIPS</text>`);
  let grid = '';
  for (let k = 10; k <= max; k += 10) grid += `M${f(BX + (k / max) * MAXW)},${Y0 - 4}V${Y0 + rows.length * PITCH}`;
  o.push(`<path d="${grid}" stroke="${C.line}" stroke-dasharray="2 4"/>`);
  rows.forEach((r, i) => {
    const y = Y0 + i * PITCH, w = (r.n / max) * MAXW, wl = (r.live / max) * MAXW, delay = i * 0.06;
    o.push(mtext(24, y + 15, String(i + 1).padStart(2, '0'), 12, { fill: C.dim }));
    o.push(dtext(52, y + 15.5, r.name, 14, { weight: 500 }));
    let bar = '';
    if (r.live) bar += `<rect x="${BX}" y="${y + 5}" width="${f(wl)}" height="12" rx="2" fill="${r.color}"/>`;
    if (r.clips) bar += `<rect x="${f(BX + wl)}" y="${y + 5}" width="${f(w - wl)}" height="12" rx="2" fill="url(#${pid(r.color)})"/>`;
    o.push(`<g class="bar" style="${anim('grow', LOOP, 'linear', delay)}">${bar}</g>`);
    const detail = r.clips && r.live ? `${r.live} live / ${r.clips} clips` : r.live ? 'all live' : 'all clips';
    const lx = BX + w + 10, nw = textWidth(String(r.n), 14);
    o.push(`<g style="${anim('fade', LOOP, 'linear', delay)}">` + dtext(lx, y + 16, String(r.n), 14, { weight: 700 }) + mtext(lx + nw + 8, y + 15.5, detail, 12, { fill: C.dim }) + `</g>`);
  });
  put('catalog-overview.svg', doc(W, H, 'The catalog at a glance',
    `The ${SECTIONS.length} catalog sections as bars, sized by technique count: ${TOTAL} in total, ${LIVE} live, ${CLIPS} clips. ` +
    rows.map((r) => `${r.name}: ${r.n}`).join('; ') + '.', css.trim(), o.join('\n')), 13 * 1024);
}

// ---------- 7. footer ----------
{
  const W = 1280, H = 140, RX0 = 660, OUTX = 1196, LOOP = 10;
  const o = [`<defs><linearGradient id="fade" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".92"/></linearGradient></defs>`, panel(W, H)];
  const css = `.ph{${anim('ph', LOOP)}}@keyframes ph{0%{transform:translate(${RX0}px,0);animation-timing-function:${E.out.css}}24%,100%{transform:translate(${OUTX}px,0)}}`;
  o.push(dtext(40, 72, 'Every frame from code.', 36, { weight: 600 }));
  o.push(mtext(42, 102, 'Motion Studio / (c) 2026 Dor5hacham / MIT License', 12, { fill: C.dim }));
  // ruler from 00:57 to the out point at 01:00
  const sec = (OUTX - RX0) / 3;
  o.push(ruler(RX0, OUTX, 40, 30, 10, 3, 9));
  for (let i = 0; i < 3; i++) o.push(mtext(RX0 + i * sec + 4, 30, `00:5${7 + i}`, 11, { fill: C.dim }));
  o.push(`<path d="M${OUTX},40V122" stroke="${C.coral}" stroke-dasharray="3 3" stroke-opacity=".7"/>`);
  o.push(`<path d="M${OUTX},18h-34v15h34z" fill="${C.coral}"/>` + mtext(OUTX - 17, 30, 'OUT', 11, { fill: C.bg, anchor: 'middle', weight: 700 }));
  o.push(mtext(OUTX + 8, 30, '01:00', 11, { fill: C.coral }));
  // last clip with the fade-to-black ramp
  const cy = 56, chh = 34, rampX = RX0 + (OUTX - RX0) * 0.5;
  o.push(`<rect x="${RX0}" y="${cy}" width="${OUTX - RX0}" height="${chh}" rx="5" fill="${C.coral}" fill-opacity=".16" stroke="${C.coral}" stroke-opacity=".55"/>`);
  o.push(`<rect x="${f(rampX)}" y="${cy}" width="${f(OUTX - rampX)}" height="${chh}" rx="5" fill="url(#fade)"/>`);
  o.push(`<rect x="${RX0}" y="${cy}" width="3" height="${chh}" rx="1.5" fill="${C.coral}"/>` + mtext(RX0 + 12, cy + 25, 'end card', 12, { fill: C.coral, weight: 600 }));
  o.push(`<path d="M${RX0 + 4},${cy + 6}H${f(rampX)}L${OUTX - 2},${cy + chh - 4}" fill="none" stroke="${C.amber}" stroke-width="1.6"/>`);
  o.push(`<path d="${dpath(rampX, cy + 6, 5)}${dpath(OUTX - 2, cy + chh - 4, 5)}" fill="${C.amber}" stroke="${C.bg}"/>`);
  o.push(mtext(rampX, cy + chh + 18, 'opacity 100% to 0%: fade to black', 12, { fill: C.dim }));
  o.push(`<g class="ph" transform="translate(${OUTX},0)">${playhead(44, 126)}</g>`);
  put('footer.svg', doc(W, H, 'Out point',
    'The out point of the timeline: the playhead stops on OUT after a fade to black. Every frame from code. Motion Studio, (c) 2026 Dor5hacham, MIT License.',
    css, o.join('\n')));
}

// ---------- write and lint ----------
fs.mkdirSync(OUT, { recursive: true });
let failed = 0;
const fail = (name, why) => { failed++; console.error(`FAIL ${name}: ${why}`); };
for (const [name, [text, budget]] of Object.entries(files)) {
  fs.writeFileSync(path.join(OUT, name), text);
  const bytes = Buffer.byteLength(text);
  const lines = text.split('\n');
  if (/[^\x09\x0a\x0d\x20-\x7e]/.test(text)) fail(name, 'non-ASCII character');
  if (lines[1] !== COPYRIGHT) fail(name, 'copyright comment is not on line 2');
  for (const bad of ['<script', 'foreignObject', 'href=', 'url(http', '@import']) if (text.includes(bad)) fail(name, `contains ${bad}`);
  if (/\son[a-z]+\s*=/i.test(text)) fail(name, 'contains an event handler attribute');
  if (bytes > budget) fail(name, `${bytes} bytes is over the ${budget} byte budget`);
  if (!text.includes('@media (prefers-reduced-motion:reduce)')) fail(name, 'no reduced-motion media query');
  console.log(`${name.padEnd(26)} ${String(bytes).padStart(6)} bytes`);
}
if (failed) { console.error(`${failed} check(s) failed`); process.exit(1); }
console.log(`wrote ${Object.keys(files).length} files to readme/assets/art/`);
