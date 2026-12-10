# Art styles

This folder holds the style research behind the art style cards and the page themes of Motion Studio: 48 art styles from cave walls to pen plotters, six styles invented for this project, the house style of the page, and seven page themes.

| File | What it holds |
|---|---|
| [`styles.json`](styles.json) | All the data. `researched`: the 48 styles in eight clusters, with their sources. `invented`: the six new styles. `house`: the house style. `themes`: the seven page themes. |
| `README.md` | This page |

The page code for the style cards is in [`site/catalog/styles/`](../../site/catalog/styles/), and the code for the page themes is in [`site/themes.css`](../../site/themes.css) and [`site/themes.js`](../../site/themes.js).

## How the styles were researched

The research was web research, done in December 2026. Eight researchers each took one cluster of six styles: the ancient world, sacred and medieval art, Asia, the Renaissance to Arts and Crafts, the avant-garde, postwar design, digital and print, and folk and textile traditions. Each researcher read museum, university, library and encyclopedia pages (252 different pages in total) and wrote one record for each style: period, region, summary, palette, shapes, composition, line and texture, typography, motion grammar, cautions and sources.

Read the records with these limits in mind:

- The hex colors are screen approximations of named pigments, inks and materials. They are not measured values.
- Most of these styles are still images. The motion grammar of a style is a derivation from its rules and from the way it was made, not a historical fact.
- Some pages refused the request or could not be opened. Each record names these limits, and the points where the sources do not agree, in its `cautions` field.

## Timeline of the researched styles

The 48 styles in order of their start date. The full record of each style (summary, palette, shapes, composition, line and texture, typography, motion grammar, cautions and sources) is in `styles.json`.

| Style | Period | Region | Three traits | How it moves |
|---|---|---|---|---|
| Paleolithic cave painting (Lascaux, Chauvet) | About 36,000 to 15,000 years ago | France (Ardeche, Dordogne) | Animal profiles with one strong contour; no ground line and no frame; soft, grainy mineral pigment on rough rock | Sprayed fields fade in, contours draw as slow hand strokes, and offset poses swap on threes or fours in a pool of lamp light that flickers |
| Ancient Egyptian painting and relief | About 3100 to 30 BC | Egypt, Nile valley | Composite figure (head in profile, eye and shoulders from the front); register lines and a squared grid; flat mineral colors with the outline last | Figures step along the register line from pose to pose; a scene builds in workshop order: grid, red draft, black correction, flat fills, outline |
| Greek Geometric pottery | About 900 to 700 BC | Greece (Athens) | Horizontal bands from foot to rim; the meander as the main motif; solid dark silhouettes that do not overlap | Bands scroll at constant speed like a vase on the wheel, the meander draws as one path, and rigid cut-out figures move on a strict beat |
| Greek black-figure and red-figure pottery | About 700 to 300 BC | Greece (Corinth, Athens), South Italy | Black silhouettes with scratched detail, or clay-color figures on a black ground; one framed panel with ornament bands; glossy black against matte orange | A hard swap of figure and ground is the main cut; details scratch on fast (black-figure) or flow with brush timing (red-figure) |
| Roman mosaic | About 200 BC to AD 500 | Roman Empire | The tessera as the unit; a central picture panel inside nested borders; stepped edges with visible joints | All motion is in steps of one tile; rows build along the contour of a figure; borders loop at constant speed |
| Roman fresco (four Pompeian styles) | About 200 BC to AD 79 | Italy (Campania, Rome) | A wall in three horizontal zones; four styles, from painted marble blocks to framed pictures; flat, saturated fresco fields | Blocks slide in and lock, a slow parallax push goes through painted openings, ornaments grow from the base up, and panels fade in; slow and symmetric |
| Byzantine mosaic | About 330 to 1453 | Byzantine Empire (Constantinople, Ravenna, Greece) | Gold ground with no depth; tall, frontal figures with halos; rank shown by height in the building | Forms build cube by cube, figures stay still, and a slow light sweep makes single gold cubes flash |
| Korean dancheong (architectural color patterns) | 357 AD to the present | Korea | Five cardinal colors; pattern units fitted to beams and eaves; black and white lines at the edge of flat color | A stamp system: pounce dots on all repeats, then one color for each pass, outline last; mirrored from the beam ends, with metronome timing |
| Chinese ink wash landscape (shan shui) | 5th century to the present; classic period about 900 to 1400 | China | Layered ink washes and named texture strokes; three distances and no fixed viewpoint; mist as blank paper | A slow handscroll travel or a vertical rise with parallax; strokes with a quick attack and a tapered end; washes bloom, and mist dissolves the scene |
| Insular art and Celtic knotwork (Book of Kells, Lindisfarne Gospels) | About 600 to 900 | Ireland, Scotland, Northumbria | Ribbon interlace, spirals and animals that bite; pattern on the full surface; letters that become ornament | One ribbon draws on at steady speed, strictly over and then under; spirals wind slowly; a slow push from the page into millimetre detail |
| Arabic and Persian calligraphic composition | Late 7th century to the present | Arab lands, Iran, Central Asia, Turkey, India, the Maghreb | Letters measured by the dot of the pen; thick and thin strokes from a fixed nib angle; ruled borders, margins and gold illumination | Each letter appears along the real path of the pen, from right to left; dots land last as light taps; chalipa lines slide on the 45 degree diagonal |
| Islamic geometric pattern (girih and zellige) | 9th century to the present | The Islamic world, from Morocco to India | Stars and polygons on hidden compass grids; interlaced straps of even width; a pattern that continues past any frame | The construction draws first and is then hidden; later motion is a rotation by the symmetry angle or a move of one repeat unit |
| Romanesque and Gothic illuminated manuscripts | About 1000 to 1500 | Western Europe | A ruled page with a strict text block; burnished gold and flat tempera color; initials with scenes and play in the margins | Workshop order: ruling, script, red rubrics, gold with one glint, flat color, outline; the text block is still and the margins move |
| Gothic stained glass | About 1140 to 1550 | France, then western Europe | Colored glass in a black lead network; medallions read from the bottom to the top; deep blue and ruby, lit from behind | The lead does not move; light is the animator, so brightness rises and falls in each pane, and scenes change cell by cell in reading order |
| Persian and Mughal miniature painting | About 1250 to the 19th century | Iran, Central Asia, Mughal India | Opaque color and gold on polished paper; a high viewpoint where higher means farther; ruled frames and decorated borders | Workshop order: red line, flat colors, fine detail, outline, a gold shimmer, the border; a slow vertical camera travel; constant light |
| Indian kolam and rangoli floor patterns | Age not settled; a daily practice today | South India (Tamil Nadu) | A grid of dots; closed loops that go around each dot; a white line of rice flour on swept ground | Dots appear first, then one continuous line at almost constant speed that ends where it started; the kolam scatters and is drawn again |
| Renaissance linear perspective and sfumato | About 1415 to 1520 | Italy (Florence, Milan, Venice) | One vanishing point at eye level; a tiled floor as the depth scale; edges as soft changes of tone | A slow dolly along the central axis; forms appear by slow layers of opacity, shadows first and highlights last |
| Andean textile geometry: Inca tocapu | About 1450 to 1540 | Central Andes (Inca Empire) | Square cells divided into geometric units; a band or a full grid; fine tapestry with sharp, flat color | Each cell changes as a whole: a swap, a quarter turn, a mirror flip or a fill row by row, on a strict even count |
| Baroque chiaroscuro and tenebrism | About 1595 to 1670 | Italy, Spain, the Netherlands, France | Darkness in most of the frame; one constricted light source; lit fragments with lost edges | Each shot starts in black; one hard key light sweeps in with a fast attack and a slow settle; transitions go through black |
| Kente cloth strip weaving (Asante and Ewe) | About the 1600s to the present | Ghana (Asante, Ewe) | Narrow woven strips sewn edge to edge; warp stripes and weft blocks; offset joins that make a checkerboard | Strips grow along the warp at constant speed; weft blocks land on a steady beat; adjacent strips run half a period apart |
| Rimpa (Rinpa) school, gold leaf screens | About 1615 to the 19th century | Japan (Kyoto) | A flat gold leaf field; bold plant silhouettes repeated with variation; pooled color (tarashikomi) | The gold field is still; motifs arrive in a stagger across the panel folds; a second color drops in and pools; the water pattern scrolls slowly |
| Japanese ukiyo-e woodblock print | Late 1670s to the 1890s | Japan (Edo) | A black key-block line; one flat color from each block, in register; asymmetric, cropped compositions | The print run: the key line first, then one color on each beat with a short press and settle; the bokashi wipe is the only gradient |
| Ndebele house painting | Mid 1700s to the present | South Africa (Ndzundza Ndebele) | Black outline on a white ground; flat color in chevrons and stepped shapes; mirror symmetry | The outline draws at hand speed, each shape fills in one step, and the design builds from the center axis outward; a whitewash wipe starts it again |
| Hawaiian kapa (barkcloth) | Before 1778 to the present | Hawaiian Islands | Beaten bark fiber with a watermark; lines from bamboo stamps in rows; straight-line geometry | Events land on the even beat of the beater; the texture resolves in three passes; stamps press one at a time along a row |
| Mexican papel picado | Mid 1800s to the present | Mexico (Puebla) | The image is made of holes in tissue paper; small bridges keep it in one piece; identical sheets hang on a string | Holes punch in hard steps on a mallet beat; the hung sheets swing as damped pendulums and a wave travels along the string |
| Polish wycinanki paper cutting (Kurpie and Lowicz) | Mid 1800s to the present | Poland (Kurpie, Lowicz) | Symmetry from the fold; a freehand scissor edge; one color (Kurpie) or layers of colors (Lowicz) | The unfold: halves open about the fold axis; layers stack from the largest to the smallest; borders repeat on an even snip rhythm |
| Arts and Crafts pattern design (Morris) | About 1860 to 1910 | Britain | A repeating plant pattern on a hidden branch or net; firm outline and flat color; hand block print, one block for each color | Stems grow at a slow, steady rate, parent before child; color lands as block impressions; loops scroll by one repeat |
| Impressionism | Early 1860s to 1886 | France | Short, thick, broken strokes; colors side by side and no black; light as the subject | Each stroke has a small jitter on twos or threes; the light drifts slowly; dissolves go stroke by stroke |
| Pointillism and Neo-Impressionism (divisionism) | About 1884 to 1906 | France, Italy | Dots of unmixed color on a lattice; complementary pairs side by side; planned and still | Dots stay in place and change state in ordered waves; the view pulls back until the image resolves; even, linear or stepped timing |
| Art Nouveau (whiplash line and Mucha posters) | About 1890 to 1914 | Europe, United States | The whiplash S-curve at each scale; flat color inside one continuous contour; a tall poster with an arch and borders | Lines grow from a root, faster through the bend, with a flick at the tip; hair and tendrils follow with a delay |
| Italian Futurism | 1909 to about 1916, second phase to 1944 | Italy | Lines of force; multiplied contours; words in freedom | Each move starts fast; a moving form leaves 4 to 8 echo copies; transitions shatter, whip or fan out; type grows with loudness |
| Art Deco | About 1910 to 1939 | France, then international | Zigzags, sunbursts and stepped forms; symmetry on a central axis; polished gold, chrome and lacquer | Mirror reveals from a central axis; tiers go up one step at a time; a highlight crosses the metal; smooth and slow |
| Suprematism | 1915 to the late 1920s | Russia | Flat geometric planes; a white ground with no horizon and no gravity; small tilts | A slow drift with no weight and very long easing; forms separate from one square; hard cuts or slow slides; an end in white on white |
| Russian Constructivism | About 1915 to about 1934 | Russia, Soviet Union | Wedge, circle and bar; photomontage and block lettering; red, black and paper | Parts slide in on straight paths, stop hard and lock; the wedge goes into a second form; montage cuts on the beat |
| De Stijl (Neo-Plasticism) | 1917 to 1931 | Netherlands | Only horizontals and verticals; three primaries with black, white and grey; balance without symmetry | Motion on the X axis or the Y axis only; lines draw from edge to edge at constant speed; planes stop on grid lines; hard cuts and straight wipes |
| Bauhaus | 1919 to 1933 | Germany | Point, line and plane; circle, square and triangle; ruler and compass construction | A point makes a line and a line makes a plane; each primary form has its own motion; measured easing in halves and quarters |
| Swiss International Typographic Style | About 1950 to 1970 | Switzerland, then international | A mathematical grid; sans serif type set flush left and ragged right; active white space | Elements move on the grid axes by whole modules with one restrained ease; the largest type moves first; slide, crop and hard cut |
| Op Art | About 1955 to 1970 | Western Europe, United States | Hard-edged periodic patterns; an all-over field with no focus; one rule of progression | One parameter of the field moves (phase, spacing, angle or moire offset) at constant or sine speed in a loop with no seam |
| Pop Art (Ben-Day dots) | Mid 1950s to about 1970 | Britain, United States | A thick black outline; flat primary colors; equal dots on a regular grid | Flat plates arrive one by one and snap into register; held frames and panel cuts; one overshoot for a sound word |
| Saul Bass style film title design | 1955 to 1995 | United States (Hollywood) | Cut-paper bars and jagged silhouettes; one symbol for each film; a flat ground | Design to the counts of the music; bars slide on fixed straight paths and stop abruptly; fragments resolve into one symbol |
| ASCII and ANSI art | 1960s to the present | United States, then international | A grid of character cells; tone from character density; 16 colors on black | The picture appears in reading order like a teleprinter; each move is one cell; tone changes in steps, and the cursor blinks |
| Generative plotter art (algorists) | 1962 to the present | Germany, United States, France, United Kingdom | A pen line of one width; a rule with controlled chance; hatching for tone | Lines draw along their path, one stroke and one pen at a time; small ramps and slow corners; one parameter changes between repeats |
| 1960s psychedelic poster art | 1965 to about 1971 | United States (San Francisco) | Swollen hand-drawn letters that fill shapes; color pairs of equal value that vibrate; a full sheet with no empty space | Slow, liquid swelling with sine easing; flips of figure and ground and color swaps; long holds |
| Pixel art (8-bit and 16-bit) | About 1972 to the present | Japan, United States, Europe | The pixel as the only unit; few colors and repeated tiles; stepped edges and dither | Moves in whole pixels with held frames; tile scrolling and short loops; palette swaps and color cycling |
| Risograph and zine print look | 1980 to the present | Japan, then worldwide | Flat spot inks; translucent overprints; misregistration and grain | One ink at a time with stamp-on reveals; layers shift a little on twos or threes; tints by dot density |
| Memphis design | 1981 to 1987 or 1988 | Italy (Milan) | Stacked, asymmetric blocks; loud patterns that do not match; flat, bright laminate | Parts drop, pop and stack with overshoot and bounce, each with its own rule; patterns swap inside the shapes; off the beat |
| Glitch art | Mid 1990s to the present | International | Errors of the format kept as the image; compression blocks and shifted rows; the primaries of a display | A clean image breaks suddenly in bursts of irregular length; rows jump, blocks freeze and datamosh smears; no easing |
| Synthwave and outrun | Mid 2000s to the present | France, then international online | A neon grid in perspective; a striped sun on a low horizon; magenta and cyan glow | One continuous drive toward the horizon at constant speed; slow neon pulses on a steady beat; short VHS accents |

## The six invented styles

Each invented style crosses two or three researched styles from different eras or regions whose rules combine. None of them uses a sacred or restricted design as a parent. `styles.json` has the full rules of each one: shapes, line and texture, typography, a motion grammar with easing curves and durations, and the idea for its live card.

### Hatchmist (calm)

A landscape is a rule that a pen follows slowly, and mist is the place where the rule stops.

- Parents: Chinese ink wash landscape (shan shui); Generative plotter art (algorists)
- Palette: `#F1EBDC`, `#1C1B19`, `#6F6D67`, `#B9B4A6`, `#2F5F8F`, `#A56A45`
- Card: Three ridge bands draw themselves on a 640 x 360 sheet, far to near, while the view drifts to the left. The pointer is a patch of mist: within 90 px of the pointer the hatch rule is interrupted, so strokes stop and leave blank paper, and they draw again 800 ms after the pointer leaves. A click sets a new random seed, and the mist band rises to clear the sheet for the next landscape.

### Plate Riot (loud)

Every plate of the print arrives at full speed, leaves its echoes behind and refuses to match the plate next to it.

- Parents: Italian Futurism; Pop Art (Ben-Day dots); Memphis design
- Palette: `#FFF6E0`, `#111111`, `#E0201B`, `#FFD400`, `#2B6CD4`, `#F39BBF`
- Card: Five plates that do not match (slab, wedge, circle, zigzag, burst) slam together into a leaning tower in the center of the 640 x 360 frame, color plates first and the black line last, and a new sound word bursts at the top. The pointer is the direction of force: the plates lean away from the pointer and send their lines of force and echo copies away from it. A click knocks the tower apart in a fan and builds a new one with the patterns swapped.

### Phase Frieze (geometric)

One key pattern, drawn as a single path, fills every band, and the only event is a change of its phase.

- Parents: Greek Geometric pottery; Op Art; De Stijl (Neo-Plasticism)
- Palette: `#F5F3EC`, `#2A1B12`, `#E3B778`, `#C98A4B`, `#D3202A`, `#1D3C8F`
- Card: Nine bands of key pattern scroll in alternate directions and tile with no seam on a 640 x 360 frame. The pointer X sets the center of the swell: units are widest below the pointer and narrowest far from it. The pointer Y selects the band that inverts into the red or blue rest bar. A click draws all bands again from the bottom up, each as a single path.

### Poolvine (organic)

A line grows like a stem, and color arrives as a drop that pools inside the leaf and stops with a dark edge.

- Parents: Art Nouveau (whiplash line and Mucha posters); Rimpa (Rinpa) school, gold leaf screens; Arts and Crafts pattern design (Morris)
- Palette: `#C8A548`, `#2A211A`, `#3D7E5B`, `#2A4B9A`, `#B43A30`, `#F2EDE0`
- Card: On a gold field of 640 x 360, six stems grow from the bottom edge in a staggered row, flick at the tip, and their leaves fill by pooling. The pointer is the light and the next drop: stem tips bend up to 14 degrees toward it with a delayed follow-through, and the leaf nearest to the pointer receives a second drop of pigment that pools into it. A click drains every pool and grows a new arrangement.

### Ragged Cursor (typographic)

Type is set by a cursor on a strict grid, flush left and ragged right, and cut-paper bars carry every line in and out.

- Parents: Swiss International Typographic Style; ASCII and ANSI art; Saul Bass style film title design
- Palette: `#FFFFFF`, `#111111`, `#9B9B9B`, `#E2231A`, `#1D4E9E`, `#F28C28`
- Card: A title card writes itself on the grid of 40 by 15 cells: one word 4 cells high, one red bar and three lines of small text, all flush left. Then a bar wipes them out and the next card writes. The pointer moves the left margin: the text block snaps to the module column below the pointer, each line flows again ragged right, and the bars slide to follow. A click types the next card immediately.

### Lamp Grain (textural)

Pigment passes a stencil onto a rough wall, two inks at a time, and a moving lamp decides what you can see.

- Parents: Paleolithic cave painting (Lascaux, Chauvet); Risograph and zine print look
- Palette: `#E4D9C3`, `#A0402A`, `#C99A3B`, `#3A3836`, `#0075BF`, `#FF48B0`
- Card: A rough wall in the dark, 640 x 360. Three sprayed shapes in two inks build up where the lamp is, grainy and a little off register, and the grain boils on threes. The pointer is the lamp: the pool of light follows it with a lag of 180 ms and shows the layers below it, and a shape that stays lit for 600 ms receives its next ink layer. A click sprays a new stencil shape at the pointer in the next ink.

## The house style: Proof Reel

The page is the printer's proof of a reel: warm paper, one black key line, one vermilion spot ink, and each moving frame mounted and marked like a plate.

Proof Reel is a light style. It is made to replace the dark dashboard look of the page and of the README art. The demo canvases stay dark, and the page frames each one like a plate in a book.

### Lineage

| Researched style | What the house style takes from it |
|---|---|
| Japanese ukiyo-e woodblock print | The black key line that comes first, one flat ink for each area, paper as the ground, and registration marks that keep the layers in place. Its short press and settle is the model for the spring curve. |
| Risograph and zine print look | A small set of spot inks, the paper color as part of the palette, and a second ink that sits a little off register, used here as the hard offset shadow. |
| Swiss International Typographic Style | The grid, text set flush left and ragged right, strong contrast of type size, active white space, one red spot color, and durations in simple ratios. |
| Generative plotter art (algorists) | Hairlines of one width, and tone from ruled lines and hatching in place of filled areas, soft shadows and glow. |
| Arts and Crafts pattern design (Morris) | The Kelmscott page: an old-style roman for headings, dense black ink and red for titles and side notes. |
| Saul Bass style film title design | Flat cut-paper bars as the only large shapes, abrupt stops, and one idea in each view. |

### Colors

| Token | Color | Role |
|---|---|---|
| `bg` | `#f2ecdf` | Page |
| `bg2` | `#e9e2d1` | Sidebar and deep areas |
| `panel` | `#fbf8f0` | Cards |
| `panel2` | `#efe8d8` | Raised controls and chips |
| `panel3` | `#e3dbc8` | Stronger raised surface |
| `well` | `#ded5c0` | Well around a demo canvas |
| `line` | `#d2c8b2` | Hairline |
| `line2` | `#857b67` | Strong line and hover line |
| `text` | `#1b1a19` | Body text |
| `text2` | `#2e2b27` | Lead text |
| `dim` | `#575147` | Secondary text |
| `dim2` | `#655f53` | Faint labels |
| `accent` | `#b83218` | Main accent (fills) |
| `onAccent` | `#fff8ec` | Ink on the accent |
| `coral` | `#b83218` | Vermilion ink (labels, marks) |
| `amber` | `#7d5200` | Ochre ink |
| `cyan` | `#1d4e89` | Prussian blue ink (links) |
| `violet` | `#6a3d9a` | Violet ink |
| `green` | `#1f6a45` | Green ink |
| `sayBg` | `#fbf1c9` | Prompt box ground |
| `sayLine` | `#d9b65a` | Prompt box line |
| `sayInk` | `#5c4300` | Prompt box ink |

Contrast, by the WCAG 2 formula: body text on the page is 14.8 to 1 and on a card 16.4 to 1. The lowest ratio of any text color or ink color on the page, sidebar, card and raised surfaces is 4.64 to 1, above the AA limit of 4.5 to 1.

### Type, shape and motion

- Display type: `"Sitka Display", "Sitka Heading", "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", "P052", "URW Palladio L", "Noto Serif", "DejaVu Serif", Georgia, serif`
- Interface type: `"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, "Helvetica Neue", "Noto Sans", "Liberation Sans", Arial, sans-serif`
- Mono type: `"Cascadia Mono", "Cascadia Code", Consolas, "SF Mono", Menlo, "DejaVu Sans Mono", "Liberation Mono", monospace`
- Corner radii: 3, 2 and 2 px. Shadow: `4px 4px 0 0 rgba(27, 26, 25, 0.14)`.
- Borders: 1px solid hairlines in the line color. The frame of a demo canvas and a control that is on take a 1px solid key line in the text color. Corners are almost square, and nothing glows.
- Motion: ease out `cubic-bezier(0.2, 0.9, 0.25, 1)`, ease in and out `cubic-bezier(0.6, 0, 0.2, 1)`, spring `cubic-bezier(0.3, 1.35, 0.5, 1)`; durations 120, 240 and 480 ms; stagger 60 ms.
- Headings: Headings are in the display serif, weight 700, sentence case, with tight leading (1.05) and no letter-spacing. One word of the h1 is italic and in the accent color. Each h2 has a mono label above it in the accent color (uppercase, letter-spacing 2px, like a plate number) and a 1px key line below it that runs to the right margin and ends in a short tick. h3 is in the UI sans, weight 600.
- Demo canvas frame: A dark demo canvas is mounted like a plate in a book. It has square corners and a 1px key line in the text color around the canvas, so the dark frame reads as a print and not as a hole in the paper. The card is a sheet in the panel color with a hairline border, the hard offset shadow and crop ticks at its corners. Where the canvas is narrower than the card, the well around it is greyboard (the well color) with the ruled baseline. Below the canvas, a slate strip in the mono font holds the title, the tool and where it runs, divided by hairlines. On hover the shadow changes to the accent color. Nothing glows and nothing is blurred.

### Motifs

- Peg bar: a round hole between two slots, the registration holes of animation paper, drawn with one radial-gradient and two linear-gradients in the line2 color at the top center of the hero and of each chapter banner. It comes from the animation desk and is the studio's own registration mark.
- Crop ticks: four short ticks, 10 px long, outside the corners of each demo card, drawn by one pseudo-element with four small linear-gradient backgrounds in the line2 color, like the crop marks of a proof.
- Ruled baseline: a repeating-linear-gradient of 1px hairlines every 24 px behind chapter banners and prompt boxes, with each fourth line stronger, like an exposure sheet.
- Register offset: the hard offset shadow changes to the accent color at 35 percent on hover and on the active item, like a spot ink that is printed a little off register.
- Frame ruler: a strip of ticks along the bottom edge of the sticky header and above each section heading, drawn with two repeating-linear-gradients (a short tick every 8 px and a tall tick every 48 px), like the ruler of a timeline.

### README art colors

- GitHub dark theme: panel `#1b1a19`, ink `#f2ecdf`, dim `#a79f90`, accents `#f0603d`, `#e3b341`, `#6aa9e9`, `#5fbf8a`.
- GitHub light theme: panel `#f6f1e5`, ink `#1b1a19`, dim `#655f53`, accents `#b83218`, `#7d5200`, `#1d4e89`, `#1f6a45`.

## The seven page themes

Each theme is a skin of one researched style for the style switcher of the page. A theme has the same color tokens as the house style, and its text colors pass the same contrast check (4.5 to 1 or more on the page, sidebar, card and raised surfaces).

| Theme | Based on | Era | Mode | Page | Text | Accent |
|---|---|---|---|---|---|---|
| Attic vase | Greek black-figure and red-figure pottery | Athens, about 530 to 320 BC | dark | `#17120f` | `#f1e9d8` | `#c8602c` |
| Ink wash | Chinese ink wash landscape (shan shui) | China, about 900 to 1400 | light | `#e6dcc3` | `#1a1917` | `#2f5f8f` |
| Ukiyo-e print | Japanese ukiyo-e woodblock print | Japan, 1765 to the 1890s | light | `#ece0c4` | `#1b1a19` | `#1d4273` |
| Deco lacquer | Art Deco | Paris, 1920s and 1930s | dark | `#0d0d0f` | `#f1e8d2` | `#c8a232` |
| Swiss grid | Swiss International Typographic Style | Zurich and Basel, about 1950 to 1970 | light | `#ffffff` | `#111111` | `#e2231a` |
| ANSI terminal | ASCII and ANSI art | Bulletin board systems, about 1985 to the late 1990s | dark | `#000000` | `#aaaaaa` | `#55ffff` |
| Riso print | Risograph and zine print look | Small-press printing, 2010s to now | light | `#f6f2e7` | `#000000` | `#ff48b0` |

### Attic vase

The red-figure mode: text and ornament in clay color, reserved on a black gloss ground. It keeps the limit of four tones (black gloss, clay orange, added white, added red), the framed panel with ornament bands, and the swap of figure and ground for the active state. The accent slots are tints of those four tones, not new hues.

- Display type: `"Gill Sans", "Gill Sans MT", "Trebuchet MS", "Lucida Grande", "Lucida Sans Unicode", "Noto Sans", "DejaVu Sans", sans-serif`
- Borders: 2px solid in the clay color around panels that frame a picture, like the frame of a vase panel. 1px solid hairlines in dilute slip brown elsewhere.
- Headings: Capitals in the clay color, weight 600, letter-spacing 3px, between two thin clay rules. The h2 label is in the mono font in added white. No italics.
- Motifs:
  - Tongue band: a row of rounded tongues below the header, drawn with a repeating radial-gradient in the clay color.
  - Key band: a 12 px strip of square key pattern above and below chapter banners, drawn with two repeating-linear-gradients (horizontal and vertical strokes) in clay on black.
  - Reserved panel: the active tab or chip inverts to a clay ground with black text, the swap of figure and ground of red-figure.
  - Incised line: a 1px line in the clay color inside dark buttons, 3 px from the edge (inset box-shadow), like a scratch through the slip.

### Ink wash

Ink tones in place of color (soot ink, middle wash and pale wash on aged paper), mist as blank paper between sections, signature columns that read from top to bottom, and azurite and malachite as the only mineral accents.

- Display type: `Constantia, "Hoefler Text", Baskerville, "Baskerville Old Face", "Noto Serif", "DejaVu Serif", Georgia, serif`
- Borders: 1px solid in the pale wash color, often at the top and bottom only, so a section stays open at the sides like a part of a scroll. No heavy boxes around text.
- Headings: Display serif in soot ink, weight 400 to 600, sentence case, with generous leading. The h2 label is in the middle wash grey. There are no rules below headings: the white space separates the sections.
- Motifs:
  - Mist fade: a section ends in a linear-gradient from the page color to transparent, 48 px high, so the next content comes out of blank paper.
  - Three distances: a chapter banner has three ridge bands at its bottom edge, drawn as three stacked elliptical radial-gradients in pale, middle and dark wash.
  - Signature column: the section number is set in a narrow column that reads from top to bottom (writing-mode: vertical-rl) at the right edge of the heading.
  - Wet edge: a panel has a soft inner shadow in the pale wash color on one side only (inset box-shadow), like the edge of a wash.
  - Scroll mount: plain bands in the bg2 color at the top and bottom of the page, like the mount of a hanging scroll.

### Ukiyo-e print

The black key-block line around each flat color area, one flat color in each area, washi paper as the ground, Prussian blue as the main ink, bokashi as the only gradient, and the registration marks of the block.

- Display type: `Rockwell, "Rockwell Nova", "American Typewriter", "Bookman Old Style", "URW Bookman", "DejaVu Serif", Georgia, serif`
- Borders: 2px solid key line in the text color (sumi black) around cards and buttons. Fills are flat, with no shadow.
- Headings: Display slab serif in sumi black, weight 700, flush left. The h2 label is in a cartouche with a key line. A 2px key line runs below the h2.
- Motifs:
  - Kento marks: an L-shaped mark at the bottom right corner and a straight mark on the bottom edge of each card, drawn by two pseudo-elements with borders, like the registration marks of a block.
  - Bokashi edge: the header and the chapter banners have one linear-gradient from Prussian blue to transparent along the top edge only. It is the single gradient of the theme.
  - Title cartouche: the h2 label sits in a narrow upright rectangle with a key line and a flat fill (writing-mode: vertical-rl).
  - Cropped shape: a chapter banner holds one large flat disc that runs off the edge (a positioned radial-gradient with a hard stop), for the cropped, asymmetric composition.

### Deco lacquer

Black lacquer, gold leaf, silver and ivory; symmetry on a central axis; stepped corners, sunbursts and chevrons; and a polished highlight that crosses metal. The accent slots use materials of the style: gilt brass, gold, silver, mother of pearl and jade.

- Display type: `Optima, Candara, "Century Gothic", "URW Gothic", "Avenir Next", "Trebuchet MS", "Noto Sans", sans-serif`
- Borders: 1px solid gold line with a second 1px gold line 3 px inside it (outline with a negative offset, or an inset box-shadow), as a double rule.
- Headings: Capitals in gold with letter-spacing 4px, centered on the axis, in a light weight at large sizes. A short gold bar sits above the heading and a chevron rule below it.
- Motifs:
  - Stepped corner: the corners of a card step in two times, drawn with small linear-gradient squares in the page color over each corner.
  - Sunburst: thin gold rays behind the hero title, drawn with a repeating-conic-gradient centered on the axis and faded by a radial mask.
  - Chevron rule: a zigzag line below headings, drawn with two linear-gradients at 45 and 135 degrees that repeat every 12 px.
  - Highlight sweep: a narrow, bright linear-gradient band that crosses a gold button one time on hover.
  - Corner fan: three concentric quarter circles in the corners of a chapter banner, drawn with a repeating-radial-gradient.

### Swiss grid

The mathematical grid, sans serif type set flush left and ragged right, strong contrast of size, active white space, black and white with one red (blue is the second spot ink), and no ornament. The other accent slots are black, grey and a dark shade of the blue ink.

- Display type: `"Helvetica Neue", Helvetica, "Arial Nova", Arial, "Nimbus Sans", "Liberation Sans", "Noto Sans", sans-serif`
- Borders: No box borders where white space can separate things. Where a line is necessary: a 2px solid black rule on the top edge only, and 1px grey hairlines elsewhere.
- Headings: Sans serif, weight 700, letter-spacing -0.02em, flush left and ragged right, sentence case. The h2 label is small, in black, with the number first. The size step between h1 and body text is large.
- Motifs:
  - Top rule: each card and each section starts with a 2px black rule on its top edge and has no other border.
  - Module grid: a faint grid of 12 columns behind chapter banners, drawn with a repeating-linear-gradient (a 1px line every 8.333 percent).
  - Red bar: one flat red rectangle in each view, for example a bar 6 px wide at the left of the current navigation item.
  - Large numeral: the section number in very large, light type, cropped by the edge of the banner (overflow: hidden).

### ANSI terminal

The monospaced character cell, the 16-color CGA text palette on black, single and double box-drawing borders, shade-character dither and the blink attribute for the cursor. Two greys between the CGA greys are added for secondary text, so that it passes the contrast check.

- Display type: `"Cascadia Mono", Consolas, "Lucida Console", "SF Mono", Menlo, Monaco, "DejaVu Sans Mono", "Liberation Mono", "Courier New", monospace`
- Borders: 1px solid single line in dark grey. Chapter banners and the active card use a double line (border-style: double, 3px) in light grey, like box-drawing characters.
- Headings: Mono, weight 700, capitals, no letter-spacing, in sizes that are whole multiples of the text size. The h2 label reads like a prompt in light cyan, and a block cursor follows it.
- Motifs:
  - Double box: border-style: double in light grey around banners and dialogs.
  - Title bar: a card title sits in a reversed bar across the top of the card, with a light grey ground and black text.
  - Shade strip: a dither strip that stands for the shade characters, drawn with a repeating-conic-gradient checker of 2 px, used as a horizontal rule.
  - Block cursor: a solid block after the active heading that blinks with a stepped animation (steps(1)), and stays still when the user prefers reduced motion.
  - Cell shadow: a hard offset shadow of 8 px by 8 px in dark grey below dialogs.

### Riso print

Flat spot inks on uncoated paper, the paper color as part of the palette, translucent overprints that make a third color, slight misregistration, halftone tints, an unprinted margin and at most four inks in a view. Accents at text size use the darker overprint colors of the inks, so that they stay readable.

- Display type: `"Arial Black", "Segoe UI Black", "Helvetica Neue", "Nimbus Sans", "Liberation Sans", "DejaVu Sans", Arial, sans-serif`
- Borders: 2px solid line in blue ink. Shapes are flat. A copy of the border in fluorescent pink, 2 to 3 px off, shows the misregistration (a hard box-shadow).
- Headings: Heavy sans in blue ink, weight 900, sentence case, with a pink copy 2 px off behind it (text-shadow: 2px 2px 0). The h2 label is in black mono.
- Motifs:
  - Misregistration: a hard box-shadow of 3px 2px 0 in fluorescent pink below elements with a blue border.
  - Halftone tint: a dot pattern on a 6 px grid, drawn with a radial-gradient, for tinted surfaces in place of opacity.
  - Overprint: two flat shapes in blue and pink with mix-blend-mode: multiply overlap in a chapter banner and make purple.
  - Paper margin: an unprinted margin of 10 px inside each card, with no art in it.

## Trending on X

In December 2026 three agents searched the web for the visual and motion styles people share and like on X. X needs a login, so they read public pages: trend reports, design press, rankings of liked posts and public post pages. A fourth agent picked the six styles with the strongest evidence, and each became a card (`site/catalog/styles/trends-a.js` and `trends-b.js`). Like counts come from the sources and were not checked on X.

| Card | Trend | Evidence |
|---|---|---|
| `style-x-teardown` | Mechanical creature teardown (exploded view loop) | This trend has the strongest X evidence in the scan. In Revid's ranking of X 3D posts (23 Oct to 8 Nov 2026, by likes, numbers reported by Revid and not checked on X), four of the top 15 are teardowns: #2 robot octopus that takes itself apart (6.8k likes, 681k views), #5 mechanical creature teardown (4k, 350k), #7 glass robot octopus (2.6k, 235k) and #15 mechanical hummingbird of about 300 parts (1.3k, 139k). An X article of 7 Dec 2026 (1.77M views, 6,114 bookmarks, measured on fxtwitter) names 'living X-ray and exploded views' (Zack D. Films) and 'exploded views and labeled cutaways' (Jared Owen) as formats that get views. Overlap note: the page already has 'Exploded product view' (clip-exploded-view). This card must be different: an animal-shaped machine of hundreds of parts, a staggered self-teardown in groups, labeled leader lines, and a seamless 20 to 25 s loop on a turntable. |
| `style-x-inktoon` | Ink-wash toon NPR 3D | #1 on Revid's ranking of X 3D posts (23 Oct to 8 Nov 2026) is an ink-wash samurai action game in Blender and three.js: 15k likes, 6.3M views (reported by Revid, not checked on X). Codrops (Sept 2026) published a WebGPU generative garden with toon shading, ink-wash shadows and silk texture. Creative Bloq frames 2026 around texture and tactile work. Overlap note: the page has a 2D ink wash handscroll (style-asia-shanshui), a cel-shaded duck pond (gpu4-toon) and an anime island clip. This card is different: real 3D forms rendered as sumi-e, with broken ink outlines and a grow-and-shed cycle. |
| `style-x-vjskull` | Seamless VJ loop: skull machine on a beat grid | Revid #4 of X 3D posts (Oct to Nov 2026; numbers reported by Revid, not checked on X) is a Blender Eevee VJ loop with a skull machine: 4.6k likes and 820k views, the second-highest view count among the short clips. Graphic Design Junction (Jan 2026) lists short seamless loops as a 2026 trend, with no numbers. Overlap note: the page has neon installations and audio-reactive visuals, but no beat-locked sculptural VJ loop where all periods divide the loop length. |
| `style-x-fogship` | Moody cinematic fly-through: lone subject in fog | Revid's ranking of X 3D posts (Oct to Nov 2026; numbers reported by Revid, not checked on X): #3 Japanese train station platform (5k likes, 306k views), #9 camera rides a lightning bolt through a storm (2.1k, 101k), #10 foggy sea with a lone ship (2k, 74k), #13 golden rings over a night landscape (1.4k, 92k). The X article of 7 Dec 2026 (1.77M views) names 'dark, moody lighting; slow camera push-ins' as a style that gets views. Overlap note: the page has a neon city flythrough, a spline camera flight and a cloud flight. This card is different: night fog, one small subject in a huge space, and a camera that rides a lightning bolt into it. |
| `style-x-toon` | 2D characters in 3D toon worlds (vertical explainer) | An X article of 7 Dec 2026 (1.77M views, 1,678 likes, 6,114 bookmarks, measured on fxtwitter) names '2D characters in 3D Blender worlds' (Ricks Clips, 485M views) and mid-action openings (Zack D. Films, 84.8B views) as formats that get views. A post of 3 Nov 2026 (71k views, 664 bookmarks) sells '3D cartoon what if explainers' as a viral reel format. A post of 25 Oct 2026 (160k views) says one vertical video reached 85M views in 24 hours. Revid #22 is a narrated short with 2D characters in 3D toon sets. No card on the page mixes flat 2D acting with a 3D set in 9:16. |
| `style-x-holdreveal` | Press-and-hold hidden reveal (X native format) | The only trend in the scan that is specific to X. Khaleej Times (26 July 2026) says the 'press and hold' trend 'exploded over the past few days', with new posts 'every hour' and thousands of creators posting versions after one Japanese AI artist made it popular. The article gives no view or post counts, and some users call it engagement bait. Search snippets (not read in full) trace it to Japanese illustrator communities on X. No card on the page uses a hold-to-reveal of a hidden image. Weaker numbers than the other five; picked for its clear X identity and because it does not duplicate a card. |

Sources:

- Mechanical creature teardown (exploded view loop): <https://www.revid.ai/claude-3d-animation>, <https://youmind.com/video-prompts/robot-octopus-teardown-3d-13431>, <https://api.fxtwitter.com/ClaudeCode_love/status/2078856549523759548>, <https://api.fxtwitter.com/finnardley/status/2129835160669446371>, <https://api.fxtwitter.com/RoundtableSpace/status/2117583820426019134>
- Ink-wash toon NPR 3D: <https://www.revid.ai/claude-3d-animation>, <https://tympanus.net/codrops/2026/09/09/still-from-akira-to-ink-wash-building-a-generative-garden-in-webgpu/>, <https://80.lv/articles/2025-recap-the-best-3d-animations-of-the-year>, <https://www.creativebloq.com/design/graphic-design/texture-warmth-and-tactile-rebellion-the-big-graphic-design-trends-for-2026>
- Seamless VJ loop: skull machine on a beat grid: <https://www.revid.ai/claude-3d-animation>, <https://graphicdesignjunction.com/2026/01/video-and-motion-creative-trends-2026/>
- Moody cinematic fly-through: lone subject in fog: <https://www.revid.ai/claude-3d-animation>, <https://api.fxtwitter.com/finnardley/status/2129835160669446371>, <https://80.lv/articles/2025-recap-the-best-3d-animations-of-the-year>
- 2D characters in 3D toon worlds (vertical explainer): <https://api.fxtwitter.com/finnardley/status/2129835160669446371>, <https://api.fxtwitter.com/RoundtableSpace/status/2117583820426019134>, <https://api.fxtwitter.com/twoclipping/status/2114255249816830261>, <https://www.revid.ai/claude-3d-animation>, <https://graphicdesignjunction.com/2026/01/video-and-motion-creative-trends-2026/>
- Press-and-hold hidden reveal (X native format): <https://www.khaleejtimes.com/lifestyle/x-press-and-hold-trend-explained-ai-images>

## Sources

Every page that the researchers read, by style. Pages that refused the request are named in the `cautions` field of the style in `styles.json` and are not in this list.

### Ancient world

**Paleolithic cave painting (Lascaux, Chauvet)**

- <https://archeologie.culture.gouv.fr/lascaux/en/raw-materials>
- <https://archeologie.culture.gouv.fr/lascaux/en/techniques>
- <https://archeologie.culture.gouv.fr/lascaux/en/perspective>
- <https://archeologie.culture.gouv.fr/lascaux/en/construction-images>
- <https://archeologie.culture.gouv.fr/chauvet/en/distribution-cave-art-techniques>
- <https://archeologie.culture.gouv.fr/chauvet/en/red-paintings>
- <https://archeologie.culture.gouv.fr/chauvet/en/panel-horses>
- <https://artsandculture.google.com/story/JgWBw8i_7bUyIw>
- <https://human.libretexts.org/Bookshelves/Art/Art_History_and_Theory/SmartHistory_of_Art/01%3A_Prehistoric/1.01%3A_Paleolithic/1.1.05%3A_Hall_of_Bulls_Lascaux>
- <https://en.wikipedia.org/wiki/Lascaux>

**Ancient Egyptian painting and relief**

- <https://www.open.edu/openlearn/ocw/mod/oucontent/view.php?id=51846&section=5.1>
- <https://human.libretexts.org/Bookshelves/Art/Art_History_and_Theory/SmartHistory_of_Art_2e/02%3A_SmartHistory_of_Art_II-_Ancient_Mediterranean/08%3A_Ancient_Egypt/8.01%3A_Beginners_guide-_Ancient_Egypt/8.1.03%3A_Materials_and_techniques_in_ancient_Egyptian_art>
- <https://www.nationalgeographic.com/history/history-magazine/article/anonymous-artists-invented-ancient-egypt-iconic-style>
- <https://www.ebsco.com/research-starters/arts-and-entertainment/art-ancient-egypt>
- <https://en.wikipedia.org/wiki/Art_of_ancient_Egypt>
- <https://en.wikipedia.org/wiki/Egyptian_hieroglyphs>
- <https://en.wikipedia.org/wiki/Egyptian_blue>

**Greek Geometric pottery**

- <https://en.wikipedia.org/wiki/Geometric_art>
- <https://www.colorado.edu/classics/2018/06/14/geometric-period-pottery-and-its-decoration>
- <https://www.penn.museum/sites/journal/?p=548>
- <https://www.reed.edu/glam/studyguides/vases/intro-history.html>
- <https://courses.lumenlearning.com/suny-ncc-zeliart/chapter/greek-vase-painting-an-introduction/>
- <https://pressbooks.palomar.edu/arthc1100/chapter/art-and-architecture-in-geometric-and-archaic-greece/>
- <https://en.wikipedia.org/wiki/Dipylon_inscription>

**Greek black-figure and red-figure pottery**

- <https://en.wikipedia.org/wiki/Black-figure_pottery>
- <https://en.wikipedia.org/wiki/Red-figure_pottery>
- <https://www.reed.edu/glam/studyguides/vases/intro-history.html>
- <https://courses.lumenlearning.com/suny-ncc-zeliart/chapter/greek-vase-painting-an-introduction/>
- <https://pressbooks.palomar.edu/arthc1100/chapter/art-and-architecture-in-geometric-and-archaic-greece/>

**Roman mosaic**

- <https://www.getty.edu/publications/romanmosaics/introduction/>
- <https://www.getty.edu/publications/romanmosaics/catalogue/italy/>
- <https://en.wikipedia.org/wiki/Roman_mosaic>
- <https://en.wikipedia.org/wiki/Opus_tessellatum>

**Roman fresco (four Pompeian styles)**

- <https://en.wikipedia.org/wiki/Pompeian_Styles>
- <https://courses.lumenlearning.com/suny-ncc-zeliart/chapter/roman-wall-painting-styles/>
- <https://en.wikipedia.org/wiki/Conservation_and_restoration_of_Pompeian_frescoes>
- <https://en.wikipedia.org/wiki/Egyptian_blue>
- <https://en.wikipedia.org/wiki/Rustic_capitals>

### Sacred and medieval art

**Byzantine mosaic**

- <https://www.sussex.ac.uk/byzantine/documents/glossary-of-mosaic-terms.pdf>
- <https://brewminate.com/mosaics-and-microcosm-iconography-in-ancient-byzantine-monasteries>
- <https://en.wikipedia.org/wiki/Byzantine_mosaics>
- <https://en.wikipedia.org/wiki/Basilica_of_San_Vitale>

**Islamic geometric pattern (girih and zellige)**

- <https://www.alhambra-patronato.es/ria/bitstream/handle/10514/164/Islamic_Art_and_Geometric_Design.pdf?sequence=2>
- <https://en.wikipedia.org/wiki/Islamic_geometric_patterns>
- <https://en.wikipedia.org/wiki/Girih>
- <https://en.wikipedia.org/wiki/Zellij>
- <https://archive.aramcoworld.com/issue/200103/zillij.in.fez.htm>
- <https://www.ksl.com/article/50486613/morocco-fumes-over-adidas-design-of-algerian-soccer-jersey>

**Insular art and Celtic knotwork (Book of Kells, Lindisfarne Gospels)**

- <https://www.tcd.ie/library/exhibitions/preservation-conservation/whatcolouristhat.php>
- <https://www.medievalists.net/2014/01/the-examination-of-the-book-of-kells-using-micro-raman-spectroscopy/>
- <https://en.wikipedia.org/wiki/Insular_art>
- <https://en.wikipedia.org/wiki/Book_of_Kells>
- <https://www.visittrinity.ie/blog/symbolism-in-the-book-of-kells-the-chi-rho-page/>
- <https://sites.harvard.edu/harvard-undergraduate-art-history-journal/?p=1168>
- <https://courses.lumenlearning.com/atd-herkimer-arthistory1/chapter/the-lindisfarne-gospels/>
- <https://www.tcd.ie/library/dris/copyright.php>
- <https://www.adl.org/resources/hate-symbol/celtic-cross>

**Gothic stained glass**

- <https://www.vam.ac.uk/articles/stained-glass-an-introduction>
- <https://en.wikipedia.org/wiki/French_Gothic_stained_glass_windows>
- <https://en.wikipedia.org/wiki/Stained_glass_windows_of_Chartres_Cathedral>
- <https://courses.lumenlearning.com/suny-ncc-zeliart/chapter/stained-glass-history-and-technique/>

**Romanesque and Gothic illuminated manuscripts**

- <https://www.getty.edu/art/exhibitions/making/>
- <https://www.getty.edu/art/exhibitions/glory/>
- <https://colour-illuminated.fitzmuseum.cam.ac.uk/explore/illuminators-palette>
- <https://en.wikipedia.org/wiki/Illuminated_manuscript>
- <https://en.wikipedia.org/wiki/Romanesque_art>

**Arabic and Persian calligraphic composition**

- <https://en.wikipedia.org/wiki/Islamic_calligraphy>
- <https://en.wikipedia.org/wiki/Nastaliq>
- <https://en.wikipedia.org/wiki/Ibn_Muqla>
- <https://ich.unesco.org/en/RL/arabic-calligraphy-knowledge-skills-and-practices-01718>
- <https://ich.unesco.org/en/RL/art-of-illumination-tzhib-tazhib-zarhalkori-tezhip-naqqoshlik-01981>
- <https://reed.edu/persian-calligraphy/en/mir-hosayn/1>
- <https://collections.lacma.org/object/32783>

### Asia

**Chinese ink wash landscape (shan shui)**

- <https://depts.washington.edu/chinaciv/painting/tptgnsla.htm>
- <https://education.asianart.org/?p=844>
- <https://artsandculture.google.com/story/MAVhq9CUx6JmSQ>
- <https://en.wikipedia.org/wiki/Shan_shui>
- <https://en.wikipedia.org/wiki/Guo_Xi>
- <https://en.wikipedia.org/wiki/Chinese_painting>
- <https://en.wikipedia.org/wiki/Blue-green_shan_shui>

**Japanese ukiyo-e woodblock print**

- <https://www.vam.ac.uk/articles/japanese-woodblock-prints-ukiyo-e>
- <https://yoshitoshi.fitzmuseum.cam.ac.uk/glossary/>
- <https://arboretum.harvard.edu/stories/plant-dye-identification-in-japanese-woodblock-prints/>
- <https://dpul.princeton.edu/japanese2026/feature/early-to-mid-18th-century-the-rise-of-color-printing>
- <https://www.dailyartmagazine.com/how-japanese-woodcuts-are-made/>
- <https://en.wikipedia.org/wiki/Ukiyo-e>
- <https://en.wikipedia.org/wiki/Woodblock_printing_in_Japan>

**Persian and Mughal miniature painting**

- <https://cool.culturalheritage.org/jaic/articles/jaic30-02-002.html>
- <https://library.brown.edu/cds/minassian/essay_production.html>
- <https://bips.ac.uk/?p=2506>
- <https://www.vam.ac.uk/content/articles/h/hamzanama>
- <https://en.wikipedia.org/wiki/Persian_miniature>
- <https://en.wikipedia.org/wiki/Mughal_painting>
- <https://en.wikipedia.org/wiki/Nastaliq>

**Rimpa (Rinpa) school, gold leaf screens**

- <https://www.aisf.or.jp/~jaanus/deta/r/rinpa.htm>
- <https://en.wikipedia.org/wiki/Rinpa_school>
- <https://en.wikipedia.org/wiki/Irises_screen>
- <https://en.wikipedia.org/wiki/Red_and_White_Plum_Blossoms>
- <https://en.wikipedia.org/wiki/Tarashikomi>
- <https://www.nippon.com/en/japan-topics/b11605/ogata-korin-the-artistic-innovator-famed-for-his-folding-screens.html>

**Korean dancheong (architectural color patterns)**

- <https://www.korean-culture.org/eng/webzine/201905/sub07.html>
- <https://en.wikipedia.org/wiki/Dancheong>
- <https://thesoulofseoul.net/dancheong/>
- <https://www.koreatimes.co.kr/lifestyle/arts-theater/20070522/dancheong-spiritual-colors-of-korea>
- <https://morningcalm.koreanair.com/en/issues/march-april-2026-vol-50-no-02/dancheong>

**Indian kolam and rangoli floor patterns**

- <https://www.sahapedia.org/significance-of-kolam-tamil-culture>
- <https://en.wikipedia.org/wiki/Kolam>
- <https://thefederal.com/states/south/tamil-nadu/kolams-a-handful-of-rice-flour-imagination-mathematics-and-history-2>

### Renaissance to Arts and Crafts

**Renaissance linear perspective and sfumato**

- <https://mathshistory.st-andrews.ac.uk/HistTopics/Art/>
- <https://www.nationalgallery.org.uk/paintings/glossary/linear-perspective>
- <https://www.nationalgallery.org.uk/paintings/glossary/sfumato>
- <https://www.nationalgallery.org.uk/paintings/learn-about-art/paintings-in-depth/mysterious-virgin?viewPage=4>
- <https://www.nationalgallery.org.uk/upload/pdf/keith_roy_morrison_schade2011.pdf>
- <https://physicsworld.com/a/getting-beneath-mona-lisas-skin/>
- <https://en.wikipedia.org/wiki/Sfumato>
- <https://en.wikipedia.org/wiki/Perspective_(graphical)>
- <https://en.wikipedia.org/wiki/Roman_type>

**Baroque chiaroscuro and tenebrism**

- <https://www.nationalgallery.org.uk/paintings/glossary/chiaroscuro>
- <https://en.wikipedia.org/wiki/Tenebrism>
- <https://en.wikipedia.org/wiki/Chiaroscuro>
- <https://www.thehistoryofart.org/caravaggio/painting-technique/>
- <https://colourlex.com/project/caravaggio-martha-mary-magdalene>

**Impressionism**

- <https://www.tate.org.uk/art/art-terms/i/impressionism>
- <https://www.nationalgallery.org.uk/paintings/glossary/impressionism>
- <https://www.nationalgallery.org.uk/upload/pdf/roy2007.pdf>
- <https://www.nationalgallery.org.uk/research/research-resources/technical-bulletin/monets-palette-in-the-twentieth-century-water-lilies-and-irises>
- <https://en.wikipedia.org/wiki/Impressionism>

**Pointillism and Neo-Impressionism (divisionism)**

- <https://www.tate.org.uk/art/art-terms/n/neo-impressionism>
- <https://colourlex.com/project/seurat-la-grande-jatte/>
- <https://en.wikipedia.org/wiki/Divisionism>
- <https://en.wikipedia.org/wiki/Georges_Seurat>

**Art Nouveau (whiplash line and Mucha posters)**

- <https://www.vam.ac.uk/articles/the-whiplash>
- <https://www.vam.ac.uk/articles/art-nouveau-an-international-style>
- <https://en.wikipedia.org/wiki/Art_Nouveau_posters_and_graphic_arts>
- <https://en.wikipedia.org/wiki/Alphonse_Mucha>
- <https://www.theartstory.org/artist/mucha-alphonse/>

**Arts and Crafts pattern design (Morris)**

- <https://www.vam.ac.uk/articles/william-morris-and-wallpaper-design>
- <https://www.vam.ac.uk/articles/willam-morris-textiles>
- <https://www.vam.ac.uk/articles/arts-and-crafts-an-introduction>
- <https://www.marxists.org/archive/morris/works/1881/hints.htm>
- <https://nonsite.org/william-morris-the-poetics-of-indigo-discharge-printing/>
- <https://collections.vam.ac.uk/item/O78856/wandle-furnishing-fabric-morris-william>
- <https://wmgallery.org.uk/wp-content/uploads/2023/03/Topic_4_Techniques_and_Materials_Block_printingjd.pdf>
- <https://en.wikipedia.org/wiki/Kelmscott_Press>
- <https://en.wikipedia.org/wiki/William_Morris_textile_designs>

### Avant-garde, 1909 to 1939

**Italian Futurism**

- <https://www.tate.org.uk/art/art-terms/f/futurism>
- <https://en.wikipedia.org/wiki/Futurism>
- <https://human.libretexts.org/Bookshelves/Art/Art_History_and_Theory/SmartHistory_of_Art_2e/SmartHistory_of_Art_IXa_-_Modernisms_1900_to_1945/05%3A_Italian_art_before_WWI/5.01%3A_Futurism/5.1.02%3A_Futurist_Free_Word_Painting>
- <https://en.wikipedia.org/wiki/Zang_Tumb_Tumb>
- <https://en.wikipedia.org/wiki/Abstract_Speed_%2B_Sound>

**Suprematism**

- <https://www.tate.org.uk/art/art-terms/s/suprematism>
- <https://www.tate.org.uk/art/artists/kazimir-malevich-1561/five-ways-look-malevichs-black-square>
- <https://en.wikipedia.org/wiki/Suprematism>
- <https://en.wikipedia.org/wiki/White_on_White>

**Russian Constructivism**

- <https://www.tate.org.uk/art/art-terms/c/constructivism>
- <https://en.wikipedia.org/wiki/Constructivism_(art)>
- <http://www.cooperhewitt.org/2017/05/18/making-design-stenberg-poster/>
- <https://en.wikipedia.org/wiki/Beat_the_Whites_with_the_Red_Wedge>

**De Stijl (Neo-Plasticism)**

- <https://www.tate.org.uk/art/art-terms/n/neo-plasticism>
- <https://www.tate.org.uk/art/art-terms/d/de-stijl>
- <https://en.wikipedia.org/wiki/De_Stijl>
- <https://collections.vam.ac.uk/item/O142927/the-red-blue-chair-armchair-rietveld-gerrit>
- <https://en.wikipedia.org/wiki/Red_and_Blue_Chair>
- <https://en.wikipedia.org/wiki/Architype_Van_Doesburg>

**Bauhaus**

- <https://www.getty.edu/research/exhibitions_events/exhibitions/bauhaus/new_artist/form_color/form/>
- <https://getty.edu/research/exhibitions_events/exhibitions/bauhaus/new_artist/form_color/color/>
- <https://www.tate.org.uk/art/art-terms/b/bauhaus>
- <https://artsandculture.google.com/story/OwURAJwcVUkTow>
- <https://letterformarchive.org/news/bauhaus-typefaces-part-two/>
- <https://eyeondesign.aiga.org/bauhaus-typography-is-more-complicated-than-you-think/>
- <https://bauhauskooperation.de/en/knowledge/the-bauhaus/works/graphic-printshop/poster-for-the-1923-bauhaus-exhibition-in-weimar>

**Art Deco**

- <https://www.vam.ac.uk/articles/an-introduction-to-art-deco>
- <https://www.vam.ac.uk/articles/art-deco-fashion/>
- <https://en.wikipedia.org/wiki/Art_Deco>
- <https://en.wikipedia.org/wiki/Cassandre>
- <https://en.wikipedia.org/wiki/Peignot_(typeface)>

### Postwar design

**Op Art**

- <https://www.tate.org.uk/art/art-terms/o/op-art>
- <https://www.moma.org/docs/press_archives/3439/releases/MOMA_1965_0015_14.pdf>
- <https://www.theartstory.org/movement/op-art/>
- <https://en.wikipedia.org/wiki/Op_art>

**Pop Art (Ben-Day dots)**

- <https://www.tate.org.uk/art/art-terms/p/pop-art>
- <https://thecollector.com/how-did-roy-lichtenstein-make-his-pop-art/>
- <https://en.wikipedia.org/wiki/Ben_Day_process>
- <https://www.myartbroker.com/artist/roy-lichtenstein/from-dot-painting-to-typography-the-techniques-of-roy-lichtenstein>

**Swiss International Typographic Style**

- <https://www.nb.admin.ch/en/the-international-style-1950-1970>
- <https://www.smashingmagazine.com/2009/07/17/lessons-from-swiss-style-graphic-design/>
- <https://en.wikipedia.org/wiki/International_Typographic_Style>
- <https://collections.vam.ac.uk/item/O110164/june-festival-classical-music-concert-poster-josef-muller-brockmann>

**Memphis design**

- <https://designmuseum.org/memphis>
- <https://collections.vam.ac.uk/item/O58652>
- <https://www.dezeen.com/2015/08/03/ettore-sottsass-memphis-group-carlton-storage-unit-tahiti-lamp-postmodernism/>
- <https://www.ngv.vic.gov.au/essay/the-rise-and-fall-of-milan-memphis/>
- <https://en.wikipedia.org/wiki/Memphis_Group>

**Saul Bass style film title design**

- <https://www.bfi.org.uk/lists/celebrating-saul-basss-centenary-10-essential-title-sequences>
- <https://www.artofthetitle.com/title/the-man-with-the-golden-arm/>
- <https://www.artofthetitle.com/title/psycho/>
- <https://www.artofthetitle.com/title/anatomy-of-a-murder/>
- <https://www.artofthetitle.com/designer/saul-bass/>
- <https://en.wikipedia.org/wiki/Saul_Bass>

**1960s psychedelic poster art**

- <https://www.cooperhewitt.org/2018/10/23/deliberately-disorienting/>
- <https://collections.vam.ac.uk/item/O126428/neon-rose-13-poster-moscoso-victor>
- <https://collections.vam.ac.uk/item/O1176015/poster-moscoso-victor/>
- <https://eyeondesign.aiga.org/celebrating-the-50th-anniversary-of-the-summer-of-love-with-seminal-psychedelic-posters/>
- <https://www.tcj.com/an-interview-with-victor-moscoso/3/>
- <https://www.tcj.com/an-interview-with-victor-moscoso/2/>
- <https://exhibitions.lib.udel.edu/beat-visions-and-the-counterculture/rock-posters/>

### Digital and print

**Pixel art (8-bit and 16-bit)**

- <https://en.wikipedia.org/wiki/Pixel_art>
- <https://noelberry.ca/posts/nes/index.html>
- <https://en.wikipedia.org/wiki/List_of_video_game_console_palettes>
- <https://lospec.com/palette-list/nintendo-entertainment-system>
- <https://lospec.com/palette-list/nintendo-gameboy-bgb>

**ASCII and ANSI art**

- <https://en.wikipedia.org/wiki/ANSI_art>
- <https://en.wikipedia.org/wiki/ASCII_art>
- <https://www.howtogeek.com/781276/what-is-ansi-art-and-why-was-it-popular-in-the-1990s/>
- <https://en.wikipedia.org/wiki/Color_Graphics_Adapter>
- <https://ethw.org/First-Hand:Early_Digital_Art_At_Bell_Telephone_Laboratories,_Inc>

**Glitch art**

- <https://en.wikipedia.org/wiki/Glitch_art>
- <https://old.rhizome.org/editorial/2011/jul/28/glitch-studies-manifesto-rosa-menkman>
- <https://www.tate.org.uk/whats-on/tate-britain/bp-loud-tate-2014-code/bp-loud-tate-code-lifes-glitch>
- <https://www.vice.com/en/article/creativity-bytes-a-brief-guide-to-glitch-art>

**Synthwave and outrun**

- <https://en.wikipedia.org/wiki/Synthwave>
- <https://www.aesdes.org/?p=48065>
- <https://trends.daisyui.com/trend/synthwave-outrun/>
- <https://en.wikipedia.org/wiki/Out_Run>

**Risograph and zine print look**

- <https://en.wikipedia.org/wiki/Risograph>
- <https://www.itsnicethat.com/articles/the-view-from-tokyo-risograph-in-japan-print-graphic-design-261124>
- <https://sites.saic.edu/servicebureau/wp-content/uploads/sites/20/2025/03/EverythingRiso_2024.pdf>

**Generative plotter art (algorists)**

- <https://www.vam.ac.uk/content/articles/a/computer-art-history>
- <https://research.vam.ac.uk/journals/research-journal/issue-2/computer-art-at-the-v-and-a/>
- <https://verostko.com/algorist.html>
- <https://www.vam.ac.uk/blog/museum-life/vera-molnar-machine-imaginaire-the-dance-of-hands-and-machine-thinking>
- <https://en.wikipedia.org/wiki/Plotter>
- <https://ethw.org/First-Hand:Early_Digital_Art_At_Bell_Telephone_Laboratories,_Inc>

### Folk and textile traditions

**Kente cloth strip weaving (Asante and Ewe)**

- <https://collections.vam.ac.uk/item/O263818>
- <https://fashionhistory.fitnyc.edu/kente/>
- <https://brewminate.com/west-african-ashanti-kente-cloth-art/>
- <https://en.wikipedia.org/wiki/Kente_cloth>
- <https://omeka.ischool.utoronto.ca/items/show/143>

**Ndebele house painting**

- <https://en.wikipedia.org/wiki/Ndebele_house_painting>
- <https://www.culturalsurvival.org/node/3221>
- <https://theconversation.com/esther-mahlangu-how-the-famous-south-african-artist-keeps-her-ndebele-culture-alive-225845>

**Mexican papel picado**

- <https://www.horniman.ac.uk/story/papel-picado-mexicos-festive-paper-art/>
- <https://en.wikipedia.org/wiki/Papel_picado>

**Polish wycinanki paper cutting (Kurpie and Lowicz)**

- <https://crees.ku.edu/wycinanki>
- <https://en.wikipedia.org/wiki/Vytynanky_(Wycinanki)>
- <https://www.sheldonbrown.com/org/joyce/wyc-lowicz.html>
- <https://www.sheldonbrown.com/org/joyce/wyc-kurpie.html>
- <https://artsandculture.google.com/asset/wycinanka-łowicka/owGmWmoZVKAFYw>

**Hawaiian kapa (barkcloth)**

- <https://www.nps.gov/hale/learn/historyculture/kapa.htm>
- <https://www.nps.gov/articles/000/home-kapa-beating.htm>
- <https://festival.si.edu/blog/hawaiian-kapa-bark-cloth>
- <https://en.wikipedia.org/wiki/Kapa>
- <https://kapahawaii.com/hawaiian-kapa-designs-and-patterns>
- <https://artsandculture.google.com/asset/ohe-kāpala-bamboo-stamp/9QGixIsXoeTj8w>

**Andean textile geometry: Inca tocapu**

- <https://brewminate.com/inka-textile-fabrication-in-the-all-toqapu-tunic/>
- <https://en.wikipedia.org/wiki/Tocapu>
- <https://www.getty.edu/publications/categories-description-works-art/cataloging-examples/inca-tunic/>
- <https://en.wikipedia.org/wiki/Andean_textiles>

## Care

The rules for work in these styles:

- Make an original composition from the rules of a style. Do not trace or copy a specific painting, print, poster, textile, building or page.
- Do not use sacred or restricted designs as decoration. The invented styles, the house style and the page themes have no parent in the sacred cluster and no parent among designs that belong to a family, a rank or a rite. Lamp Grain takes only the technique of cave painting (sprayed pigment, a stencil, lamp light) and none of its figures or signs. Phase Frieze takes only the band ornament of Greek Geometric pottery, not its funeral scenes.
- Do not fake a script. Where a style has its own writing, use real text that a reader checked, or no text.
- Name a living tradition as the source, and call a screen version "inspired by" the craft, not the craft itself.
- Read the `cautions` field of a style in `styles.json` before you make something new in that style. It lists the rights, the sensitive subjects and the open questions.
