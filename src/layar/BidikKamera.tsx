import { type Dispatch, useEffect, useRef, useState } from 'react';
import { RASIO_LEBAR, RASIO_SEMPIT } from '../frame/daftar';
import { SKALA_GARIS } from '../frame/potong';
import { ambilFoto } from '../kamera/kamera';
import { PESAN_MASALAH } from '../kamera/masalah';
import type { StatusKamera } from '../kamera/useKamera';
import { JUMLAH_FOTO, NOMOR_POSE, type NomorPose, POSE } from '../sesi/pose';
import type { Aksi, Sesi } from '../sesi/sesi';
import { GambarFoto, RASIO_KECIL } from './GambarFoto';
import pose1 from './gambar/pose-1.webp';
import pose2 from './gambar/pose-2.webp';
import pose3 from './gambar/pose-3.webp';
import { IkonUlangi, IkonWaktu } from './Ikon';

const CONTOH: Record<NomorPose, string | null> = { 0: pose1, 1: pose2, 2: pose3, 3: null };
const LAMA_LIHAT = 1300;
const BATAS_TUNGGU = 4000;

interface Props {
  readonly status: StatusKamera;
  readonly sesi: Sesi<HTMLCanvasElement>;
  readonly kirim: Dispatch<Aksi<HTMLCanvasElement>>;
  readonly onNyalakan: () => void;
  readonly onMacet: () => void;
}

export function BidikKamera({ status, sesi, kirim, onNyalakan, onMacet }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const { fase, pose, terakhir } = sesi;
  const aliran = status.jenis === 'hidup' ? status.aliran : null;
  // Aliran yang gambarnya sudah benar-benar tampil.
  const [tampil, setTampil] = useState<MediaStream | null>(null);
  const siap = aliran !== null && tampil === aliran;
  const fotoIni = sesi.foto[pose];

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.srcObject = aliran;
    if (!aliran) return;
    const putar = () => {
      // Safari menghentikan video saat aplikasi berpindah.
      if (document.visibilityState === 'visible') v.play().catch(() => undefined);
    };
    putar();
    document.addEventListener('visibilitychange', putar);
    return () => {
      document.removeEventListener('visibilitychange', putar);
    };
  }, [aliran]);

  useEffect(() => {
    if (aliran === null || siap) return;
    const batas = setTimeout(onMacet, BATAS_TUNGGU);
    return () => {
      clearTimeout(batas);
    };
  }, [aliran, siap, onMacet]);

  useEffect(() => {
    const berhenti = () => {
      if (document.visibilityState === 'hidden') kirim({ jenis: 'batal' });
    };
    document.addEventListener('visibilitychange', berhenti);
    return () => {
      document.removeEventListener('visibilitychange', berhenti);
    };
  }, [kirim]);

  useEffect(() => {
    if (!aliran) kirim({ jenis: 'batal' });
  }, [aliran, kirim]);

  useEffect(() => {
    if (fase.jenis === 'jepret') {
      const foto = video.current ? ambilFoto(video.current) : null;
      kirim(foto ? { jenis: 'terfoto', foto } : { jenis: 'batal' });
      return;
    }
    if (fase.jenis === 'siap') return;
    const hitung = fase.jenis === 'hitung';
    const jeda = setTimeout(
      () => {
        kirim({ jenis: hitung ? 'detak' : 'lanjut' });
      },
      hitung ? 1000 : LAMA_LIHAT,
    );
    return () => {
      clearTimeout(jeda);
    };
  }, [fase, kirim]);

  const menghitung = fase.jenis === 'hitung' || fase.jenis === 'jepret';

  return (
    <main className="kamera">
      <header className="kepala" aria-live="polite">
        <small>
          Pose {pose + 1} dari {JUMLAH_FOTO}
        </small>
        <h1>{POSE[pose].judul}</h1>
        <p>{POSE[pose].petunjuk}</p>
      </header>

      <div className="bidik">
        <video
          ref={video}
          autoPlay
          muted
          playsInline
          aria-label="Tampilan kamera"
          onLoadedData={() => {
            setTampil(aliran);
          }}
        />
        {fase.jenis === 'dapat' && fotoIni ? (
          <>
            <GambarFoto foto={fotoIni} keterangan={`Foto ${pose + 1} yang baru diambil`} />
            <div className="dapat">Dapat!</div>
            <div className="kilat" />
          </>
        ) : (
          <div
            className="garis"
            style={{
              '--sempit': RASIO_SEMPIT,
              '--lebar': RASIO_LEBAR,
              '--skala': SKALA_GARIS,
            }}
          >
            <i />
            <i />
            <i />
            <i />
            {fase.jenis === 'siap' && status.jenis !== 'gagal' && (
              <p className="saran">
                {siap ? 'Pastikan wajah kalian di dalam garis' : 'Menyiapkan kamera'}
              </p>
            )}
          </div>
        )}
        {fase.jenis === 'hitung' && (
          <div className="hitungan" key={fase.sisa} role="timer">
            {fase.sisa}
          </div>
        )}
        {status.jenis === 'gagal' && (
          <div className="terhenti" role="alert">
            <h2>{PESAN_MASALAH[status.masalah].judul}</h2>
            <p>{PESAN_MASALAH[status.masalah].saran}</p>
            <button type="button" className="utama" onClick={onNyalakan}>
              Coba lagi
            </button>
          </div>
        )}
      </div>

      <div className="film">
        {NOMOR_POSE.map((n) => {
          const foto = sesi.foto[n];
          const contoh = CONTOH[n];
          return (
            <button
              key={n}
              type="button"
              className={n === pose ? 'kini' : undefined}
              disabled={!foto}
              aria-label={foto ? `Ulangi foto ${n + 1}` : `Foto ${n + 1} belum diambil`}
              onClick={() => {
                kirim({ jenis: 'ulangi', pose: n });
              }}
            >
              {foto ? (
                <GambarFoto foto={foto} rasio={RASIO_KECIL} skala={SKALA_GARIS} keterangan="" />
              ) : (
                <>
                  {contoh && <img src={contoh} alt="" />}
                  <span>{n + 1}</span>
                </>
              )}
            </button>
          );
        })}
      </div>

      <div className="alat">
        <button
          type="button"
          className="alat-kecil"
          disabled={terakhir === null}
          onClick={() => {
            if (terakhir !== null) kirim({ jenis: 'ulangi', pose: terakhir });
          }}
        >
          <IkonUlangi />
          Ulangi
        </button>
        <button
          type="button"
          className={menghitung ? 'rana stop' : 'rana'}
          aria-label={menghitung ? 'Batalkan hitungan' : 'Jepret'}
          disabled={!siap || fase.jenis === 'dapat'}
          onClick={() => {
            kirim({ jenis: menghitung ? 'batal' : 'mulai' });
          }}
        >
          <i />
        </button>
        <button
          type="button"
          className="alat-kecil"
          aria-label={`Hitungan ${sesi.detik} detik, ketuk untuk mengganti`}
          disabled={fase.jenis !== 'siap'}
          onClick={() => {
            kirim({ jenis: 'ganti-detik' });
          }}
        >
          <IkonWaktu />
          {sesi.detik} dtk
        </button>
      </div>
    </main>
  );
}
