# Motion Studio: project instructions

A motion-design showcase and tutorial: a code-made reel, one offline page (`index.html`) that teaches motion and runs every technique, and a README that is the tutorial and cheat sheet.

## Layout
- `index.html`: the whole site. Front page + Learn sections + catalog (with Combos) + make (with the Motion workbench, the Director and the brand motion kit) + reference. It shows one section at a time; `index.html?view=all` shows all sections as one scroll. Opens from `file://`.
- `site/`: page code. Developer guide: `site/README.md` (card API, sliders, adding clips). Styles in `site/css/` and `site/themes.css`, page wiring in `site/page/` (one file per feature), the galley proof sheet in `site/galley.js`. Cards live in `site/catalog/techniques/`, `site/catalog/play/` (Playground toys), `site/catalog/combo/` (combo cards) and `site/catalog/styles/` (art style cards); the card runtime and the clip catalog stay in `site/catalog/`.
- `media/`: clips (`clips/`, `engine/`, `tools/`, `edit/`), the page's highlight previews (`highlights/`), the four reels (`reel/`; the masters in `reel/master/` are git-ignored and published as release assets).
- `readme/`: everything only `README.md` needs, apart from the page's files: art, animated WebP previews and posters (`assets/`), the catalog pages, and the tutorial and cheat sheet sources. `index.html` loads nothing from it.
- `source/`: how every clip was made (`reel/`, `reel2/`, `reel3/`, `reel4/`, `blender/`, `unreal/`, `tools/`, `edit/`, `scratch/`, `libs/`, `styles/` with the art style research and rules, and `common/` with the shared font finder and Cycles GPU picker). Each folder has a README.
- `scripts/`: catalog build, card index build (`build_cards_index.mjs`), site check, storage budgets (`check_sizes.mjs`), the page benchmark with its budgets (`bench.mjs`, `bench-budget.json`), the VMAF-checked video encoder (`encode_media.mjs`), README generation, and `chrome.mjs`, which every script uses to start Chrome with a seeded temporary profile.
- `LICENSE`, `THIRD_PARTY_NOTICES.md`: the MIT license, and the licenses of the bundled third-party files.

## Rules
- Everything created must appear on the page with its prompt. New live demo: `EX.add` in a file in `site/catalog/techniques/`, `play/`, `combo/` or `styles/`; a new card file also goes in `FILES` in `scripts/build_cards_index.mjs`. New clip: file in `media/<dir>/` plus an entry in `site/catalog/clips-meta.json`.
- The page must keep working from `file://`: classic `<script>` tags only, no ES modules, no `fetch` of local files, no local images in WebGL.
- Every catalog card should be unique; check `README.md`'s generated tables before adding a near-duplicate.
- Keep prose plain: sentence-case headings, no em dashes, no emojis in files.
- Every source file the project owns starts with the license header (`Copyright (c) 2026 Dor5hacham d5shacham@gmail.com` and `SPDX-License-Identifier: MIT`). Files in `site/vendor/` keep their own licenses; list any new one in `THIRD_PARTY_NOTICES.md`.

## Checks (run before every commit)
Run from the repository root, in bash or PowerShell. On macOS and Linux, `python` may be called `python3`.
```
npm run check                                   # all of the steps below, in order (scripts/check_all.mjs)
npm run check:fast                              # the same without the browser site check; CI runs this on every pull request
npm run check:quick                             # only the site check, without the one-by-one card renders
```
The steps, one by one:
```
python scripts/build_catalog.py                 # fails if a clip is not on the page
git diff --exit-code -- site/catalog/clips.js   # fails if the build changed clips.js: commit it
node scripts/build_cards_index.mjs              # card metadata for the page
git diff --exit-code -- site/catalog/cards-index.js   # fails if the build changed cards-index.js: commit it
uvx ruff check --select F,E9 --ignore F403,F405 source scripts
npx -y -p typescript@7 tsc -p site              # settings in site/tsconfig.json
python scripts/check_links.py                   # every relative link and image in the Markdown files and index.html
node scripts/check_sizes.mjs                    # storage budgets
npm i --prefix scripts
node scripts/check_site.mjs                     # coverage, vendor files, videos, console errors, every card renders
```
`node scripts/check_site.mjs --filter <text>` renders only the cards whose id contains the text, and `--quick` renders none of them one by one; every other site check still runs.
After catalog or clip changes, regenerate the README with `npm run readme`, which runs in this order: `node scripts/export_catalog.mjs`, `node scripts/make_readme_media.mjs`, `node scripts/make_readme_art.mjs`, `python scripts/build_readme.py`. Then delete `scripts/node_modules/`, `scripts/catalog.json` and `_work/`.

## Your machine
- Paths and hardware differ per machine. Set `BLENDER` to the Blender 5.2 executable (else `blender` on PATH) and `UNREAL_EDITOR` to UnrealEditor. Scripts find Chrome, Chromium or Edge by themselves; set `CHROME_PATH` to choose one. Fonts are found by `source/common/fonts.py` and `scripts/fonts.mjs`; set `MOTION_FONT_DIR` to add a folder. Cycles picks its GPU backend by itself; set `CYCLES_DEVICE` to choose one.
- Render times, particle counts and GPU notes in the docs were measured on one reference machine (Ryzen 9 9950X, Radeon RX 9070 XT). Measure on your own machine before you rely on them, and lower counts or resolution if needed.
- Cycles uses the GPU backend of your vendor: OptiX or CUDA on NVIDIA, HIP on AMD, Metal on Apple. The Chrome flag `--use-angle=d3d11` is for Windows only.
- Temporary work goes in `_work/` (git-ignored) and is deleted when done.
