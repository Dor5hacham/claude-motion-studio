/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Writes the README art into readme/assets/art/ as animated SVG in the house style of source/styles/styles.json, one dark and one light file per piece, checks every file and deletes the art files it no longer writes. Usage: node scripts/make_readme_art.mjs (after node scripts/export_catalog.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'readme', 'assets', 'art');
const CATALOG = path.join(ROOT, 'scripts', 'catalog.json');
const STYLES = path.join(ROOT, 'source', 'styles', 'styles.json');

if (!fs.existsSync(CATALOG)) {
  console.error('scripts/catalog.json is missing. Run node scripts/export_catalog.mjs first.');
  process.exit(1);
}
const cards = JSON.parse(fs.readFileSync(CATALOG, 'utf8'));
const HOUSE = JSON.parse(fs.readFileSync(STYLES, 'utf8')).house;
const M = HOUSE.motion;

const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) +
  parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

function palette(src, dark) {
  const [coral, amber, cyan, green] = src.accents;
  return {
    panel: src.panel, text: src.ink, dim: src.dim, coral, amber, cyan, green,
    violet: dark ? mix(HOUSE.tokens.violet, src.ink, 0.5) : HOUSE.tokens.violet,
    line: mix(src.panel, src.ink, 0.16), line2: mix(src.panel, src.ink, 0.5), well: mix(src.panel, src.ink, 0.06),
    plate: dark ? mix(src.panel, '#000000', 0.5) : src.ink,
  };
}
const THEMES = [['dark', palette(HOUSE.readmeArt, true)], ['light', palette(HOUSE.readmeArt.light, false)]];
const PLATE = THEMES[0][1];
const C = Object.fromEntries(['text', 'dim', 'coral', 'amber', 'cyan', 'violet', 'green'].map((k) => [k, k]));
const DISPLAY = HOUSE.fonts.display;
const MONO = HOUSE.fonts.mono;
const COPYRIGHT = '<!-- Copyright (c) 2026 Dor5hacham d5shacham@gmail.com SPDX-License-Identifier: MIT -->';
const RM = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}';

const SECTIONS = [
  ['reel', 'The reel, scene by scene', 'reel', C.text], ['play', 'Playground', 'play', C.amber],
  ['combo', 'Combos', 'combo', C.violet],
  ['style', 'Art styles in motion', 'styles', C.coral],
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

const ROMAN = [24, 34, 45, 62, 55, 94, 68, 26, 39, 39, 45, 62, 26, 32, 26, 42, 56, 42, 52, 52, 54, 49, 53, 47, 56, 53,
  31, 31, 62, 62, 62, 48, 90, 59, 59, 56, 65, 58, 53, 65, 71, 33, 33, 64, 54, 83, 68, 65, 55, 65, 62, 53, 59, 66, 60,
  89, 60, 58, 55, 42, 42, 42, 62, 48, 46, 48, 52, 41, 53, 46, 33, 50, 55, 29, 28, 52, 28, 83, 56, 50, 54, 52, 42, 42,
  34, 55, 48, 74, 49, 48, 43, 45, 42, 45, 62];
const ITALIC = [24, 34, 45, 62, 55, 97, 67, 26, 39, 39, 45, 62, 26, 32, 26, 42, 56, 42, 50, 50, 53, 48, 53, 47, 55, 53,
  31, 31, 62, 62, 62, 49, 90, 60, 59, 56, 65, 57, 53, 65, 72, 33, 33, 62, 53, 83, 68, 65, 55, 65, 63, 54, 58, 65, 60,
  87, 61, 58, 55, 42, 42, 42, 62, 48, 46, 49, 52, 40, 53, 44, 32, 51, 53, 29, 29, 50, 28, 80, 54, 49, 53, 51, 42, 42,
  36, 55, 47, 73, 49, 53, 45, 45, 42, 45, 62];

const f = (n) => String(Math.round(n * 10) / 10);
const f3 = (n) => String(Math.round(n * 1000) / 1000);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const textWidth = (s, size, table = ROMAN) => [...s].reduce((w, ch) => w + (table[ch.charCodeAt(0) - 32] ?? 55), 0) * size / 100;

function dtext(x, y, s, size, o = {}) {
  const { italic = false, anchor, fill, attrs = '' } = o;
  return `<text class="d" x="${f(x)}" y="${f(y)}" font-size="${size}" font-weight="700"${italic ? ' font-style="italic"' : ''}` +
    ` textLength="${f(textWidth(s, size, italic ? ITALIC : ROMAN))}" lengthAdjust="spacingAndGlyphs"${anchor ? ` text-anchor="${anchor}"` : ''} fill="${fill}"${attrs}>${esc(s)}</text>`;
}
function mtext(x, y, s, size, o = {}) {
  const { weight, ls, anchor, fill, attrs = '' } = o;
  return `<text x="${f(x)}" y="${f(y)}" font-size="${size}"${weight ? ` font-weight="${weight}"` : ''}${ls ? ` letter-spacing="${ls}"` : ''}` +
    `${anchor ? ` text-anchor="${anchor}"` : ''} fill="${fill}"${attrs}>${esc(s)}</text>`;
}
function doc(w, h, title, desc, css, body) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n${COPYRIGHT}\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="t d">\n` +
    `<title id="t">${esc(title)}</title>\n<desc id="d">${esc(desc)}</desc>\n` +
    `<style>\ntext{font-family:${MONO}}.d{font-family:${DISPLAY};font-variant-numeric:lining-nums}\n${css}\n${RM}\n</style>\n${body}\n</svg>\n`;
}
const sheet = (P, w, h) => `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="3" fill="${P.panel}" stroke="${P.line2}"/>`;
const shadow = (P, x, y, w, h, d = 4) => `<rect x="${f(x + d)}" y="${f(y + d)}" width="${f(w)}" height="${f(h)}" fill="${P.text}" fill-opacity=".14"/>`;
function cornerTicks(P, w, h, m = 6, len = 9) {
  const a = m + 0.5, r = w - a, b = h - a;
  return `<path d="M${a},${a + len}V${a}h${len}M${r - len},${a}H${r}v${len}M${r},${b - len}V${b}h-${len}M${a + len},${b}H${a}v-${len}" fill="none" stroke="${P.line2}"/>`;
}
function cropTicks(P, x, y, w, h, gap = 6, len = 8) {
  const r = x + w, b = y + h;
  return `<path d="M${x - gap - len},${y}h${len}M${x},${y - gap - len}v${len}M${r + gap},${y}h${len}M${r},${y - gap - len}v${len}` +
    `M${x - gap - len},${b}h${len}M${x},${b + gap}v${len}M${r + gap},${b}h${len}M${r},${b + gap}v${len}" fill="none" stroke="${P.line2}"/>`;
}
function pegBar(P, cx, cy, s = 1) {
  const slot = (x) => `<rect x="${f(x - 13 * s)}" y="${f(cy - 3.5 * s)}" width="${f(26 * s)}" height="${f(7 * s)}" rx="${f(3.5 * s)}"/>`;
  return `<g fill="${P.well}" stroke="${P.line2}">${slot(cx - 64 * s)}<circle cx="${cx}" cy="${cy}" r="${f(5 * s)}"/>${slot(cx + 64 * s)}</g>`;
}
function ruled(P, w, y0, y1) {
  let thin = '', strong = '';
  for (let i = 1; i <= 40 && y0 + (i - 1) * 24 < y1; i++) {
    const seg = `M1,${y0 + (i - 1) * 24 + 0.5}H${w - 1}`;
    if (i % 4 === 0) strong += seg; else thin += seg;
  }
  return `<path d="${thin}" stroke="${P.line}" stroke-opacity=".5"/>` + (strong ? `<path d="${strong}" stroke="${P.line}"/>` : '');
}
function ruler(color, x0, x1, yb, n, major, hMinor = 3.5, hMajor = 8, op = 0.7) {
  let d = '';
  for (let i = 0; i <= n; i++) d += `M${f(x0 + (x1 - x0) * i / n)},${yb}v-${i % major === 0 ? hMajor : hMinor}`;
  return `<path d="${d}" stroke="${color}" stroke-opacity="${op}"/>`;
}
const dpath = (cx, cy, r) => `M${f(cx)},${f(cy - r)}l${r},${r}-${r},${r}-${r},-${r}z`;
const playhead = (P, y0, y1) => `<line x1="0" y1="${y0 + 8}" x2="0" y2="${y1}" stroke="${P.coral}" stroke-width="1.6"/>` +
  `<path d="M-6,${y0}h12v7l-6,6-6,-6z" fill="${P.coral}"/>`;
const ghosts = (P, pts, r) =>
  pts.map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${P.panel}" stroke="${P.text}" stroke-width="1.1"/>`).join('');
const anim = (name, dur, timing = 'linear', delay = 0) => `animation:${name} ${f3(dur)}s ${timing}${delay ? ` ${f3(delay)}s` : ''} infinite both`;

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
function makeSpring(z, zw) {
  const w = zw / z, wd = w * Math.sqrt(1 - z * z);
  const x = (u) => 1 - Math.exp(-z * w * u) * (Math.cos(wd * u) + (z * w / wd) * Math.sin(wd * u));
  return (t) => (t <= 0 ? 0 : t >= 1 ? 1 : x(t) + t * (1 - x(1)));
}
const spring = makeSpring(0.62, 5);
const elastic = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1);
const linear = (t) => Math.min(1, Math.max(0, t));
linear.css = 'linear';
function bounce(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t - 1.5 / d) ** 2 + 0.75;
  if (t < 2.5 / d) return n * (t - 2.25 / d) ** 2 + 0.9375;
  return n * (t - 2.625 / d) ** 2 + 0.984375;
}
const steps7 = (t) => (t >= 1 ? 1 : Math.floor(t * 7 + 1e-9) / 7);
steps7.css = 'steps(7)';
const E = {
  linear, in: cubic(0.42, 0, 1, 1), out: cubic(0, 0, 0.58, 1), inOut: cubic(0.42, 0, 0.58, 1),
  expoOut: cubic(0.16, 1, 0.3, 1), back: cubic(0.34, 1.56, 0.64, 1), elastic, spring, bounce, steps7,
};

function moveKF(name, axis, a, b, endPct, ease, step = 1) {
  const tr = (v) => (axis === 'x' ? `translate(${f(v)}px,0)` : `translate(0,${f(v)}px)`);
  if (ease.css) return `@keyframes ${name}{0%{transform:${tr(a)};animation-timing-function:${ease.css}}${endPct}%,100%{transform:${tr(b)}}}`;
  let s = `@keyframes ${name}{`;
  for (let p = 0; p <= endPct + 1e-9; p += step) s += `${f3(p)}%{transform:${tr(a + (b - a) * ease(p / endPct))}}`;
  return s + `100%{transform:${tr(b)}}}`;
}
function curvePath(ease, X, Y) {
  if (ease === E.linear) return `M${f(X(0))},${f(Y(0))}L${f(X(1))},${f(Y(1))}`;
  if (ease === E.steps7) return 'M' + [...Array(8)].map((_, i) => `${f(X(i / 8))},${f(Y(i / 7))}H${f(X((i + 1) / 8))}`).join('L');
  if (ease.bez) {
    const [a, b, c, d] = ease.bez;
    return `M${f(X(0))},${f(Y(0))}C${f(X(a))},${f(Y(b))} ${f(X(c))},${f(Y(d))} ${f(X(1))},${f(Y(1))}`;
  }
  return 'M' + [...Array(61)].map((_, i) => `${f(X(i / 60))},${f(Y(ease(i / 60)))}`).join('L');
}

const B = { W: 1280, H: 460, DUR: 8, STILL: 5.2, T0: 150, T1: 1248, RULER_Y: 292, LANE_Y: 318, LANE_H: 22, LANE_GAP: 5 };
const tx = (s) => +(B.T0 + s * (B.T1 - B.T0) / B.DUR).toFixed(1);
const laneY = (i) => B.LANE_Y + i * (B.LANE_H + B.LANE_GAP);

function bannerCss() {
  const D = B.DUR;
  return `.lab{font-size:12.5px;font-weight:700;letter-spacing:.14em}
.clip{font-size:12px;font-weight:600}
.ph{${anim('ph', D)}}@keyframes ph{from{transform:translate(${B.T0}px,0)}to{transform:translate(${B.T1}px,0)}}
.kf{transform-box:fill-box;transform-origin:center;${anim('kf', D, M.easeOut)}}@keyframes kf{0%{transform:scale(1.8)}9%,100%{transform:scale(1)}}
.word{${anim('word', D, M.easeOut)}}@keyframes word{0%{transform:translate(0,96px)}9%,100%{transform:translate(0,0)}}
.rule{transform-box:fill-box;transform-origin:0 50%;${anim('rule', D, M.easeInOut)}}@keyframes rule{0%,3%{transform:scaleX(0)}12%,100%{transform:scaleX(1)}}
.pop{transform-box:fill-box;transform-origin:50% 100%;${anim('pop', D, M.spring)}}@keyframes pop{0%,6%{transform:scale(.9)}12%,100%{transform:scale(1)}}
.bx{${anim('bx', 4)}}@keyframes bx{0%,100%{transform:translate(0,0)}50%{transform:translate(380px,0)}}
.by{${anim('by', 1, 'cubic-bezier(.3,0,.7,.4)')}}@keyframes by{0%,100%{transform:translate(0,-96px);animation-timing-function:cubic-bezier(.4,0,1,1)}50%{transform:translate(0,0);animation-timing-function:cubic-bezier(0,0,.6,1)}}
.sq{transform-box:fill-box;transform-origin:50% 100%;${anim('sq', 1)}}@keyframes sq{0%,36%{transform:scale(1,1)}46%{transform:scale(.9,1.14)}50%{transform:scale(1.35,.66)}56%{transform:scale(.92,1.1)}70%,100%{transform:scale(1,1)}}
.sh{transform-box:fill-box;transform-origin:center;${anim('sh', 1, 'ease-in-out')}}@keyframes sh{0%,100%{transform:scale(.45)}50%{transform:scale(1)}}
.orb{${anim('orb', D)}}@keyframes orb{to{transform:rotate(360deg)}}
.orb2{${anim('orb2', 4)}}@keyframes orb2{to{transform:rotate(-360deg)}}
.eq{transform-box:fill-box;transform-origin:50% 100%;${anim('eq', 0.5, M.easeOut)}}@keyframes eq{0%{transform:scaleY(1)}70%,100%{transform:scaleY(.28)}}
.sec{${anim('sec', D, `steps(${D})`)}}@keyframes sec{from{transform:translate(0,0)}to{transform:translate(0,-${D * 16}px)}}
.fr1{${anim('fr1', 1, 'steps(6)')}}@keyframes fr1{from{transform:translate(0,0)}to{transform:translate(0,-96px)}}
.fr2{${anim('fr2', 1 / 6, 'steps(10)')}}@keyframes fr2{from{transform:translate(0,0)}to{transform:translate(0,-160px)}}`;
}

function bannerTop(P) {
  const slot = 8.6, xs = [...Array(8)].map((_, i) => f(1000 + slot * i + slot / 2));
  const col = (n) => Array(n).fill('0').join(' ');
  const ys = (n) => [...Array(n)].map((_, i) => i * 16).join(' ');
  const digits = (n) => [...Array(n)].map((_, i) => i).join('');
  const sIdx = Math.floor(B.STILL), fr = Math.round((B.STILL % 1) * 60);
  const reel = (cls, x, shift, n) => `<g transform="translate(${x},25)" clip-path="url(#tc)"><g class="${cls}" transform="translate(0,${-shift * 16})">` +
    `<text x="${col(n)}" y="${ys(n)}">${digits(n)}</text></g></g>`;
  return ruler(P.line2, 0, B.W, 40, 160, 6, 3, 7) + `<path d="M0,40.5H${B.W}" stroke="${P.text}"/>` +
    `<rect x="24" y="14" width="12" height="12" fill="${P.coral}"/>` +
    `<text x="48" y="25" class="lab" fill="${P.text}">MOTION STUDIO</text>` +
    mtext(184, 25, '/ claude-motion.comp', 12, { fill: P.dim }) + pegBar(P, B.W / 2, 19) +
    mtext(1100, 25, '60 fps  1920x1080', 12, { fill: P.dim }) +
    `<g font-size="12.5" font-weight="700" fill="${P.coral}" text-anchor="middle">` +
    `<text x="${xs.slice(0, 4).join(' ')}" y="25">00:0</text><text x="${xs[5]}" y="25">:</text>` +
    reel('sec', xs[4], sIdx, 8) + reel('fr1', xs[6], Math.floor(fr / 10), 6) + reel('fr2', xs[7], fr % 10, 10) + `</g>`;
}

function bannerTitle(P) {
  const a = 'Motion', b = 'Studio', gap = ROMAN[0] / 100;
  const raw = textWidth(a, 100) + gap * 100 + textWidth(b, 100, ITALIC);
  const size = Math.min(104, Math.floor(100 * 640 / raw));
  const xb = 38 + textWidth(a, size) + gap * size;
  return mtext(40, 66, `PLATE 00 / ${TOTAL} TECHNIQUES IN MOTION`, 11, { fill: P.coral, ls: '2px', weight: 700 }) +
    `<g clip-path="url(#wm)"><g class="word">${dtext(38, 152, a, size, { fill: P.text })}${dtext(xb, 152, b, size, { italic: true, fill: P.coral })}</g></g>` +
    `<path class="rule" d="M40,164.5H692v-7" fill="none" stroke="${P.text}"/>` +
    mtext(40, 186, 'what Claude can animate, what it is called, how to ask for it', 15, { fill: P.dim });
}

function bannerStats(P) {
  const stats = [[TOTAL, 'techniques', P.coral], [perCat('play').n, 'toys to play', P.amber], [LIVE, 'run live', P.cyan], [REELS, 'code-made reels', P.green]];
  return stats.map(([n, label, color], i) => {
    const x = 40 + i * 164;
    return `<g class="pop" style="animation-delay:${f3(i * M.staggerMs * 2 / 1000)}s">${shadow(P, x, 204, 150, 70)}` +
      `<rect x="${x}.5" y="204.5" width="149" height="69" rx="2" fill="${P.panel}" stroke="${P.line2}"/>` +
      `<rect x="${x}" y="204" width="5" height="70" fill="${color}"/>` +
      dtext(x + 18, 245, String(n), 36, { fill: P.text }) + mtext(x + 18, 263, label, 11.5, { fill: P.dim }) + `</g>`;
  }).join('\n');
}

function bannerViewer(P) {
  const D = PLATE, o = [shadow(P, 720, 58, 528, 216), cropTicks(P, 720.5, 58.5, 527, 215, 9, 7)];
  o.push(`<rect x="720.5" y="58.5" width="527" height="215" fill="${P.plate}" stroke="${P.text}"/><g clip-path="url(#vw)">`);
  let grid = '';
  for (let i = 0; i <= 14; i++) grid += `M${984 + (i - 7) * 40},196L${984 + (i - 7) * 150},276`;
  for (const y of [196, 206, 220, 240, 266]) grid += `M720,${y}H1248`;
  o.push(`<path d="${grid}" stroke="${D.line2}" stroke-opacity=".45" fill="none"/>`);
  o.push(`<g transform="translate(1130,128)"><circle r="46" fill="none" stroke="${D.line2}"/><circle r="28" fill="none" stroke="${D.line2}"/>` +
    `<g class="orb"><circle cx="46" cy="0" r="8" fill="${D.cyan}"/><circle cx="-46" cy="0" r="4" fill="none" stroke="${D.cyan}" stroke-width="1.5"/></g>` +
    `<g class="orb2"><circle cx="0" cy="-28" r="6" fill="${D.amber}"/></g><path d="${dpath(0, 0, 12)}" fill="${D.text}"/></g>`);
  for (let i = 0; i < 9; i++) {
    const h = 20 + Math.round(26 * Math.abs(Math.sin(i * 1.7 + 0.6)));
    o.push(`<rect class="eq" style="animation-delay:${f3(-0.5 * ((i * 3) % 9) / 9)}s" x="${1096 + i * 15}" y="${262 - h}" width="9" height="${h}" fill="${[D.coral, D.amber, D.green][i % 3]}"/>`);
  }
  o.push(`<g transform="translate(772,230)"><g class="bx" transform="translate(150,0)"><ellipse class="sh" cx="0" cy="4" rx="24" ry="4" fill="${D.line2}"/>` +
    `<g class="by" transform="translate(0,-50)"><g class="sq"><circle cx="0" cy="-18" r="18" fill="${D.coral}"/></g></g></g></g></g>`);
  o.push(mtext(734, 78, 'VIEWER  squash and stretch, orbit, beat', 11, { fill: D.dim, ls: '.06em' }));
  return o.join('\n');
}

function bannerClip(P, a, b, y, color, label) {
  const x = tx(a), w = tx(b) - x, LH = B.LANE_H;
  const diamond = (s) => `<path class="kf" style="animation-delay:${f3(s - B.DUR)}s" d="${dpath(tx(s), y + LH / 2, 5.5)}" fill="${color}" stroke="${P.well}" stroke-width="1.5"/>`;
  return `<rect x="${x}" y="${y + 1}" width="${f(w)}" height="${LH - 2}" fill="${color}" fill-opacity=".14" stroke="${color}" stroke-opacity=".75"/>` +
    `<rect x="${x}" y="${y + 1}" width="3" height="${LH - 2}" fill="${color}"/>` +
    `<text x="${f(x + 11)}" y="${y + LH / 2 + 4.2}" class="clip" fill="${color}">${label}</text>` + diamond(a) + diamond(b);
}

function bannerAudio(P) {
  const y = laneY(4), mid = y + B.LANE_H / 2, half = B.LANE_H / 2 - 2, pps = (B.T1 - B.T0) / B.DUR;
  let wf = '';
  for (let x = tx(0) + 1; x < tx(B.DUR); x += 4) {
    const s = (x - B.T0) / pps, beat = Math.exp(-((s % 0.5) * 9));
    const n = 0.35 + 0.35 * Math.abs(Math.sin(s * 17.3) * Math.sin(s * 5.1 + 1)) + 0.5 * beat;
    const a = Math.round(Math.min(half, half * n));
    wf += `M${Math.round(x)},${mid - a}v${2 * a}`;
  }
  return `<rect x="24" y="${y + 5}" width="4" height="${B.LANE_H - 10}" fill="${P.cyan}"/><text x="38" y="${mid + 4.5}" class="lab" fill="${P.text}">AUDIO</text>` +
    `<path d="${wf}" stroke="${P.cyan}" stroke-width="1.5"/>`;
}

function bannerTimeline(P) {
  const { W, H, RULER_Y: RY, DUR, LANE_H: LH } = B, o = [];
  o.push(`<rect x="0" y="${RY - 6}" width="${W}" height="${H - RY + 6}" fill="${P.well}"/><path d="M0,${RY - 5.5}H${W}" stroke="${P.text}"/><path d="M${B.T0 - 11.5},${RY - 5}V${H}" stroke="${P.line2}"/>`);
  o.push(mtext(24, RY + 12, 'TRACKS', 12, { fill: P.dim, ls: '.14em' }));
  o.push(ruler(P.line2, tx(0), tx(DUR), RY + 18, DUR * 10, 10, 3.5, 11, 1));
  for (let i = 0; i < DUR; i++) o.push(mtext(tx(i) + 4, RY + 10, `00:0${i}`, 11, { fill: P.dim }));
  const lanes = [
    ['PLAY', P.amber, [[0.1, 2.6, 'poke a jelly critter'], [2.8, 5.4, 'crank the music box'], [5.6, 7.9, 'break the ice']]],
    ['TYPE', P.coral, [[0.4, 2.2, 'scramble decode'], [2.5, 4.4, 'split-flap board'], [4.8, 7.6, 'particle text']]],
    ['GPU', P.violet, [[0.1, 3.9, '400,000 particles'], [4.1, 6.4, 'ray-marched blobs'], [6.6, 7.9, 'black hole']]],
    ['3D', P.green, [[0.3, 2.8, 'rigid-body smash'], [3.2, 5.8, 'Blender cloth'], [6.0, 7.8, 'Unreal Niagara']]],
  ];
  lanes.forEach(([name, color, clips], i) => {
    const y = laneY(i);
    o.push(`<rect x="24" y="${y + 5}" width="4" height="${LH - 10}" fill="${color}"/><text x="38" y="${y + LH / 2 + 4.5}" class="lab" fill="${P.text}">${name}</text>`);
    for (const [a, b, label] of clips) o.push(bannerClip(P, a, b, y, color, label));
  });
  o.push(bannerAudio(P));
  const bottom = laneY(5) - B.LANE_GAP;
  o.push(`<g class="ph" transform="translate(${tx(B.STILL)},0)"><path d="M0,${RY + 8}V${bottom + 6}" stroke="${P.coral}" stroke-width="1.6"/>` +
    `<path d="M-8,${RY - 3}h16v9l-8,8-8,-8z" fill="${P.coral}"/></g>`);
  return o.join('\n');
}

function drawBanner(P) {
  const { W, H } = B, toys = perCat('play').n;
  const body = [`<defs><clipPath id="panel"><rect width="${W}" height="${H}" rx="3"/></clipPath>` +
    `<clipPath id="wm"><rect x="32" y="72" width="664" height="86"/></clipPath>` +
    `<clipPath id="vw"><rect x="721" y="59" width="526" height="214"/></clipPath>` +
    `<clipPath id="tc"><rect x="-6" y="-12" width="12" height="16"/></clipPath></defs>`,
  `<g clip-path="url(#panel)"><rect width="${W}" height="${H}" fill="${P.panel}"/>`, ruled(P, W, 64, B.RULER_Y - 8),
  bannerTop(P), bannerTitle(P), bannerStats(P), bannerViewer(P), bannerTimeline(P), `</g>`,
  `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="3" fill="none" stroke="${P.line2}"/>`];
  return doc(W, H, 'Motion Studio',
    `Motion Studio drawn as the printer's proof of a motion editor: ${TOTAL} techniques, ${toys} toys to play, ${LIVE} that run live and ${REELS} code-made reels, a viewer plate with a bouncing ball, an orbit and beat bars, and five tracks under a moving playhead.`,
    bannerCss(), body.join('\n'));
}

const CHAPTERS = [
  ['reels', 'Reels', C.coral, 'expo-out', E.expoOut, `${REELS} videos where every frame comes from code`],
  ['quick-start', 'Quick start', C.cyan, 'ease-out', E.out, 'Open one file. No install, no server'],
  ['playground', 'Playground', C.amber, 'bounce', E.bounce, `${perCat('play').n} toys to poke, drag, pluck and break`],
  ['combos', 'Combos', C.violet, 'ease-in-out', E.inOut, `${perCat('combo').n} shots that each combine two or three techniques`],
  ['workbench', 'Workbench', C.cyan, 'spring', E.spring, 'Seven instruments that write motion code'],
  ['styles', 'Styles', C.amber, 'back', E.back, 'Art history as motion, and styles invented here'],
  ['tutorial', 'Tutorial', C.green, 'ease-in-out', E.inOut, 'How a video is made, the words, and how to ask'],
  ['cheat-sheet', 'Cheat sheet', C.violet, 'spring', E.spring, 'A prompt template and which tool to ask for'],
  ['catalog', 'Catalog', C.coral, 'back', E.back, `${TOTAL} techniques, each with a preview and its prompt`],
  ['tools', 'Tools', C.cyan, 'elastic', E.elastic, 'What made each part'],
  ['reproduce', 'Reproduce', C.green, 'steps(7)', E.steps7, 'Rebuild any clip, reel, image or check'],
  ['license', 'License', C.dim, 'linear', E.linear, 'MIT, credits and maintenance'],
];

function trackCss(ease, G) {
  const DUR = 8, RUN = 22;
  return `.nar{display:none}\n@media (max-width:600px){.wide{display:none}.nar{display:inline}}\n` +
    `.ph{${anim('ph', DUR)}}\n${moveKF('ph', 'x', 150, 1010, RUN, ease, 0.5)}\n` +
    `.gx{${anim('gx', DUR)}}\n${moveKF('gx', 'x', 0, G.W, RUN, E.linear)}\n.gy{${anim('gy', DUR)}}\n${moveKF('gy', 'y', 0, -G.H, RUN, ease, 0.5)}\n` +
    `.ln{${anim('ln', DUR, M.easeOut)}}@keyframes ln{0%{opacity:0;transform:translate(-26px,0)}9%,100%{opacity:1;transform:translate(0,0)}}\n` +
    `.rule{transform-box:fill-box;transform-origin:0 50%;${anim('rule', DUR, M.easeInOut)}}@keyframes rule{0%{transform:scaleX(0)}12%,100%{transform:scaleX(1)}}`;
}

function drawTrack(P, idx) {
  const [, label, key, easeName, ease, line] = CHAPTERS[idx];
  const W = 1280, H = 96, num = String(idx).padStart(2, '0'), color = P[key], G = { X: 1084, W: 146, Y: 74, H: 40 };
  const curve = curvePath(ease, (t) => G.X + t * G.W, (v) => G.Y - v * G.H);
  const o = [sheet(P, W, H), ruled(P, W, 24, H - 2), cornerTicks(P, W, H), pegBar(P, W / 2, 10, 0.7), `<g class="wide">`];
  o.push(`<rect x="20" y="16" width="6" height="64" fill="${color}"/>`);
  o.push(dtext(40, 72, num, 62, { fill: P.text }));
  o.push(`<path d="M126.5,16V80" stroke="${P.line2}"/>`);
  o.push(mtext(150, 29, `TRACK ${num} / ${label.toUpperCase()}`, 11, { fill: P.coral, ls: '2px', weight: 700 }));
  o.push(`<g class="ln">${dtext(150, 59, line, 28, { fill: P.text })}</g>`);
  o.push(ruler(P.line2, 150, 1010, 80, 43, 5, 3, 7, 1));
  o.push(`<path class="rule" d="M150,80.5H1010.5v-9" fill="none" stroke="${P.text}"/>`);
  o.push(`<g class="ph" transform="translate(1010,0)">${playhead(P, 66, 87)}</g>`);
  o.push(shadow(P, G.X - 16, 14, G.W + 36, 68) + `<rect x="${G.X - 15.5}" y="14.5" width="${G.W + 35}" height="67" rx="2" fill="${P.panel}" stroke="${P.line2}"/>`);
  o.push(mtext(G.X + G.W + 12, 75, easeName, 11.5, { fill: P.dim, anchor: 'end' }));
  o.push(`<path d="${curve}" fill="none" stroke="${P.text}" stroke-width="2" stroke-linejoin="round"/>`);
  o.push(`<g transform="translate(${G.X},${G.Y})"><g class="gx" transform="translate(${G.W},0)"><g class="gy" transform="translate(0,${-G.H})"><circle r="4.5" fill="${P.coral}"/></g></g></g>`);
  o.push(`</g><g class="nar">`);
  o.push(`<rect x="20" y="16" width="10" height="64" fill="${color}"/>`);
  o.push(dtext(52, 74, num, 72, { fill: P.text }));
  o.push(mtext(200, 63, easeName, 48, { fill: P.dim }));
  o.push(`</g>`);
  return doc(W, H, `Track ${num}: ${line}`, `Chapter header ${num}: ${line}. A playhead crosses it with ${easeName} motion.`, trackCss(ease, G), o.join('\n'));
}

function drawNav(P, idx) {
  const [, label, key] = CHAPTERS[idx];
  const num = String(idx).padStart(2, '0'), color = P[key], NW = Math.round(textWidth(label, 17) + 66), NH = 40, run = NW - 20 - 22;
  const n = [`<rect x="3.5" y="3.5" width="${NW - 4}" height="${NH - 4}" fill="${P.text}" fill-opacity=".14"/>`,
    `<rect x=".5" y=".5" width="${NW - 4}" height="${NH - 4}" rx="2" fill="${P.panel}" stroke="${P.line2}"/>`];
  n.push(mtext(11, 23, num, 12.5, { fill: color, weight: 700 }));
  n.push(dtext(37, 24, label, 17, { fill: P.text }));
  n.push(`<path d="M8,30.5H${NW - 12}" stroke="${P.line2}"/>`);
  n.push(`<g transform="translate(8,29)"><rect class="run" width="22" height="3" fill="${color}"/></g>`);
  return doc(NW, NH, label, `Jump to ${label}.`,
    `.run{${anim('run', 4, M.easeInOut, idx * 0.2)}}@keyframes run{0%,100%{transform:translate(0,0)}50%{transform:translate(${run}px,0)}}`, n.join('\n'));
}

const PL = { W: 1280, H: 240, NW: 232, GAP: 88, NX: 44, NY: 52, NH: 164, PORT: 92, LOOP: 4 };
const NODES = [['coral', 'INPUT', 'You describe it'], ['violet', 'CODE', 'Claude writes code'],
  ['cyan', 'RENDER', 'A renderer draws every frame'], ['amber', 'ENCODE', 'FFmpeg makes the MP4']];

function chip(P, x, y, s, color) {
  const w = s.length * 7.4 + 12;
  return [`<rect x="${f(x)}" y="${y}" width="${f(w)}" height="20" rx="2" fill="${color}" fill-opacity=".1" stroke="${color}" stroke-opacity=".75"/>` +
    mtext(x + w / 2, y + 14, s, 12, { anchor: 'middle', fill: P.text }), w];
}
function chipRow(P, x, y, names, color, maxX, cls = '') {
  let xx = x, yy = y, out = '';
  names.forEach((s, k) => {
    const w = s.length * 7.4 + 12;
    if (xx + w > maxX) { xx = x; yy += 28; }
    const c = chip(P, xx, yy, s, color)[0];
    out += cls ? `<g class="${cls}" style="animation-delay:${f3(k * 0.25)}s">${c}</g>` : c;
    xx += w + 6;
  });
  return out;
}

function pipelineWires(P) {
  const o = [], len = PL.GAP - 34;
  for (let i = 0; i < 3; i++) {
    const a = PL.NX + i * (PL.NW + PL.GAP) + PL.NW, color = P[NODES[i][0]];
    o.push(`<path d="M${f(a)},${PL.PORT}H${f(a + PL.GAP)}" stroke="${P.text}"/>`);
    for (let j = 0; j < 3; j++) {
      const park = len * (0.15 + 0.35 * j), delay = -PL.LOOP * (1 - j / 3) - i * 0.4;
      o.push(`<g transform="translate(${f(a + 10)},${PL.PORT - 5})"><g class="tile" style="animation-delay:${f3(delay)}s" transform="translate(${f(park)},0)">` +
        `<rect width="14" height="10" fill="${P.panel}" stroke="${color}"/><rect x="3" y="3" width="8" height="4" fill="${color}"/></g></g>`);
    }
  }
  return [o.join('\n'), `.tile{${anim('tile', PL.LOOP)}}@keyframes tile{0%{transform:translate(0,0);opacity:0}12%{opacity:1}85%{opacity:1}100%{transform:translate(${len}px,0);opacity:0}}\n`];
}

function nodeInput(P, x, cy, color) {
  return [['length', '60 s'], ['look', 'dark, warm'], ['timing', 'on the beat']].map(([k, v], r) => {
    const yy = cy + 6 + r * 28;
    return `<rect x="${f(x + 14)}" y="${yy + 4}" width="8" height="8" fill="none" stroke="${color}" stroke-width="1.5"/>` +
      mtext(x + 30, yy + 12, k, 12, { fill: P.text }) + mtext(x + PL.NW - 14, yy + 12, v, 12, { fill: P.dim, anchor: 'end' });
  }).join('');
}
function nodeRender(P, x, cy, color) {
  const cx = x + 14, vals = [1, 450, 900, 1350, 1800, 2250, 2700, 3150, 3600].map((v) => String(v).padStart(4, '0'));
  const sx = [0, 1, 2, 3].map((k) => f(k * 8.6 + 4.3)).join(' '), fx = x + PL.NW - 14 - 4 * 8.6 - 46, fy = cy + 42;
  const body = chipRow(P, cx, cy, ['Chrome on the GPU', 'Blender', 'Remotion'], color, x + PL.NW - 6) +
    mtext(fx - 6, fy, 'frame', 12, { fill: P.dim, anchor: 'end' }) +
    `<g transform="translate(${f(fx)},${fy})" clip-path="url(#fc)"><g class="cnt" transform="translate(0,-${8 * 16})" font-weight="700" fill="${P.text}" text-anchor="middle">` +
    vals.map((v, k) => `<text x="${sx}" y="${k * 16}">${v}</text>`).join('') + `</g></g>` + mtext(fx + 4 * 8.6 + 4, fy, '/3600', 12, { fill: P.dim }) +
    `<rect x="${f(cx)}" y="${cy + 62}" width="${PL.NW - 28}" height="4" fill="${P.line}"/><rect class="bar" x="${f(cx)}" y="${cy + 62}" width="${PL.NW - 28}" height="4" fill="${color}"/>` +
    mtext(cx, cy + 86, '60 fps, 1920x1080', 12, { fill: P.dim });
  const css = `.cnt{${anim('cnt', PL.LOOP, 'linear')}}@keyframes cnt{0%{transform:translate(0,0);animation-timing-function:steps(8,end)}90%,100%{transform:translate(0,-128px)}}\n` +
    `.bar{transform-box:fill-box;transform-origin:0 50%;${anim('bar', PL.LOOP)}}@keyframes bar{0%{transform:scaleX(0)}90%,100%{transform:scaleX(1)}}\n`;
  return [body, css];
}
function nodeBody(P, i, x, cy, color) {
  const cx = x + 14, maxX = x + PL.NW - 12;
  if (i === 0) return [nodeInput(P, x, cy, color), ''];
  if (i === 1) {
    return [chipRow(P, cx, cy, ['shaders', 'Canvas', 'React', 'Python', 'Blender scripts'], color, maxX) + mtext(cx, cy + 82, 'one file per shot', 12, { fill: P.dim }), ''];
  }
  if (i === 2) return nodeRender(P, x, cy, color);
  return [chipRow(P, cx, cy, ['H.264', 'WebM', 'GIF', 'ProRes'], color, maxX, 'chip') + mtext(cx, cy + 42, 'ffmpeg -i f/%04d.png', 12, { fill: P.dim }) +
    mtext(cx, cy + 62, '-c:v libx264 out.mp4', 12, { fill: P.dim }) + mtext(cx, cy + 86, 'one command per format', 12, { fill: P.dim }),
  `.chip{${anim('chip', PL.LOOP, M.easeOut)}}@keyframes chip{0%,70%{opacity:.25}78%,100%{opacity:1}}\n`];
}

function drawPipeline(P) {
  const { W, H, NW, NY, NH, PORT } = PL, [wires, wireCss] = pipelineWires(P);
  const o = [`<defs><clipPath id="fc"><rect x="0" y="-12" width="${4 * 8.6}" height="16"/></clipPath></defs>`, sheet(P, W, H), cornerTicks(P, W, H)];
  let css = wireCss;
  o.push(mtext(44, 33, 'PIPELINE', 11, { fill: P.coral, ls: '2px', weight: 700 }));
  o.push(mtext(1236, 33, 'prompt > code > frames > MP4', 12, { fill: P.dim, anchor: 'end' }));
  o.push(wires);
  NODES.forEach(([key, kind, title], i) => {
    const x = PL.NX + i * (NW + PL.GAP), color = P[key], [body, extra] = nodeBody(P, i, x, NY + 72, color);
    o.push(shadow(P, x, NY, NW, NH) + `<rect x="${f(x + 0.5)}" y="${NY + 0.5}" width="${NW - 1}" height="${NH - 1}" rx="2" fill="${P.panel}" stroke="${P.line2}"/>`);
    o.push(`<rect x="${f(x)}" y="${NY}" width="${NW}" height="4" fill="${color}"/>`);
    o.push(mtext(x + 14, NY + 25, `0${i + 1} ${kind}`, 11, { fill: color, weight: 700, ls: '2px' }));
    o.push(dtext(x + 14, NY + 48, title, 15, { fill: P.text }));
    o.push(`<path d="M${f(x + 1)},${NY + 60.5}h${NW - 2}" stroke="${P.line}"/>`);
    if (i > 0) o.push(`<rect x="${f(x - 4.5)}" y="${PORT - 4.5}" width="9" height="9" fill="${P.panel}" stroke="${P.text}"/>`);
    if (i < 3) o.push(`<rect x="${f(x + NW - 4.5)}" y="${PORT - 4.5}" width="9" height="9" fill="${P.text}"/>`);
    o.push(body);
    css += extra;
  });
  return doc(W, H, 'How a video gets made',
    'A node graph: you describe it (length, look, timing), Claude writes code (shaders, Canvas, React, Python, Blender scripts), a renderer draws every frame (Chrome on the GPU, Blender, Remotion), and FFmpeg makes the MP4 (H.264, WebM, GIF, ProRes). Frame tiles flow along the wires.',
    css.trim(), o.join('\n'));
}

const GLYPHS = [
  ['linear', 'Linear', E.linear], ['in', 'Ease-in', E.in], ['out', 'Ease-out', E.out], ['in-out', 'Ease-in-out', E.inOut],
  ['expo-out', 'Expo-out', E.expoOut], ['back', 'Back, overshoot', cubic(0.34, 1.9, 0.64, 1)], ['elastic', 'Elastic', E.elastic],
  ['spring', 'Spring', makeSpring(0.4, 4.5)],
];

function drawGlyph(P, idx) {
  const [, name, ease] = GLYPHS[idx];
  const W = 120, H = 96, GX = 26, GW = 68, OY = 80, UNIT = 48, RUN = 70, LOOP = 2;
  const X = (t) => GX + t * GW, Y = (v) => OY - v * UNIT;
  const o = [sheet(P, W, H)];
  o.push(`<path d="M${GX},${Y(0) + 0.5}h${GW}M${GX},${Y(1) + 0.5}h${GW}M${GX + 0.5},${Y(0)}V${Y(1)}" stroke="${P.line2}" stroke-dasharray="2 3"/>`);
  o.push(`<path d="${curvePath(ease, X, Y)}" fill="none" stroke="${P.text}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`);
  o.push(ghosts(P, [...Array(7)].map((_, i) => [X(i / 6), Y(ease(i / 6))]), 2.4));
  o.push(`<g transform="translate(${GX},${OY})"><g class="gx" transform="translate(${GW},0)"><g class="gy" transform="translate(0,${-UNIT})"><circle r="4.5" fill="${P.coral}"/></g></g></g>`);
  const css = `.gx{${anim('gx', LOOP)}}\n${moveKF('gx', 'x', 0, GW, RUN, E.linear)}\n.gy{${anim('gy', LOOP)}}\n${moveKF('gy', 'y', 0, -UNIT, RUN, ease)}`;
  return doc(W, H, `${name} curve`, `The ${name.toLowerCase()} easing curve with dots at equal time steps; a vermilion dot runs the curve.`, css, o.join('\n'));
}

function drawAnatomy(P) {
  const W = 1280, H = 180, TY = 100, XA = 64, XB = 1224, DUR = 10, SWEEP = 6;
  const parts = ['Deliverable', 'Purpose', 'Look', 'Technique', 'Timeline', 'Motion feel', 'Camera', 'Text on screen', 'Sound', 'Checks'];
  const xs = parts.map((_, i) => 110 + i * ((1180 - 110) / 9));
  const o = [sheet(P, W, H), cornerTicks(P, W, H)];
  let css = `.ph{${anim('ph', DUR)}}@keyframes ph{0%{transform:translate(${XA}px,0)}${SWEEP * 10}%,100%{transform:translate(${XB}px,0)}}\n`;
  const bx0 = xs[0] - 34, bx1 = xs[4] + 34, label = 'these five do most of the work', lw = label.length * 7.4 + 20, mid = (bx0 + bx1) / 2;
  o.push(`<path d="M${f(bx0)},34V26H${f(mid - lw / 2)}M${f(mid + lw / 2)},26H${f(bx1)}V34" fill="none" stroke="${P.coral}"/>`);
  o.push(mtext(mid, 30, label, 12, { fill: P.coral, anchor: 'middle' }));
  o.push(mtext(1236, 31, '10 PARTS OF A BRIEF', 11, { fill: P.dim, anchor: 'end', ls: '2px', weight: 700 }));
  o.push(`<rect x="${XA - 8}.5" y="${TY - 9.5}" width="${XB - XA + 15}" height="19" fill="${P.well}" stroke="${P.line2}"/>`);
  o.push(`<rect x="${f(bx0)}" y="${TY - 9.5}" width="${f(bx1 - bx0)}" height="19" fill="${P.coral}" fill-opacity=".14" stroke="${P.coral}"/>`);
  o.push(ruler(P.line2, XA, XB, TY + 9, 58, 1000, 3, 3, 0.8));
  parts.forEach((name, i) => {
    const x = xs[i], big = i < 5, up = i % 2 === 0, color = big ? P.coral : P.text;
    const pct = ((x - XA) / (XB - XA)) * SWEEP * 10, num = String(i + 1).padStart(2, '0');
    o.push(`<path d="M${f(x)},${up ? 74 : 112}v14" stroke="${color}" stroke-opacity=".7"/>`);
    o.push(`<path d="${dpath(x, TY, big ? 9 : 6)}" fill="${color}" stroke="${P.panel}" stroke-width="1.5"/>`);
    o.push(`<g class="l${i}">` + (up
      ? mtext(x, 50, num, 12, { fill: big ? P.coral : P.dim, anchor: 'middle', weight: 700 }) + dtext(x, 68, name, 15, { anchor: 'middle', fill: P.text })
      : dtext(x, 141, name, 15, { anchor: 'middle', fill: P.text }) + mtext(x, 158, num, 12, { fill: big ? P.coral : P.dim, anchor: 'middle', weight: 700 })) + `</g>`);
    css += `.l${i}{${anim('l' + i, DUR)}}@keyframes l${i}{0%,${f3(Math.max(0, pct - 0.01))}%{opacity:.35}${f3(pct + 2)}%,100%{opacity:1}}\n`;
  });
  o.push(`<g class="ph" transform="translate(${XB},0)">${playhead(P, 78, 124)}</g>`);
  return doc(W, H, 'The ten parts of a motion brief',
    `Ten keyframes on one track: ${parts.join(', ')}. The first five do most of the work.`, css.trim(), o.join('\n'));
}

function hatch(id, color) {
  return `<pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.6" height="5" fill="${color}"/></pattern>`;
}

function catalogHead(P, BX) {
  return mtext(44, 33, 'CATALOG', 11, { fill: P.coral, ls: '2px', weight: 700 }) +
    `<rect x="${BX}" y="22" width="18" height="12" fill="${P.dim}"/>` + mtext(BX + 26, 32, 'live in the page', 12, { fill: P.dim }) +
    `<rect x="${BX + 170}.5" y="22.5" width="17" height="11" fill="url(#hdim)" stroke="${P.dim}"/>` + mtext(BX + 196, 32, 'rendered clip', 12, { fill: P.dim }) +
    `<text x="1236" y="32" font-size="12" font-weight="700" letter-spacing=".12em" text-anchor="end" fill="${P.dim}"><tspan fill="${P.text}">${TOTAL}</tspan> TECHNIQUES / ` +
    `<tspan fill="${P.text}">${LIVE}</tspan> LIVE / <tspan fill="${P.text}">${CLIPS}</tspan> CLIPS</text>`;
}

function drawCatalog(P) {
  const W = 1280, BX = 290, MAXW = 820, Y0 = 54, PITCH = 22, LOOP = 8;
  const rows = SECTIONS.map(([cat, name, , key]) => ({ cat, name, key, color: P[key], ...perCat(cat) }));
  const H = Y0 + rows.length * PITCH + 24, max = Math.max(...rows.map((r) => r.n));
  const keys = [...new Set(rows.filter((r) => r.clips).map((r) => r.key))];
  const o = [`<defs>${keys.map((k) => hatch('h' + k, P[k])).join('')}${hatch('hdim', P.dim)}</defs>`, sheet(P, W, H), cornerTicks(P, W, H), catalogHead(P, BX)];
  const css = `.bar{transform-box:fill-box;transform-origin:0 50%}\n` +
    `@keyframes grow{0%{transform:scaleX(0);animation-timing-function:${M.easeOut}}12%,100%{transform:scaleX(1)}}\n@keyframes fade{0%,6%{opacity:0}12%,100%{opacity:1}}`;
  let grid = '';
  for (let k = 10; k <= max; k += 10) grid += `M${f(BX + (k / max) * MAXW)},${Y0 - 4}V${Y0 + rows.length * PITCH}`;
  o.push(`<path d="${grid}" stroke="${P.line2}" stroke-opacity=".6" stroke-dasharray="2 4"/><path d="M${BX - 0.5},${Y0 - 4}V${Y0 + rows.length * PITCH}" stroke="${P.text}"/>`);
  rows.forEach((r, i) => {
    const y = Y0 + i * PITCH, w = (r.n / max) * MAXW, wl = (r.live / max) * MAXW, delay = i * M.staggerMs / 1000;
    o.push(mtext(44, y + 15, String(i + 1).padStart(2, '0'), 12, { fill: P.dim }));
    o.push(dtext(72, y + 15.5, r.name, 14, { fill: P.text }));
    let bar = '';
    if (r.live) bar += `<rect x="${BX}" y="${y + 5}" width="${f(wl)}" height="12" fill="${r.color}"/>`;
    if (r.clips) bar += `<rect x="${f(BX + wl + 0.5)}" y="${y + 5.5}" width="${f(Math.max(1, w - wl - 1))}" height="11" fill="url(#h${r.key})" stroke="${r.color}"/>`;
    o.push(`<g class="bar" style="${anim('grow', LOOP, 'linear', delay)}">${bar}</g>`);
    const detail = r.clips && r.live ? `${r.live} live / ${r.clips} clips` : r.live ? 'all live' : 'all clips';
    const lx = BX + w + 10, nw = textWidth(String(r.n), 15);
    o.push(`<g style="${anim('fade', LOOP, 'linear', delay)}">` + dtext(lx, y + 16, String(r.n), 15, { fill: P.text }) + mtext(lx + nw + 8, y + 15.5, detail, 12, { fill: P.dim }) + `</g>`);
  });
  return doc(W, H, 'The catalog at a glance',
    `The ${SECTIONS.length} catalog sections as bars, sized by technique count: ${TOTAL} in total, ${LIVE} live, ${CLIPS} clips. ` +
    rows.map((r) => `${r.name}: ${r.n}`).join('; ') + '.', css, o.join('\n'));
}

function drawFooter(P) {
  const W = 1280, H = 140, RX0 = 660, OUTX = 1196, LOOP = 10, cy = 56, chh = 34, rampX = RX0 + (OUTX - RX0) * 0.5, sec = (OUTX - RX0) / 3;
  const o = [`<defs>${hatch('fade', P.text)}</defs>`, sheet(P, W, H), cornerTicks(P, W, H)];
  const css = `.ph{${anim('ph', LOOP)}}@keyframes ph{0%{transform:translate(${RX0}px,0);animation-timing-function:${M.easeOut}}24%,100%{transform:translate(${OUTX}px,0)}}`;
  const head = 'Every frame from', xb = 44 + textWidth(head, 38) + ROMAN[0] * 0.38;
  o.push(mtext(44, 36, 'OUT POINT', 11, { fill: P.coral, ls: '2px', weight: 700 }));
  o.push(dtext(44, 80, head, 38, { fill: P.text }) + dtext(xb, 80, 'code.', 38, { italic: true, fill: P.coral }));
  o.push(`<path d="M44,92.5H600v-7" fill="none" stroke="${P.text}"/>`);
  o.push(mtext(44, 114, 'Motion Studio / (c) 2026 Dor5hacham / MIT License', 12, { fill: P.dim }));
  o.push(ruler(P.line2, RX0, OUTX, 40, 30, 10, 3, 9, 1));
  for (let i = 0; i < 3; i++) o.push(mtext(RX0 + i * sec + 4, 30, `00:5${7 + i}`, 11, { fill: P.dim }));
  o.push(`<path d="M${OUTX}.5,40V122" stroke="${P.coral}" stroke-dasharray="3 3"/>`);
  o.push(`<path d="M${OUTX},18h-34v15h34z" fill="${P.coral}"/>` + mtext(OUTX - 17, 30, 'OUT', 11, { fill: P.panel, anchor: 'middle', weight: 700 }));
  o.push(mtext(OUTX + 8, 30, '01:00', 11, { fill: P.coral }));
  o.push(`<rect x="${RX0}.5" y="${cy}.5" width="${OUTX - RX0 - 1}" height="${chh - 1}" fill="${P.coral}" fill-opacity=".14" stroke="${P.coral}"/>`);
  o.push(`<path d="M${f(rampX)},${cy + 6}L${OUTX - 2},${cy + chh - 4}V${cy + 6}z" fill="url(#fade)"/>`);
  o.push(`<rect x="${RX0}" y="${cy}" width="3" height="${chh}" fill="${P.coral}"/>` + mtext(RX0 + 12, cy + 25, 'end card', 12, { fill: P.coral, weight: 600 }));
  o.push(`<path d="M${RX0 + 4},${cy + 6}H${f(rampX)}L${OUTX - 2},${cy + chh - 4}" fill="none" stroke="${P.text}" stroke-width="1.6"/>`);
  o.push(`<path d="${dpath(rampX, cy + 6, 5)}${dpath(OUTX - 2, cy + chh - 4, 5)}" fill="${P.text}" stroke="${P.panel}"/>`);
  o.push(mtext(rampX, cy + chh + 18, 'opacity 100% to 0%: fade to black', 12, { fill: P.dim }));
  o.push(`<g class="ph" transform="translate(${OUTX},0)">${playhead(P, 44, 126)}</g>`);
  return doc(W, H, 'Out point',
    'The out point of the timeline: the playhead stops on OUT after a fade to black. Every frame from code. Motion Studio, (c) 2026 Dor5hacham, MIT License.',
    css, o.join('\n'));
}

function pieces() {
  const KB = 1024, list = [['banner', drawBanner, 40 * KB], ['pipeline', drawPipeline, 12 * KB], ['prompt-anatomy', drawAnatomy, 12 * KB],
    ['catalog-overview', drawCatalog, 14 * KB], ['footer', drawFooter, 12 * KB]];
  CHAPTERS.forEach(([slug], i) => {
    list.push([`track-${slug}`, (P) => drawTrack(P, i), 12 * KB], [`nav-${slug}`, (P) => drawNav(P, i), 12 * KB]);
  });
  GLYPHS.forEach(([slug], i) => list.push([`ease-${slug}`, (P) => drawGlyph(P, i), 12 * KB]));
  return list;
}

function lint(text, budget) {
  const why = [], bytes = Buffer.byteLength(text);
  if (/[^\x09\x0a\x0d\x20-\x7e]/.test(text)) why.push('non-ASCII character');
  if (text.split('\n')[1] !== COPYRIGHT) why.push('copyright comment is not on line 2');
  for (const bad of ['<script', 'foreignObject', 'href=', 'url(http', '@import']) if (text.includes(bad)) why.push(`contains ${bad}`);
  if (/\son[a-z]+\s*=/i.test(text)) why.push('contains an event handler attribute');
  if (bytes > budget) why.push(`${bytes} bytes is over the ${budget} byte budget`);
  if (!text.includes('@media (prefers-reduced-motion:reduce)')) why.push('no reduced-motion media query');
  return why;
}

function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const written = new Set();
  let failed = 0;
  for (const [name, draw, budget] of pieces()) {
    for (const [theme, P] of THEMES) {
      const file = `${name}-${theme}.svg`, text = draw(P);
      fs.writeFileSync(path.join(OUT, file), text);
      written.add(file);
      for (const why of lint(text, budget)) { failed++; console.error(`FAIL ${file}: ${why}`); }
      console.log(`${file.padEnd(32)} ${String(Buffer.byteLength(text)).padStart(6)} bytes`);
    }
  }
  const stale = fs.readdirSync(OUT).filter((name) => name.endsWith('.svg') && !written.has(name));
  for (const name of stale) fs.rmSync(path.join(OUT, name));
  if (stale.length) console.log(`removed ${stale.length} stale files`);
  if (failed) { console.error(`${failed} check(s) failed`); process.exit(1); }
  console.log(`wrote ${written.size} files to readme/assets/art/`);
}

main();
