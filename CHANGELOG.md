# Changelog

## Unreleased

### New
- **Proof Reel 2 page design**: catalog cards are slimmer (title, one line of description, run tag, tool, stage) and sit in a grid of columns. **Pull a galley proof** opens a side sheet for one card with its notes and the full prompt with every number marked; the values that come from the card's sliders are live controls in the margin and stay in sync with its Tweak panel, and **Copy the proof** copies the prompt with the current values. Prev and Next (or the arrow keys) step through the cards that show. Section headings set their lead text beside the title on wide screens, learning demos get crop marks, and in Proof Reel every stage has misregistered red and cyan ink edges that snap into register on hover.
- **Faster and lighter**, measured with the new `npm run bench` (median of 10 page opens, before and after, same machine): the page opens in 453 ms instead of 882 ms, runs 83 ms of script instead of 187 ms, uses 4.7 MB of JS heap instead of 12.3 MB, builds 23,267 DOM nodes instead of 79,398, reads 10.7 MB instead of 21.6 MB, idles at 2.1% CPU instead of 4.0%, runs the Playground at 9.2% CPU instead of 25.2% (on a 240 Hz frame rate), and answers a search keystroke in 5.8 ms instead of 25.8 ms. How:
  - Catalog cards are built only when they come near the screen (`EX.ensure`); a light shell holds each card's place and search data.
  - The 12 vendor libraries load only when a card needs them (`EX.lib`, `EX.need`).
  - Learning demos no longer force a layout each at load, and the post effects demo starts WebGL only when it is shown.
  - The front page highlights are small looping MP4 videos with WebP posters (2.7 MB instead of 8.4 MB of GIF) that play only while visible and stay still with motion off.
  - Live cards draw at most 60 frames a second unless the pointer is on them. Stepped simulations run 60 steps a second at 1x on any screen refresh rate; before, they ran 2.4 to 4 times too fast on 144 to 240 Hz screens.
- **Less work at open and while idle**, measured with `npm run bench` (median of 3 alternating runs of 3 page opens, same machine): card code loads per section from a generated card index (76 requests instead of 253, 6.75 MB read instead of 10.7 MB, 3.7 MB of JS heap instead of 4.7 MB); the Make tools and the technique index build the first time their section shows (11,576 DOM nodes instead of 22,909, 30 ms of script instead of 78 ms, 319 ms of main-thread work instead of 552 ms); the card, learning demo and Director frame loops ask for frames only when a 60 Hz slot is due or something they draw is on screen (idle CPU 0.39% instead of 2.04%, Playground CPU 6.2% instead of 7.9%). The Playground CPU in `npm run bench` is now measured over 3 s with no frame loop of its own, and the budgets in `scripts/bench-budget.json` are lower.
- **Lighter README**: the catalog tables show small still previews (6.6 KB on average) that link to the animated preview, and the section contact sheets are 1600 px WebP instead of 3200 px JPEG. A full scroll of the README and all section pages downloads 19.3 MB instead of 167.5 MB.
- **Smaller clone**: the old GIFs and old video encodings are removed from git history, so a fresh clone downloads 358 MiB instead of 1.63 GiB. Every commit hash changed; clone the repository again.: the README previews are animated WebP instead of GIF (`readme/assets` 286 MB to 147 MB; the 34 previews that lost visible detail at quality 75 are lossless), and 73 of 80 page videos are re-encoded with H.264 at a VMAF of 95 or higher (tracked videos 312 MB to 200 MB). `scripts/encode_media.mjs` does the VMAF-checked encoding.
- **Budgets against regressions**: `scripts/check_sizes.mjs` (part of `npm run check` and `check:fast`) fails when a media folder grows past its budget or a GIF comes back, and `npm run bench` fails when a page workload is over `scripts/bench-budget.json`.
- The link check also checks video `poster` paths. The step sequencer's sound works again (its Tone.js path was wrong).
- **One consistent design**: every block of a section lines up to the same width as its heading rule (one `--w-content` token), every title uses the display face, every prompt (Say in a prompt, the prompt anatomy, the example and reel prompts, the builder output) uses the same prompt paper, and the tag rows of catalog cards line up across a row. The page has no inline styles left.
- **One section at a time**: the page shows only the section you pick in the sidebar or the header, with Previous and Next links at its end, so there is far less to scroll. A link to a card opens its section, a search shows its matches across the whole catalog, and Back and Forward move between sections. The Show all on one page button (or `?view=all`) shows the whole page as one scroll again. Term lists, the six habits, the example prompts after the first, the tool table, the reel notes and the 3D engine notes are folded behind one-line summaries.
- **Smaller code files**: `site/site.js` is split into seven feature files in `site/page/` and `site/site.css` into nine files in `site/css/`.
- **Easier to use**: `/` focuses the search box and Esc clears it. The search and the Show and Runs on filters are kept in the address, so a reload or a copied link opens the same view, and every filter button shows how many cards it has. When nothing matches, the catalog says so and offers one Clear search and filters button. A galley proof has a Copy link button, and `index.html?proof=<id>` opens that card's proof. A Skip to content link comes first for keyboard users, and the search result count is read out by screen readers.
- **Faster checks while you work**: `npm run check:quick` runs the site check without the one-by-one card renders.
- **Clearer front page**: a short hero with the live technique count, a four-step "How to use this page" (learn the words, find a technique, read its card, make your own) in place of the hero numbers and the eight Where to go tiles, the sixteen highlights as proof cards with their run tag, section and card number, then the four reels with poster frames and folded prompts. The "(new)" labels in the sidebar are gone, and the chapter banners in Proof Reel are a plain rule with the chapter name and its links.
- **Technique index by section**: the index groups its rows under one heading per section in page order, with a count that follows the search and filters. Every catalog row has a Galley proof link that opens the card's sheet in place.
- **Grouped catalog**: Play, Techniques and Production, in the sidebar and in the page. The Make part runs from prompting to the tools.
- **Page copy**: the page's own text is rewritten to be specific and short, without repeated promises and tool lists.
- **Continuous integration**: `.github/workflows/checks.yml` runs `npm run check:fast` (catalog, ruff, tsc, links) on each pull request and push to `main`. The browser site check needs a GPU and runs locally.
- **One command for all checks**: `npm run check` (`scripts/check_all.mjs`), `npm run check:fast` without the browser site check, and `npm run readme` to regenerate the README. `scripts/check_links.py` checks every relative link and image.
- **Less motion**: the page follows the reduce-motion setting of the system (cards show one still frame and play on demand), and a Motion button in the sidebar turns all motion off or on.
- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, issue templates and a pull request template.

### Changed
- **Lighter repository**: the 702 README and highlight GIFs are re-encoded smaller (679 MB to 294 MB, 57 percent less), and `make_readme_media.mjs` makes new ones the same way.
- Two combo cards that looked like others are redesigned and keep their ids: `combo-typesim-coral` is now a Gray-Scott skin study (zebra stripes around a word, spots inside its letters), and `combo-shatter-banner` is a theater curtain that swings open.
- **Browsers**: all 664 cards load with no errors in Firefox and in WebKit (the Safari engine, headless on Windows), as well as in Chrome and Edge. The README says what was and was not tested.

### Fixed
- The offline ZIP is removed from release v3.0: clone the repository and open `index.html`.
- `g2-nebula` and `g2-clouds` no longer stall the page when they first scroll into view (about 65 ms before, none now): their noise texture uniform is set in the frame, not in `setup`. `g2-planet` still stalls once, now 172 ms (214 ms before).
- `source/unreal/README.md` gives the editor path on every OS and no longer needs Git Bash for `pwd -W`.

## 3.0 (2026-12-10)

### New
- **Art styles in motion** (`index.html#style`): art history as motion design. Agents researched 48 art styles on the web, from Paleolithic cave painting to vaporwave, in museum and design-history sources, and derived how each one would move. The section has one live card per chosen style, and each prompt is a style recipe. The research, the rules of every style and 258 source links are in `source/styles`.
- **Six invented styles**, each made by crossing researched ones, with a manifesto, rules and a live card: Hatchmist, Plate Riot, Phase Frieze, Poolvine, Ragged Cursor and Lamp Grain.
- **Trending on X**: six style cards in the looks people share and like on X in late 2026, found by web research: mechanical creature teardown, ink-wash toon 3D, a seamless VJ loop on a beat grid, a moody fly-through in fog, 2D characters in a 3D toon world, and a press-and-hold hidden reveal.
- **Page styles**: a style picker in the sidebar re-skins the whole page. The new default is the house style invented for this project, Proof Reel: warm paper, one black key line and one vermilion spot ink, from ukiyo-e, risograph and Swiss typography. Seven historical themes (Attic vase, Ink wash, Ukiyo-e print, Deco lacquer, Swiss grid, ANSI terminal, Riso print) and the classic dark look are one click away, and `?style=<id>` links to one.
- **Director** (`index.html#director`): the page cuts its own reel from live cards on a beat grid, with seven transitions, a title card, lower thirds and a synthesized beat, records it as WebM and writes the prompt for the edit.
- **Brand motion kit** (`index.html#brandkit`): a name, three colors, a mood and a font give one set of motion rules for a logo sting, a lower third, a transition and a seamless loop, with design tokens, a Remotion prompt and WebM recording.
- **21 technique cards** in seven sections, for example fake subsurface jade, an anisotropic watch dial, a wavetable morph, Euclidean rhythms, the After Effects text animator with a range selector, view transitions, fractal flames, an ant colony, finite element jelly and Catmull-Clark subdivision from scratch, rubber-hose limbs and an explainer of shape layer operators.
- **Three Blender clips**: ferrofluid spikes, kinetic sand cut into a pinwheel, paper lanterns over a dusk lake.
- 37 new glossary terms and two new example prompts.
- **Combos** (`index.html#combo`): 36 live cards that each combine two or three techniques of the catalog into one shot, for example a murmuration that writes words, a fluid wordmark, a glass smash transition with rigid bodies, a dolly zoom down a ray-marched street and an ASCII ray marcher on a phosphor CRT. Every combo card names the cards it is built from ("Built from: A + B"), and search finds a combo by the names of its parts.
- **Motion workbench** (`index.html#workbench`): seven instruments that write motion code you can copy. Easing curve editor, spring designer (CSS `linear()` from a simulated spring), stagger choreographer, motion path maker, beat and cut planner (cut list and an FFmpeg command), shutter and motion blur lab, and a recipe mixer that renders 400 combinations of a form, a motion, a surface and a timing live and writes their prompt.
- **Reel 4, "Recipes"**: a 77 s reel of all 36 combo cards. Each hero shot opens with its recipe, every cut is on the beat of a new 124 BPM track in F minor synthesized in Python. Source in `source/reel4`.
- **Six Blender clips** in 3D engines: anamorphic word in a cloud of tiles, 3D zoetrope under a strobe, letters poured into a glass jar, cymatics on a Chladni plate, a sand harmonograph and iron filings in a moving magnetic field.
- Tutorial chapters "Combine techniques" and "Write motion code with the workbench", and combo recipes in the cheat sheet.

### Changed
- Every color in `site/site.css` is a token, so a page style is one block of custom properties in `site/themes.css`.
- GPU cards no longer freeze the page while their shaders compile: with `KHR_parallel_shader_compile`, a card starts to draw when its programs are linked. On the reference machine the longest frame while scrolling through Combos and GPU shaders for the first time went from 1.2 s to 0.2 s.
- The 147 card files moved out of one flat folder: `site/catalog/techniques/`, `site/catalog/play/` and `site/catalog/combo/`. The card runtime and the clip catalog stay in `site/catalog/`.
- `source/reel3/capture.mjs` takes `--cat combo` to capture the combo cards.
- The README art counts the reels from `media/reel/`.
- A shallow clone now downloads about 950 MB (it was about 760 MB in v2.0): reels, clips and the new previews.

### Fixed
- Every script and doc works on Windows, macOS and Linux: fonts, the browser and the Cycles GPU backend are found per OS (`MOTION_FONT_DIR`, `CHROME_PATH` and `CYCLES_DEVICE` override them), Blender resolves relative output folders, and the checks run in bash and PowerShell.
- Every script that starts Chrome (site check, README previews, catalog export, reel capture) now uses `scripts/chrome.mjs`: a new temporary profile with a seeded `Local State` file. On Windows, a new empty profile otherwise counts as a failed logon, and many runs in a short time can lock the account.
