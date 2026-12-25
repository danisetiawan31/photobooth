import { berlakuSampai, idSah } from '../../shared/undangan';

export interface UndanganDani {
  readonly id: string;
  readonly dikirim: Date;
}

const KUNCI_KODE = 'photobooth-kode';
const KUNCI_UNDANGAN = 'photobooth-undangan';

/** Mode penyamaran bisa menolak penyimpanan. Web tetap jalan, hanya tidak mengingat. */
function baca(kunci: string): string | null {
  try {
    return localStorage.getItem(kunci);
  } catch {
    return null;
  }
}

function tulis(kunci: string, isi: string | null): void {
  try {
    if (isi === null) localStorage.removeItem(kunci);
    else localStorage.setItem(kunci, isi);
  } catch {
    // Tidak apa-apa, lihat catatan di atas.
  }
}

export const ingatKode = (kode: string | null): void => {
  tulis(KUNCI_KODE, kode);
};
export const kodeDiingat = (): string | null => baca(KUNCI_KODE);

export const tulisUndangan = ({ id, dikirim }: UndanganDani): string =>
  `${id}.${dikirim.getTime()}`;

export const ingatUndangan = (undangan: UndanganDani | null): void => {
  tulis(KUNCI_UNDANGAN, undangan && tulisUndangan(undangan));
};

export function bacaUndangan(teks: string | null, sekarang: Date): UndanganDani | null {
  const [id = '', waktu = ''] = teks?.split('.') ?? [];
  const dikirim = new Date(Number(waktu));
  if (!idSah(id) || waktu === '' || Number.isNaN(dikirim.getTime())) return null;
  return sekarang < berlakuSampai(dikirim) ? { id, dikirim } : null;
}

export const undanganDiingat = (): UndanganDani | null =>
  bacaUndangan(baca(KUNCI_UNDANGAN), new Date());
