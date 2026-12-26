import { describe, expect, it } from 'vitest';
import {
  hariTanggal,
  kodeTiket,
  nomorPenerbangan,
  tahun,
  tanggalKamera,
  tanggalPanjang,
  tanggalPendek,
  waktuLagu,
} from './tanggal';

const SEMUA = [
  hariTanggal,
  kodeTiket,
  nomorPenerbangan,
  tahun,
  tanggalKamera,
  tanggalPanjang,
  tanggalPendek,
  waktuLagu,
];

describe('tanggal di frame', () => {
  it('sama dengan desain untuk 25 Desember 2026', () => {
    const natal = new Date(2026, 11, 25);
    expect(tanggalPanjang(natal)).toBe('25 December 2026');
    expect(tanggalPendek(natal)).toBe('25 Dec 2026');
    expect(hariTanggal(natal)).toBe('Friday, 25 Dec');
    expect(tahun(natal)).toBe('2026');
    expect(nomorPenerbangan(natal, 'Nasywa')).toBe('DN 2512');
    expect(waktuLagu(natal)).toEqual(['25:12', '20:26']);
    expect(kodeTiket(natal, 'Nasywa')).toBe('D A N I 2 5 1 2 2 0 2 6 N A S Y W A');
    expect(tanggalKamera(natal)).toBe("'26 12 25");
  });

  it('kode mengikuti nama', () => {
    const natal = new Date(2026, 11, 25);
    expect(nomorPenerbangan(natal, 'Rani')).toBe('DR 2512');
    expect(kodeTiket(natal, 'Ayu Dewi')).toBe('D A N I 2 5 1 2 2 0 2 6 A Y U D E W I');
  });

  it('memberi nol di depan hanya pada kode', () => {
    const awalTahun = new Date(2027, 0, 5);
    expect(tanggalPendek(awalTahun)).toBe('5 Jan 2027');
    expect(hariTanggal(awalTahun)).toBe('Tuesday, 5 Jan');
    expect(nomorPenerbangan(awalTahun, 'Nasywa')).toBe('DN 0501');
    expect(waktuLagu(awalTahun)).toEqual(['05:01', '20:27']);
    expect(tanggalKamera(awalTahun)).toBe("'27 01 05");
  });

  it('tetap memakai tanggal setempat menjelang tengah malam', () => {
    const malam = new Date(2027, 1, 14, 23, 59, 59);
    expect(tanggalPendek(malam)).toBe('14 Feb 2027');
    expect(nomorPenerbangan(malam, 'Nasywa')).toBe('DN 1402');
  });

  it('menolak tanggal yang tidak valid', () => {
    const rusak = new Date('bukan tanggal');
    for (const buat of SEMUA) expect(() => buat(rusak, 'Nasywa')).toThrow(RangeError);
  });
});
