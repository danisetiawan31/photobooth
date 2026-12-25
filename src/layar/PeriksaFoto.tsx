import { useState } from 'react';
import type { EmpatKanvas } from '../cetak/cetak';
import { type Frame, rasioKotak } from '../frame/frame';
import { SKALA_GARIS } from '../frame/potong';
import { NOMOR_POSE, type NomorPose } from '../sesi/pose';
import { GambarFoto } from './GambarFoto';
import { Yakin } from './Yakin';

interface Props {
  readonly foto: EmpatKanvas;
  readonly frame: Frame;
  readonly gagal: boolean;
  readonly mencetak: boolean;
  readonly onUlangi: (pose: NomorPose) => void;
  readonly onUlangSemua: () => void;
  readonly onCetak: () => void;
}

export function PeriksaFoto(props: Props) {
  const { foto, frame, gagal, mencetak, onUlangi, onUlangSemua, onCetak } = props;
  const [yakin, setYakin] = useState(false);

  return (
    <main className="periksa">
      <header className="kepala">
        <small>4 foto selesai</small>
        <h1>Bagus semua</h1>
        <p>Ketuk foto yang mau diulang.</p>
      </header>
      <div className="lembar">
        {NOMOR_POSE.map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`Ulangi foto ${n + 1}`}
            disabled={mencetak}
            onClick={() => {
              onUlangi(n);
            }}
          >
            <GambarFoto
              foto={foto[n]}
              rasio={rasioKotak(frame)}
              skala={SKALA_GARIS}
              keterangan=""
            />
          </button>
        ))}
        <p>Dani &amp; Nasywa</p>
      </div>
      <div className="bawah">
        {gagal && (
          <p className="kecil" role="alert">
            Framenya belum termuat. Fotonya aman, periksa internet lalu coba lagi.
          </p>
        )}
        <button type="button" className="utama" disabled={mencetak} onClick={onCetak}>
          {mencetak ? 'Menyiapkan' : gagal ? 'Coba lagi' : 'Cetak fotonya'}
        </button>
        <button
          type="button"
          className="tautan"
          disabled={mencetak}
          onClick={() => {
            setYakin(true);
          }}
        >
          Foto ulang semua
        </button>
      </div>
      {yakin && (
        <Yakin
          judul="Foto ulang semua?"
          isi="Keempat foto ini akan dihapus."
          lanjut="Ya, foto ulang semua"
          onLanjut={onUlangSemua}
          onBatal={() => {
            setYakin(false);
          }}
        />
      )}
    </main>
  );
}
