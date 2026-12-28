import { useCallback, useEffect, useState } from 'react';
import { namaBerkas } from '../bagikan/bagikan';
import { buatHasil, type Hasil } from '../layar/hasil';
import type { Simpanan } from '../simpanan/simpanan';
import { adaFotoTamu, ambilHasil, pesanGalat } from './kiriman';

export interface HasilServer {
  readonly hasil: Hasil | null;
  /** Foto mentahnya ikut dikirim. */
  readonly adaFoto: boolean;
  /** Dibuka lagi setelah halaman dimuat ulang. */
  readonly langsung: boolean;
  readonly memuat: boolean;
  readonly galat: string | null;
  readonly buka: () => void;
  readonly tersimpan: boolean;
  readonly tandaiTersimpan: () => void;
}

/** Hasil yang sudah ada di server, dibuka oleh Dani atau lagi oleh Nasywa. */
export function useHasil(id: string, { awal, catat }: Simpanan): HasilServer {
  const [langsung] = useState(awal.catatan.langkah === 'lihat');
  const [adaFoto, setAdaFoto] = useState(false);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [memuat, setMemuat] = useState(langsung);
  const [galat, setGalat] = useState<string | null>(null);
  const [sudah] = useState(langsung && awal.catatan.tersimpan);
  const [tersimpan, setTersimpan] = useState(sudah);

  const ambil = useCallback(() => {
    Promise.all([ambilHasil(id), adaFotoTamu(id)]).then(
      ([gambar, foto]) => {
        const kini = new Date();
        setHasil(buatHasil(gambar, namaBerkas(kini, gambar), kini, null));
        setAdaFoto(foto);
        setMemuat(false);
        // Foto mentahnya sudah terkirim. Yang bisa belum disimpan sekarang adalah hasilnya.
        catat({ langkah: 'lihat', adaFoto: false, tersimpan: sudah });
      },
      (sebab: unknown) => {
        setGalat(pesanGalat(sebab));
        setMemuat(false);
      },
    );
  }, [id, catat, sudah]);

  useEffect(() => {
    if (langsung) ambil();
  }, [langsung, ambil]);

  return {
    hasil,
    adaFoto,
    langsung,
    memuat,
    galat,
    tersimpan,
    buka() {
      setMemuat(true);
      setGalat(null);
      ambil();
    },
    tandaiTersimpan() {
      setTersimpan(true);
      catat({ tersimpan: true });
    },
  };
}
