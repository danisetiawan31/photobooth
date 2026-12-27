import type { IsiKotak } from '../atur/susunan';
import type { Orang } from '../frame/frame';

export type Empat<T> = readonly [T, T, T, T];
export type EmpatKanvas = Empat<HTMLCanvasElement>;

export interface Tambahan<F = HTMLCanvasElement> {
  readonly foto: F;
  /** Kosong bila isinya sudah berdua, yaitu saat foto bareng. */
  readonly milik?: Orang;
}

/** Semua foto yang bisa dipasang ke frame. `F` dibuat bebas supaya bisa diuji tanpa browser. */
export type Bahan<F = HTMLCanvasElement> = (
  | { readonly jenis: 'bareng'; readonly foto: Empat<F> }
  | { readonly jenis: 'jauhan'; readonly dani: Empat<F>; readonly nasywa: Empat<F> }
) & { readonly tambahan: readonly Tambahan<F>[] };

export interface BagianFoto<F> {
  readonly foto: F;
  readonly x: number;
  readonly w: number;
}

/** Foto apa saja yang mengisi satu kotak selebar `w`, dan di bagian mana. */
export function bagianFoto<F>(
  bahan: Bahan<F>,
  { foto: nomor, milik }: IsiKotak,
  w: number,
): readonly BagianFoto<F>[] {
  if (nomor === 4 || nomor === 5) {
    const tambahan = bahan.tambahan[nomor - 4];
    if (!tambahan) throw new RangeError('Foto tambahan tidak ada');
    return [{ foto: tambahan.foto, x: 0, w }];
  }
  if (bahan.jenis === 'bareng') return [{ foto: bahan.foto[nomor], x: 0, w }];
  if (milik) return [{ foto: bahan[milik][nomor], x: 0, w }];
  return [
    { foto: bahan.dani[nomor], x: 0, w: w / 2 },
    { foto: bahan.nasywa[nomor], x: w / 2, w: w / 2 },
  ];
}

export function ubahEmpat<A, B>([a, b, c, d]: Empat<A>, ubah: (nilai: A) => B): Empat<B> {
  return [ubah(a), ubah(b), ubah(c), ubah(d)];
}

export function ubahBahan<A, B>(bahan: Bahan<A>, ubah: (foto: A) => B): Bahan<B> {
  const tambahan = bahan.tambahan.map((t) => ({ ...t, foto: ubah(t.foto) }));
  if (bahan.jenis === 'bareng') {
    return { jenis: 'bareng', foto: ubahEmpat(bahan.foto, ubah), tambahan };
  }
  return {
    jenis: 'jauhan',
    dani: ubahEmpat(bahan.dani, ubah),
    nasywa: ubahEmpat(bahan.nasywa, ubah),
    tambahan,
  };
}
