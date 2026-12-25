import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { type EmpatKanvas, siapkanFrame } from '../cetak/cetak';
import type { Frame, JenisFrame } from '../frame/frame';
import { IkonKanan, IkonKiri } from './Ikon';
import { PratinjauFrame } from './PratinjauFrame';

const JENIS: readonly { readonly id: JenisFrame; readonly nama: string }[] = [
  { id: 'keren', nama: 'Keren' },
  { id: 'musik', nama: 'Musik' },
  { id: 'lucu', nama: 'Lucu' },
];
const JARAK_GESER = 40;
const JEDA_SIAPKAN = 400;

interface Props {
  readonly semua: readonly Frame[];
  readonly pilihan: Frame;
  readonly foto: EmpatKanvas;
  readonly tanggal: Date;
  readonly gagal: boolean;
  readonly mencetak: boolean;
  readonly onPilih: (frame: Frame) => void;
  readonly onPakai: () => void;
  readonly onKembali: () => void;
}

/** Salinan kecil supaya sepuluh pratinjau tidak berat di HP. */
function kecilkan(foto: EmpatKanvas): EmpatKanvas {
  const satu = (asal: HTMLCanvasElement) => {
    const skala = Math.min(1, 640 / Math.max(asal.width, asal.height));
    const kanvas = document.createElement('canvas');
    kanvas.width = Math.round(asal.width * skala);
    kanvas.height = Math.round(asal.height * skala);
    const c = kanvas.getContext('2d');
    if (c) {
      c.imageSmoothingQuality = 'high';
      c.drawImage(asal, 0, 0, kanvas.width, kanvas.height);
    }
    return kanvas;
  };
  return [satu(foto[0]), satu(foto[1]), satu(foto[2]), satu(foto[3])];
}

export function PilihFrame(props: Props) {
  const { semua, pilihan, foto, tanggal, gagal, mencetak, onPilih, onPakai, onKembali } = props;
  const [kecil] = useState(() => kecilkan(foto));
  const awalGeser = useRef<number | null>(null);
  const baruGeser = useRef(false);
  const letak = semua.findIndex((f) => f.id === pilihan.id);

  // Gambar penuh frame yang sedang dilihat diunduh lebih dulu, supaya mencetaknya cepat.
  useEffect(() => {
    const jeda = setTimeout(() => {
      siapkanFrame(pilihan, tanggal).catch(() => undefined);
    }, JEDA_SIAPKAN);
    return () => {
      clearTimeout(jeda);
    };
  }, [pilihan, tanggal]);

  const pindah = (arah: 1 | -1) => {
    const tujuan = semua[letak + arah];
    if (tujuan && !mencetak) onPilih(tujuan);
  };

  const selesaiGeser = (e: PointerEvent) => {
    if (awalGeser.current === null) return;
    const jauh = e.clientX - awalGeser.current;
    awalGeser.current = null;
    if (Math.abs(jauh) < JARAK_GESER) return;
    baruGeser.current = true;
    pindah(jauh < 0 ? 1 : -1);
  };

  return (
    <main className="pilih">
      <header className="kepala">
        <button
          type="button"
          className="bulat"
          aria-label="Kembali ke foto"
          disabled={mencetak}
          onClick={onKembali}
        >
          <IkonKiri />
        </button>
        <h1>Pilih framenya</h1>
      </header>

      <div className="jenis" role="group" aria-label="Jenis frame">
        {JENIS.map((j) => (
          <button
            key={j.id}
            type="button"
            aria-pressed={pilihan.jenis === j.id}
            disabled={mencetak}
            onClick={() => {
              const pertama = semua.find((f) => f.jenis === j.id);
              if (pertama && pilihan.jenis !== j.id) onPilih(pertama);
            }}
          >
            {j.nama}
          </button>
        ))}
      </div>

      <div
        className="deret"
        onPointerDown={(e) => {
          awalGeser.current = e.clientX;
          baruGeser.current = false;
        }}
        onPointerUp={selesaiGeser}
        onPointerCancel={() => {
          awalGeser.current = null;
        }}
      >
        {semua.map((f, i) => {
          const jarak = Math.max(-2, Math.min(2, i - letak));
          return (
            <button
              key={f.id}
              type="button"
              className="kartu"
              data-jarak={jarak}
              aria-label={f.nama}
              aria-current={jarak === 0}
              tabIndex={Math.abs(jarak) > 1 ? -1 : 0}
              disabled={mencetak}
              onClick={() => {
                // Menggeser di atas kartu bukan berarti memilih kartu itu.
                if (!baruGeser.current && jarak !== 0) onPilih(f);
                baruGeser.current = false;
              }}
            >
              <PratinjauFrame foto={kecil} frame={f} tanggal={tanggal} />
            </button>
          );
        })}
      </div>

      <div className="nama">
        <button
          type="button"
          className="bulat"
          aria-label="Frame sebelumnya"
          disabled={mencetak || letak === 0}
          onClick={() => {
            pindah(-1);
          }}
        >
          <IkonKiri />
        </button>
        <div aria-live="polite">
          <h2>{pilihan.nama}</h2>
          <p>{pilihan.rasa}</p>
        </div>
        <button
          type="button"
          className="bulat"
          aria-label="Frame berikutnya"
          disabled={mencetak || letak === semua.length - 1}
          onClick={() => {
            pindah(1);
          }}
        >
          <IkonKanan />
        </button>
      </div>

      <div className="bawah">
        {gagal && (
          <p className="kecil" role="alert">
            Framenya belum termuat. Fotonya aman, periksa internet lalu coba lagi.
          </p>
        )}
        <button type="button" className="utama" disabled={mencetak} onClick={onPakai}>
          {mencetak ? 'Menyiapkan' : gagal ? 'Coba lagi' : 'Pakai frame ini'}
        </button>
      </div>
    </main>
  );
}
