import type { ReactNode } from 'react';
import kursiDani from './gambar/kursi-dani.webp';
import kursi from './gambar/kursi.webp';

interface Props {
  readonly judul: string;
  readonly isi: string;
  /** Kursi A2 sudah ditempati Nasywa atau masih kosong. */
  readonly terisi: boolean;
  readonly children: ReactNode;
}

/** Judul, dua kursi bioskop, dan tombol di bawahnya. */
export function LayarKursi({ judul, isi, terisi, children }: Props) {
  return (
    <main className="izin">
      <div className="kata" aria-live="polite">
        <h1>{judul}</h1>
        <p>{isi}</p>
      </div>
      <img src={terisi ? kursi : kursiDani} alt="" className="kursi" />
      <div className="bawah">{children}</div>
    </main>
  );
}
