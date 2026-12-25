import { useState } from 'react';
import { buatId } from '../../shared/undangan';
import type { EmpatKanvas } from '../cetak/bahan';
import { alamatUndangan } from '../jauhan/alamat';
import { ingatKode, kodeDiingat, type UndanganDani } from '../jauhan/ingatan';
import { GagalKirim, hapusUndangan, kirimFotoDani, pesanGalat } from '../jauhan/kiriman';
import { usePeringatan } from '../sesi/usePeringatan';
import { useSesiFoto } from '../sesi/useSesiFoto';
import { AmbilFoto } from './AmbilFoto';
import { MasukKode } from './MasukKode';
import { Menunggu } from './Menunggu';
import { type Pengiriman, Undang } from './Undang';

interface Props {
  /** Undangan yang masih berlaku, atau null bila belum ada. */
  readonly undangan: UndanganDani | null;
  readonly onUndangan: (undangan: UndanganDani) => void;
  readonly onDihapus: () => void;
  readonly onGantiCara: () => void;
}

type Kode =
  | { readonly jenis: 'ada'; readonly kode: string }
  /** Belum pernah diisi, atau ditolak server sehingga harus diisi ulang. */
  | { readonly jenis: 'tanya' };

export function DaniJauhan({ undangan, onUndangan, onDihapus, onGantiCara }: Props) {
  const sesiFoto = useSesiFoto('dani');
  const [kode, setKode] = useState<Kode>(() => {
    const ingatan = kodeDiingat();
    return ingatan === null ? { jenis: 'tanya' } : { jenis: 'ada', kode: ingatan };
  });
  const [id] = useState(buatId);
  const [foto, setFoto] = useState<EmpatKanvas | null>(null);
  const [pengiriman, setPengiriman] = useState<Exclude<Pengiriman, { jenis: 'terkirim' }>>({
    jenis: 'mengirim',
    nomor: 1,
  });
  const [mengundang, setMengundang] = useState(false);
  /** Kode sedang diminta untuk menghapus undangan. */
  const [mauHapus, setMauHapus] = useState(false);
  const [galatHapus, setGalatHapus] = useState<string | null>(null);
  usePeringatan(foto !== null && undangan === null);

  const kodeDitolak = (sebab: unknown): boolean => {
    if (!(sebab instanceof GagalKirim) || sebab.sebab !== 'kode') return false;
    ingatKode(null);
    setKode({ jenis: 'tanya' });
    return true;
  };

  const unggah = async (kiriman: EmpatKanvas, dengan: string) => {
    setFoto(kiriman);
    try {
      await kirimFotoDani(id, dengan, kiriman, (nomor) => {
        setPengiriman({ jenis: 'mengirim', nomor });
      });
      sesiFoto.kamera.matikan();
      setMengundang(true);
      onUndangan({ id, dikirim: new Date() });
    } catch (sebab) {
      setPengiriman({ jenis: 'gagal', pesan: `${pesanGalat(sebab)} Fotonya tetap aman.` });
      kodeDitolak(sebab);
    }
  };

  const hapus = async (tujuan: string, dengan: string) => {
    setGalatHapus(null);
    try {
      await hapusUndangan(tujuan, dengan);
      onDihapus();
    } catch (sebab) {
      setGalatHapus(`Belum terhapus. ${pesanGalat(sebab)}`);
      if (kodeDitolak(sebab)) setMauHapus(true);
    }
  };

  // Melihat hasil tidak butuh kode, jadi kodenya hanya ditanya saat benar-benar dipakai.
  if (kode.jenis === 'tanya' && (undangan === null || mauHapus)) {
    return (
      <MasukKode
        onBenar={(baru) => {
          ingatKode(baru);
          setKode({ jenis: 'ada', kode: baru });
          setMauHapus(false);
          if (undangan) void hapus(undangan.id, baru);
          else if (foto) void unggah(foto, baru);
        }}
        {...(foto && !undangan
          ? {}
          : {
              onBatal: () => {
                if (undangan) setMauHapus(false);
                else onGantiCara();
              },
            })}
      />
    );
  }

  if (undangan && !mengundang) {
    return (
      <Menunggu
        undangan={undangan}
        galatHapus={galatHapus}
        onKirimUlang={() => {
          setMengundang(true);
        }}
        onHapus={() => {
          if (kode.jenis === 'ada') void hapus(undangan.id, kode.kode);
          else setMauHapus(true);
        }}
      />
    );
  }

  if (undangan || foto) {
    return (
      <Undang
        foto={foto}
        pengiriman={
          undangan
            ? { jenis: 'terkirim', alamat: alamatUndangan(location.origin, undangan.id) }
            : pengiriman
        }
        onUlang={() => {
          if (foto && kode.jenis === 'ada') void unggah(foto, kode.kode);
        }}
        onPeriksaLagi={() => {
          setFoto(null);
        }}
        onSelesai={() => {
          setMengundang(false);
        }}
      />
    );
  }

  return (
    <AmbilFoto
      mode={{ jenis: 'dani' }}
      sesiFoto={sesiFoto}
      onGantiCara={onGantiCara}
      onLanjut={(kiriman) => {
        if (kode.jenis === 'ada') void unggah(kiriman, kode.kode);
      }}
    />
  );
}
