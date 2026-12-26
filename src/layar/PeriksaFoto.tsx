import { useState } from 'react';
import type { EmpatKanvas } from '../cetak/bahan';
import { useNama } from '../nama/nama';
import { type Mode, naskah } from '../sesi/naskah';
import { NOMOR_POSE, type NomorPose } from '../sesi/pose';
import { FotoJadi } from './Pasangan';
import { Yakin } from './Yakin';

interface Props {
  readonly mode: Mode;
  readonly foto: EmpatKanvas;
  readonly onUlangi: (pose: NomorPose) => void;
  readonly onUlangSemua: () => void;
  readonly onLanjut: () => void;
}

export function PeriksaFoto({ mode, foto, onUlangi, onUlangSemua, onLanjut }: Props) {
  const [yakin, setYakin] = useState(false);
  const { judul, lembar, lanjut } = naskah(mode.jenis, useNama()).periksa;

  return (
    <main className="periksa">
      <header className="kepala">
        <small>4 foto selesai</small>
        <h1>{judul}</h1>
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
            <FotoJadi mode={mode} pose={n} foto={foto[n]} />
          </button>
        ))}
        <p>{lembar}</p>
      </div>
      <div className="bawah">
        <button type="button" className="utama" onClick={onLanjut}>
          {lanjut}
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
