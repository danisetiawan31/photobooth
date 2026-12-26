import { createContext, use } from 'react';
import { bacaNama } from '../../shared/nama';

/** Alamat yang namanya tidak bisa diganti. `localhost` ikut supaya laptop dan test sama. */
const ALAMAT_TETAP = ['fotbar-nanas-dani.vercel.app', 'localhost'];
const NAMA_TETAP = 'Nasywa';

export const namaTetap = (host: string): string | null =>
  ALAMAT_TETAP.includes(host) ? NAMA_TETAP : null;

const KUNCI = 'photobooth-nama';

/** Nama yang berlaku di perangkat ini, atau null bila belum diatur. */
export function namaDiPerangkat(): string | null {
  const tetap = namaTetap(location.hostname);
  if (tetap !== null) return tetap;
  try {
    return bacaNama(localStorage.getItem(KUNCI) ?? '');
  } catch {
    return null;
  }
}

/** False bila perangkat menolak menyimpan, misalnya di mode penyamaran. */
export function ingatNama(nama: string | null): boolean {
  try {
    if (nama === null) localStorage.removeItem(KUNCI);
    else localStorage.setItem(KUNCI, nama);
    return true;
  } catch {
    return false;
  }
}

/** Nama tamu untuk layar yang sedang dibuka. */
export const NamaTamu = createContext<string | null>(null);
export const useNama = (): string | null => use(NamaTamu);

/** Saat membicarakan tamunya kepada Dani. */
export const sebutDia = (nama: string | null): string => nama ?? 'dia';
/** Saat namanya dipasangkan dengan Dani di layar. */
export const sebutKamu = (nama: string | null): string => nama ?? 'kamu';
/** Tulisan di frame berbahasa Inggris. */
export const namaCetak = (nama: string | null): string => nama ?? 'You';

const HURUF_HIDUP = /[AEIOUÀ-ÆÈ-ÏÒ-ÖØ-Ü]/;

/** Tiga huruf seperti kode bandara: huruf awal, huruf mati, lalu huruf terakhir bila kurang. */
export function singkatan(nama: string): string {
  const huruf = Array.from(nama.toUpperCase()).filter((h) => /\p{L}/u.test(h));
  const semua = huruf.map((_, i) => i);
  const utama = semua.filter((i) => i === 0 || !HURUF_HIDUP.test(huruf[i] ?? '')).slice(0, 3);
  const sisa = semua.filter((i) => !utama.includes(i));
  const tambahan = sisa.slice(Math.max(0, sisa.length - (3 - utama.length)));
  return [...utama, ...(utama.length < 3 ? tambahan : [])]
    .sort((a, b) => a - b)
    .map((i) => huruf[i] ?? '')
    .join('');
}
