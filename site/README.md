# How the site works (developer guide)

`index.html` is one static page with no build step and no server. It opens from `file://` in Chrome or Edge, so everything here follows three rules: classic `<script>` tags only (no ES modules), no `fetch` of local files, and no local images loaded into WebGL (the post-effects frame is embedded as a data URI in `catalog/fx-source.js`).

## Layout

| Path | What it holds |
|---|---|
| `css/*.css` | The page styles, one file per area, loaded in this order: `base` (tokens, layout, front page, folded parts), `header`, `learn`, `cards`, `responsive`, `make` (workbench, Director, brand kit), `motion` (reduced motion), `galley`, `views` |
| `globals.d.ts` | Global declarations for the optional TypeScript check; not loaded by the page |
| `galley.js` | The galley proof sheet: a card's notes, its full prompt with every number marked, live controls for its tweak values, Copy the proof, Copy link, Prev and Next, and `?proof=<id>` links that open it |
| `page/*.js` | The page wiring, one file per feature, loaded in this order and sharing `window.Site`: `core` (builds the cards, sidebar counts, header metrics), `chapters` (header tabs, current section, mobile menu, back to top), `index-table` (technique index), `front` (highlight cards, Motion switch, prompt anatomy), `search` (search, filters, folding, search state in the address), `views` (one section at a time, Previous and Next, `?view=all`), `history` (links to cards, Back, Forward, reload) |
| `learn/guide-core.js` | Shared helpers (`addLoop`, `addDemo`, `redraw`, `EASES`), easing/stagger/squash/anticipation demos, prompt builder |
| `learn/live-compare.js` | The with-vs-without comparisons, easing race, frames and fps |
| `learn/live-scenes.js` | Camera rig, transition player, post-effects stack, moods, "your words, live", logo reveal |
| `learn/director.js` | The Director: cuts a reel from live cards on a beat grid, with transitions, a synthesized beat and recording to WebM |
| `learn/brandkit.js` | The brand motion kit: one set of motion rules drives a logo sting, lower third, transition and loop, with tokens, prompt and recording |
| `learn/wb-*.js` | The Motion workbench instruments: easing curve editor, spring designer, stagger choreographer, motion path maker, beat and cut planner, shutter and motion blur lab, recipe mixer |
| `catalog/core.js` | The card runtime: `EX.add`, `EX.tweak`, playback bar, tweak sliders, recipe links (`mix`), shared WebGL context `EX.G` |
| `catalog/fx-source.js` | The post-effects source frame as a data URI |
| `catalog/techniques/*.js` | The live technique demos, grouped by file (type, UI, simulation, GPU, sound, libraries, built from scratch) |
| `catalog/play/*.js` | The Playground toys, one file per family |
| `catalog/combo/*.js` | The combo cards: two or three techniques in one shot |
| `catalog/styles/*.js` | The art style cards: one live card per researched art style, plus the styles invented for this project |
| `catalog/clips-meta.json` | Descriptions of every rendered clip in `media/` |
| `catalog/clips.js` | Generated from `clips-meta.json` by `scripts/build_catalog.py` |
| `catalog/engine.js` | Turns every entry of `clips.js` into a video card |
| `catalog/techniques/libs.js`, `catalog/techniques/libs-2.js` + `vendor/` | Demos built on third-party libraries (each library keeps its license file in `vendor/`; a new library also needs an entry in `THIRD_PARTY_NOTICES.md`) |
| `catalog/vendor.js` | Loads a vendor library only when a card needs it: `EX.need(files)` loads files once, and `EX.lib(files, setup)` wraps a card's `setup` so it runs when its libraries are loaded |

## One section at a time

The page shows one section at a time (`page/views.js`): each sidebar link is a view with Previous and Next links at its end, a link to any element inside a section (for example `#ex-<id>` or `#easing`) opens that section, and a search shows its matches across all catalog sections (on the Technique index view it filters the index instead). A new section needs its own sidebar link to be reachable. `index.html?view=all`, or the Show all on one page button in the sidebar, shows the whole page as one scroll; `scripts/check_site.mjs` and `scripts/make_readme_media.mjs` use it where they scroll through every card. Secondary parts of a section sit in `<details class="more">` and stay closed until the reader opens them; do not put learning demo canvases inside them, because the site check renders every canvas.

## Add a live demo

Add an `EX.add({...})` call to a file in `catalog/techniques/`, `catalog/play/`, `catalog/combo/` or `catalog/styles/`, or to a new file there with its own `<script>` tag in `index.html` (after `catalog/core.js` and before `page/core.js`, which builds the cards). A new file starts with the project's license header.

```js
EX.add({
  cat: 'sim',                       // section: reel, play, combo, style, type, mg, ui, sim, gpu, audio, libs, engine, tools, edit, scratch
  id: 'mydemo',                     // card id becomes ex-mydemo (linkable as index.html#ex-mydemo)
  title: 'My demo', aka: 'other names', tool: 'Canvas 2D', runs: 'CPU',   // runs: CPU, GPU, WEB, ENGINE
  notice: 'What you see and how it works, in 2 or 3 plain sentences.',
  use: 'what it is good for',
  params: [{ key: 'speed', label: 'Speed', min: 0, max: 5, step: 0.1, value: 1 }],   // optional sliders
  prompt: 'A copyable prompt; {speed} is replaced by the current slider value.',
  setup(stage, L) {                 // runs once, when the card first scrolls into view (and on Replay)
    const g = stage.getContext('2d');
    return (t, dt) => { /* draw frame at time t; read sliders from L.p.speed */ };
  },
});
```

A card shows its title, the first line of `notice`, the run tag, the tool, its card number, the stage and its playback bar. The rest (`aka`, the whole `notice`, `use`, `mix` and the prompt) is in its galley proof sheet (`galley.js`), which opens from the card's "Pull a galley proof" button; "Copy prompt" copies the filled prompt. In the sheet every `{key}` placeholder becomes a live control in the margin, in sync with the card's Tweak panel, and every other number is marked as a fixed value. Keep a placeholder for every number worth tuning.

The page builds a light shell per card at load (the article with its id and data attributes, an empty 16:9 stage frame and a placeholder) and builds the full body (stage, playback bar, tweak panel, controls, info) when the card comes within one screen of the viewport. Code that needs a card's inside calls `EX.ensure(card)` first; it builds the body if needed and returns the card's loop entry (`EX.loops`). Search, filters, the technique index and the highlights read only the shell.

A card that uses a library from `vendor/` wraps its setup: `setup: EX.lib(['pixi.min.js'], (stage, L) => { ... })`, and reads the library's global inside that function. The page loads no library at startup, so a card that reads a global outside `EX.lib` sees `undefined`.

Options: `kind: 'dom'` gives a 640x360 `<div>` instead of a canvas. The catalog is a grid of cards whose width is not 640 px, so `core.js` sets `--k` on a DOM stage and the stage is scaled to the card width, so pointer input must be turned into stage pixels: map positions with `(e.clientX - r.left) * 640 / r.width`, and scale drag deltas the same way, `(e.clientX - lastX) * 640 / r.width`, with `r` from the stage's `getBoundingClientRect()`. Raw deltas make the content move slower than the pointer on phones. `w` and `h` change the canvas size from 640x360. A slider in `params` can also take `unit` (text after the value), `dec` (decimal places) and `restart: true` (run `setup` again when it moves). `controls: [{ label, fn: L => ... }]` adds buttons; `stepped: true` marks simulations that advance one step per call; they get 60 calls a second at 1x speed on any screen refresh rate. GPU demos share one WebGL2 context through `EX.G` (see `catalog/techniques/gpu.js`): browsers allow only a few contexts per page. `EX.G.prog` does not wait for the shader compiler: where the browser has `KHR_parallel_shader_compile`, the loop starts a card's frame function only when every program its `setup` built is linked, so the page does not stall while the card scrolls in. Set uniforms and draw in the frame function: a `setup` that does either waits for the compiler. Under a virtual clock (the capture scripts replace `performance.now`) `EX.G.prog` waits for the compiler again, so no recorded frame is skipped. `mix: ['boids', 'particletext']` lists the ids of the cards a demo is built from; its galley proof sheet shows them as "Built from" links and search finds the card by those names.

Each catalog section shows its first 6 cards and a "Show all" button (`FOLD` in `page/search.js`); a search or a filter shows every match. Put the strongest cards of a section first. A link to a card (`#ex-...`) opens its folded section, and clears a search or filter that hides it.

### Playground toys

A toy (`cat: 'play'`) has two more rules, because the third reel and the README GIFs are captured from it:

- Put it in a file in `catalog/play/` and use only what `core.js` provides. `source/reel3/capture.mjs` loads just `core.js` and those files.
- Add a gesture entry for it in `source/reel3/gestures/`, which tells the scripted cursor what to do. The format is in `source/reel3/README.md`.

### Combo cards

A combo card (`cat: 'combo'`, in `catalog/combo/`) puts two or three techniques that have their own cards into one shot. It has the same rules as a Playground toy, because reel 4 is captured from it:

- Give it a `mix` list of 2 or 3 existing card ids, and say in `notice` how the parts feed each other.
- Use only what `core.js` provides, use `EX.rng(seed)` for random numbers and the `t` argument for time, and make it look good with no input. `source/reel3/capture.mjs --cat combo` loads just `core.js` and the combo files.
- Add an entry for it to `source/reel4/gestures.json` (same format as the Playground gestures).

### Art style cards

An art style card (`cat: 'style'`, in `catalog/styles/`) shows one art style as motion. The rules of every style (period, palette, shapes, line, composition and the motion grammar derived from them) are in `source/styles/styles.json`, with the sources in `source/styles/README.md`.

- Make an original composition that follows the rules of the style. Do not copy a specific artwork, and do not use sacred or restricted designs.
- Write the prompt as a style recipe: palette hex codes, shapes, texture, composition and the motion rules.
- The trend cards (`style-x-*`, in `trends-a.js` and `trends-b.js`) follow styles that web research found popular on X; their evidence and sources are in the "Trending on X" section of `source/styles/README.md`.
- Use only what `core.js` provides, like a combo card. Add a new style to `source/styles/styles.json` and to the timeline in `source/styles/README.md`, with the sources you read.

## Add a workbench instrument

The Motion workbench (section `#workbench`) has one file per instrument, `learn/wb-<name>.js`, that fills an empty `<div class="demo" id="wb-<name>">` in `index.html`. Each instrument builds its DOM from JS, starts with an `h3` title, draws its canvases with `addDemo`, writes its CSS under the `.wb-<name>` prefix in `css/make.css`, and gives every output a Copy button. Add its row to `WORKBENCH` in `page/index-table.js` (technique index) and its canvases to `LEARN` in `scripts/check_site.mjs`. The section has `data-tabs`, so it shows one instrument at a time: `page/views.js` puts a tab bar above the instruments and names each tab after the instrument's `h3`.

## Add a learning demo

Learning demos are canvases in `index.html` driven by the files in `learn/`. Draw them in design units with `addDemo(cv, size, draw)` from `guide-core.js`:

- `size(narrow, cw)` returns the design `[W, H]`. `narrow` is true while the canvas shows under 720 css px, so a phone can get its own layout with readable text. `cw` is the shown width, for demos that need their own switch point.
- `draw(g, t, W, H, narrow)` runs each visible frame with the scale set, so draw in `W x H` units. The bitmap follows the shown size times `devicePixelRatio`.

The two wrappers take the phone layout as a third `narrow` argument:

- `live(id, draw, narrow)` in `live-compare.js`: `narrow` is a `[W, H]` design size for phones, or `'split'` for a with-vs-without demo. A split demo is drawn at its full size and its right half (WITH) is stacked under its left half (WITHOUT) on phones. Use `halves()` to paint the split background and labels, or only `halfLabels()` when the demo paints its own background, never both.
- `mount(id, draw, narrow)` in `live-scenes.js`: `narrow` is the `[W, H]` design size for phones; without it the scene keeps the canvas size and is scaled down.

Captions under split demos say WITHOUT and WITH, not left and right, because the halves stack on phones.

## Add a rendered clip

1. Put the MP4 in `media/engine/`, `media/tools/`, `media/edit/` or `media/clips/` (1280x720, H.264).
2. Add an entry to `catalog/clips-meta.json` (id, cat, file, title, aka, tool, runs, notice, use, prompt, all required; `file` is relative to `media/`, for example `engine/cloth.mp4`). Add `"audio": true` when the clip has a soundtrack: its card then gets a Sound button (every clip starts muted).
3. Run `python scripts/build_catalog.py`. It fails if any clip has no entry, so nothing can be hidden.

## Check before committing

Performance and storage have budgets, so a change that makes the page slower or the repository bigger fails:

- `node scripts/check_sizes.mjs` (a step of `npm run check` and `check:fast`) fails when `readme/assets/`, `media/`, `media/highlights/` or `site/` grows past its budget, when one file is too large, or when a GIF comes back where WebP or video is used.
- `npm run bench` opens the page in Chrome five times and measures its real workloads: opening (requests, MB read, load time, script and main-thread time, JS heap, DOM nodes), idle CPU, CPU while the Playground runs, and the time of one search keystroke. It fails when a median is over `scripts/bench-budget.json`. Run it on a quiet machine; other programs change the numbers.
- New videos: `node scripts/encode_media.mjs --write <file.mp4>` finds the smallest H.264 encoding whose VMAF against the file stays at 95 or higher (5th percentile 90 or higher) and replaces the file only when it is at least 20% smaller.


Run all checks with one command from the repository root (Node 22 or later, Python 3, [uv](https://docs.astral.sh/uv/) and Chrome on PATH):

```
npm run check
```

`scripts/check_all.mjs` runs these steps in order and stops at the first failure, with a summary of the steps that passed:

1. `python scripts/build_catalog.py`, then `git diff --exit-code -- site/catalog/clips.js`: the step fails if the build changed `clips.js`, so commit the rebuilt file.
2. `uvx ruff check --select F,E9 --ignore F403,F405 source scripts`
3. `npx -y -p typescript@7 tsc -p site`
4. `python scripts/check_links.py`: every relative link and image path (markdown links, `src`, `href`, `srcset`) in the tracked `.md` files and `index.html` must point to a file.
5. `npm i --prefix scripts` if `scripts/node_modules` has no `playwright-core`, then `node scripts/check_site.mjs` (also `npm run check:site`).

While you work on one card or on the page code, run a shorter site check: `npm run check:quick` runs only the site check, with `--quick`, which skips the one-by-one card renders (about 3 minutes instead of 8 on the reference machine; every other site check still runs), and `node scripts/check_site.mjs --filter <text>` renders only the cards whose id contains `<text>`. Run the full `npm run check` before you open a pull request.

GitHub Actions runs `npm run check:fast` (every step except the browser site check, which needs a GPU) on every pull request and every push to `main` (`.github/workflows/checks.yml`). Run the full `npm run check` locally before you open a pull request.

The site check needs Chrome. `scripts/chrome.mjs` uses `CHROME_PATH` if it is set, else the first browser it finds: Chrome in its usual install folder, else Chromium or Edge. Every script starts Chrome through `scripts/chrome.mjs`, which gives each run a new temporary profile with a seeded `Local State` file and deletes it at the end. On Windows, a new empty profile otherwise counts as a failed logon, and many runs in a short time can lock the account.

The type check uses TypeScript as a linter, with the settings in `site/tsconfig.json`; `globals.d.ts` declares the shared `window` globals and is never loaded by the page. With TypeScript 7 it reports zero errors (TypeScript 5.9 reports errors on the same code, so keep the version in the command). DOM lookups carry JSDoc casts such as `/** @type {HTMLCanvasElement} */ (document.getElementById('x'))`, and arrays of mixed tuples carry JSDoc types such as `/** @type {[number, string][]} */`. Keep it at zero: treat any new report as a bug or a missing cast.

`check_site.mjs` fails on any unloaded script, unused vendor file, missing file, duplicate id, broken `#link`, prompt `{placeholder}` with no slider, slider unit written twice in a prompt, video that does not play, card without a section, or console error. It renders every card and learning demo at 1700 px, then checks the narrow layouts at 820 and 390 px (DOM stage scaling, stacked split demos, phone designs, the tweak panel, the mobile menu), search, filters, folding, card links, scroll restore, and the WebGPU CPU fallback with no adapter and with no `navigator.gpu`. Add `--shots <dir>` to save a screenshot of every card and learning demo, at every width. `--filter <text>` renders only the cards whose id contains the text, and `--quick` renders none of them one by one; every other check still runs.

## Update the README images and tables

After you add or change a card or a clip, run these from the repository root. They need FFmpeg on PATH, Chrome, and `npm i` in both `scripts/` and `source/reel3/`:

```
node scripts/export_catalog.mjs
node scripts/make_readme_media.mjs
node scripts/make_readme_art.mjs
python scripts/build_readme.py
```

`make_readme_media.mjs` writes one animated WebP per card to `readme/assets/cards/<id>.webp` (the `id` given to `EX.add`, without `ex-`; clip ids start with `clip-`), a 360 px still of the same card to `readme/assets/stills/<id>.webp` that the README tables show and link to the animation, and one 1600 px WebP contact sheet per section (`readme/assets/poster-<section>.webp`). `--only <id>,<id>` rebuilds just the named outputs. It reuses a Playground capture it finds in `_work/reel3/sd/`, so delete `<card id>.mp4` there after you change a toy. The poster labels use Segoe UI, else DejaVu Sans, Liberation Sans, Arial, Helvetica or Noto Sans, the first one that `scripts/fonts.mjs` finds in `MOTION_FONT_DIR`, then in the font folders of the system (the same search as `source/common/fonts.py`).
