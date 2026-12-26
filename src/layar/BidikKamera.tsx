import { type CSSProperties, type Dispatch, useEffect, useRef, useState } from 'react';
import { amanSeorang, rasioSeorang } from '../frame/aman';
import { RASIO_LEBAR, RASIO_PARUH, RASIO_SEMPIT } from '../frame/daftar';
import { SKALA_GARIS } from '../frame/potong';
import { ambilFoto } from '../kamera/kamera';
import { PESAN_MASALAH } from '../kamera/masalah';
import type { StatusKamera } from '../kamera/useKamera';
import { useNama } from '../nama/nama';
import { type Mode, naskah } from '../sesi/naskah';
import { JUMLAH_FOTO, NOMOR_POSE } from '../sesi/pose';
import type { Aksi, Sesi } from '../sesi/sesi';
import { GambarFoto } from './GambarFoto';
import { IkonUlangi, IkonWaktu } from './Ikon';
import { Berdua, ContohPose, FotoJadi, KursiKosong } from './Pasangan';

const LAMA_LIHAT = 1300;
const BATAS_TUNGGU = 4000;

const GARIS_BERDUA: CSSProperties = {
  '--sempit': RASIO_SEMPIT,
  '--lebar': RASIO_LEBAR,
  '--skala': SKALA_GARIS,
};

function garisSeorang(rasioKamera: number): CSSProperties {
  const { w, h } = amanSeorang(rasioKamera);
  return { width: `${w * 100}%`, height: `${h * 100}%` };
}

interface Props {
  readonly mode: Mode;
  readonly status: StatusKamera;
  readonly sesi: Sesi<HTMLCanvasElement>;
  readonly kirim: Dispatch<Aksi<HTMLCanvasElement>>;
  readonly onNyalakan: () => void;
  readonly onMacet: () => void;
}

export function BidikKamera({ mode, status, sesi, kirim, onNyalakan, onMacet }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const { fase, pose, terakhir } = sesi;
  const aliran = status.jenis === 'hidup' ? status.aliran : null;
  // Aliran yang gambarnya sudah benar-benar tampil.
  const [tampil, setTampil] = useState<MediaStream | null>(null);
  const siap = aliran !== null && tampil === aliran;
  const [rasioKamera, setRasioKamera] = useState(3 / 4);
  const fotoIni = sesi.foto[pose];
  const seorang = mode.jenis !== 'bareng';
  const kata = naskah(mode.jenis, useNama());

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
      const v = video.current;
      const foto = v && ambilFoto(v, seorang ? rasioSeorang(rasioKamera) : undefined);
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
  }, [fase, kirim, seorang, rasioKamera]);

  const menghitung = fase.jenis === 'hitung' || fase.jenis === 'jepret';

  const bidikan = (
    <div className="bidikan">
      <video
        ref={video}
        autoPlay
        muted
        playsInline
        aria-label="Tampilan kamera"
        onLoadedData={(e) => {
          const { videoWidth, videoHeight } = e.currentTarget;
          if (videoHeight > 0) setRasioKamera(videoWidth / videoHeight);
          setTampil(aliran);
        }}
      />
      {fase.jenis === 'dapat' && fotoIni ? (
        <GambarFoto
          foto={fotoIni}
          {...(seorang ? { rasio: RASIO_PARUH } : {})}
          keterangan={`Foto ${pose + 1} yang baru diambil`}
        />
      ) : (
        <div className="garis" style={seorang ? garisSeorang(rasioKamera) : GARIS_BERDUA}>
          <i />
          <i />
          <i />
          <i />
          {fase.jenis === 'siap' && status.jenis !== 'gagal' && (
            <p className="saran">{siap ? kata.garis : 'Menyiapkan kamera'}</p>
          )}
        </div>
      )}
    </div>
  );

  return (
    <main className="kamera">
      <header className="kepala" aria-live="polite">
        <small>
          Pose {pose + 1} dari {JUMLAH_FOTO}
        </small>
        <h1>{kata.pose[pose].judul}</h1>
        <p>{kata.pose[pose].petunjuk}</p>
      </header>

      <div className={seorang ? 'bidik dua' : 'bidik'}>
        {mode.jenis === 'dani' && <Berdua kiri={bidikan} kanan={<KursiKosong />} />}
        {mode.jenis === 'nasywa' && (
          <Berdua
            kiri={
              <GambarFoto
                foto={mode.dani[pose]}
                rasio={RASIO_PARUH}
                keterangan={`Foto ${pose + 1} Dani`}
              />
            }
            kanan={bidikan}
          />
        )}
        {mode.jenis === 'bareng' && bidikan}
        {fase.jenis === 'dapat' && (
          <>
            <div className="dapat">Dapat!</div>
            <div className="kilat" />
          </>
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
                <FotoJadi mode={mode} pose={n} foto={foto} />
              ) : (
                <>
                  <ContohPose mode={mode} pose={n} />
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
