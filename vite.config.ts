import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { apiTiruan } from './server/tiruan.js';
import vercel from './vercel.json' with { type: 'json' };

// Pratinjau memakai header yang sama dengan Vercel, supaya test end-to-end mengujinya juga.
const headers = Object.fromEntries(
  vercel.headers.flatMap((aturan) => aturan.headers.map((h) => [h.key, h.value])),
);

// Gambar pratinjau di chat butuh alamat lengkap. Vercel mengisinya dengan alamat utama proyek.
const alamat = process.env['VERCEL_PROJECT_PRODUCTION_URL'] ?? 'fotbar-nanas-dani.vercel.app';
const alamatPratinjau: Plugin = {
  name: 'alamat-pratinjau',
  transformIndexHtml: (isi) => isi.replaceAll('%ALAMAT%', alamat),
};

export default defineConfig({
  plugins: [react(), apiTiruan(), alamatPratinjau],
  // Huruf dan gambar selalu jadi berkas sendiri, karena CSP menolak data: untuk huruf.
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: { input: ['index.html', 'undangan.html', 'atur.html'] },
  },
  preview: { headers },
  test: { include: ['src/**/*.test.ts', 'shared/**/*.test.ts', 'server/**/*.test.ts'] },
});
