# The reel

Source for the first reel: 60 s at 1920x1080, with web scenes, one Blender physics shot and a synthesized soundtrack. The nine clips in `media/clips/` (1280x720, 30 fps) are single scenes and transitions of this reel; no script in the repository cuts them.

| Output | Format | Where |
|---|---|---|
| `media/reel/claude-motion-reel.mp4` | 1920x1080, 30 fps, H.264 + AAC, 39 MB | In the repository |
| `media/reel/master/claude-motion-reel-master.mp4` | 60 fps, H.264 CRF 16 + AAC, 494 MB | Asset of [Release v1.0](https://github.com/Dor5hacham/claude-motion-studio/releases/tag/v1.0) (git-ignored) |

## What is in it

| Time (s) | Scene | Made with |
|---|---|---|
| 0 to 6 | Kinetic typography | Canvas 2D, hand-written easing |
| 6 to 14 | 400,000 GPU particles | WebGL2 vertex shader |
| 14 to 22 | Ray-marched 3D shapes | GLSL fragment shader, signed distance fields |
| 22 to 30 | 432 cubes and a chrome ball | Blender 5.2, Bullet physics, Eevee |
| 30 to 38 | Shape-layer choreography | Canvas 2D vectors |
| 38 to 46 | 14,400 instanced cubes | WebGL2 instancing, one draw call |
| 46 to 52 | Domain-warped noise with word slams | GLSL fragment shader |
| 52 to 60 | How it was made, and the sign-off | Canvas 2D |

## Files

| File | What it does |
|---|---|
| `reel.html` | The renderer: all web scenes, transitions, captions and post effects. `renderFrame(f)` draws frame `f` at 60 fps |
| `render.mjs` | Opens `reel.html` in headless Chrome on the GPU and saves frames as PNG |
| `blender_scene.py` | Builds the rigid-body scene in Blender, bakes the physics and renders it with Eevee |
| `audio.py` | Synthesizes the soundtrack |
| `soundtrack.wav` | The soundtrack used in the reel |

## Rebuild

Needs Node, Chrome, Blender 5.2, FFmpeg on PATH and, for step 4, uv. `render.mjs` finds Chrome through [`scripts/chrome.mjs`](../../scripts/chrome.mjs): Chrome in its usual install folder, else Chromium or Edge; set `CHROME_PATH` to use another browser executable. The text uses the Windows fonts Bahnschrift, Segoe UI and Cascadia Mono or Consolas; on other systems Chrome uses its fallback fonts, so the text looks a little different.

Run these from this folder (`source/reel`) in bash (Git Bash on Windows). Steps 1 to 3 write about 11 GB; delete `frames/`, `blender/`, `test/` and `node_modules/` afterwards. The times below are from one machine (Ryzen 9 9950X, Radeon RX 9070 XT).

1. Install the browser driver:

   ```
   npm install
   ```

2. Render the Blender shot into `blender/` (480 frames, about 4 minutes). Set `BLENDER` to your Blender 5.2 executable first, with the line for your system; if it is not set, the command runs `blender` from your `PATH`:

   ```
   export BLENDER="/c/Program Files/Blender Foundation/Blender 5.2/blender.exe"   # Windows, default install
   export BLENDER=/Applications/Blender.app/Contents/MacOS/Blender                # macOS
   export BLENDER=blender                                                        # Linux, blender on PATH
   ```

   ```
   mkdir -p blender
   "${BLENDER:-blender}" -b -P blender_scene.py -- blender
   ```

3. Render all 3,600 frames of the reel into `frames/` with 6 Chrome pages (about 18 minutes, needs step 2). `render.mjs` serves this folder on `127.0.0.1:8123` while it runs:

   ```
   node render.mjs frames 6 all
   ```

   A few test frames instead: `node render.mjs test 3 120 900 1500` writes frames 120, 900 and 1500 to `test/` with 3 pages. Frame 1500 is in the Blender shot, so it needs step 2 too.

4. Optional, rebuild the soundtrack (4 seconds):

   ```
   uv run --with numpy --with scipy audio.py soundtrack.wav
   ```

5. Encode the master and the web version. `media/reel/master/` is not in the repository, so create it first. FFmpeg asks before it overwrites the committed web version:

   ```
   mkdir -p ../../media/reel/master
   ffmpeg -framerate 60 -i frames/f_%05d.png -i soundtrack.wav -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 256k -af "volume=-4.8dB" -shortest ../../media/reel/master/claude-motion-reel-master.mp4
   ffmpeg -i ../../media/reel/master/claude-motion-reel-master.mp4 -vf fps=30 -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 160k ../../media/reel/claude-motion-reel.mp4
   ```
