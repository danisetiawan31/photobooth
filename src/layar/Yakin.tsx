import { useEffect, useRef } from 'react';

interface Props {
  readonly judul: string;
  readonly isi: string;
  readonly lanjut: string;
  readonly onLanjut: () => void;
  readonly onBatal: () => void;
}

/** Pertanyaan sebelum foto dihapus. */
export function Yakin({ judul, isi, lanjut, onLanjut, onBatal }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => {
      d?.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="yakin"
      aria-labelledby="yakin-judul"
      onCancel={(e) => {
        e.preventDefault();
        onBatal();
      }}
    >
      <h2 id="yakin-judul">{judul}</h2>
      <p>{isi}</p>
      <button type="button" className="utama" onClick={onBatal}>
        Jangan dulu
      </button>
      <button type="button" className="tautan" onClick={onLanjut}>
        {lanjut}
      </button>
    </dialog>
  );
}
