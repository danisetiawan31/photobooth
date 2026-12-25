import { afterEach, describe, expect, it, vi } from 'vitest';
import { bacaMasalah, KameraTidakDidukung, mintaKamera, sambungLagi } from './kamera';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('masalah kamera', () => {
  it.each([
    ['NotAllowedError', 'ditolak'],
    ['NotFoundError', 'tidak-ada'],
    ['NotReadableError', 'dipakai'],
    ['TypeError', 'lain'],
  ])('%s dibaca sebagai %s', (nama, harapan) => {
    expect(bacaMasalah(new DOMException('x', nama))).toBe(harapan);
  });

  it('membaca sebab yang bukan Error', () => {
    expect(bacaMasalah('apa saja')).toBe('lain');
  });

  it('mengenali browser tanpa kamera', async () => {
    vi.stubGlobal('navigator', {});
    await expect(mintaKamera('lebar')).rejects.toBeInstanceOf(KameraTidakDidukung);
    expect(bacaMasalah(new KameraTidakDidukung())).toBe('tidak-didukung');
  });

  it('menyambung lagi bila kamera belum langsung terbaca', async () => {
    vi.useFakeTimers();
    const getUserMedia = vi
      .fn()
      .mockRejectedValueOnce(new DOMException('x', 'NotFoundError'))
      .mockRejectedValueOnce(new DOMException('x', 'NotReadableError'))
      .mockResolvedValue('aliran');
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    const hasil = sambungLagi('lebar');
    await vi.runAllTimersAsync();
    expect(await hasil).toBe('aliran');
  });

  it('tidak memaksa bila izinnya ditolak', async () => {
    const getUserMedia = vi.fn().mockRejectedValue(new DOMException('x', 'NotAllowedError'));
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    await expect(sambungLagi('lebar')).rejects.toThrow();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });

  it('meminta kamera depan tanpa suara', async () => {
    const getUserMedia = vi.fn().mockResolvedValue('aliran');
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    await mintaKamera('lebar');
    expect(getUserMedia).toHaveBeenCalledWith(
      expect.objectContaining({
        audio: false,
        video: expect.objectContaining({ facingMode: 'user' }) as unknown,
      }),
    );
  });
});
