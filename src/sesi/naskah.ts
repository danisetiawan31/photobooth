import type { Empat, EmpatKanvas } from '../cetak/bahan';

/** Siapa yang sedang difoto di HP ini. */
export type Mode =
  | { readonly jenis: 'bareng' }
  | { readonly jenis: 'dani' }
  | { readonly jenis: 'nasywa'; readonly dani: EmpatKanvas };

interface Pose {
  readonly judul: string;
  readonly petunjuk: string;
}

interface Naskah {
  readonly pose: Empat<Pose>;
  readonly izin: { readonly judul: string; readonly saran: string; readonly janji: string };
  /** Tulisan di dalam garis batas. */
  readonly garis: string;
  readonly periksa: { readonly judul: string; readonly lembar: string; readonly lanjut: string };
}

export const NASKAH: Record<Mode['jenis'], Naskah> = {
  bareng: {
    pose: [
      { judul: 'Angkat hati', petunjuk: 'Bikin hati pakai tangan masing-masing.' },
      { judul: 'Pura-pura kaget', petunjuk: 'Dani menunjuk, Nasywa kaget.' },
      { judul: 'Dua jari', petunjuk: 'Klasik, tapi harus ada.' },
      { judul: 'Gaya bebas', petunjuk: 'Yang terakhir terserah kalian.' },
    ],
    izin: {
      judul: 'Duduk yang dekat',
      saran: 'Taruh HP atau laptopnya di depan kalian, lalu nyalakan kameranya.',
      janji: 'Fotonya tetap di perangkat ini, tidak dikirim ke mana pun.',
    },
    garis: 'Pastikan wajah kalian di dalam garis',
    periksa: { judul: 'Bagus semua', lembar: 'Dani & Nasywa', lanjut: 'Pilih framenya' },
  },
  dani: {
    pose: [
      { judul: 'Angkat hatimu', petunjuk: 'Nanti Nasywa mengangkat satu lagi.' },
      { judul: 'Tunjuk ke sebelah', petunjuk: 'Nanti Nasywa pura-pura kaget di sana.' },
      { judul: 'Ulurkan tangan', petunjuk: 'Tahan. Nanti Nasywa menyambutnya.' },
      { judul: 'Gaya bebas', petunjuk: 'Yang terakhir terserah kamu.' },
    ],
    izin: {
      judul: 'Kamu duluan',
      saran: 'Kamu duduk di kiri, kursi kanan untuk Nasywa.',
      janji: 'Fotomu baru dikirim saat kamu mengundang Nasywa, dan dihapus setelah 7 hari.',
    },
    garis: 'Wajahmu di sini',
    periksa: {
      judul: 'Tinggal Nasywa',
      lembar: 'Kursi A2 masih kosong',
      lanjut: 'Undang Nasywa',
    },
  },
  nasywa: {
    pose: [
      { judul: 'Angkat hatimu', petunjuk: 'Aku sudah angkat satu. Giliranmu.' },
      { judul: 'Pura-pura kaget', petunjuk: 'Aku lagi nunjuk kamu.' },
      { judul: 'Ulurkan tangan', petunjuk: 'Tanganku sudah di sana duluan.' },
      { judul: 'Gaya bebas', petunjuk: 'Yang terakhir terserah kamu.' },
    ],
    izin: {
      judul: 'Nah, lengkap',
      saran: 'Tinggal 4 foto. Ikuti poseku, boleh diulang sesukamu.',
      janji: 'Yang dikirim ke Dani hanya gambar jadinya, dan dihapus setelah 7 hari.',
    },
    garis: 'Wajahmu di sini',
    periksa: { judul: 'Nah, ini kita', lembar: 'Dani & Nasywa', lanjut: 'Pilih framenya' },
  },
};
