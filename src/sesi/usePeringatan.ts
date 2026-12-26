import { useEffect } from 'react';

/**
 * Browser bertanya dulu sebelum halaman ditutup, bila ada yang bisa hilang.
 * Tidak perlu bertanya bila semuanya sudah aman di perangkat ini.
 */
export function usePeringatan(bisaHilang: boolean, aman: () => boolean): void {
  useEffect(() => {
    if (!bisaHilang) return;
    const tahan = (e: BeforeUnloadEvent) => {
      if (!aman()) e.preventDefault();
    };
    addEventListener('beforeunload', tahan);
    return () => {
      removeEventListener('beforeunload', tahan);
    };
  }, [bisaHilang, aman]);
}
