import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import type { LetakFrame } from '../src/frame/frame';
import { LETAK } from '../src/frame/letak';
import { potongTengah, SKALA_GARIS } from '../src/frame/potong';
import {
  diSemuaLayar,
  empatFoto,
  fotoPilihan,
  jadi,
  jamTiruan,
  kameraHidup,
  kartuTengah,
  masukKamera,
  sampaiHasil,
  terlihatUtuh,
  tombolCetak,
} from './alat';
import { FRAME } from './daftar-frame';

/** Tombol di layar kamera tidak boleh berdempetan atau menabrak petunjuk. */
async function tombolKameraRenggang(page: Page): Promise<void> {
  const tombol = await page.locator('.alat button').all();
  const kotak = await Promise.all(tombol.map((t) => t.boundingBox()));
  expect(kotak).toHaveLength(3);
  let ujung = -Infinity;
  for (const k of kotak) {
    if (!k) throw new Error('Tombol kamera tidak tampil');
    expect(k.x - ujung).toBeGreaterThanOrEqual(8);
    expect(k.height).toBeGreaterThanOrEqual(44);
    ujung = k.x + k.width;
  }
  // Petunjuk tidak boleh menabrak garis batas bawah.
  const saran = await page.getByText('Pastikan wajah kalian').boundingBox();
  const garis = await page.locator('.garis').boundingBox();
  if (!saran || !garis) throw new Error('Petunjuk kamera tidak tampil');
  const bawah = garis.y + garis.height;
  expect(saran.y >= bawah || saran.y + saran.height <= bawah - 4).toBe(true);
}

test('dari buka tirai sampai gambar 1620x2880 tersimpan', async ({ page }) => {
  // Tiap layar diperiksa di semua ukuran, jadi butuh waktu lebih lama daripada test lain.
  test.slow();
  const masalah: string[] = [];
  page.on('pageerror', (e) => masalah.push(e.message));
  page.on('console', (p) => {
    if (p.type() === 'error') masalah.push(p.text());
  });
  const keluar: string[] = [];
  page.on('request', (r) => {
    const milikSendiri = r.url().startsWith('http://localhost:4173/');
    if (
      !/^(blob|data):/.test(r.url()) &&
      (!milikSendiri || r.method() !== 'GET' || r.url().includes('/api/'))
    ) {
      keluar.push(`${r.method()} ${r.url()}`);
    }
  });

  await jamTiruan(page);
  await page.goto('/');
  await diSemuaLayar(page, '1-pembuka', () => terlihatUtuh(page, 'Buka tirainya'));
  await page.getByRole('button', { name: 'Buka tirainya' }).click();
  await expect(page.getByRole('button', { name: 'Pilih salah satu' })).toBeDisabled();
  await diSemuaLayar(page, '1b-cara', () => terlihatUtuh(page, 'Pilih salah satu'));
  await page.getByRole('radio', { name: 'Lagi bareng' }).check();
  await page.getByRole('button', { name: 'Lanjut' }).click();
  await diSemuaLayar(page, '2-izin', () => terlihatUtuh(page, 'Nyalakan kamera'));

  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(page);
  await diSemuaLayar(page, '3-kamera', async () => {
    await terlihatUtuh(page, 'Jepret', 'Ulangi', 'Foto 4 belum diambil');
    // Perangkat dengan satu kamera tidak perlu tombol untuk menggantinya.
    await expect(page.getByRole('button', { name: /^Ganti ke kamera/ })).toBeHidden();
    await expect(page.getByRole('button', { name: /^Hitungan/ })).toBeInViewport({ ratio: 1 });
    await tombolKameraRenggang(page);
  });

  await empatFoto(page);
  await diSemuaLayar(page, '4-periksa', () =>
    terlihatUtuh(page, 'Pilih framenya', 'Foto ulang semua', 'Ulangi foto 1', 'Ulangi foto 4'),
  );

  await page.getByRole('button', { name: 'Pilih framenya' }).click();
  await expect(page.locator('.kartu canvas[data-keadaan="jadi"]')).toHaveCount(FRAME.length);
  await page.getByRole('button', { name: 'Frame berikutnya' }).click();
  await expect(page.getByRole('heading', { name: 'Boarding pass' })).toBeVisible();
  await diSemuaLayar(page, '5-pilih', async () => {
    await terlihatUtuh(page, 'Cetak', 'Kembali ke foto', 'Semua', 'Keren', 'Musik', 'Lucu');
    await terlihatUtuh(page, 'Frame sebelumnya', 'Frame berikutnya', 'Tambah foto dari kamera');
    for (const h of ['A', 'B', 'C', 'D']) {
      await expect(fotoPilihan(page, h)).toBeInViewport({ ratio: 1 });
    }
    await expect(kartuTengah(page)).toBeInViewport({ ratio: 1 });
  });

  await tombolCetak(page).click();
  await expect(page.getByRole('heading', { name: 'Lagi dicetak' })).toBeVisible();
  await jadi(page);
  await expect(page.getByText('25 Desember 2026')).toBeVisible();
  const simpan = page.getByRole('button', { name: /^Simpan/ });
  await diSemuaLayar(page, '6-hasil', async () => {
    await expect(simpan).toBeInViewport({ ratio: 1 });
    await terlihatUtuh(page, 'Ganti frame', 'Foto lagi');
    await expect(page.getByRole('img', { name: /Boarding pass/ })).toBeInViewport({
      ratio: 0.99,
    });
  });

  const [unduhan] = await Promise.all([page.waitForEvent('download'), simpan.click()]);
  expect(unduhan.suggestedFilename()).toBe('photobooth-2026-12-25-2130.png');
  const isi = await readFile(await unduhan.path());
  expect([...isi.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  const ukuran = await page
    .getByRole('img', { name: /Boarding pass/ })
    .evaluate((g: HTMLImageElement) => [g.naturalWidth, g.naturalHeight]);
  expect(ukuran).toEqual([1620, 2880]);

  expect(keluar).toEqual([]);
  expect(masalah).toEqual([]);
});

test('isi garis batas ikut tercetak utuh di semua frame', async ({ page }) => {
  await masukKamera(page);
  const garis = await page.locator('.garis').boundingBox();
  const bidik = await page.locator('.bidik').boundingBox();
  if (!garis || !bidik) throw new Error('Area kamera tidak tampil');
  const kiri = garis.x - bidik.x;
  const atas = garis.y - bidik.y;
  let sisaSisi = Infinity;
  let sisaTinggi = Infinity;
  for (const { w, h } of Object.values<LetakFrame>(LETAK).flatMap((l) => l.foto)) {
    const p = potongTengah({ w: bidik.width, h: bidik.height }, w / h, SKALA_GARIS);
    sisaSisi = Math.min(sisaSisi, kiri - p.x);
    sisaTinggi = Math.min(sisaTinggi, atas - p.y);
  }
  // Tidak keluar dari potongan mana pun, dan tidak lebih kecil daripada yang diperlukan.
  expect(Math.abs(sisaSisi)).toBeLessThan(1);
  expect(Math.abs(sisaTinggi)).toBeLessThan(1);
  expect(Math.abs(bidik.width - garis.width - 2 * kiri)).toBeLessThan(1.5);
  expect(Math.abs(bidik.height - garis.height - 2 * atas)).toBeLessThan(1.5);
});

test('foto lagi mengingatkan bila gambar belum disimpan', async ({ page }) => {
  await sampaiHasil(page);
  await page.getByRole('button', { name: 'Foto lagi', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('belum disimpan');
  await page.getByRole('button', { name: 'Jangan dulu' }).click();
  await expect(page.getByRole('heading', { name: 'Ini kita' })).toBeVisible();

  const unduhan = page.waitForEvent('download');
  await page.getByRole('button', { name: /^Simpan/ }).click();
  await unduhan;
  await page.getByRole('button', { name: 'Foto lagi', exact: true }).click();
  await expect(page.getByText('Pose 1 dari 4')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Foto 1 belum diambil' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Jepret' })).toBeEnabled();
});
