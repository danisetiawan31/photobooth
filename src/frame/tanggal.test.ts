import { describe, expect, it } from 'vitest';
import { nomorPenerbangan, tanggalFrame } from './tanggal';

describe('teks tanggal di boarding pass', () => {
  it('sama dengan desain untuk 25 Desember 2026', () => {
    const natal = new Date(2026, 11, 25);
    expect(tanggalFrame(natal)).toBe('25 Dec 2026');
    expect(nomorPenerbangan(natal)).toBe('DN 2512');
  });

  it('memberi nol di depan hanya pada nomor penerbangan', () => {
    const awalTahun = new Date(2027, 0, 5);
    expect(tanggalFrame(awalTahun)).toBe('5 Jan 2027');
    expect(nomorPenerbangan(awalTahun)).toBe('DN 0501');
  });

  it('tetap memakai tanggal setempat menjelang tengah malam', () => {
    const malam = new Date(2027, 1, 14, 23, 59, 59);
    expect(tanggalFrame(malam)).toBe('14 Feb 2027');
    expect(nomorPenerbangan(malam)).toBe('DN 1402');
  });

  it('menolak tanggal yang tidak valid', () => {
    const rusak = new Date('bukan tanggal');
    expect(() => tanggalFrame(rusak)).toThrow(RangeError);
    expect(() => nomorPenerbangan(rusak)).toThrow(RangeError);
  });
});
