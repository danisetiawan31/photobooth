import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  adaKameraLain,
  arahAsli,
  bacaMasalah,
  KameraTidakDidukung,
  mintaKamera,
  sambungLagi,
} from './kamera';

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

  it.each([
    ['depan', 'user'],
    ['belakang', 'environment'],
  ] as const)('meminta kamera %s tanpa suara', async (arah, facingMode) => {
    const getUserMedia = vi.fn().mockResolvedValue('aliran');
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    await mintaKamera('lebar', arah);
    expect(getUserMedia).toHaveBeenCalledWith(
      expect.objectContaining({
        audio: false,
        video: expect.objectContaining({ facingMode }) as unknown,
      }),
    );
  });
});

describe('arah kamera', () => {
  const aliran = (facingMode?: string) => ({
    getVideoTracks: () => [{ getSettings: () => (facingMode === undefined ? {} : { facingMode }) }],
  });
  const perangkat = (...kind: string[]) => {
    const enumerateDevices = vi.fn().mockResolvedValue(kind.map((k) => ({ kind: k })));
    vi.stubGlobal('navigator', { mediaDevices: { enumerateDevices } });
  };

  it('mengikuti kamera yang benar-benar menyala', () => {
    expect(arahAsli(aliran('environment'), 'belakang')).toBe('belakang');
    expect(arahAsli(aliran('user'), 'belakang')).toBe('depan');
    expect(arahAsli(aliran(), 'belakang')).toBe('belakang');
  });

  it('hanya bisa diganti bila ada kamera lain yang punya arah', async () => {
    perangkat('videoinput', 'videoinput', 'audioinput');
    expect(await adaKameraLain(aliran('user'))).toBe(true);
    expect(await adaKameraLain(aliran())).toBe(false);
    perangkat('videoinput', 'audioinput');
    expect(await adaKameraLain(aliran('user'))).toBe(false);
  });
});
