import { useState } from 'react';
import type { Simpanan } from '../simpanan/simpanan';
import { MAKS_TAMBAHAN, type Susunan } from './susunan';

/** Frame, susunan, dan foto tambahan yang dipilih di perangkat ini. Tidak terhubung ke orang lain. */
export interface Atur {
  readonly frame: string;
  readonly tanggal: Date;
  readonly susunan: Readonly<Record<string, Susunan>>;
  readonly tambahan: readonly HTMLCanvasElement[];
  /** Halaman baru dimuat ulang dan layarnya belum pernah ditinggalkan. */
  readonly lanjutan: boolean;
  /** Masuk ke layar atur foto dari layar lain. */
  readonly mulai: () => void;
  readonly pilihFrame: (frame: string) => void;
  readonly susun: (frame: string, susunan: Susunan) => void;
  readonly tambah: (foto: HTMLCanvasElement) => void;
  /** Foto diambil ulang dari awal, jadi pilihan yang lama tidak berlaku lagi. */
  readonly kosongkan: () => void;
}

export function useAtur({ awal, catat, simpanTambahan }: Simpanan): Atur {
  const { catatan } = awal;
  const [frame, setFrame] = useState(catatan.frame);
  const [susunan, setSusunan] = useState(catatan.susunan);
  const [tambahan, setTambahan] = useState(awal.tambahan);
  const [tanggal, setTanggal] = useState(() =>
    catatan.tanggal === null ? new Date() : new Date(catatan.tanggal),
  );
  const [lanjutan, setLanjutan] = useState(
    catatan.langkah === 'pilih' || catatan.langkah === 'hasil' || catatan.langkah === 'kirim',
  );

  return {
    frame,
    tanggal,
    susunan,
    tambahan,
    lanjutan,
    mulai() {
      const kini = new Date();
      catat({ langkah: 'pilih', tanggal: kini.getTime(), tersimpan: false, terkirim: false });
      setTanggal(kini);
      setLanjutan(false);
    },
    pilihFrame(pilihan) {
      catat({ frame: pilihan });
      setFrame(pilihan);
    },
    susun(untuk, isi) {
      const baru = { ...susunan, [untuk]: isi };
      catat({ susunan: baru });
      setSusunan(baru);
    },
    tambah(foto) {
      simpanTambahan(tambahan.length, foto);
      setTambahan([...tambahan, foto]);
    },
    kosongkan() {
      catat({ susunan: {} });
      setSusunan({});
      setTambahan([]);
      for (let n = 0; n < MAKS_TAMBAHAN; n++) simpanTambahan(n, null);
    },
  };
}
