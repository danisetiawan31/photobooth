import type { IncomingMessage, ServerResponse } from 'node:http';
import { buffer } from 'node:stream/consumers';
import type { Connect, Plugin } from 'vite';
import { ALAMAT_API } from '../shared/undangan.js';
import { gudangMemori } from './gudang.js';
import { layani } from './layani.js';

/** Hanya untuk laptop. Di Vercel, kodenya diisi Dani di pengaturan proyek. */
export const KODE_TIRUAN = 'kode-untuk-test';

async function jadiRequest(masuk: IncomingMessage): Promise<Request> {
  const headers = new Headers();
  for (const [nama, nilai] of Object.entries(masuk.headers)) {
    if (typeof nilai === 'string') headers.set(nama, nilai);
  }
  const method = masuk.method ?? 'GET';
  const isi = method === 'GET' || method === 'HEAD' ? null : await buffer(masuk);
  return new Request(new URL(masuk.url ?? '/', 'http://localhost'), { method, headers, body: isi });
}

async function balas(jawaban: Response, keluar: ServerResponse): Promise<void> {
  keluar.writeHead(jawaban.status, Object.fromEntries(jawaban.headers));
  keluar.end(Buffer.from(await jawaban.arrayBuffer()));
}

/** Menjalankan server undangan di Vite dengan penyimpanan di memori. */
export function apiTiruan(): Plugin {
  const alat = { gudang: gudangMemori(), kode: KODE_TIRUAN };
  const pasang = (server: { readonly middlewares: Connect.Server }) => {
    server.middlewares.use((masuk, keluar, lanjut) => {
      if (masuk.url?.split('?')[0] !== ALAMAT_API) {
        lanjut();
        return;
      }
      jadiRequest(masuk)
        .then((request) => layani(request, alat))
        .then((jawaban) => balas(jawaban, keluar))
        .catch(lanjut);
    });
  };
  return { name: 'api-tiruan', configureServer: pasang, configurePreviewServer: pasang };
}
