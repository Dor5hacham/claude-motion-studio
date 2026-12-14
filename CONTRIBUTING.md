# Contributing to Motion Studio

Thank you for your help. Motion Studio is one static page (`index.html`) that teaches motion design and runs every technique live, plus the code that made every clip and reel. This guide tells you how to run the page, add a card or a clip, run the checks and send a pull request.

I maintain this repository from time to time, but not always. A pull request can wait a long time for an answer. See "Maintenance" in the [README](README.md#maintenance).

## Run the page

Open `index.html` in a current Chrome or Edge. It runs from `file://`, with no install, no build step and no server.

To run the checks and the README build you also need:

- Node.js 22 or later
- Python 3 and [uv](https://docs.astral.sh/uv/) (for `uvx ruff`)
- Chrome, Chromium or Edge (set `CHROME_PATH` if it is not in its usual install folder)
- FFmpeg on `PATH` (only for the README build)

## Add a card

The full card API is in the [developer guide](site/README.md). The essentials:

1. Put an `EX.add({...})` call in the folder of its section:

   | Section | Folder |
   |---|---|
   | Techniques (type, mg, ui, sim, gpu, audio, libs, scratch) | `site/catalog/techniques/` |
   | Playground toys (play) | `site/catalog/play/` |
   | Combos (combo) | `site/catalog/combo/` |
   | Art styles (style) | `site/catalog/styles/` |

   A new file needs no `<script>` tag in `index.html`: add its name to `FILES` in `scripts/build_cards_index.mjs` (the list order is the card order), run `node scripts/build_cards_index.mjs` and commit the rebuilt `site/catalog/cards-index.js`.
2. Fill in the fields: `cat` (the section), `id` (the card becomes `index.html#ex-<id>`), `title`, `aka`, `tool`, `runs` (CPU, GPU, WEB or ENGINE), `notice` (what you see and how it works, in 2 or 3 plain sentences), `use`, `prompt` and `setup(stage, L)`, which returns the frame function `(t, dt) => {...}`.
3. Write a `prompt` that someone can copy into Claude Code to make the same thing. If the card has sliders in `params`, put each slider in the prompt as `{key}`: the page replaces it with the current value. The check fails on a `{placeholder}` with no slider.
4. Start every new file with the license header of the project:

   ```js
   /**
    * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
    * SPDX-License-Identifier: MIT
    */
   ```

5. Keep the page working from `file://`: classic `<script>` tags only (no ES modules), no `fetch` of local files and no local images in WebGL.
6. Use no external resources: no CDN, no web fonts, no remote images or data. A new library goes in `site/vendor/` with its license file, and gets an entry in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Playground toys, combo cards and art style cards have more rules (gestures for the reel capture, `mix` lists, style rules). Read their parts of the [developer guide](site/README.md) before you add one.

## Add a clip

1. Put the MP4 (1280x720, H.264) in `media/engine/`, `media/tools/`, `media/edit/` or `media/clips/`.
2. Add an entry to `site/catalog/clips-meta.json` with `id`, `cat`, `file`, `title`, `aka`, `tool`, `runs`, `notice`, `use` and `prompt`. Add `"audio": true` if the clip has sound.
3. Put the code that made the clip under `source/`, in the folder of its tool, and say in that folder's README how to run it.
4. Run `python scripts/build_catalog.py`. It fails if a clip has no entry.

## Rules

- Every card is unique. Before you add one, search the page and the generated tables in the [catalog](readme/CATALOG.md) for a near-duplicate.
- Every contribution is your own original work, made with code. Do not add stock footage, downloaded models, textures, music or sound, or output of an AI video model.
- Do not copy a specific artwork. An art style card is an original composition that follows the rules of the style. Do not use sacred or restricted designs.
- Everything you create appears on the page with its prompt.
- Write plain prose: sentence-case headings, no em dashes, no emojis in files.
- By contributing, you agree that your work is released under the [MIT License](LICENSE).

## Run the checks

Run all checks with one command from the repository root:

```
npm run check
```

It stops at the first failure and tells you which check failed. These are the single commands it runs, in order:

```
python scripts/build_catalog.py
git diff --exit-code -- site/catalog/clips.js
node scripts/build_cards_index.mjs
git diff --exit-code -- site/catalog/cards-index.js
uvx ruff check --select F,E9 --ignore F403,F405 source scripts
npx -y -p typescript@7 tsc -p site
python scripts/check_links.py
node scripts/check_sizes.mjs
npm i --prefix scripts
node scripts/check_site.mjs
```

- `build_catalog.py` regenerates `site/catalog/clips.js` and fails if a clip is not on the page. The `git diff` step then fails if `clips.js` changed: commit the regenerated file.
- `build_cards_index.mjs` regenerates `site/catalog/cards-index.js`, the metadata of every live card that the page loads instead of the card files. Its `git diff` step fails the same way: commit the regenerated file.
- `ruff` checks the Python code. `tsc` type-checks the page code with the settings in `site/tsconfig.json` (keep the version 7 in the command).
- `check_links.py` checks the links in the docs.
- `check_sizes.mjs` fails when a media folder grows past its storage budget, a file is too large, or a GIF comes back.
- `check_site.mjs` opens the page in Chrome and fails on any missing file, unloaded script, unused vendor file, duplicate id, broken link, prompt placeholder with no slider, video that does not play or console error. It also checks the layouts at 820 and 390 px. Add `--filter <text>` to render only the cards whose id contains the text, or `--quick` to skip the one-by-one card renders. `npm run check:site` runs only this check, and `npm run check:quick` runs it with `--quick`.

## Regenerate the README

After you add or change a card or a clip, regenerate the README images and tables:

```
npm run readme
```

It runs, in this order:

```
node scripts/export_catalog.mjs
node scripts/make_readme_media.mjs
node scripts/make_readme_art.mjs
python scripts/build_readme.py
```

The README build needs FFmpeg and Chrome, and `npm i` in both `scripts/` and `source/reel3/`. Do not edit the generated files in `readme/` or the catalog tables in `README.md` by hand: see [readme/README.md](readme/README.md). Then delete `scripts/node_modules/`, `scripts/catalog.json` and `_work/`.

## Commits and pull requests

- Write commit titles as [conventional commits](https://www.conventionalcommits.org/) in plain language, for example `feat(site): spring physics card` or `fix(site): tweak panel overflows on phones`.
- Put one concern in each pull request. Do not mix a refactor and a fix. If the description says "also", split the pull request.
- When behavior changes, update the docs that describe it (`README.md`, `site/README.md`, the README of the `source/` folder) in the same pull request.
- Fill in the checklist in the pull request template.

## What CI checks

Each pull request runs `npm run check:fast`: the catalog build and its diff, the card index build and its diff, `ruff`, `tsc`, the link check and the size check. The site check needs a GPU, so CI does not run it: run the full `npm run check` on your machine before you open a pull request. A pull request is ready for review when CI passes and you have run the site check.

## Security and conduct

Report a security problem privately, as [SECURITY.md](SECURITY.md) tells you. Do not open a public issue for it. Everyone who takes part follows the [code of conduct](CODE_OF_CONDUCT.md).
