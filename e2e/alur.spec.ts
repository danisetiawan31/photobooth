import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { LetakFrame } from '../src/frame/frame';
import { LETAK } from '../src/frame/letak';
import { potongTengah, SKALA_GARIS } from '../src/frame/potong';
import { empatFoto, jadi, kartuTengah, masukKamera, sampaiHasil, terlihatUtuh } from './alat';

test(
  'dari buka tirai sampai gambar 1080x1920 tersimpan',
  { tag: '@tampilan' },
  async ({ page }, info) => {
    const potret = (nama: string) =>
      page.screenshot({ path: `test-results/layar/${info.project.name}-${nama}.png` });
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

    await page.goto('/');
    await terlihatUtuh(page, 'Buka tirainya');
    await potret('1-pembuka');
    await page.getByRole('button', { name: 'Buka tirainya' }).click();
    await terlihatUtuh(page, 'Pilih salah satu');
    await expect(page.getByRole('button', { name: 'Pilih salah satu' })).toBeDisabled();
    await page.waitForTimeout(2000);
    await potret('1b-cara');
    await page.getByRole('radio', { name: 'Lagi bareng' }).check();
    await page.getByRole('button', { name: 'Lanjut' }).click();
    await terlihatUtuh(page, 'Nyalakan kamera');
    await page.waitForTimeout(600);
    await potret('2-izin');

    await masukKamera(page);
    await terlihatUtuh(page, 'Jepret', 'Ulangi');
    await expect(page.getByRole('button', { name: /^Hitungan/ })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Foto 4 belum diambil' })).toBeInViewport({
      ratio: 1,
    });
    await potret('3-kamera');

    await empatFoto(page);
    await terlihatUtuh(
      page,
      'Pilih framenya',
      'Foto ulang semua',
      'Ulangi foto 1',
      'Ulangi foto 4',
    );
    await potret('4-periksa');

    await page.getByRole('button', { name: 'Pilih framenya' }).click();
    await terlihatUtuh(page, 'Pakai frame ini', 'Kembali ke foto', 'Keren', 'Musik', 'Lucu');
    await terlihatUtuh(page, 'Frame sebelumnya', 'Frame berikutnya');
    await expect(kartuTengah(page)).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.kartu canvas[data-keadaan="jadi"]')).toHaveCount(11);
    await page.getByRole('button', { name: 'Frame berikutnya' }).click();
    await expect(page.getByRole('heading', { name: 'Boarding pass' })).toBeInViewport({ ratio: 1 });
    await page.waitForTimeout(600);
    await potret('5-pilih');

    await page.getByRole('button', { name: 'Pakai frame ini' }).click();
    await expect(page.getByRole('heading', { name: 'Lagi dicetak' })).toBeVisible();
    await jadi(page);
    await expect(page.getByText('25 Desember 2026')).toBeVisible();
    const simpan = page.getByRole('button', { name: /^Simpan/ });
    await expect(simpan).toBeInViewport({ ratio: 1 });
    await terlihatUtuh(page, 'Ganti frame', 'Foto lagi');
    await expect(page.getByRole('img', { name: /Boarding pass/ })).toBeInViewport({ ratio: 0.99 });
    await page.waitForTimeout(600);
    await potret('6-hasil');

    const [unduhan] = await Promise.all([page.waitForEvent('download'), simpan.click()]);
    expect(unduhan.suggestedFilename()).toBe('photobooth-2026-12-25-2130.jpg');
    const isi = await readFile(await unduhan.path());
    await unduhan.saveAs(`test-results/layar/${info.project.name}-hasil.jpg`);
    expect([...isi.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
    const ukuran = await page
      .getByRole('img', { name: /Boarding pass/ })
      .evaluate((g: HTMLImageElement) => [g.naturalWidth, g.naturalHeight]);
    expect(ukuran).toEqual([1080, 1920]);

    expect(keluar).toEqual([]);
    expect(masalah).toEqual([]);
  },
);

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

test('tombol di layar kamera tidak berdempetan', { tag: '@tampilan' }, async ({ page }) => {
  await masukKamera(page);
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
