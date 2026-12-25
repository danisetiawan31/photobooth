import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import vercel from './vercel.json' with { type: 'json' };

// Pratinjau memakai header yang sama dengan Vercel, supaya test end-to-end mengujinya juga.
const headers = Object.fromEntries(
  vercel.headers.flatMap((aturan) => aturan.headers.map((h) => [h.key, h.value])),
);

export default defineConfig({
  plugins: [react()],
  // Huruf dan gambar selalu jadi berkas sendiri, karena CSP menolak data: untuk huruf.
  build: { assetsInlineLimit: 0 },
  preview: { headers },
  test: { include: ['src/**/*.test.ts', 'shared/**/*.test.ts', 'api/**/*.test.ts'] },
});
