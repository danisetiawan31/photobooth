/** Nama orang yang duduk di sebelah Dani. Aturannya sama di layar dan di server. */
export const PANJANG_NAMA = 12;

/** Huruf Latin saja, karena huruf di frame tidak punya aksara lain. */
const BENTUK_NAMA = /^[A-Za-zÀ-ÖØ-Þà-öø-þ]+(?:[ '-][A-Za-zÀ-ÖØ-Þà-öø-þ]+)*$/;

/** Merapikan spasi dan huruf awal. Null bila tidak bisa dipakai sebagai nama. */
export function bacaNama(teks: string): string | null {
  const rapi = teks.normalize('NFC').replaceAll('’', "'").trim().replace(/\s+/g, ' ');
  if (rapi.length > PANJANG_NAMA || !BENTUK_NAMA.test(rapi)) return null;
  return rapi.replace(/(^| )(.)/g, (_, jeda: string, awal: string) => jeda + awal.toUpperCase());
}
