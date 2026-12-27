import type { Frame, LetakFoto, Orang } from '../frame/frame';

export const MAKS_TAMBAHAN = 2;
/** 0 sampai 3 adalah keempat pose, 4 dan 5 foto tambahan. */
export const NOMOR_FOTO = [0, 1, 2, 3, 4, 5] as const;
export type NomorFoto = (typeof NOMOR_FOTO)[number];
export const HURUF_FOTO = ['A', 'B', 'C', 'D', 'E', 'F'] as const satisfies Record<
  NomorFoto,
  string
>;

const HATI = 0;

export interface IsiKotak {
  readonly foto: NomorFoto;
  /** Kosong bila kotaknya berisi foto berdua. */
  readonly milik?: Orang;
}

/** Isi semua kotak di satu frame, menurut urutan kotaknya. */
export type Susunan = readonly IsiKotak[];

/** Yang menentukan boleh tidaknya satu foto dipasang. */
export interface Aturan {
  readonly frame: Frame;
  readonly jenis: 'bareng' | 'jauhan';
  /** Pemilik tiap foto tambahan. Kosong untuk foto yang isinya sudah berdua. */
  readonly tambahan: readonly (Orang | undefined)[];
}

export const kotakFrame = ({ frame, jenis }: Pick<Aturan, 'frame' | 'jenis'>) =>
  jenis === 'jauhan' ? (frame.fotoJauhan ?? frame.foto) : frame.foto;

const awal = new WeakMap<readonly LetakFoto[], Partial<Record<Aturan['jenis'], Susunan>>>();

/** Hasilnya selalu objek yang sama, supaya pratinjau yang tidak berubah tidak digambar ulang. */
export function susunanAwal(aturan: Pick<Aturan, 'frame' | 'jenis'>): Susunan {
  const kotak = kotakFrame(aturan);
  const ada = awal.get(kotak);
  const lama = ada?.[aturan.jenis];
  if (lama) return lama;
  const baru = kotak.map(({ pose, milik }): IsiKotak =>
    aturan.jenis === 'jauhan' && milik ? { foto: pose, milik } : { foto: pose },
  );
  awal.set(kotak, { ...ada, [aturan.jenis]: baru });
  return baru;
}

/** Dua kotak yang bersebelahan, tempat dua setengah hati bertemu. Dani di kotak pertama. */
const pasanganDari = ({ frame }: Aturan, kotak: number) =>
  frame.pasangan?.find((p) => p.includes(kotak));

export type Halangan = 'hati' | 'milik-lain';

/** Kenapa foto ini tidak bisa dipasang di kotak itu, atau null bila bisa. */
export function halangan(
  aturan: Aturan,
  kotak: number,
  { foto, milik }: IsiKotak,
): Halangan | null {
  if (foto === HATI) return milik && !pasanganDari(aturan, kotak) ? 'hati' : null;
  if (foto <= 3) return null;
  return aturan.tambahan[foto - 4] === milik ? null : 'milik-lain';
}

export const sama = (a: IsiKotak | undefined, b: IsiKotak | undefined): boolean =>
  a !== undefined && a.foto === b?.foto && a.milik === b.milik;

export const susunanSama = (a: Susunan, b: Susunan): boolean =>
  a.length === b.length && a.every((isi, i) => sama(isi, b[i]));

/** Susunan yang diingat bisa berasal dari foto atau frame yang sudah berubah. */
export function susunanSah(aturan: Aturan, susunan: Susunan): boolean {
  const asli = susunanAwal(aturan);
  return (
    susunan.length === asli.length &&
    susunan.every((isi, i) => {
      if ((isi.milik === undefined) !== (asli[i]?.milik === undefined)) return false;
      if (isi.foto > 3 && isi.foto - 4 >= aturan.tambahan.length) return false;
      if (halangan(aturan, i, isi) !== null) return false;
      if (isi.foto !== HATI || !isi.milik) return true;
      const [kiri = -1, kanan = -1] = pasanganDari(aturan, i) ?? [];
      return (
        sama(susunan[kiri], { foto: HATI, milik: 'dani' }) &&
        sama(susunan[kanan], { foto: HATI, milik: 'nasywa' })
      );
    })
  );
}

/** Isi untuk kotak yang setengah hatinya hilang: orang satunya, sebisanya dengan pose yang sama. */
function penggantiTeman(aturan: Aturan, susunan: Susunan, teman: number, isi: IsiKotak): IsiKotak {
  const orang: readonly Orang[] = isi.milik === 'dani' ? ['nasywa', 'dani'] : ['dani', 'nasywa'];
  const pilihan = orang.flatMap((milik) =>
    NOMOR_FOTO.filter((foto) => foto !== HATI)
      .toSorted((a, b) => Number(b === isi.foto) - Number(a === isi.foto))
      .map((foto) => ({ foto, milik })),
  );
  const bebas = pilihan.find(
    (p) =>
      halangan(aturan, teman, p) === null && !susunan.some((s, i) => i !== teman && sama(s, p)),
  );
  return bebas ?? { foto: 1, milik: orang[0] ?? 'dani' };
}

/**
 * Memasang satu foto. Foto yang sudah dipakai di kotak lain bertukar tempat, dan dua setengah
 * hati selalu datang dan pergi bersama.
 */
export function pasang(aturan: Aturan, susunan: Susunan, kotak: number, isi: IsiKotak): Susunan {
  const kini = susunan[kotak];
  if (!kini || sama(kini, isi) || halangan(aturan, kotak, isi) !== null) return susunan;
  const baru = [...susunan];
  const [kiri = kotak, kanan = kotak] = pasanganDari(aturan, kotak) ?? [];
  const teman = kotak === kiri ? kanan : kiri;
  const temanKini = susunan[teman];

  if (isi.milik && isi.foto === HATI && temanKini) {
    const [a, b] = [susunan[kiri], susunan[kanan]];
    const lama = susunan.findIndex((s) => sama(s, { foto: HATI, milik: 'dani' }));
    const [kiriLama = -1, kananLama = -1] = pasanganDari(aturan, lama) ?? [];
    if (a && b && kiriLama >= 0) {
      baru[kiriLama] = a;
      baru[kananLama] = b;
    }
    baru[kiri] = { foto: HATI, milik: 'dani' };
    baru[kanan] = { foto: HATI, milik: 'nasywa' };
    return baru;
  }

  const lain = susunan.findIndex((s, i) => i !== kotak && sama(s, isi));
  if (kini.milik && kini.foto === HATI && temanKini) {
    const [kiriLain, kananLain] = pasanganDari(aturan, lain) ?? [];
    const temanLain = lain === kiriLain ? kananLain : kiriLain;
    const isiTeman = temanLain === undefined ? undefined : susunan[temanLain];
    baru[kotak] = isi;
    if (isiTeman && kiriLain !== undefined && kananLain !== undefined) {
      baru[teman] = isiTeman;
      baru[kiriLain] = { foto: HATI, milik: 'dani' };
      baru[kananLain] = { foto: HATI, milik: 'nasywa' };
      return baru;
    }
    baru[teman] = penggantiTeman(aturan, baru, teman, isi);
    return baru;
  }

  // Bila kotaknya lebih banyak daripada fotonya, foto yang sama memang dipakai berulang.
  const berulang = new Set(susunanAwal(aturan).map((s) => `${s.milik ?? ''}${s.foto}`));
  if (lain >= 0 && berulang.size === susunan.length) baru[lain] = kini;
  baru[kotak] = isi;
  return baru;
}

/** Mengganti orang di kotak satu orang, sebisanya dengan pose yang sama. */
export function gantiOrang(aturan: Aturan, susunan: Susunan, kotak: number, milik: Orang): Susunan {
  const kini = susunan[kotak];
  if (!kini?.milik || kini.milik === milik) return susunan;
  const foto = kini.foto === HATI || kini.foto > 3 ? 1 : kini.foto;
  return pasang(aturan, susunan, kotak, { foto, milik });
}
