import type { NomorPose } from '../sesi/pose';
import type { Ukuran } from './potong';

/** Urutan a, b, c, d, e, f seperti di Canvas: skala, miring, dan geser. */
export type Matriks = readonly [number, number, number, number, number, number];

export type Orang = 'dani' | 'nasywa';

export interface LetakFoto extends Ukuran {
  readonly pose: NomorPose;
  /** Diisi bila kotak ini milik satu orang di foto jauhan. Selain itu, kotaknya dibagi dua. */
  readonly milik?: Orang;
  /** Kotaknya terlalu melebar untuk satu orang, jadi tidak ikut mengecilkan garis batas kamera. */
  readonly diLuarGaris?: true;
  readonly m: Matriks;
}

/** Cahaya atau bayangan di belakang tulisan, dengan ukuran seperti text-shadow di CSS. */
export interface Bayangan {
  readonly x: number;
  readonly y: number;
  readonly kabur: number;
  readonly warna: string;
}

export interface LetakTeks {
  readonly rata: 'kiri' | 'tengah' | 'kanan';
  /** Lebar tempat tulisan. Tulisan yang lebih panjang dikecilkan. */
  readonly lebar: number;
  /** Batas lebar tulisan bila lebih sempit atau lebih lega dari biasanya. */
  readonly muat?: number;
  /** Tebal garis tepi huruf. */
  readonly garis?: number;
  /** Yang pertama tergambar paling atas. */
  readonly bayangan?: readonly Bayangan[];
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
  readonly hati?: LetakHiasan;
}

/** Letak hiasan dihitung dari ujung kanan tulisan, di garis dasarnya. */
export interface LetakHiasan extends Ukuran {
  readonly x: number;
  readonly y: number;
}

/** Yang ditulis web di atas gambar frame. */
export interface Isian {
  readonly tanggal: Date;
  /** Nama tamu, atau penggantinya bila belum diatur. */
  readonly nama: string;
}

export interface TeksFrame {
  readonly isi: string;
  readonly letak: LetakTeks;
  /** Hiasan yang ikut bergeser mengikuti panjang tulisan. */
  readonly hiasan?: LetakHiasan & { readonly gambar: string };
}

export type JenisFrame = 'keren' | 'musik' | 'lucu';

export interface Frame {
  readonly id: string;
  readonly nama: string;
  readonly rasa: string;
  readonly jenis: JenisFrame;
  /** Gambar 1620x2880 dengan lubang tembus pandang di tempat foto. */
  readonly gambar: string;
  /** Gambar yang sama berukuran 360x640 untuk layar pilih frame. */
  readonly kecil: string;
  readonly foto: readonly LetakFoto[];
  /** Nama tiap kotak di layar, menurut urutan yang sama dengan `foto`. */
  readonly kotak: readonly string[];
  /** Kotak yang bersebelahan, tempat dua setengah hati bertemu. Kotak Dani ditulis lebih dulu. */
  readonly pasangan?: readonly (readonly [number, number])[];
  /** Dipakai saat foto jauhan bila isi kotaknya berbeda dari foto bareng. */
  readonly fotoJauhan?: readonly LetakFoto[];
  readonly teks: (isian: Isian) => readonly TeksFrame[];
  /** Tanggal berupa angka digital seperti di layar kamera lama. */
  readonly digital?: { readonly isi: (tanggal: Date) => string; readonly m: Matriks };
  readonly hitamPutih?: boolean;
  /** Namanya bagian dari gambar, jadi hanya tampil untuk nama itu. */
  readonly hanya?: string;
  /** Desainnya sudah punya pemisah di tengah foto, misalnya kusen jendela. */
  readonly berpemisah?: boolean;
}

/** Ukuran desain. Semua letak foto dan tulisan dihitung di ukuran ini. */
export const LEBAR_CETAK = 1080;
export const TINGGI_CETAK = 1920;
/** Hasilnya dicetak lebih besar daripada desainnya, supaya detail foto tidak terbuang. */
export const SKALA_CETAK = 1.5;
