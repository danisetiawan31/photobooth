import { useEffect } from 'react';

/** Browser bertanya dulu sebelum halaman ditutup, selama ada yang bisa hilang. */
export function usePeringatan(bisaHilang: boolean): void {
  useEffect(() => {
    if (!bisaHilang) return;
    const tahan = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    addEventListener('beforeunload', tahan);
    return () => {
      removeEventListener('beforeunload', tahan);
    };
  }, [bisaHilang]);
}
