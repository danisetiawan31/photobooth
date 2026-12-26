import { useState } from 'react';
import { useHasil } from '../jauhan/useHasil';
import type { Kabar } from '../jauhan/useKabar';
import { sebutDia, useNama } from '../nama/nama';
import type { Simpanan } from '../simpanan/simpanan';
import { HasilFoto } from './HasilFoto';
import { LayarKursi } from './LayarKursi';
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
  const { hasil, langsung, memuat, galat, buka, tersimpan, tandaiTersimpan } = useHasil(
    id,
    simpanan,
  );
  const [yakin, setYakin] = useState(false);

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
          isi: tersimpan
            ? 'Undangan dan semua fotonya dihapus dari server. Yang sudah kamu simpan tetap ada.'
            : 'Gambarnya belum kamu simpan. Setelah dihapus, tidak bisa dibuka lagi.',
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
