import { type Browser, expect, type Page, test, type TestInfo } from '@playwright/test';
import { KODE_TIRUAN } from '../server/tiruan';
import { buatId } from '../shared/undangan';
import { empatFoto, jadi, kameraHidup, NATAL, pilihCara, terlihatUtuh } from './alat';

const potret = (page: Page, info: TestInfo, nama: string) =>
  page.screenshot({ path: `test-results/layar/${info.project.name}-${nama}.png` });

/** Menu berbagi tiruan yang mencatat isi pesannya di atribut halaman. */
async function menuBerbagi(page: Page): Promise<void> {
  await page.addInitScript(() => {
    navigator.share = (data) => {
      document.documentElement.dataset['pesan'] = data?.text ?? '';
      return Promise.resolve();
    };
  });
}

/** Bagian yang terlihat di layar tidak boleh saling menutupi. */
async function tidakBertumpuk(page: Page, ...pilihan: string[]): Promise<void> {
  const kotak = await Promise.all(pilihan.map((p) => page.locator(p).boundingBox()));
  for (const [i, a] of kotak.entries()) {
    for (const [j, b] of kotak.entries()) {
      if (j <= i) continue;
      if (!a || !b) throw new Error('Ada bagian layar yang tidak tampil');
      const terpisah =
        a.y + a.height <= b.y + 0.5 ||
        b.y + b.height <= a.y + 0.5 ||
        a.x + a.width <= b.x + 0.5 ||
        b.x + b.width <= a.x + 0.5;
      expect(terpisah, `${pilihan[i] ?? ''} dan ${pilihan[j] ?? ''}`).toBe(true);
    }
  }
}

async function isiKode(page: Page, kode: string): Promise<void> {
  await page.getByLabel('Kode', { exact: true }).fill(kode);
  await page.getByRole('button', { name: 'Masuk' }).click();
}

/** Kamera berisi satu warna, supaya letak foto tiap orang bisa diperiksa. */
async function kameraWarna(page: Page, warna: string): Promise<void> {
  await page.addInitScript((w) => {
    navigator.mediaDevices.getUserMedia = () => {
      const kanvas = document.createElement('canvas');
      kanvas.width = 600;
      kanvas.height = 800;
      const c = kanvas.getContext('2d');
      const aliran = kanvas.captureStream();
      if (c) {
        c.fillStyle = w;
        c.fillRect(0, 0, 600, 800);
      }
      return Promise.resolve(aliran);
    };
  }, warna);
}

async function daniSiapFoto(page: Page): Promise<void> {
  await page.clock.install({ time: NATAL });
  await page.goto('/');
  await pilihCara(page, 'Lagi jauhan');
  await isiKode(page, KODE_TIRUAN);
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(page);
}

const undanganSiap = (page: Page) =>
  expect(page.getByRole('button', { name: 'Kirim ke Nasywa' })).toBeVisible({ timeout: 15_000 });

/** Dani foto lalu mengirim undangan. Menghasilkan alamat untuk Nasywa. */
async function daniMengundang(page: Page): Promise<string> {
  await daniSiapFoto(page);
  await empatFoto(page, 'Tinggal Nasywa');
  await page.getByRole('button', { name: 'Undang Nasywa' }).click();
  await undanganSiap(page);
  return page.getByRole('link', { name: /undangan$/ }).evaluate((a: HTMLAnchorElement) => a.href);
}

async function nasywaBuka(browser: Browser, alamat: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.clock.install({ time: NATAL });
  await page.goto(alamat);
  return page;
}

async function nasywaSampaiHasil(page: Page, frame?: string): Promise<void> {
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(page);
  await empatFoto(page, 'Nah, ini kita');
  await page.getByRole('button', { name: 'Pilih framenya' }).click();
  if (frame !== undefined) {
    for (let n = 0; n < 10; n++) {
      if (await page.getByRole('heading', { name: frame }).isVisible()) break;
      await page.getByRole('button', { name: 'Frame berikutnya' }).click();
    }
  }
  await page.getByRole('button', { name: 'Pakai frame ini' }).click();
  await jadi(page);
}

async function nasywaKirim(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Kirim ke Dani' }).click();
  await expect(page.getByText('Sudah sampai ke Dani.')).toBeVisible();
}

const sidikGambar = (page: Page) =>
  page.getByRole('img', { name: /^Foto Dani dan Nasywa/ }).evaluate(async (g: HTMLImageElement) => {
    const isi = await (await fetch(g.src).catch(() => null))?.arrayBuffer();
    return { lebar: g.naturalWidth, tinggi: g.naturalHeight, ukuran: isi?.byteLength };
  });

test('dari foto Dani sampai hasilnya diterima lagi', async ({ page, browser }, info) => {
  // Dua orang memotret 4 pose dan mencetak, jadi butuh waktu lebih lama daripada test lain.
  test.slow();
  const masalah: string[] = [];
  page.on('pageerror', (e) => masalah.push(e.message));
  await menuBerbagi(page);
  await page.clock.install({ time: NATAL });
  await page.goto('/');
  await pilihCara(page, 'Lagi jauhan');
  await terlihatUtuh(page, 'Masuk', 'Kembali');
  await potret(page, info, 'd1-kode');
  await isiKode(page, KODE_TIRUAN);
  await terlihatUtuh(page, 'Nyalakan kamera', 'Ganti cara foto');
  await page.waitForTimeout(600);
  await potret(page, info, 'd2-izin');
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(page);
  await terlihatUtuh(page, 'Jepret', 'Ulangi', 'Foto 4 belum diambil');
  await potret(page, info, 'd3-kamera');
  await empatFoto(page, 'Tinggal Nasywa');
  await terlihatUtuh(page, 'Undang Nasywa', 'Foto ulang semua', 'Ulangi foto 1', 'Ulangi foto 4');
  await potret(page, info, 'd4-periksa');
  await page.getByRole('button', { name: 'Undang Nasywa' }).click();
  await undanganSiap(page);
  await terlihatUtuh(page, 'Kirim ke Nasywa', 'Salin tautan', 'Ganti pesan', 'Sudah kukirim');
  await expect(page.locator('.tiket')).toBeInViewport({ ratio: 1 });
  await tidakBertumpuk(page, '.undang .kepala', '.tiket', '.pesan', '.undang .bawah');
  await expect(page.getByText('Berlaku 7 hari')).toBeInViewport({ ratio: 1 });
  await potret(page, info, 'd5-undang');

  await page.getByRole('button', { name: 'Ganti pesan' }).click();
  await page.getByRole('button', { name: 'Kirim ke Nasywa' }).click();
  await expect(page.getByRole('heading', { name: 'Undangannya siap' })).toBeVisible();
  await terlihatUtuh(page, 'Kirim ulang undangan', 'Hapus undangan');
  await page.waitForTimeout(600);
  await potret(page, info, 'd6-menunggu');
  const pesan = (await page.locator('html').getAttribute('data-pesan')) ?? '';
  expect(pesan).toMatch(/^Aku sudah foto duluan\..*\nhttp:\/\/localhost:4173\/undangan#[\w-]{22}$/);
  const alamat = pesan.split('\n')[1] ?? '';

  const nasywa = await nasywaBuka(browser, alamat);
  nasywa.on('pageerror', (e) => masalah.push(e.message));
  const terkirim: string[] = [];
  nasywa.on('request', (r) => {
    if (r.method() !== 'GET') terkirim.push(`${r.method()} ${new URL(r.url()).search}`);
  });
  await terlihatUtuh(nasywa, 'Duduk di sini');
  await nasywa.waitForTimeout(600);
  await potret(nasywa, info, 'n1-undangan');
  await nasywa.getByRole('button', { name: 'Duduk di sini' }).click();
  await terlihatUtuh(nasywa, 'Nyalakan kamera');
  await expect(nasywa.getByText('dihapus setelah 7 hari')).toBeInViewport({ ratio: 1 });
  await nasywa.waitForTimeout(600);
  await potret(nasywa, info, 'n2-izin');
  await nasywa.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(nasywa);
  await expect(nasywa.getByRole('img', { name: 'Foto 1 Dani' })).toBeInViewport({ ratio: 1 });
  await terlihatUtuh(nasywa, 'Jepret', 'Ulangi', 'Foto 4 belum diambil');
  await potret(nasywa, info, 'n3-kamera');
  await empatFoto(nasywa, 'Nah, ini kita');
  await potret(nasywa, info, 'n4-periksa');
  await nasywa.getByRole('button', { name: 'Pilih framenya' }).click();
  await expect(nasywa.locator('.kartu canvas[data-keadaan="jadi"]')).toHaveCount(10);
  await nasywa.waitForTimeout(600);
  await potret(nasywa, info, 'n5-pilih');
  await nasywa.getByRole('button', { name: 'Pakai frame ini' }).click();
  await jadi(nasywa);
  await terlihatUtuh(nasywa, 'Kirim ke Dani', 'Ganti frame', 'Foto lagi');
  await nasywa.waitForTimeout(600);
  await potret(nasywa, info, 'n6-hasil');
  // Sebelum tombolnya ditekan, tidak ada apa pun yang keluar dari HP Nasywa.
  expect(terkirim).toEqual([]);

  await page.clock.runFor(15_000);
  await expect(page.getByRole('heading', { name: 'Undangannya siap' })).toBeVisible();
  await nasywaKirim(nasywa);
  expect(terkirim).toEqual(['PUT ?berkas=hasil']);
  await terlihatUtuh(nasywa, 'Ganti frame', 'Foto lagi');

  await page.clock.runFor(15_000);
  await expect(page.getByRole('heading', { name: 'Kursinya terisi' })).toBeVisible();
  await terlihatUtuh(page, 'Lihat hasilnya', 'Hapus undangan');
  await page.waitForTimeout(600);
  await potret(page, info, 'd7-terisi');
  await page.getByRole('button', { name: 'Lihat hasilnya' }).click();
  await jadi(page);
  await terlihatUtuh(page, 'Hapus sekarang');
  await page.waitForTimeout(600);
  await potret(page, info, 'd8-hasil');
  const ukuran = await sidikGambar(page);
  expect([ukuran.lebar, ukuran.tinggi]).toEqual([1080, 1920]);

  await page.getByRole('button', { name: 'Hapus sekarang' }).click();
  await expect(page.getByRole('dialog')).toContainText('belum kamu simpan');
  await page.getByRole('button', { name: 'Ya, hapus' }).click();
  await expect(page.getByRole('button', { name: 'Buka tirainya' })).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
  await nasywa.goto('about:blank');
  await nasywa.goto(alamat);
  await expect(nasywa.getByRole('heading', { name: 'Kursinya belum ketemu' })).toBeVisible();
  expect(masalah).toEqual([]);
});

test('Dani selalu di kiri dan Nasywa di kanan', async ({ page, browser }) => {
  await kameraWarna(page, '#e01010');
  const alamat = await daniMengundang(page);
  const nasywa = await (await browser.newContext()).newPage();
  await kameraWarna(nasywa, '#1010e0');
  await nasywa.clock.install({ time: NATAL });
  await nasywa.goto(alamat);
  await nasywa.getByRole('button', { name: 'Duduk di sini' }).click();
  await nasywaSampaiHasil(nasywa, 'Boarding pass');
  const warna = () =>
    nasywa.getByRole('img', { name: /^Foto Dani dan Nasywa/ }).evaluate((g: HTMLImageElement) => {
      const kanvas = document.createElement('canvas');
      kanvas.width = g.naturalWidth;
      kanvas.height = g.naturalHeight;
      const c = kanvas.getContext('2d');
      if (!c) return null;
      c.drawImage(g, 0, 0);
      const { data, width } = c.getImageData(0, 0, kanvas.width, kanvas.height);
      const merah = { jumlah: 0, x: 0 };
      const biru = { jumlah: 0, x: 0 };
      for (let i = 0; i < data.length; i += 4) {
        const [r = 0, h = 0, b = 0] = data.subarray(i, i + 3);
        const x = (i / 4) % width;
        const milik =
          r > 180 && h < 60 && b < 60 ? merah : b > 180 && r < 60 && h < 60 ? biru : null;
        if (!milik) continue;
        milik.jumlah += 1;
        milik.x += x;
      }
      return {
        banding: merah.jumlah / biru.jumlah,
        jumlah: merah.jumlah,
        kiri: merah.x / merah.jumlah,
        kanan: biru.x / biru.jumlah,
      };
    });
  const hasil = await warna();
  if (!hasil) throw new Error('Gambar tidak terbaca');
  expect(hasil.jumlah).toBeGreaterThan(100_000);
  expect(hasil.banding).toBeGreaterThan(0.9);
  expect(hasil.banding).toBeLessThan(1.1);
  expect(hasil.kanan - hasil.kiri).toBeGreaterThan(100);
});

test('kode salah ditolak, dan kode yang benar diingat', async ({ page }) => {
  await page.goto('/');
  await pilihCara(page, 'Lagi jauhan');
  await isiKode(page, 'bukan kodenya é');
  await expect(page.getByRole('alert')).toHaveText('Kodenya belum cocok.');
  await expect(page.getByRole('button', { name: 'Nyalakan kamera' })).toBeHidden();
  await isiKode(page, KODE_TIRUAN);
  await expect(page.getByRole('button', { name: 'Nyalakan kamera' })).toBeVisible();
  await page.reload();
  await pilihCara(page, 'Lagi jauhan');
  await expect(page.getByRole('button', { name: 'Nyalakan kamera' })).toBeVisible();
  // Salah pilih bisa kembali tanpa memuat ulang.
  await page.getByRole('button', { name: 'Ganti cara foto' }).click();
  await expect(page.getByRole('radio', { name: 'Lagi jauhan' })).toBeChecked();
});

test('kode yang sudah diganti ditanyakan lagi tanpa kehilangan foto', async ({ page }) => {
  await daniSiapFoto(page);
  await empatFoto(page, 'Tinggal Nasywa');
  let ditolak = false;
  await page.route('**/api/undangan?berkas=dani-1', (jalur) => {
    if (ditolak) return jalur.continue();
    ditolak = true;
    return jalur.fulfill({ status: 401 });
  });
  await page.getByRole('button', { name: 'Undang Nasywa' }).click();
  await expect(page.getByRole('heading', { name: 'Kode rahasiamu' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Kembali' })).toBeHidden();
  await isiKode(page, KODE_TIRUAN);
  await undanganSiap(page);
});

test('internet putus saat Dani mengirim, fotonya bisa dikirim ulang', async ({ page }) => {
  await daniSiapFoto(page);
  await empatFoto(page, 'Tinggal Nasywa');
  let putus = true;
  await page.route('**/api/undangan?berkas=dani-3', (jalur) =>
    putus ? jalur.abort() : jalur.continue(),
  );
  await page.getByRole('button', { name: 'Undang Nasywa' }).click();
  await expect(page.getByRole('status')).toContainText('Fotonya tetap aman');
  await terlihatUtuh(page, 'Coba lagi', 'Periksa fotonya lagi');
  putus = false;
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await undanganSiap(page);
});

test('internet putus di HP Nasywa, saat membuka dan saat mengirim', async ({ page, browser }) => {
  const alamat = await daniMengundang(page);
  const nasywa = await (await browser.newContext()).newPage();
  let putus = true;
  await nasywa.route('**/api/undangan?*', (jalur) => (putus ? jalur.abort() : jalur.continue()));
  await nasywa.clock.install({ time: NATAL });
  await nasywa.goto(alamat);
  await expect(nasywa.getByText('Belum tersambung')).toBeVisible();
  putus = false;
  await nasywa.getByRole('button', { name: 'Coba lagi' }).click();
  await nasywa.getByRole('button', { name: 'Duduk di sini' }).click();
  await nasywaSampaiHasil(nasywa);
  putus = true;
  await nasywa.getByRole('button', { name: 'Kirim ke Dani' }).click();
  await expect(nasywa.getByText('Fotonya tetap aman')).toBeVisible();
  putus = false;
  await nasywaKirim(nasywa);
});

test('tautan yang salah, tidak lengkap, atau kedaluwarsa dijelaskan', async ({ page }) => {
  const judul = page.getByRole('heading', { name: 'Kursinya belum ketemu' });
  await page.goto('/undangan');
  await expect(judul).toBeInViewport({ ratio: 1 });
  await page.goto(`/undangan#${buatId()}`);
  await expect(judul).toBeVisible();
  await page.route('**/api/undangan?*', (jalur) => jalur.fulfill({ status: 410 }));
  await page.goto('about:blank');
  await page.goto(`/undangan#${buatId()}`);
  await expect(judul).toBeVisible();
  await expect(page.getByText('sudah lewat 7 hari')).toBeInViewport({ ratio: 1 });
});

test('Nasywa membuka lagi setelah selesai, lalu mengirim yang baru', async ({ page, browser }) => {
  test.slow();
  const alamat = await daniMengundang(page);
  const nasywa = await nasywaBuka(browser, alamat);
  await nasywa.getByRole('button', { name: 'Duduk di sini' }).click();
  await nasywaSampaiHasil(nasywa);
  await nasywaKirim(nasywa);
  await nasywa.reload();
  await expect(nasywa.getByRole('heading', { name: 'Hai lagi, Nasywa' })).toBeVisible();
  await terlihatUtuh(nasywa, 'Lihat hasilnya', 'Foto lagi');
  await nasywa.getByRole('button', { name: 'Lihat hasilnya' }).click();
  await jadi(nasywa);
  await nasywa.getByRole('button', { name: 'Foto lagi', exact: true }).click();
  await nasywa.getByRole('button', { name: 'Ya, foto lagi' }).click();
  await nasywaSampaiHasil(nasywa);
  await nasywaKirim(nasywa);
});

test('Dani membuka lagi undangannya, juga dari perangkat lain', async ({ page, browser }) => {
  await daniMengundang(page);
  await page.getByRole('button', { name: 'Sudah kukirim' }).click();
  await expect(page.getByRole('heading', { name: 'Undangannya siap' })).toBeVisible();
  const alamatTunggu = page.url();
  expect(alamatTunggu).toContain('#tunggu=');

  await page.goto('about:blank');
  await page.goto('/');
  await page.getByRole('button', { name: 'Buka tirainya' }).click();
  await expect(page.getByText('Undanganmu masih terbuka')).toBeVisible();
  await page.getByRole('radio', { name: 'Lagi jauhan' }).check();
  await page.getByRole('button', { name: 'Lanjut' }).click();
  await page.getByRole('button', { name: 'Kirim ulang undangan' }).click();
  await terlihatUtuh(page, 'Kirim ke Nasywa', 'Sudah kukirim');

  // Perangkat lain bisa menunggu tanpa kode, tetapi menghapus tetap butuh kode.
  const lain = await nasywaBuka(browser, alamatTunggu);
  await expect(lain.getByRole('heading', { name: 'Undangannya siap' })).toBeVisible();
  await lain.getByRole('button', { name: 'Hapus undangan' }).click();
  await lain.getByRole('button', { name: 'Ya, hapus' }).click();
  await isiKode(lain, KODE_TIRUAN);
  await expect(lain.getByRole('button', { name: 'Buka tirainya' })).toBeVisible();
});

test('tautan bisa disalin, juga bila menu berbagi ditolak', async ({ page, context }) => {
  await context.grantPermissions(['camera', 'clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => {
    navigator.share = () => Promise.reject(new DOMException('contoh', 'NotAllowedError'));
  });
  const alamat = await daniMengundang(page);
  const papan = () => page.evaluate(() => navigator.clipboard.readText());
  await page.getByRole('button', { name: 'Salin tautan' }).click();
  await expect(page.getByText('Tautannya sudah disalin.')).toBeVisible();
  expect(await papan()).toBe(alamat);
  await page.getByRole('button', { name: 'Kirim ke Nasywa' }).click();
  await expect(page.getByText('Pesannya sudah disalin.')).toBeVisible();
  expect((await papan()).replace('\r', '')).toBe(
    `Kursi di sebelahku masih kosong. Mau foto bareng?\n${alamat}`,
  );
});

test('garis batas dan petunjuk foto jauhan tidak keluar dari setengah layar', async ({ page }) => {
  await daniSiapFoto(page);
  const bidikan = await page.locator('.bidikan').boundingBox();
  const garis = await page.locator('.garis').boundingBox();
  const saran = await page.getByText('Wajahmu di sini').boundingBox();
  if (!bidikan || !garis || !saran) throw new Error('Area kamera tidak tampil');
  expect(garis.x).toBeGreaterThanOrEqual(bidikan.x - 0.5);
  expect(garis.x + garis.width).toBeLessThanOrEqual(bidikan.x + bidikan.width + 0.5);
  expect(garis.height).toBeGreaterThan(bidikan.height * 0.4);
  expect(saran.y + saran.height).toBeLessThanOrEqual(garis.y + garis.height);
  expect(bidikan.width / bidikan.height).toBeGreaterThan(0.58);
  expect(bidikan.width / bidikan.height).toBeLessThan(0.63);
});

test('undangan punya pratinjau untuk WhatsApp', async ({ request }) => {
  const isi = await (await request.get('/undangan')).text();
  expect(isi).toContain('<meta property="og:title" content="Undangan untuk Nasywa"');
  const gambar = await request.get('/undangan.jpg');
  expect(gambar.headers()['content-type']).toBe('image/jpeg');
});
