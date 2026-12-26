import { describe, expect, it } from 'vitest';
import { type Aksi, fotoLengkap, jalankanSesi, type Sesi, sesiAwal, sesiLanjut } from './sesi';

const jalan = (sesi: Sesi<string>, ...aksi: Aksi<string>[]) => aksi.reduce(jalankanSesi, sesi);
const DETAK: Aksi<string> = { jenis: 'detak' };

function jepret(sesi: Sesi<string>, foto: string): Sesi<string> {
  let s = jalan(sesi, { jenis: 'mulai' });
  while (s.fase.jenis === 'hitung') s = jalan(s, DETAK);
  return jalan(s, { jenis: 'terfoto', foto }, { jenis: 'lanjut' });
}

const lengkap = () => ['a', 'b', 'c', 'd'].reduce(jepret, sesiAwal<string>());

describe('sesi foto', () => {
  it.each([
    [3, 0],
    [5, 1],
    [10, 2],
  ] as const)('hitungan %i detik berjalan tepat', (detik, gantian) => {
    let s = sesiAwal<string>();
    for (let i = 0; i < gantian; i++) s = jalan(s, { jenis: 'ganti-detik' });
    s = jalan(s, { jenis: 'mulai' });
    for (let sisa = detik; sisa > 0; sisa--) {
      expect(s.fase).toEqual({ jenis: 'hitung', sisa });
      s = jalan(s, DETAK);
    }
    expect(s.fase).toEqual({ jenis: 'jepret' });
  });

  it('kembali ke 3 detik setelah 10', () => {
    const ganti: Aksi<string> = { jenis: 'ganti-detik' };
    expect(jalan(sesiAwal(), ganti, ganti, ganti).detik).toBe(3);
  });

  it('batal menghentikan hitungan tanpa mengambil foto', () => {
    const s = jalan(sesiAwal(), { jenis: 'mulai' }, DETAK, { jenis: 'batal' }, DETAK);
    expect(s).toEqual(sesiAwal());
  });

  it('selesai setelah empat foto berurutan', () => {
    expect(fotoLengkap(lengkap())).toEqual(['a', 'b', 'c', 'd']);
  });

  it('belum lengkap selama foto terakhir masih diperlihatkan', () => {
    const tiga = ['a', 'b', 'c'].reduce(jepret, sesiAwal<string>());
    const s = jalan(tiga, { jenis: 'mulai' }, DETAK, DETAK, DETAK, { jenis: 'terfoto', foto: 'd' });
    expect(s.fase.jenis).toBe('dapat');
    expect(fotoLengkap(s)).toBeNull();
  });

  it('mengulang satu foto tidak menghapus tiga lainnya', () => {
    const ulang = jalan(lengkap(), { jenis: 'ulangi', pose: 1 });
    expect(ulang.foto).toEqual(['a', null, 'c', 'd']);
    expect(ulang.pose).toBe(1);
    expect(fotoLengkap(jepret(ulang, 'B'))).toEqual(['a', 'B', 'c', 'd']);
  });

  it('melanjutkan ke kotak kosong pertama setelah mengulang di tengah', () => {
    const dua = ['a', 'b'].reduce(jepret, sesiAwal<string>());
    const s = jepret(jalan(dua, { jenis: 'ulangi', pose: 0 }), 'A');
    expect(s.foto).toEqual(['A', 'b', null, null]);
    expect(s.pose).toBe(2);
  });

  it('mengabaikan foto yang datang dua kali atau di luar gilirannya', () => {
    const habis = jalan(sesiAwal(), { jenis: 'mulai' }, DETAK, DETAK, DETAK);
    const sekali = jalan(habis, { jenis: 'terfoto', foto: 'a' });
    expect(jalan(sekali, { jenis: 'terfoto', foto: 'x' })).toBe(sekali);
    const awal = sesiAwal<string>();
    expect(jalan(awal, { jenis: 'terfoto', foto: 'x' }, { jenis: 'lanjut' }, DETAK)).toBe(awal);
  });

  it('lama hitungan tidak berubah di tengah hitungan', () => {
    const s = jalan(sesiAwal(), { jenis: 'mulai' }, { jenis: 'ganti-detik' });
    expect(s.detik).toBe(3);
  });

  it('dari awal mengosongkan foto tetapi mengingat lama hitungan', () => {
    const s = jepret(jalan(sesiAwal(), { jenis: 'ganti-detik' }), 'a');
    expect(jalan(s, { jenis: 'dari-awal' })).toEqual(sesiAwal(5));
  });

  it('dilanjutkan dari pose pertama yang masih kosong', () => {
    const tengah = sesiLanjut(['a', null, 'c', null], 5);
    expect(tengah).toMatchObject({ pose: 1, detik: 5, fase: { jenis: 'siap' } });
    expect(fotoLengkap(tengah)).toBeNull();
    expect(fotoLengkap(jepret(jepret(tengah, 'b'), 'd'))).toEqual(['a', 'b', 'c', 'd']);
    expect(fotoLengkap(sesiLanjut(['a', 'b', 'c', 'd'], 3))).toEqual(['a', 'b', 'c', 'd']);
  });
});
