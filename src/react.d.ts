import 'react';

declare module 'react' {
  // Variabel CSS yang dipakai lewat atribut style.
  interface CSSProperties {
    '--rasio'?: number;
    '--skala'?: number;
  }
}
