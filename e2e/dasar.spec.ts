import { expect, test } from '@playwright/test';
import { diSemuaLayar } from './alat';

test('halaman terbuka tanpa error dan pas di layar', async ({ page }) => {
  const masalah: string[] = [];
  page.on('pageerror', (e) => masalah.push(e.message));
  page.on('console', (p) => {
    if (p.type() === 'error') masalah.push(p.text());
  });

  await page.goto('/');
  await diSemuaLayar(page, '0-dasar', async () => {
    await expect(page.getByRole('heading', { name: 'Photobooth' })).toBeInViewport({ ratio: 1 });

    const melebar = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(melebar).toBe(false);
  });
  expect(masalah).toEqual([]);
});

test('kamera contoh memberi gambar', async ({ page }) => {
  await page.goto('/');
  const ukuran = await page.evaluate(async () => {
    const aliran = await navigator.mediaDevices.getUserMedia({ video: true });
    const video = document.createElement('video');
    video.muted = true;
    video.srcObject = aliran;
    await video.play();
    const hasil = { lebar: video.videoWidth, tinggi: video.videoHeight };
    aliran.getTracks().forEach((t) => {
      t.stop();
    });
    return hasil;
  });
  expect(ukuran.lebar).toBeGreaterThan(0);
  expect(ukuran.tinggi).toBeGreaterThan(0);
});

test('halaman tidak bisa mengirim data ke alamat lain', async ({ page }) => {
  await page.goto('/');
  const ditolak = await page.evaluate(async () => {
    const pelanggaran = new Promise<string>((selesai) => {
      document.addEventListener('securitypolicyviolation', (e) => {
        selesai(e.effectiveDirective);
      });
    });
    await fetch('https://contoh.invalid/').catch(() => undefined);
    return pelanggaran;
  });
  expect(ditolak).toBe('connect-src');
});
