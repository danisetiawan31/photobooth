import { afterEach, describe, expect, it, vi } from 'vitest';
import { bagikan, bisaBagikan, namaBerkas, perangkatApple } from './bagikan';

const berkas = new File(['x'], 'foto.jpg', { type: 'image/jpeg' });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('menyimpan dan membagikan', () => {
  it('memberi nama berkas dari tanggal dan jam', () => {
    const waktu = new Date(2027, 0, 5, 9, 7);
    const png = new Blob(['x'], { type: 'image/png' });
    expect(namaBerkas(waktu, png)).toBe('photobooth-2027-01-05-0907.png');
    expect(namaBerkas(waktu, berkas)).toBe('photobooth-2027-01-05-0907.jpg');
  });

  it.each([
    ['iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5, true],
    ['iPad yang mengaku Mac', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5, true],
    ['Mac', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0, false],
    ['Android', 'Mozilla/5.0 (Linux; Android 16; Pixel 9)', 5, false],
    ['Windows layar sentuh', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 10, false],
  ])('mengenali %s', (_, agen, sentuh, harapan) => {
    expect(perangkatApple(agen, sentuh)).toBe(harapan);
  });

  it('tahu bila menu berbagi tidak tersedia', () => {
    vi.stubGlobal('navigator', {});
    expect(bisaBagikan(berkas)).toBe(false);
  });

  it('hanya mengirim gambar tanpa teks', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { share, canShare: () => true });
    expect(bisaBagikan(berkas)).toBe(true);
    expect(await bagikan(berkas)).toBe('terkirim');
    expect(share).toHaveBeenCalledWith({ files: [berkas] });
  });

  it.each([
    ['AbortError', 'batal'],
    ['NotAllowedError', 'gagal'],
  ])('%s dianggap %s', async (nama, harapan) => {
    vi.stubGlobal('navigator', {
      share: vi.fn().mockRejectedValue(new DOMException('x', nama)),
    });
    expect(await bagikan(berkas)).toBe(harapan);
  });
});
