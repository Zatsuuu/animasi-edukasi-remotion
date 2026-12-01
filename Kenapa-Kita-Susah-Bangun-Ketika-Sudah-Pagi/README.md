# Animasi TikTok 3D Hybrid 2D — "Kenapa Kita Sulit Bangun Pagi?"

Proyek **Remotion + React + TypeScript + Three.js (React Three Fiber)** yang merender video edukasi vertikal
**1080 × 1920 · 30 fps · H.264 + AAC (MP4)** dari tiga bahan:

| Bahan | Lokasi | Dipakai untuk |
|---|---|---|
| Audio ElevenLabs V3 | `input/Audio_Elevenlabs.mp3` | Suara narator (dipakai apa adanya, tidak diedit/dipotong) + penentu durasi, timing subtitle, sinkron bibir |
| Naskah + storyboard | `input/Naskah_Lengkap_…txt` | Teks subtitle (audio tag `[curiously]` dst. dibuang), urutan adegan |
| Video referensi | `reference/Referensi.mp4` | **Hanya acuan gaya** (subtitle kotak gelap + kata aktif kuning, judul putih dengan kata kunci kuning, label/kartu mono). Tidak dimasukkan ke video final |

## Cara pakai (Windows + VS Code)

Prasyarat: **Node.js 18 atau lebih baru** (disarankan 20/22 LTS) dan koneksi internet **pada run pertama**.

```bash
npm install
npm run render      # hasil: output/Kenapa_Sulit_Bangun_Pagi.mp4
npm run preview     # buka Remotion Studio untuk melihat/scrub video sebelum render
```

`npm run render` menjalankan, berurutan:

1. **Cek aset** — Node, FFmpeg, audio, naskah.
2. **Proses audio** — salin audio asli ke `public/audio/narration.mp3` (tanpa re-encode), hitung durasi (→ jumlah frame) dan envelope amplitudo untuk lip-sync.
3. **Subtitle otomatis** — transkripsi **Whisper (whisper.cpp, Bahasa Indonesia)** → timestamp tiap kata → diselaraskan dengan naskah supaya ejaan benar (nggak, sih, dst.). Disimpan sebagai `src/subtitles/subtitles.json` + `subtitles.srt`.
4. **Musik & SFX** — dibuat oleh kode (`scripts/lib/synth.ts`), bebas hak cipta.
5. **Cek TypeScript**.
6. **Render** Remotion → H.264/AAC, lalu **verifikasi** codec/resolusi/durasi dengan ffprobe.

### Unduhan otomatis pada run pertama (perlu internet)
| Apa | Ukuran kira-kira | Kapan |
|---|---|---|
| Chrome Headless Shell (oleh Remotion) | ±100 MB | render / preview pertama |
| whisper.cpp v1.5.5 (biner Windows) | beberapa MB | subtitle pertama |
| Model Whisper `small` (multibahasa) | ±470 MB | subtitle pertama |

Semuanya disimpan di cache (`.cache/` dan cache Remotion) dan tidak diunduh ulang. Model lain: `set WHISPER_MODEL=medium` (PowerShell: `$env:WHISPER_MODEL="medium"`) lalu `npm run subtitles`.

> **Penting — status subtitle bawaan ZIP.** Saat ZIP dibuat, model Whisper tidak bisa diunduh di lingkungan pembuat,
> jadi `src/subtitles/subtitles.json` bawaan berstatus **`"source": "estimated"`** (timestamp diperkirakan dari analisis jeda audio + naskah; semua 20 batas kalimat cocok dengan jeda audio).
> Begitu `npm run render` berjalan dengan internet, file itu **otomatis diganti hasil Whisper**. Bila Whisper gagal (offline), render tetap jalan memakai versi perkiraan dan menampilkan peringatan.
> Paksa pembuatan ulang: `npm run subtitles` atau `npm run render -- --force-subtitles`.

## Opsi render
```bash
npm run render -- --concurrency 4     # jumlah tab paralel (default: setengah jumlah core, maks 4)
npm run render -- --scale 0.5         # render setengah resolusi (cek cepat)
npm run render -- --frames 0-299      # hanya sebagian frame
```
Variabel lingkungan: `REMOTION_GL` (default `angle`; coba `swangle` bila GPU bermasalah), `REMOTION_BROWSER_EXECUTABLE` (pakai Chrome sendiri), `SKIP_WHISPER=1`, `WHISPER_MODEL`.

Perkiraan waktu: pada PC dengan GPU, render penuh (2973 frame) berkisar belasan hingga puluhan menit; tanpa GPU (software GL) bisa berjam-jam. Gunakan `--concurrency` sesuai RAM (tiap tab ±1–2 GB).

## Mengedit subtitle
`src/subtitles/subtitles.json` adalah sumber kebenaran:
- `words[]` = tiap kata `{text, start, end, sentence}` (detik). Ubah `text` untuk koreksi ejaan atau `start/end` untuk geser waktu. **Jangan ubah `sentence`** (dipakai untuk mengunci adegan ke kalimat naskah).
- `cues[]` = pengelompokan tampilan (maks. 2 baris) dengan rentang `from…to` ke indeks `words`.
- `subtitles.srt` hanya salinan ekspor untuk dibuka di editor lain (dibuat ulang saat `npm run assets`).
Selama `source` = `"whisper"` file tidak ditimpa otomatis; edit manual aman.

## Struktur proyek
```
input/                  audio ElevenLabs + naskah TXT
reference/              video referensi (acuan gaya saja)
public/                 audio/ (narasi, musik) · sfx/ · fonts/ (Plus Jakarta Sans & JetBrains Mono, lisensi OFL)
scripts/                render.ts · preview.ts · prepare.ts · subtitles.ts · lib/ (analisis audio, align, whisper, synth)
src/
  index.ts · Root.tsx · Main.tsx      registrasi, komposisi (3D + 2D + subtitle + audio)
  config/theme.ts                     warna, font, posisi subtitle
  lib/                                timeline (kalimat/kata → detik), easing, font
  subtitles/                          subtitles.json / .srt
  data/                               audio.json, envelope.json (dibuat otomatis)
  components/character/               karakter 3D, pose, rangka (forward kinematics)
  components/three/                   kamar tidur, kasur, jam weker, panggung langit, studio, otak & jam biologis
  components/graphics/                subtitle & elemen 2D (judul, chip, kartu, ikon, jam digital)
  scenes/                             director.ts (kamera+pose+dunia per adegan) · overlays.tsx · sfx.ts
output/                 hasil render
```

## Cara kerja sinkronisasi
Tiap adegan terikat ke **kalimat/kata** pada narasi (bukan detik tetap): `scenes/director.ts` memakai
`sStart(kalimat)` / `wStart(kalimat, kata)`. Jadi jika timestamp subtitle berubah (misal setelah Whisper), kamera, gerak karakter,
grafik, dan SFX ikut bergeser. Bibir karakter mengikuti amplitudo suara asli; adegan tidur/linglung berupa voice-over (mulut tidak bicara).

Storyboard → adegan: 1 Pembuka (tidur & alarm) · 2 Jam biologis (otak + jam) · 3 Ritme sirkadian (matahari/bulan, jam 02:00→06:00) ·
4 Sleep inertia · 5 Ponsel larut malam · 6 Cara mengatasi (3 ikon) · 7 Penutup interaktif (Tim Langsung Bangun / Tim 5 Menit Lagi) · 8 CTA follow + salam.

## Mengubah tampilan
- Posisi/gaya subtitle: `src/config/theme.ts` (`SUBTITLE`) dan `components/graphics/Subtitles.tsx`.
- Kamera/pose/waktu kemunculan: `src/scenes/director.ts`, teks & grafik: `src/scenes/overlays.tsx`, efek suara: `src/scenes/sfx.ts`.
- Musik/SFX baru: ubah `scripts/lib/synth.ts`, lalu `npm run sfx`.
- Satu frame untuk cek cepat: `npx remotion still src/index.ts KenapaSulitBangunPagi cek.png --frame=150`.

## Troubleshooting
- **Chrome tidak terunduh / diblokir firewall** → pasang Chrome lalu `set REMOTION_BROWSER_EXECUTABLE=C:\Program Files\Google\Chrome\Application\chrome.exe`.
- **Layar hitam / error WebGL** → `set REMOTION_GL=swangle` (lebih lambat tapi stabil) atau perbarui driver GPU.
- **Kehabisan memori** → turunkan `--concurrency` (mis. 1–2).
- **Whisper gagal mengunduh** → cek koneksi; render tetap berjalan dengan subtitle perkiraan. Ulangi `npm run subtitles` nanti.
- **Karakter/adegan salah waktu setelah Whisper** → buka `subtitles.json`; pastikan ada 20 kalimat (`sentence` 0–19) dan 201 kata.

## Catatan teknis & batasan jujur
- Karakter dan seluruh dunia dibangun prosedural dari primitif Three.js (tanpa model/asset 3D eksternal) sehingga ZIP mandiri; gayanya kartun low-poly, bukan model hasil Blender/rig profesional.
- Video referensi dianalisis secara visual untuk gaya subtitle/judul/label; font memakai Plus Jakarta Sans & JetBrains Mono (OFL) sebagai padanan terdekat.
- Lisensi font: lihat `public/fonts/LICENSE-*.txt`.


## Aset lokal yang tidak disertakan di repositori

Untuk menjaga ukuran repositori tetap kecil dan menghindari membagikan materi pribadi atau pihak ketiga, file berikut tidak disimpan di GitHub:

- Audio narasi: `input/Audio_Elevenlabs.mp3`
- Naskah pribadi: `input/Naskah_Lengkap_…txt`
- Video referensi: `reference/Referensi.mp4`
- Audio hasil proses: `public/audio/`

Sebelum menjalankan proses render, siapkan audio narasi dan naskah milik sendiri pada lokasi yang dijelaskan di bagian **Cara pakai**. Video referensi hanya menjadi acuan visual dan tidak diperlukan untuk menjalankan proyek. Musik dan efek suara dapat dibuat ulang melalui skrip proyek.
