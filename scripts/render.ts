import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {prepareAll} from './prepare';
import {ensureDir, ffprobePath, log, P, probeDuration, run} from './lib/util';

const COMPOSITION = 'KenapaSulitBangunPagi';
const OUT = path.join(P.output, 'Kenapa_Sulit_Bangun_Pagi.mp4');

/** Mendukung "--opsi nilai" maupun "--opsi=nilai". */
function arg(name: string): string | undefined {
  const eq = process.argv.find((a) => a.startsWith(name + '='));
  if (eq) return eq.slice(name.length + 1);
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function remotion(args: string[]): number {
  const cli = path.join(P.root, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
  const r = spawnSync(process.execPath, [cli, ...args], {stdio: 'inherit', cwd: P.root});
  return r.status ?? 1;
}

function verify(file: string, expectDuration: number) {
  const out = run(ffprobePath(), [
    '-v', 'error',
    '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate',
    '-of', 'json',
    file,
  ]).toString('utf8');
  const j = JSON.parse(out) as {streams: {codec_type: string; codec_name: string; width?: number; height?: number; r_frame_rate?: string}[]};
  const v = j.streams.find((s) => s.codec_type === 'video');
  const a = j.streams.find((s) => s.codec_type === 'audio');
  const dur = probeDuration(file);
  log.ok(`Video : ${v?.codec_name} ${v?.width}x${v?.height} @ ${v?.r_frame_rate}`);
  log.ok(`Audio : ${a?.codec_name ?? 'TIDAK ADA'}`);
  log.ok(`Durasi: ${dur.toFixed(2)} dtk (audio narasi ${expectDuration.toFixed(2)} dtk)`);
  if (v?.codec_name !== 'h264' || a?.codec_name !== 'aac') log.warn('Codec tidak sesuai H.264/AAC!');
  if (Math.abs(dur - expectDuration) > 0.25) log.warn('Durasi video berbeda dari audio narasi.');
}

(async () => {
  const force = process.argv.includes('--force-subtitles');
  const audio = await prepareAll({forceSubtitles: force});

  log.step('5/6  Memeriksa kode (TypeScript)');
  const tsc = spawnSync(process.execPath, [path.join(P.root, 'node_modules', 'typescript', 'bin', 'tsc'), '--noEmit'], {stdio: 'inherit', cwd: P.root});
  if (tsc.status !== 0) throw new Error('Pemeriksaan TypeScript gagal.');
  log.ok('Tidak ada error TypeScript');

  log.step('6/6  Rendering video final (1080×1920, 30 fps, H.264 + AAC)');
  ensureDir(P.output);
  const cores = os.cpus().length;
  const concurrency = arg('--concurrency') ?? process.env.RENDER_CONCURRENCY ?? String(Math.max(1, Math.min(4, Math.floor(cores / 2))));
  log.info(`CPU core: ${cores}  →  concurrency ${concurrency}  (ubah dengan --concurrency N)`);
  const args = [
    'render',
    'src/index.ts',
    COMPOSITION,
    OUT,
    '--codec=h264',
    '--audio-codec=aac',
    '--pixel-format=yuv420p',
    '--crf=16',
    `--concurrency=${concurrency}`,
    '--overwrite',
    '--log=info',
  ];
  if (process.env.REMOTION_BROWSER_EXECUTABLE) args.push(`--browser-executable=${process.env.REMOTION_BROWSER_EXECUTABLE}`);
  const scale = arg('--scale');
  if (scale) args.push(`--scale=${scale}`);
  const range = arg('--frames');
  if (range) args.push(`--frames=${range}`);

  const code = remotion(args);
  if (code !== 0 || !fs.existsSync(OUT)) throw new Error('Rendering gagal. Lihat pesan di atas / bagian Troubleshooting di README.');
  log.step('Verifikasi hasil');
  verify(OUT, audio.duration);
  console.log(`\n\x1b[32m✔ Selesai:\x1b[0m ${OUT}\n`);
})().catch((e) => {
  log.fail(e.message);
  process.exit(1);
});
