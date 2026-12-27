import { useEffect, useState } from 'react';
import type { Bahan } from '../cetak/bahan';
import { ambilFotoDani, ambilFotoTamu, pesanGalat } from './kiriman';

export type FotoBerdua = Extract<Bahan, { jenis: 'jauhan' }>;

export type Kumpulan =
  | { readonly jenis: 'memuat' }
  | { readonly jenis: 'siap'; readonly bahan: FotoBerdua }
  | { readonly jenis: 'gagal'; readonly pesan: string; readonly ulangi: () => void };

/** Foto kalian berdua dari server, diunduh sekali begitu dibutuhkan. */
export function useKumpulan(id: string, butuh: boolean): Kumpulan {
  const [percobaan, setPercobaan] = useState(0);
  const [isi, setIsi] = useState<Exclude<Kumpulan, { jenis: 'gagal' }> | { pesan: string }>({
    jenis: 'memuat',
  });

  useEffect(() => {
    if (!butuh) return;
    let batal = false;
    Promise.all([ambilFotoDani(id), ambilFotoTamu(id)]).then(
      ([dani, tamu]) => {
        if (batal) return;
        const tambahan = tamu.tambahan.map((foto) => ({ foto, milik: 'nasywa' as const }));
        setIsi({ jenis: 'siap', bahan: { jenis: 'jauhan', dani, nasywa: tamu.foto, tambahan } });
      },
      (sebab: unknown) => {
        if (!batal) setIsi({ pesan: pesanGalat(sebab) });
      },
    );
    return () => {
      batal = true;
    };
  }, [id, butuh, percobaan]);

  if ('jenis' in isi) return isi;
  return {
    jenis: 'gagal',
    pesan: isi.pesan,
    ulangi() {
      setIsi({ jenis: 'memuat' });
      setPercobaan(percobaan + 1);
    },
  };
}
