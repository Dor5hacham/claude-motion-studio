# WebGPU example: one million particles, curl noise to a strange attractor

WebGPU is the browser's modern GPU API: it has compute shaders (written in
WGSL) as well as rendering. Here a compute shader updates 1,000,000
particles every step; the CPU does no per-particle work.

Clip: [`media/tools/webgpu.mp4`](../../../media/tools/webgpu.mp4) (8 s, 240 frames, 1280x720, 30 fps).

The shaders and the page are in `index.html`:

- Storage buffer of 1,000,000 particles (position, velocity, dye), 32 MB
- Init compute pass: a tight ball with radial burst velocities
- Step compute pass (2 per frame): velocity eases toward a target field.
  First a curl-noise flow (curl of a 3D simplex-noise vector potential, plus a
  gentle swirl and a soft wall), then, between 1.3 s and 3.6 s, it blends into
  the Thomas cyclically symmetric attractor (dx = sin y - b x, cyclic), which is
  bounded, so every particle lands on it
- Render pass: `point-list` with additive blending into a 2x-size
  `rgba16float` buffer; the previous frame is faded in first (trails)
- Composite pass: 2x downsample, two-ring glow, tone map on peak channel,
  vignette

`window.renderFrame(f)` advances the simulation to frame `f`. The state is
carried from frame to frame, so frames must be rendered in order with one
worker. `render.mjs` serves this folder over HTTP on port 8124 and drives
headless Chrome.

## WebGPU in headless Chrome on Windows

`navigator.gpu` only exists in a secure context: it is missing on
`about:blank`, present on `http://localhost` and `http://127.0.0.1`. On an AMD
RX 9070 XT with Chrome 158, headless Chrome returned an adapter with all four
flag sets in `probe.mjs` (vendor `amd`, architecture `rdna-4`). `render.mjs`
launches with `--enable-unsafe-webgpu --enable-gpu --ignore-gpu-blocklist
--disable-gpu-vsync --disable-frame-rate-limit`, plus `--use-angle=d3d11` on
Windows.

To repeat the adapter test on your machine, run `node probe.mjs A` (sets A to
D; add `headed` to open a window).

## Install

    npm install

Both scripts need Google Chrome. They use `CHROME_PATH` if that is set, else the
first browser that [`scripts/chrome.mjs`](../../../scripts/chrome.mjs) finds:
Chrome in its usual install folder, else Chromium or Edge. Each run starts the
browser with a new temporary profile and deletes it at the end. The labels use
Bahnschrift and Segoe UI; on other systems Chrome uses its fallback fonts.

## Render

    node render.mjs index.html frames 240 1
    ffmpeg -framerate 30 -i frames/f_%05d.png -an -c:v libx264 -crf 22 -preset slow -pix_fmt yuv420p -movflags +faststart webgpu.mp4

Arguments: page, output folder, frame count, browser tabs (keep this at 1).

Single test frames (still in order; skipped frames are simulated, not saved):

    node render.mjs index.html test 240 1 0 60 120 239
