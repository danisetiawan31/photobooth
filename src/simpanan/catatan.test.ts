import { describe, expect, it } from 'vitest';
import { bacaCatatan, type Catatan, CATATAN_AWAL, perluLanjut } from './catatan';

const TENGAH: Catatan = {
  ...CATATAN_AWAL,
  langkah: 'pilih',
  mulai: true,
  detik: 10,
  arah: 'belakang',
  adaFoto: true,
  frame: 'panda',
  susunan: { panda: [{ foto: 4 }, { foto: 1 }], struk: [{ foto: 1, milik: 'dani' }] },
  tanggal: 1_798_200_000_000,
};

describe('catatan sesi', () => {
  it('terbaca sama seperti saat ditulis', () => {
    expect(bacaCatatan(JSON.stringify(TENGAH))).toEqual(TENGAH);
  });

  it('isi yang rusak dianggap tidak ada', () => {
    for (const rusak of [null, '', '{', '[]', '3', '"foto"', '{}', '{"langkah":"terbang"}']) {
      expect(bacaCatatan(rusak), String(rusak)).toBeNull();
    }
  });

  it('bagian yang aneh diganti nilai awalnya', () => {
    const aneh = {
      langkah: 'foto',
      detik: 7,
      arah: 'samping',
      adaFoto: 'ya',
      frame: 4,
      tanggal: 'besok',
      id: 1,
      susunan: 3,
    };
    expect(bacaCatatan(JSON.stringify(aneh))).toEqual(CATATAN_AWAL);
  });

  it('susunan yang rusak dibuang tanpa mengganggu susunan frame lain', () => {
    const susunan = {
      struk: [{ foto: 9 }],
      panda: [{ foto: 1, milik: 'orang lain' }],
      malam: 'acak',
      kebun: [{ foto: 2 }],
    };
    const isi = bacaCatatan(JSON.stringify({ ...TENGAH, susunan }));
    expect(isi?.susunan).toEqual({ kebun: [{ foto: 2 }] });
  });
});

describe('melanjutkan sesi', () => {
  it('memuat ulang selalu melanjutkan', () => {
    expect(perluLanjut(CATATAN_AWAL, false)).toBe(true);
    expect(perluLanjut({ ...TENGAH, tersimpan: true }, false)).toBe(true);
    expect(perluLanjut(null, false)).toBe(false);
  });

  it('membuka dari awal hanya melanjutkan foto yang belum disimpan', () => {
    expect(perluLanjut(TENGAH, true)).toBe(true);
    expect(perluLanjut({ ...TENGAH, tersimpan: true }, true)).toBe(false);
    expect(perluLanjut(CATATAN_AWAL, true)).toBe(false);
  });
});
