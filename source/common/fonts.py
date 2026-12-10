# Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
# SPDX-License-Identifier: MIT

# Finds font files by role on Windows, macOS and Linux, so the render scripts run on any machine.
import functools
import os
import sys
from pathlib import Path

ROLES = {
    "display": ("Sans", ("bahnschrift.ttf", "DejaVuSans.ttf", "LiberationSans-Regular.ttf", "Arial.ttf", "Helvetica.ttc", "NotoSans-Regular.ttf")),
    "bold": ("Sans", ("segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf", "LiberationSans-Bold.ttf", "Arial Bold.ttf", "NotoSans-Bold.ttf")),
    "mono": ("Monospace", ("consola.ttf", "DejaVuSansMono.ttf", "LiberationMono-Regular.ttf", "Menlo.ttc", "NotoSansMono-Regular.ttf")),
    "mono-bold": ("Monospace", ("consolab.ttf", "DejaVuSansMono-Bold.ttf", "LiberationMono-Bold.ttf", "Menlo.ttc", "NotoSansMono-Bold.ttf")),
    "code": ("Monospace", ("CascadiaMono.ttf", "DejaVuSansMono.ttf", "LiberationMono-Regular.ttf", "Menlo.ttc", "NotoSansMono-Regular.ttf")),
    "serif": ("Serif", ("georgia.ttf", "DejaVuSerif.ttf", "LiberationSerif-Regular.ttf", "NotoSerif-Regular.ttf")),
}
MAX_DIRS = 4096


def system_dirs():
    dirs = []
    for var, sub in (("WINDIR", ("Fonts",)), ("LOCALAPPDATA", ("Microsoft", "Windows", "Fonts"))):
        if os.environ.get(var):
            dirs.append(Path(os.environ[var], *sub))
    if os.name == "posix":
        home = Path.home()
        dirs += [Path("/System/Library/Fonts"), Path("/Library/Fonts"), home / "Library" / "Fonts"]
        dirs += [Path("/usr/share/fonts"), Path("/usr/local/share/fonts"), home / ".local" / "share" / "fonts", home / ".fonts"]
    return dirs


def scan(roots):
    found = {}
    budget = MAX_DIRS
    for root in roots:
        if not root.is_dir():
            continue
        for top, subdirs, files in os.walk(root):
            budget -= 1
            if budget < 0:
                return found
            subdirs.sort()
            for name in files:
                found.setdefault(name.lower(), os.path.join(top, name))
    return found


@functools.lru_cache(maxsize=None)
def tiers():
    override = os.environ.get("MOTION_FONT_DIR")
    if override and not Path(override).is_dir():
        print(f"fonts: MOTION_FONT_DIR is not a folder: {override}", file=sys.stderr)
    return ([scan([Path(override)])] if override else []) + [scan(system_dirs())]


@functools.lru_cache(maxsize=None)
def font_path(role):
    if role not in ROLES:
        raise ValueError(f"unknown font role {role!r}; use one of {', '.join(ROLES)}")
    names = ROLES[role][1]
    for index in tiers():
        for name in names:
            if name.lower() in index:
                return index[name.lower()]
    print(f"fonts: no {role} font found ({', '.join(names)}); using a default font. Set MOTION_FONT_DIR to a folder with one of these files.", file=sys.stderr)
    return None


def pil_font(role, size):
    from PIL import ImageFont

    path = font_path(role)
    return ImageFont.truetype(path, size) if path else ImageFont.load_default(size)


def drawtext_font(role):
    path = font_path(role)
    if not path:
        return f"font={ROLES[role][0]}"
    return "fontfile='" + path.replace("\\", "/").replace(":", "\\:") + "'"


def blender_font(role):
    import bpy

    path = font_path(role)
    return bpy.data.fonts.load(path if path else "<builtin>")
