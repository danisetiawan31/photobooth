import { useState } from 'react';
import { NOMOR_FOTO } from '../atur/susunan';
import { useSimpan } from '../bagikan/useSimpan';
import type { Kumpulan } from '../jauhan/useKumpulan';
import { sebutDia, sebutKamu, useNama } from '../nama/nama';
import { FotoKecil } from './FotoKecil';
import { GambarPenuh } from './GambarPenuh';
import type { Hasil } from './hasil';
import { Yakin } from './Yakin';

interface Props {
  readonly hasil: Hasil;
  readonly kumpulan: Kumpulan;
  readonly tersimpan: boolean;
  readonly galat: string | null;
  readonly onTersimpan: () => void;
  readonly onBuatVersi: () => void;
  readonly onHapus: () => void;
}

export const pesanHapus = (tersimpan: boolean): string =>
  tersimpan
    ? 'Undangan dan semua fotonya dihapus dari server. Yang sudah kamu simpan tetap ada.'
    : 'Gambarnya belum kamu simpan. Setelah dihapus, tidak bisa dibuka lagi.';

/** Hasil Nasywa di HP Dani, beserta semua fotonya untuk disusun lagi. */
export function VersiTamu(props: Props) {
  const { hasil, kumpulan, tersimpan, galat, onTersimpan, onBuatVersi, onHapus } = props;
  const nama = useNama();
  const [pesan, setPesan] = useState<string | null>(null);
  const [yakin, setYakin] = useState(false);
  const { namaTombol, simpan, bagikan, penuh, tutupPenuh } = useSimpan(
    hasil,
    onTersimpan,
    setPesan,
  );
  const bahan = kumpulan.jenis === 'siap' ? kumpulan.bahan : null;

  return (
    <main className="versi">
      <header className="kepala">
        <small>Sudah datang</small>
        <h1>Versi {sebutDia(nama)}</h1>
      </header>
      <div className="ruang-hasil">
        <img src={hasil.alamat} alt={`Foto Dani dan ${sebutKamu(nama)}`} />
      </div>
      <div className="isi-kiriman">
        <p role="status">
          {galat ??
            pesan ??
            (kumpulan.jenis === 'gagal'
              ? `Foto lainnya belum terbuka. ${kumpulan.pesan}`
              : 'Fotonya ikut dikirim, bisa kamu susun lagi.')}
        </p>
        <div className="barisan" style={{ '--jumlah': 4 + (bahan?.tambahan.length ?? 0) }}>
          {bahan
            ? NOMOR_FOTO.slice(0, 4 + bahan.tambahan.length).map((foto) => (
                <FotoKecil key={foto} bahan={bahan} isi={{ foto }} />
              ))
            : NOMOR_FOTO.slice(0, 4).map((foto) => <span key={foto} className="foto-kecil" />)}
        </div>
      </div>
      <div className="bawah">
        {kumpulan.jenis === 'gagal' ? (
          <button type="button" className="utama" onClick={kumpulan.ulangi}>
            Coba lagi
          </button>
        ) : (
          <button type="button" className="utama" disabled={!bahan} onClick={onBuatVersi}>
            {bahan ? 'Buat versiku' : 'Menyiapkan fotonya'}
          </button>
        )}
        <div className="sebaris">
          <button type="button" className="kedua" onClick={simpan}>
            {namaTombol}
          </button>
          {bagikan && (
            <button type="button" className="kedua" onClick={bagikan}>
              Bagikan
            </button>
          )}
        </div>
        <button
          type="button"
          className="tautan"
          onClick={() => {
            setYakin(true);
          }}
        >
          Hapus sekarang
        </button>
      </div>
      {penuh && <GambarPenuh alamat={hasil.alamat} onSelesai={tutupPenuh} />}
      {yakin && (
        <Yakin
          judul="Hapus foto ini?"
          isi={pesanHapus(tersimpan)}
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
    </main>
  );
}
