import type { Kotak } from './potong';

export interface TeksFrame {
  readonly isi: string;
  readonly x: number;
  /** Garis dasar huruf, bukan titik tengahnya. */
  readonly y: number;
  readonly huruf: string;
  readonly warna: string;
}

export interface Frame {
  readonly nama: string;
  /** Gambar 1080x1920 dengan empat lubang tembus pandang. */
  readonly gambar: string;
  readonly kotak: readonly [Kotak, Kotak, Kotak, Kotak];
  readonly teks: (tanggal: Date) => readonly TeksFrame[];
}

export const LEBAR_CETAK = 1080;
export const TINGGI_CETAK = 1920;

export function rasioKotak(frame: Frame): number {
  return frame.kotak[0].w / frame.kotak[0].h;
}
