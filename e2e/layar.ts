/** Ukuran area halaman, bukan ukuran layar penuh, karena bilah browser memakan tempat. */
export const LAYAR = {
  'hp-kecil': { width: 360, height: 640 },
  'hp-sedang': { width: 393, height: 659 },
  'hp-besar': { width: 440, height: 763 },
  'hp-miring': { width: 734, height: 343 },
  tablet: { width: 820, height: 1106 },
  laptop: { width: 1366, height: 641 },
};

/** Semua test berjalan di ukuran ini. Ukuran lain dicoba di dalam test lewat `diSemuaLayar`. */
export const LAYAR_UTAMA = LAYAR['hp-sedang'];
