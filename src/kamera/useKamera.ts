import { useCallback, useEffect, useRef, useState } from 'react';
import {
  bacaMasalah,
  type BentukKamera,
  type MasalahKamera,
  mintaKamera,
  sambungLagi,
} from './kamera';

export type StatusKamera =
  | { readonly jenis: 'mati' }
  | { readonly jenis: 'menyala' }
  | { readonly jenis: 'hidup'; readonly aliran: MediaStream }
  | { readonly jenis: 'gagal'; readonly masalah: MasalahKamera };

export interface Kamera {
  readonly status: StatusKamera;
  readonly nyalakan: () => Promise<void>;
  readonly matikan: () => void;
  /** Kamera menyala tanpa gambar: dinyalakan ulang sekali, lalu dianggap gagal. */
  readonly macet: () => void;
}

const MATI: StatusKamera = { jenis: 'mati' };

function hentikan(aliran: MediaStream | null) {
  aliran?.getTracks().forEach((t) => {
    t.stop();
  });
}

export function useKamera(bentuk: BentukKamera): Kamera {
  const [status, setStatus] = useState<StatusKamera>(MATI);
  const aktif = useRef<MediaStream | null>(null);
  // Permintaan lama yang baru dijawab setelah ada permintaan lain harus diabaikan.
  const nomor = useRef(0);
  const sudahDiulang = useRef(false);

  const lepas = useCallback((berikutnya: StatusKamera) => {
    nomor.current += 1;
    hentikan(aktif.current);
    aktif.current = null;
    setStatus(berikutnya);
    return nomor.current;
  }, []);

  const matikan = useCallback(() => {
    lepas(MATI);
  }, [lepas]);

  const minta = useCallback(
    async (cara: () => Promise<MediaStream>) => {
      const ini = lepas({ jenis: 'menyala' });
      try {
        const aliran = await cara();
        if (ini !== nomor.current) {
          hentikan(aliran);
          return;
        }
        aktif.current = aliran;
        setStatus({ jenis: 'hidup', aliran });
      } catch (sebab) {
        if (ini === nomor.current) setStatus({ jenis: 'gagal', masalah: bacaMasalah(sebab) });
      }
    },
    [lepas],
  );

  const nyalakan = useCallback(() => {
    sudahDiulang.current = false;
    return minta(() => mintaKamera(bentuk));
  }, [minta, bentuk]);

  const macet = useCallback(() => {
    if (sudahDiulang.current) {
      lepas({ jenis: 'gagal', masalah: 'lain' });
      return;
    }
    sudahDiulang.current = true;
    void minta(() => mintaKamera(bentuk));
  }, [lepas, minta, bentuk]);

  // Telepon masuk atau pindah aplikasi bisa mematikan kamera. Nyalakan lagi saat kembali.
  useEffect(() => {
    if (status.jenis !== 'hidup') return;
    const jalur = status.aliran.getVideoTracks();
    const periksa = () => {
      if (document.visibilityState !== 'visible') return;
      if (jalur.some((t) => t.readyState === 'ended')) {
        sudahDiulang.current = false;
        void minta(() => sambungLagi(bentuk));
      }
    };
    document.addEventListener('visibilitychange', periksa);
    jalur.forEach((t) => {
      t.addEventListener('ended', periksa);
    });
    return () => {
      document.removeEventListener('visibilitychange', periksa);
      jalur.forEach((t) => {
        t.removeEventListener('ended', periksa);
      });
    };
  }, [status, minta, bentuk]);

  useEffect(
    () => () => {
      nomor.current += 1;
      hentikan(aktif.current);
      aktif.current = null;
    },
    [],
  );

  return { status, nyalakan, matikan, macet };
}
