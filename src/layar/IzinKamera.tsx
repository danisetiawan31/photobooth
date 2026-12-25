import type { StatusKamera } from '../kamera/useKamera';
import { PESAN_MASALAH } from '../kamera/masalah';
import kursi from './gambar/kursi.webp';

interface Props {
  readonly status: StatusKamera;
  readonly onNyalakan: () => void;
}

export function IzinKamera({ status, onNyalakan }: Props) {
  const menunggu = status.jenis === 'menyala';
  const pesan =
    status.jenis === 'gagal'
      ? PESAN_MASALAH[status.masalah]
      : {
          judul: 'Duduk yang dekat',
          saran: 'Taruh HP atau laptopnya di depan kalian, lalu nyalakan kameranya.',
        };

  return (
    <main className="izin">
      <div className="kata" aria-live="polite">
        <h1>{pesan.judul}</h1>
        <p>{pesan.saran}</p>
      </div>
      <img src={kursi} alt="" className="kursi" />
      <div className="bawah">
        <p className="kecil">Fotonya tetap di perangkat ini, tidak dikirim ke mana pun.</p>
        <button type="button" className="utama" disabled={menunggu} onClick={onNyalakan}>
          {menunggu ? 'Menunggu izin' : status.jenis === 'gagal' ? 'Coba lagi' : 'Nyalakan kamera'}
        </button>
      </div>
    </main>
  );
}
