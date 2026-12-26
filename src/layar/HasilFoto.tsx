import { useState } from 'react';
import {
  bagikan,
  bagikanTeks,
  bisaBagikan,
  perangkatApple,
  salin,
  unduh,
} from '../bagikan/bagikan';
import { pesanGalat } from '../jauhan/kiriman';
import { sebutKamu, useNama } from '../nama/nama';
import type { Hasil } from './hasil';
import { Yakin } from './Yakin';

/** Tombol paling bawah, yang bisa menghilangkan gambar ini. */
interface Akhir {
  readonly tombol: string;
  readonly judul: string;
  readonly isi: string;
  readonly lanjut: string;
  /** Tetap bertanya walaupun gambarnya sudah disimpan. */
  readonly selaluTanya: boolean;
  readonly onLanjut: () => void;
}

/** Hanya di HP Nasywa. */
export interface UntukDani {
  readonly kirim: (gambar: Blob) => Promise<void>;
  readonly sudahTerkirim: boolean;
  /** Pesan siap kirim, supaya Dani tahu hasilnya sudah bisa dilihat. */
  readonly kabar: () => string;
}

interface Props {
  readonly hasil: Hasil;
  /** Gambarnya sudah pernah tampil, jadi tidak perlu dicetak pelan-pelan lagi. */
  readonly langsung: boolean;
  readonly tersimpan: boolean;
  readonly onTersimpan: () => void;
  readonly onGantiFrame?: () => void;
  readonly akhir: Akhir;
  readonly untukDani?: UntukDani;
  /** Kabar dari luar layar ini, misalnya gagal menghapus. */
  readonly galat?: string | null;
}

const tenang = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const layarSentuh = () => matchMedia('(pointer: coarse)').matches;

export function HasilFoto(props: Props) {
  const { hasil, langsung, tersimpan, onTersimpan, onGantiFrame, akhir, untukDani } = props;
  const { galat = null } = props;
  const berdua = `Foto Dani dan ${sebutKamu(useNama())}`;
  const [mencetak, setMencetak] = useState(() => !langsung && !tenang());
  const [pesan, setPesan] = useState<string | null>(null);
  const [penuh, setPenuh] = useState(false);
  const [yakin, setYakin] = useState(false);
  const [kiriman, setKiriman] = useState<'belum' | 'mengirim' | 'terkirim' | 'dikabari'>(
    untukDani?.sudahTerkirim ? 'terkirim' : 'belum',
  );
  const [dukung] = useState(() => bisaBagikan(hasil.berkas));
  const [apple] = useState(() => perangkatApple(navigator.userAgent, navigator.maxTouchPoints));

  const harusKirim = untukDani !== undefined && (kiriman === 'belum' || kiriman === 'mengirim');
  const bisaKabari = untukDani !== undefined && kiriman === 'terkirim';

  const kirim = async () => {
    const h = await bagikan(hasil.berkas);
    if (h === 'terkirim') onTersimpan();
    if (h === 'gagal') setPenuh(true);
  };

  const kirimHasil = async (tujuan: (gambar: Blob) => Promise<void>) => {
    setKiriman('mengirim');
    setPesan(null);
    try {
      await tujuan(hasil.berkas);
      setKiriman('terkirim');
      setPesan('Sudah sampai ke Dani. Kabari, biar langsung dilihat.');
      onTersimpan();
    } catch (sebab) {
      setKiriman('belum');
      setPesan(`${pesanGalat(sebab)} Fotonya tetap aman.`);
    }
  };

  const kabari = async (teks: string) => {
    const h = 'share' in navigator ? await bagikanTeks(teks) : 'gagal';
    if (h === 'batal') return;
    if (h === 'gagal' && !(await salin(teks))) {
      setPesan('Belum bisa disalin. Kabari Dani lewat chat, ya.');
      return;
    }
    setKiriman('dikabari');
    setPesan(h === 'gagal' ? 'Pesannya sudah disalin. Tempel di chat Dani.' : null);
  };

  const simpan = () => {
    if (!apple) {
      unduh(hasil.alamat, hasil.berkas.name);
      onTersimpan();
      setPesan(harusKirim ? 'Sudah diunduh. Dani belum menerimanya.' : 'Gambarnya sudah diunduh.');
      return;
    }
    // Di iPhone, menyimpan ke galeri hanya bisa lewat menu berbagi.
    if (!dukung) {
      setPenuh(true);
      return;
    }
    setPesan('Di menu berbagi, pilih Simpan Gambar.');
    void kirim();
  };

  const namaSimpan = layarSentuh() ? 'Simpan ke HP' : 'Simpan gambar';

  return (
    <main className="hasil">
      <div className="mesin" aria-hidden="true">
        <i className={mencetak ? 'sibuk' : undefined} />
      </div>
      <div className="keluar">
        <img
          src={hasil.alamat}
          alt={hasil.namaFrame === null ? berdua : `${berdua} di frame ${hasil.namaFrame}`}
          className={mencetak ? 'kertas sibuk' : 'kertas'}
          onAnimationEnd={() => {
            setMencetak(false);
          }}
        />
      </div>
      <div className="kata" aria-live="polite">
        <h1>{mencetak ? 'Lagi dicetak' : 'Ini kita'}</h1>
        <p>{mencetak ? 'Sebentar, ya.' : (galat ?? pesan ?? hasil.tanggal)}</p>
      </div>
      <div className={mencetak ? 'bawah tunggu' : 'bawah'}>
        {harusKirim ? (
          <button
            type="button"
            className="utama"
            disabled={mencetak || kiriman === 'mengirim'}
            onClick={() => {
              void kirimHasil(untukDani.kirim);
            }}
          >
            {kiriman === 'mengirim' ? 'Mengirim' : 'Kirim ke Dani'}
          </button>
        ) : bisaKabari ? (
          <button
            type="button"
            className="utama"
            onClick={() => {
              void kabari(untukDani.kabar());
            }}
          >
            Kabari Dani
          </button>
        ) : (
          <button type="button" className="utama" disabled={mencetak} onClick={simpan}>
            {namaSimpan}
          </button>
        )}
        <div className="sebaris">
          {(harusKirim || bisaKabari) && (
            <button type="button" className="kedua" disabled={mencetak} onClick={simpan}>
              {namaSimpan}
            </button>
          )}
          {!harusKirim && !bisaKabari && dukung && (
            <button
              type="button"
              className="kedua"
              disabled={mencetak}
              onClick={() => {
                void kirim();
              }}
            >
              Bagikan
            </button>
          )}
          {onGantiFrame && (
            <button
              type="button"
              className="kedua"
              disabled={mencetak || kiriman === 'mengirim'}
              onClick={onGantiFrame}
            >
              Ganti frame
            </button>
          )}
        </div>
        <button
          type="button"
          className="tautan"
          disabled={mencetak || kiriman === 'mengirim'}
          onClick={() => {
            if (tersimpan && !akhir.selaluTanya) akhir.onLanjut();
            else setYakin(true);
          }}
        >
          {akhir.tombol}
        </button>
      </div>
      {penuh && (
        <div className="penuh" role="dialog" aria-modal="true" aria-label="Simpan gambar">
          <p>Tekan lama gambarnya, lalu pilih simpan.</p>
          <img src={hasil.alamat} alt="Hasil foto ukuran penuh" />
          <button
            type="button"
            className="utama"
            onClick={() => {
              setPenuh(false);
              onTersimpan();
            }}
          >
            Selesai
          </button>
        </div>
      )}
      {yakin && (
        <Yakin
          judul={akhir.judul}
          isi={akhir.isi}
          lanjut={akhir.lanjut}
          onLanjut={() => {
            setYakin(false);
            akhir.onLanjut();
          }}
          onBatal={() => {
            setYakin(false);
          }}
        />
      )}
    </main>
  );
}
