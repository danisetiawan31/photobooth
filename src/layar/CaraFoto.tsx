import { useState } from 'react';
import bareng from './gambar/kartu-bareng.webp';
import jauhan from './gambar/kartu-jauhan.webp';

export type Cara = 'bareng' | 'jauhan';

interface Props {
  /** Pilihan sebelumnya, atau null bila tirai baru saja dibuka. */
  readonly awal: Cara | null;
  readonly adaUndangan: boolean;
  readonly onPilih: (cara: Cara) => void;
}

export function CaraFoto({ awal, adaUndangan, onPilih }: Props) {
  const [cara, setCara] = useState(awal);
  const kartu = [
    { id: 'bareng', judul: 'Lagi bareng', isi: 'Satu HP, 4 foto berdua', gambar: bareng },
    {
      id: 'jauhan',
      judul: 'Lagi jauhan',
      isi: adaUndangan ? 'Undanganmu masih terbuka' : 'Kamu dulu, lalu kirim tautan',
      gambar: jauhan,
    },
  ] as const;

  return (
    <main className={awal === null ? 'cara baru' : 'cara'}>
      <h1>Mau foto gimana?</h1>
      <div className="pilihan" role="radiogroup" aria-label="Cara foto">
        {kartu.map((k) => (
          <label key={k.id}>
            <input
              type="radio"
              name="cara"
              checked={cara === k.id}
              onChange={() => {
                setCara(k.id);
              }}
            />
            <img src={k.gambar} alt="" />
            <span>
              <strong>{k.judul}</strong>
              <small>{k.isi}</small>
            </span>
          </label>
        ))}
      </div>
      <button
        type="button"
        className="utama"
        disabled={cara === null}
        onClick={() => {
          if (cara) onPilih(cara);
        }}
      >
        {cara ? 'Lanjut' : 'Pilih salah satu'}
      </button>
    </main>
  );
}
