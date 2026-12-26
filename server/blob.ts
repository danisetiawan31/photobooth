import { BlobNotFoundError, del, get, head, put } from '@vercel/blob';
import type { Gudang } from './gudang.js';

/** Vercel Blob tertutup: berkasnya hanya bisa dibuka lewat server ini. */
export const gudangBlob: Gudang = {
  async simpan(nama, data, jenis, hari) {
    await put(nama, Buffer.from(data), {
      access: 'private',
      contentType: jenis,
      addRandomSuffix: false,
      allowOverwrite: true,
      ttlDays: hari,
    });
  },
  async baca(nama) {
    // Hasil bisa dikirim ulang dengan frame lain, jadi jangan memakai salinan lama.
    const isi = await get(nama, { access: 'private', useCache: false });
    if (isi?.statusCode !== 200) return null;
    return { data: isi.stream, diunggah: isi.blob.uploadedAt };
  },
  async cek(nama) {
    try {
      return (await head(nama)).uploadedAt;
    } catch (sebab) {
      if (sebab instanceof BlobNotFoundError) return null;
      throw sebab;
    }
  },
  async hapus(nama) {
    await del([...nama]);
  },
};
