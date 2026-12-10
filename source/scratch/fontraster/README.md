# How a font becomes pixels: a TrueType rasterizer in Rust, from scratch

A font parser and rasterizer in one Rust file with no crates. It reads the Georgia ampersand from `georgia.ttf` and animates the steps of drawing it: points, curves, a scanline fill, then anti-aliased pixels at text size. The labels are drawn by the same code from `bahnschrift.ttf`. Clip: `media/tools/rust-font-rasterizer.mp4` (8 s, 1280x720, 30 fps).

## How it works
- Parsing: the table directory, `head` (units per em, loca format), `hhea` and `hmtx` (advance widths), `cmap` format 4 (character to glyph index), `loca` and `glyf`. Simple glyphs decode their contour end points, run-length flags and delta-coded x and y coordinates; composite glyphs are followed with their offsets.
- Outlines: TrueType contours are quadratic Bezier curves. Two off-curve points in a row imply an on-curve point halfway between them; the code rebuilds those before drawing.
- Steps on screen: points pop in along each contour with an overshoot ease (cream dots on the curve, coral squares for control points), the control polygon appears, the curves trim on, a scanline sweeps down and marks every crossing with the outline, and the spans between crossings with a nonzero winding count light up as the fill appears above it.
- Coverage: the fill uses a signed-area accumulation rasterizer. Each edge adds the exact area it sweeps through each pixel of a row, and a running sum along the row turns that into coverage between 0 and 1. That gives the soft gray edge pixels in the magnified 34x34 grid, which is the same glyph at about 30 px.

## Render
Run these from this folder (`source/scratch/fontraster`) in bash (Git Bash on Windows). The glyph font is the first of `georgia.ttf`, `DejaVuSerif.ttf`, `LiberationSerif-Regular.ttf` and `NotoSerif-Regular.ttf` that the program finds, and the label font is the first of `bahnschrift.ttf`, `DejaVuSans.ttf`, `LiberationSans-Regular.ttf`, `Arial.ttf` and `NotoSans-Regular.ttf`. It looks in `MOTION_FONT_DIR` first, then in the font folders of the system, the same way as [`source/common/fonts.py`](../../common/README.md) (on Windows it finds Georgia and Bahnschrift, as in the clip). Pass `--font` and `--labels` to use other TrueType files (with TrueType outlines, not CFF or `.ttc`). If it finds no font, it stops with a message that names the files. The on-screen caption names Georgia whatever font you pass.
```
export CARGO_TARGET_DIR="$HOME/cargo-target"   # any folder outside the repo
RUSTFLAGS="-C target-cpu=native" cargo build --release
"$CARGO_TARGET_DIR/release/fontraster" frames --frames 240
ffmpeg -framerate 30 -i frames/f_%04d.ppm -c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p -movflags +faststart -threads 8 rust-font-rasterizer.mp4
```
The full render takes about 4 s.
