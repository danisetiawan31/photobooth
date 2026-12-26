import { describe, expect, it } from 'vitest';
import { FRAME, frameUntuk } from '../frame/daftar';
import { namaCetak, namaTetap, sebutDia, sebutKamu, singkatan } from './nama';

describe('nama tamu', () => {
  it('hanya terkunci di alamat lama', () => {
    expect(namaTetap('fotbar-nanas-dani.vercel.app')).toBe('Nasywa');
    for (const h of ['umum.localhost', 'contoh.vercel.app', 'x.fotbar-nanas-dani.vercel.app']) {
      expect(namaTetap(h), h).toBeNull();
    }
  });

  it('punya sebutan saat belum diatur', () => {
    expect([sebutDia(null), sebutKamu(null), namaCetak(null)]).toEqual(['dia', 'kamu', 'You']);
    expect([sebutDia('Rani'), sebutKamu('Rani'), namaCetak('Rani')]).toEqual(
      Array.from({ length: 3 }, () => 'Rani'),
    );
  });

  it('menentukan frame yang tampil, dan namanya ikut tertulis', () => {
    const tanggal = new Date(2026, 11, 25);
    expect(frameUntuk('Nasywa')).toHaveLength(FRAME.length);
    for (const nama of ['Rani', 'You']) {
      const frame = frameUntuk(nama);
      expect(frame).toHaveLength(8);
      for (const f of frame) {
        const tulisan = f.teks({ tanggal, nama }).map((t) => t.isi.toLowerCase());
        expect(tulisan.join(' '), f.id).toContain(nama.toLowerCase());
        expect(tulisan.join(' '), f.id).not.toContain('nasywa');
      }
    }
  });

  it('disingkat seperti kode bandara', () => {
    const contoh = { Nasywa: 'NSY', Dani: 'DNI', Rani: 'RNI', Ayu: 'AYU', Maya: 'MYA', You: 'YOU' };
    for (const [nama, kode] of Object.entries(contoh)) expect(singkatan(nama), nama).toBe(kode);
    expect(singkatan('Io')).toBe('IO');
    expect(singkatan('Ayu Dewi')).toBe('AYD');
    expect(singkatan("Nur'aini")).toBe('NRN');
  });
});
