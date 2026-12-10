# Matplotlib example: three optimizers, one valley

Matplotlib is the standard Python plotting library, and its animation module
turns any figure into video: `FuncAnimation` calls an `update(frame)` function
that changes the artists (line data, markers, text, the 3D camera), and
`FFMpegWriter` pipes each drawn frame to FFmpeg.

Clip: [`media/tools/matplotlib.mp4`](../../../media/tools/matplotlib.mp4) (8 s, 1280x720, 30 fps).

`optimizers.py` races three optimizers down the Rosenbrock function
`(1 - x)^2 + 100 (y - x^2)^2` from the same start point. Gradient descent (SGD)
zigzags across the steep walls and then crawls along the curved valley,
momentum builds speed along it, and Adam scales each direction by its own
gradient history. Adam ends closest to the minimum at (1, 1), momentum comes
second and SGD is far behind. None of them arrives before the clip ends.
Three views of the same run:

- a 3D surface of `log10(1 + loss)` with the trails, the camera orbiting (`view_init`)
- the paths on a filled contour map
- loss per step on a log axis

Each video frame advances 3 optimizer steps, so the 240 frames cover about 720 steps.

## Render

From this folder:

    uv run --with numpy --with matplotlib python optimizers.py

About a minute (the 3D surface is redrawn every frame). It writes straight over
`../../../media/tools/matplotlib.mp4`. The script uses Bahnschrift, and
Consolas for the step counter, found by
[`source/common/fonts.py`](../../common/README.md). Without them it uses another
installed font or the DejaVu fonts that come with Matplotlib.

Bahnschrift has no Unicode minus sign, so the script sets `axes.unicode_minus`
to False and writes the log-axis ticks as `1e-4` instead of mathtext powers.
