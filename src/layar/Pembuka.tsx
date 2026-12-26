import { sebutKamu, useNama } from '../nama/nama';

interface Props {
  readonly onBuka: () => void;
}

export function Pembuka({ onBuka }: Props) {
  return (
    <main className="pembuka">
      <div className="papan">
        <h1>Photobooth</h1>
        <p>Dani &amp; {sebutKamu(useNama())}</p>
      </div>
      <button type="button" className="utama" onClick={onBuka}>
        Buka tirainya
      </button>
    </main>
  );
}
