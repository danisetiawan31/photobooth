import { expect, type Page, test } from '@playwright/test';
import { KODE_TIRUAN } from '../server/tiruan';
import {
  empatFoto,
  jadi,
  jamTiruan,
  kameraHidup,
  kartuTengah,
  pilihCara,
  sampaiPilih,
  terlihatUtuh,
} from './alat';
import { isiKode, nasywaBuka, nasywaKirim, nasywaSampaiHasil } from './alat-jauhan';

/** Alamat selain alamat lama. Di sini namanya bisa diatur. */
const UMUM = 'http://umum.localhost:4173';

// Kamera hanya boleh dipakai di alamat yang aman. Chrome menganggap *.localhost aman.
test.use({ baseURL: UMUM });

const tanpaNamaTetap = async (page: Page) => {
  await expect(page.locator('body')).not.toContainText(/nasywa/i);
  expect(await page.title()).not.toMatch(/nasywa/i);
};

async function aturNama(page: Page, nama: string): Promise<void> {
  await page.goto('/atur');
  await isiKode(page, KODE_TIRUAN);
  await page.getByLabel('Nama', { exact: true }).fill(nama);
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByRole('status')).toContainText('Tersimpan.');
}

async function bareng(page: Page): Promise<void> {
  await page.goto('/');
  await pilihCara(page, 'Lagi bareng');
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(page);
  await sampaiPilih(page);
}

const frameJadi = (page: Page) => page.locator('.kartu canvas[data-keadaan="jadi"]');

test('alamat lama tidak punya halaman pengaturan', async ({ page }) => {
  await page.goto('http://localhost:4173/atur');
  await expect(page).toHaveURL('http://localhost:4173/');
  await expect(page.getByText('Dani & Nasywa')).toBeVisible();
});

test('nama yang tersimpan tidak berpengaruh di alamat lama', async ({ page }) => {
  await page.goto('http://localhost:4173/');
  await page.evaluate(() => {
    localStorage.setItem('photobooth-nama', 'Rani');
  });
  await page.reload();
  await expect(page.getByText('Dani & Nasywa')).toBeVisible();
});

test('mengatur nama selalu butuh kode', async ({ page }) => {
  await page.goto('/atur');
  await terlihatUtuh(page, 'Masuk');
  await isiKode(page, 'kode-yang-salah');
  await expect(page.getByText('Kodenya belum cocok.')).toBeVisible();
  await expect(page.getByLabel('Nama', { exact: true })).toBeHidden();

  await isiKode(page, KODE_TIRUAN);
  await expect(page.getByRole('heading', { name: 'Foto sama siapa?' })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Kode', { exact: true })).toBeVisible();
  // Kodenya tidak tertinggal di perangkat.
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(KODE_TIRUAN);
});

test(
  'nama diperiksa, disimpan, dan bisa dikosongkan',
  { tag: '@tampilan' },
  async ({ page }, info) => {
    await page.goto('/atur');
    await isiKode(page, KODE_TIRUAN);
    const nama = page.getByLabel('Nama', { exact: true });
    const simpan = page.getByRole('button', { name: 'Simpan' });
    await terlihatUtuh(page, 'Simpan', 'Buka photobooth');
    await expect(simpan).toBeDisabled();
    for (const salah of ['Rani123', 'Namanya kepanjangan']) {
      await nama.fill(salah);
      await expect(page.getByText('Huruf saja, paling banyak 12.')).toBeVisible();
      await expect(simpan).toBeDisabled();
    }
    await nama.fill('nasywa');
    await expect(page.getByText('10 dari 10 frame tampil.')).toBeVisible();
    await nama.fill('  rani ');
    await expect(page.getByText('8 dari 10 frame tampil.')).toBeVisible();
    await simpan.click();
    await expect(page.getByText('Sekarang tertulis Dani & Rani.')).toBeVisible();
    await expect(nama).toHaveValue('Rani');
    await page.screenshot({ path: info.outputPath('atur.png') });

    await page.getByRole('button', { name: 'Buka photobooth' }).click();
    await expect(page.getByText('Dani & Rani')).toBeVisible();

    await page.goto('/atur');
    await isiKode(page, KODE_TIRUAN);
    await page.getByRole('button', { name: 'Kosongkan nama' }).click();
    await expect(page.getByText('Sekarang tertulis Dani & kamu.')).toBeVisible();
    await page.goto('/');
    await expect(page.getByText('Dani & kamu')).toBeVisible();
    await tanpaNamaTetap(page);
  },
);

test('perangkat yang menolak menyimpan diberi tahu', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('penuh', 'QuotaExceededError');
    };
  });
  await page.goto('/atur');
  await isiKode(page, KODE_TIRUAN);
  await page.getByLabel('Nama', { exact: true }).fill('Rani');
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByText('Perangkat ini menolak menyimpan.')).toBeVisible();
});

test('foto bareng tanpa nama', async ({ page }) => {
  await jamTiruan(page);
  await bareng(page);
  await expect(page.locator('.kartu')).toHaveCount(8);
  await expect(frameJadi(page)).toHaveCount(8);
  await tanpaNamaTetap(page);
  await page.getByRole('button', { name: 'Pakai frame ini' }).click();
  await jadi(page);
  await expect(page.getByRole('img', { name: /^Foto Dani dan kamu di frame/ })).toBeVisible();
  await tanpaNamaTetap(page);
});

test('foto bareng dengan nama lain, tetap sama setelah dimuat ulang', async ({ page }) => {
  await jamTiruan(page);
  await aturNama(page, 'Rani');
  await bareng(page);
  await expect(frameJadi(page)).toHaveCount(8);
  await tanpaNamaTetap(page);

  // Dua frame khusus tidak muncul, tidak pula disebut terkunci.
  const nama: string[] = [];
  for (let n = 0; n < 8; n++) {
    nama.push((await kartuTengah(page).getAttribute('aria-label')) ?? '');
    const lanjut = page.getByRole('button', { name: 'Frame berikutnya' });
    if (n < 7) await lanjut.click();
    else await expect(lanjut).toBeDisabled();
  }
  expect(new Set(nama).size).toBe(8);

  await page.getByRole('button', { name: 'Pakai frame ini' }).click();
  await jadi(page);
  const hasil = page.getByRole('img', { name: /^Foto Dani dan Rani di frame/ });
  await expect(hasil).toBeVisible();
  await page.reload();
  await jadi(page);
  await expect(hasil).toBeVisible();
  await tanpaNamaTetap(page);
});

test('nama di frame benar-benar tercetak', async ({ page }) => {
  await jamTiruan(page);
  const sidik = async () => {
    await expect(frameJadi(page)).toHaveCount(8);
    // Bagian atas tiket kanan, tempat nama tamu di frame teater.
    return page
      .locator('.kartu canvas')
      .first()
      .evaluate((k: HTMLCanvasElement) => {
        const d = k.getContext('2d')?.getImageData(195, 66, 130, 38).data ?? [];
        return Array.from(d).join();
      });
  };
  await aturNama(page, 'Rani');
  await bareng(page);
  const rani = await sidik();
  await page.reload();
  expect(await sidik()).toBe(rani);
  await page.evaluate(() => {
    localStorage.setItem('photobooth-nama', 'Maya');
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Pilih framenya' })).toBeVisible();
  expect(await sidik()).not.toBe(rani);
});

const kirimKe = (page: Page, nama: string) =>
  page.getByRole('button', { name: `Kirim ke ${nama}` });

async function mengundang(page: Page, sebutan: string): Promise<string> {
  await page.goto('/');
  await pilihCara(page, 'Lagi jauhan');
  await isiKode(page, KODE_TIRUAN);
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(page);
  await empatFoto(page, `Tinggal ${sebutan}`);
  await page.getByRole('button', { name: `Undang ${sebutan}` }).click();
  await expect(kirimKe(page, sebutan)).toBeVisible({ timeout: 15_000 });
  return page.getByRole('link', { name: /undangan$/ }).evaluate((a: HTMLAnchorElement) => a.href);
}

test('foto jauhan memakai nama di undangannya sampai selesai', async ({ page, browser }) => {
  test.slow();
  await jamTiruan(page);
  await aturNama(page, 'Rani');
  const alamat = await mengundang(page, 'Rani');
  expect(alamat).toContain(`${UMUM}/undangan#`);
  expect(alamat).not.toMatch(/rani/i);
  await tanpaNamaTetap(page);

  // Nama di perangkat Dani diganti, tetapi undangan ini tetap untuk orang yang sama.
  await page.evaluate(() => {
    localStorage.setItem('photobooth-nama', 'Maya');
  });
  await page.reload();
  await expect(kirimKe(page, 'Rani')).toBeVisible();
  await page.getByRole('button', { name: 'Sudah kukirim' }).click();
  await expect(page.getByText('Tinggal menunggu Rani.')).toBeVisible();

  const tamu = await nasywaBuka(browser, alamat);
  await expect(tamu.getByRole('heading', { name: 'Hai, Rani' })).toBeVisible();
  await tanpaNamaTetap(tamu);
  await tamu.getByRole('button', { name: 'Duduk di sini' }).click();
  await nasywaSampaiHasil(tamu, 'Boarding pass');
  await expect(tamu.getByRole('img', { name: /^Foto Dani dan Rani di frame/ })).toBeVisible();
  await tanpaNamaTetap(tamu);
  await nasywaKirim(tamu);
  await tamu.goto('about:blank');
  await tamu.goto(alamat);
  await expect(tamu.getByRole('heading', { name: 'Hai lagi, Rani' })).toBeVisible();
  await tamu.context().close();

  await page.clock.runFor(31_000);
  await expect(page.getByText('Rani sudah foto dan sudah memilih framenya.')).toBeVisible();
  await page.getByRole('button', { name: 'Lihat hasilnya' }).click();
  await jadi(page);
  await expect(page.getByRole('img', { name: /^Foto Dani dan Rani/ })).toBeVisible();
});

test('foto jauhan tanpa nama menyapa tanpa nama', async ({ page, browser }) => {
  await jamTiruan(page);
  const alamat = await mengundang(page, 'dia');
  await tanpaNamaTetap(page);
  const tamu = await nasywaBuka(browser, alamat);
  await expect(tamu.getByRole('heading', { name: 'Hai', exact: true })).toBeVisible();
  await tanpaNamaTetap(tamu);
  await tamu.context().close();
});

test('undangan lama yang belum membawa nama tetap terbuka', async ({ page, browser }) => {
  await jamTiruan(page);
  await page.route('**/api/undangan?berkas=nama', (jalur) =>
    jalur.request().method() === 'PUT' ? jalur.fulfill({ status: 204 }) : jalur.continue(),
  );
  await page.goto('http://localhost:4173/');
  await pilihCara(page, 'Lagi jauhan');
  await isiKode(page, KODE_TIRUAN);
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(page);
  await empatFoto(page, 'Tinggal Nasywa');
  await page.getByRole('button', { name: 'Undang Nasywa' }).click();
  await expect(kirimKe(page, 'Nasywa')).toBeVisible({ timeout: 15_000 });
  const alamat = await page
    .getByRole('link', { name: /undangan$/ })
    .evaluate((a: HTMLAnchorElement) => a.href);
  const tamu = await nasywaBuka(browser, alamat);
  await expect(tamu.getByRole('heading', { name: 'Hai, Nasywa' })).toBeVisible();
  await terlihatUtuh(tamu, 'Duduk di sini');
  await tamu.context().close();
});
