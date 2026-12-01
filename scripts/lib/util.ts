import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

const require = createRequire(__filename);

export const ROOT = path.resolve(__dirname, '..', '..');
export const P = {
  root: ROOT,
  input: path.join(ROOT, 'input'),
  inputAudio: path.join(ROOT, 'input', 'Audio_Elevenlabs.mp3'),
  inputScript: path.join(
    ROOT,
    'input',
    'Naskah_Lengkap_Animasi_TikTok_Kenapa_Sulit_Bangun_Pagi.txt',
  ),
  publicAudio: path.join(ROOT, 'public', 'audio'),
  publicSfx: path.join(ROOT, 'public', 'sfx'),
  narration: path.join(ROOT, 'public', 'audio', 'narration.mp3'),
  music: path.join(ROOT, 'public', 'audio', 'music.wav'),
  data: path.join(ROOT, 'src', 'data'),
  audioJson: path.join(ROOT, 'src', 'data', 'audio.json'),
  envelopeJson: path.join(ROOT, 'src', 'data', 'envelope.json'),
  subtitlesDir: path.join(ROOT, 'src', 'subtitles'),
  subtitlesJson: path.join(ROOT, 'src', 'subtitles', 'subtitles.json'),
  subtitlesSrt: path.join(ROOT, 'src', 'subtitles', 'subtitles.srt'),
  cache: path.join(ROOT, '.cache'),
  output: path.join(ROOT, 'output'),
};

export const log = {
  step: (m: string) => console.log(`\n\x1b[36m▶ ${m}\x1b[0m`),
  ok: (m: string) => console.log(`  \x1b[32m✔\x1b[0m ${m}`),
  warn: (m: string) => console.log(`  \x1b[33m⚠\x1b[0m ${m}`),
  info: (m: string) => console.log(`  ${m}`),
  fail: (m: string) => console.error(`\n\x1b[31m✖ ${m}\x1b[0m`),
};

export function ensureDir(p: string) {
  fs.mkdirSync(p, {recursive: true});
}

export function readJson<T>(p: string): T {
  return JSON.parse(fs.readFileSync(p, 'utf8')) as T;
}

export function writeJson(p: string, data: unknown) {
  ensureDir(path.dirname(p));
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function tryResolve(mod: string): string | null {
  try {
    return require(mod).path as string;
  } catch {
    return null;
  }
}

/** Cari ffmpeg: paket npm dulu, lalu PATH sistem. */
export function ffmpegPath(): string {
  const env = process.env.FFMPEG_PATH;
  if (env && fs.existsSync(env)) return env;
  const viaNpm = tryResolve('@ffmpeg-installer/ffmpeg');
  if (viaNpm && fs.existsSync(viaNpm)) return viaNpm;
  return 'ffmpeg';
}

export function ffprobePath(): string {
  const env = process.env.FFPROBE_PATH;
  if (env && fs.existsSync(env)) return env;
  const viaNpm = tryResolve('@ffprobe-installer/ffprobe');
  if (viaNpm && fs.existsSync(viaNpm)) return viaNpm;
  return 'ffprobe';
}

export function run(bin: string, args: string[], opts: {maxBuffer?: number} = {}) {
  const r = spawnSync(bin, args, {
    encoding: 'buffer',
    maxBuffer: opts.maxBuffer ?? 1024 * 1024 * 512,
  });
  if (r.error) throw r.error;
  if (r.status !== 0) {
    throw new Error(
      `${bin} ${args.join(' ')}\n${r.stderr?.toString('utf8').slice(-2000)}`,
    );
  }
  return r.stdout;
}

export function probeDuration(file: string): number {
  const out = run(ffprobePath(), [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=nw=1:nk=1',
    file,
  ]).toString('utf8');
  const d = parseFloat(out.trim());
  if (!Number.isFinite(d)) throw new Error('Tidak dapat membaca durasi: ' + file);
  return d;
}

/** Dekode audio ke Float32 mono. */
export function decodeMonoF32(file: string, sampleRate: number): Float32Array {
  const buf = run(ffmpegPath(), [
    '-v',
    'error',
    '-i',
    file,
    '-ac',
    '1',
    '-ar',
    String(sampleRate),
    '-f',
    'f32le',
    '-',
  ]);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return new Float32Array(ab);
}
