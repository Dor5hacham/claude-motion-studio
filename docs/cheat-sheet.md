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

## Habits that save time

1. Give times in seconds: "at 3 s the logo lands".
2. Ask for test frames before the full render.
3. Name the technique, and the tool when it matters.
4. Point at a card: "like the fluid simulation card, in my brand colors".
5. Change one thing at a time once the base looks right.
6. Say what to avoid: "no lens flares, no text under 28 px".
