import type { MasalahKamera } from './kamera';

export const PESAN_MASALAH: Record<MasalahKamera, { judul: string; saran: string }> = {
  ditolak: {
    judul: 'Kameranya belum diizinkan',
    saran:
      'Buka pengaturan situs lewat ikon di sebelah alamat web, izinkan kamera, lalu coba lagi.',
  },
  'tidak-ada': {
    judul: 'Kameranya tidak ditemukan',
    saran: 'Pastikan perangkat ini punya kamera yang terpasang, atau buka lewat HP.',
  },
  dipakai: {
    judul: 'Kameranya sedang dipakai',
    saran: 'Tutup aplikasi lain yang memakai kamera, lalu coba lagi.',
  },
  'tidak-didukung': {
    judul: 'Kamera tidak bisa dibuka di sini',
    saran: 'Buka alamat web ini lewat Safari atau Chrome, bukan dari dalam aplikasi lain.',
  },
  lain: {
    judul: 'Kameranya belum mau menyala',
    saran: 'Coba sekali lagi. Kalau masih sama, tutup lalu buka lagi browsernya.',
  },
};
