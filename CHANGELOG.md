# Changelog

## 3.0 (unreleased)

### New
- **Combos** (section 09 of `index.html`): 36 live cards that each combine two or three techniques of the catalog into one shot, for example a murmuration that writes words, a fluid wordmark, a glass smash transition with rigid bodies, a dolly zoom down a ray-marched street and an ASCII ray marcher on a phosphor CRT. Every combo card names the cards it is built from ("Built from: A + B"), and search finds a combo by the names of its parts.
- **Motion workbench** (section 21): seven instruments that write motion code you can copy. Easing curve editor, spring designer (CSS `linear()` from a simulated spring), stagger choreographer, motion path maker, beat and cut planner (cut list and an FFmpeg command), shutter and motion blur lab, and a recipe mixer that renders 400 combinations of a form, a motion, a surface and a timing live and writes their prompt.
- **Reel 4, "Recipes"**: a 77 s reel of all 36 combo cards. Each hero shot opens with its recipe, every cut is on the beat of a new 124 BPM track in F minor synthesized in Python. Source in `source/reel4`.
- **Six Blender clips** in 3D engines: anamorphic word in a cloud of tiles, 3D zoetrope under a strobe, letters poured into a glass jar, cymatics on a Chladni plate, a sand harmonograph and iron filings in a moving magnetic field.
- Tutorial chapters "Combine techniques" and "Write motion code with the workbench", and combo recipes in the cheat sheet.

### Changed
- The 147 card files moved out of one flat folder: `site/catalog/techniques/`, `site/catalog/play/` and `site/catalog/combo/`. The card runtime and the clip catalog stay in `site/catalog/`.
- `source/reel3/capture.mjs` takes `--cat combo` to capture the combo cards.
- The README art counts the reels from `media/reel/`.
- A shallow clone now downloads about 890 MB (it was about 760 MB): reel 4, six clips and the new previews.

### Fixed
- Every script that starts Chrome (site check, README previews, catalog export, reel capture) now uses `scripts/chrome.mjs`: a new temporary profile with a seeded `Local State` file. On Windows, a new empty profile otherwise counts as a failed logon, and many runs in a short time can lock the account.
