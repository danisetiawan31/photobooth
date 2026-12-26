import { useEffect, useState } from 'react';
import { adaHasil } from './kiriman';

const SERING = 15_000;
const JARANG = 60_000;
/** Setelah selama ini ditunggu, server cukup ditanya semenit sekali supaya jatahnya awet. */
const LAMA_SERING = 10 * 60_000;

export interface Kabar {
  readonly ada: boolean;
  readonly putus: boolean;
}

/** Menanyakan hasil dari Nasywa selama halamannya terlihat. */
export function useKabar(id: string, awal: boolean): Kabar {
  const [ada, setAda] = useState(awal);
  const [putus, setPutus] = useState(false);

  useEffect(() => {
    if (ada) return;
    const mulai = Date.now();
    let jeda: ReturnType<typeof setTimeout> | undefined;
    let bertanya = false;
    let selesai = false;
    const berhenti = () => selesai;

    const tanya = async () => {
      if (bertanya || berhenti() || document.visibilityState !== 'visible') return;
      clearTimeout(jeda);
      bertanya = true;
      const jawaban = await adaHasil(id).catch(() => null);
      bertanya = false;
      if (berhenti()) return;
      setPutus(jawaban === null);
      if (jawaban === true) {
        setAda(true);
        return;
      }
      jeda = setTimeout(
        () => {
          void tanya();
        },
        Date.now() - mulai < LAMA_SERING ? SERING : JARANG,
      );
    };
    const terlihat = () => {
      void tanya();
    };

    void tanya();
    document.addEventListener('visibilitychange', terlihat);
    return () => {
      selesai = true;
      clearTimeout(jeda);
      document.removeEventListener('visibilitychange', terlihat);
    };
  }, [id, ada]);

  return { ada, putus };
}
