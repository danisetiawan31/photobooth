import { useEffect } from 'react';
import { siapkanFrame } from '../cetak/cetak';
import type { Frame, Isian } from './frame';

/** Mengunduh gambar kecil semua frame selagi kalian bergaya. Yang gagal dicoba lagi nanti. */
export function useFrameKecil(mulai: boolean, semua: readonly Frame[], isian: Isian): void {
  useEffect(() => {
    if (!mulai) return;
    for (const f of semua) siapkanFrame(f, isian, 'kecil').catch(() => undefined);
  }, [mulai, semua, isian]);
}
