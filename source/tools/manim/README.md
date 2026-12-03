# Manim example: Fourier series to a square wave

Manim Community is a Python library for math animation (the 3Blue1Brown
style). You build a `Scene`, add mobjects (axes, graphs, text, shapes) and call
`self.play(...)` with animations such as `Create`, `ReplacementTransform`,
`GrowFromEdge` and `LaggedStart`. Manim renders with Cairo and writes an MP4.

Clip: [`media/tools/manim.mp4`](../../../media/tools/manim.mp4) (about 7.8 s, 1280x720, 30 fps).

The scene `FourierSquare` in `fourier.py` draws axes and a sine wave, then a
dashed square-wave target. The sine wave morphs through the partial sums of the
square-wave Fourier series (1, 2, 3, 5, 9 and 24 odd harmonics) while a term
counter updates and a bar chart of harmonic amplitudes (1/k) grows below.

Text uses `Text` (Pango), not `MathTex`, so no LaTeX install is needed. The
axes have no number labels for the same reason (they use LaTeX). The font is
Bahnschrift, a Windows system font.

## Render

uv installs Manim for this one run. From this folder:

    uv run --python 3.12 --with manim manim -qm fourier.py FourierSquare

`-qm` gives 1280x720 at 30 fps. Output:
`media/videos/fourier/720p30/FourierSquare.mp4`, inside this folder. Then
re-encode it the way the gallery clip was made:

    ffmpeg -i media/videos/fourier/720p30/FourierSquare.mp4 -an -c:v libx264 -crf 22 -preset slow -pix_fmt yuv420p -movflags +faststart manim.mp4

Add `-p` to open the result, or `-s` to save only the last frame as a PNG.
