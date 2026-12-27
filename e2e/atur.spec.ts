import { expect, type Page, test } from '@playwright/test';
import { SKALA_CETAK } from '../src/frame/frame';
import { LETAK } from '../src/frame/letak';
import {
  empatFoto,
  fotoPilihan,
  jadi,
  jamTiruan,
  jepret,
  kameraHidup,
  masukKamera,
  sampaiPilih,
  tombolCetak,
} from './alat';
import { daniMengundang, kameraWarna, nasywaBuka, nasywaKirim, sidikGambar } from './alat-jauhan';

const kotak = (page: Page, nama: string) => page.getByRole('button', { name: nama, exact: true });
const tambah = (page: Page) => page.getByRole('button', { name: 'Tambah foto dari kamera' });

/** Memuat ulang setelah semuanya tersimpan di perangkat. */
async function muatUlang(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(() => !dispatchEvent(new Event('beforeunload', { cancelable: true }))),
    )
    .toBe(false);
  await page.reload();
}

/** Warna di tengah atas tiap kotak pada gambar jadi: M merah, H hijau, B biru, K kuning, U ungu. */
async function isiKotak(page: Page, id: keyof typeof LETAK): Promise<string> {
  const titik = LETAK[id].foto.map(({ w, h, m: [a, b, c, d, e, f] }) => {
    const [x, y] = [w * 0.25, h * 0.2];
    return [(a * x + c * y + e) * SKALA_CETAK, (b * x + d * y + f) * SKALA_CETAK] as const;
  });
  return page
    .getByRole('img', { name: /^Foto Dani dan Nasywa/ })
    .evaluate((g: HTMLImageElement, titik) => {
      const k = document.createElement('canvas');
      k.width = g.naturalWidth;
      k.height = g.naturalHeight;
      const c = k.getContext('2d');
      c?.drawImage(g, 0, 0);
      return titik
        .map(([x, y]) => {
          const [m = 0, h = 0, b = 0] =
            c?.getImageData(Math.round(x), Math.round(y), 1, 1).data ?? [];
          const terang = [m > 128, h > 128, b > 128].map(Number).join('');
          return { '100': 'M', '010': 'H', '001': 'B', '110': 'K', '101': 'U' }[terang] ?? '?';
        })
        .join('');
    }, titik);
}

const WARNA = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff'];

/** Kamera yang warnanya bisa diganti, supaya tiap foto bisa dibedakan di hasilnya. */
async function kameraBerganti(page: Page): Promise<void> {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => {
      const kanvas = document.createElement('canvas');
      kanvas.width = 600;
      kanvas.height = 800;
      const aliran = kanvas.captureStream();
      const cat = () => {
        const c = kanvas.getContext('2d');
        if (!c) return;
        c.fillStyle = document.documentElement.dataset['warna'] ?? '#ff0000';
        c.fillRect(0, 0, 600, 800);
      };
      cat();
      document.addEventListener('ganti-warna', cat);
      return Promise.resolve(aliran);
    };
  });
}

async function gantiWarna(page: Page, warna: string): Promise<void> {
  await page.evaluate((w) => {
    document.documentElement.dataset['warna'] = w;
    document.dispatchEvent(new Event('ganti-warna'));
  }, warna);
  const terlihat = () =>
    page
      .locator('video')
      .last()
      .evaluate((v: HTMLVideoElement) => {
        const k = document.createElement('canvas');
        k.width = k.height = 1;
        const c = k.getContext('2d');
        c?.drawImage(v, 0, 0, 1, 1);
        const [m = 0, h = 0, b = 0] = c?.getImageData(0, 0, 1, 1).data ?? [];
        return `#${[m, h, b].map((n) => (n > 128 ? 'ff' : '00')).join('')}`;
      });
  await expect.poll(terlihat, { timeout: 10_000 }).toBe(warna);
}

/** Foto A merah, B hijau, C biru, D kuning. */
async function empatWarna(page: Page): Promise<void> {
  await kameraHidup(page);
  for (const [i, warna] of WARNA.slice(0, 4).entries()) {
    await expect(page.getByText(`Pose ${String(i + 1)} dari 4`)).toBeVisible();
    await gantiWarna(page, warna);
    await jepret(page);
  }
  await page.getByRole('button', { name: 'Pilih framenya' }).click();
  await expect(tombolCetak(page)).toBeVisible();
}

async function tambahFoto(page: Page, warna?: string): Promise<void> {
  await tambah(page).click();
  await kameraHidup(page);
  if (warna !== undefined) await gantiWarna(page, warna);
  await page.getByRole('button', { name: 'Jepret' }).click();
  await page.clock.runFor(3000);
  await expect(page.getByRole('dialog')).toBeHidden();
}

test('foto bareng: menukar, menambah, dan mengembalikan foto di frame', async ({ page }) => {
  test.slow();
  const keServer: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api')) keServer.push(r.url());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await kameraBerganti(page);
  await jamTiruan(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Buka tirainya' }).click();
  await page.getByRole('radio', { name: 'Lagi bareng' }).check();
  await page.getByRole('button', { name: 'Lanjut' }).click();
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await empatWarna(page);
  await page.getByRole('button', { name: 'Frame berikutnya' }).click();

  // Foto bareng selalu berdua, jadi tidak ada pilihan orang.
  await expect(page.getByRole('group', { name: 'Foto siapa' })).toBeHidden();
  const balik = page.getByRole('button', { name: 'Kembalikan susunan awal' });
  await expect(balik).toBeHidden();
  await kotak(page, 'Kotak kanan bawah').click();
  await expect(fotoPilihan(page, 'D')).toHaveAttribute('aria-pressed', 'true');
  await fotoPilihan(page, 'A').click();
  await expect(fotoPilihan(page, 'A')).toHaveAttribute('aria-pressed', 'true');
  await expect(balik).toBeVisible();

  // Dimuat ulang, susunannya tetap.
  await muatUlang(page);
  await tombolCetak(page).click();
  await jadi(page);
  expect(await isiKotak(page, 'boarding')).toBe('KHBM');
  await page.getByRole('button', { name: 'Ganti frame' }).click();
  await balik.click();
  await expect(balik).toBeHidden();

  await tambah(page).click();
  await kameraHidup(page);
  await page.getByRole('button', { name: 'Batal', exact: true }).click();
  await expect(fotoPilihan(page, 'E')).toBeHidden();
  await kotak(page, 'Kotak kiri bawah').click();
  await tambahFoto(page, WARNA[4]);
  await expect(page.getByText('Foto E langsung dipasang')).toBeVisible();
  await tambahFoto(page, WARNA[4]);
  await expect(page.getByText('Foto F langsung dipasang')).toBeVisible();
  await expect(tambah(page)).toBeHidden();

  await muatUlang(page);
  await expect(fotoPilihan(page, 'F')).toBeVisible();
  await expect(tambah(page)).toBeHidden();
  await tombolCetak(page).click();
  await jadi(page);
  expect(await isiKotak(page, 'boarding')).toBe('MHUK');

  // Setelah kembali ke foto, hasil yang lama tidak boleh muncul lagi.
  await muatUlang(page);
  await jadi(page);
  await page.getByRole('button', { name: 'Ganti frame' }).click();
  await page.getByRole('button', { name: 'Kembali ke foto' }).click();
  await page.getByRole('button', { name: 'Pilih framenya' }).click();
  await expect(tombolCetak(page)).toBeVisible();
  await expect(fotoPilihan(page, 'E')).toBeVisible();

  // Foto lagi mulai dari awal, termasuk foto tambahannya.
  await tombolCetak(page).click();
  await jadi(page);
  await page.getByRole('button', { name: 'Foto lagi', exact: true }).click();
  await page.getByRole('button', { name: 'Ya, foto lagi' }).click();
  await empatWarna(page);
  await expect(fotoPilihan(page, 'E')).toBeHidden();
  await expect(balik).toBeHidden();
  expect(keServer).toEqual([]);
});

test('kamera untuk foto tambahan gagal lalu bisa dicoba lagi', async ({ page }) => {
  await masukKamera(page);
  await sampaiPilih(page);
  await tombolCetak(page).click();
  await jadi(page);
  await page.getByRole('button', { name: 'Ganti frame' }).click();
  // Kameranya sudah dimatikan setelah mencetak, jadi harus diminta lagi.
  await page.evaluate(() => {
    const asli = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    let pertama = true;
    navigator.mediaDevices.getUserMedia = (syarat) => {
      if (!pertama) return asli(syarat);
      pertama = false;
      return Promise.reject(new DOMException('contoh', 'NotAllowedError'));
    };
  });
  await tambah(page).click();
  await expect(page.getByRole('alert')).toContainText('Kameranya belum diizinkan');
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await kameraHidup(page);
  await page.getByRole('button', { name: 'Jepret' }).click();
  await expect(page.getByRole('timer')).toHaveText('3');
  await page.getByRole('button', { name: 'Batalkan hitungan' }).click();
  await expect(page.getByRole('timer')).toBeHidden();
  await page.getByRole('button', { name: 'Jepret' }).click();
  await page.clock.runFor(3000);
  await expect(fotoPilihan(page, 'E')).toHaveAttribute('aria-pressed', 'true');
});

test('foto jauhan: dua versi dari foto yang sama', async ({ page, browser }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await kameraWarna(page, '#ff0000');
  const alamat = await daniMengundang(page);
  await page.getByRole('button', { name: 'Sudah kukirim' }).click();
  const nasywa = await nasywaBuka(browser, 'about:blank');
  await nasywa.emulateMedia({ reducedMotion: 'reduce' });
  await kameraWarna(nasywa, '#0000ff');
  await nasywa.goto(alamat);
  await nasywa.getByRole('button', { name: 'Duduk di sini' }).click();
  await nasywa.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(nasywa);
  await empatFoto(nasywa, 'Nah, ini kita');
  await nasywa.getByRole('button', { name: 'Pilih framenya' }).click();
  await nasywa.getByRole('button', { name: 'Frame berikutnya' }).click();

  // Setengah hati di kotak pertama diganti, pasangannya ikut berganti.
  const orang = (p: Page, nama: string) =>
    p.getByRole('group', { name: 'Foto siapa' }).getByRole('button', { name: nama });
  await expect(orang(nasywa, 'Dani')).toHaveAttribute('aria-pressed', 'true');
  await fotoPilihan(nasywa, 'B').click();
  await kotak(nasywa, 'Kotak kanan atas').click();
  await expect(fotoPilihan(nasywa, 'B')).toHaveAttribute('aria-pressed', 'true');
  await expect(fotoPilihan(nasywa, 'A')).toHaveAttribute('aria-disabled', 'false');
  await tambahFoto(nasywa);
  await expect(nasywa.getByText('Foto E langsung dipasang')).toBeVisible();
  await orang(nasywa, 'Dani').click();
  // Foto yang tidak bisa dipakai tetap bisa diketuk, supaya alasannya terlihat.
  await fotoPilihan(nasywa, 'E').click({ force: true });
  await expect(nasywa.getByText('Foto E milik Nasywa')).toBeVisible();
  await tombolCetak(nasywa).click();
  await jadi(nasywa);
  // Fotonya bertukar dengan foto Dani yang tadi di kotak pertama.
  expect(await isiKotak(nasywa, 'boarding')).toBe('BMMB');

  // Internet terputus di tengah kiriman: tidak ada kabar palsu ke Dani, dan bisa diulang.
  let putus = true;
  await nasywa.route('**/api/undangan?berkas=tamu-3', (jalur) =>
    putus ? jalur.abort() : jalur.continue(),
  );
  await nasywa.getByRole('button', { name: 'Kirim ke Dani' }).click();
  await muatUlang(nasywa);
  await nasywa.getByRole('button', { name: 'Kembali ke hasil' }).click();
  await jadi(nasywa);
  await nasywa.getByRole('button', { name: 'Kirim ke Dani' }).click();
  await nasywa.getByRole('radio', { name: 'Hasil dan semua fotoku' }).check();
  await nasywa.getByRole('button', { name: 'Kirim', exact: true }).click();
  await expect(nasywa.getByRole('status')).toContainText('Fotonya tetap aman');
  await page.clock.runFor(15_000);
  await expect(page.getByRole('heading', { name: 'Undangannya siap' })).toBeVisible();
  putus = false;
  await nasywa.getByRole('button', { name: 'Coba lagi' }).click();
  await expect(nasywa.getByText('Sudah sampai ke Dani.')).toBeVisible();

  // Di HP Dani, foto yang gagal terbuka tidak menghalangi hasilnya.
  let gagal = true;
  await page.route('**/api/undangan?berkas=tamu-2', (jalur) =>
    gagal ? jalur.abort() : jalur.continue(),
  );
  await page.clock.runFor(15_000);
  await page.getByRole('button', { name: 'Lihat hasilnya' }).click();
  await expect(page.getByRole('status')).toContainText('Foto lainnya belum terbuka.');
  const versiNasywa = await sidikGambar(page);
  gagal = false;
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await page.getByRole('button', { name: 'Buat versiku' }).click();

  // Frame dan susunan Dani berbeda, memakai foto tambahan dari Nasywa.
  await page.getByRole('button', { name: 'Frame berikutnya' }).click();
  await page.getByRole('button', { name: 'Frame berikutnya' }).click();
  await page.getByRole('button', { name: 'Frame berikutnya' }).click();
  await expect(page.getByRole('heading', { name: 'Meja Peter Parker' })).toBeVisible();
  await fotoPilihan(page, 'A').click({ force: true });
  await expect(page.getByText('Hati harus berdua, ya')).toBeVisible();
  await kotak(page, 'Foto strip ke-1').click();
  await orang(page, 'Nasywa').click();
  await fotoPilihan(page, 'E').click();
  await expect(fotoPilihan(page, 'E')).toHaveAttribute('aria-pressed', 'true');
  await kotak(page, 'Foto strip ke-3').click();
  await tambahFoto(page);
  await expect(page.getByText('Foto F langsung dipasang')).toBeVisible();
  await expect(tambah(page)).toBeHidden();

  await muatUlang(page);
  await expect(page.getByRole('heading', { name: 'Meja Peter Parker' })).toBeVisible();
  await expect(fotoPilihan(page, 'F')).toBeVisible();
  await tombolCetak(page).click();
  await jadi(page);
  expect(await isiKotak(page, 'laba')).toBe('BMMB');
  await muatUlang(page);
  await jadi(page);

  // Versi Nasywa tetap seperti yang dikirim.
  await page.getByRole('button', { name: 'Kembali ke versi Nasywa' }).click();
  await page.getByRole('button', { name: 'Ya, kembali' }).click();
  await expect(page.getByRole('heading', { name: 'Versi Nasywa' })).toBeVisible();
  expect(await sidikGambar(page)).toEqual(versiNasywa);
  await muatUlang(page);
  await expect(page.getByRole('button', { name: 'Buat versiku' })).toBeEnabled();

  // Mengirim ulang "hasilnya saja" mencabut foto mentahnya, juga saat Dani sedang menyusun.
  await page.getByRole('button', { name: 'Buat versiku' }).click();
  await nasywa.getByRole('button', { name: 'Ganti frame' }).click();
  await tombolCetak(nasywa).click();
  await jadi(nasywa);
  await nasywaKirim(nasywa, 'Hasilnya saja');
  await muatUlang(page);
  await expect(page.getByRole('button', { name: 'Coba lagi' })).toBeEnabled();
  await page.getByRole('button', { name: 'Kembali ke versi Nasywa' }).click();
  await jadi(page);
  await expect(page.getByRole('button', { name: 'Buat versiku' })).toBeHidden();
  await expect(page.getByRole('button', { name: /^Simpan/ })).toBeEnabled();
});
