import { useState } from 'react';
import { namaBerkas } from '../bagikan/bagikan';
import type { Bahan } from '../cetak/bahan';
import { cetak } from '../cetak/cetak';
import { FRAME } from '../frame/daftar';
import type { Frame } from '../frame/frame';
import { usePeringatan } from '../sesi/usePeringatan';
import type { Simpanan } from '../simpanan/simpanan';
import { buatHasil, type Hasil } from './hasil';
import { HasilFoto } from './HasilFoto';
import { PilihFrame } from './PilihFrame';

export interface KirimanDani {
  readonly kirim: (gambar: Blob) => Promise<void>;
  /** Pesan siap kirim untuk mengabari Dani. */
  readonly kabar: () => string;
}

interface Props {
  readonly bahan: Bahan;
  readonly frame: Frame;
  readonly tanggal: Date;
  readonly simpanan: Simpanan;
  readonly onFrame: (frame: Frame) => void;
  /** Gambar pertama sudah jadi, jadi kamera boleh dimatikan. */
  readonly onJadi: () => void;
  readonly onKembali: () => void;
  readonly onFotoLagi: () => void;
  /** Bila diisi, hasilnya bisa dikirim ke Dani. */
  readonly keDani?: KirimanDani;
}

/** Memilih frame, mencetak, lalu menyimpan atau mengirim hasilnya. */
export function CetakFoto(props: Props) {
  const { bahan, frame, tanggal, simpanan, onFrame, onJadi, onKembali, onFotoLagi } = props;
  const { keDani } = props;
  const { awal, catat, simpanHasil, aman } = simpanan;
  const [cetakan, setCetakan] = useState<'diam' | 'mencetak' | 'gagal'>('diam');
  // Hasil dari sebelum halaman dimuat ulang. Hanya berlaku untuk layar pertama yang dibuka.
  const [pulih] = useState(() =>
    awal.catatan.langkah === 'hasil' && awal.hasil
      ? buatHasil(awal.hasil, namaBerkas(new Date()), tanggal, frame.nama)
      : null,
  );
  const [hasil, setHasil] = useState<Hasil | null>(pulih);
  const [tersimpan, setTersimpan] = useState(pulih !== null && awal.catatan.tersimpan);
  usePeringatan(!tersimpan, aman);

  const buangHasil = () => {
    if (hasil) URL.revokeObjectURL(hasil.alamat);
    setHasil(null);
    setTersimpan(false);
    catat({ langkah: 'pilih', tersimpan: false, terkirim: false });
    simpanHasil(null);
  };

  const cetakFoto = async () => {
    setCetakan('mencetak');
    try {
      const gambar = await cetak(bahan, frame, tanggal);
      setHasil(buatHasil(gambar, namaBerkas(new Date()), tanggal, frame.nama));
      simpanHasil(gambar);
      catat({ langkah: 'hasil', tersimpan: false, terkirim: false });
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
        langsung={hasil === pulih}
        tersimpan={tersimpan}
        onTersimpan={() => {
          setTersimpan(true);
          catat({ tersimpan: true });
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
        {...(keDani
          ? {
              untukDani: {
                sudahTerkirim: hasil === pulih && awal.catatan.terkirim,
                kabar: keDani.kabar,
                kirim: async (gambar) => {
                  await keDani.kirim(gambar);
                  catat({ terkirim: true });
                },
              },
            }
          : {})}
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
