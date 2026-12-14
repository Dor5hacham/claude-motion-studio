# Built from scratch: native renderers

Native programs that render a clip with no engine, no graphics API and no crates or modules beyond the language's standard library. Each is a single source file you can read from top to bottom. All clips are 1280x720 at 30 fps and 8 s long, except the path tracer's, which is 7 s.

| Folder | Language | What it is | Clip |
|---|---|---|---|
| `pathtracer/` | Rust (std only) | Spectral path tracer: SAH BVH, GGX metals, dispersive glass, depth of field, motion blur, a-trous denoiser | `media/tools/rust-pathtracer.mp4` |
| `flip/` | Go (std only) | 2D FLIP liquid solver in a turning hourglass (rotating frame, two-tone liquid), rendered as shaded liquid | `media/tools/go-flip-hourglass.mp4` |
| `windtunnel/` | Rust (std only) | D2Q9 lattice Boltzmann wind tunnel: a NACA 2412 wing pitches up and stalls, smoke streaklines over vorticity | `media/tools/rust-lbm-windtunnel.mp4` |
| `light2d/` | Rust (std only) | 2D spectral light tracer: Newton's prism and lens, every ray drawn as a line | `media/tools/rust-light2d-prism.mp4` |
| `diffraction/` | Rust (std only) | Fraunhofer diffraction of a morphing aperture with a hand-written FFT, 12 wavelengths | `media/tools/rust-fourier-diffraction.mp4` |
| `fontraster/` | Rust (std only) | TrueType parser and coverage rasterizer: a glyph's points, curves, scanline fill and pixels | `media/tools/rust-font-rasterizer.mp4` |
| `spectrogram/` | Rust (std only) | A word hidden in sound: additive synthesis, WAV writer and FFT spectrogram, clip with audio | `media/tools/rust-spectrogram-word.mp4` |

## Build and render

Each folder has a README with the exact commands. Each program writes PPM frames, and FFmpeg encodes them. You need FFmpeg, plus Rust (Cargo) for the six Rust programs or Go 1.25 or later for `flip/`. The commands are written for bash (Git Bash on Windows).

Build folders stay outside the repo: set `CARGO_TARGET_DIR` for Rust, and `go run` uses Go's own build cache. Rendered frames and clips are git-ignored. A full set of PPM frames takes about 0.7 GB, so delete it after encoding. To update the page, copy the new MP4 over the one in `media/tools/`. The committed clips were later re-encoded with [`scripts/encode_media.mjs`](../../scripts/encode_media.mjs) at the highest CRF that keeps a VMAF of 95 against the encodes of the folder READMEs.
