import { expect, type Page, test } from '@playwright/test';
import { LAYAR, LAYAR_UTAMA } from './layar';

/** Hari yang dipakai di desain, supaya hasilnya bisa dicocokkan. */
export const NATAL = new Date(2026, 11, 25, 21, 30);

/**
 * Waktu halaman dikendalikan test. Jam tiruan ikut mengosongkan catatan navigasi browser,
 * padahal web memakainya untuk membedakan memuat ulang dan membuka baru, jadi dikembalikan.
 */
export async function jamTiruan(page: Page): Promise<void> {
  await page.context().addInitScript(() => {
    Reflect.set(window, 'entriAsli', performance.getEntriesByType.bind(performance));
  });
  await page.clock.install({ time: NATAL });
  await page.context().addInitScript(() => {
    Reflect.set(performance, 'getEntriesByType', Reflect.get(window, 'entriAsli'));
  });
}

/** Membuka tirai lalu memilih foto bareng atau jauhan. */
export async function pilihCara(page: Page, cara: 'Lagi bareng' | 'Lagi jauhan'): Promise<void> {
  await page.getByRole('button', { name: 'Buka tirainya' }).click();
  await page.getByRole('radio', { name: cara }).check();
  await page.getByRole('button', { name: 'Lanjut' }).click();
}

/** Membuka tirai dan menyalakan kamera. Waktu halaman dikendalikan oleh test. */
export async function masukKamera(page: Page): Promise<void> {
  await jamTiruan(page);
  await page.goto('/');
  await pilihCara(page, 'Lagi bareng');
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(page);
}

export async function kameraHidup(page: Page): Promise<void> {
  // Kamera tiruan kadang terlambat. Web menyalakannya ulang sendiri setelah 4 detik.
  await expect(page.getByRole('button', { name: 'Jepret' })).toBeEnabled({ timeout: 15_000 });
  await expect
    .poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => v.videoWidth))
    .toBeGreaterThan(0);
}

export async function jepret(page: Page, detik = 3): Promise<void> {
  await page.getByRole('button', { name: 'Jepret' }).click();
  for (let sisa = detik; sisa > 0; sisa--) {
    await expect(page.getByRole('timer')).toHaveText(String(sisa));
    await page.clock.runFor(1000);
  }
  await expect(page.getByText('Dapat!')).toBeVisible();
  await page.clock.runFor(1300);
}

export async function empatFoto(page: Page, selesai = 'Bagus semua'): Promise<void> {
  for (const n of [1, 2, 3, 4]) {
    await expect(page.getByText(`Pose ${String(n)} dari 4`)).toBeVisible();
    await jepret(page);
  }
  await expect(page.getByRole('heading', { name: selesai })).toBeVisible();
}

export async function sampaiHasil(page: Page): Promise<void> {
  await masukKamera(page);
  await sampaiPilih(page);
  await tombolCetak(page).click();
  await jadi(page);
}

export async function jadi(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { name: 'Ini kita' })).toBeVisible({ timeout: 10_000 });
}

export async function sampaiPilih(page: Page, selesai?: string): Promise<void> {
  await empatFoto(page, selesai);
  await page.getByRole('button', { name: 'Pilih framenya' }).click();
  await expect(tombolCetak(page)).toBeVisible();
}

export const tombolCetak = (page: Page) => page.getByRole('button', { name: 'Cetak', exact: true });

/** Satu foto di deretan bawah frame, misalnya "A". */
export const fotoPilihan = (page: Page, huruf: string) =>
  page.getByRole('button', { name: new RegExp(`^Foto ${huruf}(,|$)`) });

/** Kartu frame yang sedang berada di tengah. */
export const kartuTengah = (page: Page) => page.locator('.kartu[aria-current="true"]');

/**
 * Memeriksa letak satu layar di semua ukuran tanpa mengulang alurnya.
 * Isi POTRET=1 untuk menyimpan gambarnya di test-results/layar.
 */
export async function diSemuaLayar(
  page: Page,
  nama: string,
  periksa: () => Promise<void>,
): Promise<void> {
  for (const [ukuran, viewport] of Object.entries(LAYAR)) {
    await page.setViewportSize(viewport);
    await test.step(`${nama} di ${ukuran}`, periksa);
    if (process.env['POTRET'] === undefined) continue;
    await page.screenshot({
      path: `test-results/layar/${ukuran}-${nama}.png`,
      animations: 'disabled',
    });
  }
  await page.setViewportSize(LAYAR_UTAMA);
}

/** Tombol dan judul harus terlihat utuh tanpa menggulir. */
export async function terlihatUtuh(page: Page, ...nama: string[]): Promise<void> {
  for (const n of nama) {
    await expect(page.getByRole('button', { name: n, exact: true })).toBeInViewport({ ratio: 1 });
  }
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
}
