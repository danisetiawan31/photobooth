import { expect, test } from '@playwright/test';
import { empatFoto, jepret, kameraHidup, masukKamera } from './alat';

test('hitungan 3, 5, dan 10 detik', async ({ page }) => {
  await masukKamera(page);
  const waktu = page.getByRole('button', { name: /^Hitungan/ });
  await jepret(page, 3);
  await waktu.click();
  await jepret(page, 5);
  await waktu.click();
  await jepret(page, 10);
  await expect(page.getByText('Pose 4 dari 4')).toBeVisible();
  await waktu.click();
  await expect(waktu).toHaveText('3 dtk');
});

test('hitungan bisa dibatalkan tanpa mengambil foto', async ({ page }) => {
  await masukKamera(page);
  await page.getByRole('button', { name: 'Jepret' }).click();
  await page.clock.runFor(1000);
  await expect(page.getByRole('timer')).toHaveText('2');
  await page.getByRole('button', { name: 'Batalkan hitungan' }).click();
  await page.clock.runFor(5000);
  await expect(page.getByRole('timer')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Foto 1 belum diambil' })).toBeVisible();
});

test('mengulang satu foto tidak menghapus tiga lainnya', async ({ page }) => {
  await masukKamera(page);
  await empatFoto(page);
  await page.getByRole('button', { name: 'Ulangi foto 2' }).click();
  await expect(page.getByText('Pose 2 dari 4')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Foto 2 belum diambil' })).toBeVisible();
  for (const n of ['1', '3', '4']) {
    await expect(page.getByRole('button', { name: `Ulangi foto ${n}` })).toBeEnabled();
  }
  await kameraHidup(page);
  await jepret(page);
  await expect(page.getByRole('heading', { name: 'Bagus semua' })).toBeVisible();
});

test('tombol Ulangi menghapus foto terakhir', async ({ page }) => {
  await masukKamera(page);
  await jepret(page);
  await expect(page.getByText('Pose 2 dari 4')).toBeVisible();
  await page.getByRole('button', { name: 'Ulangi', exact: true }).click();
  await expect(page.getByText('Pose 1 dari 4')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ulangi', exact: true })).toBeDisabled();
});

test('foto ulang semua bertanya dulu', async ({ page }) => {
  await masukKamera(page);
  await empatFoto(page);
  await page.getByRole('button', { name: 'Foto ulang semua', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Bagus semua' })).toBeVisible();
  await page.getByRole('button', { name: 'Foto ulang semua', exact: true }).click();
  await page.getByRole('button', { name: 'Ya, foto ulang semua' }).click();
  await expect(page.getByText('Pose 1 dari 4')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Foto 4 belum diambil' })).toBeVisible();
});

test('pindah aplikasi menghentikan hitungan dan foto tetap ada', async ({ page }) => {
  await masukKamera(page);
  await jepret(page);
  await page.getByRole('button', { name: 'Jepret' }).click();
  const terlihat = (nilai: string) =>
    page.evaluate((v) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v });
      document.dispatchEvent(new Event('visibilitychange'));
    }, nilai);
  await terlihat('hidden');
  // Sistem mematikan kamera selama aplikasi lain dipakai.
  await page.locator('video').evaluate((v: HTMLVideoElement) => {
    if (v.srcObject instanceof MediaStream)
      v.srcObject.getTracks().forEach((t) => {
        t.stop();
      });
  });
  await page.clock.runFor(5000);
  await terlihat('visible');
  await kameraHidup(page);
  await expect(page.getByText('Pose 2 dari 4')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ulangi foto 1' })).toBeEnabled();
  await jepret(page);
  await expect(page.getByText('Pose 3 dari 4')).toBeVisible();
});
