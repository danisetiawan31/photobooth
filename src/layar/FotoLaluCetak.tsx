import { useMemo, useState } from 'react';
import type { Bahan, EmpatKanvas } from '../cetak/bahan';
import { FRAME, frameUntuk } from '../frame/daftar';
import type { Frame } from '../frame/frame';
import { useFrameKecil } from '../frame/useFrameKecil';
import { namaCetak, useNama } from '../nama/nama';
import type { Mode } from '../sesi/naskah';
import { useSesiFoto } from '../sesi/useSesiFoto';
import type { Simpanan } from '../simpanan/simpanan';
import { AmbilFoto } from './AmbilFoto';
import { CetakFoto, type KirimanDani } from './CetakFoto';

interface Props {
  readonly mode: Exclude<Mode, { jenis: 'dani' }>;
  readonly simpanan: Simpanan;
  readonly onGantiCara?: () => void;
  readonly keDani?: KirimanDani;
}

/** Empat foto, pilih frame, lalu cetak. Dipakai saat bareng dan di HP Nasywa. */
export function FotoLaluCetak({ mode, simpanan, onGantiCara, keDani }: Props) {
  const { catatan } = simpanan.awal;
  const nama = namaCetak(useNama());
  const semua = useMemo(() => frameUntuk(nama), [nama]);
  const sesiFoto = useSesiFoto(mode.jenis, simpanan);
  const [foto, setFoto] = useState<EmpatKanvas | null>(() =>
    catatan.langkah === 'pilih' || catatan.langkah === 'hasil' ? sesiFoto.foto : null,
  );
  const [frame, setFrame] = useState<Frame>(
    () => semua.find((f) => f.id === catatan.frame) ?? FRAME[0],
  );
  const [tanggal, setTanggal] = useState(() =>
    catatan.tanggal === null ? new Date() : new Date(catatan.tanggal),
  );
  const isian = useMemo(() => ({ tanggal, nama }), [tanggal, nama]);
  useFrameKecil(sesiFoto.mulai, semua, isian);
  const bahan = useMemo(
    (): Bahan | null =>
      foto &&
      (mode.jenis === 'bareng'
        ? { jenis: 'bareng', foto }
        : { jenis: 'jauhan', dani: mode.dani, nasywa: foto }),
    [foto, mode],
  );

  const kembali = () => {
    simpanan.catat({ langkah: 'foto', tersimpan: false, terkirim: false });
    setFoto(null);
  };

  if (!bahan) {
    return (
      <AmbilFoto
        mode={mode}
        sesiFoto={sesiFoto}
        {...(onGantiCara ? { onGantiCara } : {})}
        onLanjut={(lengkap) => {
          const kini = new Date();
          simpanan.catat({ langkah: 'pilih', tanggal: kini.getTime(), frame: frame.id });
          setTanggal(kini);
          setFoto(lengkap);
        }}
      />
    );
  }
  return (
    <CetakFoto
      bahan={bahan}
      frame={frame}
      semua={semua}
      isian={isian}
      simpanan={simpanan}
      onFrame={(pilihan) => {
        simpanan.catat({ frame: pilihan.id });
        setFrame(pilihan);
      }}
      onJadi={sesiFoto.kamera.matikan}
      onKembali={kembali}
      onFotoLagi={() => {
        kembali();
        sesiFoto.ubah({ jenis: 'dari-awal' });
      }}
      {...(keDani ? { keDani } : {})}
    />
  );
}
