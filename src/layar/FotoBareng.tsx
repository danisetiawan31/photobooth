import { useState } from 'react';
import type { Bahan } from '../cetak/bahan';
import { FRAME } from '../frame/daftar';
import type { Frame } from '../frame/frame';
import { useFrameKecil } from '../frame/useFrameKecil';
import { useSesiFoto } from '../sesi/useSesiFoto';
import { AmbilFoto } from './AmbilFoto';
import { CetakFoto } from './CetakFoto';

/** Satu HP, 4 foto berdua. Tidak ada yang dikirim ke server. */
export function FotoBareng({ onGantiCara }: { readonly onGantiCara: () => void }) {
  const sesiFoto = useSesiFoto('bareng');
  const [bahan, setBahan] = useState<Bahan | null>(null);
  const [frame, setFrame] = useState<Frame>(FRAME[0]);
  const [tanggal, setTanggal] = useState(() => new Date());
  useFrameKecil(sesiFoto.mulai);

  if (!bahan) {
    return (
      <AmbilFoto
        mode={{ jenis: 'bareng' }}
        sesiFoto={sesiFoto}
        onGantiCara={onGantiCara}
        onLanjut={(foto) => {
          setTanggal(new Date());
          setBahan({ jenis: 'bareng', foto });
        }}
      />
    );
  }
  return (
    <CetakFoto
      bahan={bahan}
      frame={frame}
      tanggal={tanggal}
      onFrame={setFrame}
      onJadi={sesiFoto.kamera.matikan}
      onKembali={() => {
        setBahan(null);
      }}
      onFotoLagi={() => {
        setBahan(null);
        sesiFoto.ubah({ jenis: 'dari-awal' });
      }}
    />
  );
}
