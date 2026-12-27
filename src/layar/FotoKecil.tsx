import type { IsiKotak } from '../atur/susunan';
import { type Bahan, bagianFoto } from '../cetak/bahan';
import { GambarFoto } from './GambarFoto';
import { Berdua } from './Pasangan';

const RASIO = 848 / 652;

/** Satu foto di deretan pilihan. Foto berdua di foto jauhan digabung dari dua orang. */
export function FotoKecil({ bahan, isi }: { readonly bahan: Bahan; readonly isi: IsiKotak }) {
  const [kiri, kanan] = bagianFoto(bahan, isi, 1).map((b) => (
    <GambarFoto key={b.x} foto={b.foto} rasio={RASIO * b.w} keterangan="" />
  ));
  return <span className="foto-kecil">{kanan ? <Berdua kiri={kiri} kanan={kanan} /> : kiri}</span>;
}
