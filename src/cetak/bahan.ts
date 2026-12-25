import type { LetakFoto } from '../frame/frame';

export type Empat<T> = readonly [T, T, T, T];
export type EmpatKanvas = Empat<HTMLCanvasElement>;

/** Foto yang akan dipasang ke frame. `F` dibuat bebas supaya bisa diuji tanpa browser. */
export type Bahan<F = HTMLCanvasElement> =
  | { readonly jenis: 'bareng'; readonly foto: Empat<F> }
  | { readonly jenis: 'jauhan'; readonly dani: Empat<F>; readonly nasywa: Empat<F> };

export interface BagianFoto<F> {
  readonly foto: F;
  readonly x: number;
  readonly w: number;
}

/** Foto apa saja yang mengisi satu kotak, dan di bagian mana. */
export function bagianFoto<F>(
  bahan: Bahan<F>,
  { pose, w, milik }: Pick<LetakFoto, 'pose' | 'w' | 'milik'>,
): readonly BagianFoto<F>[] {
  if (bahan.jenis === 'bareng') return [{ foto: bahan.foto[pose], x: 0, w }];
  if (milik) return [{ foto: bahan[milik][pose], x: 0, w }];
  return [
    { foto: bahan.dani[pose], x: 0, w: w / 2 },
    { foto: bahan.nasywa[pose], x: w / 2, w: w / 2 },
  ];
}

export function ubahEmpat<A, B>([a, b, c, d]: Empat<A>, ubah: (nilai: A) => B): Empat<B> {
  return [ubah(a), ubah(b), ubah(c), ubah(d)];
}

export function ubahBahan<A, B>(bahan: Bahan<A>, ubah: (foto: A) => B): Bahan<B> {
  if (bahan.jenis === 'bareng') return { jenis: 'bareng', foto: ubahEmpat(bahan.foto, ubah) };
  return {
    jenis: 'jauhan',
    dani: ubahEmpat(bahan.dani, ubah),
    nasywa: ubahEmpat(bahan.nasywa, ubah),
  };
}
