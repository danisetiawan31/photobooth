import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/anton/latin-400.css';
import '@fontsource/archivo/latin-500.css';
import '@fontsource/archivo/latin-700.css';
import '@fontsource/bangers/latin-400.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/chewy/latin-400.css';
import '@fontsource/comfortaa/latin-700.css';
import '@fontsource/fredoka/latin-700.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/niconne/latin-400.css';
import '@fontsource/old-standard-tt/latin-400-italic.css';
import '@fontsource/outfit/latin-500.css';
import '@fontsource/outfit/latin-600.css';
import '@fontsource/quicksand/latin-700.css';
import '@fontsource/syne/latin-800.css';
import '@fontsource-variable/figtree/index.css';
import './frame/huruf/huruf.css';
import { App, Undangan } from './App';
import { AturNama } from './layar/AturNama';
import { Panggung } from './layar/Panggung';
import { NamaTamu, namaDiPerangkat, namaTetap } from './nama/nama';
import { siapkanSimpanan } from './simpanan/simpanan';
import './gaya/kain.css';
import './gaya/dasar.css';
import './gaya/layar.css';

const akar = document.getElementById('root');
if (!akar) throw new Error('Elemen #root tidak ditemukan');

function halaman() {
  if (location.pathname.startsWith('/undangan')) return <Undangan />;
  if (location.pathname.startsWith('/atur')) {
    return (
      <Panggung terbuka>
        <AturNama />
      </Panggung>
    );
  }
  return (
    <NamaTamu value={namaDiPerangkat()}>
      <App />
    </NamaTamu>
  );
}

if (location.pathname.startsWith('/atur') && namaTetap(location.hostname) !== null) {
  // Di alamat ini namanya tidak bisa diganti, jadi halamannya dianggap tidak ada.
  location.replace('/');
} else {
  siapkanSimpanan();
  createRoot(akar).render(<StrictMode>{halaman()}</StrictMode>);
}
