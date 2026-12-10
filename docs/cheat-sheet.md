<!-- Source of the Cheat sheet section of README.md: scripts/build_readme.py copies it there. Edit this file, not the README copy. -->
# Cheat sheet

## Prompt template

```
Make [what it is for].
Deliverable: [N] seconds, [1920x1080 / 1080x1920], [60] fps, MP4 on my desktop.
Look: [mood], palette [hex codes], font [name], references [anything].
Techniques: [names from the catalog], built with [tool if it matters].
Timeline:
  0-2 s   [what happens]
  2-5 s   [what happens]
Motion: [easing], [stagger], [timing].
Camera: [static / orbit / push-in / fly-over], [depth of field?]
Transitions: [iris wipe / glitch cut / crossfade / match cut].
Post: [bloom, grain, vignette, motion blur].
Text on screen: "[exact words]" at [time].
Sound: [none / synthesized at N BPM / my track at path, cut to the beat].
Show me test frames as a contact sheet before the full render.
```

## Which tool for which job

| You want | Ask for |
|---|---|
| Titles, logo reveals, lower thirds | Kinetic type and shape layers in Canvas 2D, Remotion or HyperFrames |
| A logo made of particles | GPU particles in WebGL2, or WebGPU for millions |
| Abstract looping backgrounds | A procedural fragment shader, seamless loop |
| Liquid, melting 3D blobs | Ray-marched SDFs |
| Falling, crashing, cloth, water, smoke | A Blender simulation |
| A realistic product shot | Blender Cycles, studio lighting, turntable |
| A math or data explainer | Manim, Motion Canvas, or D3 |
| Social videos from data or templates | Remotion |
| Motion inside your app or site | CSS, Motion (Framer Motion), GSAP |
| Changes to footage you already have | FFmpeg: speed ramp, grade, split screen, datamosh |
| Tracking, stabilizing or annotating footage | OpenCV tracking with a pinned callout, or stabilization |
| Something no tool does | A renderer or solver written from scratch (see Built from scratch) |

## Combine techniques

Give each technique one job, drive them from one clock, and say how they connect. Every row is a combo card in `index.html`.

| You want | Ask for |
|---|---|
| A word that forms out of a crowd | Boids with a fourth steering force toward points sampled from the text ([Murmuration that writes](../index.html#ex-combo-typesim-murmur)) |
| Type that cuts on the music | A beat clock at your BPM, one word per beat, a different entrance per word, punch-in on the downbeat ([Beat-cut kinetic type](../index.html#ex-combo-beat-wordcut)) |
| A transition with weight | Voronoi shards as rigid bodies that fall and bounce, revealing the next scene ([Glass smash transition](../index.html#ex-combo-shatter-glass)) |
| A logo made of liquid | A stable-fluids simulation whose forces come from the blurred logo mask ([Fluid wordmark](../index.html#ex-combo-flow-logo)) |
| A chart that feels physical | Bars as signed distance fields joined with a smooth minimum, values that pour from bar to bar ([Liquid bar chart that pours](../index.html#ex-combo-datamotion-liquid)) |
| Retro look on a modern scene | Ray marching printed as ASCII glyph density through a phosphor CRT pass ([ASCII ray marcher](../index.html#ex-combo-retro-ascii)) |
| Light that tells the story | Shadows of letters cast by a moving lamp, soft penumbra from several light samples ([Pendant lamp over block letters](../index.html#ex-combo-light-lamp)) |
| A camera move with a twist | A dolly zoom: the subject keeps its size while the background stretches ([Dolly zoom down a night street](../index.html#ex-combo-worlds-vertigo)) |

## Habits that save time

1. Give times in seconds: "at 3 s the logo lands".
2. Ask for test frames before the full render.
3. Name the technique, and the tool when it matters.
4. Point at a card: "like the fluid simulation card, in my brand colors".
5. Change one thing at a time once the base looks right.
6. Say what to avoid: "no lens flares, no text under 28 px".
