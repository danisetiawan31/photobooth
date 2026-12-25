export interface Hasil {
  readonly berkas: File;
  /** Alamat blob untuk ditampilkan dan diunduh. */
  readonly alamat: string;
  readonly tanggal: string;
  readonly namaFrame: string | null;
}

const TANGGAL_LAYAR = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' });

/** "25 Desember 2026" */
export const tanggalLayar = (tanggal: Date): string => TANGGAL_LAYAR.format(tanggal);

export function buatHasil(
  gambar: Blob,
  nama: string,
  tanggal: Date,
  namaFrame: string | null,
): Hasil {
  return {
    berkas: new File([gambar], nama, { type: gambar.type }),
    alamat: URL.createObjectURL(gambar),
    tanggal: tanggalLayar(tanggal),
    namaFrame,
  };
}
