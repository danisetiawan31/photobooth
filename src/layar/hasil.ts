export interface Hasil {
  readonly berkas: File;
  /** Alamat blob untuk ditampilkan dan diunduh. */
  readonly alamat: string;
  readonly tanggal: string;
  readonly namaFrame: string;
}
