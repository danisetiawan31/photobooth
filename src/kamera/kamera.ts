import { potongTengah } from '../frame/potong';

export type MasalahKamera = 'ditolak' | 'tidak-ada' | 'dipakai' | 'tidak-didukung' | 'lain';

export class KameraTidakDidukung extends Error {
  override name = 'KameraTidakDidukung';
}

export function bacaMasalah(sebab: unknown): MasalahKamera {
  if (!(sebab instanceof Error)) return 'lain';
  switch (sebab.name) {
    case 'KameraTidakDidukung':
      return 'tidak-didukung';
    case 'NotAllowedError':
    case 'SecurityError':
      return 'ditolak';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'tidak-ada';
    case 'NotReadableError':
    case 'AbortError':
      return 'dipakai';
    default:
      return 'lain';
  }
}

export async function mintaKamera(): Promise<MediaStream> {
  if (!('mediaDevices' in navigator) || !('getUserMedia' in navigator.mediaDevices)) {
    throw new KameraTidakDidukung();
  }
  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1080 } },
  });
}

const JEDA_COBA = 700;

/**
 * Menyambung lagi kamera yang terputus. Sesaat setelah terputus, perangkat sering belum
 * terbaca atau masih dianggap terpakai, jadi dicoba beberapa kali sebelum menyerah.
 */
export async function sambungLagi(sisa = 3): Promise<MediaStream> {
  try {
    return await mintaKamera();
  } catch (sebab) {
    const masalah = bacaMasalah(sebab);
    if (sisa <= 1 || (masalah !== 'tidak-ada' && masalah !== 'dipakai')) throw sebab;
    await new Promise((lanjut) => setTimeout(lanjut, JEDA_COBA));
    return sambungLagi(sisa - 1);
  }
}

/** Sisi terpanjang foto. Cukup tajam untuk semua frame dan tetap ringan di HP. */
const SISI_TERPANJANG = 1600;

/**
 * Mengambil seluruh area bidik seperti yang terlihat di layar, termasuk pantulan cerminnya.
 * Mengembalikan null bila kamera belum memberi gambar.
 */
export function ambilFoto(video: HTMLVideoElement): HTMLCanvasElement | null {
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return null;
  // Kamera yang baru terputus bisa memberi gambar kosong berukuran 2x2.
  if (video.videoWidth < 16 || video.clientWidth === 0) return null;
  const p = potongTengah(
    { w: video.videoWidth, h: video.videoHeight },
    video.clientWidth / video.clientHeight,
  );
  const skala = Math.min(1, SISI_TERPANJANG / Math.max(p.w, p.h));
  const kanvas = document.createElement('canvas');
  kanvas.width = Math.round(p.w * skala);
  kanvas.height = Math.round(p.h * skala);
  const c = kanvas.getContext('2d');
  if (!c) return null;
  c.translate(kanvas.width, 0);
  c.scale(-1, 1);
  c.drawImage(video, p.x, p.y, p.w, p.h, 0, 0, kanvas.width, kanvas.height);
  return kanvas;
}
