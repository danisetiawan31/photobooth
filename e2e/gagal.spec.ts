import { expect, type Page, test } from '@playwright/test';
import {
  jadi,
  jepret,
  kameraHidup,
  kartuTengah,
  masukKamera,
  pilihCara,
  sampaiHasil,
  sampaiPilih,
  terlihatUtuh,
} from './alat';
import { FRAME } from './daftar-frame';

/** PNG, atau JPEG bila PNG-nya lebih dari 5 MB. Tidak boleh ada teks yang ikut terkirim. */
const SATU_GAMBAR = /^image\/(png|jpeg) 1 files$/;

/** Membuat percobaan kamera pertama gagal dengan kesalahan tertentu. */
async function kameraGagalSekali(page: Page, nama: string) {
  await page.addInitScript((n) => {
    const asli = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    let pertama = true;
    navigator.mediaDevices.getUserMedia = (syarat) => {
      if (!pertama) return asli(syarat);
      pertama = false;
      return Promise.reject(new DOMException('contoh', n));
    };
  }, nama);
}

for (const [nama, judul] of [
  ['NotAllowedError', 'Kameranya belum diizinkan'],
  ['NotFoundError', 'Kameranya tidak ditemukan'],
  ['NotReadableError', 'Kameranya sedang dipakai'],
] as const) {
  test(`kamera gagal (${nama}) lalu berhasil dicoba lagi`, async ({ page }) => {
    await kameraGagalSekali(page, nama);
    await page.goto('/');
    await pilihCara(page, 'Lagi bareng');
    await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
    await expect(page.getByRole('heading', { name: judul })).toBeVisible();
    await terlihatUtuh(page, 'Coba lagi');
    await page.getByRole('button', { name: 'Coba lagi' }).click();
    await kameraHidup(page);
  });
}

test('kamera terputus di tengah sesi lalu tersambung sendiri', async ({ page }) => {
  await masukKamera(page);
  await jepret(page);
  await page.locator('video').evaluate((v: HTMLVideoElement) => {
    const asli = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    let sisaGagal = 2;
    navigator.mediaDevices.getUserMedia = (syarat) =>
      sisaGagal-- > 0 ? Promise.reject(new DOMException('contoh', 'NotFoundError')) : asli(syarat);
    if (!(v.srcObject instanceof MediaStream)) return;
    v.srcObject.getTracks().forEach((t) => {
      t.stop();
      t.dispatchEvent(new Event('ended'));
    });
  });
  await expect(page.getByRole('button', { name: 'Jepret' })).toBeDisabled();
  await page.clock.runFor(700);
  await page.clock.runFor(700);
  await kameraHidup(page);
  await expect(page.getByRole('button', { name: 'Ulangi foto 1' })).toBeEnabled();
  await expect(page.getByText('Pose 2 dari 4')).toBeVisible();
});

test('kamera tanpa gambar dinyalakan ulang sendiri', async ({ page }) => {
  await page.addInitScript(() => {
    const asli = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    let pertama = true;
    navigator.mediaDevices.getUserMedia = (syarat) => {
      if (!pertama) return asli(syarat);
      pertama = false;
      return Promise.resolve(new MediaStream());
    };
  });
  await page.clock.install();
  await page.goto('/');
  await pilihCara(page, 'Lagi bareng');
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await expect(page.getByText('Menyiapkan kamera')).toBeVisible();
  await page.clock.runFor(4000);
  await kameraHidup(page);
});

test('kamera tanpa gambar tidak membuat pengguna menunggu selamanya', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.resolve(new MediaStream());
  });
  await page.clock.install();
  await page.goto('/');
  await pilihCara(page, 'Lagi bareng');
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await expect(page.getByText('Menyiapkan kamera')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Jepret' })).toBeDisabled();
  await page.clock.runFor(4000);
  await expect(page.getByText('Menyiapkan kamera')).toBeVisible();
  await page.clock.runFor(4000);
  await expect(page.getByRole('heading', { name: 'Kameranya belum mau menyala' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Coba lagi' })).toBeEnabled();
});

test('browser tanpa kamera diarahkan ke Safari atau Chrome', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(Navigator.prototype, 'mediaDevices');
  });
  await page.goto('/');
  await pilihCara(page, 'Lagi bareng');
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await expect(page.getByText(/Safari atau Chrome/)).toBeVisible();
});

test('frame gagal dimuat, foto tetap ada dan bisa dicoba lagi', async ({ page }) => {
  let putus = true;
  await page.route('**/*.webp', (jalur) =>
    putus && /(teater|kebun)/.test(jalur.request().url()) ? jalur.abort() : jalur.continue(),
  );
  await masukKamera(page);
  await sampaiPilih(page);
  // Frame lain tetap bisa dilihat walaupun ada yang gagal.
  await expect(page.locator('.kartu canvas[data-keadaan="jadi"]')).toHaveCount(FRAME.length - 2);
  await expect(kartuTengah(page)).toContainText('Belum termuat');
  await page.getByRole('button', { name: 'Cetak', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Fotonya aman');
  await terlihatUtuh(page, 'Coba lagi', 'Kembali ke foto');
  putus = false;
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await jadi(page);
});

test('browser yang tidak menjawab saat membuat gambar tidak menghentikan cetakan', async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.toBlob = () => undefined;
  });
  await masukKamera(page);
  await sampaiPilih(page);
  await page.getByRole('button', { name: 'Cetak', exact: true }).click();
  await jadi(page);
  const lebar = await page
    .getByRole('img', { name: /^Foto Dani dan Nasywa/ })
    .evaluate((g: HTMLImageElement) => g.naturalWidth);
  expect(lebar).toBe(1620);
});

/** Menu berbagi tiruan. Hasilnya dicatat di atribut halaman supaya bisa diperiksa. */
async function menuBerbagi(page: Page, jawaban: 'terkirim' | 'AbortError' | 'NotAllowedError') {
  await page.addInitScript((j) => {
    navigator.canShare = () => true;
    navigator.share = (data) => {
      const berkas = data?.files?.[0];
      document.documentElement.dataset['dibagikan'] = [
        berkas?.type,
        data?.files?.length,
        Object.keys(data ?? {}).join(),
      ].join(' ');
      return j === 'terkirim' ? Promise.resolve() : Promise.reject(new DOMException('contoh', j));
    };
  }, jawaban);
}

test('bagikan hanya mengirim satu gambar', async ({ page }) => {
  await menuBerbagi(page, 'terkirim');
  await sampaiHasil(page);
  await terlihatUtuh(page, 'Bagikan', 'Ganti frame', 'Foto lagi');
  await page.getByRole('button', { name: 'Bagikan' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-dibagikan', SATU_GAMBAR);
});

test('menu berbagi ditutup tidak dianggap gagal', async ({ page }) => {
  await menuBerbagi(page, 'AbortError');
  await sampaiHasil(page);
  await page.getByRole('button', { name: 'Bagikan' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-dibagikan', /image/);
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('menu berbagi ditolak, gambar ditampilkan untuk disimpan sendiri', async ({ page }) => {
  await menuBerbagi(page, 'NotAllowedError');
  await sampaiHasil(page);
  await page.getByRole('button', { name: 'Bagikan' }).click();
  await expect(page.getByRole('dialog')).toContainText('Tekan lama gambarnya');
  await expect(page.getByRole('img', { name: 'Hasil foto ukuran penuh' })).toBeInViewport();
  await page.getByRole('button', { name: 'Selesai' }).click();
  await expect(page.getByRole('heading', { name: 'Ini kita' })).toBeVisible();
});

test('menu berbagi tidak tersedia, tombolnya tidak ditampilkan', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.canShare = () => false;
  });
  await sampaiHasil(page);
  await expect(page.getByRole('button', { name: 'Bagikan' })).toBeHidden();
  await expect(page.getByRole('button', { name: /^Simpan/ })).toBeEnabled();
});

test.describe('di iPhone', () => {
  test.use({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  });

  test('simpan membuka menu berbagi dengan petunjuk', async ({ page }) => {
    await menuBerbagi(page, 'terkirim');
    await sampaiHasil(page);
    await page.getByRole('button', { name: /^Simpan/ }).click();
    await expect(page.locator('html')).toHaveAttribute('data-dibagikan', SATU_GAMBAR);
    await expect(page.getByText('pilih Simpan Gambar')).toBeVisible();
  });

  test('tanpa menu berbagi, gambar ditampilkan untuk ditekan lama', async ({ page }) => {
    await page.addInitScript(() => {
      navigator.canShare = () => false;
    });
    await sampaiHasil(page);
    await page.getByRole('button', { name: /^Simpan/ }).click();
    await expect(page.getByRole('dialog')).toContainText('Tekan lama gambarnya');
  });
});
