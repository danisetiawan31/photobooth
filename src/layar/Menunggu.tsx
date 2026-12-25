import { useState } from 'react';
import { namaBerkas } from '../bagikan/bagikan';
import type { UndanganDani } from '../jauhan/ingatan';
import { ambilHasil, pesanGalat } from '../jauhan/kiriman';
import { useKabar } from '../jauhan/useKabar';
import { buatHasil, type Hasil } from './hasil';
import { HasilFoto } from './HasilFoto';
import { LayarKursi } from './LayarKursi';
import { Yakin } from './Yakin';

interface Props {
  readonly undangan: UndanganDani;
  readonly galatHapus: string | null;
  readonly onKirimUlang: () => void;
  readonly onHapus: () => void;
}

/** Halaman Dani setelah undangannya dikirim. */
export function Menunggu({ undangan, galatHapus, onKirimUlang, onHapus }: Props) {
  const { ada, putus } = useKabar(undangan.id);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [tersimpan, setTersimpan] = useState(false);
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [yakin, setYakin] = useState(false);

  const buka = async () => {
    setMemuat(true);
    setGalat(null);
    try {
      const gambar = await ambilHasil(undangan.id);
      setHasil(buatHasil(gambar, namaBerkas(new Date()), new Date(), null));
    } catch (sebab) {
      setGalat(pesanGalat(sebab));
    }
    setMemuat(false);
  };

  if (hasil) {
    return (
      <HasilFoto
        hasil={hasil}
        tersimpan={tersimpan}
        onTersimpan={() => {
          setTersimpan(true);
        }}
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
    ? 'Nasywa sudah foto dan sudah memilih framenya.'
    : putus
      ? 'Belum tersambung. Halaman ini akan mencoba lagi sendiri.'
      : 'Tinggal menunggu Nasywa. Buka lagi halaman ini kapan saja.';

  return (
    <LayarKursi judul={ada ? 'Kursinya terisi' : 'Undangannya siap'} isi={isi} terisi={ada}>
      <p className="kecil" role="status">
        {galat ?? galatHapus}
      </p>
      {ada ? (
        <button
          type="button"
          className="utama"
          disabled={memuat}
          onClick={() => {
            void buka();
          }}
        >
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
