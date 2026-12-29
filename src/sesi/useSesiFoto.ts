import { type Dispatch, useEffect, useReducer, useRef, useState } from 'react';
import type { EmpatKanvas } from '../cetak/bahan';
import { type Kamera, useKamera } from '../kamera/useKamera';
import type { Simpanan } from '../simpanan/simpanan';
import type { Mode } from './naskah';
import { NOMOR_POSE } from './pose';
import { type Aksi, fotoLengkap, jalankanSesi, type Sesi, sesiLanjut } from './sesi';

export interface SesiFoto {
  readonly kamera: Kamera;
  readonly sesi: Sesi<HTMLCanvasElement>;
  readonly kirim: Dispatch<Aksi<HTMLCanvasElement>>;
  /** Terisi bila keempat foto sudah ada. */
  readonly foto: EmpatKanvas | null;
  /** Kamera sudah pernah menyala di sesi ini. */
  readonly mulai: boolean;
  readonly mulaiKamera: () => Promise<void>;
  /** Mengubah foto yang sudah ada, dan menyalakan kamera lagi bila sudah dimatikan. */
  readonly ubah: (aksi: Aksi<HTMLCanvasElement>) => void;
  /** Semua foto sudah tersimpan di perangkat ini. */
  readonly aman: () => boolean;
}

export function useSesiFoto(jenis: Mode['jenis'], simpanan: Simpanan): SesiFoto {
  const { awal, catat, simpanFoto, aman } = simpanan;
  const [mulai, setMulai] = useState(awal.catatan.mulai);
  const [sesi, kirim] = useReducer(
    jalankanSesi<HTMLCanvasElement>,
    awal,
    ({ foto, catatan }): Sesi<HTMLCanvasElement> => sesiLanjut(foto, catatan.detik),
  );
  const kamera = useKamera(jenis === 'bareng' ? 'lebar' : 'tegak', simpanan);
  const { nyalakan } = kamera;
  const tertulis = useRef(awal.foto);

  useEffect(() => {
    for (const n of NOMOR_POSE) {
      const foto = sesi.foto[n];
      if (foto !== tertulis.current[n]) simpanFoto(n, foto);
    }
    tertulis.current = sesi.foto;
  }, [sesi.foto, simpanFoto]);

  const adaFoto = sesi.foto.some((f) => f !== null);
  useEffect(() => {
    if (mulai) catat({ mulai, adaFoto, detik: sesi.detik });
  }, [mulai, adaFoto, sesi.detik, catat]);

  // Halaman dimuat ulang di tengah pose: kamera dinyalakan lagi tanpa menunggu ketukan.
  useEffect(() => {
    const { catatan, foto } = awal;
    if (catatan.mulai && catatan.langkah === 'foto' && foto.includes(null)) void nyalakan();
  }, [awal, nyalakan]);

  return {
    kamera,
    sesi,
    kirim,
    foto: fotoLengkap(sesi),
    mulai,
    aman,
    async mulaiKamera() {
      await nyalakan();
      setMulai(true);
    },
    ubah(aksi) {
      kirim(aksi);
      if (kamera.status.jenis === 'mati') void nyalakan();
    },
  };
}
