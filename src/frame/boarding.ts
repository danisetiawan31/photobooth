import gambar from './boarding.webp';
import type { Frame } from './frame';
import { nomorPenerbangan, tanggalFrame } from './tanggal';

const HURUF = "700 37px Archivo, 'Helvetica Neue', Arial, sans-serif";
const DASAR = 542;

export const BOARDING: Frame = {
  nama: 'Boarding pass',
  gambar,
  kotak: [
    { x: 106, y: 614, w: 426, h: 348 },
    { x: 548, y: 614, w: 426, h: 348 },
    { x: 106, y: 978, w: 426, h: 348 },
    { x: 548, y: 978, w: 426, h: 348 },
  ],
  teks: (tanggal) => [
    { isi: nomorPenerbangan(tanggal), x: 106, y: DASAR, huruf: HURUF, warna: '#14234A' },
    { isi: tanggalFrame(tanggal), x: 344, y: DASAR, huruf: HURUF, warna: '#F2603C' },
  ],
};
