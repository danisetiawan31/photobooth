import { useState } from 'react';
import { bagikanTeks, salin } from '../bagikan/bagikan';
import { useSimpan } from '../bagikan/useSimpan';
import { sebutKamu, useNama } from '../nama/nama';
import { GambarPenuh } from './GambarPenuh';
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
  readonly keadaan: 'belum' | 'baru-terkirim' | 'sudah-terkirim';
  /** Membuka layar untuk memilih apa saja yang dikirim. */
  readonly onKirim: () => void;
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

export function HasilFoto(props: Props) {
  const { hasil, langsung, tersimpan, onTersimpan, onGantiFrame, akhir, untukDani } = props;
  const { galat = null } = props;
  const berdua = `Foto Dani dan ${sebutKamu(useNama())}`;
  const [mencetak, setMencetak] = useState(() => !langsung && !tenang());
  const [pesan, setPesan] = useState(
    untukDani?.keadaan === 'baru-terkirim'
      ? 'Sudah sampai ke Dani. Kabari, biar langsung dilihat.'
      : null,
  );
  const [yakin, setYakin] = useState(false);
  const [dikabari, setDikabari] = useState(false);
  const harusKirim = untukDani?.keadaan === 'belum';
  const bisaKabari = untukDani !== undefined && !harusKirim && !dikabari;
  const { namaTombol, simpan, bagikan, penuh, tutupPenuh } = useSimpan(
    hasil,
    onTersimpan,
    setPesan,
    harusKirim ? 'Sudah diunduh. Dani belum menerimanya.' : undefined,
  );

  const kabari = async (teks: string) => {
    const h = 'share' in navigator ? await bagikanTeks(teks) : 'gagal';
    if (h === 'batal') return;
    if (h === 'gagal' && !(await salin(teks))) {
      setPesan('Belum bisa disalin. Kabari Dani lewat chat, ya.');
      return;
    }
    setDikabari(true);
    setPesan(h === 'gagal' ? 'Pesannya sudah disalin. Tempel di chat Dani.' : null);
  };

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
          <button type="button" className="utama" disabled={mencetak} onClick={untukDani.onKirim}>
            Kirim ke Dani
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
            {namaTombol}
          </button>
        )}
        <div className="sebaris">
          {(harusKirim || bisaKabari) && (
            <button type="button" className="kedua" disabled={mencetak} onClick={simpan}>
              {namaTombol}
            </button>
          )}
          {!harusKirim && !bisaKabari && bagikan && (
            <button type="button" className="kedua" disabled={mencetak} onClick={bagikan}>
              Bagikan
            </button>
          )}
          {onGantiFrame && (
            <button type="button" className="kedua" disabled={mencetak} onClick={onGantiFrame}>
              Ganti frame
            </button>
          )}
        </div>
        <button
          type="button"
          className="tautan"
          disabled={mencetak}
          onClick={() => {
            if (tersimpan && !akhir.selaluTanya) akhir.onLanjut();
            else setYakin(true);
          }}
        >
          {akhir.tombol}
        </button>
      </div>
      {penuh && <GambarPenuh alamat={hasil.alamat} onSelesai={tutupPenuh} />}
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
