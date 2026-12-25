import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/archivo/latin-700.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/niconne/latin-400.css';
import '@fontsource-variable/figtree/index.css';
import { App } from './App';
import './gaya/kain.css';
import './gaya/dasar.css';
import './gaya/layar.css';

const akar = document.getElementById('root');
if (!akar) throw new Error('Elemen #root tidak ditemukan');

createRoot(akar).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
