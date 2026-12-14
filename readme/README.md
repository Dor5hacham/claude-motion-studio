# README material

Everything that only the top-level `README.md` needs is in this folder, apart from the page's own files. `index.html` does not load anything from here.

| Path | What it holds | Made by |
|---|---|---|
| `assets/art/` | The animated SVG art in the house style, one `-dark` and one `-light` file per piece: banner, chapter headers, navigation buttons, diagrams | `node scripts/make_readme_art.mjs` |
| `assets/cards/` | One animated WebP preview per catalog card | `node scripts/make_readme_media.mjs` |
| `assets/stills/` | One still WebP per catalog card (its frame at 1.8 s), the image the catalog tables show; it links to the animated preview | `node scripts/make_readme_media.mjs` |
| `assets/` | Animated WebP loops of the reels and the lessons, section posters, page screenshots | `node scripts/make_readme_media.mjs` |
| `catalog/`, `CATALOG.md` | One page per catalog section with previews and prompts, and their index | `python scripts/build_readme.py` |
| `tutorial.md`, `cheat-sheet.md` | The sources of the Tutorial and Cheat sheet chapters; `build_readme.py` copies them into `README.md` | Written by hand |

Edit `tutorial.md` and `cheat-sheet.md` here, not their copies in `README.md`. Everything else in this folder is generated: run the four commands in `CLAUDE.md` after a catalog or clip change. The build leaves its temporary files in `_work/` and `scripts/catalog.json`, which git ignores.
