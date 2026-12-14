<!-- Source of the Tutorial section of README.md: scripts/build_readme.py copies it there. Edit this file, not the README copy. -->
# Tutorial

## 1. How a video gets made

Claude does not paint pixels and does not generate video with an AI model. It writes a program or a scene file, a renderer runs that program once per frame, and FFmpeg joins the frames and the sound into a video file.

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/art/pipeline-dark.svg"><img src="assets/art/pipeline-light.svg" width="100%" alt="You describe it, Claude writes code, a renderer draws every frame, and FFmpeg makes the MP4"></picture></p>

<details>
<summary>Text version of the diagram</summary>

```
You describe it  ->  Claude writes code  ->  a renderer draws every frame  ->  FFmpeg makes the MP4
(length, look,       (shaders, Canvas,      (Chrome on the GPU,             (H.264, WebM,
 timing)              React, Python,         Blender, Remotion)               GIF, ProRes)
                      Blender scripts)
```

</details>

| Word | Meaning |
|---|---|
| Frame | One still picture. 60 seconds at 60 fps is 3,600 frames. |
| fps | Frames per second: 24 film, 30 web, 60 smooth UI and games. |
| Render | The computer drawing the frames. |
| Real-time vs offline | Real-time draws fast enough to watch live; offline takes as long as each frame needs and saves a file. |
| GPU vs CPU | The GPU draws millions of pixels or particles at once; the CPU does step-by-step work like physics and sound. |

## 2. Motion vocabulary

These are the words motion designers use. In `index.html` each one runs live, and most are shown twice: without the idea, and with it.

**Easing** is how speed changes during a move. All nine easings below start and end together:

![Easing race](assets/learn-easing-race.webp)

| Curve | Word | What it does | Say in a prompt |
|---|---|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="assets/art/ease-linear-dark.svg"><img src="assets/art/ease-linear-light.svg" width="96" alt="Linear curve"></picture> | Linear | Constant speed, robotic | "linear scroll for the ticker" |
| <picture><source media="(prefers-color-scheme: dark)" srcset="assets/art/ease-in-dark.svg"><img src="assets/art/ease-in-light.svg" width="96" alt="Ease-in curve"></picture> | Ease-in | Slow start, fast end (exits) | "ease-in exit" |
| <picture><source media="(prefers-color-scheme: dark)" srcset="assets/art/ease-out-dark.svg"><img src="assets/art/ease-out-light.svg" width="96" alt="Ease-out curve"></picture> | Ease-out | Fast start, slow end (entrances) | "ease-out entrance, 400 ms" |
| <picture><source media="(prefers-color-scheme: dark)" srcset="assets/art/ease-in-out-dark.svg"><img src="assets/art/ease-in-out-light.svg" width="96" alt="Ease-in-out curve"></picture> | Ease-in-out | Slow at both ends, calm | "smooth ease-in-out move" |
| <picture><source media="(prefers-color-scheme: dark)" srcset="assets/art/ease-expo-out-dark.svg"><img src="assets/art/ease-expo-out-light.svg" width="96" alt="Expo-out curve"></picture> | Expo-out | Very fast start, long glide, snappy tech feel | "ease-out-expo" |
| <picture><source media="(prefers-color-scheme: dark)" srcset="assets/art/ease-back-dark.svg"><img src="assets/art/ease-back-light.svg" width="96" alt="Back / overshoot curve"></picture> | Back / overshoot | Goes past the target and settles | "ease-out-back pop" |
| <picture><source media="(prefers-color-scheme: dark)" srcset="assets/art/ease-elastic-dark.svg"><img src="assets/art/ease-elastic-light.svg" width="96" alt="Elastic curve"></picture> | Elastic, bounce | Wobbles or bounces at the end | "small elastic settle" |
| <picture><source media="(prefers-color-scheme: dark)" srcset="assets/art/ease-spring-dark.svg"><img src="assets/art/ease-spring-light.svg" width="96" alt="Spring curve"></picture> | Spring | Physics easing: stiffness and damping instead of duration | "spring, stiffness 300, damping 25" |

**The other principles**, most of them with a with-vs-without demo on the page:

| Word | Meaning | Say in a prompt |
|---|---|---|
| Timing | How long a move takes | "snappy timing, 250 ms moves" |
| Stagger | The same move on many items, offset in time | "stagger 40 ms from the center out" |
| Hold | A pause so people can read | "hold the title 1.5 s" |
| Squash and stretch | Flatten on impact, stretch at speed | "squash 40% on contact" |
| Anticipation and overshoot | Pull back before the move, pass the target after | "pull back, then shoot right and overshoot" |
| Follow-through and overlap | Loose parts keep moving after the body stops | "ribbons follow through when it stops" |
| Secondary motion | Small supporting moves: dust, wobble | "dust puff and a wobble on landing" |
| Arcs | Natural paths are curved | "move along an arc, not a straight line" |
| Beat sync | Changes land on the music beat (120 BPM = 0.5 s per beat) | "every cut lands on the beat at 120 BPM" |
| Seamless loop | The last frame flows into the first | "seamless 8 s loop" |
| Parallax | Near layers move faster than far ones | "three-layer parallax as the camera slides" |
| Staging | One clear action at a time; everything else calmer | "stage the hero: dim and still the background while it moves" |
| Exaggeration | Push a move past reality so it reads | "exaggerate the jump, a big stretch and a hard landing squash" |
| Pose to pose | Key poses first, then the frames between them | "block the key poses first, then ease the in-betweens" |
| Solid drawing | Shapes with volume, weight and perspective | "give it volume: three visible faces and a contact shadow" |

| Follow-through | Secondary motion | Arcs |
|---|---|---|
| ![Follow-through](assets/learn-follow-through.webp) | ![Secondary motion](assets/learn-secondary-motion.webp) | ![Arcs](assets/learn-arcs.webp) |

**Camera moves** (all 11 run in the page on the same scene):<br>
<kbd>static</kbd> <kbd>push-in</kbd> <kbd>pull-out</kbd> <kbd>orbit</kbd> <kbd>pan</kbd> <kbd>tilt</kbd> <kbd>crane</kbd> <kbd>whip pan</kbd> <kbd>rack focus</kbd> <kbd>camera shake</kbd> <kbd>dolly zoom</kbd>

**Transitions** (11 in the page):<br>
<kbd>hard cut</kbd> <kbd>crossfade</kbd> <kbd>dip to black</kbd> <kbd>wipe</kbd> <kbd>iris</kbd> <kbd>push</kbd> <kbd>zoom through</kbd> <kbd>whip pan</kbd> <kbd>glitch</kbd> <kbd>blinds</kbd> <kbd>match cut</kbd>

**Post effects** (toggle them on a reel frame in the page):<br>
<kbd>bloom</kbd> <kbd>film grain</kbd> <kbd>vignette</kbd> <kbd>chromatic aberration</kbd> <kbd>color grade</kbd> <kbd>depth of field</kbd> <kbd>letterbox</kbd> <kbd>scanlines</kbd>

| Camera orbit | Iris transition |
|---|---|
| ![Camera](assets/learn-camera-orbit.webp) | ![Transition](assets/learn-transition-iris.webp) |

## 3. How to prompt for motion

A good motion prompt reads like a director's brief. These ten parts cover almost everything; the first five do most of the work.

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/art/prompt-anatomy-dark.svg"><img src="assets/art/prompt-anatomy-light.svg" width="100%" alt="The ten parts of a motion brief as keyframes on one track. Deliverable, purpose, look, technique and timeline do most of the work. Motion feel, camera, text on screen, sound and checks follow."></picture></p>

1. **Deliverable**: length, resolution, fps, format, where to save.
2. **Purpose**: who watches and why.
3. **Look**: mood, palette (hex codes), fonts, references.
4. **Technique**: names from the catalog.
5. **Timeline**: what happens at which second.
6. **Motion feel**: easing, stagger, timing.
7. **Camera**: static, orbit, push-in, depth of field.
8. **Text on screen**: exact words and when.
9. **Sound**: none, synthesized, or your track with beat-synced cuts.
10. **Checks**: "show me test frames before the full render".

The "Your words, live" part of `index.html` lets you click prompt words and see the same title change:

![Your words, live](assets/learn-your-words.webp)

**Mood to motion:**

| Mood | Ask for |
|---|---|
| Premium, calm | Long ease-in-out (1 to 1.5 s), blur-in, slow push-in, few colors, long holds |
| Energetic | Ease-out-expo, 200 to 300 ms moves, hard cuts on the beat, camera shake, glitch hits |
| Playful | Overshoot, elastic, squash and stretch, flat bright shapes |
| Technical | Mask reveals, monospace type, grids, typewriter text, cyan accents |
| Dreamy | Slow fades, domain-warped noise, glow, grain, pastel palette |
| Cinematic | Push-in or crane, depth of field, motion blur, letterbox, 24 fps |

**A full example**, played live in the page (the page version leaves out the grain and the vignette):

![Logo reveal](assets/learn-logo-reveal.webp)

```
Make an 8-second 1080p60 logo reveal and save it to my desktop.
Look: dark background #0b0b10, coral #ff5a36 accent, Bahnschrift bold type.
Technique: shape layers and kinetic typography in Canvas 2D.
Timeline:
0.0-1.0 s  a coral dot pops in with ease-out-back
1.0-2.0 s  the dot stretches into a line, the line splits in two
2.0-4.0 s  "NOVA" rises through a mask, 45 ms stagger, ease-out-expo
4.0-6.5 s  hold, slow letter tracking, subtitle types on: "Launching March 3"
6.5-8.0 s  letters exit upward with stagger, fade to black
Post: light film grain, soft vignette.
Show me 6 test frames before the full render.
```

## 4. Combine techniques

Most good motion design is a combination. One technique alone often looks like a demo; two or three, each doing one job, look like a piece. The Combos section of `index.html` shows this: every combo card names the cards it is built from, so you can see each part alone and then the mix.

A useful way to plan a combination is to give each technique one job:

| Job | Examples from the catalog |
|---|---|
| The form: what you see | Type, a logo, a chart, a UI element, a shape |
| The motion: what moves it | Flocking, a spring, a fluid, a rigid-body step, a beat clock |
| The surface: how it looks | A shader, a dither, glow, grain, a CRT pass |
| The timing: when things happen | A stagger, a beat, a speed ramp, a loop |

For example, [Murmuration that writes](../index.html#ex-combo-typesim-murmur) gives the form to type, the motion to a flock and the timing to a 12-second word cycle, and [Fluid wordmark](../index.html#ex-combo-flow-logo) gives the form to a word, the motion to a fluid and the surface to glowing ink.

Then name the parts and how they connect in the prompt: "Boids that settle into the letters of MOTION (flocking + text sampled into target points), the pointer scatters them, then they form the next word." The connection is the part people forget. "Flocking and type" gives you two things on one screen; "flocking that writes type" gives you one idea.

Rules of thumb:

1. One technique leads, the others support. If everything is loud, nothing reads.
2. Drive everything from one clock. A beat clock or one timeline keeps the parts in sync; separate timers drift.
3. Keep one palette across the parts. A combination falls apart fastest on color.
4. Build and check each part alone first, then join them. Ask for the parts as separate test frames before the full render.

## 5. Write motion code with the workbench

Prompts describe motion in words. When you want the exact values in your own code, use the Motion workbench in the Make part of `index.html`. Each instrument shows the motion live and writes code you can copy:

| Instrument | You tune | You copy |
|---|---|---|
| Easing curve editor | The two handles of a cubic-bezier curve, including overshoot and anticipation | CSS `cubic-bezier()`, a Web Animations snippet, the After Effects influence values and a prompt sentence |
| Spring designer | Stiffness, damping, mass and velocity, or duration and bounce | A CSS `linear()` easing sampled from the spring, a Motion (Framer Motion) spring config and a prompt sentence |
| Stagger choreographer | The start tile, the axis, the delay spread and the move of each tile | GSAP stagger code, CSS with a delay per tile, a Web Animations loop and a prompt sentence |
| Motion path maker | The points of a smooth path | The SVG path, CSS `offset-path` keyframes, a Web Animations snippet and a prompt sentence |
| Beat and cut planner | The tempo, the meter and the length of each shot in beats | The cut list in seconds and frames, an FFmpeg trim and concat command and a prompt sentence |
| Shutter and motion blur lab | The frame rate, the shutter angle and the speed of a ball, a wheel or a pan | Blender and After Effects motion blur settings, a canvas accumulation recipe and a prompt sentence |
| Recipe mixer | A form, a motion, a surface and a timing | A prompt for the mix and links to the cards that show each part alone |

The **Director** (`index.html#director`) applies the same idea to a whole reel: it cuts live cards together on a beat grid and writes the prompt for the edit you made. The **brand motion kit** (`index.html#brandkit`) turns one set of motion rules into a logo sting, a lower third, a transition and a loop, and writes those rules as design tokens.

The prompt sentence is the same motion in words, with the numbers, so you can paste it into a request to Claude: "ease with cubic-bezier(0.34, 1.56, 0.64, 1) over 600 ms: a fast start with 9.8% overshoot".
