import { useState } from 'react';
import type { EmpatKanvas } from '../cetak/cetak';
import { SKALA_GARIS } from '../frame/potong';
import { NOMOR_POSE, type NomorPose } from '../sesi/pose';
import { GambarFoto, RASIO_KECIL } from './GambarFoto';
import { Yakin } from './Yakin';

interface Props {
  readonly foto: EmpatKanvas;
  readonly onUlangi: (pose: NomorPose) => void;
  readonly onUlangSemua: () => void;
  readonly onLanjut: () => void;
}

export function PeriksaFoto({ foto, onUlangi, onUlangSemua, onLanjut }: Props) {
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
            onClick={() => {
              onUlangi(n);
            }}
          >
            <GambarFoto foto={foto[n]} rasio={RASIO_KECIL} skala={SKALA_GARIS} keterangan="" />
          </button>
        ))}
        <p>Dani &amp; Nasywa</p>
      </div>
      <div className="bawah">
        <button type="button" className="utama" onClick={onLanjut}>
          Pilih framenya
        </button>
        <button
          type="button"
          className="tautan"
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
