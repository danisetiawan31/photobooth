import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { apiTiruan } from './server/tiruan.js';
import vercel from './vercel.json' with { type: 'json' };

// Pratinjau memakai header yang sama dengan Vercel, supaya test end-to-end mengujinya juga.
const headers = Object.fromEntries(
  vercel.headers.flatMap((aturan) => aturan.headers.map((h) => [h.key, h.value])),
);

export default defineConfig({
  plugins: [react(), apiTiruan()],
  // Huruf dan gambar selalu jadi berkas sendiri, karena CSP menolak data: untuk huruf.
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: { input: ['index.html', 'undangan.html'] },
  },
  preview: { headers },
  test: { include: ['src/**/*.test.ts', 'shared/**/*.test.ts', 'server/**/*.test.ts'] },
});
