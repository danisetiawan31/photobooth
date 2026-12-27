import { describe, expect, it } from 'vitest';
import { susunanAwal } from '../atur/susunan';
import { FRAME } from '../frame/daftar';
import type { Frame } from '../frame/frame';
import { type Bahan, bagianFoto } from './bahan';

const BARENG: Bahan<string> = {
  jenis: 'bareng',
  foto: ['b1', 'b2', 'b3', 'b4'],
  tambahan: [{ foto: 'b5' }],
};
const JAUHAN: Bahan<string> = {
  jenis: 'jauhan',
  dani: ['d1', 'd2', 'd3', 'd4'],
  nasywa: ['n1', 'n2', 'n3', 'n4'],
  tambahan: [{ foto: 'n5', milik: 'nasywa' }],
};

describe('isi kotak foto', () => {
  it('foto jauhan mengisi kotak berdampingan tanpa celah, Dani di kiri', () => {
    expect(bagianFoto(BARENG, { foto: 1 }, 400)).toEqual([{ foto: 'b2', x: 0, w: 400 }]);
    expect(bagianFoto(JAUHAN, { foto: 1 }, 400)).toEqual([
      { foto: 'd2', x: 0, w: 200 },
      { foto: 'n2', x: 200, w: 200 },
    ]);
  });

  it('kotak satu orang dan foto tambahan memenuhi kotaknya', () => {
    expect(bagianFoto(JAUHAN, { foto: 3, milik: 'dani' }, 400)).toEqual([
      { foto: 'd4', x: 0, w: 400 },
    ]);
    expect(bagianFoto(JAUHAN, { foto: 4, milik: 'nasywa' }, 400)).toEqual([
      { foto: 'n5', x: 0, w: 400 },
    ]);
    expect(bagianFoto(BARENG, { foto: 4 }, 400)).toEqual([{ foto: 'b5', x: 0, w: 400 }]);
    expect(() => bagianFoto(BARENG, { foto: 5 }, 400)).toThrow(RangeError);
  });

  it('foto bareng memuat keempat foto di setiap frame', () => {
    for (const frame of FRAME.map((f: Frame) => f)) {
      const isi = susunanAwal({ frame, jenis: 'bareng' }).flatMap((k) =>
        bagianFoto(BARENG, k, 400).map((b) => b.foto),
      );
      expect([...new Set(isi)].sort(), frame.nama).toEqual(['b1', 'b2', 'b3', 'b4']);
    }
  });
});
