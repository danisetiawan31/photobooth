import { useState } from 'react';
import { pesanGalat } from '../jauhan/kiriman';
import { GambarFoto } from './GambarFoto';
import type { Hasil } from './hasil';
import { IkonKiri } from './Ikon';

interface Props {
  readonly hasil: Hasil;
  /** Semua foto di HP ini, termasuk foto tambahan. */
  readonly foto: readonly HTMLCanvasElement[];
  readonly kirim: (
    foto: readonly HTMLCanvasElement[],
    onMaju: (nomor: number) => void,
  ) => Promise<void>;
  readonly onTerkirim: () => void;
  readonly onKembali: () => void;
}

/** Yang diundang menentukan sendiri apa yang keluar dari HP-nya. */
export function KirimVersi({ hasil, foto, kirim, onTerkirim, onKembali }: Props) {
  const [pilihan, setPilihan] = useState<'semua' | 'hasil' | null>(null);
  const [mengirim, setMengirim] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  const mulai = async () => {
    const ikut = pilihan === 'semua' ? foto : [];
    setGalat(null);
    setMengirim('Mengirim');
    try {
      await kirim(ikut, (nomor) => {
        setMengirim(`Mengirim foto ${nomor} dari ${ikut.length}`);
      });
    } catch (sebab) {
      setGalat(`${pesanGalat(sebab)} Fotonya tetap aman.`);
      setMengirim(null);
      return;
    }
    onTerkirim();
  };

  const kartu = (nilai: 'semua' | 'hasil') => ({
    type: 'radio' as const,
    name: 'kiriman',
    checked: pilihan === nilai,
    disabled: mengirim !== null,
    onChange: () => {
      setPilihan(nilai);
    },
  });

  return (
    <main className="kirim-versi">
      <header className="kepala">
        <button
          type="button"
          className="bulat"
          aria-label="Kembali ke hasil"
          disabled={mengirim !== null}
          onClick={onKembali}
        >
          <IkonKiri />
        </button>
        <h1>Kirim ke Dani</h1>
      </header>
      <div className="ruang-hasil">
        <img src={hasil.alamat} alt="Hasil yang akan dikirim" />
      </div>
      <fieldset className="yang-dikirim" aria-label="Yang dikirim">
        <label>
          <input {...kartu('semua')} />
          <span>
            <strong>Hasil dan semua fotoku</strong>
            Dani bisa menyusun versinya sendiri
            <span className="barisan" style={{ '--jumlah': foto.length }}>
              {foto.map((f, i) => (
                <GambarFoto key={i} foto={f} rasio={848 / 652} keterangan="" />
              ))}
            </span>
          </span>
        </label>
        <label>
          <input {...kartu('hasil')} />
          <span>
            <strong>Hasilnya saja</strong>
            Foto aslimu tetap di HP ini
          </span>
        </label>
      </fieldset>
      <p className="kecil" role="status">
        {galat ?? 'Kiriman terhapus otomatis setelah 7 hari.'}
      </p>
      <div className="bawah">
        <button
          type="button"
          className="utama"
          disabled={pilihan === null || mengirim !== null}
          onClick={() => {
            void mulai();
          }}
        >
          {mengirim ??
            (pilihan === null ? 'Pilih yang mau dikirim' : galat ? 'Coba lagi' : 'Kirim')}
        </button>
      </div>
    </main>
  );
}
