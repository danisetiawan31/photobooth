import { useState } from 'react';
import { namaBerkas } from '../bagikan/bagikan';
import type { Bahan } from '../cetak/bahan';
import { cetak } from '../cetak/cetak';
import { FRAME } from '../frame/daftar';
import type { Frame } from '../frame/frame';
import { usePeringatan } from '../sesi/usePeringatan';
import { buatHasil, type Hasil } from './hasil';
import { HasilFoto } from './HasilFoto';
import { PilihFrame } from './PilihFrame';

interface Props {
  readonly bahan: Bahan;
  readonly frame: Frame;
  readonly tanggal: Date;
  readonly onFrame: (frame: Frame) => void;
  /** Gambar pertama sudah jadi, jadi kamera boleh dimatikan. */
  readonly onJadi: () => void;
  readonly onKembali: () => void;
  readonly onFotoLagi: () => void;
  /** Bila diisi, hasilnya bisa dikirim ke Dani. */
  readonly kirimKeDani?: (gambar: Blob) => Promise<void>;
}

/** Memilih frame, mencetak, lalu menyimpan atau mengirim hasilnya. */
export function CetakFoto(props: Props) {
  const { bahan, frame, tanggal, onFrame, onJadi, onKembali, onFotoLagi, kirimKeDani } = props;
  const [cetakan, setCetakan] = useState<'diam' | 'mencetak' | 'gagal'>('diam');
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [tersimpan, setTersimpan] = useState(false);
  usePeringatan(!tersimpan);

  const buangHasil = () => {
    if (hasil) URL.revokeObjectURL(hasil.alamat);
    setHasil(null);
    setTersimpan(false);
  };

  const cetakFoto = async () => {
    setCetakan('mencetak');
    try {
      const gambar = await cetak(bahan, frame, tanggal);
      setHasil(buatHasil(gambar, namaBerkas(new Date()), tanggal, frame.nama));
      setCetakan('diam');
      onJadi();
    } catch {
      setCetakan('gagal');
    }
  };

  if (hasil) {
    return (
      <HasilFoto
        hasil={hasil}
        tersimpan={tersimpan}
        onTersimpan={() => {
          setTersimpan(true);
        }}
        onGantiFrame={buangHasil}
        akhir={{
          tombol: 'Foto lagi',
          judul: 'Gambarnya belum disimpan',
          isi: 'Kalau foto lagi sekarang, gambar ini hilang.',
          lanjut: 'Ya, foto lagi',
          selaluTanya: false,
          onLanjut: () => {
            buangHasil();
            onFotoLagi();
          },
        }}
        {...(kirimKeDani ? { kirimKeDani } : {})}
      />
    );
  }
  return (
    <PilihFrame
      semua={FRAME}
      pilihan={frame}
      bahan={bahan}
      tanggal={tanggal}
      gagal={cetakan === 'gagal'}
      mencetak={cetakan === 'mencetak'}
      onPilih={(pilihan) => {
        setCetakan('diam');
        onFrame(pilihan);
      }}
      onPakai={() => {
        void cetakFoto();
      }}
      onKembali={onKembali}
    />
  );
}
