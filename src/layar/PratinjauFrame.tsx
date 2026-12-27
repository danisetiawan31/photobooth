import { useEffect, useRef, useState } from 'react';
import type { Susunan } from '../atur/susunan';
import type { Bahan } from '../cetak/bahan';
import { gambarFrame } from '../cetak/cetak';
import type { Frame, Isian } from '../frame/frame';

interface Props {
  readonly bahan: Bahan;
  readonly frame: Frame;
  readonly susunan: Susunan;
  readonly isian: Isian;
}

/** Foto kalian di dalam satu frame, ukuran kecil. */
export function PratinjauFrame({ bahan, frame, susunan, isian }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [keadaan, setKeadaan] = useState<'memuat' | 'jadi' | 'gagal'>('memuat');

  useEffect(() => {
    if (!ref.current) return;
    let batal = false;
    gambarFrame(ref.current, bahan, frame, susunan, isian, 'kecil').then(
      () => {
        if (!batal) setKeadaan('jadi');
      },
      () => {
        if (!batal) setKeadaan('gagal');
      },
    );
    return () => {
      batal = true;
    };
  }, [bahan, frame, susunan, isian]);

  return (
    <>
      <canvas ref={ref} width={360} height={640} data-keadaan={keadaan} aria-hidden="true" />
      {keadaan === 'gagal' && <span className="belum">Belum termuat</span>}
    </>
  );
}
