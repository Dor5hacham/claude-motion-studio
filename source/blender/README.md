# Blender scripts

Each script builds one scene from nothing, bakes its simulation if it has one, and renders PNG frames with Blender 5.2 (headless). The finished clips are in `media/engine/`, all 1280x720 at 30 fps and 5 to 10 s long. The first reel's wall smash has its own script, `source/reel/blender_scene.py`.

| Script | Clip | What it shows | Blender features |
|---|---|---|---|
| `cloth.py` | `cloth.mp4` | Silk napkin drapes over a sphere, its lower half still showing | Cloth modifier, self-collision, wind, light linking |
| `softbody.py` | `softbody.mp4` | Gummy cubes squash on landing, a fifth drops late | Cloth with pressure, late cache start, subsurface scattering |
| `liquid.py` | `liquid.mp4` | Paint pours over a sphere | Mantaflow FLIP liquid, mesh with speed vectors, pre-roll, Cycles on AMD HIP with motion blur on the liquid, light linking |
| `smoke-fire.py` | `smoke-fire.mp4` | Ring of fire and smoke | Mantaflow gas, Principled Volume, Blackbody, volume-only lights |
| `shatter.py` | `shatter.mp4` | A chrome ball breaks an obsidian slab into 85 pieces | Voronoi fracture with bmesh, rigid bodies, reflection-only world |
| `geometry-nodes.py` | `geometry-nodes.mp4` | 8,100 columns ripple | Geometry Nodes built in Python |
| `cycles-photoreal.py` | `cycles-photoreal.mp4` | Glass and metal turntable | Cycles on AMD HIP, MNEE caustics, anisotropic metal, light linking (pedestal-only side lights) |
| `3d-logo.py` | `3d-logo.mp4` | Letters rise with overshoot | Text to mesh, Bevel, BACK easing, curved cyc |
| `grease-pencil.py` | `grease-pencil.mp4` | Doodle draws itself | Grease Pencil v3, Build and Noise modifiers |
| `ocean.py` | `ocean.mp4` | Buoy bobs at sunset in its own foam ring, mirrored in the water | Ocean modifier, scripted floating, shader foam, Cycles on AMD HIP (path-traced reflections) |
| `particles-fur.py` | `particles-fur.mp4` | Fur ball bounces and shakes | Particle hair, hair dynamics with floor collision |
| `toon-line-art.py` | `toon-line-art.mp4` | Anime floating island with a windmill and a waterfall | Shader to RGB with constant color ramps (toon bands), Grease Pencil Line Art modifier, camera-only sky gradient |
| `beat-speaker.py` | `beat-speaker.mp4` (with sound) | Woofer pumps and beads hop to a drum-and-bass loop, LED ring shows the spectrum | Music synthesized in NumPy and written as `beat.wav`, per-frame FFT, keyframes baked with `foreach_set`, motion blur |
| `god-rays.py` | `god-rays.mp4` | Sun shafts widen through tilting blinds into a dusty room | Eevee volumetrics with sun shadows (tile 1:2, 128 steps), Principled Volume with drifting 4D noise density, Geometry Nodes dust motes, the sun as the only light |
| `vine-growth.py` | `vine-growth.mp4` | Ivy spirals up a glossy vase, leaves and berries pop in | Geometry Nodes simulation zone built in Python, Sample Nearest Surface and Geometry Proximity, Points to Curves, Curve to Mesh; the script steps every frame before rendering it so the simulation cache is complete |
| `exploded-view.py` | `exploded-view.mp4` | Keyboard switch comes apart into seven labeled parts, then clicks back together | Parts from primitives (bmesh, Solidify, Bevel), staggered QUINT keyframes, billboard call-outs faded per object, raytraced refraction |
| `engrave.py` | `engrave.mp4` | V-bit engraves MOTION into an anodized block | Geometry Nodes carving (Geometry Proximity to a timed toolpath, Scene Time), text outlines sampled with `interpolate_bezier` |
| `domino.py` | `domino.mp4` | 241 dominoes fall along a spiral to the center | Bullet rigid bodies that start deactivated, kinematic nudge, wave front read from the bake to aim the camera |
| `skipping-stone.py` | `skipping-stone.mp4` | Stone skips seven times across a dusk pond, rings interfere | Wave equation solved in NumPy, frame-change handler writes the mesh, procedural sky and tree line in the world shader |
| `anamorphic.py` | `anamorphic.mp4` | About a thousand floating tiles click into the word MOTION from one viewpoint only, then fall apart as the camera orbits on | Text mesh ray cast with `BVHTree` to sample a mosaic, tiles placed along key-camera rays and scaled by depth, NumPy frame-change handler (breathing and twist), light linking |
| `zoetrope.py` | `zoetrope.mp4` | Three-tier zoetrope spins up, then the strobe fires and a bouncing ball, a flipping cube and a staggered tower come alive | 216 poses placed from Python, one rotation at exactly one slot per frame, keyframed motion-blur shutter, lamp energies and exposure (constant interpolation) |
| `letter-pour.py` | `letter-pour.mp4` | Six sets of MOTION letters pour into a glass jar; the jar rocks back, tips, then lifts on its lip and shakes them out | Bullet rigid bodies (convex-hull letters, mesh jar after Solidify), kinematic jar moved with matrices about its edges, Fresnel glass (transparent and glossy mix) with transparent shadows |
| `cymatics.py` | `cymatics.mp4` | 48,000 sand grains on a dark anodized Chladni plate leave the antinodes and draw four nodal figures in turn, shaken loose at each mode change | Grain random walk in NumPy with a step set by the plate amplitude, frame-change handler writes a vertex mesh, Geometry Nodes instances the grains, macro depth of field |
| `harmonograph.py` | `harmonograph.mp4` | A copper funnel on a damped pendulum pours dark sand into a four-lobed rosette on pale sand; the camera tilts low to show the relief | Damped harmonograph path in NumPy, curve with a sand-ridge bevel object grown by its bevel end (mapped by resolution), Geometry Nodes grains revealed by Scene Time, pendulum rig keyed per frame |
| `iron-filings.py` | `iron-filings.mp4` | 42,000 iron filings on paper turn to the field of a red and silver bar magnet that slides and turns under an acrylic shelf | Two-pole field, lagged alignment, standing and creep in NumPy, frame-change handler writes positions and rotation attributes, Geometry Nodes instances, Fresnel acrylic |
| `ferrofluid.py` | `ferrofluid.mp4` | Black ferrofluid on a glass stage gathers into a mound and grows a hexagonal field of spikes as a magnet rises under it, then the spikes shoot up and lean out when the magnet snaps to the glass | Spike lattice with damped springs in NumPy, frame-change handler writes a 307,201-vertex polar mesh, light linking (rim strips on the fluid and stage only), camera-only world color |
| `kinetic-sand.py` | `kinetic-sand.mp4` | A bench scraper cuts a five-layer kinetic sand block four times, then the eight outer pieces topple outward into a striped pinwheel with a soft squash | Pieces pivoting on their outer bottom edges, rest-position attribute for stripes and grain, staggered keyframed topple with squash and slump |
| `paper-lanterns.py` | `paper-lanterns.mp4` | Forty paper sky lanterns lift off a dusk lake and climb in a light wind, mirrored in the rippled water | Keyframed lanterns with point lights, 4D noise flicker in the emission, height-layered mist volume, tree-line ridges from summed sines, compositor Bloom (Blender 5 compositor node group) |

Blender is licensed under the GNU GPL. These scripts only drive Blender through its Python API; the frames and clips Blender renders are not covered by the GPL.

## Run one

You need Blender 5.2 and FFmpeg. Run these from the repository root in bash (Git Bash on Windows, any terminal on macOS or Linux). Set `BLENDER` to your Blender 5.2 executable first, with the line for your system:

```
export BLENDER="/c/Program Files/Blender Foundation/Blender 5.2/blender.exe"   # Windows, default install
export BLENDER=/Applications/Blender.app/Contents/MacOS/Blender                # macOS
export BLENDER=blender                                                        # Linux, blender on PATH
```

If `BLENDER` is not set, the commands run `blender` from your `PATH`:

```
"${BLENDER:-blender}" -b -P source/blender/cloth.py -- _work/cloth          # all frames
"${BLENDER:-blender}" -b -P source/blender/cloth.py -- _work/cloth 60       # one test frame, written as test_0060.png
ffmpeg -framerate 30 -i _work/cloth/f_%04d.png -c:v libx264 -crf 22 -preset slow -pix_fmt yuv420p -movflags +faststart media/engine/cloth.mp4
```

The scripts resolve a relative output folder such as `_work/cloth` against the current folder. The last command overwrites the committed clip. Delete `_work/cloth` when done. The newer clips (`anamorphic`, `beat-speaker`, `cymatics`, `domino`, `engrave`, `exploded-view`, `ferrofluid`, `god-rays`, `harmonograph`, `iron-filings`, `kinetic-sand`, `letter-pour`, `paper-lanterns`, `skipping-stone`, `toon-line-art`, `vine-growth`, `zoetrope`) were encoded with `-crf 20`, the others with `-crf 22`. The committed clips, except `particles-fur.mp4`, were later re-encoded with [`scripts/encode_media.mjs`](../../scripts/encode_media.mjs) at the highest CRF that keeps a VMAF of 95 against these encodes, so a run of the command above gives a larger file.

Each script's header comment describes the scene and its arguments:

- Some take one test frame, others a comma-separated list such as `30,90,150`. `softbody.py` also takes `start:end:step` for a half-size preview, and `domino.py` and `letter-pour.py` take `bake` to simulate without rendering.
- `liquid.py` and `smoke-fire.py` pre-roll their simulation, so their frames start at `f_0013.png` and `f_0021.png`. Put `-start_number 13` or `-start_number 21` before `-i` in the FFmpeg command.
- `beat-speaker.py` writes `beat.wav` next to its frames. Add it as a second input: `-i "<out_dir>/beat.wav" -c:a aac -shortest`.

Fonts: `3d-logo.py`, `anamorphic.py`, `engrave.py` and `letter-pour.py` use Segoe UI Bold, and `exploded-view.py` uses Bahnschrift. [`source/common/fonts.py`](../common/README.md) finds the file in the folder in `MOTION_FONT_DIR` first, then in the font folders of Windows, macOS or Linux. Without Segoe UI Bold or Bahnschrift, the scripts use a similar font (Arial, DejaVu Sans, Liberation Sans) or Blender's built-in font, and print one line about it.

GPU: the three Cycles scripts (`liquid.py`, `ocean.py`, `cycles-photoreal.py`) render on the first GPU backend that has a device, in this order: HIP (AMD), OptiX and CUDA (NVIDIA), Metal (Apple), oneAPI (Intel). They skip AMD's integrated Radeon when a discrete card is present. Without a GPU they render on the CPU, and the turntable drops from 160 to 48 samples. Set `CYCLES_DEVICE` to `HIP`, `OPTIX`, `CUDA`, `METAL`, `ONEAPI` or `CPU` to use only that backend; if it has no device, the script renders on the CPU:

```
CYCLES_DEVICE=CUDA "${BLENDER:-blender}" -b -P source/blender/ocean.py -- _work/ocean 60
```

## Render times

Simulations rebake on every run. On a Radeon RX 9070 XT the liquid bake takes about 17 minutes and its Cycles render with motion blur about 12; the fire bake takes about 5 minutes plus 2 to 3 of rendering; the Cycles ocean takes about 11 to 14 minutes and the Cycles turntable about 7.5; the other shots take 1 to 7 minutes in total.

`liquid.py` caches its data as UNI, not OpenVDB: with OpenVDB, Mantaflow silently skips the mesh speed vectors and Cycles draws no motion blur on the liquid.
