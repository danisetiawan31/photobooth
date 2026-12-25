const GELAP = [26, 22, 19] as const;
const TERANG = [250, 245, 235] as const;

/** Mengubah piksel RGBA menjadi hitam putih hangat, langsung di tempatnya. */
export function hitamPutihHangat(piksel: Uint8ClampedArray): void {
  for (let i = 0; i < piksel.length; i += 4) {
    const abu =
      (0.299 * (piksel[i] ?? 0) + 0.587 * (piksel[i + 1] ?? 0) + 0.114 * (piksel[i + 2] ?? 0)) /
      255;
    // Lengkung halus: bayangan sedikit lebih gelap, bagian terang sedikit lebih terang.
    const k = 0.55 * abu + 0.45 * abu * abu * (3 - 2 * abu);
    for (const n of [0, 1, 2] as const) piksel[i + n] = GELAP[n] + (TERANG[n] - GELAP[n]) * k;
  }
}
