import { createHash, timingSafeEqual } from 'node:crypto';
import {
  BATAS_UKURAN,
  type Berkas,
  bacaBerkas,
  berlakuSampai,
  FOTO_TAMU,
  HEADER_KODE,
  HEADER_UNDANGAN,
  idSah,
  MASA_HARI,
  PANJANG_KODE,
  SEMUA_BERKAS,
  tanpaKode,
} from '../shared/undangan.js';
import { bacaNama } from '../shared/nama.js';
import type { Gudang } from './gudang.js';

export interface Perlengkapan {
  readonly gudang: Gudang;
  /** Kode rahasia Dani. Hanya pemegang kode yang bisa membuat dan menghapus undangan. */
  readonly kode: string | undefined;
  readonly sekarang?: () => Date;
}

const jawab = (status: number, isi: BodyInit | null = null, jenis?: string) =>
  new Response(isi, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      ...(jenis === undefined ? {} : { 'Content-Type': jenis }),
    },
  });

const sidik = (teks: string) => createHash('sha256').update(teks).digest();

/**
 * Header hanya menerima huruf ASCII, jadi kodenya dikirim dalam bentuk encodeURIComponent.
 * Dibandingkan lewat sidiknya supaya lamanya jawaban tidak membocorkan isi kode.
 */
function kodeBenar(request: Request, kode: string): boolean {
  return timingSafeEqual(
    sidik(request.headers.get(HEADER_KODE) ?? ''),
    sidik(encodeURIComponent(kode)),
  );
}

const jalur = (id: string, berkas: Berkas) =>
  `undangan/${id}/${berkas}.${berkas === 'nama' ? 'txt' : 'jpg'}`;
const jenisIsi = (berkas: Berkas) =>
  berkas === 'nama' ? 'text/plain; charset=utf-8' : 'image/jpeg';

/** Membaca isi kiriman, tetapi berhenti begitu melewati batas ukuran. */
async function bacaIsi(request: Request): Promise<Uint8Array<ArrayBuffer> | null> {
  if (Number(request.headers.get('content-length')) > BATAS_UKURAN || !request.body) return null;
  const pembaca = request.body.getReader();
  const potongan: Uint8Array[] = [];
  let ukuran = 0;
  for (;;) {
    const { done, value } = await pembaca.read();
    if (done) break;
    ukuran += value.byteLength;
    if (ukuran > BATAS_UKURAN) {
      await pembaca.cancel();
      return null;
    }
    potongan.push(value);
  }
  const isi = new Uint8Array(ukuran);
  let letak = 0;
  for (const p of potongan) {
    isi.set(p, letak);
    letak += p.byteLength;
  }
  return isi;
}

const berupaJpeg = (isi: Uint8Array) => isi[0] === 0xff && isi[1] === 0xd8 && isi[2] === 0xff;

/** Isi yang boleh disimpan, atau null bila bukan foto atau bukan nama. */
function periksaIsi(berkas: Berkas, isi: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> | null {
  if (berkas !== 'nama') return berupaJpeg(isi) ? isi : null;
  const nama = bacaNama(new TextDecoder().decode(isi));
  return nama === null ? null : new TextEncoder().encode(nama);
}

/** Foto tamu yang tidak ikut di kiriman ini, termasuk sisa dari kiriman sebelumnya. */
function fotoTidakIkut(jumlah: string | null): readonly Berkas[] {
  const ikut = /^[1-6]$/.test(jumlah ?? '') ? Number(jumlah) : 0;
  return FOTO_TAMU.slice(ikut);
}

async function proses(request: Request, alat: Perlengkapan, kode: string): Promise<Response> {
  const { gudang, sekarang = () => new Date() } = alat;

  if (request.method === 'POST') return jawab(kodeBenar(request, kode) ? 204 : 401);

  const id = request.headers.get(HEADER_UNDANGAN) ?? '';
  if (!idSah(id)) return jawab(404);

  if (request.method === 'DELETE') {
    if (!kodeBenar(request, kode)) return jawab(401);
    await gudang.hapus(SEMUA_BERKAS.map((b) => jalur(id, b)));
    return jawab(204);
  }

  const cari = new URL(request.url).searchParams;
  const berkas = bacaBerkas(cari.get('berkas'));
  if (!berkas) return jawab(404);
  const masihBerlaku = (diunggah: Date) => sekarang() < berlakuSampai(diunggah);

  if (request.method === 'PUT') {
    if (tanpaKode(berkas)) {
      // Hanya diterima untuk undangan yang benar-benar pernah dibuat Dani.
      const dibuat = await gudang.cek(jalur(id, 'dani-1'));
      if (!dibuat) return jawab(404);
      if (!masihBerlaku(dibuat)) return jawab(410);
    } else if (!kodeBenar(request, kode)) {
      return jawab(401);
    }
    const isi = await bacaIsi(request);
    if (!isi) return jawab(413);
    const layak = periksaIsi(berkas, isi);
    if (!layak) return jawab(415);
    // Hasil selalu dikirim terakhir. Yang memilih "hasilnya saja" tidak boleh meninggalkan fotonya.
    if (berkas === 'hasil') {
      await gudang.hapus(fotoTidakIkut(cari.get('tamu')).map((b) => jalur(id, b)));
    }
    await gudang.simpan(jalur(id, berkas), layak, jenisIsi(berkas), MASA_HARI);
    return jawab(204);
  }

  if (request.method !== 'GET') return jawab(405);

  if (cari.has('cek')) {
    const diunggah = await gudang.cek(jalur(id, berkas));
    const ada = diunggah !== null && masihBerlaku(diunggah);
    return jawab(200, JSON.stringify({ ada }), 'application/json');
  }
  const isi = await gudang.baca(jalur(id, berkas));
  if (!isi) return jawab(404);
  if (!masihBerlaku(isi.diunggah)) return jawab(410);
  return jawab(200, isi.data, jenisIsi(berkas));
}

export async function layani(request: Request, alat: Perlengkapan): Promise<Response> {
  if (alat.kode === undefined || alat.kode.length < PANJANG_KODE) return jawab(503);
  try {
    return await proses(request, alat, alat.kode);
  } catch {
    return jawab(502);
  }
}
