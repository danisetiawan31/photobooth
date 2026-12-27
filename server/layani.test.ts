import { beforeEach, describe, expect, it } from 'vitest';
import { ALAMAT_API, BATAS_UKURAN, buatId, idSah } from '../shared/undangan.js';
import { type Gudang, gudangMemori } from './gudang.js';
import { layani } from './layani.js';

const KODE = 'rahasia-dani';
const HARI = 24 * 60 * 60 * 1000;
const jpeg = (tanda: number) => new Uint8Array([0xff, 0xd8, 0xff, tanda]);

let waktu = new Date('2026-12-25T21:30:00+07:00');
let gudang: Gudang;

interface Pilihan {
  readonly id?: string;
  readonly kode?: string;
  readonly isi?: BodyInit;
}

function minta(method: string, cari: string, { id, kode, isi }: Pilihan = {}) {
  const headers = new Headers();
  if (id !== undefined) headers.set('x-undangan', id);
  if (kode !== undefined) headers.set('x-kode', kode);
  const alamat = `https://contoh.test${ALAMAT_API}${cari}`;
  const request = new Request(alamat, { method, headers, ...(isi ? { body: isi } : {}) });
  return layani(request, { gudang, kode: KODE, sekarang: () => waktu });
}

async function undang(id = buatId()): Promise<string> {
  for (const n of [1, 2, 3, 4]) {
    const j = await minta('PUT', `?berkas=dani-${n}`, { id, kode: KODE, isi: jpeg(n) });
    expect(j.status).toBe(204);
  }
  return id;
}

beforeEach(() => {
  waktu = new Date('2026-12-25T21:30:00+07:00');
  gudang = gudangMemori(() => waktu);
});

describe('alur undangan', () => {
  it('Dani mengirim, Nasywa melihat, Nasywa mengirim hasil, Dani menerima', async () => {
    const id = await undang();
    const foto = await minta('GET', '?berkas=dani-3', { id });
    expect(foto.headers.get('content-type')).toBe('image/jpeg');
    expect(foto.headers.get('cache-control')).toBe('private, no-store');
    expect(new Uint8Array(await foto.arrayBuffer())).toEqual(jpeg(3));

    expect(await (await minta('GET', '?berkas=hasil&cek', { id })).json()).toEqual({ ada: false });
    expect((await minta('PUT', '?berkas=hasil', { id, isi: jpeg(9) })).status).toBe(204);
    expect(await (await minta('GET', '?berkas=hasil&cek', { id })).json()).toEqual({ ada: true });

    // Mengirim lagi dengan frame lain mengganti hasil sebelumnya.
    await minta('PUT', '?berkas=hasil', { id, isi: jpeg(10) });
    const hasil = await minta('GET', '?berkas=hasil', { id });
    expect(new Uint8Array(await hasil.arrayBuffer())).toEqual(jpeg(10));
  });

  it('foto tamu ikut hanya bila dipilih, dan terhapus bila berikutnya hasilnya saja', async () => {
    const id = await undang();
    const ada = async (b: string) => (await minta('GET', `?berkas=${b}`, { id })).status === 200;
    for (const n of [1, 2, 3, 4, 5, 6]) {
      const j = await minta('PUT', `?berkas=tamu-${n}`, { id, isi: jpeg(20 + n) });
      expect(j.status).toBe(204);
    }
    await minta('PUT', '?berkas=hasil&tamu=5', { id, isi: jpeg(9) });
    expect(await ada('tamu-5')).toBe(true);
    expect(await ada('tamu-6')).toBe(false);
    await minta('PUT', '?berkas=hasil', { id, isi: jpeg(9) });
    expect(await ada('tamu-1')).toBe(false);
    expect(await ada('tamu-5')).toBe(false);
    expect(await ada('dani-1')).toBe(true);
    expect(await ada('hasil')).toBe(true);
  });

  it('jumlah foto tamu yang aneh dianggap tidak ada foto', async () => {
    const id = await undang();
    for (const aneh of ['0', '7', '-1', '5x', '']) {
      await minta('PUT', '?berkas=tamu-1', { id, isi: jpeg(1) });
      await minta('PUT', `?berkas=hasil&tamu=${aneh}`, { id, isi: jpeg(9) });
      expect((await minta('GET', '?berkas=tamu-1', { id })).status, aneh).toBe(404);
    }
  });

  it('foto tamu mengikuti aturan undangan', async () => {
    expect((await minta('PUT', '?berkas=tamu-1', { id: buatId(), isi: jpeg(1) })).status).toBe(404);
    const id = await undang();
    expect((await minta('PUT', '?berkas=tamu-7', { id, isi: jpeg(1) })).status).toBe(404);
    await minta('PUT', '?berkas=tamu-1', { id, isi: jpeg(1) });
    await minta('DELETE', '', { id, kode: KODE });
    expect((await minta('GET', '?berkas=tamu-1', { id })).status).toBe(404);
  });

  it('berhenti berlaku tepat setelah 7 hari', async () => {
    const id = await undang();
    waktu = new Date(waktu.getTime() + 7 * HARI - 1);
    expect((await minta('GET', '?berkas=dani-1', { id })).status).toBe(200);
    waktu = new Date(waktu.getTime() + 1);
    expect((await minta('GET', '?berkas=dani-1', { id })).status).toBe(410);
    expect((await minta('PUT', '?berkas=hasil', { id, isi: jpeg(9) })).status).toBe(410);
  });

  it('menghapus semua foto bila diminta Dani', async () => {
    const id = await undang();
    await minta('PUT', '?berkas=hasil', { id, isi: jpeg(9) });
    expect((await minta('DELETE', '', { id })).status).toBe(401);
    expect((await minta('DELETE', '', { id, kode: KODE })).status).toBe(204);
    for (const b of ['dani-1', 'dani-4', 'hasil']) {
      expect((await minta('GET', `?berkas=${b}`, { id })).status, b).toBe(404);
    }
  });
});

describe('penolakan', () => {
  it('kode salah atau kosong tidak bisa membuat undangan', async () => {
    const id = buatId();
    expect((await minta('POST', '', { kode: KODE })).status).toBe(204);
    for (const kode of ['salah', '', undefined]) {
      const pilihan = { id, isi: jpeg(1), ...(kode === undefined ? {} : { kode }) };
      expect((await minta('POST', '', pilihan)).status).toBe(401);
      expect((await minta('PUT', '?berkas=dani-1', pilihan)).status).toBe(401);
    }
  });

  it('hasil untuk undangan yang tidak pernah dibuat', async () => {
    expect((await minta('PUT', '?berkas=hasil', { id: buatId(), isi: jpeg(1) })).status).toBe(404);
  });

  it('undangan lain tidak bisa dibuka', async () => {
    await undang();
    expect((await minta('GET', '?berkas=dani-1', { id: buatId() })).status).toBe(404);
  });

  it('alamat yang aneh', async () => {
    const id = await undang();
    for (const aneh of ['', '..', `../${id}`, `${id}/x`, id.slice(1)]) {
      expect((await minta('GET', '?berkas=dani-1', { id: aneh })).status, aneh).toBe(404);
    }
    for (const cari of ['', '?berkas=', '?berkas=dani-5', '?berkas=../x']) {
      expect((await minta('GET', cari, { id })).status, cari).toBe(404);
    }
    expect((await minta('PATCH', '?berkas=dani-1', { id })).status).toBe(405);
  });

  it('berkas bukan foto dan berkas terlalu besar', async () => {
    const id = await undang();
    const kirim = (isi: BodyInit) => minta('PUT', '?berkas=hasil', { id, isi });
    expect((await kirim('<svg onload=alert(1)>')).status).toBe(415);
    expect((await kirim(new Uint8Array(BATAS_UKURAN + 1))).status).toBe(413);
    expect((await minta('PUT', '?berkas=hasil', { id })).status).toBe(413);
  });

  it('server tanpa kode yang cukup panjang tidak melayani apa pun', async () => {
    const r = () => new Request(`https://contoh.test${ALAMAT_API}`, { method: 'POST' });
    expect((await layani(r(), { gudang, kode: undefined })).status).toBe(503);
    expect((await layani(r(), { gudang, kode: 'pendek' })).status).toBe(503);
  });

  it('gangguan penyimpanan dijawab tanpa membocorkan sebabnya', async () => {
    const rusak = { ...gudang, baca: () => Promise.reject(new Error('token rahasia')) };
    const request = new Request(`https://contoh.test${ALAMAT_API}?berkas=hasil`, {
      headers: { 'x-undangan': buatId() },
    });
    const j = await layani(request, { gudang: rusak, kode: KODE });
    expect(j.status).toBe(502);
    expect(await j.text()).toBe('');
  });
});

describe('id undangan', () => {
  it('selalu sah dan tidak berulang', () => {
    const banyak = Array.from({ length: 500 }, buatId);
    expect(banyak.every(idSah)).toBe(true);
    expect(new Set(banyak).size).toBe(500);
  });
});

describe('nama tamu', () => {
  it('dikirim Dani, dibaca tamunya, dan ikut terhapus', async () => {
    const id = await undang();
    expect((await minta('GET', '?berkas=nama', { id })).status).toBe(404);
    const kirim = await minta('PUT', '?berkas=nama', { id, kode: KODE, isi: ' élise ' });
    expect(kirim.status).toBe(204);
    const nama = await minta('GET', '?berkas=nama', { id });
    expect(nama.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(await nama.text()).toBe('Élise');
    await minta('DELETE', '', { id, kode: KODE });
    expect((await minta('GET', '?berkas=nama', { id })).status).toBe(404);
  });

  it('hanya bisa ditulis dengan kode, dan harus berupa nama', async () => {
    const id = await undang();
    expect((await minta('PUT', '?berkas=nama', { id, isi: 'Rani' })).status).toBe(401);
    for (const isi of ['<script>', 'Namanya terlalu panjang', '123', jpeg(1)]) {
      expect((await minta('PUT', '?berkas=nama', { id, kode: KODE, isi })).status).toBe(415);
    }
    expect((await minta('GET', '?berkas=nama', { id })).status).toBe(404);
  });
});
