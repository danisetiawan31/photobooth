import {
  type Frame,
  LEBAR_CETAK,
  type LetakFoto,
  type Matriks,
  TINGGI_CETAK,
} from '../frame/frame';
import { potongTengah, SKALA_GARIS } from '../frame/potong';
import type { TeksFrame } from '../frame/frame';
import { type Bahan, bagianFoto } from './bahan';
import { garisDigital } from './digital';
import { hitamPutihHangat } from './nada';

type Konteks = CanvasRenderingContext2D;

/** Foto digambar sedikit melewati lubang supaya tidak ada celah di tepinya. */
const LEBIH = 1.5;
const TEBAL_PEMISAH = 6;
const WARNA_PEMISAH = '#fff6e9';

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
    frame.teks(tanggal).map((t) => document.fonts.load(t.letak.huruf, t.isi)),
  );
  if (muatan.some((m) => m.length === 0)) throw new Error('Huruf frame gagal dimuat');
}

export type UkuranFrame = 'penuh' | 'kecil';

/** Dipanggil lebih awal supaya mencetak tidak perlu menunggu unduhan. */
export async function siapkanFrame(
  frame: Frame,
  tanggal: Date,
  ukuran: UkuranFrame = 'penuh',
): Promise<HTMLImageElement> {
  const [gambar] = await Promise.all([
    ambilGambar(ukuran === 'penuh' ? frame.gambar : frame.kecil),
    muatHuruf(frame, tanggal),
  ]);
  return gambar;
}

function konteks(kanvas: HTMLCanvasElement): Konteks {
  const c = kanvas.getContext('2d');
  if (!c) throw new Error('Canvas tidak tersedia');
  c.imageSmoothingQuality = 'high';
  return c;
}

function pasang(c: Konteks, [a, b, d, e, x, y]: Matriks, skala: number): void {
  c.setTransform(a * skala, b * skala, d * skala, e * skala, x * skala, y * skala);
}

/** Menggambar satu foto di bagian `x` sampai `x + w` dari kotaknya. */
function gambarFoto(
  c: Konteks,
  foto: HTMLCanvasElement,
  letak: LetakFoto,
  { x, w }: { readonly x: number; readonly w: number },
  skala: number,
  hitamPutih: boolean,
): void {
  const { h, m } = letak;
  const p = potongTengah({ w: foto.width, h: foto.height }, w / h, SKALA_GARIS);
  const lebih = LEBIH / Math.hypot(m[0], m[1]) / skala;
  const tujuan = [x - lebih, -lebih, w + 2 * lebih, h + 2 * lebih] as const;
  pasang(c, m, skala);
  if (!hitamPutih) {
    c.drawImage(foto, p.x, p.y, p.w, p.h, ...tujuan);
    return;
  }
  const bantu = document.createElement('canvas');
  bantu.width = Math.max(1, Math.round(w * m[0] * skala));
  bantu.height = Math.max(1, Math.round(h * m[0] * skala));
  const b = konteks(bantu);
  b.drawImage(foto, p.x, p.y, p.w, p.h, 0, 0, bantu.width, bantu.height);
  const data = b.getImageData(0, 0, bantu.width, bantu.height);
  hitamPutihHangat(data.data);
  b.putImageData(data, 0, 0);
  c.drawImage(bantu, ...tujuan);
}

/** Garis tipis di antara dua foto yang latarnya berbeda. */
function gambarPemisah(c: Konteks, { w, h, m }: LetakFoto, skala: number): void {
  const tebal = TEBAL_PEMISAH / Math.hypot(m[0], m[1]);
  pasang(c, m, skala);
  c.fillStyle = WARNA_PEMISAH;
  c.fillRect((w - tebal) / 2, -tebal, tebal, h + 2 * tebal);
}

function gambarTeks(c: Konteks, { isi, letak }: TeksFrame, skala: number): void {
  const { rata, lebar, dasar, jarak, huruf, warna, m } = letak;
  pasang(c, m, skala);
  c.font = huruf;
  c.fillStyle = warna;
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  // Jarak huruf digambar sendiri karena letterSpacing di Canvas belum ada di semua Safari.
  const potongan = jarak > 0 ? Array.from(isi) : [isi];
  const panjang = potongan.map((s) => c.measureText(s).width + jarak);
  const total = panjang.reduce((a, b) => a + b, 0);
  // Tulisan di tengah diberi ruang di kiri dan kanannya supaya tidak menempel ke tepi.
  const muat = rata === 'tengah' ? lebar * 0.9 : lebar;
  const kecilkan = Math.min(1, muat / total);
  const sisa = lebar - total * kecilkan;
  c.translate(rata === 'kiri' ? 0 : rata === 'tengah' ? sisa / 2 : sisa, dasar);
  c.scale(kecilkan, kecilkan);
  let x = 0;
  potongan.forEach((s, i) => {
    c.fillText(s, x, 0);
    x += panjang[i] ?? 0;
  });
}

function gambarDigital(c: Konteks, teks: string, m: Matriks, skala: number): void {
  pasang(c, m, skala);
  c.lineCap = 'round';
  c.beginPath();
  for (const [x1, y1, x2, y2] of garisDigital(teks)) {
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
  }
  c.strokeStyle = 'rgb(90 18 4 / 0.5)';
  c.lineWidth = 7.5;
  c.stroke();
  c.strokeStyle = '#ff9a2e';
  c.lineWidth = 3.6;
  c.stroke();
}

/** Menggambar foto, frame, dan tanggal memenuhi `kanvas`. */
export async function gambarFrame(
  kanvas: HTMLCanvasElement,
  bahan: Bahan,
  frame: Frame,
  tanggal: Date,
  ukuran: UkuranFrame,
): Promise<void> {
  const gambar = await siapkanFrame(frame, tanggal, ukuran);
  const c = konteks(kanvas);
  const skala = kanvas.width / LEBAR_CETAK;
  for (const letak of frame.foto) {
    const bagian = bagianFoto(bahan, letak);
    for (const { foto, ...tempat } of bagian) {
      gambarFoto(c, foto, letak, tempat, skala, frame.hitamPutih ?? false);
    }
    if (bagian.length > 1 && !frame.berpemisah) gambarPemisah(c, letak, skala);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
  for (const t of frame.teks(tanggal)) gambarTeks(c, t, skala);
  if (frame.digital) gambarDigital(c, frame.digital.isi(tanggal), frame.digital.m, skala);
}

export async function cetak(bahan: Bahan, frame: Frame, tanggal: Date): Promise<Blob> {
  const kanvas = document.createElement('canvas');
  kanvas.width = LEBAR_CETAK;
  kanvas.height = TINGGI_CETAK;
  await gambarFrame(kanvas, bahan, frame, tanggal, 'penuh');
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
