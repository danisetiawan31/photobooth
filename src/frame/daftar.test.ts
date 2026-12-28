import { describe, expect, it } from 'vitest';
import { FRAME } from './daftar';
import type { Frame } from './frame';

const BERSUSUN = FRAME.filter((f: Frame) => f.fotoJauhan !== undefined);

describe('susunan foto jauhan', () => {
  it.each(BERSUSUN.map((f: Frame) => [f.id, f] as const))(
    '%s: letak kotaknya sama dengan foto bareng',
    (_, { foto, fotoJauhan = [] }) => {
      const letak = ({ w, h, m }: Frame['foto'][number]) => ({ w, h, m });
      expect(fotoJauhan.map(letak)).toEqual(foto.map(letak));
    },
  );

  it.each(BERSUSUN.map((f: Frame) => [f.id, f] as const))(
    '%s: foto kedua orang ikut dan tidak ada yang tercetak dua kali',
    (_, { fotoJauhan = [] }) => {
      const tercetak = fotoJauhan.flatMap(({ pose, milik }) =>
        milik ? [`${milik} ${String(pose)}`] : [`dani ${String(pose)}`, `nasywa ${String(pose)}`],
      );
      expect(new Set(tercetak).size).toBe(tercetak.length);
      expect(tercetak.some((t) => t.startsWith('dani'))).toBe(true);
      expect(tercetak.some((t) => t.startsWith('nasywa'))).toBe(true);
    },
  );

  it('hanya kotak besar Brand New Day yang boleh di luar garis batas kamera', () => {
    const diLuar = (FRAME as readonly Frame[]).flatMap(({ id, kotak, foto, fotoJauhan = foto }) =>
      fotoJauhan.flatMap((k, i) => (k.diLuarGaris ? [`${id}: ${kotak[i] ?? ''}`] : [])),
    );
    expect(diLuar).toEqual(['kota: Foto lebar atas', 'kota: Foto lebar bawah']);
  });

  it('setengah hati selalu punya pasangannya', () => {
    for (const { id, fotoJauhan = [] } of BERSUSUN as readonly Frame[]) {
      const hati = fotoJauhan.filter((k) => k.pose === 0);
      const utuh = hati.some((k) => k.milik === undefined);
      expect(hati.length === 0 || utuh || hati.length === 2, id).toBe(true);
    }
  });
});
