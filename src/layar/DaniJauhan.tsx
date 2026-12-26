import { useEffect, useState } from 'react';
import { buatId } from '../../shared/undangan';
import type { EmpatKanvas } from '../cetak/bahan';
import { alamatUndangan } from '../jauhan/alamat';
import { ingatKode, kodeDiingat, type UndanganDani } from '../jauhan/ingatan';
import {
  GagalKirim,
  hapusUndangan,
  kirimFotoDani,
  pesanGalat,
  ambilNama,
  namaUndangan,
} from '../jauhan/kiriman';
import { useKabar } from '../jauhan/useKabar';
import { NamaTamu, namaTetap, useNama } from '../nama/nama';
import { usePeringatan } from '../sesi/usePeringatan';
import { useSesiFoto } from '../sesi/useSesiFoto';
import { Lanjutkan } from '../simpanan/Lanjutkan';
import type { Simpanan } from '../simpanan/simpanan';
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

export function DaniJauhan(props: Props) {
  return (
    <Lanjutkan tempat="dani">
      {(simpanan) => <Berjauhan {...props} simpanan={simpanan} />}
    </Lanjutkan>
  );
}

function Berjauhan(props: Props & { readonly simpanan: Simpanan }) {
  const { undangan, onUndangan, onDihapus, onGantiCara, simpanan } = props;
  const { catatan } = simpanan.awal;
  const nama = useNama();
  const sesiFoto = useSesiFoto('dani', simpanan);
  const [kode, setKode] = useState<Kode>(() => {
    const ingatan = kodeDiingat();
    return ingatan === null ? { jenis: 'tanya' } : { jenis: 'ada', kode: ingatan };
  });
  // Pengiriman yang terputus dilanjutkan ke undangan yang sama.
  const [id] = useState(() => catatan.id ?? buatId());
  const [foto, setFoto] = useState<EmpatKanvas | null>(() =>
    catatan.langkah === 'kirim' || catatan.langkah === 'undang' ? sesiFoto.foto : null,
  );
  const [pengiriman, setPengiriman] = useState<Exclude<Pengiriman, { jenis: 'terkirim' }>>({
    jenis: 'gagal',
    pesan: 'Pengirimannya tadi terputus. Fotonya tetap aman.',
  });
  const [mengundang, setMengundang] = useState(catatan.langkah === 'undang');
  /** Kode sedang diminta untuk menghapus undangan. */
  const [mauHapus, setMauHapus] = useState(false);
  const [galatHapus, setGalatHapus] = useState<string | null>(null);
  usePeringatan(foto !== null && undangan === null, simpanan.aman);

  const kodeDitolak = (sebab: unknown): boolean => {
    if (!(sebab instanceof GagalKirim) || sebab.sebab !== 'kode') return false;
    ingatKode(null);
    setKode({ jenis: 'tanya' });
    return true;
  };

  const unggah = async (kiriman: EmpatKanvas, dengan: string) => {
    setFoto(kiriman);
    setPengiriman({ jenis: 'mengirim', nomor: 1 });
    simpanan.catat({ langkah: 'kirim', id });
    try {
      await kirimFotoDani(id, dengan, nama, kiriman, (nomor) => {
        setPengiriman({ jenis: 'mengirim', nomor });
      });
      sesiFoto.kamera.matikan();
      simpanan.catat({ langkah: 'undang', tersimpan: true });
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
      simpanan.kosongkan();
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
        isi={`Cukup sekali di perangkat ini. ${nama ?? 'Yang kamu undang'} tidak perlu kode.`}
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

  if (undangan) {
    return (
      <Diundang
        undangan={undangan}
        simpanan={simpanan}
        foto={foto}
        mengundang={mengundang}
        onMengundang={setMengundang}
        galatHapus={galatHapus}
        onHapus={() => {
          if (kode.jenis === 'ada') void hapus(undangan.id, kode.kode);
          else setMauHapus(true);
        }}
      />
    );
  }

  if (foto) {
    return (
      <Undang
        foto={foto}
        pengiriman={pengiriman}
        onUlang={() => {
          if (kode.jenis === 'ada') void unggah(foto, kode.kode);
        }}
        onPeriksaLagi={() => {
          simpanan.catat({ langkah: 'foto' });
          setFoto(null);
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

interface PropsDiundang {
  readonly undangan: UndanganDani;
  readonly simpanan: Simpanan;
  readonly foto: EmpatKanvas | null;
  /** Layar untuk mengirim tautannya sedang dibuka. */
  readonly mengundang: boolean;
  readonly onMengundang: (mengundang: boolean) => void;
  readonly galatHapus: string | null;
  readonly onHapus: () => void;
}

/** Fotonya sudah terkirim. Di layar mana pun Dani berada, kabar dari Nasywa tetap ditunggu. */
function Diundang(props: PropsDiundang) {
  const { undangan, simpanan, foto, mengundang, onMengundang, galatHapus, onHapus } = props;
  const { awal, catat, kosongkan } = simpanan;
  const kabar = useKabar(undangan.id, awal.catatan.terisi);
  // Undangan membawa namanya sendiri, walaupun nama di perangkat ini sudah diganti.
  const [nama, setNama] = useState(() => namaUndangan(undangan.id) ?? namaTetap(location.hostname));

  useEffect(() => {
    let batal = false;
    ambilNama(undangan.id).then(
      (dikirim) => {
        if (!batal && dikirim !== null) setNama(dikirim);
      },
      () => undefined,
    );
    return () => {
      batal = true;
    };
  }, [undangan.id]);

  useEffect(() => {
    if (kabar.ada) catat({ terisi: true });
  }, [kabar.ada, catat]);

  if (mengundang && !kabar.ada) {
    return (
      <NamaTamu value={nama}>
        <Undang
          foto={foto}
          pengiriman={{
            jenis: 'terkirim',
            alamat: alamatUndangan(location.origin, undangan.id),
            onSelesai() {
              kosongkan();
              onMengundang(false);
            },
          }}
        />
      </NamaTamu>
    );
  }
  return (
    <NamaTamu value={nama}>
      <Menunggu
        id={undangan.id}
        kabar={kabar}
        simpanan={simpanan}
        galatHapus={galatHapus}
        onKirimUlang={() => {
          catat({ langkah: 'undang', tersimpan: true });
          onMengundang(true);
        }}
        onHapus={onHapus}
      />
    </NamaTamu>
  );
}
