const BATAS_JPEG = 2000;

/** Membuat JPEG saat itu juga. Layar berhenti sebentar, jadi hanya dipakai sebagai cadangan. */
function jpegLangsung(kanvas: HTMLCanvasElement, mutu: number): Blob {
  const isi = kanvas.toDataURL('image/jpeg', mutu).split(',')[1];
  if (!isi) throw new Error('Gambar gagal dibuat');
  return new Blob([Uint8Array.from(atob(isi), (h) => h.charCodeAt(0))], { type: 'image/jpeg' });
}

/** Chrome sesekali menunda `toBlob` sampai layarnya digambar ulang, sehingga tidak pernah selesai. */
export function jadiJpeg(kanvas: HTMLCanvasElement, mutu: number): Promise<Blob> {
  return new Promise((selesai, gagal) => {
    const cadangan = setTimeout(() => {
      try {
        selesai(jpegLangsung(kanvas, mutu));
      } catch (sebab) {
        gagal(new Error('Gambar gagal dibuat', { cause: sebab }));
      }
    }, BATAS_JPEG);
    kanvas.toBlob(
      (blob) => {
        clearTimeout(cadangan);
        if (blob) selesai(blob);
        else gagal(new Error('Gambar gagal dibuat'));
      },
      'image/jpeg',
      mutu,
    );
  });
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
