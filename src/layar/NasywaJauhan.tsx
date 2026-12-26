import { useEffect, useMemo, useState } from 'react';
import type { EmpatKanvas } from '../cetak/bahan';
import { alamatHasil, dalamAplikasi } from '../jauhan/alamat';
import { adaHasil, ambilFotoDani, GagalKirim, kirimHasil, pesanGalat } from '../jauhan/kiriman';
import { useHasil } from '../jauhan/useHasil';
import { Lanjutkan } from '../simpanan/Lanjutkan';
import type { Simpanan } from '../simpanan/simpanan';
import { FotoLaluCetak } from './FotoLaluCetak';
import { HasilFoto } from './HasilFoto';
import { LayarKursi } from './LayarKursi';

type Muatan =
  | { readonly jenis: 'memuat' }
  | { readonly jenis: 'siap'; readonly dani: EmpatKanvas; readonly sudahSelesai: boolean }
  | { readonly jenis: 'gagal'; readonly sebab: unknown };

/** Tautan yang terpotong, salah, atau sudah lewat 7 hari. */
export function UndanganTidakAda() {
  return (
    <LayarKursi
      judul="Kursinya belum ketemu"
      isi="Tautannya sudah lewat 7 hari, dihapus, atau tersalin tidak lengkap."
      terisi={false}
    >
      <p className="kecil">Minta Dani mengirim undangan yang baru, ya.</p>
    </LayarKursi>
  );
}

export function NasywaJauhan({ id }: { readonly id: string }) {
  return (
    <Lanjutkan tempat={`nasywa-${id}`}>
      {(simpanan) => <Tamu id={id} simpanan={simpanan} />}
    </Lanjutkan>
  );
}

interface PropsTamu {
  readonly id: string;
  readonly simpanan: Simpanan;
}

function Tamu({ id, simpanan }: PropsTamu) {
  const { awal, catat, kosongkan } = simpanan;
  const [muatan, setMuatan] = useState<Muatan>({ jenis: 'memuat' });
  const [percobaan, setPercobaan] = useState(0);
  const [duduk, setDuduk] = useState(awal.catatan.duduk);
  const mulaiDuduk = () => {
    catat({ duduk: true });
    setDuduk(true);
  };

  useEffect(() => {
    let batal = false;
    Promise.all([ambilFotoDani(id), adaHasil(id)]).then(
      ([dani, sudahSelesai]) => {
        if (!batal) setMuatan({ jenis: 'siap', dani, sudahSelesai });
      },
      (sebab: unknown) => {
        if (!batal) setMuatan({ jenis: 'gagal', sebab });
      },
    );
    return () => {
      batal = true;
    };
  }, [id, percobaan]);

  if (muatan.jenis === 'gagal') {
    if (muatan.sebab instanceof GagalKirim && muatan.sebab.sebab === 'habis') {
      return <UndanganTidakAda />;
    }
    return (
      <LayarKursi judul="Hai, Nasywa" isi={pesanGalat(muatan.sebab)} terisi={false}>
        <button
          type="button"
          className="utama"
          onClick={() => {
            setMuatan({ jenis: 'memuat' });
            setPercobaan(percobaan + 1);
          }}
        >
          Coba lagi
        </button>
      </LayarKursi>
    );
  }
  if (muatan.jenis === 'siap' && duduk) {
    return <Berfoto id={id} dani={muatan.dani} simpanan={simpanan} />;
  }
  if (muatan.jenis === 'siap' && muatan.sudahSelesai) {
    return (
      <SudahSelesai
        id={id}
        simpanan={simpanan}
        onFotoLagi={() => {
          kosongkan();
          mulaiDuduk();
        }}
      />
    );
  }
  if (duduk || awal.catatan.langkah === 'lihat') {
    return (
      <LayarKursi judul="Sebentar, ya" isi="Melanjutkan yang tadi." terisi={false}>
        <button type="button" className="utama" disabled>
          Menyiapkan
        </button>
      </LayarKursi>
    );
  }
  return (
    <LayarKursi
      judul="Hai, Nasywa"
      isi="Aku sudah foto duluan. Kursi di sebelahku masih kosong."
      terisi={false}
    >
      {dalamAplikasi(navigator.userAgent) && (
        <p className="kecil">
          Kalau kameranya tidak mau menyala, buka tautan ini di Safari atau Chrome.
        </p>
      )}
      <button
        type="button"
        className="utama"
        disabled={muatan.jenis === 'memuat'}
        onClick={mulaiDuduk}
      >
        {muatan.jenis === 'memuat' ? 'Menyiapkan kursimu' : 'Duduk di sini'}
      </button>
    </LayarKursi>
  );
}

interface PropsBerfoto {
  readonly id: string;
  readonly dani: EmpatKanvas;
  readonly simpanan: Simpanan;
}

function Berfoto({ id, dani, simpanan }: PropsBerfoto) {
  const mode = useMemo(() => ({ jenis: 'nasywa', dani }) as const, [dani]);
  return (
    <FotoLaluCetak
      mode={mode}
      simpanan={simpanan}
      keDani={{
        kirim: (gambar) => kirimHasil(id, gambar),
        kabar: () =>
          `Kursinya sudah aku isi. Coba lihat, ya.\n${alamatHasil(location.origin, id, new Date())}`,
      }}
    />
  );
}

/** Tautan dibuka lagi setelah hasilnya terkirim. */
function SudahSelesai({
  id,
  simpanan,
  onFotoLagi,
}: PropsTamu & { readonly onFotoLagi: () => void }) {
  const { hasil, langsung, memuat, galat, buka, tersimpan, tandaiTersimpan } = useHasil(
    id,
    simpanan,
  );

  if (hasil) {
    return (
      <HasilFoto
        hasil={hasil}
        tersimpan={tersimpan}
        langsung={langsung}
        onTersimpan={tandaiTersimpan}
        akhir={{
          tombol: 'Foto lagi',
          judul: 'Mau foto lagi?',
          isi: 'Gambar ini baru terganti setelah kamu mengirim yang baru ke Dani.',
          lanjut: 'Ya, foto lagi',
          selaluTanya: true,
          onLanjut: onFotoLagi,
        }}
      />
    );
  }
  return (
    <LayarKursi judul="Hai lagi, Nasywa" isi="Foto kita sudah sampai ke Dani." terisi>
      <p className="kecil" role="status">
        {galat}
      </p>
      <button type="button" className="utama" disabled={memuat} onClick={buka}>
        {memuat ? 'Membuka' : 'Lihat hasilnya'}
      </button>
      <button type="button" className="tautan" onClick={onFotoLagi}>
        Foto lagi
      </button>
    </LayarKursi>
  );
}
