export interface Ukuran {
  readonly w: number;
  readonly h: number;
}

export interface Kotak extends Ukuran {
  readonly x: number;
  readonly y: number;
}

/** Garis batas di layar kamera sedikit lebih kecil dari area bidik, supaya terlihat jelas. */
export const SKALA_GARIS = 0.933;

/**
 * Bagian tengah terbesar dari `sumber` dengan perbandingan lebar:tinggi `rasio`.
 * Dipakai untuk garis batas dan untuk memotong foto, jadi keduanya selalu sama.
 */
export function potongTengah(sumber: Ukuran, rasio: number, skala = 1): Kotak {
  const angka = [sumber.w, sumber.h, rasio, skala];
  if (!angka.every((n) => Number.isFinite(n) && n > 0)) {
    throw new RangeError('Ukuran potongan tidak valid');
  }
  const w = Math.min(sumber.w, sumber.h * rasio) * skala;
  const h = w / rasio;
  return { x: (sumber.w - w) / 2, y: (sumber.h - h) / 2, w, h };
}
