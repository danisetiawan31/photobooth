/** Cara terakhir menyimpan, bila menu berbagi ditolak atau tidak ada. */
export function GambarPenuh({
  alamat,
  onSelesai,
}: {
  readonly alamat: string;
  readonly onSelesai: () => void;
}) {
  return (
    <div className="penuh" role="dialog" aria-modal="true" aria-label="Simpan gambar">
      <p>Tekan lama gambarnya, lalu pilih simpan.</p>
      <img src={alamat} alt="Hasil foto ukuran penuh" />
      <button type="button" className="utama" onClick={onSelesai}>
        Selesai
      </button>
    </div>
  );
}
