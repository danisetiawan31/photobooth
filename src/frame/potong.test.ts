import { describe, expect, it } from 'vitest';
import { potongTengah } from './potong';

describe('potongTengah', () => {
  it('memotong sisi kiri dan kanan bila sumber terlalu lebar', () => {
    expect(potongTengah({ w: 1920, h: 1080 }, 1)).toEqual({ x: 420, y: 0, w: 1080, h: 1080 });
  });

  it('memotong atas dan bawah bila sumber terlalu tinggi', () => {
    expect(potongTengah({ w: 1000, h: 2000 }, 2)).toEqual({ x: 0, y: 750, w: 1000, h: 500 });
  });

  it('memakai seluruh sumber bila perbandingannya sama', () => {
    const p = potongTengah({ w: 426, h: 348 }, 426 / 348);
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(0);
    expect(p.w).toBeCloseTo(426);
    expect(p.h).toBeCloseTo(348);
  });

  it('mengecil ke tengah sesuai skala', () => {
    expect(potongTengah({ w: 100, h: 100 }, 1, 0.5)).toEqual({ x: 25, y: 25, w: 50, h: 50 });
  });

  it.each([
    [{ w: 0, h: 100 }, 1],
    [{ w: 100, h: Number.NaN }, 1],
    [{ w: 100, h: 100 }, 0],
  ])('menolak ukuran yang tidak valid', (sumber, rasio) => {
    expect(() => potongTengah(sumber, rasio)).toThrow(RangeError);
  });
});
