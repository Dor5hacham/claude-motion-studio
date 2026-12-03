# Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
# SPDX-License-Identifier: MIT

# Writes the generated parts of the docs from scripts/catalog.json (made by export_catalog.mjs):
#  - CATALOG.md: every technique with its preview GIF and prompt, one section per category
#  - README.md: the same catalog in collapsed sections (CATALOG markers), and a copy of
#    docs/tutorial.md and docs/cheat-sheet.md (TUTORIAL and CHEATSHEET markers)
# Usage: python scripts/build_readme.py   (run from the repository root)
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
README = ROOT / "README.md"
CATALOG_MD = ROOT / "CATALOG.md"
CATALOG = ROOT / "scripts" / "catalog.json"
# GitHub stops rendering a Markdown file after 512,000 bytes.
LIMIT = 512_000
# (category id, section name, one-line blurb), in page order. The index gives the section number.
SECTIONS = [
    ("reel", "The reel, scene by scene", "Scenes and transitions of the first reel."),
    ("play", "Playground", "Toys to poke, drag, pluck and break, each with sliders to tinker with."),
    ("type", "Text in motion", "Kinetic type, reveals, scrambles and letters that melt, fill or fly."),
    ("mg", "2D motion graphics", "Shape layers, paths, morphs, parallax and other 2D animation."),
    ("ui", "App and web UI motion", "Buttons, loaders, toggles, cards and transitions for apps and sites."),
    ("sim", "Simulation and generative art", "Flow fields, flocks, cloth, sand, slime mold and generative art."),
    ("gpu", "GPU shaders", "Fragment shaders: fluids, fractals, ray marching, noise and post effects."),
    ("audio", "Sound and motion", "Motion that makes or follows sound: synths, visualizers, beat sync."),
    ("libs", "Animation libraries", "The same ideas with Three.js, GSAP, PixiJS, p5.js, D3, Matter.js and more."),
    ("engine", "3D engines (Blender, Unreal)", "Blender and Unreal shots: physics, cloth, liquid, fire, Lumen, Niagara."),
    ("tools", "Code-to-video tools", "Remotion, HyperFrames, Motion Canvas, Manim, Taichi and other code-to-video tools."),
    ("edit", "Editing and post-production", "Work on footage: speed ramps, grades, datamosh, tracking, stabilization."),
    ("scratch", "Built from scratch", "Renderers, solvers and synths written with no engine or library."),
]


def cell(text: str) -> str:
    # Makes catalog text safe for one Markdown table cell. CSS at-rules such as @property go in
    # backticks, because GitHub turns a bare @word into a link to that user or organization.
    text = text.replace("|", "/").replace("\n", " ").strip()
    return re.sub(r"(?<![\w`])(@[A-Za-z][\w-]*)", r"`\1`", text)


def table(rows) -> list[str]:
    out = ["| Preview | Technique | Prompt to copy |", "|---|---|---|"]
    for c in rows:
        gif = f"media/readme/cards/{c['id'].removeprefix('ex-')}.gif"
        if not (ROOT / gif).is_file():
            raise SystemExit(f"missing preview {gif}: run node scripts/make_readme_media.mjs")
        link = f"index.html#{c['id']}"
        kind = " (clip)" if c["kind"] == "clip" else ""
        preview = f'<a href="{link}"><img src="{gif}" width="240" alt="{html.escape(c["title"])}" loading="lazy"></a>'
        name = f"**[{cell(c['title'])}]({link})**{kind}<br><sub>{cell(c['tool'])} / {c['runs']}</sub>"
        out.append(f"| {preview} | {name} | {cell(c['prompt'])} |")
    return out


def counts(cards) -> str:
    live = sum(1 for c in cards if c["kind"] == "live")
    sliders = sum(1 for c in cards if c["sliders"])
    return f"**{len(cards)} techniques**: {live} run live in the page ({sliders} with sliders), {len(cards) - live} are rendered clips."


def sections(cards):
    for idx, (cat, name, blurb) in enumerate(SECTIONS):
        rows = [c for c in cards if c["cat"] == cat]
        if rows:
            yield idx, cat, name, blurb, rows


def anchor(title: str) -> str:
    return re.sub(r"[^a-z0-9 -]", "", title.lower()).replace(" ", "-")


def readme_catalog(cards) -> str:
    out = [counts(cards) + " The same tables, not folded, are in [CATALOG.md](CATALOG.md)."]
    for idx, cat, name, blurb, rows in sections(cards):
        n_live = sum(1 for c in rows if c["kind"] == "live")
        n_clip = len(rows) - n_live
        # The H3 stays outside <details>, so its anchor (for example #text-in-motion-36) keeps working.
        out.append(f"\n### {name} ({len(rows)})\n")
        out.append("<details>")
        # The tag leaves out zero counts, and its words are joined by &nbsp; so a narrow screen
        # moves the whole tag to the next line instead of breaking it in the middle.
        tag = [f"SECTION {idx + 1:02d} OF {len(SECTIONS):02d}"]
        if n_live:
            tag.append(f"{n_live} LIVE")
        if n_clip:
            tag.append(f"{n_clip} CLIPS")
        tag_html = " / ".join(tag).replace(" ", "&nbsp;")
        out.append(f"<summary><b>Show all {len(rows)} with previews and prompts</b> <sub>{tag_html}</sub><br>{blurb}</summary>\n")
        out.extend(table(rows))
        out.append("\n</details>")
    return "\n".join(out)


def catalog_md(cards) -> str:
    out = [
        "<!-- Generated by scripts/build_readme.py. Do not edit by hand. -->",
        "# Catalog",
        "",
        counts(cards) + " Click a preview or a name to open the card in `index.html` (open the file locally; the link jumps to the card). Back to the [README](README.md).",
        "",
        "| Section | Techniques |",
        "|---|---|",
    ]
    for _, _, name, _, rows in sections(cards):
        out.append(f"| [{name}](#{anchor(f'{name} ({len(rows)})')}) | {len(rows)} |")
    for _, cat, name, blurb, rows in sections(cards):
        out.append(f"\n## {name} ({len(rows)})\n")
        out.append(blurb + "\n")
        if (ROOT / f"media/readme/poster-{cat}.jpg").is_file():
            alt = f"{name}: a contact sheet of the section cards"
            out.append(f'<p><img src="media/readme/poster-{cat}.jpg" width="100%" alt="{alt}"></p>\n')
        out.extend(table(rows))
        out.append("\n[Back to the section list](#catalog)")
    return "\n".join(out) + "\n"


def doc_section(name: str) -> str:
    """docs/<name>.md as a README section: no title, headings one level down, links rebased to the root."""
    text = (ROOT / "docs" / f"{name}.md").read_text(encoding="utf-8")
    text = re.sub(r"\A<!--.*?-->\n# [^\n]*\n\n", "", text, flags=re.S)
    text = re.sub(r"^(#{2,5}) ", r"#\1 ", text, flags=re.M)
    text = text.replace("](../README.md#", "](#").replace('src="../', 'src="').replace("](../", "](")
    return text.rstrip()


def fill(text: str, marker: str, block: str) -> str:
    new, n = re.subn(rf"(<!-- {marker}:START -->\n).*?(<!-- {marker}:END -->)", lambda m: m.group(1) + block + "\n" + m.group(2), text, flags=re.S)
    if n != 1:
        raise SystemExit(f"README.md is missing the {marker} markers")
    return new


def main() -> int:
    cards = json.loads(CATALOG.read_text(encoding="utf-8"))
    text = README.read_text(encoding="utf-8")
    text = fill(text, "TUTORIAL", doc_section("tutorial"))
    text = fill(text, "CHEATSHEET", doc_section("cheat-sheet"))
    text = fill(text, "CATALOG", readme_catalog(cards))
    full = catalog_md(cards)
    for name, body in (("README.md", text), ("CATALOG.md", full)):
        size = len(body.encode("utf-8"))
        print(f"{name}: {size:,} bytes")
        if size > LIMIT:
            print(f"{name} is over GitHub's {LIMIT:,} byte render limit")
            return 1
    README.write_text(text, encoding="utf-8", newline="\n")
    CATALOG_MD.write_text(full, encoding="utf-8", newline="\n")
    print(f"catalog written: {len(cards)} cards")
    return 0


if __name__ == "__main__":
    sys.exit(main())
