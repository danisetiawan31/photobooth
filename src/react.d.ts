import 'react';

declare module 'react' {
  // Variabel CSS yang dipakai lewat atribut style.
  interface CSSProperties {
    '--sempit'?: number;
    '--rasio'?: number;
    '--jumlah'?: number;
    '--lebar'?: number;
    '--skala'?: number;
  }
}
