import { type Browser, expect, type Page } from '@playwright/test';
import { KODE_TIRUAN } from '../server/tiruan';
import {
  ALAMAT_API,
  type Berkas,
  buatId,
  FOTO_DANI,
  HEADER_KODE,
  HEADER_UNDANGAN,
} from '../shared/undangan';
import { empatFoto, jadi, jamTiruan, kameraHidup, pilihCara, tombolCetak } from './alat';

/** Menu berbagi tiruan yang mencatat isi pesannya di atribut halaman. */
export async function menuBerbagi(page: Page): Promise<void> {
  await page.addInitScript(() => {
    navigator.share = (data) => {
      document.documentElement.dataset['pesan'] = data?.text ?? '';
      return Promise.resolve();
    };
  });
}

export async function isiKode(page: Page, kode: string): Promise<void> {
  await page.getByLabel('Kode', { exact: true }).fill(kode);
  await page.getByRole('button', { name: 'Masuk' }).click();
}

/** Kamera berisi satu warna, supaya letak foto tiap orang bisa diperiksa. */
export async function kameraWarna(page: Page, warna: string): Promise<void> {
  await page.addInitScript((w) => {
    navigator.mediaDevices.getUserMedia = () => {
      const kanvas = document.createElement('canvas');
      kanvas.width = 600;
      kanvas.height = 800;
      const c = kanvas.getContext('2d');
      const aliran = kanvas.captureStream();
      if (c) {
        c.fillStyle = w;
        c.fillRect(0, 0, 600, 800);
      }
      return Promise.resolve(aliran);
    };
  }, warna);
}

export async function daniSiapFoto(page: Page): Promise<void> {
  await jamTiruan(page);
  await page.goto('/');
  await pilihCara(page, 'Lagi jauhan');
  await isiKode(page, KODE_TIRUAN);
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(page);
}

export const undanganSiap = (page: Page) =>
  expect(page.getByRole('button', { name: 'Kirim ke Nasywa' })).toBeVisible({ timeout: 15_000 });

/** Dani foto lalu mengirim undangan. Menghasilkan alamat untuk Nasywa. */
export async function daniMengundang(page: Page): Promise<string> {
  await daniSiapFoto(page);
  await empatFoto(page, 'Tinggal Nasywa');
  await page.getByRole('button', { name: 'Undang Nasywa' }).click();
  await undanganSiap(page);
  return page.getByRole('link', { name: /undangan$/ }).evaluate((a: HTMLAnchorElement) => a.href);
}

/** Gambar JPEG berisi satu warna. */
export async function gambarContoh(
  page: Page,
  lebar: number,
  tinggi: number,
  warna = '#000000',
): Promise<Buffer> {
  const isi = await page.evaluate(
    ([w, h, isian]) => {
      const kanvas = document.createElement('canvas');
      kanvas.width = w;
      kanvas.height = h;
      const c = kanvas.getContext('2d');
      if (c) {
        c.fillStyle = isian;
        c.fillRect(0, 0, w, h);
      }
      return kanvas.toDataURL('image/jpeg');
    },
    [lebar, tinggi, warna] as const,
  );
  return Buffer.from(isi.split(',')[1] ?? '', 'base64');
}

/**
 * Undangan yang langsung ada di server, untuk test yang hanya memeriksa HP Nasywa.
 * Undangan lama belum membawa nama, jadi `nama` bisa dikosongkan.
 */
export async function undanganContoh(
  page: Page,
  { warna = '#e01010', nama = 'Nasywa' }: { warna?: string; nama?: string | null } = {},
): Promise<string> {
  const id = buatId();
  const kirim = async (berkas: Berkas, data: Buffer) => {
    const jawaban = await page.request.put(`http://localhost:4173${ALAMAT_API}?berkas=${berkas}`, {
      headers: { [HEADER_UNDANGAN]: id, [HEADER_KODE]: encodeURIComponent(KODE_TIRUAN) },
      data,
    });
    expect(jawaban.status()).toBe(204);
  };
  const foto = await gambarContoh(page, 600, 800, warna);
  if (nama !== null) await kirim('nama', Buffer.from(nama));
  for (const berkas of FOTO_DANI) await kirim(berkas, foto);
  return `http://localhost:4173/undangan#${id}`;
}

/** Membuka undangan contoh di halaman ini, seolah-olah ini HP Nasywa. */
export async function jadiNasywa(page: Page): Promise<string> {
  const alamat = await undanganContoh(page);
  await jamTiruan(page);
  await page.goto(alamat);
  await page.getByRole('button', { name: 'Duduk di sini' }).click();
  return alamat;
}

export async function nasywaBuka(browser: Browser, alamat: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await jamTiruan(page);
  await page.goto(alamat);
  return page;
}

export async function nasywaSampaiHasil(page: Page, frame?: string): Promise<void> {
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(page);
  await empatFoto(page, 'Nah, ini kita');
  await page.getByRole('button', { name: 'Pilih framenya' }).click();
  if (frame !== undefined) {
    for (let n = 0; n < 11; n++) {
      if (await page.getByRole('heading', { name: frame }).isVisible()) break;
      await page.getByRole('button', { name: 'Frame berikutnya' }).click();
    }
  }
  await tombolCetak(page).click();
  await jadi(page);
}

export async function nasywaKirim(
  page: Page,
  apa: 'Hasil dan semua fotoku' | 'Hasilnya saja' = 'Hasilnya saja',
): Promise<void> {
  await page.getByRole('button', { name: 'Kirim ke Dani' }).click();
  await page.getByRole('radio', { name: apa }).check();
  await page.getByRole('button', { name: 'Kirim', exact: true }).click();
  await expect(page.getByText('Sudah sampai ke Dani.')).toBeVisible();
}

/** Ukuran dan isi gambar hasil. Dibaca lewat kanvas, karena web melarang mengambil alamat blob. */
export const sidikGambar = (page: Page) =>
  page.getByRole('img', { name: /^Foto Dani dan Nasywa/ }).evaluate(async (g: HTMLImageElement) => {
    await g.decode();
    const k = document.createElement('canvas');
    k.width = 90;
    k.height = 160;
    // Tanpa kartu grafis, karena pembulatan warnanya bisa berbeda setiap kali.
    k.getContext('2d', { willReadFrequently: true })?.drawImage(g, 0, 0, k.width, k.height);
    return { lebar: g.naturalWidth, tinggi: g.naturalHeight, isi: k.toDataURL() };
  });
