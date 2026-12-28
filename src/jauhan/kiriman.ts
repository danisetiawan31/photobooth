import type { EmpatKanvas } from '../cetak/bahan';
import { jadiJpeg, jadiKanvas } from '../simpanan/kanvas';
import { bacaNama } from '../../shared/nama';
import {
  ALAMAT_API,
  type Berkas,
  BATAS_UKURAN,
  FOTO_DANI,
  FOTO_TAMU,
  HEADER_KODE,
  HEADER_UNDANGAN,
} from '../../shared/undangan';

export type SebabGagal = 'putus' | 'kode' | 'habis' | 'belum-siap';

export class GagalKirim extends Error {
  override name = 'GagalKirim';
  constructor(readonly sebab: SebabGagal) {
    super(sebab);
  }
}

const PESAN: Record<SebabGagal, string> = {
  putus: 'Belum tersambung. Periksa internet, lalu coba lagi.',
  kode: 'Kodenya belum cocok.',
  habis: 'Undangannya sudah tidak berlaku.',
  'belum-siap': 'Foto jauhan sedang tidak bisa dipakai. Coba lagi nanti.',
};

export const pesanGalat = (sebab: unknown): string =>
  PESAN[sebab instanceof GagalKirim ? sebab.sebab : 'putus'];

const BATAS_WAKTU = 45_000;

interface Permintaan {
  readonly method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  readonly id?: string;
  readonly kode?: string;
  readonly isi?: Blob;
}

async function minta(cari: string, permintaan: Permintaan): Promise<Response> {
  const { method = 'GET', id, kode, isi } = permintaan;
  const headers = new Headers();
  if (id !== undefined) headers.set(HEADER_UNDANGAN, id);
  if (kode !== undefined) headers.set(HEADER_KODE, encodeURIComponent(kode));
  let jawaban: Response;
  try {
    jawaban = await fetch(ALAMAT_API + cari, {
      method,
      headers,
      body: isi ?? null,
      cache: 'no-store',
      signal: AbortSignal.timeout(BATAS_WAKTU),
    });
  } catch {
    throw new GagalKirim('putus');
  }
  if (jawaban.ok) return jawaban;
  switch (jawaban.status) {
    case 401:
      throw new GagalKirim('kode');
    case 404:
    case 410:
      throw new GagalKirim('habis');
    case 503:
      throw new GagalKirim('belum-siap');
    default:
      throw new GagalKirim('putus');
  }
}

/** Gambar dari jaringan bisa terputus di tengah jalan, jadi dibaca utuh dulu. */
async function ambil(id: string, berkas: Berkas): Promise<Blob> {
  const jawaban = await minta(`?berkas=${berkas}`, { id });
  try {
    return await jawaban.blob();
  } catch {
    throw new GagalKirim('putus');
  }
}

export async function periksaKode(kode: string): Promise<void> {
  await minta('', { method: 'POST', kode });
}

/** Sisi terpanjang foto yang dikirim, sama dengan foto terbesar dari kamera. */
const SISI_KIRIM = 1920;

async function siapKirim(foto: HTMLCanvasElement): Promise<Blob> {
  const skala = Math.min(1, SISI_KIRIM / Math.max(foto.width, foto.height));
  const kanvas = document.createElement('canvas');
  kanvas.width = Math.round(foto.width * skala);
  kanvas.height = Math.round(foto.height * skala);
  const c = kanvas.getContext('2d');
  if (!c) throw new Error('Foto gagal disiapkan');
  c.imageSmoothingQuality = 'high';
  c.drawImage(foto, 0, 0, kanvas.width, kanvas.height);
  return jadiJpeg(kanvas, BATAS_UKURAN);
}

/** Hasil di perangkat ini berupa PNG, terlalu besar untuk server, jadi yang dikirim salinan JPEG. */
const siapKirimHasil = async (gambar: Blob): Promise<Blob> =>
  jadiJpeg(await jadiKanvas(gambar), BATAS_UKURAN);

/** Nama yang sudah diketahui, supaya layarnya tidak berkedip saat berpindah. */
const namaDikenal = new Map<string, string>();

export const namaUndangan = (id: string): string | null => namaDikenal.get(id) ?? null;

/** Null bila undangannya dibuat tanpa nama. */
export async function ambilNama(id: string): Promise<string | null> {
  let nama: string | null;
  try {
    nama = bacaNama(await (await ambil(id, 'nama')).text());
  } catch (sebab) {
    if (!(sebab instanceof GagalKirim) || sebab.sebab !== 'habis') throw sebab;
    nama = null;
  }
  if (nama !== null) namaDikenal.set(id, nama);
  return nama;
}

export async function kirimFotoDani(
  id: string,
  kode: string,
  nama: string | null,
  foto: EmpatKanvas,
  onMaju: (nomor: number) => void,
): Promise<void> {
  if (nama !== null) {
    await minta('?berkas=nama', { method: 'PUT', id, kode, isi: new Blob([nama]) });
    namaDikenal.set(id, nama);
  }
  for (const [i, berkas] of FOTO_DANI.entries()) {
    onMaju(i + 1);
    const asal = foto[i];
    if (!asal) throw new RangeError('Foto tidak lengkap');
    await minta(`?berkas=${berkas}`, { method: 'PUT', id, kode, isi: await siapKirim(asal) });
  }
}

export async function ambilFotoDani(id: string): Promise<EmpatKanvas> {
  const satu = async (berkas: Berkas) => jadiKanvas(await ambil(id, berkas));
  return Promise.all([satu('dani-1'), satu('dani-2'), satu('dani-3'), satu('dani-4')]);
}

/**
 * Hasil Nasywa, beserta foto mentahnya bila dipilih begitu. Hasilnya dikirim terakhir, karena
 * itulah yang memberi tahu Dani bahwa semuanya sudah lengkap.
 */
export async function kirimHasil(
  id: string,
  gambar: Blob,
  foto: readonly HTMLCanvasElement[],
  onMaju: (nomor: number) => void,
): Promise<void> {
  for (const [i, asal] of foto.entries()) {
    const berkas = FOTO_TAMU[i];
    if (!berkas) throw new RangeError('Fotonya terlalu banyak');
    onMaju(i + 1);
    await minta(`?berkas=${berkas}`, { method: 'PUT', id, isi: await siapKirim(asal) });
  }
  const salinan = await siapKirimHasil(gambar);
  const jumlah = foto.length > 0 ? `&tamu=${foto.length}` : '';
  await minta(`?berkas=hasil${jumlah}`, { method: 'PUT', id, isi: salinan });
}

async function ada(id: string, berkas: Berkas): Promise<boolean> {
  const isi: unknown = await (await minta(`?berkas=${berkas}&cek`, { id })).json();
  return typeof isi === 'object' && isi !== null && 'ada' in isi && isi.ada === true;
}

export const adaHasil = (id: string): Promise<boolean> => ada(id, 'hasil');
export const adaFotoTamu = (id: string): Promise<boolean> => ada(id, 'tamu-1');

export interface FotoTamu {
  readonly foto: EmpatKanvas;
  readonly tambahan: readonly HTMLCanvasElement[];
}

export async function ambilFotoTamu(id: string): Promise<FotoTamu> {
  const satu = async (berkas: Berkas) => jadiKanvas(await ambil(id, berkas));
  const bilaAda = async (berkas: Berkas) => ((await ada(id, berkas)) ? satu(berkas) : null);
  const [foto, tambahan] = await Promise.all([
    Promise.all([satu('tamu-1'), satu('tamu-2'), satu('tamu-3'), satu('tamu-4')]),
    Promise.all([bilaAda('tamu-5'), bilaAda('tamu-6')]),
  ]);
  return { foto, tambahan: tambahan.filter((t) => t !== null) };
}

export const ambilHasil = (id: string): Promise<Blob> => ambil(id, 'hasil');

export async function hapusUndangan(id: string, kode: string): Promise<void> {
  await minta('', { method: 'DELETE', id, kode });
}
