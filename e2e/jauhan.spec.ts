import { expect, type Page, test, type TestInfo } from '@playwright/test';
import { KODE_TIRUAN } from '../server/tiruan';
import { buatId } from '../shared/undangan';
import { LETAK } from '../src/frame/letak';
import { empatFoto, jadi, jamTiruan, kameraHidup, pilihCara, terlihatUtuh } from './alat';
import {
  daniMengundang,
  daniSiapFoto,
  isiKode,
  kameraWarna,
  menuBerbagi,
  nasywaBuka,
  nasywaKirim,
  nasywaSampaiHasil,
  sidikGambar,
  undanganSiap,
} from './alat-jauhan';
import { FRAME } from './daftar-frame';

const potret = (page: Page, info: TestInfo, nama: string) =>
  page.screenshot({ path: `test-results/layar/${info.project.name}-${nama}.png` });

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

test(
  'dari foto Dani sampai hasilnya diterima lagi',
  { tag: '@tampilan' },
  async ({ page, browser }, info) => {
    // Dua orang memotret 4 pose dan mencetak, jadi butuh waktu lebih lama daripada test lain.
    test.slow();
    const masalah: string[] = [];
    page.on('pageerror', (e) => masalah.push(e.message));
    await menuBerbagi(page);
    await jamTiruan(page);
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
    expect(pesan).toMatch(
      /^Aku sudah foto duluan\..*\nhttp:\/\/localhost:4173\/undangan#[\w-]{22}$/,
    );
    const alamat = pesan.split('\n')[1] ?? '';

    const nasywa = await nasywaBuka(browser, alamat);
    await menuBerbagi(nasywa);
    await nasywa.reload();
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
    await expect(nasywa.locator('.kartu canvas[data-keadaan="jadi"]')).toHaveCount(11);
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
    await terlihatUtuh(nasywa, 'Kabari Dani', 'Ganti frame', 'Foto lagi');
    await potret(nasywa, info, 'n7-terkirim');
    await nasywa.getByRole('button', { name: 'Kabari Dani' }).click();
    await expect(nasywa.getByRole('button', { name: 'Kabari Dani' })).toBeHidden();
    const kabar = (await nasywa.locator('html').getAttribute('data-pesan')) ?? '';
    expect(kabar).toMatch(
      /^Kursinya sudah aku isi\..*\nhttp:\/\/localhost:4173\/#tunggu=[\w-]{22}\.\d+$/,
    );

    // Tautan dari Nasywa membuka hasilnya di perangkat Dani mana pun, tanpa kode.
    const lain = await nasywaBuka(browser, kabar.split('\n')[1] ?? '');
    await expect(lain.getByRole('heading', { name: 'Kursinya terisi' })).toBeVisible();
    await lain.context().close();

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
  },
);

/** Pemilik tiap kotak. `DN` berarti kotaknya dibagi dua, Dani di kiri dan Nasywa di kanan. */
const PEMILIK = {
  teater: 'D D D D N N N N',
  boarding: 'D N D N',
  struk: 'DN D N N',
  laba: 'D N D N',
  pemutar: 'DN N D N',
  melodi: 'D N D N',
  konser: 'DN D DN N',
  kebun: 'DN DN DN DN',
  panda: 'DN DN DN DN',
  malam: 'DN DN DN DN',
  digicam: 'DN N D N',
} as const satisfies Record<keyof typeof LETAK, string>;

test('setiap kotak frame berisi foto orang yang tepat', async ({ page, browser }) => {
  test.slow();
  await kameraWarna(page, '#e01010');
  const alamat = await daniMengundang(page);
  const nasywa = await (await browser.newContext()).newPage();
  await nasywa.emulateMedia({ reducedMotion: 'reduce' });
  await kameraWarna(nasywa, '#1010e0');
  await jamTiruan(nasywa);
  await nasywa.goto(alamat);
  await nasywa.getByRole('button', { name: 'Duduk di sini' }).click();
  await nasywaSampaiHasil(nasywa);
  for (const [i, [id, nama]] of FRAME.entries()) {
    if (i > 0) {
      await nasywa.getByRole('button', { name: 'Ganti frame' }).click();
      await nasywa.getByRole('button', { name: 'Frame berikutnya' }).click();
      await expect(nasywa.getByRole('heading', { name: nama })).toBeVisible();
      await nasywa.getByRole('button', { name: 'Pakai frame ini' }).click();
      await jadi(nasywa);
    }
    // Dua titik di atas tiap kotak: seperempat dari kiri dan seperempat dari kanan.
    const titik = LETAK[id].foto.flatMap(({ w, h, m: [a, b, c, d, e, f] }) =>
      [0.25, 0.75].map((x) => {
        const [px, py] = [w * x, h * 0.12];
        return [a * px + c * py + e, b * px + d * py + f] as const;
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

test('internet putus di HP Nasywa, saat membuka dan saat mengirim', async ({ page, browser }) => {
  const alamat = await daniMengundang(page);
  const nasywa = await (await browser.newContext()).newPage();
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

test('undangan bisa disalin, juga bila menu berbagi ditolak', async ({ page, context }) => {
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
});

test('Nasywa tetap bisa mengabari Dani tanpa menu berbagi', async ({ page, browser }) => {
  test.slow();
  const nasywa = await nasywaBuka(browser, await daniMengundang(page));
  await nasywa.context().grantPermissions(['camera', 'clipboard-read', 'clipboard-write']);
  await nasywa.addInitScript(() => {
    navigator.share = () => Promise.reject(new DOMException('contoh', 'NotAllowedError'));
  });
  await nasywa.reload();
  await nasywa.getByRole('button', { name: 'Duduk di sini' }).click();
  await nasywaSampaiHasil(nasywa);
  await nasywaKirim(nasywa);
  await nasywa.getByRole('button', { name: 'Kabari Dani' }).click();
  await expect(nasywa.getByText('Pesannya sudah disalin. Tempel di chat Dani.')).toBeVisible();
  expect(await nasywa.evaluate(() => navigator.clipboard.readText())).toContain('/#tunggu=');
});

test('undangan yang tidak bisa disalin dijelaskan', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new DOMException('contoh'));
  });
  await daniMengundang(page);
  await page.getByRole('button', { name: 'Salin tautan' }).click();
  await expect(page.getByText('Belum bisa disalin.')).toBeVisible();
});

test(
  'garis batas dan petunjuk foto jauhan tidak keluar dari setengah layar',
  { tag: '@tampilan' },
  async ({ page }) => {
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
  },
);

test('undangan punya pratinjau untuk WhatsApp', async ({ request }) => {
  const isi = await (await request.get('/undangan')).text();
  expect(isi).toContain('<meta property="og:title" content="Undangan untukmu"');
  const gambar = await request.get('/undangan.jpg');
  expect(gambar.headers()['content-type']).toBe('image/jpeg');
});
