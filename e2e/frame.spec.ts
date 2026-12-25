import { expect, type Page, test } from '@playwright/test';
import { LETAK } from '../src/frame/letak';
import { jadi, jepret, kartuTengah, masukKamera, sampaiHasil, sampaiPilih } from './alat';

const FRAME = [
  ['teater', 'Tiket teater', 'Keren'],
  ['boarding', 'Boarding pass', 'Keren'],
  ['struk', 'Struk', 'Keren'],
  ['pemutar', 'Pemutar musik', 'Musik'],
  ['melodi', 'Not balok', 'Musik'],
  ['konser', 'Tiket konser', 'Musik'],
  ['kebun', 'Kebun bunga', 'Lucu'],
  ['panda', 'Cerita panda', 'Lucu'],
  ['malam', 'Langit malam', 'Lucu'],
  ['digicam', 'Kamera digital', 'Lucu'],
] as const;

const hasil = (page: Page) => page.getByRole('img', { name: /^Foto Dani dan Nasywa/ });

test('kesepuluh frame tercetak dengan foto di setiap kotaknya', async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await masukKamera(page);
  await sampaiPilih(page);
  for (const [i, [id, nama, jenis]] of FRAME.entries()) {
    if (i > 0) await page.getByRole('button', { name: 'Frame berikutnya' }).click();
    await expect(page.getByRole('heading', { name: nama })).toBeVisible();
    await expect(page.getByRole('button', { name: jenis, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.getByRole('button', { name: 'Pakai frame ini' }).click();
    await jadi(page);
    // Titik di seperempat atas kotak foto, tempat kamera tiruan selalu hijau polos.
    const titik = LETAK[id].foto.map(({ w, h, m: [a, b, c, d, e, f] }) => {
      const [x, y] = [w * 0.25, h * 0.12];
      return [a * x + c * y + e, b * x + d * y + f] as const;
    });
    const { ukuran, warna } = await hasil(page).evaluate((g: HTMLImageElement, titik) => {
      const k = document.createElement('canvas');
      k.width = g.naturalWidth;
      k.height = g.naturalHeight;
      const c = k.getContext('2d');
      c?.drawImage(g, 0, 0);
      const ambil = ([x, y]: readonly [number, number]) =>
        Array.from(c?.getImageData(Math.round(x), Math.round(y), 1, 1).data ?? []).slice(0, 3);
      return { ukuran: [k.width, k.height], warna: titik.map(ambil) };
    }, titik);
    expect(ukuran, nama).toEqual([1080, 1920]);
    for (const [m = 0, h = 0, b = 0] of warna) {
      if (id === 'struk') expect(Math.max(m, h, b) - Math.min(m, h, b), nama).toBeLessThan(25);
      else expect(h - Math.max(m, b), `${nama} ${String([m, h, b])}`).toBeGreaterThan(40);
    }
    await page.getByRole('button', { name: 'Ganti frame' }).click();
  }
  await expect(page.getByRole('button', { name: 'Frame berikutnya' })).toBeDisabled();
});

test('memilih frame lewat jenis, panah, ketukan, dan geseran', async ({ page }) => {
  await masukKamera(page);
  await sampaiPilih(page);
  const judul = page.getByRole('heading', { level: 2 });
  await expect(judul).toHaveText('Tiket teater');
  await expect(page.getByRole('button', { name: 'Frame sebelumnya' })).toBeDisabled();

  await page.getByRole('button', { name: 'Lucu' }).click();
  await expect(judul).toHaveText('Kebun bunga');
  await page.getByRole('button', { name: 'Frame sebelumnya' }).click();
  await expect(judul).toHaveText('Tiket konser');
  await expect(page.getByRole('button', { name: 'Musik' })).toHaveAttribute('aria-pressed', 'true');

  await page.waitForTimeout(600);
  const deret = await page.locator('.deret').boundingBox();
  if (!deret) throw new Error('Deret frame tidak tampil');
  const y = deret.y + deret.height / 2;
  const tengah = deret.x + deret.width / 2;
  const geser = async (jarak: number) => {
    await page.mouse.move(tengah, y);
    await page.mouse.down();
    await page.mouse.move(tengah + jarak, y, { steps: 5 });
    await page.mouse.up();
  };
  await geser(-90);
  await expect(judul).toHaveText('Kebun bunga');
  await page.waitForTimeout(600);
  await geser(90);
  await expect(judul).toHaveText('Tiket konser');
  // Tunggu kartunya diam, karena ketukan saat bergeser memilih kartu yang sedang lewat.
  await page.waitForTimeout(600);
  await geser(12);
  await expect(judul).toHaveText('Tiket konser');

  await page.waitForTimeout(600);
  const kartu = await kartuTengah(page).boundingBox();
  if (!kartu) throw new Error('Kartu tengah tidak tampil');
  await page.mouse.click(kartu.x + kartu.width + 16, y);
  await expect(judul).toHaveText('Kebun bunga');
});

test('ganti frame setelah mencetak tidak menghapus foto', async ({ page }) => {
  await sampaiHasil(page);
  const pertama = await hasil(page).getAttribute('src');
  await page.getByRole('button', { name: 'Ganti frame' }).click();
  await expect(page.getByRole('heading', { name: 'Tiket teater' })).toBeVisible();
  await page.getByRole('button', { name: 'Musik' }).click();
  await page.getByRole('button', { name: 'Pakai frame ini' }).click();
  await jadi(page);
  await expect(hasil(page)).toHaveAccessibleName(/Pemutar musik/);
  expect(await hasil(page).getAttribute('src')).not.toBe(pertama);
});

test('kembali dari pilih frame untuk mengulang foto, kamera menyala lagi', async ({ page }) => {
  await sampaiHasil(page);
  await page.getByRole('button', { name: 'Ganti frame' }).click();
  await page.getByRole('button', { name: 'Kembali ke foto' }).click();
  await page.getByRole('button', { name: 'Ulangi foto 3' }).click();
  await expect(page.getByText('Pose 3 dari 4')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Jepret' })).toBeEnabled({ timeout: 15_000 });
  await jepret(page);
  await expect(page.getByRole('heading', { name: 'Bagus semua' })).toBeVisible();
});
