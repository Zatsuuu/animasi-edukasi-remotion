import {continueRender, delayRender, staticFile} from 'remotion';

const FONTS: {family: string; file: string; weight: string}[] = [
  {family: 'Plus Jakarta Sans', file: 'fonts/plus-jakarta-sans-latin-800-normal.woff2', weight: '800'},
  {family: 'Plus Jakarta Sans', file: 'fonts/plus-jakarta-sans-latin-700-normal.woff2', weight: '700'},
  {family: 'JetBrains Mono', file: 'fonts/jetbrains-mono-latin-500-normal.woff2', weight: '500'},
  {family: 'JetBrains Mono', file: 'fonts/jetbrains-mono-latin-700-normal.woff2', weight: '700'},
];

let started = false;

/** Memuat font lokal (tanpa internet). Render menunggu sampai semua font siap. */
export function loadLocalFonts() {
  if (started) return;
  started = true;
  const handle = delayRender('Memuat font lokal');
  Promise.all(
    FONTS.map(async (f) => {
      const face = new FontFace(f.family, `url(${staticFile(f.file)}) format('woff2')`, {weight: f.weight});
      await face.load();
      (document.fonts as unknown as {add(f: FontFace): void}).add(face);
    }),
  )
    .catch((e) => console.error('Gagal memuat font', e))
    .finally(() => continueRender(handle));
}
