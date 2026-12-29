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

/** 'tegak' untuk satu orang: kamera HP memberi sudut pandang lebih luas di bentuk 4:3. */
export type BentukKamera = 'lebar' | 'tegak';

export type ArahKamera = 'depan' | 'belakang';

const HADAP: Record<ArahKamera, string> = { depan: 'user', belakang: 'environment' };

const UKURAN: Record<BentukKamera, MediaTrackConstraints> = {
  lebar: { width: { ideal: 1920 }, height: { ideal: 1080 } },
  tegak: { width: { ideal: 1600 }, height: { ideal: 1200 } },
};

export async function mintaKamera(
  bentuk: BentukKamera,
  arah: ArahKamera = 'depan',
): Promise<MediaStream> {
  if (!('mediaDevices' in navigator) || !('getUserMedia' in navigator.mediaDevices)) {
    throw new KameraTidakDidukung();
  }
  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: HADAP[arah], ...UKURAN[bentuk] },
  });
}

interface BerJalur {
  readonly getVideoTracks: () => readonly Pick<MediaStreamTrack, 'getSettings'>[];
}

const hadapAsli = (aliran: BerJalur): string =>
  aliran.getVideoTracks()[0]?.getSettings().facingMode ?? '';

/** Browser boleh memberi kamera lain bila yang diminta tidak ada, jadi yang dipakai kenyataannya. */
export function arahAsli(aliran: BerJalur, diminta: ArahKamera): ArahKamera {
  const hadap = hadapAsli(aliran);
  if (hadap === HADAP.depan) return 'depan';
  return hadap === HADAP.belakang ? 'belakang' : diminta;
}

/** Laptop dengan dua webcam tidak dihitung, karena webcam tidak punya arah. */
export async function adaKameraLain(aliran: BerJalur): Promise<boolean> {
  if (hadapAsli(aliran) === '') return false;
  try {
    const perangkat = await navigator.mediaDevices.enumerateDevices();
    return perangkat.filter((p) => p.kind === 'videoinput').length > 1;
  } catch {
    return false;
  }
}

const JEDA_COBA = 700;

/**
 * Menyambung lagi kamera yang terputus. Sesaat setelah terputus, perangkat sering belum
 * terbaca atau masih dianggap terpakai, jadi dicoba beberapa kali sebelum menyerah.
 */
export async function sambungLagi(
  bentuk: BentukKamera,
  arah: ArahKamera = 'depan',
  sisa = 3,
): Promise<MediaStream> {
  try {
    return await mintaKamera(bentuk, arah);
  } catch (sebab) {
    const masalah = bacaMasalah(sebab);
    if (sisa <= 1 || (masalah !== 'tidak-ada' && masalah !== 'dipakai')) throw sebab;
    await new Promise((lanjut) => setTimeout(lanjut, JEDA_COBA));
    return sambungLagi(bentuk, arah, sisa - 1);
  }
}

/** Sisi terpanjang foto. Cukup tajam untuk semua frame dan tetap ringan di HP. */
const SISI_TERPANJANG = 1920;

/**
 * Mengambil area bidik seperti yang terlihat di layar. Kamera depan tercermin, yang belakang tidak.
 * Isi `rasio` bila yang disimpan harus lebih lebar daripada yang terlihat.
 * Mengembalikan null bila kamera belum memberi gambar.
 */
export function ambilFoto(
  video: HTMLVideoElement,
  arah: ArahKamera,
  rasio = video.clientWidth / video.clientHeight,
): HTMLCanvasElement | null {
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return null;
  // Kamera yang baru terputus bisa memberi gambar kosong berukuran 2x2.
  if (video.videoWidth < 16 || video.clientWidth === 0) return null;
  const p = potongTengah({ w: video.videoWidth, h: video.videoHeight }, rasio);
  const skala = Math.min(1, SISI_TERPANJANG / Math.max(p.w, p.h));
  const kanvas = document.createElement('canvas');
  kanvas.width = Math.round(p.w * skala);
  kanvas.height = Math.round(p.h * skala);
  const c = kanvas.getContext('2d');
  if (!c) return null;
  if (arah === 'depan') {
    c.translate(kanvas.width, 0);
    c.scale(-1, 1);
  }
  c.drawImage(video, p.x, p.y, p.w, p.h, 0, 0, kanvas.width, kanvas.height);
  return kanvas;
}
