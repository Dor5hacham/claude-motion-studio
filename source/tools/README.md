# Code-to-video tool projects

Each folder is a small project that turns code into one clip in `media/tools/`. All ten clips are
1280x720 at 30 fps. The other clips in `media/tools/` (`go-*` and `rust-*`) come from
[`../scratch/`](../scratch/). The committed clips were later re-encoded with
[`scripts/encode_media.mjs`](../../scripts/encode_media.mjs) at the highest CRF that keeps a VMAF of
95 against the encodes of the folder READMEs, so a render with those commands gives a larger file.

| Folder | Tool | How it makes video | Clip | Length |
|---|---|---|---|---|
| [`remotion/`](remotion/) | Remotion | React components rendered frame by frame | [`remotion.mp4`](../../media/tools/remotion.mp4), stat cards for social | 7.5 s |
| [`hyperframes/`](hyperframes/) | HyperFrames (HeyGen) | One HTML page with timed elements and a GSAP timeline, rendered by its CLI | [`hyperframes.mp4`](../../media/tools/hyperframes.mp4), product launch spot | 8 s |
| [`motion-canvas/`](motion-canvas/) | Motion Canvas | TypeScript generator animations and code morphs, rendered by a script that clicks the editor's Render button | [`motion-canvas.mp4`](../../media/tools/motion-canvas.mp4), async code explainer | 7.7 s |
| [`manim/`](manim/) | Manim Community | Python math animation | [`manim.mp4`](../../media/tools/manim.mp4), Fourier series | 7.8 s |
| [`threejs/`](threejs/) | Three.js | WebGL 3D scene captured frame by frame in headless Chrome | [`threejs.mp4`](../../media/tools/threejs.mp4), glass knot over rippling columns | 7 s |
| [`webgpu/`](webgpu/) | WebGPU | WGSL compute shader that moves one million particles | [`webgpu.mp4`](../../media/tools/webgpu.mp4), particles onto a strange attractor | 8 s |
| [`taichi/`](taichi/) | Taichi | Python kernels compiled for the GPU (Vulkan): MLS-MPM solver and renderer | [`taichi-mpm.mp4`](../../media/tools/taichi-mpm.mp4), water, jelly and snow colliding | 9 s |
| [`ffmpeg/`](ffmpeg/) | FFmpeg | One filter graph: built-in sources, audio drawn as video, `xfade` and `drawtext` expressions | [`ffmpeg-graph.mp4`](../../media/tools/ffmpeg-graph.mp4), fractal to Game of Life to Lissajous, with sound | 8 s |
| [`matplotlib/`](matplotlib/) | Matplotlib | `FuncAnimation` updates the figure, `FFMpegWriter` records it | [`matplotlib.mp4`](../../media/tools/matplotlib.mp4), SGD vs momentum vs Adam | 8 s |
| [`pyvista/`](pyvista/) | PyVista (VTK) | Scientific visualization: vector field, stream tracer, tubes, offscreen render | [`pyvista.mp4`](../../media/tools/pyvista.mp4), streamlines around a sphere | 8 s |

## What you need

- FFmpeg on PATH.
- Node 22 or newer (24 used here) for Remotion, HyperFrames, Motion Canvas, Three.js, WebGPU and
  the FFmpeg runner.
- Google Chrome for Motion Canvas (`render.mjs`), Three.js and WebGPU. The scripts find Chrome in its
  usual install folder, else Chromium or Edge (see [`scripts/chrome.mjs`](../../scripts/chrome.mjs));
  set `CHROME_PATH` to use another browser executable. Remotion and HyperFrames download their own
  headless Chrome.
- [uv](https://docs.astral.sh/uv/) for Manim, Matplotlib, PyVista and Taichi.
- The clips were made on Windows with Windows system fonts. The FFmpeg, Matplotlib, PyVista and
  Taichi sources find the font files on Windows, macOS and Linux and use a similar font when one is
  missing. Set `MOTION_FONT_DIR` to a folder with the original files to search it first.

## Before you run them

- Run each command from the tool's own folder. The README there has the exact commands.
- The FFmpeg, Matplotlib, PyVista and Taichi renders write straight over the clip in
  `media/tools/`. The other projects write inside their own folder.
- `node_modules`, downloaded browsers and renders are not committed. No lock files are committed
  either, so an install can bring newer versions of packages that are not pinned.
- HyperFrames downloads its own headless Chrome (about 270 MB) into `~/.cache/hyperframes` on the
  first check or render.
- Remotion downloads Chrome Headless Shell into the project on the first render.
- WebGPU needs a secure context: serve the page from `http://localhost` or `http://127.0.0.1`, not
  `file://`.
- The Three.js and WebGPU pages expose `window.renderFrame(f)`, so every frame is exact. WebGPU
  frames must render in order because the simulation keeps state.
- The Three.js and WebGPU renderers both use port 8124. Run one at a time.

## License

The code in these folders is under the [MIT License](../../LICENSE). The tools keep their own
licenses, and Remotion is not open source. See
[`THIRD_PARTY_NOTICES.md`](../../THIRD_PARTY_NOTICES.md).
