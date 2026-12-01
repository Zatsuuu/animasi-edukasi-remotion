import subtitleFile from '../subtitles/subtitles.json';
import audioInfo from '../data/audio.json';
import envelopeFile from '../data/envelope.json';

export type Word = {text: string; start: number; end: number; sentence: number};
export type Cue = {
  id: number;
  start: number;
  end: number;
  sentence: number;
  from: number;
  to: number;
  text: string;
};

export const FPS = audioInfo.fps;
export const DURATION_SEC = audioInfo.duration;
export const DURATION_FRAMES = audioInfo.durationInFrames;
export const WORDS = subtitleFile.words as Word[];
export const CUES = subtitleFile.cues as Cue[];
export const SUBTITLE_SOURCE = subtitleFile.meta.source;
export const ENVELOPE = envelopeFile.values as number[];

const sentenceCount = WORDS.reduce((m, w) => Math.max(m, w.sentence), 0) + 1;

/** Indeks kata pertama/terakhir pada tiap kalimat. */
const sRange: {first: number; last: number}[] = [];
for (let i = 0; i < sentenceCount; i++) sRange.push({first: -1, last: -1});
WORDS.forEach((w, i) => {
  const r = sRange[w.sentence];
  if (r.first < 0) r.first = i;
  r.last = i;
});

const safe = (i: number) => Math.min(Math.max(i, 0), sentenceCount - 1);

/** Awal (detik) kalimat ke-i. */
export const sStart = (i: number) => WORDS[sRange[safe(i)].first]?.start ?? 0;
/** Akhir (detik) kalimat ke-i. */
export const sEnd = (i: number) => WORDS[sRange[safe(i)].last]?.end ?? DURATION_SEC;
/** Waktu mulai kata ke-k dalam kalimat ke-i. */
export const wStart = (i: number, k: number) => {
  const r = sRange[safe(i)];
  return WORDS[Math.min(r.first + k, r.last)]?.start ?? sStart(i);
};
export const wEnd = (i: number, k: number) => {
  const r = sRange[safe(i)];
  return WORDS[Math.min(r.first + k, r.last)]?.end ?? sEnd(i);
};
/** Cari kata (pertama setelah `after` detik) berdasarkan teks; null bila tidak ada. */
export function findWord(text: string, after = 0): Word | null {
  const n = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const target = n(text);
  return WORDS.find((w) => w.start >= after - 1e-6 && n(w.text) === target) ?? null;
}
export const wordTime = (text: string, after = 0, fallback = 0) =>
  findWord(text, after)?.start ?? fallback;

/** Batas adegan: titik tengah jeda antar kalimat agar potongan jatuh di keheningan. */
const gapMid = (i: number) => (sEnd(i - 1) + sStart(i)) / 2;

export type SceneId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
/** Kalimat pertama tiap adegan (storyboard naskah). */
const FIRST_SENTENCE: Record<SceneId, number> = {1: 0, 2: 2, 3: 4, 4: 6, 5: 10, 6: 12, 7: 14, 8: 18};

export const SCENES = ([1, 2, 3, 4, 5, 6, 7, 8] as SceneId[]).map((id, idx, arr) => {
  const start = id === 1 ? 0 : gapMid(FIRST_SENTENCE[id]);
  const next = arr[idx + 1];
  const end = next ? gapMid(FIRST_SENTENCE[next]) : DURATION_SEC;
  return {id, start, end, firstSentence: FIRST_SENTENCE[id]};
});

export const sceneAt = (sec: number) =>
  SCENES.find((s) => sec >= s.start && sec < s.end) ?? SCENES[SCENES.length - 1];

export const scene = (id: SceneId) => SCENES[id - 1];

/** Level suara narator 0..1 pada waktu tertentu (untuk lip-sync). */
export function voiceLevel(frame: number): number {
  const a = ENVELOPE[Math.min(Math.max(frame, 0), ENVELOPE.length - 1)] ?? 0;
  const b = ENVELOPE[Math.min(frame + 1, ENVELOPE.length - 1)] ?? a;
  return (a + b) / 2;
}
