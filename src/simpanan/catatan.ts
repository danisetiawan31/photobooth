import type { Detik } from '../sesi/sesi';

/** Layar yang sedang dibuka di dalam satu sesi foto. */
const LANGKAH = ['foto', 'pilih', 'hasil', 'kirim', 'undang', 'lihat'] as const;
export type Langkah = (typeof LANGKAH)[number];

/** Hal-hal kecil yang perlu diingat supaya halaman bisa dimuat ulang tanpa berpindah layar. */
export interface Catatan {
  readonly langkah: Langkah;
  /** Kamera sudah pernah menyala. */
  readonly mulai: boolean;
  readonly detik: Detik;
  readonly adaFoto: boolean;
  /** Gambarnya sudah diunduh, dibagikan, atau dikirim. */
  readonly tersimpan: boolean;
  /** Nasywa sudah menekan "Kirim ke Dani". */
  readonly terkirim: boolean;
  /** Hasil dari Nasywa sudah terlihat di halaman Dani. */
  readonly terisi: boolean;
  /** Nasywa sudah menekan "Duduk di sini". */
  readonly duduk: boolean;
  readonly frame: string;
  /** Hari yang tercetak di frame, dalam milidetik. */
  readonly tanggal: number | null;
  /** Undangan yang sedang dikirim. */
  readonly id: string | null;
}

export const CATATAN_AWAL: Catatan = {
  langkah: 'foto',
  mulai: false,
  detik: 3,
  adaFoto: false,
  tersimpan: false,
  terkirim: false,
  terisi: false,
  duduk: false,
  frame: '',
  tanggal: null,
  id: null,
};

/** Isi yang rusak atau dari versi lama dianggap tidak ada. */
export function bacaCatatan(teks: string | null): Catatan | null {
  let isi: unknown;
  try {
    isi = JSON.parse(teks ?? 'null');
  } catch {
    return null;
  }
  if (typeof isi !== 'object' || isi === null) return null;
  const nilai = new Map<string, unknown>(Object.entries(isi));
  const langkah = LANGKAH.find((l) => l === nilai.get('langkah'));
  if (!langkah) return null;
  const benar = (nama: keyof Catatan) => nilai.get(nama) === true;
  const detik = nilai.get('detik');
  const frame = nilai.get('frame');
  const tanggal = nilai.get('tanggal');
  const id = nilai.get('id');
  return {
    langkah,
    mulai: benar('mulai'),
    detik: detik === 5 || detik === 10 ? detik : 3,
    adaFoto: benar('adaFoto'),
    tersimpan: benar('tersimpan'),
    terkirim: benar('terkirim'),
    terisi: benar('terisi'),
    duduk: benar('duduk'),
    frame: typeof frame === 'string' ? frame : '',
    tanggal: typeof tanggal === 'number' ? tanggal : null,
    id: typeof id === 'string' ? id : null,
  };
}

/**
 * Memuat ulang selalu melanjutkan. Membuka alamatnya dari awal berarti mau mulai baru,
 * kecuali masih ada foto yang belum disimpan.
 */
export const perluLanjut = (catatan: Catatan | null, bukaBaru: boolean): boolean =>
  catatan !== null && (!bukaBaru || (catatan.adaFoto && !catatan.tersimpan));
