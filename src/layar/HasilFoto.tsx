import { useState } from 'react';
import { bagikan, bisaBagikan, perangkatApple, unduh } from '../bagikan/bagikan';
import type { Hasil } from './hasil';
import { Yakin } from './Yakin';

interface Props {
  readonly hasil: Hasil;
  readonly tersimpan: boolean;
  readonly onTersimpan: () => void;
  readonly onGantiFrame: () => void;
  readonly onFotoLagi: () => void;
}

const tenang = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const layarSentuh = () => matchMedia('(pointer: coarse)').matches;

export function HasilFoto({ hasil, tersimpan, onTersimpan, onGantiFrame, onFotoLagi }: Props) {
  const [mencetak, setMencetak] = useState(() => !tenang());
  const [pesan, setPesan] = useState<string | null>(null);
  const [penuh, setPenuh] = useState(false);
  const [yakin, setYakin] = useState(false);
  const [dukung] = useState(() => bisaBagikan(hasil.berkas));
  const [apple] = useState(() => perangkatApple(navigator.userAgent, navigator.maxTouchPoints));

  const kirim = async () => {
    const h = await bagikan(hasil.berkas);
    if (h === 'terkirim') onTersimpan();
    if (h === 'gagal') setPenuh(true);
  };

  const simpan = () => {
    if (!apple) {
      unduh(hasil.alamat, hasil.berkas.name);
      onTersimpan();
      setPesan('Gambarnya sudah diunduh.');
      return;
    }
    // Di iPhone, menyimpan ke galeri hanya bisa lewat menu berbagi.
    if (!dukung) {
      setPenuh(true);
      return;
    }
    setPesan('Di menu berbagi, pilih Simpan Gambar.');
    void kirim();
  };

  return (
    <main className="hasil">
      <div className="mesin" aria-hidden="true">
        <i className={mencetak ? 'sibuk' : undefined} />
      </div>
      <div className="keluar">
        <img
          src={hasil.alamat}
          alt={`Foto Dani dan Nasywa di frame ${hasil.namaFrame}`}
          className={mencetak ? 'kertas sibuk' : 'kertas'}
          onAnimationEnd={() => {
            setMencetak(false);
          }}
        />
      </div>
      <div className="kata" aria-live="polite">
        <h1>{mencetak ? 'Lagi dicetak' : 'Ini kita'}</h1>
        <p>{mencetak ? 'Sebentar, ya.' : (pesan ?? hasil.tanggal)}</p>
      </div>
      <div className={mencetak ? 'bawah tunggu' : 'bawah'}>
        <button type="button" className="utama" disabled={mencetak} onClick={simpan}>
          {layarSentuh() ? 'Simpan ke HP' : 'Simpan gambar'}
        </button>
        <div className="sebaris">
          {dukung && (
            <button
              type="button"
              className="kedua"
              disabled={mencetak}
              onClick={() => {
                void kirim();
              }}
            >
              Bagikan
            </button>
          )}
          <button type="button" className="kedua" disabled={mencetak} onClick={onGantiFrame}>
            Ganti frame
          </button>
        </div>
        <button
          type="button"
          className="tautan"
          disabled={mencetak}
          onClick={() => {
            if (tersimpan) onFotoLagi();
            else setYakin(true);
          }}
        >
          Foto lagi
        </button>
      </div>
      {penuh && (
        <div className="penuh" role="dialog" aria-modal="true" aria-label="Simpan gambar">
          <p>Tekan lama gambarnya, lalu pilih simpan.</p>
          <img src={hasil.alamat} alt="Hasil foto ukuran penuh" />
          <button
            type="button"
            className="utama"
            onClick={() => {
              setPenuh(false);
              onTersimpan();
            }}
          >
            Selesai
          </button>
        </div>
      )}
      {yakin && (
        <Yakin
          judul="Gambarnya belum disimpan"
          isi="Kalau foto lagi sekarang, gambar ini hilang."
          lanjut="Ya, foto lagi"
          onLanjut={onFotoLagi}
          onBatal={() => {
            setYakin(false);
          }}
        />
      )}
    </main>
  );
}
