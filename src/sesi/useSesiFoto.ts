import { type Dispatch, useReducer, useState } from 'react';
import type { EmpatKanvas } from '../cetak/bahan';
import { type Kamera, useKamera } from '../kamera/useKamera';
import type { Mode } from './naskah';
import { type Aksi, fotoLengkap, jalankanSesi, type Sesi, sesiAwal } from './sesi';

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
}

export function useSesiFoto(jenis: Mode['jenis']): SesiFoto {
  const [mulai, setMulai] = useState(false);
  const [sesi, kirim] = useReducer(
    jalankanSesi<HTMLCanvasElement>,
    null,
    (): Sesi<HTMLCanvasElement> => sesiAwal(),
  );
  const kamera = useKamera(jenis === 'bareng' ? 'lebar' : 'tegak');
  return {
    kamera,
    sesi,
    kirim,
    foto: fotoLengkap(sesi),
    mulai,
    async mulaiKamera() {
      await kamera.nyalakan();
      setMulai(true);
    },
    ubah(aksi) {
      kirim(aksi);
      if (kamera.status.jenis === 'mati') void kamera.nyalakan();
    },
  };
}
