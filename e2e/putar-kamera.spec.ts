import { expect, type Page, test } from '@playwright/test';
import { diSemuaLayar, empatFoto, jepret, kameraHidup, masukKamera, terlihatUtuh } from './alat';
import { daniSiapFoto } from './alat-jauhan';

const KE_BELAKANG = 'Ganti ke kamera belakang';
const KE_DEPAN = 'Ganti ke kamera depan';

/**
 * Perangkat dengan kamera depan dan belakang. Kiri gambarnya merah dan kanannya biru,
 * supaya terlihat bila hasilnya tercermin. Tiap permintaan kamera dicatat di atribut halaman.
 */
async function duaKamera(page: Page, belakangRusak = false): Promise<void> {
  await page.addInitScript((rusak) => {
    const { mediaDevices } = navigator;
    mediaDevices.getUserMedia = (syarat) => {
      const video = syarat?.video;
      const minta = typeof video === 'object' ? video.facingMode : undefined;
      const hadap = typeof minta === 'string' ? minta : '';
      const catatan = document.documentElement.dataset;
      catatan['diminta'] = [catatan['diminta'], hadap].filter(Boolean).join(' ');
      if (rusak && hadap === 'environment') {
        return Promise.reject(new DOMException('contoh', 'NotReadableError'));
      }
      const kanvas = document.createElement('canvas');
      kanvas.width = 800;
      kanvas.height = 600;
      const aliran = kanvas.captureStream();
      const c = kanvas.getContext('2d');
      if (c) {
        c.fillStyle = '#ff0000';
        c.fillRect(0, 0, 400, 600);
        c.fillStyle = '#0000ff';
        c.fillRect(400, 0, 400, 600);
      }
      for (const jalur of aliran.getVideoTracks()) {
        jalur.getSettings = () => ({ facingMode: hadap });
      }
      return Promise.resolve(aliran);
    };
    const kamera = { kind: 'videoinput', deviceId: '', groupId: '', label: '' } as const;
    mediaDevices.enumerateDevices = () =>
      Promise.resolve([kamera, kamera].map((k) => ({ ...k, toJSON: () => k })));
  }, belakangRusak);
}

const ganti = (page: Page, nama: string) => page.getByRole('button', { name: nama, exact: true });
const diminta = (page: Page) => page.locator('html').getAttribute('data-diminta');

/** Warna di sisi kiri foto yang sudah diambil. */
const sisiKiri = (page: Page, nomor: number) =>
  page
    .getByRole('button', { name: `Ulangi foto ${String(nomor)}` })
    .locator('canvas')
    .evaluate((k: HTMLCanvasElement) => {
      const [r = 0, , b = 0] = k.getContext('2d')?.getImageData(4, k.height / 2, 1, 1).data ?? [];
      return r > b ? 'merah' : 'biru';
    });

test('kamera depan dan belakang bisa diganti di tengah sesi', async ({ page }) => {
  await duaKamera(page);
  await masukKamera(page);
  await diSemuaLayar(page, 'putar-bareng', async () => {
    await terlihatUtuh(page, KE_BELAKANG);
  });

  // Kamera depan seperti cermin, kamera belakang apa adanya.
  await jepret(page);
  expect(await sisiKiri(page, 1)).toBe('biru');
  await ganti(page, KE_BELAKANG).click();
  await expect(ganti(page, KE_DEPAN)).toBeEnabled();
  await page.getByRole('button', { name: 'Jepret' }).click();
  await expect(page.getByRole('timer')).toHaveText('3');
  await expect(ganti(page, KE_DEPAN)).toBeHidden();
  await page.getByRole('button', { name: 'Batalkan hitungan' }).click();
  await jepret(page);
  expect(await sisiKiri(page, 2)).toBe('merah');
  expect(await diminta(page)).toBe('user environment');

  // Setelah dimuat ulang tetap kamera belakang, dan menggantinya tidak menyalakan dua kali.
  await expect
    .poll(() => page.evaluate(() => dispatchEvent(new Event('beforeunload', { cancelable: true }))))
    .toBe(true);
  await page.reload();
  await kameraHidup(page);
  await expect(page.getByText('Pose 3 dari 4')).toBeVisible();
  expect(await sisiKiri(page, 2)).toBe('merah');
  await ganti(page, KE_DEPAN).click();
  await expect(ganti(page, KE_BELAKANG)).toBeEnabled();
  expect(await diminta(page)).toBe('environment user');
  await jepret(page);
  await jepret(page);

  await page.getByRole('button', { name: 'Pilih framenya' }).click();
  await page.getByRole('button', { name: 'Tambah foto dari kamera' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: KE_BELAKANG }).click();
  await expect(dialog.getByRole('button', { name: KE_DEPAN })).toBeEnabled();
  await dialog.getByRole('button', { name: 'Jepret' }).click();
  await page.clock.runFor(3000);
  await expect(page.getByText('Foto E langsung dipasang')).toBeVisible();
});

test('kamera belakang yang rusak kembali ke kamera depan', async ({ page }) => {
  await duaKamera(page, true);
  await masukKamera(page);
  await ganti(page, KE_BELAKANG).click();
  await expect(page.getByText('Kamera belakangnya belum mau menyala')).toBeVisible();
  await expect(ganti(page, KE_BELAKANG)).toBeEnabled();
  expect(await diminta(page)).toBe('user environment user');
  await page.clock.runFor(5000);
  await expect(page.getByText('Kamera belakangnya belum mau menyala')).toBeHidden();
  await empatFoto(page);
});

test('foto jauhan juga bisa memakai kamera belakang', async ({ page }) => {
  await duaKamera(page);
  await daniSiapFoto(page);
  await diSemuaLayar(page, 'putar-jauhan', async () => {
    await terlihatUtuh(page, KE_BELAKANG);
  });
  await ganti(page, KE_BELAKANG).click();
  await expect(ganti(page, KE_DEPAN)).toBeEnabled();
  await jepret(page);
  expect(await diminta(page)).toBe('user environment');
});
