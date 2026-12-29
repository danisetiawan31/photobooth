import { useMemo, useState } from 'react';
import { MAKS_TAMBAHAN } from '../atur/susunan';
import { type Atur, useAtur } from '../atur/useAtur';
import type { Bahan } from '../cetak/bahan';
import { useHasil } from '../jauhan/useHasil';
import type { Kabar } from '../jauhan/useKabar';
import { type FotoBerdua, useKumpulan } from '../jauhan/useKumpulan';
import { useKamera } from '../kamera/useKamera';
import { sebutDia, useNama } from '../nama/nama';
import type { Simpanan } from '../simpanan/simpanan';
import { CetakFoto } from './CetakFoto';
import { HasilFoto } from './HasilFoto';
import { LayarKursi } from './LayarKursi';
import { pesanHapus, VersiTamu } from './VersiTamu';
import { Yakin } from './Yakin';

interface Props {
  readonly id: string;
  readonly kabar: Kabar;
  readonly simpanan: Simpanan;
  readonly galatHapus: string | null;
  readonly onKirimUlang: () => void;
  readonly onHapus: () => void;
}

/** Halaman Dani setelah undangannya dikirim. */
export function Menunggu({ id, kabar, simpanan, galatHapus, onKirimUlang, onHapus }: Props) {
  const { ada, putus } = kabar;
  const nama = useNama();
  const { hasil, adaFoto, langsung, memuat, galat, buka, tersimpan, tandaiTersimpan } = useHasil(
    id,
    simpanan,
  );
  const atur = useAtur(simpanan);
  const [menyusun, setMenyusun] = useState(
    simpanan.awal.catatan.langkah === 'pilih' || simpanan.awal.catatan.langkah === 'hasil',
  );
  const kumpulan = useKumpulan(id, menyusun || (hasil !== null && adaFoto));
  const [yakin, setYakin] = useState(false);

  if (menyusun) {
    const kembali = () => {
      // Foto tambahan dan susunannya tetap diingat sampai undangannya dihapus.
      simpanan.catat({ langkah: 'lihat', adaFoto: atur.tambahan.length > 0, tersimpan });
      setMenyusun(false);
      if (!hasil) buka();
    };
    if (kumpulan.jenis === 'siap') {
      return (
        <VersiDani
          foto={kumpulan.bahan}
          atur={atur}
          simpanan={simpanan}
          nama={sebutDia(nama)}
          onKembali={kembali}
        />
      );
    }
    const gagal = kumpulan.jenis === 'gagal';
    return (
      <LayarKursi
        judul="Sebentar, ya"
        isi={gagal ? kumpulan.pesan : 'Menyiapkan foto kalian.'}
        terisi
      >
        <button
          type="button"
          className="utama"
          disabled={!gagal}
          onClick={gagal ? kumpulan.ulangi : undefined}
        >
          {gagal ? 'Coba lagi' : 'Menyiapkan'}
        </button>
        {gagal && (
          <button type="button" className="tautan" onClick={kembali}>
            Kembali ke versi {sebutDia(nama)}
          </button>
        )}
      </LayarKursi>
    );
  }

  if (hasil && adaFoto) {
    return (
      <VersiTamu
        hasil={hasil}
        kumpulan={kumpulan}
        tersimpan={tersimpan}
        galat={galatHapus}
        onTersimpan={tandaiTersimpan}
        onBuatVersi={() => {
          atur.mulai();
          simpanan.catat({ adaFoto: true });
          setMenyusun(true);
        }}
        onHapus={onHapus}
      />
    );
  }

  if (hasil) {
    return (
      <HasilFoto
        hasil={hasil}
        tersimpan={tersimpan}
        langsung={langsung}
        onTersimpan={tandaiTersimpan}
        akhir={{
          tombol: 'Hapus sekarang',
          judul: 'Hapus foto ini?',
          isi: pesanHapus(tersimpan),
          lanjut: 'Ya, hapus',
          selaluTanya: true,
          onLanjut: onHapus,
        }}
        galat={galatHapus}
      />
    );
  }

  const isi = ada
    ? `${nama ?? 'Dia'} sudah foto dan sudah memilih framenya.`
    : putus
      ? 'Belum tersambung. Halaman ini akan mencoba lagi sendiri.'
      : `Tinggal menunggu ${sebutDia(nama)}. Buka lagi halaman ini kapan saja.`;

  return (
    <LayarKursi judul={ada ? 'Kursinya terisi' : 'Undangannya siap'} isi={isi} terisi={ada}>
      <p className="kecil" role="status">
        {galat ?? galatHapus}
      </p>
      {ada ? (
        <button type="button" className="utama" disabled={memuat} onClick={buka}>
          {memuat ? 'Membuka' : 'Lihat hasilnya'}
        </button>
      ) : (
        <button type="button" className="utama" onClick={onKirimUlang}>
          Kirim ulang undangan
        </button>
      )}
      <button
        type="button"
        className="tautan"
        onClick={() => {
          setYakin(true);
        }}
      >
        Hapus undangan
      </button>
      {yakin && (
        <Yakin
          judul="Hapus undangan ini?"
          isi="Tautannya berhenti berfungsi dan semua fotonya dihapus dari server."
          lanjut="Ya, hapus"
          onLanjut={() => {
            setYakin(false);
            onHapus();
          }}
          onBatal={() => {
            setYakin(false);
          }}
        />
      )}
    </LayarKursi>
  );
}

interface PropsVersi {
  readonly foto: FotoBerdua;
  readonly atur: Atur;
  readonly simpanan: Simpanan;
  readonly nama: string;
  readonly onKembali: () => void;
}

/** Dani menyusun versinya sendiri. Versi yang dikirim tamunya tidak ikut berubah. */
function VersiDani({ foto, atur, simpanan, nama, onKembali }: PropsVersi) {
  const kamera = useKamera('tegak', simpanan);
  const { tambahan } = atur;
  const bahan = useMemo(
    (): Bahan => ({
      ...foto,
      tambahan: [
        ...foto.tambahan,
        ...tambahan.map((t) => ({ foto: t, milik: 'dani' as const })),
      ].slice(0, MAKS_TAMBAHAN),
    }),
    [foto, tambahan],
  );
  const tombol = `Kembali ke versi ${nama}`;
  return (
    <CetakFoto
      bahan={bahan}
      atur={atur}
      aku="dani"
      kamera={kamera}
      simpanan={simpanan}
      kembali={{ tombol, onKembali }}
      akhir={{
        tombol,
        isi: 'Susunannya tetap ada, tetapi gambarnya perlu dicetak lagi.',
        lanjut: 'Ya, kembali',
        onLanjut: onKembali,
      }}
    />
  );
}
