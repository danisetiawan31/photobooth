const BULAN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const duaAngka = (n: number) => String(n).padStart(2, '0');

/** Tanggal di boarding pass, misalnya "25 Dec 2026". Mengikuti zona waktu perangkat. */
export function tanggalFrame(tanggal: Date): string {
  const bulan = BULAN[tanggal.getMonth()];
  if (bulan === undefined) throw new RangeError('Tanggal tidak valid');
  return `${tanggal.getDate()} ${bulan} ${tanggal.getFullYear()}`;
}

/** Nomor penerbangan dari tanggal dan bulan, misalnya 14 Februari menjadi "DN 1402". */
export function nomorPenerbangan(tanggal: Date): string {
  if (Number.isNaN(tanggal.getTime())) throw new RangeError('Tanggal tidak valid');
  return `DN ${duaAngka(tanggal.getDate())}${duaAngka(tanggal.getMonth() + 1)}`;
}
