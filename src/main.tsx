import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/anton/latin-400.css';
import '@fontsource/archivo/latin-700.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/niconne/latin-400.css';
import '@fontsource/old-standard-tt/latin-400-italic.css';
import '@fontsource/outfit/latin-500.css';
import '@fontsource/outfit/latin-600.css';
import '@fontsource/quicksand/latin-700.css';
import '@fontsource-variable/figtree/index.css';
import { App, Undangan } from './App';
import { siapkanSimpanan } from './simpanan/simpanan';
import './gaya/kain.css';
import './gaya/dasar.css';
import './gaya/layar.css';

const akar = document.getElementById('root');
if (!akar) throw new Error('Elemen #root tidak ditemukan');

siapkanSimpanan();
createRoot(akar).render(
  <StrictMode>{location.pathname.startsWith('/undangan') ? <Undangan /> : <App />}</StrictMode>,
);
