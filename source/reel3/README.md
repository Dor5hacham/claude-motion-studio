# Reel 3

Source for the third reel: a 90 s showreel of all 230 Playground toys at 120 BPM.

| Output | Format | Where |
|---|---|---|
| `media/reel/claude-motion-reel-3.mp4` | 1920x1080, 30 fps, H.264 + AAC; `make_reel3.py` writes it at CRF 21, and the committed file was re-encoded with [`scripts/encode_media.mjs`](../../scripts/encode_media.mjs) | In the repository and on the page |
| `media/reel/master/claude-motion-reel-3-master.mp4` | 1920x1080, 60 fps, H.264 CRF 16 + AAC | Release v2.0 asset (git-ignored) |

| File | What it does |
|---|---|
| `runtime.js` | Runs inside the page: virtual clock, seeded random numbers, scripted pointer with a drawn cursor, sharp redraw of 2D canvases at three times the resolution |
| `capture.mjs` | Renders each toy frame by frame in headless Chrome, many toys in parallel |
| `gestures/*.json` | What the pointer does with each of the 230 toys |
| `edit.json` | The toys that get a full-screen shot, in order |
| `make_reel3.py` | Title card, shots, 3x3 walls, the wall of all 230, end card and the synthesized soundtrack |

## Rebuild

`capture.mjs` also captures the combo cards for reel 4: add `--cat combo` to any mode (see `source/reel4/README.md`).

Needs Node, Chrome (set `CHROME_PATH` if it is not in the default folder), FFmpeg on PATH and uv. Run from the repository root:

```
cd source/reel3 && npm i
node capture.mjs list --out ../../_work/reel3
node capture.mjs clips --out ../../_work/reel3/sd --jobs 12
node capture.mjs clips --out ../../_work/reel3/hd --jobs 6 --scale 3 --ids "$(node -p "require('./edit.json').heroes.join(',')")"
cd ../..
uv run --with numpy --with scipy --with pillow source/reel3/make_reel3.py
```

`make_reel3.py --draft` writes a fast 540p30 preview to `_work/reel3/draft.mp4`. The title and label font is Bahnschrift Bold and the link on the end card is Cascadia Mono, found by [`source/common/fonts.py`](../common/README.md); other systems get a similar font.

## How it works

- The toys are the same code the page runs. `runtime.js` replaces `performance.now`, `Date`, timers and `Math.random`, so a render repeats exactly and does not depend on the speed of the machine.
- Walls show nine toys at their own 640x360 pixels, with no scaling.
- Full-screen shots redraw the toy at three times the width and height. `node capture.mjs fidelity` compares that redraw with the normal render. Toys that edit pixels directly do not pass and are not used full screen.
- Soundtrack: new music in D dorian with the drum kit of reel 2 and a synthesized wooden mallet. Every cut has a mallet hit on the beat.

## Gesture format

Each entry is `"<card id>": { "warmup": s, "hero": 1-5, "peak": s, "ops": [...] }`. `warmup` is simulated before recording, `peak` is where the best 2 s start. Times are seconds, positions are stage pixels (640x360).

| Op | Meaning |
|---|---|
| `{"t":0.2,"move":[x,y]}` | The pointer jumps there |
| `{"t":0.5,"glide":[x,y],"d":1}` | Eased move; a drag while pressed (`"linear":true` for constant speed) |
| `{"t":0.6,"down":[x,y]}`, `{"t":2,"up":true}` | Press and release (`"down":true` presses where the pointer is) |
| `{"t":1,"tap":[x,y]}` | Click |
| `{"t":1,"orbit":[cx,cy,rx,ry,turns],"d":2,"a0":0}` | Circle |
| `{"t":1,"wiggle":[cx,cy,ax,ay,hz],"d":1}` | Shake around a point |
| `{"t":2,"button":"Label"}` | A button of the card |
| `{"t":0,"param":["key",value]}` | A slider value |
| `{"t":5,"leave":true}` | The pointer leaves |

Check a toy with `node capture.mjs sheet --ids <id> --out <dir>`: it writes a 12-frame contact sheet and prints console errors. Some scripts aim at positions that come from the seeded random numbers, so check them again after a change to the toy.
