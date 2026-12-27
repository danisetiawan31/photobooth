import { expect, type Page, test } from '@playwright/test';
import { SKALA_CETAK } from '../src/frame/frame';
import { LETAK } from '../src/frame/letak';
import { jadi, jepret, masukKamera, sampaiHasil, sampaiPilih, tombolCetak } from './alat';
import { FRAME } from './daftar-frame';

const hasil = (page: Page) => page.getByRole('img', { name: /^Foto Dani dan Nasywa/ });

test('semua frame tercetak dengan foto di setiap kotaknya', async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await masukKamera(page);
  await sampaiPilih(page);
  for (const [i, [id, nama]] of FRAME.entries()) {
    if (i > 0) await page.getByRole('button', { name: 'Frame berikutnya' }).click();
    await expect(page.getByRole('heading', { name: nama })).toBeVisible();
    await tombolCetak(page).click();
    await jadi(page);
    // Titik di seperempat atas kotak foto, tempat kamera tiruan selalu hijau polos.
    const titik = LETAK[id].foto.map(({ w, h, m: [a, b, c, d, e, f] }) => {
      const [x, y] = [w * 0.25, h * 0.12];
      return [(a * x + c * y + e) * SKALA_CETAK, (b * x + d * y + f) * SKALA_CETAK] as const;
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
    expect(ukuran, nama).toEqual([1620, 2880]);
    for (const [m = 0, h = 0, b = 0] of warna) {
      if (id === 'struk') expect(Math.max(m, h, b) - Math.min(m, h, b), nama).toBeLessThan(25);
      else expect(h - Math.max(m, b), `${nama} ${String([m, h, b])}`).toBeGreaterThan(40);
    }
    await page.getByRole('button', { name: 'Ganti frame' }).click();
  }
  // Setelah frame terakhir, kembali ke frame pertama.
  await page.getByRole('button', { name: 'Frame berikutnya' }).click();
  await expect(page.getByRole('heading', { name: FRAME[0][1] })).toBeVisible();
});

test('memilih frame lewat jenis, panah, dan geseran', async ({ page }) => {
  await masukKamera(page);
  await sampaiPilih(page);
  const judul = page.getByRole('heading', { level: 1 });
  const jenis = (nama: string) => page.getByRole('button', { name: nama, exact: true });
  const [berikutnya, sebelumnya] = ['Frame berikutnya', 'Frame sebelumnya'].map((name) =>
    page.getByRole('button', { name }),
  );
  await expect(judul).toHaveText('Tiket teater');
  await expect(jenis('Semua')).toHaveAttribute('aria-pressed', 'true');

  // Di dalam satu jenis, panahnya berputar di jenis itu saja.
  await jenis('Lucu').click();
  await expect(jenis('Lucu')).toHaveAttribute('aria-pressed', 'true');
  await expect(judul).toHaveText('Kebun bunga');
  await expect(page.locator('.kartu')).toHaveCount(4);
  await sebelumnya?.click();
  await expect(judul).toHaveText('Kamera digital');
  await berikutnya?.click();
  await expect(judul).toHaveText('Kebun bunga');
  await jenis('Semua').click();
  await expect(judul).toHaveText('Kebun bunga');
  await sebelumnya?.click();
  await expect(judul).toHaveText('Tiket konser');

  const deret = await page.locator('.deret').boundingBox();
  if (!deret) throw new Error('Deret frame tidak tampil');
  // Dimulai tepat di atas kotak foto. Menggeser di sana tidak boleh memilih kotaknya.
  const kecil = await page.getByRole('button', { name: 'Kotak kecil tengah' }).boundingBox();
  if (!kecil) throw new Error('Kotak foto tidak tampil');
  const y = kecil.y + kecil.height / 2;
  const tengah = deret.x + deret.width / 2;
  const geser = async (jarak: number) => {
    await page.mouse.move(tengah, y);
    await page.mouse.down();
    await page.mouse.move(tengah + jarak, y, { steps: 5 });
    await page.mouse.up();
  };
  await geser(-90);
  await expect(judul).toHaveText('Kebun bunga');
  await geser(90);
  await expect(judul).toHaveText('Tiket konser');
  await expect(page.getByRole('button', { name: 'Foto utama' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  // hover() menunggu kartunya berhenti bergerak.
  await page.getByRole('button', { name: 'Kotak kecil tengah' }).hover();
  await geser(8);
  await expect(judul).toHaveText('Tiket konser');
  await expect(page.getByRole('button', { name: 'Kotak kecil tengah' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('ganti frame setelah mencetak tidak menghapus foto', async ({ page }) => {
  await sampaiHasil(page);
  const pertama = await hasil(page).getAttribute('src');
  await page.getByRole('button', { name: 'Ganti frame' }).click();
  await expect(page.getByRole('heading', { name: 'Tiket teater' })).toBeVisible();
  await page.getByRole('button', { name: 'Musik' }).click();
  await tombolCetak(page).click();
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
