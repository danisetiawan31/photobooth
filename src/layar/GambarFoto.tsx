import { useEffect, useRef } from 'react';
import { potongTengah } from '../frame/potong';

interface Props {
  readonly foto: HTMLCanvasElement;
  /** Perbandingan lebar:tinggi yang ditampilkan. Kosongkan untuk foto utuh. */
  readonly rasio?: number;
  readonly skala?: number;
  readonly keterangan: string;
}

const LEBAR = 480;
/** Bentuk foto kecil di layar kamera dan periksa. */
export const RASIO_KECIL = 4 / 3;

export function GambarFoto({ foto, rasio, skala = 1, keterangan }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const r = rasio ?? foto.width / foto.height;

  useEffect(() => {
    const c = ref.current?.getContext('2d');
    if (!c) return;
    const p = potongTengah({ w: foto.width, h: foto.height }, r, skala);
    c.imageSmoothingQuality = 'high';
    c.drawImage(foto, p.x, p.y, p.w, p.h, 0, 0, c.canvas.width, c.canvas.height);
  }, [foto, r, skala]);

  return (
    <canvas
      ref={ref}
      width={LEBAR}
      height={Math.round(LEBAR / r)}
      role="img"
      aria-label={keterangan}
    />
  );
}
