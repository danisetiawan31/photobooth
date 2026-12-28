const duaAngka = (n: number) => String(n).padStart(2, '0');

/** Misalnya "photobooth-2026-12-25-2130.png". Akhirannya mengikuti jenis gambarnya. */
export function namaBerkas(t: Date, { type }: Blob): string {
  const akhiran = type === 'image/png' ? 'png' : 'jpg';
  const hari = [t.getFullYear(), duaAngka(t.getMonth() + 1), duaAngka(t.getDate())].join('-');
  return `photobooth-${hari}-${duaAngka(t.getHours())}${duaAngka(t.getMinutes())}.${akhiran}`;
}

/** iPad modern mengaku sebagai Mac, bedanya hanya layar sentuh. */
export function perangkatApple(agen: string, titikSentuh: number): boolean {
  return /iPhone|iPad|iPod/.test(agen) || (agen.includes('Macintosh') && titikSentuh > 1);
}

export function bisaBagikan(berkas: File): boolean {
  if (!('share' in navigator) || !('canShare' in navigator)) return false;
  return navigator.canShare({ files: [berkas] });
}

export type HasilBagikan = 'terkirim' | 'batal' | 'gagal';

/** Harus dipanggil langsung dari ketukan. Hanya berisi gambar, karena teks membuat Safari gagal. */
export async function bagikan(berkas: File): Promise<HasilBagikan> {
  try {
    await navigator.share({ files: [berkas] });
    return 'terkirim';
  } catch (sebab) {
    return sebab instanceof DOMException && sebab.name === 'AbortError' ? 'batal' : 'gagal';
  }
}

/** Alamatnya disatukan dengan pesan, karena sebagian aplikasi membuang salah satunya. */
export async function bagikanTeks(teks: string): Promise<HasilBagikan> {
  try {
    await navigator.share({ text: teks });
    return 'terkirim';
  } catch (sebab) {
    return sebab instanceof DOMException && sebab.name === 'AbortError' ? 'batal' : 'gagal';
  }
}

export async function salin(teks: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(teks);
    return true;
  } catch {
    return false;
  }
}

export function unduh(alamat: string, nama: string): void {
  const tautan = document.createElement('a');
  tautan.href = alamat;
  tautan.download = nama;
  document.body.append(tautan);
  tautan.click();
  tautan.remove();
}
