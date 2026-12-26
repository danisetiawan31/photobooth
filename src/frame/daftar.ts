import teater from './gambar/teater.webp';
import teaterKecil from './gambar/teater-kecil.webp';
import boarding from './gambar/boarding.webp';
import boardingKecil from './gambar/boarding-kecil.webp';
import struk from './gambar/struk.webp';
import strukKecil from './gambar/struk-kecil.webp';
import laba from './gambar/laba.webp';
import labaKecil from './gambar/laba-kecil.webp';
import pemutar from './gambar/pemutar.webp';
import pemutarKecil from './gambar/pemutar-kecil.webp';
import melodi from './gambar/melodi.webp';
import melodiKecil from './gambar/melodi-kecil.webp';
import konser from './gambar/konser.webp';
import konserKecil from './gambar/konser-kecil.webp';
import kebun from './gambar/kebun.webp';
import kebunKecil from './gambar/kebun-kecil.webp';
import panda from './gambar/panda.webp';
import pandaKecil from './gambar/panda-kecil.webp';
import malam from './gambar/malam.webp';
import malamKecil from './gambar/malam-kecil.webp';
import digicam from './gambar/digicam.webp';
import digicamKecil from './gambar/digicam-kecil.webp';
import pemutarHati from './gambar/pemutar-hati.webp';
import { singkatan } from '../nama/nama';
import type { Frame, LetakFoto, LetakTeks, TeksFrame } from './frame';
import { LETAK } from './letak';
import {
  hariTanggal,
  kodeTiket,
  nomorPenerbangan,
  tahun,
  tanggalKamera,
  tanggalPanjang,
  tanggalPendek,
  waktuLagu,
} from './tanggal';

const isi = (letak: readonly LetakTeks[], teks: string): TeksFrame[] =>
  letak.map((l) => ({ isi: teks, letak: l }));

const berdua = (nama: string) => `Dani & ${nama}`;

type IsiKotak = Pick<LetakFoto, 'pose' | 'milik'>;
type Susunan = readonly [IsiKotak, IsiKotak, IsiKotak, IsiKotak];

/**
 * Isi tiap kotak untuk foto jauhan, menurut urutan kotaknya. Tanpa `milik`, kotaknya dibagi dua.
 * Pose hati (0) dan ulur tangan (2) hanya utuh bila berdua atau bersebelahan.
 */
const susun = (foto: readonly LetakFoto[], susunan: Susunan): LetakFoto[] =>
  foto.map((kotak, i) => ({ ...kotak, ...susunan[i] }));

/** Dua kotak atas dan dua kotak bawah masing-masing berisi satu pose yang bersambung. */
const BERSEBELAHAN: Susunan = [
  { pose: 0, milik: 'dani' },
  { pose: 0, milik: 'nasywa' },
  { pose: 2, milik: 'dani' },
  { pose: 2, milik: 'nasywa' },
];

export const FRAME = [
  {
    id: 'teater',
    nama: 'Tiket teater',
    rasa: 'Dua tiket, kursi bersebelahan',
    jenis: 'keren',
    gambar: teater,
    kecil: teaterKecil,
    foto: LETAK.teater.foto,
    teks: ({ tanggal: t, nama }) => [
      ...isi(LETAK.teater.teks.nama, nama),
      ...isi(LETAK.teater.teks.hari, hariTanggal(t)),
      ...isi(LETAK.teater.teks.tahun, tahun(t)),
    ],
  },
  {
    id: 'boarding',
    nama: 'Boarding pass',
    rasa: 'Terbang ke mana pun kamu berada',
    jenis: 'keren',
    gambar: boarding,
    kecil: boardingKecil,
    foto: LETAK.boarding.foto,
    fotoJauhan: susun(LETAK.boarding.foto, BERSEBELAHAN),
    teks: ({ tanggal: t, nama }) => [
      ...isi(LETAK.boarding.teks.singkatan, singkatan(nama)),
      ...isi(LETAK.boarding.teks.tujuan, `to ${nama}`),
      ...isi(LETAK.boarding.teks.nama, berdua(nama)),
      ...isi(LETAK.boarding.teks.nomor, nomorPenerbangan(t, nama)),
      ...isi(LETAK.boarding.teks.tanggal, tanggalPendek(t)),
    ],
  },
  {
    id: 'struk',
    nama: 'Struk',
    rasa: 'Hitam putih hangat',
    jenis: 'keren',
    gambar: struk,
    kecil: strukKecil,
    foto: LETAK.struk.foto,
    fotoJauhan: susun(LETAK.struk.foto, [
      { pose: 0 },
      { pose: 1, milik: 'dani' },
      { pose: 1, milik: 'nasywa' },
      { pose: 3, milik: 'nasywa' },
    ]),
    teks: ({ tanggal: t, nama }) => [
      ...isi(LETAK.struk.teks.nama, `for ${nama}`),
      ...isi(LETAK.struk.teks.tanggal, tanggalPanjang(t).toUpperCase()),
    ],
    hitamPutih: true,
  },
  {
    id: 'laba',
    nama: 'Meja Peter Parker',
    rasa: 'Strip foto berdua Spider-Man',
    jenis: 'keren',
    gambar: laba,
    kecil: labaKecil,
    foto: LETAK.laba.foto,
    fotoJauhan: susun(LETAK.laba.foto, [
      { pose: 1, milik: 'dani' },
      { pose: 1, milik: 'nasywa' },
      { pose: 3, milik: 'dani' },
      { pose: 3, milik: 'nasywa' },
    ]),
    teks: ({ tanggal: t }) => isi(LETAK.laba.teks.tanggal, tanggalPendek(t)),
    hanya: 'Nasywa',
  },
  {
    id: 'pemutar',
    nama: 'Pemutar musik',
    rasa: 'Piringan hitam dan earphone',
    jenis: 'musik',
    gambar: pemutar,
    kecil: pemutarKecil,
    foto: LETAK.pemutar.foto,
    fotoJauhan: susun(LETAK.pemutar.foto, [
      { pose: 0 },
      { pose: 1, milik: 'nasywa' },
      { pose: 2, milik: 'dani' },
      { pose: 3, milik: 'nasywa' },
    ]),
    teks: ({ tanggal: t, nama }) => {
      const [kiri, kanan] = waktuLagu(t);
      const hiasan = { gambar: pemutarHati, ...LETAK.pemutar.hati };
      return [
        ...isi(LETAK.pemutar.teks.nama, berdua(nama)).map((n) => ({ ...n, hiasan })),
        ...isi(LETAK.pemutar.teks.tanggal, `now playing, ${tanggalPanjang(t)}`),
        ...isi(LETAK.pemutar.teks.kiri, kiri),
        ...isi(LETAK.pemutar.teks.kanan, kanan),
      ];
    },
  },
  {
    id: 'melodi',
    nama: 'Not balok',
    rasa: 'Piano, mawar, dan lagu berdua',
    jenis: 'musik',
    gambar: melodi,
    kecil: melodiKecil,
    foto: LETAK.melodi.foto,
    fotoJauhan: susun(LETAK.melodi.foto, BERSEBELAHAN),
    teks: ({ tanggal: t }) => isi(LETAK.melodi.teks.tanggal, tanggalPanjang(t)),
    hanya: 'Nasywa',
  },
  {
    id: 'konser',
    nama: 'Tiket konser',
    rasa: 'Lampu panggung dan confetti',
    jenis: 'musik',
    gambar: konser,
    kecil: konserKecil,
    foto: LETAK.konser.foto,
    fotoJauhan: susun(LETAK.konser.foto, [
      { pose: 0 },
      { pose: 1, milik: 'dani' },
      { pose: 2 },
      { pose: 3, milik: 'nasywa' },
    ]),
    teks: ({ tanggal: t, nama }) => [
      ...isi(LETAK.konser.teks.nama, berdua(nama).toUpperCase()),
      ...isi(LETAK.konser.teks.tanggal, tanggalPendek(t).toUpperCase()),
      ...isi(LETAK.konser.teks.kode, kodeTiket(t, nama)),
    ],
  },
  {
    id: 'kebun',
    nama: 'Kebun bunga',
    rasa: 'Cerah, penuh bunga dan kucing',
    jenis: 'lucu',
    gambar: kebun,
    kecil: kebunKecil,
    foto: LETAK.kebun.foto,
    berpemisah: true,
    teks: ({ tanggal: t, nama }) => [
      ...isi(LETAK.kebun.teks.nama, berdua(nama)),
      ...isi(LETAK.kebun.teks.tanggal, tanggalPanjang(t)),
    ],
  },
  {
    id: 'panda',
    nama: 'Cerita panda',
    rasa: 'Panda yang ikut nimbrung',
    jenis: 'lucu',
    gambar: panda,
    kecil: pandaKecil,
    foto: LETAK.panda.foto,
    teks: ({ tanggal: t, nama }) => [
      ...isi(LETAK.panda.teks.nama, berdua(nama)),
      ...isi(LETAK.panda.teks.tanggal, tanggalPendek(t)),
    ],
  },
  {
    id: 'malam',
    nama: 'Langit malam',
    rasa: 'Bulan, bintang, dan kelinci',
    jenis: 'lucu',
    gambar: malam,
    kecil: malamKecil,
    foto: LETAK.malam.foto,
    teks: ({ tanggal: t, nama }) => [
      ...isi(LETAK.malam.teks.nama, berdua(nama)),
      ...isi(LETAK.malam.teks.tanggal, tanggalPanjang(t)),
    ],
  },
  {
    id: 'digicam',
    nama: 'Kamera digital',
    rasa: 'Pink ala tahun 2000-an',
    jenis: 'lucu',
    gambar: digicam,
    kecil: digicamKecil,
    foto: LETAK.digicam.foto,
    fotoJauhan: susun(LETAK.digicam.foto, [
      { pose: 0 },
      { pose: 1, milik: 'nasywa' },
      { pose: 2, milik: 'dani' },
      { pose: 3, milik: 'nasywa' },
    ]),
    teks: () => [],
    hanya: 'Nasywa',
    digital: { isi: tanggalKamera, m: [1.02, 0, -0.12524, 1.02, 752, 870] },
  },
] as const satisfies readonly Frame[];

/** Frame yang bisa dipakai untuk satu nama. Yang tidak cocok tidak ditampilkan sama sekali. */
export const frameUntuk = (nama: string): readonly Frame[] =>
  FRAME.filter((f: Frame) => f.hanya === undefined || f.hanya === nama);

const KOTAK = FRAME.flatMap((f: Frame) => f.foto);
const RASIO = KOTAK.map((k) => k.w / k.h);
/** Bentuk kotak foto paling sempit dan paling lebar di antara semua frame. */
export const RASIO_SEMPIT = Math.min(...RASIO);
export const RASIO_LEBAR = Math.max(...RASIO);

/** Semua bentuk potongan yang dipakai untuk foto satu orang. */
export const RASIO_SEORANG = FRAME.flatMap((f: Frame) => f.fotoJauhan ?? f.foto).map(
  (k) => k.w / k.h / (k.milik ? 1 : 2),
);
/** Bentuk potongan paling sempit untuk satu orang, dipakai untuk layar kamera foto jauhan. */
export const RASIO_PARUH = Math.min(...RASIO_SEORANG);
