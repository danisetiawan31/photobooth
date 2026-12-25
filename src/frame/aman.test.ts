import { describe, expect, it } from 'vitest';
import { amanSeorang, rasioSeorang } from './aman';
import { RASIO_PARUH, RASIO_SEORANG } from './daftar';
import { potongTengah, SKALA_GARIS } from './potong';

describe('garis batas untuk satu orang', () => {
  it.each([9 / 16, 3 / 4, 4 / 3, 16 / 9])('termuat di semua frame, kamera %f', (kamera) => {
    const foto = { w: rasioSeorang(kamera), h: 1 };
    const terlihat = potongTengah(foto, RASIO_PARUH);
    const { w, h } = amanSeorang(kamera);
    expect(w).toBeLessThanOrEqual(1);
    expect(h).toBeLessThanOrEqual(1);
    for (const r of RASIO_SEORANG) {
      const p = potongTengah(foto, r, SKALA_GARIS);
      expect(w * terlihat.w).toBeLessThanOrEqual(p.w + 1e-9);
      expect(h * terlihat.h).toBeLessThanOrEqual(p.h + 1e-9);
    }
  });

  it('kamera 3:4 menyisakan ruang yang cukup untuk satu wajah', () => {
    const { w, h } = amanSeorang(3 / 4);
    expect(w).toBeGreaterThan(0.9);
    expect(h).toBeGreaterThan(0.45);
  });
});
