export function jadiJpeg(kanvas: HTMLCanvasElement, mutu: number): Promise<Blob> {
  return new Promise((selesai, gagal) => {
    kanvas.toBlob(
      (blob) => {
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
