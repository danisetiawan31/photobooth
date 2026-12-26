import { NOMOR_POSE, type NomorPose } from './pose';

export type Detik = 3 | 5 | 10;

const DETIK_BERIKUTNYA: Record<Detik, Detik> = { 3: 5, 5: 10, 10: 3 };

type Empat<T> = readonly [T, T, T, T];

export type Fase =
  | { readonly jenis: 'siap' }
  | { readonly jenis: 'hitung'; readonly sisa: number }
  /** Hitungan habis, foto harus diambil sekarang. */
  | { readonly jenis: 'jepret' }
  /** Foto baru saja diambil dan sedang diperlihatkan. */
  | { readonly jenis: 'dapat' };

/** `F` adalah bentuk fotonya, sehingga urutan sesi bisa diuji tanpa kamera. */
export interface Sesi<F> {
  readonly foto: Empat<F | null>;
  readonly pose: NomorPose;
  readonly terakhir: NomorPose | null;
  readonly detik: Detik;
  readonly fase: Fase;
}

export type Aksi<F> =
  | { readonly jenis: 'mulai' }
  | { readonly jenis: 'detak' }
  | { readonly jenis: 'batal' }
  | { readonly jenis: 'terfoto'; readonly foto: F }
  | { readonly jenis: 'lanjut' }
  | { readonly jenis: 'ulangi'; readonly pose: NomorPose }
  | { readonly jenis: 'ganti-detik' }
  | { readonly jenis: 'dari-awal' };

const SIAP: Fase = { jenis: 'siap' };

export function sesiAwal<F>(detik: Detik = 3): Sesi<F> {
  return { foto: [null, null, null, null], pose: 0, terakhir: null, detik, fase: SIAP };
}

/** Sesi yang dilanjutkan setelah halaman dimuat ulang. */
export function sesiLanjut<F>(foto: Empat<F | null>, detik: Detik): Sesi<F> {
  return { ...sesiAwal(detik), foto, pose: NOMOR_POSE.find((n) => foto[n] === null) ?? 0 };
}

function isi<F>(foto: Empat<F | null>, pose: NomorPose, nilai: F | null): Empat<F | null> {
  const ambil = (n: NomorPose) => (n === pose ? nilai : foto[n]);
  return [ambil(0), ambil(1), ambil(2), ambil(3)];
}

export function jalankanSesi<F>(sesi: Sesi<F>, aksi: Aksi<F>): Sesi<F> {
  const { fase } = sesi;
  switch (aksi.jenis) {
    case 'mulai':
      if (fase.jenis !== 'siap' || sesi.foto[sesi.pose] !== null) return sesi;
      return { ...sesi, fase: { jenis: 'hitung', sisa: sesi.detik } };
    case 'detak':
      if (fase.jenis !== 'hitung') return sesi;
      return {
        ...sesi,
        fase: fase.sisa > 1 ? { jenis: 'hitung', sisa: fase.sisa - 1 } : { jenis: 'jepret' },
      };
    case 'batal':
      if (fase.jenis !== 'hitung' && fase.jenis !== 'jepret') return sesi;
      return { ...sesi, fase: SIAP };
    case 'terfoto':
      if (fase.jenis !== 'jepret') return sesi;
      return {
        ...sesi,
        foto: isi(sesi.foto, sesi.pose, aksi.foto),
        terakhir: sesi.pose,
        fase: { jenis: 'dapat' },
      };
    case 'lanjut':
      if (fase.jenis !== 'dapat') return sesi;
      return {
        ...sesi,
        pose: NOMOR_POSE.find((n) => sesi.foto[n] === null) ?? sesi.pose,
        fase: SIAP,
      };
    case 'ulangi':
      if (sesi.foto[aksi.pose] === null) return sesi;
      return {
        ...sesi,
        foto: isi(sesi.foto, aksi.pose, null),
        pose: aksi.pose,
        terakhir: null,
        fase: SIAP,
      };
    case 'ganti-detik':
      if (fase.jenis !== 'siap') return sesi;
      return { ...sesi, detik: DETIK_BERIKUTNYA[sesi.detik] };
    case 'dari-awal':
      return sesiAwal(sesi.detik);
  }
}

/** Keempat foto bila sesi sudah selesai, atau null bila masih ada yang kosong. */
export function fotoLengkap<F>(sesi: Sesi<F>): Empat<F> | null {
  const [a, b, c, d] = sesi.foto;
  if (sesi.fase.jenis !== 'siap') return null;
  if (a === null || b === null || c === null || d === null) return null;
  return [a, b, c, d];
}
