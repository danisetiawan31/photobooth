import { defineConfig } from '@playwright/test';
import { LAYAR_UTAMA } from './e2e/layar';

const ALAMAT = 'http://localhost:4173';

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
    viewport: LAYAR_UTAMA,
    hasTouch: true,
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
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: ALAMAT,
    reuseExistingServer: false,
  },
});
