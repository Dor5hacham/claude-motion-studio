# FFmpeg example: a motion graphic made only of filters

FFmpeg is usually the last step of a render pipeline, but its filter graph is
also a small motion graphics tool. `graph.txt` builds the whole clip, picture
and sound, from FFmpeg's own sources and filters. `render.mjs` is one ffmpeg call
that reads it. The only other code puts the font files of your system into the graph.

Clip: [`media/tools/ffmpeg-graph.mp4`](../../../media/tools/ffmpeg-graph.mp4)
(8 s, 1280x720, 30 fps, H.264 with AAC audio).

| Part | Filters |
|---|---|
| Fractal zoom (0 to 2.8 s) | `mandelbrot` (zooms by itself), `format=gray` + `pseudocolor=preset=magma` |
| Cellular automaton (2.4 to 5.2 s) | `life` at 320x180, `scale` with `flags=neighbor` |
| Sound piece (4.8 to 8 s) | `aevalsrc` (a chord close to 2:3, 220 and 330.4 Hz, written as a math expression), `showwaves` (`cline`), `avectorscope` (Lissajous), `gradients` (spiral) |
| Transitions | `xfade` with `circleopen` and `radial` |
| Type | `drawtext` with `x` and `alpha` as easing expressions, `enable` windows, `%{pts:hms}` timecode, `drawbox` backing bars |

Notes:

- `xfade` needs both inputs at the same size, frame rate and time base, so each part ends with `fps=30,settb=1/30`.
- Inside the graph file, commas in expressions are escaped (`\,`).
- `{DISPLAY}` and `{MONO}` in the graph are the `drawtext` font. `render.mjs` replaces each with `fontfile='...'` for a font that
  [`scripts/fonts.mjs`](../../../scripts/fonts.mjs) finds, and escapes the colon in the path (`C\:/Windows/...`).
- `%{pts:FMT:OFFSET}`: the third field is an offset in seconds, not a precision.

## Render

Needs Node and FFmpeg on PATH. From this folder:

    node render.mjs

About 5 s. It writes straight over `../../../media/tools/ffmpeg-graph.mp4`.

Fonts: `{DISPLAY}` is Bahnschrift and `{MONO}` is Consolas, as in the clip. When a system does not
have them, `{DISPLAY}` uses DejaVu Sans, Liberation Sans, Arial, Helvetica or Noto Sans, and `{MONO}`
uses DejaVu Sans Mono, Liberation Mono, Menlo or Noto Sans Mono, the first one found. The search
looks in `MOTION_FONT_DIR` first (set it to a folder with one of these files to choose the font),
then in the font folders of the system, the same way as
[`source/common/fonts.py`](../../common/README.md). If no file is found, it prints one line and
uses FFmpeg's default font through fontconfig.
