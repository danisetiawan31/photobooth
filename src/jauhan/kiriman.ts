import { type EmpatKanvas } from '../cetak/bahan';
import { jadiJpeg, jadiKanvas } from '../simpanan/kanvas';
import { bacaNama } from '../../shared/nama';
import {
  ALAMAT_API,
  type Berkas,
  BATAS_UKURAN,
  FOTO_DANI,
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

/** Sisi terpanjang foto yang dikirim. Lebih besar daripada kotak foto di frame mana pun. */
const SISI_KIRIM = 1200;

async function siapKirim(foto: HTMLCanvasElement): Promise<Blob> {
  const skala = Math.min(1, SISI_KIRIM / Math.max(foto.width, foto.height));
  const kanvas = document.createElement('canvas');
  kanvas.width = Math.round(foto.width * skala);
  kanvas.height = Math.round(foto.height * skala);
  const c = kanvas.getContext('2d');
  if (!c) throw new Error('Foto gagal disiapkan');
  c.imageSmoothingQuality = 'high';
  c.drawImage(foto, 0, 0, kanvas.width, kanvas.height);
  const gambar = await jadiJpeg(kanvas, 0.88);
  if (gambar.size > BATAS_UKURAN) throw new Error('Foto gagal disiapkan');
  return gambar;
}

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

export async function kirimHasil(id: string, gambar: Blob): Promise<void> {
  await minta('?berkas=hasil', { method: 'PUT', id, isi: gambar });
}

export async function adaHasil(id: string): Promise<boolean> {
  const isi: unknown = await (await minta('?berkas=hasil&cek', { id })).json();
  return typeof isi === 'object' && isi !== null && 'ada' in isi && isi.ada === true;
}

export const ambilHasil = (id: string): Promise<Blob> => ambil(id, 'hasil');

export async function hapusUndangan(id: string, kode: string): Promise<void> {
  await minta('', { method: 'DELETE', id, kode });
}
