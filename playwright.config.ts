import { defineConfig, type PlaywrightTestConfig } from '@playwright/test';

const ALAMAT = 'http://localhost:4173';

/** Ukuran area halaman, bukan ukuran layar penuh, karena bilah browser memakan tempat. */
const LAYAR = {
  'hp-kecil': { width: 360, height: 640 },
  'hp-sedang': { width: 393, height: 659 },
  'hp-besar': { width: 440, height: 763 },
  'hp-miring': { width: 734, height: 343 },
  tablet: { width: 820, height: 1106 },
  laptop: { width: 1366, height: 641 },
};

/** Semua test berjalan di ukuran ini. Ukuran lain hanya menjalankan test bertanda @tampilan. */
const LAYAR_UTAMA = 'hp-sedang';

const projects: PlaywrightTestConfig['projects'] = Object.entries(LAYAR).map(
  ([name, viewport]) => ({
    name,
    use: { viewport, hasTouch: name !== 'laptop' },
    ...(name === LAYAR_UTAMA ? {} : { grep: /@tampilan/ }),
  }),
);

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: true,
  retries: 0,
  // Dengan 5 Chrome sekaligus, kamera tiruan sesekali tidak memberi gambar.
  workers: 4,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: ALAMAT,
    // Chrome yang sudah terpasang, dengan jendela yang terlihat.
    channel: 'chrome',
    headless: false,
    permissions: ['camera'],
    launchOptions: {
      args: [
        '--use-fake-device-for-media-stream',
        // Tanpa ini, kamera tiruan kadang mati sendiri saat beberapa Chrome berjalan bersamaan.
        '--enable-features=RunVideoCaptureServiceInBrowserProcess',
      ],
    },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects,
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: ALAMAT,
    reuseExistingServer: false,
  },
});
