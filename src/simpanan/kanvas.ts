type Jenis = 'image/png' | 'image/jpeg';

const BATAS_TUNGGU: Record<Jenis, number> = { 'image/png': 4000, 'image/jpeg': 2000 };

/** Membuat gambar saat itu juga. Layar berhenti sebentar, jadi hanya dipakai sebagai cadangan. */
function gambarLangsung(kanvas: HTMLCanvasElement, jenis: Jenis, mutu?: number): Blob {
  const isi = kanvas.toDataURL(jenis, mutu).split(',')[1];
  if (!isi) throw new Error('Gambar gagal dibuat');
  return new Blob([Uint8Array.from(atob(isi), (h) => h.charCodeAt(0))], { type: jenis });
}

/** Chrome sesekali menunda `toBlob` sampai layarnya digambar ulang, sehingga tidak pernah selesai. */
function jadiGambar(kanvas: HTMLCanvasElement, jenis: Jenis, mutu?: number): Promise<Blob> {
  return new Promise((selesai, gagal) => {
    const cadangan = setTimeout(() => {
      try {
        selesai(gambarLangsung(kanvas, jenis, mutu));
      } catch (sebab) {
        gagal(new Error('Gambar gagal dibuat', { cause: sebab }));
      }
    }, BATAS_TUNGGU[jenis]);
    kanvas.toBlob(
      (blob) => {
        clearTimeout(cadangan);
        if (blob) selesai(blob);
        else gagal(new Error('Gambar gagal dibuat'));
      },
      jenis,
      mutu,
    );
  });
}

/** Tanpa kompresi yang membuang detail. */
export const jadiPng = (kanvas: HTMLCanvasElement): Promise<Blob> =>
  jadiGambar(kanvas, 'image/png');

const MUTU_JPEG = [1, 0.98, 0.95, 0.9, 0.8] as const;

/** JPEG dengan mutu tertinggi yang ukurannya tidak melewati `batas`. */
export async function jadiJpeg(kanvas: HTMLCanvasElement, batas = Infinity): Promise<Blob> {
  for (const mutu of MUTU_JPEG) {
    const gambar = await jadiGambar(kanvas, 'image/jpeg', mutu);
    if (gambar.size <= batas) return gambar;
  }
  throw new Error('Gambar terlalu besar');
}

export async function jadiKanvas(blob: Blob): Promise<HTMLCanvasElement> {
  const gambar = await createImageBitmap(blob);
  const kanvas = document.createElement('canvas');
  kanvas.width = gambar.width;
  kanvas.height = gambar.height;
  kanvas.getContext('2d')?.drawImage(gambar, 0, 0);
  gambar.close();
  return kanvas;
}
