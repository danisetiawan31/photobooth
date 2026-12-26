import { type Browser, expect, type Page } from '@playwright/test';
import { KODE_TIRUAN } from '../server/tiruan';
import { empatFoto, jadi, jamTiruan, kameraHidup, pilihCara } from './alat';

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
  await page.getByRole('button', { name: 'Pakai frame ini' }).click();
  await jadi(page);
}

export async function nasywaKirim(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Kirim ke Dani' }).click();
  await expect(page.getByText('Sudah sampai ke Dani.')).toBeVisible();
}

export const sidikGambar = (page: Page) =>
  page.getByRole('img', { name: /^Foto Dani dan Nasywa/ }).evaluate(async (g: HTMLImageElement) => {
    const isi = await (await fetch(g.src).catch(() => null))?.arrayBuffer();
    return { lebar: g.naturalWidth, tinggi: g.naturalHeight, ukuran: isi?.byteLength };
  });
