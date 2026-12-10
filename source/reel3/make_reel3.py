# Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
# SPDX-License-Identifier: MIT

# Builds "Reel 3": a 90 s, 120 BPM showreel of all 230 Playground toys.
# Usage (from the repo root), after the captures in source/reel3/README.md:
#   uv run --with numpy --with scipy --with pillow source/reel3/make_reel3.py [work_dir]
# Reads work_dir/toys.json, work_dir/sd/<id>.mp4 (640x360) and work_dir/hd/<id>.mp4 (1920x1080).
# Writes media/reel/master/claude-motion-reel-3-master.mp4 (1080p60, git-ignored) and
# media/reel/claude-motion-reel-3.mp4 (1080p30 web copy). --draft renders a fast 540p30 preview.
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.io import wavfile
from scipy.signal import fftconvolve

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "source" / "reel2"))
sys.path.insert(0, str(ROOT / "source" / "common"))
import fonts
import make_reel2 as r2  # noqa: E402  (the instruments of reel 2; the music here is new)

ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
WORK = Path(ARGS[0]) if ARGS else ROOT / "_work" / "reel3"
DRAFT = "--draft" in sys.argv
MASTER = ROOT / "media" / "reel" / "master" / "claude-motion-reel-3-master.mp4"
WEB = ROOT / "media" / "reel" / "claude-motion-reel-3.mp4"

W, H, FPS = 1920, 1080, 60
BEAT = 0.5
BF = int(BEAT * FPS)  # 30 frames per beat
BG, CREAM, CORAL, AMBER, CYAN, VIOLET = (11, 11, 16), (244, 239, 230), (255, 90, 54), (255, 176, 32), (43, 196, 230), (122, 92, 255)
TRACKS = [CORAL, AMBER, CYAN, VIOLET, (95, 211, 141)]

# (kind, count): heroes are 4 beats each, walls 2 beats each.
TITLE_BEATS, MEGA_BEATS, END_BEATS = 8, 12, 8
ACTS = [("hero", 8), ("wall", 10), ("hero", 8), ("wall", 8), ("hero", 9), ("wall", 8)]
N_HERO = sum(n for k, n in ACTS if k == "hero")
N_WALL = sum(n for k, n in ACTS if k == "wall")
TOTAL_BEATS = TITLE_BEATS + 4 * N_HERO + 2 * N_WALL + MEGA_BEATS + END_BEATS
DUR = TOTAL_BEATS * BEAT


def font(size, mono=False):
    if mono:
        return fonts.pil_font("code", size)
    f = fonts.pil_font("display", size)
    try:
        f.set_variation_by_name("Bold")
    except (AttributeError, OSError, ValueError):
        return fonts.pil_font("bold", size)
    return f


def clamp(x):
    return min(1.0, max(0.0, x))


def out_expo(x):
    return 1.0 if x >= 1 else 1 - 2 ** (-10 * x)


def out_back(x):
    c = 1.9
    return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2


def read_clip(path, start, frames, size=None):
    """Frames [start, start + frames) of a capture as an (n, h, w, 3) uint8 array."""
    w, h = size or (None, None)
    if w is None:
        probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", str(path)], capture_output=True, text=True, check=True)
        w, h = (int(v) for v in probe.stdout.strip().split(",")[:2])
        vf = []
    else:
        vf = ["-vf", f"scale={w}:{h}:force_original_aspect_ratio=increase:flags=area,crop={w}:{h}"]
    raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{start / FPS:.4f}", "-i", str(path), *vf, "-frames:v", str(frames), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    arr = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)
    if len(arr) < frames:
        arr = np.concatenate([arr, np.repeat(arr[-1:], frames - len(arr), axis=0)])
    return arr


def blend(frame, overlay, x, y, alpha=1.0):
    """Alpha-composites an RGBA PIL image onto an RGB array in place."""
    ov = np.asarray(overlay)
    h, w = ov.shape[:2]
    x0, y0, x1, y1 = max(0, x), max(0, y), min(frame.shape[1], x + w), min(frame.shape[0], y + h)
    if x1 <= x0 or y1 <= y0 or alpha <= 0:
        return
    ov = ov[y0 - y : y1 - y, x0 - x : x1 - x]
    a = ov[..., 3:4].astype(np.float32) / 255 * alpha
    dst = frame[y0:y1, x0:x1]
    dst[...] = (dst * (1 - a) + ov[..., :3] * a + 0.5).astype(np.uint8)


def text_image(text, size, color, mono=False, pad=4):
    f = font(size, mono)
    box = f.getbbox(text)
    img = Image.new("RGBA", (box[2] + 2 * pad, int(size * 1.35) + 2 * pad), (0, 0, 0, 0))
    ImageDraw.Draw(img).text((pad, pad), text, font=f, fill=(*color, 255))
    return img


def label_chip(text, color):
    """The lower-left clip label, drawn like a layer name in an editor."""
    t = text_image(text, 38, CREAM)
    img = Image.new("RGBA", (t.width + 52, 70), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, img.width - 1, 69], radius=10, fill=(11, 11, 16, 215))
    d.rounded_rectangle([14, 17, 22, 53], radius=3, fill=(*color, 255))
    img.alpha_composite(t, (34, 8))
    return img


def playhead(frame, t):
    """A 6 px timeline along the bottom edge: five track colors and a cream playhead."""
    x = int(clamp(t / DUR) * (frame.shape[1] - 1))
    seg = frame.shape[1] / len(TRACKS)
    for i, c in enumerate(TRACKS):
        a, b = int(i * seg), int(min((i + 1) * seg, x))
        if b > a:
            frame[-6:, a:b] = c
    frame[-14:, max(0, x - 2) : x + 3] = CREAM


def tracks_backdrop(t, appear):
    """Motion-editor background of the title and end cards: tracks of clip blocks and a playhead."""
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    rng = np.random.default_rng(3)
    for row, color in enumerate(TRACKS):
        y = 700 + row * 62
        d.rounded_rectangle([60, y, W - 60, y + 46], radius=8, fill=(22, 22, 31))
        x = 80.0 + rng.integers(0, 120)
        k = 0
        while x < W - 220:
            wd = float(rng.integers(110, 330))
            e = out_back(clamp((appear - row * 0.07 - k * 0.05) / 0.5))
            if e > 0:
                cx, half = x + wd / 2, min(wd, W - 80 - x) / 2 * e
                d.rounded_rectangle([cx - half, y + 7, cx + half, y + 39], radius=7, fill=color)
            x += wd + float(rng.integers(14, 90))
            k += 1
    px = 60 + (W - 120) * clamp(t)
    d.line([px, 668, px, 1018], fill=CREAM, width=3)
    d.polygon([(px - 13, 650), (px + 13, 650), (px, 672)], fill=CREAM)
    return np.array(img)


def centered(frame, img, y, rise, alpha):
    blend(frame, img, (frame.shape[1] - img.width) // 2, int(y + rise), alpha)


def title_frames():
    a = text_image("MOTION STUDIO", 190, CREAM)
    b = text_image("REEL 3: THE PLAYGROUND", 64, CORAL)
    c = text_image("230 toys to poke, drag, pluck and break. Every frame is code.", 40, CREAM, pad=6)
    n = TITLE_BEATS * BF
    for i in range(n):
        t = i / FPS
        f = tracks_backdrop(i / n, t / 1.4)
        for img, y, d in ((a, 150, 0.15), (b, 400, 0.55), (c, 520, 0.95)):
            e = out_expo(clamp((t - d) / 0.8))
            centered(f, img, y, 60 * (1 - e), e)
        yield (f * out_expo(clamp(t / 0.5))).astype(np.uint8)


def end_frames():
    a = text_image("Open index.html and play", 96, CREAM)
    b = text_image("github.com/Dor5hacham/claude-motion-studio", 40, CYAN, mono=True)
    c = text_image("Open source, MIT License", 40, AMBER)
    n = END_BEATS * BF
    for i in range(n):
        t = i / FPS
        f = tracks_backdrop(i / n, t / 1.0)
        for img, y, d in ((a, 210, 0.05), (b, 390, 0.45), (c, 480, 0.75)):
            e = out_expo(clamp((t - d) / 0.7))
            centered(f, img, y, 50 * (1 - e), e)
        yield (f * clamp((n / FPS - t) / 0.9)).astype(np.uint8)


def punch(frame, i, strength):
    """Zoom punch and flash on the first frames of a shot."""
    if i >= 10 or strength <= 0:
        return frame
    k = (1 - i / 10) ** 2
    z = 1 + 0.07 * strength * k
    if z > 1.001:
        h, w = frame.shape[:2]
        cw, ch = int(w / z), int(h / z)
        crop = frame[(h - ch) // 2 : (h - ch) // 2 + ch, (w - cw) // 2 : (w - cw) // 2 + cw]
        frame = np.array(Image.fromarray(crop).resize((w, h), Image.Resampling.BILINEAR))
    flash = 0.55 * strength * max(0, 1 - i / 6) ** 2
    if flash > 0:
        frame = (frame + (255 - frame.astype(np.float32)) * flash).astype(np.uint8)
    return frame


def quiet_spot(clip, w, h):
    """The label position that covers the least detail (hint text, readouts, motion) during the shot."""
    xs, ys = (40, (W - w) // 2, W - 40 - w), (H - h - 40, 40)
    spots = [(x, y) for y in ys for x in xs]  # lower left first, so it wins a tie
    gray = clip[::10].astype(np.float32).mean(axis=3)

    def busy(spot):
        x, y = spot
        part = gray[:, max(0, y - 12) : y + h + 12, max(0, x - 12) : x + w + 12]
        edges = np.abs(np.diff(part, axis=2)).mean(axis=(1, 2)) + np.abs(np.diff(part, axis=1)).mean(axis=(1, 2))
        return float(edges.mean() + 0.5 * edges.max())

    return min(spots, key=lambda sp: busy(sp) + 0.05 * spots.index(sp))


def named_spot(name, w, h):
    """A label position set by hand in edit.json: b or t (bottom, top), then l, c or r; "2" moves it inward."""
    inset = 90 if name.endswith("2") else 0
    x = {"l": 40, "c": (W - w) // 2, "r": W - 40 - w}[name[1]]
    y = H - h - 40 - inset if name[0] == "b" else 40 + inset
    return x, y


def hero_frames(toy, index, strength, spot=None):
    start = int(round(toy["peak"] * FPS))
    clip = read_clip(WORK / "hd" / f"{toy['id']}.mp4", start, 4 * BF)
    chip = label_chip(toy["title"], TRACKS[index % len(TRACKS)])
    cx, cy = named_spot(spot, chip.width, chip.height) if spot else quiet_spot(clip, chip.width, chip.height)
    for i, src in enumerate(clip):
        f = punch(src.copy(), i, strength)
        e = out_expo(clamp((i / FPS - 0.12) / 0.45))
        blend(f, chip, cx, int(cy + (30 if cy > H // 2 else -30) * (1 - e)), e)
        yield f


def wall_frames(toys, number):
    """3 x 3 toys at their native 640 x 360 pixels; tiles pop in one after another."""
    clips = list(ThreadPoolExecutor(9).map(lambda t: read_clip(WORK / "sd" / f"{t['id']}.mp4", int(round(t["peak"] * FPS)), 2 * BF), toys))
    chips = [text_image(t["title"], 24, CREAM) for t in toys]
    order = [(0, 1, 2, 3, 4, 5, 6, 7, 8), (4, 1, 3, 5, 7, 0, 2, 6, 8), (8, 7, 6, 5, 4, 3, 2, 1, 0), (0, 3, 6, 1, 4, 7, 2, 5, 8)][number % 4]
    delay = {cell: k for k, cell in enumerate(order)}
    for i in range(2 * BF):
        f = np.empty((H, W, 3), np.uint8)
        f[:] = BG
        for c, clip in enumerate(clips):
            x, y = (c % 3) * 640, (c // 3) * 360
            e = 0.82 + 0.18 * out_back(clamp((i - delay[c]) / 10))
            tile = clip[i]
            if i - delay[c] < 10:
                sw, sh = int(640 * min(e, 1.0)), int(360 * min(e, 1.0))
                small = np.array(Image.fromarray(tile).resize((sw, sh), Image.Resampling.BILINEAR))
                f[y + (360 - sh) // 2 : y + (360 - sh) // 2 + sh, x + (640 - sw) // 2 : x + (640 - sw) // 2 + sw] = small
            else:
                f[y : y + 360, x : x + 640] = tile
                chip = chips[c]
                region = f[y + 360 - 40 : y + 360 - 4, x + 6 : x + 6 + min(chip.width + 8, 628)]
                region[...] = (region * 0.28).astype(np.uint8)
                blend(f, chip, x + 10, y + 360 - 40)
        f[359:361], f[719:721] = BG, BG
        f[:, 639:641], f[:, 1279:1281] = BG, BG
        yield f


def mega_frames(toys):
    """All toys at once: 16 x 15 cells, with a 10 x 1 strip in the middle for the count."""
    cw, ch, n = 120, 72, MEGA_BEATS * BF
    hole = {(c, 7) for c in range(3, 13)}
    cells = [(c, r) for r in range(15) for c in range(16) if (c, r) not in hole][: len(toys)]
    clips = list(ThreadPoolExecutor(16).map(lambda t: read_clip(WORK / "sd" / f"{t['id']}.mp4", 0, n, (cw, ch)), toys))
    big = text_image(f"{len(toys)} TOYS", 54, CREAM)
    small = text_image("one page, no install", 34, CORAL)
    px, py, pw = 3 * cw, 7 * ch, 10 * cw
    left = px + (pw - big.width - 40 - small.width) // 2
    dist = [np.hypot((c + 0.5) * cw - W / 2, (r + 0.5) * ch - H / 2) for c, r in cells]
    top = max(dist)
    for i in range(n):
        t = i / FPS
        f = np.empty((H, W, 3), np.uint8)
        f[:] = BG
        for clip, (c, r), d in zip(clips, cells, dist):
            e = clamp((t - d / top * 1.6) / 0.25)
            if e <= 0:
                continue
            x, y = c * cw, r * ch
            tile = clip[i][1:-1, 1:-1]
            if e < 1:
                tile = (tile * e).astype(np.uint8)
            f[y + 1 : y + 1 + tile.shape[0], x + 1 : x + 1 + tile.shape[1]] = tile
        e = out_back(clamp((t - 0.5) / 0.6))
        if e > 0:
            blend(f, big, left, int(py + 1 + 20 * (1 - e)), clamp(e))
            blend(f, small, left + big.width + 40, py + 14, clamp((t - 1.0) / 0.5))
        if t > n / FPS - 0.35:
            f = (f * clamp((n / FPS - t) / 0.35)).astype(np.uint8)
        yield f


def plan(toys, heroes):
    """The edit: a list of (kind, beats, toys). Heroes keep their listed order; walls show every toy."""
    by_id = {t["id"]: t for t in toys}
    hero_list = [by_id[h] for h in heroes]
    wall_pool = list(toys)
    wall_pool += hero_list[: N_WALL * 9 - len(wall_pool)]  # fill the last wall
    segs, h, w = [("title", TITLE_BEATS, None)], 0, 0
    for kind, count in ACTS:
        for _ in range(count):
            if kind == "hero":
                segs.append(("hero", 4, hero_list[h]))
                h += 1
            else:
                segs.append(("wall", 2, wall_pool[w * 9 : w * 9 + 9]))
                w += 1
    segs += [("mega", MEGA_BEATS, toys), ("end", END_BEATS, None)]
    return segs


# ---------------- soundtrack: D dorian, 120 BPM, toy-box mallets over the reel 2 drum kit ----------------
CHORDS = [[62, 65, 69], [60, 64, 67], [58, 62, 65], [57, 60, 64]]  # Dm C Bb Am
ROOTS = [38, 36, 34, 33]
SCALE = [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 81]


def mallet(t, m, g=1.0, pan=0.0):
    """A small wooden bar: sine partials 1, 3.93 and 9.2 with fast decays."""
    n = int(0.6 * r2.SR)
    tt = np.arange(n) / r2.SR
    f = r2.mtof(m)
    s = np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.16)
    s += 0.35 * np.sin(2 * np.pi * f * 3.93 * tt) * np.exp(-tt / 0.04)
    s += 0.12 * np.sin(2 * np.pi * min(f * 9.2, 18000) * tt) * np.exp(-tt / 0.012)
    s[: int(0.002 * r2.SR)] *= np.linspace(0, 1, int(0.002 * r2.SR))
    r2.add(s, t, 0.17 * g, pan=pan, rev=0.35, bus=r2.music)


def soundtrack(segs, path):
    r2.DUR = DUR
    r2.N = n = int(r2.SR * DUR)
    r2.rng = np.random.default_rng(230)
    r2.drums = np.zeros((2, n))
    r2.music = np.zeros((2, n))
    r2.send = np.zeros(n)
    r2.duck = np.zeros(n)

    starts, beat = [], 0
    for kind, beats, _ in segs:
        starts.append((kind, beat * BEAT, beats * BEAT))
        beat += beats
    groove = TITLE_BEATS * BEAT
    mega = next(t for k, t, _ in starts if k == "mega")
    end = next(t for k, t, _ in starts if k == "end")

    r2.pad(0.0, [50, 57, 62, 65], groove, 0.7, cutoff=1000)
    for k, m in enumerate([62, 65, 69, 72, 74, 77, 81]):
        mallet(0.5 + k * 0.25, m, 0.9, pan=-0.5 + k / 6)
    r2.riser(groove - 2.0, groove, 0.6)

    wall_times = [(t, t + d) for k, t, d in starts if k == "wall"]

    def in_wall(x):
        return any(a <= x < b for a, b in wall_times)

    t, bar = groove, 0
    while t < end - 1e-6:
        ch, root = CHORDS[bar % 4], ROOTS[bar % 4]
        full = in_wall(t)
        r2.pad(t, ch, 2.0, 0.75 if full else 0.5, cutoff=2600 if full else 1500)
        for b in range(4):
            bt = t + b * BEAT
            r2.kick(bt)
            if b in (1, 3) and bar >= 2:
                r2.clap(bt)
            r2.hat(bt + 0.25, 0.9)
            if full:
                r2.hat(bt + 0.125, 0.45)
                r2.hat(bt + 0.375, 0.45)
                r2.hat(bt + 0.25, 0.5, open_=True)
        step = 0.25 if full else 0.5
        for k in range(int(2.0 / step)):
            if not full and k % 2 == 0:
                r2.bass(t + k * step + 0.25, root + (12 if k == 6 else 0), 0.22, 0.9)
            elif full:
                r2.bass(t + k * step, root + (12 if k % 4 == 3 else 0), step * 0.9, 0.8)
        # mallet line: a 3-3-2 figure in the hero shots, running 16ths over the walls
        if full:
            for k in range(16):
                mallet(t + k * 0.125, ch[k % 3] + 12 + (12 if k % 8 >= 5 else 0), 0.55, pan=0.6 * np.sin(k * 0.9))
        else:
            for k, off in enumerate((0, 0.375, 0.75, 1.0, 1.375, 1.75)):
                mallet(t + off, ch[(k + bar) % 3] + 12, 0.8, pan=-0.3 + 0.12 * k)
        t += 2.0
        bar += 1

    # one hit on every cut, rising through the scale
    cut = 0
    for k, s, d in starts:
        if k in ("hero", "wall"):
            mallet(s, SCALE[cut % len(SCALE)] + 12, 1.2, pan=0.25 * (-1) ** cut)
            cut += 1
    for i, (k, s, d) in enumerate(starts):
        if k == "wall" and starts[i - 1][0] == "hero":
            r2.riser(s - 2.0, s, 0.8)
            r2.crash(s, 0.9)
            for j in range(8):
                r2.snare(s - 1.0 + j * 0.125, 0.35 + 0.07 * j)
        if k == "hero" and starts[i - 1][0] == "wall":
            r2.crash(s, 0.6)
    r2.crash(mega, 1.1)
    for j in range(46):
        mallet(mega + j * 0.035, SCALE[j % len(SCALE)] + 12 * (j // 22), 0.45, pan=np.sin(j * 0.7) * 0.7)
    r2.riser(end - 2.0, end, 0.9)
    r2.impact(end)
    r2.pad(end, [38, 50, 62, 69, 74, 77], END_BEATS * BEAT - 0.4, 1.0, cutoff=1700)
    for k, m in enumerate([74, 77, 81]):
        r2.bell(end + k * 0.12, m, 0.8, pan=-0.3 + 0.3 * k)

    ir_n = int(1.8 * r2.SR)
    ir = r2.filt(r2.rng.standard_normal(ir_n), "lowpass", 5500) * np.exp(-np.arange(ir_n) / r2.SR / 0.4)
    wet = fftconvolve(r2.send, ir)[:n] * 0.02
    mix = r2.drums + r2.music * (1 - 0.55 * r2.duck)
    mix[0] += wet
    mix[1] += np.roll(wet, 260)
    mix = np.tanh(mix * 0.9)
    mix /= np.max(np.abs(mix)) / 0.82
    fade = int(0.8 * r2.SR)
    mix[:, -fade:] *= np.linspace(1, 0, fade) ** 2
    wavfile.write(str(path), r2.SR, (mix.T * 32767).astype(np.int16))


def frames_of(segs, spots):
    hero_i = wall_i = 0
    prev = None
    for kind, _, data in segs:
        if kind == "title":
            yield from title_frames()
        elif kind == "hero":
            yield from hero_frames(data, hero_i, 1.0 if prev in ("title", "wall") else 0.45, spots.get(data["id"]))
            hero_i += 1
        elif kind == "wall":
            for i, f in enumerate(wall_frames(data, wall_i)):
                yield punch(f, i, 0.9) if prev == "hero" else f
            wall_i += 1
        elif kind == "mega":
            yield from mega_frames(data)
        else:
            yield from end_frames()
        prev = kind


def main():
    toys = json.loads((WORK / "toys.json").read_text(encoding="utf8"))
    edit = json.loads((ROOT / "source" / "reel3" / "edit.json").read_text(encoding="utf8"))
    heroes = edit["heroes"]
    if len(heroes) != N_HERO or len(set(heroes)) != N_HERO:
        raise SystemExit(f"edit.json needs {N_HERO} different hero ids, got {len(heroes)}")
    segs = plan(toys, heroes)
    wav = WORK / "soundtrack.wav"
    soundtrack(segs, wav)

    total = TOTAL_BEATS * BF
    if DRAFT:
        out = WORK / "draft.mp4"
        enc = ["-vf", "scale=960:540,fps=30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "24"]
    else:
        MASTER.parent.mkdir(parents=True, exist_ok=True)
        out = MASTER
        enc = ["-c:v", "libx264", "-preset", "slow", "-crf", "16"]
    proc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                             "-i", str(wav), "-map", "0:v", "-map", "1:a", *enc, "-pix_fmt", "yuv420p",
                             "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", "-t", str(DUR), str(out)], stdin=subprocess.PIPE)
    count = 0
    for f in frames_of(segs, edit.get("labels", {})):
        playhead(f, count / FPS)
        proc.stdin.write(f.tobytes())
        count += 1
    proc.stdin.close()
    if proc.wait() != 0 or count != total:
        raise SystemExit(f"encode failed or wrong length: {count} of {total} frames")
    if not DRAFT:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(MASTER), "-vf", "fps=30", "-c:v", "libx264", "-preset", "veryslow", "-crf", "21",
                        "-maxrate", "3900k", "-bufsize", "11700k", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", str(WEB)], check=True)
    t = 0.0
    for kind, beats, data in segs:
        name = data["id"] if kind == "hero" else ""
        print(f"{t:5.1f}  {beats * BEAT:4.1f}s  {kind} {name}")
        t += beats * BEAT
    print(f"total {DUR:.1f} s, {count} frames -> {out}")


if __name__ == "__main__":
    main()
