import type { Kamera } from '../kamera/useKamera';
import { IkonPutarKamera } from './Ikon';

interface Props {
  readonly kamera: Kamera;
  readonly siap: boolean;
}

/** Hanya tampil di perangkat yang punya kamera depan dan belakang. */
export function PutarKamera({ kamera, siap }: Props) {
  if (!kamera.bisaGanti || kamera.status.jenis === 'gagal') return null;
  return (
    <button
      type="button"
      className="bulat putar"
      aria-label={`Ganti ke kamera ${kamera.arah === 'depan' ? 'belakang' : 'depan'}`}
      disabled={!siap}
      onClick={kamera.gantiArah}
    >
      <IkonPutarKamera />
    </button>
  );
}
