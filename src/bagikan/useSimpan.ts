import { useState } from 'react';
import type { Hasil } from '../layar/hasil';
import { bagikan, bisaBagikan, perangkatApple, unduh } from './bagikan';

export interface Simpan {
  readonly namaTombol: string;
  readonly simpan: () => void;
  /** Kosong bila perangkat ini tidak punya menu berbagi untuk gambar. */
  readonly bagikan: (() => void) | null;
  /** Menyimpannya hanya bisa dengan menekan lama gambarnya. */
  readonly penuh: boolean;
  readonly tutupPenuh: () => void;
}

const layarSentuh = () => matchMedia('(pointer: coarse)').matches;

/** Menyimpan hasil ke perangkat, dengan cara yang berbeda di iPhone. */
export function useSimpan(
  { berkas, alamat }: Hasil,
  onTersimpan: () => void,
  onPesan: (pesan: string) => void,
  kabarUnduh = 'Gambarnya sudah diunduh.',
): Simpan {
  const [penuh, setPenuh] = useState(false);
  const [dukung] = useState(() => bisaBagikan(berkas));
  const [apple] = useState(() => perangkatApple(navigator.userAgent, navigator.maxTouchPoints));

  const kirim = async () => {
    const h = await bagikan(berkas);
    if (h === 'terkirim') onTersimpan();
    if (h === 'gagal') setPenuh(true);
  };

  return {
    namaTombol: layarSentuh() ? 'Simpan ke HP' : 'Simpan gambar',
    simpan() {
      if (!apple) {
        unduh(alamat, berkas.name);
        onTersimpan();
        onPesan(kabarUnduh);
        return;
      }
      // Di iPhone, menyimpan ke galeri hanya bisa lewat menu berbagi.
      if (!dukung) {
        setPenuh(true);
        return;
      }
      onPesan('Di menu berbagi, pilih Simpan Gambar.');
      void kirim();
    },
    bagikan: dukung
      ? () => {
          void kirim();
        }
      : null,
    penuh,
    tutupPenuh() {
      setPenuh(false);
      onTersimpan();
    },
  };
}
