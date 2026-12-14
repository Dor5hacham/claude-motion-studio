# Common helpers

`fonts.py` finds the font files that the Python render scripts draw their labels with, so the scripts run on Windows, macOS and Linux. It uses only the standard library. `pil_font` imports Pillow and `blender_font` imports `bpy` only when you call them.

`cycles_gpu.py` picks the Cycles GPU backend for the Blender scripts that render with Cycles (`liquid.py`, `ocean.py`, `cycles-photoreal.py`): the backend in `CYCLES_DEVICE` if you set it (`HIP`, `OPTIX`, `CUDA`, `METAL`, `ONEAPI` or `CPU`), else the first of HIP, OptiX, CUDA, Metal and oneAPI that has a device. It skips an integrated GPU when a discrete one of the same backend is present.

`fonts.py` is used by the scripts in `source/edit` (`color-grade.sh` through `uv run python`), `source/tools` (Matplotlib, PyVista, Taichi), `source/reel2`, `source/reel3` (and so reel 4) and five scripts in `source/blender`. Each script adds this folder to `sys.path` from its own location (for example `Path(__file__).resolve().parents[N] / "common"`), so it works from any working directory and inside `blender -b -P`.

## Roles

A script asks for a role, not a file. The first file of the list is the one the clips were made with.

| Role | Used for | Files, in order |
|---|---|---|
| `display` | titles and labels | `bahnschrift.ttf`, `DejaVuSans.ttf`, `LiberationSans-Regular.ttf`, `Arial.ttf`, `Helvetica.ttc`, `NotoSans-Regular.ttf` |
| `bold` | Blender text (Segoe UI Bold), reel 3 titles when `display` is not a variable font | `segoeuib.ttf`, `arialbd.ttf`, `DejaVuSans-Bold.ttf`, `LiberationSans-Bold.ttf`, `Arial Bold.ttf`, `NotoSans-Bold.ttf` |
| `mono` | numbers and code labels (Consolas) | `consola.ttf`, `DejaVuSansMono.ttf`, `LiberationMono-Regular.ttf`, `Menlo.ttc`, `NotoSansMono-Regular.ttf` |
| `mono-bold` | the VHS on-screen display (Consolas Bold) | `consolab.ttf`, `DejaVuSansMono-Bold.ttf`, `LiberationMono-Bold.ttf`, `Menlo.ttc`, `NotoSansMono-Bold.ttf` |
| `code` | the repository link on the reel end cards (Cascadia Mono) | `CascadiaMono.ttf`, `DejaVuSansMono.ttf`, `LiberationMono-Regular.ttf`, `Menlo.ttc`, `NotoSansMono-Regular.ttf` |
| `serif` | Georgia, for scripts that need a serif | `georgia.ttf`, `DejaVuSerif.ttf`, `LiberationSerif-Regular.ttf`, `NotoSerif-Regular.ttf` |

## Where it looks

1. The folder in the `MOTION_FONT_DIR` environment variable, if you set it. A file from the list in this folder wins over the system fonts.
2. The font folders of the system: `%WINDIR%\Fonts` and `%LOCALAPPDATA%\Microsoft\Windows\Fonts` on Windows; `/System/Library/Fonts`, `/Library/Fonts`, `~/Library/Fonts`, `/usr/share/fonts`, `/usr/local/share/fonts`, `~/.local/share/fonts` and `~/.fonts` on macOS and Linux.

Subfolders are searched too (at most 4,096 folders in total). File names match without regard to case. In each of the two steps, the order of the role's list decides which file wins.

If no file of a role is found, the script prints one line on stderr and goes on with a default: Pillow's built-in font, FFmpeg `drawtext` with the fontconfig font `Sans`, `Monospace` or `Serif`, Blender's built-in font, or the DejaVu fonts that come with Matplotlib.

To match the clips exactly on macOS or Linux, set `MOTION_FONT_DIR` to a folder that has the Windows files (`bahnschrift.ttf`, `segoeuib.ttf`, `consola.ttf`, `consolab.ttf`, `CascadiaMono.ttf`), for example:

```
MOTION_FONT_DIR=~/fonts uv run --with numpy --with pillow vhs.py
```

## Functions

| Function | Returns |
|---|---|
| `font_path(role)` | the path of the font file, or `None` |
| `pil_font(role, size)` | a Pillow font (`ImageFont.truetype`, or `ImageFont.load_default(size)`) |
| `drawtext_font(role)` | the font option for FFmpeg `drawtext`: `fontfile='...'` with the colon escaped, or `font=Sans` |
| `blender_font(role)` | a Blender font, from the file or the built-in font |
