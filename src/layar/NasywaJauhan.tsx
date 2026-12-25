import { useEffect, useMemo, useState } from 'react';
import { namaBerkas } from '../bagikan/bagikan';
import type { Bahan, EmpatKanvas } from '../cetak/bahan';
import { FRAME } from '../frame/daftar';
import type { Frame } from '../frame/frame';
import { useFrameKecil } from '../frame/useFrameKecil';
import { dalamAplikasi } from '../jauhan/alamat';
import {
  adaHasil,
  ambilFotoDani,
  ambilHasil,
  GagalKirim,
  kirimHasil,
  pesanGalat,
} from '../jauhan/kiriman';
import type { Mode } from '../sesi/naskah';
import { useSesiFoto } from '../sesi/useSesiFoto';
import { AmbilFoto } from './AmbilFoto';
import { CetakFoto } from './CetakFoto';
import { buatHasil, type Hasil } from './hasil';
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
  const [muatan, setMuatan] = useState<Muatan>({ jenis: 'memuat' });
  const [percobaan, setPercobaan] = useState(0);
  const [duduk, setDuduk] = useState(false);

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
  if (muatan.jenis === 'siap' && duduk) return <Berfoto id={id} dani={muatan.dani} />;
  if (muatan.jenis === 'siap' && muatan.sudahSelesai) {
    return (
      <SudahSelesai
        id={id}
        onFotoLagi={() => {
          setDuduk(true);
        }}
      />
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
        onClick={() => {
          setDuduk(true);
        }}
      >
        {muatan.jenis === 'memuat' ? 'Menyiapkan kursimu' : 'Duduk di sini'}
      </button>
    </LayarKursi>
  );
}

function Berfoto({ id, dani }: { readonly id: string; readonly dani: EmpatKanvas }) {
  const sesiFoto = useSesiFoto('nasywa');
  const mode = useMemo((): Mode => ({ jenis: 'nasywa', dani }), [dani]);
  const [bahan, setBahan] = useState<Bahan | null>(null);
  const [frame, setFrame] = useState<Frame>(FRAME[0]);
  const [tanggal, setTanggal] = useState(() => new Date());
  useFrameKecil(sesiFoto.mulai);

  if (!bahan) {
    return (
      <AmbilFoto
        mode={mode}
        sesiFoto={sesiFoto}
        onLanjut={(nasywa) => {
          setTanggal(new Date());
          setBahan({ jenis: 'jauhan', dani, nasywa });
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
      kirimKeDani={(gambar) => kirimHasil(id, gambar)}
    />
  );
}

/** Tautan dibuka lagi setelah hasilnya terkirim. */
function SudahSelesai({
  id,
  onFotoLagi,
}: {
  readonly id: string;
  readonly onFotoLagi: () => void;
}) {
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [tersimpan, setTersimpan] = useState(false);
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  const buka = async () => {
    setMemuat(true);
    setGalat(null);
    try {
      setHasil(buatHasil(await ambilHasil(id), namaBerkas(new Date()), new Date(), null));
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
      <button type="button" className="tautan" onClick={onFotoLagi}>
        Foto lagi
      </button>
    </LayarKursi>
  );
}
