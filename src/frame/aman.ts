import { RASIO_PARUH, RASIO_SEORANG } from './daftar';
import { potongTengah, SKALA_GARIS, type Ukuran } from './potong';

/** Bentuk foto satu orang yang disimpan: selebar kameranya, tetapi tidak melebihi persegi. */
export function rasioSeorang(rasioKamera: number): number {
  return Math.min(1, Math.max(RASIO_PARUH, rasioKamera));
}

/**
 * Bagian yang ikut tercetak di semua frame, dihitung terhadap yang terlihat di layar kamera.
 * Tiket teater memakai foto melebar, sehingga bagian amannya lebih pendek daripada frame lain.
 */
export function amanSeorang(rasioKamera: number): Ukuran {
  const foto = { w: rasioSeorang(rasioKamera), h: 1 };
  const terlihat = potongTengah(foto, RASIO_PARUH);
  const potongan = RASIO_SEORANG.map((r) => potongTengah(foto, r, SKALA_GARIS));
  return {
    w: Math.min(...potongan.map((p) => p.w)) / terlihat.w,
    h: Math.min(...potongan.map((p) => p.h)) / terlihat.h,
  };
}
