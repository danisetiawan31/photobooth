import type { NomorPose } from '../sesi/pose';
import type { Ukuran } from './potong';

/** Urutan a, b, c, d, e, f seperti di Canvas: skala, miring, dan geser. */
export type Matriks = readonly [number, number, number, number, number, number];

export type Orang = 'dani' | 'nasywa';

export interface LetakFoto extends Ukuran {
  readonly pose: NomorPose;
  /** Diisi bila kotak ini milik satu orang di foto jauhan. Selain itu, kotaknya dibagi dua. */
  readonly milik?: Orang;
  readonly m: Matriks;
}

export interface LetakTeks {
  readonly rata: 'kiri' | 'tengah' | 'kanan';
  /** Lebar tempat tulisan. Tulisan yang lebih panjang dikecilkan. */
  readonly lebar: number;
  /** Garis dasar huruf, bukan titik tengahnya. */
  readonly dasar: number;
  readonly jarak: number;
  readonly huruf: string;
  readonly warna: string;
  readonly m: Matriks;
}

export interface LetakFrame {
  readonly foto: readonly LetakFoto[];
  readonly teks: Readonly<Record<string, readonly LetakTeks[]>>;
}

export interface TeksFrame {
  readonly isi: string;
  readonly letak: LetakTeks;
}

export type JenisFrame = 'keren' | 'musik' | 'lucu';

export interface Frame {
  readonly id: string;
  readonly nama: string;
  readonly rasa: string;
  readonly jenis: JenisFrame;
  /** Gambar 1080x1920 dengan lubang tembus pandang di tempat foto. */
  readonly gambar: string;
  /** Gambar yang sama berukuran 360x640 untuk layar pilih frame. */
  readonly kecil: string;
  readonly foto: readonly LetakFoto[];
  readonly teks: (tanggal: Date) => readonly TeksFrame[];
  /** Tanggal berupa angka digital seperti di layar kamera lama. */
  readonly digital?: { readonly isi: (tanggal: Date) => string; readonly m: Matriks };
  readonly hitamPutih?: boolean;
  /** Desainnya sudah punya pemisah di tengah foto, misalnya kusen jendela. */
  readonly berpemisah?: boolean;
}

export const LEBAR_CETAK = 1080;
export const TINGGI_CETAK = 1920;
