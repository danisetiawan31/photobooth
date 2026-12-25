/** Angka tujuh segmen untuk tanggal di layar kamera digital. */
const GARIS = {
  a: [3, 0, 15, 0],
  b: [17, 2, 17, 13],
  c: [17, 17, 17, 28],
  d: [3, 30, 15, 30],
  e: [1, 17, 1, 28],
  f: [1, 2, 1, 13],
  g: [3, 15, 15, 15],
} as const;
type Segmen = keyof typeof GARIS;

const ANGKA: Readonly<Record<string, readonly Segmen[]>> = {
  '0': ['a', 'b', 'c', 'd', 'e', 'f'],
  '1': ['b', 'c'],
  '2': ['a', 'b', 'g', 'e', 'd'],
  '3': ['a', 'b', 'g', 'c', 'd'],
  '4': ['f', 'g', 'b', 'c'],
  '5': ['a', 'f', 'g', 'c', 'd'],
  '6': ['a', 'f', 'g', 'e', 'd', 'c'],
  '7': ['a', 'b', 'c'],
  '8': ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  '9': ['a', 'b', 'c', 'd', 'f', 'g'],
};

export type Garis = readonly [number, number, number, number];

/** Garis untuk tulisan seperti "'26 12 25". Ujung kanannya di x = 0, atasnya di y = 0. */
export function garisDigital(teks: string): Garis[] {
  const garis: Garis[] = [];
  let x = 0;
  for (const huruf of teks) {
    if (huruf === ' ') {
      x += 17;
    } else if (huruf === "'") {
      garis.push([x + 4, 0, x + 2, 8]);
      x += 11;
    } else {
      const segmen = ANGKA[huruf];
      if (!segmen) throw new RangeError(`Angka digital tidak mengenal "${huruf}"`);
      for (const s of segmen) {
        const [x1, y1, x2, y2] = GARIS[s];
        garis.push([x + x1, y1, x + x2, y2]);
      }
      x += 29;
    }
  }
  const geser = 11 - x;
  return garis.map(([x1, y1, x2, y2]) => [x1 + geser, y1, x2 + geser, y2]);
}
