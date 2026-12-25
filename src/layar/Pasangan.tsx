import type { ReactNode } from 'react';
import { RASIO_PARUH } from '../frame/daftar';
import { SKALA_GARIS } from '../frame/potong';
import type { Mode } from '../sesi/naskah';
import type { NomorPose } from '../sesi/pose';
import { GambarFoto, RASIO_KECIL } from './GambarFoto';
import dani1 from './gambar/dani-1.webp';
import dani2 from './gambar/dani-2.webp';
import dani3 from './gambar/dani-3.webp';
import kosong from './gambar/kosong.webp';
import nasywa1 from './gambar/nasywa-1.webp';
import nasywa2 from './gambar/nasywa-2.webp';
import nasywa3 from './gambar/nasywa-3.webp';
import pose1 from './gambar/pose-1.webp';
import pose2 from './gambar/pose-2.webp';
import pose3 from './gambar/pose-3.webp';

/** Dua orang berdampingan, Dani selalu di kiri. */
export function Berdua({ kiri, kanan }: { readonly kiri: ReactNode; readonly kanan: ReactNode }) {
  return (
    <div className="berdua">
      {kiri}
      {kanan}
    </div>
  );
}

export const KursiKosong = () => <img src={kosong} alt="" />;

const seorang = (foto: HTMLCanvasElement) => (
  <GambarFoto foto={foto} rasio={RASIO_PARUH} skala={SKALA_GARIS} keterangan="" />
);

/** Satu foto yang sudah diambil, lengkap dengan pasangannya bila foto jauhan. */
export function FotoJadi({
  mode,
  pose,
  foto,
}: {
  readonly mode: Mode;
  readonly pose: NomorPose;
  readonly foto: HTMLCanvasElement;
}) {
  switch (mode.jenis) {
    case 'bareng':
      return <GambarFoto foto={foto} rasio={RASIO_KECIL} skala={SKALA_GARIS} keterangan="" />;
    case 'dani':
      return <Berdua kiri={seorang(foto)} kanan={<KursiKosong />} />;
    case 'nasywa':
      return <Berdua kiri={seorang(mode.dani[pose])} kanan={seorang(foto)} />;
  }
}

const BARENG: Record<NomorPose, string | null> = { 0: pose1, 1: pose2, 2: pose3, 3: null };
const DANI: Record<NomorPose, string | null> = { 0: dani1, 1: dani2, 2: dani3, 3: null };
const NASYWA: Record<NomorPose, string | null> = { 0: nasywa1, 1: nasywa2, 2: nasywa3, 3: null };

const gambar = (alamat: string | null) => (alamat === null ? <i /> : <img src={alamat} alt="" />);

/** Contoh gaya untuk foto yang belum diambil. */
export function ContohPose({ mode, pose }: { readonly mode: Mode; readonly pose: NomorPose }) {
  switch (mode.jenis) {
    case 'bareng':
      return gambar(BARENG[pose]);
    case 'dani':
      return <Berdua kiri={gambar(DANI[pose])} kanan={gambar(NASYWA[pose])} />;
    case 'nasywa':
      return <Berdua kiri={seorang(mode.dani[pose])} kanan={gambar(NASYWA[pose])} />;
  }
}
