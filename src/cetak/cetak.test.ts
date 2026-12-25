import { describe, expect, it } from 'vitest';
import { garisDigital } from './digital';
import { hitamPutihHangat } from './nada';

describe('angka digital', () => {
  it('berakhir di titik kanan yang sama untuk semua tanggal', () => {
    for (const teks of ["'26 12 25", "'27 01 05", "'30 11 11"]) {
      const kanan = Math.max(...garisDigital(teks).flatMap(([x1, , x2]) => [x1, x2]));
      expect(kanan).toBe(-1);
    }
  });

  it('menolak huruf yang tidak dikenal', () => {
    expect(() => garisDigital('25 Dec')).toThrow(RangeError);
  });
});

describe('hitam putih hangat', () => {
  it('menghilangkan warna, menjaga urutan terang, dan tidak mengubah tembus pandang', () => {
    const piksel = new Uint8ClampedArray([
      0, 0, 0, 255, 200, 30, 30, 128, 30, 200, 30, 255, 255, 255, 255, 255,
    ]);
    hitamPutihHangat(piksel);
    const merah = [0, 4, 8, 12].map((i) => piksel[i] ?? -1);
    expect(merah).toEqual([...merah].sort((a, b) => a - b));
    expect([...piksel.slice(0, 4)]).toEqual([26, 22, 19, 255]);
    expect([...piksel.slice(12)]).toEqual([250, 245, 235, 255]);
    expect(piksel[7]).toBe(128);
    const [r = 0, , b = 0] = piksel.slice(4);
    expect(r - b).toBeGreaterThan(0);
    expect(r - b).toBeLessThan(20);
  });
});
