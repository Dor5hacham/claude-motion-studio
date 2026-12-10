/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Renders ../../../media/tools/ffmpeg-graph.mp4 from graph.txt in one ffmpeg call, after it puts the font files of this system into the graph.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { drawtextFont } from '../../../scripts/fonts.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '..', '..', '..', 'media', 'tools', 'ffmpeg-graph.mp4');
const fonts = { DISPLAY: drawtextFont('display'), MONO: drawtextFont('mono') };
const graph = fs.readFileSync(path.join(HERE, 'graph.txt'), 'utf8').replace(/\{(DISPLAY|MONO)\}/g, (_, k) => fonts[k]);
execFileSync('ffmpeg', ['-nostdin', '-y', '-filter_complex', graph, '-map', '[vout]', '-map', '[aout]', '-t', '8',
  '-c:v', 'libx264', '-crf', '23', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k',
  '-movflags', '+faststart', '-threads', '8', OUT], { stdio: 'inherit' });
