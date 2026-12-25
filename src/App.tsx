import { useEffect, useReducer, useState } from 'react';
import { namaBerkas } from './bagikan/bagikan';
import { cetak, siapkanFrame } from './cetak/cetak';
import { FRAME } from './frame/daftar';
import type { Frame } from './frame/frame';
import { useKamera } from './kamera/useKamera';
import { BidikKamera } from './layar/BidikKamera';
import type { Hasil } from './layar/hasil';
import { HasilFoto } from './layar/HasilFoto';
import { IzinKamera } from './layar/IzinKamera';
import { Panggung } from './layar/Panggung';
import { Pembuka } from './layar/Pembuka';
import { PeriksaFoto } from './layar/PeriksaFoto';
import { PilihFrame } from './layar/PilihFrame';
import { type Aksi, fotoLengkap, jalankanSesi, type Sesi, sesiAwal } from './sesi/sesi';

const TANGGAL_LAYAR = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' });

type Cetakan = 'diam' | 'mencetak' | 'gagal';

export function App() {
  const [terbuka, setTerbuka] = useState(false);
  const [mulai, setMulai] = useState(false);
  /** Foto sudah diperiksa, sekarang memilih frame. */
  const [memilih, setMemilih] = useState(false);
  const [frame, setFrame] = useState<Frame>(FRAME[0]);
  const [tanggal, setTanggal] = useState(() => new Date());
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

  // Gambar kecil semua frame diunduh selagi kalian bergaya. Yang gagal dicoba lagi nanti.
  useEffect(() => {
    if (!mulai) return;
    for (const f of FRAME) siapkanFrame(f, new Date(), 'kecil').catch(() => undefined);
  }, [mulai]);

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
    kirim(aksi);
    // Kamera sudah dimatikan bila sebelumnya pernah mencetak.
    if (status.jenis === 'mati') void nyalakan();
  };

  const pilihFrame = (pilihan: Frame) => {
    setCetakan('diam');
    setFrame(pilihan);
  };

  const buangHasil = () => {
    if (hasil) URL.revokeObjectURL(hasil.alamat);
    setHasil(null);
    setTersimpan(false);
  };

  const cetakFoto = async () => {
    if (!foto) return;
    setCetakan('mencetak');
    try {
      const blob = await cetak(foto, frame, tanggal);
      const berkas = new File([blob], namaBerkas(new Date()), { type: blob.type });
      setHasil({
        berkas,
        alamat: URL.createObjectURL(blob),
        tanggal: TANGGAL_LAYAR.format(tanggal),
        namaFrame: frame.nama,
      });
      setTersimpan(false);
      setCetakan('diam');
      matikan();
    } catch {
      setCetakan('gagal');
    }
  };

  const fotoLagi = () => {
    buangHasil();
    setMemilih(false);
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
          onGantiFrame={buangHasil}
          onFotoLagi={fotoLagi}
        />
      );
    }
    if (foto && memilih) {
      return (
        <PilihFrame
          semua={FRAME}
          pilihan={frame}
          foto={foto}
          tanggal={tanggal}
          gagal={cetakan === 'gagal'}
          mencetak={cetakan === 'mencetak'}
          onPilih={pilihFrame}
          onPakai={() => {
            void cetakFoto();
          }}
          onKembali={() => {
            setCetakan('diam');
            setMemilih(false);
          }}
        />
      );
    }
    if (foto) {
      return (
        <PeriksaFoto
          foto={foto}
          onUlangi={(pose) => {
            ubahSesi({ jenis: 'ulangi', pose });
          }}
          onUlangSemua={() => {
            ubahSesi({ jenis: 'dari-awal' });
          }}
          onLanjut={() => {
            setTanggal(new Date());
            setMemilih(true);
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
