import { useEffect } from 'react';
import { siapkanFrame } from '../cetak/cetak';
import { FRAME } from './daftar';

/** Mengunduh gambar kecil semua frame selagi kalian bergaya. Yang gagal dicoba lagi nanti. */
export function useFrameKecil(mulai: boolean): void {
  useEffect(() => {
    if (!mulai) return;
    for (const f of FRAME) siapkanFrame(f, new Date(), 'kecil').catch(() => undefined);
  }, [mulai]);
}
