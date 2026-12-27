import { useMemo, useState } from 'react';
import { useAtur } from '../atur/useAtur';
import type { Bahan, EmpatKanvas } from '../cetak/bahan';
import { frameUntuk } from '../frame/daftar';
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
  readonly keDani?: Omit<KirimanDani, 'foto'>;
}

/** Empat foto, pilih frame dan susunannya, lalu cetak. Dipakai saat bareng dan di HP Nasywa. */
export function FotoLaluCetak({ mode, simpanan, onGantiCara, keDani }: Props) {
  const nama = namaCetak(useNama());
  const semua = useMemo(() => frameUntuk(nama), [nama]);
  const sesiFoto = useSesiFoto(mode.jenis, simpanan);
  const atur = useAtur(simpanan);
  const { tambahan, tanggal } = atur;
  const [foto, setFoto] = useState<EmpatKanvas | null>(() =>
    atur.lanjutan ? sesiFoto.foto : null,
  );
  const isian = useMemo(() => ({ tanggal, nama }), [tanggal, nama]);
  useFrameKecil(sesiFoto.mulai, semua, isian);
  const bahan = useMemo((): Bahan | null => {
    if (!foto) return null;
    if (mode.jenis === 'bareng') {
      return { jenis: 'bareng', foto, tambahan: tambahan.map((t) => ({ foto: t })) };
    }
    return {
      jenis: 'jauhan',
      dani: mode.dani,
      nasywa: foto,
      tambahan: tambahan.map((t) => ({ foto: t, milik: 'nasywa' })),
    };
  }, [foto, tambahan, mode]);

  const kembali = () => {
    simpanan.catat({ langkah: 'foto', tersimpan: false, terkirim: false });
    setFoto(null);
  };

  if (!foto || !bahan) {
    return (
      <AmbilFoto
        mode={mode}
        sesiFoto={sesiFoto}
        {...(onGantiCara ? { onGantiCara } : {})}
        onUlangSemua={atur.kosongkan}
        onLanjut={(lengkap) => {
          atur.mulai();
          setFoto(lengkap);
        }}
      />
    );
  }
  return (
    <CetakFoto
      bahan={bahan}
      atur={atur}
      {...(mode.jenis === 'nasywa' ? { aku: 'nasywa' } : {})}
      kamera={sesiFoto.kamera}
      simpanan={simpanan}
      kembali={{ tombol: 'Kembali ke foto', onKembali: kembali }}
      akhir={{
        tombol: 'Foto lagi',
        isi: 'Kalau foto lagi sekarang, gambar ini hilang.',
        lanjut: 'Ya, foto lagi',
        onLanjut: () => {
          kembali();
          atur.kosongkan();
          sesiFoto.ubah({ jenis: 'dari-awal' });
        },
      }}
      {...(keDani ? { keDani: { ...keDani, foto: [...foto, ...tambahan] } } : {})}
    />
  );
}
