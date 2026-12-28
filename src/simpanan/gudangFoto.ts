/** Foto sementara di perangkat ini. Tidak ada yang dikirim ke server. */
const NAMA = 'photobooth';
const GUDANG = 'foto';
const URUT_WAKTU = 'waktu';
const BATAS_UMUR = 24 * 60 * 60_000;
/** Safari sesekali tidak pernah menjawab. Web tidak boleh ikut berhenti. */
const BATAS_TUNGGU = 4000;

let basis: Promise<IDBDatabase> | null = null;

function tunggu<T>(permintaan: IDBRequest<T>): Promise<T> {
  return new Promise((selesai, gagal) => {
    permintaan.onsuccess = () => {
      selesai(permintaan.result);
    };
    permintaan.onerror = () => {
      gagal(permintaan.error ?? new Error('Penyimpanan gagal'));
    };
  });
}

async function sambung(): Promise<IDBDatabase> {
  const permintaan = indexedDB.open(NAMA, 1);
  permintaan.onupgradeneeded = () => {
    permintaan.result.createObjectStore(GUDANG).createIndex(URUT_WAKTU, URUT_WAKTU);
  };
  const db = await tunggu(permintaan);
  // Safari memutus sambungan saat aplikasi lama di latar belakang.
  db.onclose = () => {
    basis = null;
  };
  return db;
}

function denganBatas<T>(kerja: Promise<T>): Promise<T> {
  let batas: ReturnType<typeof setTimeout> | undefined;
  const lewat = new Promise<never>((_, gagal) => {
    batas = setTimeout(() => {
      gagal(new Error('Penyimpanan tidak menjawab'));
    }, BATAS_TUNGGU);
  });
  return Promise.race([kerja, lewat]).finally(() => {
    clearTimeout(batas);
  });
}

/** Menjalankan satu transaksi. Sambungan yang terputus dicoba sekali lagi. */
async function pakai<T>(
  cara: IDBTransactionMode,
  kerja: (gudang: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const sekali = async () => {
    basis ??= sambung();
    const transaksi = (await basis).transaction(GUDANG, cara);
    const selesai = new Promise<void>((beres, gagal) => {
      transaksi.oncomplete = () => {
        beres();
      };
      transaksi.onabort = () => {
        gagal(transaksi.error ?? new Error('Penyimpanan dibatalkan'));
      };
    });
    const [isi] = await Promise.all([tunggu(kerja(transaksi.objectStore(GUDANG))), selesai]);
    return isi;
  };
  try {
    return await denganBatas(sekali());
  } catch {
    basis = null;
    return denganBatas(sekali());
  }
}

/** Disimpan sebagai byte, karena Blob di penyimpanan Safari pernah bermasalah. */
export async function simpanGambar(kunci: string, gambar: Blob): Promise<void> {
  const isi = { byte: await gambar.arrayBuffer(), jenis: gambar.type, waktu: Date.now() };
  await pakai('readwrite', (g) => g.put(isi, kunci));
}

export async function bacaGambar(kunci: string): Promise<Blob | null> {
  const isi: unknown = await pakai<unknown>('readonly', (g) => g.get(kunci));
  if (typeof isi !== 'object' || isi === null || !('byte' in isi)) return null;
  const jenis = 'jenis' in isi && typeof isi.jenis === 'string' ? isi.jenis : 'image/jpeg';
  return isi.byte instanceof ArrayBuffer ? new Blob([isi.byte], { type: jenis }) : null;
}

export async function hapusGambar(kunci: string): Promise<void> {
  await pakai('readwrite', (g) => g.delete(kunci));
}

export async function hapusAwalan(awalan: string): Promise<void> {
  await pakai('readwrite', (g) => g.delete(IDBKeyRange.bound(awalan, `${awalan}\uffff`)));
}

/** Foto dari tab yang sudah lama ditutup dibersihkan setiap web dibuka. */
export async function bersihkanLama(): Promise<void> {
  const lama = IDBKeyRange.upperBound(Date.now() - BATAS_UMUR);
  const kunci = await pakai('readonly', (g) => g.index(URUT_WAKTU).getAllKeys(lama));
  for (const k of kunci) await pakai('readwrite', (g) => g.delete(k));
}
