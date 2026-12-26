import { type ReactNode, useEffect, useState } from 'react';
import { bukaSimpanan, type Simpanan } from './simpanan';

interface Props {
  readonly tempat: string;
  readonly children: (simpanan: Simpanan) => ReactNode;
}

/** Membaca sesi yang tadi dulu, baru menggambar layarnya. */
export function Lanjutkan({ tempat, children }: Props) {
  const [simpanan, setSimpanan] = useState<Simpanan | null>(null);

  useEffect(() => {
    let batal = false;
    void bukaSimpanan(tempat).then((s) => {
      if (!batal) setSimpanan(s);
    });
    return () => {
      batal = true;
    };
  }, [tempat]);

  return simpanan && children(simpanan);
}
