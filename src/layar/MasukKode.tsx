import { useState } from 'react';
import { periksaKode, pesanGalat } from '../jauhan/kiriman';

interface Props {
  readonly onBenar: (kode: string) => void;
  /** Kosong bila kembali berarti kehilangan foto yang sudah diambil. */
  readonly onBatal?: () => void;
}

/** Hanya pemegang kode yang bisa membuat undangan, supaya jatah gratisnya tidak dipakai orang lain. */
export function MasukKode({ onBenar, onBatal }: Props) {
  const [kode, setKode] = useState('');
  const [memeriksa, setMemeriksa] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  const periksa = async () => {
    setMemeriksa(true);
    setGalat(null);
    try {
      await periksaKode(kode);
      onBenar(kode);
    } catch (sebab) {
      setGalat(pesanGalat(sebab));
      setMemeriksa(false);
    }
  };

  return (
    <main className="kode">
      <div className="kata">
        <h1>Kode rahasiamu</h1>
        <p>Cukup sekali di perangkat ini. Nasywa tidak perlu kode.</p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void periksa();
        }}
      >
        <label htmlFor="kode">Kode</label>
        <input
          id="kode"
          type="password"
          autoComplete="current-password"
          value={kode}
          aria-invalid={galat !== null}
          aria-describedby="galat-kode"
          onChange={(e) => {
            setKode(e.target.value);
            setGalat(null);
          }}
        />
        <p id="galat-kode" role="alert">
          {galat}
        </p>
        <button type="submit" className="utama" disabled={memeriksa || kode === ''}>
          {memeriksa ? 'Memeriksa' : 'Masuk'}
        </button>
        {onBatal && (
          <button type="button" className="tautan" onClick={onBatal}>
            Kembali
          </button>
        )}
      </form>
    </main>
  );
}
