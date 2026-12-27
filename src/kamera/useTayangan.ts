import { type RefObject, type SyntheticEvent, useEffect, useRef, useState } from 'react';
import type { StatusKamera } from './useKamera';

const BATAS_TUNGGU = 4000;

export interface Tayangan {
  readonly video: RefObject<HTMLVideoElement | null>;
  /** Gambarnya sudah benar-benar tampil. */
  readonly siap: boolean;
  /** Lebar dibagi tinggi. */
  readonly rasioKamera: number;
  readonly onLoadedData: (e: SyntheticEvent<HTMLVideoElement>) => void;
}

/** Menampilkan kamera di elemen video, dan melapor bila gambarnya tidak kunjung muncul. */
export function useTayangan(status: StatusKamera, onMacet: () => void): Tayangan {
  const video = useRef<HTMLVideoElement>(null);
  const aliran = status.jenis === 'hidup' ? status.aliran : null;
  const [tampil, setTampil] = useState<MediaStream | null>(null);
  const siap = aliran !== null && tampil === aliran;
  const [rasioKamera, setRasioKamera] = useState(3 / 4);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.srcObject = aliran;
    if (!aliran) return;
    const putar = () => {
      // Safari menghentikan video saat aplikasi berpindah.
      if (document.visibilityState === 'visible') v.play().catch(() => undefined);
    };
    putar();
    document.addEventListener('visibilitychange', putar);
    return () => {
      document.removeEventListener('visibilitychange', putar);
    };
  }, [aliran]);

  useEffect(() => {
    if (aliran === null || siap) return;
    const batas = setTimeout(onMacet, BATAS_TUNGGU);
    return () => {
      clearTimeout(batas);
    };
  }, [aliran, siap, onMacet]);

  return {
    video,
    siap,
    rasioKamera,
    onLoadedData(e) {
      const { videoWidth, videoHeight } = e.currentTarget;
      if (videoHeight > 0) setRasioKamera(videoWidth / videoHeight);
      setTampil(aliran);
    },
  };
}
