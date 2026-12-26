const BULAN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;
const HARI = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const duaAngka = (n: number) => String(n).padStart(2, '0');

interface Bagian {
  readonly hari: string;
  readonly tgl: number;
  readonly bulan: string;
  readonly tahun: number;
  /** Dua angka, misalnya tanggal 5 Januari 2027 menjadi 05, 01, 27. */
  readonly dd: string;
  readonly mm: string;
  readonly yy: string;
}

/** Mengikuti zona waktu perangkat. */
function urai(tanggal: Date): Bagian {
  const bulan = BULAN[tanggal.getMonth()];
  const hari = HARI[tanggal.getDay()];
  if (bulan === undefined || hari === undefined) throw new RangeError('Tanggal tidak valid');
  const tahun = tanggal.getFullYear();
  return {
    hari,
    tgl: tanggal.getDate(),
    bulan,
    tahun,
    dd: duaAngka(tanggal.getDate()),
    mm: duaAngka(tanggal.getMonth() + 1),
    yy: duaAngka(tahun % 100),
  };
}

/** "25 December 2026" */
export function tanggalPanjang(tanggal: Date): string {
  const { tgl, bulan, tahun } = urai(tanggal);
  return `${tgl} ${bulan} ${tahun}`;
}

/** "25 Dec 2026" */
export function tanggalPendek(tanggal: Date): string {
  const { tgl, bulan, tahun } = urai(tanggal);
  return `${tgl} ${bulan.slice(0, 3)} ${tahun}`;
}

/** "Friday, 25 Dec" */
export function hariTanggal(tanggal: Date): string {
  const { hari, tgl, bulan } = urai(tanggal);
  return `${hari}, ${tgl} ${bulan.slice(0, 3)}`;
}

export function tahun(tanggal: Date): string {
  return String(urai(tanggal).tahun);
}

/** Huruf awal kedua nama, lalu tanggal dan bulan. 14 Februari dengan Nasywa: "DN 1402". */
export function nomorPenerbangan(tanggal: Date, nama: string): string {
  const { dd, mm } = urai(tanggal);
  return `D${nama.charAt(0)} ${dd}${mm}`;
}

/** Waktu lagu di pemutar musik: 25 Desember 2026 menjadi "25:12" dan "20:26". */
export function waktuLagu(tanggal: Date): readonly [string, string] {
  const { dd, mm, yy, tahun } = urai(tanggal);
  return [`${dd}:${mm}`, `${duaAngka(Math.floor(tahun / 100))}:${yy}`];
}

/** Kode di bawah barcode tiket konser: "D A N I 2 5 1 2 2 0 2 6 N A S Y W A" */
export function kodeTiket(tanggal: Date, nama: string): string {
  const { dd, mm, tahun } = urai(tanggal);
  return Array.from(`DANI${dd}${mm}${tahun}${nama.toUpperCase().replaceAll(' ', '')}`).join(' ');
}

/** Tanggal di layar kamera digital: "'26 12 25" */
export function tanggalKamera(tanggal: Date): string {
  const { dd, mm, yy } = urai(tanggal);
  return `'${yy} ${mm} ${dd}`;
}
