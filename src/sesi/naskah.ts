import type { Empat, EmpatKanvas } from '../cetak/bahan';
import { sebutDia, sebutKamu } from '../nama/nama';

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

/** `nama` adalah nama tamu, atau null bila belum diatur. */
export const naskah = (jenis: Mode['jenis'], nama: string | null): Naskah =>
  SEMUA[jenis](sebutDia(nama), sebutKamu(nama));

const SEMUA: Record<Mode['jenis'], (dia: string, kamu: string) => Naskah> = {
  bareng: (_, kamu) => ({
    pose: [
      { judul: 'Angkat hati', petunjuk: 'Bikin hati pakai tangan masing-masing.' },
      { judul: 'Pura-pura kaget', petunjuk: `Dani menunjuk, ${kamu} kaget.` },
      { judul: 'Dua jari', petunjuk: 'Klasik, tapi harus ada.' },
      { judul: 'Gaya bebas', petunjuk: 'Yang terakhir terserah kalian.' },
    ],
    izin: {
      judul: 'Duduk yang dekat',
      saran: 'Taruh HP atau laptopnya di depan kalian, lalu nyalakan kameranya.',
      janji: 'Fotonya tetap di perangkat ini, tidak dikirim ke mana pun.',
    },
    garis: 'Pastikan wajah kalian di dalam garis',
    periksa: { judul: 'Bagus semua', lembar: `Dani & ${kamu}`, lanjut: 'Pilih framenya' },
  }),
  dani: (dia) => ({
    pose: [
      { judul: 'Angkat hatimu', petunjuk: `Nanti ${dia} mengangkat satu lagi.` },
      { judul: 'Tunjuk ke sebelah', petunjuk: `Nanti ${dia} pura-pura kaget di sana.` },
      { judul: 'Ulurkan tangan', petunjuk: `Tahan. Nanti ${dia} menyambutnya.` },
      { judul: 'Gaya bebas', petunjuk: 'Yang terakhir terserah kamu.' },
    ],
    izin: {
      judul: 'Kamu duluan',
      saran: `Kamu duduk di kiri, kursi kanan untuk ${dia}.`,
      janji: `Fotomu baru dikirim saat kamu mengundang ${dia}, dan dihapus setelah 7 hari.`,
    },
    garis: 'Wajahmu di sini',
    periksa: {
      judul: `Tinggal ${dia}`,
      lembar: 'Kursi A2 masih kosong',
      lanjut: `Undang ${dia}`,
    },
  }),
  nasywa: (_, kamu) => ({
    pose: [
      { judul: 'Angkat hatimu', petunjuk: 'Aku sudah angkat satu. Giliranmu.' },
      { judul: 'Pura-pura kaget', petunjuk: 'Aku lagi nunjuk kamu.' },
      { judul: 'Ulurkan tangan', petunjuk: 'Tanganku sudah di sana duluan.' },
      { judul: 'Gaya bebas', petunjuk: 'Yang terakhir terserah kamu.' },
    ],
    izin: {
      judul: 'Nah, lengkap',
      saran: 'Tinggal 4 foto. Ikuti poseku, boleh diulang sesukamu.',
      janji: 'Nanti kamu yang memilih apa yang dikirim ke Dani. Semuanya dihapus setelah 7 hari.',
    },
    garis: 'Wajahmu di sini',
    periksa: { judul: 'Nah, ini kita', lembar: `Dani & ${kamu}`, lanjut: 'Pilih framenya' },
  }),
};
