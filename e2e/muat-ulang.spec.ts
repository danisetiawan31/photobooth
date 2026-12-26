import { expect, type Page, test } from '@playwright/test';
import {
  empatFoto,
  jadi,
  jamTiruan,
  jepret,
  kameraHidup,
  kartuTengah,
  masukKamera,
  NATAL,
  sampaiHasil,
} from './alat';
import {
  daniMengundang,
  daniSiapFoto,
  nasywaBuka,
  nasywaKirim,
  sidikGambar,
  undanganSiap,
} from './alat-jauhan';

/** Browser akan bertanya dulu sebelum halaman ini ditutup. */
const akanBertanya = (page: Page) =>
  page.evaluate(() => !dispatchEvent(new Event('beforeunload', { cancelable: true })));

/** Memuat ulang seperti pengguna, setelah semuanya tersimpan di perangkat. */
async function muatUlang(page: Page): Promise<void> {
  await expect.poll(() => akanBertanya(page)).toBe(false);
  await page.reload();
}

/** Menutup lalu membuka lagi alamatnya di tab yang sama. */
async function bukaBaru(page: Page, alamat: string): Promise<void> {
  await expect.poll(() => akanBertanya(page)).toBe(false);
  await page.goto('about:blank');
  await page.goto(alamat);
}

const judul = (page: Page, name: string) =>
  expect(page.getByRole('heading', { name, exact: true })).toBeVisible();

test('foto bareng tetap di layar yang sama setelah dimuat ulang', async ({ page }) => {
  test.slow();
  const keServer: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api')) keServer.push(r.url());
  });
  await jamTiruan(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Buka tirainya' }).click();
  await muatUlang(page);
  await page.getByRole('radio', { name: 'Lagi bareng' }).check();
  await page.getByRole('button', { name: 'Lanjut' }).click();
  await muatUlang(page);
  await judul(page, 'Duduk yang dekat');
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(page);

  // Di tengah pose, kameranya menyala lagi sendiri dan foto yang sudah ada tidak hilang.
  await jepret(page);
  await jepret(page);
  await page.getByRole('button', { name: /^Hitungan 3 detik/ }).click();
  await expect(page.getByText('Pose 3 dari 4')).toBeVisible();
  await muatUlang(page);
  await kameraHidup(page);
  await expect(page.getByText('Pose 3 dari 4')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ulangi foto 2' })).toBeEnabled();
  await jepret(page, 5);
  await jepret(page, 5);
  await judul(page, 'Bagus semua');

  // Foto yang diulang tidak boleh kembali ke foto lamanya.
  await page.getByRole('button', { name: 'Ulangi foto 2' }).click();
  await kameraHidup(page);
  await muatUlang(page);
  await kameraHidup(page);
  await expect(page.getByText('Pose 2 dari 4')).toBeVisible();
  await jepret(page, 5);
  await muatUlang(page);
  await judul(page, 'Bagus semua');
  await expect(page.locator('.lembar canvas')).toHaveCount(4);

  await page.getByRole('button', { name: 'Pilih framenya' }).click();
  await page.getByRole('button', { name: 'Lucu' }).click();
  const frame = await kartuTengah(page).getAttribute('aria-label');
  await muatUlang(page);
  await judul(page, 'Pilih framenya');
  await expect(kartuTengah(page)).toHaveAttribute('aria-label', frame ?? '');

  await page.getByRole('button', { name: 'Pakai frame ini' }).click();
  await jadi(page);
  const sebelum = await sidikGambar(page);
  await muatUlang(page);
  await jadi(page);
  expect(await sidikGambar(page)).toEqual(sebelum);
  await page.getByRole('button', { name: 'Ganti frame' }).click();
  await judul(page, 'Pilih framenya');
  await expect(page.locator('.kartu canvas[data-keadaan="jadi"]')).toHaveCount(10);
  expect(keServer).toEqual([]);
});

test('membuka dari awal hanya melanjutkan hasil yang belum disimpan', async ({ page }) => {
  await sampaiHasil(page);
  await bukaBaru(page, '/');
  await jadi(page);
  const unduhan = page.waitForEvent('download');
  await page.getByRole('button', { name: /^Simpan/ }).click();
  await unduhan;
  await muatUlang(page);
  await jadi(page);
  await bukaBaru(page, '/');
  await page.getByRole('button', { name: 'Buka tirainya' }).click();
  await page.getByRole('radio', { name: 'Lagi bareng' }).check();
  await page.getByRole('button', { name: 'Lanjut' }).click();
  await judul(page, 'Duduk yang dekat');
});

test('foto lama dibersihkan setelah sehari', async ({ page, context }) => {
  await masukKamera(page);
  await jepret(page);
  await expect.poll(() => akanBertanya(page)).toBe(false);
  const jumlah = (p: Page) =>
    p.evaluate(
      () =>
        new Promise<number>((selesai) => {
          const buka = indexedDB.open('photobooth');
          buka.onsuccess = () => {
            const isi = buka.result.transaction('foto').objectStore('foto').count();
            isi.onsuccess = () => {
              buka.result.close();
              selesai(isi.result);
            };
          };
        }),
    );
  expect(await jumlah(page)).toBe(1);
  await page.close();
  const besok = await context.newPage();
  await besok.clock.setFixedTime(new Date(NATAL.getTime() + 25 * 60 * 60_000));
  await besok.goto('/');
  await expect(besok.getByRole('button', { name: 'Buka tirainya' })).toBeVisible();
  await expect.poll(() => jumlah(besok)).toBe(0);
});

test('tanpa penyimpanan, web tetap jalan dan browser bertanya dulu', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('contoh', 'SecurityError');
    };
  });
  await sampaiHasil(page);
  await expect.poll(() => akanBertanya(page)).toBe(true);
});

test('Dani tetap di layar yang sama, dari foto sampai hasilnya datang', async ({ page }) => {
  test.slow();
  await daniSiapFoto(page);
  await empatFoto(page, 'Tinggal Nasywa');
  await muatUlang(page);
  await judul(page, 'Tinggal Nasywa');

  // Dimuat ulang di tengah pengiriman.
  const dipakai = new Set<string>();
  let macet = true;
  await page.route('**/api/undangan?berkas=dani-*', async (jalur) => {
    dipakai.add(jalur.request().headers()['x-undangan'] ?? '');
    if (macet && jalur.request().url().endsWith('dani-3')) return;
    await jalur.continue();
  });
  await page.getByRole('button', { name: 'Undang Nasywa' }).click();
  await expect(page.getByRole('status')).toContainText('Mengirim foto 3');
  await muatUlang(page);
  await expect(page.getByRole('status')).toContainText('tadi terputus');
  macet = false;
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await undanganSiap(page);
  expect(dipakai.size).toBe(1);

  await muatUlang(page);
  await undanganSiap(page);
  await expect(page.locator('.tiket canvas')).toHaveCount(4);

  // Kabar dari Nasywa terlihat walaupun "Sudah kukirim" belum ditekan.
  const [id = ''] = dipakai;
  const terkirim = await page.request.put('/api/undangan?berkas=hasil', {
    headers: { 'x-undangan': id },
    data: await gambarContoh(page),
  });
  expect(terkirim.status()).toBe(204);
  await page.clock.runFor(15_000);
  await judul(page, 'Kursinya terisi');
  await muatUlang(page);
  await judul(page, 'Kursinya terisi');
  await page.getByRole('button', { name: 'Lihat hasilnya' }).click();
  await jadi(page);
  await muatUlang(page);
  await jadi(page);
  await page.getByRole('button', { name: 'Hapus sekarang' }).click();
  await expect(page.getByText('Gambarnya belum kamu simpan.')).toBeVisible();
});

async function gambarContoh(page: Page): Promise<Buffer> {
  const isi = await page.evaluate(() => {
    const kanvas = document.createElement('canvas');
    kanvas.width = 108;
    kanvas.height = 192;
    kanvas.getContext('2d')?.fillRect(0, 0, 108, 192);
    return kanvas.toDataURL('image/jpeg');
  });
  return Buffer.from(isi.split(',')[1] ?? '', 'base64');
}

test('Nasywa tetap di layar yang sama sampai hasilnya terkirim', async ({ page, browser }) => {
  test.slow();
  const alamat = await daniMengundang(page);
  const nasywa = await nasywaBuka(browser, alamat);
  await nasywa.getByRole('button', { name: 'Duduk di sini' }).click();
  await muatUlang(nasywa);
  await judul(nasywa, 'Nah, lengkap');
  await nasywa.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(nasywa);
  await jepret(nasywa);
  await muatUlang(nasywa);
  await kameraHidup(nasywa);
  for (const n of [2, 3, 4]) {
    await expect(nasywa.getByText(`Pose ${String(n)} dari 4`)).toBeVisible();
    await jepret(nasywa);
  }
  await judul(nasywa, 'Nah, ini kita');
  await nasywa.getByRole('button', { name: 'Pilih framenya' }).click();
  await muatUlang(nasywa);
  await judul(nasywa, 'Pilih framenya');
  await nasywa.getByRole('button', { name: 'Pakai frame ini' }).click();
  await jadi(nasywa);
  await muatUlang(nasywa);
  await jadi(nasywa);
  await nasywaKirim(nasywa);
  await muatUlang(nasywa);
  await jadi(nasywa);
  await expect(nasywa.getByRole('button', { name: 'Kabari Dani' })).toBeVisible();

  // Dibuka lagi dari chat, lalu melihat hasilnya dan memuat ulang.
  await bukaBaru(nasywa, alamat);
  await judul(nasywa, 'Hai lagi, Nasywa');
  await nasywa.getByRole('button', { name: 'Lihat hasilnya' }).click();
  await jadi(nasywa);
  await muatUlang(nasywa);
  await jadi(nasywa);
});
