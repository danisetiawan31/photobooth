import { useState } from 'react';
import { bacaNama, PANJANG_NAMA } from '../../shared/nama';
import { FRAME, frameUntuk } from '../frame/daftar';
import { ingatNama, namaCetak, namaDiPerangkat, sebutKamu } from '../nama/nama';
import { MasukKode } from './MasukKode';

/** Halaman tersembunyi untuk Dani. Kodenya selalu ditanya dan tidak diingat. */
export function AturNama() {
  const [masuk, setMasuk] = useState(false);
  const [nama, setNama] = useState(namaDiPerangkat);
  const [teks, setTeks] = useState(nama ?? '');
  const [kabar, setKabar] = useState<string | null>(null);

  if (!masuk) {
    return (
      <MasukKode
        isi="Halaman ini hanya untuk kamu."
        onBenar={() => {
          setMasuk(true);
        }}
      />
    );
  }

  const baru = bacaNama(teks);
  const salah = teks.trim() !== '' && baru === null;
  const jumlah = frameUntuk(namaCetak(baru)).length;

  const simpan = (pilihan: string | null) => {
    if (!ingatNama(pilihan)) {
      setKabar('Perangkat ini menolak menyimpan. Coba di luar mode penyamaran.');
      return;
    }
    setNama(pilihan);
    setTeks(pilihan ?? '');
    setKabar(`Tersimpan. Sekarang tertulis Dani & ${sebutKamu(pilihan)}.`);
  };

  return (
    <main className="kode">
      <div className="kata">
        <h1>Foto sama siapa?</h1>
        <p>Berlaku di perangkat ini. Undangan yang sudah dikirim tetap memakai namanya sendiri.</p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (baru !== null) simpan(baru);
        }}
      >
        <label htmlFor="nama">Nama</label>
        <input
          id="nama"
          type="text"
          autoComplete="off"
          autoCapitalize="words"
          spellCheck={false}
          value={teks}
          aria-invalid={salah}
          aria-describedby="kabar-nama"
          onChange={(e) => {
            setTeks(e.target.value);
            setKabar(null);
          }}
        />
        <p id="kabar-nama" role="status">
          {kabar ??
            (salah
              ? `Huruf saja, paling banyak ${PANJANG_NAMA}.`
              : `${jumlah} dari ${FRAME.length} frame tampil.`)}
        </p>
        <button type="submit" className="utama" disabled={baru === null || baru === nama}>
          Simpan
        </button>
        {nama !== null && (
          <button
            type="button"
            className="tautan"
            onClick={() => {
              simpan(null);
            }}
          >
            Kosongkan nama
          </button>
        )}
        <button
          type="button"
          className="tautan"
          onClick={() => {
            location.assign('/');
          }}
        >
          Buka photobooth
        </button>
      </form>
    </main>
  );
}
