import type { EmpatKanvas } from '../cetak/bahan';
import type { Mode } from '../sesi/naskah';
import { usePeringatan } from '../sesi/usePeringatan';
import type { SesiFoto } from '../sesi/useSesiFoto';
import { BidikKamera } from './BidikKamera';
import { IzinKamera } from './IzinKamera';
import { PeriksaFoto } from './PeriksaFoto';

interface Props {
  readonly mode: Mode;
  readonly sesiFoto: SesiFoto;
  readonly onLanjut: (foto: EmpatKanvas) => void;
  /** Keempat foto dihapus untuk mulai lagi dari pose pertama. */
  readonly onUlangSemua?: () => void;
  /** Kembali memilih bareng atau jauhan, sebelum kamera menyala. */
  readonly onGantiCara?: () => void;
}

/** Dari izin kamera sampai keempat foto diperiksa. */
export function AmbilFoto({ mode, sesiFoto, onLanjut, onUlangSemua, onGantiCara }: Props) {
  const { kamera, sesi, kirim, foto, mulai, mulaiKamera, ubah } = sesiFoto;
  const adaFoto = sesi.foto.some((f) => f !== null);
  usePeringatan(adaFoto, sesiFoto.aman);

  if (foto) {
    return (
      <PeriksaFoto
        mode={mode}
        foto={foto}
        onUlangi={(pose) => {
          ubah({ jenis: 'ulangi', pose });
        }}
        onUlangSemua={() => {
          onUlangSemua?.();
          ubah({ jenis: 'dari-awal' });
        }}
        onLanjut={() => {
          onLanjut(foto);
        }}
      />
    );
  }
  // Sebelum kamera pertama kali hidup, semua masalah dijelaskan di layar izin.
  if (!mulai || (!adaFoto && kamera.status.jenis === 'gagal')) {
    return (
      <IzinKamera
        jenis={mode.jenis}
        status={kamera.status}
        onNyalakan={() => {
          void mulaiKamera();
        }}
        {...(onGantiCara ? { onGantiCara } : {})}
      />
    );
  }
  return (
    <BidikKamera
      mode={mode}
      status={kamera.status}
      sesi={sesi}
      kirim={kirim}
      onNyalakan={() => {
        void kamera.nyalakan();
      }}
      onMacet={kamera.macet}
    />
  );
}
