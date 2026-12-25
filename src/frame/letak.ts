// Dibuat oleh desain/siapkan_frame.py. Jangan diubah dengan tangan.
import type { LetakFrame } from './frame';

export const LETAK = {
  teater: {
    foto: [
      { pose: 0, milik: 'dani', w: 398, h: 289, m: [1, 0, 0, 1, 93, 446] },
      { pose: 1, milik: 'dani', w: 398, h: 289, m: [1, 0, 0, 1, 93, 751] },
      { pose: 2, milik: 'dani', w: 398, h: 289, m: [1, 0, 0, 1, 93, 1056] },
      { pose: 3, milik: 'dani', w: 398, h: 289, m: [1, 0, 0, 1, 93, 1361] },
      { pose: 0, milik: 'nasywa', w: 398, h: 289, m: [1, 0, 0, 1, 589, 446] },
      { pose: 1, milik: 'nasywa', w: 398, h: 289, m: [1, 0, 0, 1, 589, 751] },
      { pose: 2, milik: 'nasywa', w: 398, h: 289, m: [1, 0, 0, 1, 589, 1056] },
      { pose: 3, milik: 'nasywa', w: 398, h: 289, m: [1, 0, 0, 1, 589, 1361] },
    ],
    teks: {
      hari: [
        {
          rata: 'tengah',
          lebar: 226,
          dasar: 35,
          jarak: 0,
          huruf: "400 37px 'Instrument Serif', Georgia, serif",
          warna: '#5c0a12',
          m: [1, 0, 0, 1, 283, 323],
        },
        {
          rata: 'tengah',
          lebar: 226,
          dasar: 35,
          jarak: 0,
          huruf: "400 37px 'Instrument Serif', Georgia, serif",
          warna: '#5c0a12',
          m: [1, 0, 0, 1, 779, 323],
        },
      ],
      tahun: [
        {
          rata: 'tengah',
          lebar: 226,
          dasar: 39,
          jarak: 0,
          huruf: "400 45px 'Instrument Serif', Georgia, serif",
          warna: '#5c0a12',
          m: [1, 0, 0, 1, 283, 375],
        },
        {
          rata: 'tengah',
          lebar: 226,
          dasar: 39,
          jarak: 0,
          huruf: "400 45px 'Instrument Serif', Georgia, serif",
          warna: '#5c0a12',
          m: [1, 0, 0, 1, 779, 375],
        },
      ],
    },
  },
  boarding: {
    foto: [
      { pose: 0, w: 848, h: 692.7, m: [0.5024, 0, 0, 0.5024, 106, 614] },
      { pose: 1, w: 848, h: 692.7, m: [0.5024, 0, 0, 0.5024, 548, 614] },
      { pose: 2, w: 848, h: 692.7, m: [0.5024, 0, 0, 0.5024, 106, 978] },
      { pose: 3, w: 848, h: 692.7, m: [0.5024, 0, 0, 0.5024, 548, 978] },
    ],
    teks: {
      nomor: [
        {
          rata: 'kiri',
          lebar: 240,
          dasar: 35,
          jarak: 0,
          huruf: "700 37px Archivo, 'Helvetica Neue', Arial, sans-serif",
          warna: '#14234a',
          m: [1, 0, 0, 1, 106, 507],
        },
      ],
      tanggal: [
        {
          rata: 'kiri',
          lebar: 240,
          dasar: 35,
          jarak: 0,
          huruf: "700 37px Archivo, 'Helvetica Neue', Arial, sans-serif",
          warna: '#f2603c',
          m: [1, 0, 0, 1, 344, 507],
        },
      ],
    },
  },
  struk: {
    foto: [
      { pose: 0, w: 848, h: 560, m: [1, 0, 0, 1, 116, 402] },
      { pose: 1, w: 848, h: 670.5, m: [0.3192, 0, 0, 0.3192, 116, 980] },
      { pose: 2, w: 848, h: 670.5, m: [0.3192, 0, 0, 0.3192, 404.7, 980] },
      { pose: 3, w: 848, h: 670.5, m: [0.3192, 0, 0, 0.3192, 693.3, 980] },
    ],
    teks: {
      tanggal: [
        {
          rata: 'tengah',
          lebar: 848,
          dasar: 31,
          jarak: 10,
          huruf: "600 31px 'IBM Plex Mono', 'Courier New', monospace",
          warna: '#231f1b',
          m: [1, 0, 0, 1, 116, 1634],
        },
      ],
    },
  },
  pemutar: {
    foto: [
      { pose: 0, w: 400, h: 300, m: [2, 0, 0, 2, 140, 288] },
      { pose: 1, w: 400, h: 300, m: [0.73955, -0.02583, 0.02583, 0.73955, 49.2698, 1315] },
      { pose: 2, w: 400, h: 300, m: [0.73989, 0.01291, -0.01291, 0.73989, 401.43, 1315.56] },
      { pose: 3, w: 400, h: 300, m: [0.73955, 0.02583, -0.02583, 0.73955, 748.902, 1305.16] },
    ],
    teks: {
      tanggal: [
        {
          rata: 'kiri',
          lebar: 660,
          dasar: 31,
          jarak: 0,
          huruf: "500 31px Outfit, 'Segoe UI', sans-serif",
          warna: '#d8e3cf',
          m: [1, 0, 0, 1, 142, 996],
        },
      ],
      kiri: [
        {
          rata: 'kiri',
          lebar: 120,
          dasar: 26,
          jarak: 0,
          huruf: "600 28px Outfit, 'Segoe UI', sans-serif",
          warna: '#fff1d6',
          m: [1, 0, 0, 1, 140, 1126],
        },
      ],
      kanan: [
        {
          rata: 'kanan',
          lebar: 120,
          dasar: 26,
          jarak: 0,
          huruf: "600 28px Outfit, 'Segoe UI', sans-serif",
          warna: '#fff1d6',
          m: [1, 0, 0, 1, 820, 1126],
        },
      ],
    },
  },
  melodi: {
    foto: [
      { pose: 0, w: 400, h: 300, m: [1.11847, -0.05862, 0.05862, 1.11847, 45.5145, 515.954] },
      { pose: 1, w: 400, h: 300, m: [1.11847, -0.05862, 0.05862, 1.11847, 563.515, 467.954] },
      { pose: 2, w: 400, h: 300, m: [1.11847, -0.05862, 0.05862, 1.11847, 51.5145, 939.954] },
      { pose: 3, w: 400, h: 300, m: [1.11847, -0.05862, 0.05862, 1.11847, 569.515, 891.954] },
    ],
    teks: {
      tanggal: [
        {
          rata: 'kiri',
          lebar: 340,
          dasar: 28,
          jarak: 0,
          huruf: "italic 400 32px 'Old Standard TT', Georgia, serif",
          warna: '#6b5244',
          m: [1, 0, 0, 1, 300, 288],
        },
      ],
    },
  },
  konser: {
    foto: [
      { pose: 0, w: 400, h: 300, m: [1.7993, -0.05026, 0.05026, 1.7993, 167.743, 466.225] },
      { pose: 1, w: 400, h: 300, m: [0.61476, -0.01717, 0.01717, 0.61476, 143.674, 1037.12] },
      { pose: 2, w: 400, h: 300, m: [0.61476, -0.01717, 0.01717, 0.61476, 420.566, 1029.39] },
      { pose: 3, w: 400, h: 300, m: [0.61476, -0.01717, 0.01717, 0.61476, 697.458, 1021.65] },
    ],
    teks: {
      tanggal: [
        {
          rata: 'kiri',
          lebar: 260,
          dasar: 50.2999,
          jarak: 0,
          huruf: '400 49px Anton, Impact, sans-serif',
          warna: '#0a1150',
          m: [0.99961, -0.02792, 0.02792, 0.99961, 152.33, 1347.0],
        },
      ],
      kode: [
        {
          rata: 'tengah',
          lebar: 564,
          dasar: 25.4998,
          jarak: 0,
          huruf: "600 27px 'Barlow Condensed', 'Arial Narrow', sans-serif",
          warna: '#0a1150',
          m: [0.99961, -0.02792, 0.02792, 0.99961, 157.97, 1548.92],
        },
      ],
    },
  },
  kebun: {
    foto: [
      { pose: 0, w: 408, h: 300, m: [1.1005, 0, 0, 1.1005, 80.5, 588] },
      { pose: 1, w: 408, h: 300, m: [1.1005, 0, 0, 1.1005, 551.5, 588] },
      { pose: 2, w: 408, h: 300, m: [1.1005, 0, 0, 1.1005, 80.5, 940.1] },
      { pose: 3, w: 408, h: 300, m: [1.1005, 0, 0, 1.1005, 551.5, 940.1] },
    ],
    teks: {
      tanggal: [
        {
          rata: 'tengah',
          lebar: 300,
          dasar: 39,
          jarak: 0,
          huruf: "700 29px Quicksand, 'Trebuchet MS', sans-serif",
          warna: '#ffffff',
          m: [1, 0, 0, 1, 390, 466],
        },
      ],
    },
  },
  panda: {
    foto: [
      { pose: 0, w: 408, h: 250, m: [1.14063, -0.05978, 0.05978, 1.14063, 49.8458, 410.39] },
      { pose: 1, w: 408, h: 250, m: [1.14063, 0.05978, -0.05978, 1.14063, 566.793, 474.001] },
      { pose: 2, w: 408, h: 250, m: [1.8627, 0, 0, 1.8627, 160, 858] },
      { pose: 3, w: 408, h: 250, m: [1.15161, -0.03016, 0.03016, 1.15161, 301.311, 1442.2] },
    ],
    teks: {
      tanggal: [
        {
          rata: 'tengah',
          lebar: 244,
          dasar: 56.7,
          jarak: 0,
          huruf: "700 30px 'Figtree Variable', system-ui, sans-serif",
          warna: '#2a2230',
          m: [0.99756, -0.06976, 0.06976, 0.99756, 27.0884, 1450.62],
        },
      ],
    },
  },
  malam: {
    foto: [
      { pose: 0, w: 408, h: 250, m: [1.69062, -0.04427, 0.04427, 1.69062, 35.5949, 465.103] },
      { pose: 1, w: 408, h: 250, m: [1.1415, -0.03986, 0.03986, 1.1415, 38.1513, 958.219] },
      { pose: 2, w: 408, h: 250, m: [1.14111, 0.04982, -0.04982, 1.14111, 577.459, 977.973] },
      { pose: 3, w: 408, h: 250, m: [1.37229, -0.02395, 0.02395, 1.37229, 257.041, 1354.91] },
    ],
    teks: {
      tanggal: [
        {
          rata: 'tengah',
          lebar: 300,
          dasar: 40,
          jarak: 0,
          huruf: "700 29px Quicksand, 'Trebuchet MS', sans-serif",
          warna: '#2d2566',
          m: [1, 0, 0, 1, 236, 418],
        },
      ],
    },
  },
  digicam: {
    foto: [
      { pose: 0, w: 400, h: 300, m: [1.7, 0, 0, 1.7, 98, 405] },
      { pose: 1, w: 400, h: 300, m: [1.0181, -0.06227, 0.06227, 1.0181, 61.0401, 1079.74] },
      { pose: 2, w: 400, h: 300, m: [1.0186, 0.05338, -0.05338, 1.0186, 615.124, 1056.56] },
      { pose: 3, w: 400, h: 300, m: [1.02965, -0.02696, 0.02696, 1.02965, 268.183, 1468.94] },
    ],
    teks: {},
  },
} as const satisfies Record<string, LetakFrame>;
