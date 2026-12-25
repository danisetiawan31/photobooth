import { describe, expect, it } from 'vitest';
import { FRAME } from '../frame/daftar';
import type { Frame } from '../frame/frame';
import { type Bahan, bagianFoto } from './bahan';

const BARENG: Bahan<string> = { jenis: 'bareng', foto: ['b1', 'b2', 'b3', 'b4'] };
const JAUHAN: Bahan<string> = {
  jenis: 'jauhan',
  dani: ['d1', 'd2', 'd3', 'd4'],
  nasywa: ['n1', 'n2', 'n3', 'n4'],
};

describe('isi kotak foto', () => {
  it('foto jauhan mengisi kotak berdampingan tanpa celah, Dani di kiri', () => {
    expect(bagianFoto(BARENG, { pose: 1, w: 400 })).toEqual([{ foto: 'b2', x: 0, w: 400 }]);
    expect(bagianFoto(JAUHAN, { pose: 1, w: 400 })).toEqual([
      { foto: 'd2', x: 0, w: 200 },
      { foto: 'n2', x: 200, w: 200 },
    ]);
  });

  it('setiap frame memuat kedelapan foto', () => {
    for (const f of FRAME.map((f: Frame) => f)) {
      const isi = f.foto.flatMap((k) => bagianFoto(JAUHAN, k).map((b) => b.foto));
      expect(isi.toSorted(), f.nama).toEqual(['d1', 'd2', 'd3', 'd4', 'n1', 'n2', 'n3', 'n4']);
    }
  });
});
