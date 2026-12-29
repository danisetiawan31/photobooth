import { useCallback, useEffect, useRef, useState } from 'react';
import type { Simpanan } from '../simpanan/simpanan';
import {
  adaKameraLain,
  arahAsli,
  type ArahKamera,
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
  readonly arah: ArahKamera;
  /** Perangkat ini punya kamera depan dan belakang. */
  readonly bisaGanti: boolean;
  readonly gantiArah: () => void;
  /** Kamera belakang baru saja tidak mau menyala, jadi kembali ke depan. */
  readonly gagalGanti: boolean;
  readonly nyalakan: () => Promise<void>;
  readonly matikan: () => void;
  /** Kamera menyala tanpa gambar: dinyalakan ulang sekali, lalu dianggap gagal. */
  readonly macet: () => void;
}

const MATI: StatusKamera = { jenis: 'mati' };
const LAMA_PESAN = 5000;

function hentikan(aliran: MediaStream | null) {
  aliran?.getTracks().forEach((t) => {
    t.stop();
  });
}

export function useKamera(
  bentuk: BentukKamera,
  { awal, catat }: Pick<Simpanan, 'awal' | 'catat'>,
): Kamera {
  const [status, setStatus] = useState<StatusKamera>(MATI);
  const [arah, setArah] = useState(awal.catatan.arah);
  // Dibaca lewat ref supaya fungsi di bawah tidak berganti dan memicu kamera menyala dua kali.
  const arahKini = useRef(arah);
  const [bisaGanti, setBisaGanti] = useState(false);
  const [gagalGanti, setGagalGanti] = useState(false);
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
    async (diminta: ArahKamera, cara: typeof mintaKamera = mintaKamera) => {
      // Di iPhone, kamera lama harus dimatikan dulu sebelum yang lain bisa menyala.
      const ini = lepas({ jenis: 'menyala' });
      const nyala = async (tujuan: ArahKamera) => {
        const aliran = await cara(bentuk, tujuan);
        if (ini !== nomor.current) {
          hentikan(aliran);
          return;
        }
        const asli = arahAsli(aliran, tujuan);
        aktif.current = aliran;
        arahKini.current = asli;
        setArah(asli);
        setGagalGanti(diminta === 'belakang' && asli === 'depan');
        setStatus({ jenis: 'hidup', aliran });
        catat({ arah: asli });
        if (await adaKameraLain(aliran)) setBisaGanti(true);
      };
      try {
        try {
          await nyala(diminta);
        } catch (sebab) {
          if (diminta === 'depan' || bacaMasalah(sebab) === 'ditolak') throw sebab;
          if (ini === nomor.current) await nyala('depan');
        }
      } catch (sebab) {
        if (ini === nomor.current) setStatus({ jenis: 'gagal', masalah: bacaMasalah(sebab) });
      }
    },
    [lepas, bentuk, catat],
  );

  const nyalakan = useCallback(() => {
    sudahDiulang.current = false;
    return minta(arahKini.current);
  }, [minta]);

  const gantiArah = useCallback(() => {
    sudahDiulang.current = false;
    void minta(arahKini.current === 'depan' ? 'belakang' : 'depan');
  }, [minta]);

  const macet = useCallback(() => {
    if (!sudahDiulang.current) {
      sudahDiulang.current = true;
      void minta(arahKini.current);
      return;
    }
    if (arahKini.current === 'depan') {
      lepas({ jenis: 'gagal', masalah: 'lain' });
      return;
    }
    sudahDiulang.current = false;
    void minta('depan').then(() => {
      setGagalGanti(true);
    });
  }, [lepas, minta]);

  useEffect(() => {
    if (!gagalGanti) return;
    const batas = setTimeout(() => {
      setGagalGanti(false);
    }, LAMA_PESAN);
    return () => {
      clearTimeout(batas);
    };
  }, [gagalGanti]);

  // Telepon masuk atau pindah aplikasi bisa mematikan kamera. Nyalakan lagi saat kembali.
  useEffect(() => {
    if (status.jenis !== 'hidup') return;
    const jalur = status.aliran.getVideoTracks();
    const periksa = () => {
      if (document.visibilityState !== 'visible') return;
      if (jalur.some((t) => t.readyState === 'ended')) {
        sudahDiulang.current = false;
        void minta(arahKini.current, sambungLagi);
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
  }, [status, minta]);

  useEffect(
    () => () => {
      nomor.current += 1;
      hentikan(aktif.current);
      aktif.current = null;
    },
    [],
  );

  return { status, arah, bisaGanti, gantiArah, gagalGanti, nyalakan, matikan, macet };
}
