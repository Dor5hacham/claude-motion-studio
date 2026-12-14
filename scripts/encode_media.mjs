/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Re-encodes MP4 clips with libx264 at the highest CRF that keeps VMAF mean >= 95 and VMAF p5 >= 90 against the current file, and prints a table. Usage: node scripts/encode_media.mjs [--write] [--preset veryslow] [--tune none,animation] [--jobs 4] [--work _work/encode_media] file.mp4 ...
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_THREADS = 16, CRF_MIN = 14, CRF_MAX = 40, SEARCH_STEPS = 8;
const VMAF_MEAN_MIN = 95, VMAF_P5_MIN = 90, MAX_SIZE_RATIO = 0.8;
const AUDIO_KBPS = 128, LONG_FRAMES = 900, LONG_SUBSAMPLE = 3, MB = 1e6;

function parseArgs(argv) {
  if (!Array.isArray(argv)) throw new Error('argv must be an array');
  const opt = { write: false, preset: 'veryslow', tunes: ['none'], jobs: 4, work: path.join(ROOT, '_work', 'encode_media'), files: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--write') opt.write = true;
    else if (a === '--preset') opt.preset = argv[++i];
    else if (a === '--tune') opt.tunes = String(argv[++i]).split(',');
    else if (a === '--work') opt.work = path.resolve(argv[++i]);
    else if (a === '--jobs') opt.jobs = Math.max(1, Math.min(MAX_THREADS, Number(argv[++i]) || 1));
    else opt.files.push(a);
  }
  if (!opt.files.length) throw new Error('usage: node scripts/encode_media.mjs [--write] [--preset p] [--tune a,b] [--jobs n] [--work dir] file.mp4 ...');
  return opt;
}

function run(cmd, args) {
  if (!cmd || !Array.isArray(args)) throw new Error('run needs a command and an argument array');
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', d => { out += d; });
    p.stderr.on('data', d => { err += d; });
    p.on('error', reject);
    p.on('close', code => (code === 0 ? resolve(out) : reject(new Error(`${cmd} exited ${code}: ${err.slice(-2000)}`))));
  });
}

async function probe(file) {
  if (!fs.existsSync(file)) throw new Error(`missing file: ${file}`);
  const out = await run('ffprobe', ['-v', 'error', '-count_packets', '-show_entries',
    'stream=index,codec_type,codec_name,width,height,r_frame_rate,pix_fmt,bit_rate,nb_read_packets,duration:format=duration,size', '-of', 'json', file]);
  const j = JSON.parse(out);
  const v = j.streams.find(s => s.codec_type === 'video');
  const a = j.streams.find(s => s.codec_type === 'audio');
  if (!v) throw new Error(`no video stream: ${file}`);
  return { size: Number(j.format.size), duration: Number(j.format.duration), video: v, audio: a || null };
}

function encodeArgs(src, info, crf, tune, preset, threads, out) {
  const fullRange = String(info.video.pix_fmt).startsWith('yuvj');
  const a = ['-v', 'error', '-y', '-i', src, '-map', '0:v:0', '-map', '0:a:0?', '-fps_mode', 'passthrough', '-c:v', 'libx264',
    '-preset', preset, '-crf', String(crf), '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-threads', String(threads)];
  if (fullRange) a.push('-vf', 'scale=in_range=full:out_range=tv,format=yuv420p');
  if (tune !== 'none') a.push('-tune', tune);
  if (info.audio) {
    const kbps = Number(info.audio.bit_rate) / 1000;
    if (info.audio.codec_name === 'aac' && kbps > 0 && kbps <= AUDIO_KBPS) a.push('-c:a', 'copy');
    else a.push('-c:a', 'aac', '-b:a', `${AUDIO_KBPS}k`);
  }
  a.push('-movflags', '+faststart', out);
  return a;
}

function percentile(values, p) {
  if (!values.length) throw new Error('no VMAF frames');
  const s = [...values].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
}

async function vmaf(dist, ref, info, threads, log) {
  const frames = Number(info.video.nb_read_packets) || 0;
  const sub = frames > LONG_FRAMES ? LONG_SUBSAMPLE : 1;
  const refChain = String(info.video.pix_fmt).startsWith('yuvj') ? 'scale=in_range=full:out_range=tv,format=yuv420p,' : '';
  const graph = `[0:v]setpts=PTS-STARTPTS[d];[1:v]${refChain}setpts=PTS-STARTPTS[r];` +
    `[d][r]libvmaf=n_threads=${threads}:n_subsample=${sub}:log_fmt=json:log_path=${path.basename(log)}`;
  await run('ffmpeg', ['-v', 'error', '-i', dist, '-i', ref, '-lavfi', graph, '-f', 'null', '-']);
  const j = JSON.parse(fs.readFileSync(log, 'utf8'));
  const scores = j.frames.map(f => f.metrics.vmaf);
  return { mean: scores.reduce((x, y) => x + y, 0) / scores.length, p5: percentile(scores, 5), sampled: scores.length, frames };
}

async function trial(src, info, crf, tune, opt, threads) {
  const tag = `${path.basename(src, '.mp4')}-${tune}-${crf}`;
  const out = path.join(opt.work, `${tag}.mp4`), log = path.join(opt.work, `${tag}.json`);
  await run('ffmpeg', encodeArgs(src, info, crf, tune, opt.preset, threads, out));
  const score = await vmaf(out, src, info, threads, log);
  fs.rmSync(log, { force: true });
  const size = fs.statSync(out).size;
  return { crf, tune, out, size, ...score, pass: score.mean >= VMAF_MEAN_MIN && score.p5 >= VMAF_P5_MIN };
}

async function searchTune(src, info, tune, opt, threads) {
  let lo = CRF_MIN, hi = CRF_MAX, best = null;
  const tried = [];
  for (let step = 0; step < SEARCH_STEPS && lo <= hi; step++) {
    const crf = Math.floor((lo + hi) / 2);
    const t = await trial(src, info, crf, tune, opt, threads);
    tried.push(t);
    if (t.pass) { best = t; lo = crf + 1; } else hi = crf - 1;
  }
  for (const t of tried) if (t !== best) fs.rmSync(t.out, { force: true });
  return best;
}

async function encodeFile(src, opt, threads) {
  const info = await probe(src);
  let best = null;
  for (const tune of opt.tunes) {
    const r = await searchTune(src, info, tune, opt, threads);
    if (r && (!best || r.size < best.size)) { if (best) fs.rmSync(best.out, { force: true }); best = r; }
    else if (r) fs.rmSync(r.out, { force: true });
  }
  const row = { file: path.relative(ROOT, src).replaceAll('\\', '/'), oldSize: info.size, best, action: 'kept' };
  if (!best) { row.action = 'kept (no CRF passes)'; return row; }
  if (best.size > info.size * MAX_SIZE_RATIO) { fs.rmSync(best.out, { force: true }); row.action = 'kept (< 20% smaller)'; return row; }
  await checkStreams(src, info, best.out);
  if (opt.write) { fs.copyFileSync(best.out, src); fs.rmSync(best.out, { force: true }); row.action = 'replaced'; }
  else row.action = `would replace (${path.relative(ROOT, best.out)})`;
  return row;
}

async function checkStreams(src, info, out) {
  const n = await probe(out);
  const same = n.video.width === info.video.width && n.video.height === info.video.height &&
    n.video.r_frame_rate === info.video.r_frame_rate && n.video.nb_read_packets === info.video.nb_read_packets &&
    n.video.pix_fmt === 'yuv420p' && Boolean(n.audio) === Boolean(info.audio) && Math.abs(n.duration - info.duration) < 0.05;
  if (!same) throw new Error(`stream mismatch after encode: ${src}`);
}

function table(rows) {
  if (!Array.isArray(rows)) throw new Error('rows must be an array');
  const f = (x, d) => (x == null ? '-' : x.toFixed(d));
  const lines = ['| file | old MB | new MB | CRF | tune | VMAF mean | VMAF p5 | action |', '|---|---:|---:|---:|---|---:|---:|---|'];
  let before = 0, after = 0;
  for (const r of rows) {
    const b = r.best, replaced = r.action === 'replaced' || r.action.startsWith('would');
    before += r.oldSize; after += replaced ? b.size : r.oldSize;
    lines.push(`| ${r.file} | ${f(r.oldSize / MB, 2)} | ${b ? f(b.size / MB, 2) : '-'} | ${b ? b.crf : '-'} | ${b ? b.tune : '-'} | ${b ? f(b.mean, 2) : '-'} | ${b ? f(b.p5, 2) : '-'} | ${r.action} |`);
  }
  lines.push(`| total | ${f(before / MB, 2)} | ${f(after / MB, 2)} | | | | | ${f(100 * (1 - after / before), 1)}% smaller |`);
  return lines.join('\n');
}

async function main() {
  const opt = parseArgs(process.argv.slice(2));
  const files = opt.files.map(f => path.resolve(f));
  fs.mkdirSync(opt.work, { recursive: true });
  process.chdir(opt.work);
  const threads = Math.max(1, Math.floor(MAX_THREADS / opt.jobs));
  const rows = new Array(files.length);
  let next = 0;
  const worker = async () => {
    for (let i = next++; i < files.length; i = next++) {
      rows[i] = await encodeFile(files[i], opt, threads).catch(e => ({ file: path.relative(ROOT, files[i]).replaceAll('\\', '/'), oldSize: 0, best: null, action: `error: ${e.message.split('\n')[0]}` }));
      process.stderr.write(`${rows[i].file}: ${rows[i].action}\n`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(opt.jobs, files.length) }, worker));
  console.log(table(rows));
  const failed = rows.filter(r => r.action.startsWith('error')).length;
  if (failed) { console.error(`${failed} of ${rows.length} files failed`); process.exitCode = 1; }
}

main().catch(e => { console.error(e.message); process.exit(1); });
