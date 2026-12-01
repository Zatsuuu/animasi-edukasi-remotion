import path from 'node:path';
import fs from 'node:fs';
import {
  downloadWhisperModel,
  installWhisperCpp,
  toCaptions,
  transcribe,
  type WhisperModel,
} from '@remotion/install-whisper-cpp';
import {ensureDir, ffmpegPath, log, P, run} from './util';
import type {WhisperWord} from './align';

const WHISPER_CPP_VERSION = '1.5.5'; // satu-satunya versi yang didukung Remotion di Windows

/**
 * Transkripsi audio dengan whisper.cpp (Bahasa Indonesia) dan kembalikan
 * kata-kata beserta timestamp-nya dalam detik.
 */
export async function transcribeWithWhisper(audio: string): Promise<{
  words: WhisperWord[];
  model: string;
}> {
  const model = (process.env.WHISPER_MODEL ?? 'small') as WhisperModel;
  const folder = path.join(P.cache, 'whisper.cpp');
  const modelFolder = path.join(P.cache, 'whisper-models');
  ensureDir(P.cache);
  ensureDir(modelFolder);

  const wav = path.join(P.cache, 'narration-16k.wav');
  log.info('Konversi audio ke WAV 16 kHz mono untuk Whisper…');
  run(ffmpegPath(), [
    '-y',
    '-v',
    'error',
    '-i',
    audio,
    '-ar',
    '16000',
    '-ac',
    '1',
    '-c:a',
    'pcm_s16le',
    wav,
  ]);

  log.info(`Memasang whisper.cpp v${WHISPER_CPP_VERSION} (sekali saja)…`);
  await installWhisperCpp({to: folder, version: WHISPER_CPP_VERSION, printOutput: false});

  log.info(`Mengunduh model Whisper "${model}" jika belum ada (sekali saja)…`);
  let lastPct = -1;
  await downloadWhisperModel({
    model,
    folder: modelFolder,
    printOutput: false,
    onProgress: (downloaded: number, total: number) => {
      const pct = total ? Math.floor((downloaded / total) * 10) * 10 : 0;
      if (pct !== lastPct) {
        lastPct = pct;
        process.stdout.write(`    unduh model: ${pct}%\r`);
      }
    },
  });
  process.stdout.write('\n');

  log.info('Menjalankan Whisper (bisa beberapa menit pada CPU)…');
  const result = await transcribe({
    model,
    modelFolder,
    whisperPath: folder,
    whisperCppVersion: WHISPER_CPP_VERSION,
    inputPath: wav,
    language: 'id',
    tokenLevelTimestamps: true,
    splitOnWord: true,
    printOutput: false,
  });
  const {captions} = toCaptions({whisperCppOutput: result});

  const words: WhisperWord[] = [];
  for (const c of captions) {
    const t = c.text.trim();
    if (!t || /^\[.*\]$/.test(t) || /^<\|.*\|>$/.test(t)) continue;
    // token yang hanya tanda baca menempel pada kata sebelumnya
    if (/^[.,!?;:…]+$/.test(t) && words.length) {
      words[words.length - 1].text += t;
      continue;
    }
    words.push({text: t, start: c.startMs / 1000, end: c.endMs / 1000});
  }
  if (!words.length) throw new Error('Whisper tidak menghasilkan kata.');
  fs.writeFileSync(
    path.join(P.cache, 'whisper-raw.json'),
    JSON.stringify(words, null, 2),
  );
  return {words, model};
}
