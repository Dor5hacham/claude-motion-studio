# Reel 4

Source for the fourth reel, "Recipes": a 77 s showreel of the 36 combo cards at 124 BPM. Each hero shot opens with its recipe: the titles of the cards it is built from appear as type, resolve with an "=" into the combo card, and the card then plays full screen.

| Output | Format | Where |
|---|---|---|
| `media/reel/claude-motion-reel-4.mp4` | 1920x1080, 30 fps, H.264 + AAC; `make_reel4.py` writes it at CRF 20, and the committed file was re-encoded with [`scripts/encode_media.mjs`](../../scripts/encode_media.mjs) | In the repository and on the page |
| `readme/assets/hero-reel-4.webp` | animated WebP, 10 fps, 12 s | README hero image |

| File | What it does |
|---|---|
| `gestures.json` | What the pointer does with each of the 36 combo cards, and where its best 2 s start |
| `edit.json` | The 14 combo cards that get a recipe and a full-screen shot, in order |
| `make_reel4.py` | Title card, recipe beats, hero shots, 3x3 walls, the 6x6 wall of all 36, end card, the synthesized soundtrack and, with `--gif`, the animated WebP README hero image |

The capture runs through `source/reel3/capture.mjs` with `--cat combo` (core.js and the combo card files only). `make_reel4.py` imports the drawing helpers of `source/reel3/make_reel3.py` and the instruments of `source/reel2/make_reel2.py`.

## Rebuild

Needs Node, Chrome (set `CHROME_PATH` if it is not in the default folder), FFmpeg on PATH and uv. Run from the repository root:

```
cd source/reel3 && npm i
node capture.mjs list --cat combo --gestures ../reel4/gestures.json --out ../../_work/reel4
node capture.mjs sheet --cat combo --gestures ../reel4/gestures.json --out ../../_work/reel4/sheets --jobs 8
node capture.mjs fidelity --cat combo --gestures ../reel4/gestures.json --out ../../_work/reel4/fid --jobs 8 --ids "$(node -p "require('../reel4/edit.json').heroes.join(',')")"
node capture.mjs clips --cat combo --gestures ../reel4/gestures.json --out ../../_work/reel4/sd --jobs 8 --seconds 8 --fps 30
node capture.mjs clips --cat combo --gestures ../reel4/gestures.json --out ../../_work/reel4/hd --jobs 6 --scale 3 --seconds 8 --fps 30 --ids <heroes that pass fidelity>
cd ../..
uv run --with numpy --with scipy --with pillow source/reel4/make_reel4.py
uv run --with numpy --with scipy --with pillow source/reel4/make_reel4.py --gif
```

A hero passes fidelity when its score in `_work/reel4/fid/fidelity.json` is 2.6 or less. Heroes that do not pass, or that have no capture in `hd/`, use their 640x360 capture scaled up with lanczos. `make_reel4.py --draft` writes a fast 540p preview to `_work/reel4/draft.mp4`. The title and label font is Bahnschrift Bold and the link on the end card is Cascadia Mono, taken from reel 3 (see [`source/common/fonts.py`](../common/README.md)). Delete `_work/reel4/` when done.

## How it works

- The combo cards are the same code the page runs, rendered frame by frame on the virtual clock of `source/reel3/runtime.js`, so a render repeats exactly.
- The edit is counted in beats (one beat is 60 / 124 s): title 8, then for each of the 14 heroes a 2-beat recipe and a 6-beat shot, eight 3x3 walls of 2 beats (every card twice), the 6x6 wall of all 36 for 16 beats, and an end card of 8 beats. Every cut falls on a beat.
- The recipe beat reads the `mix` list of each combo card in `site/catalog/combo/` and looks up the ingredient titles in the other card files and in `clips-meta.json`. The ingredients pop in on the first beat; on the second, the "=" appears and the card grows out of it to full screen at the cut.
- The lower-third label shows the combo title and its ingredients, in the lower corner with the least detail.
- Soundtrack: new music in F minor (Fm, Db, Ab, Eb) at 124 BPM with the drum kit of reel 2. Each ingredient gets a mallet note, the "=" a bell, every cut a mallet hit with a snare, and a riser and impact lead into the 6x6 wall.

## Gesture format

The same as reel 3 (see `source/reel3/README.md`): `"<card id>": { "warmup": s, "hero": 1-5, "peak": s, "ops": [...] }`. `peak` is where the full-screen shot starts, in seconds after the warmup; the growing tile of the recipe beat shows the half second before it. Keep `peak` at 5 s or less, because the clips are 8 s long and a shot needs 2.9 s.
