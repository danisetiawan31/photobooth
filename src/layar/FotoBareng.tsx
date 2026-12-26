import { Lanjutkan } from '../simpanan/Lanjutkan';
import { FotoLaluCetak } from './FotoLaluCetak';

const BARENG = { jenis: 'bareng' } as const;

/** Satu HP, 4 foto berdua. Tidak ada yang dikirim ke server. */
export function FotoBareng({ onGantiCara }: { readonly onGantiCara: () => void }) {
  return (
    <Lanjutkan tempat="bareng">
      {(simpanan) => <FotoLaluCetak mode={BARENG} simpanan={simpanan} onGantiCara={onGantiCara} />}
    </Lanjutkan>
  );
}
