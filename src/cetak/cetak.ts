import { type Frame, LEBAR_CETAK, rasioKotak, TINGGI_CETAK } from '../frame/frame';
import { potongTengah, SKALA_GARIS } from '../frame/potong';

export type EmpatKanvas = readonly [
  HTMLCanvasElement,
  HTMLCanvasElement,
  HTMLCanvasElement,
  HTMLCanvasElement,
];

const siap = new Map<string, Promise<HTMLImageElement>>();

async function muatGambar(alamat: string): Promise<HTMLImageElement> {
  const gambar = new Image();
  gambar.src = alamat;
  await gambar.decode();
  return gambar;
}

/** Memuat gambar frame sekali. Bila gagal, percobaan berikutnya memuat ulang. */
function ambilGambar(alamat: string): Promise<HTMLImageElement> {
  const lama = siap.get(alamat);
  if (lama) return lama;
  const baru = muatGambar(alamat).catch((sebab: unknown) => {
    siap.delete(alamat);
    throw new Error('Gambar frame gagal dimuat', { cause: sebab });
  });
  siap.set(alamat, baru);
  return baru;
}

async function muatHuruf(frame: Frame, tanggal: Date): Promise<void> {
  const muatan = await Promise.all(
    frame.teks(tanggal).map((t) => document.fonts.load(t.huruf, t.isi)),
  );
  if (muatan.some((m) => m.length === 0)) throw new Error('Huruf frame gagal dimuat');
}

/** Dipanggil lebih awal supaya mencetak tidak perlu menunggu unduhan. */
export async function siapkanFrame(frame: Frame, tanggal: Date): Promise<HTMLImageElement> {
  const [gambar] = await Promise.all([ambilGambar(frame.gambar), muatHuruf(frame, tanggal)]);
  return gambar;
}

export async function cetak(foto: EmpatKanvas, frame: Frame, tanggal: Date): Promise<Blob> {
  const gambar = await siapkanFrame(frame, tanggal);
  const kanvas = document.createElement('canvas');
  kanvas.width = LEBAR_CETAK;
  kanvas.height = TINGGI_CETAK;
  const c = kanvas.getContext('2d');
  if (!c) throw new Error('Canvas tidak tersedia');
  c.imageSmoothingQuality = 'high';

  const rasio = rasioKotak(frame);
  const [a, b, d, e] = frame.kotak;
  const pasangan = [
    [foto[0], a],
    [foto[1], b],
    [foto[2], d],
    [foto[3], e],
  ] as const;
  for (const [f, k] of pasangan) {
    const p = potongTengah({ w: f.width, h: f.height }, rasio, SKALA_GARIS);
    c.drawImage(f, p.x, p.y, p.w, p.h, k.x, k.y, k.w, k.h);
  }

  c.drawImage(gambar, 0, 0, LEBAR_CETAK, TINGGI_CETAK);
  c.textBaseline = 'alphabetic';
  for (const t of frame.teks(tanggal)) {
    c.font = t.huruf;
    c.fillStyle = t.warna;
    c.fillText(t.isi, t.x, t.y);
  }

  return new Promise((selesai, gagal) => {
    kanvas.toBlob(
      (blob) => {
        if (blob) selesai(blob);
        else gagal(new Error('Gambar gagal dibuat'));
      },
      'image/jpeg',
      0.92,
    );
  });
}
