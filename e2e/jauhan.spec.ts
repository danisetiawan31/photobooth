import { expect, type Page, test } from '@playwright/test';
import { KODE_TIRUAN } from '../server/tiruan';
import { ALAMAT_API, buatId, HEADER_UNDANGAN } from '../shared/undangan';
import { SKALA_CETAK } from '../src/frame/frame';
import { LETAK } from '../src/frame/letak';
import {
  diSemuaLayar,
  empatFoto,
  jadi,
  jamTiruan,
  kameraHidup,
  pilihCara,
  terlihatUtuh,
} from './alat';
import {
  daniMengundang,
  daniSiapFoto,
  isiKode,
  jadiNasywa,
  kameraWarna,
  menuBerbagi,
  nasywaBuka,
  nasywaKirim,
  nasywaSampaiHasil,
  sidikGambar,
  undanganContoh,
  undanganSiap,
} from './alat-jauhan';
import { FRAME } from './daftar-frame';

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

/** Garis batas dan petunjuknya tidak boleh keluar dari setengah layar. */
async function garisDiDalam(page: Page): Promise<void> {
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
}

test('dari foto Dani sampai hasilnya diterima lagi', async ({ page, browser }) => {
  // Dua orang memotret, dan tiap layar diperiksa di semua ukuran, jadi butuh waktu lebih lama.
  test.slow();
  const masalah: string[] = [];
  page.on('pageerror', (e) => masalah.push(e.message));
  await menuBerbagi(page);
  await jamTiruan(page);
  await page.goto('/');
  await pilihCara(page, 'Lagi jauhan');
  await diSemuaLayar(page, 'd1-kode', async () => {
    await terlihatUtuh(page, 'Masuk', 'Kembali');
  });
  await isiKode(page, KODE_TIRUAN);
  await diSemuaLayar(page, 'd2-izin', async () => {
    await terlihatUtuh(page, 'Nyalakan kamera', 'Ganti cara foto');
  });
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(page);
  await diSemuaLayar(page, 'd3-kamera', async () => {
    await garisDiDalam(page);
    await terlihatUtuh(page, 'Jepret', 'Ulangi', 'Foto 4 belum diambil');
  });
  await empatFoto(page, 'Tinggal Nasywa');
  await diSemuaLayar(page, 'd4-periksa', async () => {
    await terlihatUtuh(page, 'Undang Nasywa', 'Foto ulang semua', 'Ulangi foto 1', 'Ulangi foto 4');
  });
  await page.getByRole('button', { name: 'Undang Nasywa' }).click();
  await undanganSiap(page);
  await diSemuaLayar(page, 'd5-undang', async () => {
    await terlihatUtuh(page, 'Kirim ke Nasywa', 'Salin tautan', 'Ganti pesan', 'Sudah kukirim');
    await expect(page.locator('.tiket')).toBeInViewport({ ratio: 1 });
    await tidakBertumpuk(page, '.undang .kepala', '.tiket', '.pesan', '.undang .bawah');
    await expect(page.getByText('Berlaku 7 hari')).toBeInViewport({ ratio: 1 });
  });

  await page.getByRole('button', { name: 'Ganti pesan' }).click();
  await page.getByRole('button', { name: 'Kirim ke Nasywa' }).click();
  await expect(page.getByRole('heading', { name: 'Undangannya siap' })).toBeVisible();
  await diSemuaLayar(page, 'd6-menunggu', async () => {
    await terlihatUtuh(page, 'Kirim ulang undangan', 'Hapus undangan');
  });
  const pesan = (await page.locator('html').getAttribute('data-pesan')) ?? '';
  expect(pesan).toMatch(/^Aku sudah foto duluan\..*\nhttp:\/\/localhost:4173\/undangan#[\w-]{22}$/);
  const alamat = pesan.split('\n')[1] ?? '';

  const nasywa = await nasywaBuka(browser, alamat);
  await menuBerbagi(nasywa);
  await nasywa.reload();
  nasywa.on('pageerror', (e) => masalah.push(e.message));
  const terkirim: string[] = [];
  nasywa.on('request', (r) => {
    if (r.method() !== 'GET') terkirim.push(`${r.method()} ${new URL(r.url()).search}`);
  });
  await diSemuaLayar(nasywa, 'n1-undangan', async () => {
    await terlihatUtuh(nasywa, 'Duduk di sini');
  });
  await nasywa.getByRole('button', { name: 'Duduk di sini' }).click();
  await diSemuaLayar(nasywa, 'n2-izin', async () => {
    await terlihatUtuh(nasywa, 'Nyalakan kamera');
    await expect(nasywa.getByText('dihapus setelah 7 hari')).toBeInViewport({ ratio: 1 });
  });
  await nasywa.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await kameraHidup(nasywa);
  await diSemuaLayar(nasywa, 'n3-kamera', async () => {
    await expect(nasywa.getByRole('img', { name: 'Foto 1 Dani' })).toBeInViewport({ ratio: 1 });
    await terlihatUtuh(nasywa, 'Jepret', 'Ulangi', 'Foto 4 belum diambil');
  });
  await empatFoto(nasywa, 'Nah, ini kita');
  await nasywa.getByRole('button', { name: 'Pilih framenya' }).click();
  await expect(nasywa.locator('.kartu canvas[data-keadaan="jadi"]')).toHaveCount(FRAME.length);
  await nasywa.getByRole('button', { name: 'Frame berikutnya' }).click();
  await nasywa.getByRole('button', { name: 'Kotak kanan bawah' }).click();
  await diSemuaLayar(nasywa, 'n5-atur', async () => {
    await terlihatUtuh(nasywa, 'Cetak', 'Semua', 'Lucu', 'Dani', 'Nasywa', 'Kembali ke foto');
    await terlihatUtuh(nasywa, 'Foto A, sudah dipakai', 'Tambah foto dari kamera');
    await tidakBertumpuk(nasywa, '.jenis', '.kartu[aria-current="true"]', '.tentang-kotak');
    await tidakBertumpuk(nasywa, '.tentang-kotak', '.pilihan-foto', '.atur .bawah');
  });
  await nasywa.getByRole('button', { name: 'Tambah foto dari kamera' }).click();
  await expect(nasywa.getByRole('button', { name: 'Jepret' })).toBeEnabled({ timeout: 15_000 });
  await diSemuaLayar(nasywa, 'n5b-tambah', async () => {
    await terlihatUtuh(nasywa, 'Jepret', 'Batal');
  });
  await nasywa.getByRole('button', { name: 'Jepret' }).click();
  await nasywa.clock.runFor(3000);
  await diSemuaLayar(nasywa, 'n5c-atur-lima', async () => {
    await expect(nasywa.getByText('Foto E langsung dipasang')).toBeInViewport({ ratio: 1 });
    await terlihatUtuh(nasywa, 'Kembalikan susunan awal', 'Tambah foto dari kamera', 'Foto E');
  });
  await nasywa.getByRole('button', { name: 'Cetak', exact: true }).click();
  await jadi(nasywa);
  await diSemuaLayar(nasywa, 'n6-hasil', async () => {
    await terlihatUtuh(nasywa, 'Kirim ke Dani', 'Ganti frame', 'Foto lagi');
  });
  // Sebelum tombolnya ditekan, tidak ada apa pun yang keluar dari HP Nasywa.
  expect(terkirim).toEqual([]);

  await page.clock.runFor(15_000);
  await expect(page.getByRole('heading', { name: 'Undangannya siap' })).toBeVisible();
  await nasywa.getByRole('button', { name: 'Kirim ke Dani' }).click();
  await expect(nasywa.getByRole('button', { name: 'Pilih yang mau dikirim' })).toBeDisabled();
  await diSemuaLayar(nasywa, 'n6b-kirim', async () => {
    await terlihatUtuh(nasywa, 'Kembali ke hasil', 'Pilih yang mau dikirim');
    await tidakBertumpuk(nasywa, '.kirim-versi .kepala', '.ruang-hasil img', '.yang-dikirim');
    await expect(nasywa.locator('.yang-dikirim')).toBeInViewport({ ratio: 1 });
  });
  await nasywa.getByRole('radio', { name: 'Hasil dan semua fotoku' }).check();
  expect(terkirim).toEqual([]);
  await nasywa.getByRole('button', { name: 'Kirim', exact: true }).click();
  await expect(nasywa.getByText('Sudah sampai ke Dani.')).toBeVisible();
  expect(terkirim).toEqual([
    ...[1, 2, 3, 4, 5].map((n) => `PUT ?berkas=tamu-${String(n)}`),
    'PUT ?berkas=hasil&tamu=5',
  ]);
  await diSemuaLayar(nasywa, 'n7-terkirim', async () => {
    await terlihatUtuh(nasywa, 'Kabari Dani', 'Ganti frame', 'Foto lagi');
  });
  await nasywa.getByRole('button', { name: 'Kabari Dani' }).click();
  await expect(nasywa.getByRole('button', { name: 'Kabari Dani' })).toBeHidden();
  const kabar = (await nasywa.locator('html').getAttribute('data-pesan')) ?? '';
  expect(kabar).toMatch(
    /^Kursinya sudah aku isi\..*\nhttp:\/\/localhost:4173\/#tunggu=[\w-]{22}\.\d+$/,
  );

  // Di HP Nasywa hasilnya PNG, tetapi yang sampai ke server harus JPEG.
  const id = /#tunggu=([\w-]{22})/.exec(kabar)?.[1] ?? '';
  const diServer = await page.request.get(`${ALAMAT_API}?berkas=hasil`, {
    headers: { [HEADER_UNDANGAN]: id },
  });
  expect([...(await diServer.body()).subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);

  // Tautan dari Nasywa membuka hasilnya di perangkat Dani mana pun, tanpa kode.
  const lain = await nasywaBuka(browser, kabar.split('\n')[1] ?? '');
  await expect(lain.getByRole('heading', { name: 'Kursinya terisi' })).toBeVisible();
  await lain.context().close();

  await page.clock.runFor(15_000);
  await expect(page.getByRole('heading', { name: 'Kursinya terisi' })).toBeVisible();
  await diSemuaLayar(page, 'd7-terisi', async () => {
    await terlihatUtuh(page, 'Lihat hasilnya', 'Hapus undangan');
  });
  await page.getByRole('button', { name: 'Lihat hasilnya' }).click();
  await expect(page.getByRole('heading', { name: 'Versi Nasywa' })).toBeVisible();
  await expect(page.locator('.versi .foto-kecil')).toHaveCount(5);
  await diSemuaLayar(page, 'd8-versi', async () => {
    await terlihatUtuh(page, 'Buat versiku', 'Hapus sekarang');
    await tidakBertumpuk(page, '.versi .kepala', '.ruang-hasil img', '.isi-kiriman', '.bawah');
  });
  const ukuran = await sidikGambar(page);
  expect([ukuran.lebar, ukuran.tinggi]).toEqual([1620, 2880]);

  await page.getByRole('button', { name: 'Buat versiku' }).click();
  await page.getByRole('button', { name: 'Frame berikutnya' }).click();
  await expect(page.locator('.kartu canvas[data-keadaan="jadi"]')).toHaveCount(FRAME.length);
  await diSemuaLayar(page, 'd9-atur', async () => {
    await terlihatUtuh(page, 'Cetak', 'Kembali ke versi Nasywa', 'Tambah foto dari kamera');
  });
  await page.getByRole('button', { name: 'Kembali ke versi Nasywa' }).click();
  expect(await sidikGambar(page)).toEqual(ukuran);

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

/** Pemilik tiap kotak. `DN` berarti kotaknya dibagi dua, Dani di kiri dan Nasywa di kanan. */
const PEMILIK = {
  teater: 'D D D D N N N N',
  boarding: 'D N D N',
  struk: 'DN D N N',
  laba: 'D N D N',
  kota: 'D D N N',
  pemutar: 'DN N D N',
  melodi: 'D N D N',
  konser: 'DN D DN N',
  kebun: 'DN DN DN DN',
  panda: 'DN DN DN DN',
  malam: 'DN DN DN DN',
  digicam: 'DN N D N',
} as const satisfies Record<keyof typeof LETAK, string>;

test('setiap kotak frame berisi foto orang yang tepat', async ({ page: nasywa }) => {
  test.slow();
  await nasywa.emulateMedia({ reducedMotion: 'reduce' });
  // Foto Dani di undangan contoh berwarna merah.
  await kameraWarna(nasywa, '#1010e0');
  await jadiNasywa(nasywa);
  await nasywaSampaiHasil(nasywa);
  for (const [i, [id, nama]] of FRAME.entries()) {
    if (i > 0) {
      await nasywa.getByRole('button', { name: 'Ganti frame' }).click();
      await nasywa.getByRole('button', { name: 'Frame berikutnya' }).click();
      await expect(nasywa.getByRole('heading', { name: nama })).toBeVisible();
      await nasywa.getByRole('button', { name: 'Cetak', exact: true }).click();
      await jadi(nasywa);
    }
    // Dua titik di atas tiap kotak: seperempat dari kiri dan seperempat dari kanan.
    const titik = LETAK[id].foto.flatMap(({ w, h, m: [a, b, c, d, e, f] }) =>
      [0.25, 0.75].map((x) => {
        const [px, py] = [w * x, h * 0.12];
        return [(a * px + c * py + e) * SKALA_CETAK, (b * px + d * py + f) * SKALA_CETAK] as const;
      }),
    );
    const warna = await nasywa
      .getByRole('img', { name: /^Foto Dani dan Nasywa/ })
      .evaluate((g: HTMLImageElement, titik) => {
        const k = document.createElement('canvas');
        k.width = g.naturalWidth;
        k.height = g.naturalHeight;
        const c = k.getContext('2d');
        c?.drawImage(g, 0, 0);
        return titik.map(([x, y]) =>
          Array.from(c?.getImageData(Math.round(x), Math.round(y), 1, 1).data ?? []).slice(0, 3),
        );
      }, titik);
    // Struk hitam putih, jadi merah dan biru dibedakan dari terangnya.
    const milik = warna.map(([m = 0, , b = 0]) =>
      id === 'struk' ? (m > 65 ? 'D' : 'N') : m - b > 60 ? 'D' : b - m > 60 ? 'N' : '?',
    );
    const kotak = LETAK[id].foto.map((_, n) =>
      [...new Set(milik.slice(n * 2, n * 2 + 2))].join(''),
    );
    expect(kotak.join(' '), `${nama} ${JSON.stringify(warna)}`).toBe(PEMILIK[id]);
  }
});

test('kode salah ditolak, dan kode yang benar diingat', async ({ page }) => {
  await page.goto('/');
  await pilihCara(page, 'Lagi jauhan');
  await isiKode(page, 'bukan kodenya é');
  await expect(page.getByRole('alert')).toHaveText('Kodenya belum cocok.');
  await expect(page.getByRole('button', { name: 'Nyalakan kamera' })).toBeHidden();
  await isiKode(page, KODE_TIRUAN);
  await expect(page.getByRole('button', { name: 'Nyalakan kamera' })).toBeVisible();
  await page.goto('about:blank');
  await page.goto('/');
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

test('internet putus di HP Nasywa, saat membuka dan saat mengirim', async ({ page: nasywa }) => {
  const alamat = await undanganContoh(nasywa);
  let putus = true;
  await nasywa.route('**/api/undangan?*', (jalur) => (putus ? jalur.abort() : jalur.continue()));
  await jamTiruan(nasywa);
  await nasywa.goto(alamat);
  await expect(nasywa.getByText('Belum tersambung')).toBeVisible();
  putus = false;
  await nasywa.getByRole('button', { name: 'Coba lagi' }).click();
  await nasywa.getByRole('button', { name: 'Duduk di sini' }).click();
  await nasywaSampaiHasil(nasywa);
  putus = true;
  await nasywa.getByRole('button', { name: 'Kirim ke Dani' }).click();
  await nasywa.getByRole('radio', { name: 'Hasilnya saja' }).check();
  await nasywa.getByRole('button', { name: 'Kirim', exact: true }).click();
  await expect(nasywa.getByRole('status')).toContainText('Fotonya tetap aman');
  await terlihatUtuh(nasywa, 'Coba lagi', 'Kembali ke hasil');
  putus = false;
  await nasywa.getByRole('button', { name: 'Coba lagi' }).click();
  await expect(nasywa.getByText('Sudah sampai ke Dani.')).toBeVisible();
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

test('Nasywa mengabari Dani tanpa menu berbagi, lalu membuka lagi dan mengirim yang baru', async ({
  page: nasywa,
}) => {
  test.slow();
  await nasywa.context().grantPermissions(['camera', 'clipboard-read', 'clipboard-write']);
  await nasywa.addInitScript(() => {
    navigator.share = () => Promise.reject(new DOMException('contoh', 'NotAllowedError'));
  });
  const alamat = await jadiNasywa(nasywa);
  await nasywaSampaiHasil(nasywa);
  await nasywaKirim(nasywa);
  await nasywa.getByRole('button', { name: 'Kabari Dani' }).click();
  await expect(nasywa.getByText('Pesannya sudah disalin. Tempel di chat Dani.')).toBeVisible();
  expect(await nasywa.evaluate(() => navigator.clipboard.readText())).toContain('/#tunggu=');

  await nasywa.goto('about:blank');
  await nasywa.goto(alamat);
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

test('undangan disalin bila menu berbagi ditolak, dan kegagalannya dijelaskan', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['camera', 'clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => {
    navigator.share = () => Promise.reject(new DOMException('contoh', 'NotAllowedError'));
  });
  const alamat = await daniMengundang(page);
  const papan = () => page.evaluate(() => navigator.clipboard.readText());
  const pesan = `Kursi di sebelahku masih kosong. Mau foto bareng?\n${alamat}`;
  for (const [tombol, isi, kabar] of [
    ['Salin tautan', alamat, 'Tautannya sudah disalin.'],
    ['Kirim ke Nasywa', pesan, 'Pesannya sudah disalin.'],
  ] as const) {
    await page.evaluate(() => navigator.clipboard.writeText('kosong'));
    await page.getByRole('button', { name: tombol }).click();
    await expect(page.getByText(kabar)).toBeVisible();
    expect((await papan()).replace('\r', '')).toBe(isi);
    await page.getByRole('button', { name: 'Ganti pesan' }).click();
    await expect(page.getByText(kabar)).toBeHidden();
    for (let n = 0; n < 2; n++) await page.getByRole('button', { name: 'Ganti pesan' }).click();
  }

  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new DOMException('contoh'));
  });
  await page.getByRole('button', { name: 'Salin tautan' }).click();
  await expect(page.getByText('Belum bisa disalin.')).toBeVisible();
});

test('undangan punya pratinjau untuk WhatsApp', async ({ request }) => {
  const isi = await (await request.get('/undangan')).text();
  expect(isi).toContain('<meta property="og:title" content="Undangan untukmu"');
  const gambar = await request.get('/undangan.jpg');
  expect(gambar.headers()['content-type']).toBe('image/jpeg');
});
