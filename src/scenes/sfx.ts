import {DURATION_SEC, SCENES, sStart, wStart} from '../lib/timeline';

export type Sfx = {at: number; file: string; vol: number};
const w = wStart;

/** Efek suara yang dikunci ke kata/kalimat pada narasi. */
export const SFX: Sfx[] = [
  {at: 0.35, file: 'snore.wav', vol: 0.3},
  {at: w(0, 9), file: 'alarm.wav', vol: 0.42},
  {at: w(0, 9) - 0.1, file: 'whoosh.wav', vol: 0.4},
  {at: w(0, 14) + 0.1, file: 'rustle.wav', vol: 0.5},
  {at: w(0, 14) + 0.55, file: 'thud.wav', vol: 0.4},
  {at: sStart(1) + 0.8, file: 'click.wav', vol: 0.5},
  {at: sStart(1) + 1.7, file: 'boing.wav', vol: 0.25},
  {at: sStart(2) + 1.2, file: 'pop.wav', vol: 0.5},
  {at: w(3, 3) + 0.4, file: 'zip.wav', vol: 0.4},
  {at: w(3, 3) + 0.6, file: 'ding.wav', vol: 0.35},
  {at: w(3, 9), file: 'pop.wav', vol: 0.55},
  {at: w(4, 7), file: 'whoosh.wav', vol: 0.3},
  {at: w(5, 4), file: 'tick.wav', vol: 0.5},
  {at: w(5, 12), file: 'chime.wav', vol: 0.35},
  {at: w(6, 5), file: 'ding.wav', vol: 0.5},
  {at: w(6, 5) + 0.05, file: 'pop.wav', vol: 0.4},
  {at: w(7, 4), file: 'pop.wav', vol: 0.45},
  {at: w(8, 3), file: 'pop.wav', vol: 0.4},
  {at: w(8, 6), file: 'pop.wav', vol: 0.4},
  {at: w(9, 2), file: 'snore.wav', vol: 0.22},
  {at: sStart(10) + 0.2, file: 'click.wav', vol: 0.5},
  {at: w(10, 3), file: 'tick.wav', vol: 0.5},
  {at: w(11, 2), file: 'pop.wav', vol: 0.45},
  {at: w(11, 5), file: 'ding.wav', vol: 0.4},
  {at: sStart(12) + 0.1, file: 'pop.wav', vol: 0.55},
  {at: w(12, 1) + 0.4, file: 'click.wav', vol: 0.45},
  {at: w(13, 3) - 0.1, file: 'chime.wav', vol: 0.45},
  {at: w(13, 4), file: 'pop.wav', vol: 0.5},
  {at: w(13, 8) + 0.1, file: 'sparkle.wav', vol: 0.4},
  {at: w(13, 10), file: 'pop.wav', vol: 0.5},
  {at: w(13, 17), file: 'pop.wav', vol: 0.5},
  {at: w(15, 3), file: 'pop.wav', vol: 0.55},
  {at: w(15, 8), file: 'pop.wav', vol: 0.55},
  {at: sStart(16) + 0.1, file: 'boing.wav', vol: 0.3},
  {at: w(17, 1), file: 'ding.wav', vol: 0.5},
  {at: w(18, 2), file: 'sparkle.wav', vol: 0.5},
  {at: sStart(19) + 0.3, file: 'whoosh.wav', vol: 0.3},
  // whoosh pada setiap potongan adegan
  ...SCENES.slice(1).map((s) => ({at: Math.max(0, s.start - 0.12), file: 'whoosh.wav', vol: 0.45})),
].filter((s) => s.at >= 0 && s.at < DURATION_SEC - 0.1);

