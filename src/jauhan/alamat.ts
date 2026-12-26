import { idSah } from '../../shared/undangan';
import { bacaUndangan, tulisUndangan, type UndanganDani } from './ingatan';

/** Kode undangan ada di belakang tanda pagar, jadi tidak ikut tercatat di server mana pun. */
export const alamatUndangan = (asal: string, id: string): string => `${asal}/undangan#${id}`;

const AWALAN_TUNGGU = '#tunggu=';

/** Halaman menunggu punya alamat sendiri, jadi bisa disimpan atau dibuka di perangkat lain. */
export const pagarTunggu = (undangan: UndanganDani): string =>
  AWALAN_TUNGGU + tulisUndangan(undangan);

/** Tautan dari Nasywa untuk Dani, langsung ke halaman yang menunjukkan hasilnya. */
export const alamatHasil = (asal: string, id: string, sekarang: Date): string =>
  `${asal}/${pagarTunggu({ id, dikirim: sekarang })}`;

export function undanganDariPagar(pagar: string, sekarang: Date): UndanganDani | null {
  return pagar.startsWith(AWALAN_TUNGGU)
    ? bacaUndangan(pagar.slice(AWALAN_TUNGGU.length), sekarang)
    : null;
}

export function idDariPagar(pagar: string): string | null {
  const id = pagar.replace(/^#/, '');
  return idSah(id) ? id : null;
}

/** Browser di dalam aplikasi seperti Instagram sering tidak bisa memakai kamera. */
export function dalamAplikasi(agen: string): boolean {
  return /Instagram|FBAN|FBAV|Line\/|TikTok|; wv\)/i.test(agen);
}
