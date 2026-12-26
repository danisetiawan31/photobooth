/** Kesepakatan antara layar dan server untuk foto jauhan. */
export const ALAMAT_API = '/api/undangan';
export const HEADER_UNDANGAN = 'x-undangan';
export const HEADER_KODE = 'x-kode';

export const MASA_HARI = 7;
export const BATAS_UKURAN = 3_000_000;
export const PANJANG_KODE = 8;

export const FOTO_DANI = ['dani-1', 'dani-2', 'dani-3', 'dani-4'] as const;
/** `nama` berisi tulisan, sisanya gambar. */
export const SEMUA_BERKAS = ['nama', ...FOTO_DANI, 'hasil'] as const;
export type Berkas = (typeof SEMUA_BERKAS)[number];

export function bacaBerkas(teks: string | null): Berkas | null {
  return SEMUA_BERKAS.find((b) => b === teks) ?? null;
}

/** 128 bit acak, ditulis dalam 22 huruf yang aman dipakai di alamat web. */
const BENTUK_ID = /^[\w-]{22}$/;

export function idSah(teks: string): boolean {
  return BENTUK_ID.test(teks);
}

export function buatId(): string {
  const acak = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...acak))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

const HARI = 24 * 60 * 60 * 1000;

export function berlakuSampai(dikirim: Date): Date {
  return new Date(dikirim.getTime() + MASA_HARI * HARI);
}
