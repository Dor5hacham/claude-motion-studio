# Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
# SPDX-License-Identifier: MIT

# Builds "Reel 4: recipes", a 124 BPM showreel of the 36 combo cards with a synthesized F minor soundtrack.
import json
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.io import wavfile
from scipy.signal import fftconvolve

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "source" / "reel3"))
import make_reel3 as m3

r2 = m3.r2
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
WORK = Path(ARGS[0]) if ARGS else ROOT / "_work" / "reel4"
DRAFT = "--draft" in sys.argv
WEB = ROOT / "media" / "reel" / "claude-motion-reel-4.mp4"
GIF = ROOT / "readme" / "assets" / "hero-reel-4.gif"
CATALOG = ROOT / "site" / "catalog"

W, H, FPS = 1920, 1080, 30
BPM = 124
BEAT = 60 / BPM
CLIP_S = 8.0
BG, CREAM, CORAL, AMBER, CYAN = m3.BG, m3.CREAM, m3.CORAL, m3.AMBER, m3.CYAN
TRACKS = m3.TRACKS
TITLE_BEATS, RECIPE_BEATS, CARD_BEATS, WALL_BEATS, N_WALL, MEGA_BEATS, END_BEATS = 8, 2, 6, 2, 8, 16, 8
FIDELITY_MAX = 2.6


def frame_at(beat):
    return int(round(beat * BEAT * FPS))


def clamp(x):
    return min(1.0, max(0.0, x))


def read_clip(path, start_s, frames, size=None, flags="area"):
    vf = ["-vf", f"scale={size[0]}:{size[1]}:flags={flags}"] if size else []
    w, h = size or (W, H)
    cmd = ["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{max(0.0, start_s):.4f}", "-i", str(path), *vf,
           "-frames:v", str(frames), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    arr = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)
    if len(arr) == 0:
        raise SystemExit(f"no frames in {path}")
    if len(arr) < frames:
        arr = np.concatenate([arr, np.repeat(arr[-1:], frames - len(arr), axis=0)])
    return arr


def card_titles():
    titles = {}
    forms = (r"id: '([\w-]+)',[^{}]*?title: '((?:[^'\\]|\\.)*)'", r"\bsimple\('([\w-]+)', '((?:[^'\\]|\\.)*)'")
    for f in sorted(CATALOG.glob("*/*.js")):
        for form in forms:
            for m in re.finditer(form, f.read_text(encoding="utf8")):
                titles.setdefault(m.group(1), m.group(2).replace("\\'", "'"))
    for c in json.loads((CATALOG / "clips-meta.json").read_text(encoding="utf8")):
        titles.setdefault("clip-" + c["id"], c["title"])
    return titles


def recipes():
    titles, mixes = card_titles(), {}
    for f in sorted((CATALOG / "combo").glob("*.js")):
        for m in re.finditer(r"id: '(combo-[\w-]+)'.*?mix: \[([^\]]*)\]", f.read_text(encoding="utf8"), re.S):
            mixes[m.group(1)] = [titles[k] for k in re.findall(r"'([\w-]+)'", m.group(2))]
    return mixes


def plan(cards, heroes, mixes):
    by_id = {c["id"]: dict(c, mix=mixes[c["id"]]) for c in cards}
    rng = np.random.default_rng(4)
    first, second = list(rng.permutation(len(cards))), list(rng.permutation(len(cards)))
    pool = [by_id[cards[i]["id"]] for i in first] + [dict(by_id[cards[i]["id"]], peak=by_id[cards[i]["id"]]["peak"] + 1.0) for i in second]
    segs = [("title", TITLE_BEATS, None)]
    for h in heroes:
        segs += [("recipe", RECIPE_BEATS, by_id[h]), ("card", CARD_BEATS, by_id[h])]
    segs += [("wall", WALL_BEATS, pool[k * 9 : k * 9 + 9]) for k in range(N_WALL)]
    segs += [("mega", MEGA_BEATS, [by_id[c["id"]] for c in cards]), ("end", END_BEATS, None)]
    return segs


def timeline(segs):
    out, beat = [], 0
    for kind, beats, data in segs:
        out.append((kind, beat, beats, data))
        beat += beats
    return out, beat


def hero_source(card, fid):
    hd = WORK / "hd" / f"{card['id']}.mp4"
    if fid.get(card["id"], 99) <= FIDELITY_MAX and hd.exists():
        return hd, None
    return WORK / "sd" / f"{card['id']}.mp4", (W, H)


def recipe_text(card):
    lines = []
    for i, name in enumerate(card["mix"]):
        t = m3.text_image(name, 78, CREAM)
        if i:
            plus = m3.text_image("+", 78, CORAL)
            img = Image.new("RGBA", (plus.width + 18 + t.width, t.height), (0, 0, 0, 0))
            img.alpha_composite(plus, (0, 0))
            img.alpha_composite(t, (plus.width + 18, 0))
            t = img
        lines.append(t)
    return lines


def recipe_frames(card, n_in, n_grow, clip):
    lines, eq = recipe_text(card), m3.text_image("=", 150, CORAL)
    gap = 112
    top = H // 2 - gap * len(lines) // 2 - 20
    per = max(1, n_in // (len(lines) + 1))
    for i in range(n_in + n_grow):
        f = np.empty((H, W, 3), np.uint8)
        f[:] = BG
        u = clamp((i - n_in) / max(1, n_grow))
        lift = -140 * m3.out_expo(u)
        for k, img in enumerate(lines):
            e = m3.out_back(clamp((i - k * per) / 6))
            if e > 0:
                m3.blend(f, img, (W - img.width) // 2, int(top + k * gap + lift + 40 * (1 - e)), clamp(e) * (1 - 0.6 * u))
        if i >= n_in:
            e = m3.out_back(clamp((i - n_in) / 4))
            m3.blend(f, eq, (W - eq.width) // 2, int(top + len(lines) * gap + lift - 10 + 30 * (1 - e)), clamp(e) * (1 - clamp((u - 0.5) * 3)))
            grow_tile(f, clip[i - n_in], u)
        yield m3.punch(f, i, 0.6)


def grow_tile(f, src, u):
    s = 0.08 + 0.92 * clamp((u - 0.2) / 0.8) ** 2.2
    if u < 0.2:
        return
    w, h = max(8, int(W * s)), max(8, int(H * s))
    tile = np.array(Image.fromarray(src).resize((w, h), Image.Resampling.BILINEAR))
    x, y = (W - w) // 2, (H - h) // 2 + int(160 * (1 - s))
    y = max(0, min(H - h, y))
    f[y : y + h, x : x + w] = tile
    if s < 0.98:
        f[max(0, y - 3) : y, x : x + w] = CREAM
        f[y + h : min(H, y + h + 3), x : x + w] = CREAM
        f[y : y + h, max(0, x - 3) : x] = CREAM
        f[y : y + h, x + w : min(W, x + w + 3)] = CREAM


def lower_third(card, color):
    a = m3.text_image(card["title"], 46, CREAM)
    b = m3.text_image("  +  ".join(card["mix"]), 27, AMBER)
    w, h = max(a.width, b.width) + 64, 124
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=12, fill=(11, 11, 16, 220))
    d.rounded_rectangle([16, 18, 24, h - 18], radius=3, fill=(*color, 255))
    img.alpha_composite(a, (38, 10))
    img.alpha_composite(b, (40, 72))
    return img


def label_spot(clip, w, h):
    spots = [(40, H - h - 40), (W - 40 - w, H - h - 40)]
    gray = clip[::10].astype(np.float32).mean(axis=3)

    def busy(k):
        x, y = spots[k]
        part = gray[:, max(0, y - 12) : y + h + 12, max(0, x - 12) : x + w + 12]
        edges = np.abs(np.diff(part, axis=2)).mean(axis=(1, 2)) + np.abs(np.diff(part, axis=1)).mean(axis=(1, 2))
        return float(edges.mean() + 0.5 * edges.max()) + 0.3 * k

    return spots[min(range(len(spots)), key=busy)]


def card_frames(card, index, clip):
    chip = lower_third(card, TRACKS[index % len(TRACKS)])
    cx, cy = label_spot(clip, chip.width, chip.height)
    for i, src in enumerate(clip):
        f = m3.punch(src.copy(), i, 1.0)
        e = m3.out_expo(clamp((i / FPS - 0.15) / 0.45))
        blend_y = int(cy + (34 if cy > H // 2 else -34) * (1 - e))
        m3.blend(f, chip, cx, blend_y, e)
        yield f


def hero_frames(card, index, n_in, n_grow, n_card, fid):
    src, size = hero_source(card, fid)
    start = max(0.0, min(card["peak"] - n_grow / FPS, CLIP_S - (n_grow + n_card) / FPS))
    clip = read_clip(src, start, n_grow + n_card, size, "lanczos")
    yield from recipe_frames(card, n_in, n_grow, clip[:n_grow])
    yield from card_frames(card, index, clip[n_grow:])


def wall_frames(cards, number, n):
    starts = [max(0.0, min(c["peak"], CLIP_S - n / FPS)) for c in cards]
    clips = list(ThreadPoolExecutor(9).map(lambda a: read_clip(WORK / "sd" / f"{a[0]['id']}.mp4", a[1], n, (640, 360)), zip(cards, starts)))
    chips = [m3.text_image(c["title"], 24, CREAM) for c in cards]
    order = [(0, 1, 2, 3, 4, 5, 6, 7, 8), (4, 1, 3, 5, 7, 0, 2, 6, 8), (8, 7, 6, 5, 4, 3, 2, 1, 0), (0, 3, 6, 1, 4, 7, 2, 5, 8)][number % 4]
    delay = {cell: k * 0.6 for k, cell in enumerate(order)}
    for i in range(n):
        f = np.empty((H, W, 3), np.uint8)
        f[:] = BG
        for c, clip in enumerate(clips):
            x, y = (c % 3) * 640, (c // 3) * 360
            e = 0.8 + 0.2 * m3.out_back(clamp((i - delay[c]) / 5))
            if e < 0.999:
                sw, sh = int(640 * min(e, 1.0)), int(360 * min(e, 1.0))
                small = np.array(Image.fromarray(clip[i]).resize((sw, sh), Image.Resampling.BILINEAR))
                f[y + (360 - sh) // 2 : y + (360 - sh) // 2 + sh, x + (640 - sw) // 2 : x + (640 - sw) // 2 + sw] = small
                continue
            f[y : y + 360, x : x + 640] = clip[i]
            region = f[y + 320 : y + 356, x + 6 : x + 6 + min(chips[c].width + 8, 628)]
            region[...] = (region * 0.28).astype(np.uint8)
            m3.blend(f, chips[c], x + 10, y + 320)
        f[358:362], f[718:722], f[:, 638:642], f[:, 1278:1282] = BG, BG, BG, BG
        yield m3.punch(f, i, 0.7)


def mega_frames(cards, n):
    cw, ch = 320, 180
    start = max(0.0, CLIP_S - n / FPS - 0.05)
    clips = list(ThreadPoolExecutor(12).map(lambda c: read_clip(WORK / "sd" / f"{c['id']}.mp4", start, n, (cw, ch)), cards))
    big, small = m3.text_image(f"{len(cards)} COMBOS", 72, CREAM), m3.text_image("two or three techniques in every card", 34, CORAL)
    band_w = max(big.width, small.width) + 120
    dist = [np.hypot((k % 6 + 0.5) * cw - W / 2, (k // 6 + 0.5) * ch - H / 2) for k in range(len(cards))]
    top = max(dist)
    for i in range(n):
        t = i / FPS
        f = np.empty((H, W, 3), np.uint8)
        f[:] = BG
        for k, clip in enumerate(clips):
            e = clamp((t - dist[k] / top * 1.2) / 0.2)
            if e > 0:
                x, y = (k % 6) * cw, (k // 6) * ch
                f[y + 2 : y + ch - 2, x + 2 : x + cw - 2] = (clip[i][2:-2, 2:-2] * e).astype(np.uint8)
        e = m3.out_back(clamp((t - 2 * BEAT) / 0.5))
        if e > 0:
            bw, bx = int(band_w * clamp(e)), (W - int(band_w * clamp(e))) // 2
            f[440:640, bx : bx + bw] = (f[440:640, bx : bx + bw] * 0.15).astype(np.uint8)
            m3.blend(f, big, (W - big.width) // 2, int(452 + 20 * (1 - e)), clamp(e))
            m3.blend(f, small, (W - small.width) // 2, 566, clamp((t - 3 * BEAT) / 0.4))
        yield m3.punch(f, i, 1.0) if i < 10 else f


def title_frames(n):
    a = m3.text_image("MOTION STUDIO", 190, CREAM)
    b = m3.text_image("REEL 4: RECIPES", 64, CORAL)
    c = m3.text_image("36 combo cards. Two or three techniques in every one. Every frame is code.", 38, CREAM, pad=6)
    for i in range(n):
        t = i / FPS
        f = m3.tracks_backdrop(i / n, t / 1.4)
        for img, y, d in ((a, 150, 0.15), (b, 400, 0.55), (c, 520, 0.95)):
            e = m3.out_expo(clamp((t - d) / 0.8))
            m3.centered(f, img, y, 60 * (1 - e), e)
        yield (f * m3.out_expo(clamp(t / 0.5))).astype(np.uint8)


def end_frames(n):
    a = m3.text_image("Motion Studio: combos", 104, CREAM)
    b = m3.text_image("github.com/Dor5hacham/claude-motion-studio", 40, CYAN, mono=True)
    c = m3.text_image("Open source, MIT License", 40, AMBER)
    for i in range(n):
        t = i / FPS
        f = m3.tracks_backdrop(i / n, t / 1.0)
        for img, y, d in ((a, 200, 0.05), (b, 390, 0.45), (c, 480, 0.75)):
            e = m3.out_expo(clamp((t - d) / 0.7))
            m3.centered(f, img, y, 50 * (1 - e), e)
        yield (f * clamp((n / FPS - t) / 0.9)).astype(np.uint8)


def playhead(frame, t, dur):
    x = int(clamp(t / dur) * (W - 1))
    seg = W / len(TRACKS)
    for i, c in enumerate(TRACKS):
        a, b = int(i * seg), int(min((i + 1) * seg, x))
        if b > a:
            frame[-6:, a:b] = c
    frame[-14:, max(0, x - 2) : x + 3] = CREAM


def frames_of(tl, fid):
    hero_i = wall_i = 0
    for kind, beat, beats, data in tl:
        n = frame_at(beat + beats) - frame_at(beat)
        if kind == "title":
            yield from title_frames(n)
        elif kind == "recipe":
            n_card = frame_at(beat + beats + CARD_BEATS) - frame_at(beat + beats)
            n_in = frame_at(beat + 1) - frame_at(beat)
            yield from hero_frames(data, hero_i, n_in, n - n_in, n_card, fid)
            hero_i += 1
        elif kind == "wall":
            yield from wall_frames(data, wall_i, n)
            wall_i += 1
        elif kind == "mega":
            yield from mega_frames(data, n)
        elif kind == "end":
            yield from end_frames(n)


CHORDS = [[65, 68, 72], [61, 65, 68], [60, 63, 68], [63, 67, 70]]
ROOTS = [41, 37, 44, 39]
SCALE = [65, 67, 68, 70, 72, 73, 75, 77, 79, 80, 84]


def reset_mixer(dur):
    r2.DUR = dur
    r2.N = n = int(r2.SR * dur)
    r2.rng = np.random.default_rng(124)
    r2.drums, r2.music = np.zeros((2, n)), np.zeros((2, n))
    r2.send, r2.duck = np.zeros(n), np.zeros(n)
    return n


def groove_bar(t, bar, full):
    ch, root = CHORDS[bar % 4], ROOTS[bar % 4]
    bar_s = 4 * BEAT
    r2.pad(t, ch, bar_s, 0.8 if full else 0.55, cutoff=2800 if full else 1400)
    for b in range(4):
        bt = t + b * BEAT
        r2.kick(bt)
        if b in (1, 3):
            r2.clap(bt, 0.9)
        r2.hat(bt + BEAT / 2, 0.85)
        if full:
            r2.hat(bt + BEAT / 4, 0.4)
            r2.hat(bt + 3 * BEAT / 4, 0.4)
            r2.hat(bt + BEAT / 2, 0.45, open_=True)
    step = BEAT / 2 if full else BEAT
    for k in range(int(round(bar_s / step))):
        off = 0 if full else BEAT / 2
        r2.bass(t + k * step + off, root + (12 if k % 4 == 3 else 0), step * 0.85, 0.85)
    for k in range(8 if not full else 16):
        dt = BEAT / 2 if not full else BEAT / 4
        r2.pluck(t + k * dt, ch[(k * 2 + bar) % 3] + 12 + (12 if full and k % 8 >= 5 else 0), 0.8 if full else 1.0, pan=0.5 * np.sin(k * 1.3))


def recipe_notes(t, card, k):
    for j in range(len(card["mix"])):
        m3.mallet(t + j * BEAT / (len(card["mix"]) + 1), SCALE[(j * 2 + k) % len(SCALE)] + 12, 1.0, pan=-0.4 + 0.4 * j)
    r2.bell(t + BEAT, SCALE[(k + 4) % len(SCALE)] + 12, 0.6)


def cut_hit(t, k, big):
    m3.mallet(t, SCALE[k % len(SCALE)] + 12, 1.3, pan=0.25 * (-1) ** k)
    r2.snare(t, 0.5 if big else 0.3)
    if big:
        r2.crash(t, 0.55)


def master(path, n):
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


def soundtrack(tl, total_beats, path):
    n = reset_mixer(total_beats * BEAT)
    groove = TITLE_BEATS * BEAT
    walls = [beat * BEAT for kind, beat, _, _ in tl if kind == "wall"]
    mega = next(beat for kind, beat, _, _ in tl if kind == "mega") * BEAT
    end = next(beat for kind, beat, _, _ in tl if kind == "end") * BEAT
    r2.pad(0.0, [53, 60, 65, 68], groove, 0.7, cutoff=900)
    for k, m in enumerate([65, 68, 72, 75, 77, 80, 84]):
        m3.mallet(0.6 + k * BEAT / 2, m, 0.9, pan=-0.5 + k / 6)
    r2.riser(groove - 4 * BEAT, groove, 0.6)
    bars = int(round((end - groove) / (4 * BEAT)))
    for bar in range(bars):
        t = groove + bar * 4 * BEAT
        groove_bar(t, bar, t >= walls[0] - 1e-6)
    cut = 0
    for kind, beat, _, data in tl:
        if kind in ("recipe", "card", "wall"):
            cut_hit(beat * BEAT, cut, kind != "card")
            cut += 1
        if kind == "recipe":
            recipe_notes(beat * BEAT, data, cut)
    r2.riser(walls[0] - 4 * BEAT, walls[0], 0.7)
    r2.crash(walls[0], 0.9)
    r2.riser(mega - 8 * BEAT, mega, 1.0)
    for j in range(16):
        r2.snare(mega - 2 * BEAT + j * BEAT / 8, 0.3 + 0.05 * j)
    r2.impact(mega)
    for j in range(40):
        m3.mallet(mega + j * 0.04, SCALE[j % len(SCALE)] + 12 * (j // 20), 0.45, pan=np.sin(j * 0.7) * 0.7)
    r2.riser(end - 4 * BEAT, end, 0.8)
    r2.impact(end)
    r2.pad(end, [41, 53, 60, 65, 68, 72], END_BEATS * BEAT - 0.4, 1.0, cutoff=1700)
    for k, m in enumerate([77, 80, 84]):
        r2.bell(end + k * 0.12, m, 0.8, pan=-0.3 + 0.3 * k)
    master(path, n)


def encoder(out, wav, dur):
    if DRAFT:
        enc = ["-vf", "scale=960:540", "-c:v", "libx264", "-preset", "veryfast", "-crf", "24"]
    else:
        enc = ["-c:v", "libx264", "-preset", "slow", "-crf", "20", "-maxrate", "4200k", "-bufsize", "12600k"]
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-i", str(wav), "-map", "0:v", "-map", "1:a", *enc, "-threads", "8", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-t", f"{dur:.4f}", str(out)]
    return subprocess.Popen(cmd, stdin=subprocess.PIPE)


def gif_parts(tl):
    heroes = [beat * BEAT for kind, beat, _, _ in tl if kind == "recipe"]
    wall = next(beat for kind, beat, _, _ in tl if kind == "wall") * BEAT
    mega = next(beat for kind, beat, _, _ in tl if kind == "mega") * BEAT
    parts = [(heroes[k] + 0.4, 1.8) for k in (0, 2, 5, 8, 12)]
    return parts + [(wall + 0.1, 1.2), (mega + 1.6, 2.0)]


def make_gif(tl):
    files = []
    for i, (s, ln) in enumerate(gif_parts(tl)):
        f = WORK / f"gif{i}.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{s:.3f}", "-t", f"{ln:.3f}", "-i", str(WEB), "-an", "-vf", "fps=10,scale=560:-2",
                        "-threads", "8", str(f)], check=True)
        files.append(f)
    lst = WORK / "gif.txt"
    lst.write_text("\n".join(f"file '{p.as_posix()}'" for p in files), encoding="utf8")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-vf",
                    "scale=560:-2:flags=lanczos,hqdn3d=3:3:6:6,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];"
                    "[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle",
                    str(GIF)], check=True)
    print(f"gif {GIF.stat().st_size / 1e6:.2f} MB -> {GIF}")


def load():
    cards = json.loads((WORK / "toys.json").read_text(encoding="utf8"))
    edit = json.loads((Path(__file__).parent / "edit.json").read_text(encoding="utf8"))
    fid_file = WORK / "fid" / "fidelity.json"
    fid = json.loads(fid_file.read_text(encoding="utf8")) if fid_file.exists() else {}
    heroes = edit["heroes"]
    ids = {c["id"] for c in cards}
    if len(set(heroes)) != len(heroes) or not set(heroes) <= ids:
        raise SystemExit("edit.json heroes must be different combo card ids")
    if len(cards) != 36:
        raise SystemExit(f"expected 36 combo cards in toys.json, got {len(cards)}")
    return cards, heroes, fid


def main():
    cards, heroes, fid = load()
    tl, total_beats = timeline(plan(cards, heroes, recipes()))
    dur = total_beats * BEAT
    if "--gif" in sys.argv:
        make_gif(tl)
        return
    wav = WORK / "soundtrack.wav"
    soundtrack(tl, total_beats, wav)
    out = WORK / "draft.mp4" if DRAFT else WEB
    out.parent.mkdir(parents=True, exist_ok=True)
    total = frame_at(total_beats)
    proc = encoder(out, wav, dur)
    count = 0
    for f in frames_of(tl, fid):
        if count >= total:
            break
        playhead(f, count / FPS, dur)
        proc.stdin.write(f.tobytes())
        count += 1
    proc.stdin.close()
    if proc.wait() != 0 or count != total:
        raise SystemExit(f"encode failed or wrong length: {count} of {total} frames")
    for kind, beat, beats, data in tl:
        name = data["id"] if kind in ("recipe", "card") else ""
        print(f"{beat * BEAT:5.2f}  {beats * BEAT:4.2f}s  {kind} {name}")
    print(f"total {dur:.2f} s, {count} frames -> {out}")


if __name__ == "__main__":
    main()
