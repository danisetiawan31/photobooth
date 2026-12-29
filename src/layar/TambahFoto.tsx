import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { amanTambahan, rasioSeorang } from '../frame/aman';
import { ambilFoto } from '../kamera/kamera';
import { PESAN_MASALAH } from '../kamera/masalah';
import type { Kamera } from '../kamera/useKamera';
import { useTayangan } from '../kamera/useTayangan';
import { GAGAL_GANTI, GARIS_BERDUA } from './BidikKamera';
import { PutarKamera } from './PutarKamera';

const HITUNGAN = 3;

interface Props {
  readonly kamera: Kamera;
  /** Hanya satu orang di depan kamera. */
  readonly seorang: boolean;
  readonly onFoto: (foto: HTMLCanvasElement) => void;
  readonly onBatal: () => void;
}

/** Menjepret satu foto lagi tanpa mengganti foto yang sudah ada. */
export function TambahFoto({ kamera, seorang, onFoto, onBatal }: Props) {
  const { status, arah, gagalGanti } = kamera;
  const dialog = useRef<HTMLDialogElement>(null);
  const { video, siap, rasioKamera, onLoadedData } = useTayangan(status, kamera.macet);
  const [sisa, setSisa] = useState<number | null>(null);
  const rasio = rasioSeorang(rasioKamera);
  const aman = amanTambahan(rasioKamera);
  const bentuk: CSSProperties = seorang ? { '--rasio': rasio } : {};

  useEffect(() => {
    const d = dialog.current;
    d?.showModal();
    return () => {
      d?.close();
    };
  }, []);

  useEffect(() => {
    if (sisa === null) return;
    const jeda = setTimeout(() => {
      if (sisa > 1) {
        setSisa(sisa - 1);
        return;
      }
      const foto = video.current && ambilFoto(video.current, arah, seorang ? rasio : undefined);
      if (foto) onFoto(foto);
      else setSisa(null);
    }, 1000);
    return () => {
      clearTimeout(jeda);
    };
  }, [sisa, video, arah, seorang, rasio, onFoto]);

  useEffect(() => {
    const berhenti = () => {
      if (document.visibilityState === 'hidden') setSisa(null);
    };
    document.addEventListener('visibilitychange', berhenti);
    return () => {
      document.removeEventListener('visibilitychange', berhenti);
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="tambah"
      aria-labelledby="tambah-judul"
      onCancel={(e) => {
        e.preventDefault();
        onBatal();
      }}
    >
      <header className="kepala">
        <h2 id="tambah-judul">Tambah foto</h2>
        <p>Foto yang lama tetap ada.</p>
      </header>
      <div className="ruang-bidik">
        <div className={seorang ? 'bidik seorang' : 'bidik'} style={bentuk}>
          <video
            ref={video}
            className={arah}
            autoPlay
            muted
            playsInline
            aria-label="Tampilan kamera"
            onLoadedData={onLoadedData}
          />
          <div
            className="garis"
            style={
              seorang ? { width: `${aman.w * 100}%`, height: `${aman.h * 100}%` } : GARIS_BERDUA
            }
          >
            <i />
            <i />
            <i />
            <i />
            {!siap && status.jenis !== 'gagal' && <p className="saran">Menyiapkan kamera</p>}
            {siap && sisa === null && gagalGanti && <p className="saran">{GAGAL_GANTI}</p>}
          </div>
          {sisa === null && <PutarKamera kamera={kamera} siap={siap} />}
          {sisa !== null && (
            <div className="hitungan" key={sisa} role="timer">
              {sisa}
            </div>
          )}
          {status.jenis === 'gagal' && (
            <div className="terhenti" role="alert">
              <h2>{PESAN_MASALAH[status.masalah].judul}</h2>
              <p>{PESAN_MASALAH[status.masalah].saran}</p>
              <button
                type="button"
                className="utama"
                onClick={() => {
                  void kamera.nyalakan();
                }}
              >
                Coba lagi
              </button>
            </div>
          )}
        </div>
      </div>
      <button
        type="button"
        className={sisa === null ? 'rana' : 'rana stop'}
        aria-label={sisa === null ? 'Jepret' : 'Batalkan hitungan'}
        disabled={!siap}
        onClick={() => {
          setSisa(sisa === null ? HITUNGAN : null);
        }}
      >
        <i />
      </button>
      <button type="button" className="kedua" onClick={onBatal}>
        Batal
      </button>
    </dialog>
  );
}
