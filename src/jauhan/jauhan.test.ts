import { describe, expect, it } from 'vitest';
import { buatId } from '../../shared/undangan';
import {
  alamatHasil,
  alamatUndangan,
  dalamAplikasi,
  idDariPagar,
  undanganDariPagar,
} from './alamat';
import { bacaUndangan, tulisUndangan } from './ingatan';

const ID = 'AbCdEfGhIjKlMnOpQrSt_-';

describe('alamat undangan', () => {
  it('bisa dibaca kembali dari tautannya', () => {
    const id = buatId();
    expect(idDariPagar(new URL(alamatUndangan('https://contoh.test', id)).hash)).toBe(id);
  });

  it('kabar dari Nasywa membuka undangan yang sama', () => {
    const kini = new Date('2026-12-25T21:30:00+07:00');
    const alamat = new URL(alamatHasil('https://contoh.test', ID, kini));
    expect(alamat.pathname).toBe('/');
    expect(undanganDariPagar(alamat.hash, kini)?.id).toBe(ID);
  });

  it('menolak tautan yang terpotong atau diubah', () => {
    for (const pagar of ['', '#', '#abc', `#${ID}x`, `#${ID.slice(1)}/`]) {
      expect(idDariPagar(pagar), pagar).toBeNull();
    }
  });
});

describe('undangan yang diingat', () => {
  const dikirim = new Date('2026-12-25T21:30:00+07:00');
  const teks = tulisUndangan({ id: ID, dikirim });

  it('dibaca selama masih berlaku', () => {
    expect(bacaUndangan(teks, new Date('2027-01-01T21:29:00+07:00'))).toEqual({ id: ID, dikirim });
    expect(bacaUndangan(teks, new Date('2027-01-01T21:30:00+07:00'))).toBeNull();
  });

  it('isi yang rusak diabaikan', () => {
    for (const rusak of [null, '', ID, `${ID}.besok`, `x.${dikirim.getTime()}`]) {
      expect(bacaUndangan(rusak, dikirim)).toBeNull();
    }
  });
});

it('mengenali browser di dalam aplikasi lain', () => {
  expect(dalamAplikasi('Mozilla/5.0 (iPhone) AppleWebKit Instagram 350.0')).toBe(true);
  expect(dalamAplikasi('Mozilla/5.0 (Linux; Android 15; SM-A5; wv) Chrome/143')).toBe(true);
  expect(dalamAplikasi('Mozilla/5.0 (iPhone) Version/19.0 Mobile Safari/604.1')).toBe(false);
});
