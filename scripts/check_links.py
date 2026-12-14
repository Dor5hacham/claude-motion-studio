# Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
# SPDX-License-Identifier: MIT

# Checks that every relative link and image path in the tracked .md files and index.html resolves to a file.
import pathlib
import re
import subprocess
import sys
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
MAX_FILES = 10000
MD_LINK = re.compile(r"!?\[(?:[^\[\]]|\[[^\]]*\])*\]\(\s*<?([^)\s>]+)>?(?:\s+\"[^\"]*\")?\s*\)")
MD_REF = re.compile(r"^\s*\[[^\]]+\]:\s*<?(\S+?)>?(?:\s+.*)?$", re.M)
ATTR = re.compile(r"\b(src|href|srcset|poster)\s*=\s*[\"']([^\"']+)[\"']", re.I)
FENCE = re.compile(r"^(```|~~~).*?^\1", re.M | re.S)
INLINE_CODE = re.compile(r"`[^`\n]*`")
SCRIPT = re.compile(r"<script\b[^>]*>.*?</script>", re.I | re.S)
SCHEME = re.compile(r"^[a-z][a-z0-9+.-]*:", re.I)


def tracked_files():
    out = subprocess.run(["git", "ls-files", "-z", "*.md", "index.html"], check=False, cwd=ROOT, capture_output=True, text=True)
    if out.returncode != 0:
        sys.exit("git ls-files failed: " + out.stderr.strip())
    return [p for p in out.stdout.split("\0") if p][:MAX_FILES]


def targets(text, is_md):
    text = SCRIPT.sub("", text)
    if is_md:
        text = INLINE_CODE.sub("", FENCE.sub("", text))
        yield from MD_LINK.findall(text)
        yield from MD_REF.findall(text)
    for name, value in ATTR.findall(text):
        if name.lower() == "srcset":
            yield from (part.split()[0] for part in value.split(",") if part.strip())
        else:
            yield value


def resolves(source, link):
    path = urllib.parse.unquote(link.split("#", 1)[0].split("?", 1)[0])
    if not path:
        return True
    base = ROOT if path.startswith("/") else (ROOT / source).parent
    return (base / path.lstrip("/")).exists()


def is_local(link):
    return bool(link) and not link.startswith(("#", "//", "{", "$")) and not SCHEME.match(link)


def main():
    broken = []
    files = tracked_files()
    for source in files:
        text = (ROOT / source).read_text(encoding="utf-8", errors="replace")
        for link in sorted(set(targets(text, source.endswith(".md")))):
            if is_local(link) and not resolves(source, link):
                broken.append(f"{source}: {link}")
    for line in broken:
        print("broken link:", line)
    print(f"{len(files)} files checked, {len(broken)} broken links")
    return 1 if broken else 0


if __name__ == "__main__":
    sys.exit(main())
