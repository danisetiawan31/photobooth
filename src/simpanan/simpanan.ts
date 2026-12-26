import type { Empat } from '../cetak/bahan';
import type { NomorPose } from '../sesi/pose';
import { bacaCatatan, type Catatan, CATATAN_AWAL, perluLanjut } from './catatan';
import { bacaGambar, bersihkanLama, hapusAwalan, hapusGambar, simpanGambar } from './gudangFoto';
import { jadiJpeg, jadiKanvas } from './kanvas';

const KUNCI_TAB = 'photobooth-tab';
const KUNCI_LAYAR = 'photobooth-layar';
const KUNCI_SESI = 'photobooth-sesi:';
const MUTU = 0.95;

/** Catatan per tab, supaya dua tab tidak saling menimpa. */
function baca(kunci: string): string | null {
  try {
    return sessionStorage.getItem(kunci);
  } catch {
    return null;
  }
}

function tulis(kunci: string, isi: string | null): boolean {
  try {
    if (isi === null) sessionStorage.removeItem(kunci);
    else sessionStorage.setItem(kunci, isi);
    return true;
  } catch {
    return false;
  }
}

function awalan(tempat: string): string {
  const tab = baca(KUNCI_TAB) ?? crypto.randomUUID();
  tulis(KUNCI_TAB, tab);
  return `${tab}/${tempat}/`;
}

/** Layar di halaman depan setelah tirai dibuka. */
export type Layar = 'pilih' | 'bareng' | 'jauhan';

export const ingatLayar = (layar: Layar | null): void => {
  tulis(KUNCI_LAYAR, layar);
};

export function layarDiingat(): Layar | null {
  const layar = baca(KUNCI_LAYAR);
  return layar === 'pilih' || layar === 'bareng' || layar === 'jauhan' ? layar : null;
}

/** Dipanggil sekali sebelum halaman digambar. */
export function siapkanSimpanan(): void {
  const [navigasi] = performance.getEntriesByType('navigation');
  const bukaBaru = navigasi instanceof PerformanceNavigationTiming && navigasi.type === 'navigate';
  const lanjut = (tempat: string) => perluLanjut(bacaCatatan(baca(KUNCI_SESI + tempat)), bukaBaru);
  if (bukaBaru) {
    const layar = layarDiingat();
    const tempat = layar === 'jauhan' ? 'dani' : layar;
    if (tempat === null || !lanjut(tempat)) ingatLayar(null);
    for (const kunci of kunciSesi()) {
      if (!lanjut(kunci.slice(KUNCI_SESI.length))) tulis(kunci, null);
    }
  }
  bersihkanLama().catch(() => undefined);
}

function kunciSesi(): string[] {
  try {
    return Object.keys(sessionStorage).filter((k) => k.startsWith(KUNCI_SESI));
  } catch {
    return [];
  }
}

/** Satu sesi foto yang bisa dilanjutkan setelah halaman dimuat ulang. */
export interface Simpanan {
  /** Keadaan saat halaman ini dibuka. */
  readonly awal: {
    readonly catatan: Catatan;
    readonly foto: Empat<HTMLCanvasElement | null>;
    readonly hasil: Blob | null;
  };
  readonly catat: (ubahan: Partial<Catatan>) => void;
  readonly simpanFoto: (pose: NomorPose, foto: HTMLCanvasElement | null) => void;
  readonly simpanHasil: (gambar: Blob | null) => void;
  readonly kosongkan: () => void;
  /** Semuanya sudah tertulis, jadi memuat ulang tidak menghilangkan apa pun. */
  readonly aman: () => boolean;
}

const namaFoto = (pose: number) => `foto-${pose}`;
const NAMA_HASIL = 'hasil';

export async function bukaSimpanan(tempat: string): Promise<Simpanan> {
  const kunci = KUNCI_SESI + tempat;
  const depan = awalan(tempat);
  const lama = bacaCatatan(baca(kunci));
  let catatan = lama ?? CATATAN_AWAL;
  let tertulis = true;
  let tertunda = 0;
  let gagal = false;
  let antre: Promise<void> = Promise.resolve();

  // Dikerjakan berurutan, supaya foto yang diulang tidak tertimpa foto lamanya.
  const antrekan = (kerja: () => Promise<void>) => {
    tertunda += 1;
    antre = antre.then(kerja).then(
      () => {
        tertunda -= 1;
      },
      () => {
        tertunda -= 1;
        gagal = true;
      },
    );
  };
  const foto = async (pose: NomorPose) => {
    const gambar = await bacaGambar(depan + namaFoto(pose));
    return gambar && jadiKanvas(gambar);
  };

  let isi: Pick<Simpanan['awal'], 'foto' | 'hasil'> = {
    foto: [null, null, null, null],
    hasil: null,
  };
  if (lama) {
    try {
      const [a, b, c, d, hasil] = await Promise.all([
        foto(0),
        foto(1),
        foto(2),
        foto(3),
        bacaGambar(depan + NAMA_HASIL),
      ]);
      isi = { foto: [a, b, c, d], hasil };
    } catch {
      // Fotonya tidak terbaca, jadi sesi dilanjutkan tanpa foto.
    }
  } else {
    antrekan(() => hapusAwalan(depan));
  }

  const catat = (ubahan: Partial<Catatan>) => {
    catatan = { ...catatan, ...ubahan };
    tertulis = tulis(kunci, JSON.stringify(catatan));
  };

  return {
    awal: { catatan, ...isi },
    catat,
    simpanFoto(pose, kanvas) {
      antrekan(async () => {
        const nama = depan + namaFoto(pose);
        if (kanvas) await simpanGambar(nama, await jadiJpeg(kanvas, MUTU));
        else await hapusGambar(nama);
      });
    },
    simpanHasil(gambar) {
      const nama = depan + NAMA_HASIL;
      antrekan(() => (gambar ? simpanGambar(nama, gambar) : hapusGambar(nama)));
    },
    kosongkan() {
      catatan = CATATAN_AWAL;
      tertulis = tulis(kunci, null);
      antrekan(() => hapusAwalan(depan));
    },
    aman: () => tertulis && tertunda === 0 && !gagal,
  };
}
