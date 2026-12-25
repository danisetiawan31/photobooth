import { useEffect, useReducer, useState } from 'react';
import { namaBerkas } from './bagikan/bagikan';
import { cetak, siapkanFrame } from './cetak/cetak';
import { BOARDING } from './frame/boarding';
import { useKamera } from './kamera/useKamera';
import { BidikKamera } from './layar/BidikKamera';
import type { Hasil } from './layar/hasil';
import { HasilFoto } from './layar/HasilFoto';
import { IzinKamera } from './layar/IzinKamera';
import { Panggung } from './layar/Panggung';
import { Pembuka } from './layar/Pembuka';
import { PeriksaFoto } from './layar/PeriksaFoto';
import { type Aksi, fotoLengkap, jalankanSesi, type Sesi, sesiAwal } from './sesi/sesi';

const FRAME = BOARDING;
const TANGGAL_LAYAR = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' });

type Cetakan = 'diam' | 'mencetak' | 'gagal';

export function App() {
  const [terbuka, setTerbuka] = useState(false);
  const [mulai, setMulai] = useState(false);
  const [cetakan, setCetakan] = useState<Cetakan>('diam');
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [tersimpan, setTersimpan] = useState(false);
  const [sesi, kirim] = useReducer(
    jalankanSesi<HTMLCanvasElement>,
    null,
    (): Sesi<HTMLCanvasElement> => sesiAwal(),
  );
  const { status, nyalakan, matikan, macet } = useKamera();
  const foto = fotoLengkap(sesi);

  // Frame diunduh selagi kalian bergaya. Bila gagal, dicoba lagi saat mencetak.
  useEffect(() => {
    if (terbuka) siapkanFrame(FRAME, new Date()).catch(() => undefined);
  }, [terbuka]);

  const adaFoto = sesi.foto.some((f) => f !== null);
  const bisaHilang = adaFoto && !tersimpan;
  useEffect(() => {
    if (!bisaHilang) return;
    const tahan = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    addEventListener('beforeunload', tahan);
    return () => {
      removeEventListener('beforeunload', tahan);
    };
  }, [bisaHilang]);

  const nyalakanKamera = async () => {
    await nyalakan();
    setMulai(true);
  };

  const ubahSesi = (aksi: Aksi<HTMLCanvasElement>) => {
    setCetakan('diam');
    kirim(aksi);
  };

  const cetakFoto = async () => {
    if (!foto) return;
    setCetakan('mencetak');
    try {
      const sekarang = new Date();
      const blob = await cetak(foto, FRAME, sekarang);
      const berkas = new File([blob], namaBerkas(sekarang), { type: blob.type });
      setHasil({
        berkas,
        alamat: URL.createObjectURL(blob),
        tanggal: TANGGAL_LAYAR.format(sekarang),
        namaFrame: FRAME.nama,
      });
      setTersimpan(false);
      setCetakan('diam');
      matikan();
    } catch {
      setCetakan('gagal');
    }
  };

  const fotoLagi = () => {
    if (hasil) URL.revokeObjectURL(hasil.alamat);
    setHasil(null);
    setTersimpan(false);
    kirim({ jenis: 'dari-awal' });
    void nyalakan();
  };

  const layar = () => {
    if (!terbuka) {
      return (
        <Pembuka
          onBuka={() => {
            setTerbuka(true);
          }}
        />
      );
    }
    if (hasil) {
      return (
        <HasilFoto
          hasil={hasil}
          tersimpan={tersimpan}
          onTersimpan={() => {
            setTersimpan(true);
          }}
          onFotoLagi={fotoLagi}
        />
      );
    }
    if (foto) {
      return (
        <PeriksaFoto
          foto={foto}
          frame={FRAME}
          gagal={cetakan === 'gagal'}
          mencetak={cetakan === 'mencetak'}
          onUlangi={(pose) => {
            ubahSesi({ jenis: 'ulangi', pose });
          }}
          onUlangSemua={() => {
            ubahSesi({ jenis: 'dari-awal' });
          }}
          onCetak={() => {
            void cetakFoto();
          }}
        />
      );
    }
    // Sebelum kamera pertama kali hidup, semua masalah dijelaskan di layar izin.
    if (!mulai || (!adaFoto && status.jenis === 'gagal')) {
      return (
        <IzinKamera
          status={status}
          onNyalakan={() => {
            void nyalakanKamera();
          }}
        />
      );
    }
    return (
      <BidikKamera
        frame={FRAME}
        status={status}
        sesi={sesi}
        kirim={kirim}
        onNyalakan={() => {
          void nyalakan();
        }}
        onMacet={macet}
      />
    );
  };

  return <Panggung terbuka={terbuka}>{layar()}</Panggung>;
}
