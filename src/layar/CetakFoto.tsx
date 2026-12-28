import { useMemo, useState } from 'react';
import { type Susunan, susunanAwal, susunanSah } from '../atur/susunan';
import type { Atur } from '../atur/useAtur';
import { namaBerkas } from '../bagikan/bagikan';
import type { Bahan } from '../cetak/bahan';
import { cetak } from '../cetak/cetak';
import { FRAME, frameUntuk } from '../frame/daftar';
import type { Frame, Orang } from '../frame/frame';
import type { Kamera } from '../kamera/useKamera';
import { namaCetak, useNama } from '../nama/nama';
import { usePeringatan } from '../sesi/usePeringatan';
import type { Simpanan } from '../simpanan/simpanan';
import { AturFoto } from './AturFoto';
import { buatHasil, type Hasil } from './hasil';
import { HasilFoto } from './HasilFoto';
import { KirimVersi } from './KirimVersi';

export interface KirimanDani {
  /** Semua foto di HP ini yang boleh ikut dikirim. */
  readonly foto: readonly HTMLCanvasElement[];
  readonly kirim: (
    gambar: Blob,
    foto: readonly HTMLCanvasElement[],
    onMaju: (nomor: number) => void,
  ) => Promise<void>;
  /** Pesan siap kirim untuk mengabari Dani. */
  readonly kabar: () => string;
}

interface Props {
  readonly bahan: Bahan;
  readonly atur: Atur;
  readonly aku?: Orang;
  readonly kamera: Kamera;
  readonly simpanan: Simpanan;
  readonly kembali: { readonly tombol: string; readonly onKembali: () => void };
  /** Tombol paling bawah di layar hasil. */
  readonly akhir: {
    readonly tombol: string;
    readonly isi: string;
    readonly lanjut: string;
    readonly onLanjut: () => void;
  };
  /** Bila diisi, hasilnya bisa dikirim ke Dani. */
  readonly keDani?: KirimanDani;
}

/** Memilih frame dan fotonya, mencetak, lalu menyimpan atau mengirim hasilnya. */
export function CetakFoto(props: Props) {
  const { bahan, atur, aku, kamera, simpanan, kembali, akhir, keDani } = props;
  const { awal, catat, simpanHasil, aman } = simpanan;
  const nama = namaCetak(useNama());
  const semua = useMemo(() => frameUntuk(nama), [nama]);
  const isian = useMemo(() => ({ tanggal: atur.tanggal, nama }), [atur.tanggal, nama]);
  const frame: Frame = semua.find((f) => f.id === atur.frame) ?? FRAME[0];
  const [cetakan, setCetakan] = useState<'diam' | 'mencetak' | 'gagal'>('diam');

  // Hasil dari sebelum halaman dimuat ulang. Hanya berlaku untuk layar pertama yang dibuka.
  const [pulih] = useState(() =>
    atur.lanjutan && awal.catatan.langkah !== 'pilih' && awal.hasil
      ? buatHasil(awal.hasil, namaBerkas(new Date(), awal.hasil), isian.tanggal, frame.nama)
      : null,
  );
  const [hasil, setHasil] = useState<Hasil | null>(pulih);
  /** Hasil yang sudah pernah tampil, jadi tidak perlu dicetak pelan-pelan lagi. */
  const [pernah, setPernah] = useState<Hasil | null>(pulih);
  const [tersimpan, setTersimpan] = useState(pulih !== null && awal.catatan.tersimpan);
  const [memilih, setMemilih] = useState(pulih !== null && awal.catatan.langkah === 'kirim');
  const [terkirim, setTerkirim] = useState<'belum' | 'baru-terkirim' | 'sudah-terkirim'>(
    pulih !== null && awal.catatan.terkirim ? 'sudah-terkirim' : 'belum',
  );
  usePeringatan(!tersimpan, aman);

  const jenis = bahan.jenis;
  const tambahan = bahan.tambahan.map((t) => t.milik);
  const susunanUntuk = (f: Frame): Susunan => {
    const aturan = { frame: f, jenis, tambahan };
    const ingatan = atur.susunan[f.id];
    return ingatan && susunanSah(aturan, ingatan) ? ingatan : susunanAwal(aturan);
  };

  const buangHasil = () => {
    if (hasil) URL.revokeObjectURL(hasil.alamat);
    setHasil(null);
    setTersimpan(false);
    setTerkirim('belum');
    catat({ langkah: 'pilih', tersimpan: false, terkirim: false });
    simpanHasil(null);
  };

  const cetakFoto = async () => {
    setCetakan('mencetak');
    try {
      const gambar = await cetak(bahan, frame, susunanUntuk(frame), isian);
      setHasil(buatHasil(gambar, namaBerkas(new Date(), gambar), isian.tanggal, frame.nama));
      simpanHasil(gambar);
      catat({ langkah: 'hasil', tersimpan: false, terkirim: false });
      setCetakan('diam');
      kamera.matikan();
    } catch {
      setCetakan('gagal');
    }
  };

  const tandaiTersimpan = () => {
    setTersimpan(true);
    catat({ tersimpan: true });
  };

  if (hasil && keDani && memilih) {
    return (
      <KirimVersi
        hasil={hasil}
        foto={keDani.foto}
        kirim={(foto, onMaju) => keDani.kirim(hasil.berkas, foto, onMaju)}
        onTerkirim={() => {
          catat({ langkah: 'hasil', terkirim: true });
          tandaiTersimpan();
          setTerkirim('baru-terkirim');
          setMemilih(false);
        }}
        onKembali={() => {
          catat({ langkah: 'hasil' });
          setMemilih(false);
        }}
      />
    );
  }
  if (hasil) {
    return (
      <HasilFoto
        hasil={hasil}
        langsung={hasil === pernah}
        tersimpan={tersimpan}
        onTersimpan={tandaiTersimpan}
        onGantiFrame={buangHasil}
        akhir={{
          tombol: akhir.tombol,
          judul: 'Gambarnya belum disimpan',
          isi: akhir.isi,
          lanjut: akhir.lanjut,
          selaluTanya: false,
          onLanjut: () => {
            buangHasil();
            akhir.onLanjut();
          },
        }}
        {...(keDani
          ? {
              untukDani: {
                keadaan: terkirim,
                kabar: keDani.kabar,
                onKirim: () => {
                  catat({ langkah: 'kirim' });
                  setPernah(hasil);
                  setMemilih(true);
                },
              },
            }
          : {})}
      />
    );
  }
  return (
    <AturFoto
      semua={semua}
      pilihan={frame}
      bahan={bahan}
      isian={isian}
      susunanUntuk={susunanUntuk}
      {...(aku ? { aku } : {})}
      kamera={kamera}
      gagal={cetakan === 'gagal'}
      mencetak={cetakan === 'mencetak'}
      kembali={kembali}
      onPilih={(pilihan) => {
        setCetakan('diam');
        atur.pilihFrame(pilihan.id);
      }}
      onSusun={(susunan) => {
        atur.susun(frame.id, susunan);
      }}
      onTambah={atur.tambah}
      onCetak={() => {
        void cetakFoto();
      }}
    />
  );
}
