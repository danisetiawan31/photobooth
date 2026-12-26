import type { StatusKamera } from '../kamera/useKamera';
import { PESAN_MASALAH } from '../kamera/masalah';
import { useNama } from '../nama/nama';
import { type Mode, naskah } from '../sesi/naskah';
import { LayarKursi } from './LayarKursi';

interface Props {
  readonly jenis: Mode['jenis'];
  readonly status: StatusKamera;
  readonly onNyalakan: () => void;
  readonly onGantiCara?: () => void;
}

export function IzinKamera({ jenis, status, onNyalakan, onGantiCara }: Props) {
  const menunggu = status.jenis === 'menyala';
  const { izin } = naskah(jenis, useNama());
  const pesan = status.jenis === 'gagal' ? PESAN_MASALAH[status.masalah] : izin;

  return (
    <LayarKursi judul={pesan.judul} isi={pesan.saran} terisi={jenis !== 'dani'}>
      <p className="kecil">{izin.janji}</p>
      <button type="button" className="utama" disabled={menunggu} onClick={onNyalakan}>
        {menunggu ? 'Menunggu izin' : status.jenis === 'gagal' ? 'Coba lagi' : 'Nyalakan kamera'}
      </button>
      {onGantiCara && (
        <button type="button" className="tautan" disabled={menunggu} onClick={onGantiCara}>
          Ganti cara foto
        </button>
      )}
    </LayarKursi>
  );
}
