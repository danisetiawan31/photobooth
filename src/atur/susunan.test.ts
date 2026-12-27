import { describe, expect, it } from 'vitest';
import { FRAME } from '../frame/daftar';
import type { Frame, Orang } from '../frame/frame';
import {
  type Aturan,
  gantiOrang,
  halangan,
  type IsiKotak,
  kotakFrame,
  NOMOR_FOTO,
  type NomorFoto,
  pasang,
  type Susunan,
  susunanAwal,
  susunanSah,
} from './susunan';

const D = (foto: NomorFoto): IsiKotak => ({ foto, milik: 'dani' });
const N = (foto: NomorFoto): IsiKotak => ({ foto, milik: 'nasywa' });
const B = (foto: NomorFoto): IsiKotak => ({ foto });

const SEMUA: readonly Frame[] = FRAME;
function aturan(
  id: string,
  jenis: Aturan['jenis'] = 'jauhan',
  tambahan: Aturan['tambahan'] = [],
): Aturan {
  const frame = SEMUA.find((f) => f.id === id);
  if (!frame) throw new Error(`Frame ${id} tidak ada`);
  return { frame, jenis, tambahan };
}

/** Beberapa ketukan berurutan, masing-masing kotak lalu fotonya. */
const ketuk = (a: Aturan, ...langkah: readonly (readonly [number, IsiKotak])[]): Susunan =>
  langkah.reduce((s, [kotak, isi]) => pasang(a, s, kotak, isi), susunanAwal(a));

describe('susunan awal', () => {
  it('foto bareng selalu berisi foto berdua', () => {
    expect(susunanAwal(aturan('struk', 'bareng'))).toEqual([B(0), B(1), B(2), B(3)]);
    expect(susunanAwal(aturan('teater', 'bareng')).every((s) => s.milik === undefined)).toBe(true);
  });

  it('selalu objek yang sama', () => {
    expect(susunanAwal(aturan('panda'))).toBe(susunanAwal(aturan('panda')));
    expect(susunanAwal(aturan('panda'))).not.toBe(susunanAwal(aturan('panda', 'bareng')));
  });

  it.each(SEMUA.map((f) => [f.id, f] as const))('%s: sah dan semua kotaknya bernama', (id, f) => {
    for (const jenis of ['bareng', 'jauhan'] as const) {
      expect(susunanSah(aturan(id, jenis), susunanAwal(aturan(id, jenis))), jenis).toBe(true);
    }
    expect(f.kotak).toHaveLength(f.foto.length);
    expect(new Set(f.kotak).size).toBe(f.kotak.length);
  });
});

describe('memasang foto', () => {
  it('foto yang sudah dipakai bertukar tempat', () => {
    expect(ketuk(aturan('struk'), [2, D(1)])).toEqual([B(0), N(1), D(1), N(3)]);
    expect(ketuk(aturan('panda'), [2, B(0)])).toEqual([B(2), B(1), B(0), B(3)]);
  });

  it('foto berdua tidak bertukar dengan foto satu orang', () => {
    expect(ketuk(aturan('struk'), [0, B(1)])).toEqual([B(1), D(1), N(1), N(3)]);
  });

  it('mengganti setengah hati ikut mengganti pasangannya', () => {
    expect(ketuk(aturan('boarding'), [0, D(3)])).toEqual([D(3), N(3), D(2), N(2)]);
  });

  it('setengah hati datang berdua, dan isi lamanya pindah ke tempat hati', () => {
    expect(ketuk(aturan('boarding'), [3, N(0)])).toEqual([D(2), N(2), D(0), N(0)]);
    expect(ketuk(aturan('boarding'), [0, D(3)], [2, D(0)])).toEqual([D(3), N(3), D(0), N(0)]);
  });

  it('menukar hati dengan foto yang sudah dipakai memindahkan hatinya', () => {
    expect(ketuk(aturan('boarding'), [1, N(2)])).toEqual([D(2), N(2), D(0), N(0)]);
    expect(ketuk(aturan('boarding'), [1, D(2)])).toEqual([N(2), D(2), D(0), N(0)]);
  });

  it('kotak tanpa pasangan tidak menerima setengah hati', () => {
    const a = aturan('laba');
    expect(halangan(a, 0, D(0))).toBe('hati');
    expect(pasang(a, susunanAwal(a), 0, D(0))).toBe(susunanAwal(a));
  });

  it('foto tambahan hanya untuk pemiliknya, dan tidak bisa mengisi kotak berdua', () => {
    const a = aturan('struk', 'jauhan', ['nasywa']);
    expect(halangan(a, 1, D(4))).toBe('milik-lain');
    expect(halangan(a, 0, B(4))).toBe('milik-lain');
    expect(ketuk(a, [2, N(4)])).toEqual([B(0), D(1), N(4), N(3)]);
  });

  it('foto tambahan saat bareng bisa mengisi kotak mana pun', () => {
    const a = aturan('struk', 'bareng', [undefined]);
    expect(ketuk(a, [0, B(4)])).toEqual([B(4), B(1), B(2), B(3)]);
  });

  it('kotaknya lebih banyak daripada fotonya, jadi foto lain tidak ikut berubah', () => {
    const s = ketuk(aturan('teater', 'bareng'), [0, B(1)]);
    expect(s.map((k) => k.foto)).toEqual([1, 1, 2, 3, 0, 1, 2, 3]);
  });
});

describe('mengganti orang', () => {
  it('memakai pose yang sama bila bisa', () => {
    const a = aturan('laba');
    expect(gantiOrang(a, susunanAwal(a), 0, 'nasywa')).toEqual([N(1), D(1), D(3), N(3)]);
  });

  it('setengah hati berganti ke pose lain', () => {
    const a = aturan('boarding');
    expect(gantiOrang(a, susunanAwal(a), 0, 'nasywa')).toEqual([N(1), D(1), D(2), N(2)]);
  });

  it('kotak berdua tidak punya orang untuk diganti', () => {
    const a = aturan('struk');
    expect(gantiOrang(a, susunanAwal(a), 0, 'dani')).toBe(susunanAwal(a));
  });
});

describe('apa pun yang diketuk', () => {
  // Acak yang selalu sama, supaya kegagalannya bisa diulang.
  const acak = (benih: number) => () => {
    benih = (benih * 1_103_515_245 + 12_345) % 2_147_483_648;
    return benih / 2_147_483_648;
  };
  const ORANG: readonly Orang[] = ['dani', 'nasywa'];

  it.each(SEMUA.map((f) => f.id))('%s: susunannya tetap sah dan tidak ada yang kembar', (id) => {
    const a = aturan(id, 'jauhan', ['nasywa', 'dani']);
    const angka = acak(7);
    let s = susunanAwal(a);
    for (let n = 0; n < 400; n++) {
      const kotak = Math.floor(angka() * s.length);
      const isi = s[kotak];
      if (!isi) throw new Error('Kotak tidak ada');
      if (isi.milik && angka() < 0.3) {
        s = gantiOrang(a, s, kotak, ORANG[Math.floor(angka() * 2)] ?? 'dani');
      } else {
        s = pasang(a, s, kotak, { ...isi, foto: NOMOR_FOTO[Math.floor(angka() * 6)] ?? 0 });
      }
      expect(susunanSah(a, s), JSON.stringify(s)).toBe(true);
      const isiKotak = s.map((k) => `${k.milik ?? ''}${String(k.foto)}`);
      expect(new Set(isiKotak).size, isiKotak.join()).toBe(s.length);
      expect(s).toHaveLength(kotakFrame(a).length);
    }
  });
});

describe('susunan yang diingat', () => {
  it('ditolak bila tidak cocok lagi dengan frame atau fotonya', () => {
    const a = aturan('boarding', 'jauhan', ['nasywa']);
    expect(susunanSah(a, [D(3), N(4), D(2), N(2)])).toBe(true);
    for (const rusak of [
      [],
      [D(3), N(3), D(2)],
      [D(0), N(3), D(2), N(2)],
      [N(0), D(0), D(2), N(2)],
      [D(0), D(2), N(0), N(2)],
      [D(4), N(3), D(2), N(2)],
      [D(3), N(5), D(2), N(2)],
      [B(0), N(3), D(2), N(2)],
    ]) {
      expect(susunanSah(a, rusak), JSON.stringify(rusak)).toBe(false);
    }
  });
});
