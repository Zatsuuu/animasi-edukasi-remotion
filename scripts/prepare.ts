import fs from 'node:fs';
import {
  alignScriptToWhisper,
  buildCues,
  estimateWordTimings,
  toSrt,
  wordsFromWhisperOnly,
} from './lib/align';
import {analyzeSpeech, frameEnvelope} from './lib/analyze';
import {parseScript} from './lib/script';
import type {AudioInfo, SubtitleFile} from './lib/types';
import {
  ensureDir,
  ffmpegPath,
  log,
  P,
  probeDuration,
  readJson,
  run,
  writeJson,
} from './lib/util';
import {synthAll} from './lib/synth';

export const FPS = 30;

export function checkAssets(): void {
  log.step('1/6  Memeriksa aset');
  const major = parseInt(process.versions.node.split('.')[0], 10);
  if (major < 18) throw new Error(`Node.js ${process.versions.node} terlalu lama. Pakai Node 18 atau lebih baru.`);
  log.ok(`Node.js ${process.versions.node}`);
  try {
    run(ffmpegPath(), ['-version']);
    log.ok(`FFmpeg siap (${ffmpegPath()})`);
  } catch {
    throw new Error('FFmpeg tidak ditemukan. Jalankan "npm install" ulang atau pasang FFmpeg ke PATH.');
  }
  const missing: string[] = [];
  if (!fs.existsSync(P.inputAudio) && !fs.existsSync(P.narration)) {
    missing.push('input/Audio_Elevenlabs.mp3  (audio narasi ElevenLabs)');
  }
  if (!fs.existsSync(P.inputScript)) {
    missing.push('input/Naskah_Lengkap_Animasi_TikTok_Kenapa_Sulit_Bangun_Pagi.txt  (naskah)');
  }
  if (missing.length) {
    throw new Error('Aset berikut tidak ditemukan:\n   - ' + missing.join('\n   - '));
  }
  log.ok('Audio ElevenLabs & naskah TXT ditemukan');
  if (fs.existsSync(P.root + '/reference/Referensi.mp4')) {
    log.ok('Video referensi ada (hanya acuan gaya, tidak dipakai di video final)');
  }
}

export function prepareAudio(): AudioInfo {
  log.step('2/6  Memproses audio ElevenLabs');
  ensureDir(P.publicAudio);
  if (fs.existsSync(P.inputAudio)) {
    // salin apa adanya: tidak ada re-encode, tidak ada pemotongan
    fs.copyFileSync(P.inputAudio, P.narration);
  }
  const duration = probeDuration(P.narration);
  const analysis = analyzeSpeech(P.narration);
  const firstSpeech = analysis.segments[0].start;
  const lastSpeech = analysis.segments[analysis.segments.length - 1].end;
  const durationInFrames = Math.ceil(duration * FPS);
  const info: AudioInfo = {fps: FPS, duration, durationInFrames, firstSpeech, lastSpeech};
  writeJson(P.audioJson, info);
  const env = frameEnvelope(P.narration, FPS, duration);
  writeJson(P.envelopeJson, {fps: FPS, values: env});
  log.ok(`Durasi ${duration.toFixed(2)} dtk  →  ${durationInFrames} frame @ ${FPS} fps`);
  log.ok(`Suara pertama ${firstSpeech.toFixed(2)} dtk, terakhir ${lastSpeech.toFixed(2)} dtk`);
  log.ok('Envelope amplitudo untuk sinkron bibir tersimpan');
  return info;
}

type Opts = {forceSubtitles: boolean};

export async function prepareSubtitles(audio: AudioInfo, opts: Opts): Promise<SubtitleFile> {
  log.step('3/6  Subtitle otomatis (Whisper)');
  const existing = fs.existsSync(P.subtitlesJson) ? readJson<SubtitleFile>(P.subtitlesJson) : null;
  if (existing && existing.meta.source === 'whisper' && !opts.forceSubtitles) {
    log.ok('subtitles.json hasil Whisper sudah ada → dipakai (gunakan --force-subtitles untuk membuat ulang)');
    fs.writeFileSync(P.subtitlesSrt, toSrt(existing.cues));
    return existing;
  }

  const sentences = parseScript();
  log.ok(`Naskah: ${sentences.length} kalimat, ${sentences.reduce((a, s) => a + s.words.length, 0)} kata (audio tag dibuang)`);

  let file: SubtitleFile | null = null;
  if (process.env.SKIP_WHISPER !== '1') {
    try {
      const {transcribeWithWhisper} = await import('./lib/whisper');
      const {words: ww, model} = await transcribeWithWhisper(P.narration);
      const {words, score} = alignScriptToWhisper(sentences, ww);
      let outWords = words;
      let textSource: 'script' | 'whisper' = 'script';
      if (score < 0.6) {
        log.warn(`Kecocokan naskah↔Whisper rendah (${(score * 100).toFixed(0)}%). Memakai teks hasil Whisper.`);
        outWords = wordsFromWhisperOnly(ww);
        textSource = 'whisper';
      } else {
        log.ok(`Kecocokan naskah↔Whisper ${(score * 100).toFixed(0)}% (teks diperbaiki memakai naskah, waktu dari Whisper)`);
      }
      file = {
        meta: {
          source: 'whisper',
          model,
          textSource,
          audioDuration: audio.duration,
          generatedAt: new Date().toISOString(),
          note: 'Timestamp berasal dari Whisper. Edit "text" pada words bila perlu; jangan ubah indeks "sentence".',
        },
        words: outWords,
        cues: buildCues(outWords),
      };
    } catch (e) {
      log.warn('Whisper tidak dapat dijalankan: ' + (e as Error).message.split('\n')[0]);
    }
  } else {
    log.warn('SKIP_WHISPER=1 → Whisper dilewati.');
  }

  if (!file) {
    if (existing) {
      log.warn('Memakai subtitles.json yang sudah ada (perkiraan). Jalankan ulang dengan internet agar Whisper dipakai.');
      fs.writeFileSync(P.subtitlesSrt, toSrt(existing.cues));
      return existing;
    }
    log.warn('Membuat subtitle PERKIRAAN dari analisis jeda audio + naskah.');
    const words = estimateWordTimings(sentences, analyzeSpeech(P.narration));
    file = {
      meta: {
        source: 'estimated',
        textSource: 'script',
        audioDuration: audio.duration,
        generatedAt: new Date().toISOString(),
        note: 'Timestamp perkiraan (belum dari Whisper). Jalankan "npm run subtitles" dengan koneksi internet untuk hasil Whisper.',
      },
      words,
      cues: buildCues(words),
    };
  }
  writeJson(P.subtitlesJson, file);
  fs.writeFileSync(P.subtitlesSrt, toSrt(file.cues));
  log.ok(`Subtitle tersimpan: ${file.cues.length} cue (${file.meta.source})`);
  return file;
}

export function prepareSfx(): void {
  log.step('4/6  Musik latar & efek suara');
  const made = synthAll();
  log.ok(made.length ? `Dibuat: ${made.join(', ')}` : 'Sudah ada, dilewati');
}

export async function prepareAll(opts: Opts) {
  checkAssets();
  const audio = prepareAudio();
  await prepareSubtitles(audio, opts);
  prepareSfx();
  return audio;
}

if (require.main === module) {
  const force = process.argv.includes('--force-subtitles');
  prepareAll({forceSubtitles: force}).catch((e) => {
    log.fail(e.message);
    process.exit(1);
  });
}
