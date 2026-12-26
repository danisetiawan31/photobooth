export interface Isi {
  readonly data: BodyInit;
  readonly diunggah: Date;
}

/** Tempat menyimpan foto. Dibuat terpisah supaya server bisa diuji tanpa Vercel. */
export interface Gudang {
  simpan(nama: string, data: Uint8Array<ArrayBuffer>, jenis: string, hari: number): Promise<void>;
  baca(nama: string): Promise<Isi | null>;
  /** Kapan berkas diunggah, atau null bila tidak ada. */
  cek(nama: string): Promise<Date | null>;
  hapus(nama: readonly string[]): Promise<void>;
}

/** Penyimpanan di memori, untuk pengembangan dan test. Hilang saat server berhenti. */
export function gudangMemori(sekarang: () => Date = () => new Date()): Gudang {
  const isi = new Map<string, { data: Uint8Array<ArrayBuffer>; diunggah: Date }>();
  return {
    simpan(nama, data) {
      isi.set(nama, { data, diunggah: sekarang() });
      return Promise.resolve();
    },
    baca: (nama) => Promise.resolve(isi.get(nama) ?? null),
    cek: (nama) => Promise.resolve(isi.get(nama)?.diunggah ?? null),
    hapus(nama) {
      for (const n of nama) isi.delete(n);
      return Promise.resolve();
    },
  };
}
