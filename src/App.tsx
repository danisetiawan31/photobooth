import { useEffect, useState } from 'react';
import { idDariPagar, pagarTunggu, undanganDariPagar } from './jauhan/alamat';
import { ingatUndangan, undanganDiingat } from './jauhan/ingatan';
import { type Cara, CaraFoto } from './layar/CaraFoto';
import { DaniJauhan } from './layar/DaniJauhan';
import { FotoBareng } from './layar/FotoBareng';
import { NasywaJauhan, UndanganTidakAda } from './layar/NasywaJauhan';
import { Panggung } from './layar/Panggung';
import { Pembuka } from './layar/Pembuka';
import { ingatLayar, type Layar, layarDiingat } from './simpanan/simpanan';

const gantiPagar = (pagar: string) => {
  history.replaceState(null, '', location.pathname + pagar);
};

/** Halaman depan, tempat Dani memilih cara foto. */
export function App() {
  // Alamat halaman menunggu langsung membuka undangannya.
  const [dariAlamat] = useState(() => undanganDariPagar(location.hash, new Date()));
  const [undangan, setUndangan] = useState(() => dariAlamat ?? undanganDiingat());
  // Null berarti tirainya masih tertutup.
  const [layarKini, setLayarKini] = useState(() => (dariAlamat ? 'jauhan' : layarDiingat()));
  const [terakhir, setTerakhir] = useState<Cara | null>(null);

  const pindah = (tujuan: Layar | null) => {
    ingatLayar(tujuan);
    setLayarKini(tujuan);
  };
  const gantiCara = () => {
    setTerakhir(layarKini === 'pilih' ? null : layarKini);
    pindah('pilih');
  };

  const layar = () => {
    switch (layarKini) {
      case null:
        return (
          <Pembuka
            onBuka={() => {
              pindah('pilih');
            }}
          />
        );
      case 'pilih':
        return (
          <CaraFoto
            awal={terakhir}
            adaUndangan={undangan !== null}
            onPilih={(pilihan) => {
              pindah(pilihan);
              if (pilihan === 'jauhan' && undangan) gantiPagar(pagarTunggu(undangan));
            }}
          />
        );
      case 'bareng':
        return <FotoBareng onGantiCara={gantiCara} />;
      case 'jauhan':
        return (
          <DaniJauhan
            undangan={undangan}
            onUndangan={(baru) => {
              ingatUndangan(baru);
              setUndangan(baru);
              gantiPagar(pagarTunggu(baru));
            }}
            onDihapus={() => {
              ingatUndangan(null);
              setUndangan(null);
              gantiPagar('');
              setTerakhir(null);
              pindah(null);
            }}
            onGantiCara={gantiCara}
          />
        );
    }
  };

  return <Panggung terbuka={layarKini !== null}>{layar()}</Panggung>;
}

/** Halaman yang dibuka Nasywa dari tautan undangan. */
export function Undangan() {
  const [id, setId] = useState(() => idDariPagar(location.hash));

  // Menempel tautan lain di tab yang sama tidak memuat ulang halaman.
  useEffect(() => {
    const ganti = () => {
      setId(idDariPagar(location.hash));
    };
    addEventListener('hashchange', ganti);
    return () => {
      removeEventListener('hashchange', ganti);
    };
  }, []);

  return (
    <Panggung terbuka>{id ? <NasywaJauhan key={id} id={id} /> : <UndanganTidakAda />}</Panggung>
  );
}
